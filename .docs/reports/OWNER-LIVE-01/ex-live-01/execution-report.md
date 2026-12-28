# Execution report — EX Owner intervention `OWNER-LIVE-01` (live switcher / regional-site availability)

## Run identity

- **Actor / role:** EX. **Workspace:** `UNO-PERSISTENT` (this checkout). **Repository:** `provelopment/provelopment-foundation-uno`.
- **Authority:** the Owner dispatch of 2026-12-28, "Critical live production functionality correction", which names the live deployment, the ten configured sites, the required route (reproduce → root cause → smallest correction → targeted regression tests → local Windows and Linux → publish the verified candidate **for immediate main integration and Railway redeployment** → verify on live) and the limits (preserve security boundaries, working functionality and architecture; no forwarded-header trust without proof; no staging, Vercel, DNS change, extra Railway service or unrelated development).
- **This is an Owner-authorised bounded governance intervention, not a project step.** It creates no stream, mutates no step record, and grants nothing to `UNO-HOST-01C`, whose `S10` state (`record_revision` 6, r2 submitted for REV readiness) is unchanged and untouched. No `UNO-HOST-01C` ref, candidate or evidence was read as authority for it.
- **Report slot:** this distinct allocated slot, deliberately **not** `.docs/execution-report.md`. The canonical slot carries EX's `UNO-HOST-01C` r2 `C0` submission, which REV has not yet reviewed; overwriting a still-needed input is not permitted, so this run publishes beside it and the canonical slot is left exactly as found.
- **Attempt:** 1 (initial) on this objective. **Stream:** none created.
- **Refs:** base `main` = `origin/main` = `c2b6d0c1cc8f247d3dca9b43422742a6a40941e1`; candidate `wo/010-live-switcher-correction` = **`ee09bca23f384ffa771f6b8be142823f57bd046d`** (single parent `c2b6d0c1`; 613 tracked; 6 paths — 4 modified, 2 added); target `main`, integrated by normal fast-forward to `ee09bca`. No force, no merge commit, no pull request, no branch deleted.
- **G08 class:** public / deployment (the live Railway service). No new service, secret, domain, variable or spend was created; the only deployment effect is the `main` push the dispatch ordered.
- **Model:** this client session only; no provider switch, no fallback.

## Outcome and work performed

**Outcome: corrected, verified and integrated to `main`. One blocker remains outside EX authority — the Railway service has not yet redeployed from the `main` push, so the corrected build is not yet serving the live URL.**

1. **Reproduced against the live deployment.** All ten configured Sites were enumerated from the committed declarations and probed live (read-only): `foundation/main` `en-001`, `foundation/germany` `en-001`, `landscapes/ww` `en-001`, `landscapes/london` `en-GB`, `landscapes/los-angeles` `en-US`, `landscapes/new-york` `en-US`, `landscapes/sydney` `en-AU`, `landscapes/toronto` `en-CA`, `cleaning/ww` `en-001`, `uno/project` `en-001`. Every published locale address answers `200`, and the sitemap publishes all 150 Page addresses beneath them.
2. **The header switchers are functionally sound; the deployment was not.** Every option the Facet, Site and Page switchers render on all ten Sites was submitted to `POST /uno-context` with same-origin headers: **229 submissions, 229 `303` answers, every destination a published Page**. A real browser then drove the controls: Site switch London → Toronto (`/demo-1-toronto/en-ca`, correct title and `h1`), Facet switch Toronto → Demo Business 2 (`/demo-2/en-001`, correct title and `h1`), and the theme control (`data-theme="dark"`, `uno-theme=dark` recorded). So no functional switcher defect exists to correct.
3. **The reproducible failure is availability, and it is the product's own cost.** A page view costs the server work proportional to *all* authored Pages, repeatedly: the serving composition asks the matcher for one address at a time and every answer rebuilt the full 150-candidate route index, so one render rebuilt it ~150 times; the authority-scoped discovery plan was built twice per render (metadata and shell), each pass re-reading and re-confining all 150 sources. Measured on this machine against the live workload, the live deployment answered pages in 5–12 s and returned `502` for regional Sites under ordinary concurrency (`/demo-1-los-angeles/en-us`, `/demo-1-toronto/en-ca`, `/demo-1-london/en-gb/service-area` and others), then recovered to 1.7–2.5 s. That failure mode is exactly what "nonfunctional header switchers and inaccessible regional demo websites" looks like from a browser: the control is pressed, the `303` is issued, and the destination page never arrives.
4. **Corrected, minimally.** Three changes, no behaviour removed and no gate weakened: the route index is memoised against the identity of the two declaration values and **only while both are frozen**; the serving root freezes the declarations it resolved once per snapshot, so the memo engages exactly where a declaration is a snapshot and a mutable fixture is never served one; and the authority-scoped discovery plan is computed once per request (request-scoped React cache) instead of once for metadata and again for the shell.


## Changed paths and exact revisions

Candidate `ee09bca23f384ffa771f6b8be142823f57bd046d` (parent `c2b6d0c1`), 6 paths:

| Path | Change | What it does |
| --- | --- | --- |
| `src/core/efs/uno-route-address.ts` | modified | one built index per declaration snapshot: a `WeakMap` keyed on the identity of the manifest and the address configuration, engaged **only** when both are frozen, so a snapshot that cannot mutate cannot be answered from a stale index and an unfrozen value is never memoised |
| `src/config/uno-serving.ts` | modified | `readAuthority()` freezes the declarations of the snapshot it just resolved, once, so the index memo engages where a declaration *is* a snapshot; a refused authority carries none |
| `src/app/(site)/[...segments]/site-discovery.ts` | added | the request's one discovery plan, via React's request-scoped `cache`, so metadata and the shell share one evaluation instead of computing it twice |
| `src/app/(site)/[...segments]/page.tsx` | modified | `generateMetadata` reads the request-scoped plan |
| `src/app/(site)/[...segments]/site-shell.tsx` | modified | the shell reads the same request-scoped plan |
| `tests/unit/uno-route-index-memo.test.ts` | added | 4 targeted regression tests of the memo contract |


## Acceptance criteria and verification evidence

**1. The cost actually fell** (Windows 11, Node 26.13.1, `next start` on a production build, host `uno-starter.example`):

| Subject | Before | After |
| --- | --- | --- |
| `GET /en-001` | 1.78 s | 0.58–0.66 s |
| `GET /demo-1-london/en-gb` | 1.85 s | 0.63–0.66 s |
| `planUnoServingPage` (warm) | 44 / 38 / 35 ms | 21 / 20 / 19 ms |
| `planUnoServingDiscovery` (warm) | 1435 / 331 / 316 ms | 755 / 135 / 128 ms |
| `planUnoServingNavigation` (warm) | 48 / 45 / 46 ms | 20 / 17 / 19 ms |
| `planUnoServingContext` (warm) | 90 / 89 / 90 ms | 54 / 55 / 48 ms |

Component measurements that located the cost: `loadUnoCandidateSource` 150× = 213–234 ms (1.23–1.46 ms per call), `buildUnoSiteRouteIndex` 1–7 ms and rebuilt per candidate, `validateUnoManifestGraph` 1–4 ms, `resolveUnoCommittedLocales` ×10 = 11 ms, read+hash of all 151 sources = 11–15 ms.

**2. Nothing a visitor or crawler reads changed.** Against live production (previous build) and the corrected local build: `/sitemap.xml` **byte-identical** (26 333 bytes), `/robots.txt` **byte-identical** (51 bytes), and `/en-001` identical in title, `h1` and all nine switcher option values — the only divergence is Turbopack's own chunk file names.

**3. Windows local gates.** `pnpm test` **2052/2052 pass** (87 files, including the committed-fixture discovery matrix that mutates a copy through thirty successive edits, and the discovery source cache); `typecheck`; `lint`; `test:docs`; `test:architecture`; `test:boundaries` (182 files, 530 edges, 0 violations); `test:extension` 53/53; `test:contact` 40/40; `test:contact:states` 97/97; `test:providers` 113/113; `test:bundle:privacy`; `test:bootstrap`; `test:distribution` **1477 passed, 0 failed, 1 skipped** (the known Windows link-creation fixture limitation) with release digest `81d41a792e9736deb6bc4e62fa73a3d3e610eaee1c213dcb18f804a708dd6ad2`; `build`; `test:http` **764/764**.

**4. Linux local gates.** The candidate tree was cloned at the exact commit into `.temp/linux-tree` and run in `node:26-bookworm`: `install --frozen-lockfile`, `typecheck`, `lint`, `test:docs`, `test:architecture`, `test:boundaries`, `build` and `test:http` **764/764** all green. The unit suite passed 84/87 files; three files (`uno-governed-public-contact`, `uno-serving-qualified-authority`, `uno-readiness`) failed **only** on vitest's 5 s default timeout under a Docker-Desktop bind mount of a Windows directory — re-run unchanged with `--testTimeout=120000` they pass **41/41 in 10.45 s**. That is an I/O characteristic of the mount, not of the change; the same files pass on Windows and on hosted ubuntu.

**5. Fresh two-host CI on the integrated commit.** Run **52202528885** ("Verify U01 baseline", `push`, branch `main`, `head_sha` `ee09bca`, attempt 1): **success**, job `verify (ubuntu-24.04)` 01:29:04→01:34:21 and job `verify (windows-2025)` →01:35:56, both `success`.

**6. Integration.** `origin/main` moved `c2b6d0c..ee09bca` by fast-forward; `git rev-parse origin/main` = `ee09bca23f384ffa771f6b8be142823f57bd046d`. Local `main` was fetched to the same object. Candidate ref `wo/010-live-switcher-correction` is published at that SHA; the `main` push was the integration, not a candidate-only push.

**7. Live deployment — not yet the corrected build.** Twenty polls across ~9 minutes after integration, then two further checks ~25 minutes after, still serve the previous build (chunk `static/chunks/3_pnb_0xacx4c.js`, the `c2b6d0c1` build). The live URL therefore still carries the defect this run corrected. Browser re-verification of the correction on live is **not run**, and no claim is made that it is.


## Deviations, blockers and not-run checks

**Blocker (outside EX authority).** The Railway service has not redeployed from the `main` push. EX has no Railway access — the Railway integration is not connected in this session and no provider credential exists — and G03 forbids EX remote provider writes, so the redeploy is an Owner action (Railway dashboard → service → Deploy, or wait for a scheduled deploy if the service is not set to deploy on push). Until it lands, the live URL serves `c2b6d0c1` and the corrected build's live behaviour is unverified. **Re-verification on live (browser switcher sweep + ten-site sweep + latency) is the one outstanding step**, and it is a five-minute check once the new build is serving.

**Two observed address shapes were NOT corrected, deliberately.** They are behaviour, not the reported failure, and changing them would have been unauthorised scope on a live site:
- `GET /demo-1-london` (a Site's own prefix with no locale) answers `404`. The locale-less entry redirect covers the declaration's **entry** Site only, by design; extending it to every bound Site is a contract change that needs its own order.
- `GET /demo-1-london/en-GB` (the authored tag in the address) answers `404`; the published address is the lower-case path key `/en-gb`, which is what the sitemap, `hreflang` `href` and every switcher option already use.
Both are recorded for Owner decision rather than silently "fixed". **The ten published locale addresses themselves all answer `200`** (item 3 of the dispatch), so this is not a reachability failure.

**Live symptoms that are partly platform-side, stated honestly.** The same previous build measured 5–12 s with intermittent `502`s during one period and 1.7–2.5 s during another, with no code change; the deployment sits in Singapore behind a variable edge. The CPU-cost reduction this run delivers is measured and reproducible locally (2.8× on a page render, 2.4× on the discovery plan alone); how much of the remaining live latency the platform adds cannot be attributed from here, and the report does not claim a live latency number for the corrected build.

**`502`s were observed under concurrency, not under single-request browsing.** The reproductions that produced them used six concurrent requests. Whether the pre-correction build also failed under a single visitor's ordinary browsing was not established; the correction is justified by measured server-side cost and by the observed `502` matrix, not by a claim that every visitor saw an error.

**Not run:** live verification of the corrected build (blocker above); neutral-lineage (`origin/template/neutral`) propagation (not requested, and not a project step of this intervention); any AUD pass (no audit gate was assigned); `UNO-HOST-01C`'s own `K`/`C` gates (different order, untouched).

**One pre-existing gate condition, recorded so it is not mistaken for a regression.** `pnpm test:bootstrap` was run on the integrated **`main`** tree, where it passes (`verify-bootstrap: OK`). On the governance branch `seaop/communication` the same gate fails, and did so before this run: that branch carries the SEAOP `.docs` layout (`plan.md`, `architecture.md`, `assignments/`, `state/`), while `scripts/verify-bootstrap.mjs` asserts the legacy `.docs/00-master-plan…` inventory. Nothing in this run's changed paths touches `.docs`, `README.md` or the gate. Not corrected here, because the gate is a product-tree gate and this intervention is not authorised to restructure the governance tree.

## Workspace, documentation parity and hygiene

- **Local state:** one persistent checkout, `UNO-PERSISTENT`. Branch `seaop/communication` holds this report; `main`, `origin/main` and `wo/010-live-switcher-correction` all hold `ee09bca`. Working tree clean before publication of this report.
- **Scratch (G05):** all scratch lived in `.temp/` (`probe-*.ps1`, `probe-*.mjs`, `diag-*.mjs`, `compare-*.mjs`, `watch-*.mjs`, `live-*.html`, `main-manifest.json`, `sitemap.xml`, server logs, `commit-msg.txt`, `prof/`, and the Linux clone `linux-tree/`). `TEMP`/`TMP` were redirected into it for every child process. Two Docker containers (`uno-linux`, `uno-linux-retest`, image `node:26-bookworm`) ran against that clone and both exited 0; they and the clone are removed before return, with the removal recorded in the Owner return.
- **No system-temp residue** beyond the tool harness's own log files, which this run does not own and did not create deliberately.
- **Not touched:** `deployment/**`, `public/**`, dictionaries, workflows, `package.json`, the lockfile, `.seaop/**`, `AGENTS.md`, `.docs/plan.md`, `.docs/execution-plan.md`, `S10.yaml`, the canonical `.docs/execution-report.md`, and every `UNO-HOST-01C` ref and record.

No path was deleted; no declaration, content, dictionary, route, public asset, workflow, dependency or lockfile changed. The canonical-origin and host-posture rules are untouched, and `UNO_TRUST_FORWARDED_HEADERS` was not set, read or enabled: forwarded-header trust remains absent by default and was not taken on trust.


## Remaining work and next handoff

1. **Owner:** trigger the Railway redeploy of `main` `ee09bca` (dashboard → service → Deploy, or confirm why the push did not). Nothing else blocks it; the build is green on both CI hosts and the packaging gate is green.
2. **Then, in one short pass (EX or Owner):** load each of the ten published addresses at the Railway URL and confirm `200` and 1–3 s; press one Site switcher option and one Page switcher option in a browser and confirm the destination renders; confirm `/sitemap.xml` and `/robots.txt` are unchanged. The expected values are recorded above.
3. **Owner decision (optional, separate order):** whether the two address shapes noted under *Deviations* should be accepted as designed (`/demo-1-london` → 404, `/demo-1-london/en-GB` → 404) or given locale-entry and canonical-spelling redirects. Neither affects the ten published locale addresses.
4. **Not part of this intervention:** neutral-lineage propagation, `UNO-HOST-01C` progression (still awaiting REV readiness), and release/sealing.

## Owner progress report

- **What I did.** Reproduced the live report exhaustively and found the switchers functionally sound — 229/229 rendered switcher options across all ten Sites answered `303` to a published destination, and a real browser completed a Site switch, a Facet switch and a theme switch. What is not sound is the deployment's per-request cost: every page render rebuilt the whole 150-candidate address index about 150 times and built the site-wide discovery plan twice, so the live service answered in 5–12 s and returned `502` for regional Sites under modest concurrency. I corrected that cost with three minimal changes (snapshot-keyed index memo, frozen declaration snapshot, one discovery plan per request), added four targeted regression tests, verified on Windows and Linux, integrated to `main` by fast-forward, and confirmed fresh two-host CI green on the integrated commit.
- **The evidence.** Page render 1.78 s → 0.58–0.66 s and discovery 316 ms → 128 ms locally; sitemap and robots byte-identical to production; Windows gates 2052 unit tests and 764 HTTP assertions green plus every specialised gate; Linux gate set green (three timeout-only re-runs green at 41/41); packaging 1477/0/1 with digest `81d41a79…`; CI run 52202528885 success on ubuntu-24.04 and windows-2025; `origin/main` = `ee09bca`.
- **What remains.** The live URL still serves the previous build: Railway has not redeployed from the `main` push in ~25 minutes. That is the single blocker and it needs your dashboard access. Two address shapes (`/demo-1-london` and `/demo-1-london/en-GB`) still answer `404` by design; the ten published locale addresses all answer `200`.
- **Spend, CI, deployment and authority effect.** No spend, no new Railway service, secret, variable or domain, no DNS or Vercel change, no forwarded-header trust. One push to `main` (the integration you ordered) plus one candidate branch, which started one free public two-host CI run and should have queued the Railway build. The Railway redeploy has not been observed; **you will need to trigger it**, after which the five-minute live check in item 2 completes the verification.
