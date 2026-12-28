/**
 * Foundation Uno — the one address that records a navigation composition choice (`UX-05`).
 *
 * WHAT THIS IS. `POST /uno-nav/<bar|sidebar>/<route-path>`: the destination of the composition control the shell offers **only** where the Site enabled visitor
 * choice (`modeChooser: true`). It records the choice in one first-party cookie and answers `303` back to the Page it was given.
 *
 * WHAT IT CANNOT DO. It cannot publish, unpublish, reorder, add or retarget a destination: both compositions render the *same* authoritative resolved list from
 * the same planner, so choosing one changes where that landmark sits and nothing about what it contains. A value this product does not implement, or a return
 * path this authority does not serve, is refused rather than stored.
 *
 * A `POST`, for the same reason as every other preference: a `GET` that wrote state could be triggered by a prefetch or a crawl, and the composition would move
 * because something followed a link the visitor never touched. `GET` answers `405`.
 */
import { NextResponse, type NextRequest } from 'next/server';

import { UNO_APPROVED_404_HEADERS, UNO_APPROVED_404_HTML } from '../../../config/uno-not-found-response';
import { unoPreferenceReturnPath } from '../../../config/uno-preference-href';
import { planUnoServingNavigation, resolveUnoServingRequest } from '../../../config/uno-serving';
import {
  UNO_NAVIGATION_COOKIE,
  isUnoMenuLocation,
  unoCompositionChoiceOffered,
} from '../../../core/efs/uno-presentation-shell';
import { readUnoPreferenceIntent } from '../../../core/i18n/uno-preference-intent';

/** One year, path-wide: a preference, not a session. */
const MAX_AGE_SECONDS = 31_536_000;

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
  // TWO SPELLINGS, ONE DECISION (`OWNER-LIVE-03` §3). The path form keeps every existing address working — the legacy `bar`/`sidebar` values
  // and the explicit `bar-top`/`bar-bottom` placements — and is how a no-script submission and this gate address a choice directly. The
  // `choice` form is what the native chooser submits: the chosen value arrives as the form's `target` field, so one form can offer all three
  // locations, and the token itself is not a value the product stores.
  let value: string | undefined = first;
  if (first === 'choice') {
    const form = await request.formData().catch(() => null);
    const chosen = form === null ? null : form.get('target');
    if (typeof chosen !== 'string' || !isUnoMenuLocation(chosen)) return refusal();
    value = chosen;
  }
  if (value === undefined || !(isUnoMenuLocation(value) || value === 'bar')) return refusal();

  // The return path must be an address this authority already serves: a composition choice may never become a redirect to somewhere else.
  const pathname = route.length === 0 ? '/' : `/${route.join('/')}`;
  const decision = await resolveUnoServingRequest({ host: request.headers.get('host') ?? '', pathname });
  if (decision.kind !== 'page') return refusal();

  // THE SITE MUST HAVE OFFERED IT. A composition choice is a preference the Site published a control for; recording one where no chooser exists would store a
  // value the shell ignores today and would honour tomorrow, on behalf of a visitor who never made it. The planner is re-read for this address exactly as the
  // shell reads it, so the control's existence and the route's acceptance are one statement.
  const navigation = await planUnoServingNavigation({
    host: request.headers.get('host') ?? '',
    site: { facetId: decision.page.identity.facetId, siteId: decision.page.identity.siteId },
    localeTag: decision.page.identity.localeTag,
    pageId: decision.page.identity.pageId,
    pathname: decision.page.identity.pathname,
  });
  if (navigation.status !== 'planned' || !unoCompositionChoiceOffered(navigation.plan)) return refusal();

  // The Page's own canonical path, prefix included: a visitor on a prefixed Site returns to that Site's Page, not to the entry
  // Site's address that `identity.pathname` names.
  const returnPath = unoPreferenceReturnPath(decision.page.delivery.canonicalUrl);
  if (returnPath === null) return refusal();

  const response = new NextResponse(null, { status: 303, headers: { location: returnPath } });

  if (readUnoPreferenceIntent(request.headers) === 'deliberate') {
    response.cookies.set({ name: UNO_NAVIGATION_COOKIE, value, path: '/', maxAge: MAX_AGE_SECONDS, sameSite: 'lax' });
  }
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('Referrer-Policy', 'same-origin');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}
