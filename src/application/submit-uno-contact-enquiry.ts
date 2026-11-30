/**
 * Foundation Uno — the contact enquiry use case (`C1`).
 *
 * WHAT THIS IS. One application use case that owns the complete authorised enquiry transaction: re-establish the Page the
 * visitor claims, derive the form's identity and the operator's enablement, apply the shared authorization policy, validate
 * the submission, compose one plain-text message, read the private delivery policy and attempt delivery exactly once.
 *
 * WHAT IT REPLACES. The HTTP handler used to orchestrate all of that itself, which meant the decision "may this enquiry be
 * attempted" lived beside body parsing, a rate limiter, environment reads and a provider adapter. This module contains no
 * framework, no request, no response, no environment value and no provider: everything outside the decision arrives through
 * the three ports in `src/core/ports/uno-enquiry-ports.ts`.
 *
 * CLAIMS ARE NEVER AUTHORITY. The page path, form reference and Site arrive as untrusted strings. Each is bounded and
 * shape-checked here, then compared with what the publication authority proved; a claim can only disagree and be refused.
 *
 * PRIVATE DELIVERY IS INDEPENDENT. Nothing in this module reads a public contact fact. The recipient list, the sender and
 * whether a Reply-To is used come from the operator's own configuration, and the one send happens after every refusal
 * above it: no queue, no retry, no fallback adapter, no store, no log.
 *
 * ONE ATTEMPT, ONE IDENTITY. After every refusal above, the use case mints one opaque attempt identifier from the injected
 * port and carries it into the composition and onto the message. Nothing retries and nothing claims cross-instance
 * exactly-once delivery: the identifier names one attempt in this process, and the transport reports what happened to it.
 *
 * HONESTY. `accepted` means a provider accepted the message; `not-sent` means the offline demonstration took it and nothing
 * left the process; `refused`, `unavailable` and `ambiguous` are reported as themselves. Nothing is ever retried.
 */
import { authorizeUnoContactSubmission } from "../core/contact/uno-contact-authorization";
import { evaluateUnoContactEnablement } from "../core/contact/uno-contact-enablement";
import { composeUnoContactMessage } from "../core/contact/uno-contact-message";
import { readUnoContactContractCompatibility } from "../core/contact/uno-mail-contract";
import { validateUnoContactSubmission } from "../core/contact/uno-contact-submission";
import type { UnoMailMessage } from "../core/ports/uno-mail-transport";
import type { UnoEnquiryPorts, UnoEnquiryServedPage } from "../core/ports/uno-enquiry-ports";

/** The closed outcome of one enquiry attempt. The driving adapter maps this to its own transport vocabulary. */
export type UnoEnquiryResult =
  | { readonly kind: "accepted" }
  | { readonly kind: "not-sent" }
  | { readonly kind: "invalid"; readonly reason: string }
  | { readonly kind: "too-large"; readonly reason: string }
  | { readonly kind: "off"; readonly reason: string }
  | { readonly kind: "unauthorized"; readonly reason: string }
  | { readonly kind: "unavailable"; readonly reason: string }
  | { readonly kind: "refused"; readonly reason: string }
  | { readonly kind: "ambiguous"; readonly reason: string };

/** One enquiry request: the verified host plus the untrusted payload the visitor sent. */
export interface UnoEnquiryRequest {
  /** The verified request host. The Page is re-established through the publication authority for this host only. */
  readonly host: string;
  /** The parsed JSON payload. Every field inside it is untrusted, including the routing claims. */
  readonly payload: unknown;
}

/**
 * One claim as it was actually sent: absent, unreadable, or a value.
 *
 * A tagged union rather than a string sentinel, deliberately: with `string | "malformed"` a legitimate claim whose text was
 * literally `malformed` would be indistinguishable from the internal marker. Here the marker is a tag, so no claim value can
 * ever collide with it.
 *
 * `omitted` means the key was not present at all — legitimate for the optional Site, and a refusal for the two required
 * claims. Everything present but unreadable is `malformed`, **including an explicit `null`**: sending `"siteId": null` is a
 * supplied claim that says nothing, not an omission, and treating it as absent would let a client probe the endpoint.
 */
type UnoEnquiryClaim =
  | { readonly kind: "omitted" }
  | { readonly kind: "malformed" }
  | { readonly kind: "supplied"; readonly value: string };

interface UnoEnquiryClaims {
  readonly page: UnoEnquiryClaim;
  readonly formRef: UnoEnquiryClaim;
  readonly siteId: UnoEnquiryClaim;
}

/** The declared claim bounds. A claim outside them is treated exactly like an absent one. */
const CLAIM_LIMITS = Object.freeze({ page: 160, token: 64 });

/** Bounded claim shapes: a path of path segments, and the closed lowercase slug both identifiers use. */
const PAGE_CLAIM_PATTERN = /^\/[A-Za-z0-9/_-]{0,120}$/u;
const TOKEN_CLAIM_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/u;

const OMITTED: UnoEnquiryClaim = Object.freeze({ kind: "omitted" as const });
const MALFORMED: UnoEnquiryClaim = Object.freeze({ kind: "malformed" as const });

/** One bounded claim from the payload: absent, a bounded identifier, or malformed. */
function claim(value: unknown, limit: number, pattern: RegExp): UnoEnquiryClaim {
  if (value === undefined) return OMITTED;
  if (typeof value !== "string" || value.length === 0 || value.length > limit || !pattern.test(value)) return MALFORMED;
  return Object.freeze({ kind: "supplied" as const, value });
}

/** Read the payload as a plain record, or `null` when it is anything else. */
function asRecord(payload: unknown): Readonly<Record<string, unknown>> | null {
  return typeof payload === "object" && payload !== null && !Array.isArray(payload)
    ? (payload as Readonly<Record<string, unknown>>)
    : null;
}

/** The routing claims, bounded before anything is planned. */
function readClaims(record: Readonly<Record<string, unknown>>): UnoEnquiryClaims {
  return Object.freeze({
    page: claim(record["page"], CLAIM_LIMITS.page, PAGE_CLAIM_PATTERN),
    formRef: claim(record["formRef"], CLAIM_LIMITS.token, TOKEN_CLAIM_PATTERN),
    siteId: claim(record["siteId"], CLAIM_LIMITS.token, TOKEN_CLAIM_PATTERN),
  });
}

/** The full publication facts of one served Page, for the shared policy. */
function publicationFacts(page: UnoEnquiryServedPage) {
  return Object.freeze({
    served: true as const,
    public: page.public,
    entityId: page.entityId,
    facetId: page.facetId,
    siteId: page.siteId,
    pageId: page.pageId,
    routePath: page.routePath,
    localeTag: page.localeTag,
    publicationState: "published" as const,
  });
}

/**
 * Attempt one enquiry.
 *
 * The order is the architecture: claims, then publication, then the Page's own declaration and the operator's enablement,
 * then the shared authorization, then field validation, then composition, then the private policy, then one send. Every
 * refusal returns before the next step, so nothing downstream can be reached by a request that failed earlier.
 */
export async function submitUnoContactEnquiry(
  request: UnoEnquiryRequest,
  ports: UnoEnquiryPorts,
): Promise<UnoEnquiryResult> {
  const record = asRecord(request.payload);
  if (record === null) return { kind: "invalid", reason: "contact:not-an-object" };

  const claims = readClaims(record);
  // A claim that cannot be read is refused as itself: it is not the same thing as not being sent, and treating garbage as
  // absent would let a client probe which step its claim failed at.
  if (claims.page.kind === "malformed" || claims.formRef.kind === "malformed" || claims.siteId.kind === "malformed") {
    return { kind: "unauthorized", reason: "contact:claim-malformed" };
  }
  if (claims.page.kind !== "supplied") return { kind: "unauthorized", reason: "contact:page-mismatch" };
  const pageClaim = claims.page.value;
  // The optional claims become `null` only when they were genuinely omitted; a supplied value is compared as itself.
  const submissionClaims = Object.freeze({
    page: pageClaim,
    formRef: claims.formRef.kind === "supplied" ? claims.formRef.value : null,
    siteId: claims.siteId.kind === "supplied" ? claims.siteId.value : null,
  });
  if (typeof request.host !== "string" || request.host.length === 0 || request.host.length > 255) {
    return { kind: "unauthorized", reason: "contact:publication-unproven" };
  }

  // Re-establish the publication the visitor claims to have used. A refusal here ends the enquiry.
  let resolved;
  try {
    resolved = await ports.publication.resolve({ host: request.host, pathname: pageClaim });
  } catch {
    return { kind: "unauthorized", reason: "contact:publication-unproven" };
  }
  if (resolved.status !== "served") return { kind: "unauthorized", reason: "contact:publication-unproven" };
  const page = resolved.page;

  const enablement = ports.enablement.read();
  const declaration = { declared: page.formRef !== null, formRef: page.formRef };
  const evaluated = evaluateUnoContactEnablement({
    declaration,
    operator: enablement.form,
    facetId: page.facetId,
    siteId: page.siteId,
    pageId: page.pageId,
    transport: enablement.transport.kind === "selected" ? enablement.transport.transport : "none",
    delivery: enablement.policy.ok ? "configured" : "invalid",
    // `R2`: the adapter must be able to carry the selection this very Page declared, or the form it renders would accept an
    // enquiry its own adapter could not express.
    contract: readUnoContactContractCompatibility({
      adapter: enablement.transport.kind === "selected" ? enablement.transport.adapter : null,
      fields: page.fields,
    }),
  });

  const authorization = authorizeUnoContactSubmission({
    publication: publicationFacts(page),
    declaration,
    enablement: evaluated,
    submission: submissionClaims,
  });
  if (authorization.kind === "refused") {
    // A missing transport is refined to the operator's own reason, so an operator learns what to fix rather than only
    // that nothing was attempted. An unusable private policy is refined the same way.
    if (authorization.reason === "contact:transport-unavailable") {
      return {
        kind: authorization.outcome === "unavailable" ? "unavailable" : "off",
        reason: enablement.transport.kind === "invalid" ? enablement.transport.reason : "mail:not-configured",
      };
    }
    if (authorization.reason === "contact:delivery-unconfigured" && !enablement.policy.ok) {
      return { kind: "unavailable", reason: enablement.policy.reason };
    }
    return { kind: authorization.outcome, reason: authorization.reason };
  }
  const identity = authorization.identity;
  // Authorization proved a transport exists and may transmit or is the demonstration; this names *which* one, and it is the
  // value the one attempt is bound to.
  if (enablement.transport.kind !== "selected") {
    return { kind: "unavailable", reason: "mail:not-configured" };
  }
  const adapter = enablement.transport.adapter;

  // The page's own declaration owns shape: the routing claims are removed, only the declared fields are accepted, and every
  // other key is refused by the field contract.
  const payload = Object.fromEntries(
    Object.entries(record).filter(([key]) => key !== "page" && key !== "formRef" && key !== "siteId"),
  );
  const validated = validateUnoContactSubmission(payload, page.fields);
  if (!validated.accepted) return { kind: "invalid", reason: validated.reason };

  // One opaque identity for this attempt, minted only once the enquiry is authorised to be attempted at all. It is never
  // derived from what the visitor wrote, so two independent enquiries that resemble each other cannot collapse into one.
  let attemptId: string;
  try {
    attemptId = ports.attemptIdentity.next();
  } catch {
    return { kind: "unavailable", reason: "contact:attempt-unavailable" };
  }

  const composed = composeUnoContactMessage({
    identity,
    submission: validated.submission,
    siteName: null,
    attemptId,
  });
  if (!composed.ok) {
    return composed.reason === "contact:attempt-invalid"
      ? { kind: "unavailable", reason: composed.reason }
      : { kind: "too-large", reason: composed.reason };
  }

  // The delivery policy is server configuration, independent of every public contact fact: the recipient, the sender and
  // whether a Reply-To is used are decided here and nowhere else.
  const policy = enablement.policy;
  if (!policy.ok) return { kind: "unavailable", reason: policy.reason };

  const visitorEmail = validated.submission.email;
  const fields = validated.submission;
  const message: UnoMailMessage = Object.freeze({
    to: policy.policy.recipients,
    from: policy.policy.sender,
    ...(policy.policy.replyTo === "visitor" && visitorEmail !== undefined ? { replyTo: visitorEmail } : {}),
    subject: composed.message.subject,
    text: composed.message.text,
    // The same attempt identifier the composition produced, carried onto the one transport attempt unchanged.
    idempotencyKey: composed.message.attemptId,
    // `R1`: the enquiry itself and where it was authored, so a transport that forwards structured fields has no reason to
    // smuggle one field into another. Both are the validated values, never a reparse of the composed text.
    enquiry: Object.freeze({
      name: fields.name ?? "",
      ...(visitorEmail === undefined ? {} : { email: visitorEmail }),
      subject: fields.subject ?? "",
      message: fields.message ?? "",
    }),
    // `R2`: the complete qualified branch the authorization bound — Entity, Facet, Site, Page, representation, publication
    // and the declared form — so a receiver files an enquiry against the exact address it came from.
    provenance: Object.freeze({
      entityId: identity.entityId,
      facetId: identity.facetId,
      siteId: identity.siteId,
      pageId: identity.pageId,
      localeTag: identity.localeTag,
      path: identity.routePath,
      canonicalUrl: page.canonicalUrl,
      formRef: identity.formRef,
      publication: identity.publicationState,
    }),
  });

  // One authorised attempt. The outcome is reported as the transport reported it and is never retried.
  let outcome;
  try {
    // `R1`: the attempt is bound to the exact adapter the authorization read, not to a capability class. The delivery port
    // re-reads the selection and refuses a mismatch, so a change between the two reads can never substitute an adapter.
    outcome = await ports.delivery.send({ message, adapter });
  } catch {
    return { kind: "ambiguous", reason: "mail:transport-error" };
  }

  switch (outcome.kind) {
    case "accepted":
      return { kind: "accepted" };
    case "offline-accepted":
      return { kind: "not-sent" };
    case "refused":
      return { kind: "refused", reason: outcome.reason };
    case "unavailable":
      return { kind: "unavailable", reason: outcome.reason };
    default:
      return { kind: "ambiguous", reason: outcome.reason };
  }
}
