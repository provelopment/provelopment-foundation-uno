/**
 * Foundation Uno — the contact submission endpoint (`U05`, hardened by `C3`).
 *
 * WHAT THIS IS. One server-only App Router handler and nothing else: it establishes the four request-integrity facts, spends
 * one limiter token, takes one concurrency slot, reads a bounded body under a deadline, parses it and hands the verified host
 * plus the untrusted payload to the enquiry use case. It then maps the use case's closed outcome onto HTTP statuses.
 *
 * REQUEST INTEGRITY (`C3`). Every decision here is made by one pure module, `core/contact/uno-request-integrity.ts`, so the
 * rules are testable without a server: an exact `application/json` media type (never a prefix match), a host that comes from
 * the platform only when the platform is what this process is actually running behind, a caller identity that is read from a
 * forwarded header **only** under that same proved trust, and an `Origin` that must name the host the request arrived on.
 *
 * WHAT IT IS NOT. It is not the place where an enquiry is authorized, composed or delivered. That decision lives in
 * `src/application/submit-uno-contact-enquiry.ts` behind its ports, and the installation's adapters satisfy them in
 * `src/config/uno-contact-enquiry.ts`. Nothing here reads a manifest, an environment variable other than the platform flag,
 * or a transport.
 *
 * HONESTY. The answer vocabulary is the use case's own: `accepted`, `accepted-not-sent`, `invalid`, `off`, `unauthorized`,
 * `unavailable`, `refused`, `ambiguous`, plus this boundary's own `too-many-requests`, `at-capacity`, `request-timeout`,
 * `too-large`, `unsupported-media-type` and `method-not-allowed`. There is no retry, no queue, no store and no fallback.
 *
 * PRIVACY. Nothing is logged — not the body, a field, the caller's address, the recipient or the attempt identifier. The
 * response is `no-store`, carries no cookie and echoes no value.
 */
import { readUnoRequestText } from "../../../core/contact/uno-request-body";
import {
  readUnoCallerIdentity,
  readUnoDeclaredLength,
  readUnoForwardedTrust,
  readUnoJsonMediaType,
  readUnoOrigin,
  readUnoRequestOrigin,
} from "../../../core/contact/uno-request-integrity";
import {
  createUnoContactConcurrencyGate,
  readUnoContactConcurrencyCeiling,
} from "../../../core/contact/uno-contact-concurrency";
import { UNO_CONTACT_ANSWERS } from "../../../core/contact/uno-contact-answers";
import type { UnoContactAnswer } from "../../../core/contact/uno-contact-answers";
import { createUnoContactRateLimiter } from "../../../core/contact/uno-contact-rate-limit";
import type { UnoAbuseLimiter } from "../../../core/ports/uno-abuse-limiter";
import { submitUnoServingContactEnquiry } from "../../../config/uno-contact-enquiry";
import type { UnoEnquiryResult } from "../../../application/submit-uno-contact-enquiry";

/** Nothing about this route may be cached, prerendered or shared between visitors. */
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * One bounded limiter for this process, behind the port that names its scope.
 *
 * `scope: "process"` is the honest description of what this protects: one process, one bucket map, one burst. A deployment of
 * N concurrent instances permits up to N times the burst, and a restart starts empty. No shared limiter is configured and no
 * answer from this endpoint claims otherwise — see `src/core/ports/uno-abuse-limiter.ts`.
 */
const limiter: UnoAbuseLimiter = Object.freeze({ scope: "process" as const, take: createUnoContactRateLimiter() });

/**
 * One bounded in-flight ceiling for this process, so slow clients cannot hold unbounded bodies and sockets.
 *
 * The ceiling is read once, from the operator's declaration, and clamped: a value that cannot be parsed or that exceeds the
 * maximum falls back to the default, so a misconfiguration can only make this stricter.
 */
const gate = createUnoContactConcurrencyGate(readUnoContactConcurrencyCeiling(process.env));

/** The closed response vocabulary of the endpoint, typed against `uno-contact-answers.ts` so the two cannot drift. */
type UnoContactResponse =
  | { readonly status: "accepted" }
  | { readonly status: "accepted-not-sent" }
  | { readonly status: "invalid"; readonly reason: string }
  | { readonly status: "off"; readonly reason: string }
  | { readonly status: "unauthorized"; readonly reason: string }
  | { readonly status: "unavailable"; readonly reason: string }
  | { readonly status: "refused"; readonly reason: string }
  | { readonly status: "ambiguous"; readonly reason: string }
  | { readonly status: "too-many-requests"; readonly retryAfterSeconds: number }
  | { readonly status: "unsupported-media-type" }
  | { readonly status: "too-large" }
  | { readonly status: "request-timeout" }
  | { readonly status: "request-aborted" }
  | { readonly status: "at-capacity"; readonly retryAfterSeconds: number }
  | { readonly status: "method-not-allowed" };

/** A compile-time guard: every answer this handler can emit is in the shared closed list. */
const ANSWERS: readonly UnoContactAnswer[] = UNO_CONTACT_ANSWERS;
void ANSWERS;

/** Emit one closed JSON answer, never cached and never echoed. */
function answer(body: UnoContactResponse, status: number, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...extra,
    },
  });
}

/** The HTTP status each closed outcome is answered with. Nothing else may be invented here. */
const STATUS_OF: Readonly<Record<UnoEnquiryResult["kind"], number>> = Object.freeze({
  accepted: 202,
  "not-sent": 202,
  invalid: 400,
  "too-large": 413,
  off: 409,
  unauthorized: 403,
  unavailable: 503,
  refused: 502,
  ambiguous: 504,
});

/** Translate one closed use-case outcome into one closed HTTP answer. */
function answerFor(result: UnoEnquiryResult): Response {
  switch (result.kind) {
    case "accepted":
      return answer({ status: "accepted" }, STATUS_OF.accepted);
    case "not-sent":
      return answer({ status: "accepted-not-sent" }, STATUS_OF["not-sent"]);
    default:
      return answer({ status: result.kind, reason: result.reason }, STATUS_OF[result.kind]);
  }
}

/**
 * Accept one submission. The only side effect in the product that can reach a third party.
 *
 * The order is deliberate: everything cheap and everything that can refuse without reading a byte happens first — media type,
 * trust, host, origin, limiter token, concurrency slot — so an unauthorised or over-budget request never gets as far as
 * allocating a buffer.
 */
export async function POST(request: Request): Promise<Response> {
  const mediaType = readUnoJsonMediaType(request.headers.get("content-type"));
  if (!mediaType.accepted) return answer({ status: "unsupported-media-type" }, 415);

  const { trust } = readUnoForwardedTrust(process.env);
  let url: URL | null = null;
  try {
    url = new URL(request.url);
  } catch {
    url = null;
  }
  const origin = readUnoRequestOrigin({
    urlScheme: url?.protocol.replace(":", "") ?? "",
    urlHost: url?.host ?? "",
    forwardedHost: request.headers.get("x-forwarded-host"),
    forwardedProto: request.headers.get("x-forwarded-proto"),
    trust,
  });
  if (origin === null) return answer({ status: "unauthorized", reason: "contact:publication-unproven" }, 403);
  const host = origin.host;

  if (readUnoOrigin({ origin: request.headers.get("origin"), request: origin }) === "refused") {
    return answer({ status: "unauthorized", reason: "contact:origin-refused" }, 403);
  }

  const caller = readUnoCallerIdentity({
    forwardedFor: request.headers.get("x-forwarded-for"),
    realIp: request.headers.get("x-real-ip"),
    trust,
  });
  const verdict = limiter.take(caller.key);
  if (!verdict.allowed) {
    const retryAfterSeconds = Math.max(1, Math.ceil(verdict.retryAfterMs / 1000));
    return answer({ status: "too-many-requests", retryAfterSeconds }, 429, { "retry-after": String(retryAfterSeconds) });
  }

  const release = gate.enter();
  if (release === null) return answer({ status: "at-capacity", retryAfterSeconds: 1 }, 503, { "retry-after": "1" });

  try {
    const body = await readUnoRequestText({
      body: request.body,
      declaredLength: readUnoDeclaredLength(request.headers.get("content-length")),
      signal: request.signal,
    });
    if (!body.ok) {
      // Each refusal is answered as itself: a body we never finished reading is not a malformed submission, and saying so
      // would invite a client to retry a request the server deliberately abandoned.
      if (body.reason === "too-large") return answer({ status: "too-large" }, 413);
      if (body.reason === "timeout") return answer({ status: "request-timeout" }, 408);
      if (body.reason === "aborted") return answer({ status: "request-aborted" }, 408);
      return answer({ status: "invalid", reason: "contact:not-an-object" }, 400);
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(body.text) as unknown;
    } catch {
      return answer({ status: "invalid", reason: "contact:not-an-object" }, 400);
    }

    // Everything past this line is the use case's decision: this handler has no authority of its own to give.
    return answerFor(await submitUnoServingContactEnquiry({ host, payload: parsed }));
  } finally {
    // One release path, idempotent, whatever happened above — a slot is never leaked by a throw, a timeout or a refusal.
    release();
  }
}

/** Every other method is refused by name, with the one method this endpoint implements. */
function refuseMethod(): Response {
  return answer({ status: "method-not-allowed" }, 405, { allow: "POST" });
}

/** One exported handler per refused method: Next's route analysis reads declared exports, not re-export aliases. */
export function GET(): Response {
  return refuseMethod();
}

export function HEAD(): Response {
  return refuseMethod();
}

export function PUT(): Response {
  return refuseMethod();
}

export function PATCH(): Response {
  return refuseMethod();
}

export function DELETE(): Response {
  return refuseMethod();
}

export function OPTIONS(): Response {
  return refuseMethod();
}
