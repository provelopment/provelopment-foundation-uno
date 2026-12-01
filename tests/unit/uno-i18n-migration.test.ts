/**
 * Foundation Uno — the dictionary migration audit and the language rule (`F6.8`).
 *
 * WHAT THIS PROVES. Two rules an upgrade depends on. First, a substitution is only ever allowed **inside one language**: a `de-AT`
 * Page may be answered by the Site's declared `de-CH` default and is told so, while a German Page is never answered by an English
 * dictionary — English chrome on a German Page is a mistranslation no visitor can detect. Second, an older dictionary does not degrade
 * silently: the audit names, per file, the exact keys it lacks, so the operator supplies words instead of the product inventing them.
 */
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { auditUnoDictionaries } from "../../scripts/uno-i18n-migration.mjs";
import { UNO_DICTIONARY_CATALOGUE } from "../../src/core/i18n/uno-dictionary";
import { readUnoServingDictionary, resetUnoDictionaryCache } from "../../src/config/uno-dictionaries";

type CatalogueKey = keyof typeof UNO_DICTIONARY_CATALOGUE;

const KEYS = Object.keys(UNO_DICTIONARY_CATALOGUE) as readonly CatalogueKey[];

/** A complete dictionary whose every value is a distinct, obviously synthetic wording with its own placeholders. */
const complete = (marker: string): Record<string, string> =>
  Object.fromEntries(
    KEYS.map((key) => [
      key,
      [`${marker} ${key}`, ...UNO_DICTIONARY_CATALOGUE[key].map((token) => `{${token}}`)].join(" "),
    ]),
  );

let root = "";
const siteOverride = join("deployment", "i18n", "sites", "foundation", "main", "de-ch.json");
const germanFile = join("deployment", "i18n", "de-ch.json");

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "uno-i18n-"));
  mkdirSync(join(root, "deployment", "i18n", "sites", "foundation", "main"), { recursive: true });
  writeFileSync(join(root, germanFile), JSON.stringify(complete("de"), null, 2));
  writeFileSync(join(root, "deployment", "i18n", "en-001.json"), JSON.stringify(complete("en"), null, 2));
  writeFileSync(join(root, siteOverride), JSON.stringify({ "nav.primary": "Hauptnavigation" }, null, 2));
  resetUnoDictionaryCache(root);
});

afterAll(() => {
  resetUnoDictionaryCache(root);
  rmSync(root, { recursive: true, force: true });
});

describe("the dictionary language rule", () => {
  const ask = (localeTag: string, defaultLocale: string) =>
    readUnoServingDictionary({ facetId: "foundation", siteId: "main", localeTag, defaultLocale, root });

  it("answers the exact locale, with this Site's own wording", () => {
    const exact = ask("de-CH", "en-001");
    expect(exact.ok).toBe(true);
    if (!exact.ok) return;
    expect(exact.source).toBe("exact");
    expect(exact.siteOverride).toBe(true);
    expect(exact.dictionary["nav.primary"]).toBe("Hauptnavigation");
    expect(exact.dictionary["contact.labelPhone"]).toBe("de contact.labelPhone");
  });

  it("lets a declared default answer inside one language, and says which locale did", () => {
    const regional = ask("de-AT", "de-CH");
    expect(regional.ok).toBe(true);
    if (!regional.ok) return;
    expect(regional.source).toBe("default");
    expect(regional.localeTag).toBe("de-ch");
  });

  it("refuses a substitution across languages instead of publishing English chrome", () => {
    const german = ask("de-AT", "en-001");
    expect(german.ok).toBe(false);
    if (german.ok) return;
    expect(german.source).toBe("unavailable");
    expect(german.requestedLocaleTag).toBe("de-at");
    expect(german.defaultLocale).toBe("en-001");
    expect(ask("fr-FR", "de-CH").ok).toBe(false);
  });

  it("answers an English Page from the compiled reference only inside its own language", () => {
    const english = ask("en-002", "de-CH");
    expect(english.ok).toBe(true);
    if (!english.ok) return;
    expect(english.localeTag).toBe("en-001");
  });
});

describe("the migration audit", () => {
  it("reports a complete installation as complete, measuring against the runtime catalogue", () => {
    const report = auditUnoDictionaries({ root, keys: KEYS });
    expect(report.catalogueSize).toBe(KEYS.length);
    expect(report.complete).toBe(true);
    expect(report.files.map((file: { file: string }) => file.file)).toEqual([
      "deployment/i18n/de-ch.json",
      "deployment/i18n/en-001.json",
      "deployment/i18n/sites/foundation/main/de-ch.json",
    ]);
  });

  it("names the exact keys an older dictionary lacks, and invents none", () => {
    const stale = complete("de");
    delete stale["contact.labelPhone"];
    delete stale["business.closed"];
    writeFileSync(join(root, germanFile), JSON.stringify(stale, null, 2));
    const report = auditUnoDictionaries({ root, keys: KEYS });
    const german = report.files.find((file: { file: string }) => file.file === "deployment/i18n/de-ch.json");
    expect(report.complete).toBe(false);
    expect([...(german?.missing ?? [])].sort()).toEqual(["business.closed", "contact.labelPhone"]);
    expect(german?.unknown).toEqual([]);
    // The audit offers no wording of its own: a missing key is a name, never a substitute sentence.
    expect(Object.keys(german ?? {})).not.toContain("replacement");
    writeFileSync(join(root, germanFile), JSON.stringify(complete("de"), null, 2));
  });

  it("refuses a key the product does not say, in a dictionary and in a Site override alike", () => {
    const extra = { ...complete("de"), "made.up": "Nicht erfunden" };
    writeFileSync(join(root, germanFile), JSON.stringify(extra, null, 2));
    writeFileSync(join(root, siteOverride), JSON.stringify({ "nav.primary": "Hauptnavigation", invented: "x" }, null, 2));
    const report = auditUnoDictionaries({ root, keys: KEYS });
    const german = report.files.filter((file: { locale: string }) => file.locale === "de-ch");
    expect(german.every((file: { complete: boolean }) => file.complete === false)).toBe(true);
    expect(german.every((file: { unknown: readonly string[] }) => file.unknown.length === 1)).toBe(true);
    writeFileSync(join(root, germanFile), JSON.stringify(complete("de"), null, 2));
    writeFileSync(join(root, siteOverride), JSON.stringify({ "nav.primary": "Hauptnavigation" }, null, 2));
  });
});
