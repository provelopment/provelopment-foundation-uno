/**
 * `P2`: governed fact **resolution inside the serving lifecycle**.
 *
 * The suites here run the real validator and the real published-Page planner over real authored declarations: the
 * committed manifest, a committed fixture manifest loaded from disk, and a transient content tree. Nothing resolves a
 * fact set from a hand-built graph, and nothing asserts that a fact can publish anything — the last suite proves the
 * opposite.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { loadUnoCandidateSource } from "../../src/adapters/efs/uno-confined-source-reader";
import { planUnoPublishedPage, type UnoPublishedPageResult } from "../../src/application/plan-uno-published-page";
import { resolveUnoPageFacts, type UnoPageFactsResult } from "../../src/application/resolve-uno-page-facts";
import { validateUnoManifestGraph, type UnoManifestGraph } from "../../src/core/efs/manifest-graph";

const ENTITY = "e_7a3knkx60eacyhca7a0cr1k6e1";
const BASE = { canonical: "http://localhost:3000", aliases: [] as string[] };
const fixtureRoot = join(process.cwd(), ".temp", "p2-governed-pages");

/** The committed fixture manifest, read as authored rather than built in memory. */
const GOVERNED_MANIFEST: unknown = JSON.parse(
  readFileSync(join(process.cwd(), "tests", "fixtures", "efs", "manifest-governed.json"), "utf8"),
);

/** The committed deployment manifest, read as authored. */
const COMMITTED_MANIFEST: unknown = JSON.parse(
  readFileSync(join(process.cwd(), "deployment", "efs", "manifest.json"), "utf8"),
);

/** Validate one manifest that must be accepted. */
function acceptGraph(manifest: unknown): UnoManifestGraph {
  const result = validateUnoManifestGraph(manifest);
  expect(result.accepted, result.accepted ? "" : result.reason).toBe(true);
  if (!result.accepted) throw new Error(result.reason);
  return result.graph;
}

/** Resolve one Page's facts from a manifest that must be accepted. */
function factsOf(manifest: unknown, identity: Record<string, string>): UnoPageFactsResult {
  return resolveUnoPageFacts({
    graph: acceptGraph(manifest),
    identity: {
      entityId: identity["entityId"] ?? ENTITY,
      facetId: identity["facetId"] ?? "foundation",
      siteId: identity["siteId"] ?? "main",
      pageId: identity["pageId"] ?? "home",
      localeTag: identity["localeTag"] ?? "en-001",
    },
  });
}

/** One minimal Manifest Page. */
function page(id: string, extra: Record<string, unknown> = {}) {
  return {
    id,
    route: id === "home" ? ["home"] : [id],
    publication: "published",
    representations: [
      {
        locale: "en-001",
        sources: [{ kind: "markdown", path: `deployment/efs/content/${id}.en-001.md` }],
      },
    ],
    ...extra,
  };
}

/** One Site holding the given pages. */
function site(pages: unknown[], extra: Record<string, unknown> = {}) {
  return {
    id: "main",
    locales: { supportedLocales: ["en-001"], defaultLocale: "en-001" },
    pages,
    ...extra,
  };
}

/** One Entity holding one Facet holding one Site. */
function manifestOf(siteExtra: Record<string, unknown>, entityExtra: Record<string, unknown> = {}) {
  return {
    entities: [{ id: ENTITY, facets: [{ id: "foundation", sites: [site([page("home")], siteExtra)] }], ...entityExtra }],
  };
}
/** Write one fixture file, creating its directories. */
function writeFixture(relativePath: string, contents: string): void {
  const path = join(fixtureRoot, relativePath);
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, contents, "utf8");
}

/** The selection the fixture manifests are planned against. */
const SELECTION = {
  version: 1,
  entityId: ENTITY,
  selectedSite: { facetId: "foundation", siteId: "main" },
  languagePreferences: { en: "en-001" },
  base: BASE,
};

/** Load one fixture address through the real confined loader and plan it against an authored manifest. */
async function plan(manifest: unknown, pathname: string): Promise<UnoPublishedPageResult> {
  // The loader reads the committed declaration from disk, so the fixture root carries exactly the manifest under test.
  writeFixture("deployment/efs/manifest.json", JSON.stringify(manifest));
  writeFixture("deployment/uno.config.json", JSON.stringify(SELECTION));
  const loaded = await loadUnoCandidateSource({ repoRoot: fixtureRoot, pathname });
  const loadedSource = loaded.accepted
    ? { accepted: true, candidate: loaded.candidate, kind: loaded.kind, text: loaded.text }
    : { accepted: false, reason: loaded.reason };
  return planUnoPublishedPage({ manifest, selection: SELECTION, base: BASE, pathname, loadedSource });
}

beforeAll(() => {
  for (const name of ["home", "conflict", "draft"]) {
    writeFixture(
      `deployment/efs/content/${name}.en-001.md`,
      `# Fixture ${name}\n\nA published Page body for ${name}.\n\n- one\n- two\n`,
    );
  }
});

afterAll(() => {
  rmSync(fixtureRoot, { recursive: true, force: true });
});

describe("governed facts of an authored Page", () => {
  it("resolves the committed fixture manifest additively across all five tiers", () => {
    const result = factsOf(GOVERNED_MANIFEST, {});
    expect(result.kind).toBe("resolved");
    if (result.kind !== "resolved") return;

    expect(result.source).toBe("governed");
    // Three phones survive: the Entity's switchboard, the Site's out-of-hours line and the representation's local line.
    // The Facet's `reception` was explicitly suppressed by the Site, so it is gone rather than inherited.
    expect(result.facts.phones.map((fact) => fact.ref)).toEqual(["switchboard", "out-of-hours", "local-line"]);
    expect(result.facts.suppressed.map((entry) => entry.id)).toEqual([
      `entity:${ENTITY}/facet:foundation#reception`,
    ]);
    expect(result.facts.emails.map((fact) => fact.ref)).toEqual(["hello", "home"]);

    // Every fact carries the branch that declares it, and the declaring owner is the last tier of that branch.
    for (const fact of [...result.facts.phones, ...result.facts.emails]) {
      expect(fact.id.startsWith(`entity:${ENTITY}`)).toBe(true);
      expect(fact.path[0]).toEqual({ level: "entity", id: ENTITY });
      expect(fact.owner).toEqual(fact.path[fact.path.length - 1]);
    }
    expect(result.facts.phones[0]?.id).toBe(`entity:${ENTITY}#switchboard`);
    expect(result.facts.phones[1]?.id).toBe(`entity:${ENTITY}/facet:foundation/site:main#out-of-hours`);
    expect(result.facts.phones[2]?.id).toBe(
      `entity:${ENTITY}/facet:foundation/site:main/page:home/representation:en-001#local-line`,
    );

    // Exposure survives resolution exactly as authored: one public mailbox with the named surface, the rest internal.
    expect(result.facts.emails[0]?.exposure).toBe("public");
    expect(result.facts.emails[0]?.expose).toEqual(["publicContact"]);
    expect(result.facts.emails[1]?.exposure).toBe("internal");
    expect(result.facts.phones.every((fact) => fact.exposure === "internal")).toBe(true);

    // Authoring provenance names each tier that authored something.
    expect(result.authored.map((entry) => entry.level)).toEqual([
      "entity",
      "facet",
      "site",
      "page",
      "representation",
    ]);
  });

  it("records both qualified branches of a suppression", () => {
    const result = factsOf(GOVERNED_MANIFEST, {});
    expect(result.kind).toBe("resolved");
    if (result.kind !== "resolved") return;
    expect(result.facts.suppressed[0]?.suppressedPath).toEqual([
      { level: "entity", id: ENTITY },
      { level: "facet", id: "foundation" },
    ]);
    expect(result.facts.suppressed[0]?.by).toEqual([
      { level: "entity", id: ENTITY },
      { level: "facet", id: "foundation" },
      { level: "site", id: "main" },
    ]);
  });

  it("keeps two branches with identical child ids apart", () => {
    // Both Facets own a Site `main`, a Page `home` and an `en-001` representation. Only the qualified branch tells them apart.
    const first = factsOf(GOVERNED_MANIFEST, { facetId: "foundation" });
    const second = factsOf(GOVERNED_MANIFEST, { facetId: "partner" });
    expect(first.kind).toBe("resolved");
    expect(second.kind).toBe("resolved");
    if (first.kind !== "resolved" || second.kind !== "resolved") return;

    expect(first.facts.phones.map((fact) => fact.id)).toContain(
      `entity:${ENTITY}/facet:foundation/site:main#out-of-hours`,
    );
    expect(second.facts.phones.map((fact) => fact.id)).toEqual([
      `entity:${ENTITY}#switchboard`,
      `entity:${ENTITY}/facet:partner/site:main#desk`,
    ]);
    // The partner branch never sees the foundation branch's numbers, and vice versa.
    expect(second.facts.phones.map((fact) => fact.value)).not.toContain("+41441234569");
    expect(first.facts.phones.map((fact) => fact.value)).not.toContain("+41449998888");
  });

  it("refuses an identity the graph does not contain instead of falling back to a neighbour", () => {
    const identities: readonly Record<string, string>[] = [
      { pageId: "absent" },
      { localeTag: "fr-001" },
      { siteId: "second" },
      { facetId: "elsewhere" },
      { entityId: "e_00000000000000000000000000" },
    ];
    for (const identity of identities) {
      const result = factsOf(GOVERNED_MANIFEST, identity);
      expect(result.kind, JSON.stringify(identity)).toBe("refused");
      if (result.kind !== "refused") return;
      expect(result.reason).toBe("fact:invalid-id");
    }
  });

  it("reports a scalar branch as an adoption, never as additive inheritance", () => {
    // The Entity and the Site both declare a phone; the scalar cascade takes the nearest, and adoption restates that one.
    const manifest = manifestOf(
      { properties: { "contact.phone": { value: "+41442222222", public: true, expose: ["publicContact"] } } },
      { properties: { "contact.phone": { value: "+41441111111" } } },
    );
    const result = factsOf(manifest, {});
    expect(result.kind).toBe("resolved");
    if (result.kind !== "resolved") return;
    expect(result.source).toBe("scalar");
    expect(result.facts.phones).toHaveLength(1);
    expect(result.facts.phones[0]?.value).toBe("+41442222222");
    // The scalar cascade rates the Site's value `inherited` because the chain ends at the representation, and the
    // adoption preserves that verdict verbatim rather than recomputing it.
    expect(result.facts.phones[0]?.status).toBe("inherited");
    expect(result.facts.phones[0]?.id).toBe(`entity:${ENTITY}/facet:foundation/site:main#contact-phone`);
    expect(result.authored.map((entry) => entry.level)).toEqual(["entity", "site"]);
  });

  it("answers absent when a branch authors no contact fact at all", () => {
    expect(factsOf(manifestOf({}), {}).kind).toBe("absent");
    // A label is not a contact fact, so a labels-only branch owns no governed fact set.
    expect(factsOf(manifestOf({ properties: { "brand.name": { value: "Foundation Uno" } } }), {}).kind).toBe("absent");
  });

  it("reports a contradictory branch as refused, with the closed reason", () => {
    // One number declared twice by two owners: the effective set is ambiguous, so the resolver refuses rather than picking.
    const conflict = manifestOf(
      { facts: { phones: [{ ref: "site-line", value: "+41441234567", exposure: "internal" }] } },
      { facts: { phones: [{ ref: "entity-line", value: "+41441234567", exposure: "internal" }] } },
    );
    const refused = factsOf(conflict, {});
    expect(refused.kind).toBe("refused");
    if (refused.kind !== "refused") return;
    expect(refused.reason).toBe("fact:conflicting");

    // Suppressing the inherited fact makes the branch resolvable again.
    const suppressed = manifestOf(
      {
        facts: {
          suppress: [`entity:${ENTITY}#entity-line`],
          phones: [{ ref: "site-line", value: "+41441234567", exposure: "internal" }],
        },
      },
      { facts: { phones: [{ ref: "entity-line", value: "+41441234567", exposure: "internal" }] } },
    );
    expect(factsOf(suppressed, {}).kind).toBe("resolved");

    // A suppression that names an ancestor fact which does not exist is refused, not ignored.
    const unknown = factsOf(manifestOf({ facts: { suppress: [`entity:${ENTITY}#absent`] } }), {});
    expect(unknown.kind).toBe("refused");
    if (unknown.kind !== "refused") return;
    expect(unknown.reason).toBe("fact:unknown-suppression");
  });

  it("does not let a suppression reach a sibling branch's identically named fact", () => {
    // The foundation branch tries to withdraw the partner branch's `desk`: the branch prefix does not match, so the
    // suppression is structurally invalid rather than a silent no-op or a cross-branch withdrawal.
    const crossBranch = {
      entities: [
        {
          id: ENTITY,
          facets: [
            {
              id: "foundation",
              sites: [
                site([page("home")], {
                  facts: {
                    suppress: [`entity:${ENTITY}/facet:partner/site:main#desk`],
                    phones: [{ ref: "desk", value: "+41441111111", exposure: "internal" }],
                  },
                }),
              ],
            },
            {
              id: "partner",
              sites: [
                site(
                  [
                    page("home", {
                      representations: [
                        {
                          locale: "en-001",
                          sources: [
                            { kind: "markdown", path: "deployment/efs/content/partner-home.en-001.md" },
                          ],
                        },
                      ],
                    }),
                  ],
                  { facts: { phones: [{ ref: "desk", value: "+41442222222", exposure: "internal" }] } },
                ),
              ],
            },
          ],
        },
      ],
    };
    const refused = factsOf(crossBranch, {});
    expect(refused.kind).toBe("refused");
    if (refused.kind !== "refused") return;
    expect(refused.reason).toBe("fact:invalid-suppression");
  });
});

describe("governed facts in the published-Page plan", () => {
  it("attaches the resolved fact set to an accepted published Page", async () => {
    // One branch, so the version-1 Site selection is unambiguous — the selection contract already refuses a Site id
    // declared under two Facets, which is why the two-branch isolation proof above resolves without a selection.
    const manifest = manifestOf(
      { facts: { phones: [{ ref: "desk", value: "+41449999999", exposure: "internal" }] } },
      {
        facts: {
          phones: [{ ref: "switchboard", value: "+41441234567", exposure: "public", expose: ["publicContact"] }],
        },
      },
    );
    const result = await plan(manifest, "/en-001");
    expect(result.accepted, result.accepted ? "" : result.reason).toBe(true);
    if (!result.accepted) return;
    expect(result.identity.pageId).toBe("home");
    expect(result.facts?.kind).toBe("resolved");
    if (result.facts?.kind !== "resolved") return;
    expect(result.facts.source).toBe("governed");
    expect(result.facts.facts.phones.map((fact) => fact.ref)).toEqual(["switchboard", "desk"]);
    // The plan is deeply frozen, so a consumer cannot edit the facts it was handed.
    expect(Object.isFrozen(result.facts)).toBe(true);
    expect(Object.isFrozen(result.facts.facts.phones)).toBe(true);
  });

  it("carries no fact field at all when the branch authors no contact property", async () => {
    const result = await plan(manifestOf({}), "/en-001");
    expect(result.accepted, result.accepted ? "" : result.reason).toBe(true);
    if (!result.accepted) return;
    expect("facts" in result).toBe(false);
  });

  it("still refuses an unpublished Page that authors facts", async () => {
    const manifest = {
      entities: [
        {
          id: ENTITY,
          facets: [
            {
              id: "foundation",
              sites: [
                site([
                  page("home"),
                  {
                    id: "draft",
                    route: ["draft"],
                    facts: {
                      phones: [{ ref: "main", value: "+41441234567", exposure: "public", expose: ["publicContact"] }],
                    },
                    representations: [
                      {
                        locale: "en-001",
                        sources: [{ kind: "markdown", path: "deployment/efs/content/draft.en-001.md" }],
                      },
                    ],
                  },
                ]),
              ],
            },
          ],
        },
      ],
    };
    const result = await plan(manifest, "/en-001/draft");
    expect(result.accepted, result.accepted ? "accepted" : "").toBe(false);
    if (result.accepted) return;
    expect(result.reason).toBe("publication:not-published");
  });

  it("still serves a Page whose authored facts refuse to resolve", async () => {
    // The conflict is an authoring defect, not a publication decision: the Page keeps serving and the defect is reported.
    const manifest = manifestOf(
      { facts: { phones: [{ ref: "site-line", value: "+41441234567", exposure: "internal" }] } },
      { facts: { phones: [{ ref: "entity-line", value: "+41441234567", exposure: "internal" }] } },
    );
    const result = await plan(manifest, "/en-001");
    expect(result.accepted, result.accepted ? "" : result.reason).toBe(true);
    if (!result.accepted) return;
    expect(result.document.title).toBe("Fixture home");
    expect(result.facts?.kind).toBe("refused");
    if (result.facts?.kind !== "refused") return;
    expect(result.facts.reason).toBe("fact:conflicting");
  });
});

describe("the committed installation", () => {
  it("serves the committed Home with its governed public contact facts", async () => {
    // The real manifest declares `home.en-001.json`; the fixture root carries that committed content unchanged.
    writeFixture(
      "deployment/efs/content/home.en-001.json",
      readFileSync(join(process.cwd(), "deployment", "efs", "content", "home.en-001.json"), "utf8"),
    );
    const result = await plan(COMMITTED_MANIFEST, "/en-001");
    expect(result.accepted, result.accepted ? "" : result.reason).toBe(true);
    if (!result.accepted) return;
    expect(result.identity.siteId).toBe("main");
    expect(result.facts?.kind).toBe("resolved");
    if (result.facts?.kind !== "resolved") return;
    expect(result.facts.source).toBe("governed");
    expect(result.facts.facts.emails.map((fact) => fact.ref)).toEqual(["hello"]);
    expect(result.facts.facts.phones.map((fact) => fact.ref)).toEqual(["reception"]);
    // `F3`: the committed declaration grants the two surfaces separately — the contact Page and the machine-readable graph.
    expect(result.facts.facts.emails[0]?.expose).toEqual(["publicContact", "structuredData"]);
  });

  it("resolves the committed declaration as governed facts with qualified identity", () => {
    const result = factsOf(COMMITTED_MANIFEST, {});
    expect(result.kind).toBe("resolved");
    if (result.kind !== "resolved") return;
    expect(result.source).toBe("governed");
    const email = result.facts.emails[0];
    expect(email?.value).toBe("hello@example.com");
    expect(email?.exposure).toBe("public");
    expect(email?.expose).toEqual(["publicContact", "structuredData"]);
    expect(email?.id).toBe(`entity:${ENTITY}#hello`);
    // `brand.name` has no governed kind, so the Entity still carries it as a scalar property only.
    expect(result.authored[0]?.properties).toEqual(["brand.name"]);
    expect(result.authored[0]?.facts).toBe(true);
  });
});
