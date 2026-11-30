/**
 * `F1`: the destination rule and the action configuration.
 *
 * WHAT THIS PROVES. An admissible destination is exactly an absolute `https:` address with no credentials, no control character and an
 * allowed host; and a Site's capability is disabled, configured or invalid, never collapsed into one another.
 */
import { describe, expect, it } from "vitest";

import { readUnoActionsConfig } from "../../src/core/actions/uno-action-config";
import { joinUnoAddressLines, readUnoExternalDestination } from "../../src/core/actions/uno-external-destination";
import { readUnoPlaceDeclaration, type UnoPlaceDeclaration } from "../../src/core/geo/uno-place";
import { resolveUnoPlaceForLocale } from "../../src/core/geo/uno-place-resolution";
import {
  createUnoGoogleMapsDirections,
  unoGoogleMapsCoordinateHref,
  unoGoogleMapsSearchHref,
} from "../../src/adapters/maps/uno-google-maps";
import { createUnoNoMapsDirections } from "../../src/adapters/maps/uno-none-maps";
import { createUnoExternalBooking } from "../../src/adapters/booking/uno-external-booking";
import { createUnoNoBooking } from "../../src/adapters/booking/uno-none-booking";

const LOCAL = { street: "Sample Street 1", city: "Beispielstadt", postalCode: "0000", country: "Schweiz" };
const INTERNATIONAL = { street: "Sample Street 1", city: "Example City", postalCode: "0000", country: "Switzerland" };

function place(overrides: Record<string, unknown> = {}): UnoPlaceDeclaration {
  const read = readUnoPlaceDeclaration({
    id: "studio",
    exposure: "public",
    expose: ["publicLocation", "directions"],
    address: LOCAL,
    addressInternational: INTERNATIONAL,
    mode: "local-international",
    geo: { lat: 47.3742, lng: 8.5387 },
    ...overrides,
  });
  if (!read.ok) throw new Error(`fixture refused: ${read.reason}`);
  return read.place;
}

/** A resolved place is what a provider is given: the declaration itself never reaches an adapter. */
function resolved(declared: UnoPlaceDeclaration) {
  const place = resolveUnoPlaceForLocale(declared, "en-001");
  if (place === null) throw new Error("fixture did not resolve");
  return place;
}

describe("the external destination rule", () => {
  it("admits an absolute https address and reports its host", () => {
    const verdict = readUnoExternalDestination({ value: "https://booking.example.com/foundation-uno?x=1" });
    expect(verdict.ok).toBe(true);
    if (!verdict.ok) return;
    expect(verdict.destination.host).toBe("booking.example.com");
  });

  it("refuses every destination a Page must never point at", () => {
    const cases: readonly [unknown, string][] = [
      [42, "destination:not-a-string"],
      ["", "destination:not-absolute"],
      ["/relative/path", "destination:not-absolute"],
      ["//booking.example.com/x", "destination:not-absolute"],
      ["javascript:alert(1)", "destination:not-https"],
      ["data:text/html,<script>", "destination:not-https"],
      ["http://booking.example.com/x", "destination:not-https"],
      ["file:///etc/passwd", "destination:not-https"],
      ["https://user:secret@booking.example.com/x", "destination:credentials"],
      ["https://booking.example.com:8443/x", "destination:port-not-allowed"],
      ["https://booking.example.com/\u0000", "destination:control-character"],
    ];
    for (const [value, reason] of cases) {
      const verdict = readUnoExternalDestination({ value });
      expect(verdict.ok, String(value)).toBe(false);
      if (verdict.ok) continue;
      expect(verdict.reason, String(value)).toBe(reason);
    }
  });

  it("enforces an allowlist down to the host boundary", () => {
    expect(readUnoExternalDestination({ value: "https://a.example.com/x", allowedHosts: ["example.com"] }).ok).toBe(true);
    expect(readUnoExternalDestination({ value: "https://example.com/x", allowedHosts: ["example.com"] }).ok).toBe(true);
    // `notexample.com` ends with `example.com` as a string but is a different host.
    expect(readUnoExternalDestination({ value: "https://notexample.com/x", allowedHosts: ["example.com"] }).ok).toBe(false);
  });

  it("joins address lines without inventing an empty component", () => {
    expect(joinUnoAddressLines(["Sample Street 1", undefined, "0000", "Example City"])).toBe(
      "Sample Street 1, 0000, Example City",
    );
  });
});


describe("the action configuration", () => {
  it("keeps disabled, configured and invalid apart", () => {
    const read = readUnoActionsConfig({
      version: 1,
      sites: [
        { site: { facetId: "foundation", siteId: "main" }, maps: { provider: "google" }, booking: { provider: "none" } },
        { site: { facetId: "foundation", siteId: "quiet" } },
      ],
    });
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.config.sites[0]?.maps).toEqual({ kind: "configured", provider: "google" });
    expect(read.config.sites[0]?.booking).toEqual({ kind: "disabled" });
    expect(read.config.sites[1]?.maps).toEqual({ kind: "disabled" });
  });

  it("refuses a provider this build does not implement, and a booking without a destination", () => {
    expect(
      readUnoActionsConfig({
        version: 1,
        sites: [{ site: { facetId: "foundation", siteId: "main" }, maps: { provider: "here" } }],
      }),
    ).toEqual({ ok: false, reason: "actions:maps-invalid" });
    expect(
      readUnoActionsConfig({
        version: 1,
        sites: [{ site: { facetId: "foundation", siteId: "main" }, booking: { provider: "external-url" } }],
      }),
    ).toEqual({ ok: false, reason: "actions:booking-url-required" });
    expect(
      readUnoActionsConfig({
        version: 1,
        sites: [{ site: { facetId: "foundation", siteId: "main" }, booking: { provider: "none", url: "https://x.test" } }],
      }),
    ).toEqual({ ok: false, reason: "actions:booking-invalid" });
  });

  it("records a refused place instead of dropping it, and refuses a duplicate", () => {
    const withRefused = readUnoActionsConfig({
      version: 1,
      sites: [
        {
          site: { facetId: "foundation", siteId: "main" },
          places: [place(), { id: "broken", exposure: "public", address: { street: "A" } }],
        },
      ],
    });
    expect(withRefused.ok).toBe(true);
    if (!withRefused.ok) return;
    expect(withRefused.config.sites[0]?.places).toHaveLength(1);
    expect(withRefused.config.sites[0]?.refusedPlaces).toEqual([{ index: 1, reason: "place:invalid-address" }]);
    expect(
      readUnoActionsConfig({
        version: 1,
        sites: [{ site: { facetId: "foundation", siteId: "main" }, places: [place(), place()] }],
      }),
    ).toEqual({ ok: false, reason: "actions:duplicate-place" });
  });

  it("refuses a duplicate Site and an unknown version", () => {
    const key = { facetId: "foundation", siteId: "main" };
    expect(readUnoActionsConfig({ version: 1, sites: [{ site: key }, { site: key }] })).toEqual({
      ok: false,
      reason: "actions:duplicate-site",
    });
    expect(readUnoActionsConfig({ version: 2, sites: [] })).toEqual({ ok: false, reason: "actions:version" });
  });
});

describe("the Google Maps directions provider", () => {
  it("builds the documented coordinate and search destinations", () => {
    expect(unoGoogleMapsCoordinateHref(47.3742, 8.5387)).toBe("https://www.google.com/maps?q=47.3742,8.5387");
    expect(unoGoogleMapsSearchHref("Sample Street 1, 0000, Example City")).toBe(
      "https://www.google.com/maps/search/?api=1&query=Sample%20Street%201%2C%200000%2C%20Example%20City",
    );
  });

  it("prefers the coordinate when the place publishes one", () => {
    expect(createUnoGoogleMapsDirections().directionFor(resolved(place()))).toMatchObject({
      kind: "link",
      provider: "google-maps",
      basis: "coordinates",
      href: "https://www.google.com/maps?q=47.3742,8.5387",
    });
  });

  it("falls back to an encoded address, preferring the international form when the mode asks for it", () => {
    const action = createUnoGoogleMapsDirections().directionFor(resolved(place({ geo: undefined })));
    expect(action.kind).toBe("link");
    if (action.kind !== "link") return;
    expect(action.basis).toBe("address");
    expect(action.international).toBe(true);
    expect(new URL(action.href).searchParams.get("query")).toBe("Sample Street 1, Example City, 0000, Switzerland");
  });

  it("uses the native address when the owner did not ask for the international form", () => {
    const action = createUnoGoogleMapsDirections().directionFor(resolved(place({ geo: undefined, mode: "local" })));
    expect(action.kind).toBe("link");
    if (action.kind !== "link") return;
    expect(action.international).toBe(false);
    expect(new URL(action.href).searchParams.get("query")).toBe("Sample Street 1, Beispielstadt, 0000, Schweiz");
  });

  it("answers nothing when the place was not granted directions", () => {
    expect(createUnoGoogleMapsDirections().directionFor(resolved(place({ expose: ["publicLocation"] })))).toEqual({
      kind: "none",
      reason: "directions:not-permitted",
    });
  });

  it("answers nothing when the provider is disabled", () => {
    expect(createUnoNoMapsDirections().directionFor(resolved(place()))).toEqual({
      kind: "none",
      reason: "directions:provider-disabled",
    });
  });
});

describe("the external booking provider", () => {
  it("answers the configured destination, unchanged", () => {
    expect(createUnoExternalBooking("https://booking.example.com/foundation-uno").actionFor({ locale: "en-001" })).toEqual({
      kind: "link",
      href: "https://booking.example.com/foundation-uno",
      provider: "external-url",
    });
  });

  it("reports an inadmissible destination as invalid rather than as disabled", () => {
    expect(createUnoExternalBooking("http://booking.example.com/x").actionFor({ locale: "en-001" })).toMatchObject({
      kind: "none",
      reason: "booking:destination-invalid",
      refusal: "destination:not-https",
    });
  });

  it("answers nothing when booking is deliberately disabled", () => {
    expect(createUnoNoBooking().actionFor({ locale: "en-001" })).toEqual({
      kind: "none",
      reason: "booking:provider-disabled",
    });
  });
});

