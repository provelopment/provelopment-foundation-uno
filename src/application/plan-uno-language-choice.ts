/**
 * Foundation Uno — one explicit language choice, resolved against the publication (`F5`).
 *
 * WHAT THIS IS. The planner behind the one first-party address that records a visitor's explicit choice of language:
 * `/uno-language/<locale-key>/<route-path>`. It answers one question — *which published representation of this Page may that choice name?* — and it
 * answers it only from entries the publication plan already produced.
 *
 * WHY A URL AND NOT A SCRIPT. A choice must work with JavaScript disabled, must not add a second client boundary, and must not make the Page read a
 * cookie. A plain same-origin link to a route handler has all three properties: the handler records the choice and redirects to the representation's
 * canonical path, and the Page it arrived from was never influenced by any state.
 *
 * WHAT IT REFUSES. A locale key the Page is not published in, an unpublished or unlisted representation (neither appears in the plan at all), a
 * locale that belongs to a *different* Site, an ambiguous route path, and any input that is not a plain route path. A refusal is a closed reason, never
 * a nearest match.
 */
import { normalizeUnoRoutePath } from "./plan-uno-site-entry";
import type { UnoDiscoveryEntryView } from "./plan-uno-public-discovery";

/** What one explicit choice resolved to. */
export type UnoLanguageChoice =
  | {
      readonly status: "planned";
      /** The locale the visitor chose, as authored by the publication. */
      readonly localeTag: string;
      /** The same-origin path of that representation, from its canonical URL. */
      readonly path: string;
      readonly pageId: string;
    }
  | {
      readonly status: "refused";
      readonly reason: "choice:input-invalid" | "choice:not-offered" | "choice:ambiguous";
    };

/**
 * The same-origin path of one canonical URL, or `null`.
 *
 * WHY A SINGLE-SLASH GUARANTEE RATHER THAN `url.pathname` ALONE. This value becomes the `Location` of the choice's own `303`, and a browser reads a
 * `Location` as an **address**, not as a path: `//other.example/x` is another origin (protocol-relative), and `\\other.example\x` is the same authority in
 * a spelling some clients normalise. A canonical URL whose path began that way would turn an authorized language choice into a redirect away from the
 * Site it was authorized for. So the only shape this planner returns is a local pathname that begins with exactly one `/`, carries no backslash and no
 * control character. Anything else is refused rather than rewritten.
 */
function pathOf(canonicalUrl: string): string | null {
  try {
    const url = new URL(canonicalUrl);
    const path = url.pathname.length === 0 ? "/" : url.pathname;
    if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return null;
    // Control characters would split a header value; a path that needs one is not an address this product authored.
    for (const character of path) {
      const code = character.codePointAt(0) ?? 0;
      if (code <= 0x1f || code === 0x7f) return null;
    }
    return path;
  } catch {
    return null;
  }
}

/** The locale key of one locale tag: the lowercase path form the router already uses (`de-CH` → `de-ch`). */
export function unoLocalePathKey(localeTag: string): string {
  return localeTag.toLowerCase();
}

/**
 * Resolve one explicit choice.
 *
 * The route path identifies the Page, and the locale key identifies the representation **of that Page**. A page id and a locale that exist but never
 * together — a Page published only in one locale, asked for in another — is refused, because the alternative would be to send the visitor to a
 * different Page and call it the same one.
 */
export function planUnoLanguageChoice(input: {
  readonly entries: readonly UnoDiscoveryEntryView[];
  readonly localeKey: string;
  readonly routePath: string;
  /**
   * The Site the visitor is on, when the control could name it.
   *
   * A version-2 authority publishes the same route path in several Sites — seven of the nine publish `offerings` — so a choice
   * that named only the route path would be ambiguous and refused, and picking one Site would be a choice about Sites that the
   * visitor never made. The Site is the Page's own, taken from the request that resolved it, and it narrows the match to the
   * representation of *this* Page in the chosen locale.
   */
  readonly site?: { readonly facetId: string; readonly siteId: string };
}): UnoLanguageChoice {
  const routePath = normalizeUnoRoutePath(input.routePath);
  const localeKey = input.localeKey.trim().toLowerCase();
  if (routePath === null || !/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/u.test(localeKey)) {
    return { status: "refused", reason: "choice:input-invalid" };
  }

  const scoped =
    input.site === undefined
      ? input.entries
      : input.entries.filter(
          (entry) =>
            entry.site.facetId === input.site!.facetId && entry.site.siteId === input.site!.siteId,
        );
  const matches = scoped.filter(
    (entry) =>
      normalizeUnoRoutePath(entry.routePath) === routePath &&
      unoLocalePathKey(entry.localeTag) === localeKey,
  );
  if (matches.length === 0) return { status: "refused", reason: "choice:not-offered" };

  // Two Sites publishing the same route path in the same locale is ambiguous, and picking one would be a choice the visitor did not make about Sites.
  const owners = new Set(matches.map((entry) => `${entry.site.facetId}/${entry.site.siteId}`));
  if (owners.size > 1) return { status: "refused", reason: "choice:ambiguous" };

  const entry = matches[0];
  if (entry === undefined) return { status: "refused", reason: "choice:not-offered" };
  const path = pathOf(entry.canonicalUrl);
  if (path === null) return { status: "refused", reason: "choice:input-invalid" };

  return Object.freeze({ status: "planned", localeTag: entry.localeTag, path, pageId: entry.pageId });
}

/** The outcome of one choice request against one request authority. */
export type UnoServingLanguageChoiceOutcome =
  | { readonly status: "planned"; readonly choice: Extract<UnoLanguageChoice, { status: "planned" }> }
  | { readonly status: "refused"; readonly reason: string };
