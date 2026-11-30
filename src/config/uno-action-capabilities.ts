/**
 * Foundation Uno — read the Site's action and place configuration (`F1`).
 *
 * WHAT THIS IS. The composition-root reader for `deployment/actions.config.json`: one bounded file read, one pure validation, and the
 * per-Site capability *providers* constructed for the Site currently being served.
 *
 * WHY THE ADAPTERS ARE BUILT HERE. `application` may not import an adapter and `core` may not know one exists, so this is the only layer
 * that may turn "the Site declared `google`" into "here is the directions provider". The application receives ports; it never learns
 * which provider answered.
 *
 * WHY AN ABSENT FILE IS NOT AN ERROR. A project that has never configured maps or booking must serve exactly as it did before: no
 * directions, no booking, no diagnostic. Only a **present and malformed** file refuses, and even then the Site still serves — with the
 * capability reported as invalid rather than quietly off.
 */
import {
  readUnoActionsConfig,
  selectUnoActionSite,
  type UnoActionSiteConfig,
  type UnoActionsRefusal,
} from "../core/actions/uno-action-config";
import { readUnoExternalDestination } from "../core/actions/uno-external-destination";
import { readUnoActionsDeclaration } from "../adapters/actions/uno-actions-declaration";
import type { UnoBookingProvider } from "../core/ports/uno-booking-provider";
import type { UnoDirectionsProvider } from "../core/ports/uno-directions-provider";
import { createUnoExternalBooking, UNO_EXTERNAL_BOOKING_PROVIDER } from "../adapters/booking/uno-external-booking";
import { createUnoNoBooking } from "../adapters/booking/uno-none-booking";
import { createUnoGoogleMapsDirections } from "../adapters/maps/uno-google-maps";
import { createUnoNoMapsDirections } from "../adapters/maps/uno-none-maps";

/** The file the reader looks for, relative to the deployment directory. */
export const UNO_ACTIONS_CONFIG_FILE = "actions.config.json";

/** The state of one capability for one Site. The three states are exclusive and never collapsed. */
export type UnoCapabilityState =
  | { readonly kind: "disabled" }
  | { readonly kind: "configured"; readonly provider: string }
  | { readonly kind: "invalid"; readonly reason: string };

/** Everything the serving path needs about one Site's actions and places. */
export interface UnoActionFacts {
  /** The validated Site block, or `null` when the file says nothing about this Site. */
  readonly site: UnoActionSiteConfig | null;
  readonly maps: UnoCapabilityState;
  /** The provider to ask about directions. Always constructed: disabled and invalid both answer nothing. */
  readonly directions: UnoDirectionsProvider;
  readonly booking: UnoCapabilityState;
  readonly bookingProvider: UnoBookingProvider;
  /** Why the whole file was refused, when it was. Named so the report can say it. */
  readonly fileRefusal: UnoActionsRefusal | null;
}

/**
 * Read the action facts of one Site.
 *
 * Every path ends in usable `UnoActionFacts`: a missing file, a refused file, a disabled block and an invalid block all produce the
 * disabled providers, because none of them may render an action. What differs is the *state*, which is what tells the operator whether
 * they turned something off or broke it.
 */
export function readUnoActionFacts(input: { readonly facetId: string; readonly siteId: string }): UnoActionFacts {
  const disabled: UnoActionFacts = Object.freeze({
    site: null,
    maps: Object.freeze({ kind: "disabled" as const }),
    directions: createUnoNoMapsDirections(),
    booking: Object.freeze({ kind: "disabled" as const }),
    bookingProvider: createUnoNoBooking(),
    fileRefusal: null,
  });

  const declaration = readUnoActionsDeclaration(process.cwd());
  if (declaration.status === "absent") return disabled;
  if (declaration.status === "refused") {
    return Object.freeze({ ...disabled, fileRefusal: "actions:not-object" as const });
  }
  const validated = readUnoActionsConfig(declaration.value);
  if (!validated.ok) return Object.freeze({ ...disabled, fileRefusal: validated.reason });
  const site = selectUnoActionSite(validated.config, input);
  if (site === null) return disabled;

  // `maps`: a known provider is constructed; a disabled block keeps the absent provider.
  const maps: UnoCapabilityState =
    site.maps.kind === "disabled"
      ? Object.freeze({ kind: "disabled" as const })
      : Object.freeze({ kind: "configured" as const, provider: site.maps.provider });
  const directions = site.maps.kind === "configured" ? createUnoGoogleMapsDirections() : createUnoNoMapsDirections();

  // `booking`: an inadmissible destination is *invalid*, never disabled — the operator configured something and it was refused.
  let booking: UnoCapabilityState = Object.freeze({ kind: "disabled" as const });
  let bookingProvider: UnoBookingProvider = createUnoNoBooking();
  if (site.booking.kind === "configured") {
    const verdict = readUnoExternalDestination({ value: site.booking.url });
    if (verdict.ok) {
      booking = Object.freeze({ kind: "configured" as const, provider: UNO_EXTERNAL_BOOKING_PROVIDER });
      bookingProvider = createUnoExternalBooking(site.booking.url);
    } else {
      booking = Object.freeze({ kind: "invalid" as const, reason: verdict.reason });
      bookingProvider = createUnoNoBooking();
    }
  }

  return Object.freeze({ site, maps, directions, booking, bookingProvider, fileRefusal: null });
}

