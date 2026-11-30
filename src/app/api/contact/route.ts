/**
 * Foundation Uno — the contact submission endpoint (`U05`, thinned by `C1`).
 *
 * WHAT THIS IS. One server-only App Router handler and nothing else: it decides the media type, proves the request's origin
 * against its own host, spends a rate-limit token, reads a bounded body, parses it and hands the verified host plus the
 * untrusted payload to the enquiry use case. It then maps the use case's closed outcome onto HTTP statuses.
 *
 * WHAT IT IS NOT. It is not the place where an enquiry is authorized, composed or delivered. That decision lives in
 * `src/application/submit-uno-contact-enquiry.ts` behind three inward-owned ports, and the installation's adapters satisfy
 * those ports in `src/config/uno-contact-enquiry.ts`. Nothing here reads a manifest, an environment variable or a transport.
 *
 * HONESTY. The answer vocabulary is the use case's own: `accepted`, `accepted-not-sent`, `invalid`, `off`, `unauthorized`,
 * `unavailable`, `refused`, `ambiguous`. There is no retry, no queue, no store and no fallback adapter.
 *
 * PRIVACY. Nothing is logged — not the body, a field, the caller's address, the recipient or the key. The response is
 * `no-store`, carries no cookie and echoes no value.
 */
import { isUnoContactSubmissionWithinBodyBound, UNO_CONTACT_LIMITS } from "../../../core/contact/uno-contact-submission";
import { createUnoContactRateLimiter } from "../../../core/contact/uno-contact-rate-limit";
import { submitUnoServingContactEnquiry } from "../../../config/uno-contact-enquiry";
import type { UnoEnquiryResult } from "../../../application/submit-uno-contact-enquiry";

/** Nothing about this route may be cached, prerendered or shared between visitors. */
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** One bounded limiter for the process. The caller key is never stored beyond the bucket map. */
const takeToken = createUnoContactRateLimiter();

/** The closed response vocabulary of the endpoint. */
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
  | { readonly status: "method-not-allowed" };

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

/** A bounded, non-identifying caller key: the first forwarded address when present, else one shared bucket. */
function callerKey(request: Request): string {
  try {
    const forwarded = request.headers.get("x-forwarded-for");
    if (forwarded === null) return "unidentified";
    const first = forwarded.split(",")[0]?.trim() ?? "";
    return first.length > 0 && first.length <= 64 ? first : "unidentified";
  } catch {
    return "unidentified";
  }
}

/** The verified request host, preferring the platform's forwarded host over the internal address. */
function requestHost(request: Request): string {
  try {
    const forwarded = request.headers.get("x-forwarded-host");
    if (forwarded !== null) {
      const first = forwarded.split(",")[0]?.trim() ?? "";
      if (first.length > 0 && first.length <= 255) return first;
    }
    return new URL(request.url).host;
  } catch {
    return "";
  }
}

/**
 * Request integrity: when a browser sends `Origin`, its host must be the host this request arrived on.
 *
 * An absent `Origin` is not refused — a non-browser client legitimately sends none, and the only effect of this
 * endpoint is one message to the Site's own recipient.
 */
function originAgrees(request: Request, host: string): boolean {
  try {
    const origin = request.headers.get("origin");
    if (origin === null) return true;
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Read the body as a bounded stream: stop reading the moment the declared bound is exceeded. */
async function readBoundedBody(
  request: Request,
): Promise<{ readonly ok: true; readonly text: string } | { readonly ok: false; readonly reason: "too-large" | "unreadable" }> {
  const body = request.body;
  if (body === null) return { ok: false, reason: "unreadable" };
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value === undefined) continue;
      total += value.byteLength;
      if (total > UNO_CONTACT_LIMITS.bodyBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, reason: "too-large" };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, reason: "unreadable" };
  }

  const buffer = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.byteLength;
  }
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return { ok: false, reason: "unreadable" };
  }
  if (!isUnoContactSubmissionWithinBodyBound(text)) return { ok: false, reason: "too-large" };
  return { ok: true, text };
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

/** Accept one submission. The only side effect in the product that can reach a third party. */
export async function POST(request: Request): Promise<Response> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) return answer({ status: "unsupported-media-type" }, 415);

  const host = requestHost(request);
  if (host.length === 0) return answer({ status: "unauthorized", reason: "contact:publication-unproven" }, 403);
  if (!originAgrees(request, host)) return answer({ status: "unauthorized", reason: "contact:origin-refused" }, 403);

  const verdict = takeToken(callerKey(request));
  if (!verdict.allowed) {
    const retryAfterSeconds = Math.max(1, Math.ceil(verdict.retryAfterMs / 1000));
    return answer({ status: "too-many-requests", retryAfterSeconds }, 429, { "retry-after": String(retryAfterSeconds) });
  }

  const body = await readBoundedBody(request);
  if (!body.ok) {
    return body.reason === "too-large"
      ? answer({ status: "too-large" }, 413)
      : answer({ status: "invalid", reason: "contact:not-an-object" }, 400);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(body.text) as unknown;
  } catch {
    return answer({ status: "invalid", reason: "contact:not-an-object" }, 400);
  }

  // Everything past this line is the use case's decision: this handler has no authority of its own to give.
  return answerFor(await submitUnoServingContactEnquiry({ host, payload: parsed }));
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
