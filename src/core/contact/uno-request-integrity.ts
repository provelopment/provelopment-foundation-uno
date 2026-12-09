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

/** The origin a request actually arrived on: the scheme, the host, and the port the host carries. */
export interface UnoRequestOrigin {
  readonly scheme: "http" | "https";
  /** `host` and `port` together, exactly as a URL spells them (`uno.example`, `127.0.0.1:3000`). */
  readonly host: string;
}

/**
 * The authority this request arrived on, for the documents that are scoped to one authority.
 *
 * `sitemap.xml` and `robots.txt` answer *per authority*, so which authority a request names decides which document it gets. Behind a proved
 * platform proxy the received authority is the forwarded host, and the raw `Host` is the proxy's own — reading the raw header there would ask an
 * installation for a binding the visitor never named, and answer `404` for every visitor. Without proved trust the forwarded header is never
 * consulted, so a caller who writes one changes nothing. A value that is not host-shaped is refused rather than passed on.
 */
export function readUnoForwardedAuthority(input: {
  readonly host: string | null;
  readonly forwardedHost: string | null;
  readonly trust: UnoForwardedTrust;
}): string | null {
  const own = typeof input.host === "string" ? input.host.trim() : "";
  if (input.trust === "platform") {
    const forwarded = firstForwardedEntry(input.forwardedHost);
    if (isHostShaped(forwarded)) return forwarded;
  }
  return isHostShaped(own) ? own : null;
}

/**
 * Read one forwarded scheme, bounded to the two this endpoint can mean.
 */
function forwardedScheme(header: string | null): "http" | "https" | null {
  const entry = firstForwardedEntry(header).toLowerCase();
  return entry === "http" || entry === "https" ? entry : null;
}

/**
 * The origin this request actually arrived on.
 *
 * With proved trust the platform's own forwarded host and scheme win, and the request's URL is only a fallback; without trust
 * the forwarded headers are not read at all, so a forged one has no effect because it is never consulted. The port is part of
 * `host`, so `https://uno.example` and `https://uno.example:8443` are different origins and are compared as such.
 */
export function readUnoRequestOrigin(input: {
  readonly urlScheme: string;
  readonly urlHost: string;
  readonly forwardedHost: string | null;
  readonly forwardedProto: string | null;
  readonly trust: UnoForwardedTrust;
}): UnoRequestOrigin | null {
  const urlHost = typeof input.urlHost === "string" ? input.urlHost.trim() : "";
  const ownScheme = input.urlScheme === "http" || input.urlScheme === "https" ? input.urlScheme : null;

  if (input.trust === "platform") {
    const forwarded = firstForwardedEntry(input.forwardedHost);
    const scheme = forwardedScheme(input.forwardedProto) ?? ownScheme;
    if (isHostShaped(forwarded) && scheme !== null) return Object.freeze({ scheme, host: forwarded });
  }

  return isHostShaped(urlHost) && ownScheme !== null ? Object.freeze({ scheme: ownScheme, host: urlHost }) : null;
}


/** Whether a browser's `Origin` agrees with the host this request arrived on. */
export type UnoOriginVerdict = "absent" | "agrees" | "refused";

/**
 * Compare the `Origin` header with the origin the request actually arrived on.
 *
 * An absent origin is admitted: a non-browser client legitimately sends none, and the only effect of this endpoint is one message
 * to the Site's own operator-configured recipient. A *present* origin must parse, and must name the same **scheme, host and
 * port** — a downgrade from `https` to `http`, a different port, a foreign host, `Origin: null` and an unparseable value are all
 * refused, because an origin that merely shares a hostname is a different origin.
 */
export function readUnoOrigin(input: {
  readonly origin: string | null;
  readonly request: UnoRequestOrigin;
}): UnoOriginVerdict {
  if (input.origin === null) return "absent";
  if (typeof input.origin !== "string" || input.origin.length === 0) return "refused";
  let parsed: URL;
  try {
    parsed = new URL(input.origin);
  } catch {
    return "refused";
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "refused";
  if (input.request.host.length === 0) return "refused";
  // An `Origin` header is an origin and nothing else (`C4` review): a URL that merely starts with this host — a path, a query,
  // a fragment, or embedded credentials — is not this origin, and accepting it would let a document served elsewhere pass.
  if (parsed.username !== "" || parsed.password !== "" || parsed.search !== "" || parsed.hash !== "") return "refused";
  if (parsed.pathname !== "/") return "refused";
  if (parsed.protocol !== `${input.request.scheme}:`) return "refused";
  return parsed.host.toLowerCase() === input.request.host.toLowerCase() ? "agrees" : "refused";
}

/** An IPv4 literal in its one canonical form: four octets, no leading zeros. */
const IPV4_PATTERN =
  /^(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])(?:\.(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])){3}$/u;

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
    const candidate = entry.trim();
    if (candidate.length === 0 || candidate.length > UNO_REQUEST_INTEGRITY_LIMITS.callerChars) continue;
    const canonical = canonicalizeUnoCallerAddress(candidate);
    if (canonical.length > 0) return canonical;
  }
  return "";
}

/** One 16-bit group of an IPv6 address, or `null` when the text is not one. */
function readGroup(value: string): number | null {
  if (!/^[0-9A-Fa-f]{1,4}$/u.test(value)) return null;
  return Number.parseInt(value, 16);
}

/** Serialise eight groups the way RFC 5952 writes them: lowercase, no leading zeros, one longest zero run compressed. */
function serializeGroups(groups: readonly number[]): string {
  let bestStart = -1;
  let bestLength = 0;
  for (let index = 0; index < groups.length; index += 1) {
    if (groups[index] !== 0) continue;
    let run = 0;
    while (index + run < groups.length && groups[index + run] === 0) run += 1;
    if (run > bestLength && run >= 2) {
      bestStart = index;
      bestLength = run;
    }
    index += run - 1;
  }
  const written = groups.map((group) => group.toString(16));
  if (bestStart < 0) return written.join(":");
  return `${written.slice(0, bestStart).join(":")}::${written.slice(bestStart + bestLength).join(":")}`;
}

/**
 * Canonicalise one caller address, or answer `""` when the text is not an address literal.
 *
 * Canonicalisation is what makes the limiter a limiter: `2001:DB8:0:0:0:0:0:1`, `2001:db8::1` and `[2001:db8::1]` are one
 * caller, and an IPv4-mapped IPv6 address is the IPv4 address it maps — so no client can hold two buckets by respelling one
 * address. A zone identifier, a leading-zero octet and every other shape are refused outright: an address this module cannot
 * name is not evidence of identity.
 */
export function canonicalizeUnoCallerAddress(value: unknown): string {
  if (typeof value !== "string") return "";
  const text = value.trim().replace(/^\[|\]$/gu, "");
  if (text.length === 0 || text.length > UNO_REQUEST_INTEGRITY_LIMITS.callerChars) return "";
  if (IPV4_PATTERN.test(text)) return text;
  if (!text.includes(":")) return "";
  // A zone identifier names an interface, not a peer, and is not part of an address literal.
  if (text.includes("%")) return "";

  // An address that ends in a dotted quad (`::ffff:198.51.100.7`) is written as two more hex groups, so one parser reads
  // both spellings of the same address.
  const dotted = /^(.*:)(\d{1,3}(?:\.\d{1,3}){3})$/u.exec(text);
  let normalised = text;
  if (dotted !== null) {
    const quad = dotted[2] ?? "";
    if (!IPV4_PATTERN.test(quad)) return "";
    const octets = quad.split(".").map((octet) => Number.parseInt(octet, 10));
    const high = ((octets[0] ?? 0) << 8) | (octets[1] ?? 0);
    const low = ((octets[2] ?? 0) << 8) | (octets[3] ?? 0);
    normalised = `${dotted[1] ?? ""}${high.toString(16)}:${low.toString(16)}`;
  }

  const halves = normalised.split("::");
  if (halves.length > 2) return "";
  const parseSide = (side: string): number[] | null => {
    if (side.length === 0) return [];
    const groups: number[] = [];
    for (const part of side.split(":")) {
      const group = readGroup(part);
      if (group === null) return null;
      groups.push(group);
    }
    return groups;
  };
  const head = parseSide(halves[0] ?? "");
  const tail = halves.length === 2 ? parseSide(halves[1] ?? "") : [];
  if (head === null || tail === null) return "";

  let groups: number[];
  if (halves.length === 2) {
    const missing = 8 - head.length - tail.length;
    if (missing < 1) return "";
    groups = [...head, ...new Array<number>(missing).fill(0), ...tail];
  } else {
    if (head.length !== 8) return "";
    groups = head;
  }

  // An IPv4-mapped address is the IPv4 address it names.
  const [g0, g1, g2, g3, g4, g5, g6, g7] = groups;
  const mapped =
    g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0xffff
      ? `${(g6 ?? 0) >> 8}.${(g6 ?? 0) & 0xff}.${(g7 ?? 0) >> 8}.${(g7 ?? 0) & 0xff}`
      : null;
  if (mapped !== null) return IPV4_PATTERN.test(mapped) ? mapped : "";

  return serializeGroups(groups);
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

  const real = canonicalizeUnoCallerAddress(input.realIp);
  if (real.length > 0) return Object.freeze({ key: real, identified: true, source: "real-ip" });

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

