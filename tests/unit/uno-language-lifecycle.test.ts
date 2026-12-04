/**
 * Foundation Uno — the language and colour preference lifecycle (`F5`).
 *
 * WHAT THIS PROVES. Three properties that `F4` could only assert in prose:
 *
 *  - a preference is recorded for a **deliberate same-origin navigation** and for nothing else — not a prefetch, not a prerender, not a crawler, not a
 *    cross-site link, not a script's navigation;
 *  - the locale-less entry and the explicit choice both resolve only against the publication plan, and refuse everything else by name;
 *  - the dictionary cache is **installation-scoped**, so an answer for one root can never be served for another.
 *
 * The composition-root wrappers are proven over HTTP by the F5 presentation gate; this file proves the pure decisions they delegate to.
 */
import { describe, expect, it } from "vitest";

import { planUnoLanguageChoice } from "../../src/application/plan-uno-language-choice";
import { normalizeUnoRoutePath, planUnoSiteEntry } from "../../src/application/plan-uno-site-entry";
import type { UnoDiscoveryEntryView } from "../../src/application/plan-uno-public-discovery";
import { readUnoServingDictionary } from "../../src/config/uno-dictionaries";
import { readUnoPreferenceIntent } from "../../src/core/i18n/uno-preference-intent";

/** One headers bag the way a route sees it: a lookup and nothing else. */
const headers = (values: Readonly<Record<string, string>>) => ({
  get: (name: string) => values[name.toLowerCase()] ?? null,
});

/** One planned entry: the same Page in one locale of one Site. */
const entry = (localeTag: string, routePath: string, path: string): UnoDiscoveryEntryView =>
  Object.freeze({
    pageId: routePath === "" ? "home" : routePath,
    routePath,
    localeTag,
    canonicalUrl: `https://uno.example${path}`,
    site: { facetId: "foundation", siteId: "main" },
    defaultLocale: "en-001",
    languagePreferences: Object.freeze({ en: "en-001", de: "de-CH" }),
  });

const entries: readonly UnoDiscoveryEntryView[] = Object.freeze([
  entry("en-001", "", "/en-001"),
  entry("de-CH", "", "/de-ch"),
  entry("en-001", "about", "/en-001/about"),
  entry("de-CH", "about", "/de-ch/about"),
  entry("en-001", "components", "/en-001/components"),
]);

describe("when a preference may be recorded", () => {
  it("records a deliberate same-origin document navigation", () => {
    expect(
      readUnoPreferenceIntent(
        headers({
          "sec-fetch-site": "same-origin",
          "sec-fetch-mode": "navigate",
          "sec-fetch-dest": "document",
          "sec-fetch-user": "?1",
        }),
      ),
    ).toBe("deliberate");
  });

  it("records nothing for a speculative fetch", () => {
    for (const purpose of ["prefetch", "prerender", "prefetch;prerender"]) {
      expect(
        readUnoPreferenceIntent(headers({ "sec-purpose": purpose, "sec-fetch-site": "same-origin", "sec-fetch-mode": "navigate" })),
      ).toBe("prefetch");
    }
    // Firefox spells the same intent differently; both are still speculation.
    expect(readUnoPreferenceIntent(headers({ purpose: "prefetch" }))).toBe("prefetch");
  });

  it("records nothing for a request that is not a document navigation", () => {
    expect(readUnoPreferenceIntent(headers({ "sec-fetch-dest": "image" }))).toBe("not-navigation");
    expect(readUnoPreferenceIntent(headers({ "sec-fetch-mode": "cors" }))).toBe("not-navigation");
    // An RSC payload for a client navigation is not the visitor asking to change anything.
    expect(readUnoPreferenceIntent(headers({ "sec-fetch-mode": "same-origin" }))).toBe("not-navigation");
  });

  it("records nothing for another origin", () => {
    for (const site of ["cross-site", "same-site", "none"]) {
      expect(readUnoPreferenceIntent(headers({ "sec-fetch-site": site }))).toBe("cross-site");
    }
  });

describe("the locale-less entry", () => {
  it("offers every representation of one Page and names the Site's declared default", () => {
    const plan = planUnoSiteEntry({ entries, routePath: "about" });
    expect(plan.status).toBe("planned");
    if (plan.status !== "planned") return;
    expect(plan.pageId).toBe("about");
    expect(plan.destinations.map((destination) => destination.path)).toEqual(["/en-001/about", "/de-ch/about"]);
    expect(plan.defaultLocale).toBe("en-001");
    expect(plan.languagePreferences).toEqual({ en: "en-001", de: "de-CH" });
  });

  it("answers nothing for a path that names no Page", () => {
    expect(planUnoSiteEntry({ entries, routePath: "nowhere" }).status).toBe("none");
    expect(planUnoSiteEntry({ entries, routePath: "../etc" }).status).toBe("none");
    expect(planUnoSiteEntry({ entries, routePath: "a b" }).status).toBe("none");
  });

  it("refuses a path two Sites both claim rather than choosing one", () => {
    const shared: readonly UnoDiscoveryEntryView[] = Object.freeze([
      ...entries,
      Object.freeze({ ...entry("en-001", "about", "/en-001/about"), site: { facetId: "other", siteId: "main" } }),
    ]);
    const plan = planUnoSiteEntry({ entries: shared, routePath: "about" });
    expect(plan.status).toBe("none");
    if (plan.status === "none") expect(plan.reason).toBe("entry:ambiguous");
  });
});

describe("the explicit choice", () => {
  it("resolves the pair of Page and locale the publication produced", () => {
    expect(planUnoLanguageChoice({ entries, localeKey: "de-ch", routePath: "about" })).toEqual({
      status: "planned",
      localeTag: "de-CH",
      path: "/de-ch/about",
      pageId: "about",
    });
    // The Home Page's route path is empty, and its choice address carries no segment for it.
    const home = planUnoLanguageChoice({ entries, localeKey: "de-ch", routePath: "" });
    expect(home.status === "planned" ? home.path : null).toBe("/de-ch");
  });

  it("refuses a locale the Page is not published in", () => {
    expect(planUnoLanguageChoice({ entries, localeKey: "de-ch", routePath: "components" })).toEqual({
      status: "refused",
      reason: "choice:not-offered",
    });
  });

  it("refuses a malformed key or path", () => {
    for (const localeKey of ["", "de_CH", "de/ch", "x".repeat(40)]) {
      expect(planUnoLanguageChoice({ entries, localeKey, routePath: "about" }).status).toBe("refused");
    }
    expect(planUnoLanguageChoice({ entries, localeKey: "de-ch", routePath: "../about" }).status).toBe("refused");
  });

  it("refuses a Page two Sites publish in one locale", () => {
    const shared: readonly UnoDiscoveryEntryView[] = Object.freeze([
      ...entries,
      Object.freeze({ ...entry("de-CH", "about", "/de-ch/about"), site: { facetId: "other", siteId: "main" } }),
    ]);
    expect(planUnoLanguageChoice({ entries: shared, localeKey: "de-ch", routePath: "about" })).toEqual({
      status: "refused",
      reason: "choice:ambiguous",
    });
  });

  // `R1`: the returned path becomes a `Location`, and a browser reads a `Location` as an address. Only a local single-slash pathname may leave this
  // planner, so a canonical URL that would produce a protocol-relative or backslash authority is refused instead of being normalised into a redirect
  // away from the Site the choice was authorized for.
  it("returns a local single-slash path and nothing a browser could read as another origin", () => {
    const planned = planUnoLanguageChoice({ entries, localeKey: "de-ch", routePath: "about" });
    expect(planned.status).toBe("planned");
    if (planned.status === "planned") {
      expect(planned.path).toBe("/de-ch/about");
      expect(planned.path.startsWith("//")).toBe(false);
    }

    const hostile = (canonicalUrl: string): readonly UnoDiscoveryEntryView[] =>
      Object.freeze([{ ...entry("de-CH", "about", "/de-ch/about"), canonicalUrl }]);
    // A URL parser treats a backslash in a special-scheme URL as a separator and strips tab/newline, so the reachable hostile shape is the
    // protocol-relative path: `//other.example/about` would leave the Site if it were emitted as a `Location`.
    for (const canonicalUrl of ["https://uno.example//other.example/about", "not a url"]) {
      expect(planUnoLanguageChoice({ entries: hostile(canonicalUrl), localeKey: "de-ch", routePath: "about" })).toEqual({
        status: "refused",
        reason: "choice:input-invalid",
      });
    }
  });
});

describe("the route path", () => {
  it("normalises the forms a router can hand over, and refuses the rest", () => {
    expect(normalizeUnoRoutePath("/About/")).toBe("about");
    expect(normalizeUnoRoutePath("")).toBe("");
    expect(normalizeUnoRoutePath("a/b")).toBe("a/b");
    expect(normalizeUnoRoutePath("a/../b")).toBeNull();
    expect(normalizeUnoRoutePath("a b")).toBeNull();
    expect(normalizeUnoRoutePath("x".repeat(600))).toBeNull();
  });
});

describe("the dictionary cache", () => {
  const absentRoot = () => `${process.cwd()}/.temp/absent-installation`;

  it("answers each installation from its own files", () => {
    const committed = readUnoServingDictionary({
      facetId: "foundation",
      siteId: "main",
      localeTag: "en-001",
      defaultLocale: "en-001",
      root: process.cwd(),
    });
    expect(committed.ok).toBe(true);
    if (committed.ok) expect(committed.source).toBe("exact");

    // A second root that authors no dictionary at all must not inherit the first one's answer. Before `F5` the cache was one process-wide slot, so the
    // second installation was answered with the first one's copy.
    const absent = readUnoServingDictionary({
      facetId: "foundation",
      siteId: "main",
      localeTag: "de-CH",
      defaultLocale: "de-CH",
      root: absentRoot(),
    });
    expect(absent.ok).toBe(false);
    if (!absent.ok) {
      expect(absent.source).toBe("unavailable");
      expect(absent.requestedLocaleTag).toBe("de-ch");
    }
  });

  it("never answers a non-English Page with the English reference set", () => {
    // The German Page in an installation with no dictionaries has nothing to render with: English chrome on a German Page is not a translation.
    expect(
      readUnoServingDictionary({
        facetId: "foundation",
        siteId: "main",
        localeTag: "de-CH",
        defaultLocale: "de-CH",
        root: absentRoot(),
      }).ok,
    ).toBe(false);
    // An English Page in the same installation is answered by the reference set, because that is the language it is written in.
    const english = readUnoServingDictionary({
      facetId: "foundation",
      siteId: "main",
      localeTag: "en-GB",
      defaultLocale: "en-GB",
      root: absentRoot(),
    });
    expect(english.ok).toBe(true);
    if (english.ok) expect(english.source).toBe("reference");
  });
});


  it("records nothing without user activation", () => {
    expect(readUnoPreferenceIntent(headers({ "sec-fetch-site": "same-origin", "sec-fetch-user": "?0" }))).toBe("no-user-activation");
  });

  it("does not accuse a client that sends none of these headers", () => {
    // An older browser, a command-line client or a test harness carries no fetch metadata. Absence is unknown, not suspicious.
    expect(readUnoPreferenceIntent(headers({}))).toBe("deliberate");
  });
});
