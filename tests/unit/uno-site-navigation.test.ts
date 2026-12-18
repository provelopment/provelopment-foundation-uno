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
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { isUnoBrandFileName, resolveUnoBrandAsset, validateUnoSvgArtwork } from "../../src/adapters/brand/uno-brand-asset";
import { UnoNavigationGlyph, UnoSiteFrame, UnoSiteRail } from "../../src/components/uno-site-shell";
import { UNO_NAVIGATION_ICONS, isUnoNavigationIcon } from "../../src/core/efs/uno-navigation-icon";
import { readUnoBarPosition, readUnoNavigationToggleArtwork } from "../../src/core/efs/uno-presentation-shell";
import type { UnoDictionary } from "../../src/core/i18n/uno-dictionary";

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
    // The shorthand resolves exactly as an explicit brand asset does: it is the same confined declaration, not a second kind of asset.
    expect(resolveUnoBrandAsset(process.cwd(), outcome.plan.entries[0]?.artwork?.path ?? "")).toBe("/brand/icon-home.svg?v=cb742a3b1aa0");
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

describe("WO-STD-008a — the committed demo artwork and declaration", () => {
  const APPROVED_ARTWORK: Readonly<Record<string, string>> = {
    "icon-home.svg": "cb742a3b1aa0007ec0c3f26f898e5833c6e67476e136b8eae3c52e2f2c751b5c",
    "icon-services.svg": "ce90da20b8a0ecf43f00dba7d129064c829f15bb1a7a9265f261579b3d246196",
    "icon-portfolio.svg": "9b0506b842b0ecde35037882f8de145563bb7aee41e627d5060f885ea6229035",
    "icon-process.svg": "70565936c915e95a1c48948a388a073e13520218a92a27d91e7ffb44a362a0f3",
    "icon-about.svg": "bf4377dff0aaaddf1676a4bb7292f90f1102f19daaca7021331ba6a191317c1c",
    "icon-faq.svg": "5c7e8783641882e83ae36fc23dbd16add35bf2f7e3fcd4650f293054a9d3eb61",
    "icon-contact.svg": "a6a9b259fdc7a1bc5a8a06507e1c5246035774a0dfca929e3838c5fa6f9711b0",
    "sidebar-open.svg": "0354e9ebeb4f875dedf6b5b242790e7bfd2a098eb8008323b82a81f255449ff6",
    "sidebar-close.svg": "9c546a639dbfff17ec8f017c32bb3330eba4fdfc4554fdbe2e00c6d10a4261d9",
  };

  it("ships the nine approved artwork files, each admitted by the confined brand resolver and inert as SVG", () => {
    for (const [file, expected] of Object.entries(APPROVED_ARTWORK)) {
      const path = resolve(process.cwd(), "public/brand", file);
      expect(isUnoBrandFileName(file), file).toBe(true);
      // The one confined reader proves the file exists inside the zone, is regular, and its bytes are the artwork the name claims.
      expect(resolveUnoBrandAsset(process.cwd(), file), file).toBe(`/brand/${file}?v=${expected.slice(0, 12)}`);
      expect(validateUnoSvgArtwork(readFileSync(path, "utf8")), file).toEqual({ ok: true, reason: null });
      expect(createHash("sha256").update(readFileSync(path)).digest("hex"), file).toBe(expected);
    }
  });

  it("declares the artwork only on demo Sites, with both businesses' destinations and both toggle states", () => {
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
    const byKey = new Map(committed.sites.map((entry) => [`${entry.site.facetId}/${entry.site.siteId}`, entry]));
    const expectedByPage: Readonly<Record<string, string>> = {
      home: "icon-home.svg",
      offerings: "icon-services.svg",
      portfolio: "icon-portfolio.svg",
      "how-it-works": "icon-process.svg",
      about: "icon-about.svg",
      faqs: "icon-faq.svg",
      contact: "icon-contact.svg",
    };
    for (const [facetId, siteId] of [
      ["landscapes", "ww"],
      ["landscapes", "london"],
      ["landscapes", "los-angeles"],
      ["landscapes", "new-york"],
      ["landscapes", "sydney"],
      ["landscapes", "toronto"],
      ["cleaning", "ww"],
    ] as const) {
      const entry = byKey.get(`${facetId}/${siteId}`);
      expect(entry, `${facetId}/${siteId}`).toBeDefined();
      // Authored placement is declared on the two Demo Business global Sites only; every other Site omits it (bottom default).
      // Demo Business 2 (`cleaning`) is the facet that authors the top bar, so its one Site shows it at every address of that business;
      // Demo Business 1 (`landscapes`) authors `bottom` on its global Site and its five location Sites omit — the default is the same
      // bottom bar, so no Site of one business ever presents the other's placement.
      expect(entry?.barPosition, `${facetId}/${siteId}`).toBe(
        siteId === "ww" ? (facetId === "landscapes" ? "bottom" : "top") : undefined,
      );
      const items = entry?.navigation?.items ?? [];
      for (const item of items) {
        expect(item.artwork, `${facetId}/${siteId}: ${item.page}`).toBe(expectedByPage[item.page]);
        expect(APPROVED_ARTWORK[String(item.artwork)], `${facetId}/${siteId}: ${item.page}`).toBeDefined();
      }
      expect(entry?.navigation?.artwork, `${facetId}/${siteId}: toggle pair`).toEqual({
        open: "sidebar-open.svg",
        close: "sidebar-close.svg",
      });
      expect(items.every((item) => typeof item.artwork === "string"), `${facetId}/${siteId}: all artwork`).toBe(true);
    }
    // Demo Business 1 declares Our Work; Demo Business 2 declares How it works beside Services.
    expect(byKey.get("landscapes/ww")?.navigation?.items.map((item) => item.page))
      .toEqual(["home", "offerings", "portfolio", "about", "faqs", "contact"]);
    expect(byKey.get("cleaning/ww")?.navigation?.items.map((item) => item.page))
      .toEqual(["home", "offerings", "how-it-works", "about", "faqs", "contact"]);
    // The neutral starter and the project Site author no placement and no demo artwork: those keys stay optional.
    for (const key of ["foundation/main", "foundation/germany", "uno/project"]) {
      const entry = byKey.get(key);
      expect(entry?.barPosition, key).toBeUndefined();
      expect(entry?.navigation?.artwork, key).toBeUndefined();
      for (const item of entry?.navigation?.items ?? []) expect(item.artwork, `${key}: ${item.page}`).toBeUndefined();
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
