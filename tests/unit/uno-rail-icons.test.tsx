/**
 * `UX-02` — a compact rail is only usable if its destinations are recognisable without their labels.
 *
 * `S1` replaced the abbreviated letter marks with drawn destinations, so the property that has to hold is different but no weaker: every
 * destination shows a glyph, the glyph is the one the Site named, two different icons are different drawings, an unnamed destination still gets
 * a neutral drawing rather than letters borrowed from its label, and the authored label remains the accessible name in both rail states.
 *
 * The geometry is asserted against the component's own output, not against a screenshot: the product draws a closed set, so "distinct" is a
 * statement about the drawings and "fallback" is a statement about an entry that named none.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { UnoSiteNavigationEntry } from "../../src/application/plan-uno-site-navigation";
import { UnoSiteRail } from "../../src/components/uno-site-shell";
import { UNO_NAVIGATION_ICONS, isUnoNavigationIcon, type UnoNavigationIcon } from "../../src/core/efs/uno-navigation-icon";
import { validateUnoPresentationConfig } from "../../src/core/efs/uno-presentation";
import type { UnoDictionary } from "../../src/core/i18n/uno-dictionary";

const copy = JSON.parse(
  readFileSync(resolve(import.meta.dirname, "../../deployment/i18n/en-001.json"), "utf8"),
) as unknown as UnoDictionary;

const entry = (pageId: string, label: string, icon: UnoNavigationIcon | null, current = false): UnoSiteNavigationEntry => ({
  href: `/${pageId}`,
  label,
  pageId,
  current,
  icon,
});

const starters = [
  entry("home", "Home", "home"),
  entry("about", "About this starter", "about", true),
  entry("components", "Components", "components"),
];

const render = (entries: readonly UnoSiteNavigationEntry[], state: "compact" | "expanded" = "compact") =>
  renderToStaticMarkup(
    <UnoSiteRail copy={copy} entries={entries} railHrefOf={(next) => `/uno-rail/${next}/en-001`} state={state} />,
  );

/** Every glyph in one rendered rail, in document order: one per destination in the panel, one per destination in the strip. */
const glyphs = (html: string) =>
  [...html.matchAll(/<span aria-hidden="true" class="uno-nav__mark"><svg[^>]*>(.*?)<\/svg><\/span>/gu)].map((match) => match[1] ?? "");

describe("the compact rail's destinations are drawn, not abbreviated", () => {
  it("draws one glyph per destination per presentation, and the strip and panel agree", () => {
    const drawn = glyphs(render(starters));
    expect(drawn).toHaveLength(6);
    // The panel's three and the strip's three are the same three drawings in the same order.
    expect(drawn.slice(0, 3)).toEqual(drawn.slice(3));
    // Three destinations, three different drawings.
    expect(new Set(drawn.slice(0, 3)).size).toBe(3);
  });

  it("keeps the mark free of text, so the compact rail shows no abbreviation", () => {
    const html = render(starters);
    for (const body of glyphs(html)) {
      // No text node inside the drawing: `>` may only be followed by the next tag, never by letters a font would render.
      expect(body).not.toMatch(/>[^<]*[A-Za-z]/u);
    }
    // The mark is a drawing in every state, not a text node that a font could render differently.
    expect((html.match(/class="uno-nav__mark"><svg/gu) ?? []).length).toBe(6);
  });

  it("gives every icon in the closed vocabulary its own drawing", () => {
    const drawings = UNO_NAVIGATION_ICONS.map((icon) => glyphs(render([entry("one", "One", icon)]))[0]);
    expect(drawings.every((drawing) => typeof drawing === "string" && drawing.length > 0)).toBe(true);
    expect(new Set(drawings).size).toBe(UNO_NAVIGATION_ICONS.length);
  });

  it("falls back to a neutral drawing when a Site names no icon, never to letters", () => {
    const [unnamed] = glyphs(render([entry("home", "Homepage", null), entry("about", "About", "about")]));
    const [named] = glyphs(render([entry("home", "Homepage", "home"), entry("about", "About", "about")]));
    expect(unnamed).not.toBeUndefined();
    expect(unnamed).not.toBe(named);
    // The fallback is a ring and a centred dot: geometry, not a shortening of "Homepage".
    expect(unnamed).toContain("<circle");
    expect(unnamed).not.toMatch(/>[^<]*[A-Za-z]/u);
  });

  it("keeps the authored label as the accessible name and hides every drawing from it", () => {
    const html = render(starters);
    for (const destination of starters) {
      expect(html).toContain(`aria-label="${destination.label}"`);
    }
    // Three in the panel, three in the strip, and the disclosure's own summary mark: every one of them decorative.
    expect((html.match(/aria-hidden="true" class="uno-nav__icon"/gu) ?? []).length).toBe(7);
  });

  it("marks exactly one destination as the current Page in each presentation", () => {
    expect((render(starters).match(/aria-current="page"/gu) ?? []).length).toBe(2);
  });

  it("draws the disclosure's own direction rather than typing it", () => {
    const compact = render(starters, "compact");
    expect(compact).toMatch(/aria-hidden="true" class="uno-rail__toggle-glyph"/u);
    expect(compact).not.toContain("»");
    expect(render(starters, "expanded")).not.toContain("«");
  });
});

describe("the icon declaration is a closed contract", () => {
  const site = (navigation: unknown) => ({
    version: 1,
    sites: [{ site: { facetId: "foundation", siteId: "main" }, navigation }],
  });

  it("accepts a declared icon and an omitted one", () => {
    expect(validateUnoPresentationConfig(site({ items: [{ page: "home", icon: "home" }] })))
      .toMatchObject({ accepted: true });
    expect(validateUnoPresentationConfig(site({ items: [{ page: "home" }] })))
      .toMatchObject({ accepted: true });
  });

  it("refuses an unknown token, a path, a URL or a drawing smuggled into the file", () => {
    for (const icon of ["house", "Home", "<svg/>", "https://example.com/i.svg", "home about", 7, null]) {
      expect(validateUnoPresentationConfig(site({ items: [{ page: "home", icon }] })), String(icon))
        .toMatchObject({ accepted: false, reason: "presentation:item-invalid" });
    }
  });

  it("recognises exactly its own vocabulary", () => {
    expect(isUnoNavigationIcon("home")).toBe(true);
    expect(isUnoNavigationIcon("HOME")).toBe(false);
    expect(isUnoNavigationIcon(undefined)).toBe(false);
    expect(UNO_NAVIGATION_ICONS.length).toBeGreaterThanOrEqual(3);
  });

  it("declares an explicit icon for every starter destination, and nothing else", () => {
    const text = readFileSync(resolve(process.cwd(), "deployment/site.config.json"), "utf8");
    const config = JSON.parse(text) as {
      readonly sites: readonly {
        readonly navigation?: { readonly items: readonly { readonly page: string; readonly icon?: string }[] };
      }[];
    };
    const items = config.sites[0]?.navigation?.items ?? [];
    expect(items.map((item) => [item.page, item.icon])).toEqual([
      ["home", "home"],
      ["about", "about"],
      ["components", "components"],
    ]);
    for (const item of items) expect(isUnoNavigationIcon(item.icon)).toBe(true);
  });
});
