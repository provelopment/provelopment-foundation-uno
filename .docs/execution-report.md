# MCA decision report - UNO-GOV-01-DECIDE r1: fresh EX authority for UNO-GOV-01 r1 attempt 1 (S07) on accepted readiness of plan revision 7 and the S05 G11 close-out

## Run identity

- **Role / mode / scope:** MCA / local-only (local project inspection and local Git publication on `seaop/communication`; no product write, technical push, test, build, CI run, integration, release or deployment) / decision on the accepted independent readiness of plan revision 7 (`.docs/execution-plan.md` r7), the S05 G11 close-out and the subject order `.docs/assignments/UNO-GOV-01.md` r1; stream S07; attempt 1.
- **Authority:** Owner dispatch (ROLE: mca, stream S07) on the accepted readiness; REV handoff `.docs/handoffs/HO-UNO-REV-MCA-GOV-01-READY.md` (published at `e507bf3d90ead60a11f3d77df8fc2e59a53f0a65`); `AGENTS.md`; `.seaop/roles/mca.md`; `.seaop/procedures/mca.md`; the git-github and model-allocation skills; `.seaop/schemas/stream.schema.json`; `.seaop/templates/handoff.md`. Decision and its authorised documentation publication only: no acceptance, integration, release or deployment.
- **Workspace / report slot:** local persistent checkout alias `UNO-PERSISTENT` (exact root only in the private Owner dispatch); report slot `.docs/execution-report.md`; this report replaces the consumed REV readiness report, which remains reachable at `e507bf3d90ead60a11f3d77df8fc2e59a53f0a65:.docs/execution-report.md`.
- **Pinned inputs read:** `AGENTS.md`; `.seaop/roles/mca.md`; `.seaop/procedures/mca.md`; `.seaop/skills/git-github/SKILL.md`; `.seaop/skills/model-allocation/SKILL.md`; `.docs/project.md`; `.docs/architecture.md`; `.docs/plan.md`; `.docs/execution-plan.md` (r7); `.docs/assignments/UNO-GOV-01.md` r1; `.docs/assignments/UNO-GOV-01-READY.md` r1; `.docs/handoffs/HO-UNO-REV-MCA-GOV-01-READY.md`; `.docs/handoffs/HO-UNO-EP-REV-GOV-01-READY.md`; the REV readiness report at `e507bf3d90ead60a11f3d77df8fc2e59a53f0a65:.docs/execution-report.md`; `.docs/state/streams/S07.yaml` at `record_revision` 2; `.seaop/manifest.json`; `.seaop/templates/assignment.md`; `.seaop/templates/stream.yaml`; prior MCA authority precedent `5e9e0ceb35c017fba6f7ac75c7e3ede59a2b53b0` (convention evidence only).
- **Model route:** MCA routed per the model-allocation skill and the Owner selection; the actual client route/tag is not independently observable from this environment and is recorded as supplied by the Owner's client configuration. No provider switch, fallback or paid processing.
- **Environment / G08 class:** Windows; PowerShell 7.7.1; Git with paging disabled. G08 class public / no active deployment. Static inspection of committed Git objects only; no node, pnpm, build, browser, CI dispatch or network process was started apart from Git remote queries. Both workflow push triggers are limited to `main` and `work/uno-assurance`; this publication on `seaop/communication` and any future `wo/main-next` push start no workflow, release or deployment.
- **Pins verified at entry (observed):**
  - `seaop/communication` `e507bf3d90ead60a11f3d77df8fc2e59a53f0a65` equals the dispatch pin, the local `HEAD` and the live `origin` head; the tracked tree was clean.
  - S07 at `record_revision` 2, `status: accepted`, `actor: MCA`, `candidate_sha: null`, `next_action: mca-fresh-ex-authority-for-uno-gov-01-r1`, as the REV review recorded.
  - Remote refs: seven heads and one historical pull-request ref; zero tags; `wo/main-next` absent remotely and locally: `main` `0f615e3215df388f23aea536a7414efdad627f57`; `wo/008b-demo-header-verification` `baa2a351d49865ebcfa6b6b1e2c9649048b10273`; `template/neutral` `bc09fd0869183fcda4ec772ef019eeda1490f061`; `work/uno-assurance` `2d926f6acc1b41458f6a964f4bd8dcc7dd8c6aa1`; `docs/mca-ia` `f59e3a6b9a243b6ff2702ee527514caaa0bd65b0`; `temp/audit-authorities-481bc5e` `37fa0dfbd564896a8a16471c1a90b30a3d5b598c`.
  - `.seaop/manifest.json` version `0.9-pilot`: 32 listed files (31 `.seaop` files plus `AGENTS.md`) and `manifest.json` itself; the case-sensitive Git inventory of `AGENTS.md` and `.seaop/**` is exactly 33 objects with zero diff against the manifest list; SHA-256 of every listed file matches on raw Git bytes (`git cat-file blob`) and on disk bytes (`Get-FileHash`): 0 mismatches. Framework content is unaltered.
  - `.temp/` empty; no non-sample local Git hook; `.docs/` held the ten files of the REV readiness publication (two plans, `project.md`, `architecture.md`, two assignments, two handoffs, `S07.yaml`, report).

## Decision

**Issue the fresh EX authority for `UNO-GOV-01` r1, attempt 1** (EX, S07; subject order `.docs/assignments/UNO-GOV-01.md` r1, status updated to authorised in this publication; handoff `.docs/handoffs/HO-UNO-MCA-EX-GOV-01.md`). The independent REV standard readiness acceptance at `e507bf3…` is adopted: plan revision 7, the S05 G11 close-out and `UNO-GOV-01` r1 are ready; nothing in the readiness report blocks execution and no condition requires EP or REV rework. No return to EP or REV is warranted.

The authority is bounded exactly as the order states: EX may modify only the seven literal permitted paths on a candidate ref `wo/main-next` created from `main` `0f615e3215df388f23aea536a7414efdad627f57`; attempt 1; EX transitions S07 only from `record_revision` 3 (`authorised`) to `record_revision` 4 (`submitted-for-review`, `actor: REV`, actual `candidate_sha`) on submission, or to `blocked` (`actor: MCA`) on a blocker; model route Ollama Cloud `deepseek-v4.1-flash:1214-cloud`, single pass, with actual client route/tag, capability, entitlement and approved credits recorded before any execution write. No integration, release, deployment, tag, branch deletion or CI dispatch. EX starts only on an explicit Owner dispatch of this order.

**Three REV observations passed to EX as instructions (adopted from the REV readiness report; non-blocking, no scope change):**

1. **Remaining readers of `verify-u01.yml` (`A8`).** In addition to the `A8` commands, EX runs locally on the exact candidate and records the results of `tests/deployment/u05-lifecycle-contract.test.mjs`, `scripts/verify-u04-security-exception.mjs` and `tests/deployment/u04-security-exception.test.mjs` (the first two are not reached by any `package.json` script).
2. **YAML validation (`A8`).** The item must be met with a tool already present on the host, without a new dependency or a network install. If no parser is available, EX discloses the check as not run and gives the reason, which `A8` permits.
3. **Position of the shared-file overlap (`A9`).** EX records the exact position: in `scripts/package-release.mjs` the first `453383e0…` hunk is a pure 19-line insertion immediately after line 63 and `UNO-GOV-01` edits line 62, so one unchanged line separates the two changed regions (expected to merge cleanly; the later integration verifies it); in `scripts/verify-u06-distribution.mjs` the nearest `453383e0…` hunk ends 113 lines before line 1963.

**Acknowledgement (REV recommendation, not a condition).** MCA acknowledges the closure of `UNO-M05-03` (S05) and the G11 retirement of the consumed S05 operational records performed by EP at `10604eef0dcfb669e97b7da971a5bb0c051c7387`, as directed via the Owner dispatch; the independent acceptance at `828286062fd884b5cd316a426fa60d7be4569b4c` and the G11 retirement are accurately recorded and leave no unresolved governance conflict.

**Integration hold remains in force.** No M-05 product path may be integrated to `main` until `UNO-GOV-01` is accepted and integrated; the accepted frozen product `453383e046b54b494b03007d8fd7ad03930b97a1` stays unintegrated on `wo/008b-demo-header-verification` (`baa2a351…`), and each integration requires separate authority naming the exact candidate, the expected target tip, the scope and the checks.

## Basis

- **REV readiness determination adopted as supplied:** `R1`–`R5` met at `e507bf3…:.docs/execution-report.md`: manifest and inventory exact; S05 G11 retirement clean with reachable pins; static defect coverage of the seven paths complete and none unnecessary; shared-file overlap and integration hold accurately stated; criteria `A1`–`A10`, verification feasibility, G08 trigger safety, schema-valid `S07.yaml` and LF/privacy hygiene satisfied.
- **Order scope unchanged:** `UNO-GOV-01` r1 criteria `A1`–`A10`, the seven literal paths and the exclusions stand as published at `e507bf3…`; this decision changes only the order's authority status, gate records and state reference.
- **State consistency:** S07 moves `record_revision` 2 → 3: `status: authorised`, `actor: EX`, `gate: independent-implementation-review`, `revision: 1`, `attempt: 1`, `candidate_sha: null`; predecessors are the REV readiness acceptance `e507bf3…` plus the standing `UNO-M05-03` acceptance (`82828606…`), accepted evidence (`baa2a351…`) and held product (`453383e0…`) pins; the consumed EP submission predecessor (`10604ee…`) is replaced by its descendant acceptance.
- **New receiving review assignment:** `.docs/assignments/UNO-GOV-01-REV.md` r1 is published, conditional and inactive until the actual EX submission and an explicit Owner dispatch, so the independent review after EX has its own assignment, checks and output paths (AGENTS.md dispatch rule).

## Changed paths and exact revisions

One local Git commit on `seaop/communication`, whose parent is `e507bf3d90ead60a11f3d77df8fc2e59a53f0a65`; the live remote head was checked again immediately before the write, and the publication SHA is read back and reported in the Owner return, not written here.

- **Modified:** `.docs/execution-report.md` (this report); `.docs/state/streams/S07.yaml` (`record_revision` 2 → 3; previous value checked; `status: accepted` → `authorised`; `actor: MCA` → `EX`; `gate` → `independent-implementation-review`; predecessors updated; `next_action: uno-gov-01-r1-attempt-1-seven-path-reconciliation-and-local-verification`; `candidate_sha` stays `null`); `.docs/assignments/UNO-GOV-01.md` (status updated in place at r1: proposed → authorised, gates recorded met/granted, state reference to `record_revision` 3; the proposed-status text remains reachable at `e507bf3…`).
- **Added:** `.docs/handoffs/HO-UNO-MCA-EX-GOV-01.md` (MCA → EX authority handoff for attempt 1); `.docs/assignments/UNO-GOV-01-REV.md` r1 (conditional receiving review assignment for the post-EX independent review).
- **Retired under G11 (consumed, all reachable at `e507bf3…`):** `.docs/assignments/UNO-GOV-01-READY.md` r1 (consumed by the completed REV readiness review); `.docs/handoffs/HO-UNO-EP-REV-GOV-01-READY.md` (consumed by the completed REV readiness review); `.docs/handoffs/HO-UNO-REV-MCA-GOV-01-READY.md` (consumed by this MCA decision).
- **Untouched:** `.docs/plan.md`; `.docs/project.md`; `.docs/architecture.md`; `.docs/execution-plan.md` (EP-owned; its §3/§8 state text is reconciled by EP at the next authorised plan revision); `.seaop/**`; every technical ref, tag and workflow.

## Acceptance criteria and verification evidence

- **Observed by this run:** live tip and remote refs; S07 `record_revision` 2 and schema validity; manifest version, exact case-sensitive inventory and SHA-256 on raw Git and disk bytes (0 mismatches); clean working tree; `.temp/` empty; no non-sample Git hooks; `.docs/` inventory.
- **Supplied and adopted:** the REV readiness determination `R1`–`R5` and its static findings at `e507bf3…`.
- **Not run:** every product test, build, lint, validator, workflow, browser or package command — MCA runs no technical gate in this decision; REV readiness required none and EX will run `A8` locally on the authorised candidate.

## Deviations, blockers and not-run checks

- **Model route not independently observable** from this environment (recorded above); the Owner may have the decision repeated on a route-verified model if desired.
- **Blockers:** none.

## Workspace, documentation parity and hygiene

- **Checkout:** `seaop/communication` at the verified tip, clean at entry and before the write; the eight changed paths above are the only changes; all authored text uses LF line endings.
- **Scratch:** none. No file was created under `.temp/` or in the system temporary folder; every check ran as an in-memory Git or PowerShell query.
- **Documentation parity:** this commit's parent is `e507bf3…`; the post-publication SHA and remote readback are reported in the Owner return, not written here; no other checkout, worktree or ignored file was altered.

## Remaining work and next handoff

- **Stream S07:** `record_revision` 3, `status: authorised`, `actor: EX`, `revision: 1`, `attempt: 1`, `candidate_sha: null`, `next_action: uno-gov-01-r1-attempt-1-seven-path-reconciliation-and-local-verification`.
- **Next handoff:** `.docs/handoffs/HO-UNO-MCA-EX-GOV-01.md`, to EX, for `UNO-GOV-01` r1 attempt 1 only on an explicit Owner dispatch; success routes to independent REV implementation review under `.docs/assignments/UNO-GOV-01-REV.md` r1 and the EX to REV handoff `.docs/handoffs/HO-UNO-EX-REV-GOV-01.md`.
- **Integration hold:** active on `453383e046b54b494b03007d8fd7ad03930b97a1`; no M-05 product path integrates until `UNO-GOV-01` is accepted and integrated and separate integration authority is issued.
