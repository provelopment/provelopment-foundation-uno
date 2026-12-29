# Execution report — REV, OWNER-LIVE-04 r1 neutral integration confirmation

## Run identity

- **Actor / role:** REV (independent confirmation reviewer; local Git read-only inspection plus own report/state publication; product read-only).
- **Assignment / revision / stream:** `OWNER-LIVE-04` r1; stream `S12` rr9 → rr10; milestone `NEXT`; attempt **2** (the objective's existing corrective-attempt count; a confirmation run neither increments nor resets it). Scope: **neutral integration confirmation ONLY** — not candidate acceptance, not fresh candidate testing, not `main` integration.
- **Risk class / route / delegation:** **High-impact** (neutral propagation plus automatic Railway production deployment on `main` push). Full non-delegable route; `delegation: null` (no `D1`–`D4`); confirmation is its own gate and was not combined with anything.
- **Repository / workspace / mode:** `https://github.com/provelopment/provelopment-foundation-uno`; serial `UNO-PERSISTENT` at `C:\Users\Sean\Documents\Provelopment\00.foundation-uno` (exact root private in the Owner dispatch); local Git only; no new checkout, no worktree, no product write.
- **Report slot:** `.docs/reports/OWNER-LIVE-04/rev-neutral-integration-r1/execution-report.md` (allocated by the dispatch; absent before this run).
- **Pinned inputs read:** communication `06941a0f6352218afd4cdb39a72c7cc0fa0bd023` (EX [neutral integration report](../ex-neutral-integration-r1/execution-report.md), `S12.yaml` rr9); [MCA neutral integration authority `r1`](../mca-neutral-integration-authority-r1/execution-report.md) at `26d9b59e…`; REV candidate acceptance `da64e95fd45d9a9521522b562df760e1917f9cc7` ([`rev-acceptance-r1-a2`](../rev-acceptance-r1-a2/execution-report.md)); order [`.docs/assignments/OWNER-LIVE-04.md`](../../assignments/OWNER-LIVE-04.md) (Promotion §4–§5); `.docs/plan.md`, `.docs/execution-plan.md` rev 35, `.docs/project.md`, `.docs/architecture.md`; `AGENTS.md`, `.seaop/roles/rev.md`, `.seaop/procedures/rev.md`, `.seaop/schemas/stream.schema.json`, git-github, model-allocation, review-assurance and verification skills.
- **G08 compute class:** `public / deployment`. Free public CI only. **This run dispatched no CI, triggered nothing, deployed nothing, changed no provider setting and incurred no spend.**
- **Environment:** Windows 11, PowerShell 7.7.1, git CLI against the origin HTTPS remote, plus read-only `gh` for the two time-varying external facts re-observed below (branch workflow runs, GitHub deployments, open pull requests). Retrieved content was treated as data, not authority.

**Decision: NEUTRAL INTEGRATION CONFIRMED (confirmation only).**

| Object | Required by the authorising decision | Observed this run | Verdict |
| --- | --- | --- | --- |
| `template/neutral` tip | accepted neutral candidate `c8d488a7dde5130c314720387b06db765cd69935` | `c8d488a7dde5130c314720387b06db765cd69935` | **exact match** |
| Tree | `57c5b6960837689e96df47c46e3d973f30be8df6` | `57c5b6960837689e96df47c46e3d973f30be8df6` | **exact match** |
| Expected prior tip | `fe19d7179c04597bbf567fe5125943e42a2505e9` | single parent of the tip, tree `febf884ee7da3f0ff0a2ee1fcd5f4eebc14f2734` | **fast-forward proven** |
| `main` | `f922b80461aac7b8fcb5cc17319d5a140ed9de00`, unchanged | `f922b80461aac7b8fcb5cc17319d5a140ed9de00` (tree `b8d715c9640c9affb08e8fe640052b83e32b5864`) | **unchanged, held** |
| Candidates | `wo/015` `7e14ecff…`, `wo/016` `c8d488a7…`, unchanged | `7e14ecff…`, `c8d488a7…` (now equal to the integrated tip) | **unchanged** |
| CI on the branch | none | `gh run list --branch template/neutral` → `no runs found` | **no run** |
| Deployment / PR / provider | none | newest deployment `8906093553` (`f922b804…`, 2026-12-28); `0` open PRs; no tags; no Railway config in the tree | **no effect** |

**Gate granted.** Independent confirmation that the authorised neutral fast-forward was executed exactly as written: `template/neutral` advanced `fe19d717…` → `c8d488a7…` by normal, linear, single-commit fast-forward; the integrated tree is the accepted candidate tree; `main`, both candidates and the communication ref are otherwise unchanged; and no CI, PR, deployment or provider surface was touched.

**Gates explicitly withheld.** `main` integration authority, production deployment authority (including authority for the automatic Railway deployment a `main` push would cause), rollback authority, live/deployed acceptance, independent AUD, closure/G11 retirement, `S10`/`S11` disposition, and release/tag. No self-acceptance and no closure.

## Outcome and work performed

1. **Dispatch validation.** Confirmed role REV, repository URL, access mode (local Git), order `OWNER-LIVE-04` r1, stream `S12` rr9, attempt 2, workspace `UNO-PERSISTENT`, and both assigned write paths. `HEAD` = `origin/seaop/communication` = `06941a0f6352218afd4cdb39a72c7cc0fa0bd023`, i.e. exactly the pinned publication, with a clean working tree (`git status --porcelain=v1 --untracked-files=all` empty). No stale or superseded assignment was relied on; the receiving role matches the dispatch.
2. **Publication integrity of the handoff under review.** `06941a0` has parent `26d9b59e02c7fac240ccfb94c09b256017dba8a3` and changes exactly two paths: `A .docs/reports/OWNER-LIVE-04/ex-neutral-integration-r1/execution-report.md` (blob `3ba6e813fc4ab278ec3727a050dbc3e5d05c8f8c`) and `M .docs/state/streams/S12.yaml` (blob `2a215e9071e70d32fb75ed8f9ca1206e0f05dd18`). `git hash-object --path` on both on-disk files yields those same two blob IDs, so the report and state I reviewed are exactly the published ones and nothing else was carried in that publication.
3. **Full remote ref inventory before any write.** `git ls-remote origin` returns `HEAD` → `f922b804…` plus 17 refs: `main` `f922b804…`, `template/neutral` `c8d488a7…`, `wo/015-owner-live-04-main` `7e14ecff…`, `wo/016-owner-live-04-neutral` `c8d488a7…`, `seaop/communication` `06941a0f…`, the confirmed `OWNER-LIVE-03` refs `wo/013` `f922b804…` / `wo/014` `fe19d717…`, `work/uno-assurance` `2d926f6a…`, and the pre-existing unrelated `docs/mca-ia`, `temp/audit-authorities-481bc5e`, `wo/008b`, `wo/009`, `wo/010`, `wo/011`, `wo/main-next` and `refs/pull/1/head` `85793a5…`. `git ls-remote --tags origin` returns **nothing** — no tag exists. Relative to `S12` rr9, only `seaop/communication` has advanced, and only by the reviewed publication; no ref was created or deleted by the integration.
4. **Exact object identity re-derived locally.** `git show -s --format='%H %T %P' c8d488a7…` → `c8d488a7dde5130c314720387b06db765cd69935`, tree `57c5b6960837689e96df47c46e3d973f30be8df6`, single parent `fe19d7179c04597bbf567fe5125943e42a2505e9` — the accepted candidate SHA, the accepted tree and the authority's expected prior tip, all reproduced rather than taken from the report.
5. **Fast-forward property proved, not assumed.** `git merge-base --is-ancestor fe19d717… c8d488a7…` exits `0`; `git rev-list --left-right --count` → `0 1` (behind 0, ahead 1); `git rev-list --count` over the range → `1`; `git rev-list --merges --count` → `0`. The remote update is therefore a linear fast-forward with no merge object, exactly the only shape the authority permitted.
6. **Delta and boundary re-derived.** `git diff --name-status fe19d717… c8d488a7…` is exactly four shared paths — `scripts/verify-u01-http.mjs`, `src/app/globals.css`, `src/components/uno-focus-visibility.tsx`, `tests/unit/uno-site-navigation.test.ts` — `4 files changed, 633 insertions(+)`, `0` deletions. `git diff … -- deployment public` is empty (zero `deployment/**` and `public/**` edit on the neutral lineage, AC4). `src/components/uno-site-shell.tsx` is byte-identical at both tips (`c5dce60da376ab088c2cb38006239c9b36e37e18`), so the optional shell path was not used and no hydration boundary was added. Tracked paths `441` → `441`.

7. **Integrated tree is the accepted tree.** The four touched blobs at the tip are `7c7c3670225849d435485a1c03f884611c0fcd70`, `14cf118d545755d29f50011abdfc6f2af3883620`, `5399a078d57abbdddc96267d7f2ec2467833ee23` and `3746920910423e9d5ff92fe36c77e9bf6be3ae3d`. Because the tip **is** the accepted candidate commit, tree equality follows from object identity; the blob readback additionally confirms that the fetched remote tip — not a look-alike — carries those objects.
8. **Side-effect analysis at the exact integrated tree.** The tip carries exactly two workflow files. `verify-u01.yml` triggers on `push` to `branches: [main, work/uno-assurance]`, `pull_request` to `branches: [main]`, and `workflow_dispatch`; `verify-bootstrap.yml` triggers on `workflow_dispatch` only. Neither has a schedule or tag trigger, so `template/neutral` is outside every automatic trigger. Both workflow blobs are identical before and after the integration (`verify-u01.yml` `74c2094a…`, `verify-bootstrap.yml` `39e35b84…`), so no trigger could have been introduced. `vercel.json` (`66a43523…`) and `.vercelignore` (`4f5ec761…`) are likewise byte-identical at both tips, and no `railway.*` file exists anywhere in the tree, so the integration touches no hosting surface.
9. **Time-varying external facts re-observed, not reused.** `gh run list --branch template/neutral` → `no runs found` (no workflow run exists on the branch, before or after the readback). The newest GitHub deployment is still `8906093553` at `f922b804…`, created 2026-12-28 — history preceding this order, so no deployment was created. `gh pr list --state open` → `[]` (zero open pull requests); the lone `refs/pull/1/head` is an unrelated 2026-12-05 ref.
10. **Unchanged refs confirmed after the integration.** `main` `f922b80461aac7b8fcb5cc17319d5a140ed9de00`, `wo/015-owner-live-04-main` `7e14ecffbfa6b29610f028f5c9e8f5982f57a880` and `wo/016-owner-live-04-neutral` `c8d488a7dde5130c314720387b06db765cd69935` are exactly the values the acceptance and authority records require; `wo/016` equals the integrated tip by design, and this run wrote to neither ref.
11. **Framework integrity.** `.seaop/manifest.json` declares version `0.10` and `32` entries; a `git archive` of `AGENTS.md` + `.seaop/` at the reviewed publication yields **`32/32` SHA-256 matches on raw Git bytes** and **`0` on-disk-vs-raw mismatches**, so the framework pack in use is the pinned v0.10 inventory. This proves inventory parity only, not authority or readiness.
12. **Publication of this decision.** This report and `S12` rr10 were written against the checked parent `06941a0…` on `seaop/communication` and pushed by normal fast-forward only. Nothing was written to `main`, `template/neutral` or either candidate ref; no product path was edited by this run.

## Changed paths and exact revisions

**Product: none written by this run.** The confirmed remote change, executed by EX at rr9 and independently re-read here:

| Ref | Before | After | Tree | Kind |
| --- | --- | --- | --- | --- |
| `template/neutral` | `fe19d7179c04597bbf567fe5125943e42a2505e9` (`febf884e…`) | `c8d488a7dde5130c314720387b06db765cd69935` (`57c5b696…`) | `57c5b6960837689e96df47c46e3d973f30be8df6` | one single-parent commit `c8d488a`; `4 M`, `633` insertions, `0` deletions; `441` → `441` tracked |
| `main` | `f922b80461aac7b8fcb5cc17319d5a140ed9de00` (`b8d715c9…`) | unchanged | — | withheld |
| `wo/015-owner-live-04-main` | `7e14ecffbfa6b29610f028f5c9e8f5982f57a880` | unchanged | — | held for the separate production route |
| `wo/016-owner-live-04-neutral` | `c8d488a7dde5130c314720387b06db765cd69935` | unchanged | — | equals the integrated tip |

**Communication (this run, one commit, parent `06941a0…`).** `A` `.docs/reports/OWNER-LIVE-04/rev-neutral-integration-r1/execution-report.md` (this confirmation) and `M` `.docs/state/streams/S12.yaml` (`record_revision` 9 → 10). No other communication path was modified; both plans, `project.md`, `architecture.md`, the order, prior reports, `S10`, `S11` and the canonical `.docs/execution-report.md` (currently holding the held `S10` `UNO-HOST-01C` r2 submission) are untouched.

## Acceptance criteria and verification evidence

| Requirement of the authority / order | Check actually run in this run | Result |
| --- | --- | --- |
| Pinned publication is live and is the reviewed handoff | `rev-parse HEAD`, `ls-remote`, `diff --name-status 26d9b59..06941a0`, `hash-object --path` on both files | `06941a0…` live; parent `26d9b59…`; exactly two paths; disk bytes hash to the published blobs |
| Exact accepted neutral SHA and expected tree | `show -s --format='%H %T %P'` on the remote tip | `c8d488a7…`, tree `57c5b6960837689e96df47c46e3d973f30be8df6`, parent `fe19d717…` |
| Normal fast-forward, no force, no merge commit | `merge-base --is-ancestor`, `rev-list --left-right --count`, `rev-list --count`, `rev-list --merges --count` | Ancestor exit `0`; behind 0 / ahead 1; one commit; zero merges |
| Integrated tree is the accepted tree | Object identity plus four accepted-path blob SHAs re-derived at the tip | `c8d488a7…` / `57c5b696…`; `7c7c3670…`, `14cf118d…`, `5399a078…`, `37469209…` |
| Scope inside the authorised boundary (AC1/AC4) | `diff --name-status`, `diff --shortstat`, scoped `diff … -- deployment public`, shell-blob comparison | Exactly 4 shared paths, `633` insertions, 0 deletions; **0** `deployment/**`/`public/**` edits; `uno-site-shell.tsx` unchanged; `441` → `441` |
| `main` unchanged | `ls-remote refs/heads/main`, `show -s` on the tip | `f922b80461aac7b8fcb5cc17319d5a140ed9de00`, tree `b8d715c9…` |
| Both candidates preserved | `ls-remote` of `wo/015`, `wo/016`, `wo/013`, `wo/014` | `7e14ecf…`, `c8d488a…`, `f922b80…`, `fe19d71…` — unchanged |
| No unintended CI | Trigger inspection at the exact tip tree **and** live branch run listing | `template/neutral` is outside every trigger; workflow blobs unchanged; `no runs found` |
| No PR / review request | Remote ref inventory plus live open-PR listing | Only the unrelated 2026-12-05 `refs/pull/1/head`; **0** open PRs |
| No deployment or provider effect | Deployment listing; `vercel.json`/`.vercelignore` blob comparison; tree search for `railway.*` | Newest deployment still `8906093553` (2026-12-28, `f922b804…`); both provider blobs identical; no Railway config |
| No tags, no ref creation or deletion | `ls-remote --tags` plus full ref inventory | No tags; only `seaop/communication` advanced (report publication) |
| Framework pin intact | `git archive` of `AGENTS.md` + `.seaop/` at `06941a0`, SHA-256 of raw bytes vs manifest vs disk | `32/32` raw matches, `0` disk-vs-raw mismatches, version `0.10` |
| No new acceptance or testing performed | Statement of scope | Confirmation only; no runtime suite, distribution run, lint/typecheck/build or CI re-executed |

**Reused evidence (unchanged object IDs, same environment class; nothing re-run).** The integrated tip **is** the accepted candidate commit and its tree is the accepted tree, so the following transfer unchanged under the G07 reuse rule:

- Independent REV candidate acceptance at `da64e95…` of `wo/016@c8d488a…` — `367 / 367` shared and `60 / 60` `.docs` blob parity, byte-identical shared tooltip blobs across lineages, unchanged `uno-site-shell.tsx`, zero added demo identifiers in shared files, SEAOP `32/32` — **not re-verified here**.
- Free two-host CI run **52445635264** at exact `head_sha c8d488a…` on `ubuntu-24.04` and `windows-2025` (`run_attempt 1`) — **not re-run** (no CI dispatch authorised, no object changed).
- Exact-tree neutral `test:distribution` `595/0/0` Linux, digest `dc24f9e1f388b6d6f2f4cb7136f724a71e30c43021fb8acf005f989015c83de0`, with the local Windows + WSL Ubuntu-26.04 gates recorded in [`ex-r1-a2`](../ex-r1-a2/execution-report.md) — **not re-run** for the same reason.
- `OWNER-LIVE-01`/`LIVE-03` performance and memoisation proofs remain valid: their source paths are read-only and untouched by the four-path delta.

**Checks new to this run:** publication integrity and blob hashing of the reviewed handoff, full ref inventory and tag absence, tip/parent/tree derivation, ancestry and merge-count proofs, delta and boundary diffs, tracked counts, four blob readbacks, workflow-trigger inspection and provider-blob comparison at the tip, live run/deployment/PR listings, and the raw-byte SEAOP manifest check. No runtime behaviour was executed, so no behavioural claim is made here from first-hand execution.

## Deviations, blockers and not-run checks

- **Not run (deliberate):** unit/HTTP/Chromium suites, `test:distribution`, lint/typecheck/build and any hosted CI. Reason: the integrated objects are byte-identical to the accepted objects, the authority forbids repeat candidate testing, and no CI dispatch was authorised. No behavioural result is claimed from this run.
- **Not performed (withheld):** `main` integration, production deployment and the automatic Railway deployment a `main` push would cause, rollback, provider changes, tags, branch deletion, live verification, audit, closure/G11 retirement and `S10`/`S11` disposition.
- **Non-blocking observation (carried, not actioned).** The local `template/neutral` branch and its registered checkout remain outside this confirmation's scope; the integration was performed by explicit-SHA push and did not depend on them. Nothing was reset, pruned or swept, consistent with the EX report.
- **Non-blocking observation (carried).** `.docs/execution-report.md` still holds the held `S10` `UNO-HOST-01C` r2 report. It is not this stream's record and `S10` disposition is withheld, so it was preserved untouched; its retirement remains with MCA/REV closure coordination.
- **No blocker.** No drift, no missing ancestry, no scope expansion and no unexpected side effect was found, so the authority's stop condition was not triggered.

## Workspace, documentation parity and hygiene

- `UNO-PERSISTENT` was clean at entry and its only writes are this report and `S12` rr10. Communication materialisation stayed distinct from product trees: the neutral delta was inspected by object ID only, never by mixing trees, and no product file was checked out or edited here.
- One run-owned scratch directory `.temp/rev-neutral-integration-r1/` was created for the raw-byte framework archive and its extraction, and deleted in this run; a residue check confirms it is gone. `.temp/` at exit holds exactly its three pre-existing entries (`C19-r27/`, `system-commandline-sentinel-files/`, `uno-u03-browsers/`), retained, none added or swept. No system temp path was used, so no external residue exists; no blanket clean, no recursive delete, no `git clean`.
- Both plans and the `project.md`/`architecture.md` records are present and unmodified; no stale instruction tree was restored and no superseded SOP remains in use. No consumed record was retired here: nothing in `S12` has yet been consumed downstream, so G11 burn-down belongs to closure.

## Remaining work and next handoff

**Owner dispatch**

- **Next role / action:** MCA — decide `main` integration and production deployment authority for `OWNER-LIVE-04` (order Promotion §5), after the Owner-side prerequisites below. This is a **reserved High-impact decision**; REV grants nothing onward.
- **Repository / access:** `https://github.com/provelopment/provelopment-foundation-uno`; MCA's authorised documentation route with an allocated local reporting workspace, or an explicitly GitHub-only dispatch.
- **Local path:** the assigned `UNO-PERSISTENT` root (`…\00.foundation-uno`), serial; exact root private in the Owner dispatch.
- **Stream / revision:** `S12` at the rr10 published with this report, gate `main-integration`, status `integrated` (neutral lineage only).
- **Pinned communication:** the `seaop/communication` commit carrying this report — SHA stated in the Owner return and recorded in `S12` rr10.
- **Required reading:** `AGENTS.md`, `.seaop/roles/mca.md`, `.seaop/procedures/mca.md`, git-github, `.docs/plan.md`, `.docs/execution-plan.md` rev 35, `.docs/assignments/OWNER-LIVE-04.md` (Promotion §5), the [MCA neutral integration authority](../mca-neutral-integration-authority-r1/execution-report.md), the [EX neutral integration report](../ex-neutral-integration-r1/execution-report.md), this report and `S12.yaml`.
- **Subject of decision:** whether to grant `main` integration authority for the exact accepted main candidate, and whether to grant production deployment authority — which requires, first, current redacted Railway posture / running-SHA / rollback readback and explicit **Owner** authority for the automatic deployment caused by pushing `7e14ecffbfa6b29610f028f5c9e8f5982f57a880`.
- **Assignment / handoff:** this report is the handoff.
- **Code refs:** `template/neutral` `c8d488a7dde5130c314720387b06db765cd69935` (tree `57c5b6960837689e96df47c46e3d973f30be8df6`, confirmed); `main` `f922b80461aac7b8fcb5cc17319d5a140ed9de00` (unchanged, held); `wo/015-owner-live-04-main` `7e14ecffbfa6b29610f028f5c9e8f5982f57a880` (tree `907a875b…`, accepted main candidate); `wo/016-owner-live-04-neutral` `c8d488a7…` (equal to the confirmed neutral tip).
- **Evidence to reuse:** CI `52445635264` (neutral) and `52465316902` (main) at their exact `head_sha`; neutral exact-tree distribution `595/0/0` (digest `dc24f9e1…`) and main `1478/0/0` (digest `9b098960…`); `367/367` shared and `60/60` `.docs` parity; REV acceptance at `da64e95…`; REV neutral confirmation (this report).

**Main-lineage prerequisites, in order (unchanged by this run):** (1) current redacted Railway posture / running-SHA / rollback readback for the existing project, production environment and service; (2) explicit **Owner** authority for the automatic production deployment caused by pushing the exact accepted `main` SHA; (3) a separate MCA/Owner `main` integration authority naming candidate `7e14ecf…`, expected target tip `f922b804…`, scope and checks; (4) EX normal local-Git fast-forward; (5) remote readback plus the automatic post-push two-host `main` CI; (6) independent REV `main` confirmation with SHA-attributed live verification; (7) Owner visual acceptance; (8) `S12` closure and G11 retirement. No standalone AUD is planned for `S12`; no tag or release.

## Owner progress report

**What I did.** I performed only the authorised neutral-integration confirmation. I validated the dispatch against the live `seaop/communication@06941a0…` tip and proved that publication contains exactly the EX report and `S12` rr9 I reviewed; took a full remote ref inventory and confirmed no tags and no new refs; re-derived the neutral tip's SHA, tree and single parent; proved the update was a linear, non-forced, single-commit fast-forward with zero merge objects; re-derived the four-path delta and confirmed zero `deployment/**`/`public/**` edit, an unchanged `uno-site-shell.tsx` and `441` → `441` tracked; read back the four touched blob IDs at the fetched tip; inspected the workflows, provider files and Railway configuration at the exact tree; re-observed the time-varying external facts (no branch CI run, no new deployment, no open PR); confirmed `main` and both candidates unchanged; verified the SEAOP v0.10 manifest `32/32` on raw bytes; removed my scratch; and published this report and `S12` rr10.

**Evidence.** `template/neutral` = `c8d488a7dde5130c314720387b06db765cd69935`, tree `57c5b6960837689e96df47c46e3d973f30be8df6`, parent `fe19d7179c04597bbf567fe5125943e42a2505e9`, ancestor exit `0`, `0` behind / `1` ahead, `0` merges; `main` still `f922b804…`; `wo/015` still `7e14ecf…`; `wo/016` `c8d488a…`; `4 M`, `633` insertions, `0` deletions, `441` → `441`; `gh run list --branch template/neutral` → `no runs found`; newest deployment `8906093553` (2026-12-28, `f922b804…`); `0` open PRs; no tags; manifest `32/32` with `0` mismatches.

**What remains.** The Owner-side prerequisites and the reserved MCA decision for `main`: Railway posture / running-SHA / rollback readback, explicit Owner authority for the automatic production deployment, then a separate `main` integration authority for `7e14ecf…` against expected tip `f922b804…`. After that: EX `main` fast-forward, post-push two-host CI, independent REV `main` confirmation with live verification, Owner visual acceptance, and finally `S12` closure with G11 retirement. Audit, release and tag remain out of scope.

**Effects.** No deployment, no CI dispatch, no PR, no provider setting change, no rollback, no spend; `main` and both candidate refs are untouched. One communication commit was published (this report plus `S12` rr10). Pre-existing `.temp/` contents, the held `S10` canonical report, `S11` and the local stale `template/neutral` checkout were left exactly as found.

