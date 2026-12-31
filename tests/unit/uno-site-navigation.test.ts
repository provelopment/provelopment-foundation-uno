/**
 * Foundation Uno — the presentation configuration and the Site navigation it orders (`U04`, navigation).
 *
 * Two halves, both pure. The **validator** pins the closed envelope of `deployment/site.config.json`: a version, a list of
 * Site entries, and nothing else — no field can be added that a later reader would silently honour. The **planner** pins the
 * eligibility gate: an entry exists only where the referenced Page is an accepted public Page of this Site in this locale, so
 * an unlisted, unpublished, foreign, malformed or unknown reference produces no entry and never a link.
 *
 * The mutation cases are the point: each one removes or neuters one clause and expects the corresponding refusal or the
 * corresponding absence, so no test can pass because a predicate stopped being evaluated.
 */
import { describe, expect, it } from "vitest";

import { planUnoSiteNavigation } from "../../src/application/plan-uno-site-navigation";
import type { UnoPublishedPageAccepted } from "../../src/application/plan-uno-published-page";
import {
  UNO_PRESENTATION_LIMITS,
  UNO_PRESENTATION_REFUSAL_REASONS,
  selectUnoPresentationSite,
  validateUnoPresentationConfig,
  type UnoPresentationConfig,
} from "../../src/core/efs/uno-presentation";
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { isUnoBrandFileName, resolveUnoBrandAsset, validateUnoSvgArtwork } from "../../src/adapters/brand/uno-brand-asset";
import { UnoNavigationGlyph, UnoSiteFooter, UnoSiteFrame, UnoSiteHeader, UnoSiteNavigation, UnoSiteRail } from "../../src/components/uno-site-shell";
import { UNO_NAVIGATION_ICONS, isUnoNavigationIcon } from "../../src/core/efs/uno-navigation-icon";
import {
  UNO_LAYOUT_COOKIE,
  UNO_MENU_LOCATIONS,
  isUnoMenuLocation,
  readUnoBarPosition,
  readUnoNavigationToggleArtwork,
  unoAuthoredMenuLocation,
  unoCompositionChoiceOffered,
  unoResolveLayout,
  unoResolveMenuLocation,
  unoResolveTheme,
  unoThemeChoiceOffered,
} from "../../src/core/efs/uno-presentation-shell";
import { UNO_DICTIONARY_REFERENCE, type UnoDictionary } from "../../src/core/i18n/uno-dictionary";

/** One accepted Page plan, with only the fields navigation actually reads. */
function page(
  pageId: string,
  pathname: string,
  options: { localeTag?: string; title?: string; visibility?: "public" | "unlisted"; facetId?: string; siteId?: string } = {},
): UnoPublishedPageAccepted {
  const visibility = options.visibility ?? "public";
  return {
    accepted: true,
    identity: {
      entityId: "e_7a3knkx60eacyhca7a0cr1k6e1",
      facetId: options.facetId ?? "foundation",
      siteId: options.siteId ?? "main",
      pageId,
      localeTag: options.localeTag ?? "en-001",
      localePathKey: (options.localeTag ?? "en-001").toLowerCase(),
      routePath: pageId,
      pathname,
    },
    document: {
      kind: "markdown",
      title: options.title ?? pageId,
      visibility,
      markdownBody: "# body",
    },
    delivery: {
      canonicalUrl: `https://uno-starter.example${pathname}`,
      robots: visibility === "public" ? null : "noindex,nofollow",
      public: visibility === "public",
      unlisted: visibility !== "public",
      indexable: visibility === "public",
      eligible: "eligible",
      supportedLocales: ["en-001"],
      defaultLocale: "en-001",
      languagePreferences: { en: "en-001" },
    },
  } as unknown as UnoPublishedPageAccepted;
}

/** A minimal well-formed configuration for the starter Site. */
function config(sites: unknown[] = [
  {
    site: { facetId: "foundation", siteId: "main" },
    brand: { name: "Foundation Uno", homePage: "home" },
    navigation: { ariaLabel: "Primary", items: [{ page: "home" }, { page: "about" }, { page: "components" }] },
  },
]): UnoPresentationConfig {
  const validated = validateUnoPresentationConfig({ version: 1, sites });
  if (!validated.accepted) throw new Error(`the fixture configuration must be accepted: ${validated.reason}`);
  return validated.config;
}

describe("the presentation configuration is a closed envelope", () => {
  it("accepts the shape the project commits", () => {
    expect(config().sites).toHaveLength(1);
    expect(selectUnoPresentationSite(config(), { facetId: "foundation", siteId: "main" })).not.toBeNull();
  });

  it("accepts the committed deployment/site.config.json itself", () => {
    const text = readFileSync(resolve(process.cwd(), "deployment/site.config.json"), "utf8");
    const validated = validateUnoPresentationConfig(JSON.parse(text) as unknown);
    expect(validated).toMatchObject({ accepted: true });
  });

  it("refuses a body that is not an object, an unknown top-level key and a foreign version", () => {
    expect(validateUnoPresentationConfig(null)).toMatchObject({ accepted: false, reason: "presentation:not-object" });
    expect(validateUnoPresentationConfig([])).toMatchObject({ accepted: false, reason: "presentation:not-object" });
    expect(validateUnoPresentationConfig({ version: 1, sites: [], extra: true }))
      .toMatchObject({ accepted: false, reason: "presentation:unknown-key" });
    expect(validateUnoPresentationConfig({ version: 2, sites: [] }))
      .toMatchObject({ accepted: false, reason: "presentation:version-invalid" });
  });

  it("refuses a Site entry with an unknown key, a malformed identifier or a duplicate Site", () => {
    const base = { site: { facetId: "foundation", siteId: "main" } };
    expect(validateUnoPresentationConfig({ version: 1, sites: [{ ...base, footer: {} }] }))
      .toMatchObject({ accepted: false, reason: "presentation:footer-invalid" });
    expect(validateUnoPresentationConfig({ version: 1, sites: [{ site: { facetId: "Foundation", siteId: "main" } }] }))
      .toMatchObject({ accepted: false, reason: "presentation:site-invalid" });
    expect(validateUnoPresentationConfig({ version: 1, sites: [base, base] }))
      .toMatchObject({ accepted: false, reason: "presentation:duplicate-site" });
  });

  it("refuses a navigation envelope that is empty, duplicated or over its declared caps", () => {
    const site = (navigation: unknown) => ({ version: 1, sites: [{ site: { facetId: "foundation", siteId: "main" }, navigation }] });
    expect(validateUnoPresentationConfig(site({ items: [] })))
      .toMatchObject({ accepted: false, reason: "presentation:navigation-invalid" });
    expect(validateUnoPresentationConfig(site({ items: [{ page: "home" }, { page: "home" }] })))
      .toMatchObject({ accepted: false, reason: "presentation:duplicate-item" });
    expect(validateUnoPresentationConfig(site({ items: Array.from({ length: UNO_PRESENTATION_LIMITS.items + 1 }, (_, index) => ({ page: `p${index}` })) })))
      .toMatchObject({ accepted: false, reason: "presentation:navigation-invalid" });
    expect(validateUnoPresentationConfig(site({ items: [{ page: "home", label: "Home" }] })))
      .toMatchObject({ accepted: false, reason: "presentation:item-invalid" });
  });

  it("refuses a label override with a malformed locale, an empty label or a control character", () => {
    const site = (labels: unknown) => ({
      version: 1,
      sites: [{ site: { facetId: "foundation", siteId: "main" }, navigation: { items: [{ page: "home", labels }] } }],
    });
    expect(validateUnoPresentationConfig(site({ "en 001": "Home" })))
      .toMatchObject({ accepted: false, reason: "presentation:label-invalid" });
    expect(validateUnoPresentationConfig(site({ "en-001": "" })))
      .toMatchObject({ accepted: false, reason: "presentation:label-invalid" });
    expect(validateUnoPresentationConfig(site({ "en-001": "Home\u0007" })))
      .toMatchObject({ accepted: false, reason: "presentation:label-invalid" });
  });

  it("refuses a brand name that is blank, padded or not a string", () => {
    const site = (brand: unknown) => ({ version: 1, sites: [{ site: { facetId: "foundation", siteId: "main" }, brand }] });
    expect(validateUnoPresentationConfig(site({ name: "" })))
      .toMatchObject({ accepted: false, reason: "presentation:text-invalid" });
    expect(validateUnoPresentationConfig(site({ name: " Foundation Uno" })))
      .toMatchObject({ accepted: false, reason: "presentation:text-invalid" });
    expect(validateUnoPresentationConfig(site({ name: 7 })))
      .toMatchObject({ accepted: false, reason: "presentation:text-invalid" });
  });

  it("freezes every accepted level, so no caller can append an item", () => {
    const accepted = config();
    expect(Object.isFrozen(accepted)).toBe(true);
    expect(Object.isFrozen(accepted.sites)).toBe(true);
    expect(Object.isFrozen(accepted.sites[0]?.navigation?.items)).toBe(true);
    expect(UNO_PRESENTATION_REFUSAL_REASONS).toHaveLength(16);
  });
});

describe("the navigation planner derives entries and never declares them", () => {
  const site = { facetId: "foundation", siteId: "main" };
  const starter = [
    page("home", "/en-001", { title: "Home" }),
    page("about", "/en-001/about", { title: "About" }),
    page("components", "/en-001/components", { title: "Components" }),
  ];

  const plan = (pages: UnoPublishedPageAccepted[], overrides: Partial<Parameters<typeof planUnoSiteNavigation>[0]> = {}) =>
    planUnoSiteNavigation({
      site,
      localeTag: "en-001",
      currentPageId: "about",
      currentPathname: "/en-001/about",
      pages,
      presentation: config(),
      ...overrides,
    });

  it("orders the three starter Pages as the configuration orders them and marks the current Page", () => {
    const outcome = plan(starter);
    expect(outcome.status).toBe("planned");
    if (outcome.status !== "planned") return;
    expect(outcome.plan.ariaLabel).toBe("Primary");
    expect(outcome.plan.entries.map((entry) => [entry.pageId, entry.href, entry.label, entry.current])).toEqual([
      ["home", "/en-001", "Home", false],
      ["about", "/en-001/about", "About", true],
      ["components", "/en-001/components", "Components", false],
    ]);
    expect(outcome.plan.brand).toEqual({ name: "Foundation Uno", href: "/en-001" });
  });

  it("carries each declared icon to the entry, and plans no icon where the Site named none", () => {
    const outcome = plan(starter, {
      presentation: (() => {
        const validated = validateUnoPresentationConfig({
          version: 1,
          sites: [{
            site,
            primaryAction: "home",
            navigation: { items: [{ page: "home", icon: "home" }, { page: "about" }, { page: "components", icon: "components" }] },
          }],
        });
        if (!validated.accepted) throw new Error(validated.reason);
        return validated.config;
      })(),
    });
    expect(outcome.status).toBe("planned");
    if (outcome.status !== "planned") return;
    expect(outcome.plan.entries.map((entry) => [entry.pageId, entry.icon])).toEqual([
      ["home", "home"],
      ["about", null],
      ["components", "components"],
    ]);
    // The header's primary action is a destination without a rail glyph, so it carries none rather than inheriting the header's.
    expect(outcome.plan.action?.pageId).toBe("home");
    expect(outcome.plan.action?.icon).toBeNull();
  });

  it("indicates exactly one current entry, and only in the Page actually being served", () => {
    const home = plan(starter, { currentPageId: "home", currentPathname: "/en-001" });
    expect(home.status).toBe("planned");
    if (home.status !== "planned") return;
    expect(home.plan.entries.filter((entry) => entry.current).map((entry) => entry.pageId)).toEqual(["home"]);
  });

  it("labels an entry from its own authored title, and lets an authored override win for that locale only", () => {
    const overridden = config([{
      site,
      navigation: { items: [{ page: "about", labels: { "en-001": "Who we are" } }, { page: "home" }] },
    }]);
    const outcome = plan(starter, { presentation: overridden });
    expect(outcome.status).toBe("planned");
    if (outcome.status !== "planned") return;
    expect(outcome.plan.entries.map((entry) => entry.label)).toEqual(["Who we are", "Home"]);

    const otherLocale = config([{
      site,
      navigation: { items: [{ page: "about", labels: { "de-DE": "Über uns" } }] },
    }]);
    const fallback = plan(starter, { presentation: otherLocale });
    expect(fallback.status).toBe("planned");
    if (fallback.status !== "planned") return;
    expect(fallback.plan.entries.map((entry) => entry.label)).toEqual(["About"]);
  });

  it("drops an unlisted Page, an unpublished Page, a foreign Site's Page and an unknown id", () => {
    const pages = [
      starter[0] as UnoPublishedPageAccepted,
      page("secret", "/en-001/secret", { title: "Secret", visibility: "unlisted" }),
      page("about", "/en-001/about", { title: "About", visibility: "unlisted" }),
      page("elsewhere", "/en-001/elsewhere", { title: "Elsewhere", siteId: "other" }),
    ];
    const wide = config([{
      site,
      navigation: {
        items: [{ page: "home" }, { page: "about" }, { page: "secret" }, { page: "elsewhere" }, { page: "missing" }],
      },
    }]);
    const outcome = plan(pages, { presentation: wide });
    expect(outcome.status).toBe("planned");
    if (outcome.status !== "planned") return;
    expect(outcome.plan.entries.map((entry) => entry.pageId)).toEqual(["home"]);
  });

  it("keeps one locale's navigation out of another locale's Page", () => {
    const pages = [
      ...starter,
      page("home", "/de-DE", { title: "Startseite", localeTag: "de-DE" }),
      page("about", "/de-DE/about", { title: "Über uns", localeTag: "de-DE" }),
    ];
    const german = plan(pages, { localeTag: "de-DE", currentPageId: "about", currentPathname: "/de-DE/about" });
    expect(german.status).toBe("planned");
    if (german.status !== "planned") return;
    expect(german.plan.entries.map((entry) => [entry.href, entry.label, entry.current])).toEqual([
      ["/de-DE", "Startseite", false],
      ["/de-DE/about", "Über uns", true],
    ]);
    expect(german.plan.entries.some((entry) => entry.href.startsWith("/en-001"))).toBe(false);
  });

  it("renders no navigation at all when the configuration is absent, silent about the Site or has no entries", () => {
    expect(plan(starter, { presentation: null })).toEqual({ status: "absent", reason: "navigation:not-configured" });
    expect(plan(starter, { presentation: config([{ site: { facetId: "foundation", siteId: "other" } }]) }))
      .toEqual({ status: "absent", reason: "navigation:site-undeclared" });
    expect(plan(starter, { presentation: config([{ site }]) }))
      .toEqual({ status: "absent", reason: "navigation:no-navigation" });
    expect(plan([], { presentation: config() }))
      .toEqual({ status: "absent", reason: "navigation:no-eligible-entry" });
    expect(plan([page("secret", "/en-001/secret", { visibility: "unlisted" })], {
      presentation: config([{ site, navigation: { items: [{ page: "secret" }] } }]),
    })).toEqual({ status: "absent", reason: "navigation:no-eligible-entry" });
  });

  it("links the brand to the home Page only while that Page is itself eligible", () => {
    const withoutHome = plan([starter[1] as UnoPublishedPageAccepted]);
    expect(withoutHome.status).toBe("planned");
    if (withoutHome.status !== "planned") return;
    expect(withoutHome.plan.brand).toEqual({ name: "Foundation Uno", href: null });
    expect(withoutHome.plan.entries.map((entry) => entry.pageId)).toEqual(["about"]);
  });

  it("cannot be widened by the configuration: the same Page id in another Site is still not a destination", () => {
    const foreign = [page("home", "/en-001", { title: "Home", facetId: "other" })];
    expect(plan(foreign)).toEqual({ status: "absent", reason: "navigation:no-eligible-entry" });
  });
});




describe("WO-STD-008a — the bar placement is a closed, optional declaration", () => {
  const site = (extra: Record<string, unknown>) => ({
    version: 1,
    sites: [{ site: { facetId: "foundation", siteId: "main" }, navigation: { items: [{ page: "home" }] }, ...extra }],
  });
  const starter = [
    page("home", "/en-001", { title: "Home" }),
    page("about", "/en-001/about", { title: "About" }),
  ];

  it("accepts top, bottom and an omitted placement, and reports the omission as null", () => {
    expect(readUnoBarPosition(undefined)).toBeNull();
    expect(readUnoBarPosition("top")).toBe("top");
    expect(readUnoBarPosition("bottom")).toBe("bottom");
    for (const barPosition of ["middle", "Top", "", 7, null, {}, []]) {
      expect(readUnoBarPosition(barPosition), JSON.stringify(barPosition)).toBe("presentation:shell-invalid");
      expect(validateUnoPresentationConfig(site({ barPosition })), JSON.stringify(barPosition))
        .toMatchObject({ accepted: false, reason: "presentation:shell-invalid" });
    }
    const omitted = validateUnoPresentationConfig(site({}));
    expect(omitted.accepted).toBe(true);
    if (!omitted.accepted) return;
    expect(selectUnoPresentationSite(omitted.config, { facetId: "foundation", siteId: "main" })?.shell.barPosition).toBeNull();
    const authored = validateUnoPresentationConfig(site({ barPosition: "top" }));
    expect(authored.accepted).toBe(true);
    if (!authored.accepted) return;
    expect(selectUnoPresentationSite(authored.config, { facetId: "foundation", siteId: "main" })?.shell.barPosition).toBe("top");
  });

  it("refuses a placement smuggled into another envelope", () => {
    expect(validateUnoPresentationConfig(site({ navigation: { items: [{ page: "home" }], barPosition: "top" } })))
      .toMatchObject({ accepted: false, reason: "presentation:navigation-invalid" });
  });

  it("carries the authored placement to the plan, and null when the Site authored none", () => {
    const planned = (barPosition: "top" | "bottom" | undefined) => {
      const validated = validateUnoPresentationConfig(site(barPosition === undefined ? {} : { barPosition }));
      if (!validated.accepted) throw new Error(validated.reason);
      return planUnoSiteNavigation({
        site: { facetId: "foundation", siteId: "main" },
        localeTag: "en-001",
        currentPageId: "home",
        currentPathname: "/en-001",
        pages: starter,
        presentation: validated.config,
      });
    };
    const top = planned("top");
    expect(top.status).toBe("planned");
    if (top.status !== "planned") return;
    expect(top.plan.barPosition).toBe("top");
    const bottom = planned("bottom");
    expect(bottom.status).toBe("planned");
    if (bottom.status !== "planned") return;
    expect(bottom.plan.barPosition).toBe("bottom");
    const omitted = planned(undefined);
    expect(omitted.status).toBe("planned");
    if (omitted.status !== "planned") return;
    expect(omitted.plan.barPosition).toBeNull();
  });

  it("marks the frame with the authored placement and states the bottom default when none was authored", () => {
    // `UnoSiteFrame` declares `children` among its props, so the element is assembled with that prop rather than as a third argument.
    const frame = (barPosition?: "top" | "bottom" | null) =>
      renderToStaticMarkup(
        createElement(
          UnoSiteFrame,
          Object.assign(
            { barPosition, layout: "narrow" as const, mode: "bar" as const, modeChooser: false },
            { children: createElement("p", null, "body") },
          ),
        ),
      );
    expect(frame("top")).toContain('data-bar="top"');
    expect(frame("bottom")).toContain('data-bar="bottom"');
    expect(frame(null)).toContain('data-bar="bottom"');
    expect(frame(undefined)).toContain('data-bar="bottom"');
  });
});

describe("WO-STD-008a — navigation artwork references are confined, closed and optional", () => {
  const site = { facetId: "foundation", siteId: "main" };
  const asset = (path: string) => ({ zone: "brand", path });
  const navPresentation = (navigation: unknown) => {
    const validated = validateUnoPresentationConfig({
      version: 1,
      sites: [{ site, primaryAction: "home", navigation }],
    });
    if (!validated.accepted) throw new Error(validated.reason);
    return validated.config;
  };
  const pages = [
    page("home", "/en-001", { title: "Home" }),
    page("about", "/en-001/about", { title: "About" }),
  ];
  const plan = (config: UnoPresentationConfig) =>
    planUnoSiteNavigation({
      site,
      localeTag: "en-001",
      currentPageId: "home",
      currentPathname: "/en-001",
      pages,
      presentation: config,
    });

  it("accepts a confined brand-zone file reference on an item and carries it to the entry unchanged", () => {
    const outcome = plan(
      navPresentation({
        items: [{ page: "home", icon: "home", artwork: asset("icon-home.svg") }, { page: "about" }],
      }),
    );
    expect(outcome.status).toBe("planned");
    if (outcome.status !== "planned") return;
    expect(outcome.plan.entries.map((entry) => [entry.pageId, entry.icon, entry.artwork ?? null])).toEqual([
      ["home", "home", asset("icon-home.svg")],
      ["about", null, null],
    ]);
    // The header action is not a rail destination, so it never borrows artwork.
    expect(outcome.plan.action?.artwork ?? null).toBeNull();
  });

  it("accepts the flat-name shorthand as the same brand-zone reference, and refuses a non-flat or escaping name", () => {
    const outcome = plan(
      navPresentation({ items: [{ page: "home", artwork: "icon-home.svg" }, { page: "about" }] }),
    );
    expect(outcome.status).toBe("planned");
    if (outcome.status !== "planned") return;
    expect(outcome.plan.entries.map((entry) => entry.artwork ?? null)).toEqual([
      { zone: "brand", path: "icon-home.svg" },
      null,
    ]);
    // The shorthand resolves exactly as an explicit brand asset does: it is the same confined declaration, not a second kind of
    // asset. `uno-logo.svg` is the one brand mark every installation ships, so this equivalence is proved without depending on
    // demonstration artwork that a neutral starter is required not to carry.
    const digestOf = (file: string) =>
      createHash("sha256").update(readFileSync(resolve(process.cwd(), "public/brand", file))).digest("hex").slice(0, 12);
    const srcOf = (presentation: UnoPresentationConfig) => {
      const planned = plan(presentation);
      if (planned.status !== "planned") throw new Error(planned.reason);
      return resolveUnoBrandAsset(process.cwd(), planned.plan.entries[0]?.artwork?.path ?? "");
    };
    const shallow = navPresentation({ items: [{ page: "home", artwork: "uno-logo.svg" }, { page: "about" }] });
    const explicit = navPresentation({ items: [{ page: "home", artwork: asset("uno-logo.svg") }, { page: "about" }] });
    expect(srcOf(shallow)).toBe(`/brand/uno-logo.svg?v=${digestOf("uno-logo.svg")}`);
    expect(srcOf(shallow)).toBe(srcOf(explicit));
    for (const artwork of ["../icon-home.svg", "nested/icon-home.svg", "Icon-Home.svg", "icon home.svg", "a..b.svg", ""]) {
      expect(
        validateUnoPresentationConfig({
          version: 1,
          sites: [{ site, navigation: { items: [{ page: "home", artwork }] } }],
        }),
        JSON.stringify(artwork),
      ).toMatchObject({ accepted: false, reason: "presentation:asset-invalid" });
    }
  });

  it("refuses markup, URLs, foreign zones, traversal, nested names and an empty reference as item artwork", () => {
    const refused: unknown[] = [
      asset("../icon-home.svg"),
      asset("/icon-home.svg"),
      asset("nested/icon-home.svg"),
      asset("icon-home.svg?x=1"),
      { zone: "theme", path: "icon-home.svg" },
      { path: "icon-home.svg" },
      { zone: "brand" },
      {},
      "https://example.com/icon-home.svg",
      "<svg xmlns=\"http://www.w3.org/2000/svg\"/>",
      null,
      7,
    ];
    for (const artwork of refused) {
      expect(
        validateUnoPresentationConfig({
          version: 1,
          sites: [{ site, navigation: { items: [{ page: "home", artwork }] } }],
        }),
        JSON.stringify(artwork),
      ).toMatchObject({ accepted: false, reason: "presentation:asset-invalid" });
    }
    // A flat name that is not artwork this product serves keeps its declaration shape but can never resolve to a servable `src`:
    // the confined reader refuses it at resolution, so the shell falls back to the drawn glyph rather than showing a broken image.
    for (const name of ["icon-home.txt", "icon-home", "icon-home.png"]) {
      expect(resolveUnoBrandAsset(process.cwd(), name), name).toBeNull();
    }
  });
});

describe("WO-STD-008a — the navigation toggle pair and the rendered artwork", () => {
  const site = { facetId: "foundation", siteId: "main" };
  const asset = (path: string) => ({ zone: "brand", path });
  const dictionary = JSON.parse(
    readFileSync(resolve(process.cwd(), "deployment/i18n/en-001.json"), "utf8"),
  ) as unknown as UnoDictionary;

  it("accepts an open/close toggle pair on the navigation, and refuses an empty or malformed pair", () => {
    const pair = { open: asset("sidebar-open.svg"), close: asset("sidebar-close.svg") };
    expect(readUnoNavigationToggleArtwork(undefined)).toBeNull();
    expect(readUnoNavigationToggleArtwork(pair)).toEqual(pair);
    expect(readUnoNavigationToggleArtwork({ open: asset("sidebar-open.svg") }))
      .toEqual({ open: asset("sidebar-open.svg"), close: null });
    for (const artwork of [{}, { open: {} }, { open: asset("../x.svg") }, { middle: asset("sidebar-open.svg") }, "open", null]) {
      expect(readUnoNavigationToggleArtwork(artwork), JSON.stringify(artwork)).toBe("presentation:asset-invalid");
      expect(
        validateUnoPresentationConfig({ version: 1, sites: [{ site, navigation: { items: [{ page: "home" }], artwork } }] }),
        JSON.stringify(artwork),
      ).toMatchObject({ accepted: false, reason: "presentation:asset-invalid" });
    }
    const validated = validateUnoPresentationConfig({
      version: 1,
      sites: [{ site, navigation: { items: [{ page: "home" }], artwork: pair } }],
    });
    expect(validated.accepted).toBe(true);
    if (!validated.accepted) return;
    const planned = planUnoSiteNavigation({
      site,
      localeTag: "en-001",
      currentPageId: "home",
      currentPathname: "/en-001",
      pages: [page("home", "/en-001", { title: "Home" })],
      presentation: validated.config,
    });
    expect(planned.status).toBe("planned");
    if (planned.status !== "planned") return;
    expect(planned.plan.toggleArtwork).toEqual(pair);
  });

  it("keeps the closed built-in token vocabulary unchanged: artwork is not a new icon token", () => {
    expect(UNO_NAVIGATION_ICONS).toEqual(["home", "about", "components", "contact", "documents"]);
    expect(isUnoNavigationIcon("process")).toBe(false);
    expect(isUnoNavigationIcon("icon-home")).toBe(false);
    expect(validateUnoPresentationConfig({
      version: 1,
      sites: [{ site, navigation: { items: [{ page: "home", icon: "process" }] } }],
    })).toMatchObject({ accepted: false, reason: "presentation:item-invalid" });
    // A Site that names no icon and no artwork still renders the neutral drawing — never a broken image or an abbreviation.
    const glyph = renderToStaticMarkup(createElement(UnoNavigationGlyph, { name: null }));
    expect(glyph).toContain("<circle");
    expect(glyph).toContain('aria-hidden="true"');
  });

  it("renders authored artwork as decorative marks and keeps the authored label as the accessible name", () => {
    const entries = [
      { pageId: "home", href: "/en-001", label: "Home", current: true, icon: "home" as const, artwork: asset("icon-home.svg") },
      { pageId: "about", href: "/en-001/about", label: "About", current: false, icon: "about" as const, artwork: asset("icon-about.svg") },
    ];
    const html = renderToStaticMarkup(
      createElement(UnoSiteRail, {
        artworkOf: (entry: { readonly artwork?: { readonly path: string } | null }) =>
          entry.artwork == null ? null : { src: `/brand/${entry.artwork.path}?v=proved` },
        copy: dictionary,
        entries,
        railHrefOf: (next: "compact" | "expanded") => `/uno-rail/${next}/en-001`,
        state: "compact",
        toggleArtwork: {
          open: { src: "/brand/sidebar-open.svg?v=open" },
          close: { src: "/brand/sidebar-close.svg?v=close" },
        },
      }),
    );
    // The authored label is still the accessible name; the picture is decorative in every one of its presentations.
    expect(html).toContain('aria-label="Home"');
    expect(html).toContain('aria-label="About"');
    for (const src of ["/brand/icon-home.svg?v=proved", "/brand/icon-about.svg?v=proved"]) {
      expect(html).toContain(`src="${src}"`);
    }
    // Two destinations, each rendered in the panel and in the strip: four destination marks, all decorative.
    expect((html.match(/uno-nav__mark"><img[^>]*>/gu) ?? []).length).toBe(4);
    // The two toggle states contribute the other two decorative images of the same class.
    expect((html.match(/<img[^>]*class="uno-nav__icon"[^>]*>/gu) ?? []).length).toBe(6);
    for (const img of html.match(/<img[^>]*>/gu) ?? []) expect(img).toContain('aria-hidden="true"');
    // Current-Page indication is unaffected by artwork.
    expect((html.match(/aria-current="page"/gu) ?? []).length).toBe(2);
    // The disclosure offers to open in the closed state and to close in the open state, from the authored pair.
    expect(html).toContain("uno-rail__toggle-state--closed");
    expect(html).toContain("uno-rail__toggle-state--open");
    expect(html).toContain('src="/brand/sidebar-open.svg?v=open"');
    expect(html).toContain('src="/brand/sidebar-close.svg?v=close"');
    // The persisted disclosure shows the closed-state mark while the rail is compact instead of the drawn chevron.
    expect(html).toMatch(/class="uno-rail__toggle-glyph"[^>]*src="\/brand\/sidebar-open\.svg\?v=open"/u);
    expect(html).not.toContain('<svg aria-hidden="true" class="uno-rail__toggle-glyph"');
  });

  it("falls back to the drawn glyphs and chevron when no artwork was authored", () => {
    const entries = [
      { pageId: "home", href: "/en-001", label: "Home", current: true, icon: "home" as const },
    ];
    const html = renderToStaticMarkup(
      createElement(UnoSiteRail, {
        copy: dictionary,
        entries,
        railHrefOf: (next: "compact" | "expanded") => `/uno-rail/${next}/en-001`,
        state: "compact",
      }),
    );
    expect(html).not.toContain("<img");
    expect(html).toMatch(/<svg aria-hidden="true" class="uno-rail__toggle-glyph"/u);
    expect((html.match(/class="uno-nav__icon"/gu) ?? []).length).toBe(3);
  });
});

/**
 * `WO-STD-008a` — the committed artwork declaration, and the files it actually names.
 *
 * WHY THIS IS DERIVED RATHER THAN RESTATED. The nine approved marks are Owner content of the demonstration, and an installation
 * that ships no demo content (the neutral starter) declares none of them. What the platform owns is the rule, so the assertions
 * below are read from whatever the committed declaration actually authors: every reference it names must resolve through the one
 * confined reader to a real flat file inside the brand zone whose version stamp is that file's own content digest, a placement is
 * either absent or one of the two closed values, and a Site states its toggle pair completely or not at all. That holds on either
 * installation without asserting that any demonstration Site exists, and the confinement itself keeps its own self-contained proof
 * in the fixture describes above.
 */
describe("WO-STD-008a — the committed artwork declaration and the files it names", () => {
  const committed = JSON.parse(
    readFileSync(resolve(process.cwd(), "deployment/site.config.json"), "utf8"),
  ) as {
    readonly sites: readonly {
      readonly site: { readonly facetId: string; readonly siteId: string };
      readonly barPosition?: string;
      readonly navigation?: {
        readonly items: readonly { readonly page: string; readonly artwork?: unknown }[];
        readonly artwork?: { open?: unknown; close?: unknown };
      };
    }[];
  };

  /** Every brand-zone file reference the committed declaration authors, once each, with the label that names it. */
  const authored = (): { readonly where: string; readonly file: string }[] => {
    const found: { where: string; file: string }[] = [];
    for (const entry of committed.sites) {
      const label = `${entry.site.facetId}/${entry.site.siteId}`;
      for (const item of entry.navigation?.items ?? []) {
        if (typeof item.artwork === "string") found.push({ where: `${label}: ${item.page}`, file: item.artwork });
      }
      for (const state of ["open", "close"] as const) {
        const reference = entry.navigation?.artwork?.[state];
        if (typeof reference === "string") found.push({ where: `${label}: toggle ${state}`, file: reference });
      }
    }
    return found;
  };

  it("resolves every authored reference to a real flat brand file whose version stamp is its own content digest", () => {
    for (const { where, file } of authored()) {
      expect(isUnoBrandFileName(file), where).toBe(true);
      const path = resolve(process.cwd(), "public/brand", file);
      expect(existsSync(path), `${where}: ${file} ships`).toBe(true);
      const digest = createHash("sha256").update(readFileSync(path)).digest("hex");
      // The one confined reader admits the file only inside the zone, and stamps the URL with the bytes it actually read — so a
      // stale or substituted drawing cannot pass as the one declared.
      expect(resolveUnoBrandAsset(process.cwd(), file), where).toBe(`/brand/${file}?v=${digest.slice(0, 12)}`);
      expect(validateUnoSvgArtwork(readFileSync(path, "utf8")), where).toEqual({ ok: true, reason: null });
    }
  });

  it("states a placement only as a closed value, and artwork only where a Site authors it in full", () => {
    for (const entry of committed.sites) {
      const label = `${entry.site.facetId}/${entry.site.siteId}`;
      // The envelope is closed: a committed placement is one of the two accepted values, never a third and never a stray key.
      expect([undefined, "top", "bottom"], label).toContain(entry.barPosition);
      const items = entry.navigation?.items ?? [];
      // A Site that authors artwork names it on every destination it offers, so one rail cannot mix pictures and drawn glyphs.
      const drawn = items.filter((item) => item.artwork !== undefined);
      expect(drawn.length === 0 || drawn.length === items.length, `${label}: all or none`).toBe(true);
      // A toggle pair is stated together or not at all; a lone state would leave one direction undrawn.
      const pair = entry.navigation?.artwork;
      if (pair !== undefined) {
        expect(typeof pair.open === "string" && typeof pair.close === "string", `${label}: complete pair`).toBe(true);
      }
    }
  });

  it("keeps the demonstration's own authored inventory exactly as the Owner declared it, where it ships", () => {
    const byKey = new Map(committed.sites.map((entry) => [`${entry.site.facetId}/${entry.site.siteId}`, entry]));
    const first = byKey.get("landscapes/ww");
    // An installation that carries no demonstration owes nothing here; the platform assertions above already ran.
    if (first === undefined) return;
    expect(first.navigation?.items.map((item) => item.page))
      .toEqual(["home", "offerings", "portfolio", "about", "faqs", "contact"]);
    expect(first.barPosition).toBe("bottom");
    const second = byKey.get("cleaning/ww");
    expect(second?.navigation?.items.map((item) => item.page))
      .toEqual(["home", "offerings", "how-it-works", "about", "faqs", "contact"]);
    expect(second?.barPosition).toBe("top");
    // The project Site and its German sibling author no placement and no demo artwork: those keys stay optional.
    for (const key of ["foundation/main", "foundation/germany", "uno/project"]) {
      const entry = byKey.get(key);
      if (entry === undefined) continue;
      expect(entry.barPosition, key).toBeUndefined();
      expect(entry.navigation?.artwork, key).toBeUndefined();
    }
    // The other Landscapes locations keep the default placement (omitted) while still carrying Demo Business 1's artwork.
    for (const key of ["landscapes/london", "landscapes/los-angeles", "landscapes/new-york", "landscapes/sydney", "landscapes/toronto"]) {
      expect(byKey.get(key)?.barPosition, key).toBeUndefined();
    }
  });
});

describe("the committed configuration agrees with the committed manifest", () => {
  it("names only Pages the declared Site authors, and every published starter Page is named exactly once", () => {
    const presentation = JSON.parse(
      readFileSync(resolve(process.cwd(), "deployment/site.config.json"), "utf8"),
    ) as {
      readonly sites: readonly {
        readonly site: { readonly facetId: string; readonly siteId: string };
        readonly navigation?: { readonly items: readonly { readonly page: string }[] };
      }[];
    };
    const manifest = JSON.parse(
      readFileSync(resolve(process.cwd(), "deployment/efs/manifest.json"), "utf8"),
    ) as {
      readonly entities: readonly {
        readonly facets: readonly {
          readonly id: string;
          readonly sites: readonly {
            readonly id: string;
            readonly pages: readonly { readonly id: string; readonly publication: string }[];
          }[];
        }[];
      }[];
    };

    for (const entry of presentation.sites) {
      const label = `${entry.site.facetId}/${entry.site.siteId}`;
      const facet = manifest.entities.flatMap((entity) => entity.facets)
        .find((candidate) => candidate.id === entry.site.facetId);
      const site = facet?.sites.find((candidate) => candidate.id === entry.site.siteId);
      expect(site, label).toBeDefined();
      const pages = site?.pages ?? [];
      const authored = new Set(pages.map((candidate) => candidate.id));
      const referenced = (entry.navigation?.items ?? []).map((item) => item.page);
      for (const pageId of referenced) {
        expect(authored.has(pageId), `${label}: ${pageId} is authored`).toBe(true);
      }
      // No Page is navigable twice: the header names each Page it offers exactly once.
      expect(new Set(referenced).size, `${label}: no duplicate navigation`).toBe(referenced.length);
      // Published is not the same as navigable — a legal Page is a footer link — so the footer and legal sets must be
      // authored too, and the Site's own home must be reachable from its navigation.
      const shell = entry as unknown as {
        footer?: { navigation?: { items?: readonly { page: string }[] }; legal?: { items?: readonly { page: string }[] } };
      };
      const footerItems = (shell.footer?.navigation?.items ?? []).map((item) => item.page);
      const legalItems = (shell.footer?.legal?.items ?? []).map((item) => item.page);
      for (const pageId of [...footerItems, ...legalItems]) {
        expect(authored.has(pageId), `${label}: ${pageId} is authored`).toBe(true);
      }
      expect(referenced.includes("home"), `${label}: home is navigable`).toBe(true);
      // Every Page the starter publishes is still reachable in the starter's own navigation; this is the exactness the
      // neutral installation has always had, asserted against the Site that actually publishes it.
      const published = pages.filter((candidate) => candidate.publication === "published").map((candidate) => candidate.id);
      if (entry.site.facetId === "foundation" && entry.site.siteId === "main") {
        for (const pageId of published) {
          expect(referenced.filter((candidate) => candidate === pageId), `${pageId} is navigable once`).toHaveLength(1);
        }
      }
    }
  });
});

/**
 * `OWNER-LIVE-03` §2–§4 — the menu location, the bar disclosure and the display scheme.
 *
 * WHY THESE ARE PURE CASES PLUS ONE RENDER. The three values, the legacy interpretation and the scheme precedence are decisions a server makes from a
 * declaration and two saved preferences; the rendered landmark is server HTML with one native disclosure and one list. Nothing here asserts an
 * address, a demo title or a Site: the values are the test's own.
 */
describe("OWNER-LIVE-03 — menu location, bar disclosure and display scheme", () => {
  it("maps the authored composition and placement to exactly one of three locations", () => {
    expect([...UNO_MENU_LOCATIONS]).toEqual(["sidebar", "bar-top", "bar-bottom"]);
    expect(isUnoMenuLocation("sidebar")).toBe(true);
    expect(isUnoMenuLocation("bar")).toBe(false);
    expect(unoAuthoredMenuLocation({ mode: "sidebar", barPosition: null })).toBe("sidebar");
    expect(unoAuthoredMenuLocation({ mode: "bar", barPosition: "top" })).toBe("bar-top");
    expect(unoAuthoredMenuLocation({ mode: "bar", barPosition: "bottom" })).toBe("bar-bottom");
    // An omitted placement keeps the historical bottom default; so does a Site that authored no composition at all.
    expect(unoAuthoredMenuLocation({ mode: "bar", barPosition: null })).toBe("bar-bottom");
    expect(unoAuthoredMenuLocation({ mode: null, barPosition: null })).toBe("bar-bottom");
  });

  it("resolves a chooser-enabled Site to Top unless a saved value takes precedence, across every authored placement", () => {
    // `F1`/`F2`: the matrix REV required — every authored composition and placement against every kind of stored value.
    const authored = [
      { mode: "bar", barPosition: "top" },
      { mode: "bar", barPosition: "bottom" },
      { mode: "bar", barPosition: null },
      { mode: "sidebar", barPosition: null },
      { mode: "sidebar", barPosition: "top" },
    ] as const;
    for (const plan of authored) {
      const offered = { ...plan, navigationChooser: true };
      // A value the Site offered always wins.
      expect(unoResolveMenuLocation(offered, "sidebar")).toBe("sidebar");
      expect(unoResolveMenuLocation(offered, "bar-top")).toBe("bar-top");
      expect(unoResolveMenuLocation(offered, "bar-bottom")).toBe("bar-bottom");
      // The legacy token keeps this Site's own authored placement, with its historical `bottom` default.
      expect(unoResolveMenuLocation(offered, "bar")).toBe(plan.barPosition === "top" ? "bar-top" : "bar-bottom");
      // Absent, empty and unrecognised values reach the safe Top default — never the authored placement.
      for (const stored of [undefined, null, "", "nonsense", "BAR-TOP"]) {
        expect(unoResolveMenuLocation(offered, stored)).toBe("bar-top");
      }
    }
    // A Site that offers no chooser presents exactly what it authored, whatever a browser arrives with.
    const fixedBar = { mode: "bar", barPosition: "bottom", navigationChooser: false } as const;
    const fixedSidebar = { mode: "sidebar", barPosition: null, navigationChooser: false } as const;
    for (const stored of [undefined, null, "bar", "sidebar", "bar-top", "bar-bottom", "nonsense"]) {
      expect(unoResolveMenuLocation(fixedBar, stored)).toBe("bar-bottom");
      expect(unoResolveMenuLocation(fixedSidebar, stored)).toBe("sidebar");
    }
    // The route's own gate (`/uno-nav`) refuses exactly where the shell ignores: this is the decision it reads.
    expect(unoCompositionChoiceOffered({ navigationChooser: true })).toBe(true);
    expect(unoCompositionChoiceOffered({ navigationChooser: false })).toBe(false);
  });

  it("resolves the document scheme: a fixed authored scheme wins, an auto Site follows Light/Dark and otherwise System", () => {
    expect(unoThemeChoiceOffered("auto")).toBe(true);
    expect(unoThemeChoiceOffered("light")).toBe(false);
    expect(unoThemeChoiceOffered("dark")).toBe(false);
    expect(unoThemeChoiceOffered(null)).toBe(false);
    expect(unoResolveTheme("light", "dark")).toEqual({ document: "light", choice: "light" });
    expect(unoResolveTheme("dark", "auto")).toEqual({ document: "dark", choice: "dark" });
    expect(unoResolveTheme("auto", "dark")).toEqual({ document: "dark", choice: "dark" });
    // System is the absence of a document override, so the stylesheet's media query keeps answering the operating system.
    expect(unoResolveTheme("auto", "auto")).toEqual({ document: null, choice: "auto" });
    expect(unoResolveTheme("auto", "nonsense")).toEqual({ document: null, choice: "auto" });
    // `N2`: a Site that authored no scheme offers no control, so a value saved elsewhere can never repaint it.
    expect(unoResolveTheme(null, "light")).toEqual({ document: null, choice: "auto" });
    expect(unoResolveTheme(null, "dark")).toEqual({ document: null, choice: "auto" });
  });

  it("places the three display preferences in the footer and leaves the header to identity, context and language", () => {
    // `OWNER-LIVE-05` AC1–AC3: the relocated choosers are footer controls. The catalogue words the menu chooser may lack are deleted, so the
    // fallback must still tell Top from Bottom (binding `O4`), and every visible option in the group must be distinct and non-empty.
    const partial = { ...UNO_DICTIONARY_REFERENCE } as Record<string, string>;
    for (const key of ["nav.menu.label", "nav.menu.sidebar", "nav.menu.top", "nav.menu.bottom"]) delete partial[key];
    const header = renderToStaticMarkup(
      createElement(UnoSiteHeader, {
        action: null,
        brand: null,
        brandMark: null,
        choiceHrefOf: (localeTag: string) => `/uno-language/${localeTag}`,
        copy: partial as unknown as UnoDictionary,
        currentLocaleTag: "en-001",
        languages: [],
        mode: "bar",
        preferredLocaleTag: null,
        returnLink: null,
        context: null,
        theme: "auto",
      }),
    );
    // The header no longer renders any of the three preference controls — only identity, actions, context and language remain.
    expect(header).not.toContain('id="uno-menu-location"');
    expect(header).not.toContain('id="uno-theme-choice"');
    expect(header).not.toContain('id="uno-layout-choice"');
    expect(header).not.toContain("<script");
    expect(header).not.toContain("uno-theme__select");
    expect(header).not.toContain("uno-menu__select");

    const footer = renderToStaticMarkup(
      createElement(UnoSiteFooter, {
        brand: null,
        business: null,
        contact: [],
        copy: partial as unknown as UnoDictionary,
        footer: null,
        layoutChooser: { action: "/uno-layout/choice/en-001", value: "narrow" },
        localeTag: "en-001",
        locations: [],
        menuChooser: { action: "/uno-nav/choice/en-001", value: "bar-top" },
        themeChooser: { action: "/uno-theme/choice/en-001", value: "auto" },
      }),
    );
    // A footer with no authored link set still renders because a preference chooser is present (the AC3 guard).
    expect(footer).toContain('class="uno-footer"');
    expect(footer).toContain('class="uno-footer__preferences"');
    for (const id of ["uno-layout-choice", "uno-menu-location", "uno-theme-choice"]) {
      expect(footer).toContain(`id="${id}"`);
      expect(footer).toContain(`for="${id}"`);
    }
    expect((footer.match(/data-uno-commit-on-change=""/gu) ?? []).length).toBe(3);
    const labels = [...footer.matchAll(/<option[^>]*>([^<]*)<\/option>/gu)].map((match) => (match[1] ?? "").trim());
    expect(labels.length).toBe(8);
    expect(labels.every((label) => label.length > 0)).toBe(true);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("renders one native disclosure over the same links, order, current Page and authored names", () => {
    const dictionary = JSON.parse(
      readFileSync(resolve(process.cwd(), "deployment/i18n/en-001.json"), "utf8"),
    ) as UnoDictionary;
    const html = renderToStaticMarkup(
      createElement(UnoSiteNavigation, {
        copy: dictionary,
        entries: [
          { pageId: "home", href: "/en-001", label: "Home", current: true, icon: "home" as const },
          { pageId: "about", href: "/en-001/about", label: "About", current: false, icon: "about" as const },
        ],
        variant: "bar",
      }),
    );
    // One list, expanded by default, behind one labelled native toggle.
    expect(html).toContain('<details class="uno-nav__disclosure" open="">');
    expect(html).toContain('<summary class="uno-nav__toggle">');
    expect((html.match(/<ul class="uno-nav__list">/gu) ?? []).length).toBe(1);
    expect((html.match(/<li>/gu) ?? []).length).toBe(2);
    // The authored label is the link's accessible name in both states, so the collapsed mark can never be an unnamed link.
    expect(html).toContain('aria-label="Home"');
    expect(html).toContain('aria-label="About"');
    expect((html.match(/aria-current="page"/gu) ?? []).length).toBe(1);
    expect((html.match(/<span class="uno-nav__label">/gu) ?? []).length).toBe(2);
    // A confined mark or the built-in glyph, per destination, always decorative.
    expect((html.match(/<svg aria-hidden="true" class="uno-nav__icon"/gu) ?? []).length).toBe(2);
  });
});

/**
 * `OWNER-LIVE-04` AC1 — a collapsed destination's authored label returns as a tooltip.
 *
 * WHY THIS IS A CONTRACT, NOT A SCREENSHOT. The rendered HTML already carries each destination's localized `entry.label` as both the
 * link's accessible name and its caption; what AC1 restores is a stylesheet-only presentation of that same node, plus one dismissal key
 * in the existing focus island. The real geometry, hover, focus, clipping and contrast behaviour is proved in Chromium by
 * `scripts/verify-u01-http.mjs`; here the shell and the stylesheet must not regress the contract those rules depend on.
 */
describe("OWNER-LIVE-04 — collapsed navigation tooltips", () => {
  const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");
  const dictionary = JSON.parse(read("deployment/i18n/en-001.json")) as UnoDictionary;
  const stylesheet = read("src/app/globals.css");
  const island = read("src/components/uno-focus-visibility.tsx");

  // Deliberately not English navigation words: the tooltip must show whatever the Site authored, never a string of its own.
  const entries = [
    { pageId: "home", href: "/en-001", label: "Startseite", current: true, icon: "home" as const },
    { pageId: "about", href: "/en-001/about", label: "Über uns", current: false, icon: "about" as const },
  ];

  it("renders each localized label once per destination, as both its caption and its accessible name, with no title attribute", () => {
    for (const html of [
      renderToStaticMarkup(createElement(UnoSiteNavigation, { copy: dictionary, entries, variant: "bar" })),
      renderToStaticMarkup(
        createElement(UnoSiteRail, { copy: dictionary, entries, railHrefOf: null, state: "compact" }),
      ),
    ]) {
      for (const entry of entries) {
        expect(html).toContain(`aria-label="${entry.label}"`);
        expect(html).toContain(`<span class="uno-nav__label">${entry.label}</span>`);
      }
      // One caption per destination: the panel's own label is a different node, so a duplicated tooltip cannot appear.
      expect((html.match(/<span class="uno-nav__label">/gu) ?? []).length).toBe(entries.length);
      // A native `title` would not open on keyboard focus and would double the styled box.
      expect(html).not.toMatch(/\stitle=/u);
    }
  });

  it("paints that caption as a tooltip only in a collapsed state, and only where anchor positioning can keep it unclipped", () => {
    expect(stylesheet).toContain(
      "@supports (anchor-name: --uno-nav-tooltip) and (position-anchor: --uno-nav-tooltip) and (anchor-scope: --uno-nav-tooltip)",
    );
    // The closed menu bar, at every width.
    expect(stylesheet).toContain(
      ".uno-nav__disclosure:not([open]) .uno-nav__list a:is(:hover, :focus):not([data-uno-tooltip-dismissed]) > .uno-nav__label",
    );
    // The compact rail above the band, and the narrow strip below it.
    expect(stylesheet).toContain(
      '.uno-rail[data-state="compact"] .uno-rail__list a:is(:hover, :focus):not([data-uno-tooltip-dismissed]) > .uno-nav__label',
    );
    expect(stylesheet).toContain(
      ".uno-rail__list a:is(:hover, :focus):not([data-uno-tooltip-dismissed]) > .uno-nav__label",
    );
    // An expanded bar or rail keeps its caption in place and never gains a floating copy.
    expect(stylesheet).not.toContain(".uno-nav__disclosure[open] .uno-nav__list a:is(:hover");
    expect(stylesheet).not.toContain('.uno-rail[data-state="expanded"] .uno-rail__list a:is(:hover');
    // The rail shares the same anchor contract: its list is `.uno-rail__list`, not the bar's `.uno-nav__list`.
    expect(stylesheet).toContain(".uno-rail__list a:has(> .uno-nav__label) {");
    // The box is anchored per destination, never absolutely positioned inside a scroll container that would clip it.
    expect(stylesheet).toContain("anchor-scope: --uno-nav-tooltip");
    expect(stylesheet).toContain("position: fixed;");
  });


  it("dismisses on Escape through the existing focus island without adding state or a second script", () => {
    expect(island).toContain("const NAV_TOOLTIP_DISMISSED = 'data-uno-tooltip-dismissed';");
    expect(island).toContain("event.key !== 'Escape'");
    expect(island).toContain("'pointerover'");
    // The island stays an enhancement with no rendered output and no React state of its own.
    expect(island).not.toContain("useState");
    expect(island).toContain("return null;");
  });

  /**
   * `OWNER-LIVE-08` AC3 — a focus the browser restores is not a traversal.
   *
   * WHY THIS IS A CONTRACT. The defect was that every `focusin` was corrected, including the one a browser re-dispatches on
   * a control the reader had already scrolled away from when a tab or window came back. The order matters as much as the
   * presence: the restoration and pointer guards must run *before* any scroll correction, or they cannot suppress it. The
   * island must also never derive its state from `document.hasFocus()` on mount, because a headless or background tab begins
   * unfocused without ever having been left, and would then silently lose the reveal for its whole lifetime.
   */
  it("suppresses the correction for a restored focus and for a pointer, without consulting focus on mount", () => {
    expect(island).toContain("focusWasLost");
    expect(island).toContain("pointerInitiated");
    // Both facts the browser can give: the window losing focus, and the document becoming hidden.
    expect(island).toContain("'blur'");
    expect(island).toContain("'visibilitychange'");
    expect(island).toContain("visibilityState === 'hidden'");
    // The pointer arriving is the other half of the same rule.
    expect(island).toContain("'pointerdown'");
    expect(island).toContain("'pointerup'");
    expect(island).not.toContain("hasFocus");
    // The guards come first: a correction that runs before them could not be suppressed at all.
    const guard = island.indexOf("if (focusWasLost)");
    const pointer = island.indexOf("if (pointerInitiated)");
    const reveal = island.indexOf("target.scrollIntoView");
    expect(guard).toBeGreaterThan(-1);
    expect(pointer).toBeGreaterThan(guard);
    expect(reveal).toBeGreaterThan(pointer);
    // The reader's own next move must still reveal, so the guard is consumed rather than latched.
    expect(island).toContain("focusWasLost = false;");
  });
});

/**
 * `OWNER-LIVE-05` AC1 — the footer Layout dropdown and the width it states.
 *
 * WHY THIS IS A PURE MATRIX PLUS A STYLESHEET CONTRACT. The document attribute and the control's stated value are one server decision made from
 * the Site's declaration and one cookie; the real pointer/keyboard/reload/no-script behaviour is proved against the running build. Nothing here
 * names a Site, a Page or a locale: every value is the test's own.
 */
describe("OWNER-LIVE-05 — footer Layout preference", () => {
  const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

  it("names the preference in one place, beside the vocabulary it holds", () => {
    expect(UNO_LAYOUT_COOKIE).toBe("uno-layout");
  });

  it("applies a valid saved width, keeps the authored width otherwise, and offers no control where none was declared", () => {
    // A fresh visitor sees the Site's own width: no document override, and the control states the authored value.
    expect(unoResolveLayout("narrow", undefined)).toEqual({ document: null, choice: "narrow" });
    expect(unoResolveLayout("wide", null)).toEqual({ document: null, choice: "wide" });
    // A saved width overrides the authored one on both halves of the answer.
    expect(unoResolveLayout("narrow", "wide")).toEqual({ document: "wide", choice: "wide" });
    expect(unoResolveLayout("wide", "narrow")).toEqual({ document: "narrow", choice: "narrow" });
    // An unrecognised or empty saved value is no override; the declaration stays in force.
    for (const stored of ["", "WIDE", "nonsense", "bar"]) {
      expect(unoResolveLayout("wide", stored)).toEqual({ document: null, choice: "wide" });
    }
    // A Site that declared no width offers no control, and a value saved elsewhere can never widen it.
    expect(unoResolveLayout(null, "wide")).toEqual({ document: null, choice: null });
    expect(unoResolveLayout(null, undefined)).toEqual({ document: null, choice: null });
  });

  it("renders one labelled native select whose served value is the commit baseline", () => {
    const html = renderToStaticMarkup(
      createElement(UnoSiteFooter, {
        brand: null,
        business: null,
        contact: [],
        copy: UNO_DICTIONARY_REFERENCE as unknown as UnoDictionary,
        footer: null,
        layoutChooser: { action: "/uno-layout/choice/demo/en-001/about", value: "wide" },
        localeTag: "en-001",
        locations: [],
        menuChooser: null,
        themeChooser: null,
      }),
    );
    expect(html).toContain('action="/uno-layout/choice/demo/en-001/about"');
    expect(html).toContain('class="uno-layout__form"');
    expect(html).toContain('method="post"');
    expect(html).toContain('rel="nofollow"');
    expect(html).toContain('<label class="uno-layout__label" for="uno-layout-choice">Layout</label>');
    expect(html).toContain('id="uno-layout-choice"');
    expect(html).toContain('name="target"');
    expect(html).toContain('data-uno-commit-on-change=""');
    expect(html).toContain('data-uno-committed-value="wide"');
    expect(html).toContain('<option value="narrow">Narrow</option>');
    // The served value is the one the server marks selected, so the closed control states the width being painted.
    expect(html).toContain('<option value="wide" selected="">Wide</option>');
    expect(html).toContain('<noscript><button aria-label="Layout" class="uno-layout__go" type="submit">');
    // The two former submit buttons are gone: the choice is the dropdown, not a pair of forms per option.
    expect((html.match(/uno-layout__link/gu) ?? []).length).toBe(0);
  });

  it("groups the footer preferences and keeps a visible focus ring in the stylesheet", () => {
    const stylesheet = read("src/app/globals.css");
    expect(stylesheet).toContain(".uno-footer__preferences {");
    expect(stylesheet).toContain(".uno-layout__select {");
    expect(stylesheet).toContain(".uno-layout__select:focus-visible");
    // The relocated controls share the one group rather than drifting into separate rows.
    expect(stylesheet).toContain(".uno-menu,\n.uno-theme,\n.uno-layout {");
  });

  it("keeps the new Page group names optional, so an older catalogue is never refused", () => {
    expect(UNO_DICTIONARY_REFERENCE["context.page.content"]).toBe("Content");
    expect(UNO_DICTIONARY_REFERENCE["context.page.legal"]).toBe("Legal");
    expect(UNO_DICTIONARY_REFERENCE["layout.label"]).toBe("Layout");
  });
});

