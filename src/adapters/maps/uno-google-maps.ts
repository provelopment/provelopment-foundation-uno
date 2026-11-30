/**
 * Foundation Uno — the Google Maps directions adapter (`F1`).
 *
 * WHAT THIS IS. One interchangeable provider of the directions port: a **keyless** deep link into Google Maps, built from the
 * coordinate a place publishes or, when it publishes none, from an encoded search query for its address.
 *
 * WHY KEYLESS. A directions deep link needs no API key, no account and no Google SDK: the destination is a URL a human clicks. Requiring
 * a credential to point at a map would make an optional capability depend on a secret, and would put a key in the path of every
 * visitor instead of in the operator's configuration. Nothing here is loaded, fetched or embedded — the link is inert until a
 * visitor follows it, and no script from Google ever runs on the Page.
 *
 * THE ADDRESS PREFERENCE. When the owner publishes a Latin/international representation *and* the resolved mode asks for it, the search
 * query is built from that representation, because it resolves more reliably across borders; otherwise the native address is used.
 * This is a preference inside one provider, not a translation: the platform never transliterates and never invents a line.
 *
 * WHAT IT REFUSES. A place the caller did not authorise for directions, a place with neither a coordinate nor an address, and any
 * composed destination the shared destination rule will not admit. A refusal is a named absence, so the renderer keeps its inert text.
 */
import { joinUnoAddressLines, readUnoExternalDestination } from "../../core/actions/uno-external-destination";
import { allowsUnoPlaceDirections, type UnoResolvedPlace } from "../../core/geo/uno-place-resolution";
import type { UnoDirectionsAction, UnoDirectionsProvider } from "../../core/ports/uno-directions-provider";

/** The provider name this adapter reports. It is never rendered. */
export const UNO_GOOGLE_MAPS_PROVIDER = "google-maps" as const;

/** The fixed origin every destination this adapter builds belongs to. */
const GOOGLE_MAPS_ORIGIN = "https://www.google.com";

/** A coordinate destination: the provider's documented `?q=lat,lng` form. */
export function unoGoogleMapsCoordinateHref(lat: number, lng: number): string {
  return `${GOOGLE_MAPS_ORIGIN}/maps?q=${lat},${lng}`;
}

/** A search destination: the provider's documented `search/?api=1&query=` form, with the query encoded exactly once. */
export function unoGoogleMapsSearchHref(query: string): string {
  return `${GOOGLE_MAPS_ORIGIN}/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** The lines of one address, in postal order, with absent lines omitted. */
function addressLines(address: UnoResolvedPlace["address"]): readonly (string | undefined)[] {
  return [address.street, address.city, address.region, address.postalCode, address.country];
}

/**
 * Create the Google Maps provider.
 *
 * The whole decision is here and nowhere else: coordinate first, then the preferred address form, then an encoded search query, then
 * nothing. Every branch builds a destination from facts the caller already authorised.
 */
export function createUnoGoogleMapsDirections(): UnoDirectionsProvider {
  return Object.freeze({
    name: UNO_GOOGLE_MAPS_PROVIDER,
    directionFor(place: UnoResolvedPlace): UnoDirectionsAction {
      // The surface grant is the owner's decision, and the caller's projection is the authority on it. A provider that skipped this
      // would be a second publication path.
      if (!allowsUnoPlaceDirections(place)) return { kind: "none", reason: "directions:not-permitted" };

      if (place.geo !== undefined) {
        const verdict = readUnoExternalDestination({ value: unoGoogleMapsCoordinateHref(place.geo.lat, place.geo.lng) });
        return verdict.ok
          ? { kind: "link", href: verdict.destination.href, provider: UNO_GOOGLE_MAPS_PROVIDER, basis: "coordinates", international: false }
          : { kind: "none", reason: "directions:destination-refused" };
      }

      // Prefer the international form when the owner supplied one and the resolved mode asks for it.
      const preferInternational = place.mode === "local-international" && place.addressInternational !== undefined;
      const query = joinUnoAddressLines(addressLines(preferInternational ? place.addressInternational! : place.address));
      if (query.length === 0) return { kind: "none", reason: "directions:no-destination" };
      const verdict = readUnoExternalDestination({ value: unoGoogleMapsSearchHref(query) });
      return verdict.ok
        ? {
            kind: "link",
            href: verdict.destination.href,
            provider: UNO_GOOGLE_MAPS_PROVIDER,
            basis: "address",
            international: preferInternational,
          }
        : { kind: "none", reason: "directions:destination-refused" };
    },
  });
}
