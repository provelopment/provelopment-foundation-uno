/**
 * Foundation Uno — the authored public *place* declaration (`F1`).
 *
 * WHAT THIS IS. The closed, framework-free contract for one physical place a Site may publish: a postal address, an optional
 * Latin/international representation of the same address, optional coordinates, an exposure decision and the surface grants that
 * decision authorises. It is validated here and nowhere else, so every later stage receives a value that already satisfies one
 * contract.
 *
 * WHY IT IS A SEPARATE FACT FROM A CONTACT CHANNEL. A mailbox and a telephone number belong to the governed fact architecture
 * because they identify *who* can be reached; a place identifies *where* something is, and its correctness rules are different —
 * a postal code has a shape per country, an address has a native and an international form, and a coordinate has a range rather
 * than a syntax. Folding it into `UnoFactKind` would have meant a third kind without its own researched contract, which that
 * module's own comment forbids.
 *
 * WHAT IT REFUSES. A place with no address, an address line that is empty or carries a control character, a coordinate outside the
 * real globe, an exposure value this build does not implement, a surface grant that is not a known surface, a per-locale override
 * that changes nothing, and a presentation mode that promises an international form the owner never supplied. Every refusal is one
 * closed reason and never echoes an authored value.
 *
 * WHAT IT IS NOT. It does not resolve a locale, decide publication, authorize a surface, build a URL or know that maps exist.
 * `resolveUnoPlaceForLocale` and `projectUnoPublicPlace` do the first two, and the adapters do the last.
 */

/** The declared bounds. Each refuses rather than truncating. */
export const UNO_PLACE_LIMITS = Object.freeze({
  places: 8,
  lineLength: 96,
  idLength: 64,
  localeKeys: 16,
  surfaces: 4,
});

/** The closed address fields, in the order a postal address is written. */
export const UNO_POSTAL_FIELDS = Object.freeze(["street", "city", "region", "postalCode", "country"] as const);

/** One postal address line name. */
export type UnoPostalField = (typeof UNO_POSTAL_FIELDS)[number];

/** A validated postal address. `street` and `city` are required; the rest are absent when the owner did not know them. */
export interface UnoPostalAddress {
  readonly street: string;
  readonly city: string;
  readonly region?: string;
  readonly postalCode?: string;
  readonly country?: string;
}

/** A validated coordinate: a real point on the globe, to five decimals, and nothing else. */
export interface UnoGeoCoordinates {
  readonly lat: number;
  readonly lng: number;
}

/** The exposure of a place fact. Publication is a separate, explicit decision. */
export type UnoPlaceExposure = "public" | "internal";

/**
 * The surfaces a public place may be granted to.
 *
 * `publicLocation` shows the place at all; `directions` permits a directions action; `structuredData` allows the address to appear in
 * the machine-readable graph. They are separate so an owner can publish
 * where they are without offering to navigate anyone there, and a grant naming `directions` without `publicLocation` is refused as
 * a contradiction rather than quietly upgraded.
 */
export const UNO_PLACE_SURFACES = Object.freeze(["publicLocation", "directions", "structuredData"] as const);
export type UnoPlaceSurface = (typeof UNO_PLACE_SURFACES)[number];

/** How an address is written for a visitor. `local-international` requires the international form to exist. */

/** A per-locale partial override. Absent fields are inherited; nothing is inferred from a locale name. */
export interface UnoPlaceLocaleOverride {
  readonly address?: Partial<UnoPostalAddress>;
  readonly addressInternational?: Partial<UnoPostalAddress>;
  readonly mode?: UnoAddressMode;
  readonly geo?: UnoGeoCoordinates | null;
}

/** One validated place declaration. */
export interface UnoPlaceDeclaration {
  readonly id: string;
  readonly exposure: UnoPlaceExposure;
  readonly expose: readonly UnoPlaceSurface[];
  readonly address: UnoPostalAddress;
  readonly addressInternational?: UnoPostalAddress;
  readonly mode: UnoAddressMode;
  readonly geo?: UnoGeoCoordinates;
  readonly locales?: Readonly<Record<string, UnoPlaceLocaleOverride>>;
}

/** The closed refusal vocabulary of this contract. */
export type UnoPlaceRefusal =
  | "place:not-object"
  | "place:unknown-field"
  | "place:invalid-id"
  | "place:invalid-exposure"
  | "place:invalid-surface"
  | "place:surface-without-exposure"
  | "place:invalid-address"
  | "place:invalid-international"
  | "place:invalid-mode"
  | "place:international-required"
  | "place:invalid-geo"
  | "place:invalid-locales"
  | "place:too-many";

/** True when the value is a plain record: no array, no null, no exotic prototype. */
function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/** One bounded, control-character-free line. `null` refuses, `undefined` means the field was absent. */
function readLine(value: unknown, required: boolean): string | null | undefined {
  if (value === undefined) return required ? null : undefined;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length === 0) return required ? null : undefined;
  if (trimmed.length > UNO_PLACE_LIMITS.lineLength) return null;
  // No control character, no line break and no bidi override: an address is text, not a way to bend the line it is printed on.
  if (/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(trimmed)) return null;
  return trimmed;
}

/**
 * Read one address, or `null` when a field is present and not a valid line.
 *
 * `complete` distinguishes the two things this function reads. A declaration must state a whole address, because there is nothing to
 * inherit from; a per-locale *override* may state only the lines it changes, and the merge supplies the rest. Requiring a full address
 * in an override would make a one-line localisation impossible, and filling the gaps here would invent data — so the override reader
 * asks for a partial address and the merge does the inheriting.
 */
function readAddress(value: unknown, complete: boolean): UnoPostalAddress | null | undefined {
  if (value === undefined) return complete ? null : undefined;
  if (!isPlainRecord(value)) return null;
  for (const key of Object.keys(value)) {
    if (!(UNO_POSTAL_FIELDS as readonly string[]).includes(key)) return null;
  }
  const street = readLine(value["street"], complete);
  const city = readLine(value["city"], complete);
  const region = readLine(value["region"], false);
  const postalCode = readLine(value["postalCode"], false);
  const country = readLine(value["country"], false);
  if (street === null || city === null || region === null || postalCode === null || country === null) return null;
  if (complete && (typeof street !== "string" || typeof city !== "string")) return null;
  if (street === undefined && city === undefined && region === undefined && postalCode === undefined && country === undefined) {
    return null;
  }
  return Object.freeze({
    ...(street === undefined ? {} : { street }),
    ...(city === undefined ? {} : { city }),
    ...(region === undefined ? {} : { region }),
    ...(postalCode === undefined ? {} : { postalCode }),
    ...(country === undefined ? {} : { country }),
  }) as UnoPostalAddress;
}

/** Read one coordinate, or `null` when it is not a real point on the globe. */
export function readUnoGeoCoordinates(value: unknown): UnoGeoCoordinates | null {
  if (!isPlainRecord(value)) return null;
  for (const key of Object.keys(value)) {
    if (key !== "lat" && key !== "lng") return null;
  }
  const lat = value["lat"];
  const lng = value["lng"];
  if (typeof lat !== "number" || !Number.isFinite(lat) || lat < -90 || lat > 90) return null;
  if (typeof lng !== "number" || !Number.isFinite(lng) || lng < -180 || lng > 180) return null;
  // Five decimals is about one metre: more precision than that is not a location, it is a fingerprint.
  const round = (n: number): number => Math.round(n * 100000) / 100000;
  return Object.freeze({ lat: round(lat), lng: round(lng) });
}

export type UnoAddressMode = "local" | "local-international";


/** Read the surface grants: known surfaces only, no duplicates, bounded. */
function readSurfaces(value: unknown): readonly UnoPlaceSurface[] | null {
  if (value === undefined) return Object.freeze([]);
  if (!Array.isArray(value) || value.length > UNO_PLACE_LIMITS.surfaces) return null;
  const surfaces: UnoPlaceSurface[] = [];
  for (const entry of value) {
    if (typeof entry !== "string" || !(UNO_PLACE_SURFACES as readonly string[]).includes(entry)) return null;
    if ((surfaces as string[]).includes(entry)) return null;
    surfaces.push(entry as UnoPlaceSurface);
  }
  return Object.freeze(surfaces);
}

/** Read one per-locale override. An override that changes nothing is refused: it would read as a decision that is not one. */
function readLocaleOverride(value: unknown): UnoPlaceLocaleOverride | null {
  if (!isPlainRecord(value)) return null;
  for (const key of Object.keys(value)) {
    if (key !== "address" && key !== "addressInternational" && key !== "mode" && key !== "geo") return null;
  }
  const address = readAddress(value["address"], false);
  const addressInternational = readAddress(value["addressInternational"], false);
  if (address === null || addressInternational === null) return null;
  const mode = value["mode"];
  if (mode !== undefined && mode !== "local" && mode !== "local-international") return null;
  let geo: UnoGeoCoordinates | null | undefined;
  if (value["geo"] === null) geo = null;
  else if (value["geo"] !== undefined) {
    const read = readUnoGeoCoordinates(value["geo"]);
    if (read === null) return null;
    geo = read;
  }
  if (address === undefined && addressInternational === undefined && mode === undefined && geo === undefined) return null;
  return Object.freeze({
    ...(address === undefined ? {} : { address }),
    ...(addressInternational === undefined ? {} : { addressInternational }),
    ...(mode === undefined ? {} : { mode }),
    ...(geo === undefined ? {} : { geo }),
  });
}

/** Read one place declaration. Total: every failure is one closed reason. */
export function readUnoPlaceDeclaration(
  value: unknown,
): { readonly ok: true; readonly place: UnoPlaceDeclaration } | { readonly ok: false; readonly reason: UnoPlaceRefusal } {
  if (!isPlainRecord(value)) return { ok: false, reason: "place:not-object" };
  const allowed = ["id", "exposure", "expose", "address", "addressInternational", "mode", "geo", "locales"];
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) return { ok: false, reason: "place:unknown-field" };
  }
  const id = readLine(value["id"], true);
  if (typeof id !== "string" || id.length > UNO_PLACE_LIMITS.idLength) return { ok: false, reason: "place:invalid-id" };
  const exposure = value["exposure"];
  if (exposure !== "public" && exposure !== "internal") return { ok: false, reason: "place:invalid-exposure" };
  const expose = readSurfaces(value["expose"]);
  if (expose === null) return { ok: false, reason: "place:invalid-surface" };
  // A surface grant on an internal fact would describe how a fact that must never be published would be published.
  if (exposure === "internal" && expose.length > 0) return { ok: false, reason: "place:surface-without-exposure" };
  const address = readAddress(value["address"], true);
  if (address === null || address === undefined) return { ok: false, reason: "place:invalid-address" };
  // A declaration states a whole address in both forms; only a per-locale override may state part of one. The field itself stays
  // optional, so "absent" and "present but incomplete" remain two different answers.
  const addressInternational = value["addressInternational"] === undefined
    ? undefined
    : readAddress(value["addressInternational"], true);
  if (addressInternational === null) return { ok: false, reason: "place:invalid-international" };
  const mode = value["mode"];
  if (mode !== undefined && mode !== "local" && mode !== "local-international") {
    return { ok: false, reason: "place:invalid-mode" };
  }
  // An owner who asks for both forms must have supplied the second one; showing only the local form would hide the mistake.
  const declaredMode: UnoAddressMode = mode === "local-international" ? "local-international" : "local";
  if (declaredMode === "local-international" && addressInternational === undefined) {
    return { ok: false, reason: "place:international-required" };
  }
  let geo: UnoGeoCoordinates | undefined;
  if (value["geo"] !== undefined) {
    const read = readUnoGeoCoordinates(value["geo"]);
    if (read === null) return { ok: false, reason: "place:invalid-geo" };
    geo = read;
  }
  let locales: Readonly<Record<string, UnoPlaceLocaleOverride>> | undefined;
  if (value["locales"] !== undefined) {
    const raw = value["locales"];
    if (!isPlainRecord(raw)) return { ok: false, reason: "place:invalid-locales" };
    const keys = Object.keys(raw);
    if (keys.length > UNO_PLACE_LIMITS.localeKeys) return { ok: false, reason: "place:invalid-locales" };
    const overrides: Record<string, UnoPlaceLocaleOverride> = Object.create(null);
    for (const key of keys) {
      const override = readLocaleOverride(raw[key]);
      if (override === null) return { ok: false, reason: "place:invalid-locales" };
      overrides[key] = override;
    }
    locales = Object.freeze(overrides);
  }
  return {
    ok: true,
    place: Object.freeze({
      id,
      exposure,
      expose,
      address,
      ...(addressInternational === undefined ? {} : { addressInternational }),
      mode: declaredMode,
      ...(geo === undefined ? {} : { geo }),
      ...(locales === undefined ? {} : { locales }),
    }),
  };
}
