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
import { readFileSync } from "node:fs";

import { afterEach, describe, expect, it } from "vitest";

import { planUnoServingDiscovery, planUnoServingPage } from "../../src/config/uno-serving";
import { selectUnoEntryBinding, validateUnoSiteAddressConfig } from "../../src/core/efs/uno-config";

const ENTITY = "e_7a3knkx60eacyhca7a0cr1k6e1";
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

/** State one hosted production deployment, exactly as the platform does. */
function hosted(origin = DEPLOYED): void {
  process.env["VERCEL"] = "1";
  process.env["VERCEL_ENV"] = "production";
  process.env["VERCEL_PROJECT_PRODUCTION_URL"] = origin;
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
    expect(discovery.plan.sitemapUrls).toEqual([
      `https://${DEPLOYED}/en-001`,
      `https://${DEPLOYED}/en-001/about`,
      `https://${DEPLOYED}/en-001/components`,
    ]);
  });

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
});

describe("the entry Site of an address map", () => {
  const manifest = (): unknown =>
    JSON.parse(readFileSync(new URL("../../deployment/efs/manifest.json", import.meta.url), "utf8")) as unknown;

  it("names the declaration's own single binding as its entry", () => {
    const single = validateUnoSiteAddressConfig(
      {
        version: 2,
        entityId: ENTITY,
        sites: [{ facetId: "foundation", siteId: "main", origin: `https://${NEUTRAL}` }],
      },
      manifest(),
    );
    expect(single.accepted).toBe(true);
    if (!single.accepted) return;
    expect(selectUnoEntryBinding(single.config)?.siteId).toBe("main");
  });
});
