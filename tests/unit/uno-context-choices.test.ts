/**
 * Foundation Uno — the four-selector planner suite (`WO-STD-008` §9.2).
 *
 * WHAT THIS PROVES. The planner decides order, selection and form — and nothing else — so this suite is written against the **committed
 * declarations** rather than against hardcoded demo counts: the Facet list, each Facet's Site count, each Site's Page count and each Site's
 * declared locales are read from `deployment/`, and the expected form of every selector is derived from them. A declaration change therefore moves
 * the expectation with it instead of leaving a fixed-inventory assertion behind.
 *
 * WHAT IT DOES NOT DO. It never asserts on a mock, a harness or another test: every case is an ordinary call to a pure function with data of the
 * same shape the serving pipeline supplies.
 */
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  UNO_CONTEXT_SELECTOR_ORDER,
  planUnoContextChoices,
  resolveUnoContextGroupTarget,
  resolveUnoContextVisibility,
  type UnoContextChoicesInput,
  type UnoContextFacetCandidate,
} from "../../src/application/plan-uno-context-choices";
import { UNO_CONTEXT_ALL_VISIBLE } from "../../src/core/efs/uno-presentation-shell";

interface DeclaredSite {
  readonly siteId: string;
  readonly locales: readonly string[];
  readonly pages: readonly string[];
}

interface DeclaredFacet {
  readonly facetId: string;
  readonly sites: readonly DeclaredSite[];
}

/** The committed graph: one Entity's Facets, each Facet's Sites, and each Site's locales and Pages. */
const declared: readonly DeclaredFacet[] = ((): readonly DeclaredFacet[] => {
  const manifest = JSON.parse(readFileSync("deployment/efs/manifest.json", "utf8")) as {
    entities: {
      facets: {
        id: string;
        sites: { id: string; locales: { supportedLocales: string[] }; pages: { id: string }[] }[];
      }[];
    }[];
  };
  const entity = manifest.entities[0];
  if (entity === undefined) throw new Error("no entity");
  return entity.facets.map((facet) => ({
    facetId: facet.id,
    sites: facet.sites.map((site) => ({
      siteId: site.id,
      locales: site.locales.supportedLocales,
      pages: site.pages.map((page) => page.id),
    })),
  }));
})();

/**
 * The authored Facet order and labels: the planner must preserve exactly this order.
 *
 * WHY IT FALLS BACK TO THE MANIFEST. `context.facets` is authored presentation, not a platform requirement: the demonstration
 * supplies it, and an installation is entitled to supply none — the neutral starter does not, and its Facet inventory is still
 * declared by the manifest. The planner is handed whatever the installation declares, so the expectation is derived the same
 * way: the authored order and labels where they exist, and the manifest's own Facet order otherwise. Nothing here asserts that
 * any demonstration Facet or Site exists, so the same bytes express the platform behaviour on either installation.
 */
const authoredFacets: readonly { facetId: string; defaultSiteId: string | null; label: string }[] = ((): readonly {
  facetId: string;
  defaultSiteId: string | null;
  label: string;
}[] => {
  const config = JSON.parse(readFileSync("deployment/site.config.json", "utf8")) as {
    context?: { facets?: { facetId: string; defaultSiteId?: string; labels?: Record<string, string> }[] };
  };
  const context = config.context?.facets ?? [];
  if (context.length > 0) {
    return context.map((facet) => ({
      facetId: facet.facetId,
      defaultSiteId: facet.defaultSiteId ?? null,
      label: facet.labels?.["en-001"] ?? facet.facetId,
    }));
  }
  // No authored context inventory: the Facets the manifest declares are the ones this installation offers, in its own order.
  return declared.map((facet) => ({ facetId: facet.facetId, defaultSiteId: null, label: facet.facetId }));
})();

/** One proved-looking destination path. The planner never proves a destination; the serving layer does. */
function hrefOf(...segments: readonly string[]): string {
  return `/${segments.join("/")}`;
}

/** The full planner input for one position, with every candidate the declarations offer, in the authored Facet order. */
function inputFor(facetId: string, siteId: string, pageId: string, localeTag: string): UnoContextChoicesInput {
  const facets: UnoContextFacetCandidate[] = authoredFacets
    .map((authored) => {
      const facet = declared.find((candidate) => candidate.facetId === authored.facetId);
      return {
        facetId: authored.facetId,
        label: authored.label,
        defaultSiteId: authored.defaultSiteId,
        sites: (facet?.sites ?? []).map((site) => ({
          facetId: authored.facetId,
          siteId: site.siteId,
          label: site.siteId,
          href: hrefOf(authored.facetId, site.siteId, pageId),
        })),
      };
    })
    .filter((facet) => facet.sites.length > 0);
  const currentFacet = declared.find((facet) => facet.facetId === facetId);
  const currentSite = currentFacet?.sites.find((site) => site.siteId === siteId);
  return {
    facets,
    current: { facetId, siteId, pageId, localeTag },
    pages: (currentSite?.pages ?? []).map((id) => ({ pageId: id, label: id, href: hrefOf(facetId, siteId, id) })),
    languages: (currentSite?.locales ?? []).map((tag) => ({
      localeTag: tag,
      label: tag,
      href: hrefOf(facetId, siteId, tag),
    })),
    visibility: { site: null, page: null },
  };
}

/** Every declared position: one case per Site, so no Site's own counts are assumed away. */
const positions = declared.flatMap((facet) =>
  facet.sites.map((site) => ({ facetId: facet.facetId, siteId: site.siteId, site })),
);

/** One declared position, ready to plan. */
function planAt(position: (typeof positions)[number]) {
  const pageId = position.site.pages[0] ?? "home";
  const localeTag = position.site.locales[0] ?? "en-001";
  return planUnoContextChoices(inputFor(position.facetId, position.siteId, pageId, localeTag));
}

describe("the four-selector planner", () => {
  it("plans exactly four selectors, in Facet → Site → Page → Language order", () => {
    for (const position of positions) {
      const outcome = planAt(position);
      expect(outcome.status, `${position.facetId}/${position.siteId}`).toBe("planned");
      if (outcome.status !== "planned") return;
      expect(outcome.selectors.map((selector) => selector.key)).toEqual([...UNO_CONTEXT_SELECTOR_ORDER]);
    }
  });

  it("offers the authored Facets in the authored order, and only the current Facet's Sites", () => {
    for (const position of positions) {
      const outcome = planAt(position);
      if (outcome.status !== "planned") return;
      const [facet, site] = outcome.selectors;
      expect(facet.options.map((option) => option.label)).toEqual(authoredFacets.map((authored) => authored.label));
      const currentFacet = declared.find((candidate) => candidate.facetId === position.facetId);
      expect(site.options.map((option) => option.label)).toEqual(currentFacet?.sites.map((entry) => entry.siteId));
    }
  });

  it("states a single eligible choice and offers a dropdown for two or more — from the declared counts", () => {
    for (const position of positions) {
      const outcome = planAt(position);
      if (outcome.status !== "planned") return;
      const [facet, site, page, language] = outcome.selectors;
      // Facets: one declaration, one option set.
      expect(facet.options).toHaveLength(declared.length);
      expect(facet.kind).toBe(declared.length > 1 ? "select" : "static");
      // Sites: only this Facet's own Sites may be offered.
      const siteCount = declared.find((entry) => entry.facetId === position.facetId)?.sites.length ?? 0;
      expect(site.options).toHaveLength(siteCount);
      expect(site.kind).toBe(siteCount > 1 ? "select" : "static");
      // Pages: the Site's own published Pages.
      expect(page.options).toHaveLength(position.site.pages.length);
      expect(page.kind).toBe(position.site.pages.length > 1 ? "select" : "static");
      // Languages: the Site's declared locales only.
      expect(language.options).toHaveLength(position.site.locales.length);
      expect(language.kind).toBe(position.site.locales.length > 1 ? "select" : "static");
      // Exactly one option per selector is the one being read.
      for (const selector of outcome.selectors) {
        expect(selector.options.filter((option) => option.current)).toHaveLength(1);
      }
    }
  });

  it("marks the current Facet, Site, Page and language", () => {
    const position = positions.find(
      (candidate) => candidate.site.pages.length > 1 && candidate.site.locales.length > 0,
    );
    expect(position).toBeDefined();
    if (position === undefined) return;
    const pageId = position.site.pages[0] ?? "home";
    const localeTag = position.site.locales[0] ?? "en-001";
    const outcome = planUnoContextChoices(inputFor(position.facetId, position.siteId, pageId, localeTag));
    if (outcome.status !== "planned") return;
    const [facet, site, page, language] = outcome.selectors;
    expect(facet.currentLabel).toBe(authoredFacets.find((f) => f.facetId === position.facetId)?.label);
    expect(site.currentLabel).toBe(position.siteId);
    expect(page.currentLabel).toBe(pageId);
    expect(language.currentLabel).toBe(localeTag);
  });
});

describe("per-Page visibility", () => {
  it("applies the Page's own setting over the Site default, and keeps unset or unrecognised keys visible", () => {
    // Unset everywhere: visible, which is the compatibility answer.
    expect(resolveUnoContextVisibility(null, null)).toEqual(UNO_CONTEXT_ALL_VISIBLE);
    // A Site hiding one selector hides exactly that one.
    expect(resolveUnoContextVisibility({ ...UNO_CONTEXT_ALL_VISIBLE, page: false }, null)).toEqual({
      ...UNO_CONTEXT_ALL_VISIBLE,
      page: false,
    });
    // A Page override narrows the Site default and nothing else.
    expect(
      resolveUnoContextVisibility(
        { ...UNO_CONTEXT_ALL_VISIBLE, site: false },
        { ...UNO_CONTEXT_ALL_VISIBLE, language: false },
      ),
    ).toEqual({ ...UNO_CONTEXT_ALL_VISIBLE, site: false, language: false });
    // An unrecognised value arrived already lenient, so it is visible rather than hiding a control nobody hid.
    expect(resolveUnoContextVisibility(null, { ...UNO_CONTEXT_ALL_VISIBLE, facet: true })).toEqual(
      UNO_CONTEXT_ALL_VISIBLE,
    );
  });

  it("keeps a hidden selector planned but flagged, so the shell omits it and keeps the other three", () => {
    const position = positions.find((candidate) => candidate.site.pages.length > 1);
    expect(position).toBeDefined();
    if (position === undefined) return;
    const base = inputFor(
      position.facetId,
      position.siteId,
      position.site.pages[0] ?? "home",
      position.site.locales[0] ?? "en-001",
    );
    const outcome = planUnoContextChoices({
      ...base,
      visibility: { site: null, page: { ...UNO_CONTEXT_ALL_VISIBLE, language: false } },
    });
    expect(outcome.status).toBe("planned");
    if (outcome.status !== "planned") return;
    expect(outcome.selectors.map((selector) => [selector.key, selector.visible])).toEqual([
      ["facet", true],
      ["site", true],
      ["page", true],
      ["language", false],
    ]);
  });
});

describe("counterpart Pages", () => {
  const groups = { about: "about", contact: "contact" };

  it("lands on the Page carrying the same authored group", () => {
    expect(
      resolveUnoContextGroupTarget({
        currentPageId: "contact",
        groups,
        targetGroups: { "how-it-works": "about", "contact-us": "contact" },
      }),
    ).toBe("contact-us");
  });

  it("falls back to Home when the Page is ungrouped, and when the target publishes no counterpart", () => {
    // A legal Page is deliberately left ungrouped, so the no-match path is real rather than hypothetical.
    expect(
      resolveUnoContextGroupTarget({ currentPageId: "legal", groups, targetGroups: { contact: "contact" } }),
    ).toBeNull();
    expect(resolveUnoContextGroupTarget({ currentPageId: "about", groups, targetGroups: {} })).toBeNull();
  });

  it("refuses to choose when one target Site has two Pages in the same group", () => {
    expect(
      resolveUnoContextGroupTarget({
        currentPageId: "about",
        groups,
        targetGroups: { "about-one": "about", "about-two": "about" },
      }),
    ).toBeNull();
  });
});

describe("destination rejection", () => {
  it("drops an option whose destination is not one proved same-origin path", () => {
    const base = inputFor("uno", "project", "home", "en-001");
    const first = base.facets[0];
    if (first === undefined) return;
    const outcome = planUnoContextChoices({
      ...base,
      facets: [
        {
          ...first,
          sites: [
            { facetId: first.facetId, siteId: "absolute", label: "Absolute", href: "https://elsewhere.example/x" },
            { facetId: first.facetId, siteId: "script", label: "Script", href: "javascript:alert(1)" },
            { facetId: first.facetId, siteId: "protocol", label: "Protocol", href: "//elsewhere.example/x" },
            { facetId: first.facetId, siteId: "kept", label: "Kept", href: "/project/kept" },
          ],
        },
        ...base.facets.slice(1),
      ],
    });
    if (outcome.status !== "planned") return;
    // The Site selector is the one that offers this Facet's Sites, so it is where the rejected destinations would have appeared.
    expect(outcome.selectors[1].options.map((option) => option.value)).toEqual(["/project/kept"]);
  });

  it("reports an absence when nothing eligible is proved at all", () => {
    const base = inputFor("uno", "project", "home", "en-001");
    const outcome = planUnoContextChoices({
      ...base,
      facets: base.facets.map((facet) => ({ ...facet, sites: facet.sites.map((site) => ({ ...site, href: "" })) })),
    });
    expect(outcome).toEqual({ status: "absent", reason: "context:no-eligible-choice" });
  });

  it("reports an absence when the installation authored no Facet inventory", () => {
    expect(planUnoContextChoices({ ...inputFor("uno", "project", "home", "en-001"), facets: [] })).toEqual({
      status: "absent",
      reason: "context:not-configured",
    });
  });
});

/**
 * `OWNER-LIVE-05` AC5 — the Page selector's declaration-derived grouping.
 *
 * WHY HERE. The planner does not decide which Page is legal; the serving layer derives that from the Site's footer declarations. What the planner
 * must guarantee is the presentation invariant every caller relies on: `content` precedes `legal`, each group keeps its own order, and a caller that
 * knows nothing about groups still gets the compatibility answer (`content`). The cases below are the test's own data, not a Site or a Page.
 */
describe("Page grouping", () => {
  // Declared-position independent: the first declared Site is the neutral starter's own Site on either lineage, so this suite asserts the
  // planner's contract without depending on any demonstration's Site id, Page count or locale.
  const firstFacet = declared[0];
  const firstSite = firstFacet?.sites[0];
  const base = inputFor(
    firstFacet?.facetId ?? "",
    firstSite?.siteId ?? "",
    firstSite?.pages[0] ?? "home",
    firstSite?.locales[0] ?? "en-001",
  );

  it("defaults an ungrouped Page to content, so an older caller is unchanged", () => {
    const outcome = planUnoContextChoices(base);
    expect(outcome.status).toBe("planned");
    if (outcome.status !== "planned") return;
    const page = outcome.selectors[2];
    expect(page.options.every((option) => option.group === "content")).toBe(true);
  });

  it("keeps content before legal and preserves the order inside each group, from any input order", () => {
    const outcome = planUnoContextChoices({
      ...base,
      pages: [
        // Deliberately supplied legal-first, so the planner's own partition is what the assertion proves.
        { pageId: "legal-one", label: "Legal one", href: "/grouping/a", group: "legal" },
        { pageId: "content-one", label: "Content one", href: "/grouping/b", group: "content" },
        { pageId: "legal-two", label: "Legal two", href: "/grouping/c", group: "legal" },
        { pageId: "content-two", label: "Content two", href: "/grouping/d", group: "content" },
      ],
    });
    expect(outcome.status).toBe("planned");
    if (outcome.status !== "planned") return;
    expect(outcome.selectors[2].options.map((option) => [option.label, option.group])).toEqual([
      ["Content one", "content"],
      ["Content two", "content"],
      ["Legal one", "legal"],
      ["Legal two", "legal"],
    ]);
  });

  it("drops a duplicate destination before grouping, so one Page never appears twice", () => {
    const outcome = planUnoContextChoices({
      ...base,
      pages: [
        { pageId: "a", label: "Legal copy", href: "/grouping/same", group: "legal" },
        { pageId: "b", label: "Content copy", href: "/grouping/same", group: "content" },
      ],
    });
    expect(outcome.status).toBe("planned");
    if (outcome.status !== "planned") return;
    expect(outcome.selectors[2].options).toHaveLength(1);
    expect(outcome.selectors[2].options[0]?.group).toBe("legal");
  });
});

/**
 * `OWNER-LIVE-06` AC2 — the language row carries the resolved words, and nothing else changes.
 *
 * WHY THIS BELONGS IN THE PLANNER SUITE. `OWNER-LIVE-06` removes a technical tag from the visible language label; the planner is the last
 * place that could silently re-add one, reorder the row, or rewrite a destination. These cases therefore assert the opposite: whatever words
 * the serving layer resolved arrive unchanged, in their declared order, with the href the publication proved.
 */
describe("language labels", () => {
  // The declarations decide what is offered: pick the first Site that offers more than one locale, so the case is real on either lineage.
  const positions = declared.flatMap((facet) =>
    facet.sites.map((site) => ({ facetId: facet.facetId, siteId: site.siteId, site })),
  );
  const chosen = positions.find((position) => position.site.locales.length >= 2) ?? positions[0];
  const base = inputFor(
    chosen?.facetId ?? "",
    chosen?.siteId ?? "",
    chosen?.site.pages[0] ?? "home",
    chosen?.site.locales[0] ?? "en-001",
  );
  // The destinations stay exactly the paths the declarations proved; only the visible words are the test's own.
  const labels = ["English (International)", "English (UK)", "English (US)", "English (CA)", "English (AU)"];
  const languages = base.languages.map((entry, index) => ({ ...entry, label: labels[index] ?? entry.label }));

  it("carries each language's resolved label and href verbatim, in declared order", () => {
    const outcome = planUnoContextChoices({ ...base, languages });
    expect(outcome.status).toBe("planned");
    if (outcome.status !== "planned") return;
    const language = outcome.selectors[3];
    expect(language.options.map((option) => [option.label, option.value])).toEqual(
      languages.map((entry) => [entry.label, entry.href]),
    );
    // A resolved human label never carries a technical tag, and the planner never invents a second destination.
    expect(language.options.every((option) => !/\([a-z]{2,3}(?:-[A-Za-z0-9]{2,8})+\)$/u.test(option.label))).toBe(true);
    expect(new Set(language.options.map((option) => option.value)).size).toBe(language.options.length);
  });

  it("keeps the served locale marked current by its identity, not by its label", () => {
    const outcome = planUnoContextChoices({ ...base, languages });
    expect(outcome.status).toBe("planned");
    if (outcome.status !== "planned") return;
    const language = outcome.selectors[3];
    const current = language.options.filter((option) => option.current);
    expect(current).toHaveLength(1);
    expect(current[0]?.value).toBe(base.languages.find((entry) => entry.localeTag === base.current.localeTag)?.href);
  });
});
