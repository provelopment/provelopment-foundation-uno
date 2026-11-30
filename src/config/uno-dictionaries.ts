/**
 * Foundation Uno — the authored dictionaries and their Site overrides (`F4`).
 *
 * WHAT THIS IS. The composition-root reader for `deployment/i18n/`: one complete dictionary per authored locale (`<locale-tag>.json`), and an
 * optional per-Site override (`sites/<facetId>/<siteId>/<locale-tag>.json`) that rewords some keys for one Site without becoming a second
 * authority for the others.
 *
 * THE THREE ANSWERS, AND WHY THEY ARE THREE. A served Page asks for the dictionary of the exact locale it is published in:
 *
 *   `exact`     — that locale's own dictionary, optionally reworded by this Site's override. The only answer a supported locale of a verified
 *                 deployment can receive.
 *   `default`   — the **declared** default locale of the Site, when this locale has no dictionary. Reported as a substitution, never presented
 *                 as a translation, and refused by a gate.
 *   `reference` — the English set compiled into the product, used only when the deployment authors no dictionary at all, so an installation that
 *                 has not migrated from `F3` still renders. Also reported.
 *
 * NOTHING IS INFERRED. `de-ch` is not given `de`'s dictionary and a language subtag never selects copy: an absent dictionary is answered by a
 * *declared* locale, and the caller is told which one answered.
 *
 * BOUNDED AND CACHED. Files are read once per process, bounded by a byte ceiling, and a malformed file becomes a diagnostic with a closed reason
 * rather than a throw on a request path.
 */
import {
  listUnoDictionaryFiles,
  readUnoDictionaryFile,
  UNO_DICTIONARY_FILE_LIMIT,
} from "../adapters/i18n/uno-dictionary-reader";

import {
  UNO_DICTIONARY_REFERENCE,
  applyUnoDictionaryOverride,
  readUnoDictionary,
  readUnoDictionaryOverride,
  type UnoDictionary,
  type UnoDictionaryOverride,
  type UnoDictionaryRefusal,
} from "../core/i18n/uno-dictionary";

/** The directory, relative to the working directory, that authored dictionaries live in. */
export const UNO_DICTIONARY_DIRECTORY = "deployment/i18n";

/** Declared bounds, owned by the reader and re-exported so a report can state them. */
export { UNO_DICTIONARY_FILE_LIMIT };

/** The closed reasons a dictionary file can be refused. */
export type UnoDictionaryFileRefusal = UnoDictionaryRefusal | "i18n:file-too-large" | "i18n:file-unreadable";

/** One diagnostic: the file (never its content) and the closed reason. */
export interface UnoDictionaryDiagnostic {
  readonly file: string;
  readonly reason: UnoDictionaryFileRefusal;
  readonly key?: string;
}

/** Which locale's dictionary answered one request. */
export type UnoDictionarySource = "exact" | "default" | "reference";

/** The dictionary of one served Page, with the provenance of the answer. */
export interface UnoServingDictionary {
  readonly dictionary: UnoDictionary;
  /** The locale the dictionary is written in. Equal to the request's locale only for `exact`. */
  readonly localeTag: string;
  readonly source: UnoDictionarySource;
  /** True when this Site reworded at least one key. */
  readonly siteOverride: boolean;
}

/** Every diagnostic produced by the last load, so a gate can report what an operator must fix. */
let diagnostics: readonly UnoDictionaryDiagnostic[] = Object.freeze([]);

/** The shared dictionaries by locale, or `null` before the first load. */
let shared: ReadonlyMap<string, UnoDictionary> | null = null;

/** The Site overrides, keyed `"<facetId>/<siteId>/<locale>"`. */
let overrides: ReadonlyMap<string, UnoDictionaryOverride> | null = null;

/** One diagnostic, appended to the run's list. */
function note(entry: UnoDictionaryDiagnostic): void {
  diagnostics = [...diagnostics, Object.freeze({ ...entry })];
}

/** Parse one enumerated file, reporting a read or parse failure as a bounded diagnostic rather than throwing. */
function readJson(root: string, entry: { readonly file: string; readonly locale: string }): unknown | null {
  const read = readUnoDictionaryFile(root, entry.file);
  if (!read.ok) {
    note({ file: entry.file, reason: read.reason });
    return null;
  }
  try {
    return JSON.parse(read.text) as unknown;
  } catch {
    note({ file: entry.file, reason: "i18n:not-object" });
    return null;
  }
}

/** Load every shared dictionary, once per process. */
function loadShared(root: string): ReadonlyMap<string, UnoDictionary> {
  if (shared !== null) return shared;
  const loaded = new Map<string, UnoDictionary>();
  for (const entry of listUnoDictionaryFiles(root, UNO_DICTIONARY_DIRECTORY)) {
    if (entry.site !== null) continue;
    const parsed = readJson(root, entry);
    if (parsed === null) continue;
    const read = readUnoDictionary(parsed);
    if (!read.ok) {
      note({ file: entry.file, ...read.issue });
      continue;
    }
    loaded.set(entry.locale, read.dictionary);
  }
  shared = loaded;
  return loaded;
}

/**
 * Load every Site override, once per process.
 *
 * An override is keyed by the Site it belongs to and the locale it rewords, and an override with no shared dictionary of that locale is refused:
 * it would otherwise be a Site publishing copy nobody wrote for it.
 */
function loadOverrides(
  root: string,
  dictionaries: ReadonlyMap<string, UnoDictionary>,
): ReadonlyMap<string, UnoDictionaryOverride> {
  if (overrides !== null) return overrides;
  const loaded = new Map<string, UnoDictionaryOverride>();
  for (const entry of listUnoDictionaryFiles(root, UNO_DICTIONARY_DIRECTORY)) {
    const site = entry.site;
    if (site === null) continue;
    const parsed = readJson(root, entry);
    if (parsed === null) continue;
    const read = readUnoDictionaryOverride(parsed);
    if (!read.ok) {
      note({ file: entry.file, ...read.issue });
      continue;
    }
    if (!dictionaries.has(entry.locale)) {
      note({ file: entry.file, reason: "i18n:missing-key", key: entry.locale });
      continue;
    }
    loaded.set(`${site.facetId}/${site.siteId}/${entry.locale}`, read.override);
  }
  overrides = loaded;
  return loaded;
}


/** Every authored dictionary locale, sorted. Used by the report and by verification. */
export function listUnoDictionaryLocales(root: string = process.cwd()): readonly string[] {
  return Object.freeze([...loadShared(root).keys()].sort());
}

/** Every Site override key, `"<facetId>/<siteId>/<locale>"`, sorted. */
export function listUnoDictionaryOverrides(root: string = process.cwd()): readonly string[] {
  const dictionaries = loadShared(root);
  return Object.freeze([...loadOverrides(root, dictionaries).keys()].sort());
}

/** Every diagnostic from the last load: a file name and a closed reason, never a value. */
export function readUnoDictionaryDiagnostics(): readonly UnoDictionaryDiagnostic[] {
  return diagnostics;
}

/** Reset the process-level caches. Used only by verification, which changes the authored files between phases. */
export function resetUnoDictionaryCache(): void {
  shared = null;
  overrides = null;
  diagnostics = Object.freeze([]);
}

/**
 * The dictionary of one served Page.
 *
 * `defaultLocale` is the **declared** default of the Site being served, never a guess: it is the one substitution this contract permits, and it is
 * reported as `source: "default"` so a caller can tell a translation from a fallback.
 */
export function readUnoServingDictionary(input: {
  readonly facetId: string;
  readonly siteId: string;
  readonly localeTag: string;
  readonly defaultLocale: string;
  readonly root?: string;
}): UnoServingDictionary {
  const root = input.root ?? process.cwd();
  const dictionaries = loadShared(root);
  const siteOverrides = loadOverrides(root, dictionaries);

  const compose = (locale: string, source: UnoDictionarySource): UnoServingDictionary | null => {
    const base = dictionaries.get(locale);
    if (base === undefined) return null;
    const override = siteOverrides.get(`${input.facetId}/${input.siteId}/${locale}`);
    return Object.freeze({
      dictionary: override === undefined ? base : applyUnoDictionaryOverride(base, override),
      localeTag: locale,
      source,
      siteOverride: override !== undefined,
    });
  };

  const exactLocale = input.localeTag.toLowerCase();
  const exact = compose(exactLocale, "exact");
  if (exact !== null) return exact;

  const declaredDefault = input.defaultLocale.toLowerCase();
  const fallback = declaredDefault === exactLocale ? null : compose(declaredDefault, "default");
  if (fallback !== null) return fallback;

  return Object.freeze({
    dictionary: UNO_DICTIONARY_REFERENCE,
    localeTag: "en",
    source: "reference",
    siteOverride: false,
  });
}
