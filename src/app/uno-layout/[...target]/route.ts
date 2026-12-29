/**
 * Foundation Uno — the one address that records a width preference (`F5`, `OWNER-LIVE-05` AC1).
 *
 * WHAT THIS IS. Two spellings, one decision: `POST /uno-layout/choice/<route-path>` is what the footer's native `<select>` submits — the
 * chosen value arrives as the form's `target` field, so one form can offer both widths — and `POST /uno-layout/<narrow|wide>/<route-path>`
 * keeps every existing address (and a no-script submission) working. Either way the choice is recorded in one first-party cookie and the
 * answer is `303` back to the Page it was given.
 *
 * WHY WIDTH IS A SEPARATE ADDRESS FROM NAVIGATION MODE. The navigation composition is a **Site** decision — it changes which landmark exists and where —
 * while a reading width is a visitor's own comfort at their own screen. Keeping them apart means the visitor can widen the column without ever moving the
 * Site's navigation, and the Site's declared width still applies to everyone who has not chosen otherwise.
 *
 * THE SITE MUST HAVE OFFERED IT. A Site that declared no width publishes no control, so a saved value there would be one the shell ignores today and
 * would honour tomorrow, on behalf of a visitor who never made it. The planner is re-read for this address exactly as the shell reads it, and the route
 * refuses where `layout` is `null`.
 *
 * The same rule as the other two preference addresses applies: this is a `POST`, because a preference is state, and a `GET` that writes one could be
 * triggered by a prefetch or a crawl. `GET` answers `405`. Even a `POST` records nothing unless it is a deliberate same-origin submission
 * (`readUnoPreferenceIntent`).
 */
import { NextResponse, type NextRequest } from 'next/server';

import { UNO_APPROVED_404_HEADERS, UNO_APPROVED_404_HTML } from '../../../config/uno-not-found-response';
import { unoPreferenceReturnPath } from '../../../config/uno-preference-href';
import { planUnoServingNavigation, resolveUnoServingRequest } from '../../../config/uno-serving';
import { UNO_LAYOUTS, UNO_LAYOUT_COOKIE } from '../../../core/efs/uno-presentation-shell';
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
  // TWO SPELLINGS, ONE DECISION (`OWNER-LIVE-05` AC1). The `choice` form is what the footer's native chooser submits: the selected width
  // arrives as the form's `target` field, so one form serves both options and the token itself is not a value the product stores. The path
  // form keeps every existing address — and the no-script submission — working.
  let value: string | undefined = first;
  if (first === 'choice') {
    const form = await request.formData().catch(() => null);
    const chosen = form === null ? null : form.get('target');
    value = typeof chosen === 'string' ? chosen : undefined;
  }
  if (value === undefined || !(UNO_LAYOUTS as readonly string[]).includes(value)) return refusal();

  // The return path must be an address this authority already serves: a width choice may never become a redirect to somewhere else.
  const pathname = route.length === 0 ? '/' : `/${route.join('/')}`;
  const decision = await resolveUnoServingRequest({ host: request.headers.get('host') ?? '', pathname });
  if (decision.kind !== 'page') return refusal();

  // THE SITE MUST HAVE OFFERED IT (`OWNER-LIVE-05` AC1). A Site that authored no width publishes no control, so recording one there would store
  // a value the shell ignores today and would honour tomorrow, on behalf of a visitor who never made it. The planner is re-read exactly as the
  // shell reads it, so the control's existence and the route's acceptance are one statement.
  const navigation = await planUnoServingNavigation({
    host: request.headers.get('host') ?? '',
    site: { facetId: decision.page.identity.facetId, siteId: decision.page.identity.siteId },
    localeTag: decision.page.identity.localeTag,
    pageId: decision.page.identity.pageId,
    pathname: decision.page.identity.pathname,
  });
  if (navigation.status !== 'planned' || navigation.plan.layout === null) return refusal();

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
    response.cookies.set({ name: UNO_LAYOUT_COOKIE, value, path: '/', maxAge: MAX_AGE_SECONDS, sameSite: 'lax' });
  }
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('Referrer-Policy', 'same-origin');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}
