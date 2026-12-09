# Execution report — three endpoints now authorise the authority they arrived on

**Tested technical revision `5dc3c86`.** Product and deployment inputs unchanged at
`c2c1d638dc9db63c36e53b885b48db66224c024c`; `deployment/` is byte-identical to it. Verdict: **not qualified.** Bootstrap passes on both
hosts; Baseline now reaches step 35 and stops there. No main publication, release, tag, donor change or provider activation; nine Sites,
149 Pages, starter, branding and navigation intact.

## What was wrong, and what changed

**One defect class, three endpoints.** Each resolved its authority from something other than the request it was answering, so behind the
declared platform edge every one of them refused traffic that had legitimately arrived.

- **Analytics collector** (`src/app/api/analytics/route.ts`) was handed the raw `Request`. That object has no `host` property, so
  `readRequestInput` returned `null`, `resolveUnoServingRequest` refused as `serving:input-invalid`, and every collection answered the
  bodyless `403` — with the Site opted in and the endpoint configured. It now resolves for `origin.host`, the authority its own origin
  check verified, exactly as the contact endpoint always has. Proven first by a bounded in-process diagnostic (six request shapes, all
  `analytics:publication-unproven`) and separately by a new guard test that the committed presentation validates and that the served
  Site (`foundation/main`) is the Site that declares the opt-in.
- **Media route** (`src/app/uno-media/[...segments]/route.ts`) authorised from `request.headers.get("host")`, the socket address, in both
  `GET` and `HEAD`. One `originHost()` resolver now derives the authority from the connection, or from forwarded headers **only** under a
  declared trust, and both handlers use it.

**The edge fixture** (`scripts/support/authority-edge.mjs`) no longer buffers whole bodies: it pipes them, so a stalled, oversized or
cancelled body reaches the application with its real shape. It strips every caller-supplied `x-forwarded-*`, `x-real-ip` and `forwarded`
claim and writes the authority it presents plus the peer address it observed; it answers `421` to any arrival on a name it does not
present. `U05_EDGE` proves both halves each run. Certificate trust remains scoped to the single launched browser process.

**Process lifetime.** A wedged run cost this campaign two distribution attempts and once distorted a timing measurement. The earlier
retry on 9 December sat for two hours with flat CPU and an empty log, so it was terminated and is disclosed rather than transferred.
`scripts/support/durable-run.mjs` now runs such work with synchronous log writes, a 15-second heartbeat and a final verdict line.

## Measured

- `pnpm test:contact:states`: **97 passed, 0 failed** (was 88/7), all analytics assertions included.
- `pnpm test:actions` (F1): **52 passed, 0 failed** (was "server did not start"), migrated to the declared authority through the edge.
- `pnpm test:media` (F2): **61 passed, 4 failed** — poster and caption-track assertions answer `404` with an empty body. The media
  authorisation fix did not change this, which places the residual in the fixture/build boundary: the gate installs its media after the
  production build, and this route is served from a built artifact.
- `pnpm test`: **81 files, 1968 tests, 0 failures** (14–20 s on an idle machine). Last cycle's 6.1 s discovery failure was a wedged local
  run competing for CPU, not code.
- Hosted, on `5dc3c86`: Bootstrap [48248271460](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/48248271460)
  **success on both hosts**; Baseline
  [48248271505](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/48248271505) fails **only** at step 35 (F2).
  Earlier: Baseline [48245730954](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/48245730954) failed only at
  step 34 (F1) — fixed since — and at step 32 before that; Bootstrap `48245731365` passed.

## Open, in order

1. **F2 media assets** — four assertions. The route authorises correctly now; the remaining question is how a fixture-supplied asset
   reaches a built artifact. Either the gate builds after installing its media, or the media zone is read from disk at request time;
   that decision belongs with the media-zone design, not with the gate.
2. **Everything behind step 35** — U03/U04, readiness, presentation, responsive and distribution steps have not run on this revision.
3. **Distribution verdict for `5dc3c86`** — the durable run (`.temp/dist-final.log`, heartbeat still advancing) had not finished; nothing
   from the terminated run is claimed.
4. **A disclosed characteristic, not a defect to fix blind**: a declared-authority Page render costs ≈8 s per request while a loopback
   refusal answers in ≈10 ms, by design — `uno-serving.ts:162` states that nothing beyond the authority is memoised and every request
   re-reads and re-validates its Page.

Prior reports by revision: `11e5903`, `59ea420`, `1d26a37`.
