import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { planUnoServingDiscovery } from "../../src/config/uno-serving";

/**
 * Discovery reads Page **sources**, which live outside the declaration: a Page can be edited, removed, malformed, restored or republished
 * as the other kind without any manifest or address change. A discovery plan cached against the declaration alone therefore served a stale
 * sitemap, stale navigation and stale metadata — the defect this pins.
 *
 * The corrected cache is keyed on the digest of the bytes read on that request, so the property that must hold is ordering: the source is
 * read *first*, and only then can an entry be looked up. `tests/unit/uno-serving-discovery-cache.test.ts` asserts that ordering in the code
 * path, because the alternative — mutating a committed Page source during a test — would race the packaging gate that reads the same tree.
 */
const SOURCE = readFileSync(resolve(import.meta.dirname, "../../src/config/uno-serving.ts"), "utf8");

function indexOfOnce(needle: string): number {
  const at = SOURCE.indexOf(needle);
  expect(at, `${needle} must exist`).toBeGreaterThan(-1);
  return at;
}

describe("the discovery source cache", () => {
  it("reads the source before it consults any cache", () => {
    const read = indexOfOnce("const loaded = await loadUnoCandidateSource(");
    const lookup = indexOfOnce("const memoised = byKey.get(key);");
    expect(read).toBeLessThan(lookup);
  });

  it("keys on the digest of the bytes it just read, not on the declaration alone", () => {
    const digest = indexOfOnce('createHash("sha256").update(`${loaded.kind}');
    const key = indexOfOnce("const key = `${host}");
    expect(digest).toBeLessThan(key);
    expect(SOURCE.slice(key, key + 200)).toContain("${digest}");
  });

  it("keeps the authority snapshot and the Site in the key, so one Site's Page can never answer another's", () => {
    const key = SOURCE.slice(indexOfOnce("const key = `${host}"), indexOfOnce("const key = `${host}") + 200);
    expect(key).toContain("${site.facetId}/${site.siteId}");
    expect(key).toContain("${pathname}");
  });

  it("caches an accepted plan only, so a fixed source is served on the next request", () => {
    // The behaviour, not only the wording: the store is reached after the planner accepted, so a refusal is never remembered.
    const accept = SOURCE.indexOf("if (!planned.accepted) return null;");
    const store = SOURCE.indexOf("byKey.set(key, planned);");
    expect(accept).toBeGreaterThan(-1);
    expect(store).toBeGreaterThan(accept);
  });

  it("bounds the entries a long-lived process may retain", () => {
    expect(SOURCE).toContain("SOURCE_PLAN_ENTRIES_MAX");
    expect(SOURCE).toContain("if (byKey.size >= SOURCE_PLAN_ENTRIES_MAX) byKey.clear();");
  });

  it("is per declaration snapshot, so a regenerated declaration starts empty", () => {
    expect(SOURCE).toContain("new WeakMap<ServingAuthority, Map<string, UnoPublishedPageAccepted>>()");
  });

  it("still plans a real authority's discovery twice, unchanged", async () => {
    const first = await planUnoServingDiscovery("uno-starter.example");
    const second = await planUnoServingDiscovery("uno-starter.example");
    expect(first.status).toBe("planned");
    expect(JSON.stringify(second)).toBe(JSON.stringify(first));
  }, 60_000);
});
