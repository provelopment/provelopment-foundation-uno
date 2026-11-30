/**
 * Foundation Uno — the external booking port (`F1`).
 *
 * WHAT THIS IS. One provider-neutral question: *what destination lets a visitor book time with this business?* The answer is a link
 * or nothing. It is deliberately a **static external action** — a link out to the operator's own scheduling page — and not an
 * embedded widget, a booking engine, an availability query or a calendar backend. Uno holds no availability, no calendar, no
 * credentials and no dependency on a scheduling vendor.
 *
 * WHY A PORT EVEN THOUGH THE DESTINATION IS CONFIGURATION. The capability is not the URL: it is the decision that this Site offers
 * booking, which destination is admissible, and what a visitor is told when it is not. A provider interface keeps that decision out of
 * the renderer and lets a future provider (a hosted scheduler, an ICS endpoint) arrive as an adapter rather than as a branch in a
 * component.
 *
 * WHAT A PROVIDER MAY NOT DO. Perform I/O, resolve availability, read a clock, require a credential, embed a script, or construct a
 * destination from anything a visitor supplied. The destination is the operator's, validated by
 * `readUnoExternalDestination`.
 */
import type { UnoDestinationRefusal } from "../actions/uno-external-destination";

/** Why no booking action exists. */
export type UnoBookingAbsence =
  | "booking:provider-disabled"
  | "booking:destination-invalid"
  | "booking:not-authorized";

/** What the provider produced. */
export type UnoBookingAction =
  | { readonly kind: "link"; readonly href: string; readonly provider: string }
  | {
      readonly kind: "none";
      readonly reason: UnoBookingAbsence;
      /** The closed reason an inadmissible destination was refused. Named so an operator can fix it. */
      readonly refusal?: UnoDestinationRefusal;
    };

/** The context one booking question is asked in. A locale is a customer context, never a country. */
export interface UnoBookingRequest {
  readonly locale: string;
}

/** One selectable booking provider. */
export interface UnoBookingProvider {
  readonly name: string;
  actionFor(request: UnoBookingRequest): UnoBookingAction;
}
