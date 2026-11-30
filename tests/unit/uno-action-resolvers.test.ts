/**
 * `F1`: the resolvers that decide whether one served Page may offer a directions or booking action.
 *
 * WHAT THIS PROVES. A Page is offered an action only when its own Site configured it, its place is published for the locale being
 * served, and the place was granted the surface — and that another Site's configuration can never answer for this one.
 */
import { describe, expect, it } from "vitest";

import { readUnoActionsConfig, selectUnoActionSite } from "../../src/core/actions/uno-action-config";
import { readUnoPlaceDeclaration } from "../../src/core/geo/uno-place";
import { resolveUnoBookingAction, resolveUnoDirectionsAction } from "../../src/application/resolve-uno-actions";
import { createUnoExternalBooking } from "../../src/adapters/booking/uno-external-booking";
import { createUnoNoBooking } from "../../src/adapters/booking/uno-none-booking";
import { createUnoGoogleMapsDirections } from "../../src/adapters/maps/uno-google-maps";
import { createUnoNoMapsDirections } from "../../src/adapters/maps/uno-none-maps";

const LOCAL = { street: "Sample Street 1", city: "Beispielstadt", postalCode: "0000", country: "Schweiz" };

function place(id: string, overrides: Record<string, unknown> = {}) {
  const read = readUnoPlaceDeclaration({
    id,
    exposure: "public",
    expose: ["publicLocation", "directions"],
    address: LOCAL,
    ...overrides,
  });
  if (!read.ok) throw new Error(`fixture refused: ${read.reason}`);
  return read.place;
}

function config(sites: readonly Record<string, unknown>[]) {
  const read = readUnoActionsConfig({ version: 1, sites });
  if (!read.ok) throw new Error(`fixture refused: ${read.reason}`);
  return read.config;
}

const MAIN = { facetId: "foundation", siteId: "main" };
const OTHER = { facetId: "foundation", siteId: "branch" };

describe("resolving a directions action", () => {
  const site = selectUnoActionSite(config([{ site: MAIN, maps: { provider: "google" }, places: [place("studio")] }]), MAIN);

  it("answers the place this Page selected", () => {
    expect(
      resolveUnoDirectionsAction({ site, selection: "studio", locale: "en-001", provider: createUnoGoogleMapsDirections() }),
    ).toEqual({
      kind: "link",
      href: "https://www.google.com/maps/search/?api=1&query=Sample%20Street%201%2C%20Beispielstadt%2C%200000%2C%20Schweiz",
      provider: "google-maps",
      basis: "address",
    });
  });

  it("refuses to choose a place for the author", () => {
    expect(
      resolveUnoDirectionsAction({ site, selection: null, locale: "en-001", provider: createUnoGoogleMapsDirections() }),
    ).toEqual({ kind: "none", reason: "directions:no-place-selected" });
    expect(
      resolveUnoDirectionsAction({ site, selection: "nowhere", locale: "en-001", provider: createUnoGoogleMapsDirections() }),
    ).toEqual({ kind: "none", reason: "directions:place-not-found" });
  });

  it("answers nothing for a Site with no action block, and nothing when maps are disabled", () => {
    expect(
      resolveUnoDirectionsAction({ site: null, selection: "studio", locale: "en-001", provider: createUnoGoogleMapsDirections() }),
    ).toEqual({ kind: "none", reason: "directions:not-configured" });
    const disabled = selectUnoActionSite(
      config([{ site: MAIN, maps: { provider: "none" }, places: [place("studio")] }]),
      MAIN,
    );
    expect(
      resolveUnoDirectionsAction({ site: disabled, selection: "studio", locale: "en-001", provider: createUnoNoMapsDirections() }),
    ).toEqual({ kind: "none", reason: "directions:provider-disabled" });
  });
});

describe("publication, isolation and absence", () => {
  it("withholds the action for a place that is not published, without consulting the provider", () => {
    const internal = selectUnoActionSite(
      config([{ site: MAIN, maps: { provider: "google" }, places: [place("hq", { exposure: "internal", expose: [] })] }]),
      MAIN,
    );
    expect(
      // A provider that throws proves the question was never asked: publication is decided before any destination exists.
      resolveUnoDirectionsAction({
        site: internal,
        selection: "hq",
        locale: "en-001",
        provider: {
          name: "recording",
          directionFor: () => {
            throw new Error("the provider must not be asked");
          },
        },
      }),
    ).toEqual({ kind: "none", reason: "directions:not-exposed" });
  });

  it("isolates Sites: another Site's places and capabilities never answer for this one", () => {
    const main = selectUnoActionSite(
      config([
        { site: MAIN, maps: { provider: "none" }, places: [] },
        {
          site: OTHER,
          maps: { provider: "google" },
          booking: { provider: "external-url", url: "https://booking.example.com/branch" },
          places: [place("annex")],
        },
      ]),
      MAIN,
    );
    // `main` is disabled and declares no place: selecting `annex`, which only `branch` declares, answers nothing.
    expect(
      resolveUnoDirectionsAction({ site: main, selection: "annex", locale: "en-001", provider: createUnoGoogleMapsDirections() }),
    ).toEqual({ kind: "none", reason: "directions:provider-disabled" });
  });

  it("isolates locales: the place is resolved for the locale being served", () => {
    const localised = selectUnoActionSite(
      config([
        {
          site: MAIN,
          maps: { provider: "google" },
          places: [place("studio", { locales: { "de-002": { address: { city: "Anderstadt" } } } })],
        },
      ]),
      MAIN,
    );
    const german = resolveUnoDirectionsAction({
      site: localised,
      selection: "studio",
      locale: "de-002",
      provider: createUnoGoogleMapsDirections(),
    });
    const english = resolveUnoDirectionsAction({
      site: localised,
      selection: "studio",
      locale: "en-001",
      provider: createUnoGoogleMapsDirections(),
    });
    expect(german.kind === "link" && new URL(german.href).searchParams.get("query")).toContain("Anderstadt");
    expect(english.kind === "link" && new URL(english.href).searchParams.get("query")).toContain("Beispielstadt");
  });
});

describe("resolving a booking action", () => {
  it("answers the configured destination and the closed absence otherwise", () => {
    expect(
      resolveUnoBookingAction({ locale: "en-001", provider: createUnoExternalBooking("https://booking.example.com/x") }),
    ).toEqual({ kind: "link", href: "https://booking.example.com/x", provider: "external-url" });
    expect(resolveUnoBookingAction({ locale: "en-001", provider: createUnoExternalBooking("not a url") })).toEqual({
      kind: "none",
      reason: "booking:destination-invalid",
    });
    expect(resolveUnoBookingAction({ locale: "en-001", provider: createUnoNoBooking() })).toEqual({
      kind: "none",
      reason: "booking:provider-disabled",
    });
  });
});
