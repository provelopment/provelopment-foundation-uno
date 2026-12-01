/**
 * `P2`: governed fact **authoring** in the EFS graph (`src/core/efs/manifest-graph.ts`).
 *
 * The authoring contract is proved at all five ownership tiers, one refusal per closed manifest literal, and — the point
 * of the increment — the compatibility policy that keeps two contact-property authorities out of one branch. Everything
 * runs through the real validator; nothing here builds a graph by hand.
 */
import { describe, expect, it } from "vitest";

import { REFUSAL_REASONS, validateUnoManifestGraph, type UnoManifestRefusal } from "../../src/core/efs/manifest-graph";

const ENTITY = "e_7a3knkx60eacyhca7a0cr1k6e1";

/** One minimal site, so a tier can be reached in isolation. */
function site(extra: Record<string, unknown> = {}) {
  return {
    id: "main",
    locales: { supportedLocales: ["en-001"], defaultLocale: "en-001" },
    pages: [
      {
        id: "home",
        route: ["home"],
        representations: [
          {
            locale: "en-001",
            sources: [{ kind: "markdown", path: "deployment/efs/content/home.en-001.md" }],
          },
        ],
      },
    ],
    ...extra,
  };
}

/** One minimal facet holding one site. */
function facet(extra: Record<string, unknown> = {}, siteExtra: Record<string, unknown> = {}) {
  return { id: "foundation", sites: [site(siteExtra)], ...extra };
}

/** One whole manifest whose single Entity carries `extra`. */
function manifest(extra: Record<string, unknown> = {}, facetExtra: Record<string, unknown> = {}) {
  return { entities: [{ id: ENTITY, facets: [facet(facetExtra)], ...extra }] };
}

/** Assert one exact refusal from the graph's closed vocabulary. */
function expectRefused(input: unknown, reason: UnoManifestRefusal): void {
  const result = validateUnoManifestGraph(input);
  expect(result.accepted, result.accepted ? "accepted" : "").toBe(false);
  if (result.accepted) return;
  expect(result.reason).toBe(reason);
  expect(REFUSAL_REASONS).toContain(result.reason);
}

/** Validate one manifest that is expected to be accepted. */
function accepted(input: unknown) {
  const result = validateUnoManifestGraph(input);
  expect(result.accepted, result.accepted ? "" : result.reason).toBe(true);
  if (!result.accepted) throw new Error(result.reason);
  return result.graph;
}

/** One valid phone fact. */
const PHONE = { ref: "main", value: "+41441234567", exposure: "internal" } as const;

/** One deep manifest whose Page and representation carry facts. */
function deepManifest() {
  return {
    entities: [
      {
        id: ENTITY,
        facets: [
          {
            id: "foundation",
            sites: [
              {
                id: "main",
                pages: [
                  {
                    id: "home",
                    route: ["home"],
                    facts: { emails: [{ ref: "home", value: "home@example.com", exposure: "internal" }] },
                    representations: [
                      {
                        locale: "en-001",
                        facts: { phones: [{ ref: "local", value: "+41441234570", extension: "12", exposure: "internal" }] },
                        sources: [{ kind: "markdown", path: "deployment/efs/content/home.en-001.md" }],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
}

describe("governed fact authoring", () => {
  it("accepts a fact bag at every one of the five ownership tiers", () => {
    const graph = accepted(
      manifest({ facts: { phones: [PHONE] } }, { facts: { phones: [{ ref: "two", value: "+41441234568", exposure: "internal" }] } }),
    );
    expect(graph.entities[0]?.facts?.phones?.[0]?.ref).toBe("main");
    expect(graph.entities[0]?.facets[0]?.facts?.phones?.[0]?.ref).toBe("two");

    // Page and representation are the two deepest tiers, so they are proved on their own manifest.
    const deep = accepted(deepManifest());
    const page = deep.entities[0]?.facets[0]?.sites[0]?.pages[0];
    expect(page?.facts?.emails?.[0]?.value).toBe("home@example.com");
    expect(page?.representations[0]?.facts?.phones?.[0]?.extension).toBe("12");
  });

  it("keeps the accepted bag exactly as authored, deeply frozen", () => {
    const graph = accepted(manifest({ facts: { phones: [PHONE], emails: [{ ref: "hello", value: "a@b.co", exposure: "internal" }] } }));
    const facts = graph.entities[0]?.facts;
    expect(facts?.phones).toEqual([{ ref: "main", value: "+41441234567", exposure: "internal" }]);
    expect(Object.isFrozen(facts)).toBe(true);
    expect(Object.isFrozen(facts?.phones)).toBe(true);
    expect(Object.isFrozen(facts?.phones?.[0])).toBe(true);
  });

  it("refuses a fact bag the contract rejects, with the category an author needs", () => {
    // Shape problems.
    expectRefused(manifest({ facts: null }), "fact:invalid-bag");
    expectRefused(manifest({ facts: { contacts: [] } }), "fact:invalid-bag");
    // A declaration problem keeps its own code, so the author knows the shape was read but the value was not.
    expectRefused(
      manifest({ facts: { phones: [{ ref: "main", value: "044 123 45 67" }] } }),
      "fact:invalid-declaration",
    );
    expectRefused(manifest({ facts: { phones: [{ ...PHONE, label: "" }] } }), "fact:invalid-declaration");
    expectRefused(manifest({ facts: { suppress: ["not-an-id"] } }), "fact:invalid-declaration");
    // Duplicates and canonical conflicts are their own category.
    expectRefused(
      manifest({ facts: { phones: [PHONE, { ...PHONE, value: "+41449999999" }] } }),
      "fact:duplicate",
    );
    expectRefused(
      manifest({ facts: { emails: [{ ref: "a", value: "Box@Example.com", exposure: "internal" }, { ref: "b", value: "box@example.com", exposure: "internal" }] } }),
      "fact:duplicate",
    );
    // A grant on a non-public fact is never silently downgraded.
    expectRefused(
      manifest({ facts: { phones: [{ ...PHONE, expose: ["publicContact"] }] } }),
      "fact:unauthorized-exposure",
    );
    // Nine declarations exceed the contract's own bound.
    expectRefused(
      manifest({
        facts: {
          phones: Array.from({ length: 9 }, (_unused, index) => ({
            ref: `line-${index}`,
            value: `+4144123456${index}`,
            exposure: "internal",
          })),
        },
      }),
      "fact:invalid-bag",
    );
  });


  it("refuses a branch that carries both contact authorities", () => {
    // The same tier, both mechanisms.
    expectRefused(
      manifest({ properties: { "contact.email": { value: "a@b.co" } }, facts: { phones: [PHONE] } }),
      "fact:competing-authority",
    );
    // The Entity authors a scalar contact fact, a Page authors governed facts: one branch, two authorities.
    expectRefused(
      {
        entities: [
          {
            id: ENTITY,
            properties: { "contact.phone": { value: "+41441234567" } },
            facets: [
              {
                id: "foundation",
                sites: [
                  {
                    id: "main",
                    pages: [
                      {
                        id: "home",
                        route: ["home"],
                        facts: { phones: [PHONE] },
                        representations: [
                          {
                            locale: "en-001",
                            sources: [{ kind: "markdown", path: "deployment/efs/content/home.en-001.md" }],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      "fact:competing-authority",
    );
    // And the reverse: governed facts above, a scalar contact fact at the deepest tier.
    expectRefused(
      {
        entities: [
          {
            id: ENTITY,
            facts: { phones: [PHONE] },
            facets: [
              {
                id: "foundation",
                sites: [
                  {
                    id: "main",
                    pages: [
                      {
                        id: "home",
                        route: ["home"],
                        representations: [
                          {
                            locale: "en-001",
                            properties: { "contact.email": { value: "a@b.co" } },
                            sources: [{ kind: "markdown", path: "deployment/efs/content/home.en-001.md" }],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      "fact:competing-authority",
    );
  });

  it("lets the labels sit beside governed facts, and lets another branch keep its scalars", () => {
    // `brand.name` and `contact.name` have no governed kind, so they are not a competing contact authority.
    const graph = accepted(
      manifest({
        properties: { "brand.name": { value: "Foundation Uno" }, "contact.name": { value: "The desk" } },
        facts: { phones: [PHONE] },
      }),
    );
    expect(graph.entities[0]?.properties?.["brand.name"]?.value).toBe("Foundation Uno");
    expect(graph.entities[0]?.facts?.phones?.[0]?.value).toBe(PHONE.value);

    // Branch isolation is between *sibling* branches: a Facet that governs facts and a Facet that keeps its scalar
    // contact declaration are both valid, because they never resolve together. (An Entity-level declaration would be
    // inherited by every branch, which is why migrating the Entity migrates the whole installation at once.)
    const secondBranch = {
      id: "partner",
      sites: [
        {
          id: "main",
          locales: { supportedLocales: ["en-001"], defaultLocale: "en-001" },
          pages: [
            {
              id: "home",
              route: ["home"],
              representations: [
                {
                  locale: "en-001",
                  sources: [{ kind: "markdown", path: "deployment/efs/content/partner.en-001.md" }],
                },
              ],
            },
          ],
        },
      ],
    };
    const legacyBranch = {
      ...secondBranch,
      id: "legacy",
      properties: { "contact.email": { value: "legacy@example.com" } },
    };
    const mixed = accepted({
      entities: [{ id: ENTITY, facets: [facet({ facts: { phones: [PHONE] } }), legacyBranch] }],
    });
    expect(mixed.entities[0]?.facets[0]?.facts?.phones?.[0]?.value).toBe(PHONE.value);
    expect(mixed.entities[0]?.facets[1]?.properties?.["contact.email"]?.value).toBe("legacy@example.com");
    expect(mixed.entities[0]?.facets[1]?.facts).toBeUndefined();
  });

  it("keeps a scalar-only manifest exactly as it was", () => {
    const graph = accepted(manifest({ properties: { "contact.email": { value: "hello@example.com", public: true } } }));
    const entity = graph.entities[0];
    expect(entity?.properties?.["contact.email"]?.public).toBe(true);
    expect(entity?.facts).toBeUndefined();
    // No field is invented: a tier that authored nothing carries neither bag.
    expect(entity?.facets[0]?.facts).toBeUndefined();
    expect(entity?.facets[0]?.sites[0]?.pages[0]?.facts).toBeUndefined();
  });

  it("refuses an unreadable fact bag without invoking an accessor", () => {
    let read = false;
    const facts = {
      get phones() {
        read = true;
        return [PHONE];
      },
    };
    expectRefused(manifest({ facts }), "input:unreadable");
    expect(read).toBe(false);
  });

  it("allows the same child ids in two branches, each keeping its own facts", () => {
    // `main` and `home` are legal under both Facets; the graph refuses duplicates only inside one parent.
    const secondBranch = {
      id: "partner",
      sites: [
        {
          id: "main",
          locales: { supportedLocales: ["en-001"], defaultLocale: "en-001" },
          pages: [
            {
              id: "home",
              route: ["home"],
              representations: [
                {
                  locale: "en-001",
                  sources: [{ kind: "markdown", path: "deployment/efs/content/partner.en-001.md" }],
                },
              ],
            },
          ],
        },
      ],
    };
    const graph = accepted({
      entities: [
        {
          id: ENTITY,
          facets: [
            facet({ facts: { phones: [{ ref: "desk", value: "+41441111111", exposure: "internal" }] } }),
            { ...secondBranch, facts: { phones: [{ ref: "desk", value: "+41442222222", exposure: "internal" }] } },
          ],
        },
      ],
    });
    const facets = graph.entities[0]?.facets ?? [];
    expect(facets.map((entry) => entry.id)).toEqual(["foundation", "partner"]);
    expect(facets.map((entry) => entry.sites[0]?.id)).toEqual(["main", "main"]);
    expect(facets.map((entry) => entry.facts?.phones?.[0]?.value)).toEqual(["+41441111111", "+41442222222"]);
  });
});
