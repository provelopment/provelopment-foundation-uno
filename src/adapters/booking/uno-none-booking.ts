/**
 * Foundation Uno — the explicit "no booking" provider (`F1`).
 *
 * WHAT THIS IS. The disabled state for booking, as an adapter. `booking.provider: "none"`, or no booking block at all, selects it, so
 * the deliberate off state and the enabled state share one path.
 *
 * WHY IT EXISTS SEPARATELY FROM THE CONFIGURATION CHECK. Disablement is a decision, and an invalid configuration is a mistake. Keeping
 * them as two answers means a report can say "you turned this off" or "your URL is not an `https` address" — and an operator
 * cannot mistake a typo for an intentional state.
 */
import type { UnoBookingAction, UnoBookingProvider } from "../../core/ports/uno-booking-provider";

/** The provider name the disabled adapter reports. It is never rendered. */
export const UNO_NO_BOOKING_PROVIDER = "none" as const;

/** Create the always-absent provider. */
export function createUnoNoBooking(): UnoBookingProvider {
  return Object.freeze({
    name: UNO_NO_BOOKING_PROVIDER,
    actionFor(): UnoBookingAction {
      return { kind: "none", reason: "booking:provider-disabled" };
    },
  });
}
