/**
 * Foundation Uno — the message envelope an adapter must never widen (`R2`).
 *
 * WHAT THIS IS. The one confirmation every transmitting adapter performs immediately before it opens a connection: does the message
 * I was handed name exactly the envelope the operator's current private policy authorises — these recipients, this sender, and a
 * `Reply-To` only when the policy allows one for this visitor?
 *
 * WHY IT IS SHARED. `R1` completed this check inside the Resend adapter only, so the webhook adapter could transmit a message whose
 * envelope the policy had since withdrawn. One function, called by both, means the rule cannot be true of one adapter and not the
 * other. It is read at send time, never at import, so a configuration change between authorisation and delivery is a refusal rather
 * than a message sent to an address the operator has stopped authorising.
 */
import type { UnoContactDeliveryPolicy } from "./uno-contact-delivery-policy";
import { isUnoMailAddress } from "./uno-contact-address";
import type { UnoMailMessage } from "../ports/uno-mail-transport";

/** The closed result: the envelope is the authorised one, or the reason it is not. */
export type UnoContactEnvelopeVerdict =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly reason: "mail:unauthorized-recipient" | "mail:unauthorized-sender" | "mail:invalid-message";
    };

/** True when two recipient lists name the same set of addresses, in any order. */
function sameRecipients(left: readonly string[], right: readonly string[]): boolean {
  if (left.length === 0 || left.length !== right.length) return false;
  const sorted = [...right].sort();
  return [...left].sort().every((entry, index) => entry === sorted[index]);
}

/**
 * Confirm one composed message against the current policy.
 *
 * The order names the first failure only: recipients, then sender, then the Reply-To decision, then the header-bound subject. A
 * caller therefore learns one thing about its own configuration and nothing about the rest.
 */
export function confirmUnoContactEnvelope(input: {
  readonly message: Pick<UnoMailMessage, "to" | "from" | "replyTo" | "subject">;
  readonly policy: UnoContactDeliveryPolicy;
}): UnoContactEnvelopeVerdict {
  if (!sameRecipients(input.message.to, input.policy.recipients)) {
    return { ok: false, reason: "mail:unauthorized-recipient" };
  }
  if (!isUnoMailAddress(input.message.from) || input.message.from !== input.policy.sender) {
    return { ok: false, reason: "mail:unauthorized-sender" };
  }
  if (input.message.replyTo !== undefined) {
    // A visitor address is only ever a Reply-To, and only when the policy asked for one.
    if (input.policy.replyTo !== "visitor" || !isUnoMailAddress(input.message.replyTo)) {
      return { ok: false, reason: "mail:invalid-message" };
    }
  }
  if (input.message.subject.length === 0 || /[\r\n]/u.test(input.message.subject)) {
    return { ok: false, reason: "mail:invalid-message" };
  }
  return { ok: true };
}
