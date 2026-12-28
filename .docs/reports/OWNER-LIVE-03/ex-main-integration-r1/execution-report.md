# Execution report — EX, OWNER-LIVE-03 r1 main integration and production push

## Run identity

- **Actor / role:** EX (execution actor; local Git publication only, no remote API/MCP write, no merge commit, no manual deployment).
- **Assignment / revision / stream:** `OWNER-LIVE-03` r1; stream `S11` rr12 → rr13; milestone `NEXT`; attempt **2** (the objective's corrective attempt count; this is the first `main`-integration attempt and does not reset that count).
- **Risk class / route / delegation:** High-impact; full non-delegable route; `delegation: null` (no D1–D4). The scope of this run is exactly the `main` integration and the authorised automatic deployment caused by that push; nothing else in the order is reopened.
- **Repository / workspace / mode:** `https://github.com/provelopment/provelopment-foundation-uno`; serial `UNO-PERSISTENT` at `C:\Users\Sean\Documents\Provelopment\00.foundation-uno`; local Git only; no new checkout, no worktree.
- **Report slot:** `.docs/reports/OWNER-LIVE-03/ex-main-integration-r1/execution-report.md` (allocated by the authority). The canonical `.docs/execution-report.md` is left untouched so no duplicate assignment-specific EX report exists.
- **Pinned inputs:** communication `4d072cf6b5f101842002e90cca1283a4ec1f0237` (MCA [main integration and automatic production deployment authority `r1`](../mca-main-integration-authority-r1/execution-report.md), `S11.yaml` rr12); independent REV candidate acceptance `2c51c5ec…` ([`rev-acceptance-r1-a2`](../rev-acceptance-r1-a2/execution-report.md)); independent REV neutral integration confirmation `23bc2fa…` ([`rev-neutral-integration-r1`](../rev-neutral-integration-r1/execution-report.md)); order [`.docs/assignments/OWNER-LIVE-03.md`](../../assignments/OWNER-LIVE-03.md) at `ead4a1f1c57a47314eb1a98d2d045e7cabeb0463`; `.docs/plan.md`, `.docs/execution-plan.md` rev 34, `.docs/project.md`, `.docs/architecture.md`; AGENTS.md, `.seaop/roles/ex.md`, `.seaop/procedures/ex.md`, git-github and model-allocation skills.
- **G08 compute class:** `public / deployment`. The one deployment effect is the existing Railway GitHub integration acting on the authorised `main` push; the free public `verify-u01.yml` gate ran automatically as the authorised post-push check. No paid resource, no manual deployment, no provider setting change, no Vercel/DNS action, no rollback.
- **Environment:** Windows 11, PowerShell 7.7.1, local `git` against the origin HTTPS remote; `gh` 2.103.2 used strictly read-only for the post-push CI and GitHub deployment-status readback.

| Lineage | Expected target at entry | Integrated SHA (remote readback) | Tree | Result |
| --- | --- | --- | --- | --- |
| `main` | `d64e74e817cae1d39dfb37ec70829fa19bbe380c` | `f922b80461aac7b8fcb5cc17319d5a140ed9de00` | `b8d715c9640c9affb08e8fe640052b83e32b5864` | **integrated**, linear fast-forward |
| `template/neutral` | `fe19d7179c04597bbf567fe5125943e42a2505e9` (already integrated and confirmed) | unchanged | `febf884ee7da3f0ff0a2ee1fcd5f4eebc14f2734` | **untouched** (out of scope) |

## Outcome and work performed

1. **Dispatch validation.** Confirmed role EX, repository, access mode (local Git), order/stream `OWNER-LIVE-03` r1 / `S11`, attempt 2, `UNO-PERSISTENT`, and the assigned authority report path. The dispatch's pinned communication SHA `4d072cf…` was absent from my object store at entry (`git cat-file -t` → "could not get object info"); a fetch of the approved refs made it present, the local communication branch was advanced `23bc2fa → 4d072cf` by `git merge --ff-only`, and the authority was read from that exact SHA. Every live ref then matched the dispatch and the rr12 record.
2. **Authority scope confirmed verbatim.** **GRANTED:** EX normal local Git fast-forward of `main` from `d64e74e8…` to `wo/013-owner-live-03-main@f922b804…`, tree `b8d715c9…`, with its existing automatic Railway deployment, Owner having expressly directed immediate live delivery after the disclosed webhook-inventory limitation. **Withheld:** rollback, Vercel/DNS, provider settings, additional paid resources, release, closure/G11, S10 disposition, and any `main` write beyond this exact SHA. Stop conditions were a conflicting trigger or drift; neither occurred.
3. **Exact candidate identity and ancestry re-derived locally before any write.** `f922b804…` tree `b8d715c9640c9affb08e8fe640052b83e32b5864` (the authority's expected tree), single parent `29c684bd…`; base `d64e74e8…` tree `e840f51850abbe1cffa8b46933a51968a0392c35`; `git rev-list --left-right --count` = `0 5` (behind 0, ahead 5); every commit in the range is single-parent (`f922b80 → 29c684b → 0399fb2 → a6d4c25 → f0973cf → d64e74e`); `git merge-base --is-ancestor d64e74e f922b80` exit `0`. The update is therefore a linear fast-forward requiring no merge object.
4. **Pre-flight scope and trigger posture.** The delta `d64e74e..f922b80` is **23 modified files, 0 added, 0 deleted** (`1 736` insertions, `184` deletions), exactly the accepted `main` manifest and inside the order's authorised surfaces. `.github/workflows/verify-bootstrap.yml` (`39e35b84…`) and `.github/workflows/verify-u01.yml` (`74c2094a…`) are byte-identical at base and candidate, so no workflow, permission, trigger or gate changed. `vercel.json`, `.vercelignore`, `deployment/uno.deploy.json`, `package.json` and `pnpm-lock.yaml` are unchanged. `verify-u01.yml` triggers on `push` to `main`/`work/uno-assurance` and on `pull_request` to `main`; the last `push`-event run on `main` (`52217330942` at `d64e74e8…`) had completed green, confirming the trigger is live rather than inferred. There were **0 open pull requests** and **0 tags**.
5. **Atomic drift re-check and integration push.** Immediately before the push, `git ls-remote origin refs/heads/main` was read and compared inside the same command that pushed; it still returned `d64e74e8…`. `git push origin f922b80461aac7b8fcb5cc17319d5a140ed9de00:refs/heads/main` then returned `d64e74e..f922b80  f922b804… -> main` — a non-forced, explicit-refspec fast-forward whose ancestry was proved in step 3. No merge commit, no force, no tag, no source edit, and no other ref was written by this run.

6. **Exact remote readback.** `git fetch origin main` succeeded and the fetched tip resolved to `f922b80461aac7b8fcb5cc17319d5a140ed9de00`, tree `b8d715c9640c9affb08e8fe640052b83e32b5864`, single parent `29c684bd…`. Blob-level sampling against `origin/main` equals the accepted candidate's objects exactly: `src/app/globals.css` `67476469a4c780f43793a9551ba85ab91aa5c170`; `src/components/uno-site-shell.tsx` `c5dce60da376ab088c2cb38006239c9b36e37e18`; `src/app/(site)/[...segments]/layout.tsx` `3bb924fd…`; `src/app/(site)/[...segments]/site-shell.tsx` `0fe26cdd…`; `src/core/efs/uno-presentation-shell.ts` `9cb7a69f…`; `src/config/uno-serving.ts` `6ec408b8…`; `tests/unit/uno-site-navigation.test.ts` `24cd7564…`; `deployment/site.config.json` `f7b02752…` (the accepted `32,451` B LF file).
7. **Unchanged-ref confirmation after the push.** `git ls-remote origin`: `template/neutral` `fe19d7179c04597bbf567fe5125943e42a2505e9` (unchanged), `wo/013-owner-live-03-main` `f922b80…` (still the candidate ref), `wo/014-owner-live-03-neutral` `fe19d717…` (unchanged), `work/uno-assurance` `2d926f6a…` (unchanged), and no tag refs. No ref was created or deleted. `seaop/communication` was at the pinned `4d072cf…` at entry and is advanced only by this report's publication.
8. **Automatic production deployment observed at the exact SHA (attribution only).** GitHub's deployment listing shows deployment record **`8906093553`**, created `2026-12-28T14:53:21Z` by **`railway-app[bot]`**, `ref`/`sha` `f922b80461aac7b8fcb5cc17319d5a140ed9de00`, environment `provelopment-uno / production`, environment URL naming project `7eb19db7-106e-4566-baed-721902ec974f` and environment `9bfb2722-15f4-4402-a67e-ad50083264a7` — the exact project/environment recorded in the authority. Its statuses are `in_progress` at `14:53:21Z` and **`success` at `15:02:39Z`**. This is Railway's own report through GitHub: it attributes the automatic deployment of this exact SHA and its completion, but it is **not** evidence that the six Owner requirements are live. I did not open a Railway session, change any provider setting, or trigger, retry or roll back anything.
9. **Post-push two-host CI verified (automatic, not dispatched).** The `push` triggered free workflow run **`52319736283`** (`Verify U01 baseline`, `run_attempt: 1`) at `head_sha f922b80461aac7b8fcb5cc17319d5a140ed9de00` on `main`, created `14:53:18Z` and completed `success` at `15:01:22Z`: `verify (ubuntu-24.04)` 36/36 steps success (14:53:21Z → 14:57:44Z) and `verify (windows-2025)` 36/36 steps success (14:53:21Z → 15:01:21Z). Log readback on `ubuntu-24.04` shows **2072/2072 unit tests**, **`verify-u01-http: 947 passed, 0 failed`**, `97/0` contact states and `113/0` delivery-provider checks; `windows-2025` shows **2072/2072 unit tests** and **`verify-u01-http: 947 passed, 0 failed`**. Four check runs are recorded on `f922b80` (the two accepted candidate dispatch runs and these two), all `success`.
10. **Communication publication.** This report and `S11` rr13 were committed against the checked parent `4d072cf6…` and pushed to `seaop/communication` by normal fast-forward from the locally advanced branch. This publication wrote no technical ref, and no product path was edited in this working tree.

## Changed paths and exact revisions

**Product (remote history only; no working-tree edit by this run).** `main` `d64e74e817cae1d39dfb37ec70829fa19bbe380c` → `f922b80461aac7b8fcb5cc17319d5a140ed9de00`, five single-parent commits, tree `e840f518…` → `b8d715c9…`, tracked paths `614` unchanged (23 modified, none added or removed).

`git diff --name-status d64e74e f922b80` — 23 entries, all `M`:

```
M OPERATIONS.md
M deployment/i18n/en-001.json
M deployment/i18n/en-au.json
M deployment/i18n/en-ca.json
M deployment/i18n/en-gb.json
M deployment/i18n/en-us.json
M deployment/site.config.json
M scripts/verify-u01-http.mjs
M scripts/verify-u05-enabled-states.mjs
M src/app/(site)/[...segments]/layout.tsx
M src/app/(site)/[...segments]/site-shell.tsx
M src/app/globals.css
M src/app/uno-nav/[...target]/route.ts
M src/app/uno-theme/[...target]/route.ts
M src/components/uno-site-shell.tsx
M src/config/uno-serving.ts
M src/core/efs/uno-presentation-shell.ts
M src/core/efs/uno-presentation.ts
M src/core/i18n/uno-dictionary.ts
M tests/unit/uno-context-commit-on-change.test.tsx
M tests/unit/uno-dictionary.test.ts
M tests/unit/uno-serving-qualified-authority.test.ts
M tests/unit/uno-site-navigation.test.ts
```

Every path is inside the order's allowed surfaces; nothing outside them changed. Read-only invariants were not touched: `deployment/uno.config.json`, `deployment/efs/**`, `deployment/uno.deploy.json`, `public/**`, `src/app/uno-context/[[...target]]/route.ts`, `src/app/uno-rail/[...target]/route.ts`, `src/core/i18n/uno-preference-intent.ts`, `src/application/plan-uno-context-choices.ts`, `src/application/plan-uno-site-navigation.ts`, workflows, lockfile and manifest.

**Communication (this run, one commit).** `A` `.docs/reports/OWNER-LIVE-03/ex-main-integration-r1/execution-report.md` (new) and `M` `.docs/state/streams/S11.yaml` (rr12 → rr13). No other communication path was modified and the canonical report slot was not reset.

## Acceptance criteria and verification evidence

| Authority requirement | Check actually run by this run | Result |
| --- | --- | --- |
| Read AGENTS.md, EX role/procedure, skills, order Promotion §3–4 and the authority | Read all pinned inputs at `4d072cf…` plus the EX role/procedure and both skills | Done; `delegation: null`, stop conditions noted |
| Recheck refs and known trigger posture; stop on conflicting trigger or drift | `ls-remote` of six refs at entry and immediately pre-push; workflow blobs at base and candidate; open PR and tag inventory | No drift (`main` `d64e74e8…`), no conflicting trigger, workflows byte-identical |
| Verify exact candidate tree and ancestry | `git show -s --format='%H %T %P'`, `rev-list --left-right --count`, `rev-list --parents`, `merge-base --is-ancestor` | Tree `b8d715c9…`, ahead 5 / behind 0, all single-parent, ancestor exit `0` |
| Push the exact SHA normally; no force, merge, source edit | Conditional drift check plus `git push origin <sha>:refs/heads/main` | `d64e74e..f922b80  … -> main`; no `--force`, no merge object, no edit |
| Read back `main` SHA/tree | `git fetch origin main`, `git show -s` on the fetched tip, `ls-tree` blob sampling | Tip `f922b804…`, tree `b8d715c9…`, parent `29bc684…`, blobs identical to candidate |
| Verify the automatic post-push two-host CI | Read-only `gh` readback of the `push` run, both jobs, step counts and key log totals | Run `52319736283` attempt 1 `success`; both hosts 36/36 steps green at exact `head_sha` |
| Reuse accepted candidate evidence; no extra planning or test cycle | Compared object IDs; reused accepted results instead of re-running suites | Reuse valid (identical tree); no new local build, test, browser or distribution run |
| Publish report and `S11` rr13 | This file plus `S11.yaml` `record_revision` 12 → 13, one communication commit | Published together; remote readback recorded in the Owner return |
| No manual deployment, provider settings, Vercel/DNS, rollback, release or closure | Action boundary actually observed | None performed; only the authorised automatic Railway deployment occurred |

### Attribution of the automatic deployment (observed, limited)

- GitHub deployment record `8906093553` (app `railway-app[bot]`) at `ref`/`sha` `f922b804…`, environment `provelopment-uno / production`; statuses `in_progress` `14:53:21Z` → `success` `15:02:39Z`. This is the platform reporting the push-triggered deployment, not an inference from the URL.
- GitHub's deployment flags report `production_environment: false` because the Railway environment is not registered as a GitHub protected environment. That flag is a GitHub protection attribute only; it does not contradict Railway's own `production` environment naming recorded in the authority.
- **Not verified here, and explicitly left to MCA/Owner:** the running Railway deployment's own source SHA/status readback, `/api/uno-ready`, and the six live Owner requirements (header captions and programmatic names, top-bar landmark and collapse behaviour, menu-location chooser, display chooser, authored names and directory projection). EX did not open a Railway session.

### Reused evidence (unchanged object IDs, same environment class; not re-run)

The integrated tip is the accepted candidate SHA and its tree is byte-identical to the tree REV accepted, so accepted candidate evidence transfers unchanged under the G07 reuse rule:

- Free two-host CI run **`52306936435`** at exact `head_sha f922b80…` (`ubuntu-24.04` and `windows-2025` green, 2072/2072 unit, 947/0 HTTP+Chromium), accepted at REV `2c51c5ec…`; **not re-dispatched** — the mandatory post-push run above was triggered automatically by the push, not by me.
- Exact-tree `test:distribution` `1477` files / `0` failures (digest `7cc49ad9…`), shared-blob parity `367/367` against the neutral lineage, regional declarations byte-identical to base, and interleaved same-host performance with no slowdown — all recorded in [`ex-r1-a2`](../ex-r1-a2/execution-report.md) and accepted by REV; **not re-run** (unchanged objects, no authority to repeat, and no need).
- Neutral-lineage evidence `52308553187` and the REV neutral confirmation `23bc2fa…` are untouched predecessors; `template/neutral` was not re-examined because this order's neutral gate was already closed.

## Deviations, blockers and not-run checks

- **Dispatch artefact (no effect on the outcome).** The dispatch's embedded `4d072cf…` commit description read "bad object" at entry because that publication had not been fetched into this checkout. A fetch of the approved refs resolved it and the authority was read from the exact SHA. Recorded rather than inferred.
- **Not run (deliberate, authority-aligned).** Local lint, typecheck, build, unit, HTTP/Chromium and distribution checks, and any further hosted CI dispatch. Reason: the integrated tree is byte-identical to the tree the accepted candidate CI already covered, so G07 permits reuse on unchanged objects, and the authority forbids an extra planning or testing cycle. The only CI that executed was the mandatory post-push run the push itself triggered.
- **Not performed (withheld).** Manual deployment, Railway/Vercel/DNS or any provider setting change, rollback or retry, release/tag, closure/G11 retirement, S10 disposition, and any write to a technical ref other than `main`.
- **Local branch bookkeeping.** The integration was made by explicit-refspec push from the local object store. Local `main` was then advanced by `git fetch origin main:main` (`d64e74e..f922b80  main -> main`) so the local ref matches remote truth; the working tree stayed on `seaop/communication`. The stale local `template/neutral` branch (`106d54e…`) and its separate prunable worktree entry are outside this authority and were neither reset nor pruned.
- **No blocker.** No drift, no conflicting trigger, and no unexpected CI or deployment effect beyond the authorised automatic deployment.

## Workspace, documentation parity and hygiene

- The working tree was clean at entry on `seaop/communication@4d072cf6…`; the only working-tree writes were this report and `S11.yaml`.
- Product trees were never checked out or edited here: `main` advanced in remote history (and now in the local ref) only. Communication materialisation and technical checkout content stayed distinct and no tree was mixed to fake parity.
- **`.temp/` inventory at entry and at exit, unchanged, nothing added or removed by this run:** `C19-r27/` (26 Dec, pre-existing evidence of another stream — retained), `system-commandline-sentinel-files/` (28 Dec, pre-existing — retained), `uno-u03-browsers/` (28 Dec, repo-local Playwright Chromium required by the existing gates — retained). Total `95,580` files / `2,445,335,106` bytes, dominated by that browser installation.
- No scratch directory was created, no system-temp path was used, and no run-owned external residue exists. No blanket clean, no recursive delete, no `git clean`.
- Both plans, the project/architecture records, the canonical report, prior reports and `S10` remain present and unmodified; no stale instruction tree was restored and no superseded SOP remains in use.

## Remaining work and next handoff

**Owner dispatch**

- **Next role / action:** **MCA** — live Railway verification of the exact deployment and of all six Owner requirements, alongside the independent REV integrated confirmation that the order's Promotion §4 requires. The dispatch returns this run directly to MCA for the live verification; REV's integrated confirmation remains a separate, non-delegable gate.
- **Repository / access:** `https://github.com/provelopment/provelopment-foundation-uno`; local Git for any report publication (MCA must not write technical refs).
- **Local path:** `C:\Users\Sean\Documents\Provelopment\00.foundation-uno` (`UNO-PERSISTENT`), serial.
- **Stream / revision:** `S11` at the rr13 published with this report.
- **Pinned communication:** the `seaop/communication` commit carrying this report — SHA stated in the Owner return and recorded in `S11`.
- **Subject of the next decision:** whether Railway's own readback shows source `f922b80461aac7b8fcb5cc17319d5a140ed9de00` on the recorded project/environment/service, `/api/uno-ready` answers ready, and the six Owner requirements hold live on desktop and mobile — header captions hidden only where required while distinct programmatic names, selected values, singleton text and visibly labelled Language persist; the primary landmark directly below the header, expanded by default and collapsing without moving header identity or trapping focus; Sidebar / Menu Bar Top / Menu Bar Bottom with safe Top default, legacy `uno-nav=bar` compatibility and stored-choice precedence; Light / Dark / System with System reactive to emulated OS scheme changes without reload and fixed choices held; and the two authored facet names in all five locales with one Landscapes directory entry to `/demo-1/en-001`, Cleaning at `/demo-2/en-001` and unaffected destinations unchanged.
- **Code refs:** `main` `f922b80461aac7b8fcb5cc17319d5a140ed9de00` (tree `b8d715c9640c9affb08e8fe640052b83e32b5864`); `template/neutral` `fe19d7179c04597bbf567fe5125943e42a2505e9` (tree `febf884ee7da3f0ff0a2ee1fcd5f4eebc14f2734`).
- **Evidence to reuse:** post-push CI `52319736283` (both hosts, exact `head_sha`); accepted candidate CI `52306936435`; exact-tree distribution `1477/0`; shared parity `367/367`; neutral CI `52308553187`; GitHub deployment record `8906093553` with its `success` status at `15:02:39Z`.
- **Required reading:** AGENTS.md; `.seaop/roles/mca.md`; `.seaop/procedures/mca.md`; git-github and model-allocation skills; `.docs/plan.md`; `.docs/execution-plan.md`; `.docs/assignments/OWNER-LIVE-03.md` Promotion §3–§5; the MCA main-integration authority; this report; `S11.yaml`.
- **Model route:** Owner selects the MCA/live-verification model; no provider switch was made by this run.

**Gates granted / withheld by this run.** Granted: the `main` integration of the exact accepted SHA and the automatic deployment it caused, both strictly within the written authority. Withheld, for others to grant: independent REV integrated confirmation, Railway/live acceptance of the six requirements, rollback, independent AUD, closure and G11 retirement, release/tag, and S10 disposition. No self-acceptance, no closure.

## Owner progress report

- **What I did.** I executed only the authorised `main` integration: validated the dispatch and read the authority at its pinned SHA, re-derived the accepted candidate's exact SHA, tree and linear ancestry, re-checked the live refs and the trigger posture, fast-forwarded `main` `d64e74e → f922b80` with one normal push, read back the exact remote SHA/tree and matching blobs, confirmed every other ref unchanged, and verified the automatic post-push two-host CI at that exact SHA. I then published this report and `S11` rr13.
- **The evidence.** Push result `d64e74e..f922b80  f922b804… -> main`; remote `main` tree `b8d715c9…` with parent `29c684b…`; 23 modified paths and no additions/deletions, all inside the authorised surfaces; workflow blobs byte-identical at base and candidate; CI run `52319736283` (attempt 1, `push`, `head_sha f922b80`) `success`, both `ubuntu-24.04` and `windows-2025` 36/36 steps green, 2072/2072 unit tests and 947/0 HTTP+Chromium checks on each host; GitHub deployment record `8906093553` from `railway-app[bot]` at `f922b80…` in `provelopment-uno / production` (project `7eb19db7…`, environment `9bfb2722…`) with status `success` at `15:02:39Z`.
- **What remains.** MCA/Owner verify Railway's own deployment/source/status readback, `/api/uno-ready` and the six live Owner requirements; independent REV confirms the integration; then the S11 join (both lineages, exact post-push CI, live evidence and Owner visual acceptance), the independent read-only AUD, and MCA closure with G11 retirement. Rollback remains available only on separate explicit Owner authority.
- **Spend, CI, deployment and authority effect.** One authorised `main` push; one automatically triggered free public two-host CI run (not dispatched by me); one automatic Railway production deployment of the exact accepted SHA, reported successful by the platform; no manual deployment, no provider or DNS setting change, no rollback, no tag or release, no closure, no extra paid resource. One communication commit carries this report and `S11` rr13.

