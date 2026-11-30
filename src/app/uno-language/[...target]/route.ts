/**
 * Foundation Uno — the one address that records an explicit language choice (`F5`).
 *
 * WHAT THIS IS. `GET /uno-language/<locale-key>/<route-path>`: the destination of every language link the shell renders. It resolves the choice
 * against the publication, records it in one first-party cookie, and answers `303` to the representation's **canonical path**.
 *
 * WHY A ROUTE AND NOT A SCRIPT OR A QUERY. Three properties, all of which the alternatives lose:
 *
 *  - the links work with JavaScript disabled, and no second client boundary is opened;
 *  - the published Page never reads a cookie, so what a Page serves cannot vary by one (`tests/architecture/u01-boundaries.test.mjs` proves it);
 *  - the destination is derived from the publication plan, never from the request, so this surface cannot redirect to an unpublished, unlisted,
 *    foreign-Site or unknown address — it can only send a visitor to a representation the plan already contains.
 *
 * WHAT IT DOES NOT DO. It never chooses on the visitor's behalf: the locale key and the route path both come from a link the shell rendered, and if the
 * pair is not a published representation the answer is the approved 404, not a nearest match. It sets exactly one cookie, with no identifier in it, and
 * clears nothing else. It records that cookie **only** for a deliberate same-origin navigation (`readUnoPreferenceIntent`): a prefetch, a prerender, a
 * crawler or a foreign site is sent on to the destination it asked for, but nothing is stored for it.
 *
 * The cookie is deliberately **not** `Secure` and not `HttpOnly`: a self-hosted installation may serve plain HTTP, and this value is a preference the
 * same origin's own documents must be able to read when a future shell chooses to. It carries no visitor identity, only a locale tag the publication
 * authored.
 */
import { NextResponse, type NextRequest } from 'next/server';

import { UNO_APPROVED_404_HEADERS, UNO_APPROVED_404_HTML } from '../../../config/uno-not-found-response';
import { planUnoServingLanguageChoice } from '../../../config/uno-language-entry';
import { UNO_LANGUAGE_COOKIE } from '../../../core/i18n/uno-language-preference';
import { readUnoPreferenceIntent } from '../../../core/i18n/uno-preference-intent';

/** One year, path-wide: a preference, not a session. */
const MAX_AGE_SECONDS = 31_536_000;

/** The approved refusal: the same neutral document the rest of the product refuses with, never indexed and never cached. */
function refusal(): NextResponse {
  return new NextResponse(UNO_APPROVED_404_HTML, { status: 404, headers: { ...UNO_APPROVED_404_HEADERS } });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ target?: readonly string[] }> },
): Promise<NextResponse> {
  const { target } = await context.params;
  const segments = target ?? [];
  if (segments.length === 0) return refusal();

  const [localeKey, ...route] = segments;
  const host = request.headers.get('host') ?? '';
  const choice = await planUnoServingLanguageChoice(host, localeKey, route.join('/'));
  if (choice.status !== 'planned') return refusal();

  const destination = new URL(choice.choice.path, request.nextUrl.origin);
  const response = NextResponse.redirect(destination, 303);

  // Only a deliberate same-origin navigation records a choice. A prefetcher, a prerenderer, a crawler following the link, a foreign site or a
  // navigation without user activation still gets the destination it named — the link must never look broken — but nothing is written on its behalf,
  // because none of those is a visitor deciding a language.
  if (readUnoPreferenceIntent(request.headers) === 'deliberate') {
    response.cookies.set({
      name: UNO_LANGUAGE_COOKIE,
      value: choice.choice.localeTag,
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
