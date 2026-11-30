/**
 * Foundation Uno — the operator's own receiver, as a mail transport (`U05`, completed by `R1`).
 *
 * WHAT THIS IS. The "bring your own receiver" choice, behind the same inward-owned port as the provider: one POST of the Foundation
 * inquiry webhook contract (`UnoContactWebhookRequest`, version 1) to the operator's explicitly named and allowlisted destination,
 * through the same pinned connector and the same destination policy.
 *
 * WHAT CHANGED IN `R1`. This adapter used to build its body by putting the attempt identifier into `page` and the subject and text
 * into a submission's `name` and `message`. That was a semantic lie: a receiver could not tell a Page from a request key, and the
 * meaning of every field depended on which adapter was selected. It now forwards the contract: the real Page provenance, the real
 * enquiry fields in their own places, the attempt identifier on its own, and the authorised envelope.
 *
 * WHAT IT DOES NOT DO. It does not retry, queue, store, log or echo. It forwards one composed message once and reports the closed
 * outcome the pinned connector produced. A message without the enquiry and its provenance is refused rather than rendered, because
 * this adapter has nothing to invent them from.
 */
import type { UnoMailMessage, UnoMailOutcome, UnoMailTransport } from "../../core/ports/uno-mail-transport";
import {
  UNO_CONTACT_WEBHOOK_CONTRACT,
  createUnoContactTransport,
  deliverUnoContactWebhook,
  resolveUnoContactWebhookConfig,
  type UnoContactTransport,
  type UnoContactWebhookRequest,
} from "../contact/uno-contact-webhook";

/**
 * Project one composed message onto the webhook contract.
 *
 * Pure, total and refusal-only: it invents nothing. `null` means the message cannot be expressed by this contract — the adapter then
 * refuses instead of guessing, which is what keeps the field meanings stable across adapters.
 */
export function toUnoContactWebhookRequest(message: UnoMailMessage): UnoContactWebhookRequest | null {
  const enquiry = message.enquiry;
  const provenance = message.provenance;
  if (enquiry === undefined || provenance === undefined) return null;
  if (enquiry.name.length === 0 || enquiry.subject.length === 0 || enquiry.message.length === 0) return null;
  return Object.freeze({
    source: UNO_CONTACT_WEBHOOK_CONTRACT.source,
    version: UNO_CONTACT_WEBHOOK_CONTRACT.version,
    attempt: Object.freeze({ id: message.idempotencyKey }),
    page: Object.freeze({
      path: provenance.path,
      siteId: provenance.siteId,
      pageId: provenance.pageId,
      locale: provenance.localeTag,
      canonicalUrl: provenance.canonicalUrl,
    }),
    enquiry: Object.freeze({
      name: enquiry.name,
      ...(enquiry.email === undefined ? {} : { email: enquiry.email }),
      subject: enquiry.subject,
      message: enquiry.message,
    }),
    envelope: Object.freeze({
      to: Object.freeze([...message.to]),
      from: message.from,
      ...(message.replyTo === undefined ? {} : { replyTo: message.replyTo }),
      subject: message.subject,
      text: message.text,
    }),
  });
}


/** The webhook transport: one POST of the contract to the operator's allowlisted receiver. */
export function createUnoWebhookMailTransport(
  transport: UnoContactTransport = createUnoContactTransport(),
): UnoMailTransport {
  return Object.freeze({
    name: "webhook" as const,
    transmits: true,
    async send(message: UnoMailMessage): Promise<UnoMailOutcome> {
      const configuration = resolveUnoContactWebhookConfig();
      if (configuration.status === "not-configured") return { kind: "unavailable", reason: "mail:not-configured" };
      if (configuration.status !== "configured") {
        return { kind: "unavailable", reason: "mail:configuration-invalid" };
      }

      const request = toUnoContactWebhookRequest(message);
      if (request === null) return { kind: "refused", reason: "mail:invalid-message" };

      const delivery = await deliverUnoContactWebhook(request, transport);
      switch (delivery.status) {
        case "accepted":
          return { kind: "accepted", providerRef: null };
        case "not-configured":
          return { kind: "unavailable", reason: "mail:not-configured" };
        case "configuration-invalid":
          return { kind: "unavailable", reason: "mail:configuration-invalid" };
        case "timeout":
          return { kind: "ambiguous", reason: "mail:timeout" };
        case "redirect-refused":
          return { kind: "ambiguous", reason: "mail:redirect-refused" };
        case "response-too-large":
          return { kind: "ambiguous", reason: "mail:response-too-large" };
        case "incomplete-response":
          return { kind: "ambiguous", reason: "mail:incomplete-response" };
        case "refused-destination":
          return { kind: "refused", reason: "mail:configuration-invalid" };
        case "network-error":
          return { kind: "ambiguous", reason: "mail:transport-error" };
        default:
          return { kind: "refused", reason: "mail:provider-rejected" };
      }
    },
  });
}
