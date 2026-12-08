/**
 * Foundation Uno — the one address that records an explicit language choice (`F5`).
 *
 * WHAT THIS IS. `POST /uno-language/<locale-key>/<route-path>`: the destination of every language control the shell renders. It resolves the choice
 * against the publication, records it in one first-party cookie, and answers `303` to the representation's **canonical path**.
 *
 * WHY A **POST** AND NOT A GET LINK. A preference is state: it outlives the navigation that set it, and it changes what every later locale-less address
 * resolves to. A `GET` that writes it is state-changing, and the web's own rules say a GET must be safe — which means a prefetcher, a prerenderer, a
 * crawler, a link checker or a browser's speculative fetch could set a visitor's language without the visitor doing anything at all. The control is
 * therefore a real form: a `<form method="post">` with a submit button, which works with JavaScript disabled, needs no client island, and cannot be
 * triggered by following a link. `GET` on this address answers `405` and writes nothing, so an old link or a crawl can never change a preference.
 *
 * WHY A ROUTE AND NOT A SCRIPT. Three properties, all of which the alternatives lose:
 *
 *  - the form works with JavaScript disabled, and no second client boundary is opened;
 *  - the published Page never reads a cookie, so what a Page serves cannot vary by one (`tests/architecture/u01-boundaries.test.mjs` proves it);
 *  - the destination is derived from the publication plan, never from the request body, so this surface cannot redirect to an unpublished, unlisted,
 *    foreign-Site or unknown address — it can only send a visitor to a representation the plan already contains.
 *
 * WHAT IT DOES NOT DO. It never chooses on the visitor's behalf: the locale key and the route path both come from a control the shell rendered, and if the
 * pair is not a published representation the answer is the approved 404, not a nearest match. It sets exactly one cookie, with no identifier in it, and
 * clears nothing else. Even a POST records nothing unless the request is a deliberate same-origin navigation (`readUnoPreferenceIntent`), so a foreign
 * origin cannot pin this visitor's language either.
 *
 * The cookie is deliberately **not** `Secure` and not `HttpOnly`: a self-hosted installation may serve plain HTTP, and this value is a preference the
 * same origin's own documents must be able to read. It carries no visitor identity, only a locale tag the publication authored.
 */
import { NextResponse, type NextRequest } from 'next/server';

import { UNO_APPROVED_404_HEADERS, UNO_APPROVED_404_HTML } from '../../../config/uno-not-found-response';
import { planUnoServingLanguageChoice } from '../../../config/uno-language-entry';
import { resolveUnoServingRequest } from '../../../config/uno-serving';
import { UNO_LANGUAGE_COOKIE } from '../../../core/i18n/uno-language-preference';
import { readUnoPreferenceIntent } from '../../../core/i18n/uno-preference-intent';

/** One year, path-wide: a preference, not a session. */
const MAX_AGE_SECONDS = 31_536_000;

/** The approved refusal: the same neutral document the rest of the product refuses with, never indexed and never cached. */
function refusal(): NextResponse {
  return new NextResponse(UNO_APPROVED_404_HTML, { status: 404, headers: { ...UNO_APPROVED_404_HEADERS } });
}

/**
 * A `GET` on this address changes nothing.
 *
 * The address still *exists* — it is where the browser resolves a submission to — but reading it with a method the web defines as safe must never write
 * state, so the answer is `405` with the one method that may, and the answer is uncacheable and unindexable like the rest of the preference surface.
 */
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
  if (segments.length === 0) return refusal();

  const [localeKey, ...route] = segments;
  const host = request.headers.get('host') ?? '';
  const pathname = route.length === 0 ? '/' : `/${route.join('/')}`;

  // TWO FORMS, ONE AUTHORITY. A version-2 installation publishes the same route path in several Sites, so the control submits
  // the Page's own served path and this route resolves it first: the Site the visitor is actually reading is then known, and the
  // choice is narrowed to that Site's representation of *this* Page. On a single-Site installation the submitted value is a bare
  // route path, which resolves to nothing here, and the route-path form is used exactly as before.
  const current = await resolveUnoServingRequest({ host, pathname });
  const site = current.kind === 'page' ? current.page.identity : null;
  const routePath = site === null ? route.join('/') : site.routePath;
  const choice = await planUnoServingLanguageChoice(host, localeKey, routePath, site ?? undefined);
  if (choice.status !== 'planned') return refusal();

  // The destination is the planner's own same-origin path, not an absolute URL built from the runtime's idea of its origin.
  // `request.nextUrl.origin` is the address the process listens on (`http://localhost:<port>` behind a direct server), not the authority the visitor
  // used, so an absolute redirect could move a reader who arrived on another authorized Site name to a host that does not hold the cookie this response
  // has just set — the preference was recorded and then lost. The planner has already confined the value to a local single-slash pathname, and a
  // relative `Location` is resolved by the browser against the origin it is already on, which is the only origin whose cookie can matter here.
  const response = new NextResponse(null, { status: 303, headers: { location: choice.choice.path } });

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
