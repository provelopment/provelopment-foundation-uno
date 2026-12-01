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
  UNO_DICTIONARY_REFERENCE_LOCALE,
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

/**
 * The dictionary one served Page receives.
 *
 * `ok: true` carries copy plus the provenance of the answer; `ok: false` is an **answer of its own** rather than a missing field: no dictionary of the
 * Page's locale exists, the Site's declared default has none either, and the reference set is not written in the Page's language. A Page cannot
 * present English interface copy as if it were a German translation, so a caller must handle this rather than render a substitute.
 */
export type UnoServingDictionary =
  | {
      readonly ok: true;
      readonly dictionary: UnoDictionary;
      /** The locale the dictionary is written in. Equal to the request's locale only for `exact`. */
      readonly localeTag: string;
      readonly source: UnoDictionarySource;
      /** True when this Site reworded at least one key. */
      readonly siteOverride: boolean;
    }
  | {
      readonly ok: false;
      readonly source: "unavailable";
      /** The locale the Page is published in, and the Site's declared default, so a diagnostic names both. */
      readonly requestedLocaleTag: string;
      readonly defaultLocale: string;
    };

/** One installation's loaded dictionaries and the diagnostics that produced them. */
interface UnoDictionaryInstallation {
  readonly shared: ReadonlyMap<string, UnoDictionary>;
  readonly overrides: ReadonlyMap<string, UnoDictionaryOverride>;
  readonly diagnostics: readonly UnoDictionaryDiagnostic[];
}

/**
 * The cache is keyed by the installation root, not by the process.
 *
 * A process-level single slot is only correct while exactly one installation is ever read. Verification plans two declaration states in one process, and
 * a host that serves two deployments would have answered the second with the first one's copy — the same class of cross-authority leak as a shared
 * Site. Keying by root makes the answer depend on what was read, and the bound keeps a pathological caller from growing it without limit.
 */
const INSTALLATIONS = new Map<string, UnoDictionaryInstallation>();
const INSTALLATION_LIMIT = 4;

/** Every diagnostic produced by the last load of one installation, so a gate can report what an operator must fix. */
export function readUnoDictionaryDiagnostics(root: string = process.cwd()): readonly UnoDictionaryDiagnostic[] {
  return INSTALLATIONS.get(root)?.diagnostics ?? Object.freeze([]);
}

/** Reset the installation caches. Used only by verification, which changes the authored files between phases. */
export function resetUnoDictionaryCache(root?: string): void {
  if (root === undefined) {
    INSTALLATIONS.clear();
    return;
  }
  INSTALLATIONS.delete(root);
}

/** Load one installation, once, and keep its diagnostics beside its maps. */
function loadInstallation(root: string): UnoDictionaryInstallation {
  const cached = INSTALLATIONS.get(root);
  if (cached !== undefined) return cached;

  const diagnostics: UnoDictionaryDiagnostic[] = [];
  const note = (entry: UnoDictionaryDiagnostic): void => {
    diagnostics.push(Object.freeze({ ...entry }));
  };

  /** Parse one enumerated file, reporting a read or parse failure as a bounded diagnostic rather than throwing. */
  const readJson = (entry: { readonly file: string }): unknown | null => {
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
  };

  const files = listUnoDictionaryFiles(root, UNO_DICTIONARY_DIRECTORY);

  const shared = new Map<string, UnoDictionary>();
  for (const entry of files) {
    if (entry.site !== null) continue;
    const parsed = readJson(entry);
    if (parsed === null) continue;
    const read = readUnoDictionary(parsed);
    if (!read.ok) {
      note({ file: entry.file, ...read.issue });
      continue;
    }
    shared.set(entry.locale, read.dictionary);
  }

  // An override with no shared dictionary of its locale is refused: it would otherwise be a Site publishing copy nobody wrote for it.
  const overrides = new Map<string, UnoDictionaryOverride>();
  for (const entry of files) {
    const site = entry.site;
    if (site === null) continue;
    const parsed = readJson(entry);
    if (parsed === null) continue;
    const read = readUnoDictionaryOverride(parsed);
    if (!read.ok) {
      note({ file: entry.file, ...read.issue });
      continue;
    }
    if (!shared.has(entry.locale)) {
      note({ file: entry.file, reason: "i18n:missing-key", key: entry.locale });
      continue;
    }
    overrides.set(`${site.facetId}/${site.siteId}/${entry.locale}`, read.override);
  }

  const installation: UnoDictionaryInstallation = Object.freeze({
    shared,
    overrides,
    diagnostics: Object.freeze(diagnostics),
  });
  if (INSTALLATIONS.size >= INSTALLATION_LIMIT) {
    const oldest = INSTALLATIONS.keys().next();
    if (!oldest.done) INSTALLATIONS.delete(oldest.value);
  }
  INSTALLATIONS.set(root, installation);
  return installation;
}



/** Every authored dictionary locale, sorted. Used by the report and by verification. */
export function listUnoDictionaryLocales(root: string = process.cwd()): readonly string[] {
  return Object.freeze([...loadInstallation(root).shared.keys()].sort());
}

/** Every Site override key, `"<facetId>/<siteId>/<locale>"`, sorted. */
export function listUnoDictionaryOverrides(root: string = process.cwd()): readonly string[] {
  return Object.freeze([...loadInstallation(root).overrides.keys()].sort());
}

/** The language a locale tag is written in, lowercased: `de-CH` → `de`. Used only to recognise the reference set's own language. */
function languageOf(localeTag: string): string {
  return localeTag.toLowerCase().split("-")[0] ?? "";
}

/**
 * The dictionary of one served Page.
 *
 * Order of answers, and nothing else:
 *
 *  - the **exact** locale, optionally reworded by this Site;
 *  - the Site's **declared** default locale, when the exact one is unauthored (a declared substitution, reported);
 *  - the compiled **reference** set, but only for a Page whose locale is written in the reference's own language — the reference is English, so
 *    answering an English Page with it is not a substitution, while answering a German Page with it would be exactly the silent mistranslation this
 *    contract exists to prevent;
 *  - otherwise **unavailable**, which a caller must handle rather than render.
 */
export function readUnoServingDictionary(input: {
  readonly facetId: string;
  readonly siteId: string;
  readonly localeTag: string;
  readonly defaultLocale: string;
  readonly root?: string;
}): UnoServingDictionary {
  const root = input.root ?? process.cwd();
  const installation = loadInstallation(root);

  const compose = (locale: string, source: UnoDictionarySource): UnoServingDictionary | null => {
    const base = installation.shared.get(locale);
    if (base === undefined) return null;
    const override = installation.overrides.get(`${input.facetId}/${input.siteId}/${locale}`);
    return Object.freeze({
      ok: true as const,
      dictionary: override === undefined ? base : applyUnoDictionaryOverride(base, override),
      localeTag: locale,
      source,
      siteOverride: override !== undefined,
    });
  };

  const exactLocale = input.localeTag.toLowerCase();
  const exact = compose(exactLocale, "exact");
  if (exact !== null) return exact;

  // `F6.8`: the declared default may answer **only** in the same language as the Page. A substitution inside one language
  // (`de-CH` answered by a `de-DE` default) is a declared, reported borrowing of copy that says the same things in the same
  // words' language; a substitution across languages is English chrome on a German Page, which no visitor can tell from an
  // authored translation. That is exactly the silent mistranslation this contract exists to prevent, so it is refused here
  // rather than published and merely reported.
  const declaredDefault = input.defaultLocale.toLowerCase();
  const sameLanguage = languageOf(declaredDefault) === languageOf(exactLocale);
  const fallback = declaredDefault === exactLocale || !sameLanguage ? null : compose(declaredDefault, "default");
  if (fallback !== null) return fallback;

  if (languageOf(exactLocale) === languageOf(UNO_DICTIONARY_REFERENCE_LOCALE)) {
    return Object.freeze({
      ok: true as const,
      dictionary: UNO_DICTIONARY_REFERENCE,
      localeTag: UNO_DICTIONARY_REFERENCE_LOCALE,
      source: "reference" as const,
      siteOverride: false,
    });
  }

  return Object.freeze({
    ok: false as const,
    source: "unavailable" as const,
    requestedLocaleTag: exactLocale,
    defaultLocale: declaredDefault,
  });
}
