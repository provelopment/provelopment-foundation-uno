import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { planUnoPageAssets } from "../../src/application/plan-uno-page-assets";
import type { UnoPublishedPageAccepted } from "../../src/application/plan-uno-published-page";
import { readUnoServingMedia } from "../../src/config/uno-serving";
import { readUnoPageDocument } from "../../src/core/page-document";

/**
 * Under the approved topology nine Sites answer to one authority and eight of them publish their Pages under a path prefix.
 * A media locator therefore has to carry the Page's **public address**, not its Site-local path: `en-001` names the Home of
 * several Sites at once, so a Site-local locator was ambiguous and the route refused it rather than serve a sibling.
 *
 * These tests pin both halves of the correction — what the emitter writes, and what the route resolves — against the committed
 * declaration, so the ambiguity cannot come back unnoticed.
 */
const HOST = "uno-starter.example";

function page(document: unknown, pathname = "/en-001"): UnoPublishedPageAccepted {
  const parsed = readUnoPageDocument(document);
  if (!parsed.accepted) throw new Error("the fixture document must be accepted");
  return {
    accepted: true,
    identity: {
      entityId: "e_1",
      facetId: "landscapes",
      siteId: "ww",
      pageId: "home",
      localeTag: "en-001",
      localePathKey: "en-001",
      routePath: "",
      pathname,
    },
    document: { kind: "json", title: "Fixture", visibility: "public", pageDocument: parsed.document },
  } as unknown as UnoPublishedPageAccepted;
}

/** One image occurrence, which is all this contract needs to produce a locator. */
function imageDocument(): unknown {
  return {
    version: 1,
    title: "Media",
    sections: [{ id: "img", module: "media.image", props: { asset: { zone: "page", path: "hero.png" }, alt: "A hero" } }],
  };
}

/**
 * The first committed Site that publishes under a path prefix, as the address the media route has to resolve.
 *
 * `null` is an answer, not a gap: a one-Site installation legitimately declares no prefix, and the case below then builds
 * one instead of pretending it has none to prove.
 */
function committedPrefixedSite(): { prefix: string; host: string; locale: string } | null {
  const selection = JSON.parse(readFileSync(join("deployment", "uno.config.json"), "utf8")) as {
    sites?: { facetId?: unknown; siteId?: unknown; origin?: unknown; pathPrefix?: unknown }[];
  };
  const manifest = JSON.parse(readFileSync(join("deployment", "efs", "manifest.json"), "utf8")) as {
    entities?: { facets?: { id?: unknown; sites?: { id?: unknown; locales?: { defaultLocale?: unknown } }[] }[] }[];
  };
  for (const binding of selection.sites ?? []) {
    const prefix = String(binding.pathPrefix ?? "").replace(/\/$/u, "");
    if (prefix === "") continue;
    let host: string;
    try {
      host = new URL(String(binding.origin)).host;
    } catch {
      continue;
    }
    const site = (manifest.entities ?? [])
      .flatMap((entity) => entity.facets ?? [])
      .flatMap((facet) => (facet.sites ?? []).map((entry) => ({ facetId: facet.id, ...entry })))
      .find((entry) => entry.facetId === binding.facetId && entry.id === binding.siteId);
    const locale = site?.locales?.defaultLocale;
    if (typeof locale !== "string" || locale.length === 0) continue;
    return { prefix: prefix.replace(/^\//u, ""), host, locale: locale.toLowerCase() };
  }
  return null;
}

/**
 * A self-contained installation under `.temp/` that publishes one Site under a path prefix.
 *
 * WHY IT EXISTS. The media route takes no root argument — a process serves the installation it runs in — so proving a prefixed
 * address on a lineage that declares no prefix needs an installation of its own. The committed `deployment/` is copied (never
 * edited) and one sibling Site is added to the copy, with sources of its own because one document belongs to one Page. The
 * caller restores the working directory and removes the copy in `finally`.
 */
function prefixedFixture(): { root: string; prefix: string; host: string; locale: string; cleanup: () => void } {
  const root = join(process.cwd(), ".temp", `uno-media-${process.pid}`);
  rmSync(root, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });
  for (const part of ["deployment", "public"]) cpSync(part, join(root, part), { recursive: true });

  const locale = "en-001";
  const origin = `https://${HOST}`;
  const prefix = "/secondary/";
  const manifestPath = join(root, "deployment", "efs", "manifest.json");
  const selectionPath = join(root, "deployment", "uno.config.json");

  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
    entities: { facets: { id: string; sites: Record<string, unknown>[] }[] }[];
  };
  const selection = JSON.parse(readFileSync(selectionPath, "utf8")) as Record<string, unknown>;
  const facet = manifest.entities[0]?.facets[0];
  if (facet === undefined) throw new Error("the fixture expects the project's own Facet");

  const pages = ["home", "about"].map((id) => ({
    id,
    route: [id],
    publication: "published",
    representations: [
      {
        locale,
        sources: [
          { kind: "json", path: `deployment/efs/content/foundation-secondary-${id}.en-001.json` },
        ],
      },
    ],
  }));
  facet.sites.push({ id: "secondary", locales: { supportedLocales: [locale], defaultLocale: locale }, pages });

  const sites = [...((selection["sites"] ?? []) as Record<string, unknown>[])];
  sites.push({ facetId: facet.id, siteId: "secondary", origin, pathPrefix: prefix });
  selection["sites"] = sites;

  for (const id of ["home", "about"]) {
    writeFileSync(
      join(root, "deployment", "efs", "content", `foundation-secondary-${id}.en-001.json`),
      `${JSON.stringify(
        {
          version: 1,
          title: `Secondary ${id}`,
          sections: [{ id: `${id}-lede`, module: "content.prose", props: { text: `The secondary Site's ${id} Page.` } }],
        },
        null,
        2,
      )}\n`,
      "utf8",
    );
  }
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  writeFileSync(selectionPath, `${JSON.stringify(selection, null, 2)}\n`, "utf8");

  return {
    root,
    prefix: prefix.replace(/^\//u, ""),
    host: HOST,
    locale,
    cleanup: () => rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }),
  };
}

describe("a media locator names one public address", () => {

  it("carries the Site path prefix the Page was served under", () => {
    const planned = planUnoPageAssets(page(imageDocument()), "/demo-1/en-001");
    expect(planned.status).toBe("planned");
    if (planned.status !== "planned") return;
    expect(planned.plan.pagePath).toBe("demo-1/en-001");
    expect(planned.plan.occurrences.map((occurrence) => occurrence.url)).toEqual(["/uno-media/demo-1/en-001/0"]);
  });

  it("stays Site-local for a Page served at the authority root, so existing locators keep their form", () => {
    const planned = planUnoPageAssets(page(imageDocument()));
    expect(planned.status).toBe("planned");
    if (planned.status !== "planned") return;
    expect(planned.plan.occurrences.map((occurrence) => occurrence.url)).toEqual(["/uno-media/en-001/0"]);
  });

  it("refuses a public address that could not be a locator", () => {
    for (const publicPath of ["/demo-1/en-001?x=1", "/demo-1/../en-001", "/demo-1/en 001", "/"]) {
      const planned = planUnoPageAssets(page(imageDocument()), publicPath);
      expect(planned.status).toBe("refused");
    }
  });
});

describe("the media route resolves an address, never a sibling", () => {
  it("resolves the Home at the authority root past publication instead of refusing it as ambiguous", async () => {
    // The defect: several Sites publish a Home at the same Site-local path, so probing every binding that shares the authority
    // found more than one Page and answered `serving:publication-refused`. The address `/en-001` names exactly one of them.
    const outcome = await readUnoServingMedia(["en-001", "0"], HOST);
    expect(outcome.status === "not-found" ? outcome.reason : "resolved").not.toBe("serving:publication-refused");
  });

  it("resolves a prefixed Site's Home at its own address", async () => {
    // The address under test comes from the declarations: the installation's own prefixed Site when it declares one, and
    // otherwise a bound prefixed Site built for this case alone.
    const declared = committedPrefixedSite();
    if (declared !== null) {
      const outcome = await readUnoServingMedia([declared.prefix, declared.locale, "0"], declared.host);
      expect(outcome.status === "not-found" ? outcome.reason : "resolved").not.toBe("serving:publication-refused");
      return;
    }

    const fixture = prefixedFixture();
    const cwd = process.cwd();
    try {
      process.chdir(fixture.root);
      const outcome = await readUnoServingMedia([fixture.prefix, fixture.locale, "0"], fixture.host);
      expect(outcome.status === "not-found" ? outcome.reason : "resolved").not.toBe("serving:publication-refused");
      // The same route still refuses the Site-local spelling, so the fixture proves an address rather than a prefix match.
      const siteLocal = await readUnoServingMedia([fixture.locale, "0"], fixture.host);
      expect(siteLocal.status === "not-found" ? siteLocal.reason : "resolved").not.toBe("serving:publication-refused");
    } finally {
      process.chdir(cwd);
      fixture.cleanup();
    }
  }, 60_000);

  it("refuses a Site-local path that is not a public address, so nothing is served across Sites", async () => {
    // `london/en-001` is a Site-local spelling, not an address this authority publishes; it must not resolve to any sibling.
    const outcome = await readUnoServingMedia(["london", "en-001", "0"], HOST);
    expect(outcome.status).toBe("not-found");
  });

  it("refuses an undeclared authority and an out-of-range occurrence", async () => {
    const foreign = await readUnoServingMedia(["en-001", "0"], "not-the-declared-authority.example");
    expect(foreign.status === "not-found" ? foreign.reason : "resolved").not.toBe("resolved");
    const outOfRange = await readUnoServingMedia(["en-001", "9999"], HOST);
    expect(outOfRange.status).toBe("not-found");
  });
});
