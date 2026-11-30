/**
 * Foundation Uno — compose the action resolvers one served Page hands to the link boundary (`F1`).
 *
 * WHAT THIS IS. The only layer that may see an application rule, a provider port and an authored declaration at once. It turns the two
 * resolved actions into `UnoApplicationLinkResolver`s and hands them to `composition`, which assembles them beside the contact
 * resolvers without learning what they mean.
 *
 * WHY IT IS HERE AND NOT IN COMPOSITION. `composition` may import `core`, `connect` and itself — never `application` — so the rule that
 * decides whether a Page may offer directions has to be applied by the layer that is allowed to import it. That is this one, and it is
 * the same reason the contact resolvers can be assembled generically: each layer knows exactly what it owns.
 *
 * WHAT IT DOES NOT DO. It does not read a file (the caller already validated one), does not know a locale, and does not render: a
 * resolver answers with an href or with nothing, and the renderer keeps its inert text for the second case.
 */
import {
  resolveUnoBookingAction,
  resolveUnoDirectionsAction,
  type UnoResolvedAction,
} from "../application/resolve-uno-actions";
import type { UnoActionSiteConfig } from "../core/actions/uno-action-config";
import type { UnoApplicationLinkResolution, UnoApplicationLinkResolver } from "../core/links/uno-application-link";
import type { UnoBookingProvider } from "../core/ports/uno-booking-provider";
import type { UnoDirectionsProvider } from "../core/ports/uno-directions-provider";

/** The two application keys this build answers beyond the public contact channels. */
export const UNO_ACTION_KEYS = Object.freeze({ directions: "directions", booking: "booking" } as const);

/** Everything one Page's action resolvers need, all of it already validated by the caller. */
export interface UnoActionResolverInput {
  readonly site: UnoActionSiteConfig | null;
  readonly locale: string;
  readonly directions: UnoDirectionsProvider;
  readonly booking: UnoBookingProvider;
}

/** Build the two resolvers for one served Page. */
export function createUnoActionResolvers(input: UnoActionResolverInput): readonly UnoApplicationLinkResolver[] {
  const directions: UnoApplicationLinkResolver = (asked, selector): UnoApplicationLinkResolution | null => {
    if (asked !== UNO_ACTION_KEYS.directions) return null;
    // The selector names the place this declaration means; a declaration that names none is answered with nothing rather than with the
    // Site's first place, because choosing a location for an author is a publication decision.
    const action: UnoResolvedAction = resolveUnoDirectionsAction({
      site: input.site,
      selection: selector.place ?? null,
      locale: input.locale,
      provider: input.directions,
    });
    return action.kind === "link" ? { key: UNO_ACTION_KEYS.directions, href: action.href } : null;
  };
  const booking: UnoApplicationLinkResolver = (asked): UnoApplicationLinkResolution | null => {
    if (asked !== UNO_ACTION_KEYS.booking) return null;
    const action: UnoResolvedAction = resolveUnoBookingAction({ locale: input.locale, provider: input.booking });
    return action.kind === "link" ? { key: UNO_ACTION_KEYS.booking, href: action.href } : null;
  };
  return Object.freeze([directions, booking]);
}
