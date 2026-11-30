/**
 * Foundation Uno — the contact submission contract (`U05`, four fields by `C2`).
 *
 * WHAT THIS IS. One pure, closed description of what a contact submission may contain: the fields one served Page's form
 * declared, with declared bounds and a fixed shape, plus the one closed refusal vocabulary for everything else. It decides
 * *shape*, never delivery: nothing here sends, stores, logs or authorises a transport, and an accepted submission is not a
 * delivered message.
 *
 * THE DECLARATION IS THE CONTRACT. The caller passes the field selection the served Page's own validated document declared
 * (name, email, subject, message — in that order, possibly fewer). A field the form did not offer is not accepted, and a
 * field the form did offer is required: the client's rendering and the server's expectation are the same list, read from the
 * same declaration.
 *
 * THE BOUNDS ARE LIMITS, NOT DEFAULTS. A field at its limit is accepted, one code point past it is refused — never truncated,
 * never padded, never re-encoded. Values are normalized (outer whitespace removed, CRLF folded to LF) so what is validated is
 * exactly what any later transport would carry, and control characters are refused rather than stripped: a value that could
 * mean one thing here and another in a mail header or a JSON body is never admitted.
 *
 * HOSTILE INPUT. The parameter is `unknown` and every read is guarded, so a Proxy trap, an accessor or a non-object becomes a
 * bounded refusal instead of a throw. Only the declared fields plus one optional honeypot are read; anything else refuses the
 * whole submission rather than being ignored, so a caller cannot smuggle an extra field into a downstream request.
 */
import { UNO_CONTACT_DEFAULT_FIELDS, type UnoContactField } from "../modules/builtin/interaction-contact";

/** The declared field bounds, in Unicode code points. */
export const UNO_CONTACT_LIMITS = Object.freeze({
  nameCodePoints: 100,
  emailCodePoints: 254,
  subjectCodePoints: 160,
  messageCodePoints: 4000,
  bodyBytes: 8 * 1024,
});

/** Every key one submission may carry: the four approved fields, plus the honeypot no real person fills in. */
export const UNO_CONTACT_SUBMISSION_KEYS: readonly string[] = Object.freeze([
  "name",
  "email",
  "subject",
  "message",
  "website",
] as const);

/** Every reason a submission is refused. One literal per failure family, never widened at a call site. */
export type UnoContactRefusal =
  | "contact:not-an-object"
  | "contact:unknown-field"
  | "contact:undeclared-field"
  | "contact:missing-field"
  | "contact:not-text"
  | "contact:empty"
  | "contact:too-long"
  | "contact:control-character"
  | "contact:invalid-encoding"
  | "contact:email-invalid"
  | "contact:honeypot-filled";

/** The same vocabulary as frozen data, so a caller can assert membership without copying literals. */
export const UNO_CONTACT_REFUSAL_REASONS: readonly UnoContactRefusal[] = Object.freeze([
  "contact:not-an-object",
  "contact:unknown-field",
  "contact:undeclared-field",
  "contact:missing-field",
  "contact:not-text",
  "contact:empty",
  "contact:too-long",
  "contact:control-character",
  "contact:invalid-encoding",
  "contact:email-invalid",
  "contact:honeypot-filled",
] as const);

/** The normalized values of one accepted submission: exactly the fields the form declared. */
export interface UnoContactSubmissionValues {
  readonly name?: string;
  readonly email?: string;
  readonly subject?: string;
  readonly message?: string;
}

/** An accepted submission: normalized values, in the order the form declares them. */
export interface UnoContactSubmissionAccepted {
  readonly accepted: true;
  readonly submission: UnoContactSubmissionValues;
  /** The fields the form offered, so a caller can report which ones carried a value. */
  readonly fields: readonly UnoContactField[];
}

/** A refused submission: one closed reason and no partial values. */
export interface UnoContactSubmissionRejected {
  readonly accepted: false;
  readonly reason: UnoContactRefusal;
}

export type UnoContactSubmissionResult = UnoContactSubmissionAccepted | UnoContactSubmissionRejected;

/** C0/C1 controls and DEL. Tab and line feed are admitted inside the message only, and folded before use. */
const CONTROL_PATTERN = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u;

/**
 * A UTF-16 code unit that is half of a surrogate pair.
 *
 * JSON can spell one with a `\uD800`-style escape, and a lone half cannot be encoded as UTF-8: the platform would silently
 * substitute U+FFFD, so what was validated and what a transport carries would differ. It is refused for the same reason a
 * control character is — one value must never mean two things.
 */
const UNPAIRED_SURROGATE_PATTERN = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u;

/**
 * A conservative mailbox: a dot-atom local part and a dotted domain of ordinary labels. Deliberately narrower than RFC 5322,
 * because this address is only ever a reply address for one human, and a quoted local part or a bare label is not something a
 * public form needs to accept.
 */
const EMAIL_PATTERN =
  /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/u;

function rejected(reason: UnoContactRefusal): UnoContactSubmissionRejected {
  return { accepted: false, reason };
}

/** Count code points rather than UTF-16 units, so an authored emoji costs one character and not two. */
function codePoints(value: string): number {
  return [...value].length;
}

/** Normalize one text field: fold CRLF, drop trailing spaces on each line, trim the outside. */
function normalize(value: string): string {
  return value
    .replace(/\r\n?/gu, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/u, ""))
    .join("\n")
    .trim();
}

/** The verdict of reading one field: a normalized value, or the closed refusal that stops the submission. */
type FieldRead = { readonly ok: true; readonly value: string } | { readonly ok: false; readonly reason: UnoContactRefusal };

/** Read one required text field with its own bound, or the closed refusal that stops the submission. */
function readText(
  source: Record<string, unknown>,
  key: string,
  limit: number,
  allowLineFeeds: boolean,
): FieldRead {
  if (!Object.hasOwn(source, key)) return { ok: false, reason: "contact:missing-field" };
  const raw = source[key];
  if (typeof raw !== "string") return { ok: false, reason: "contact:not-text" };
  if (CONTROL_PATTERN.test(raw)) return { ok: false, reason: "contact:control-character" };
  if (UNPAIRED_SURROGATE_PATTERN.test(raw)) return { ok: false, reason: "contact:invalid-encoding" };
  if (!allowLineFeeds && /[\n\r]/u.test(raw)) return { ok: false, reason: "contact:control-character" };
  const value = normalize(raw);
  if (value.length === 0) return { ok: false, reason: "contact:empty" };
  if (codePoints(value) > limit) return { ok: false, reason: "contact:too-long" };
  return { ok: true, value };
}

/** One declared field's bound and whether it may carry line feeds. */
const FIELD_RULES: Readonly<Record<UnoContactField, { readonly limit: number; readonly multiline: boolean }>> =
  Object.freeze({
    name: Object.freeze({ limit: UNO_CONTACT_LIMITS.nameCodePoints, multiline: false }),
    email: Object.freeze({ limit: UNO_CONTACT_LIMITS.emailCodePoints, multiline: false }),
    subject: Object.freeze({ limit: UNO_CONTACT_LIMITS.subjectCodePoints, multiline: false }),
    message: Object.freeze({ limit: UNO_CONTACT_LIMITS.messageCodePoints, multiline: true }),
  });

/**
 * Validate one contact submission against the field selection its form declared.
 *
 * The honeypot is checked first: a filled trap is refused before any field is read, so a bot's payload never reaches a
 * transport, and the refusal never echoes what it contained. A key that is not an approved field is `unknown-field`; a key
 * that is approved but was not offered by this form is `undeclared-field`, so a caller cannot post `subject` to a form that
 * never asked for one.
 */
export function validateUnoContactSubmission(
  input: unknown,
  declared: readonly UnoContactField[] = UNO_CONTACT_DEFAULT_FIELDS,
): UnoContactSubmissionResult {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return rejected("contact:not-an-object");
  const fields = declared.filter((field, index) => declared.indexOf(field) === index);

  let source: Record<string, unknown>;
  try {
    source = input as Record<string, unknown>;
    for (const key of Object.keys(source)) {
      if (!UNO_CONTACT_SUBMISSION_KEYS.includes(key)) return rejected("contact:unknown-field");
      if (key !== "website" && !fields.includes(key as UnoContactField)) return rejected("contact:undeclared-field");
    }
    const trap = source["website"];
    if (trap !== undefined && trap !== null && trap !== "") return rejected("contact:honeypot-filled");
  } catch {
    return rejected("contact:not-an-object");
  }

  const values: Record<string, string> = {};
  for (const field of fields) {
    const rule = FIELD_RULES[field];
    const read = readText(source, field, rule.limit, rule.multiline);
    if (!read.ok) return rejected(read.reason);
    if (field === "email" && !EMAIL_PATTERN.test(read.value)) return rejected("contact:email-invalid");
    values[field] = read.value;
  }

  return {
    accepted: true,
    submission: Object.freeze(values) as UnoContactSubmissionValues,
    fields: Object.freeze([...fields]),
  };
}

/** True when the serialized submission fits the declared body bound, measured as UTF-8 bytes. */
export function isUnoContactSubmissionWithinBodyBound(text: string): boolean {
  return new TextEncoder().encode(text).length <= UNO_CONTACT_LIMITS.bodyBytes;
}

