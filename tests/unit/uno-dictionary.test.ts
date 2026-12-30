/**
 * Foundation Uno — the localization contract suite (`F4`).
 *
 * The dictionary, the preference and the destination planner are three separate contracts, so they are tested separately: a catalogue that refuses an
 * incomplete translation, a resolver that only ever answers with a *declared* locale, and a planner that only ever offers what the publication proved.
 */
import { describe, expect, it } from "vitest";

import { planUnoLanguageOptions } from "../../src/application/plan-uno-language-options";
import {
  UNO_DICTIONARY_CATALOGUE,
  UNO_DICTIONARY_OPTIONAL_KEYS,
  UNO_DICTIONARY_REFERENCE,
  UNO_DICTIONARY_REFERENCE_LOCALE,
  UNO_DICTIONARY_REQUIRED_KEYS,
  applyUnoDictionaryOverride,
  formatUnoDictionaryTemplate,
  formatUnoDictionaryText,
  readUnoDictionary,
  readUnoDictionaryOverride,
  resolveUnoLanguageLabels,
  unoDictionaryPlaceholders,
  unoLanguageEndonym,
  type UnoDictionary,
  type UnoDictionaryKey,
} from "../../src/core/i18n/uno-dictionary";
import {
  UNO_LANGUAGE_COOKIE,
  readUnoLanguageCookie,
  resolveUnoLanguagePreference,
} from "../../src/core/i18n/uno-language-preference";

/** The reference set, re-typed as a plain record so a test can mutate one key without lying to the compiler. */
const reference = (): Record<string, string> => ({ ...UNO_DICTIONARY_REFERENCE });

describe("the dictionary catalogue", () => {
  it("declares every key the product ships words for, and the reference set supplies all of them", () => {
    const keys = Object.keys(UNO_DICTIONARY_CATALOGUE) as UnoDictionaryKey[];
    expect(keys.length).toBeGreaterThanOrEqual(40);
    expect(Object.keys(UNO_DICTIONARY_REFERENCE).sort()).toEqual([...keys].sort());
    const read = readUnoDictionary(UNO_DICTIONARY_REFERENCE);
    expect(read.ok, read.ok ? "" : read.issue.reason).toBe(true);
  });

  it("refuses an incomplete translation, naming the first missing key", () => {
    const partial = reference();
    delete partial["carousel.next"];
    expect(readUnoDictionary(partial)).toEqual({
      ok: false,
      issue: { reason: "i18n:missing-key", key: "carousel.next" },
    });
  });

  it("refuses an unknown key rather than ignoring it", () => {
    const extra = { ...reference(), "carousel.play": "Play" };
    expect(readUnoDictionary(extra)).toEqual({
      ok: false,
      issue: { reason: "i18n:unknown-key", key: "carousel.play" },
    });
  });

  it("refuses malformed copy and a translation that lost or renamed a placeholder", () => {
    const empty = { ...reference(), "notFound.title": "  " };
    expect(readUnoDictionary(empty)).toEqual({
      ok: false,
      issue: { reason: "i18n:invalid-text", key: "notFound.title" },
    });
    const dropped = { ...reference(), "carousel.position": "Bild" };
    expect(readUnoDictionary(dropped)).toEqual({
      ok: false,
      issue: { reason: "i18n:placeholder-mismatch", key: "carousel.position" },
    });
    const renamed = { ...reference(), "video.activate": "Video von {anbieter} laden" };
    expect(readUnoDictionary(renamed)).toEqual({
      ok: false,
      issue: { reason: "i18n:placeholder-mismatch", key: "video.activate" },
    });
    const hostile = { ...reference(), "notFound.body": "line\nbreak" };
    expect(readUnoDictionary(hostile)).toEqual({
      ok: false,
      issue: { reason: "i18n:invalid-text", key: "notFound.body" },
    });
    expect(readUnoDictionary(null)).toEqual({ ok: false, issue: { reason: "i18n:not-object" } });
    expect(readUnoDictionary([])).toEqual({ ok: false, issue: { reason: "i18n:not-object" } });
  });

  it("accepts a complete override, and refuses one that is malformed or names no known key", () => {
    const accepted = readUnoDictionaryOverride({ "carousel.next": "Weiter" });
    expect(accepted).toEqual({ ok: true, override: { "carousel.next": "Weiter" } });
    expect(readUnoDictionaryOverride({ "carousel.next": "" })).toEqual({
      ok: false,
      issue: { reason: "i18n:invalid-text", key: "carousel.next" },
    });
    expect(readUnoDictionaryOverride({ "carousel.forward": "Weiter" })).toEqual({
      ok: false,
      issue: { reason: "i18n:unknown-key", key: "carousel.forward" },
    });
    expect(readUnoDictionaryOverride("Weiter")).toEqual({ ok: false, issue: { reason: "i18n:invalid-override" } });
  });

  it("lays an override over the shared set, leaving every other key intact", () => {
    const base: UnoDictionary = UNO_DICTIONARY_REFERENCE;
    const merged = applyUnoDictionaryOverride(base, { "carousel.next": "Weiter" });
    expect(merged["carousel.next"]).toBe("Weiter");
    expect(merged["carousel.previous"]).toBe(base["carousel.previous"]);
    expect(base["carousel.next"]).toBe("Next image");
  });

  it("formats a bound without re-scanning the substituted value", () => {
    expect(formatUnoDictionaryText(UNO_DICTIONARY_REFERENCE, "carousel.position", { index: 2, count: 5 })).toBe(
      "Image 2 of 5",
    );
    expect(formatUnoDictionaryText(UNO_DICTIONARY_REFERENCE, "contact.lengthHint", { count: 4000 })).toBe(
      "Up to 4000 characters.",
    );
    // A value that itself contains braces is text, not a second placeholder.
    const tricky = applyUnoDictionaryOverride(UNO_DICTIONARY_REFERENCE, { "video.openOn": "Open {provider}" });
    expect(formatUnoDictionaryText(tricky, "video.openOn", { provider: "{count}" })).toBe("Open {count}");
    // An absent value stays visibly a token rather than becoming an empty sentence.
    expect(formatUnoDictionaryText(UNO_DICTIONARY_REFERENCE, "carousel.position", {})).toBe("Image {index} of {count}");
  });

  it("finds every placeholder of a string exactly once", () => {
    expect(unoDictionaryPlaceholders("Image {index} of {count}")).toEqual(["count", "index"]);
    expect(unoDictionaryPlaceholders("No braces here")).toEqual([]);
  });

  // `F6.13`: the one formatting rule replaces **every** occurrence, so a translation that repeats a placeholder — which is a legitimate
  // sentence in many languages — is not printed with a literal brace in the middle of it.
  it("replaces every occurrence of a repeated placeholder, and floors a number", () => {
    expect(formatUnoDictionaryTemplate("Bild {index} von {count} — das {index}. Bild", { index: 2, count: 3 })).toBe(
      "Bild 2 von 3 — das 2. Bild",
    );
    expect(formatUnoDictionaryTemplate("{count} von {count}", { count: 7.9 })).toBe("7 von 7");
    // The dictionary-shaped entry point and the template rule are one rule, not two.
    expect(
      formatUnoDictionaryText(
        applyUnoDictionaryOverride(UNO_DICTIONARY_REFERENCE, {
          "carousel.position": "Bild {index} von {count} ({index}/{count})",
        }),
        "carousel.position",
        { index: 1, count: 2 },
      ),
    ).toBe("Bild 1 von 2 (1/2)");
  });
});

describe("the language preference", () => {
  const offered = Object.freeze([
    { localeTag: "en-001", href: "https://uno.example/en-001" },
    { localeTag: "de-CH", href: "https://uno.example/de-ch" },
  ]);
  const declared = Object.freeze({ en: "en-001", de: "de-CH" });

  it("reads one cookie value, and refuses a duplicated or oversized one", () => {
    expect(readUnoLanguageCookie(`${UNO_LANGUAGE_COOKIE}=de-CH`)).toBe("de-CH");
    expect(readUnoLanguageCookie(`other=1; ${UNO_LANGUAGE_COOKIE}=de-CH; more=2`)).toBe("de-CH");
    expect(readUnoLanguageCookie(`${UNO_LANGUAGE_COOKIE}=a; ${UNO_LANGUAGE_COOKIE}=b`)).toBeNull();
    expect(readUnoLanguageCookie(`${UNO_LANGUAGE_COOKIE}=`)).toBeNull();
    expect(readUnoLanguageCookie(`${UNO_LANGUAGE_COOKIE}=${"x".repeat(300)}`)).toBeNull();
    expect(readUnoLanguageCookie(undefined)).toBeNull();
    expect(readUnoLanguageCookie(42)).toBeNull();
  });

  it("prefers an explicit saved choice, then the header, then the declared default", () => {
    expect(
      resolveUnoLanguagePreference({
        offered,
        declared,
        defaultLocale: "en-001",
        cookie: `${UNO_LANGUAGE_COOKIE}=de-CH`,
        acceptLanguage: "en-GB,en;q=0.9",
      }),
    ).toEqual({ status: "saved", localeTag: "de-CH" });
    expect(
      resolveUnoLanguagePreference({ offered, declared, defaultLocale: "en-001", cookie: null, acceptLanguage: "de-CH,de;q=0.9" }),
    ).toEqual({ status: "header", localeTag: "de-CH" });
    expect(
      resolveUnoLanguagePreference({ offered, declared, defaultLocale: "en-001", cookie: null, acceptLanguage: "fr-FR" }),
    ).toEqual({ status: "default", localeTag: "en-001" });
  });

  it("honours the declared short-locale mapping rather than guessing a region", () => {
    // `de` maps to `de-CH` because the Site said so, not because `de-CH` happens to be the only German locale it publishes.
    expect(
      resolveUnoLanguagePreference({ offered, declared, defaultLocale: "en-001", cookie: null, acceptLanguage: "de" }),
    ).toEqual({ status: "header", localeTag: "de-CH" });
    // Without that declaration, a bare language names nothing: it is not silently widened to the one German locale on offer.
    expect(
      resolveUnoLanguagePreference({ offered, declared: {}, defaultLocale: "en-001", cookie: null, acceptLanguage: "de" }),
    ).toEqual({ status: "default", localeTag: "en-001" });
    // Exact tags still match without a declaration.
    expect(
      resolveUnoLanguagePreference({ offered, declared: {}, defaultLocale: "en-001", cookie: null, acceptLanguage: "de-CH" }),
    ).toEqual({ status: "header", localeTag: "de-CH" });
  });

  it("ignores a stale saved choice that names nothing on offer, and never forces it", () => {
    expect(
      resolveUnoLanguagePreference({
        offered,
        declared,
        defaultLocale: "en-001",
        cookie: `${UNO_LANGUAGE_COOKIE}=fr-FR`,
        acceptLanguage: "de",
      }),
    ).toEqual({ status: "header", localeTag: "de-CH" });
  });

  it("ranks the header by quality and keeps the visitor's order on a tie", () => {
    expect(
      resolveUnoLanguagePreference({
        offered,
        declared,
        defaultLocale: "en-001",
        cookie: null,
        acceptLanguage: "en;q=0.4, de;q=0.9",
      }),
    ).toEqual({ status: "header", localeTag: "de-CH" });
    const three = Object.freeze([
      ...offered,
      { localeTag: "fr-CH", href: "https://uno.example/fr-ch" },
    ]);
    expect(
      resolveUnoLanguagePreference({
        offered: three,
        declared: { fr: "fr-CH" },
        defaultLocale: "en-001",
        cookie: null,
        acceptLanguage: "fr;q=0.5, de;q=0.5",
      }),
    ).toEqual({ status: "header", localeTag: "fr-CH" });
    // A zero-quality range is not a preference at all.
    expect(
      resolveUnoLanguagePreference({
        offered,
        declared,
        defaultLocale: "en-001",
        cookie: null,
        acceptLanguage: "de;q=0, *",
      }),
    ).toEqual({ status: "default", localeTag: "en-001" });
  });

  it("refuses a malformed weight instead of promoting it", () => {
    // `F5`: a weight outside the RFC's shape is not a number to be coerced. `q=2` would have promoted German above everything; `q=banana` used to
    // drop the whole range, which lost a preference the visitor clearly stated. Both are now *unrankable* — the range names nothing, and nothing else
    // changes.
    for (const malformed of ["de;q=2", "de;q=banana", "de;q=-1", "de;q=1.0001", "de;q="]) {
      expect(
        resolveUnoLanguagePreference({ offered, declared, defaultLocale: "en-001", cookie: null, acceptLanguage: malformed }),
      ).toEqual({ status: "default", localeTag: "en-001" });
    }
    // A well-formed weight beside a malformed one still ranks on its own merit, so one broken parameter cannot silence a header.
    expect(
      resolveUnoLanguagePreference({
        offered,
        declared,
        defaultLocale: "en-001",
        cookie: null,
        acceptLanguage: "de;q=2, en;q=0.3",
      }),
    ).toEqual({ status: "header", localeTag: "en-001" });
    // An unknown parameter is irrelevant to a preference, and does not invalidate the weight beside it.
    expect(
      resolveUnoLanguagePreference({
        offered,
        declared,
        defaultLocale: "en-001",
        cookie: null,
        acceptLanguage: "de;level=1;q=0.8, en;q=0.2",
      }),
    ).toEqual({ status: "header", localeTag: "de-CH" });
  });

  it("answers nothing when the Page offers nothing", () => {
    expect(
      resolveUnoLanguagePreference({ offered: [], declared, defaultLocale: "en-001", cookie: null, acceptLanguage: "de" }),
    ).toEqual({ status: "none" });
  });
});

describe("the language destinations", () => {
  const plan = (overrides: Partial<Parameters<typeof planUnoLanguageOptions>[0]> = {}) =>
    planUnoLanguageOptions({
      currentLocaleTag: "en-001",
      currentHref: "https://uno.example/en-001",
      alternates: [
        { localeTag: "de-CH", href: "https://uno.example/de-ch" },
        { localeTag: "fr-CH", href: "https://uno.example/fr-ch" },
      ],
      endonymOf: (tag) => (tag === "de-CH" ? "Deutsch" : tag === "en-001" ? "English" : null),
      ...overrides,
    });

  it("offers the served representation first, then the alternates in tag order, each named by its own dictionary", () => {
    expect(plan().map((entry) => [entry.localeTag, entry.name])).toEqual([
      ["en-001", "English"],
      ["de-CH", "Deutsch"],
      // No dictionary of its own: the tag is shown rather than another language's name borrowed for it.
      ["fr-CH", "fr-CH"],
    ]);
  });

  it("refuses a destination it was not given a canonical href for, and never repeats a locale", () => {
    const entries = plan({
      alternates: [
        { localeTag: "en-001", href: "https://uno.example/elsewhere" },
        { localeTag: "de-CH", href: "/de-ch" },
        { localeTag: "not a tag", href: "https://uno.example/x" },
      ],
    });
    expect(entries.map((entry) => entry.localeTag)).toEqual(["en-001"]);
    expect(entries[0]?.href).toBe("https://uno.example/en-001");
  });

  it("offers nothing else when the Page advertises no alternate — an unlisted Page has no language control", () => {
    expect(plan({ alternates: [] })).toHaveLength(1);
  });

  it("survives an endonym lookup that throws, rather than failing the render", () => {
    const entries = plan({
      endonymOf: () => {
        throw new Error("unreadable dictionary");
      },
    });
    expect(entries.map((entry) => entry.name)).toEqual(["en-001", "de-CH", "fr-CH"]);
  });
});

describe("the optional dictionary keys", () => {
  /** The reference set with one key removed, which is what an older authored dictionary looks like. */
  const without = (key: UnoDictionaryKey): Record<string, string> => {
    const partial = reference();
    delete partial[key];
    return partial;
  };

  it("keeps the selector names, the Page group names, the menu words and `site.label` optional, and the reference set complete anyway", () => {
    // The optional list is the migration contract: exactly the keys a dictionary authored before the key existed may omit. `WO-STD-008`
    // added the four selector names, `OWNER-LIVE-03` the four menu words and `OWNER-LIVE-05` the two Page group names, so an installation that
    // has not authored them keeps rendering rather than refusing every Page over one missing word — the control falls back instead.
    expect([...UNO_DICTIONARY_OPTIONAL_KEYS]).toEqual([
      "site.label",
      "context.facet",
      "context.site",
      "context.page",
      "context.page.content",
      "context.page.legal",
      "context.language",
      "nav.menu.label",
      "nav.menu.sidebar",
      "nav.menu.top",
      "nav.menu.bottom",
    ]);
    for (const key of UNO_DICTIONARY_OPTIONAL_KEYS) {
      expect(UNO_DICTIONARY_REQUIRED_KEYS).not.toContain(key);
      expect(Object.keys(UNO_DICTIONARY_REFERENCE)).toContain(key);
    }
    expect(UNO_DICTIONARY_REQUIRED_KEYS).toHaveLength(
      Object.keys(UNO_DICTIONARY_CATALOGUE).length - UNO_DICTIONARY_OPTIONAL_KEYS.length,
    );
  });

  it("accepts a dictionary authored before the key existed, and renders no text for it", () => {
    const read = readUnoDictionary(without("site.label"));
    expect(read.ok, read.ok ? "" : read.issue.reason).toBe(true);
    if (!read.ok) return;
    expect(read.dictionary["site.label"]).toBeUndefined();
    // An omitted optional key has no fallback: it formats to nothing rather than to another language's word.
    expect(formatUnoDictionaryText(read.dictionary, "site.label")).toBe("");
    // Every required key survived the round trip, so the capability that says this one word is the only thing switched off.
    expect(read.dictionary["nav.primary"]).toBe(UNO_DICTIONARY_REFERENCE["nav.primary"]);
  });

  it("accepts and formats authored wording for the optional key", () => {
    const read = readUnoDictionary({ ...reference(), "site.label": "Standort" });
    expect(read.ok, read.ok ? "" : read.issue.reason).toBe(true);
    if (!read.ok) return;
    expect(read.dictionary["site.label"]).toBe("Standort");
    expect(formatUnoDictionaryText(read.dictionary, "site.label")).toBe("Standort");
  });

  it("refuses a malformed optional value instead of dropping it silently", () => {
    // An optional key that *is* present is judged exactly like a required one: omission is allowed, a bad value is not.
    for (const malformed of ["", "   ", 42, null, "Web\u0000site", "Website\nlabel", "Website\u007f"]) {
      const supplied: Record<string, unknown> = { ...reference(), "site.label": malformed };
      expect(readUnoDictionary(supplied), JSON.stringify(malformed)).toEqual({
        ok: false,
        issue: { reason: "i18n:invalid-text", key: "site.label" },
      });
    }
    // `site.label` declares no placeholder, so wording that names one is a mismatch rather than a printed brace.
    expect(readUnoDictionary({ ...reference(), "site.label": "Site {name}" })).toEqual({
      ok: false,
      issue: { reason: "i18n:placeholder-mismatch", key: "site.label" },
    });
  });

  it("still refuses a dictionary that omits any required key", () => {
    for (const key of ["nav.primary", "error.title", "contact.submit"] as const) {
      expect(readUnoDictionary(without(key)), key).toEqual({
        ok: false,
        issue: { reason: "i18n:missing-key", key },
      });
    }
  });
});

/**
 * `OWNER-LIVE-06` AC2 — the visible label of an offered language.
 *
 * WHY THE LABEL NEEDED A CONTRACT. `planUnoServingContext` appended the locale tag to every name that differed from it, so five English editions
 * read `English (en-001)`, `English (en-GB)` and so on: a technical identifier in a place a visitor reads. Removing the suffix is only safe if
 * two names that would collide stay distinguishable, and if a locale with no dictionary of its own never borrows another edition's variant.
 * These cases pin all three properties, and pin that a unique authored name is passed through untouched.
 */
describe("OWNER-LIVE-06 — human-readable language labels", () => {
  it("names the reference locale as the international edition it is", () => {
    expect(UNO_DICTIONARY_REFERENCE_LOCALE).toBe("en-001");
    expect(UNO_DICTIONARY_REFERENCE["language.name"]).toBe("English (International)");
  });

  it("shows a unique authored name verbatim, with no technical tag appended", () => {
    const labels = resolveUnoLanguageLabels([
      { localeTag: "en-001", name: "English (International)" },
      { localeTag: "en-GB", name: "English (UK)" },
      { localeTag: "en-US", name: "English (US)" },
      { localeTag: "de-CH", name: "Deutsch" },
    ]);
    expect([...labels.values()]).toEqual(["English (International)", "English (UK)", "English (US)", "Deutsch"]);
    for (const label of labels.values()) {
      expect(label).not.toMatch(/\((?:en-001|en-GB|en-US|de-CH)\)/u);
    }
  });

  it("disambiguates only colliding legacy names, with the localized region and not the tag", () => {
    const labels = resolveUnoLanguageLabels([
      { localeTag: "de-DE", name: "Deutsch" },
      { localeTag: "de-CH", name: "Deutsch" },
      { localeTag: "en-001", name: "English (International)" },
    ]);
    const germany = labels.get("de-DE") ?? "";
    const switzerland = labels.get("de-CH") ?? "";
    expect(germany).toMatch(/^Deutsch \(.+\)$/u);
    expect(switzerland).toMatch(/^Deutsch \(.+\)$/u);
    expect(germany).not.toBe(switzerland);
    expect(germany).not.toContain("(de-DE)");
    expect(switzerland).not.toContain("(de-CH)");
    // A name that does not collide is untouched, however many other locales are offered.
    expect(labels.get("en-001")).toBe("English (International)");
  });

  it("falls back to the tag only where no region can be named", () => {
    const labels = resolveUnoLanguageLabels([
      { localeTag: "en", name: "English" },
      { localeTag: "en-GB", name: "English" },
    ]);
    // `en` names no region at all, so the tag is the honest qualifier; the other entry is named by its region.
    expect(labels.get("en")).toBe("English (en)");
    expect(labels.get("en-GB")).toMatch(/^English \(.+\)$/u);
    expect(labels.get("en-GB")).not.toBe("English (en)");
  });

  it("names a locale with no exact dictionary by its own language, never another edition's variant", () => {
    expect(unoLanguageEndonym("en-GB")).toBe("English");
    expect(unoLanguageEndonym("de-CH")).toBe("Deutsch");
    // The reference's variant name is a dictionary value, not a language name: it must never be the fallback for another edition.
    expect(unoLanguageEndonym("en-GB")).not.toBe(UNO_DICTIONARY_REFERENCE["language.name"]);
    // A tag the platform cannot read is shown exactly as given, never guessed.
    expect(unoLanguageEndonym("not a tag")).toBe("not a tag");
  });

  it("keeps the planner's tag fallback and only disambiguates a collision", () => {
    const entries = planUnoLanguageOptions({
      currentLocaleTag: "en-GB",
      currentHref: "https://uno.example/en-gb",
      alternates: [{ localeTag: "en-US", href: "https://uno.example/en-us" }],
      endonymOf: () => "English",
    });
    expect(entries.map((entry) => entry.localeTag)).toEqual(["en-GB", "en-US"]);
    expect(entries[0]?.name).toMatch(/^English \(.+\)$/u);
    expect(entries[0]?.name).not.toBe(entries[1]?.name);
    // Identity and destination are untouched: only the words a visitor reads were qualified.
    expect(entries[0]?.href).toBe("https://uno.example/en-gb");
    expect(entries[1]?.href).toBe("https://uno.example/en-us");
  });
});
