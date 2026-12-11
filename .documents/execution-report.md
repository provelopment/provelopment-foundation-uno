# Execution report — capture passes locally 66/66; qualified health correction shipped

**Technical revision `929e56e`** on `work/uno-assurance` (parent `fd970db`, itself on the unchanged candidate `c2449d3`). Canonical docs fetched at `c7e12af`; `.documents/` differs from the canonical branch only in this report and `plan/wip-plan.md`.

## 1. The health decision now uses the authority the caller reached

`src/app/api/uno-health/route.ts` resolved `{ host: "" }` — a stale empty-authority lookup, so every installation reported `serving:publication-refused` even while `/en-001` served `200` with its full shell. Bounded correction through the existing qualified serving authority, with no new authority of its own:

```ts
const decision = await resolveUnoServingRequest({ host: request.headers.get("host") ?? "", pathname: PROBE_PATHNAME });
```

The request's own `Host` is the same **untrusted lookup key** the Site route uses; the resolver still lowercases, shape-checks and compares it exactly. Nothing supplies a default host, so a missing, unknown, hostile, ambiguous or malformed authority stays refused, and no installation is reported as serving on behalf of an authority it does not declare. The probe pathname remains the authored address and is never caller-supplied. The closed vocabulary, read-only behaviour, `no-store`/`noindex` and disclosure surface are untouched.

## 2. Capture: all remaining observations reconciled, and the whole set passes

`scripts/capture-production-evidence.mjs`, following the native `node:http` pattern of `requestAs()`:

- **Exact authority selection** — each declared origin is asked for the first captured Page and accepted only when the served canonical is *exactly* that origin plus the Page path **and** the shell title is present. No first-200-with-a-canonical oracle, no positional pick.
- **Separate declared HTTPS origin** — `DECLARED` is the `https://` origin of the selected binding, distinct from the confined transport (`http://127.0.0.1:<port>`) and from the browser's port-free address. The earlier `http://<authority>` derivation is gone.
- **Analytics origin integrity preserved** — the probe states `DECLARED` (the declared HTTPS origin) rather than the transport scheme, and the record still distinguishes `not-enabled` (503) from `origin-refused` (403) from `accepted` (2xx, which fails).
- **No caller may displace the authorised Host** — `headers: { ...(options.headers ?? {}), host: hostHeader }`.
- **Sitemap reconciled to the declaration, not a count** — every captured Page listed at its declared canonical, every entry on the declared origin, no root demonstration, no duplicates, no equality-with-three for a nine-Site deployment; the neutral starter remains its own three-Page case.
- **Bounded readiness on the intended document** — fails with a named error instead of exhausting a loop against a refusal.
- The name collision between the module-level adapter and a local closure inside `captureDeploymentMarker` was found and cured (it recursed); the closure now uses the same confined transport.

**Result on a fresh production build (`next build`, exit 0), capture against `127.0.0.1:3210` with the declared authority:**

```
capture-production-evidence: 66/66 observations pass
```

`tsc --noEmit` and `node --check` completed without reported errors. No accessibility assertion was relaxed; arrival on the intended successful Page is now established before keyboard, skip, focus, reverse-traversal or contrast is measured.

## 3. Payload identity: not assumed

The historical payload digest `58eb3c1021097fbadf327c9203df260ac6b2bc9ae2db26281c93f5cb04c8a87c` belongs to `8567f98`, `46ef7e2` and `c2449d3`. Revision `929e56e` **changes a route's behaviour**, so its payload is a different input and its identity must be established from the run this push triggers. I do not assert it matches the historical digest, and no comparison in any record will reuse that value for this revision.

## 4. Owed, precisely

1. **Both-host verification of `929e56e`** — the push triggers Bootstrap and Baseline; their step-59 outcome and the new distribution verdict and digest are the evidence this report cannot yet state.
2. **Local distribution re-run** at `929e56e`, since the health correction entered the payload after my last distribution measurement.
3. **Workflow readiness loop** — line 495 still calls `curl -fsS http://127.0.0.1:$UNO_EVIDENCE_PORT/en-001` without a `Host`, so it cannot succeed and burns its sixty attempts before the capture starts. The capture now waits correctly on its own, so this is a delay and not a failure, but it must state `Host: <declared authority>` and fail explicitly. My in-place edit for it was lost to shell quoting and I did not retry it mid-push; the exact remedy is one line plus a derived `UNO_EVIDENCE_AUTHORITY`.

## 5. Return

The correction is committed, locally verified at the observation layer (66/66) and pushed; the candidate's product change is limited to the health route's authority. No accessibility loosening, no timeout change, no `main` publication, no release, no provider activation, no live provider traffic — the live read-only capture mode remains separate and authorized.
