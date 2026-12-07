/**
 * Project integration: one installation, distinct businesses, one way back.
 *
 * WHY THIS EXISTS. The topology is only integrated if three things hold **together**: every Site is reachable from the project's
 * own gateway, no two businesses wear the same mark, and a business Site always offers a way back to the project. Each is a
 * declaration fact, so this suite asserts them over the committed authorities rather than the rendered output, and the HTTP gate
 * proves the same addresses answer.
 */
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { validateUnoPresentationConfig } from "../../src/core/efs/uno-presentation";
import { validateUnoManifestGraph } from "../../src/core/efs/manifest-graph";
import { readCommittedManifest, readCommittedSelection } from "../support/starter-fixture";

const REPO_ROOT = new URL("../../", import.meta.url);

interface DeclaredSite {
  readonly facetId: string;
  readonly siteId: string;
  readonly pathPrefix?: string;
}

function committedPresentation(): { version: number; sites: Record<string, unknown>[] } {
  return JSON.parse(readFileSync(new URL("deployment/site.config.json", REPO_ROOT), "utf8")) as {
    version: number;
    sites: Record<string, unknown>[];
  };
}

describe("the committed deployment is one integrated installation", () => {
  it("gives every business its own mark, and the project its own", () => {
    const presentation = committedPresentation();
    const validated = validateUnoPresentationConfig(presentation);
    expect(validated.accepted).toBe(true);
    if (!validated.accepted) return;

    const marksByFacet = new Map<string, Set<string>>();
    for (const site of validated.config.sites) {
      const mark = site.shell.branding?.header?.path;
      expect(mark, `${site.site.facetId}/${site.site.siteId} declares a header mark`).toBeTruthy();
      const set = marksByFacet.get(site.site.facetId) ?? new Set<string>();
      set.add(String(mark));
      marksByFacet.set(site.site.facetId, set);
      // A mark is a served, owned asset.
      expect(() => readFileSync(new URL(`public/brand/${String(mark)}`, REPO_ROOT))).not.toThrow();
    }
    // Every business wears exactly one mark, and no two businesses wear the same one.
    const projectMarks = marksByFacet.get("foundation");
    expect(projectMarks).toBeDefined();
    for (const [facet, marks] of marksByFacet) {
      expect(marks.size, `${facet} uses one mark`).toBe(1);
      if (facet === "foundation") continue;
      for (const mark of marks) expect(projectMarks?.has(mark), `${facet} uses its own mark`).toBe(false);
    }
    expect(new Set([...marksByFacet.values()].map((marks) => [...marks][0])).size).toBe(marksByFacet.size);
  });

  it("offers a way back to the project from every Site that is not the project's own entry", () => {
    const presentation = committedPresentation();
    const validated = validateUnoPresentationConfig(presentation);
    expect(validated.accepted).toBe(true);
    if (!validated.accepted) return;
    const entry = (readCommittedSelection()["default"] ?? {}) as { facetId?: string; siteId?: string };

    for (const site of validated.config.sites) {
      const isEntry = site.site.facetId === entry.facetId && site.site.siteId === entry.siteId;
      if (isEntry) continue;
      expect(site.shell.returnLink, `${site.site.facetId}/${site.site.siteId} offers a return path`).not.toBeNull();
      // A return path is root-relative and names the installation's own entry.
      expect(site.shell.returnLink?.href.startsWith("/")).toBe(true);
    }
  });

  it("publishes the project's own Sites inside the same Entity and Facet as the entry", () => {
    const graph = validateUnoManifestGraph(readCommittedManifest());
    expect(graph.accepted).toBe(true);
    if (!graph.accepted) return;
    const entry = (readCommittedSelection()["default"] ?? {}) as { facetId?: string; siteId?: string };
    const foundation = graph.graph.entities[0]?.facets.find((facet) => facet.id === entry.facetId);
    expect(foundation, "the entry Site's Facet").toBeDefined();
    // The gateway Site and the project's other edition are siblings: two project Sites, in one Entity, not one Site relabelled.
    expect(foundation!.sites.map((site) => site.id)).toEqual(["main", "germany"]);
    const bindings = (readCommittedSelection()["sites"] ?? []) as DeclaredSite[];
    for (const site of foundation!.sites) {
      const binding = bindings.find((candidate) => candidate.facetId === foundation!.id && candidate.siteId === site.id);
      expect(binding, `${site.id} is bound to an address`).toBeDefined();
    }
  });
});
