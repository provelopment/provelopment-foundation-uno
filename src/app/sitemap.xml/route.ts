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

import { readUnoForwardedAuthority, readUnoForwardedTrust } from '../../core/contact/uno-request-integrity';
import { renderUnoServingSitemap } from '../../config/uno-serving';

/** Nothing is cached: the answer is derived from the committed declaration on every request. */
export const dynamic = 'force-dynamic';

/** The bounded XML body for this request authority, or a real 404. */
export async function GET(request: Request): Promise<NextResponse> {
  // A build-time prerender would freeze this document at whatever the deployment looked like when the build ran, so a Page that later became
  // `unlisted` would stay listed until the next deployment. `force-dynamic` alone did not prevent that; awaiting the connection states the
  // requirement the build must honour, and the discovery plan is then read per request.
  await connection();
  // This document is scoped to one authority, so the authority is the one the request *arrived on*: a proved platform proxy forwards it, and
  // without that proof a forwarded header is never read, so a forged one changes nothing.
  const authority = readUnoForwardedAuthority({
    host: request.headers.get('host'),
    forwardedHost: request.headers.get('x-forwarded-host'),
    trust: readUnoForwardedTrust(process.env).trust,
  });
  const body = authority === null ? null : await renderUnoServingSitemap(authority);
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
