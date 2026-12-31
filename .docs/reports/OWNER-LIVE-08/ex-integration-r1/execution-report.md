# Execution report — EX, combined integration, production deployment and live verification of OWNER-LIVE-08 r1

## Run identity

- **Actor / role:** EX (execution actor; local technical integration under written authority; publishes code and this report through normal local Git only — no direct GitHub/API/MCP write, no merge, no self-acceptance, no closure).
- **Subject / assignment / revision / stream:** `OWNER-LIVE-08` r1 (`.docs/assignments/OWNER-LIVE-08.md`); `.docs/execution-plan.md` rev 39; stream `S16`; milestone `NEXT`; attempt `3` (the third and accepted corrective candidate); `record_revision` `5` → `6`.
- **Risk class / route / delegation:** **High-impact**, `delegation: null`. Neutral propagation (`template/neutral`), shared contact-form/anti-spam and document focus/scroll runtime surfaces, and the automatic Railway production deployment triggered by a `main` push require the full non-delegable route. This run executes only the **combined integration + production-deployment + live-verification** leg separately authorised below; it grants no acceptance, independent confirmation, closure, release or rollback.
- **Repository / workspace / report slot:** `https://github.com/provelopment/provelopment-foundation-uno`; serial `UNO-PERSISTENT` checkout (exact private root held only in the private Owner dispatch); allocated slot `.docs/reports/OWNER-LIVE-08/ex-integration-r1/execution-report.md` (canonical `.docs/execution-report.md` untouched, still holding the held `UNO-HOST-01C` record that `S10` preserves).
- **Dispatch pin:** `seaop/communication@dc1178226fbda046ccb0bf18d5da2fa87912278e` (`OWNER-LIVE-08` r1 / `S16` rr5, EX attempt-3 corrective delta). Verified live at start: local `HEAD` = remote tip = `dc11782…`, working tree clean (`0` changed or untracked paths).
- **Read this run:** `AGENTS.md`; `.seaop/roles/ex.md`; `.seaop/procedures/ex.md`; `.seaop/skills/{git-github,model-allocation}/SKILL.md`; `.seaop/schemas/stream.schema.json`; `.docs/{project,architecture,plan,execution-plan}.md`; `.docs/assignments/OWNER-LIVE-08.md`; `.docs/state/streams/S16.yaml` (rr5); `.docs/reports/OWNER-LIVE-08/{ep-r1,ex-r1,ex-r2,ex-r3,rev-acceptance-r1}/execution-report.md`; `.docs/reports/OWNER-LIVE-07/ex-integration-r1/execution-report.md` (integration-report precedent); `.docs/state/streams/S15.yaml` (rr4) for the live runtime inventory.
- **Environment / model / compute:** Windows 11, PowerShell 7, Git, read-only `gh` 2.103.2, read-only Railway MCP reads (`list-projects`, `list-deployments`, `describe-service`), Playwright MCP browser reads. Owner-selected EX session (no model/provider switch, no cloud escalation). G08 class: **public / deployment**. Free public GitHub CI only; the deployment is the Owner-authorised automatic Railway production deployment of the existing service.

## Recorded written authority (as issued)

**Owner authority (2026-12-31), recorded verbatim:**

> "I authorise integration of 94c8b3ff558f13794993229ac879234d32d6f4f7 into main and its automatic Railway production deployment, with neutral candidate 000a450c40e022a07f25c4c318ba7b2fdcb17843 integrated in the same execution run. Preserve existing offline demonstration contact configuration. No actual message transmission, provider changes or further pre-deployment review."

**MCA authority:** GRANTED. Final corrective candidate acceptance completed. No further pre-deployment review required.

**Gates granted by this dispatch:** `template/neutral` fast-forward `18c68307…` → `000a450c…`; `main` fast-forward `9e57ed67…` → `94c8b3ff…`; the automatic Railway production deployment triggered by that exact `main` push; reuse of the accepted candidate CI runs `52967204473`/`52969136477`; live verification of the four Owner-requested corrections at `https://provelopment-uno-production.up.railway.app`; one combined execution report advancing `S16` to rr6.

**Gates withheld (not exercised):** acceptance/independent confirmation (REV), `S16` closure, G11 retirement, rollback, release, tag, force-push, Vercel/DNS/provider/variable changes, additional services, unauthorised spend.


## Outcome and work performed

**Outcome: neutral integration, `main` integration, the automatic post-push CI run and the single automatic Railway production deployment all succeeded, in the ordered sequence, with no blocking finding; all four Owner-requested corrections and the readiness check are verified live at the exact deployed commit, the existing offline demonstration contact configuration is unchanged, and zero messages were transmitted.** `template/neutral` moved `18c68307…` → `000a450c…` with **no** CI run and **no** deployment effect; `main` moved `9e57ed67…` → `94c8b3ff…`, which started exactly one automatic post-push two-host CI run (green, `36/36` steps on each host) and exactly one automatic Railway production deployment (`SUCCESS` on the exact accepted commit).

| Order | Action | Result and exact evidence |
| --- | --- | --- |
| 1 | Verify pinned references, accepted candidate ancestry, CI and target availability | `git ls-remote --heads origin` at start: `main` = `9e57ed6703c570045d109bea3d71ae439ffecea6`, `template/neutral` = `18c683074aa1131d9c56e738e45a1a39d8c68697`, `seaop/communication` = `dc1178226fbda046ccb0bf18d5da2fa87912278e` (= dispatch pin, = local `HEAD`, clean tree), `wo/023-owner-live-08-main` = `94c8b3ff558f13794993229ac879234d32d6f4f7`, `wo/024-owner-live-08-neutral` = `000a450c40e022a07f25c4c318ba7b2fdcb17843`; `0` tag refs; `0` open PRs (`gh pr list --state open` → empty). Ancestry proved by `git merge-base --is-ancestor` (exit `0` both ways): `9e57ed67` ⊂ `94c8b3ff`, `18c68307` ⊂ `000a450c`; single parents `d726b8b3`/`32432a65`; trees `24b2af7aa8864db3b97f1c191735eb569b7952f0`/`88f9cf4d6e6d4e84af34c55e3a567a0b03d8b6ed` (= the accepted trees). Accepted CI re-verified at the exact head SHAs: run `52967204473` (`workflow_dispatch`, `wo/023-owner-live-08-main`, head `94c8b3ff…`, `attempt: 1`, `completed`/`success`) and run `52969136477` (`wo/024-owner-live-08-neutral`, head `000a450c…`, `attempt: 1`, `success`). Both targets were at exactly their expected tips — no drift. |
| 2 | Confirm pre-change Railway production posture and live baseline (read-only) | Project `7eb19db7-106e-4566-baed-721902ec974f`, environment `production` `9bfb2722-15f4-4402-a67e-ad50083264a7`, service `provelopment-uno` `d205f9a5-7c97-4c47-838e-50f14a613804`, live, no staged changes, no TCP proxies, tracing off, 1 replica `asia-southeast1-eqsg3a`. Source: repo `provelopment/provelopment-foundation-uno`, **branch `main`**, `checkSuites: true` (waits for the CI check suite). Running deployment before the change: `258f528c-2415-44d4-a5ae-273f5c1d507f` **SUCCESS** at `9e57ed67…`, `canRollback: true`. Pre-change variable inventory (names only, values never read): exactly the `9` `UNO_*` names `UNO_CANONICAL_ORIGIN`, `UNO_CONTACT_FORM_ENABLED`, `UNO_CONTACT_FORM_SITE`, `UNO_CONTACT_RECIPIENT`, `UNO_CONTACT_SENDER`, `UNO_CONTACT_SENDER_DOMAINS`, `UNO_CONTACT_TRANSPORT`, `UNO_HOSTED`, `UNO_TRUST_FORWARDED_HEADERS`; no `RESEND_API_KEY`, `UNO_CONTACT_WEBHOOK_*`, `UNO_CONTACT_ABUSE_PROTECTION` or `UNO_CONTACT_FORM_PAGE`. Live baseline: `/api/uno-ready` → `200 {"status":"ready"}`. |

| 3 | Fast-forward `template/neutral` | Guarded pre-check tip `18c68307…` matched, then `git push origin 000a450c…:refs/heads/template/neutral` reported `18c6830..000a450` (true fast-forward, exit `0`). Post-readback `refs/heads/template/neutral` = `000a450c40e022a07f25c4c318ba7b2fdcb17843`, `origin/template/neutral^{tree}` = `88f9cf4d6e6d4e84af34c55e3a567a0b03d8b6ed` (identical to the accepted candidate tree). **No deployment and no CI effect:** `gh run list` showed no new workflow run (both workflows trigger only on `main`/`work/uno-assurance` pushes and pull requests) and Railway tracks `main` only, so `template/neutral` cannot deploy; `main` remained `9e57ed67…`. |
| 4 | Reuse accepted evidence (no repeat testing) | Candidate suites and CI were **not** repeated. Reused: CI runs `52967204473` (main candidate) and `52969136477` (neutral candidate, strictly sequential, `run_attempt: 1`, `ubuntu-24.04` + `windows-2025`, `36/36` steps each, success at the exact candidate SHAs), the `ex-r3` local gate results (`lint`, `typecheck`, `pnpm test` `2151/2151` on both lineages, production build, `pnpm test:http` `2023/0` main and `313/0` neutral), and the previously accepted dual-OS exact-tree distribution digests. Valid because every judged object is unchanged: the integrated commits are the accepted commit objects themselves (identical SHA and tree), so `test:distribution` digests and `367/367` parity hold by identity, and the post-push CI re-ran the full `36`-step suite on both hosts against the integrated commit. |

| 5 | Fast-forward `main`; allow the automatic production deployment, immediately after neutral | Guarded pre-check tip `9e57ed67…` matched, then `git push origin 94c8b3ff…:refs/heads/main` reported `9e57ed6..94c8b3f` (true fast-forward, exit `0`). Post-readback `refs/heads/main` = `94c8b3ff558f13794993229ac879234d32d6f4f7`, `origin/main^{tree}` = `24b2af7aa8864db3b97f1c191735eb569b7952f0` (identical to the accepted candidate tree). Two automatic effects observed, exactly one each: GitHub Actions run `52975497301` (`push`, `main`, `headSha 94c8b3ff…`, created `2026-12-31T13:44:53Z`) and Railway deployment `6fbbcc79-73cb-4572-b891-91f73d158f1f` (created `13:44:52Z`, `WAITING` on the check suite, `BUILDING` from `13:54:04Z`, **`SUCCESS`** `13:55:34Z` at commit `94c8b3ff558f13794993229ac879234d32d6f4f7`); predecessor `258f528c` became `REMOVED` (`13:56:08Z`). No manual deploy, redeploy, rollback, force-push, provider, variable or workflow change. |
| 6 | Monitor CI and verify the live site | CI `52975497301` completed **success** at `attempt: 1`: `verify (windows-2025)` and `verify (ubuntu-24.04)`, `36/36` steps each, `0` non-success steps. Live verification recorded in the evidence section below. |
| 7 | Publish this report and advance `S16` | This report plus `.docs/state/streams/S16.yaml` rr6 (`gate: integration-confirmation`, `status: integrated`, `actor: MCA`, `attempt: 3`, `revision: 1`, `record_revision: 5 → 6`), committed and pushed together on `seaop/communication`; remote readback recorded in the Owner return. |

## Changed paths and exact revisions

Product, tests, scripts, workflows, `.seaop/**`, `plan.md`, `execution-plan.md`, `project.md`, `architecture.md`, canonical `.docs/execution-report.md`, `S10`–`S15`, prior reports: **none** (zero edits; working tree clean at start and at report time).

Published together in one normal local-Git commit on `seaop/communication` above `dc1178226fbda046ccb0bf18d5da2fa87912278e`:

- `A` `.docs/reports/OWNER-LIVE-08/ex-integration-r1/execution-report.md` — this combined integration/deployment/live-verification report, handoff and Owner progress report.
- `M` `.docs/state/streams/S16.yaml` — `record_revision` `5` → `6`; `gate: candidate-acceptance` → `integration-confirmation`; `status: submitted-for-review` → `integrated`; `actor: EX` → `MCA`; `revision` `5` → `1` (clerical repair, see `O1`); `candidate_ref` now records both integrated refs; predecessors record both fast-forwards, CI `52975497301`, deployment `6fbbcc79…` and the live evidence; `next_action` now the MCA integration record and the combined independent REV post-integration confirmation.

Remote refs advanced (fast-forward only; no force, no merge, no worktree):

| Ref | Before | After | Method |
| --- | --- | --- | --- |
| `template/neutral` | `18c683074aa1131d9c56e738e45a1a39d8c68697` | `000a450c40e022a07f25c4c318ba7b2fdcb17843` | normal fast-forward push of the accepted commit (`18c6830..000a450`) |
| `main` | `9e57ed6703c570045d109bea3d71ae439ffecea6` | `94c8b3ff558f13794993229ac879234d32d6f4f7` | normal fast-forward push of the accepted commit (`9e57ed6..94c8b3f`) |

Integrated-state scope, re-derived on the integrated objects this run:

- `main` vs base `9e57ed67…`: **24 M / 0 A / 0 D** across `3` commits; `template/neutral` vs base `18c68307…`: **8 M / 0 A / 0 D** across `3` commits; both single-parent linear chains.
- `template/neutral`: **`0`** entries under `deployment/**` or `public/**` (`git diff --name-status 18c68307… origin/template/neutral -- deployment public` → empty).
- Parity between the integrated refs: **367/367** shared files outside `deployment/**`, `.docs/**` and `public/**` byte-identical (`0` blob diffs, `0` shared paths missing from neutral); Form A `.docs/**` **60/60** byte-identical (`0` diffs); tracked counts `614` (`main`) and `441` (`neutral`).


## Acceptance criteria and verification evidence

### Post-push CI and deployment (observed this run)

- **GitHub Actions `52975497301`** — `event: push`, `headBranch: main`, `headSha: 94c8b3ff558f13794993229ac879234d32d6f4f7`, created `2026-12-31T13:44:53Z`, `attempt: 1`, `status: completed`, `conclusion: success`; jobs `verify (ubuntu-24.04)` and `verify (windows-2025)` each `36` steps with `0` non-success steps. Exactly one run was created by the push (no duplicate, no `workflow_dispatch`).
- **Railway deployment `6fbbcc79-73cb-4572-b891-91f73d158f1f`** — service `d205f9a5…`, environment `9bfb2722…`, `branch main`, `commitHash 94c8b3ff558f13794993229ac879234d32d6f4f7`, created `2026-12-31T13:44:52Z`, states `WAITING` (on the check suite) → `BUILDING` (from `13:54:04Z`) → **`SUCCESS`** (`13:55:34Z`), region `asia-southeast1-eqsg3a`, `snapshotId 2d72c493-7f11-48f6-8c56-02b61f1be442`, `canRollback: true`, `canRedeploy: true`. Predecessor `258f528c` (`9e57ed67…`) → `REMOVED`. The deployment is attributable to the exact accepted `main` SHA, and it was the only deployment created in the run.

### Live readiness and configuration posture (post-deployment, read-only)

| Check | Before (`258f528c` / `9e57ed6`) | After (`6fbbcc79` / `94c8b3f`) |
| --- | --- | --- |
| `/api/uno-ready` | `200 {"status":"ready"}` | `200 {"status":"ready"}` |
| Service variable names (`describe-service`) | the `9` `UNO_*` names above; no provider/webhook/abuse/form-page variables | **identical** `9` names, same order; still no `RESEND_API_KEY`, `UNO_CONTACT_WEBHOOK_*`, `UNO_CONTACT_ABUSE_PROTECTION`, `UNO_CONTACT_FORM_PAGE` |
| Staged changes / TCP proxies / tracing | none / none / off | none / none / off |
| Rollback | `canRollback: true` on `258f528c` | `canRollback: true` on `6fbbcc79`, with `258f528c` and three older deployments rollback-capable |
| Deployment source | branch `main`, `checkSuites: true` | unchanged |

- **Zero variable edits, zero provider changes, zero Vercel access, zero DNS changes** were made, and no variable **value** was read. The offline demonstration contact configuration is therefore preserved exactly: `UNO_CONTACT_TRANSPORT` remains the offline transport, the `8`-placement `UNO_CONTACT_FORM_SITE` is intact, and the synthetic `.invalid` recipient/sender addresses are unchanged.
- **Sitemap integrity:** `sitemap.xml` still lists exactly **150** URLs and **all 150** were fetched with HTTP `200` (**0** failures) on the new deployment.

### The four Owner-requested corrections, verified live on `94c8b3ff…`

Baselines below were captured on the predecessor deployment `258f528c` (`9e57ed67…`) immediately before the new build took over; the after-state is the `6fbbcc79` deployment at `94c8b3ff…`.

**1. `AC1` — successful offline submission clears entered values; a failed submission preserves them.**

| Step | Observed live |
| --- | --- |
| Fill `name`/`email`/`subject`/`message` at `/demo-1/en-001/contact`, submit | POST `/api/contact` → **`202`**; status `role="status"` `aria-live="polite"`, focused, text *"This demonstration accepted the form but did not send a message."* |
| Field values after the success | `name` `""`, `email` `""`, `subject` `""`, `message` `""`, `website` `""` — **all cleared** |
| Submit the now-empty form | local validation only: `role="alert"` "Check these fields" with the four field messages; **no** `/api/contact` request was issued (the browser session's request log holds exactly the two form posts reported here) |
| Failure path — valid values plus a DOM-populated honeypot, submit | POST `/api/contact` → **`400`** `{"status":"invalid","reason":"contact:honeypot-filled"}`; `name`, `email`, `subject`, `message`, `website` **preserved verbatim** |


**2. `AC2` — London and Los Angeles regional content appropriate; New York spelling corrected.**

| Page | Before (`258f528c` / `9e57ed6`) | After (`6fbbcc79` / `94c8b3f`) |
| --- | --- | --- |
| `/demo-1-london/en-gb/commercial-grounds` | `<h1>` and `<title>`: "Small commercial grounds — **Ashcombe high street**" | `<h1>` and `<title>`: "Small commercial grounds — **London high-street courtyard**"; Page-selector option carries the same authored label |
| `/demo-1-los-angeles/en-us/commercial-grounds` | "Small commercial grounds — **Ashcombe high street**" | "Small commercial grounds — **neighborhood retail courtyard**"; Page-selector option identical |
| `/demo-1-new-york/en-us/commercial-grounds` | already "neighborhood retail courtyard" | unchanged "neighborhood retail courtyard" (correctly preserved) |
| `/demo-1-los-angeles/en-us/portfolio` (visible text) | `neighbourhood` ×10, `neighborhood` ×0, `Ashcombe high street` ×2 | `neighbourhood` **0**, `neighborhood` **3**, `Ashcombe high street` **0** |
| `/demo-1-new-york/en-us/portfolio` (visible text) | `neighbourhood` ×7, `neighborhood` ×5 (mixed spelling) | `neighbourhood` **0**, `neighborhood` **3** |
| `/demo-1-london/en-gb/portfolio` (visible text) | `Ashcombe high street` ×5, `high-street courtyard` ×7 | `Ashcombe high street` **0**, `high-street courtyard` **3** (authored `en-GB` wording kept) |
| Preserved Sites | — | `/demo-1/en-001/portfolio/commercial-grounds` → "Small commercial grounds — **shared retail courtyard**"; `/demo-1-sydney/en-au/commercial-grounds` → "**neighbourhood** retail courtyard"; `/demo-1-toronto/en-ca/commercial-grounds` → "**neighbourhood** retail courtyard"; each with `Ashcombe high street` **0** |

The "×N" before-counts are matches in the whole served document (which carries the RSC payload as well as the visible text); the visible-text column is what a visitor reads, and every after-count above is the visible-text count.

**3. `AC3` — returning focus to the website preserves scroll position while intentional keyboard navigation stays accessible.**

Reproduced with the accepted gate's own method (`LIVE08_AC3` in `scripts/verify-u01-http.mjs`), live in Chromium:

| Case | Observation |
| --- | --- |
| Control focused, then parked at the top so it sits outside the viewport (rect top `3286` vs `innerHeight` `800`) | focus retained on the control while it is off-screen — the exact precondition of the defect |
| Window blur + `visibilitychange`, then window focus + `visibilitychange` + `focusin` with `relatedTarget: null` | `scrollY` `0` → `0`, **delta `0`** (required `<= 1` px); focus still on the same control |
| Same sequence from an **intermediate** scroll position (`scrollY` `1200`, focused control rect top `2086`) | `scrollY` `1200` → `1200`, **delta `0`** |
| **Real tab switch** — focused control left off-screen at `scrollY` `900`, a second tab opened and the first tab re-selected | `scrollY` **`900`** after return, delta `0`; focus restored to the same control |
| Deliberate focus of an off-screen control (keyboard/accessible programmatic focus) | still reveals it: rect `769–799` inside the visible region `45–800`, i.e. below the sticky header — keyboard focus remains unobscured (WCAG 2.2 SC 2.4.11) |
| Real `Tab` key press from the skip link | focus advanced to the brand link, rect `14–46`, inside the viewport |


**4. `AC4` — honeypot invisible and noninteractive, server-side spam rejection retained.**

| Check | 1280 px | 320 px |
| --- | --- | --- |
| `.uno-contact-honeypot` computed style | `position: absolute`, `1×1` px, `overflow: hidden`, `clip-path: inset(50%)`, `opacity: 0`, `pointer-events: none`, `white-space: nowrap`, `user-select: none`, `border-width: 0` | identical |
| `.uno-contact-form` | `position: relative` (so the absolutely-positioned trap consumes no flex `gap`) | identical |
| Wrapper semantics | `aria-hidden="true"` and `inert` present (attribute and IDL property both true) → excluded from the accessibility tree | identical |
| Input | `tabIndex` `-1`, `autocomplete="off"`, label from the served dictionary | `tabIndex` `-1` |
| Pointer reachability | `elementFromPoint` at the trap's centre → `null` (never hit) | `null` |
| Forward `Tab` from `message` | → submit button "Send enquiry"; the trap is **not** in the tab order | (geometry identical; the CI matrix covers the widths) |
| Reverse `Shift+Tab` from submit | → `message`; the trap is **not** in the reverse tab order | — |
| Layout | `scrollWidth` `1265` vs `innerWidth` `1280` — no horizontal overflow, no ghost gap | `305` vs `320` — no horizontal overflow |
| Server-side rejection | DOM-populated honeypot submitted through the real form → **`400` `contact:honeypot-filled`**, zero transmission | — |

### Preserved behaviour (`OWNER-LIVE-01`–`07` spot checks, live)

- `/en` → **`307`** `Location: https://provelopment-uno-production.up.railway.app/en-001` (unchanged).
- Footer preference controls present on `/demo-1-london/en-gb`: `uno-layout-choice` ×1, `uno-theme-choice` ×1, `uno-menu-location` ×1, and `18` `data-uno-commit-on-change` selects (the `LIVE-05`/`06` count).
- Facet selector still lists every Facet by its authored name (About Foundation Uno / Uno demo / Ashcombe Landscapes & Gardens / Ashcombe Cleaning Co.) — `LIVE-04`/`06` behaviour intact.
- `150`-URL sitemap fully served (above), and the Landscapes regional Sites, the portable starter Site, `demo-2`, `project` and `germany` Pages all respond `200`.

### Reused / not re-run

- **Reused (pinned unchanged objects):** CI `52967204473` (main candidate) and `52969136477` (neutral candidate) at the exact accepted head SHAs; the `ex-r3` local gate results and dual-OS exact-tree distribution evidence; `OWNER-LIVE-01`/`03` performance pins. **Why reuse is valid:** a fast-forward of the accepted commit object changes no byte of any judged tree — `origin/main^{tree}` = `24b2af7a…` and `origin/template/neutral^{tree}` = `88f9cf4d…` are exactly the accepted candidate trees.
- **Not re-run:** candidate unit/architecture/boundary/docs/build/bundle/function-input suites, local `test:http` Chromium gate, local Windows/Linux `test:distribution`, and any performance sweep. The post-push CI `52975497301` independently re-ran the full `36`-step suite on both hosts against the integrated commit, which is the authoritative re-execution for the deployed object.

## Deviations, blockers and not-run checks

- **Blocking findings: none (`0`).** No target drift, no failed gate, no unexpected deploy or cost trigger, no scope expansion, no variable or provider change, no message transmission.
- **Not run (outside this leg's authority, or correctly skipped):** candidate test suites, local HTTP/Chromium gate, local dual-OS `test:distribution` and performance sweeps (reused, see above); any rollback, redeploy, manual deploy, provider/Vercel/DNS change, tag, release, `S16` closure or G11 retirement. The independent REV post-integration confirmation and Owner visual acceptance remain outstanding by design.

- **Non-blocking observations** (recorded, none delays the confirmation or opens new work):
  1. **`O1` — `S16.revision` clerical repair.** `rr5` left `revision: 5` while every other active stream (`S11` `rr13`, `S12` `rr14`, `S13` `rr6`, `S14` `rr4`, `S15` `rr4`) carries `revision: 1` with an advancing `record_revision`; `AGENTS.md` makes `record_revision` the per-replacement counter and `revision` the assignment revision, and this assignment is `OWNER-LIVE-08` **r1**. This run therefore set `revision: 1` while incrementing `record_revision` to `6`, and records the change here rather than making it silently. No gate, criterion or evidence depends on it; REV may correct the interpretation in its confirmation if it reads the field differently.
  2. **`O2` — runtime variable count.** The Owner-authorised offline inventory was recorded at `S15` rr4 as "20 names" (`10 RAILWAY_*` plus `9 UNO_*`). This session's read-only tool enumerates only the `9` `UNO_*` names; the platform-injected `RAILWAY_*` variables are not listed by it. The **pre-change and post-change `UNO_*` name sets are identical**, which is the comparison this run needed; the arithmetic of the earlier total is not re-asserted here.
  3. **`O3` — inherited demonstration place names outside `AC2` scope.** `landscapes/london` and `landscapes/los-angeles` still carry Ashcombe village names (`Ashcombe town`, `the old rectory plot`, `Mellford Green`) on their other three portfolio detail pages and on London `about`/`service-area`. This is the carried observation the assignment already records as explicitly out of `OWNER-LIVE-08` scope; nothing was changed here and no new work is opened by this run.
  4. **`O4` — Playwright MCP artefacts.** The browser tool named snapshot files under `.playwright-mcp\…`; **no such directory exists inside the project checkout** (verified: `Test-Path` false, `git status --porcelain --untracked-files=all` empty), so nothing was added to the worktree. Any such files belong to the MCP server's own output directory, not to this run's project scratch.
  5. **`O5` — carried REV observations.** The declaration-driven `AC2` gate cannot refuse a *wrongly authored* title (recorded in `ex-r3`), and the `S13`/`S14`/`S15` REV `O1`–`O3`/`O5` observations are unchanged. The live evidence above proves the projected copy is correct for these authored declarations; asserting the wording as literals would need a `main`-only assertion file under a fresh EP order.
  6. **`O6` — one additional shell probe, refused as designed, recorded for completeness.** Before driving the real form I sent one hand-built `POST /api/contact` from the shell without the Page claim; the endpoint answered **`403` `{"status":"unauthorized","reason":"contact:page-mismatch"}`** and nothing was transmitted. That is the enablement guard doing its job on an incomplete payload, not a defect; every subsequent submission went through the real rendered form, which carries the correct `page`, `formRef` and `siteId` claims.

## Workspace, documentation parity and hygiene

- Serial `UNO-PERSISTENT` started clean on `seaop/communication@dc11782…` and stayed on that branch throughout; zero branch switches, zero `git worktree` operations, zero stash changes, zero product edits, zero force-push. Both integration targets were advanced by explicit fast-forward refspec pushes of the exact accepted commits.
- **Two separate trees kept distinct:** the communication materialisation (this report + `S16.yaml`) was written and published only on `seaop/communication`; no `.docs/**` content was mixed into `main` or `template/neutral`, and neither product ref was updated from the communication working tree.
- **Scratch containment (G05):** no per-run `.temp/` directory and no system-temp path was created — all inspection ran in memory, live checks were HTTP and browser reads, and the Playwright browser was closed after use. `.temp/` still contains only the pre-existing `C19-r27`, `system-commandline-sentinel-files` and `uno-u03-browsers` entries, untouched; no `owner-live-08-*` residue, and `git status --porcelain --untracked-files=all` is empty.
- Protected records (`.docs/execution-report.md`, `S10`–`S15`, `plan.md`, `execution-plan.md`, `project.md`, `architecture.md`, `.seaop/**`, all prior assignments and reports) remain byte-identical. Zero credentials, tokens, private roots or variable **values** appear in any committed artefact.
- **Documentation drift noted, not edited:** `.docs/plan.md`/`project.md` still describe older baselines (MCA-owned strategic documents), and `execution-plan.md` remains rev 39 with its `AC2` narrative in the pre-correction shape — both already carried as observations in the plan; EX has no planning authority and did not silently replan.


## Remaining work and next handoff

- **From / to role / action / access mode:** EX → **MCA** (documentation/authority), as the Owner dispatch directs: record the integration, CI and deployment evidence published here and issue the combined independent **REV** post-integration confirmation of both readbacks; then **Owner visual acceptance**; then MCA `S16` closure and G11 retirement.
- **Repo URL / stream / assignment ID + revision:** `https://github.com/provelopment/provelopment-foundation-uno` · stream `S16` · `OWNER-LIVE-08` r1 · `record_revision` `6` (`gate: integration-confirmation`, `status: integrated`, `actor: MCA`) · attempt `3`.
- **Communication ref / integration SHAs:** `seaop/communication` at the publication SHA recorded in the Owner return after readback (parent `dc1178226fbda046ccb0bf18d5da2fa87912278e`). Integrated `main` = `94c8b3ff558f13794993229ac879234d32d6f4f7` (tree `24b2af7aa8864db3b97f1c191735eb569b7952f0`); integrated `template/neutral` = `000a450c40e022a07f25c4c318ba7b2fdcb17843` (tree `88f9cf4d6e6d4e84af34c55e3a567a0b03d8b6ed`); shared parity **367/367**, Form A `.docs` **60/60**. Live: `https://provelopment-uno-production.up.railway.app` on deployment `6fbbcc79-73cb-4572-b891-91f73d158f1f` at `94c8b3ff…`; post-push CI `52975497301` success.
- **Combined decision / gates granted or withheld:** Integration + automatic production deployment + live verification **GRANTED and executed**. **WITHHELD:** acceptance/independent confirmation (REV), `S16` closure, G11 retirement, rollback, release, tag.
- **Workspace alias / report slot / state:** `UNO-PERSISTENT`; handoff `.docs/reports/OWNER-LIVE-08/ex-integration-r1/execution-report.md` (this report); subject order `.docs/assignments/OWNER-LIVE-08.md`; state `.docs/state/streams/S16.yaml` rr6.
- **Read:** `AGENTS.md`; `.seaop/roles/rev.md`; `.seaop/procedures/rev.md`; `.seaop/skills/{git-github,review-assurance,verification,frontend-quality}/SKILL.md`; `.docs/{project,architecture,plan,execution-plan}.md`; `.docs/assignments/OWNER-LIVE-08.md`; `.docs/state/streams/S16.yaml` (rr6); `.docs/reports/OWNER-LIVE-08/{ex-r3,rev-acceptance-r1,ex-integration-r1}/execution-report.md`.
- **Model route:** Owner selects the next actor's model (`deepseek-v4.1-flash` default per `model-allocation` unless the Owner chooses another).
- **Required output / routing:** MCA records the evidence, and the combined REV confirmation covers both fast-forward readbacks, the final `367/367` parity, post-push CI `52975497301`, deployment `6fbbcc79…` at the exact integrated SHA, the unchanged offline runtime variable-name inventory and the live SHA-attributed `AC1`–`AC4` evidence above — then Owner visual acceptance, then MCA closure (`S16`) and G11 retirement of consumed `S16` records. No standalone AUD unless MCA/REV escalates. No rollback, tag or release without separate explicit Owner authority.


## Owner progress report

- **What I did.** Executed your authorised combined delivery in the prescribed order. I first proved the pins: `main` sat exactly at `9e57ed67…`, `template/neutral` exactly at `18c68307…`, the communication tip exactly at the pinned `dc11782…`, both accepted candidates present on origin at `94c8b3ff…` and `000a450c…` with the expected single parents, trees and green CI runs, and `0` open pull requests or tags. I captured the redacted Railway posture (source `main`, `checkSuites` true, service `d205f9a5…` running `9e57ed67…`, rollback available, the same nine `UNO_*` variable names) and a live readiness baseline. Then I fast-forwarded `template/neutral` `18c68307…` → `000a450c…` and confirmed it started no CI run and no deployment, and immediately fast-forwarded `main` `9e57ed67…` → `94c8b3ff…`. I let the automatic post-push CI and the single automatic Railway production deployment run to success, then verified the four corrections on the live site and closed the browser.
- **The evidence.** `main` = `94c8b3ff558f13794993229ac879234d32d6f4f7`, `template/neutral` = `000a450c40e022a07f25c4c318ba7b2fdcb17843`, both true fast-forwards with exact remote readback and trees identical to the accepted candidates (`24b2af7a…` / `88f9cf4d…`), `0` force-pushes. Post-push CI `52975497301` green at attempt 1 with `36/36` steps on `ubuntu-24.04` and `windows-2025`; Railway deployment `6fbbcc79-73cb-4572-b891-91f73d158f1f` **SUCCESS** at `13:55:34Z` on commit `94c8b3ff…`, predecessor superseded, rollback still available. Live: `/api/uno-ready` `200 {"status":"ready"}`; **`AC1`** — a real submission returned the offline acceptance "did not send a message" and every field emptied, the empty resubmission was refused locally with no network call, and a refused submission kept all four values; **`AC2`** — London now reads "London high-street courtyard" and Los Angeles "neighborhood retail courtyard" in the heading, the browser title and the Page selector, the New York and Los Angeles portfolios show `0` British spellings, the old "Ashcombe high street" strings are gone, and the `ww`, Sydney and Toronto Sites keep their correct regional wording; **`AC3`** — with a control focused off-screen the scroll position stayed put through a simulated focus return at both `0` and `1200` px and through a **real tab switch and return**, while a deliberate focus still brings a control into view and a real `Tab` press works; **`AC4`** — the trap is a clipped `1×1`, fully transparent, pointer-disabled, `inert`, `aria-hidden` element that no `Tab`, `Shift+Tab` or click can reach at `1280` px or `320` px, while a DOM-filled honeypot is still refused `400 contact:honeypot-filled`. All `150` sitemap pages return `200`, and `/en` still redirects to `/en-001`.
- **What remains.** Your visual acceptance, and MCA's record plus the combined independent REV post-integration confirmation (which I advanced `S16` to rr6 for), then `S16` closure and record retirement. One small clerical repair is disclosed rather than hidden: `S16.revision` had drifted to `5` while every other stream keeps `revision: 1` with an advancing `record_revision`; I set it back to `1` and took `record_revision` to `6`, and recorded the change in the report so it can be corrected the other way if REV reads the field differently.
- **Spend, CI, deployment and authority effect.** **One** free public two-host CI run (`52975497301`, the automatic post-push run — no extra dispatches) and **one** automatic production deployment (`6fbbcc79…`) of the existing Railway service, both covered by your written authority; **zero paid runners**, **zero manual deploys or redeploys**, **zero rollbacks**, **zero provider/Vercel/DNS changes**, **zero variable changes**, **zero product edits**, **zero actual message transmission** (every submission was refused or answered by the offline transport, and the offline demonstration configuration is the same set of variable names as before). Authority used: integration of `94c8b3ff…` into `main` with its automatic deployment and neutral `000a450c…` in the same run, plus live verification. Authority **not** used or granted: acceptance/independent confirmation, closure, rollback, release, tag.
