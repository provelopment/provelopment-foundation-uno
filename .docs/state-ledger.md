---
id: STATE-LEDGER
status: Active
updated_by: MCA-Tier1
updated_at: 2026-12-12
baseline_commit: c44e29c8cc113a233d1e79d5fc6d42304dbb31ce
production_commit: e050c1a15f60b10476bd3b1f55c5f23e7da3a24d
neutral_template_commit: 106d54ef8ed3315432265e8892ad12d235d43d25
---

# Foundation Uno — Burn-Down State Ledger

This ledger tracks **only active milestones, open audit gates, and in-flight work orders**. Closed work orders move permanently to `.docs/02-work-orders/archive/` and are removed from the active queue.

## 1. Milestone & Audit Gate Burn-Down Queue

| Milestone | Gate | Status | Blocking Dependency | Next Action / Owner |
| --- | --- | --- | --- | --- |
| `M-01` Governance & Workflow Migration | **Gate 1** | `Submitted for Gate 1 Audit` | None (committed on `work/uno-assurance`) | Independent Gate 1 Audit (`AUD — Tier 1`) -> `.docs/05-audits/reports/AUD-M01-gate1.md` |
| `M-02` Presentation & Shared Nav Completion | **Gate 2** | `Open` | Gate 1 Audit `PASS` & MCA Stage 7 sign-off | Stage 2 Execution Planning (`EP — Tier 2`) to author `WO-STD-001`..`WO-STD-004` |
| `M-03` Neutral Template Synchronisation | **Gate 3** | `Open` | Gate 2 Audit `PASS` & Owner live visual review | `EP` / `EX` execute `WO-STD-005` on `wo/005-neutral-template-sync` from `106d54ef` |
| `M-04` Final Sealing & Release Readiness | **Gate 4** | `Open` | Gate 3 Audit `PASS` | `WO-STD-006` release dossier -> Gate 4 Sealing Audit (`AUD`) -> Stage 8 Owner Sealing |

## 2. Active Work-Order Queue (`.docs/02-work-orders/active/`)

_No open work orders in flight. Execution Planning (`EP — Tier 2`) for `M-02` (`WO-STD-001`..`WO-STD-004`) opens immediately upon Gate 1 Audit sign-off._

## 3. Active Operational Precautions

- **Local `main` pointer:** Always compare production against `origin/main` (`e050c1a15f60b10476bd3b1f55c5f23e7da3a24d`), not any stale local `main` ref, until fast-forwarded with Owner-authorised publication.
- **External `template/neutral` worktree lock:** A pre-existing prunable worktree entry references `template/neutral` (`106d54ef`). Per §5.3–5.4, never run `git worktree` or touch paths outside `<project-root>` without explicit written Owner authorisation; branch `M-03` work from commit `106d54ef8ed3315432265e8892ad12d235d43d25` as `wo/005-neutral-template-sync`.
- **`.temp/` hygiene:** Pre-migration scratch files in `.temp/` remain untracked; Executors in `M-02+` must clear transient `.temp/` artefacts prior to Stage 5 closure submission.
