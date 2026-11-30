/**
 * Foundation Uno — resolve the actions one served Page may offer (`F1`).
 *
 * WHAT THIS IS. The pure seam between an authorised place and the two provider ports: it decides *whether* a Page may offer
 * directions or booking at all, asks the port only when the answer is yes, and reports a closed reason when it is no.
 *
 * WHY IT IS IN `application`. It is policy without infrastructure: it takes already-resolved facts (the Site's declaration block, the
 * served locale, the ports the composition root constructed) and produces one decision. It imports no adapter, reads no file and
 * performs no I/O — which is what lets it be exercised without a provider, a network or a clock.
 *
 * THE ORDER OF THE QUESTIONS. A place must exist and be published before a provider is asked anything; a provider must be able to carry
 * the fact before a Page may show it. Asking the provider first and filtering afterwards would let an adapter's answer describe a place
 * the owner never exposed.
 *
 * WHAT IT IS NOT. It does not render, does not know a link exists, does not resolve a locale's *representation* (the place projection did
 * that) and never assembles a destination itself.
 */
import {
  projectUnoPublicPlace,
  type UnoPlaceAbsenceReason,
  type UnoPublicPlaceProjection,
} from "../core/geo/uno-place-resolution";
import type { UnoBookingAction, UnoBookingProvider } from "../core/ports/uno-booking-provider";
import type { UnoDirectionsAction, UnoDirectionsProvider } from "../core/ports/uno-directions-provider";
import type { UnoActionSiteConfig } from "../core/actions/uno-action-config";

/** Which place a Page's action refers to. `null` means the Site declares none, which is not an error. */
export type UnoActionPlaceSelection = string | null;

/** One resolved action: the destination a Page may point at, or a named reason it may not. */
export type UnoResolvedAction =
  | { readonly kind: "link"; readonly href: string; readonly provider: string; readonly basis?: "coordinates" | "address" }
  | { readonly kind: "none"; readonly reason: string };

/** The two actions, resolved once per served Page. */
export interface UnoResolvedActions {
  readonly directions: UnoResolvedAction;
  readonly booking: UnoResolvedAction;
  /** True when the Site published a place for this locale. Reported so a Page can render its address if it chooses to. */
  readonly placePublished: boolean;
}

/** Normalise a provider's absence into the one shape the renderer handles. */
function absent(reason: string): UnoResolvedAction {
  return Object.freeze({ kind: "none" as const, reason });
}

/**
 * The one literal naming why a place could not be offered.
 *
 * `projectUnoPublicPlace` already distinguishes exposure from a missing grant from a resolution that cannot be honoured; this collapses
 * that closed set into the single string a decision carries, so no consumer has to re-derive which stage refused.
 */
function placeRefusal(projection: UnoPublicPlaceProjection): string | null {
  if (projection.kind === "available") return null;
  if (projection.kind === "absent") {
    const reason: UnoPlaceAbsenceReason = projection.reason;
    return `directions:${reason}`;
  }
  const cause: Extract<UnoPublicPlaceProjection, { kind: "unavailable" }>["cause"] = projection.cause;
  return `directions:${cause}`;
}

/**
 * Resolve the directions action.
 *
 * Four questions, in order: does this Site offer directions; does it publish a place; is that place authorised for directions; and what
 * does the provider say. A `null` selection means the Site declared places but the Page asked for none, which is answered as absent
 * rather than resolved to the first place — choosing for the author is exactly the silent decision this architecture refuses.
 */
export function resolveUnoDirectionsAction(input: {
  readonly site: UnoActionSiteConfig | null;
  readonly selection: UnoActionPlaceSelection;
  readonly locale: string;
  readonly provider: UnoDirectionsProvider;
}): UnoResolvedAction {
  if (input.site === null) return absent("directions:not-configured");
  if (input.site.maps.kind === "disabled") return absent("directions:provider-disabled");
  if (input.selection === null) return absent("directions:no-place-selected");
  const place = input.site.places.find((candidate) => candidate.id === input.selection) ?? null;
  if (place === null) return absent("directions:place-not-found");
  const projection = projectUnoPublicPlace({ place, locale: input.locale });
  if (projection.kind !== "available") return absent(placeRefusal(projection) ?? "directions:no-destination");
  const action: UnoDirectionsAction = input.provider.directionFor(projection.place);
  return action.kind === "link"
    ? Object.freeze({ kind: "link" as const, href: action.href, provider: action.provider, basis: action.basis })
    : absent(action.reason);
}

/**
 * Resolve the booking action.
 *
 * Booking carries no place: it is the operator's own destination, and a disabled or invalid configuration answers nothing. The locale is
 * still passed, because a customer context is what a future provider would need, and because today's answer must not depend on a
 * locale it never read.
 */
export function resolveUnoBookingAction(input: {
  readonly locale: string;
  readonly provider: UnoBookingProvider;
}): UnoResolvedAction {
  const action: UnoBookingAction = input.provider.actionFor({ locale: input.locale });
  return action.kind === "link"
    ? Object.freeze({ kind: "link" as const, href: action.href, provider: action.provider })
    : absent(action.reason);
}
