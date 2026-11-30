/**
 * Foundation Uno — the mail transport port (`U05`).
 *
 * WHAT THIS IS. The inward-owned contract a contact delivery adapter must satisfy. The application asks the port
 * to send one already-composed message and receives one closed outcome; it never learns which provider answered,
 * never sees a credential and never reads a provider body.
 *
 * WHY A PORT. The domain must not depend on a provider. `src/adapters/mail/uno-resend-mail-transport.ts` is one
 * driven adapter; `src/adapters/mail/uno-offline-mail-transport.ts` is another. The composition root chooses, and
 * an unconfigured installation chooses neither, so the shipped default has no network path at all.
 *
 * WHAT THIS PORT IS NOT. Not a queue, not a retry engine, not a scheduler and not a store. `send` is called at most
 * once per authorised submission, by the caller, and a failure is reported rather than retried.
 */

/** Which adapter answered. Closed, and never a provider secret. */
export type UnoMailAdapter = "resend" | "offline" | "webhook";

/**
 * The validated visitor fields, exactly as the visitor authored them.
 *
 * WHY THIS IS ON THE MESSAGE. A transport that forwards structured fields — a receiver the operator runs themselves — needs the
 * enquiry itself, not a rendering of it. Without this, an adapter would have to smuggle the subject into a name field and the text
 * into a message field, and the meaning of every field would depend on which adapter was selected. The composed `text` and this
 * block are two projections of one submission, and neither is derived from the other.
 */
export interface UnoMailEnquiry {
  /**
   * The declared fields, exactly as the Page's own form offered them. A field the form did not offer is absent rather than
   * empty, so a two-field enquiry is expressible and no adapter has to invent a subject or an address to satisfy a shape.
   */
  readonly name?: string;
  readonly email?: string;
  readonly subject?: string;
  readonly message?: string;
}

/**
 * Where this enquiry was authored: the qualified publication facts, proved by the publication authority.
 *
 * A receiver that files enquiries needs to know which Site, which Page and which locale they came from. These are provenance, not
 * transport metadata: nothing here is invented by an adapter, and no adapter may rewrite it.
 */
export interface UnoMailProvenance {
  /** The complete qualified branch the enquiry was authorised for: Entity, Facet, Site, Page and representation. */
  readonly entityId: string;
  readonly facetId: string;
  readonly siteId: string;
  readonly pageId: string;
  /** The representation served: the locale tag the planner qualified the fact branch to. */
  readonly localeTag: string;
  /** The Page's own served path, exactly as the submission's page claim had to equal it. */
  readonly path: string;
  readonly canonicalUrl: string;
  /** The form reference the Page declared, which is the form this enquiry came from. */
  readonly formRef: string;
  /** The publication state the planner accepted. A served Page is always `published`. */
  readonly publication: "published";
}

/** One fully composed message. Every field is server-decided; none is visitor-controlled except `replyTo`, which is validated. */
export interface UnoMailMessage {
  /** Server-allowlisted recipients. Never a visitor-selected address, never an authored free field. */
  readonly to: readonly string[];
  /** The verified sender identity an operator configured. */
  readonly from: string;
  /** The visitor's validated address, used only as `Reply-To`. */
  readonly replyTo?: string;
  /** A server-composed subject line. Bounded, single-line, no header separators. */
  readonly subject: string;
  /** The plain-text body. No HTML, no attachments, no headers. */
  readonly text: string;
  /**
   * An opaque, non-PII key naming one authorised attempt.
   *
   * It is minted for the attempt, never derived from the visitor's identity, and carries no address or body content. It is
   * **not** a duplicate-request guard: this build keeps no record of a previous attempt, so two identical submissions are two
   * attempts with two keys and two possible deliveries. It exists so a provider that remembers keys for a window is not sent
   * the same attempt twice by a retried exchange.
   */
  readonly idempotencyKey: string;
  /** The validated visitor fields, for a transport that forwards them as fields rather than as one rendering. */
  readonly enquiry?: UnoMailEnquiry;
  /** The qualified publication facts this enquiry was authored on. */
  readonly provenance?: UnoMailProvenance;
}

/** Why a transport could not accept a message. Closed; no provider text and no credential is ever included. */
export type UnoMailRefusalReason =
  | "mail:not-configured"
  | "mail:configuration-invalid"
  | "mail:invalid-message"
  | "mail:unauthorized-sender"
  | "mail:unauthorized-recipient"
  | "mail:provider-rejected"
  | "mail:rate-limited"
  | "mail:abuse-protection-unavailable"
  | "mail:protection-contradicted"
  | "mail:redirect-refused"
  | "mail:response-too-large"
  | "mail:timeout"
  | "mail:transport-error"
  /**
   * `F1`: the provider reported a server-side failure. Documented refusals are classified by status, but a `5xx` cannot say
   * whether a message was accepted before the failure, so it is reported as ambiguous rather than sent or refused.
   */
  | "mail:provider-conflict";

/**
 * One transport outcome.
 *
 * `accepted` means the provider accepted the message for delivery — never that it was delivered. `offline-accepted`
 * means the offline adapter took it and **nothing was sent**, which is the state a non-transmitting demonstration
 * reports. `ambiguous` means the exchange failed in a way that leaves the result unknown; it is never retried here
 * and never reported as success.
 */
export type UnoMailOutcome =
  | { readonly kind: "accepted"; readonly providerRef: string | null }
  | { readonly kind: "offline-accepted" }
  | { readonly kind: "refused"; readonly reason: UnoMailRefusalReason }
  | {
      readonly kind: "unavailable";
      readonly reason:
        | "mail:not-configured"
        | "mail:configuration-invalid"
        | "mail:abuse-protection-unavailable"
        | "mail:protection-contradicted";
    }
  | {
      readonly kind: "ambiguous";
      readonly reason:
        | "mail:timeout"
        | "mail:transport-error"
        | "mail:response-too-large"
        | "mail:redirect-refused"
        /** The peer answered and then stopped: whether the message was accepted is unknown. */
        | "mail:incomplete-response"
        /**
         * `F1`: a documented server-side failure. The provider cannot say whether an email was accepted before it failed, and
         * this build keeps no record that would let it find out.
         */
        | "mail:provider-unavailable";
    };

/** The port. One call, one outcome, no state. */
export interface UnoMailTransport {
  /** Which adapter answered, for operator diagnostics. Never a provider secret. */
  readonly name: UnoMailAdapter;
  /** True when this adapter can actually transmit. The offline adapter answers `false` and says so. */
  readonly transmits: boolean;
  send(message: UnoMailMessage): Promise<UnoMailOutcome>;
}
