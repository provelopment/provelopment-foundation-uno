/**
 * `F1`: the authored place contract, its locale resolution and its publication projection.
 *
 * WHAT THIS PROVES. A place is validated once, resolved for one locale without inventing anything, and published only when the owner
 * exposed it and granted the `publicLocation` surface. Cross-locale isolation is asserted here because it is a property of these pure
 * functions, not of a rendered page.
 */
import { describe, expect, it } from "vitest";

import { readUnoPlaceDeclaration, type UnoPlaceDeclaration } from "../../src/core/geo/uno-place";
import {
  allowsUnoPlaceDirections,
  projectUnoPublicPlace,
  resolveUnoPlaceForLocale,
  selectUnoPlace,
} from "../../src/core/geo/uno-place-resolution";

const LOCAL = { street: "Bahnhofstrasse 1", city: "Zürich", postalCode: "8001", country: "Schweiz" };
const INTERNATIONAL = { street: "Bahnhofstrasse 1", city: "Zurich", postalCode: "8001", country: "Switzerland" };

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

describe("the authored place declaration", () => {
  it("accepts a complete place and freezes it", () => {
    const read = readUnoPlaceDeclaration({ id: "studio", exposure: "public", expose: ["publicLocation"], address: LOCAL });
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.place.address.city).toBe("Zürich");
    expect(Object.isFrozen(read.place)).toBe(true);
    expect(read.place.mode).toBe("local");
  });

  it("refuses every shape it cannot honour, with one closed reason each", () => {
    const cases: readonly [unknown, string][] = [
      [null, "place:not-object"],
      [{ id: "studio", exposure: "public", address: LOCAL, extra: 1 }, "place:unknown-field"],
      [{ exposure: "public", address: LOCAL }, "place:invalid-id"],
      [{ id: "studio", exposure: "secret", address: LOCAL }, "place:invalid-exposure"],
      [{ id: "studio", exposure: "public", expose: ["newsletter"], address: LOCAL }, "place:invalid-surface"],
      [{ id: "studio", exposure: "internal", expose: ["publicLocation"], address: LOCAL }, "place:surface-without-exposure"],
      [{ id: "studio", exposure: "public", address: { street: "A" } }, "place:invalid-address"],
      [{ id: "studio", exposure: "public", address: { street: "A\u0000B", city: "C" } }, "place:invalid-address"],
      [{ id: "studio", exposure: "public", address: LOCAL, addressInternational: { street: "A" } }, "place:invalid-international"],
      [{ id: "studio", exposure: "public", address: LOCAL, mode: "both" }, "place:invalid-mode"],
      [{ id: "studio", exposure: "public", address: LOCAL, mode: "local-international" }, "place:international-required"],
      [{ id: "studio", exposure: "public", address: LOCAL, geo: { lat: 91, lng: 0 } }, "place:invalid-geo"],
      [{ id: "studio", exposure: "public", address: LOCAL, geo: { lat: 1, lng: 0, alt: 3 } }, "place:invalid-geo"],
      [{ id: "studio", exposure: "public", address: LOCAL, locales: { "en-001": {} } }, "place:invalid-locales"],
      [{ id: "studio", exposure: "public", address: LOCAL, locales: [] }, "place:invalid-locales"],
    ];
    for (const [input, reason] of cases) {
      const read = readUnoPlaceDeclaration(input);
      expect(read.ok, JSON.stringify(input)).toBe(false);
      if (read.ok) continue;
      expect(read.reason, JSON.stringify(input)).toBe(reason);
    }
  });

  it("rounds a coordinate to a metre", () => {
    const read = readUnoPlaceDeclaration({
      id: "studio",
      exposure: "public",
      address: LOCAL,
      geo: { lat: 47.3742123456789, lng: -8.5387123456789 },
    });
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.place.geo).toEqual({ lat: 47.37421, lng: -8.53871 });
  });
});


describe("resolving a place for one locale", () => {
  it("returns the declaration unchanged when the locale says nothing about it", () => {
    const resolved = resolveUnoPlaceForLocale(place(), "fr-001");
    expect(resolved?.address.city).toBe("Zürich");
    expect(resolved?.mode).toBe("local-international");
    expect(resolved?.addressInternational?.city).toBe("Zurich");
  });

  it("merges a per-locale override line by line without inventing a missing line", () => {
    const resolved = resolveUnoPlaceForLocale(
      place({ locales: { "de-002": { address: { city: "Zuerich" }, mode: "local" } } }),
      "de-002",
    );
    expect(resolved?.address.city).toBe("Zuerich");
    // The street and the postal code are inherited; nothing was transliterated and no country was guessed.
    expect(resolved?.address.street).toBe("Bahnhofstrasse 1");
    expect(resolved?.address.country).toBe("Schweiz");
    expect(resolved?.mode).toBe("local");
  });

  it("keeps locales isolated: an override for one locale never leaks into another", () => {
    const declared = place({ locales: { "de-002": { geo: { lat: 1, lng: 2 } } } });
    expect(resolveUnoPlaceForLocale(declared, "de-002")?.geo).toEqual({ lat: 1, lng: 2 });
    expect(resolveUnoPlaceForLocale(declared, "en-001")?.geo).toEqual({ lat: 47.3742, lng: 8.5387 });
  });

  it("lets an override remove the coordinate", () => {
    expect(resolveUnoPlaceForLocale(place({ locales: { "en-001": { geo: null } } }), "en-001")?.geo).toBeUndefined();
  });

  it("refuses an override that promises an international form the place cannot show", () => {
    const declared = readUnoPlaceDeclaration({
      id: "studio",
      exposure: "public",
      expose: ["publicLocation"],
      address: LOCAL,
      mode: "local",
      locales: { "en-001": { mode: "local-international" } },
    });
    expect(declared.ok).toBe(true);
    if (!declared.ok) return;
    expect(resolveUnoPlaceForLocale(declared.place, "en-001")).toBeNull();
    expect(projectUnoPublicPlace({ place: declared.place, locale: "en-001" })).toMatchObject({
      kind: "unavailable",
      cause: "place:mode-unresolved",
    });
  });
});

describe("projecting a place for publication", () => {
  it("publishes a public place that granted publicLocation", () => {
    const projection = projectUnoPublicPlace({ place: place(), locale: "en-001" });
    expect(projection.kind).toBe("available");
    if (projection.kind !== "available") return;
    expect(allowsUnoPlaceDirections(projection.place)).toBe(true);
  });

  it("publishes nothing for an internal place, whatever it granted elsewhere", () => {
    const internal = readUnoPlaceDeclaration({ id: "hq", exposure: "internal", address: LOCAL });
    expect(internal.ok).toBe(true);
    if (!internal.ok) return;
    expect(projectUnoPublicPlace({ place: internal.place, locale: "en-001" })).toEqual({
      kind: "absent",
      reason: "not-exposed",
    });
  });

  it("publishes nothing when the owner granted no publicLocation surface", () => {
    expect(projectUnoPublicPlace({ place: place({ expose: [] }), locale: "en-001" })).toEqual({
      kind: "absent",
      reason: "not-public-location",
    });
  });

  it("publishes the place but withholds directions when only publicLocation was granted", () => {
    const projection = projectUnoPublicPlace({ place: place({ expose: ["publicLocation"] }), locale: "en-001" });
    expect(projection.kind).toBe("available");
    if (projection.kind !== "available") return;
    expect(allowsUnoPlaceDirections(projection.place)).toBe(false);
  });

  it("selects a place by id and never by position", () => {
    const places = [place(), place({ id: "annex" })];
    expect(selectUnoPlace(places, "annex")?.id).toBe("annex");
    expect(selectUnoPlace(places, "nowhere")).toBeNull();
  });
});
