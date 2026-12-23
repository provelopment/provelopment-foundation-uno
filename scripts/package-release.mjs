/**
 * Foundation Uno — the release-candidate packager (`U06`).
 *
 * WHAT THIS IS. One deterministic assembler that turns a verified working tree into an **identifiable** distribution: a directory of
 * exactly the files an independent installation needs, a per-file `MANIFEST.sha256`, a `SHA256SUMS` digest of every artefact, a
 * `RELEASE.json` naming the version, the git commit and the tree digest, and the licence and attribution notices the distribution
 * must carry.
 *
 * WHAT IT DELIBERATELY EXCLUDES. The development workspace: `node_modules`, `.next`, `.git`, `.temp`, `.working-trees`, the test suites, the CI
 * configuration and the `.docs/` internal governance tree (the operating procedure, master plan, work orders, reports and audits
 * direct this project; they are not the product). An installation therefore cannot borrow anything from the environment
 * the release was built in, and an adopter receives a product rather than a checkout.
 *
 * DETERMINISM. File order is sorted, every archive header field is pinned, and — `IC6.4` — the payload bytes are the **committed blobs**,
 * not whatever the checkout has on disk. A working tree's line endings are a property of the machine (`core.autocrlf`, a stale file that git
 * considers clean because it normalises), so hashing the checkout made the "candidate" a function of the host: three hosts packaged the same
 * commit as three different digests. The commit is the candidate, so the commit's bytes are what ship, and the same source has one identity
 * everywhere.
 *
 * THE ARCHIVE IS BUILT HERE, IN PROCESS (`D1`). It used to be delegated to whichever `tar` the host resolved, with the failure discarded:
 * Windows `tar` refused the GNU flags, the archive vanished and `SHA256SUMS` silently lost its archive line, and even a successful host `tar`
 * embedded the gzip OS byte and its own zlib build — so the two hosts could never produce the same bytes. The writer below emits a POSIX
 * `ustar` with every metadata field pinned and a `gzip` container whose body is **stored** DEFLATE blocks, which is the only encoding whose
 * bytes cannot vary with a host's zlib build. Nothing outside this file contributes a byte to the archive, and a failure to build it throws
 * instead of quietly shipping a digest list that does not cover the archive.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";

import { REVIEWED_RUNTIME_ATTRIBUTION } from "./uno-runtime-attribution.mjs";

const ROOT = process.cwd();

/** The directories and files an installation needs, in a fixed order. */
const INCLUDE = Object.freeze([
  "LICENSE",
  "README.md",
  "OPERATIONS.md",
  "next.config.ts",
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "tsconfig.json",
  "eslint.config.mjs",
  "src",
  "deployment",
  "public",
  // `MCA-IA`: an adopter receives the *product* documentation and nothing else. `docs/` carries the specialist architecture
  // contracts, the tested operator runbook and the provenance ledgers that substantiate the notice's no-copied-source claim;
  // every one of them is linked from the `README.md` and `OPERATIONS.md` this release already ships, so omitting them would
  // document a file the adopter does not have. The internal governance tree (`.docs/`) stays out: the operating procedure,
  // master plan, work orders and reports direct *this* project, and a distribution that carried them would ship a
  // moving authority rather than a product.
  "docs",
  // `CR4`: the installer travels **inside** the release. `OPERATIONS.md` tells an adopter to run it, so a handoff that omitted it would
  // document a command nobody could execute; nothing else from the development `scripts/` directory is shipped.
  "scripts/install-release.mjs",
  "scripts/uno-installation-eligibility.mjs",
]);

/** Workspace material an installation must never ship. */
const EXCLUDE_NAMES = Object.freeze([".DS_Store", "Thumbs.db", "tsconfig.tsbuildinfo"]);

// The hosting repository declares the origin it is served on in this profile. It is a deployment fact, never part of the
// distributable: an adopter states its own origin, and the neutral declaration must not be silently overwritten by ours.
const EXCLUDE_PATHS = Object.freeze(["deployment/uno.deploy.json"]);
const EXCLUDE_SEGMENTS = Object.freeze(["node_modules", ".next", ".git", ".temp", ".working-trees", ".docs", ".seaop", ".vercel", ".pnpm-store"]);

// The demonstration navigation artwork (`WO-STD-008a`): nine demo-only marks in `public/brand/`, declared only by the demo Sites in
// `deployment/site.config.json`. Eight are unmodified Tabler Icons 3.46.0 pictograms under the MIT licence; `icon-services.svg` is
// Provelopment original artwork. The notice is rendered from this list against the payload actually collected, so a distribution
// that carries the marks names their licence and one that does not (the neutral starter) never claims a third-party icon set.
const DEMO_NAVIGATION_ARTWORK = Object.freeze([
  Object.freeze({ path: "public/brand/icon-home.svg", attribution: "Tabler Icons 3.46.0 `home`, MIT" }),
  Object.freeze({ path: "public/brand/icon-services.svg", attribution: "Provelopment original artwork" }),
  Object.freeze({ path: "public/brand/icon-portfolio.svg", attribution: "Tabler Icons 3.46.0 `briefcase-2`, MIT" }),
  Object.freeze({ path: "public/brand/icon-process.svg", attribution: "Tabler Icons 3.46.0 `timeline`, MIT" }),
  Object.freeze({ path: "public/brand/icon-about.svg", attribution: "Tabler Icons 3.46.0 `info-circle`, MIT" }),
  Object.freeze({ path: "public/brand/icon-faq.svg", attribution: "Tabler Icons 3.46.0 `question-mark`, MIT" }),
  Object.freeze({ path: "public/brand/icon-contact.svg", attribution: "Tabler Icons 3.46.0 `address-book`, MIT" }),
  Object.freeze({ path: "public/brand/sidebar-open.svg", attribution: "Tabler Icons 3.46.0 `layout-sidebar-left-expand`, MIT" }),
  Object.freeze({ path: "public/brand/sidebar-close.svg", attribution: "Tabler Icons 3.46.0 `layout-sidebar-left-collapse`, MIT" }),
]);

/** The shipped provenance ledger that carries the full MIT text, donor pin and per-file digests for the demonstration. */
const DEMO_PROVENANCE_DOCUMENT = "docs/provenance/web1-demo-migration.md";

/** Every file under one path, in sorted order, skipping the excluded material. */
function collect(path) {
  const absolute = resolve(ROOT, path);
  let stats;
  try {
    // `lstat`, not `stat`: a link must be seen as a link. `stat` resolves it, and the walk would then copy whatever the link points at — an
    // external tree, a sibling checkout, a local secret — into a candidate release.
    stats = lstatSync(absolute);
  } catch (error) {
    // `IC6.1`: a declared input that is missing or unreadable is a packaging defect, not an empty directory. Returning `[]` here silently shrank
    // the payload while the manifest still described a complete tree, so an adopter could receive a release missing a file the README names.
    throw new Error(
      `package-release: required input is ${error.code === "ENOENT" ? "missing" : "unreadable"}: ${path}`,
    );
  }
  if (stats.isSymbolicLink()) {
    throw new Error(`package-release: the payload may not contain a link: ${path}`);
  }
  if (stats.isFile()) {
      const relative = path.replaceAll("\\", "/");
      return EXCLUDE_NAMES.includes(path) || EXCLUDE_PATHS.includes(relative) ? [] : [relative];
    }
  if (!stats.isDirectory()) {
    throw new Error(`package-release: the payload may not contain a special file: ${path}`);
  }
  let entries;
  try {
    entries = readdirSync(absolute, { withFileTypes: true }).sort((left, right) => (left.name < right.name ? -1 : 1));
  } catch (error) {
    throw new Error(`package-release: required input is unreadable: ${path} (${String(error.code)})`);
  }
  const found = [];
  for (const entry of entries) {
    if (EXCLUDE_SEGMENTS.includes(entry.name) || EXCLUDE_NAMES.includes(entry.name)) continue;
    if (entry.isSymbolicLink()) {
      throw new Error(`package-release: the payload may not contain a link: ${join(path, entry.name)}`);
    }
    found.push(...collect(join(path, entry.name)));
  }
  return found;
}

/** The paths git tracks, in one call, so an inventory check costs one process rather than one per file. */
function trackedPaths() {
  const output = execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, encoding: "utf8" });
  return new Set(output.split("\0").filter((path) => path !== ""));
}

/** Whether a repository-relative path is excluded from the payload by name, by exact path, or by any of its segments. */
function excludedPath(path) {
  const normalised = path.replaceAll("\\", "/");
  if (EXCLUDE_PATHS.includes(normalised)) return true;
  const segments = normalised.split("/");
  if (segments.some((segment) => EXCLUDE_SEGMENTS.includes(segment))) return true;
  return EXCLUDE_NAMES.includes(segments[segments.length - 1]);
}

/**
 * The files this payload is **supposed** to contain, derived from what git tracks rather than from what the walk happened to find.
 *
 * `IC6.1`: the two directions are different questions and both matter. "Every collected file is tracked" stops an ignored artefact entering the
 * candidate; "every tracked file under a declared input was collected" stops a missing or unreadable input silently shrinking it. The second
 * cannot be answered by the walk, which is the instrument under suspicion, so it is answered by the commit.
 */
function expectedPayloadPaths(tracked) {
  const expected = [];
  for (const path of tracked) {
    const normalised = path.replaceAll("\\", "/");
    const covered = INCLUDE.some((entry) => normalised === entry || normalised.startsWith(`${entry}/`));
    if (covered && !excludedPath(normalised)) expected.push(normalised);
  }
  return expected.sort();
}

/**
 * The bytes of one committed blob per path, read in one process (`IC6.4`).
 *
 * `git cat-file --batch` is asked for `HEAD:<path>` — the commit, not the index and not the checkout — and its output is parsed by length
 * rather than by lines, because a PNG or a font contains whatever bytes it contains. A path that is not in the commit is a packaging defect and is
 * refused here rather than silently omitted.
 */
function committedBlobs(paths) {
  const input = `${paths.map((path) => `HEAD:${path}`).join("\n")}\n`;
  const result = spawnSync("git", ["cat-file", "--batch"], {
    cwd: ROOT,
    input,
    maxBuffer: 512 * 1024 * 1024,
  });
  if (result.error !== undefined || result.status !== 0) {
    throw new Error(`package-release: could not read the committed payload (${String(result.error?.message ?? result.status)})`);
  }
  const output = result.stdout;
  const blobs = new Map();
  let offset = 0;
  for (const path of paths) {
    const headerEnd = output.indexOf(0x0a, offset);
    if (headerEnd === -1) throw new Error(`package-release: truncated git output while reading ${path}`);
    const header = output.subarray(offset, headerEnd).toString("utf8");
    const parts = header.split(" ");
    if (parts.length === 2 && parts[1] === "missing") {
      throw new Error(`package-release: required input is not in the commit: ${path}`);
    }
    const size = Number(parts[2]);
    if (!Number.isSafeInteger(size) || size < 0) throw new Error(`package-release: unreadable object size for ${path}`);
    const start = headerEnd + 1;
    blobs.set(path, output.subarray(start, start + size));
    offset = start + size + 1;
  }
  return blobs;
}

/** The SHA-256 of one file. */
function hashFile(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

/** The SHA-256 of a digest list, so the whole tree has one identity. */
export function hashList(entries) {
  return createHash("sha256").update(entries.map(([path, digest]) => `${digest}  ${path}`).join("\n")).digest("hex");
}

/**
 * The working tree's uncommitted changes, as git reports them.
 *
 * `RR4-04`/`IC4.2`: a payload is labelled with `git rev-parse HEAD`, so a tree carrying local edits would be stamped with a commit it
 * does **not** contain. Those bytes are legitimate engineering work, but they are a *development fixture*, never the candidate. This
 * is the measurement that separates the two, and the caller decides whether to refuse (`requireClean`) or to label the result.
 */
function workingTreeChanges() {
  const output = execFileSync("git", ["status", "--porcelain=v1", "--untracked-files=normal"], { cwd: ROOT, encoding: "utf8" });
  return output
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/** One committed file's bytes, read from the commit rather than from the checkout. */
function committedBytes(path) {
  return execFileSync("git", ["cat-file", "blob", `HEAD:${path}`], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 });
}

/**
 * The locked version of every runtime dependency, read from the **committed** lockfile's root importer.
 *
 * `IC6.13`: the notice used to take its versions from whatever `node_modules` happened to hold, which is a fact about the machine rather than about the
 * candidate. The lockfile is a committed input, so its root importer states the version the candidate is built and tested against; the installed copy
 * is then *checked against* that statement instead of standing in for it. A `version` carrying peer suffixes (`16.4.6(@babel/core@…)`) is trimmed to
 * the semver it starts with.
 */
function lockedRuntimeVersions() {
  const lines = committedBytes("pnpm-lock.yaml").toString("utf8").split("\n");
  const versions = new Map();
  let inImporter = false;
  let inDependencies = false;
  let pending = null;
  for (const line of lines) {
    if (/^  \.:\s*$/u.test(line)) {
      inImporter = true;
      continue;
    }
    if (inImporter && /^  \S/u.test(line) && !/^  \.:/u.test(line)) {
      inImporter = false;
      inDependencies = false;
      continue;
    }
    if (!inImporter) continue;
    if (/^    dependencies:\s*$/u.test(line)) {
      inDependencies = true;
      continue;
    }
    if (/^    \w+:\s*$/u.test(line)) {
      inDependencies = false;
      continue;
    }
    if (!inDependencies) continue;
    const name = /^      '?([^':]+)'?:\s*$/u.exec(line);
    if (name !== null) {
      pending = name[1];
      continue;
    }
    const version = /^        version:\s*(\S+)/u.exec(line);
    if (version !== null && pending !== null) {
      versions.set(pending, version[1].split("(")[0]);
      pending = null;
    }
  }
  return versions;
}

/**
 * The locked content digest of every release in the committed lockfile's `packages:` section.
 *
 * WHY THE SECTION IS TRACKED EXPLICITLY. A lockfile v9 lists `packages:` — one entry per resolved release, carrying `resolution.integrity` — and then
 * `snapshots:` for peer-resolved variants, which carry no digest. A scan of the whole file would eventually meet a snapshot entry for the same
 * `name@version` and find nothing, so the section is entered at `packages:` and left at the next top-level key.
 */
function lockedIntegrities() {
  const lines = committedBytes("pnpm-lock.yaml").toString("utf8").split("\n");
  const digests = new Map();
  let inPackages = false;
  let pending = null;
  for (const line of lines) {
    if (/^packages:\s*$/u.test(line)) {
      inPackages = true;
      continue;
    }
    if (inPackages && /^\S/u.test(line)) {
      inPackages = false;
      pending = null;
      continue;
    }
    if (!inPackages) continue;
    const header = /^ {2}'?([^'\s]+)'?:$/u.exec(line);
    if (header !== null) {
      pending = header[1];
      continue;
    }
    const integrity = /^\s{4}resolution: \{integrity: (sha\d+-[^}\s]+)\}$/u.exec(line);
    if (integrity !== null && pending !== null) {
      digests.set(pending, integrity[1]);
      pending = null;
    }
  }
  return digests;
}

/**
 * Decide whether a release may publish its attribution, as one pure answer (`R2`).
 *
 * WHY A PURE FUNCTION. Every refusal this rule makes has to be provable: a manifest dependency nobody reviewed, a locked version or lockfile digest that
 * disagrees with the reviewed record, a reviewed row that is no longer declared, or an installed copy whose own name, version or licence string is not
 * the reviewed fact. Keeping the decision here — given the manifest, the locked facts, the installed facts and the reviewed map — lets the gate drive
 * every one of those inputs directly, including the ones a test cannot produce by editing a checkout.
 */
export function verifyRuntimeAttribution({ declared, versions, integrities, installedOf, reviewed }) {
  const rows = [];
  const refusals = [];

  for (const name of declared) {
    const lockedVersion = versions.get(name);
    const lockedIntegrity = lockedVersion === undefined ? undefined : integrities.get(`${name}@${lockedVersion}`);
    const expected = reviewed[name];

    if (expected === undefined) {
      refusals.push(`${name} (no reviewed attribution)`);
      continue;
    }
    if (lockedVersion === undefined || expected.version !== lockedVersion) {
      refusals.push(`${name} (reviewed ${expected.version}, locked ${lockedVersion ?? "absent"})`);
      continue;
    }
    if (lockedIntegrity === undefined || expected.integrity !== lockedIntegrity) {
      refusals.push(`${name}@${lockedVersion} (lockfile integrity disagrees with the reviewed attribution)`);
      continue;
    }

    const installed = installedOf(name);
    if (installed === null || installed.name !== name || installed.version !== lockedVersion) {
      refusals.push(`${name} (installed ${installed === null ? "absent" : `${String(installed.name)}@${String(installed.version)}`} is not the locked release)`);
      continue;
    }
    if (typeof installed.license !== "string" || installed.license.trim() === "" || installed.license !== expected.license) {
      refusals.push(`${name}@${lockedVersion} (installed licence ${JSON.stringify(installed.license)} is not the reviewed ${JSON.stringify(expected.license)})`);
      continue;
    }

    rows.push({ name, version: lockedVersion, license: expected.license });
  }

  // A reviewed row whose package left the manifest is a stale fact, not an extra sentence: the next release must be reviewed again rather than quietly
  // carrying an attribution for something it no longer ships.
  for (const name of Object.keys(reviewed)) {
    if (!declared.includes(name)) refusals.push(`${name} (reviewed attribution is no longer a declared dependency)`);
  }

  return refusals.length === 0 ? { ok: true, rows } : { ok: false, refusals };
}

/**
 * The reviewed attribution of every direct runtime dependency, or a named refusal (`R2`).
 *
 * THE THREE QUESTIONS, AND WHY ALL THREE ARE ASKED. A version is a fact about the commit (the locked version and the lockfile's digest for those bytes);
 * an attribution is a fact that was **reviewed** (the committed map); and the installed copy is the thing the packager can actually inspect. A notice is
 * publishable only when all three agree. Nothing is repaired, defaulted or left `UNSPECIFIED`.
 */
function reviewedRuntimeAttribution() {
  const manifest = JSON.parse(committedBytes("package.json").toString("utf8"));
  const versions = lockedRuntimeVersions();
  const integrities = lockedIntegrities();
  const verified = verifyRuntimeAttribution({
    declared: Object.keys(manifest.dependencies ?? {}).sort(),
    versions,
    integrities,
    reviewed: REVIEWED_RUNTIME_ATTRIBUTION,
    installedOf: (name) => {
      try {
        return JSON.parse(readFileSync(resolve(ROOT, "node_modules", name, "package.json"), "utf8"));
      } catch {
        return null;
      }
    },
  });
  if (!verified.ok) {
    throw new Error(
      `package-release: unverified runtime attribution: ${verified.refusals.join("; ")}. Review the committed attribution map against the lockfile and a clean install of this commit.`,
    );
  }
  return { manifest, rows: verified.rows };
}

/**
 * The `Content and media` section of the notice, rendered from the payload the distribution actually carries.
 *
 * `WO-STD-008a` ships nine demonstration navigation marks in `public/brand/` — eight unmodified Tabler Icons 3.46.0 pictograms under the MIT licence
 * and one Provelopment original — together with demonstration Pages and imagery derived from the pinned donor. The notice must name that artwork and
 * its licence and point at the shipped provenance ledger (full MIT text, donor pin, per-file digests). A payload without the marks (the neutral
 * starter) must keep the earlier no-third-party statement rather than inherit a claim about artwork it does not carry.
 */
function contentMediaLines(files) {
  const present = new Set(files ?? []);
  const artwork = DEMO_NAVIGATION_ARTWORK.filter((entry) => present.has(entry.path));
  const demoPages = [...present].some((path) => /^deployment\/efs\/content\/(?:cleaning|landscapes)-/u.test(path));
  const demoMedia = [...present].some((path) => path.startsWith("deployment/content/assets/"));
  const provenanceShipped = present.has(DEMO_PROVENANCE_DOCUMENT);
  const lines = ["## Content and media", ""];
  if (artwork.length > 0) {
    const marks = artwork
      .map((entry) => `\`${entry.path.slice("public/brand/".length)}\` (${entry.attribution})`)
      .join("; ");
    const tabler = artwork.filter((entry) => entry.attribution.includes("Tabler Icons"));
    const originals = artwork.filter((entry) => !entry.attribution.includes("Tabler Icons"));
    const attribution = [
      tabler.length === 0
        ? ""
        : `${tabler.length} of them are unmodified Tabler Icons 3.46.0 pictograms redistributed under the MIT licence, Copyright (c) 2020-2026 Paweł Kuna`,
      originals.length === 0
        ? ""
        : `${originals.map((entry) => `\`${entry.path.slice("public/brand/".length)}\``).join(" and ")} ${originals.length === 1 ? "is" : "are"} Provelopment original artwork`,
    ]
      .filter((part) => part !== "")
      .join("; ");
    lines.push(
      `**Demonstration navigation artwork.** This distribution ships the demonstration navigation marks in \`public/brand/\`: ${marks}. ${attribution}.`,
      `The full MIT licence text, the donor pin and the per-file blob ids and SHA-256 digests are in \`${DEMO_PROVENANCE_DOCUMENT}\`${provenanceShipped ? ", which ships with this distribution" : ""}.`,
      "",
    );
  }
  if (demoPages || demoMedia) {
    lines.push(
      "The demonstration Pages in `deployment/efs/content/` and the shared business imagery in `deployment/content/assets/` are derived",
      "from the pinned donor `provelopment/provelopment-web-1` at `cf7596ff96e4d47ee74a7f8fc4ef8de216b76314` (Apache-2.0); the",
      `reconciliation and provenance are recorded in \`${DEMO_PROVENANCE_DOCUMENT}\`. The neutral starter Pages are synthetic text written for`,
      "this distribution. No third-party font file or trademark is shipped, and every image an installation serves must be owned by the",
      "operator.",
      "",
    );
  } else if (artwork.length === 0) {
    lines.push(
      "No third-party copy, photograph, icon set, font file or trademark is shipped. Every authored Page in `deployment/efs/content/`",
      "is synthetic starter text written for this distribution, and every image an installation serves must be owned by the operator.",
      "",
    );
  } else {
    lines.push(
      "Other than the demonstration navigation artwork named above, no third-party copy, photograph, font file or trademark is shipped.",
      "Every image an installation serves must be owned by the operator.",
      "",
    );
  }
  return lines;
}

/**
 * Render the attribution notice the distribution must carry, from reviewed facts only (`R2`).
 *
 * WHY THIS IS A PURE RENDERER. The packager used to write the payload first and call `writeNotice`, which could then throw — leaving a half-built
 * release, and in the worst case a removed directory, behind a refusal. Rendering the notice from `reviewedRuntimeAttribution()` **before** anything is
 * removed or written makes the refusal side-effect free: the pre-existing release, archive, sums and expected identity are exactly as they were.
 */
function noticeText(manifest, rows, files) {
  const lines = [
    "# Foundation Uno — attribution notice",
    "",
    `Release \`${manifest.name}@${manifest.version}\`. This distribution is licensed under the terms in \`LICENSE\`.`,
    "",
    "Foundation Uno is an independent single-Entity implementation. The runtime dependencies below are consumed under their",
    "own licences.",
    "",
    "## Incorporated source",
    "",
    "`src/connect/` is adapted from the Owner-owned Connect module (reached through the Foundation reference at",
    "`fa599973a88ff77f6a8e012f3266c3c139b52c17`, `modules/connect/src`) and is incorporated here under this distribution’s own",
    "Apache-2.0 `LICENSE`, by Owner direction of 2026-11-28. It is an integral Uno module, not a separately licensed",
    "product, and Uno depends on no external Connect runtime. Provenance and the exact adaptation are recorded in",
    "`src/connect/PROVENANCE.md`. No other third-party source was copied.",
    "",
    "## Runtime dependencies",
    "",
    "Each row is the exact release the committed lockfile resolves and pins by content digest, and the licence that release states.",
    "A dependency whose locked version, lockfile integrity or own licence disagrees with the reviewed attribution is refused at packaging time",
    "rather than described here.",
    "",
    "| Package | Version | Licence |",
    "| --- | --- | --- |",
    ...rows.map((entry) => `| \`${entry.name}\` | \`${entry.version}\` | ${entry.license} |`),
    "",
    "## Operator documentation",
    "",
    "`OPERATIONS.md` is the operator's guide. The distribution carries the installer it documents — `scripts/install-release.mjs`,",
    "inside the release directory itself — so an adopter needs no source checkout. Every command below is relative to **the",
    "directory that holds this release**, which is the operator's working directory (`RR4-01`):",
    "",
    "```sh",
    "node ./provelopment-foundation-uno-<version>/scripts/install-release.mjs verify   ./provelopment-foundation-uno-<version>",
    "node ./provelopment-foundation-uno-<version>/scripts/install-release.mjs install  ./provelopment-foundation-uno-<version> ./site",
    "node ./site/start.mjs",
    "node ./provelopment-foundation-uno-<next>/scripts/install-release.mjs upgrade     ./provelopment-foundation-uno-<next> ./site",
    "node ./provelopment-foundation-uno-<version>/scripts/install-release.mjs rollback ./site",
    "```",
    "",
    "The installer lives *inside* each release, so it is named by its path within the release and never as `scripts/…`. The",
    "installation directory states the same commands for itself in `installation.json`, where they are relative to the installation.",
    "",
    "The manifest and the recorded digest make this release self-consistent; they do not authenticate it. Compare `SHA256SUMS` with the",
    "value the publisher gave you by another channel before installing.",
    "",
    "The complete private-delivery runbook is `docs/operations/connect-mail.md`: selection, protection eligibility,",
    "form enablement, the private policy, provider setup, the versioned inquiry contract, response classification, privacy,",
    "quotas and incident response. `deployment/uno.env.example` carries every configuration name with placeholder values only.",
    "Delivery is **OFF** in this distribution: no transport is selected, no credential is present and no address is real.",
    "",
    ...contentMediaLines(files),
  ];
  return `${lines.join("\n")}\n`;
}

/** The version, commit and digest facts an operator records and re-verifies. */
function releaseFacts(files, digest, identityKind) {
  // `CR4`: the exact source commit is required. A release is identified by the commit that produced it, so a tree that cannot state one —
  // an exported copy, a dirty directory outside git — is refused rather than labelled "uncommitted" and shipped as if it were identifiable.
  const commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();
  if (!/^[0-9a-f]{40}$/u.test(commit)) {
    throw new Error(`package-release: the source tree has no exact git commit (got ${JSON.stringify(commit)})`);
  }
  const manifest = JSON.parse(committedBytes("package.json").toString("utf8"));
  const engines = manifest.engines ?? {};
  return {
    record: 1,
    identity: identityKind,
    name: manifest.name,
    version: manifest.version,
    commit,
    digest,
    files: files.length,
    payload: "commit",
    toolchain: {
      node: String(engines.node ?? ">=22"),
      pnpm: String(manifest.packageManager ?? "pnpm"),
    },
    builtAt: "1970-01-01T00:00:00.000Z",
    notes: [
      "`payload` is `commit`: these bytes are the committed blobs, not the checkout's working-tree bytes, so the same commit has one payload digest on every host whatever its line-ending configuration.",
      "Everything in this record is a function of the commit alone. A host that checked the same commit out with different line endings packages the same bytes and states the same facts; how far its checkout had drifted is a host diagnostic and is reported outside this payload.",
      "The runtime attribution in NOTICE.md is the committed, reviewed attribution map for this candidate: each row's version and lockfile content digest are the committed lockfile's, and each licence is the exact release's own reviewed fact. A dependency whose locked facts or installed licence disagree with that map refuses packaging rather than publishing a claim nobody verified.",
      "MANIFEST.sha256 plus this digest make the release self-consistent: the files are the files it describes.",
      "They do not authenticate it. Compare SHA256SUMS (or the archive checksum) with the value the publisher gave you by another channel.",
      `Verify from the directory that holds this release: node ./${manifest.name}-${manifest.version}/scripts/install-release.mjs verify ./${manifest.name}-${manifest.version}`,
      "Never edit a release directory in place.",
    ],
  };
}

/**
 * The identity a publisher states **outside** the payload: the expected source commit, payload digest and metadata digest.
 *
 * `RR4-04`: the digest inside a release cannot be its own trust anchor — whoever rewrites a file can rewrite the digest. This file is
 * the value that travels by another channel, so an adopter can compare what they received against what they were told to expect. It is
 * written beside the release, never inside it, so it is not covered by the manifest and cannot be regenerated from the payload alone.
 * Writing it is not a signature and is not authentication; it is the expected value the operator was given.
 */
export function writeExpectedIdentity(target, facts, metadataDigest) {
  const lines = [
    "# Foundation Uno — expected release identity",
    "#",
    "# The publisher states these values by a channel other than the distributed payload. An adopter verifies the payload against",
    "# this file with:  node <release>/scripts/install-release.mjs verify <release> --expect EXPECTED.sha256",
    "# This binds the expected commit, payload and metadata. It is an expected-value record, not a signature.",
    "format 1",
    `name ${facts.name}`,
    `version ${facts.version}`,
    `identity ${facts.identity}`,
    `commit ${facts.commit}`,
    `payload ${facts.digest}`,
    `metadata ${metadataDigest}`,
    `files ${facts.files}`,
  ];
  writeFileSync(target, `${lines.join("\n")}\n`, "utf8");
}

/**
 * POSIX `ustar` + `gzip` written from bytes alone (`D1`).
 *
 * WHY EVERY FIELD IS SPELLED OUT. The archive is a *shipped artefact*, so its identity must be a function of the payload and nothing else. A
 * host `tar` writes the account it ran as, the clock it ran at and the mode the filesystem happens to carry, and a host zlib build writes its
 * own compressed stream; two hosts therefore disagreed even when they packaged the same commit. Every field below is either a constant or a
 * length of the file itself, so the same directory always produces the same bytes on Windows, on Linux and on any other host.
 *
 * The members are named `<release directory>/<release-relative path>` from the directory that is actually packaged, so the archive cannot
 * describe a tree other than the one beside it.
 */
const TAR_BLOCK = 512;
const TAR_MEMBER_NAME_MAX = 100;
const TAR_PREFIX_MAX = 155;
const GZIP_HEADER = Buffer.from([0x1f, 0x8b, 0x08, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xff]);
const STORED_BLOCK_MAX = 0xffff;

/** One fixed-width octal field: `digits` octal characters, zero-padded. A value that does not fit is refused, never truncated. */
function octalField(value, digits, description) {
  const text = value.toString(8);
  if (text.length > digits) {
    throw new Error(`package-release: ${description} ${value} does not fit in ${digits} octal digits`);
  }
  return text.padStart(digits, "0");
}

/** A string's length in bytes: ustar limits are byte limits, not character limits. */
function byteLength(value) {
  return Buffer.byteLength(value, "utf8");
}

/**
 * `name` for a member that fits, otherwise the `prefix`/`name` split — or a refusal.
 *
 * The split is taken at the **last** `/` for which the prefix is at most 155 bytes and the remainder at most 100 bytes, which is what
 * `ustar` defines. `C22`: when no such split exists the member is refused. Truncating either half would write a header that names a
 * different file than the directory holds, and that corruption is invisible to a reader that trusts the header.
 */
function splitMemberName(member) {
  if (byteLength(member) <= TAR_MEMBER_NAME_MAX) return { name: member, prefix: "" };
  for (let index = member.lastIndexOf("/"); index !== -1; index = member.lastIndexOf("/", index - 1)) {
    const prefix = member.slice(0, index);
    const name = member.slice(index + 1);
    if (prefix === "" || name === "") continue;
    if (byteLength(prefix) <= TAR_PREFIX_MAX && byteLength(name) <= TAR_MEMBER_NAME_MAX) {
      return { name, prefix };
    }
  }
  throw new Error(`package-release: the archive member name cannot be represented in ustar: ${member}`);
}

/** One 512-byte `ustar` header with every metadata field pinned. */
function ustarHeader({ name, prefix, size }) {
  if (byteLength(name) > TAR_MEMBER_NAME_MAX) throw new Error(`package-release: archive member name too long: ${name}`);
  if (byteLength(prefix) > TAR_PREFIX_MAX) throw new Error(`package-release: archive member prefix too long: ${prefix}`);
  const header = Buffer.alloc(TAR_BLOCK, 0);
  header.write(name, 0, TAR_MEMBER_NAME_MAX, "utf8");
  // Mode: one ordinary file, no executable bit — the payload carries no `100755` path.
  header.write("0000644\0", 100, 8, "ascii");
  header.write("0000000\0", 108, 8, "ascii");
  header.write("0000000\0", 116, 8, "ascii");
  header.write(`${octalField(size, 11, "file size")}\0`, 124, 12, "ascii");
  // Epoch 0, stated in bytes rather than delegated to a flag a host `tar` may not support.
  header.write("00000000000\0", 136, 12, "ascii");
  // The checksum is computed with its own field read as eight spaces.
  header.write("        ", 148, 8, "ascii");
  header.write("0", 156, 1, "ascii");
  header.write("ustar\0", 257, 6, "ascii");
  header.write("00", 263, 2, "ascii");
  // `uname`/`gname`/`linkname` stay empty: an archive must never name the account that happened to build it.
  header.write("0000000\0", 329, 8, "ascii");
  header.write("0000000\0", 337, 8, "ascii");
  if (prefix !== "") header.write(prefix, 345, TAR_PREFIX_MAX, "utf8");
  let checksum = 0;
  for (const byte of header) checksum += byte;
  header.write(`${octalField(checksum, 6, "header checksum")}\0 `, 148, 8, "ascii");
  return header;
}

/** CRC-32 (IEEE 802.3, polynomial `0xEDB88320`), the value a gzip trailer carries. */
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) value = (value & 1) === 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    table[index] = value >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC32_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * A DEFLATE stream made of **stored** blocks: a header byte, the block's length and its one's complement, then the bytes.
 *
 * This is the only gzip body a host cannot influence. A compressed body's bytes are a property of the zlib build and its strategy, which is
 * why two hosts disagreed on the same payload; a stored body is a function of the input alone. The payload is dominated by PNGs that are
 * already compressed, so the size cost is marginal against the byte identity the distribution contract requires.
 */
function storedDeflate(bytes) {
  const blocks = [];
  let offset = 0;
  let final = false;
  while (!final) {
    const length = Math.min(STORED_BLOCK_MAX, bytes.length - offset);
    final = offset + length >= bytes.length;
    const block = Buffer.alloc(5 + length, 0);
    block[0] = final ? 0x01 : 0x00;
    block.writeUInt16LE(length, 1);
    block.writeUInt16LE(length ^ 0xffff, 3);
    bytes.copy(block, 5, offset, offset + length);
    blocks.push(block);
    offset += length;
  }
  return Buffer.concat(blocks);
}

/** The complete `.tar.gz` byte stream: pinned ten-byte header, stored blocks, CRC-32 and length trailer. */
function gzipEnvelope(tarBytes) {
  const trailer = Buffer.alloc(8, 0);
  trailer.writeUInt32LE(crc32(tarBytes), 0);
  trailer.writeUInt32LE(tarBytes.length % 2 ** 32, 4);
  return Buffer.concat([GZIP_HEADER, storedDeflate(tarBytes), trailer]);
}

/** Every file under one archive root, as `/`-separated relative paths sorted by the UTF-8 bytes of the path. */
function archiveMembers(root) {
  const found = [];
  const walk = (relativePath) => {
    const absolute = relativePath === "" ? root : join(root, ...relativePath.split("/"));
    let stats;
    try {
      stats = lstatSync(absolute);
    } catch (error) {
      throw new Error(`package-release: the archive root is unreadable: ${relativePath === "" ? root : relativePath} (${String(error.code)})`);
    }
    if (stats.isSymbolicLink()) throw new Error(`package-release: the archive may not contain a link: ${relativePath}`);
    if (stats.isFile()) {
      if (relativePath !== "") found.push(relativePath);
      return;
    }
    if (!stats.isDirectory()) throw new Error(`package-release: the archive may not contain a special file: ${relativePath}`);
    for (const entry of readdirSync(absolute, { withFileTypes: true })) {
      walk(relativePath === "" ? entry.name : `${relativePath}/${entry.name}`);
    }
  };
  walk("");
  return found.sort((left, right) => Buffer.compare(Buffer.from(left, "utf8"), Buffer.from(right, "utf8")));
}

/**
 * The `.tar.gz` bytes for one directory, under one member prefix.
 *
 * Exported so the focused regression can exercise the writer on fixtures with no git repository: it reads only the directory it is given and
 * never `process.cwd()`.
 */
export function archiveBytes({ directory, prefix }) {
  const root = String(directory);
  const memberPrefix = String(prefix);
  if (memberPrefix === "" || memberPrefix.startsWith("/") || memberPrefix.endsWith("/") || memberPrefix.includes("\\")) {
    throw new Error(`package-release: the archive member prefix is not a relative directory name: ${memberPrefix}`);
  }
  if (memberPrefix.split("/").includes("..")) {
    throw new Error(`package-release: the archive member prefix may not contain "..": ${memberPrefix}`);
  }
  const parts = [];
  let total = 0;
  for (const path of archiveMembers(root)) {
    const bytes = readFileSync(join(root, ...path.split("/")));
    const { name, prefix: headerPrefix } = splitMemberName(`${memberPrefix}/${path}`);
    const header = ustarHeader({ name, prefix: headerPrefix, size: bytes.length });
    const padding = (TAR_BLOCK - (bytes.length % TAR_BLOCK)) % TAR_BLOCK;
    parts.push(header, bytes);
    if (padding > 0) parts.push(Buffer.alloc(padding, 0));
    total += TAR_BLOCK + bytes.length + padding;
  }
  // Two zero blocks end a tar archive.
  parts.push(Buffer.alloc(2 * TAR_BLOCK, 0));
  total += 2 * TAR_BLOCK;
  return gzipEnvelope(Buffer.concat(parts, total));
}

/**
 * Write the archive for one directory, and never leave a half-built or overwritten one behind.
 *
 * The bytes are constructed **before** the target is touched, so a refusal (`T5`) leaves an earlier archive exactly as it was.
 */
export function writeArchive({ directory, archivePath, prefix }) {
  const bytes = archiveBytes({ directory, prefix });
  rmSync(archivePath, { force: true });
  writeFileSync(archivePath, bytes);
  return bytes.length;
}

/** Assemble one release directory, then its archive and digests. */
export function packageRelease(options = {}) {
  const outputRoot = resolve(ROOT, options.outputRoot ?? "release");
  // `IC4.2`: the candidate is the committed source. A tree with local edits still packages — that is ordinary engineering — but it
  // packages as a **fixture**, and `requireClean` turns the same measurement into a refusal for the release path.
  const changes = workingTreeChanges();
  // An explicit identity is honoured so a comparison can hold it constant: two packagings of the same commit must be compared as the same kind of
  // artifact, whatever the first one's own output directory did to `git status` in between.
  const identityKind = options.identity ?? (changes.length === 0 ? "candidate" : "fixture");
  if (options.requireClean === true && identityKind !== "candidate") {
    throw new Error(
      `package-release: refusing to label uncommitted bytes as the candidate; commit or discard first (${changes.length} change(s): ${changes[0]})`,
    );
  }
  const files = [...new Set(INCLUDE.flatMap((entry) => collect(entry)))].sort();
  // `MCA-IA`/`IC6.1`: fail closed on the inventory, in both directions, and do it **before** the output directory is touched — a refusal must leave
  // whatever was already there exactly as it was. The walk sees the filesystem; git sees what is committed, and the candidate is the commit.
  const collected = new Set(files.map((path) => path.replaceAll("\\", "/")));
  const tracked = trackedPaths();
  const notTracked = [...collected].filter((path) => !tracked.has(path));
  if (notTracked.length > 0) {
    throw new Error(
      `package-release: the payload may contain only tracked files; ${notTracked.length} are not committed: ${notTracked.slice(0, 3).join(", ")}`,
    );
  }
  const missing = expectedPayloadPaths(tracked).filter((path) => !collected.has(path));
  if (missing.length > 0) {
    throw new Error(
      `package-release: ${missing.length} committed files under a declared input were not collected: ${missing.slice(0, 3).join(", ")}`,
    );
  }
  // `R2`: the reviewed attribution is settled **before** the output directory is touched. Its refusal is therefore side-effect free — an existing
  // release, archive, `SHA256SUMS` and `EXPECTED.sha256` are left exactly as they were — and the notice is rendered from reviewed facts rather than from
  // whatever string an installed copy happens to carry. The release name is derived from the committed manifest for the same reason.
  const attribution = reviewedRuntimeAttribution();
  const manifest = attribution.manifest;
  const notice = noticeText(manifest, attribution.rows, files);
  const releaseDir = join(outputRoot, `${manifest.name}-${manifest.version}`);
  // `IC6.4`: read the payload from the commit, write the commit's bytes, and record how far the checkout had drifted from it. Divergence is
  // reported, not silently repaired: a working tree that differs from the commit is exactly the state this identity must not depend on.
  const blobs = committedBlobs(files);
  const divergent = [];

  rmSync(releaseDir, { recursive: true, force: true });
  mkdirSync(releaseDir, { recursive: true });
  for (const path of files) {
    const bytes = blobs.get(path);
    mkdirSync(dirname(join(releaseDir, path)), { recursive: true });
    writeFileSync(join(releaseDir, path), bytes);
    try {
      if (!readFileSync(resolve(ROOT, path)).equals(bytes)) divergent.push(path);
    } catch {
      divergent.push(path);
    }
  }
  writeFileSync(join(releaseDir, "NOTICE.md"), notice, "utf8");

  // Digests cover the release exactly as an adopter receives it, including the notice generated here.
  const shipped = [...files, "NOTICE.md"].sort();
  const entries = shipped.map((path) => [path, hashFile(join(releaseDir, path))]);
  const digest = hashList(entries);
  writeFileSync(
    join(releaseDir, "MANIFEST.sha256"),
    `${entries.map(([path, hash]) => `${hash}  ${path}`).join("\n")}\n`,
    "utf8",
  );
  const facts = releaseFacts(shipped, digest, identityKind);
  const factsBytes = `${JSON.stringify(facts, null, 2)}\n`;
  writeFileSync(join(releaseDir, "RELEASE.json"), factsBytes, "utf8");
  // The metadata identity is the digest of the shipped `RELEASE.json` bytes: an adopter recomputes it from the file they received.
  const metadataDigest = createHash("sha256").update(factsBytes).digest("hex");

  // The archive is a convenience: the digests are the identity, and they are computed from the directory it packages. It is built here, in
  // process, from the pinned ustar and stored-DEFLATE bytes above, so its bytes are a function of the payload alone — never of the host's
  // `tar`, its zlib build, its clock or its account. `D1`: the failure path is a **throw**, and `SHA256SUMS` is written only after the archive
  // exists, so the digest list always covers exactly three artefacts.
  const archive = join(outputRoot, `foundation-uno-${manifest.version}.tar.gz`);
  writeArchive({ directory: releaseDir, archivePath: archive, prefix: basename(releaseDir) });
  const sums = [
    `${digest}  RELEASE-DIGEST`,
    `${metadataDigest}  RELEASE-METADATA`,
    `${createHash("sha256").update(readFileSync(archive)).digest("hex")}  ${relative(outputRoot, archive).replaceAll("\\", "/")}`,
  ];
  writeFileSync(join(outputRoot, "SHA256SUMS"), `${sums.join("\n")}\n`, "utf8");
  // The expected identity travels beside the payload, so the value an adopter compares against is not one the payload can restate.
  writeExpectedIdentity(join(outputRoot, "EXPECTED.sha256"), facts, metadataDigest);

  return {
    releaseDir,
    archive,
    digest,
    metadataDigest,
    identityKind,
    files: shipped.length,
    facts,
    // `IC6.13`: how far *this host's* checkout had drifted from the commit. It is a fact about the machine, not about the candidate, so it travels
    // beside the payload — in the identity artifact a host publishes — and never inside the bytes the identity is computed from.
    hostDiagnostic: { workingTreeDivergence: divergent.length, divergentSample: divergent.slice(0, 10) },
  };
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(ROOT, "scripts/package-release.mjs")) {
  const result = packageRelease();
  console.log(`package-release: ${result.facts.name}@${result.facts.version}`);
  console.log(`package-release: ${result.files} files, digest ${result.digest}`);
  console.log(`package-release: ${result.releaseDir}`);
  console.log(`package-release: ${result.archive}`);
}
