/**
 * Foundation Uno — the visitor's language preference (`F4`).
 *
 * WHAT THIS IS. One pure resolver for the two signals a visitor can carry without naming a locale in the address: a saved choice (a first-party
 * cookie) and the `Accept-Language` header. It answers one question — *which of this Page's already-published locales would this visitor prefer?*
 * — and it answers it only with identities the publication already produced.
 *
 * WHAT IT CANNOT DO. It cannot choose a locale for a Page, redirect one address to another, discover an unlisted representation, borrow a
 * sibling Site's locale, or create a locale. Its output is a **preference among offered destinations**, used to order and mark the language
 * selector; the served locale is still whatever the address names. That separation is what keeps a saved preference from becoming a routing
 * authority.
 *
 * HOW A HEADER IS MAPPED. `Accept-Language` is a list of language ranges with optional qualities. A range is matched against the offered locales
 * by the **declared** short-locale mapping the Site authored (`languagePreferences`, e.g. `en` → `en-001`) and by exact tag, never by truncating a
 * region off an offered locale: `de-CH` is not offered `de`, and `de` does not select `de-CH` by guesswork. A range that matches nothing is simply
 * not a preference, and the caller falls back to the declared default.
 */

/** One offered destination: a locale tag this Page is genuinely published in, and its href. */
export interface UnoLanguageDestination {
  readonly localeTag: string;
  readonly href: string;
}

/** What the resolver decided, and why. */
export type UnoLanguagePreference =
  | { readonly status: "saved"; readonly localeTag: string }
  | { readonly status: "header"; readonly localeTag: string }
  | { readonly status: "default"; readonly localeTag: string }
  | { readonly status: "none" };

/** Declared bounds. Each refuses rather than truncating. */
export const UNO_LANGUAGE_PREFERENCE_LIMITS = Object.freeze({
  cookieLength: 256,
  headerLength: 1024,
  ranges: 32,
});

/** The cookie name a saved choice is stored under. First-party, non-tracking, and read only for this one purpose. */
export const UNO_LANGUAGE_COOKIE = "uno-language";

/** One `Accept-Language` language range: a language with optional subtags. `*` names no destination and is not a range here. */
const RANGE_TAG = /^[a-z]{1,3}(?:-[a-z0-9]{1,8})*$/u;

/**
 * A quality value, exactly as RFC 9110 spells it: `0`, `0.` with up to three digits, `1`, or `1.` with up to three zeroes.
 *
 * A weight outside this shape is **malformed**, not a number to be coerced. `q=2`, `q=banana`, `q=1.0001` and `q=-1` are refused as weights, so a
 * header cannot promote a range by writing nonsense where a preference goes.
 */
const RANGE_QUALITY = /^(?:0(?:\.\d{1,3})?|1(?:\.0{1,3})?)$/u;


/** Read one cookie value from a `Cookie` header, or `null` when it is absent, duplicated or malformed. */
export function readUnoLanguageCookie(header: unknown): string | null {
  if (typeof header !== "string" || header.length === 0 || header.length > 4096) return null;
  let found: string | null = null;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() !== UNO_LANGUAGE_COOKIE) continue;
    // Two values for one preference are two intentions; neither may be honoured.
    if (found !== null) return null;
    const value = part.slice(separator + 1).trim();
    if (value.length === 0 || value.length > UNO_LANGUAGE_PREFERENCE_LIMITS.cookieLength) return null;
    found = value;
  }
  return found;
}


/**
 * The one offered locale a saved value names, or `null`.
 *
 * The saved value must be an offered locale tag, or one of the **declared** short-locale keys that maps onto one. It is never interpreted as a
 * language and expanded into whatever region happens to exist.
 */
function savedLocale(
  value: string,
  offered: readonly UnoLanguageDestination[],
  declared: Readonly<Record<string, string>>,
): string | null {
  const exact = offered.find((destination) => destination.localeTag.toLowerCase() === value.toLowerCase());
  if (exact !== undefined) return exact.localeTag;
  const mapped = declared[value.toLowerCase()];
  if (mapped === undefined) return null;
  return offered.find((destination) => destination.localeTag === mapped)?.localeTag ?? null;
}

/** One parsed range: its tag, and its quality — or `null` when the weight was malformed and the range cannot be ranked at all. */
interface UnoLanuageRange {
  readonly tag: string;
  readonly quality: number | null;
}

/**
 * Parse one `Accept-Language` member.
 *
 * The tag is the first parameter; the weight is the **first** `q` parameter. Any other parameter is irrelevant to a preference and is ignored, so
 * `de;level=1` is still `de`. A malformed weight does not become `1` and does not become `0`: the whole range becomes unrankable, because a
 * preference the visitor expressed in bytes we cannot read is not a preference we may promote.
 */
function parseRange(raw: string): UnoLanuageRange | null {
  const members = raw.split(";");
  const tag = (members[0] ?? "").trim().toLowerCase();
  if (!RANGE_TAG.test(tag)) return null;
  let quality: number | null = 1;
  for (const member of members.slice(1)) {
    const separator = member.indexOf("=");
    if (separator < 0) continue;
    if (member.slice(0, separator).trim().toLowerCase() !== "q") continue;
    const weight = member.slice(separator + 1).trim().toLowerCase();
    quality = RANGE_QUALITY.test(weight) ? Number(weight) : null;
    break;
  }
  return { tag, quality };
}

/** The offered locales one header names, in quality order, with ties kept in the order the visitor wrote them. */
function headerLocales(
  header: string,
  offered: readonly UnoLanguageDestination[],
  declared: Readonly<Record<string, string>>,
): readonly string[] {
  const ranked: { readonly tag: string; readonly quality: number; readonly index: number }[] = [];
  const ranges = header.split(",").slice(0, UNO_LANGUAGE_PREFERENCE_LIMITS.ranges);
  for (const [index, raw] of ranges.entries()) {
    const parsed = parseRange(raw.trim());
    if (parsed === null || parsed.quality === null || parsed.quality <= 0) continue;
    const range = parsed.tag;
    // A declared short-locale mapping wins over a bare language match, because the Site said which locale that key means.
    const mapped = declared[range];
    const candidate =
      mapped !== undefined
        ? offered.find((destination) => destination.localeTag === mapped)
        : offered.find((destination) => destination.localeTag.toLowerCase() === range);
    if (candidate === undefined) continue;
    if (ranked.some((entry) => entry.tag === candidate.localeTag)) continue;
    ranked.push({ tag: candidate.localeTag, quality: parsed.quality, index });
  }
  ranked.sort((left, right) => right.quality - left.quality || left.index - right.index);
  return Object.freeze(ranked.map((entry) => entry.tag));
}

/**
 * Resolve the visitor's preference among the destinations this Page actually offers.
 *
 * Order of authority, and nothing else: an explicit saved choice, then the header, then the declared default. A saved choice that names nothing
 * offered is **ignored rather than forced** — a stale cookie must not outrank a header the visitor did not change, and it must never name a locale
 * this Page does not publish.
 */
export function resolveUnoLanguagePreference(input: {
  readonly offered: readonly UnoLanguageDestination[];
  /** The Site's declared short-locale mapping (`languagePreferences`), used only to interpret a key, never to invent a locale. */
  readonly declared: Readonly<Record<string, string>>;
  readonly defaultLocale: string;
  readonly cookie: unknown;
  readonly acceptLanguage: unknown;
}): UnoLanguagePreference {
  const offered = input.offered;
  if (offered.length === 0) return { status: "none" };

  const saved = readUnoLanguageCookie(input.cookie);
  if (saved !== null) {
    const resolved = savedLocale(saved, offered, input.declared);
    if (resolved !== null) return { status: "saved", localeTag: resolved };
  }

  if (
    typeof input.acceptLanguage === "string" &&
    input.acceptLanguage.length <= UNO_LANGUAGE_PREFERENCE_LIMITS.headerLength
  ) {
    const ranked = headerLocales(input.acceptLanguage, offered, input.declared);
    const first = ranked[0];
    if (first !== undefined) return { status: "header", localeTag: first };
  }

  const declaredDefault = offered.find((destination) => destination.localeTag === input.defaultLocale);
  return declaredDefault === undefined
    ? { status: "none" }
    : { status: "default", localeTag: declaredDefault.localeTag };
}
