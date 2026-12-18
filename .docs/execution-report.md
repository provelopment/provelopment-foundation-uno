# Execution report — UNO-M05-02-REV r1: independent review of the frozen WO-STD-008 verification

## Run identity

- **Actor / assignment / stream / attempt:** REV / UNO-M05-02-REV r1 (independent frozen-product verification review; subject UNO-M05-02 r2, attempt 1) / stream S04 / attempt 1.
- **Mode, workspace, report slot:** local-only review. The product tree and the published technical tree are read-only, and local Git is used only for this report, the S04 transition and the next handoff. Workspace alias `UNO-PERSISTENT` (exact root private in the Owner dispatch). Canonical report slot `.docs/execution-report.md`; the reviewed EX report stays reachable at `dfc69ff2ea42e5258307bf087bde8baba49dca51:.docs/execution-report.md`.
- **Authority:** Owner dispatch of 18 Dec 2026 for UNO-M05-02-REV r1; receiving assignment `.docs/assignments/UNO-M05-02-REV.md` r1, whose condition is met: the EX has submitted, S04 is at `record_revision` 2 `submitted-for-review`, and this run was dispatched as the review after the EX session ended. Handoff `.docs/handoffs/HO-UNO-EX-REV-008B.md`; subject assignment `.docs/assignments/UNO-M05-02.md` r2; MCA authority `fb105c299db697bb0b1ca593d9831d7ef723dc01:.docs/execution-report.md`; accepted S03 `cded3ec0765f13d297fcdf262e41b9d948dbc693:.docs/execution-report.md`; readiness `05199dbae3f656bc265288367dd131b3366cb68d:.docs/execution-report.md`. Review only: this run grants and uses no execution, integration, deletion, record-closure, dispatch, deployment or release authority.
- **Entry state (observed):** checkout on `seaop/communication` at `dfc69ff2ea42e5258307bf087bde8baba49dca51`, equal to the live remote tip and to the pinned publication, so there was no later change to reconcile or preserve. Clean tracked tree, no stash, zero untracked files, `.temp/` empty. Git paging was disabled before the first Git command. Ignored pre-existing artefacts were left untouched: `.next/`, `.temp/`, `next-env.d.ts`, `node_modules/`, `tsconfig.tsbuildinfo`. No Node, Next, Playwright, pnpm or Git process referenced this workspace, and nothing listened on port 3311. Framework manifest `0.9-pilot`: 32 of 32 files match on raw Git bytes and 32 of 32 on disk bytes, and the case-sensitive inventory is exact.
- **Reviewed subject:** candidate `ca5ab6658e53934fde0a16e5ebea95f69f1018f6` (parent `1b17c393cf167003d2bd2f3037123ee9b83f6344`, tree `c7d6c396b05ed4d98a6fb88dd16495aed1f08fff`), which adds one path, `.docs/03-execution/reports/EXEC-008b-r0.md` (blob `1fb78aa22fc29665f679df9a7db289f2f2de87ae`, 1516 lines).
- **Code refs (read-only):** remote `refs/heads/wo/008b-demo-header-verification` = `ca5ab6658e53934fde0a16e5ebea95f69f1018f6`; base `1b17c393cf167003d2bd2f3037123ee9b83f6344` (tree `e785e48e7ff5cab322d83db3f621bdb7ba321c4e`); frozen product `d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc`; technical baseline `2d926f6acc1b41458f6a964f4bd8dcc7dd8c6aa1`; `main` `0f615e3215df388f23aea536a7414efdad627f57`. Inherited order and prior evidence were read at `1b17c393cf167003d2bd2f3037123ee9b83f6344`.
- **Model route:** supplied by the Owner dispatch (independent qualified Ollama family preferred, `glm-5.4:cloud` if qualified). Observable here: the agent harness is Cline under VS Code, as the environment declares. Not observable in this session: the serving model and its family, the account entitlement and the credits. Independence from the EX route therefore rests on the Owner's routing and not on an observation made here. No fallback or provider switch was requested or made.
- **Environment:** Windows 11 Pro build 26300; Git 2.56.0.windows.3; Node v26.13.1 for local read-only analysis scripts kept in `.temp/`; GitHub CLI 2.103.2 for read-only GitHub metadata (GET only). No pnpm, Next, Playwright or product test was executed.

## Outcome and work performed

**Decision: ACCEPTED. The candidate is the exact supported outcome of UNO-M05-02 r2: the frozen product is unchanged, all fourteen inherited §9 criteria are supported by the recorded evidence, and the three carried evidence defects are closed. WO-STD-008 may close under current SEAOP.** One minor finding (F1, a disclosure non-compliance inside the published evidence report) does not block this acceptance, is not waived by it, and is routed to MCA for disposition.

This step is non-integrating. Its target is the evidence-only lineage ref, not `main`, so there is no integrated revision to verify. Its independent completion gate is this acceptance, followed by the mechanical closure and retirement that belong to MCA and EP.

### Observed by this run

Each check below was run here against the pinned objects and does not rely on the EX report.

1. **Candidate and scope.** `git show --stat --name-only` on `ca5ab66…` lists exactly `.docs/03-execution/reports/EXEC-008b-r0.md`. Its parent is `1b17c39…`. The diff from the planning head to the candidate adds that file and nothing else. The diff from the governance base `4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda` to the candidate contains the inherited order and the report (2 files, 1816 insertions) and no third path. The remote lineage ref advanced by exactly this one commit.
2. **Frozen product identity.** `git diff --name-only` and `git diff --stat` for `d5537ab…` to `ca5ab66…`, restricted to every path outside `.docs`, print nothing (exit 0) in the two-dot form, the three-dot form and the reverse direction. `4e5b57e…`, `d5537ab…`, `main` `0f615e3…` and the technical baseline are each an ancestor of the candidate (exit 0). The inherited order file was last changed by the planning head `1b17c39…`.
3. **Evidence integrity and structure.** The report taken from `ca5ab66…` hashes to its recorded blob `1fb78aa2…` and has 1516 lines. Its eleven sections appear in the order that inherited order §11 requires.
4. **Cross-references resolve.** In `EXEC-008-r0.md` at `1b17c39…` the literal block occupies lines 468 to 475 and the canonical block lines 483 to 490, eight rows each. Lines 460, 479 and 615 are the only lines that carry a 54 or 102 count, and the text the new report quotes for each matches. Lines 515 and 516 hold the preserved Page Enter and Space rows. Lines 628 to 669 (§8.12 and §8.14) carry no count claim.
5. **Matrix, recomputed.** The literal table and the canonical table each hold 48 rows of 15 columns. The cell ids form the complete set `L1` to `L8` and `C1` to `C8` at 360, 932 and 1280 px with scripting on and off, with no duplicate. All 96 rows are marked run in a fresh context. Six root cells are N/A with a reason. The other 42 literal cells are marked as refusals, not passes. In all 48 canonical rows the final URL equals the chosen option's own value, the first navigation request is `POST /uno-context` answered 303, the 303 location equals that value, and the Back record names the initial address with status 200, the row present, a restored selection and the notice present. The report holds four keyboard rows and two re-run Page rows, and in every one the final URL equals the option value.
6. **Agreement with the frozen declarations.** `deployment/site.config.json` at `d5537ab…` holds a notice under all five locale keys for each of its ten Sites: three carry the "demonstration website" text and seven the "demo site" text, the two strings the report uses. It holds exactly one `language: false`, at `.sites.2.context.pages.contact.selectors` (line 431), and `.sites.2` is `landscapes`/`ww`. The route file at the frozen product calls `planUnoServingPage` on line 83, answers 303 on line 92 and states that it sets no cookie and stores no choice. Its blob is identical at the frozen product and at the candidate. `git grep -n -iE "isDemo|showNotice|demoMode"` over `src/` is empty on the candidate tree (exit 1).
7. **Internal consistency of the raw gate output.** The `pnpm test:http` block contains exactly 762 `PASS` lines and no `FAIL` line, matching its own summary line. Each of the nine gate sections states exit 0.
8. **Trigger safety and remote effects.** `git ls-remote` shows seven heads, the historical `refs/pull/1/head` and no tag. Every head other than the lineage ref and `seaop/communication` equals the value the plans record. Read-only API GETs confirm 0 workflow runs for the candidate SHA and 927 in total, with the latest on 14 December. They also confirm 0 open pull requests, tags, releases, webhooks, deployments, environments, check runs and statuses. The two workflows at the candidate are unchanged from the technical baseline and restrict `push` to `main` and `work/uno-assurance`. The repository is public, is not archived or disabled, and has no Pages.

### Reviewed on the recorded evidence, not re-run

The assignment forbids unapproved product tests. The nine gates, the loopback server and every Playwright observation therefore remain EX evidence, bound to the candidate's tree, whose product part this run proved identical to the frozen product `d5537ab…`. REV read the whole 1516-line report and checked it for completeness against the inherited §7 instructions and for agreement with the declarations and the prior evidence. REV did not reproduce any observation.

### The three carried evidence defects

1. **Keyboard: closed.** K1 to K4 record a Facet change committed with Enter and with Space and a Site change committed with Enter and with Space. Each row names the focused control, the key, the chosen option, that option's own destination, the actual navigation, the final URL and status, the resulting selection and the notice. The Page Enter and Space rows are re-run and cited unchanged.
2. **Count: closed.** Both blocks are counted from the source and the arithmetic shown is 48 + 48 = 96. The report chose option (b): 48 canonical cells and 96 total, with each superseded line restated by number. `/` is not double-counted and no refusal is scored as a pass.
3. **Per-cell proof: closed.** All 96 cells appear with the inherited §7.5 columns and none is unrun. Every applicable cell records its first navigation request and status, the redirect chain, the final URL and one observed Back with the restored selection and notice state, with entry kept separate from submission.

### WO-STD-008 closure

WO-STD-008 was escalated on evidence, not on a demonstrated implementation defect, and the carried evidence gaps are now filled. **REV determines that WO-STD-008, with its verification order WO-STD-008b, may close under current SEAOP.** No legacy ledger entry and no prior order, report or review was edited, and none may be edited. The closure takes effect through the SEAOP record retirement that MCA and EP perform under fresh authority. This acceptance grants no product integration, release or deployment authority.

### Findings

None is critical or major. One minor finding does not block this acceptance.

- **F1: Minor, disclosure, for MCA disposition; not waived here.** Line 131 of the published report `ca5ab6658e53934fde0a16e5ebea95f69f1018f6:.docs/03-execution/reports/EXEC-008b-r0.md` prints the executor's real local workspace path inside the raw test-runner banner. The MCA authority and assignment adaptation 3 require private paths to be redacted from public evidence, so the EX report overstates its criterion E9 when it says "No unredacted sensitive output". The path is not repeated in this report. It holds no credential and it changes no observation. The same user name is already public as the commit author, and the earlier evidence on this lineage contains no such path. History must not be rewritten, so removing the path from the tip would not remove it from history. MCA, with the Owner, should record whether the exposure is accepted as it stands or a transparently marked redaction commit is authorised on the lineage ref. Later technical assignments should carry an explicit private-path check before any push.

## Changed paths and exact revisions

One local commit on `seaop/communication` with parent `dfc69ff2ea42e5258307bf087bde8baba49dca51`. Its own SHA is read back after the push and pinned in the Owner return, because a commit cannot cite itself.

- `.docs/execution-report.md`: this REV report replaces the EX report in the slot. Prior evidence stays reachable at `dfc69ff2ea42e5258307bf087bde8baba49dca51` (EX report), `fb105c299db697bb0b1ca593d9831d7ef723dc01` (MCA authority) and `05199dbae3f656bc265288367dd131b3366cb68d` (readiness).
- `.docs/state/streams/S04.yaml`: `status` from `submitted-for-review` to `accepted`; `actor` from `REV` to `MCA`; `next_action` from `independent-frozen-product-verification-review` to `mechanical-closure-with-finding-F1-disposition-and-next-step-authority`; `record_revision` from 2 to 3 (previous value 2 checked). Every other field is unchanged, and every key is defined in `.seaop/schemas/stream.schema.json`.
- `.docs/handoffs/HO-UNO-REV-MCA-008B.md`: new handoff that routes record closure, the disposition of F1 and the next authority to MCA.

No other path is written, added, deleted or modified. No product, configuration, test or workflow path changes. No branch, tag, stash or worktree is created, pruned or deleted.

## Acceptance criteria and verification evidence

The review assignment sets no numeric criteria of its own. It requires the fourteen inherited §9 criteria to be checked against the actual evidence and the EX submission criteria to be re-checked against the live state.

| Inherited §9 criterion | Result of this run |
| --- | --- |
| 1 Clean start | Supported. Section 3 of the evidence records each required command and answer. This run re-observed the parent, the ancestry and the order-only and report-only diffs. |
| 2 No product delta before testing | Supported and re-observed: the diff outside `.docs` between the frozen product and the candidate is empty. |
| 3 One committed path | Supported and re-observed: the candidate adds exactly the report path. |
| 4 Gates green and recorded raw | Supported on the recorded output and not re-run: nine sections, each exit 0 with output pasted, plus the evidence that the canonical-origin variable was absent. The flag grep is empty with exit 1, which this run repeated on the candidate tree. |
| 5 Four keyboard records | Supported: section 5.1 holds four rows, each with every element the criterion lists. |
| 6 Page keyboard evidence preserved | Supported: section 5.2 re-runs both rows and cites lines 515 and 516, which this run confirmed. |
| 7 Order and no trap | Supported: section 5.3 records DOM, visual and tab order, a static non-focusable Language value, tabbing out of the row and Shift+Tab back through it. |
| 8 Count reconciled and stated | Supported and recomputed: 8 literal and 8 canonical rows, 48 + 48 = 96, option (b), with lines 460, 479 and 615 restated. |
| 9 Every cell accounted for | Supported and recomputed: 96 rows, none unrun, six N/A with a reason. |
| 10 Per-cell navigation and Back | Supported and recomputed: 48 of 48 applicable cells carry a complete record. |
| 11 Preserved acceptance | Supported: sections 8.1 to 8.5. The two notice strings and the single override agree statically with the declaration, and §8.14 is restated exactly as accepted. |
| 12 Contract unchanged | Supported: section 8.6. Route lines 83 and 92 were re-read, and the product diff is empty. |
| 13 Containment proven | Supported, reading the inherited no-push wording as replaced by authorised adaptation 1. No remote side effect exists, which this run re-observed. |
| 14 Report self-consistent | Supported: every count reconciles and every cross-reference that this run checked resolves. |

| EX submission criterion | Result of this run |
| --- | --- |
| E1 to E8 | Confirmed on the same evidence. E1 and E2 were also re-observed directly, and E8 was re-observed for the route and the product diff. |
| E9 Containment and publication | Confirmed for containment, inventory, transmissions, publication scope, remote readback and parity, whose present state is consistent. Its closing statement of no unredacted sensitive output is not confirmed: see F1. |

## Deviations, blockers and not-run checks

- **Not run, by assignment:** the nine gates; the loopback server and every Playwright observation; the stripped configuration; any product test, build, install, code or configuration change; any push to the lineage ref, merge, deletion, deployment, CI dispatch or release.
- **Supplied, not independently observable:** the serving model, its family, the entitlement and the credits; the mapping from the workspace alias to its root; the Owner's confirmation that the EX session had ended. This run itself found no competing process or listener.
- **Method notes:** GitHub metadata was read through the already signed-in command-line client, by GET requests only, with no write and no dispatch. The analysis scripts read only exports of pinned objects held in `.temp/`. A few exploratory shell commands of this run failed on syntax or stalled before they produced output and were then reissued; none wrote a file.
- **Observations that need no action from the EX:**
  - Three empty, untracked directories dated 5 and 6 December 2026 exist under `deployment/`. Git does not track empty directories, so `git status` does not show them. Their provenance predates SEAOP, and this run left them untouched.
  - The raw gate output shows console-encoding artefacts in place of some symbols. This is cosmetic and alters no result, count or exit code.
  - After Back, the changed selector shows the submitted option on the initial page in all 48 canonical cells. The report records this as observed, as the inherited order required, and it matches the observation already accepted in the earlier review.
  - A prunable worktree registration and a local template pointer are already recorded in the execution plan as inherited hygiene items and were left untouched.
- **Blockers:** none.

## Workspace, documentation parity and hygiene

- Scratch: `.temp/rev-run/` held only read-only exports of pinned objects, analysis scripts and their outputs. It is removed before this report is committed, `.temp/` is then empty, and nothing from it is committed.
- This run created no files of its own in the system temporary directory. One command log written there by the agent harness is identified in the Owner return and disposed of after publication. The outcome of that disposal is reported there, not here.
- Immediately before this commit the checkout is at `dfc69ff…`, the tracked changes are exactly the three paths named above, and no other path differs.
- The publication is one normal fast-forward push of one commit to `seaop/communication`. Remote readback and the final persistent parity are reported in the Owner return, not here.

## Remaining work and next handoff

- S04 is at `record_revision` 3, `status: accepted`, `actor: MCA`, `candidate_sha: ca5ab6658e53934fde0a16e5ebea95f69f1018f6` and `next_action: mechanical-closure-with-finding-F1-disposition-and-next-step-authority`. The handoff is `.docs/handoffs/HO-UNO-REV-MCA-008B.md`.
- MCA, with EP, records the disposition of F1 and closes UNO-M05-02 and WO-STD-008 mechanically under G11. That work removes the completed step from the execution plan, repairs the dependencies that still refer to it, and retires the consumed records once this publication is reachable. The consumed records are the two M05-02 assignments, the three M05-02 handoffs including this one, S04 and the report slot. The minimum pinned proof that the next step still needs is kept.
- MCA then either issues the authority the next step requires and dispatches it on a new stream, or routes that question to the Owner. The next planned step, UNO-M05-03, also needs the Owner's disposition for donor artwork and provenance, and it stays proposed until then. No other step is dispatchable. No merge of the lineage, no deletion of the published lineage ref, no product change, no deployment and no release follows from this acceptance.
