/**
 * Foundation Uno — truthful structured data for a served Page (`F3`).
 *
 * WHAT THIS IS. One pure builder for the JSON-LD graph a published Page may publish: a `WebSite` for the Site being served, a `WebPage`
 * for the representation being served, and — only when the Site authorized it — an `Organization` carrying the contact and location facts
 * an owner explicitly granted to *this* surface.
 *
 * WHAT IT REFUSES TO INVENT. No `LocalBusiness`. No `openingHours`, no `priceRange`, no `aggregateRating`, no `sameAs`, no `@type` beyond the
 * four generic schema.org types named above. A business classification, a set of hours, a rating or a social identity is a fact about a real
 * business, and a generator that guesses one publishes a claim nobody made. `Organization` is used for the same reason: it says "this is
 * who publishes the Site" without asserting what kind of trade the Site is.
 *
 * AUTHORIZATION IS PER SURFACE. A telephone the Site publishes on a contact Page is **not** therefore authorized in a machine-readable
 * graph, which is harvested, mirrored and re-published by machines a visitor never sees. The caller passes values that a governed fact and a
 * governed place explicitly granted to `structuredData`; a value that merely exists, or is merely public somewhere else, never arrives here.
 * No value is ever derived from the private delivery policy: that policy describes how a message reaches a mailbox, not who the Site is.
 *
 * SERIALIZATION IS THE SECURITY BOUNDARY. A JSON-LD document is emitted inside a `<script>` element, where the HTML parser looks for `</`
 * before it looks for anything else. Every `<`, `>` and `&` is therefore escaped to its `\u` form, along with U+2028 and U+2029, which are
 * line terminators in older JavaScript parsers. Control characters are refused outright rather than escaped, and the result is a string that
 * cannot terminate its own element, cannot open a second one and cannot inject an attribute.
 *
 * WHAT IT IS NOT. It is not an authority, a validator of authored business prose, a renderer, a request reader or a network client. It never
 * fetches, resolves or dereferences anything; every URL it receives has already been accepted by the publication plan.
 */
import type { UnoGeoCoordinates, UnoPostalAddress } from "../geo/uno-place";

/** The one schema.org context this build emits, as an exact string. */
export const UNO_SCHEMA_CONTEXT = "https://schema.org";

/** The declared bounds. Each refuses rather than truncating. */
export const UNO_STRUCTURED_LIMITS = Object.freeze({
  textLength: 320,
  nodes: 4,
});

/**
 * The contact and location facts of one publisher, as authorized for **structured data**.
 *
 * Every field is `null` unless a governed fact or place granted this surface. The caller assembles it; this module never looks anything up.
 */
export interface UnoStructuredOrganization {
  readonly name: string;
  readonly telephone: string | null;
  readonly email: string | null;
  readonly address: UnoPostalAddress | null;
  readonly geo: UnoGeoCoordinates | null;
}

/** One served Page, as the graph describes it. */
export interface UnoStructuredDataInput {
  readonly canonicalUrl: string;
  /**
   * The Site's own published root under this authority: the origin, plus the Site's configured path prefix when it has one.
   *
   * Two Sites served from one origin under two prefixes are two publications, so their `WebSite` and `Organization` identities must be two
   * nodes. Deriving the root from the origin alone would merge them into one statement about two different businesses.
   */
  readonly siteUrl: string;
  readonly pageTitle: string;
  readonly pageDescription: string | null;
  readonly localeTag: string;
  /** The Site title the header already displays, or `null`. Never a guess at a brand the Site did not author. */
  readonly siteTitle: string | null;
  /** The authorized publisher facts, or `null` when the Site granted none. */
  readonly organization: UnoStructuredOrganization | null;
}

/** One JSON-LD node: a plain object with an exact `@type`. */
export type UnoJsonLdNode = Readonly<Record<string, unknown>>;

/** The graph, or `null` when the input cannot describe a real publication. */
export type UnoStructuredDataResult =
  | { readonly accepted: true; readonly nodes: readonly UnoJsonLdNode[] }
  | { readonly accepted: false; readonly reason: "structured:invalid-input" };

/** An absolute HTTPS URL with no credentials, no fragment and no control character. */
function isAbsolutePublicationUrl(value: string): boolean {
  if (value.length === 0 || value.length > 2048) return false;
  if (!/^https?:\/\/[^\s"<>`]+$/u.test(value)) return false;
  try {
    const url = new URL(value);
    // The scheme is whatever the accepted canonical base declared; a self-hosted installation may serve plain HTTP. What is refused
    // is an address that is not absolute, carries credentials, or names a fragment — none of which is a destination.
    return (url.protocol === "https:" || url.protocol === "http:") && url.username === "" && url.password === "" && url.hash === "";
  } catch {
    return false;
  }
}

/** One authored value this graph may repeat: bounded, trimmed, free of control characters. */
function isStatement(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= UNO_STRUCTURED_LIMITS.textLength &&
    value.trim() === value &&
    !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value)
  );
}


/** One postal address as schema.org spells it, or `null` when the fields are not usable. */
function postalAddressNode(address: UnoPostalAddress): UnoJsonLdNode | null {
  if (!isStatement(address.street) || !isStatement(address.city)) return null;
  const node: Record<string, unknown> = {
    "@type": "PostalAddress",
    streetAddress: address.street,
    addressLocality: address.city,
  };
  if (address.region !== undefined) {
    if (!isStatement(address.region)) return null;
    node.addressRegion = address.region;
  }
  if (address.postalCode !== undefined) {
    if (!isStatement(address.postalCode)) return null;
    node.postalCode = address.postalCode;
  }
  if (address.country !== undefined) {
    if (!isStatement(address.country)) return null;
    node.addressCountry = address.country;
  }
  return Object.freeze(node);
}

/** One coordinate pair, or `null` when it is not a real point on the globe. */
function geoNode(geo: UnoGeoCoordinates): UnoJsonLdNode | null {
  if (!Number.isFinite(geo.lat) || !Number.isFinite(geo.lng)) return null;
  if (geo.lat < -90 || geo.lat > 90 || geo.lng < -180 || geo.lng > 180) return null;
  return Object.freeze({ "@type": "GeoCoordinates", latitude: geo.lat, longitude: geo.lng });
}

/**
 * Build the JSON-LD graph of one served Page.
 *
 * The nodes share their `@id`s, so a consumer can read the graph as one thing rather than three unrelated claims: the `WebPage` says which
 * `WebSite` it belongs to, and the `Organization` is that Site's publisher.
 */
export function buildUnoStructuredData(input: UnoStructuredDataInput): UnoStructuredDataResult {
  if (!isAbsolutePublicationUrl(input.canonicalUrl)) return { accepted: false, reason: "structured:invalid-input" };
  if (!isAbsolutePublicationUrl(input.siteUrl)) return { accepted: false, reason: "structured:invalid-input" };
  if (!isStatement(input.pageTitle)) return { accepted: false, reason: "structured:invalid-input" };
  if (!/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u.test(input.localeTag)) {
    return { accepted: false, reason: "structured:invalid-input" };
  }
  if (input.pageDescription !== null && !isStatement(input.pageDescription)) {
    return { accepted: false, reason: "structured:invalid-input" };
  }
  if (input.siteTitle !== null && !isStatement(input.siteTitle)) {
    return { accepted: false, reason: "structured:invalid-input" };
  }

  const site = input.siteUrl.replace(/\/+$/u, "");
  const siteId = `${site}/#website`;
  const pageId = `${input.canonicalUrl}#webpage`;
  const nodes: UnoJsonLdNode[] = [];

  const website: Record<string, unknown> = {
    "@type": "WebSite",
    "@id": siteId,
    url: site,
    inLanguage: input.localeTag,
  };
  if (input.siteTitle !== null) website.name = input.siteTitle;
  nodes.push(Object.freeze(website));

  const organization = input.organization;
  let publisher: Record<string, unknown> | null = null;
  if (organization !== null) {
    if (!isStatement(organization.name)) return { accepted: false, reason: "structured:invalid-input" };
    publisher = {
      "@type": "Organization",
      "@id": `${site}/#organization`,
      name: organization.name,
      url: site,
    };
    if (organization.telephone !== null) {
      if (!isStatement(organization.telephone)) return { accepted: false, reason: "structured:invalid-input" };
      publisher.telephone = organization.telephone;
    }
    if (organization.email !== null) {
      if (!isStatement(organization.email)) return { accepted: false, reason: "structured:invalid-input" };
      publisher.email = organization.email;
    }
    if (organization.address !== null) {
      const address = postalAddressNode(organization.address);
      if (address === null) return { accepted: false, reason: "structured:invalid-input" };
      publisher.address = address;
    }
    if (organization.geo !== null) {
      const geo = geoNode(organization.geo);
      if (geo === null) return { accepted: false, reason: "structured:invalid-input" };
      publisher.geo = geo;
    }
  }

  const webpage: Record<string, unknown> = {
    "@type": "WebPage",
    "@id": pageId,
    url: input.canonicalUrl,
    name: input.pageTitle,
    inLanguage: input.localeTag,
    isPartOf: { "@id": siteId },
    // The Page names its publisher by reference, so the graph repeats no fact twice.
    ...(publisher === null ? {} : { publisher: { "@id": `${site}/#organization` } }),
  };
  if (input.pageDescription !== null) webpage.description = input.pageDescription;
  nodes.push(Object.freeze(webpage));

  if (publisher !== null) nodes.push(Object.freeze(publisher));

  if (nodes.length > UNO_STRUCTURED_LIMITS.nodes) return { accepted: false, reason: "structured:invalid-input" };
  return { accepted: true, nodes: Object.freeze(nodes) };
}

/**
 * Serialize one graph into a string that is safe inside a `<script type="application/ld+json">` element.
 *
 * Escaping happens *after* `JSON.stringify`, so the JSON stays valid JSON in every parser: `\u003c` is `<` written in escape form, not an
 * HTML entity, and a consumer that parses the JSON gets the authored text back byte for byte. Control characters never reach
 * `JSON.stringify` at all — the builders above refuse them — so nothing here has to invent a representation for them.
 */
export function serializeUnoJsonLd(nodes: readonly UnoJsonLdNode[]): string {
  const document = { "@context": UNO_SCHEMA_CONTEXT, "@graph": nodes };
  return JSON.stringify(document)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026")
    .replaceAll("\u2028", "\\u2028")
    .replaceAll("\u2029", "\\u2029");
}
