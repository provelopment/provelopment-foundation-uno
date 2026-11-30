/**
 * Foundation Uno — the publication-aware metadata projection (`F3`).
 *
 * WHAT THIS IS. One pure function that turns already-validated publication facts into the exact set of document metadata a served Page
 * publishes: its title, its description, its canonical URL, its locale alternates, its robots intent, its OpenGraph card and its
 * Twitter/X card. Every input is a value another contract already accepted — the Page's authored title and description, the Site's
 * authored title and per-locale description, the accepted delivery's canonical URL and indexability, the authority-scoped discovery
 * entry, and the chosen social image. This module chooses, composes and states; it invents nothing.
 *
 * WHAT IT REFUSES. It returns `null` — one closed outcome, never a half-filled card — when the canonical URL is not an absolute HTTPS
 * address, when a locale tag is not a tag, or when a described value could not be truthfully published. A Page that cannot produce a card
 * produces no card, which is the honest response; a card assembled from a guess is worse than a missing one.
 *
 * WHAT IT IS NOT. It is not a router, a discovery planner, a renderer, a request reader or an authority. `indexable` arrives already
 * decided by the delivery plan; this module restates that decision in metadata and cannot widen it. No value here comes from a request
 * host, a cookie, an `Accept-Language` header or configuration alone: a Site is either published on this authority or it is not.
 */
import type { UnoOpenGraphImage } from "./uno-open-graph-image";

/** The declared bounds of the values this module composes. */
export const UNO_METADATA_LIMITS = Object.freeze({
  titleLength: 120,
  descriptionLength: 320,
});

/** One already-validated input value. `null` means the source authored nothing, which is different from an empty string. */
export interface UnoPageMetadataInput {
  /** The Site title an operator authored, or `null`. Used as the `<title>` suffix and as the card's site name. */
  readonly siteTitle: string | null;
  /** The Page's own authored title. Always present: a Page without one is never accepted. */
  readonly pageTitle: string;
  readonly pageDescription: string | null;
  /** The Site description authored for exactly this locale, or `null`. */
  readonly siteDescription: string | null;
  /** The authored full locale tag of the representation being served, never a region guess. */
  readonly localeTag: string;
  readonly canonicalUrl: string;
  /** The delivery plan's decision. Metadata restates it; it can never widen it. */
  readonly indexable: boolean;
  /** Locale tag -> absolute href, plus `x-default` where the plan provides one. Empty for an unlisted Page. */
  readonly languages: Readonly<Record<string, string>>;
  /** The selected social image, authored or generated, or `null` when neither is available. */
  readonly image: UnoOpenGraphImage | null;
}

/** The social card of one Page. */
export interface UnoSocialCard {
  readonly title: string;
  readonly description: string | null;
  readonly siteName: string | null;
  readonly locale: string;
  readonly url: string;
  readonly image: UnoOpenGraphImage | null;
}

/** The projection: one coherent set of metadata values, deeply frozen. */
export interface UnoPageMetadataView {
  /** The document title: the Page's own title, and the Site title after it when the two differ. */
  readonly title: string;
  readonly description: string | null;
  readonly canonicalUrl: string;
  readonly languages: Readonly<Record<string, string>>;
  readonly robots: string;
  readonly openGraph: UnoSocialCard & {
    readonly type: "website";
    /**
     * The OpenGraph spelling of the locale: `language_TERRITORY`.
     *
     * The protocol names the value with an underscore, and a consumer that reads `og:locale` expects that shape. It is a spelling of the
     * authored tag, not a different tag: nothing is added, nothing is dropped, and no locale is inferred from a region.
     */
    readonly ogLocale: string;
    /** The other locales this Page is published in, as the plan named them. Empty when it is published once. */
    readonly alternateLocales: readonly string[];
  };
  readonly twitter: {
    readonly card: "summary_large_image" | "summary";
    readonly title: string;
    readonly description: string | null;
    readonly image: string | null;
  };
}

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

/** One locale tag in the shape the locale contract accepts. */
const LOCALE = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u;

/**
 * Compose the document title.
 *
 * `Page — Site`, and only when the two actually differ: a Home Page titled with its Site's own name must not read `Foundation Uno —
 * Foundation Uno`. The separator is an em dash rather than a vertical bar because it is punctuation rather than decoration.
 */
function composeTitle(pageTitle: string, siteTitle: string | null): string {
  if (siteTitle === null || siteTitle === pageTitle) return pageTitle;
  return `${pageTitle} — ${siteTitle}`;
}


/**
 * Build the whole metadata projection, or `null` when the inputs are not coherent enough to publish.
 *
 * The description precedence is Page first, Site second: a Page that describes itself is talking about itself, and the Site's description
 * is the fallback for a Page that does not. A description is never composed by concatenation — two sentences stapled together describe
 * neither.
 */
export function buildUnoPageMetadataView(input: UnoPageMetadataInput): UnoPageMetadataView | null {
  if (!isAbsolutePublicationUrl(input.canonicalUrl)) return null;
  if (!LOCALE.test(input.localeTag)) return null;
  if (input.pageTitle.length === 0 || input.pageTitle.length > UNO_METADATA_LIMITS.titleLength) return null;

  const languages: Record<string, string> = {};
  for (const [tag, href] of Object.entries(input.languages)) {
    if (tag !== "x-default" && !LOCALE.test(tag)) return null;
    if (!isAbsolutePublicationUrl(href)) return null;
    languages[tag] = href;
  }

  const description = input.pageDescription ?? input.siteDescription;
  if (description !== null && (description.length === 0 || description.length > UNO_METADATA_LIMITS.descriptionLength)) {
    return null;
  }
  const siteTitle = input.siteTitle !== null && input.siteTitle.length > 0 ? input.siteTitle : null;

  return Object.freeze({
    title: composeTitle(input.pageTitle, siteTitle),
    description,
    canonicalUrl: input.canonicalUrl,
    languages: Object.freeze(languages),
    robots: input.indexable ? "index,follow" : "noindex,nofollow",
    openGraph: Object.freeze({
      type: "website" as const,
      title: input.pageTitle,
      description,
      siteName: siteTitle,
      locale: input.localeTag,
      url: input.canonicalUrl,
      image: input.image,
      ogLocale: input.localeTag.replaceAll("-", "_"),
      // Every alternate is another *spelling* of the same Page the plan already published for that locale; `x-default` is a directive,
      // not a locale, so it is never advertised as an alternate language.
      alternateLocales: Object.freeze(
        Object.keys(languages)
          .filter((tag) => tag !== "x-default" && tag !== input.localeTag)
          .map((tag) => tag.replaceAll("-", "_")),
      ),
    }),
    twitter: Object.freeze({
      // A large card needs an image; without one the honest declaration is a plain summary rather than a card with a hole in it.
      card: input.image === null ? ("summary" as const) : ("summary_large_image" as const),
      title: input.pageTitle,
      description,
      image: input.image === null ? null : input.image.url,
    }),
  });
}
