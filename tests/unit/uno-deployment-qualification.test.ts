/**
 * Deployment qualification: **every declared published Page of every Site must actually serve**.
 *
 * WHY THIS EXISTS. Publishing a Page in the manifest is a claim; serving it is the fact. The two are different code paths —
 * the manifest/route index versus the source reader, the page-document contract and the renderer admission gate — so a Page
 * can be declared, listed in discovery, and still not be deliverable. This suite walks the committed deployment, composes the
 * address each Page claims from its own Site's binding and stored default locale, and requires the ordinary request decision
 * to answer with the same Page at that address. It is deliberately generic: it names no Site, Page or count, so it keeps
 * qualifying the whole deployment as further Sites are activated instead of being updated to match them.
 */
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { planUnoServingPage } from "../../src/config/uno-serving";
import { validateUnoManifestGraph } from "../../src/core/efs/manifest-graph";
import { readCommittedManifest, readCommittedSelection } from "../support/starter-fixture";

interface DeclaredBinding {
  readonly facetId: string;
  readonly siteId: string;
  readonly pathPrefix?: string;
}

/** The declared prefix of one binding, in the path spelling an address uses. */
function addressPrefix(binding: DeclaredBinding): string {
  return (binding.pathPrefix ?? "").replace(/\/$/u, "");
}

describe("the committed deployment serves every Page it publishes", () => {
  it("keeps every declaration inside the bounded read", () => {
    // A declaration that outgrows its cap is refused whole, which would silently remove the shell from every Site. Asserting the
    // committed sizes here turns that into a failing test at the size that caused it, not a discovery at render time. The
    // manifest has its own (larger) content budget and is asserted by its graph suite.
    for (const [name, bytes] of [
      ["deployment/site.config.json", 32 * 1024],
      ["deployment/uno.config.json", 32 * 1024],
    ] as const) {
      const size = readFileSync(new URL(`../../${name}`, import.meta.url)).byteLength;
      expect(size, `${name} is ${size} bytes`).toBeLessThan(bytes);
    }
  });

  it("answers every declared published Page at its own address", async () => {
    const graph = validateUnoManifestGraph(readCommittedManifest());
    expect(graph.accepted).toBe(true);
    if (!graph.accepted) return;

    const bindings = (readCommittedSelection()["sites"] ?? []) as DeclaredBinding[];
    const origin = String(
      (readCommittedSelection()["sites"] as { origin?: string }[] | undefined)?.[0]?.origin ?? "",
    ).replace(/^https?:\/\//u, "");
    expect(origin.length).toBeGreaterThan(0);

    const refusals: string[] = [];
    let published = 0;
    for (const entity of graph.graph.entities) {
      for (const facet of entity.facets) {
        for (const site of facet.sites) {
          const binding = bindings.find((entry) => entry.facetId === facet.id && entry.siteId === site.id);
          expect(binding, `${facet.id}/${site.id} is bound to an address`).toBeDefined();
          const prefix = addressPrefix(binding as DeclaredBinding);
          const localeKey = (site.locales?.defaultLocale ?? "en-001").toLowerCase();
          for (const page of site.pages) {
            if (page.publication !== "published") continue;
            published += 1;
            // A Home Page is published at its Site's locale root; every other Page at its own route.
            const route = page.route.length === 1 && page.route[0] === "home" ? "" : `/${page.route.join("/")}`;
            const pathname = `${prefix}/${localeKey}${route}`;
            const outcome = await planUnoServingPage({ host: origin, pathname });
            if (outcome.status !== "served") {
              refusals.push(`${pathname} — ${outcome.reason}`);
              continue;
            }
            // The address must answer with the Page that claimed it, in its own Site, not a lookalike.
            expect(outcome.page.identity.pageId, pathname).toBe(page.id);
            expect(outcome.page.identity.facetId, pathname).toBe(facet.id);
            expect(outcome.page.identity.siteId, pathname).toBe(site.id);
            expect(outcome.page.identity.localeTag, pathname).toBe(site.locales?.defaultLocale ?? "en-001");
          }
        }
      }
    }
    expect(published).toBeGreaterThan(0);
    expect(refusals).toEqual([]);
    // The walk plans every declared Page of every Site; its budget is generous because it is bounded by the deployment's own
    // size, and the assertions above are what decide it.
  }, 120_000);
});
