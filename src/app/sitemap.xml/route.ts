/**
 * Foundation Uno — `sitemap.xml` (`UNO-WO-028 / R01`, U03).
 *
 * Served only when the committed canonical base exists and the discovery plan holds at least one published
 * public Page. Otherwise a genuine 404. Every `<loc>` is a canonical origin URL produced by the discovery
 * planner; every alternate comes from the same plan, so an unlisted Page, an alias, a refused source or an
 * unpublished Page can never appear, and every emitted value is XML-escaped.
 */
import { NextResponse } from 'next/server';
import { connection } from 'next/server';

import { renderUnoServingSitemap } from '../../config/uno-serving';

/** Nothing is cached: the answer is derived from the committed declaration on every request. */
export const dynamic = 'force-dynamic';

/** The bounded XML body for this request authority, or a real 404. */
export async function GET(request: Request): Promise<NextResponse> {
  // A build-time prerender would freeze this document at whatever the deployment looked like when the build ran, so a Page that later became
  // `unlisted` would stay listed until the next deployment. `force-dynamic` alone did not prevent that; awaiting the connection states the
  // requirement the build must honour, and the discovery plan is then read per request.
  await connection();
  // This surface answers for the authority the request arrived on, and by the established edge contract that is the request's own `host`: the
  // architecture guard reserves `process.env` and any forwarded authority to the composition, so a proxy reaches this document because it rewrites
  // the `host` it forwards. Reading a forwarded header here would be a second authority surface, which is exactly what the guard forbids.
  const body = await renderUnoServingSitemap(request.headers.get('host') ?? '');
  if (body === null) return new NextResponse(null, { status: 404 });

  return new NextResponse(body, {
    status: 200,
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}
