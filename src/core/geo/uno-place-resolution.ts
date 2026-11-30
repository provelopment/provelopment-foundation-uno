/**
 * Foundation Uno — resolve one authored place for a locale, and decide whether it may be published (`F1`).
 *
 * WHAT THIS IS. Two pure steps between the authored declaration and any consumer. `resolveUnoPlaceForLocale` produces the
 * representation a visitor in one locale would read; `projectUnoPublicPlace` answers whether that representation may leave the
 * server at all.
 *
 * WHY THE LOCALE STEP IS EXPLICIT. A locale is a *presentation context*, never a country. Nothing here maps `de-CH` to Switzerland
 * or `ja` to Japan: an override is looked up by the exact key the Site serves, and a place with no override is returned unchanged.
 * That is why a per-locale address is the owner's decision and not a derivation — the platform never transliterates, never guesses a
 * country from a language and never fills a missing line from another locale.
 *
 * WHY THE PROJECTION IS SEPARATE. Exposure and publication are decisions about the *outside world*; resolution is a decision about
 * *which form of the address* to use. Keeping them apart means a Page can render with an internal place in hand and still publish
 * nothing, and the refusal reason names exactly which decision was missing.
 *
 * WHAT IT IS NOT. No I/O, no environment, no clock, no URL. It does not know that directions or booking exist; an adapter asks for
 * the resolved place and applies its own surface rule.
 */
import {
  UNO_PLACE_LIMITS,
  type UnoAddressMode,
  type UnoGeoCoordinates,
  type UnoPlaceDeclaration,
  type UnoPlaceLocaleOverride,
  type UnoPlaceRefusal,
  type UnoPlaceSurface,
  type UnoPostalAddress,
} from "./uno-place";

/** One place, resolved for a locale: the representation a visitor in that locale would read. */
export interface UnoResolvedPlace {
  readonly id: string;
  readonly address: UnoPostalAddress;
  /** Present only when the owner supplied one and the resolved mode asks for it. */
  readonly addressInternational?: UnoPostalAddress;
  readonly mode: UnoAddressMode;
  readonly geo?: UnoGeoCoordinates;
  /** The surfaces this place was granted, unchanged: projection decides what may use them. */
  readonly surfaces: readonly UnoPlaceSurface[];
}

/** Merge a partial address over a base: unspecified lines are inherited, never invented. */
function mergeAddress(base: UnoPostalAddress, patch: Partial<UnoPostalAddress>): UnoPostalAddress {
  return Object.freeze({
    street: patch.street ?? base.street,
    city: patch.city ?? base.city,
    ...((patch.region ?? base.region) === undefined ? {} : { region: patch.region ?? base.region }),
    ...((patch.postalCode ?? base.postalCode) === undefined ? {} : { postalCode: patch.postalCode ?? base.postalCode }),
    ...((patch.country ?? base.country) === undefined ? {} : { country: patch.country ?? base.country }),
  });
}

/** The override that applies to one locale, or `undefined` when this place states nothing about it. */
function overrideFor(place: UnoPlaceDeclaration, locale: string): UnoPlaceLocaleOverride | undefined {
  if (place.locales === undefined) return undefined;
  return Object.prototype.hasOwnProperty.call(place.locales, locale) ? place.locales[locale] : undefined;
}


/**
 * Resolve one place for one locale.
 *
 * `null` means the resolution cannot be honoured — the only way that happens today is an override that switches the mode to
 * `local-international` on a place with no international address, which would otherwise promise a second form and silently show
 * one. A malformed declaration never reaches here.
 */
export function resolveUnoPlaceForLocale(place: UnoPlaceDeclaration, locale: string): UnoResolvedPlace | null {
  const override = overrideFor(place, locale);
  const address = override?.address === undefined ? place.address : mergeAddress(place.address, override.address);
  let addressInternational =
    override?.addressInternational === undefined
      ? place.addressInternational
      : mergeAddress(place.addressInternational ?? { street: "", city: "" }, override.addressInternational);
  // Merging onto an empty base can only fill the required lines; a patch that leaves one blank is not an address.
  if (addressInternational !== undefined && (addressInternational.street === "" || addressInternational.city === "")) {
    addressInternational = undefined;
  }
  const mode: UnoAddressMode = override?.mode ?? place.mode;
  if (mode === "local-international" && addressInternational === undefined) return null;
  const geo = override?.geo === null ? undefined : (override?.geo ?? place.geo);
  return Object.freeze({
    id: place.id,
    address,
    ...(addressInternational === undefined ? {} : { addressInternational }),
    mode,
    ...(geo === undefined ? {} : { geo }),
    surfaces: place.expose,
  });
}

/** Why a place is not published. Each literal is one decision a caller can act on. */
export type UnoPlaceAbsenceReason = "not-declared" | "not-exposed" | "not-public-location";

/** The closed projection result. */
export type UnoPublicPlaceProjection =
  | { readonly kind: "available"; readonly place: UnoResolvedPlace }
  | { readonly kind: "absent"; readonly reason: UnoPlaceAbsenceReason }
  | {
      readonly kind: "unavailable";
      readonly reason: "resolution-refused";
      readonly cause: UnoPlaceRefusal | "place:mode-unresolved";
    };

/**
 * Decide whether one place of one Site may be published for one locale.
 *
 * The declaration reached this function through the Site it belongs to, so scope is structural: there is no Site id to compare,
 * because a caller can only hold the places of the Site it is serving. What is decided here are the three things a declaration can
 * get wrong on its own — no public exposure, no `publicLocation` grant, or a locale resolution that cannot be honoured.
 */
export function projectUnoPublicPlace(input: {
  readonly place: UnoPlaceDeclaration;
  readonly locale: string;
}): UnoPublicPlaceProjection {
  if (input.place.exposure !== "public") return { kind: "absent", reason: "not-exposed" };
  if (!input.place.expose.includes("publicLocation")) return { kind: "absent", reason: "not-public-location" };
  const resolved = resolveUnoPlaceForLocale(input.place, input.locale);
  if (resolved === null) {
    return { kind: "unavailable", reason: "resolution-refused", cause: "place:mode-unresolved" };
  }
  return { kind: "available", place: resolved };
}

/** True when the projection authorised a directions action for this place. */
export function allowsUnoPlaceDirections(place: UnoResolvedPlace): boolean {
  return place.surfaces.includes("directions");
}

/** The place with the given id among a Site's places, or `null`. Bounded: never scans more than the contract's limit. */
export function selectUnoPlace(places: readonly UnoPlaceDeclaration[], id: string): UnoPlaceDeclaration | null {
  return places.slice(0, UNO_PLACE_LIMITS.places).find((place) => place.id === id) ?? null;
}
