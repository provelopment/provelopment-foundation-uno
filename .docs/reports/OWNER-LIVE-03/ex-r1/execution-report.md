# Execution report — EX, OWNER-LIVE-03 r1 implementation and candidate verification

## Run identity

- **Actor / role:** EX (execution actor, local Git publication only).
- **Assignment / revision / stream:** `OWNER-LIVE-03` r1; stream `S11` rr4; milestone `NEXT`; attempt `1`.
- **Risk class / route / delegation:** High-impact; full route; `delegation: null` (no D1–D4). Owner-authorized bounded intervention **D** during this run (see Deviations).
- **Repository / workspace:** `https://github.com/provelopment/provelopment-foundation-uno`; serial `UNO-PERSISTENT` checkout, no worktree, no sibling checkout.
- **Pinned inputs:** communication `d722a26668f23f8291c35a7c8453860f643d3f6a` (MCA EX authority `.docs/reports/OWNER-LIVE-03/mca-ex-authority-r1/execution-report.md`, `S11.yaml` rr4, order `.docs/assignments/OWNER-LIVE-03.md`, `execution-plan.md` rev 34), REV readiness `06ce9b008defb6955848862d4233d447d7275371`.
- **Bases / candidates (pushed, non-deploying refs):**

| Lineage | Base (expected target tip) | Candidate ref | Candidate SHA | Tree | Parent |
| --- | --- | --- | --- | --- | --- |
| main | `d64e74e817cae1d39dfb37ec70829fa19bbe380c` | `wo/013-owner-live-03-main` | `0399fb225eb32ff8dc6bcd2ec63604b765e81606` | `019828e6ccf92bb33b1869a417e91d2932449133` | `a6d4c25ecade1f24797af4250728a233bd794066` |
| neutral | `06276eccf9fb3a1557fa32bb22d0115389ebe60e` | `wo/014-owner-live-03-neutral` | `2c32b4c0d990188f72673ed7cc3c2ad4989e4cbd` | `8c0a47dfd089d89e1259408d14824e95178fec7a` | `06276eccf9fb3a1557fa32bb22d0115389ebe60e` |

- **G08 compute class:** public / deployment. Free public CI only; the candidate refs are outside every push trigger, no pull request was opened, and `verify-u01.yml` is `contents: read` with no deploy step. Zero spend, zero deployment, zero provider write.
- **Environment:** Windows 11, Node 26.13.1, pnpm 11.6.0, local Git; Linux proof in `node:26-bookworm` (Node 26.15.1, pnpm 11.6.0) on Docker; repo-local headless Chromium `.temp/uno-u03-browsers`.

## Work performed (all six Owner requirements)

1. **Header captions (§1).** Facet, Site and Page captions are visually hidden (`uno-visually-hidden`) and remain the control's programmatic name; the selected value stays visible, a one-choice selector still states its value, and an unavailable selector is omitted exactly as before. Language keeps its visible caption wherever offered. LIVE-02 preserved: one delegated `change` listener per document, changed-value-only commit, one `<noscript>` explicit control, no action on unchanged/dismissal, no script on a stated-value-only row.
2. **Top bar (§2).** The `bar` landmark renders directly after the header (never inside it) with each destination's confined mark or built-in glyph plus its localized label. Expanded by default; one native `<details>` disclosure collapses it to marks alone while the same links, order, `aria-current` and authored accessible names remain. State is document-only (no cookie, no hydration boundary, no second focusable list), survives resize and is usable without script. Top geometry is sticky at its pin threshold with the header scrolling independently; the bottom placement keeps its fixed bar and reserve; rail/mobile overlay and native scrolling untouched.
3. **Menu location (§3).** A native chooser offers **Sidebar / Menu Bar Top / Menu Bar Bottom**; the server-rendered selection is the effective location. `uno-nav` stores `sidebar`, `bar-top` or `bar-bottom`; legacy `bar` is interpreted through the Site's own authored `barPosition` (existing `bottom` default) and legacy `sidebar` keeps its meaning. A chooser-disabled Site ignores any stored value and refuses the write. The route accepts the legacy path form and the `choice` form with one validated field.
4. **Display (§4).** A native chooser offers **Light / Dark / System** on `auto` Sites, posts the bounded `choice` form, and states the effective choice. A fixed authored scheme always wins, offers no control and rejects the write; `auto` clears any fixed document override so the stylesheet answers the OS in the same open document; missing/invalid values resolve to System. Both choosers use the existing POST + delegate model and a `<noscript>` submit control.
5. **Authored names and directory (§5).** `context.facets` labels for `landscapes`/`cleaning` are **Ashcombe Landscapes & Gardens** / **Ashcombe Cleaning Co.** in all five authored locales; regional Sites, business navigation, marks and neutral data are untouched. A generic opt-in `directoryUseDefaultSite` flag (fail-closed; `true` requires a valid `defaultSiteId` of the same Facet) is applied only in `planUnoServingSiteDirectory` through the pure `groupUnoSiteDirectoryEntries`: an opted-in Facet contributes only its proven representative Home, or nothing when that Home is unproven; unflagged Facets keep one entry per proven Site and order is preserved. The main `/` directory now shows one Landscapes entry at `/demo-1/en-001`, Cleaning at `/demo-2/en-001`, every other entry unchanged; URL confinement still uses the full declared Home set.
6. **Neutral parity.** The neutral candidate carries the same shared bytes for every shared path (verified below), neutral Home/About/Components, marks and origin unchanged, neutral `deployment/**` untouched except equivalent menu copy in `deployment/i18n/en-001.json`, plus the LIVE-01 catch-up (`site-discovery.ts`, `page.tsx`, `uno-route-address.ts`, `tests/unit/uno-route-index-memo.test.ts`, `site-shell.tsx`, `uno-serving.ts`) **including** the shared LIVE-03 changes. No Ashcombe names, ids, prefixes or inventory rules exist in shared code.
7. **Clarifications O1–O5.** O1 LF preserved, committed `site.config.json` 32,451 bytes ≤ 32,768. O2 catch-all route files retained, preference actions `/uno-(nav|theme)/choice/<path>` match the distribution gate, legacy POST preserved, primary navigation keeps `aria-label` immediately before `className="uno-nav"`. O3 fixed themes enforced in `layout.tsx` and `uno-theme`; one request-scoped navigation plan shared by layout and shell (`readSiteNavigationPlan`). O4 the directory flag is strictly fail-closed; the four menu keys are optional dictionary keys with truthful fallbacks. O5 the HTTP gate resolves `.temp/uno-u03-browsers` before dynamic Playwright import and derives its browser checks from declarations.

## Changed paths and exact revisions

Published by normal fast-forward local Git on the two authorised candidate refs (both new; no PR, no merge). Complete `git diff --name-status` against each base:

**main `d64e74e8…` → `0399fb22…` (24 files):** `M` `OPERATIONS.md`; `M` `deployment/i18n/en-001.json`, `en-au.json`, `en-ca.json`, `en-gb.json`, `en-us.json`; `M` `deployment/site.config.json`; `M` `scripts/verify-u01-http.mjs`; `M` `scripts/verify-u05-enabled-states.mjs` (Owner D); `M` `src/app/(site)/[...segments]/layout.tsx`, `site-shell.tsx`; `M` `src/app/globals.css`; `M` `src/app/uno-nav/[...target]/route.ts`, `src/app/uno-theme/[...target]/route.ts`; `M` `src/components/uno-site-shell.tsx`; `M` `src/config/uno-serving.ts`; `M` `src/core/efs/uno-presentation-shell.ts`, `src/core/efs/uno-presentation.ts`; `M` `src/core/i18n/uno-dictionary.ts`; `M` `tests/unit/uno-context-commit-on-change.test.tsx`, `uno-dictionary.test.ts`, `uno-serving-qualified-authority.test.ts`, `uno-site-navigation.test.ts`. No file added or deleted.

**neutral `06276ecc…` → `2c32b4c0…` (23 files, 2 added):** the same shared source/test/script/`OPERATIONS.md` set, plus `M` `src/app/(site)/[...segments]/page.tsx`, `M` `src/core/efs/uno-route-address.ts`, `A` `src/app/(site)/[...segments]/site-discovery.ts`, `A` `tests/unit/uno-route-index-memo.test.ts` (LIVE-01 catch-up), and `M` `deployment/i18n/en-001.json` only (neutral menu copy). No neutral `site.config`/Home/About/Components/mark/origin change.

**Shared-byte parity.** `git diff --stat` between the two candidates over the listed shared path set is **empty**: `OPERATIONS.md`, `scripts/verify-u01-http.mjs`, `scripts/verify-u05-enabled-states.mjs`, `src/app/(site)/[...segments]/{layout,page,site-discovery,site-shell}`, `src/app/globals.css`, `src/app/uno-nav/[...target]/route.ts`, `src/app/uno-theme/[...target]/route.ts`, `src/components/uno-site-shell.tsx`, `src/config/uno-serving.ts`, `src/core/efs/{uno-presentation-shell,uno-presentation,uno-route-address}.ts`, `src/core/i18n/uno-dictionary.ts`, and the six shared direct test files. Tracked counts: main 614, neutral 441. Only `deployment/**` (authored copy) differs, as approved.

## Verification evidence (exact objects)

### Free GitHub CI — exact candidate SHAs, both hosts

| Candidate | Run / attempt | head_sha | ubuntu-24.04 | windows-2025 | Event |
| --- | --- | --- | --- | --- | --- |
| main | [52277234379](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/52277234379) attempt 1 | `0399fb225eb32ff8dc6bcd2ec63604b765e81606` | success | success | `workflow_dispatch` |
| neutral | [52278486716](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/52278486716) attempt 1 | `2c32b4c0d990188f72673ed7cc3c2ad4989e4cbd` | success | success | `workflow_dispatch` |

Every step of the pinned `verify-u01.yml` is green on both hosts (Node 26/pnpm 11.6.0 frozen install, security floors, advisories, bootstrap, architecture, resolved boundaries, module extension, lint, typecheck, unit, build, bundle privacy, function inputs, contact integrity, contact lifecycle with real Chromium, provider contracts, operator docs, wiring/lifecycle, production HTTP **including the new 808-check HTTP + Chromium gate**). No push-triggered run occurred on either ref; no PR exists.

### Local gates — Windows (per lineage, exact committed tree)

- **main `0399fb22…`:** lint PASS; typecheck PASS; unit **2067/2067** (88 files); build PASS; `verify-u01-http` **808 passed / 0 failed** (includes 60+ real-Chromium interaction checks); extension **53/0**; bootstrap PASS; architecture **24/0**; boundaries **531 edges / 0 violations**; bundle privacy PASS; function inputs **23/0**; contact integrity **40/0**; contact lifecycle **97/0** (on `a6d4c25`; the later commit changes only a test file — CI re-ran it green at `0399fb2`); providers **113/0**; docs **7/0**; brand copy **30/0**; Node-26 floor **31/0**; installation eligibility **73/0 (6 skipped)**; security-exception **21/0** + script ACCEPTED; distribution **1477/0 (1 skipped: this Windows host refuses to create a link)**, digest `8a4c8116…` — run on the superseded first candidate `f0973cf`, not re-run after the content change because it is outside `verify-u01.yml` and no workflow gate consumes it; the deterministic/reproducible mechanism was exercised.
- **neutral `2c32b4c0…`:** lint/typecheck/unit **2067/2067**/build PASS; `verify-u01-http` **203/0**; contact lifecycle **97/0**; extension **53/0**; bootstrap/architecture/boundaries/docs/brand copy/Node-26/eligibility/privacy/function-inputs PASS (same counts as main); no distribution run (outside the workflow gate set).

### Local gates — Linux (Node 26 container, fresh install from `git archive` of each exact candidate)

- **main:** `pnpm install --frozen-lockfile --ignore-scripts`, lint, typecheck, unit (2067), build, headless Chromium install, `pnpm test:http` → **808 passed / 0 failed**, exit 0.
- **neutral:** same sequence → **203 passed / 0 failed**, exit 0.
- Windows and Linux are distinct hosts; both were local-first before the remote CI runs above.

### Chromium interaction proof (in `scripts/verify-u01-http.mjs`, declaration-derived, both lineages)

Real Chromium on the production build over a loopback proxy that sends the declared `Host` (no test-only routing rule in the product): one primary landmark; the bar is the header's next sibling and not inside it; expanded labels + confined marks; pointer collapse hides only labels while links/order/`aria-current`/names persist; collapse does not move the header identity; native toggle is keyboard-operable; no horizontal overflow and an unobscured focused destination at 320/390/768/1280 px and 400 px height; footer reachable; sticky top pin and independent header scroll, or fixed bottom bar with reserved clearance; menu chooser: one POST for Menu Bar Top, one for Menu Bar Bottom, none on unchanged/dismissal, one keyboard change, Sidebar renders the rail with no second list; display chooser: one POST, Dark applied and stated, fixed choice overrides OS media, System stores no override and follows OS light→dark in the same open document; context selectors (main only): captions hidden, changed selection = exactly one POST, unchanged = none; no-script: expanded usable bar, native collapse, explicit submit records the same choice. All 808 (main) / 203 (neutral) checks passed on Windows **and** Linux, and in both CI hosts.

### Preferences, regional and directory evidence

- Fresh/seeded/legacy cookie matrix is exercised by the HTTP gate's preference block on both lineages (default Top; each location after reload; legacy `bar` through authored placement; sidebar; invalid values; fixed Sites), plus the real-browser transitions above.
- Every declared published Page of every Site is fetched (main: 9 Sites; neutral: starter), each Site's authored navigation targets are followed, and outeTarget/action links are asserted as real anchors. Directory: `/` shows exactly the projected Home subset - one Landscapes entry (`/demo-1/en-001`), Cleaning (`/demo-2/en-001`), the unaffected entries - every absolute link still confined to the full declared Home set or the two source anchors. Unit proofs pin the pure grouping rule (unflagged unchanged, flagged representative only, unproven representative omitted) and the committed flags/labels.

### Performance (LIVE-01 parity)

Same host, Node 26, production build, sequential interleaved rounds (candidate → base → candidate), 3 warm-ups + **12 timed** observations per route, raw medians in ms:

| Lineage | Route | Candidate round 1 | Base | Candidate round 2 | Verdict |
| --- | --- | --- | --- | --- | --- |
| main | `/en-001` | 559.2 | 587.8 | 584.4 | −0.6% vs base in the bracketing round (no slowdown) |
| main | `/demo-1-london/en-gb` | 605.8 | 629.0 | 633.6 | +0.7% vs base (within noise) |
| neutral | `/en-001` | 38.4 | 48.2 | — | 20% faster (LIVE-01 catch-up) |
| neutral | `/en-001/components` | 37.6 | 50.6 | — | 26% faster |

The structural guard is unchanged and proven: one discovery plan (`readSiteDiscovery`) and one navigation plan (`readSiteNavigationPlan`, primitives-keyed React `cache`) per request; `tests/unit/uno-route-index-memo.test.ts` and the navigation memo's own tests pass on both candidates. No duplicate index/discovery work and no reproducible >10% slowdown; nothing waived.

## Deviations, blockers and not-run checks

- **Owner-authorised deviation D (recorded).** `pnpm test:contact:states` failed 8 analytics checks on the first complete candidate while passing 97/97 at the base. Cause proven: its fixture rewrote `site.config.json` with `JSON.stringify(…, null, 2)`, adding 196 formatting bytes plus the `analytics` block, pushing the fixture to **32,801 > the product's 32,768-byte presentation read budget**, so the presentation read `absent` (verified directly: `readUnoServingPresentationConfig()` → `absent`). Under your explicit decision **D** I (a) removed the three redundant `defaultSiteId` values that each equal their Facet's first listed Site (`uno/project`, `foundation/main`, `cleaning/ww`; every selector destination is unchanged, Landscapes' required default retained) — committed file now 32,451 bytes — and (b) changed the fixture to write the opt-in compactly (`JSON.stringify(document)`), which changes no key/value/order and still restores the authored bytes verbatim (the gate restores byte-identically and now passes 97/97). No product budget was relaxed.
- **Blockers:** none remaining.
- **Not run:** neutral integration, main integration, Railway/Vercel/DNS, live verification, rollback, AUD, closure/G11 retirement, release/tag — all outside EX authority. Distribution on the final main SHA and on neutral (outside the workflow gate set; see above). No production traffic, PII or generated load.

## Workspace, documentation parity and hygiene

- Workspace began clean on `seaop/communication@d722a266…`; product work occurred only on the two candidate branches; communication materialisation remains distinct (this report and one state increment only).
- Inherited `.temp/C19-r27/` and `.temp/system-commandline-sentinel-files/` were observed and left untouched (not run-owned). This run's scratch is confined to `.temp/` (performance and Linux scripts/output, one temporary probe) and is removed at exit; no run-owned system-temp paths remain. The repo-local `.temp/uno-u03-browsers` and the `uno-linux-scratch` Docker volume are regenerable test tooling, left in place exactly as the workflow installs its Chromium.
- No credential, recipient, token or private path is disclosed. No other stream, S10 record, canonical report, plan or governance file was modified.

## Remaining work and next handoff

- **From / to:** EX → **independent REV candidate acceptance** (High-impact; acceptance and any integration authority are REV/MCA/Owner decisions, never EX).
- **Repo / stream / assignment:** `https://github.com/provelopment/provelopment-foundation-uno` · `S11` · `OWNER-LIVE-03` r1 · attempt 1.
- **Candidates (pushed, exact):** `wo/013-owner-live-03-main` `0399fb225eb32ff8dc6bcd2ec63604b765e81606` (tree `019828e6ccf92bb33b1869a417e91d2932449133`, base `d64e74e8…`); `wo/014-owner-live-03-neutral` `2c32b4c0d990188f72673ed7cc3c2ad4989e4cbd` (tree `8c0a47dfd089d89e1259408d14824e95178fec7a`, base `06276ecc…`).
- **Required read:** `AGENTS.md`; `.seaop/roles/rev.md`; `.seaop/procedures/rev.md`; git-github, model-allocation, review-assurance and verification skills; `.docs/assignments/OWNER-LIVE-03.md`; `.docs/execution-plan.md` rev 34; `S11.yaml`; this report.
- **Action:** accept or direct rework on the exact pair; if accepted, proceed **neutral integration first** under separate MCA/Owner authority, then the pre-`main` Owner/operator Railway readback and explicit deployment authority before any `main` push. Recommended integration window: low-traffic, operator-monitored, with the last-known-good Railway deployment recorded before the neutral fast-forward and before any later main authorisation.

## Owner progress report

- **What I did.** Implemented all six Owner requirements and O1–O5 on both lineages, applied the MCA-confirmed ADR-002 §5 directory projection, preserved LIVE-01/LIVE-02 behaviour, verified with real Chromium interaction, local Windows **and** Linux runs, interleaved performance rounds, and free two-host CI on both exact candidates. The only interruption was the proven fixture/budget conflict, resolved under your explicit decision D without relaxing any product contract.
- **The evidence.** Main CI [52277234379](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/52277234379) and neutral CI [52278486716](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/52278486716) — both hosts green at `0399fb2…` / `2c32b4c…`; local Windows unit 2067/2067, HTTP+Chromium 808/0 (main) and 203/0 (neutral), all other gates green as tabulated; Linux container 808/0 and 203/0; directory, preferences and regional coverage as above; performance medians 559/584 vs 588 and 606/634 vs 629 on main, 38/38 vs 48/51 on neutral.
- **What remains.** Independent REV acceptance of the exact pair, separate neutral integration authority and confirmation, the Owner/operator Railway posture/rollback readback plus explicit authority for the automatic production deployment caused by the `main` push, separate `main` integration, SHA-attributed live verification and Owner visual acceptance, then independent AUD and MCA closure/G11 retirement.
- **Spend, CI, deployment and authority effect.** Two free `workflow_dispatch` runs on the candidate refs (both green; no push-triggered run, no PR); zero spend; zero Railway/Vercel/DNS or provider write; zero deployment; no integration, release, rollback or closure. Candidate acceptance and every downstream gate remain withheld.
