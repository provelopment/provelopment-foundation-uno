/**
 * Foundation Uno — the one address that resolves an explicit context choice (`WO-STD-008`).
 *
 * WHAT THIS IS. `POST /uno-context` (or `POST /uno-context/<served-path>`): the destination of every Facet, Site, Page and Language option the
 * shell renders. It resolves the named address through `planUnoServingPage` — the one publication gate every Page passes — and answers `303` to
 * that Page's **own canonical path**.
 *
 * WHY A POST AND NOT A LINK. A `<select>` has no per-option destination a browser can follow on its own: a form submits to one fixed action and
 * the chosen option arrives as a field. So the row renders `<form method="post" action="/uno-context">` with a `<select name="target">`, and this
 * route is that fixed action. It works with scripting disabled, opens no client boundary in the shell, and cannot be triggered by a prefetch or a
 * crawl — `GET` answers `405` and writes nothing. The path form exists so the same decision can be exercised directly by a verification request.
 *
 * WHY IT WRITES NOTHING. Choosing a Facet, a Site, a Page or a Language chooses a **destination**, not a stored preference: unlike the language,
 * theme, width, rail and composition routes, this one records no cookie. The visitor's choice is expressed by the address they end up reading, so
 * there is nothing to remember and nothing to leak between visitors.
 *
 * WHAT IT CANNOT DO. The destination is derived from the publication plan, never from the request body: an address this authority does not
 * publish, a draft or unlisted Page, a foreign Site and an unknown path all answer the approved `404`. It cannot redirect to an arbitrary URL,
 * because the only value it ever returns is the canonical URL the planner proved for the requested path — a caller-supplied string is a *lookup
 * key*, exactly like a request pathname, and never a destination.
 *
 * The refusal responder (`src/proxy.ts`) passes every non-GET request straight through, so this handler is reached unchanged. A `GET` is
 * refused by that responder with the approved neutral document before it arrives; the handler's own `405` is the same answer for a caller that
 * reaches it directly, and neither writes anything.
 */
import { NextResponse, type NextRequest } from 'next/server';

import { UNO_APPROVED_404_HEADERS, UNO_APPROVED_404_HTML } from '../../../config/uno-not-found-response';
import { unoPreferenceReturnPath } from '../../../config/uno-preference-href';
import { planUnoServingPage } from '../../../config/uno-serving';

/** The approved refusal: the same neutral document the rest of the product refuses with, never indexed and never cached. */
function refusal(): NextResponse {
  return new NextResponse(UNO_APPROVED_404_HTML, { status: 404, headers: { ...UNO_APPROVED_404_HEADERS } });
}

/**
 * The one pathname this submission names, or `null`.
 *
 * Two accepted forms, one meaning: the submitted field (what the shell's form sends) and the path segments (the same choice, spelled in the
 * address). Neither is trusted — each must be a single-slash pathname, and the publication decides whether it exists.
 */
async function readTargetPath(
  request: NextRequest,
  segments: readonly string[],
): Promise<string | null> {
  if (segments.length > 0) return `/${segments.join('/')}`;
  const form = await request.formData().catch(() => null);
  const value = form === null ? null : form.get('target');
  if (typeof value !== 'string' || value.length === 0 || value.length > 400) return null;
  return value.startsWith('/') ? value : null;
}

/**
 * A `GET` on this address changes nothing.
 *
 * The address exists only to receive a submission, so reading it with a method the web defines as safe answers `405` with the one method that may,
 * uncacheable and unindexable like the rest of the preference surface.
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
  const pathname = await readTargetPath(request, target ?? []);
  if (pathname === null) return refusal();

  // The publication gate the document route passes: a Page this authority does not publish, a draft, an unlisted Page, a foreign Site and an
  // unknown path are all `not-served`. Nothing here reads an alias or a locale-less entry, because the option the visitor chose named exactly the
  // canonical address that must answer.
  const served = await planUnoServingPage({ host: request.headers.get('host') ?? '', pathname });
  if (served.status !== 'served') return refusal();

  // The destination is the planner's own same-origin path, not an absolute URL built from the runtime's idea of its origin: a relative `Location`
  // is resolved against the origin the visitor is already reading.
  const location = unoPreferenceReturnPath(served.page.delivery.canonicalUrl);
  if (location === null) return refusal();

  // No cookie, no identifier and no stored choice: this response only says where the chosen destination is.
  const response = new NextResponse(null, { status: 303, headers: { location } });
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('Referrer-Policy', 'same-origin');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}
