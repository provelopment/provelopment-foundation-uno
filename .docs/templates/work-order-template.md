---
id: WO-STD-XXX
class: Standard
status: Draft
milestone: M-XX
branch: wo/XXX-slug
rework_cycle: 0
base_commit: <40-char-sha>
updated_by: EP-Tier2
---

# WO-STD-XXX: <Title>

> Work-order classes:
> - **Standard (`WO-STD-<num>-<slug>`):** All 14 sections below are mandatory. Stage 3 REV approval required.
> - **Lightweight (`WO-LTW-<num>-<slug>`):** Scope, Task, Files, Verification, and Criteria (sections 1, 3, 5, 7, 9, 10).
> - **Timeboxed Spike (`WO-SPK-<num>-<slug>`):** Context, Question, Timebox, Constraints, and Deliverable (prototype code discarded).

## 1. Identification

- **Work-Order ID:** `WO-STD-XXX`
- **Title:** `<Title>`
- **Class:** `Standard` | `Lightweight` | `Spike`
- **Target Milestone:** `M-XX`
- **Assignee Tier:** `EX-Tier3`
- **Branch Name:** `wo/XXX-slug`

## 2. Traceability

- **Parent Milestone:** `.docs/00-master-plan/milestones/M-XX-<slug>.md`
- **Related ADRs:** `.docs/01-architecture/adrs/ADR-XXX-<slug>.md`
- **Baseline Commit SHA:** `<40-char-sha>`

## 3. Objective

<Single-sentence declarative summary of the exact intended production outcome.>

## 4. Background

<Technical context, problem statement, and rationale for modification.>

## 5. Scope Boundary

Only the files/directories explicitly whitelisted below may be modified. Any diff outside this list fails Stage 5 review immediately.

- `<path/to/allowed/file-or-dir>`

## 6. Starting Conditions

- Clean working tree checked out at `<base-commit-sha>`.
- Dedicated branch `wo/XXX-slug` created from `<base-commit-sha>`.

## 7. Instructions

1. <Deterministic step-by-step instruction>

## 8. Constraints

- No operations outside `<project-root>`.
- No bespoke per-Site CSS overrides or hardcoded demo identities.
- No transmitting integrations, credentials, or destructive Git operations (`git worktree`, `git push --force`, `git reset --hard`).
- Strict prohibition against **"tests on tests"** (meta-tests or tautological assertions).
- All transient files confined to `.temp/` and removed prior to closure submission.

## 9. Acceptance Criteria

- <Deterministic sign-off criterion>

## 10. Verification Gate

Execute locally with exit code 0 before submission:

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm build`
- Targeted suites as applicable (`pnpm test:bootstrap`, `pnpm test:architecture`, `pnpm test:boundaries`, `pnpm test:docs`, `pnpm test:http`)

## 11. Evidence Required

Record in `.docs/03-execution/reports/EXEC-XXX-r<cycle>.md`:

- Exact base and head commit SHAs
- Unedited exit codes and command outputs
- Raw `git diff --stat <base-sha>..HEAD` and `git diff --name-only <base-sha>..HEAD`
- Clean `git status --ignored` confirmation that `.temp/` is empty

## 12. Completion Conditions

Stop execution and emit the Stage 4 `NEXT-AGENT HANDOFF` block once all acceptance criteria and local verification gates pass and the Execution Report is committed.

## 13. Dependencies

- Upstream closed work orders: `<None | WO-...>`

## 14. Escalation Path

Halt execution immediately and escalate to MCA (Tier 1) if:

- Required changes exceed the Section 5 Scope Boundary.
- Architectural invariants (`architecture.md`, One-Entity EFS, hexagonal layers) conflict with instructions.
- Rework Cycle 2 fails Stage 5 review (automatic circuit breaker).
