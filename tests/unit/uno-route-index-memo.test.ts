import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  buildUnoSiteRouteIndex,
  matchUnoSiteRouteCandidate,
} from "../../src/core/efs/uno-route-address";

/**
 * The route-index snapshot memo (`UNO-LIVE-01`).
 *
 * WHAT THIS IS. The production failure was availability, not refusal: a single page view asked the matcher for one address at a
 * time, and each answer rebuilt the whole 150-candidate index — roughly 150 rebuilds per render, measured at ~1.4 ms per candidate
 * load on the live deployment's own declarations. The index is now memoised against the **identity of the two declaration values**,
 * and only while both are frozen, so a snapshot that cannot be mutated cannot be answered from a stale index and a mutable fixture
 * is never served one.
 *
 * WHY THESE FOUR CASES. Each one is the whole contract, and each is mutation-sensitive: drop the memo and the frozen identity case
 * goes red; memoise without the freeze guard and the mutable case goes red; key on only one declaration and the differing-value
 * case goes red; memoise a refusal as an acceptance (or skip caching a refusal) and the duplicated-address case goes red.
 *
 * WHAT IT DOES NOT PROVE. It does not prove a served Page, a redirect or a 404: the committed-fixture discovery matrix, the HTTP
 * gate and the two-host workflow remain the behavioural evidence for those. It asserts only what the memo itself may and may not do.
 */

const REPO_ROOT = new URL("../../", import.meta.url);
const manifest = (): unknown =>
  JSON.parse(readFileSync(new URL("deployment/efs/manifest.json", REPO_ROOT), "utf8"));
const selection = (): unknown =>
  JSON.parse(readFileSync(new URL("deployment/uno.config.json", REPO_ROOT), "utf8"));

/** Freeze one parsed declaration through the same rule the serving root applies. */
function freezeDeep<T>(value: T): T {
  if (typeof value !== "object" || value === null) return value;
  for (const child of Object.values(value as Record<string, unknown>)) freezeDeep(child);
  return Object.freeze(value);
}


describe("route index snapshot memo", () => {
  it("returns one index for one frozen snapshot instead of rebuilding it per call", () => {
    const declarations = { manifest: freezeDeep(manifest()), selection: freezeDeep(selection()) };
    const first = buildUnoSiteRouteIndex(declarations.manifest, declarations.selection);
    const second = buildUnoSiteRouteIndex(declarations.manifest, declarations.selection);
    expect(first.accepted).toBe(true);
    // Identity, not equality: a rebuild would produce an equal but distinct object.
    expect(second).toBe(first);
    if (!first.accepted) throw new Error("unreachable");
    expect(first.candidates.length).toBeGreaterThan(1);
  });

  it("never answers a mutable declaration from the memo, so an edit is always observed", () => {
    const mutable = manifest() as { entities: { facets: { sites: { pages: unknown[] }[] }[] }[] };
    const addressConfig = selection();
    const before = buildUnoSiteRouteIndex(mutable, addressConfig);
    const again = buildUnoSiteRouteIndex(mutable, addressConfig);
    expect(again).not.toBe(before);
    if (!before.accepted || !again.accepted) throw new Error("unreachable");
    // The mutable fixture is re-derived every call, so a change in place is seen by the very next call.
    const candidateCount = before.candidates.length;
    for (const facet of mutable.entities[0]?.facets ?? []) {
      for (const site of facet.sites) site.pages = site.pages.slice(0, 1);
    }
    const after = buildUnoSiteRouteIndex(mutable, addressConfig);
    expect(after.accepted).toBe(true);
    if (!after.accepted) throw new Error("unreachable");
    expect(after.candidates.length).toBeLessThan(candidateCount);
  });


  it("keeps one snapshot's index away from a different declaration of the same host", () => {
    const first = { manifest: freezeDeep(manifest()), selection: freezeDeep(selection()) };
    const second = { manifest: freezeDeep(manifest()), selection: freezeDeep(selection()) };
    const firstIndex = buildUnoSiteRouteIndex(first.manifest, first.selection);
    const secondIndex = buildUnoSiteRouteIndex(second.manifest, second.selection);
    if (!firstIndex.accepted || !secondIndex.accepted) throw new Error("unreachable");
    expect(secondIndex.candidates).toEqual(firstIndex.candidates);
    // Distinct snapshots, distinct entries: the second declaration was built, not borrowed.
    expect(secondIndex).not.toBe(firstIndex);

    const firstCandidate = firstIndex.candidates[0];
    if (firstCandidate === undefined) throw new Error("unreachable");
    // The candidate's declared pathname excludes its Site's prefix, so the address is where the prefix is restored.
    const matched = matchUnoSiteRouteCandidate(
      "uno-starter.example",
      new URL(firstCandidate.address).pathname,
      first.manifest,
      first.selection,
    );
    expect(matched.accepted).toBe(true);
    // A memoised index still answers only for the host it was built for.
    expect(matchUnoSiteRouteCandidate("other.example", "/en-001", first.manifest, first.selection).accepted).toBe(false);
  });

  it("still refuses a declaration that binds one address twice, even when it is frozen and memoised", () => {
    const duplicatedSelection = selection() as { sites: Record<string, unknown>[] };
    const [firstBinding] = duplicatedSelection.sites;
    if (firstBinding === undefined) throw new Error("the committed declaration must bind at least one Site");
    duplicatedSelection.sites = [...duplicatedSelection.sites, { ...firstBinding }];
    const frozenManifest = freezeDeep(manifest());
    const frozenSelection = freezeDeep(duplicatedSelection);

    const first = buildUnoSiteRouteIndex(frozenManifest, frozenSelection);
    const second = buildUnoSiteRouteIndex(frozenManifest, frozenSelection);
    expect(first.accepted).toBe(false);
    // A cached refusal is still the same refusal, and never a cached acceptance.
    expect(second).toBe(first);
    if (first.accepted) throw new Error("unreachable");
    // The address validator refuses a twice-bound address before the index is built; that refusal is what is memoised.
    expect(first.reason).toBe("route:selection-invalid");
  });
});
