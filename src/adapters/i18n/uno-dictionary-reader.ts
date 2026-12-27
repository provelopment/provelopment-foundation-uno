/**
 * Foundation Uno — the bounded reader for authored dictionaries (`F4`).
 *
 * WHAT THIS IS. The one adapter that touches `deployment/i18n/`: it enumerates the files whose names are locale keys, and it reads one of them
 * within a declared byte ceiling. It parses nothing, validates nothing and decides nothing.
 *
 * WHY IT IS AN ADAPTER. `tests/architecture/u01-boundaries.test.mjs` confines filesystem access to named readers, so that "which code can read a
 * file" is a reviewed list rather than a habit. A dictionary is authored content, so it belongs on that list — as a reader, not as a second
 * authority: the composition root still decides which Site and locale a dictionary answers for.
 *
 * WHAT IT REFUSES. Anything that is not a directory entry with a locale-shaped name, a file above the ceiling, and anything that cannot be read at
 * all. Every refusal is one closed reason and never a throw on a request path.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/** The declared ceiling for one dictionary file. */
export const UNO_DICTIONARY_FILE_LIMIT = 256 * 1024;

/** One file the reader found: its relative path, the locale it is named after, and the Site it overrides, if any. */
export interface UnoDictionaryFileEntry {
  readonly file: string;
  readonly locale: string;
  readonly site: { readonly facetId: string; readonly siteId: string } | null;
}

/** The tagged read result. */
export type UnoDictionaryFileRead =
  | { readonly ok: true; readonly text: string }
  | { readonly ok: false; readonly reason: "i18n:file-too-large" | "i18n:file-unreadable" };

/** A locale key: lowercase ASCII subtags, the same shape a locale path key has. */
const LOCALE_KEY = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/u;

/** A Site identifier: the same token the manifest and the presentation use. */
const SITE_ID = /^[a-z0-9][a-z0-9._-]{0,63}$/u;

/** The default dictionary zone, spelled with literal segments so the build's static tracer carries it (`UNO-HOST-01B`). */
const UNO_DEFAULT_DICTIONARY_DIRECTORY = "deployment/i18n";
const UNO_DEFAULT_DICTIONARY_PREFIX = `${UNO_DEFAULT_DICTIONARY_DIRECTORY}/`;

/** The subdirectories of one directory, by name. An unreadable directory is simply empty. */
function subdirectories(directory: string): readonly string[] {
  try {
    return readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

/** The locale-named files of one directorory, sorted. */
function localeFiles(directory: string): readonly string[] {
  try {
    return readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
      .map((entry) => entry.name.slice(0, -".json".length))
      .filter((name) => LOCALE_KEY.test(name))
      .sort();
  } catch {
    return [];
  }
}

/**
 * Enumerate every dictionary file under one root, shared dictionaries first, then Site overrides.
 *
 * The directory it is given is relative to the root (`deployment/i18n`), so the returned `file` values are the same relative paths a diagnostic
 * can name to an operator without ever revealing an installation path.
 */
export function listUnoDictionaryFiles(root: string, directory: string): readonly UnoDictionaryFileEntry[] {
  const isDefault = directory === UNO_DEFAULT_DICTIONARY_DIRECTORY;
  const base = isDefault ? join(root, "deployment", "i18n") : join(root, directory);
  const entries: UnoDictionaryFileEntry[] = [];
  for (const locale of localeFiles(base)) {
    entries.push(Object.freeze({ file: `${directory}/${locale}.json`, locale, site: null }));
  }
  const sitesDirectory = isDefault ? join(root, "deployment", "i18n", "sites") : join(base, "sites");
  for (const facetId of subdirectories(sitesDirectory)) {
    if (!SITE_ID.test(facetId)) continue;
    for (const siteId of subdirectories(join(sitesDirectory, facetId))) {
      if (!SITE_ID.test(siteId)) continue;
      const siteDirectory = join(sitesDirectory, facetId, siteId);
      for (const locale of localeFiles(siteDirectory)) {
        entries.push(
          Object.freeze({
            file: `${directory}/sites/${facetId}/${siteId}/${locale}.json`,
            locale,
            site: Object.freeze({ facetId, siteId }),
          }),
        );
      }
    }
  }
  return Object.freeze(entries);
}

/** Read one enumerated file as text, within the ceiling. */
export function readUnoDictionaryFile(root: string, file: string): UnoDictionaryFileRead {
  try {
    const target = file.startsWith(UNO_DEFAULT_DICTIONARY_PREFIX)
      ? join(root, "deployment", "i18n", ...file.slice(UNO_DEFAULT_DICTIONARY_PREFIX.length).split("/"))
      : join(root, file);
    const info = statSync(target);
    if (!info.isFile() || info.size > UNO_DICTIONARY_FILE_LIMIT) {
      return Object.freeze({ ok: false, reason: "i18n:file-too-large" as const });
    }
    return Object.freeze({ ok: true, text: readFileSync(target, "utf8") });
  } catch {
    return Object.freeze({ ok: false, reason: "i18n:file-unreadable" as const });
  }
}
