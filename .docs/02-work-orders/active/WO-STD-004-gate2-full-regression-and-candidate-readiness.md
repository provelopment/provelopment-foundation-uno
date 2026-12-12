---
id: WO-STD-004
class: Standard
status: Approved with Conditions
milestone: M-02
branch: wo/004-gate2-full-regression-and-candidate-readiness
rework_cycle: 0
base_commit: 4398d606952a5f35033d18a14cf371b4c1e32b3c
updated_by: REV-Tier2
---

# WO-STD-004: Gate 2 Full Regression Verification & Live-Review Candidate Readiness

## 1. Identification

- **Work-Order ID:** `WO-STD-004`
- **Title:** Gate 2 Full Regression Verification & Live-Review Candidate Readiness
- **Class:** `Standard`
- **Target Milestone:** `M-02`
- **Assignee Tier:** `EX-Tier3`
- **Branch Name:** `wo/004-gate2-full-regression-and-candidate-readiness`

## 2. Traceability

- **Parent Milestone:** `.docs/00-master-plan/milestones/M-02-presentation-and-shared-nav.md`
- **Related ADRs:** `.docs/01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md`
- **Baseline Commit SHA:** `4398d606952a5f35033d18a14cf371b4c1e32b3c`

## 3. Objective

Execute the complete local regression, security, HTTP, Playwright extension, contact lifecycle, and function-input verification matrix on the integrated `M-02` candidate and produce an unedited verification dossier proving Gate 2 Audit readiness.

## 4. Background

Before independent **Gate 2 Audit (`AUD — Tier 1`)** and qualified substantive publication to `main` / Vercel for live Owner visual review, the integrated `M-02` candidate (combining `WO-LTW-000` and `WO-STD-001`..`WO-STD-003`) must pass every blocking CI gate locally on Windows (`verify-u01.yml` local parity) with zero untracked `.temp/` residue and zero transmitting integrations enabled.

## 5. Scope Boundary

This is a **verification-only** work order. Only the execution report below may be added; no source, test, deployment, or configuration files may be modified:

- `.docs/03-execution/reports/EXEC-004-r*.md`

If any verification gate fails, **do not patch code inside `WO-STD-004`** — record the raw failure and escalate immediately per Section 14.

## 6. Starting Conditions

- Clean working tree checked out at the integrated `work/uno-assurance` head containing closed `WO-LTW-000`, `WO-STD-001`, `WO-STD-002`, and `WO-STD-003`.
- Dedicated branch `wo/004-gate2-full-regression-and-candidate-readiness` created from that head.

## 7. Instructions

1. Execute the complete local verification suite against the integrated `M-02` candidate:
   - `pnpm test:bootstrap`
   - `pnpm test:architecture`
   - `node --test tests/deployment/node26-security-floor.test.mjs`
   - `node --test tests/deployment/u04-security-exception.test.mjs`
   - `node scripts/verify-u04-security-exception.mjs`
   - `pnpm test:boundaries`
   - `pnpm lint`
   - `pnpm typecheck`
   - `pnpm test`
   - `pnpm build`
   - `pnpm test:bundle:privacy`
   - `node scripts/verify-u07-function-inputs.mjs`
   - `pnpm test:docs`
   - `pnpm test:providers`
   - `node --test tests/deployment/u05-integration-wiring.test.mjs`
   - `node --test tests/deployment/u05-lifecycle-contract.test.mjs`
   - `pnpm test:http`
   - `pnpm test:contact`
   - `pnpm test:extension` (with repo-local `PLAYWRIGHT_BROWSERS_PATH=.temp/uno-u03-browsers`)
   - `pnpm test:contact:states` (with repo-local `PLAYWRIGHT_BROWSERS_PATH=.temp/uno-u03-browsers`)
2. Confirm `git diff --name-only e050c1a15f60b10476bd3b1f55c5f23e7da3a24d..HEAD -- src/` contains zero bespoke per-Site CSS overrides or hardcoded demo identifiers (`cleaning`, `landscapes`, `london`, `ashcombe`).
3. Clear all transient scratch files in `.temp/` (preserving only repo-local Playwright browser cache if required, or clearing `.temp/` cleanly and reporting exact `git status --ignored` state).
4. Record all exact commit SHAs, unedited exit codes, and diff summary in `.docs/03-execution/reports/EXEC-004-r0.md`.

## 8. Constraints

- Strictly read-only across `src/**`, `tests/**`, `deployment/**`, `docs/**`, `scripts/**`, and `.github/**`.
- Do NOT push to `main`, trigger Vercel deployment, create Git tags, or enable any transmitting integration.
- No operations outside `<project-root>`; no destructive Git operations.

## 9. Acceptance Criteria

- Every Section 7 verification command exits `0` with raw output captured in `EXEC-004-r0.md`.
- Diff audit confirms zero bespoke per-Site CSS overrides or hardcoded demo IDs in `src/**`.
- Working tree is clean aside from `.docs/03-execution/reports/EXEC-004-r0.md`.

## 10. Verification Gate

All 20 commands listed in Section 7 step 1 must exit `0`.

## 11. Evidence Required

Commit `.docs/03-execution/reports/EXEC-004-r0.md` containing:

- Exact base and head 40-char commit SHAs
- Complete 20-row local verification table with unedited exit codes and raw summaries
- Raw `git diff --name-only <base-sha>..HEAD` and `git diff --stat e050c1a1..HEAD -- src/`
- Clean `.temp/` / `git status --short` confirmation

## 12. Completion Conditions

Stop work once all verification commands pass and `.docs/03-execution/reports/EXEC-004-r0.md` is committed, then emit the Stage 4 `NEXT-AGENT HANDOFF` block to **Reviewer (`REV — Tier 2`)**.

## 13. Dependencies

- Upstream closed work orders: `WO-LTW-000`, `WO-STD-001`, `WO-STD-002`, `WO-STD-003`.

## 14. Escalation Path

Halt immediately and escalate to **MCA (`Tier 1`)** if:

- Any Section 7 verification command exits non-zero (attach unedited failure log so MCA/EP can issue a bounded corrective work order).
- Rework Cycle 2 fails Stage 5 Review (automatic circuit breaker).
