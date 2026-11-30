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
 * HONESTY. `accepted` means a provider accepted the message; `not-sent` means the offline demonstration took it and nothing
 * left the process; `refused`, `unavailable` and `ambiguous` are reported as themselves. Nothing is ever retried.
 */
import { authorizeUnoContactSubmission } from "../core/contact/uno-contact-authorization";
import { evaluateUnoContactEnablement } from "../core/contact/uno-contact-enablement";
import { composeUnoContactMessage } from "../core/contact/uno-contact-message";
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

/** The three routing claims, each bounded, or `null` when absent or malformed. */
interface UnoEnquiryClaims {
  readonly page: string | null;
  readonly formRef: string | null;
  readonly siteId: string | null;
}

/** The declared claim bounds. A claim outside them is treated exactly like an absent one. */
const CLAIM_LIMITS = Object.freeze({ page: 160, token: 64 });

/** Bounded claim shapes: a path of path segments, and the closed lowercase slug both identifiers use. */
const PAGE_CLAIM_PATTERN = /^\/[A-Za-z0-9/_-]{0,120}$/u;
const TOKEN_CLAIM_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/u;

/** One bounded claim from the payload: a string within `limit` matching `pattern`, else `null`. */
function claim(value: unknown, limit: number, pattern: RegExp): string | null {
  return typeof value === "string" && value.length > 0 && value.length <= limit && pattern.test(value) ? value : null;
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
    siteId: record["siteId"] === undefined ? null : claim(record["siteId"], CLAIM_LIMITS.token, TOKEN_CLAIM_PATTERN),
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
  if (claims.page === null) return { kind: "unauthorized", reason: "contact:page-mismatch" };
  if (typeof request.host !== "string" || request.host.length === 0 || request.host.length > 255) {
    return { kind: "unauthorized", reason: "contact:publication-unproven" };
  }

  // Re-establish the publication the visitor claims to have used. A refusal here ends the enquiry.
  let resolved;
  try {
    resolved = await ports.publication.resolve({ host: request.host, pathname: claims.page });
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
  });

  const authorization = authorizeUnoContactSubmission({
    publication: publicationFacts(page),
    declaration,
    enablement: evaluated,
    submission: claims,
  });
  if (authorization.kind === "refused") {
    // A missing transport is refined to the operator's own reason, so an operator learns what to fix rather than only
    // that nothing was attempted.
    if (authorization.reason === "contact:transport-unavailable") {
      return {
        kind: authorization.outcome === "unavailable" ? "unavailable" : "off",
        reason: enablement.transport.kind === "invalid" ? enablement.transport.reason : "mail:not-configured",
      };
    }
    return { kind: authorization.outcome, reason: authorization.reason };
  }
  const identity = authorization.identity;

  // The closed field contract owns shape: the routing claims are removed and every other key must be known.
  const fields = Object.fromEntries(
    Object.entries(record).filter(([key]) => key !== "page" && key !== "formRef" && key !== "siteId"),
  );
  const validated = validateUnoContactSubmission(fields);
  if (!validated.accepted) return { kind: "invalid", reason: validated.reason };

  const composed = composeUnoContactMessage({ identity, submission: validated.submission, siteName: null });
  if (!composed.ok) return { kind: "too-large", reason: composed.reason };

  // The delivery policy is server configuration, independent of every public contact fact: the recipient, the sender and
  // whether a Reply-To is used are decided here and nowhere else.
  const policy = enablement.policy;
  if (!policy.ok) return { kind: "unavailable", reason: policy.reason };

  const message: UnoMailMessage = Object.freeze({
    to: policy.policy.recipients,
    from: policy.policy.sender,
    ...(policy.policy.replyTo === "visitor" ? { replyTo: validated.submission.email } : {}),
    subject: composed.message.subject,
    text: composed.message.text,
    idempotencyKey: composed.message.idempotencyKey,
  });

  // One authorised attempt. The outcome is reported as the transport reported it and is never retried.
  let outcome;
  try {
    outcome = await ports.delivery.send({ message, transport: identity.transport });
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
