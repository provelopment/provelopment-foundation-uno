---
id: MASTER-PLAN
status: Active — Owner sealing on hold
owner: MCA-Tier1
baseline_commit: 0813e3b1457ac1a418b273f973fa7573efaf9170
updated_at: 2026-12-15
---

# Master Plan — Foundation Uno demo header, neutral parity and release

## Governing Direction

Deliver one reusable shell. On explicitly designated demo Sites, expose **Facet → Page → Language** and the localized warning “This is a demo site, not a real business.” before business content. Keep ordinary Sites and the neutral starter unchanged in behaviour. Owners must be able to configure the experience without editing shared source or tests.

Follow the [procedure](../operating-procedure.md), [architecture contract](../01-architecture/architecture.md), [ADR-002](../01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md) and [ADR-003](../01-architecture/adrs/ADR-003-demo-header-context.md). [ADR-004](../01-architecture/adrs/ADR-004-demo-presentation-authority.md) specifies the remaining authority decisions for adoption. Keep one Entity, three configuration authorities, inward dependencies and server rendering. No inferred counterparts, hardcoded demo inventories, per-business CSS, new assurance framework or tests of tests.

The baseline above pins the planning input, not a release. The [historical Gate 4 audit](../05-audits/reports/AUD-M04-sealing.md) stands only for its audited inputs. Do not alter closed archives or reuse prior sign-offs or digests. Keep transmitting integrations OFF. No documentation deployment or worktree operation is authorised by this plan.

## Active Burn-Down Milestones & Audit Gates

| Milestone | Title | Audit gate | Status | Specification |
| --- | --- | --- | --- | --- |
| M-05 | Demo header and candidate reconciliation | Independent corrective audit | Open; planning only, no EX authority | [M-05](milestones/M-05-demo-header.md) |
| M-05 exit | Live acceptance and release | Stage 8 — human Owner | Hold until corrective audit and MCA disposition | [Remaining evidence](../state-ledger.md) |

## Progression Sequence

1. **Settle authority and scope — MCA → EP.** Before drafting, obtain isolated MCA adoption of ADR-004 under §8. EP verifies live platform and neutral queues, including archives, and completes the rendered comparison in M-05. Trace the declarations through qualified serving to the shell. Record observed gaps separately from requirements in the ledger. Both proposed IDs remain provisional until checked.
2. **Deliver header and warning together — WO-STD-008.** EP pins the starting SHA and exact file whitelist in the [14-section order](../templates/work-order-template.md). REV must approve at Stage 3 before EX begins. EX proves the six viewport/composition cases, destination and localization cases, and non-demo preservation. REV checks the raw path diff first, enforces the two-cycle limit and archives only on acceptance. Record the accepted platform code SHA separately from closure documentation.
3. **Reconcile the actual neutral candidate — WO-STD-009.** Only after 008 closes, EP verifies live refs, obtains named Owner asset disposition and scopes the actual residual diff against the accepted SHA. Repeat Stages 2–5. Preserve neutral declarations and branding; propagate generic runtime and test changes only where missing. REV alone resolves the active 005 discrepancy after proving provenance. Stop on unexpected divergence rather than overwrite a lineage.
4. **Prove the pair before 009 closure.** EX records raw verification on both pinned trees, zero unexplained parity differences, exact neutral public inventory and two matching packages from one pinned input. Record branch, code, governance, deployment, tag and release identities separately, including verified absence. Any changed input invalidates the affected evidence. REV requires reproducible results before closure.
5. **Commission corrective assurance — Stages 6–7.** After both closures, commission an independent AUD session from Git history, immutable orders and committed reports. Require a new M-05 report covering browser evidence, parity, release reproducibility, licensing, provenance and regression results. Critical or Major findings block progression. MCA assigns bounded corrections, requires re-audit of affected evidence and records disposition before sign-off. EP/REV reconcile the ledger; MCA removes only completed scope from this plan.
6. **Return to the Owner — Stage 8.** Present the accepted SHA pair, package digest, audit and verified live deployment identity. If live code differs, arrange only separately authorised publication of verified substantive work and recheck identity before visual acceptance. Obtain human visual acceptance, then explicit public tag and final seal authority. Neither audit passage nor a branch name releases the hold.