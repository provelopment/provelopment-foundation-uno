/**
 * Foundation Uno — the social-preview image decision (`F3`).
 *
 * WHAT THIS IS. The closed value a social card may carry, and the two honest ways to arrive at one: an **authored** image, which is an
 * owned asset already resolved for this Page, and a **generated** one, which is a card describing this accepted Page and nothing else. Both
 * are described by the same value — absolute URL, real dimensions, and the alternative text a screen-reader user of the card would hear —
 * so a consumer never has to ask which kind it got.
 *
 * WHY THE GENERATED CARD IS A DESCRIPTOR. The route that renders it must be able to state what it will draw *before* drawing it, and the
 * metadata must state the same thing. Keeping the inputs here means the two cannot disagree: the route reads the descriptor, the metadata
 * reads the descriptor, and the alt text is composed once.
 *
 * WHAT IT REFUSES. No substitution. A generated card is built from *this* Page's own title and *this* Site's own authored title in *this*
 * Page's own locale; when the accepted Page cannot supply them the card is still truthful about what it can say. There is no path here
 * that swaps in another Site's name, another locale's text, or a default brand: an unauthenticated fallback is how a preview ends up
 * advertising something the Site never published.
 *
 * WHAT IT IS NOT. It reads no file, no asset, no request and no clock; it does not fetch an image, resize one, or know that a renderer
 * exists. It also cannot widen publication: a caller only builds one for a Page whose delivery already accepted the request.
 */

/** Rendering dimensions of a generated social card. The OpenGraph "large" shape every network crops predictably. */
export const UNO_OPEN_GRAPH_IMAGE_SIZE = Object.freeze({ width: 1200, height: 630 });

/** One social image, fully described. */
export interface UnoOpenGraphImage {
  /** Absolute HTTPS URL. A relative locator would be resolved by each network against its own idea of the site. */
  readonly url: string;
  /** What the image says, for a visitor who cannot see it. Never empty, never the URL. */
  readonly alt: string;
  readonly width: number;
  readonly height: number;
}

/** The generated card's own inputs: exactly the facts the route needs to draw it and the alt text needs to describe it. */
export interface UnoGeneratedCardInput {
  readonly pageTitle: string;
  readonly siteTitle: string | null;
  readonly localeTag: string;
}

/** The one route prefix a generated card lives under. A static first segment, so no locale can shadow it. */
export const UNO_GENERATED_CARD_PREFIX = "og";

/**
 * The generated card's path for one Page pathname.
 *
 * `/og/<Page path>` — the same path the Page is served at, under one static prefix. Deriving it from the *canonical* path rather than from
 * the request means two authorities serving the same Page still name two cards, each under its own origin.
 */
export function unoGeneratedCardPath(pagePathname: string): string {
  const path = pagePathname.startsWith("/") ? pagePathname : `/${pagePathname}`;
  return `/${UNO_GENERATED_CARD_PREFIX}${path === "/" ? "" : path}`;
}

/** The absolute URL of one generated card, from the origin the canonical URL already established. */
export function unoGeneratedCardUrl(canonicalUrl: string, pagePathname: string): string {
  const origin = new URL(canonicalUrl).origin;
  return `${origin}${unoGeneratedCardPath(pagePathname)}`;
}

/**
 * The alternative text of one card.
 *
 * It names what the card actually shows: the Page, the Site when the Site has a name of its own, and the region of the language it is written
 * in. A card whose Site title is the Page title says that name once — repeating it would describe two things where the publication has one.
 */
export function unoGeneratedCardAlt(input: UnoGeneratedCardInput): string {
  const owner = input.siteTitle === null || input.siteTitle === input.pageTitle ? "" : `${input.siteTitle}: `;
  return `${owner}${input.pageTitle} (${input.localeTag})`;
}
