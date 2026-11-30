/**
 * Foundation Uno — request integrity at the contact driving boundary (`C3`).
 *
 * WHAT THIS IS. One pure decision module for the four facts an HTTP handler must establish before it reads a byte of a
 * submission: that the request declares the exact media type this endpoint accepts, which host the request really arrived
 * for, which caller it may be attributed to, and whether its origin agrees with that host.
 *
 * THE CENTRAL DISTINCTION. Forwarded headers are not facts; they are claims a proxy may or may not have written. On the
 * platform this installation deploys to, the edge overwrites `x-forwarded-host`, `x-forwarded-for` and `x-real-ip` before the
 * request reaches the function, so those values are authoritative. Anywhere else — a self-hosted server, a container behind
 * an unknown proxy — they are attacker-controlled, and honouring them would let one client claim every address in the world
 * and bypass the limiter entirely. Trust is therefore *derived from the deployment*, never assumed:
 *
 *   - `VERCEL=1` (set by the platform, not by a client) → forwarded headers are authoritative;
 *   - `UNO_TRUST_FORWARDED_HEADERS=1` → an operator has declared their own proxy overwrites them;
 *   - otherwise → untrusted: forwarded headers are never read for identity, and every caller shares one limiter bucket.
 *
 * WHAT IT IS NOT. No body parsing, no rate limiting, no authorization: it answers only these four questions, and the caller
 * keeps every side effect.
 */

/** The declared bounds. Each is a limit, never a default. */
export const UNO_REQUEST_INTEGRITY_LIMITS = Object.freeze({
  /** A media-type header longer than this is not a media type, it is noise. */
  mediaTypeChars: 120,
  /** A host longer than the DNS maximum cannot be the host this request arrived on. */
  hostChars: 253,
  /** An address literal or token longer than this is not a caller identifier. */
  callerChars: 64,
  /** How many forwarded entries are considered at all; a longer chain is clipped, never trusted further. */
  forwardedEntries: 8,
});

/** Whether this process may believe a forwarded header. */
export type UnoForwardedTrust = "platform" | "untrusted";

/**
 * Derive the trust decision from the real environment.
 *
 * `VERCEL` is set by the platform and is not a client's to set; the explicit switch exists for an operator behind a proxy
 * they control, defaults to off, and means "my proxy overwrites these headers".
 */
export function readUnoForwardedTrust(
  env: Readonly<Record<string, string | undefined>>,
): { readonly trust: UnoForwardedTrust; readonly reason: "platform" | "declared" | "default" } {
  if (env["VERCEL"] === "1") return { trust: "platform", reason: "platform" };
  if (env["UNO_TRUST_FORWARDED_HEADERS"] === "1") return { trust: "platform", reason: "declared" };
  return { trust: "untrusted", reason: "default" };
}

/** The exact media type this endpoint accepts, or the closed refusal. */
export type UnoMediaTypeVerdict =
  | { readonly accepted: true }
  | { readonly accepted: false; readonly reason: "media-type-absent" | "media-type-unsupported" };

/** The one media type, and the one parameter value that may accompany it. */
const JSON_MEDIA_TYPE = "application/json";
const UTF8_CHARSETS: readonly string[] = Object.freeze(["utf-8", "utf8"]);

/**
 * Read the `content-type` header as a media type.
 *
 * The type is compared exactly — `application/json` — never by prefix, so `application/jsonp`, `application/json-patch+json`
 * and `application/ld+json` are refused rather than silently accepted as JSON. The only parameter admitted is a UTF-8
 * `charset`: a JSON body is UTF-8 by definition, so a request declaring another charset is asking this endpoint to decode
 * something it will not decode.
 */
export function readUnoJsonMediaType(header: string | null): UnoMediaTypeVerdict {
  if (typeof header !== "string") return { accepted: false, reason: "media-type-absent" };
  const value = header.trim();
  if (value.length === 0) return { accepted: false, reason: "media-type-absent" };
  if (value.length > UNO_REQUEST_INTEGRITY_LIMITS.mediaTypeChars) {
    return { accepted: false, reason: "media-type-unsupported" };
  }

  const parts = value.split(";");
  const type = (parts[0] ?? "").trim().toLowerCase();
  if (type !== JSON_MEDIA_TYPE) return { accepted: false, reason: "media-type-unsupported" };

  for (const raw of parts.slice(1)) {
    const parameter = raw.trim();
    if (parameter.length === 0) continue;
    const separator = parameter.indexOf("=");
    if (separator < 0) return { accepted: false, reason: "media-type-unsupported" };
    const name = parameter.slice(0, separator).trim().toLowerCase();
    const parameterValue = parameter.slice(separator + 1).trim().replace(/^"|"$/gu, "");
    if (name !== "charset" || !UTF8_CHARSETS.includes(parameterValue.toLowerCase())) {
      return { accepted: false, reason: "media-type-unsupported" };
    }
  }

  return { accepted: true };
}

/** A host shape: letters, digits, dots, hyphens and an optional port. Enough for an address, too narrow for a payload. */
const HOST_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9.-]{0,252})(?::[0-9]{1,5})?$/u;

/** True when `value` is a shape that could be a host at all. */
function isHostShaped(value: string): boolean {
  return value.length > 0 && value.length <= UNO_REQUEST_INTEGRITY_LIMITS.hostChars && HOST_PATTERN.test(value);
}

/** The first entry of a comma-separated forwarded chain, bounded, or `""`. */
function firstForwardedEntry(header: string | null): string {
  if (typeof header !== "string") return "";
  const entries = header.split(",").slice(0, UNO_REQUEST_INTEGRITY_LIMITS.forwardedEntries);
  const first = (entries[0] ?? "").trim();
  return first.length <= UNO_REQUEST_INTEGRITY_LIMITS.hostChars ? first : "";
}

/**
 * The host this request actually arrived for.
 *
 * With proved trust the platform's forwarded host wins and the internal address is only a fallback; without it the request's
 * own URL host is the only evidence, and the forwarded header is not read at all — a forged one has no effect because it is
 * never consulted.
 */
export function readUnoRequestHost(input: {
  readonly urlHost: string;
  readonly forwardedHost: string | null;
  readonly trust: UnoForwardedTrust;
}): string {
  const urlHost = typeof input.urlHost === "string" ? input.urlHost.trim() : "";
  if (input.trust === "platform") {
    const forwarded = firstForwardedEntry(input.forwardedHost);
    if (isHostShaped(forwarded)) return forwarded;
  }
  return isHostShaped(urlHost) ? urlHost : "";
}


/** Whether a browser's `Origin` agrees with the host this request arrived on. */
export type UnoOriginVerdict = "absent" | "agrees" | "refused";

/**
 * Compare the `Origin` header with the host the request arrived on.
 *
 * An absent origin is admitted: a non-browser client legitimately sends none, and the only effect of this endpoint is one
 * message to the Site's own operator-configured recipient. A *present* origin must parse, must be http or https, and must
 * name this exact host; `Origin: null`, a foreign host and an unparseable value are all refused.
 */
export function readUnoOrigin(input: { readonly origin: string | null; readonly host: string }): UnoOriginVerdict {
  if (input.origin === null) return "absent";
  if (typeof input.origin !== "string" || input.origin.length === 0) return "refused";
  let parsed: URL;
  try {
    parsed = new URL(input.origin);
  } catch {
    return "refused";
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "refused";
  if (input.host.length === 0) return "refused";
  return parsed.host.toLowerCase() === input.host.toLowerCase() ? "agrees" : "refused";
}

/** An IPv4 literal, an IPv6 literal, or nothing: the only shapes a caller identifier may take. */
const IPV4_PATTERN =
  /^(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])(?:\.(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])){3}$/u;
// An IPv6 literal must carry at least one colon and at least one hex digit; without that requirement a dotted
// string such as `999.1.1.1` would pass as one, and a malformed forwarded value would become a bucket key.
const IPV6_PATTERN = /^(?=.*:)(?=.*[0-9A-Fa-f])[0-9A-Fa-f:.]{2,45}$/u;

/** The caller key used when no trustworthy identifier exists: one shared bucket for every unattributable request. */
export const UNO_SHARED_CALLER_KEY = "unidentified";

/** Which caller a request may be attributed to, and whether that attribution is evidence or a placeholder. */
export interface UnoCallerIdentity {
  /** The limiter key. Never logged, never echoed, never stored outside the bucket map. */
  readonly key: string;
  /** True only when a trusted proxy supplied an address that parses. */
  readonly identified: boolean;
  /** The header the key came from, for operator diagnostics. Never a value. */
  readonly source: "forwarded-for" | "real-ip" | "shared";
}

/** The first entry of a forwarded chain that is an address literal, or `""`. */
function firstAddress(header: string | null): string {
  if (typeof header !== "string") return "";
  const entries = header.split(",").slice(0, UNO_REQUEST_INTEGRITY_LIMITS.forwardedEntries);
  for (const entry of entries) {
    const candidate = entry.trim().replace(/^\[|\]$/gu, "");
    if (candidate.length === 0 || candidate.length > UNO_REQUEST_INTEGRITY_LIMITS.callerChars) continue;
    if (IPV4_PATTERN.test(candidate) || IPV6_PATTERN.test(candidate)) return candidate;
  }
  return "";
}

/** True when `value` is an address literal this module is willing to key a bucket on. */
function isAddressLiteral(value: string): boolean {
  return value.length > 0 && value.length <= UNO_REQUEST_INTEGRITY_LIMITS.callerChars && (IPV4_PATTERN.test(value) || IPV6_PATTERN.test(value));
}

/**
 * Identify the caller.
 *
 * With proved trust the platform's own headers are read, in the documented order, and a value that is not an address literal
 * is ignored rather than passed through. Without proved trust **no header is read for identity at all**: every caller shares
 * one bucket, so rotating a forged `x-forwarded-for` cannot buy a single extra attempt.
 */
export function readUnoCallerIdentity(input: {
  readonly forwardedFor: string | null;
  readonly realIp: string | null;
  readonly trust: UnoForwardedTrust;
}): UnoCallerIdentity {
  if (input.trust !== "platform") return Object.freeze({ key: UNO_SHARED_CALLER_KEY, identified: false, source: "shared" });

  const forwarded = firstAddress(input.forwardedFor);
  if (forwarded.length > 0) return Object.freeze({ key: forwarded, identified: true, source: "forwarded-for" });

  const real = typeof input.realIp === "string" ? input.realIp.trim() : "";
  if (isAddressLiteral(real)) return Object.freeze({ key: real, identified: true, source: "real-ip" });

  return Object.freeze({ key: UNO_SHARED_CALLER_KEY, identified: false, source: "shared" });
}

/**
 * The declared body length, as the closed answer the reader needs.
 *
 * A declared length is a hint, never authority: it is compared against the bound to refuse an oversized request before a byte
 * is read, and the streamed limit remains the real limit because a header can be absent, wrong or a lie.
 */
export function readUnoDeclaredLength(header: string | null): number | null {
  if (typeof header !== "string") return null;
  const value = header.trim();
  if (!/^[0-9]{1,12}$/u.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

