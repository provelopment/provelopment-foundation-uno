/**
 * Foundation Uno — the locale-less entry into a published Site (`F5`).
 *
 * WHAT THIS IS. One pure planner for an address that names **no locale**: `/about`, `/components`. It answers the only question such an address can
 * honestly ask — *in which of this Page's published locales may it be entered?* — by listing the representations the publication plan already
 * produced, and by naming the Site's declared default.
 *
 * WHAT IT IS NOT. It cannot create a destination, cannot read a cookie or a header, and cannot choose. Choosing belongs to the caller that holds the
 * visitor's preference (`resolveUnoLanguagePreference`); this planner only says what is available and which answer is the declared default. An address
 * that names a locale never comes here at all, which is what keeps an explicit URL authoritative.
 */
import type { UnoDiscoveryEntryView } from "./plan-uno-public-discovery";

/** One destination a locale-less address may be entered at. */
export interface UnoEntryDestination {
  readonly localeTag: string;
  /** The same-origin path of that representation, taken from its canonical URL. */
  readonly path: string;
}

/** What a locale-less address resolved to. */
export type UnoSiteEntry =
  | {
      readonly status: "planned";
      readonly pageId: string;
      readonly routePath: string;
      readonly destinations: readonly UnoEntryDestination[];
      /** The Site's declared default locale, when that Site publishes this Page in it. */
      readonly defaultLocale: string | null;
      /** The Site's declared short-locale mapping, used only to interpret a preference key. */
      readonly languagePreferences: Readonly<Record<string, string>>;
    }
  | { readonly status: "none"; readonly reason: "entry:not-a-page" | "entry:ambiguous" | "entry:input-invalid" };

/** A route path as this planner compares it: lowercased, no surrounding slashes, `""` for the Home Page. */
export function normalizeUnoRoutePath(value: string): string | null {
  if (value.length > 512) return null;
  const trimmed = value.replace(/^\/+|\/+$/gu, "").toLowerCase();
  if (/[^a-z0-9/._~-]/u.test(trimmed)) return null;
  if (trimmed.split("/").some((segment) => segment === "." || segment === "..")) return null;
  return trimmed;
}

/** The same-origin path of one canonical URL, or `null` when it is not one. */
function pathOf(canonicalUrl: string): string | null {
  try {
    const url = new URL(canonicalUrl);
    return url.pathname.length === 0 ? "/" : url.pathname;
  } catch {
    return null;
  }
}

/**
 * Plan the entry for one locale-less route path.
 *
 * One Site owns a route path per locale, so a path that two Sites claim is **ambiguous** rather than resolved by order: sending a visitor to whichever
 * Site happened to be planned first is exactly the kind of silent substitution this product refuses elsewhere.
 */
export function planUnoSiteEntry(input: {
  readonly entries: readonly UnoDiscoveryEntryView[];
  readonly routePath: string;
}): UnoSiteEntry {
  const routePath = normalizeUnoRoutePath(input.routePath);
  if (routePath === null) return { status: "none", reason: "entry:input-invalid" };

  const matches = input.entries.filter((entry) => normalizeUnoRoutePath(entry.routePath) === routePath);
  if (matches.length === 0) return { status: "none", reason: "entry:not-a-page" };

  const owners = new Set(matches.map((entry) => `${entry.site.facetId}/${entry.site.siteId}`));
  if (owners.size > 1) return { status: "none", reason: "entry:ambiguous" };

  const destinations: UnoEntryDestination[] = [];
  for (const entry of matches) {
    const path = pathOf(entry.canonicalUrl);
    if (path === null) continue;
    if (destinations.some((destination) => destination.localeTag.toLowerCase() === entry.localeTag.toLowerCase())) continue;
    destinations.push(Object.freeze({ localeTag: entry.localeTag, path }));
  }
  if (destinations.length === 0) return { status: "none", reason: "entry:not-a-page" };

  const first = matches[0];
  if (first === undefined) return { status: "none", reason: "entry:not-a-page" };
  const defaultLocale = destinations.some((destination) => destination.localeTag === first.defaultLocale)
    ? first.defaultLocale
    : null;

  return Object.freeze({
    status: "planned",
    pageId: first.pageId,
    routePath: first.routePath,
    destinations: Object.freeze(destinations),
    defaultLocale,
    languagePreferences: first.languagePreferences,
  });
}

/** The locale-less entry outcome of one request authority. */
export type UnoServingEntryOutcome =
  | { readonly status: "planned"; readonly entry: Extract<UnoSiteEntry, { status: "planned" }> }
  | { readonly status: "none"; readonly reason: string };
