/**
 * Foundation Uno — the one address that records a colour-scheme choice (`F5`).
 *
 * WHAT THIS IS. `GET /uno-theme/<light|dark|auto>/<route-path>`: the destination of the shell's three colour-scheme links when a Site leaves the scheme to
 * the visitor. It records the choice in one first-party cookie and answers `303` back to the address the visitor came from.
 *
 * WHY IT IS SEPARATE FROM THE LANGUAGE ADDRESS. A colour scheme is not a publication fact and names no representation: the return path is a Page the
 * resolver already serves, and it is re-checked here rather than trusted. Nothing else is stored, no identifier is written, and a refused path answers the
 * approved 404 rather than a redirect somewhere plausible.
 *
 * WHY NO COOKIE IS READ HERE. Writing is the whole mechanism. The document that renders next reads it in the shell (`src/app/(site)/[...segments]/layout.tsx`),
 * so the Page itself still reads no cookie and a document's content still cannot vary by one.
 */
import { NextResponse, type NextRequest } from 'next/server';

import { UNO_APPROVED_404_HEADERS, UNO_APPROVED_404_HTML } from '../../../config/uno-not-found-response';
import { unoPreferenceReturnPath } from '../../../config/uno-preference-href';
import { planUnoServingNavigation, resolveUnoServingRequest } from '../../../config/uno-serving';
import { isUnoTheme, unoThemeChoiceOffered } from '../../../core/efs/uno-presentation-shell';
import { readUnoPreferenceIntent } from '../../../core/i18n/uno-preference-intent';

/** One year, path-wide: a preference, not a session. */
const MAX_AGE_SECONDS = 31_536_000;

/** The cookie the shell reads. Named here because this is the only place that writes it. */
const THEME_COOKIE = 'uno-theme';

/** The approved refusal: the same neutral document every other refusal uses. */
function refusal(): NextResponse {
  return new NextResponse(UNO_APPROVED_404_HTML, { status: 404, headers: { ...UNO_APPROVED_404_HEADERS } });
}

/** A `GET` changes nothing: the address exists only to receive a submission. */
export function GET(): NextResponse {
  return new NextResponse(null, {
    status: 405,
    headers: {
      allow: 'POST',
      'cache-control': 'no-store',
      'referrer-policy': 'same-origin',
      'x-robots-tag': 'noindex, nofollow',
    },
  });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ target?: readonly string[] }> },
): Promise<NextResponse> {
  const { target } = await context.params;
  const segments = target ?? [];
  const [first, ...route] = segments;
  // TWO SPELLINGS, ONE DECISION (`OWNER-LIVE-03` §4): the path form keeps the legacy `/uno-theme/<light|dark|auto>/<path>` address working, and
  // `choice` is what the native Display chooser submits, with the chosen value in the form's `target` field. The token is never stored.
  let value: string | undefined = first;
  if (first === 'choice') {
    const form = await request.formData().catch(() => null);
    const chosen = form === null ? null : form.get('target');
    if (typeof chosen !== 'string' || !isUnoTheme(chosen)) return refusal();
    value = chosen;
  }
  if (value === undefined || !isUnoTheme(value)) return refusal();

  // The return path must be an address this authority already serves, or nothing: a colour choice may never become a redirect to a foreign destination.
  const pathname = route.length === 0 ? '/' : `/${route.join('/')}`;
  const decision = await resolveUnoServingRequest({ host: request.headers.get('host') ?? '', pathname });
  if (decision.kind !== 'page') return refusal();

  // THE SITE MUST HAVE OFFERED IT (`OWNER-LIVE-03` §4). Only an `auto` Site leaves the scheme to the visitor; a Site that authored `light` or
  // `dark` publishes no control, so recording a scheme here would store a value its own document must ignore — and would honour silently if the
  // Site ever became `auto`, on behalf of a visitor who never made the choice there.
  const navigation = await planUnoServingNavigation({
    host: request.headers.get('host') ?? '',
    site: { facetId: decision.page.identity.facetId, siteId: decision.page.identity.siteId },
    localeTag: decision.page.identity.localeTag,
    pageId: decision.page.identity.pageId,
    pathname: decision.page.identity.pathname,
  });
  if (navigation.status !== 'planned' || !unoThemeChoiceOffered(navigation.plan.theme)) return refusal();
  // The Page's own address, prefix and locale included. `identity.pathname` is spelled inside its Site, so on a version-2
  // authority it names the *entry* Site's Page and would move a visitor off the Site they were reading.
  const returnPath = unoPreferenceReturnPath(decision.page.delivery.canonicalUrl);
  if (returnPath === null) return refusal();

  // The destination is the Page's own path rather than an absolute URL from the runtime's origin: `request.nextUrl.origin` is `http://localhost:<port>`
  // behind a direct server whatever host the visitor used, so an absolute redirect crossed to a host that does not hold the cookie this response sets.
  const response = new NextResponse(null, { status: 303, headers: { location: returnPath } });
  // The same rule as the language address: a colour scheme is recorded only when a person submitted this form on this origin. A prefetch or a foreign
  // origin still reaches the Page, and the document simply keeps following the visitor's own operating-system preference.
  if (readUnoPreferenceIntent(request.headers) === 'deliberate') {
    response.cookies.set({
      name: THEME_COOKIE,
      value,
      path: '/',
      maxAge: MAX_AGE_SECONDS,
      sameSite: 'lax',
    });
  }
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('Referrer-Policy', 'same-origin');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}
