---
id: MASTER-PLAN
status: Active — Owner sealing on hold
owner: MCA-Tier1
baseline_commit: 2d926f6acc1b41458f6a964f4bd8dcc7dd8c6aa1
updated_at: 2026-12-15
---

# Master Plan — Uno demo correction and release reconciliation

## Governing Direction

The historical [Gate 4 audit](../05-audits/reports/AUD-M04-sealing.md) stands for the commits it examined. It does not certify the next candidate. Follow the [procedure](../operating-procedure.md) and [ADR-003](../01-architecture/adrs/ADR-003-demo-header-context.md). Keep transmitting integrations off.

## Active Burn-Down Milestones & Audit Gates

| Milestone | Title | Audit gate | Status | Specification |
| --- | --- | --- | --- | --- |
| M-05 | Demo header and candidate reconciliation | Independent corrective audit | Open; Stage 2 planning authorised | [M-05](milestones/M-05-demo-header.md) |

## Progression Sequence

1. EP records M-05 and the sealing hold in the ledger; verifies queue and reference behaviour. REV authorises the bounded header work order before EX edits.
2. Accept the platform header and disclosure together against the milestone browser matrix. Pin the accepted code SHA.
3. Reconcile actual refs, neutral assets, runtime parity, queue and package evidence; do not publish based on cached refs. EP/REV correct the ledger and MCA reconciles this plan against their verified evidence.
4. Independent AUD reports on the new pair; MCA reviews findings. Only then seek Owner live visual acceptance and separate authority to tag or seal. No prior checklist authorises deployment or worktree mutation.