# REV execution report — UNO-M05-03-CORR-REV2 r1: independent evidence review of the WO-STD-008a attempt-3 correction

## Run identity

- **Role / assignment / stream / attempt:** REV / `.docs/assignments/UNO-M05-03-CORR-REV2.md` r1 (focused independent evidence review; subject `UNO-M05-03` r4, attempt 3) / stream S05 / attempt 3.
- **Mode / workspace / report slot:** local-only review. Workspace alias `UNO-PERSISTENT` (exact root only in the private Owner dispatch). Report slot `.docs/execution-report.md`; this report replaces the EX attempt-3 report, which remains reachable at `6fa0b681b38ba302844bbd2f6cdd58226983c9e2:.docs/execution-report.md`.
- **Authority:** Owner dispatch `UNO-M05-03-CORR-REV2` r1; EX handoff `.docs/handoffs/HO-UNO-EX-REV-M05-03-CORR2.md`; subject order `.docs/assignments/UNO-M05-03.md` r4; MCA decision `5e9e0ceb35c017fba6f7ac75c7e3ede59a2b53b0:.docs/execution-report.md`; REV rework determination `b9916fed95c5f1960b972a0dbfbda8583b19c9f6:.docs/execution-report.md`; readiness `b90fd934a3d9789c437943580b511609750a8a1d:.docs/execution-report.md`; fresh corrective authority `e4d4c498928ad6dee81194e267f31543937dcc4c:.docs/execution-report.md`; `AGENTS.md`, the REV role and procedure, the git-github, model-allocation, review-assurance and verification skills, and both plans (revision 6, eleven steps). Scope: acceptance of evidence on the lineage only — no product or technical write, technical push, waiver, integration, release or deployment.
- **Model route (client-supplied, not independently observable):** the Owner's dispatch reached this session through the client. The shell cannot observe the serving model or its family: only the agent-client flag is set, no `OLLAMA_*` variable exists and `ollama list` returns no models. The independent family preferred by the assignment (`glm-5.4:cloud`) could not be confirmed from this environment. Recorded as supplied by the Owner's client configuration; no provider switch, fallback, spend or retroactive qualification is claimed.
- **Environment:** Windows; PowerShell 7.7.1; Git 2.56.0.windows.3 (paging disabled before the first Git command); Node v26.13.1; pnpm 11.6.0; Next 16.4.6; Playwright 1.65.1 (Chromium headless); loopback only.
- **Pins verified at entry (observed):** `seaop/communication` `6fa0b681b38ba302844bbd2f6cdd58226983c9e2` (local equals remote; clean tree; parents `5e9e0ce…` and `b9916fe…`); `wo/008b-demo-header-verification` `baa2a351d49865ebcfa6b6b1e2c9649048b10273` (parent `9df8cb9…`; the product commit `453383e…` is an ancestor); `main` `0f615e32…` and `template/neutral` `bc09fd08…` unchanged; the seven expected remote heads, no tags, and the single historical pull-request ref `refs/pull/1/head`.

### Entry checks (confirmed before any write)

- **EX exit and state.** S05 was at `record_revision` 14, `status: submitted-for-review`, `actor: REV`, `candidate_sha: baa2a35…`, `attempt: 3`, matching the dispatch; the tracked tree was clean; `.temp/` was empty; no listener remained on the port the EX used (3459).
- **Reviewer independence.** The receiving role matches the assignment; this is a fresh session that authored none of the reviewed work.
- **Framework manifest.** `.seaop/manifest.json` version `0.9-pilot`: 32 of 32 files match on raw Git bytes and 32 of 32 on disk bytes; the case-sensitive inventory is exact (the 31 listed `.seaop` files, `manifest.json` itself and `AGENTS.md`; nothing extra or missing).
- **Publication side effects (read from committed configuration).** Both workflows trigger on push only for `main` and `work/uno-assurance`, so a communication-branch commit starts no workflow; no local Git hook is configured.

## Outcome and work performed

**Determination: ACCEPTED — evidence only.** Candidate `baa2a351d49865ebcfa6b6b1e2c9649048b10273` is one evidence-only commit on the unchanged product `453383e046b54b494b03007d8fd7ad03930b97a1`. It resolves both findings of the independent corrective review `b9916fe…`: F1 (C3 / A5) and F2 (A10). UNO-M05-03 is therefore accepted on the lineage ref: the Phase A checkpoint `42b5dcf…` and the WO-STD-008a product `453383e…` stand as previously verified, and the corrected evidence now supports every condition. No previously verified product outcome is reopened: the product is byte-identical to the commit on which the fifteen gates and R1–R5 were independently re-run (`b9916fe…`), so those results stand and were not repeated.

| Item | Result | What this run observed |
| --- | --- | --- |
| Candidate scope | Verified | Parent `9df8cb9…`; one commit; the only changed path is `.docs/03-execution/reports/EXEC-008a-r0.md` (+101/−67), equal to the committed diff. |
| Product unchanged | Verified | `git diff --stat 453383e… baa2a35… -- . ':!.docs'` is empty; the full name-status between the two commits lists only the report; `public/brand` shows no change. |
| F2 — digest index | Resolved | 54 rows; no doubled name; the 23 rows marked `§13.1 embed` equal the embedded bytes and digests; the 16 rows marked `§6 embed` equal the §6 embedded digests; all 18 `digest-identical` relations hold. |
| F2 — embedded captures | Resolved | 49 captures are embedded (23 in §13.1, 26 in §6) and each decodes to its listed byte count; the two replaced rows carry their new byte counts and digests. |
| F1 — rows and closing paragraph | Resolved | The two §12.5 rows and the closing paragraph now record the replaced-label state, and every value in them was reproduced by this run (table below). |
| F1 — replaced captures | Resolved | The two captures (6688 and 9038 bytes; digests `8e36ff39f5627754…` and `3d1bd4da176414bd…`) visibly show the long replacement labels wrapping inside the open panel, on two lines and on six lines. |
| Retention | Verified | The 26 attempt-1 captures embedded in §6 are byte-identical at `56ae229…`, `9df8cb9…` and `baa2a35…`; the 21 unchanged §13.1 captures and the 52 unchanged index rows keep their bytes and digests. The two replaced-away attempt-2 captures remain reachable at `9df8cb9…` (3215 bytes, `ebd6b0c0ddf96606…`; 5518 bytes, `8746b42351108e64…`) and visibly show the original single-line labels. |
| Marked corrections | Verified | §0.4 added; marked notes in §12.5 (two), §13.1 and §13.2; the header rows are updated. |

**F1 — targeted re-verification (observed by this run).** An isolated snapshot of `453383e046b54b494b03007d8fd7ad03930b97a1` was extracted with `git archive` and verified file by file against the commit's blob identifiers (619 of 619) before use. Dependencies were installed cache-only (`pnpm install --offline --frozen-lockfile`, exit 0); the product was built (`pnpm build`, exit 0) and served on loopback only. Each case used a fresh browser context (height 850, device scale factor 0.5) with the product's own `uno-nav=sidebar` cookie. 200 % text was applied after load with `html { font-size: 200% !important }`; the rail disclosure was opened; then the rendered labels and accessible names were replaced with the same strings and the same counts the EX recorded (12 link names, 6 panel labels, 6 list labels, 4 context labels, 1 current value, 31 options, 3 submit names).

| Case (product `453383e…`, panel open) | Visible links | Link height | Label clipped | Panel width | Document `scrollWidth` / `clientWidth` / viewport | Strip width | Context select width |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 320 px, 100 % text | 6 | 56.16 px (two lines) | no | 272 px | 320 / 320 / 320 | 48 px | 206.41 px |
| 360 px, 200 % text | 6 | 311.94 px (six lines) | no | 306 px | 360 / 360 / 360 | 54 px | 197.22 px |
| 320 px, 200 % text (additional) | 6 | 362.09 px | no | 272 px | 320 / 320 / 320 | 48 px | 166.41 px |
| 360 px, 100 % text (additional) | 6 | 56.16 px | no | 312 px | 360 / 360 / 360 | 48 px | 224 px |

Every recorded value of the two replaced rows equals this run's measurement: 56.16 px, 311.94 px, 272 px, 306 px, 320/320, 360/360, 206.4 px and 197.2 px. The long label was present on all six visible links and on their accessible names in every case. Each navigation returned HTTP 200 with zero console errors and zero non-loopback requests. The 360 px / 200 % height equals the value the previous review measured independently (311.9 px). The two additional rows are recorded for UNO-M05-04 only; the 320 px / 200 % height equals the previous review's 362.1 px.

**Observations — none blocks acceptance and none requires a change in this attempt:**

- **O1 (extends the previous F3): the position of the rail strip's reachable region at 200 % text depends on how the panel is opened.** The attempt-3 values (`.uno-rail__inner` at left 0 px; the 88 px summary spanning 4–92 px; no box outside the viewport) reproduce when the disclosure is opened before the 200 % text is applied or is opened without a pointer click. When the 200 % text is applied first and the summary is opened by a real pointer click, bringing the focused summary into view scrolls the strip's own scroll container by 4 px (`scrollLeft` 4): the whole reachable region is displaced 4 px toward the inline-start edge — the inner box spans −4 to 49 px and the summary 0 to 88 px — so one internal strip box lies 4 px outside the viewport edge. That is the state the superseded attempt-2 row and §12.2 describe. In both states the document width equals the viewport and nothing is clipped or hidden. This is inherited product geometry (the attempt changed no product file) and is left for Owner visual judgment and UNO-M05-04.
- **O2:** the report's header row `Assignment` still names order revision 2, under which attempt 1 ran; attempts 2 and 3 ran under revisions 3 and 4 (revision 4 is cited in §0.4). The wording predates attempt 3.
- **O3:** §0.4 calls 31 index rows "non-embedded"; 16 of them are §6 embeds of byte-identical attempt-1 captures. The location column itself is correct.
- **O4:** the earlier F3 observations stand unchanged: truncated option text in the shrunken native selects at 320 px with 200 % text, and a summary target wider than its strip.

## Changed paths and exact revisions

- **Communication `seaop/communication`:** one commit whose parent is `6fa0b681b38ba302844bbd2f6cdd58226983c9e2` (expected head verified immediately before the write), changing exactly `.docs/execution-report.md` (this report), `.docs/state/streams/S05.yaml` (`record_revision` 14 → 15; previous value checked) and the new `.docs/handoffs/HO-UNO-REV-MCA-M05-03-CORR2.md`. No other path is touched and no record is retired by this publication: the assignment authorises the report, the state and the handoff only, so the consumed records stay in place for closure under G11. The publication SHA is read back and reported in the Owner return, not written here.
- **Technical lineage and product: none.** `wo/008b-demo-header-verification` stays at `baa2a35…`; `main` at `0f615e32…`; `template/neutral` at `bc09fd08…`. No branch, tag, worktree, stash, technical push or remote write was created.
- **Remote effects (read-only):** seven heads and no tags, unchanged since the pinned publication; one historical pull-request ref and no other; a communication-branch push starts no workflow, release or deployment.

## Acceptance criteria and verification evidence

| Criterion | REV determination | Evidence |
| --- | --- | --- |
| Candidate ancestry and single-path evidence-only scope | Met | Parent, commit count and name-status checked on the exact commit |
| Product unchanged at `453383e…` | Met | Empty diff outside `.docs`; `public/brand` unchanged |
| C3 / A5 — long-label exercise of the mobile overlay evidenced | **Met on the record** | Rows, paragraph and captures re-verified by this run's browser measurement |
| A10 — evidence and digest index accurate | **Met** | F2 machine checks; F1 reproduction; marked form |
| R1–R5 and C1, C2, C4 | Met — unchanged | Product byte-identical to the independently verified commit; prior determination `b9916fe…` |
| R6 / C4 — LF, checkout restored, containment | Met | Zero carriage returns in the candidate report and in the EX-published files; clean tree; empty scratch at entry |
| R7 / C5 — model entry | Met (recorded; supplied) | The EX recorded a client-supplied route before its first write |
| A9 — fifteen gates | Met — standing | Exit 0 on `453383e…` in the independent re-run at `b9916fe…`; not repeated for a documentation-only delta |
| A1–A4, A6–A8, A11, A12 | Held | Unaffected by the single-path delta; the EX claims no acceptance, integration or release |

Observed by this run: scope, product identity, every index and embed check, retention, line endings, the manifest, the browser measurements and the capture inspection. Supplied: the fifteen-gate results and the browser cases not repeated here. Not run: listed below.

## Deviations, blockers and not-run checks

- **Not run:** the fifteen gates (the product is unchanged); the browser cases other than the four long-label mobile-overlay cases; the five other long-label captures (inspected by the previous review); the baseline and legacy renders; the Windows and Linux both-candidate proof (UNO-M05-04); any integration, release, deployment, tag, branch deletion or CI dispatch.
- **Tooling note:** this run's first parse of the §13.2 index returned no rows because the parser treated the section heading as the section end; the parser was corrected and the checks were re-run before any conclusion. No report defect was involved.
- **Blockers:** none.

## Workspace, documentation parity and hygiene

- **Checkout:** `seaop/communication` at `6fa0b68…` with a clean tracked tree before this commit; the technical lineage is not checked out and the review snapshot existed only in scratch.
- **Scratch:** everything ran under one run directory inside the project `.temp/` — the verified snapshot with its install and build output, the probe scripts and their results, decoded captures, screenshots, logs and the redirected temporary directory. It is removed before this commit and `.temp/` is then empty. Node's own module compile cache, written under the redirected temporary directory, re-created part of the run directory after the first removal because the redirection outlived that removal in one shell; the run directory was therefore removed a second time and `.temp/` was verified empty immediately before this commit. Both probe servers started by this run are stopped and no listener remains. Loopback only, with no provider, deployment or CI call.
- **System temporary folder:** no file named for this project or run exists there. At entry the folder held application log files and zero-byte temporary files of the host; the zero-byte files had disappeared on a later check, which fits files the host creates and removes itself. Their ownership could not be established, so none was removed. Its Node compile cache was last written the day before this run. The one accidental file the EX reported is known to the Owner by its private path and could not be checked here by name.
- **Ignored artefacts:** `.next/`, `node_modules/`, `next-env.d.ts` and `tsconfig.tsbuildinfo` in the persistent checkout pre-exist and were not touched.

## Remaining work and next handoff

- S05 is at `record_revision` 15, `status: accepted`, `actor: MCA`, `candidate_sha: baa2a351d49865ebcfa6b6b1e2c9649048b10273`, `next_action: mca-closure-decision-on-accepted-wo-std-008a-attempt-3-corrected-evidence`. The handoff is `.docs/handoffs/HO-UNO-REV-MCA-M05-03-CORR2.md`.
- MCA decides the closure of UNO-M05-03, coordinates the G11 retirement of the consumed records with EP and issues the next authority. Integration stays held until UNO-GOV-01 is accepted and integrated and separate integration authority is issued.
- No Owner visual acceptance, integration, release or deployment follows from this report.
