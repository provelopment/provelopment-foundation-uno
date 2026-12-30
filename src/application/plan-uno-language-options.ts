/**
 * Foundation Uno — the language destinations one Page actually offers (`F4`).
 *
 * WHAT THIS IS. The one pure planner that turns a Page's own discovery entry into the list a language selector may render: the representation
 * being served, plus each public alternate the same plan produced, each with its canonical href and the name its **own** dictionary gives that
 * language.
 *
 * WHAT IT REFUSES. It cannot add a destination the plan did not produce, deduplicate one locale into another, borrow a name from a different
 * locale, or invent a name for a locale no dictionary describes (the tag itself is then shown — visibly plain, never a guess). It cannot see an
 * unlisted representation, because an unlisted Page advertises no alternate at all.
 *
 * WHAT IT ADDS (`OWNER-LIVE-06` AC2). When two offered locales would show the same word — an adopter's older catalogue naming both `en-GB`
 * and `en-US` “English” — the shared resolver qualifies only those entries with the localized name of their own region, so a visitor can tell
 * them apart without meeting a technical tag. A unique authored name is passed through exactly as authored.
 *
 * WHAT IT IS NOT. It is not a router and not a preference: every href is a canonical URL the publication already proved, and the caller decides
 * only how to mark the visitor's preference among them.
 */

import { resolveUnoLanguageLabels } from "../core/i18n/uno-dictionary";

/** One destination a selector may render. */
export interface UnoSiteLanguageEntry {
  readonly localeTag: string;
  readonly href: string;
  /** The language's own name, from its own dictionary; the tag itself when no dictionary describes it. */
  readonly name: string;
}

/** The inputs: the served representation and the plan's alternates for the same Page. */
export interface UnoSiteLanguageOptionsInput {
  readonly currentLocaleTag: string;
  readonly currentHref: string;
  readonly alternates: readonly { readonly localeTag: string; readonly href: string }[];
  /** The dictionary endonym of one locale, or `null` when no dictionary describes it. */
  readonly endonymOf: (localeTag: string) => string | null;
}

/** A locale tag this planner will accept as a destination. */
const LOCALE_TAG = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u;

/** One href this planner will accept: absolute, and free of whitespace and markup characters. */
function isDestinationHref(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > 2048) return false;
  if (!/^https?:\/\/[^\s"<>`]+$/u.test(value)) return false;
  try {
    const url = new URL(value);
    return url.username === "" && url.password === "" && url.hash === "";
  } catch {
    return false;
  }
}

/**
 * Plan the destinations of one Page.
 *
 * The served representation is always first, so a reader meets the language they are in before the others; the rest follow in tag order, which
 * is stable across Pages and requires no locale-name comparison.
 */
export function planUnoLanguageOptions(input: UnoSiteLanguageOptionsInput): readonly UnoSiteLanguageEntry[] {
  const nameOf = (localeTag: string): string => {
    try {
      const name = input.endonymOf(localeTag);
      return name !== null && name.length > 0 && name.length <= 64 ? name : localeTag;
    } catch {
      return localeTag;
    }
  };

  const offered: { readonly localeTag: string; readonly href: string; readonly name: string }[] = [];
  const seen = new Set<string>();
  const add = (localeTag: string, href: string): void => {
    if (!LOCALE_TAG.test(localeTag) || !isDestinationHref(href)) return;
    if (seen.has(localeTag)) return;
    seen.add(localeTag);
    offered.push({ localeTag, href, name: nameOf(localeTag) });
  };

  add(input.currentLocaleTag, input.currentHref);
  const alternates = [...input.alternates].sort((left, right) => left.localeTag.localeCompare(right.localeTag));
  for (const alternate of alternates) add(alternate.localeTag, alternate.href);

  // Names are resolved together, because a collision is a property of the whole set: one locale alone can never be a duplicate.
  const labels = resolveUnoLanguageLabels(offered.map(({ localeTag, name }) => ({ localeTag, name })));
  return Object.freeze(
    offered.map(({ localeTag, href, name }) =>
      Object.freeze({ localeTag, href, name: labels.get(localeTag) ?? name }),
    ),
  );
}
