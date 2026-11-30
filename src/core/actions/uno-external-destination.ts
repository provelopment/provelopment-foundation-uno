/**
 * Foundation Uno — the one admissible *external destination* (`F1`).
 *
 * WHAT THIS IS. The single rule that turns an operator-supplied or adapter-composed destination into something a Page may point at:
 * an absolute `https:` URL, no credentials in the authority, no control character, a bounded length, and — when the operator names
 * one — a host that belongs to a declared set.
 *
 * WHY IT IS NOT `classifyAuthorDestination`. That classifier exists so an *author* can write a static link in Page content; this
 * one exists so the platform can point at a destination an author never wrote — a booking URL in configuration and a search query an
 * adapter composed. They answer at different layers and must not converge: widening the authoring classifier to admit an
 * operator's URL would let page content carry one.
 *
 * WHAT IT REFUSES, whatever the declaration looks like: a relative, protocol-relative or other-scheme URL, a `javascript:`, `data:`
 * or `file:` destination, a URL carrying a user name, a password or a port this build will not dial, any character that could break
 * out of the attribute, and any host outside the declared allowlist. Every refusal is one closed reason and no value is echoed.
 */
import { UNO_PLACE_LIMITS } from "../geo/uno-place";

/** The closed reasons a destination can be refused. */
export type UnoDestinationRefusal =
  | "destination:not-a-string"
  | "destination:too-long"
  | "destination:not-absolute"
  | "destination:not-https"
  | "destination:credentials"
  | "destination:control-character"
  | "destination:host-not-allowed"
  | "destination:port-not-allowed";

/** The declared bounds of a destination. */
export const UNO_DESTINATION_LIMITS = Object.freeze({ length: 2048, hosts: 16 });

/** A destination this build will publish. */
export interface UnoExternalDestination {
  readonly href: string;
  /** The lowercase host, so a diagnostic can name it without echoing the whole URL. */
  readonly host: string;
}

/**
 * Read one external destination.
 *
 * `allowedHosts` is optional and, when present, exhaustive: a host must equal an entry or be a subdomain of one. A caller that has no
 * allowlist is a caller that trusts its own configuration, which is the booking case; the directions adapters build their own
 * destinations and never pass a host from configuration.
 */
export function readUnoExternalDestination(input: {
  readonly value: unknown;
  readonly allowedHosts?: readonly string[];
}): { readonly ok: true; readonly destination: UnoExternalDestination } | { readonly ok: false; readonly reason: UnoDestinationRefusal } {
  if (typeof input.value !== "string") return { ok: false, reason: "destination:not-a-string" };
  const value = input.value.trim();
  if (value.length === 0 || value.length > UNO_DESTINATION_LIMITS.length) {
    return { ok: false, reason: value.length === 0 ? "destination:not-absolute" : "destination:too-long" };
  }
  if (/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value)) return { ok: false, reason: "destination:control-character" };
  // An absolute URL states its scheme explicitly. A protocol-relative `//host` inherits the page's scheme and is refused, because it
  // is not a destination the operator chose.
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/u.test(value)) return { ok: false, reason: "destination:not-absolute" };
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, reason: "destination:not-absolute" };
  }
  if (url.protocol !== "https:") return { ok: false, reason: "destination:not-https" };
  if (url.username !== "" || url.password !== "") return { ok: false, reason: "destination:credentials" };
  if (url.port !== "") return { ok: false, reason: "destination:port-not-allowed" };
  const host = url.hostname.toLowerCase();
  if (host.length === 0) return { ok: false, reason: "destination:not-absolute" };
  if (input.allowedHosts !== undefined) {
    const allowed = input.allowedHosts.slice(0, UNO_DESTINATION_LIMITS.hosts).map((entry) => entry.toLowerCase());
    const permitted = allowed.some((entry) => host === entry || host.endsWith(`.${entry}`));
    if (!permitted) return { ok: false, reason: "destination:host-not-allowed" };
  }
  return { ok: true, destination: Object.freeze({ href: url.href, host }) };
}

/**
 * Join postal address lines into one query string.
 *
 * Absent lines are omitted rather than replaced by a separator, so `["Bahnhofstrasse 1", "", "Zürich"]` never becomes a query with an
 * empty component the provider has to guess about.
 */
export function joinUnoAddressLines(lines: readonly (string | undefined)[]): string {
  return lines
    .filter((line): line is string => typeof line === "string" && line.length > 0)
    .join(", ")
    .slice(0, UNO_PLACE_LIMITS.lineLength * 3);
}
