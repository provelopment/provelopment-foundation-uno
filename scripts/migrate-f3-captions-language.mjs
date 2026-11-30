/**
 * Foundation Uno — the explicit caption-language migration (`F3`, outcome 1).
 *
 * WHAT THIS IS. `F2` made `captionsLang` a required field of a native `media.video` declaration, because a track without a truthful
 * `srclang` tells a screen reader something about its cues that may not be true. That was correct, and it broke documents authored
 * before it. This tool is the documented way out: it **lists** every unlabelled native video, and it **writes** a language only when a
 * person names the language for that section.
 *
 * WHAT IT REFUSES. It never guesses. There is no "detect from the locale directory", no "inherit from the Page", no silent default:
 * those are all the same mistake — deriving a claim about the cues from a name that does not describe them. Running it with no
 * arguments writes nothing and exits non-zero when there is work, so CI (or an operator) sees the debt instead of a passing build.
 *
 * USAGE.
 *   node scripts/migrate-f3-captions-language.mjs                      # list only
 *   node scripts/migrate-f3-captions-language.mjs --set home#clip=en  # one section, one language
 *   node scripts/migrate-f3-captions-language.mjs --default de        # every listed section, one stated language
 *
 * `--set` takes `<content file stem>#<sectionId>=<tag>`; `--default` is explicit because an installation whose content really is all in
 * one language can say so once. Both validate the tag with the same pattern the document validator uses, so a value this tool writes can
 * never be one the product would refuse.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const CONTENT_DIR = join(ROOT, "deployment", "efs", "content");

/** The one closed caption-language shape; the same pattern `src/core/modules/builtin/media-video.ts` applies. */
const CAPTIONS_LANG = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u;

/** Every native `media.video` section of one document that states no caption language. */
function unlabelledSections(document) {
  const found = [];
  const walk = (nodes) => {
    for (const node of nodes) {
      if (typeof node !== "object" || node === null) continue;
      const section = node;
      if (section.module === "media.video" && typeof section.props === "object" && section.props !== null) {
        const props = section.props;
        // External embeds have no caption track; only the native alternative can be missing a language.
        if (!("source" in props) && !("captionsLang" in props)) found.push(String(section.id));
      }
      if (Array.isArray(section.children)) walk(section.children);
    }
  };
  if (Array.isArray(document.sections)) walk(document.sections);
  return found;
}

/** The JSON content files this tool may touch, by stem (`home.en-001`), in a stable order. */
function contentFiles() {
  return readdirSync(CONTENT_DIR)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => ({ stem: name.slice(0, -".json".length), path: join(CONTENT_DIR, name) }));
}

/** Read and parse one content file without ever repairing it. */
function readDocument(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

/** Write one content file back in the shape the repository already commits: two spaces, trailing newline. */
function writeDocument(path, document) {
  writeFileSync(path, `${JSON.stringify(document, null, 2)}\n`, "utf8");
}

/** Add `captionsLang` to exactly one named section, or return the closed reason it could not. */
function setLanguage(document, sectionId, tag) {
  const walk = (nodes) => {
    for (const node of nodes) {
      if (typeof node !== "object" || node === null) continue;
      const section = node;
      if (section.id === sectionId && section.module === "media.video") {
        const props = section.props;
        if (typeof props !== "object" || props === null || "source" in props) return "not-native";
        if ("captionsLang" in props) return "already-labelled";
        props.captionsLang = tag;
        return "applied";
      }
      if (Array.isArray(section.children)) {
        const nested = walk(section.children);
        if (nested !== "none") return nested;
      }
    }
    return "none";
  };
  const result = Array.isArray(document.sections) ? walk(document.sections) : "none";
  return result === "applied" ? null : result === "none" ? "missing" : result;
}


function main(argv) {
  const args = [...argv];
  const take = (flag) => {
    const index = args.indexOf(flag);
    if (index < 0) return null;
    const value = args[index + 1];
    args.splice(index, 2);
    return value ?? null;
  };

  const setting = take("--set");
  const fallback = take("--default");
  if (args.length > 0) {
    process.stderr.write(`migrate-f3-captions-language: unknown argument ${args[0]}\n`);
    return 2;
  }
  if (setting !== null && fallback !== null) {
    process.stderr.write("migrate-f3-captions-language: --set and --default are different intentions; use one\n");
    return 2;
  }

  let tag = null;
  let target = null;
  if (setting !== null) {
    const match = /^(?<stem>[^#]+)#(?<section>[^=]+)=(?<tag>.+)$/u.exec(setting);
    if (match === null || match.groups === undefined) {
      process.stderr.write("migrate-f3-captions-language: --set expects <stem>#<sectionId>=<tag>\n");
      return 2;
    }
    target = { stem: match.groups.stem, section: match.groups.section };
    tag = match.groups.tag;
  } else if (fallback !== null) {
    tag = fallback;
  }
  if (tag !== null && !CAPTIONS_LANG.test(tag)) {
    process.stderr.write(`migrate-f3-captions-language: "${tag}" is not a caption language tag\n`);
    return 2;
  }

  // List first, always: the operator sees the debt whether or not they are about to change it.
  const debt = [];
  for (const file of contentFiles()) {
    let document;
    try {
      document = readDocument(file.path);
    } catch {
      continue;
    }
    for (const section of unlabelledSections(document)) {
      debt.push({ stem: file.stem, section, path: file.path, document });
    }
  }

  if (tag === null) {
    if (debt.length === 0) {
      process.stdout.write("migrate-f3-captions-language: every native video states its caption language\n");
      return 0;
    }
    process.stdout.write("migrate-f3-captions-language: native videos with no caption language\n");
    for (const entry of debt) process.stdout.write(`  ${entry.stem}#${entry.section}\n`);
    process.stdout.write("\nNo file was written. State each language explicitly:\n");
    process.stdout.write(`  node scripts/migrate-f3-captions-language.mjs --set ${debt[0]?.stem}#${debt[0]?.section}=<tag>\n`);
    process.stdout.write("or, when every listed track really is in one language:\n");
    process.stdout.write("  node scripts/migrate-f3-captions-language.mjs --default <tag>\n");
    return 1;
  }

  if (target !== null) {
    const file = contentFiles().find((candidate) => candidate.stem === target.stem);
    if (file === undefined) {
      process.stderr.write(`migrate-f3-captions-language: no content file named "${target.stem}"\n`);
      return 1;
    }
    const document = readDocument(file.path);
    const issue = setLanguage(document, target.section, tag);
    if (issue !== null) {
      process.stderr.write(`migrate-f3-captions-language: ${target.stem}#${target.section}: ${issue}\n`);
      return 1;
    }
    writeDocument(file.path, document);
    process.stdout.write(`migrate-f3-captions-language: ${target.stem}#${target.section} now states "${tag}"\n`);
    return 0;
  }

  let written = 0;
  for (const entry of debt) {
    const issue = setLanguage(entry.document, entry.section, tag);
    if (issue !== null) {
      process.stderr.write(`migrate-f3-captions-language: ${entry.stem}#${entry.section}: ${issue}\n`);
      return 1;
    }
    writeDocument(entry.path, entry.document);
    written += 1;
  }
  process.stdout.write(`migrate-f3-captions-language: ${written} section(s) now state "${tag}"\n`);
  return 0;
}

process.exitCode = main(process.argv.slice(2));
