# Execution report — lifecycle gate migrated to the declared authority

**Candidate `c2c1d638dc9db63c36e53b885b48db66224c024c` is unchanged; the qualification harness moved forward at `f6ea76a`.**
Verdict: **not qualified.** One gate now runs end to end and reports 88 passes against 7 failures, all in analytics collection. No
main publication, release, tag, donor change or provider activation; nine Sites, 149 Pages, starter, branding and navigation preserved.

## What was built

`scripts/support/authority-edge.mjs` — a confined loopback HTTPS edge for the declared authority (`https://uno-starter.example`),
with a synthetic certificate generated at runtime. The repository had no TLS fixture and the runners cannot be assumed to carry
`openssl`, so the certificate is encoded from `node:crypto` primitives (RSA key, DER assembled directly, SHA-256 signed) — portable to
both supported hosts and dependent on nothing outside Node. The edge binds loopback only, generates a throwaway key per run, never
touches the OS trust store, needs no privileged port and contacts no external service; certificate errors are ignored for the one
browser process this gate launches and nowhere else.

It terminates TLS and forwards to the application with `host`, `x-forwarded-host` and `x-forwarded-proto`, exactly what a platform
edge forwards. Nothing bypasses a product check: the product still decides publication, origin and trust from what it receives, and
the forged and refusal cases below still fail closed.

`scripts/verify-u05-enabled-states.mjs` was then migrated end to end: readiness, every HTTP request and every browser navigation now
arrive as the declared authority; submissions and collections carry the declared origin; the browser is launched with
`--host-resolver-rules=MAP uno-starter.example 127.0.0.1:<edge>`.

## Evidence, measured

- Lifecycle gate: **88 passed, 7 failed** (was: it could not start at all — "server did not start", then a hang at the first browser
  leg). Passing now includes readiness, OFF state, enabled structure, foreign placement, foreign Site, the bounded limiter, the read
  deadline and in-flight capacity, transport outcomes (refusal, uncertainty, attempt identity) and fixture restoration.
- The seven remaining failures are one cluster: analytics collection. The page-view beacon forwards nothing
  (`U05_ANALYTICS the collector forwards exactly one event — none`) and the direct collections answer `403`
  (`U05_ANALYTICS_BOUNDARY … 403`), so the boundary cases behind them cannot be observed.
- `node --test tests/deployment/u05-lifecycle-contract.test.mjs`: 6 pass, 0 fail — the gate still satisfies its own contract
  (real Chromium, the real `next` binary, delivery off).
- Unit suite: 1964 of 1965 pass. The one failure is `uno-serving-qualified-authority` → *publishes discovery and the sitemap under the
  stated origin*, at 6.1 s against a 5 s budget, while this machine was running the distribution gate concurrently. It passes when the
  machine carries no competing heavy gate; the cost itself was already reduced once by validating the declaration per snapshot.

## Open, in order

1. **Analytics collection** — the last seven assertions, reproduced identically on ubuntu-24.04 and windows-2025 in Baseline `48235902450`, so it is deterministic, not flaky. The route refuses with a deliberately bodyless `quiet(403)`, and the condition chain is now read from source rather than guessed: `readUnoServingPresentationFacts` sets `analyticsPath` only when the Site's presentation declares `analytics.enabled === true` **and** `resolveUnoAnalyticsForward().status === "enabled"` (`uno-serving.ts:1906`); the forward is enabled only for `http://127.0.0.1:<port>/<path>` with `UNO_ANALYTICS_TEST_LOOPBACK=1` and no hosted marker (`uno-analytics-forward.ts:70-82`). The route's earlier gates — media type, `readUnoRequestOrigin`, `readUnoOrigin`, caller burst, ceiling — are the ones contact already passes through the same edge. So the next step is one instrumented run in a scratch harness that prints which of the three `UnoAnalyticsCollection` reasons is returned, not another blind edit.
2. **Baseline on both hosts** for the corrected harness: run `48235902450` (with Bootstrap `48235902339`) **ran the gate and failed on exactly those seven**, on both hosts, where `48065561717` had failed to start it at all. That is progress and it is still a failure; the candidate is not qualified.

3. **Distribution** — the isolated run relaunched at `c2c1d63` (pid 42624, `.temp/dist-c2c1d63-retry.txt`) was still executing with
   buffered output when this report was written. It is evidence for `c2c1d63` only, and the harness commit changes nothing the gate
   measures, but its verdict must still be read before it is relied on.

## Workspace

`work/uno-assurance` at `f6ea76a` (harness), with the earlier report-only commits behind it; `deployment/` byte-identical to
`c2c1d63`; the isolated clone clean at `c2c1d63`; scratch confined to `.temp/`. Prior reports are referenced by revision: `1d26a37`
(sixth cycle), `95a01c2` (fifth), `cf28815` (fourth).
