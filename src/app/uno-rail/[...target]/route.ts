/**
 * Foundation Uno — the one address that records a navigation-rail presentation (`UX-01`, `UX-03`).
 *
 * WHAT THIS IS. `POST /uno-rail/<compact|expanded>/<route-path>`: the destination of the rail's disclosure control. It records the visitor's own rail state in
 * one first-party cookie and answers `303` back to the Page it was given.
 *
 * WHY IT IS A `POST` AND NOT TWO LINKS. A disclosure state is a preference, and a preference is state: a `GET` that wrote one could be triggered by a
 * prefetcher, a crawler or an image probe, so the rail would move because something followed a link the visitor never touched. The same rule already governs
 * the colour scheme, the reading width and the language choice, and it is the reason this route answers `405` to `GET`.
 *
 * WHY RAIL DISCLOSURE IS NOT NAVIGATION MODE. Which composition a Site publishes (a bar or a rail) changes *what landmark exists*; how much of the rail is
 * shown is the visitor's own comfort at their own screen. Keeping them apart is what lets a visitor keep a compact rail while the Site keeps its composition.
 *
 * THE SMALL-SCREEN OVERLAY IS NOT RECORDED HERE. Below the small band the rail's labelled panel is a transient disclosure: it belongs to the document that
 * opened it and closes when the visitor follows a destination out of it. Nothing is written, so nothing can reopen it on the next Page.
 */
import { NextResponse, type NextRequest } from 'next/server';

import { UNO_APPROVED_404_HEADERS, UNO_APPROVED_404_HTML } from '../../../config/uno-not-found-response';
import { unoPreferenceReturnPath } from '../../../config/uno-preference-href';
import { planUnoServingNavigation, resolveUnoServingRequest } from '../../../config/uno-serving';
import { UNO_RAIL_STATES, UNO_RAIL_COOKIE, unoRailChoiceOffered } from '../../../core/efs/uno-presentation-shell';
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
  const [value, ...route] = segments;
  if (value === undefined || !(UNO_RAIL_STATES as readonly string[]).includes(value)) return refusal();

  // The return path must be an address this authority already serves: a rail state may never become a redirect to somewhere else.
  const pathname = route.length === 0 ? '/' : `/${route.join('/')}`;
  const decision = await resolveUnoServingRequest({ host: request.headers.get('host') ?? '', pathname });
  if (decision.kind !== 'page') return refusal();

  // A RAIL MUST BE ABLE TO APPEAR. Where the Site publishes the bar and offers no chooser, no width shows a rail, so a recorded state would be a preference
  // with nothing to apply to — dormant until the Site changed its mind, and then applied without the visitor ever having chosen it.
  const navigation = await planUnoServingNavigation({
    host: request.headers.get('host') ?? '',
    site: { facetId: decision.page.identity.facetId, siteId: decision.page.identity.siteId },
    localeTag: decision.page.identity.localeTag,
    pageId: decision.page.identity.pageId,
    pathname: decision.page.identity.pathname,
  });
  if (navigation.status !== 'planned' || !unoRailChoiceOffered(navigation.plan)) return refusal();

  // A relative `Location`, for the same measured reason as every other preference: an absolute URL built from the runtime's own origin moves a visitor who
  // arrived on another name to a host that does not hold the cookie this response has just set. The value is the Page's own canonical path, so a visitor
  // on a prefixed Site returns to that Site's Page rather than to the entry Site's address.
  const returnPath = unoPreferenceReturnPath(decision.page.delivery.canonicalUrl);
  if (returnPath === null) return refusal();
  const response = new NextResponse(null, { status: 303, headers: { location: returnPath } });

  if (readUnoPreferenceIntent(request.headers) === 'deliberate') {
    response.cookies.set({ name: UNO_RAIL_COOKIE, value, path: '/', maxAge: MAX_AGE_SECONDS, sameSite: 'lax' });
  }
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('Referrer-Policy', 'same-origin');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}
