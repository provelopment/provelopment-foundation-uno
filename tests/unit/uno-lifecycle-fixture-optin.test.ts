import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  selectUnoPresentationSite,
  validateUnoPresentationConfig,
} from "../../src/core/efs/uno-presentation";

/**
 * The lifecycle gate installs the analytics opt-in into `deployment/site.config.json` at run time and restores the committed bytes
 * afterwards. That install is only meaningful if the committed presentation accepts the resulting document and the Site the gate
 * serves is the one that declares the opt-in — otherwise the collector refuses the event as `analytics:not-enabled` and the gate
 * reports a product refusal that never exercised the behaviour it meant to test.
 *
 * This test proves the fixture the gate writes is well formed, on the committed bytes, without touching the working tree.
 */
const PRESENTATION = resolve(process.cwd(), "deployment/site.config.json");
/** The Site the lifecycle gate serves (`UNO_CONTACT_FORM_SITE`), which must be the Site that opts in. */
const SERVED_SITE = { facetId: "foundation", siteId: "main" } as const;

describe("lifecycle gate analytics fixture", () => {
  it("accepts the committed presentation", () => {
    const document: unknown = JSON.parse(readFileSync(PRESENTATION, "utf8"));
    const result = validateUnoPresentationConfig(document);
    expect(result.accepted).toBe(true);
  });

  it("accepts the document with the gate's opt-in installed, on the Site the gate serves", () => {
    const document = JSON.parse(readFileSync(PRESENTATION, "utf8")) as {
      sites: { site: { facetId: string; siteId: string }; analytics?: { enabled: boolean } }[];
    };
    const [first] = document.sites;
    if (first === undefined) throw new Error("the presentation declares no Site");
    first.analytics = { enabled: true };

    const result = validateUnoPresentationConfig(document);
    expect(result.accepted).toBe(true);
    if (!result.accepted) return;

    const declared = selectUnoPresentationSite(result.config, SERVED_SITE);
    expect(declared).not.toBeNull();
    expect(declared?.site).toEqual(SERVED_SITE);

    const selected = document.sites.find(
      (candidate) =>
        candidate.site.facetId === SERVED_SITE.facetId && candidate.site.siteId === SERVED_SITE.siteId,
    );
    expect(selected).toBeDefined();
    expect(declared?.analytics?.enabled).toBe(true);
  });

  it("resolves the collection for the authority the request arrived on, not for the raw request", () => {
    // The collector used to hand `resolveUnoAnalyticsCollection` the raw `Request`, which carries no `host` property at all, so every
    // collection was refused as unproven — even with the opt-in declared and the endpoint configured. The contact endpoint has always
    // resolved the publication plan for the host its origin check verified; the collector must resolve it the same way.
    const route = readFileSync(resolve(process.cwd(), "src/app/api/analytics/route.ts"), "utf8");
    expect(route).toContain("resolveUnoAnalyticsCollection({ host: origin.host }, event.path)");
    expect(route).not.toContain("resolveUnoAnalyticsCollection(request");
  });
});
