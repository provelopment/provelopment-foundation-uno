/**
 * Foundation Uno — the one address that records a width preference (`F5`).
 *
 * WHAT THIS IS. `POST /uno-layout/<narrow|wide>/<route-path>`: the destination of the two width forms the footer offers. It records the choice in one
 * first-party cookie and answers `303` back to the Page it was given.
 *
 * WHY WIDTH IS A SEPARATE ADDRESS FROM NAVIGATION MODE. The navigation composition is a **Site** decision — it changes which landmark exists and where —
 * while a reading width is a visitor's own comfort at their own screen. Keeping them apart means the visitor can widen the column without ever moving the
 * Site's navigation, and the Site's declared width still applies to everyone who has not chosen otherwise.
 *
 * The same rule as the other two preference addresses applies: this is a `POST`, because a preference is state, and a `GET` that writes one could be
 * triggered by a prefetch or a crawl. `GET` answers `405`. Even a `POST` records nothing unless it is a deliberate same-origin submission
 * (`readUnoPreferenceIntent`).
 */
import { NextResponse, type NextRequest } from 'next/server';

import { UNO_APPROVED_404_HEADERS, UNO_APPROVED_404_HTML } from '../../../config/uno-not-found-response';
import { unoPreferenceReturnPath } from '../../../config/uno-preference-href';
import { resolveUnoServingRequest } from '../../../config/uno-serving';
import { UNO_LAYOUTS } from '../../../core/efs/uno-presentation-shell';
import { readUnoPreferenceIntent } from '../../../core/i18n/uno-preference-intent';

/** The cookie the shell reads. Written only here. */
const LAYOUT_COOKIE = 'uno-layout';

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
  if (value === undefined || !(UNO_LAYOUTS as readonly string[]).includes(value)) return refusal();

  // The return path must be an address this authority already serves: a width choice may never become a redirect to somewhere else.
  const pathname = route.length === 0 ? '/' : `/${route.join('/')}`;
  const decision = await resolveUnoServingRequest({ host: request.headers.get('host') ?? '', pathname });
  if (decision.kind !== 'page') return refusal();
  // The Page's own address, prefix included: `identity.pathname` is spelled inside its Site and would send a visitor to the
  // entry Site's Page instead of the one they were reading.
  const returnPath = unoPreferenceReturnPath(decision.page.delivery.canonicalUrl);
  if (returnPath === null) return refusal();

  // The destination is the Page's own path, not an absolute URL built from the runtime's idea of its origin. `request.nextUrl.origin` is
  // `http://localhost:<port>` behind a direct server whatever host the visitor used, so an absolute redirect moved a reader who arrived on another
  // name to a host that does not hold the cookie this response has just set — the preference was recorded and then lost. A relative `Location` is
  // resolved by the browser against the origin it is already on, which is the only origin whose cookie can matter here.
  const response = new NextResponse(null, { status: 303, headers: { location: returnPath } });

  if (readUnoPreferenceIntent(request.headers) === 'deliberate') {
    response.cookies.set({ name: LAYOUT_COOKIE, value, path: '/', maxAge: MAX_AGE_SECONDS, sameSite: 'lax' });
  }
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('Referrer-Policy', 'same-origin');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}
