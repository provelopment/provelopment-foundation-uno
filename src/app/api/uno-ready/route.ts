/**
 * Foundation Uno — the operational readiness endpoint (`UNO-HOST-01A`, ADR-005 runtime item 5).
 *
 * WHAT THIS IS. One read-only endpoint an operator or a hosting health check uses to answer *may this instance serve its published content
 * at all?* It proves readiness from the validated declarations alone and answers a closed document: `200 {"status":"ready"}`, or `503`
 * with one closed reason code.
 *
 * WHY IT TAKES NO REQUEST. `GET()` declares no request parameter, so it structurally cannot read the inbound probe host, a forwarded
 * header, a cookie or a query: readiness is a fact about the installation, not about the caller. That is also what separates it from
 * `/api/uno-health`, which is deliberately host-qualified and reports the address the caller reached. Neither is uptime monitoring.
 *
 * WHAT IT DOES NOT PUBLISH. No origin, host, path, port, environment value, deployment identity or commit appears in the body. It serves
 * no content, writes nothing, is never cached and is never indexed, and grants nothing: answering `ready` is not serving an address.
 *
 * PROVENANCE. Original **Uno-owned** implementation, class **NEW**. No dependency, provider or credential is involved.
 */
import { NextResponse } from "next/server";

import { planUnoReadiness } from "../../../config/uno-serving";
import { readinessBody, readinessHttpStatus } from "../../../core/deploy/uno-readiness";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const outcome = await planUnoReadiness();
  return new NextResponse(JSON.stringify(readinessBody(outcome)), {
    status: readinessHttpStatus(outcome),
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
      "x-content-type-options": "nosniff",
    },
  });
}
