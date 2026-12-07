/**
 * Foundation Uno — the authorized business and branding projections (`F6`).
 *
 * WHAT THIS PROVES. Three things the presentation shell could not previously state.
 *
 *  1. **The machine-readable grant is authored.** A business section is visible copy until it names `structuredData`; the default is the panel, the
 *     vocabulary is closed, and a repeated or unknown surface refuses the declaration instead of being quietly honoured.
 *  2. **The brand zone is an ownership qualification.** A branding declaration may name `brand` and nothing else, so a declaration cannot claim
 *     another owner's zone and still be served out of the one directory this product publishes.
 *  3. **The graph states what was authorized, in the vocabulary's own spelling.** The classification becomes the node type, the mark becomes an
 *     absolute `logo`, social identities become `sameAs`, weekly hours become `OpeningHoursSpecification` with schema.org weekday names in the
 *     contract's own `0 = Monday` order, and a closure becomes the documented zero-length range. A malformed value refuses the graph rather than
 *     publishing part of a claim.
 */
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  UNO_BRAND_DIRECTORY,
  resolveUnoBrandAsset,
  unoBrandAssetContentType,
} from "../../src/adapters/brand/uno-brand-asset";
import { readUnoBranding, readUnoBusiness, UNO_BRAND_ZONE } from "../../src/core/efs/uno-presentation-shell";
import { buildUnoStructuredData } from "../../src/core/seo/uno-structured-data";

describe("the business surface grant", () => {
  const base = Object.freeze({
    classification: "LocalBusiness",
    timeZone: "Europe/Zurich",
    hours: [{ days: [0, 1], opens: "09:00", closes: "17:00" }],
    social: [{ network: "github", href: "https://github.com/example" }],
  });

  it("defaults to the visible panel alone, so visible copy is never machine-readable by accident", () => {
    const read = readUnoBusiness(base);
    expect(typeof read).toBe("object");
    expect(read).not.toBeNull();
    expect((read as { expose: readonly string[] }).expose).toEqual(["panel"]);
  });

  it("accepts an authored grant and keeps it in the authored order", () => {
    const read = readUnoBusiness({ ...base, expose: ["structuredData", "panel"] });
    expect((read as { expose: readonly string[] }).expose).toEqual(["structuredData", "panel"]);
  });

  it("refuses an unknown surface, an empty grant and a repeated one", () => {
    for (const expose of [["socialgraph"], [], ["panel", "panel"], "structuredData", null]) {
      expect(readUnoBusiness({ ...base, expose })).toBe("presentation:business-invalid");
    }
  });

  it("still refuses hours without the zone they would be read in", () => {
    const withoutZone: Record<string, unknown> = { ...base };
    delete withoutZone["timeZone"];
    expect(readUnoBusiness(withoutZone)).toBe("presentation:business-invalid");
  });
});

describe("the brand zone qualification", () => {
  it("accepts the one owned zone and every slot independently", () => {
    expect(readUnoBranding({ footer: { zone: UNO_BRAND_ZONE, path: "mark.svg" } })).toEqual({
      header: null,
      footer: { zone: "brand", path: "mark.svg" },
      icon: null,
    });
  });

  it("refuses a declaration that names another owner's zone", () => {
    for (const zone of ["capsule", "media", "brand/other", "Brand"]) {
      expect(readUnoBranding({ header: { zone, path: "mark.svg" } })).toBe("presentation:asset-invalid");
    }
  });

  it("keeps refusing a path that could leave the zone", () => {
    for (const path of ["../mark.svg", "nested/mark.svg", "/mark.svg", "mark.svg\u0000.svg"]) {
      expect(readUnoBranding({ header: { zone: UNO_BRAND_ZONE, path } })).toBe("presentation:asset-invalid");
    }
  });
});

describe("the artwork media-type allowlist", () => {
  it("names the type of every accepted artwork form", () => {
    expect(unoBrandAssetContentType("mark.svg")).toBe("image/svg+xml");
    expect(unoBrandAssetContentType("MARK.SVG")).toBe("image/svg+xml");
    expect(unoBrandAssetContentType("mark.png")).toBe("image/png");
    expect(unoBrandAssetContentType("mark.jpeg")).toBe("image/jpeg");
    expect(unoBrandAssetContentType("mark.webp")).toBe("image/webp");
    expect(unoBrandAssetContentType("mark.avif")).toBe("image/avif");
  });

  it("refuses a name whose type this product does not serve", () => {
    for (const path of ["mark", "mark.", ".svg", "mark.exe", "mark.svg.html", "mark.txt"]) {
      expect(unoBrandAssetContentType(path)).toBeNull();
    }
  });

  let root = "";
  beforeAll(() => {
    root = mkdtempSync(join(tmpdir(), "uno-brand-f6-"));
    mkdirSync(join(root, UNO_BRAND_DIRECTORY), { recursive: true });
    writeFileSync(join(root, UNO_BRAND_DIRECTORY, "mark.svg"), '<svg xmlns="http://www.w3.org/2000/svg"/>');
    writeFileSync(join(root, UNO_BRAND_DIRECTORY, "payload.exe"), "MZ");
  });
  afterAll(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it("refuses a file that is there but is not artwork", () => {
    expect(resolveUnoBrandAsset(root, "payload.exe")).toBeNull();
    // `M1`: the address carries the digest of the bytes it names, so a replaced mark is a different identity.
    const markBytes = readFileSync(join(root, UNO_BRAND_DIRECTORY, "mark.svg"));
    const markDigest = createHash("sha256").update(markBytes).digest("hex").slice(0, 12);
    expect(resolveUnoBrandAsset(root, "mark.svg")).toBe(`/brand/mark.svg?v=${markDigest}`);
  });
});

describe("the authorized business graph", () => {
  const base = Object.freeze({
    canonicalUrl: "https://uno.example/en-001/about",
    siteUrl: "https://uno.example",
    pageTitle: "About",
    pageDescription: null,
    localeTag: "en-001",
    siteTitle: "Foundation Uno",
    organization: Object.freeze({
      name: "Foundation Uno",
      telephone: null,
      email: null,
      address: null,
      geo: null,
    }),
  });

  /** The publisher node of one graph, or a failure if the graph was refused. */
  const publisherOf = (organization: Record<string, unknown>): Record<string, unknown> => {
    const result = buildUnoStructuredData({
      ...base,
      organization: { ...base.organization, ...organization } as never,
    });
    if (!result.accepted) throw new Error("the graph was refused");
    const publisher = result.nodes.find(
      (node) => node["@type"] !== "WebSite" && node["@type"] !== "WebPage",
    );
    if (publisher === undefined) throw new Error("the graph stated no publisher");
    return publisher;
  };

  it("uses the authored classification as the node type", () => {
    expect(publisherOf({})["@type"]).toBe("Organization");
    expect(publisherOf({ type: "LocalBusiness" })["@type"]).toBe("LocalBusiness");
    expect(publisherOf({ type: "OnlineBusiness" })["@type"]).toBe("OnlineBusiness");
  });

  it("states the Site's own mark as an absolute logo, and the authored identities as sameAs", () => {
    const publisher = publisherOf({
      logo: "https://uno.example/brand/mark.svg",
      sameAs: ["https://github.com/example", "https://www.linkedin.com/company/example"],
    });
    expect(publisher["logo"]).toBe("https://uno.example/brand/mark.svg");
    expect(publisher["sameAs"]).toEqual(["https://github.com/example", "https://www.linkedin.com/company/example"]);
  });

  it("spells weekly hours with schema.org weekday names in the contract's own order", () => {
    const publisher = publisherOf({
      openingHours: [
        { days: [0, 1, 2, 3, 4], opens: "09:00", closes: "17:00" },
        { days: [5], opens: "09:00", closes: "12:00" },
      ],
    });
    expect(publisher["openingHoursSpecification"]).toEqual([
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "09:00",
        closes: "17:00",
      },
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Saturday"], opens: "09:00", closes: "12:00" },
    ]);
  });

  it("states a closure as the vocabulary's own zero-length range, on the authored date only", () => {
    const publisher = publisherOf({
      exceptionalHours: [
        { date: "2026-12-25", closed: true, opens: null, closes: null },
        { date: "2026-12-31", closed: false, opens: "09:00", closes: "12:00" },
      ],
    });
    expect(publisher["specialOpeningHoursSpecification"]).toEqual([
      {
        "@type": "OpeningHoursSpecification",
        validFrom: "2026-12-25",
        validTo: "2026-12-25",
        opens: "00:00",
        closes: "00:00",
      },
      {
        "@type": "OpeningHoursSpecification",
        validFrom: "2026-12-31",
        validTo: "2026-12-31",
        opens: "09:00",
        closes: "12:00",
      },
    ]);
  });

  it("refuses a business claim it cannot state truthfully", () => {
    const refusals: readonly Record<string, unknown>[] = [
      { logo: "/brand/mark.svg" },
      { sameAs: ["github.com/example"] },
      { sameAs: ["https://github.com/example", "https://github.com/example"] },
      { openingHours: [{ days: [7], opens: "09:00", closes: "17:00" }] },
      { openingHours: [{ days: [0, 0], opens: "09:00", closes: "17:00" }] },
      { openingHours: [{ days: [0], opens: "17:00", closes: "09:00" }] },
      { openingHours: [{ days: [0], opens: "9:00", closes: "17:00" }] },
      { exceptionalHours: [{ date: "25-12-2026", closed: true, opens: null, closes: null }] },
      { exceptionalHours: [{ date: "2026-12-25", closed: true, opens: "09:00", closes: "12:00" }] },
      { exceptionalHours: [{ date: "2026-12-25", closed: false, opens: null, closes: null }] },
      { openingHours: Array.from({ length: 22 }, () => ({ days: [0], opens: "09:00", closes: "17:00" })) },
    ];
    for (const organization of refusals) {
      const result = buildUnoStructuredData({
        ...base,
        organization: { ...base.organization, ...organization } as never,
      });
      expect(result).toEqual({ accepted: false, reason: "structured:invalid-input" });
    }
  });
});
