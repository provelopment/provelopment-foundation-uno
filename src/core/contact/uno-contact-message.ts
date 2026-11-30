/**
 * Foundation Uno — composed contact mail (`U05`).
 *
 * WHAT THIS IS. The one place a visitor's words become a message: a bounded plain-text body, a bounded single-line
 * subject, and an opaque idempotency key derived from the attempt. Nothing here transmits, reads the environment or
 * knows a provider.
 *
 * SAFETY. No HTML, no attachment, no header and no `Cc`/`Bcc` is constructible: the message shape has exactly one
 * recipient list the caller already allowlisted, one sender the operator configured, one `Reply-To` that was
 * validated as a mailbox, one subject and one text body. A newline can never enter a subject or an address, because
 * the submission contract refuses controls and the composition strips line breaks from the two header-bound values.
 *
 * ATTEMPT IDENTITY (`C3`). The identifier of one attempt arrives from the caller and is carried through unchanged. Nothing
 * here derives it, hashes it or remembers it: a content-derived key would make two people who wrote the same words — or the
 * same lengths — share one identity, and that is precisely the mistake this replaces.
 */
import type { UnoContactFormIdentity } from "./uno-contact-authorization";
import type { UnoContactSubmissionValues } from "./uno-contact-submission";

/** The declared bounds. Each is a limit, never a default. */
export const UNO_CONTACT_MESSAGE_LIMITS = Object.freeze({
  subjectCodePoints: 160,
  textBytes: 8 * 1024,
});

/** The values a composition needs, all already validated. Only the fields the form declared are present. */
export interface UnoContactMessageInput {
  readonly identity: UnoContactFormIdentity;
  readonly submission: UnoContactSubmissionValues;
  /** The Site's authored display name, used only to make the subject readable. */
  readonly siteName: string | null;
  /**
   * The opaque identifier of this attempt, minted by the caller from a cryptographic source (`C3`).
   *
   * It is an input rather than something composed here, because anything derived from the submission would make two people
   * who wrote similar words look like one attempt. It is carried unchanged onto the message and nothing is derived from it.
   */
  readonly attemptId: string;
}

/** The composed parts. The transport adds envelope fields it owns. */
export interface UnoContactComposedMessage {
  readonly subject: string;
  readonly text: string;
  /** The attempt identifier, carried through verbatim so every part of one attempt agrees on it. */
  readonly attemptId: string;
}

/** A composed message, or one of the two bounded refusals. */
export type UnoContactCompositionResult =
  | { readonly ok: true; readonly message: UnoContactComposedMessage }
  | { readonly ok: false; readonly reason: "contact:message-too-large" | "contact:attempt-invalid" };

/** Fold every line break and control out of a header-bound value. The input contract already refused them. */
function singleLine(value: string): string {
  return value.replace(/[\r\n\t\u0000-\u001f\u007f]+/gu, " ").replace(/\s{2,}/gu, " ").trim();
}

/** The shape an attempt identifier must have: opaque, bounded, and safe in a header or a URL. */
const ATTEMPT_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{15,63}$/u;

/** True when the caller's attempt identifier is one this contract will carry. */
export function isUnoContactAttemptId(value: unknown): value is string {
  return typeof value === "string" && ATTEMPT_ID_PATTERN.test(value);
}

/**
 * Compose one message from an authorised identity and a validated submission.
 *
 * The mail subject is **server-composed**, always: the Site's authored name (never visitor copy), the visitor's own subject
 * when the form asked for one, and the Page the message came from. The visitor's subject is folded to a single line and the
 * whole value is bounded, so no visitor value can become a header: there is exactly one subject, one recipient list, one
 * sender and one `Reply-To`, and no field of this message can name a second.
 *
 * The body is plain text. It labels exactly the values the form declared, in the approved order, and then the two server
 * facts an operator needs to route the message. Nothing is labelled that the visitor did not provide, so a three-field form
 * produces no empty `Subject:` line.
 */
export function composeUnoContactMessage(input: UnoContactMessageInput): UnoContactCompositionResult {
  // The identifier is the caller's, verbatim. A malformed one is refused rather than replaced: substituting an identifier
  // here would quietly give two different attempts the same name.
  if (!isUnoContactAttemptId(input.attemptId)) return { ok: false, reason: "contact:attempt-invalid" };
  const site = input.siteName === null ? "" : `${singleLine(input.siteName)} `;
  const visitorSubject =
    input.submission.subject === undefined ? "contact" : singleLine(input.submission.subject) || "contact";
  const subject = singleLine(`${site}${visitorSubject} — ${input.identity.routePath}`).slice(
    0,
    UNO_CONTACT_MESSAGE_LIMITS.subjectCodePoints,
  );
  if (subject.length === 0) return { ok: false, reason: "contact:message-too-large" };

  const header: string[] = [];
  if (input.submission.name !== undefined) header.push(`Name: ${singleLine(input.submission.name)}`);
  if (input.submission.email !== undefined) header.push(`Email: ${singleLine(input.submission.email)}`);
  if (input.submission.subject !== undefined) header.push(`Subject: ${singleLine(input.submission.subject)}`);
  header.push(`Page: ${input.identity.routePath}`, `Locale: ${input.identity.localeTag}`);

  const text =
    input.submission.message === undefined
      ? header.join("\n")
      : [...header, "", input.submission.message].join("\n");

  if (new TextEncoder().encode(text).length > UNO_CONTACT_MESSAGE_LIMITS.textBytes) {
    return { ok: false, reason: "contact:message-too-large" };
  }

  return { ok: true, message: Object.freeze({ subject, text, attemptId: input.attemptId }) };
}
