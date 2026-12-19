# Execution report — UNO-M05-03-CORR-REV r1: independent corrective implementation review of WO-STD-008a attempt 2

## Run identity

- **Actor / assignment / stream / attempt:** REV / `UNO-M05-03-CORR-REV` r1 (independent corrective implementation review; subject `UNO-M05-03` r3, attempt 2) / stream S05 / attempt 2.
- **Mode, workspace, report slot:** local-only review. The product tree and the published technical tree are read-only; local Git is used only for this report, the S05 transition and the MCA handoff. Workspace alias `UNO-PERSISTENT` (exact root only in the private Owner dispatch). Canonical report slot `.docs/execution-report.md`; the reviewed EX report stays reachable at `7e17cb5bee461e3342cac3ee95ba95d10794bdfc:.docs/execution-report.md`.
- **Authority:** Owner dispatch for `UNO-M05-03-CORR-REV` r1; receiving assignment `.docs/assignments/UNO-M05-03-CORR-REV.md` r1; subject `.docs/assignments/UNO-M05-03.md` r3 (C1–C5 binding); EX handoff `.docs/handoffs/HO-UNO-EX-REV-M05-03-CORR.md`; readiness `b90fd934a3d9789c437943580b511609750a8a1d:.docs/execution-report.md`; MCA authority `e4d4c498928ad6dee81194e267f31543937dcc4c:.docs/execution-report.md`; blocked attempt-1 review `e9c14ae9834acba18921f5acec710287d32e804f:.docs/execution-report.md`; EX report `7e17cb5bee461e3342cac3ee95ba95d10794bdfc:.docs/execution-report.md`. Review only: no waiver, product write, technical push, integration, release or deployment authority is used.
- **Model route (client-supplied, not independently observable):** the Owner dispatch, received through the client, selected Ollama Cloud `glm-5.4:cloud` as the independent review family. The route cannot be observed from the shell (`ollama list` returned no models; no `OLLAMA_API_KEY` in the environment; only the agent-client flag is set). Recorded as supplied; no provider switch, fallback, spend or retroactive qualification is claimed.
- **Environment:** Windows; PowerShell 7.7.1; Git 2.56.0 (paging disabled before the first Git command); Node v26.13.1; pnpm 11.6.0; Next 16.4.6; Playwright 1.65.1 (Chromium headless); loopback only.
- **Pins verified (observed at entry):** `seaop/communication` `7e17cb5…` (local equals remote; parent `85b8567…`; the readiness and MCA-authority commits are ancestors); `wo/008b-demo-header-verification` `9df8cb9…` (evidence-only commit; parent is the corrected product `453383e…`, parent `8821414…`, parent the corrective base `56ae229…`); F1 `42b5dcf…` and the attempt-1 product `971f797…` are ancestors of the corrected product; `main` `0f615e3…` and `template/neutral` `bc09fd0…` unchanged; exactly the seven expected remote heads and no tags.

### Entry checks (confirmed before any write)

- **EX exit — confirmed.** The submission is the live communication tip; the tracked tree was clean and `.temp/` empty; no Git lock file, stash or worktree in use (the inherited prunable `template/neutral` registration was not touched); no Node listener and no project-pattern (`uno-*`) directory residue in the system temporary folder.
- **Reviewer independence — confirmed.** The receiving role matches the assignment; this is a fresh session that authored none of the reviewed work.
- **Framework manifest — valid.** `.seaop/manifest.json` version `0.9-pilot`: 32 of 32 files match on raw Git bytes and 32 of 32 on disk bytes; the case-sensitive inventory is exact.
- **State matched the dispatch.** S05 at `record_revision` 11, `status: submitted-for-review`, `actor: REV`, `candidate_sha: 9df8cb9…`.

## Outcome and work performed

**Determination: REWORK REQUIRED — narrow and evidence-only.** The corrective product delta `56ae229…453383e` is inside the authorised scope, is correct as read, and is green on this run's independent re-verification. The product shows no defect in the one scenario the evidence mis-records. What is not supported is the published evidence for binding condition C3 / A5 (long labels in the mobile rail overlay): the report states it was exercised, while its own rows and captures show the original labels. This run holds no waiver authority, so the candidate is not accepted on this record. **No product change is required by this review**; the correction is confined to the evidence report.

| ID | Class | Finding | Effect |
| --- | --- | --- | --- |
| F1 | Evidence defect against a binding condition (C3; A5; A10) | The two mobile-overlay rows of the long-label table (§12.5) and their captures (`long-360-sidebar-open-200.jpg`, `long-320-sidebar-open.jpg`) record the original labels, not the replaced long labels. Both captures show the six original labels on single lines, and the recorded link heights (31 px single line; 61–111 px) are reproduced exactly by this run with the original labels (31.1 px; 61.2 and 111.3 px). The counts the rows cite (12 links, 31 options) do match the replaced state this run produced, so the replacement did not reach the visible panel labels. The statements "all wrapped in the 306 px panel" and "All seven cases were exercised; none is not-run" are therefore not supported for the long-label state of the mobile overlay. | Not accepted |
| F2 | Evidence-index inaccuracy (A10) | In the attempt-2 digest index (§13.2) the location column marks 19 of the 23 captures that are new at attempt 2 as "§6 embed (same digest)", although they are embedded in §13.1; every listed name carries a doubled `.jpg.jpg` suffix. The digests and byte counts themselves are correct. | Correct with F1 |
| F3 | Observation, no change requested | At 320 px with 200 % text the shrunken native selects show truncated option text (the full text is in the open list). The rail disclosure summary (88 px at a 32 px root) is wider than its 47–53 px strip and extends beyond the strip box to about x = 92 px while staying inside the viewport. This run measured the strip's left edge at 0 px with the panel open at 320 px and 360 px, not the 4 px before the edge that the evidence describes. The corrective diff touches no rail rule, so this is inherited geometry. | For Owner visual judgment and UNO-M05-04 awareness |
| F4 | Supplied, not reproduced | Capture regeneration parity (25 of 26 byte-identical; `top-360.jpg` 1 byte different), the legacy donor rendering, the skip-link and navigation/Back tables, and the baseline column of the reflow table. | Reliance limit |

**F1 — what was checked (observed on the exact candidate).** This run decoded every embedded capture from the candidate blob and inspected the long-label set: the bar-composition captures and the 1280 px expanded-rail capture visibly carry the long replacement labels; the two "sidebar panel open" captures visibly carry the original labels. This run then exercised the mobile overlay on the built corrected product `453383e…` with the panel labels, their accessible names, the context labels and the options replaced (12 links, 3 context labels, 31 options):

| Case (corrected product, panel open) | Link height with original labels | Link height with long labels | `scrollWidth` / viewport with long labels | Elements crossing the viewport | Label clipped |
| --- | --- | --- | --- | --- | --- |
| 320 px, 100 % text | 31.1 px | 56.2 px | 320 / 320 | 0 | no |
| 320 px, 200 % text | not published by EX | 362.1 px | 320 / 320 | 0 | no |
| 360 px, 100 % text | 31.1 px | 56.2 px | 360 / 360 | 0 | no |
| 360 px, 200 % text | 61.2 px (five links) and 111.3 px (one link) | 311.9 px | 360 / 360 | 0 | no |

The long labels wrap inside the 272 px and 306 px panels (`white-space: normal`, overflow visible, no clipping). The behaviour is correct; only the record of it is wrong.

**Corrective delta (observed in the diff `56ae229…453383e`: three files, +210/−10).**

- **R1 / C1 — met.** `scripts/verify-u06-distribution.mjs` replaces the inline expression with one predicate that requires `action="` at an attribute boundary, keeps the five earlier preference prefixes and adds only the exact `action="/uno-context"` (a closing quote directly after, so no trailing slash or sub-path). The only removed lines are the comment and the inline expression they replace; two `U06_FORMS` and two `U06_RELEASE` assertions are added and no assertion is removed or relaxed. On the served pages of Demo Business 1 and Demo Business 2 this run found only preference form actions (`/uno-context`, `/uno-nav/…`, `/uno-theme/…`, `/uno-layout/…`) and no contact form.
- **R2 — met (reproduced).** `src/app/globals.css` adds shrink rules only (23 lines; no `overflow`, `clip` or mask rule). Measured by this run on the built corrected product: at 320 px and 360 px with 200 % text `scrollWidth` equals the viewport in both bar compositions and in the sidebar composition, closed and with the panel open, with zero elements crossing the viewport edge; the submit targets keep 72 px; the select widths equal the published figures (214.4 px and 251.2 px in the bar compositions; 166.4 px and 197.2 px in the sidebar composition); one primary landmark in every case; zero non-loopback requests.
- **R3 — met (executed).** `scripts/package-release.mjs` renders the notice section from the collected payload. This run executed the candidate's own renderer: with the candidate's file list the notice names the nine marks, the eight Tabler MIT pictograms and the shipped provenance ledger, and matches the text quoted in the evidence; with the `template/neutral` file list it keeps the earlier "No third-party copy, photograph, icon set …" sentence and makes no Tabler claim. The exclusions are unchanged.
- **R4 — met (observed).** The nine `public/brand` files have identical blob identifiers at the base and the corrected product, and their byte counts and SHA-256 digests match the approved table. No dependency, lockfile, workflow, build-configuration or neutral path changed.
- **R5 / C2 — met (observed).** The marked corrections are present in place. Recounted by this run: 18, 31 and 31 `it(` blocks at `42b5dcf…`, `971f797…` and `453383e…`, with no `.each(` table. The cause is accurate: the context form arrived with WO-STD-008 at `4a14e94` (16 December 2026) and the gate script was last changed before that.
- **R6 (private path) and C4 — met.** No validator private-path pattern (Windows user profile or WSL mount) occurs anywhere in the candidate tree or the communication tree; no run-owned project-pattern residue was found in the system temporary folder.
- **R7 / C5 — recorded.** The EX records a client-side confirmation of the route before its first write; supplied.
- **C3 — not met on the record (F1).**

**Verification reproduced by this run on isolated snapshots.** Detached snapshots of the exact commit `453383e…` were created under the run scratch directory, each with a clean tree, a cache-only frozen dependency install and its own production build. All fifteen gates were run there in the order of the subject order, with the temporary directories redirected into the run scratch:

| Gate | Exit | Observed summary |
| --- | --- | --- |
| `pnpm lint` | 0 | no findings |
| `pnpm typecheck` | 0 | clean |
| `pnpm test` | 0 | `Test Files 84 passed (84)`; `Tests 2035 passed (2035)` |
| `pnpm build` | 0 | production build compiled |
| `pnpm test:bootstrap` | 0 | tests 23; `verify-bootstrap: OK` |
| `pnpm test:architecture` | 0 | tests 24 |
| `pnpm test:boundaries` | 0 | 179 files, 524 resolved edges, 0 violations |
| `pnpm test:docs` | 0 | tests 4 |
| `pnpm test:extension` | 0 | 53 passed, 0 failed |
| `pnpm test:providers` | 0 | 113 passed, 0 failed |
| `pnpm test:contact` | 0 | 40 passed, 0 failed |
| `pnpm test:contact:states` | 0 | 97 passed, 0 failed |
| `pnpm test:bundle:privacy` | 0 | tests 16; 18 client files, 0 addresses, 0 secrets — PASS |
| `pnpm test:http` | 0 | 764 passed, 0 failed |
| `pnpm test:distribution` | 0 | 1476 passed, 0 failed, 1 skipped (the platform refuses the link fixture); package digest `9d91c306a534502b47dc1de2ea4173aca8c9b7855241c36503eaab15ab9580e8`, equal to the published digest |

These equal the results the EX published for the same commit. In the distribution run the two new `U06_FORMS` assertions and the two new `U06_RELEASE` artwork assertions pass, and `contact is OFF by default: no contact form is rendered` passes for all six installation labels.

**Deviation reviewed and accepted as compliant.** The EX's first distribution run, on the intermediate commit `8821414…`, failed one newly added notice assertion, was stopped, and the notice wording was corrected by one line in `453383e…`. The intermediate commit was not promoted, the failure is disclosed in the evidence and in the EX report, no assertion was weakened, and all fifteen gates then ran on the final product commit. This is a disclosed correction inside the attempt, not a silent retry.

## Changed paths and exact revisions

- **Communication `seaop/communication`:** one commit whose parent is `7e17cb5…`, changing exactly `.docs/execution-report.md` (this report replaces the consumed EX report, which stays reachable at its commit), `.docs/state/streams/S05.yaml` (`record_revision` 11 → 12, previous value checked) and the new `.docs/handoffs/HO-UNO-REV-MCA-M05-03-CORR.md`. No other path is touched. The publication SHA is read back and reported in the Owner return, not written here.
- **Technical lineage and product: none.** `wo/008b-demo-header-verification` stays at `9df8cb9…`; `main` at `0f615e3…`; `template/neutral` at `bc09fd0…`. No branch, tag, worktree, stash or remote write was created.
- **Remote effects (read-only):** seven heads, no tags, no open pull request, and the latest workflow runs date from 14 December 2026; the workflow push triggers are limited to `main` and `work/uno-assurance`, so the lineage and communication pushes start no workflow.

## Acceptance criteria and verification evidence

| Criterion | REV determination | Evidence |
| --- | --- | --- |
| R1 / C1 narrow whitelist; earlier actions kept; negative and security assertions preserved | Met | Diff read; predicate and refusal set; independent gate run |
| R2 reflow at 320 px and 360 px with 200 % text; no clipping or masking | Met | Reproduced by this run's browser probe |
| R3 accurate notice; full MIT attribution shipped; neutral accuracy; exclusions unchanged | Met | Renderer executed on both payload classes; gate assertions |
| R4 nine artwork bytes; implementation outside the corrective scope preserved | Met | Blob identifiers and digests compared |
| R5 / C2 reporting corrections | Met | Marked corrections read; counts and cause recomputed |
| R6 LF only; checkout restored; containment | Met | All tracked governance files LF at the tip; clean tree; empty scratch at entry |
| R7 / C5 model entry | Met | Recorded by the EX as client-supplied |
| C3 long labels exercised and actual evidence recorded | **Not met on the record (F1)** | Captures inspected; published heights reproduced with the original labels |
| C4 private harness log | Met (removal supplied) | No residue observed by this run; no private path in any tracked file |
| A1–A4, A6–A8, A11, A12 | Met / held | Ancestry and pins; closed scope; digests; captures and indexes verified; no acceptance, integration or release claim by the EX |
| A5 nine-combination proof | Met except the long-label evidence of the mobile overlay (F1) | Not re-run in full; reflow, landmark, header offset and form-action facts re-observed by this run |
| A9 regression and gates | Met on independent re-run | Fifteen gates exit 0 on a clean snapshot of `453383e…` |
| A10 evidence and reporting | Not met (F1, F2) | Evidence record inaccurate for two long-label rows and for the index location column |

## Deviations, blockers and not-run checks

- **Not run:** the nine combinations in full, theme, no-script, keyboard order, anchors, skip link, footer reachability and navigation with Back (each is supplied by the EX; only the reflow, landmark, header-offset and form-action facts were re-observed); the baseline snapshot; the expanded rail with long labels beyond inspecting the EX capture; Windows and Linux both-candidate proof (UNO-M05-04); legacy live deployments; any integration, release, deployment, tag, branch deletion or CI dispatch.
- **Tooling note:** one probe server of this run failed to start while a gate was rebuilding the same snapshot's build output; it was rerun on a second isolated snapshot of the same commit. No gate result was affected.
- **Blockers:** none for this review.

## Workspace, documentation parity and hygiene

- **Checkout:** `seaop/communication` at `7e17cb5…` with a clean tracked tree before this commit; the technical lineage is not checked out.
- **Scratch:** all verification ran under the run scratch directory inside the project `.temp/` (two isolated snapshots of `453383e…`, gate logs, probe outputs), with the gate temporary directories redirected there. The scratch directory is removed before this commit and `.temp/` is then empty; every gate, server and probe process started by this run is stopped and no listener remains; nothing from the scratch is committed. The real system temporary folder holds no project-pattern residue. Its only entries written during this run are two zero-byte, GUID-named temporary files of a kind the host produces routinely (most files of that kind predate this run); their ownership could not be established, so none was removed. This run's shell temporary variable pointed into the run scratch while the gate and probe scripts ran; it was restored and the real system temporary folder was then checked explicitly.
- **Processes and transmissions:** loopback only; no provider, deployment or CI call.
- **Framework:** the manifest was re-validated after restoration: 32/32 raw Git bytes and 32/32 disk bytes.
- **Ignored artefacts:** `.next/`, `node_modules/`, `next-env.d.ts` and `tsconfig.tsbuildinfo` in the persistent checkout pre-exist and were not touched.

## Remaining work and next handoff

- S05 is at `record_revision` 12, `status: rework-required`, `actor: MCA`, `candidate_sha: 9df8cb912ca98351d36e87db5389428a62b7f0b5`, `next_action: mca-decision-on-evidence-only-rework-for-wo-std-008a-long-label-evidence`. The handoff is `.docs/handoffs/HO-UNO-REV-MCA-M05-03-CORR.md`.
- **Required outcome of the rework (evidence only; product `453383e…` unchanged):** re-exercise the long-label mobile-overlay cases with the visible panel labels and their accessible names actually replaced, at 320 px with normal text and at 360 px with 200 % text, recording the link heights, wrapping, document width and crossing elements and replacing the two captures; correct the two rows and the closing paragraph of §12.5; correct the location column and the names of the §13.2 index; keep the marked-correction form, the retained captures and the digests. If the re-exercise exposes a product defect, stop and report the checkpoint.
- MCA decides whether to issue a bounded evidence-only corrective authority for attempt 3 or to route the question otherwise. Attempt 3 is the last corrective attempt on this objective before escalation.
- **Resume gate:** acceptance requires an independent REV review of the corrected evidence with F1 and F2 resolved and the product unchanged at `453383e…`; the failed criterion is C3 / A5 as recorded in F1, and the candidate stays preserved on the lineage at `9df8cb9…` meanwhile.
- No acceptance, integration, release or deployment follows from this report. The Owner's visual judgment and the UNO-GOV-01 integration hold remain.



