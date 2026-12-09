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
    const outcome = await readUnoServingMedia(["demo-1", "en-001", "0"], HOST);
    expect(outcome.status === "not-found" ? outcome.reason : "resolved").not.toBe("serving:publication-refused");
  });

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
