/**
 * Foundation Uno — the SEO contract suite (`F3`).
 *
 * One test per decision the metadata, card and structured-data contracts make, with the refusals beside the acceptances: a projection that
 * cannot say something truthfully must say nothing, and that is behaviour worth pinning rather than prose worth trusting.
 */
import { describe, expect, it } from "vitest";

import { readUnoPageDocument } from "../../src/core/page-document";
import {
  UNO_OPEN_GRAPH_IMAGE_SIZE,
  unoGeneratedCardAlt,
  unoGeneratedCardPath,
  unoGeneratedCardUrl,
} from "../../src/core/seo/uno-open-graph-image";
import { buildUnoPageMetadataView } from "../../src/core/seo/uno-metadata";
import { readUnoSiteSeo, selectUnoSiteDescription } from "../../src/core/seo/uno-site-seo";
import { buildUnoStructuredData, serializeUnoJsonLd } from "../../src/core/seo/uno-structured-data";

const CANONICAL = "https://uno.example/en-001";
const IMAGE = Object.freeze({
  url: "https://uno.example/og/en-001",
  alt: "Foundation Uno: Home (en-001)",
  width: 1200,
  height: 630,
});

/** One metadata input with every field present; each test overrides what it is about. */
function input(overrides: Record<string, unknown> = {}) {
  return {
    siteTitle: "Foundation Uno",
    pageTitle: "Home",
    pageDescription: "A page of its own.",
    siteDescription: "A site description.",
    localeTag: "en-001",
    canonicalUrl: CANONICAL,
    indexable: true,
    languages: { "en-001": CANONICAL },
    image: IMAGE,
    ...overrides,
  } as Parameters<typeof buildUnoPageMetadataView>[0];
}

describe("the Site SEO declaration", () => {
  it("accepts a title and per-locale descriptions, and refuses an unknown key or a malformed tag", () => {
    expect(readUnoSiteSeo({ title: "Foundation Uno", descriptions: { "en-001": "A starter." } })).toEqual({
      accepted: true,
      seo: { title: "Foundation Uno", descriptions: { "en-001": "A starter." } },
    });
    expect(readUnoSiteSeo({ description: "A starter." })).toEqual({ accepted: false, reason: "seo:unknown-key" });
    expect(readUnoSiteSeo({ descriptions: { en_US: "A starter." } })).toEqual({
      accepted: false,
      reason: "seo:invalid-descriptions",
    });
    expect(readUnoSiteSeo({ title: " padded " })).toEqual({ accepted: false, reason: "seo:invalid-title" });
    expect(readUnoSiteSeo({ descriptions: {} })).toEqual({ accepted: false, reason: "seo:invalid-descriptions" });
    expect(readUnoSiteSeo("Foundation")).toEqual({ accepted: false, reason: "seo:not-object" });
  });

  it("selects a description for its exact locale only, never for a neighbouring one", () => {
    const read = readUnoSiteSeo({ descriptions: { de: "Deutsch.", "de-CH": "Schweizerdeutsch." } });
    if (!read.accepted) throw new Error("the fixture must be accepted");
    expect(selectUnoSiteDescription(read.seo, "de")).toBe("Deutsch.");
    expect(selectUnoSiteDescription(read.seo, "de-CH")).toBe("Schweizerdeutsch.");
    expect(selectUnoSiteDescription(read.seo, "de-DE")).toBeNull();
    expect(selectUnoSiteDescription(read.seo, "en-001")).toBeNull();
  });
});

describe("the metadata projection", () => {
  it("composes the title, the card and the Twitter card from the served identity", () => {
    const view = buildUnoPageMetadataView(input());
    expect(view).not.toBeNull();
    expect(view?.title).toBe("Home — Foundation Uno");
    expect(view?.description).toBe("A page of its own.");
    expect(view?.robots).toBe("index,follow");
    expect(view?.openGraph).toMatchObject({
      type: "website",
      title: "Home",
      siteName: "Foundation Uno",
      locale: "en-001",
      ogLocale: "en_001",
      url: CANONICAL,
      image: IMAGE,
    });
    expect(view?.twitter).toEqual({
      card: "summary_large_image",
      title: "Home",
      description: "A page of its own.",
      image: IMAGE.url,
    });
  });

  it("does not repeat a Site title that is the Page title", () => {
    expect(buildUnoPageMetadataView(input({ pageTitle: "Foundation Uno" }))?.title).toBe("Foundation Uno");
  });

  it("prefers the Page description, then the Site description, and composes neither", () => {
    expect(buildUnoPageMetadataView(input({ pageDescription: null }))?.description).toBe("A site description.");
    expect(buildUnoPageMetadataView(input({ pageDescription: null, siteDescription: null }))?.description).toBeNull();
  });

  it("drops to a plain summary card when there is no image, and states noindex when the Page is not indexable", () => {
    const view = buildUnoPageMetadataView(input({ image: null, indexable: false }));
    expect(view?.twitter.card).toBe("summary");
    expect(view?.twitter.image).toBeNull();
    expect(view?.openGraph.image).toBeNull();
    expect(view?.robots).toBe("noindex,nofollow");
  });

  it("refuses input it cannot publish truthfully", () => {
    expect(buildUnoPageMetadataView(input({ canonicalUrl: "/en-001" }))).toBeNull();
    expect(buildUnoPageMetadataView(input({ canonicalUrl: "https://user:pass@uno.example/en-001" }))).toBeNull();
    expect(buildUnoPageMetadataView(input({ canonicalUrl: "https://uno.example/en-001#frag" }))).toBeNull();
    expect(buildUnoPageMetadataView(input({ localeTag: "en_US" }))).toBeNull();
    expect(buildUnoPageMetadataView(input({ pageTitle: "" }))).toBeNull();
    // A relative alternate is refused: only the discovery plan may name a destination, and it names an absolute one.
    expect(buildUnoPageMetadataView(input({ languages: { "en-001": "/en-001" } }))).toBeNull();
    expect(buildUnoPageMetadataView(input({ languages: { x_default: CANONICAL } }))).toBeNull();
  });

  it("keeps x-default beside the authored locales", () => {
    const view = buildUnoPageMetadataView(
      input({ languages: { "en-001": CANONICAL, "x-default": "https://uno.example/" } }),
    );
    expect(view?.languages).toEqual({ "en-001": CANONICAL, "x-default": "https://uno.example/" });
  });

  it("advertises the other locales as alternates, and never x-default as a language", () => {
    const view = buildUnoPageMetadataView(
      input({
        languages: {
          "en-001": CANONICAL,
          "de-CH": "https://uno.example/de-ch",
          "x-default": "https://uno.example/",
        },
      }),
    );
    expect(view?.openGraph.alternateLocales).toEqual(["de_CH"]);
    const alone = buildUnoPageMetadataView(input());
    expect(alone?.openGraph.alternateLocales).toEqual([]);
  });
});

describe("the generated card", () => {
  it("lives under one static prefix, beside the Page it describes", () => {
    expect(unoGeneratedCardPath("/en-001")).toBe("/og/en-001");
    expect(unoGeneratedCardPath("/en-001/about")).toBe("/og/en-001/about");
    expect(unoGeneratedCardPath("/")).toBe("/og");
    expect(unoGeneratedCardUrl(CANONICAL, "/en-001")).toBe("https://uno.example/og/en-001");
  });

  it("describes itself from the served facts and nothing else", () => {
    expect(unoGeneratedCardAlt({ pageTitle: "Home", siteTitle: "Foundation Uno", localeTag: "en-001" })).toBe(
      "Foundation Uno: Home (en-001)",
    );
    expect(unoGeneratedCardAlt({ pageTitle: "Foundation Uno", siteTitle: "Foundation Uno", localeTag: "en-001" })).toBe(
      "Foundation Uno (en-001)",
    );
    expect(unoGeneratedCardAlt({ pageTitle: "Home", siteTitle: null, localeTag: "de-CH" })).toBe("Home (de-CH)");
    expect(UNO_OPEN_GRAPH_IMAGE_SIZE).toEqual({ width: 1200, height: 630 });
  });
});


describe("the structured-data graph", () => {
  const organization = Object.freeze({
    name: "Foundation Uno",
    telephone: "+41441234567",
    email: "hello@example.com",
    address: Object.freeze({ street: "Sample Street 1", city: "Example City", country: "Switzerland" }),
    geo: Object.freeze({ lat: 47.3742, lng: 8.5387 }),
  });

  it("always states the Site and the Page, and names the publisher by reference", () => {
    const result = buildUnoStructuredData({
      canonicalUrl: CANONICAL,
      siteUrl: "https://uno.example",
      pageTitle: "Home",
      pageDescription: "A page.",
      localeTag: "en-001",
      siteTitle: "Foundation Uno",
      organization,
    });
    if (!result.accepted) throw new Error("the graph must be accepted");
    expect(result.nodes.map((node) => node["@type"])).toEqual(["WebSite", "WebPage", "Organization"]);
    expect(result.nodes[0]).toMatchObject({ "@id": "https://uno.example/#website", url: "https://uno.example" });
    expect(result.nodes[1]).toMatchObject({
      "@id": `${CANONICAL}#webpage`,
      url: CANONICAL,
      isPartOf: { "@id": "https://uno.example/#website" },
      publisher: { "@id": "https://uno.example/#organization" },
    });
    expect(result.nodes[2]).toMatchObject({
      "@id": "https://uno.example/#organization",
      name: "Foundation Uno",
      telephone: "+41441234567",
      email: "hello@example.com",
      address: { "@type": "PostalAddress", streetAddress: "Sample Street 1", addressLocality: "Example City" },
      geo: { "@type": "GeoCoordinates", latitude: 47.3742, longitude: 8.5387 },
    });
  });

  it("states no publisher when no name was authored, and never invents a business type", () => {
    const bare = buildUnoStructuredData({
      canonicalUrl: CANONICAL,
      siteUrl: "https://uno.example",
      pageTitle: "Home",
      pageDescription: null,
      localeTag: "en-001",
      siteTitle: null,
      organization: null,
    });
    if (!bare.accepted) throw new Error("the graph must be accepted");
    expect(bare.nodes.map((node) => node["@type"])).toEqual(["WebSite", "WebPage"]);
    expect(bare.nodes[0]).not.toHaveProperty("name");
    const serialized = serializeUnoJsonLd(bare.nodes);
    for (const forbidden of ["LocalBusiness", "openingHours", "priceRange", "aggregateRating", "sameAs"]) {
      expect(serialized).not.toContain(forbidden);
    }
  });
});

describe("the structured-data refusals and serialization", () => {
  const base = {
    canonicalUrl: CANONICAL,
    siteUrl: "https://uno.example",
    pageTitle: "Home",
    pageDescription: null,
    localeTag: "en-001",
    siteTitle: "Foundation Uno",
    organization: null,
  };

  it("refuses a graph it cannot state truthfully", () => {
    expect(buildUnoStructuredData({ ...base, canonicalUrl: "/en-001" }).accepted).toBe(false);
    expect(buildUnoStructuredData({ ...base, pageTitle: " " }).accepted).toBe(false);
    expect(buildUnoStructuredData({ ...base, localeTag: "en_US" }).accepted).toBe(false);
    expect(
      buildUnoStructuredData({
        ...base,
        organization: { name: "Foundation Uno", telephone: null, email: null, address: null, geo: { lat: 91, lng: 0 } },
      }).accepted,
    ).toBe(false);
    expect(
      buildUnoStructuredData({
        ...base,
        organization: { name: "Foundation Uno", telephone: null, email: null, address: { street: "", city: "x" }, geo: null },
      }).accepted,
    ).toBe(false);
  });

  it("serializes into a payload that cannot leave its own script element", () => {
    const hostile = "</script><script>alert(1)</script>";
    const result = buildUnoStructuredData({ ...base, pageDescription: hostile, siteTitle: "A & B \u2028 C" });
    if (!result.accepted) throw new Error("the graph must be accepted");
    const payload = serializeUnoJsonLd(result.nodes);
    expect(payload).not.toContain("</script");
    expect(payload).not.toContain("<script");
    expect(payload).not.toContain("&");
    expect(payload).not.toContain("\u2028");
    // The escapes are JSON escapes, not entities: a consumer that parses the payload gets the authored text back.
    const parsed = JSON.parse(payload) as { "@graph": readonly Record<string, unknown>[] };
    expect(parsed["@graph"][1]?.["description"]).toBe(hostile);
    expect(parsed["@graph"][0]?.["name"]).toBe("A & B \u2028 C");
  });
});

describe("the Site-scoped graph identity", () => {
  const base = {
    canonicalUrl: "https://uno.example/beta/en-001",
    pageTitle: "Home",
    pageDescription: null,
    localeTag: "en-001",
    siteTitle: "Beta",
    organization: null,
  };

  it("names the Site root, including its path prefix, rather than the bare origin", () => {
    const withPrefix = buildUnoStructuredData({ ...base, siteUrl: "https://uno.example/beta" });
    if (!withPrefix.accepted) throw new Error("the graph must be accepted");
    // The fragment attaches to the Site root itself, so a prefixed Site and a root Site keep one uniform identity shape.
    expect(withPrefix.nodes[0]).toMatchObject({
      "@id": "https://uno.example/beta/#website",
      url: "https://uno.example/beta",
    });
    expect(withPrefix.nodes[1]).toMatchObject({ isPartOf: { "@id": "https://uno.example/beta/#website" } });
  });

  it("keeps two Sites on one origin distinct, so neither can claim the other's publisher", () => {
    const alpha = buildUnoStructuredData({
      ...base,
      canonicalUrl: "https://uno.example/alpha/en-001",
      siteUrl: "https://uno.example/alpha",
      siteTitle: "Alpha",
      organization: { name: "Alpha", telephone: null, email: null, address: null, geo: null },
    });
    const beta = buildUnoStructuredData({
      ...base,
      siteUrl: "https://uno.example/beta",
      organization: { name: "Beta", telephone: null, email: null, address: null, geo: null },
    });
    if (!alpha.accepted || !beta.accepted) throw new Error("both graphs must be accepted");
    const qualified = (nodes: readonly Record<string, unknown>[]) =>
      nodes.map((node) => node["@id"]).filter((id) => typeof id === "string" && id.includes("#") && id.includes("/#"));
    const alphaIds = qualified(alpha.nodes);
    const betaIds = qualified(beta.nodes);
    expect(alphaIds).toHaveLength(2);
    expect(alphaIds.some((id) => betaIds.includes(id))).toBe(false);
  });

  it("refuses a Site root that is not an absolute address", () => {
    expect(buildUnoStructuredData({ ...base, siteUrl: "/beta" }).accepted).toBe(false);
  });
});

describe("the authored social image selection", () => {
  /** One minimal document with an image section and, optionally, a selection of it. */
  function document(extra: Record<string, unknown>) {
    return {
      version: 1,
      title: "Home",
      visibility: "public",
      sections: [
        { id: "hero-plate", module: "media.image", props: { asset: { zone: "page", path: "plate.png" }, alt: "A plate." } },
      ],
      ...extra,
    };
  }

  it("accepts a selection that names one of the Page's own image sections", () => {
    expect(readUnoPageDocument(document({ openGraphImage: "hero-plate" })).accepted).toBe(true);
    expect(readUnoPageDocument(document({})).accepted).toBe(true);
  });

  it("refuses a selection that names nothing, another module, or a non-slug", () => {
    for (const selection of ["absent", "../plate", 7]) {
      expect(readUnoPageDocument(document({ openGraphImage: selection })).accepted).toBe(false);
    }
    expect(
      readUnoPageDocument({
        version: 1,
        title: "Home",
        visibility: "public",
        sections: [{ id: "intro", module: "content.prose", props: { body: "Text." } }],
        openGraphImage: "intro",
      }).accepted,
    ).toBe(false);
  });
});

