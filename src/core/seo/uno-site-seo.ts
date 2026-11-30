/**
 * Foundation Uno — the authored Site-level SEO declaration (`F3`).
 *
 * WHAT THIS IS. The closed contract for the `seo` block of one Site entry in `deployment/site.config.json`: an optional Site title and
 * optional **per-locale Site descriptions**. It is authored text about a Site, validated once, and nothing more.
 *
 * WHY IT IS SEPARATE FROM THE BRAND. The brand name is a short display name the shell renders in the header. A Site title is what a
 * search result and a social card call the Site, and a description is a sentence about it — both longer, both per-locale, and both
 * optional. Folding them into `brand` would have made one name answer two different questions and would have given a display string a
 * metadata meaning it was never authored for.
 *
 * WHAT IT IS NOT. It cannot publish, unpublish, list, redirect, translate, name a canonical origin, name a locale the Site does not
 * have, or create a destination. A description authored for a locale the Page is not being served in is simply not selected — never
 * reused for another locale, and never machine-translated. This module reads no file, no environment, no clock and no request.
 *
 * ABSENT IS NORMAL. A Site with no `seo` block has no Site title and no description, and the metadata projection then states only what
 * the Page itself authored plus the one name the header already displays.
 */

/** Declared bounds. Each refuses rather than truncating. */
export const UNO_SITE_SEO_LIMITS = Object.freeze({
  descriptions: 16,
  titleLength: 96,
  descriptionLength: 300,
});

/** The closed refusal vocabulary of this contract. */
export type UnoSiteSeoRefusal =
  | "seo:not-object"
  | "seo:unknown-key"
  | "seo:invalid-title"
  | "seo:invalid-descriptions"
  | "seo:invalid-description";

/** The same vocabulary as frozen data, so a caller can assert membership without copying literals. */
export const UNO_SITE_SEO_REFUSAL_REASONS: readonly UnoSiteSeoRefusal[] = Object.freeze([
  "seo:not-object",
  "seo:unknown-key",
  "seo:invalid-title",
  "seo:invalid-descriptions",
  "seo:invalid-description",
] as const);

/** One validated Site-level SEO declaration. */
export interface UnoSiteSeo {
  readonly title?: string;
  /** Authored descriptions, keyed by the **exact** authored locale tag they were written for. */
  readonly descriptions: Readonly<Record<string, string>>;
}

/** The tagged result: one validated declaration, or one closed reason and no partial record. */
export type UnoSiteSeoResult =
  | { readonly accepted: true; readonly seo: UnoSiteSeo }
  | { readonly accepted: false; readonly reason: UnoSiteSeoRefusal };

/** A full locale tag, the same shape the locale contract accepts. */
const LOCALE = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u;

/** One plain own-data record, or `null`. */
function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/** One line of authored metadata text: trimmed, bounded, no control character and no line break. */
function isMetadataText(value: unknown, limit: number): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= limit &&
    value.trim() === value &&
    !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value)
  );
}

/**
 * Validate one `seo` block.
 *
 * An unknown key refuses the declaration rather than being ignored, because a misspelt `description` (singular) would otherwise
 * silently publish nothing while its author believed the opposite.
 */
export function readUnoSiteSeo(value: unknown): UnoSiteSeoResult {
  if (!isRecord(value)) return { accepted: false, reason: "seo:not-object" };
  for (const key of Object.keys(value)) {
    if (key !== "title" && key !== "descriptions") return { accepted: false, reason: "seo:unknown-key" };
  }

  let title: string | undefined;
  if (Object.hasOwn(value, "title")) {
    if (!isMetadataText(value.title, UNO_SITE_SEO_LIMITS.titleLength)) return { accepted: false, reason: "seo:invalid-title" };
    title = value.title;
  }

  const descriptions: Record<string, string> = {};
  if (Object.hasOwn(value, "descriptions")) {
    const declared = value.descriptions;
    if (!isRecord(declared)) return { accepted: false, reason: "seo:invalid-descriptions" };
    const entries = Object.entries(declared);
    if (entries.length === 0 || entries.length > UNO_SITE_SEO_LIMITS.descriptions) {
      return { accepted: false, reason: "seo:invalid-descriptions" };
    }
    for (const [localeTag, description] of entries) {
      if (!LOCALE.test(localeTag)) return { accepted: false, reason: "seo:invalid-descriptions" };
      if (!isMetadataText(description, UNO_SITE_SEO_LIMITS.descriptionLength)) {
        return { accepted: false, reason: "seo:invalid-description" };
      }
      descriptions[localeTag] = description;
    }
  }

  return {
    accepted: true,
    seo: Object.freeze({
      ...(title === undefined ? {} : { title }),
      descriptions: Object.freeze(descriptions),
    }),
  };
}

/**
 * The description authored for exactly this locale, or `null`.
 *
 * Exact match only. A `de` description is not offered to `de-CH`, and a `de-CH` description is not offered to `de`: a locale tag is a
 * claim about the language and region of the words themselves, and a near-miss reuse would publish the wrong one with confidence.
 */
export function selectUnoSiteDescription(seo: UnoSiteSeo, localeTag: string): string | null {
  return Object.prototype.hasOwnProperty.call(seo.descriptions, localeTag) ? (seo.descriptions[localeTag] ?? null) : null;
}
