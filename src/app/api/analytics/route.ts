/**
 * Foundation Uno — the opt-in analytics endpoint (`U05`, completed by `F6.14`).
 *
 * WHAT THIS IS. The same-origin collector the beacon posts to. It exists so that analytics can be **opt-in without a third party**: the browser
 * never talks to an analytics host directly, and this route decides whether anything leaves the process.
 *
 * THE LIFECYCLE, IN ORDER, AND WHY EACH STEP IS CHEAPEST FIRST. A request is refused before a byte is allocated wherever it can be: the exact
 * media type (`415`), the forwarded trust and the origin that must name the host the request arrived on (`403`), the caller's burst (`429`) and
 * the process's in-flight ceiling (`503`). Only then is the body read, through the same bounded reader the contact route uses — one streamed
 * byte ceiling and one deadline, never a `text()` that buffers whatever arrives — and only then is the event validated: one closed name, one
 * bounded Path, no other key (`400`).
 *
 * THE COLLECTION IS AUTHORISED, NOT ASSUMED. A posted Path is not evidence of anything: `resolveUnoAnalyticsCollection` re-resolves the serving
 * decision for that address and re-reads the Site's own presentation declaration, so the collector forwards only an address this product
 * publishes for a Site that opted in. A refused event is `403` and forwards nothing.
 *
 * OFF BY DEFAULT, PROVABLY. With no analytics declaration the beacon is never rendered and this route is never called; when it is called anyway
 * the route answers `503` and stores nothing. It has no storage, no cookie, no identifier, no log line and no database: the only optional side
 * effect is one forward to an allowlisted public HTTPS endpoint, and even then the body is the validated event alone.
 */
import { UNO_ANALYTICS_LIMITS, validateUnoAnalyticsEvent } from "../../../core/analytics/uno-analytics";
import {
  createUnoAnalyticsTransport,
  forwardUnoAnalyticsEvent,
  resolveUnoAnalyticsForward,
} from "../../../adapters/analytics/uno-analytics-forward";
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
import { createUnoContactRateLimiter } from "../../../core/contact/uno-contact-rate-limit";
import type { UnoAbuseLimiter } from "../../../core/ports/uno-abuse-limiter";
import { resolveUnoAnalyticsCollection } from "../../../config/uno-serving";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * One bounded burst limiter for this process, with the collector's own declared bounds: one event per Page view is normal traffic, so the
 * collector admits a minute of reading where a submission is admitted sparingly. The implementation is the contact limiter's, and the scope is
 * stated the same way: one process, one bucket map, one burst.
 */
const limiter: UnoAbuseLimiter = Object.freeze({
  scope: "process" as const,
  take: createUnoContactRateLimiter(Date.now, {
    burst: UNO_ANALYTICS_LIMITS.burst,
    windowMs: UNO_ANALYTICS_LIMITS.windowMs,
    keys: UNO_ANALYTICS_LIMITS.keys,
  }),
});
const gate = createUnoContactConcurrencyGate(readUnoContactConcurrencyCeiling(process.env));

/** The declared body deadline: an event is one short line, so nothing may hold this route open. */
const BODY_DEADLINE_MS = 5_000;

/** An empty, uncached answer. Analytics never writes a body a visitor can see. */
function quiet(status: number, extra: Record<string, string> = {}): Response {
  return new Response(null, {
    status,
    headers: { "cache-control": "no-store", "x-content-type-options": "nosniff", ...extra },
  });
}

export async function POST(request: Request): Promise<Response> {
  // 1. The exact media type. A browser sends `application/json`; anything else is not this endpoint's caller.
  const mediaType = readUnoJsonMediaType(request.headers.get("content-type"));
  if (!mediaType.accepted) return quiet(415);

  // 2. Where this request arrived, and whether it came from that same origin. A hosted platform forwards the authority it actually received; a
  //    deployment that is not behind that proven proxy answers 403 rather than trusting a header a caller wrote.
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
  if (origin === null) return quiet(403);
  if (readUnoOrigin({ origin: request.headers.get("origin"), request: origin }) === "refused") return quiet(403);

  // 3. The caller's own budget, then the process's ceiling.
  const caller = readUnoCallerIdentity({
    forwardedFor: request.headers.get("x-forwarded-for"),
    realIp: request.headers.get("x-real-ip"),
    trust,
  });
  const verdict = limiter.take(caller.key);
  if (!verdict.allowed) {
    const retryAfterSeconds = Math.max(1, Math.ceil(verdict.retryAfterMs / 1000));
    return quiet(429, { "retry-after": String(retryAfterSeconds) });
  }
  const release = gate.enter();
  if (release === null) return quiet(503, { "retry-after": "1" });

  // `A1.1`: admission is held from here to the end of the exchange. The ceiling exists to bound *concurrent work*, and the work of one request
  // is not the body alone: authorization resolves the publication plan and the forwarding attempt holds a socket. Releasing after the read let a
  // caller with a cheap body sit in the expensive half unlimited, which made the ceiling a limit on buffers rather than on requests.
  try {
    // 4. One streamed read with a byte ceiling and a deadline: a declared length over the bound is refused unread, and a body that keeps
    //    arriving past the deadline is refused rather than awaited. The ceiling is the event contract's own, so nothing can send this route
    //    more than it is able to validate.
    const body = await readUnoRequestText({
      body: request.body,
      declaredLength: readUnoDeclaredLength(request.headers.get("content-length")),
      maxBytes: UNO_ANALYTICS_LIMITS.bodyBytes,
      signal: request.signal,
      timeoutMs: BODY_DEADLINE_MS,
    });
    if (!body.ok) {
      // Each refusal is answered as itself: a body we never finished reading is not a malformed event.
      if (body.reason === "too-large") return quiet(413);
      if (body.reason === "timeout" || body.reason === "aborted") return quiet(408);
      return quiet(400);
    }

    // 5. One closed event shape.
    let parsed: unknown;
    try {
      parsed = JSON.parse(body.text) as unknown;
    } catch {
      return quiet(400);
    }
    const event = validateUnoAnalyticsEvent(parsed);
    if ("refused" in event) return quiet(400);

    // 6. Is this product a collector at all? With no destination configured it is not, and it says so before it judges anything about the event:
    //    "not enabled" is the honest answer for an installation that measures nothing, and it is not an authorization decision about the caller.
    const destination = resolveUnoAnalyticsForward();
    if (destination.status === "not-enabled") return quiet(503);
    if (destination.status === "configuration-invalid") return quiet(502);

    // 7. The address must be one this product publishes, for a Site that opted in. The posted Path is a claim; the plan is the fact.
    //    The plan is resolved for the authority this request actually arrived on — the one step 2 already verified — exactly as the
    //    contact endpoint resolves it for `origin.host`. Passing the raw `Request` was wrong: it carries no `host`, so every
    //    collection was refused as unproven even when the Site had opted in and the endpoint was configured.
    const collection = await resolveUnoAnalyticsCollection({ host: origin.host }, event.path);
    if (collection.status !== "accepted") return quiet(403);

    // 8. One attempt, to the destination the operator allowlisted, carrying the validated event and nothing else.
    const outcome = await forwardUnoAnalyticsEvent(JSON.stringify(event), createUnoAnalyticsTransport());
    switch (outcome.status) {
      case "forwarded":
        // Accepted by the operator's endpoint — a 2xx that finished — so the event exists for them, and Uno stores nothing.
        return quiet(204);
      case "not-enabled":
        return quiet(503);
      case "uncertain":
        // `RR3-AN1`: the exchange ended without a complete 2xx. The endpoint may or may not have recorded the event, so this is
        // neither a success nor a decision, and the beacon is not retried — a duplicate would be a second event.
        return quiet(504);
      case "refused":
        // The collector answered, and its answer was not acceptance.
        return quiet(502);
      default:
        return quiet(502);
    }
  } finally {
    release();
  }
}

/** Every other method is refused by name. */
function refuseMethod(): Response {
  return quiet(405, { allow: "POST" });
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
