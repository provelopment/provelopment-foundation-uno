/**
 * Foundation Uno — the action and place configuration (`F1`).
 *
 * WHAT THIS IS. The closed contract for `deployment/actions.config.json`: which Site offers directions, which Site offers external
 * booking and to which destination, and which places each Site may publish. Validated once, purely, and never read at request time.
 *
 * WHY A THREE-WAY ANSWER PER CAPABILITY. `disabled`, `configured` and `invalid` are three different facts and an operator needs to
 * tell them apart:
 *
 * - **disabled** — the deliberate off state. `provider: "none"`, or no block at all. The Page serves normally, the action is inert.
 * - **configured** — a provider this build implements, with whatever it requires. The action may appear.
 * - **invalid** — a declared provider this build does not implement, a missing required value, or a malformed place. **Not** the
 *   same as disabled: it is a mistake to fix, and reporting it as "off" would hide a broken deployment. Nothing transmits and nothing
 *   renders from an invalid capability, which is why an invalid block never degrades to `disabled`.
 *
 * WHY PLACES LIVE HERE. A place is where a Site is, and its exposure is a Site decision. Keeping places in the same file as the two
 * capabilities that consume them means a place and the action that navigates to it are validated together, and it keeps the
 * presentation contract (`site.config.json`) free of geodata it would otherwise have to restate.
 *
 * WHAT IT IS NOT. No I/O, no environment, no URL construction, no locale resolution and no provider behaviour. It validates shapes,
 * states which provider is selected, and nothing else.
 */
import { readUnoPlaceDeclaration, UNO_PLACE_LIMITS, type UnoPlaceDeclaration, type UnoPlaceRefusal } from "../geo/uno-place";
import type { UnoDestinationRefusal } from "./uno-external-destination";

/** The one accepted version. A different version refuses rather than being read optimistically. */
export const UNO_ACTIONS_CONFIG_VERSION = 1;

/** The declared bounds. */
/**
 * The declared bounds.
 *
 * There is deliberately **no Site count**: a product may publish as many Sites as its manifest declares, and a numbered ceiling
 * on them would be a product decision dressed as a security bound. What bounds this file is work, and work is bounded by bytes —
 * the declaration is read once under a 64 KiB cap, so every loop below is proportional to a bounded input. A destination and a
 * place list are bounded per Site because they bound one Site's own cost.
 */
export const UNO_ACTIONS_LIMITS = Object.freeze({ urlLength: 2048 });

/** The providers this build implements. A value outside these lists is invalid, never silently disabled. */
export const UNO_MAPS_PROVIDERS = Object.freeze(["google"] as const);
export const UNO_BOOKING_PROVIDERS = Object.freeze(["external-url"] as const);

/** The closed refusal vocabulary. */
export type UnoActionsRefusal =
  | "actions:not-object"
  | "actions:unknown-field"
  | "actions:version"
  | "actions:site-invalid"
  | "actions:duplicate-site"
  | "actions:maps-invalid"
  | "actions:booking-invalid"
  | "actions:booking-url-required"
  | "actions:too-many-places"
  | "actions:duplicate-place"
  | "actions:place-invalid";

/** One Site's validated action configuration. */
export interface UnoActionSiteConfig {
  readonly facetId: string;
  readonly siteId: string;
  readonly maps: { readonly kind: "disabled" } | { readonly kind: "configured"; readonly provider: "google" };
  readonly booking:
    | { readonly kind: "disabled" }
    | { readonly kind: "configured"; readonly url: string }
    | { readonly kind: "invalid"; readonly reason: UnoDestinationRefusal };
  readonly places: readonly UnoPlaceDeclaration[];
  /** Places this Site declared that the place contract refused, with the closed reason for each. */
  readonly refusedPlaces: readonly { readonly index: number; readonly reason: UnoPlaceRefusal }[];
}

/** The validated file. */
export interface UnoActionsConfig {
  readonly sites: readonly UnoActionSiteConfig[];
}

/** The result: a validated file, or the one reason it cannot be read. */
export type UnoActionsConfigResult =
  | { readonly ok: true; readonly config: UnoActionsConfig }
  | { readonly ok: false; readonly reason: UnoActionsRefusal };

/** True when the value is a plain record. */
function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/** Read the `{facetId, siteId}` pair every block is keyed by, in the ids the manifest already uses. */
function readSiteKey(value: unknown): { readonly facetId: string; readonly siteId: string } | null {
  if (!isPlainRecord(value)) return null;
  const keys = Object.keys(value);
  if (keys.length !== 2 || !keys.includes("facetId") || !keys.includes("siteId")) return null;
  const facetId = value["facetId"];
  const siteId = value["siteId"];
  if (typeof facetId !== "string" || facetId.length === 0 || facetId.length > 64) return null;
  if (typeof siteId !== "string" || siteId.length === 0 || siteId.length > 64) return null;
  return Object.freeze({ facetId, siteId });
}

/**
 * Read one Site entry.
 *
 * Both capability blocks are optional: an absent block is the deliberate off state, exactly as `provider: "none"` is. A place that
 * the place contract refuses is recorded as a refusal rather than dropped: the owner has to fix it, and the report says which
 * declaration and why.
 */
function readSiteEntry(
  value: unknown,
): { readonly ok: true; readonly site: UnoActionSiteConfig } | { readonly ok: false; readonly reason: UnoActionsRefusal } {
  if (!isPlainRecord(value)) return { ok: false, reason: "actions:site-invalid" };
  for (const key of Object.keys(value)) {
    if (key !== "site" && key !== "maps" && key !== "booking" && key !== "places") {
      return { ok: false, reason: "actions:unknown-field" };
    }
  }
  const key = readSiteKey(value["site"]);
  if (key === null) return { ok: false, reason: "actions:site-invalid" };

  // `maps`: absent or `none` is disabled; a known provider is configured; anything else is invalid.
  let maps: UnoActionSiteConfig["maps"] = { kind: "disabled" };
  if (value["maps"] !== undefined) {
    const block = value["maps"];
    if (!isPlainRecord(block)) return { ok: false, reason: "actions:maps-invalid" };
    for (const field of Object.keys(block)) {
      if (field !== "provider") return { ok: false, reason: "actions:maps-invalid" };
    }
    const provider = block["provider"];
    if (provider === "none") maps = { kind: "disabled" };
    else if (provider === "google") maps = { kind: "configured", provider: "google" };
    else return { ok: false, reason: "actions:maps-invalid" };
  }

  // `booking`: absent or `none` is disabled; `external-url` requires a destination string. The destination's own rule decides
  // whether that string is admissible, so it is carried here unchanged.
  let booking: UnoActionSiteConfig["booking"] = { kind: "disabled" };
  if (value["booking"] !== undefined) {
    const block = value["booking"];
    if (!isPlainRecord(block)) return { ok: false, reason: "actions:booking-invalid" };
    for (const field of Object.keys(block)) {
      if (field !== "provider" && field !== "url") return { ok: false, reason: "actions:booking-invalid" };
    }
    const provider = block["provider"];
    if (provider === "none") {
      // A `none` provider with a url is a contradiction: the operator kept a destination for a capability they disabled.
      if (block["url"] !== undefined) return { ok: false, reason: "actions:booking-invalid" };
      booking = { kind: "disabled" };
    } else if (provider === "external-url") {
      const url = block["url"];
      if (typeof url !== "string" || url.trim().length === 0) return { ok: false, reason: "actions:booking-url-required" };
      // Refused, never truncated: a destination cut at an arbitrary byte is a different destination, and publishing it would point a
      // visitor somewhere the operator never wrote.
      const trimmed = url.trim();
      if (trimmed.length > UNO_ACTIONS_LIMITS.urlLength) return { ok: false, reason: "actions:booking-invalid" };
      booking = { kind: "configured", url: trimmed };
    } else {
      return { ok: false, reason: "actions:booking-invalid" };
    }
  }

  const places: UnoPlaceDeclaration[] = [];
  const refusedPlaces: { index: number; reason: UnoPlaceRefusal }[] = [];
  if (value["places"] !== undefined) {
    const raw = value["places"];
    if (!Array.isArray(raw) || raw.length > UNO_PLACE_LIMITS.places) return { ok: false, reason: "actions:too-many-places" };
    for (const [index, entry] of raw.entries()) {
      const read = readUnoPlaceDeclaration(entry);
      if (!read.ok) {
        refusedPlaces.push({ index, reason: read.reason });
        continue;
      }
      if (places.some((place) => place.id === read.place.id)) return { ok: false, reason: "actions:duplicate-place" };
      places.push(read.place);
    }
  }

  return {
    ok: true,
    site: Object.freeze({
      facetId: key.facetId,
      siteId: key.siteId,
      maps,
      booking,
      places: Object.freeze(places),
      refusedPlaces: Object.freeze(refusedPlaces),
    }),
  };
}

/** Read the whole file: one closed reason, or the validated configuration. */
export function readUnoActionsConfig(value: unknown): UnoActionsConfigResult {
  if (!isPlainRecord(value)) return { ok: false, reason: "actions:not-object" };
  for (const key of Object.keys(value)) {
    if (key !== "version" && key !== "sites") return { ok: false, reason: "actions:unknown-field" };
  }
  if (value["version"] !== UNO_ACTIONS_CONFIG_VERSION) return { ok: false, reason: "actions:version" };
  const rawSites = value["sites"];
  // No product-level Site ceiling: the file itself is size-capped when it is read, which is the resource bound that matters.
  if (!Array.isArray(rawSites)) return { ok: false, reason: "actions:not-object" };
  const sites: UnoActionSiteConfig[] = [];
  for (const entry of rawSites) {
    const read = readSiteEntry(entry);
    if (!read.ok) return { ok: false, reason: read.reason };
    if (sites.some((site) => site.facetId === read.site.facetId && site.siteId === read.site.siteId)) {
      return { ok: false, reason: "actions:duplicate-site" };
    }
    sites.push(read.site);
  }
  return { ok: true, config: Object.freeze({ sites: Object.freeze(sites) }) };
}

/** The configuration of one Site, or `null` when the file says nothing about it. */
export function selectUnoActionSite(
  config: UnoActionsConfig,
  input: { readonly facetId: string; readonly siteId: string },
): UnoActionSiteConfig | null {
  return config.sites.find((site) => site.facetId === input.facetId && site.siteId === input.siteId) ?? null;
}
