# Execution report — the collector authorises the authority it verified

**Tested technical revision `c1a1c5b`** (harness and one product file); product and deployment inputs unchanged at
`c2c1d638dc9db63c36e53b885b48db66224c024c`, `deployment/` byte-identical to it. Previous revisions this cycle: `29aa2bb`, `d249af0`.
Verdict: **not qualified.** The lifecycle gate is green; a sibling gate newly reached its asset assertions and fails four of them.
No main publication, release, tag, donor change or provider activation; nine Sites, 149 Pages, starter, branding and navigation intact.

## The defect, and why it hid

`resolveUnoAnalyticsCollection(request, event.path)` was handed the raw `Request`. That object carries no `host` property, so
`readRequestInput` returned `null`, `resolveUnoServingRequest` refused with `serving:input-invalid`, and the collector answered the
deliberately bodyless `403` for **every** collection — with the Site opted in and the endpoint configured. It was unproven, not
disallowed, and no fixture could have fixed it.

I proved it with a bounded, redacted in-process diagnostic rather than by inspection alone: six request shapes (forwarded only, host
only, both; two Page paths) each returned `analytics:publication-unproven`. Two fixture facts were then established by a permanent
guard test — the committed presentation validates, and with the gate's opt-in installed the served Site (`foundation/main`) is the Site
that declares it — which left the resolver as the only remaining cause.

The fix is the product's own convention: the contact endpoint has always resolved publication for `origin.host`, the authority its
origin check verified. The collector now does the same — `resolveUnoAnalyticsCollection({ host: origin.host }, event.path)` — and a
test asserts the route never passes the raw request again.

## The edge fixture, corrected

`scripts/support/authority-edge.mjs` now streams the body through (`pipe`) instead of buffering it, so a stalled, oversized or
cancelled body reaches the application with its real shape; it removes every caller-supplied `x-forwarded-*`, `x-real-ip` and
`forwarded` claim and writes in its place the authority it presents and the peer address it observed; and it refuses with `421` any
arrival on a name it does not present. Two assertions prove both halves on every run (`U05_EDGE`). Certificate trust stays scoped to
the one browser process the gate launches; no OS trust store, DNS, privileged port or external service is touched.

## Measured

- Lifecycle gate `pnpm test:contact:states`: **97 passed, 0 failed** (was 88/7), including all seven analytics assertions and both new
  `U05_EDGE` checks.
- F1 `pnpm test:actions`: **52 passed, 0 failed** (was "server did not start"), migrated to the declared authority through the same edge.
- F2 `pnpm test:media`: **61 passed, 4 failed** — the poster and caption-track assertions `404` with an empty body. This gate had never
  run past its first browser leg before, so these are newly exposed, not regressions.
- Unit suite on an idle machine: **81 files, 1968 tests, 0 failures in 14 s**. The 6.1 s discovery failure reported last cycle was
  contention from a wedged local run competing for the CPU, not code.
- Hosted: Bootstrap [48245731365](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/48245731365) on `c1a1c5b`;
  Baseline [48245730954](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/48245730954) on `c1a1c5b` was still
  running when this was written. Baseline [48241499250](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/48241499250)
  on `29aa2bb` failed **only** at step 34 (F1) with 39 steps passing, including the whole contact-lifecycle step.

## Distribution

The retry launched on 9 December wedged before writing a byte: two hours with flat CPU and no output, so it could never have produced a
verdict. I terminated it and disclosed it here rather than transfer anything from it. The replacement runs through
`scripts/support/durable-run.mjs` — synchronous log writes, a 15-second heartbeat and a final verdict line, so a run outlives the session
that started it — and was still executing at `c1a1c5b` when this was written; its record is `.temp/dist-final.log`.

## Open, in order

1. **F2 asset serving** — four assertions, `404` with an empty body for `/uno-media/en-001/…`. The media route refuses a document that
   is served, so the next step is the asset route's ownership/publication decision, not the gate.
2. **The steps still skipped behind it** — U03/U04, readiness and the distribution steps have not executed on this revision.
3. **Distribution verdict for `c1a1c5b`**, which must be read from the durable record before any candidate claim.
4. **A performance characteristic, disclosed not fixed**: a declared-authority Page render costs ≈8 s per request (loopback refusal
   answers in ≈10 ms), by design — `uno-serving.ts:162` states that nothing beyond the authority is memoised and every request re-reads
   and re-validates its Page. It is slow, not wrong, and it makes browser gates long.

Prior reports by revision: `59ea420` (seventh), `1d26a37` (sixth), `95a01c2` (fifth).
