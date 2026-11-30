/**
 * Foundation Uno — the contact endpoint's closed answer vocabulary (`C4`).
 *
 * WHAT THIS IS. The complete list of answers `POST /api/contact` can give, in one place, with the meaning of each. The route
 * types its response against it and the operator diagnostics report prints it, so the vocabulary a client can receive and the
 * vocabulary an operator is told about cannot drift apart.
 *
 * WHY IT MATTERS. Every answer here is a *status*, not a sentence: what the visitor reads is the interface's localized copy, and
 * what an operator reads is this list. Nothing in it names a provider, a recipient, a caller or a value, so the whole list can be
 * printed in an operator report without redaction.
 */

/** One closed answer, with the fact it states. */
export interface UnoContactAnswer {
  /** The `status` field of the JSON body. */
  readonly status: string;
  /** The HTTP status it is sent with. */
  readonly http: number;
  /** What it means, in one sentence an operator can act on. */
  readonly means: string;
}

/** The complete vocabulary, in the order a visitor may encounter it. */
export const UNO_CONTACT_ANSWERS: readonly UnoContactAnswer[] = Object.freeze([
  Object.freeze({ status: "accepted", http: 202, means: "A configured transport accepted the message for delivery. Never a claim that it arrived." }),
  Object.freeze({ status: "accepted-not-sent", http: 202, means: "The non-transmitting demonstration took the message. Nothing left the process." }),
  Object.freeze({ status: "invalid", http: 400, means: "The submission is not the declared field contract. Nothing was attempted." }),
  Object.freeze({ status: "too-large", http: 413, means: "The body or the composed message is past its declared bound. Nothing was attempted." }),
  Object.freeze({ status: "off", http: 409, means: "No form is enabled for this Site and Page, or its delivery policy is unusable. Nothing was attempted." }),
  Object.freeze({ status: "unauthorized", http: 403, means: "A claim, an origin or the publication could not be proved. Nothing was attempted." }),
  Object.freeze({ status: "unavailable", http: 503, means: "Delivery is not available in this installation. Nothing was attempted." }),
  Object.freeze({ status: "refused", http: 502, means: "The transport answered and refused the message. It was attempted once and not retried." }),
  Object.freeze({ status: "ambiguous", http: 504, means: "The transport did not answer within its deadline. The result is unknown and was not retried." }),
  Object.freeze({ status: "at-capacity", http: 503, means: "This process is at its in-flight ceiling. Nothing was attempted; retry later." }),
  Object.freeze({ status: "too-many-requests", http: 429, means: "This caller has spent its burst for the window. Nothing was attempted." }),
  Object.freeze({ status: "unsupported-media-type", http: 415, means: "The request is not exactly the JSON media type this endpoint accepts." }),
  Object.freeze({ status: "request-timeout", http: 408, means: "The body was not delivered within the read deadline. Nothing was attempted." }),
  Object.freeze({ status: "request-aborted", http: 408, means: "The caller closed the connection before its body arrived. Nothing was attempted." }),
  Object.freeze({ status: "method-not-allowed", http: 405, means: "Every method but POST is refused by name." }),
] as const);

/** Every answer status, for a caller that wants the list without the prose. */
export const UNO_CONTACT_ANSWER_STATUSES: readonly string[] = Object.freeze(
  UNO_CONTACT_ANSWERS.map((answer) => answer.status),
);
