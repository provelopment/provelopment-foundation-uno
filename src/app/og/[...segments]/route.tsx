/**
 * Foundation Uno — the generated social card (`F3`).
 *
 * WHAT THIS IS. One route that draws the OpenGraph image of an accepted published Page: the Site's authored title, the Page's own title and
 * the locale of the representation being served — the same three facts the metadata states, read from the same projection, so the card and
 * its `<meta>` tags cannot disagree.
 *
 * WHAT IT WILL NOT DO. It does not fetch an image, a font from a network, a remote style or a provider. It renders `this` Page under `this`
 * authority: the request is placed exactly as the Page itself is placed, and an address that is not an accepted **public** Page of a bound
 * Site is a genuine 404 — never a card, never a Home fallback, never another Site's name. An unlisted Page gets no card at all, because a
 * second crawlable URL carrying its title would be the index entry its owner withheld.
 *
 * WHY IT IS A ROUTE AND NOT A BUILD ARTEFACT. The card depends on the request authority: two authorities serving one Page name two different
 * canonical origins, and a build-time image would have to choose one of them. Rendering per request keeps the card's identity derived from
 * the publication it describes.
 */
import { ImageResponse } from "next/og";

import { UNO_OPEN_GRAPH_IMAGE_SIZE } from "../../../core/seo/uno-open-graph-image";
import { readUnoServingSeoFacts } from "../../../config/uno-seo-facts";
import { readSiteRequest, resolveSiteRequest } from "../../(site)/[...segments]/layout";

/** Every request is decided from the committed authority on its own terms. */
export const dynamic = "force-dynamic";

/** One card, or a real 404. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ segments?: readonly string[] }> },
): Promise<Response> {
  const resolved = await params;
  // The route's own dynamic segment is exactly the Page's path below the root, so the card and the Page are placed by one function.
  const request = await readSiteRequest(Promise.resolve({ segments: resolved.segments ?? [] }));
  const decision = await resolveSiteRequest(request.host, request.pathname);
  if (decision.kind !== "page" || !decision.page.delivery.public) return new Response(null, { status: 404 });

  const { page } = decision;
  const seo = readUnoServingSeoFacts(page, decision.media);
  const title = page.document.title;
  const site = seo.siteTitle;

  return new ImageResponse(
    (
      <div
        style={{
          alignItems: "flex-start",
          backgroundColor: "#0b0b0c",
          color: "#f5f5f4",
          display: "flex",
          flexDirection: "column",
          fontFamily: "sans-serif",
          height: "100%",
          justifyContent: "space-between",
          padding: "72px",
          width: "100%",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          {site === null ? null : (
            <div style={{ color: "#a8a29e", fontSize: 34, letterSpacing: 1, textTransform: "uppercase" }}>{site}</div>
          )}
          <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.1, marginTop: 24 }}>{title}</div>
        </div>
        <div style={{ color: "#a8a29e", fontSize: 30 }}>
          {/* `F4`: the card says what the metadata says. The resolved description is the Page's own, else the Site's sentence for this
              exact locale — the same precedence `buildUnoPageMetadataView` applies — and the locale alone is the last resort. */}
          {page.document.description ?? seo.siteDescription ?? page.identity.localeTag}
        </div>
      </div>
    ),
    {
      width: UNO_OPEN_GRAPH_IMAGE_SIZE.width,
      height: UNO_OPEN_GRAPH_IMAGE_SIZE.height,
      // The card is derived from one authority and one Page, so it is never shared between them.
      headers: { "cache-control": "public, max-age=0, must-revalidate" },
    },
  );
}
