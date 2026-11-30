/**
 * Foundation Uno — the enquiry ports (`C1`).
 *
 * WHAT THIS IS. The inward-owned contracts the contact enquiry use case depends on, and nothing more. The use case decides
 * *whether* an enquiry may be attempted; these ports answer only what it cannot know: which Page the server actually serves
 * at a claimed address, what the operator enabled, and how one composed message may leave the process.
 *
 * WHY THEY LIVE IN CORE. Core is the innermost layer, and `src/core/ports/uno-mail-transport.ts` already established the
 * convention: a port is owned by the layer that needs it, and the adapters satisfy it. Nothing here names Next.js, a
 * request, an environment variable or a provider.
 *
 * WHAT THEY DELIBERATELY DO NOT EXPOSE. Public contact facts. An enquiry's authorization and its private delivery policy
 * never read the governed public contact projection, so publishing a `mailto:` cannot enable a form and enabling a form
 * cannot publish an address.
 */
import type { UnoMailAdapter, UnoMailMessage, UnoMailOutcome } from "./uno-mail-transport";
import type { UnoContactPolicyResult } from "../contact/uno-contact-delivery-policy";
import type { UnoContactField } from "../modules/builtin/interaction-contact";

/**
 * One Page the server re-established for a claimed address. Every field is proved by the publication authority; the
 * `formRef` comes from that Page's own validated document.
 */
export interface UnoEnquiryServedPage {
  readonly entityId: string;
  readonly facetId: string;
  readonly siteId: string;
  readonly pageId: string;
  readonly localeTag: string;
  /** The Page's own route path, as the planner proved it — the value a submission's page claim must equal. */
  readonly routePath: string;
  readonly canonicalUrl: string;
  /** True only when the Page's own delivery decision is public. */
  readonly public: boolean;
  /** The stable form reference the Page declared, or `null` when it declared none or more than one. */
  readonly formRef: string | null;
  /**
   * The field selection that form declared, in the approved order. Absent means the complete four-field contract.
   *
   * It is read from the same validated document as the form reference, so the fields the visitor was shown and the fields
   * the submission must carry are one list rather than two that agree by convention.
   */
  readonly fields: readonly UnoContactField[];
}

/** What the publication authority answers for one claimed address. */
export type UnoEnquiryPublicationResolution =
  | { readonly status: "served"; readonly page: UnoEnquiryServedPage }
  | { readonly status: "refused" };

/** The publication port: re-establish the Page for a claimed host and pathname. */
export interface UnoEnquiryPublicationPort {
  resolve(input: { readonly host: string; readonly pathname: string }): Promise<UnoEnquiryPublicationResolution>;
}

/** Why a transport could not be selected. Closed, and the operator's own reason. */
export type UnoEnquiryTransportRefusal =
  | "mail:configuration-invalid"
  | "mail:unauthorized-sender"
  | "mail:unauthorized-recipient"
  | "mail:not-configured"
  /** `R2`: a transmitting adapter with no protection that covers more than one process may not operate. */
  | "mail:abuse-protection-unavailable"
  /** `F1`: a single-instance declaration the platform itself contradicts. */
  | "mail:protection-contradicted";

/**
 * The transport this installation has, as the selection adapter resolved it.
 *
 * `invalid` is kept apart from `absent` because an operator who configured a provider badly must be told what is wrong,
 * not merely that nothing was attempted. Both are refusals: neither can send.
 */
export type UnoEnquiryTransportAvailability =
  | {
      readonly kind: "selected";
      /** The capability class the authorization policy judges: an offline adapter cannot transmit, a provider one can. */
      readonly transport: "offline" | "provider";
      /**
       * The exact adapter selected, and the value the delivery port is bound to.
       *
       * WHY BOTH. The policy asks a capability question — may anything leave this process — and must not grow a case per
       * provider. The attempt asks an identity question — *which* adapter was authorised — because an offline acceptance and a
       * provider acceptance are different facts, and so are two different providers. Binding the attempt to this value means a
       * selection change between the two reads is refused rather than silently delivering through the other adapter.
       */
      readonly adapter: UnoMailAdapter;
    }
  | { readonly kind: "absent" }
  | { readonly kind: "invalid"; readonly reason: UnoEnquiryTransportRefusal };

/** What the operator configured for this installation's form and transport. */
export interface UnoEnquiryEnablement {
  /** The validated private delivery policy, or the closed reason there is none. */
  readonly policy: UnoContactPolicyResult;
  /** The explicit form declaration: whether a form may exist, for which Site, and on which Page. */
  readonly form: {
    readonly declared: boolean;
    readonly site: string | null;
    readonly page: string | null;
  };
  /** The transport this installation selected, or why it has none. */
  readonly transport: UnoEnquiryTransportAvailability;
}

/** The enablement port: read the operator's declaration, policy and transport once. */
export interface UnoEnquiryEnablementPort {
  read(): UnoEnquiryEnablement;
}

/**
 * The delivery port: one policy read and at most one send.
 *
 * `send` is called at most once per authorised enquiry, by the use case, with the fully composed message and the
 * server-decided envelope. There is no queue, no retry, no fallback adapter and no persistence behind this port.
 */
export interface UnoEnquiryDeliveryPort {
  send(input: {
    readonly message: UnoMailMessage;
    /** The exact adapter the authorization named. A different selection is refused, never substituted. */
    readonly adapter: UnoMailAdapter;
  }): Promise<UnoMailOutcome>;
}

/**
 * The attempt-identity port: one opaque identifier per authorised delivery attempt (`C3`).
 *
 * WHY A PORT. The identifier must be unpredictable and independent of what the visitor wrote, so it cannot be derived from
 * the submission: two different people who happen to send the same words, from the same address, with the same lengths must
 * never be mistaken for one attempt. It must also be the same value from the moment it is minted until the transport reads it.
 * A generator supplied here keeps the use case free of a random source (and therefore testable and deterministic), while the
 * production composition root binds the platform's own cryptographic generator.
 *
 * WHAT IT MUST BE. Non-PII, high-entropy, and unique per attempt. A generator has no authority to deduplicate, retry or
 * remember: this is an identifier, never an exactly-once guarantee.
 */
export interface UnoEnquiryAttemptIdentityPort {
  /** Mint one opaque identifier for one authorised attempt. Bounded and URL/header-safe. */
  next(): string;
}

/** Everything one enquiry needs from the outside world. */
export interface UnoEnquiryPorts {
  readonly publication: UnoEnquiryPublicationPort;
  readonly enablement: UnoEnquiryEnablementPort;
  readonly delivery: UnoEnquiryDeliveryPort;
  readonly attemptIdentity: UnoEnquiryAttemptIdentityPort;
}
