---
id: STATE-LEDGER
status: Active
updated_by: EP-Tier2
updated_at: 2026-12-13
baseline_commit: c44e29c8cc113a233d1e79d5fc6d42304dbb31ce
gate1_signoff_commit: 4398d606952a5f35033d18a14cf371b4c1e32b3c
gate2_approved_platform_commit: f8e1747d6821692926e44c05e595ef3b3e2e77f0
gate2_signoff_commit: b9333cb266da59bda1877584d1c33bcd8072879a
production_commit: e050c1a15f60b10476bd3b1f55c5f23e7da3a24d
neutral_template_commit: 106d54ef8ed3315432265e8892ad12d235d43d25
---

# Foundation Uno — Burn-Down State Ledger

This ledger tracks **only active milestones, open audit gates, and in-flight work orders**. Completed milestones (`M-01` / Gate 1 `AUD-M01-gate1.md`, signed off at `4398d606`) are burned down into Git history. Closed work orders (`WO-LTW-000`, `WO-STD-001`, `WO-LTW-002a`, `WO-STD-002`, `WO-STD-003`, `WO-STD-004`) live permanently in `.docs/02-work-orders/archive/` and are struck from the active queue.

## 1. Active Milestone & Audit Gate Burn-Down Queue

| Milestone | Gate | Status | Blocking Dependency | Next Action / Owner |
| --- | --- | --- | --- | --- |
| `M-02` Presentation & Shared Nav Completion | **Gate 2** (`PASSED` — `AUD-M02-gate2.md`) | `Gate 2 Signed Off (Awaiting Owner Live Review)` | Owner-authorised `main`/Vercel publication & live visual acceptance on `uno.provelopment.com` | Human Owner live review checkpoint prior to `M-03` closure (zero open engineering WOs) |
| `M-03` Neutral Template Synchronisation | **Gate 3** | `In Progress` | Execute `WO-LTW-005b` -> Resume `WO-STD-005` (`8139e8fa`) -> Gate 3 Audit (`AUD-M03-gate3.md`) | Executor (`EX — Tier 3`) implements pre-authorised `WO-LTW-005b` (`ADR-002` §14 Option A) |
| `M-04` Final Sealing & Release Readiness | **Gate 4** | `Open` | Gate 3 Audit `PASS` & Owner live review | `WO-STD-006` release dossier -> Gate 4 Sealing Audit (`AUD`) -> Stage 8 Owner Sealing |

## 2. Active Work-Order Queue (`.docs/02-work-orders/active/`)

| Work Order | Class | Milestone | Status | Branch | Depends On | Specification |
| --- | --- | --- | --- | --- | --- | --- |
| `WO-LTW-005b` | Lightweight | `M-03` | `Approved` | `wo/005b-declaration-independent-unit-tests` | None (pre-authorised per §5.1 / `ADR-002` §14) | [WO-LTW-005b](02-work-orders/active/WO-LTW-005b-declaration-independent-unit-tests.md) |
| `WO-STD-005` | Standard | `M-03` | `Escalated` (resumes at `8139e8fa`) | `wo/005-neutral-template-sync` (from `106d54ef`) | `WO-LTW-005b` (`Closed`) | [WO-STD-005](02-work-orders/active/WO-STD-005-neutral-template-sync.md) |

## 3. Active Operational Precautions

- **Local `main` pointer:** Always compare production against `origin/main` (`e050c1a15f60b10476bd3b1f55c5f23e7da3a24d`), not stale local `main`, until fast-forwarded with Owner-authorised publication.
- **External `template/neutral` worktree lock:** A pre-existing prunable worktree entry references `template/neutral` (`106d54ef`). Per §5.3–5.4, never run `git worktree` or touch paths outside `<project-root>` without explicit written Owner authorisation; branch `M-03` work strictly via `git switch -c wo/005-neutral-template-sync 106d54ef8ed3315432265e8892ad12d235d43d25`.
- **Pre-flight branch & Stage 5 staging discipline (`REV-003-P1`, `AUD-M02-03`):** Executors must confirm `git branch --show-current` is the `wo/<id>-<slug>` branch BEFORE editing any file; Reviewers must confirm `git status --short` is empty prior to committing Stage 5 archival moves so archived work orders are never touched in a subsequent commit.
- **`.temp/` hygiene:** Preserve `.temp/uno-u03-browsers` for Playwright suites and delete all run-created transient scratch files in `.temp/` before Stage 5 submission.
