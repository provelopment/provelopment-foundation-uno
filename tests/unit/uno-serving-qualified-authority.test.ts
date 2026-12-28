/**
 * Foundation Uno — the qualified authority's deployment statement (`M2.1`).
 *
 * WHAT THIS PROVES. A version-2 address map is a declaration about paths *and* authorities, so the deployment statement that
 * already replaced the reserved example origin for a single-base installation replaces it for the map too: a hosted
 * deployment answers on the origin it states, the reserved example origin stops answering, and a local run keeps the neutral
 * declaration. It also proves the entry-Site rule: a map that names several Sites and no entry has no single Site for a
 * site-less reader, and refuses rather than letting declaration order decide.
 *
 * WHY THE ENVIRONMENT IS SET HERE. The statement is a deployment fact read from the environment; this is the only honest way
 * to prove the hosted branch without a hosting platform.
 */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { planUnoServingDiscovery, planUnoServingPage, resolveUnoServingRequest, groupUnoSiteDirectoryEntries } from "../../src/config/uno-serving";
import { selectUnoEntryBinding, validateUnoSiteAddressConfig } from "../../src/core/efs/uno-config";
import { validateUnoPresentationConfig } from "../../src/core/efs/uno-presentation";


const NEUTRAL = "uno-starter.example";
const DEPLOYED = "uno.provelopment.com";

/** The environment before a case ran, so a case can never leak a deployment statement into another. */
const SAVED = { ...process.env };

function restore(): void {
  for (const name of ["VERCEL", "VERCEL_ENV", "VERCEL_PROJECT_PRODUCTION_URL", "UNO_CANONICAL_ORIGIN"]) {
    if (SAVED[name] === undefined) delete process.env[name];
    else process.env[name] = SAVED[name];
  }
}

afterEach(restore);

/**
 * State one hosted deployment, the way an operator does.
 *
 * WHY THE OPERATOR STATEMENT. `resolveUnoDeployOrigin` consults the operator's `UNO_CANONICAL_ORIGIN` first, then the committed
 * `deployment/uno.deploy.json` profile, then the platform's production URL. Both lineages ship a profile, and the neutral starter's
 * profile names the reserved example origin — a present profile is authoritative, so a Vercel-shaped statement never reaches the
 * platform fact there and the resolver refuses by design. Stating the origin as the operator does exercises the same production
 * rewrite (`https://uno-starter.example` -> the declared origin) on either lineage, and the profile/platform precedence itself is
 * proved directly in `tests/unit/u07-deploy-origin.test.ts`.
 */
function hosted(origin = DEPLOYED): void {
  process.env["UNO_CANONICAL_ORIGIN"] = `https://${origin}`;
}

describe("a hosted deployment statement on an address map", () => {
  it("answers on the origin the deployment states, and stops answering the reserved one", async () => {
    hosted();
    const served = await planUnoServingPage({ host: DEPLOYED, pathname: "/en-001" });
    expect(served.status).toBe("served");
    if (served.status !== "served") return;
    expect(served.page.delivery.canonicalUrl).toBe(`https://${DEPLOYED}/en-001`);

    const reserved = await planUnoServingPage({ host: NEUTRAL, pathname: "/en-001" });
    expect(reserved.status).toBe("not-served");
  });

  it("publishes discovery and the sitemap under the stated origin", async () => {
    hosted();
    const discovery = await planUnoServingDiscovery(DEPLOYED);
    expect(discovery.status).toBe("planned");
    if (discovery.status !== "planned") return;
    expect(discovery.plan.entries.length).toBeGreaterThan(0);
    expect(discovery.plan.entries.every((entry) => entry.canonicalUrl.startsWith(`https://${DEPLOYED}`))).toBe(true);
    // A cold plan reads and validates every candidate of the installation — nine Sites, 149 Pages — which measures ≈2 s idle and can exceed the
    // default budget when the whole suite runs in parallel. The budget is stated rather than the cost hidden: what this test asserts is the plan's
    // content, and the measured cold/warm cost is reported separately.
    // Every published address moves to the stated origin, and the entry Site's three Pages are exactly among them.
    for (const url of discovery.plan.sitemapUrls) expect(url.startsWith(`https://${DEPLOYED}/`)).toBe(true);
    expect(discovery.plan.sitemapUrls).toEqual(
      expect.arrayContaining([
        `https://${DEPLOYED}/en-001`,
        `https://${DEPLOYED}/en-001/about`,
        `https://${DEPLOYED}/en-001/components`,
      ]),
    );
  }, 60_000);

  it("keeps the neutral declaration on a local run", async () => {
    delete process.env["VERCEL"];
    delete process.env["VERCEL_ENV"];
    delete process.env["VERCEL_PROJECT_PRODUCTION_URL"];
    delete process.env["UNO_CANONICAL_ORIGIN"];
    const served = await planUnoServingPage({ host: NEUTRAL, pathname: "/en-001" });
    expect(served.status).toBe("served");
    if (served.status !== "served") return;
    expect(served.page.delivery.canonicalUrl).toBe(`https://${NEUTRAL}/en-001`);
  });

  it("projects authored routeTarget links under the stated hosted origin instead of falling back to disk selection", async () => {
    const repoRoot = process.cwd();
    const scratch = join(repoRoot, ".temp", `wo007-hosted-route-target-${process.pid}`);
    mkdirSync(scratch, { recursive: true });
    try {
      cpSync(join(repoRoot, "deployment"), join(scratch, "deployment"), { recursive: true });
      const homePath = join(scratch, "deployment", "efs", "content", "home.en-001.json");
      const homeDoc = JSON.parse(readFileSync(homePath, "utf8")) as { sections: unknown[] };
      writeFileSync(
        homePath,
        `${JSON.stringify(
          {
            ...homeDoc,
            sections: [
              ...homeDoc.sections,
              {
                id: "s-hosted-target",
                module: "content.actions",
                props: { items: [{ label: "Read about us", routeTarget: "about" }] },
              },
            ],
          },
          null,
          2,
        )}\n`,
      );

      hosted();
      process.chdir(scratch);
      const decision = await resolveUnoServingRequest({ host: DEPLOYED, pathname: "/en-001" });
      expect(decision.kind).toBe("page");
      if (decision.kind !== "page") return;
      expect(decision.routeHrefs?.get("s-hosted-target:0")).toBe(`https://${DEPLOYED}/en-001/about`);
    } finally {
      process.chdir(repoRoot);
      rmSync(scratch, { recursive: true, force: true });
    }
  });
});

describe("the entry Site of an address map", () => {
  const manifest = (): unknown =>
    JSON.parse(readFileSync(new URL("../../deployment/efs/manifest.json", import.meta.url), "utf8")) as unknown;
  const selection = (): Record<string, unknown> =>
    JSON.parse(readFileSync(new URL("../../deployment/uno.config.json", import.meta.url), "utf8")) as Record<
      string,
      unknown
    >;

  it("names the entry the declaration itself authors", () => {
    const address = validateUnoSiteAddressConfig(selection(), manifest());
    expect(address.accepted).toBe(true);
    if (!address.accepted) return;
    // The declaration authors `default`; the entry rule must copy it rather than the first array element.
    expect(selectUnoEntryBinding(address.config)).toMatchObject({ facetId: "foundation", siteId: "main" });
  });

  /**
   * The committed declarations with one extra bound Site.
   *
   * WHY A CLONED SIBLING. The entry rule is about authorship and position — an authored `default` outranks array order, and
   * several Sites with no authored entry name nothing — so the proof needs a map with more than one binding and no particular
   * Site in it. Cloning the committed entry Site and binding it under a prefix of its own supplies that on any installation,
   * including the one-Site starter, without asserting that any demonstration Site exists.
   */
  const twoSite = (): { manifest: unknown; selection: Record<string, unknown> } => {
    const graph = manifest() as { entities: { facets: { id: string; sites: unknown[] }[] }[] };
    const committed = selection();
    const facet = graph.entities[0]?.facets.find((candidate) => candidate.id === "foundation");
    if (facet === undefined) throw new Error("the fixture expects the project's own Facet");
    const entry = (committed["default"] ?? {}) as { facetId?: unknown; siteId?: unknown };
    const entrySite = facet.sites.find((candidate) => (candidate as { id?: unknown }).id === entry.siteId) as
      | Record<string, unknown>
      | undefined;
    if (entrySite === undefined) throw new Error("the fixture expects the authored entry Site");
    const sibling = structuredClone(entrySite);
    sibling["id"] = "secondary";
    // One source document belongs to exactly one Page, so a sibling Site cannot inherit the entry Site's sources: each cloned
    // Page is repointed at a path of its own. The graph validator reads no file, so a declared path is enough here.
    const pages = Array.isArray(sibling["pages"]) ? (sibling["pages"] as Record<string, unknown>[]) : [];
    for (const page of pages) {
      const representations = Array.isArray(page["representations"])
        ? (page["representations"] as Record<string, unknown>[])
        : [];
      for (const representation of representations) {
        const sources = Array.isArray(representation["sources"])
          ? (representation["sources"] as Record<string, unknown>[])
          : [];
        representation["sources"] = sources.map((source) => ({
          ...source,
          kind: "json",
          path: `deployment/efs/content/foundation-secondary-${String(page["id"])}.en-001.json`,
        }));
      }
    }
    facet.sites.push(sibling);

    const sites = [...((committed["sites"] ?? []) as Record<string, unknown>[])];
    const entryBinding = sites.find(
      (binding) => binding["facetId"] === entry.facetId && binding["siteId"] === entry.siteId,
    );
    if (entryBinding === undefined) throw new Error("the fixture expects the entry Site's binding");
    const siblingBinding: Record<string, unknown> = { ...entryBinding, siteId: "secondary", pathPrefix: "/secondary/" };
    // The entry binding's own aliases name the entry prefix, so they cannot be inherited by a Site on another prefix.
    delete siblingBinding["aliases"];
    sites.push(siblingBinding);
    return { manifest: graph, selection: { ...committed, sites } };
  };

  it("reads an authored entry that is not the first binding", () => {
    const fixture = twoSite();
    const address = validateUnoSiteAddressConfig(
      { ...fixture.selection, default: { facetId: "foundation", siteId: "secondary" } },
      fixture.manifest,
    );
    expect(address.accepted, `the fixture declaration was refused: ${JSON.stringify(address)}`).toBe(true);
    if (!address.accepted) return;
    // The authored entry is copied, and it is the last binding in the array — so array order cannot be what answered.
    expect(selectUnoEntryBinding(address.config)).toMatchObject({ facetId: "foundation", siteId: "secondary" });
  });

  it("names nothing when several Sites are declared and no entry is authored", () => {
    const fixture = twoSite();
    const declaration = { ...fixture.selection };
    delete declaration["default"];
    const address = validateUnoSiteAddressConfig(declaration, fixture.manifest);
    expect(address.accepted, `the fixture declaration was refused: ${JSON.stringify(address)}`).toBe(true);
    if (!address.accepted) return;
    // Declaration order must never decide it: no entry means no single Site for a site-less reader.
    expect(selectUnoEntryBinding(address.config)).toBeUndefined();
  });
});

/**
 * `WO-STD-008` §8 item 3: the committed address declaration's prefixes are whole-segment and cannot collide.
 *
 * The assertion is derived from the file rather than restating an inventory, so this gate passes unchanged on the demonstration's ten bindings
 * and on a single-Site neutral starter: no count and no particular prefix is written down here.
 */
describe("the committed address declaration", () => {
  const config = JSON.parse(readFileSync("deployment/uno.config.json", "utf8")) as {
    default?: { facetId: string; siteId: string };
    sites: { facetId: string; siteId: string; origin: string; pathPrefix?: string }[];
  };

  it("binds one unique address per Site, and no prefix can capture another Site", () => {
    const addresses = config.sites.map((site) => `${site.origin}${site.pathPrefix ?? ""}`);
    expect(new Set(addresses).size).toBe(addresses.length);
    const prefixes = config.sites
      .map((site) => site.pathPrefix ?? "")
      .filter((prefix) => prefix.length > 0);
    for (const prefix of prefixes) {
      expect(prefix.startsWith("/") && prefix.endsWith("/")).toBe(true);
      expect(prefix.includes("//")).toBe(false);
    }
    // Assignment is whole-segment, so no declared prefix may be a path prefix of another: `/demo-1/` can never own `/demo-1-london/`.
    for (const left of prefixes) {
      for (const right of prefixes) {
        if (left === right) continue;
        expect(right.startsWith(left), `${right} is captured by ${left}`).toBe(false);
      }
    }
  });

  it("names an entry Site the declaration itself binds", () => {
    if (config.default === undefined) return;
    expect(
      config.sites.some(
        (site) => site.facetId === config.default?.facetId && site.siteId === config.default?.siteId,
      ),
    ).toBe(true);
  });
});

/**
 * `OWNER-LIVE-03` §5 — the introduction's opt-in directory projection.
 *
 * WHY THE PURE RULE IS TESTED SEPARATELY. The projection must be exactly "one authored representative, or nothing" over destinations that were
 * already proven; the proof itself belongs to the publication pipeline this file already exercises. These cases pin the rule's three outcomes —
 * unchanged when unflagged, one entry when flagged, nothing when the representative is absent — without inventing a Site or an address.
 */
describe("OWNER-LIVE-03 — the website directory groups only where a Facet opts in", () => {
  const entry = (facetId: string, siteId: string) => ({
    site: { facetId, siteId },
    label: `${facetId}/${siteId}`,
    href: `https://uno-starter.example/${facetId}-${siteId}/en-001`,
  });

  it("keeps one entry per proven Site when no Facet opts in", () => {
    const entries = [entry("foundation", "main"), entry("foundation", "germany")];
    expect(groupUnoSiteDirectoryEntries(entries, [])).toEqual(entries);
    expect(
      groupUnoSiteDirectoryEntries(entries, [
        { facetId: "foundation", defaultSiteId: "main", directoryUseDefaultSite: false },
      ]),
    ).toEqual(entries);
  });

  it("keeps only the declared representative of an opted-in Facet, preserving order", () => {
    const entries = [
      entry("foundation", "main"),
      entry("landscapes", "ww"),
      entry("landscapes", "london"),
      entry("landscapes", "toronto"),
      entry("cleaning", "ww"),
    ];
    const grouped = groupUnoSiteDirectoryEntries(entries, [
      { facetId: "landscapes", defaultSiteId: "ww", directoryUseDefaultSite: true },
    ]);
    expect(grouped.map((candidate) => `${candidate.site.facetId}/${candidate.site.siteId}`)).toEqual([
      "foundation/main",
      "landscapes/ww",
      "cleaning/ww",
    ]);
  });

  it("omits an opted-in Facet whose representative was not proven rather than substituting another Site", () => {
    const entries = [entry("landscapes", "london"), entry("cleaning", "ww")];
    const grouped = groupUnoSiteDirectoryEntries(entries, [
      { facetId: "landscapes", defaultSiteId: "ww", directoryUseDefaultSite: true },
    ]);
    expect(grouped.map((candidate) => `${candidate.site.facetId}/${candidate.site.siteId}`)).toEqual(["cleaning/ww"]);
  });

  it("reads the committed declaration: every opted-in Facet names a representative of its own, and every label is authored text", () => {
    const presentation = JSON.parse(readFileSync("deployment/site.config.json", "utf8")) as {
      readonly context?: {
        readonly facets: readonly {
          readonly facetId: string;
          readonly defaultSiteId?: string;
          readonly directoryUseDefaultSite?: boolean;
          readonly labels: Readonly<Record<string, string>>;
          readonly sites: readonly { readonly siteId: string }[];
        }[];
      };
    };
    const facets = presentation.context?.facets ?? [];
    // A neutral installation authors no context inventory: the platform rule above is the whole contract there. Nothing here names a
    // demonstration, a business or an address — an adopter's own inventory passes exactly the same generic invariants.
    for (const facet of facets) {
      const labels = Object.values(facet.labels);
      expect(labels.length, facet.facetId).toBeGreaterThan(0);
      for (const label of labels) expect(label.trim().length, `${facet.facetId} label`).toBeGreaterThan(0);
      if (facet.directoryUseDefaultSite !== true) continue;
      // `O4`: an opt-in that cannot name one of its own Sites is not a declaration this product can honour.
      expect(typeof facet.defaultSiteId, facet.facetId).toBe("string");
      expect(facet.sites.some((site) => site.siteId === facet.defaultSiteId), facet.facetId).toBe(true);
    }
  });
});

/**
 * `OWNER-LIVE-03` §5 / binding `O4` — the directory opt-in fails closed.
 *
 * WHY SYNTHETIC CASES. No committed declaration is malformed, and an adopter's inventory must pass the same invariants this file asserts above. These
 * cases mutate a copy of the committed presentation's own envelope with a synthetic Facet, so the refusal is proved against the real validator rather
 * than described: a present non-boolean flag, a flag with no representative, and a representative that is not one of that Facet's Sites.
 */
describe("OWNER-LIVE-03 — the directory opt-in refuses rather than guessing", () => {
  const committed = JSON.parse(readFileSync("deployment/site.config.json", "utf8")) as Record<string, unknown>;
  const facet = (overrides: Record<string, unknown>) => ({
    facetId: "alpha",
    labels: { "en-001": "Alpha" },
    sites: [
      { siteId: "main", labels: { "en-001": "Main" } },
      { siteId: "other", labels: { "en-001": "Other" } },
    ],
    ...overrides,
  });
  const reasonOf = (overrides: Record<string, unknown>): string => {
    const result = validateUnoPresentationConfig({ ...committed, context: { facets: [facet(overrides)] } });
    return result.accepted ? "accepted" : result.reason;
  };

  it("refuses a present flag that is not a boolean", () => {
    expect(reasonOf({ directoryUseDefaultSite: "true" })).toBe("presentation:shell-invalid");
    expect(reasonOf({ directoryUseDefaultSite: 1 })).toBe("presentation:shell-invalid");
  });

  it("refuses the opt-in with no representative", () => {
    expect(reasonOf({ directoryUseDefaultSite: true })).toBe("presentation:shell-invalid");
  });

  it("refuses a representative that is not one of the Facet's own Sites", () => {
    expect(reasonOf({ directoryUseDefaultSite: true, defaultSiteId: "nowhere" })).toBe("presentation:shell-invalid");
  });

  it("accepts the opt-in through one of its own Sites", () => {
    expect(reasonOf({ directoryUseDefaultSite: true, defaultSiteId: "other" })).toBe("accepted");
  });
});
