# Execution report — EX, combined integration and live production deployment of OWNER-LIVE-06 r1

## Run identity

- **Actor / role:** EX (execution actor; local technical integration under written authority; publishes code and this report through normal local Git only — no direct GitHub/API/MCP write, no merge, no self-acceptance).
- **Subject / assignment / revision / stream:** `OWNER-LIVE-06` r1 (`.docs/assignments/OWNER-LIVE-06.md`); `.docs/execution-plan.md` rev 37; stream `S14`; milestone `NEXT`; attempt `1`; `record_revision` `3` → `4`.
- **Risk class / route / delegation:** **High-impact**, `delegation: null`. Neutral propagation (`template/neutral`), shared Markdown parsing/rendering security surfaces and the automatic Railway production deployment triggered by a `main` push require the full non-delegable route. This run executes only the **integration + production-deployment** leg already separately authorised below; it grants no acceptance, confirmation, closure, release or rollback.
- **Repository / workspace / report slot:** `https://github.com/provelopment/provelopment-foundation-uno`; serial `UNO-PERSISTENT` checkout (exact private root held only in the private Owner dispatch); allocated slot `.docs/reports/OWNER-LIVE-06/ex-integration-r1/execution-report.md` (canonical `.docs/execution-report.md` untouched).
- **Dispatch pin:** `seaop/communication@21488e8da9011ceea8b47d246f4aee89d4137064` (REV candidate acceptance, `S14` rr3). Verified live at start: local `HEAD` = remote tip = `21488e8…`, working tree clean.
- **Read:** `AGENTS.md`; `.seaop/roles/ex.md`; `.seaop/procedures/ex.md`; `.seaop/skills/{git-github,model-allocation,frontend-quality}/SKILL.md`; `.seaop/manifest.json`; `.seaop/schemas/stream.schema.json`; `.seaop/templates/{execution-report,handoff}.md`; `.docs/{project,architecture,plan,execution-plan}.md`; `.docs/assignments/OWNER-LIVE-06.md`; `.docs/state/streams/S14.yaml` (rr3); `.docs/reports/OWNER-LIVE-06/{ep-r1,ex-r1,rev-acceptance-r1}/execution-report.md`.
- **Environment / model / compute:** Windows 11, PowerShell 7, Git, read-only `gh` 2.103.2, read-only Railway and Playwright MCP reads. Owner-selected EX session (no model/provider switch, no cloud escalation). G08 class: **public / deployment**. Free public GitHub CI only; the deployment is the Owner-authorised automatic Railway production deployment of the existing service.

## Recorded written authority (as issued)

**Owner authority (2026-12-30), recorded verbatim:**

> "I authorise integration of 5ca220a9dce9087c213d430cecfd6e45a4b7d8b5 into main and its automatic Railway production deployment immediately following candidate acceptance, with neutral integration in the same execution run. No further pre-deployment review."

**MCA authority:** GRANTED for both exact accepted candidates.

**Gates granted by this dispatch:** `template/neutral` fast-forward `a5cb6fe1…` → `b1407fd8…`; `main` fast-forward `8f97df09…` → `5ca220a9…`; the automatic Railway production deployment triggered by that exact `main` push; reuse of accepted exact-tree evidence and CI runs `52701883777`/`52702924864`; one combined execution report advancing `S14` to combined REV post-integration confirmation.

**Gates withheld (not exercised):** acceptance/confirmation (REV only), `S14` closure, G11 retirement, rollback, release, tag, force-push, Vercel/DNS/provider configuration changes, additional services, unauthorised spend.

## Outcome and work performed

**Outcome: both integrations and the live production deployment succeeded, in the ordered sequence, with no blocking finding.** `template/neutral` moved `a5cb6fe1…` → `b1407fd8…` with **no** deployment and **no** CI effect; `main` moved `8f97df09…` → `5ca220a9…`, which started exactly one automatic post-push two-host CI run (green) and exactly one automatic Railway production deployment (SUCCESS on the exact accepted commit); committed, SHA-attributed live verification at `https://provelopment-uno-production.up.railway.app` reproduces the corrected Markdown rendering and all five human-readable language labels.

| Order | Action | Result and exact evidence |
| --- | --- | --- |
| 1 | Verify live refs and subject authority | `git ls-remote --heads --tags origin` at start: `main` = `8f97df09ec76d1e1e315d023eb962978788e925e`, `template/neutral` = `a5cb6fe14c83242f7d4b343e82f8980042810cea`, `seaop/communication` = `21488e8da9011ceea8b47d246f4aee89d4137064` (= dispatch pin, = local `HEAD`, clean tree), `wo/019-owner-live-06-main` = `5ca220a9dce9087c213d430cecfd6e45a4b7d8b5`, `wo/020-owner-live-06-neutral` = `b1407fd8498ba369f21866c0ccb5a4de7cadcdb2`; `0` tag refs; `0` open PRs (`gh pr list --state open` → `[]`). SEAOP v0.10 manifest: `33/33` exact unique inventory entries, **0/33** raw-Git SHA-256 mismatches and **0/33** on-disk SHA-256 mismatches. Accepted objects unchanged: `main` tree `f3cd9fa83cc323a22d7e45175621880397f40a64` (614 tracked, 73 `M`), neutral tree `f2ed631246fea5106aaa1bf5321deb4ca4eca07a` (441 tracked, 15 `M`), both single-parent linear chains (`953f3e35…`, `d65ce636…`) above their bases; independent re-derivation of **367/367** shared-file byte parity (`0` diffs, `0` neutral-only shared paths). |
| 2 | Confirm Railway production posture (redacted, read-only) | Project `7eb19db7-106e-4566-baed-721902ec974f`, environment `production` `9bfb2722-15f4-4402-a67e-ad50083264a7`, service `provelopment-uno` `d205f9a5-7c97-4c47-838e-50f14a613804`, live, no staged changes, no TCP proxies, tracing off, 1 replica `asia-southeast1-eqsg3a`. Source: repo `provelopment/provelopment-foundation-uno`, **branch `main`**, `checkSuites: true`. Build `RAILPACK` (`pnpm build && node scripts/verify-u07-function-inputs.mjs`), start `pnpm exec next start -H 0.0.0.0`, healthcheck `/api/uno-ready`. Variables present by **name only** (`UNO_CANONICAL_ORIGIN`, `UNO_HOSTED`) — values redacted. Running deployment before the change: `e7e0115c-5d08-4208-91e7-f194e9cba7e9` **SUCCESS** at `8f97df09…`, `canRollback: true` (two older `REMOVED` deployments also rollback-capable). Live pre-change readiness: `/api/uno-ready` → `200 {"status":"ready"}`. |
| 3 | Fast-forward `template/neutral` | Guarded pre-check tip `a5cb6fe1…`; `git push origin b1407fd8…:refs/heads/template/neutral` reported `a5cb6fe..b1407fd` (true fast-forward, exit `0`). Post-readback `refs/heads/template/neutral` = `b1407fd8498ba369f21866c0ccb5a4de7cadcdb2`; `origin/template/neutral` fetched to the same SHA. **No deployment effect:** Railway still listed the same 7 deployments with `e7e0115c` latest at `8f97df0`, `main` unchanged at `8f97df09…`; `gh run list` showed no new workflow run (both workflows trigger only on `main`/`work/uno-assurance` pushes and pull requests). |
| 4 | Reuse accepted evidence (no repeat testing) | Candidate tests and CI were **not** repeated. Reused: CI runs `52701883777` (main candidate) and `52702924864` (neutral candidate, strictly sequential, `run_attempt: 1`, `ubuntu-24.04` + `windows-2025` success at the exact candidate SHAs); EX candidate report `.docs/reports/OWNER-LIVE-06/ex-r1/execution-report.md` (Windows/Linux exact-tree distribution digests `27abcd8f…` / `12c17337…`); `OWNER-LIVE-01`/`03` performance pins and `OWNER-LIVE-05` `site.config.json` byte-cap projection. Valid because every judged object (trees `f3cd9fa8…` / `f2ed6312…`, `site.config.json` `29,686` B) is unchanged by a fast-forward. |
| 5 | Fast-forward `main`; allow the automatic production deployment | Guarded pre-check tip `8f97df09…`; `git push origin 5ca220a9…:refs/heads/main` reported `8f97df0..5ca220a` (true fast-forward, exit `0`). Post-readback `refs/heads/main` = `5ca220a9dce9087c213d430cecfd6e45a4b7d8b5`. Two automatic effects observed, exactly one each: GitHub Actions run `52708613180` (`push`, `main`, `headSha 5ca220a9…`, created `2026-12-30T08:06:11Z`) and Railway deployment `9392d6f0-9b86-4399-b9fd-2231ce0a2f96` (created `08:06:10Z`, `WAITING` on the check suite, `BUILDING` from `08:15:17Z`, **SUCCESS** `08:16:29Z` at commit `5ca220a9dce9087c213d430cecfd6e45a4b7d8b5`); predecessor `e7e0115c` became `REMOVED`; `canRollback: true` retained. No manual deploy, redeploy, rollback, force-push, provider or workflow change. |
| 6 | Monitor CI and verify the live site | CI `52708613180` completed **success**: `verify (windows-2025)` and `verify (ubuntu-24.04)`, `36/36` steps each, `0` failed steps. Live verification recorded in the evidence section below. |
| 7 | Publish this report and advance `S14` | This report plus `.docs/state/streams/S14.yaml` rr4 (`gate: post-integration-confirmation`, `status: integrated`, `actor: REV`, `attempt: 1`, `record_revision: 3 → 4`), committed and pushed together on `seaop/communication`; remote readback recorded in the Owner return. |

## Changed paths and exact revisions

Product, tests, scripts, workflows, `.seaop/**`, `plan.md`, `execution-plan.md`, `project.md`, `architecture.md`, canonical `.docs/execution-report.md`, `S10`–`S13`, prior reports: **none** (zero edits; manifest digests unchanged; working tree clean at start and at report time).

Published together in one normal local-Git commit on `seaop/communication` above `21488e8da9011ceea8b47d246f4aee89d4137064`:

- `A` `.docs/reports/OWNER-LIVE-06/ex-integration-r1/execution-report.md` — this combined integration/deployment report, handoff and Owner progress report.
- `M` `.docs/state/streams/S14.yaml` — `record_revision` `3` → `4`; `gate: integration-authority` → `post-integration-confirmation`; `status: accepted` → `integrated`; `actor: MCA` → `REV`; `revision` unchanged at `1` (`OWNER-LIVE-06 r1`); attempt `1`; `next_action` now the combined independent REV post-integration confirmation; predecessors record both fast-forwards, post-push CI `52708613180`, deployment `9392d6f0…` and the live evidence.

Remote refs advanced (fast-forward only; no force, no merge, no worktree):

| Ref | Before | After | Method |
| --- | --- | --- | --- |
| `template/neutral` | `a5cb6fe14c83242f7d4b343e82f8980042810cea` | `b1407fd8498ba369f21866c0ccb5a4de7cadcdb2` | normal fast-forward push of the accepted commit (`a5cb6fe..b1407fd`) |
| `main` | `8f97df09ec76d1e1e315d023eb962978788e925e` | `5ca220a9dce9087c213d430cecfd6e45a4b7d8b5` | normal fast-forward push of the accepted commit (`8f97df0..5ca220a`) |

## Acceptance criteria and verification evidence

### Post-push CI and deployment (observed this run)

- **GitHub Actions `52708613180`** — `event: push`, `headBranch: main`, `headSha: 5ca220a9dce9087c213d430cecfd6e45a4b7d8b5`, created `2026-12-30T08:06:11Z`, `status: completed`, `conclusion: success`; jobs `verify (windows-2025)` and `verify (ubuntu-24.04)` each `36` steps with `0` non-success steps. Exactly one run was created by the push (no duplicate, no `workflow_dispatch`).
- **Railway deployment `9392d6f0-9b86-4399-b9fd-2231ce0a2f96`** — service `d205f9a5…`, environment `9bfb2722…`, `branch main`, `commitHash 5ca220a9dce9087c213d430cecfd6e45a4b7d8b5`, created `2026-12-30T08:06:10Z`, states `WAITING` → `BUILDING` (from `08:15:17Z`) → **`SUCCESS`** (`08:16:29Z`), region `asia-southeast1-eqsg3a`, `snapshotId 0f0ec7d9-f5b8-494e-af51-d97f2b2d22f1`, `canRollback: true`. Predecessor `e7e0115c` (`8f97df09…`) → `REMOVED`.

### Live verification on the exact deployed commit (before → after)

Baseline captured on `e7e0115c` / `8f97df0`; post-change on `9392d6f0` / `5ca220a9`:

| Check | Before (8f97df0) | After (5ca220a9) |
| --- | --- | --- |
| `/api/uno-ready` | `200 {"status":"ready"}` | `200 {"status":"ready"}` |
| `/germany/en-001` prose | literal `**Berlin**` ×2, `**Frankfurt**` ×2, `<strong>Berlin</strong>` 0 | literal `**` **0**; `<strong class="uno-family-md-strong">Berlin</strong>` ×1 and `<strong class="uno-family-md-strong">Frankfurt</strong>` ×1 under heading "Locations belong inside the website" |
| Visible Language label | `English (en-001)` ×2 | `English (International)` ×2 visible; **0** raw `(en-…)` suffix in the label |

- **Full public-sitemap Markdown-leak sweep:** `sitemap.xml` listed **150** URLs; all **150** fetched (`200`), and after stripping `<pre>…</pre>` and `<code>…</code>` **0** pages contained a literal `**`; **0** fetch errors.
- **Representative formatted prose/lists (live):** `/demo-1/en-001/faqs` — `4` `uno-family-md-strong`, `6` `uno-family-md-list`, `104` `uno-family-md-paragraph`, `0` literal `**`; `/demo-1/en-001/about` (native `.md` Page) — `4` strong, `66` paragraphs, `0` literal; `/demo-2/en-001/faqs` — `8` strong, `26` paragraphs, `0` literal.
- **Human-readable language labels per Site (live, visible `Language` value):**

| URL | `<html lang>` | Visible label | Raw suffix in label | Canonical |
| --- | --- | --- | --- | --- |
| `/en-001` | `en-001` | `English (International)` | 0 | `https://provelopment-uno-production.up.railway.app/en-001` |
| `/project/en-001` | `en-001` | `English (International)` | 0 | …`/project/en-001` |
| `/demo-1/en-001` | `en-001` | `English (International)` | 0 | …`/demo-1/en-001` |
| `/demo-1-london/en-gb` | `en-GB` | `English (UK)` | 0 | …`/demo-1-london/en-gb` |
| `/demo-1-los-angeles/en-us` | `en-US` | `English (US)` | 0 | …`/demo-1-los-angeles/en-us` |
| `/demo-1-sydney/en-au` | `en-AU` | `English (AU)` | 0 | …`/demo-1-sydney/en-au` |
| `/demo-1-toronto/en-ca` | `en-CA` | `English (CA)` | 0 | …`/demo-1-toronto/en-ca` |
| `/germany/en-001` | `en-001` | `English (International)` | 0 | …`/germany/en-001` |

- **Preserved identities and routing:** `/en` → `307` with `Location: https://provelopment-uno-production.up.railway.app/en-001`; `hreflang` alternates present on `/demo-1-london/en-gb` (`2` occurrences); canonical absolute URLs exact and unchanged.
- **LIVE-01–LIVE-05 surfaces (live spot checks):** header renders Facet/Site/Page controls plus the visible `Language` value (suppressed captions where read-only; `LIVE-02`/`03`); footer control ids `uno-layout-choice` and `uno-theme-choice` present with every preference form posting to `/uno-context`; `data-uno-commit-on-change` on `18` selects with `6` `<noscript><button` fallbacks (`LIVE-05`); `/` directory still lists exactly 4 Sites (`/en-001`, `/project/en-001`, `/demo-1/en-001`, `/demo-2/en-001`) with Germany absent (`LIVE-04`).
- **Chromium (live, Playwright MCP) at 320 px on `/en-001`:** `documentElement.scrollWidth` `305` vs `innerWidth` `320` (no horizontal overflow), header `305/305`, Language value `English (International)`, `html lang="en-001"`, no literal `**` in visible text.
- **Chromium (live) at 1280 px on `/germany/en-001`:** no overflow (`1265` vs `1280`); heading "Locations belong inside the website"; rendered `<strong>` texts `["Berlin","Frankfurt"]`; `document.body.innerText` contains no `**` and **no** `(en-001)` — the two `(en-001)` occurrences in the source are authored `og:image:alt` metadata and the RSC payload, not visible text (see `O2`).

### Reused / not re-run

- **Reused (pinned unchanged objects):** CI `52701883777` (main `5ca220a9…`) and `52702924864` (neutral `b1407fd8…`); EX exact-tree distribution evidence and local gate results; `OWNER-LIVE-01`/`03` performance pins; `OWNER-LIVE-05` byte-cap projection. **Not re-run:** candidate unit/architecture/boundary/docs/build/bundle/function-input suites, local `test:http` Chromium gate, local Windows/Linux `test:distribution`, and any performance sweep — the integrated trees are byte-identical to the accepted trees, and the post-push CI `52708613180` independently re-ran the full suite on both hosts.

## Deviations, blockers and not-run checks

- **Blocking findings:** **none (0).** No drift, no failed gate, no unexpected deploy/cost trigger, no scope expansion.
- **Not run (outside this leg's authority, or correctly skipped):** candidate test suites, local HTTP/Chromium gate, local dual-OS `test:distribution` and performance sweeps (reused, see above); any rollback, redeploy, manual deploy, provider/Vercel/DNS change, tag, release, `S14` closure or G11 retirement. Independent REV post-integration confirmation and Owner visual acceptance remain outstanding by design.
- **Non-blocking observations** (recorded, none delays deployment or opens new work):
  1. **O1 — Stale local refs and a pre-existing prunable worktree registration.** Before this run the local `main` was `f922b804…` (stale) and the local `template/neutral` was `106d54ef…`, still registered as checked out in a **prunable** worktree at the sibling path `…\00.foundation-uno-neutral` whose directory no longer exists. Per G06 (no worktree operations without Owner approval) and G05 (preserve unowned state), this run **did not** prune, remove or force any local ref or worktree: both integrations were published by explicit fast-forward refspec pushes of the exact accepted commits to the remote refs, then verified by `ls-remote` + `fetch`. The remote refs are correct and verified; the stale local refs/worktree registration are bookkeeping residue for an Owner-authorised cleanup and an EP/MCA record, and are also already carried as a deferred observation in `.docs/execution-plan.md` rev 37.
  2. **O2 — Authored `og:image:alt` carries a technical locale suffix.** `/germany/en-001` metadata contains `content="Foundation Uno Germany: Germany: two languages, two locations. (en-001)"` (once in the meta tag, once in the RSC payload). This is **authored content**, invisible to visitors (`document.body.innerText` contains no `(en-001)`), pre-dates this order, and is outside `AC2`'s visible-selector-label scope. Fold into the next authorised authoring edit if the Owner wants the suffix removed.
  3. **O3 — Playwright MCP snapshot artefacts.** The MCP tool reported snapshot files as `.playwright-mcp\page-2026-12-30T08-24*.yml`; no such directory or file exists inside the project checkout (searched recursively) and `git status` is clean, so nothing was added to the worktree. If the MCP server retains those files in its own output directory, they are the server's, not this run's project scratch.
  4. **O4 — Carried REV observations.** REV's `O1`–`O4` (clerical `revision` repair already applied in rr3; declined optional `lang` on `UnoContextOption`; same-region multi-script collision fallback and generator pattern edge cases; supplied-evidence boundaries) are unchanged and require no action within this order.

## Workspace, documentation parity and hygiene

- Serial `UNO-PERSISTENT` started clean on `seaop/communication@21488e8…` and stayed on that branch throughout; zero branch switches, zero `git worktree` operations, zero stash changes, zero product edits, zero force-push. All integration targets were advanced by explicit fast-forward refspec pushes.
- **Two separate trees kept distinct:** the communication materialisation (this report + `S14.yaml`) was written and published only on `seaop/communication`; no `.docs/**` content was mixed into `main` or `template/neutral`, and neither product ref was updated from the communication working tree.
- **Scratch containment (G05):** no per-run `.temp/` directory and no system-temp path was created (all inspection ran in memory; live fetches were HTTP reads). `.temp/` still contains only the pre-existing `C19-r27`, `system-commandline-sentinel-files` and `uno-u03-browsers` entries — untouched; no `owner-live-06-ex-integration*` residue. The Playwright browser was closed after use.
- Protected records (`.docs/execution-report.md`, `S10`–`S13`, `plan.md`, `execution-plan.md`, `project.md`, `architecture.md`, `.seaop/**`, all prior assignments/reports) remain byte-identical; `33/33` manifest entries still match raw Git and disk bytes. Zero credentials, tokens or private roots appear in any committed artefact (Railway variable values were never read; only names are recorded).
- **Documentation drift noted, not edited:** `.docs/plan.md` and `.docs/project.md` still describe an older baseline (`main c2b6d0c1…`, neutral `6698e3bf…`). They are MCA-owned strategic documents and out of scope for this order; the drift is carried as observations in `.docs/execution-plan.md`.

## Remaining work and next handoff

- **From / to role / action / access mode:** EX → **REV** (`local-review`; product read-only) for the **one combined independent post-integration confirmation** covering both lineages, final parity, post-push CI and the live SHA-attributed evidence; then **Owner visual acceptance**; then **MCA** `S14` closure and G11 retirement.
- **Repo URL / stream / assignment ID + revision:** `https://github.com/provelopment/provelopment-foundation-uno` · stream `S14` · `OWNER-LIVE-06` r1 · `record_revision` `4` (`gate: post-integration-confirmation`, `status: integrated`, `actor: REV`) · attempt `1`.
- **Communication ref / integration SHAs:** `seaop/communication` at the publication SHA recorded in the Owner return after readback (parent `21488e8da9011ceea8b47d246f4aee89d4137064`). Integrated `main` = `5ca220a9dce9087c213d430cecfd6e45a4b7d8b5` (tree `f3cd9fa83cc323a22d7e45175621880397f40a64`); integrated `template/neutral` = `b1407fd8498ba369f21866c0ccb5a4de7cadcdb2` (tree `f2ed631246fea5106aaa1bf5321deb4ca4eca07a`); shared parity **367/367** (`0` diffs). Live: `https://provelopment-uno-production.up.railway.app` on deployment `9392d6f0-9b86-4399-b9fd-2231ce0a2f96` at `5ca220a9…`; post-push CI `52708613180` success.
- **Combined decision / gates granted or withheld:** Integration + production deployment **GRANTED and executed**. **WITHHELD:** acceptance/confirmation (REV), `S14` closure, G11 retirement, rollback, release, tag.
- **Workspace alias / report slot / state:** `UNO-PERSISTENT`; handoff `.docs/reports/OWNER-LIVE-06/ex-integration-r1/execution-report.md` (this report); subject order `.docs/assignments/OWNER-LIVE-06.md`; state `.docs/state/streams/S14.yaml` rr4.
- **Read:** `AGENTS.md`; `.seaop/roles/rev.md`; `.seaop/procedures/rev.md`; `.seaop/skills/{git-github,model-allocation,review-assurance,verification,frontend-quality}/SKILL.md`; `.docs/{project,architecture,plan,execution-plan}.md`; `.docs/assignments/OWNER-LIVE-06.md`; `.docs/state/streams/S14.yaml` (rr4); `.docs/reports/OWNER-LIVE-06/{ex-r1,rev-acceptance-r1,ex-integration-r1}/execution-report.md`.
- **Model route:** Owner selects the next actor's model (`deepseek-v4.1-flash` default per `model-allocation` unless the Owner chooses another).
- **Required output / routing:** One combined REV confirmation verifying both fast-forward readbacks, final `367/367` parity and unchanged `deployment/**` discipline, post-push CI `52708613180`, deployment `9392d6f0…` at the exact integrated SHA, and the live SHA-attributed evidence recorded above — then Owner visual acceptance, then MCA closure (`S14`) and G11 retirement of consumed `S14` records. No standalone AUD unless MCA/REV escalates. No rollback, tag or release without separate explicit Owner authority.

## Owner progress report

- **What I did.** Executed the authorised combined integration and production delivery in the prescribed order: verified live refs/authority and `33/33` manifest digests, re-derived `367/367` shared-tree parity on the accepted objects, captured redacted Railway production posture (source `main`, existing service `d205f9a5…`, running `8f97df0`, rollback available), fast-forwarded `template/neutral` `a5cb6fe1…` → `b1407fd8…` and confirmed it started **no** deployment and **no** CI, then fast-forwarded `main` `8f97df09…` → `5ca220a9…` and let the automatic Railway production deployment proceed. Reused the accepted candidate evidence and CI runs instead of retesting, monitored the automatic post-push CI and deployment to success, and verified the deployed SHA, readiness, Markdown rendering and language labels on the live website.
- **The evidence.** `main` = `5ca220a9dce9087c213d430cecfd6e45a4b7d8b5`, `template/neutral` = `b1407fd8498ba369f21866c0ccb5a4de7cadcdb2`, both true fast-forwards with exact remote readback, `0` force-pushes, `0` open PRs, `0` tags. Post-push CI `52708613180` green on `ubuntu-24.04` and `windows-2025` (`36/36` steps each, `0` failures); Railway deployment `9392d6f0-9b86-4399-b9fd-2231ce0a2f96` **SUCCESS** at commit `5ca220a9…` (previous `e7e0115c` superseded; rollback still available). Live: `/api/uno-ready` `200 {"status":"ready"}`; `/germany/en-001` renders `<strong>Berlin</strong>` and `<strong>Frankfurt</strong>` under "Locations belong inside the website" with **0** literal `**` (was `**Berlin**`×2 / `**Frankfurt**`×2); the header shows `English (International)` / `English (UK)` / `English (US)` / `English (AU)` / `English (CA)` per Site with **0** raw `(en-…)` suffixes and exact `<html lang>` values; all **150** sitemap pages fetched with **0** Markdown leakage; `/en` still `307`s to `/en-001`; footer/header `LIVE-01`–`LIVE-05` controls intact; no horizontal overflow at 320 px or 1280 px in Chromium.
- **What remains.** The one combined independent **REV post-integration confirmation** (both readbacks, final parity, CI `52708613180`, deployment `9392d6f0…`, live evidence), your **visual acceptance**, and MCA `S14` closure/G11 retirement. Two housekeeping items are recorded as non-blocking observations: stale local refs plus a pre-existing prunable worktree registration for `template/neutral` (untouched — needs your authorisation under G06), and an authored `og:image:alt` that still contains an invisible `(en-001)` suffix.
- **Spend, CI, deployment and authority effect.** One free public two-host CI run (`52708613180`) and **one** automatic production deployment (`9392d6f0…`) of the existing Railway service — both covered by your written authority; no manual deploy, no rollback, no new service, **zero paid runners**, **zero provider/Vercel/DNS configuration changes**, **zero product edits**. Authority used: integration + automatic production deployment of `5ca220a9…` and neutral `b1407fd8…`. Authority **not** used or granted: acceptance/confirmation, closure, rollback, release, tag.

