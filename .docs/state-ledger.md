---
id: STATE-LEDGER
status: Active
updated_by: REV-Tier2
updated_at: 2026-12-12
baseline_commit: c44e29c8cc113a233d1e79d5fc6d42304dbb31ce
gate1_signoff_commit: 4398d606952a5f35033d18a14cf371b4c1e32b3c
production_commit: e050c1a15f60b10476bd3b1f55c5f23e7da3a24d
neutral_template_commit: 106d54ef8ed3315432265e8892ad12d235d43d25
---

# Foundation Uno — Burn-Down State Ledger

This ledger tracks **only active milestones, open audit gates, and in-flight work orders**. Completed milestones (`M-01` / Gate 1 `AUD-M01-gate1.md`, signed off at `4398d606`) are burned down into Git history. Closed work orders move permanently to `.docs/02-work-orders/archive/` and are struck from the active queue.

## 1. Active Milestone & Audit Gate Burn-Down Queue

| Milestone | Gate | Status | Blocking Dependency | Next Action / Owner |
| --- | --- | --- | --- | --- |
| `M-02` Presentation & Shared Nav Completion | **Gate 2** | `In Progress` | Stage 4–5 execution & closure of `M-02` work orders | Executor (`EX — Tier 3`) begins Stage 4 with `WO-LTW-000` (then `WO-STD-001`..`004` per `REV-M02-stage3.md`) |
| `M-03` Neutral Template Synchronisation | **Gate 3** | `Open` | Gate 2 Audit `PASS` & Owner live visual review | `EP` / `EX` execute `WO-STD-005` on `wo/005-neutral-template-sync` from `106d54ef` |
| `M-04` Final Sealing & Release Readiness | **Gate 4** | `Open` | Gate 3 Audit `PASS` | `WO-STD-006` release dossier -> Gate 4 Sealing Audit (`AUD`) -> Stage 8 Owner Sealing |

## 2. Active Work-Order Queue (`.docs/02-work-orders/active/`)

| Work Order | Class | Milestone | Status | Target Branch | Dependencies | File |
| --- | --- | --- | --- | --- | --- | --- |
| `WO-LTW-000` | Lightweight | `M-02` | `Approved with Conditions` | `wo/000-governance-polish` | None | [WO-LTW-000-governance-polish.md](02-work-orders/active/WO-LTW-000-governance-polish.md) |
| `WO-STD-001` | Standard | `M-02` | `Approved with Conditions` | `wo/001-site-switch-and-optional-dictionary-tests` | None | [WO-STD-001-site-switch-and-optional-dictionary-tests.md](02-work-orders/active/WO-STD-001-site-switch-and-optional-dictionary-tests.md) |
| `WO-STD-002` | Standard | `M-02` | `Approved with Conditions` | `wo/002-browser-geometry-and-shared-shell-verification` | `WO-STD-001` | [WO-STD-002-browser-geometry-and-shared-shell-verification.md](02-work-orders/active/WO-STD-002-browser-geometry-and-shared-shell-verification.md) |
| `WO-STD-003` | Standard | `M-02` | `Approved with Conditions` | `wo/003-secondary-demo-page-families-and-composition` | `WO-STD-002` | [WO-STD-003-secondary-demo-page-families-and-composition.md](02-work-orders/active/WO-STD-003-secondary-demo-page-families-and-composition.md) |
| `WO-STD-004` | Standard | `M-02` | `Approved with Conditions` | `wo/004-gate2-full-regression-and-candidate-readiness` | `WO-LTW-000`, `WO-STD-001`, `WO-STD-002`, `WO-STD-003` | [WO-STD-004-gate2-full-regression-and-candidate-readiness.md](02-work-orders/active/WO-STD-004-gate2-full-regression-and-candidate-readiness.md) |

## 3. Active Operational Precautions

- **Local `main` pointer:** Always compare production against `origin/main` (`e050c1a15f60b10476bd3b1f55c5f23e7da3a24d`), not stale local `main`, until fast-forwarded with Owner-authorised publication.
- **External `template/neutral` worktree lock:** A pre-existing prunable worktree entry references `template/neutral` (`106d54ef`). Per §5.3–5.4, never run `git worktree` or touch paths outside `<project-root>` without explicit written Owner authorisation; branch `M-03` work from commit `106d54ef8ed3315432265e8892ad12d235d43d25` as `wo/005-neutral-template-sync`.
- **`.temp/` hygiene:** Pre-migration scratch files in `.temp/` remain untracked; Executors in `M-02+` must clear transient `.temp/` artefacts prior to Stage 5 closure submission.
