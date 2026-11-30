/**
 * Foundation Uno — the external-URL booking adapter (`F1`).
 *
 * WHAT THIS IS. The enabled booking provider: it answers with the operator's validated destination and nothing else. No availability,
 * no calendar, no vendor SDK, no OAuth, no credential — a link a visitor follows when they choose to.
 *
 * WHY THE DESTINATION IS VALIDATED ONCE, AT CONSTRUCTION. A booking URL is configuration, and configuration is read once per
 * process. Validating it here means every answer is already admissible, so no consumer has to re-check and none can accidentally
 * publish a URL the rule refuses. A destination the rule refuses is remembered as the refusal, so the operator is told *why* their
 * URL was rejected instead of seeing a silently missing button.
 */
import { readUnoExternalDestination, type UnoDestinationRefusal } from "../../core/actions/uno-external-destination";
import type { UnoBookingAction, UnoBookingProvider } from "../../core/ports/uno-booking-provider";

/** The provider name this adapter reports. It is never rendered. */
export const UNO_EXTERNAL_BOOKING_PROVIDER = "external-url" as const;

/**
 * Create the external-URL provider.
 *
 * An inadmissible destination is not repaired and not re-tried against a different host: the capability answers `none` with the closed
 * refusal, which is what the renderer turns into inert text and what `pnpm report:actions` names to the operator.
 */
export function createUnoExternalBooking(url: string): UnoBookingProvider {
  const verdict = readUnoExternalDestination({ value: url });
  const refusal: UnoDestinationRefusal | null = verdict.ok ? null : verdict.reason;
  const href = verdict.ok ? verdict.destination.href : null;
  return Object.freeze({
    name: UNO_EXTERNAL_BOOKING_PROVIDER,
    actionFor(): UnoBookingAction {
      if (href === null) {
        return { kind: "none", reason: "booking:destination-invalid", ...(refusal === null ? {} : { refusal }) };
      }
      return { kind: "link", href, provider: UNO_EXTERNAL_BOOKING_PROVIDER };
    },
  });
}
