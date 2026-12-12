/**
 * Foundation Uno — the Site-switch planner suite (`R1`, presentation completion).
 *
 * `planUnoSiteSwitch` decides what the Site selector may render, so these tests exercise it as production code: every fixture is a plain
 * `{facetId, siteId}` pair with an `.example` origin, and every expectation is the planner's own tagged outcome. Nothing here mocks the
 * planner, re-states its source text, or asserts on a test double — a test can only pass because the planner really did select, order and
 * mark the Sites it was given.
 *
 * The identifiers are deliberately neutral (`facet-a`, `facet-b`, `main`, `third`): the planner carries no demo inventory, and a suite that
 * borrowed one would start asserting a business rather than a contract.
 */
import { describe, expect, it } from "vitest";

import {
  planUnoSiteSwitch,
  type UnoSiteSwitchCandidate,
  type UnoSiteSwitchOption,
  type UnoSiteSwitchOutcome,
} from "../../src/application/plan-uno-site-switch";

/** One neutral Site key. */
const site = (facetId: string, siteId: string) => Object.freeze({ facetId, siteId });

/** One already-proven candidate, as the composition root would hand it over. */
const candidate = (facetId: string, siteId: string, label: string, href: string): UnoSiteSwitchCandidate =>
  Object.freeze({ site: site(facetId, siteId), label, href });

/** The Site being read in most cases, and two siblings that share one identifier with it in one case each. */
const MAIN = site("facet-a", "main");
const SAME_SITE_ID_OTHER_FACET = site("facet-b", "main");
const SAME_FACET_OTHER_SITE = site("facet-a", "third");

const mainCandidate = candidate("facet-a", "main", "Facet A", "https://a.example/");
const otherFacetCandidate = candidate("facet-b", "main", "Facet B", "https://b.example/");
const otherSiteCandidate = candidate("facet-a", "third", "Facet A third", "https://third.example/");

/** Narrow a planned outcome, failing with the planner's own reason when it offered no control. */
function optionsOf(outcome: UnoSiteSwitchOutcome): readonly UnoSiteSwitchOption[] {
  if (outcome.status !== "planned") {
    throw new Error(`expected a planned control, got absent: ${outcome.reason}`);
  }
  return outcome.plan.options;
}

describe("a control with nothing to switch between", () => {
  it("plans nothing when no candidate was proven", () => {
    expect(planUnoSiteSwitch({ current: MAIN, candidates: [] })).toEqual({
      status: "absent",
      reason: "site-switch:no-eligible-site",
    });
  });

  it("plans nothing for the one Site an installation publishes", () => {
    expect(planUnoSiteSwitch({ current: MAIN, candidates: [mainCandidate] })).toEqual({
      status: "absent",
      reason: "site-switch:single-site",
    });
  });
});

describe("a Site selector must know which Site the visitor is reading", () => {
  it("offers no siblings when the current Site's own destination could not be proven", () => {
    // The two proven siblings are perfectly good destinations. Offering them would move the visitor somewhere this document cannot
    // tell them they already are, so the planner declines the control rather than the Page.
    expect(
      planUnoSiteSwitch({ current: SAME_FACET_OTHER_SITE, candidates: [mainCandidate, otherFacetCandidate] }),
    ).toEqual({ status: "absent", reason: "site-switch:current-unproven" });
  });

  it("marks the current Site once its exact pair is among the proven candidates", () => {
    const options = optionsOf(
      planUnoSiteSwitch({ current: MAIN, candidates: [otherFacetCandidate, mainCandidate] }),
    );
    expect(options.map((option) => option.current)).toEqual([false, true]);
  });
});

describe("a candidate that could not be shown is dropped, never guessed at", () => {
  it("refuses every scheme a browser may not follow, and every address that does not parse", () => {
    // One proven sibling beside each malformed candidate leaves exactly one eligible Site, which is the planner's own way of saying
    // "this one was dropped": a survivor count of two would have produced a control, and a count of zero would have said so too.
    for (const href of [
      "javascript:alert(1)",
      "mailto:someone@b.example",
      "data:text/html,hello",
      "ftp://files.example/",
      "/en-001",
      "//a.example/",
      "b.example/second",
      "not a url",
      "https://",
      "https:///",
    ]) {
      expect(
        planUnoSiteSwitch({
          current: MAIN,
          candidates: [mainCandidate, candidate("facet-b", "second", "Second", href)],
        }),
        href,
      ).toEqual({ status: "absent", reason: "site-switch:single-site" });
    }
  });

  it("refuses an empty, untrimmed or control-bearing label", () => {
    for (const label of ["", "  ", " Padded", "Padded ", "line\nbreak", "nul\u0000byte", "delete\u007fchar"]) {
      expect(
        planUnoSiteSwitch({
          current: MAIN,
          candidates: [mainCandidate, candidate("facet-b", "second", label, "https://second.example/")],
        }),
        JSON.stringify(label),
      ).toEqual({ status: "absent", reason: "site-switch:single-site" });
    }
  });

  it("keeps the well-formed siblings planned around the malformed ones", () => {
    const options = optionsOf(
      planUnoSiteSwitch({
        current: MAIN,
        candidates: [
          candidate("facet-b", "second", "Second", "javascript:alert(1)"),
          candidate("facet-b", "fourth", "", "https://fourth.example/"),
          otherSiteCandidate,
          otherFacetCandidate,
          mainCandidate,
        ],
      }),
    );
    // Two of the five cannot be shown; the three that can keep their authored order.
    expect(options.map((option) => [option.site.facetId, option.site.siteId])).toEqual([
      ["facet-a", "third"],
      ["facet-b", "main"],
      ["facet-a", "main"],
    ]);
  });
});

describe("duplicate Sites and the caller's authored order", () => {
  it("keeps a duplicate Site's first proven destination", () => {
    const options = optionsOf(
      planUnoSiteSwitch({
        current: MAIN,
        candidates: [
          mainCandidate,
          candidate("facet-b", "main", "Facet B first", "https://b.example/first/"),
          candidate("facet-b", "main", "Facet B second", "https://b.example/second/"),
        ],
      }),
    );
    expect(options.map((option) => [option.label, option.href])).toEqual([
      ["Facet A", "https://a.example/"],
      ["Facet B first", "https://b.example/first/"],
    ]);
  });

  it("lets a later well-formed duplicate stand in for one that could not be shown", () => {
    // Deduplication runs after the eligibility gate, so an unservable first entry does not claim the Site and leave the control with
    // no usable destination for it.
    const options = optionsOf(
      planUnoSiteSwitch({
        current: MAIN,
        candidates: [
          mainCandidate,
          candidate("facet-b", "main", "Facet B broken", "mailto:someone@b.example"),
          candidate("facet-b", "main", "Facet B proven", "https://b.example/proven/"),
        ],
      }),
    );
    expect(options.map((option) => option.label)).toEqual(["Facet A", "Facet B proven"]);
  });

  it("preserves the caller's order instead of sorting or hoisting the current Site", () => {
    // Alphabetical order would begin at "Alpha" and a current-first control would begin at "Facet A". Neither is the authored order.
    const options = optionsOf(
      planUnoSiteSwitch({
        current: MAIN,
        candidates: [
          candidate("facet-b", "third", "Zulu", "https://zulu.example/"),
          candidate("facet-b", "main", "Alpha", "https://alpha.example/"),
          mainCandidate,
        ],
      }),
    );
    expect(options.map((option) => option.label)).toEqual(["Zulu", "Alpha", "Facet A"]);
    expect(options.map((option) => option.current)).toEqual([false, false, true]);
  });
});

describe("two facets publishing the same Site identifier", () => {
  it("treats the pairs as distinct Sites and marks only the exact pair current", () => {
    const options = optionsOf(
      planUnoSiteSwitch({ current: SAME_SITE_ID_OTHER_FACET, candidates: [mainCandidate, otherFacetCandidate] }),
    );
    expect(options.map((option) => [option.site.facetId, option.site.siteId, option.current])).toEqual([
      ["facet-a", "main", false],
      ["facet-b", "main", true],
    ]);
  });

  it("plans no control when only one identifier of the current pair matches", () => {
    // A Site is the whole pair: matching `siteId` alone is a different Site, and matching `facetId` alone is a different one too.
    expect(
      planUnoSiteSwitch({ current: site("facet-c", "main"), candidates: [mainCandidate, otherFacetCandidate] }),
    ).toEqual({ status: "absent", reason: "site-switch:current-unproven" });
    expect(
      planUnoSiteSwitch({ current: site("facet-a", "elsewhere"), candidates: [mainCandidate, otherSiteCandidate] }),
    ).toEqual({ status: "absent", reason: "site-switch:current-unproven" });
  });
});

describe("an installation with many Sites", () => {
  it("offers all eighty published Sites, truncating nothing", () => {
    // The planner bounds the *values*, never the count: how many Sites exist is the declarations' decision, so an implementation that
    // capped the list would silently stop publishing a Site the installation really serves.
    const many = Array.from({ length: 80 }, (_, index) =>
      candidate("facet-a", `site-${index}`, `Site ${index}`, `https://site-${index}.example/`),
    );
    const options = optionsOf(planUnoSiteSwitch({ current: site("facet-a", "site-0"), candidates: many }));

    expect(many).toHaveLength(80);
    expect(options).toHaveLength(80);
    expect(options.map((option) => option.site.siteId)).toEqual(many.map((entry) => entry.site.siteId));
    expect(options.filter((option) => option.current)).toHaveLength(1);
    expect(options[0]?.current).toBe(true);
  });
});
