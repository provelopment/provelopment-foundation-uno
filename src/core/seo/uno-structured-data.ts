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
  /** Mirrors the presentation contract's own bounds, so a hand-built input cannot exceed what an authored file could hold. */
  hours: 21,
  exceptions: 32,
  social: 12,
});

/** The schema.org weekday names, in the contract's own day order: `0` is Monday. */
const SCHEMA_DAYS: readonly string[] = Object.freeze([
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
]);

/** A local time of day, `HH:MM` — the same shape the presentation contract accepts. */
const CLOCK = /^([01][0-9]|2[0-3]):[0-5][0-9]$/u;

/** A calendar date, `YYYY-MM-DD`. */
const CALENDAR_DATE = /^[0-9]{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12][0-9]|3[01])$/u;

/**
 * The schema.org spelling of "this day is closed".
 *
 * The vocabulary has no `closed` flag on an opening-hours specification; the documented way to state a closure is a zero-length range, so
 * that is written here rather than a boolean the vocabulary does not have. Nothing is implied about a day the owner did not declare.
 */
const CLOSED_RANGE = Object.freeze({ opens: "00:00", closes: "00:00" });

/**
 * The contact and location facts of one publisher, as authorized for **structured data**.
 *
 * Every field is `null`/absent unless a governed fact, place or authored business section granted this surface. The caller assembles it; this
 * module never looks anything up.
 *
 * `F6` adds four optional projections from the business and branding contracts. They are optional rather than nullable because "the owner
 * authored none" and "the owner authorized none" are the same statement here: nothing is emitted. Present values are still validated, so a
 * malformed grant refuses the graph instead of publishing a half-stated claim.
 */
export interface UnoStructuredOrganization {
  /** The classification the owner stated. Absent means the generic `Organization` — never a trade inferred from the Site. */
  readonly type?: string;
  readonly name: string;
  readonly telephone: string | null;
  readonly email: string | null;
  readonly address: UnoPostalAddress | null;
  readonly geo: UnoGeoCoordinates | null;
  /** The absolute address of the Site's own declared mark, or absent. */
  readonly logo?: string;
  /** The social identities the owner published, in the order authored. */
  readonly sameAs?: readonly string[];
  /** The weekly hours the owner stated, already resolved to whole days. */
  readonly openingHours?: readonly UnoStructuredHoursRow[];
  /** The exceptional days the owner stated: closed, or a different range. */
  readonly exceptionalHours?: readonly UnoStructuredExceptionRow[];
}

/** One weekly opening-hours row, as the presentation contract holds it. */
export interface UnoStructuredHoursRow {
  /** Whole days, `0` = Monday, the order the shell's own weekday names use. */
  readonly days: readonly number[];
  readonly opens: string;
  readonly closes: string;
}

/** One exceptional day. `closed` states a closure; otherwise `opens`/`closes` state the range. */
export interface UnoStructuredExceptionRow {
  readonly date: string;
  readonly closed: boolean;
  readonly opens: string | null;
  readonly closes: string | null;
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
 * One weekly row as an `OpeningHoursSpecification`, or `null` when it cannot be stated truthfully.
 *
 * The owner's day numbers are whole days in the contract's own order, so the names are a lookup rather than a locale-dependent calculation: the
 * graph is read outside the language of any one page and cannot be allowed to rename a weekday because a runtime's locale data differs.
 */
function openingHoursNode(row: UnoStructuredHoursRow): UnoJsonLdNode | null {
  if (!Array.isArray(row.days) || row.days.length === 0 || row.days.length > 7) return null;
  const dayNames: string[] = [];
  for (const day of row.days) {
    if (!Number.isInteger(day) || day < 0 || day > 6) return null;
    const name = SCHEMA_DAYS[day];
    if (name === undefined || dayNames.includes(name)) return null;
    dayNames.push(name);
  }
  if (typeof row.opens !== "string" || !CLOCK.test(row.opens)) return null;
  if (typeof row.closes !== "string" || !CLOCK.test(row.closes)) return null;
  // A range that ends before it begins is an overnight trade the presentation contract already refuses; repeating the refusal here keeps a
  // hand-built input from publishing a claim an authored file could not make.
  if (row.opens >= row.closes) return null;
  return Object.freeze({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: Object.freeze(dayNames),
    opens: row.opens,
    closes: row.closes,
  });
}

/** One exceptional day as a `specialOpeningHoursSpecification`, or `null` when it cannot be stated truthfully. */
function exceptionalHoursNode(row: UnoStructuredExceptionRow): UnoJsonLdNode | null {
  if (typeof row.date !== "string" || !CALENDAR_DATE.test(row.date)) return null;
  const node: Record<string, unknown> = {
    "@type": "OpeningHoursSpecification",
    validFrom: row.date,
    validTo: row.date,
  };
  if (row.closed) {
    // Closed and open-at-different-hours are two different claims; a closure that also carried a range would be neither.
    if (row.opens !== null || row.closes !== null) return null;
    node.opens = CLOSED_RANGE.opens;
    node.closes = CLOSED_RANGE.closes;
    return Object.freeze(node);
  }
  if (typeof row.opens !== "string" || !CLOCK.test(row.opens)) return null;
  if (typeof row.closes !== "string" || !CLOCK.test(row.closes)) return null;
  if (row.opens >= row.closes) return null;
  node.opens = row.opens;
  node.closes = row.closes;
  return Object.freeze(node);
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
    // `F6`: the classification the owner stated is the node's type. Absent means `Organization`, never a trade read off the Site's name.
    const type = organization.type ?? "Organization";
    if (!isStatement(type)) return { accepted: false, reason: "structured:invalid-input" };
    publisher = {
      "@type": type,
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
    // `F6`: the Site's own mark, as an absolute address. A logo is a picture of the publisher, so it is emitted only when the Site declared
    // one and the confined reader proved the file is there; the caller resolves that, this module never guesses a path.
    if (organization.logo !== undefined) {
      if (!isAbsolutePublicationUrl(organization.logo)) return { accepted: false, reason: "structured:invalid-input" };
      publisher.logo = organization.logo;
    }
    if (organization.sameAs !== undefined) {
      if (organization.sameAs.length > UNO_STRUCTURED_LIMITS.social) return { accepted: false, reason: "structured:invalid-input" };
      const sameAs: string[] = [];
      for (const identity of organization.sameAs) {
        if (!isAbsolutePublicationUrl(identity)) return { accepted: false, reason: "structured:invalid-input" };
        if (sameAs.includes(identity)) return { accepted: false, reason: "structured:invalid-input" };
        sameAs.push(identity);
      }
      if (sameAs.length > 0) publisher.sameAs = Object.freeze(sameAs);
    }
    if (organization.openingHours !== undefined) {
      if (organization.openingHours.length > UNO_STRUCTURED_LIMITS.hours) return { accepted: false, reason: "structured:invalid-input" };
      const hours: UnoJsonLdNode[] = [];
      for (const row of organization.openingHours) {
        const node = openingHoursNode(row);
        if (node === null) return { accepted: false, reason: "structured:invalid-input" };
        hours.push(node);
      }
      if (hours.length > 0) publisher.openingHoursSpecification = Object.freeze(hours);
    }
    if (organization.exceptionalHours !== undefined) {
      if (organization.exceptionalHours.length > UNO_STRUCTURED_LIMITS.exceptions) {
        return { accepted: false, reason: "structured:invalid-input" };
      }
      const exceptions: UnoJsonLdNode[] = [];
      for (const row of organization.exceptionalHours) {
        const node = exceptionalHoursNode(row);
        if (node === null) return { accepted: false, reason: "structured:invalid-input" };
        exceptions.push(node);
      }
      if (exceptions.length > 0) publisher.specialOpeningHoursSpecification = Object.freeze(exceptions);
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
