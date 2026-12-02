/**
 * Foundation Uno — the narrow 404 refusal responder (`UNO-WO-095 / R01`).
 *
 * WHY. A root-level catch-all matches every path, so the App Router — not framework unmatched-route handling — owns unknown
 * addresses inside the site tree, and Next 16 renders a `notFound()` raised below a route-group root layout as an RSC-only
 * shell: status 404, but no approved HTML and no `href="/"` in the document. This is the authorized narrow pre-render step
 * that answers *only* an address the same validated serving decision has already refused.
 *
 * IT IS NOT PUBLICATION AUTHORITY. It cannot create a 200, bind a Site, rewrite a source path, trust a forwarded authority,
 * send an open redirect, run a provider call or turn a negative Page positive. It has exactly three outcomes: **continue** to
 * the App Router (which performs all of its own validation and remains the real router, including the alias redirect), **refuse**
 * with the approved 404, or answer a redirect the serving decision already granted with a temporary `307` to that same
 * canonical target (`UNO-WO-099 / R01`). The only bytes it may add to that target are the request's own query, and only when
 * `validateUnoSafeRedirectQuery` accepts them byte for byte; an unprovable or unsafe query becomes the approved 404 rather
 * than a stripped redirect.
 *
 * IT DOES NOT TOUCH THE REST OF THE APPLICATION. `/`, the demonstration tree, Next internals, static assets, the icon, the SEO
 * endpoints and owned media are excluded twice — by the declared matcher and by an explicit guard — so an asset request can
 * never be answered by this responder even if a future matcher edit is too broad.
 */
import { NextResponse, type NextRequest } from 'next/server';

import { UNO_APPROVED_404_HEADERS, UNO_APPROVED_404_HTML } from './config/uno-not-found-response';
import { validateUnoSafeRedirectQuery } from './config/uno-safe-redirect-query';
import { planUnoServingLanguageEntry } from './config/uno-language-entry';
import { resolveUnoServingRequest } from './config/uno-serving';

/** The exact prefixes this responder must never intercept. */
// `/api` is a route-handler surface, not a Page surface: a handler answers its own GET with its own semantics, exactly as it
// already answers a write. The responder must not stand between a handler and its caller.
// `/og` is a generated asset surface (`F3`): the card route performs the *same* serving decision on the Page path it names, and a
// refused, unpublished or unlisted Page answers its own 404 there. Standing this responder in front of it would have refused every
// card before the route could make that decision, which is how a correct rule applied one layer too early becomes a broken image.
const EXCLUDED_PREFIXES: readonly string[] = Object.freeze([
  '/_next',
  '/uno-media',
  '/.well-known',
  '/api',
  '/og',
  // `F5`: the one address that records an explicit language choice. It is a route handler that performs its own publication check and its
  // own refusal, so the responder must not stand in front of it — exactly as `/api` and `/og` are not.
  '/uno-language',
  '/uno-theme',
  '/uno-layout',
]);

/** The exact paths this responder must never intercept. */
const EXCLUDED_PATHS: readonly string[] = Object.freeze([
  '/',
  '/robots.txt',
  '/sitemap.xml',
  '/icon.svg',
  '/favicon.ico',
  '/apple-icon.png',
  '/manifest.webmanifest',
]);

/** One file extension of a real static asset: such a request belongs to the asset pipeline, not to a Page. */
const ASSET_FILE = /\.[a-z0-9]{2,5}$/u;

/**
 * `F6.13`, completed by `RR3-BR1`: the branding zone is a prefix this responder **owns entirely**.
 *
 * `public/brand/` is a public directory, so the static pipeline would deliver any file placed there verbatim and unexamined. Two
 * separate rules therefore apply to every GET/HEAD under `/brand`:
 *
 *  - a **qualifying** flat file name — one path segment, lower-case, an ordinary extension — is rewritten to `/api/brand/<file>`, the
 *    route that proves the bytes;
 *  - **everything else** in the namespace is refused here, before the asset pipeline can reach a file. The earlier version mediated only
 *    the qualifying shape and let the rest keep its default behaviour, which meant a nested path, an unlisted extension or a document
 *    dropped beside the artwork was still served — unproved. Mediation is only complete when the namespace has no unmediated remainder.
 */
const BRAND_PREFIX = '/brand';
const BRAND_ASSET = /^\/brand\/([a-z0-9][a-z0-9._-]{0,63})$/u;

/**
 * One refused branding address: a real 404 with no body.
 *
 * A caller here asked for an asset, so an HTML document would be the wrong answer even as a refusal. `default-src 'none'; sandbox`
 * makes the response inert if a browser is nevertheless told to render it, and `no-store` keeps a refusal from outliving the request.
 */
function brandRefusal(): NextResponse {
  return new NextResponse(null, {
    status: 404,
    headers: {
      'cache-control': 'no-store',
      'content-security-policy': "default-src 'none'; sandbox",
      'x-content-type-options': 'nosniff',
    },
  });
}

/** Whether this request is outside the responder's remit. */
function isOutsideRemit(pathname: string): boolean {
  if (EXCLUDED_PATHS.includes(pathname)) return true;
  if (EXCLUDED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) return true;
  if (ASSET_FILE.test(pathname)) return true;
  return pathname.startsWith('/_');
}

/** The approved refusal response: static HTML, a real 404, never cached and never indexed. */
function approvedRefusal(): NextResponse {
  return new NextResponse(UNO_APPROVED_404_HTML, { status: 404, headers: { ...UNO_APPROVED_404_HEADERS } });
}

/**
 * The raw query suffix this very request carried, including its leading `?`, or `""` when it carried none.
 *
 * The request URL is the least privileged surface that still holds the original bytes: no forwarded header, cookie,
 * environment value or request authority participates, and nothing here decides a destination. A fragment appearing in a
 * server-side request URL means the bytes cannot be proven to be the request's own, so `null` is returned and the caller
 * refuses instead of guessing.
 */
function rawQueryOf(requestUrl: string): string | null {
  const start = requestUrl.indexOf('?');
  if (start < 0) return '';
  if (requestUrl.indexOf('#') >= 0) return null;
  return requestUrl.slice(start);
}

/**
 * Answer one request with the decision the validated serving resolver already made.
 *
 * A `page` decision is passed to the App Router untouched — the edge adds no redirect and reads no query into publication.
 * A `redirect` decision becomes one temporary `307` to that accepted canonical location, carrying the request's own query
 * only when the pure validator accepts it **and** only as the suffix of the location the resolver already produced; an
 * unprovable or unsafe query refuses with the approved 404 rather than being stripped into a successful redirect.
 */
async function decide(request: NextRequest, pathname: string): Promise<NextResponse> {
  const decision = await resolveUnoServingRequest({ host: request.headers.get('host') ?? '', pathname });
  // `serving:authority-unavailable` means this responder could not read the declarations, not that the address is unpublished. A
  // platform bundles this responder separately from the Page, and a bundling omission must never become an outage: continuing leaves
  // the Page — which owns the same decision and the same declarations — as the authority, and its own 404 is still a real 404.
  if (decision.kind === 'refused') {
    if (decision.reason === 'serving:authority-unavailable') return NextResponse.next();
    // `F5`: an address that names no locale may still be an **entry** into a published Page. Whether it is, is decided from the publication plan
    // alone — this responder reads no cookie and no `Accept-Language`, so it can say "this path is a Page, let the document resolve the visitor's
    // preference" without becoming a negotiation authority. A path that is not a Page is still refused here, before any document renders.
    const entry = await planUnoServingLanguageEntry(request.headers.get('host') ?? '', pathname);
    return entry.status === 'planned' ? NextResponse.next() : approvedRefusal();
  }
  if (decision.kind === 'page') return NextResponse.next();

  const rawQuery = rawQueryOf(request.url);
  if (rawQuery === null) return approvedRefusal();
  const safeQuery = validateUnoSafeRedirectQuery(rawQuery);
  if (safeQuery.status !== 'accepted') return approvedRefusal();

  return new NextResponse(null, {
    status: 307,
    headers: {
      location: `${decision.location}${safeQuery.query}`,
      'cache-control': 'no-store',
    },
  });
}

/**
 * Answer an address the validated serving decision has refused with the approved 404, an authorized redirect with its
 * temporary canonical target, and let everything else through.
 *
 * A non-read method is passed straight on so the App Router answers it with its own semantics. The decision is the *same*
 * function the document, metadata and route use, so the responder cannot disagree with the Page about who owns an address.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  // `F6.13`: branding delivery is decided before anything else and before the asset pipeline can reach the file. A brand name is rewritten to
  // the route that proves the bytes, so a hostile or malformed file in `public/brand/` is never handed over — and never even reaches the
  // refusal logic below, which knows nothing about assets.
  //
  // The target is the request's own URL *cloned* and given a fixed pathname, with its query and fragment cleared: the brand token is the only
  // caller-influenced part and it is a validated flat file name, so nothing of the caller's reaches the target address. No URL is constructed
  // from string parts here, which is why this responder still builds no address of its own.
  if (request.method === 'GET' || request.method === 'HEAD') {
    if (pathname === BRAND_PREFIX || pathname.startsWith(`${BRAND_PREFIX}/`)) {
      const brand = BRAND_ASSET.exec(pathname);
      // A name this build does not admit is refused here: no static fall-through, no directory listing, no unproved bytes.
      if (brand === null) return brandRefusal();
      const target = request.nextUrl.clone();
      target.pathname = `/api/brand/${brand[1]}`;
      target.search = '';
      target.hash = '';
      return NextResponse.rewrite(target);
    }
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') return NextResponse.next();

  if (isOutsideRemit(pathname)) return NextResponse.next();

  return decide(request, pathname);
}

/** Skip the responder for everything it must not own, before it even runs. */
export const config = {
  matcher: ['/((?!_next/|uno-media/|api/|robots\\.txt|sitemap\\.xml|icon\\.svg).*)'],
};
