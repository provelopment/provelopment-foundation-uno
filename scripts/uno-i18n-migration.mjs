/**
 * Foundation Uno — the dictionary migration audit (`F6.8`).
 *
 * WHAT THIS IS. The one place that answers the operator's question after an upgrade: *which keys must I add to the dictionaries I
 * already wrote?* A dictionary is complete by contract — a missing key refuses the whole file, so an older dictionary does not
 * silently degrade, it stops serving. That is the safe behaviour, and by itself it is not a migration path: an operator facing a
 * refused Page needs the exact list. This audit produces it, per file, without inventing a single word.
 *
 * WHAT IT IS NOT. It does not translate, fill a gap, or judge a translation. It never writes a file, never reads a value it does not
 * have to, and never names an installation path: every file it reports is the relative path an operator can open.
 *
 * WHY IT TAKES THE CATALOGUE AS AN ARGUMENT. The catalogue is TypeScript core; this script runs on plain Node in the workflow. Passing
 * the keys in keeps the audit a leaf, so it can be used by a gate, by a release script or by an operator without dragging the
 * application graph into the process.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** A locale-shaped file name, the same rule the dictionary reader applies. */
const LOCALE_KEY = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/u;

/** A Site identifier, the same rule the manifest and the presentation use. */
const SITE_ID = /^[a-z0-9][a-z0-9._-]{0,63}$/u;

/** One authored file, as the audit sees it. `partial` is true for a Site override, which is a layer rather than a dictionary. */
function auditFile(root, file, locale, site, keys, optionalKeys, partial) {
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(join(root, file), "utf8"));
  } catch {
    return Object.freeze({ file, locale, site, complete: false, partial, reason: "i18n:unreadable", missing: [], unknown: [] });
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return Object.freeze({ file, locale, site, complete: false, partial, reason: "i18n:not-object", missing: [], unknown: [] });
  }
  const present = new Set(Object.keys(parsed));
  // An optional key that is absent is not missing: the runtime contract accepts the dictionary without it, so the audit must agree, or an
  // operator would be told to repair a file that is already valid. A key that is present is judged exactly as the runtime judges it.
  const missing = keys.filter((key) => !optionalKeys.includes(key) && !present.has(key));
  const unknown = [...present].filter((key) => !keys.includes(key)).sort();
  // A shared dictionary must be complete; a Site override is a partial layer by design and only has to name real keys — but it may
  // never name a key the catalogue does not have, because that would be copy for a word the product does not say.
  const complete = unknown.length === 0 && (partial || missing.length === 0);
  return Object.freeze({
    file,
    locale,
    site,
    complete,
    partial,
    missing: Object.freeze(missing),
    unknown: Object.freeze(unknown),
  });
}

/** The locale-named `.json` files of one directory, sorted. */
function localeFiles(directory) {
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

/** The subdirectory names of one directory, sorted. An unreadable directory is empty. */
function subdirectories(directory) {
  try {
    return readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

/**
 * Audit every authored dictionary and Site override of one installation.
 *
 * `keys` is the catalogue's own key list, so the audit and the runtime contract can never disagree about what "complete" means.
 * `optionalKeys` are the catalogue keys a dictionary may omit; they are listed here rather than subtracted from `keys`, because a key that is
 * present must still be recognised as one the catalogue declares.
 */
export function auditUnoDictionaries({ root, keys, optionalKeys = [], directory = "deployment/i18n" }) {
  const base = join(root, directory);
  const files = [];
  for (const locale of localeFiles(base)) {
    files.push(auditFile(root, `${directory}/${locale}.json`, locale, null, keys, optionalKeys, false));
  }
  const sites = join(base, "sites");
  for (const facetId of subdirectories(sites)) {
    if (!SITE_ID.test(facetId)) continue;
    for (const siteId of subdirectories(join(sites, facetId))) {
      if (!SITE_ID.test(siteId)) continue;
      const siteDirectory = join(sites, facetId, siteId);
      for (const locale of localeFiles(siteDirectory)) {
        files.push(
          auditFile(
            root,
            `${directory}/sites/${facetId}/${siteId}/${locale}.json`,
            locale,
            { facetId, siteId },
            keys,
            optionalKeys,
            true,
          ),
        );
      }
    }
  }
  return Object.freeze({
    catalogueSize: keys.length,
    optionalKeys: Object.freeze([...optionalKeys]),
    files: Object.freeze(files),
    complete: files.every((file) => file.complete),
  });
}
