---
id: MASTER-PLAN
status: Active — Owner sealing on hold
owner: MCA-Tier1
baseline_commit: e09a523a43c54ecd9a46ebab9470a491de98d82c
updated_at: 2026-12-15
---

# Master Plan — Foundation Uno: Facet → Site → Page → Language, navigation and release

## Governing Direction

Deliver **Facet → Site → Page → Language** as four independent, cascading selectors in the reusable Uno shell. Default each to visible when there are multiple eligible choices. Auto-select a sole option without a dropdown. A designer can hide any combination per Page without changing route authority. Never put locations in the Facet list or Sites in the Page list.

Author the demonstration installation's Facets in this order: **Uno Project**, **Uno demo**, **Demo Business 1**, **Demo Business 2**. Selecting Demo Business 1 exposes its locations only in Site. Selecting a Site scopes Page; selecting a Page scopes Language. These names and inventories are deployment data, not platform constants.

Meet or exceed [legacy Demo 1](https://demo-1.provelopment.com/ww/en) in function, look and feel, and visitor flow. Include a prominent localized notice at the top of **every demo Page**, independent of selector visibility. The notice is mandatory authored demo content, never a core template feature. Provide designer-configurable top or bottom menu bar placement and the same legacy sidebar artwork on the demos. Preserve one primary navigation landmark, accessible no-script use, ordinary authoring and neutral branding.

Follow the [procedure](../operating-procedure.md), [architecture contract](../01-architecture/architecture.md) and [ADR-004](../01-architecture/adrs/ADR-004-demo-presentation-authority.md). This Owner direction replaces the three-control design in [ADR-003](../01-architecture/adrs/ADR-003-demo-header-context.md) and qualifies the bottom-only bar and flat Site switch in [ADR-002](../01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md). Keep one Entity, three configuration authorities, inward dependencies and server rendering. No inferred counterparts, hardcoded demo inventories, per-business CSS, new assurance framework or tests of tests.

The baseline above pins the planning input, not a release. The [historical Gate 4 audit](../05-audits/reports/AUD-M04-sealing.md) stands only for its audited inputs. Do not alter closed archives or reuse prior sign-offs or digests. Keep transmitting integrations OFF. No documentation deployment or worktree operation is authorised by this plan.

## Active Burn-Down Milestones & Audit Gates

| Milestone | Title | Audit gate | Status | Specification |
| --- | --- | --- | --- | --- |
| M-05 | Demo header and candidate reconciliation | Independent corrective audit | Open; planning only, no EX authority | [M-05](milestones/M-05-demo-header.md) |
| M-05 exit | Live acceptance and release | Stage 8 — human Owner | Hold until corrective audit and MCA disposition | [Remaining evidence](../state-ledger.md) |

## Progression Sequence

1. **Bound the work — MCA → EP.** Complete §8 architecture adoption before execution. EP updates the [ledger](../state-ledger.md) to this scope, confirms proposed IDs on both live queues and archives, completes the rendered comparison and records the four qualified Facet mappings, eligible options and fallback cases. Resolve missing evidence before drafting. For each slice use a [14-section order](../templates/work-order-template.md), pinned base and exact whitelist. REV approves before EX starts and reviews paths first at closure, enforcing the two-cycle limit.
2. **Deliver and verify the visitor experience.** First, `WO-STD-008` delivers the four-level cascade, authored graph and demo content together. Then `WO-STD-008a` delivers menu placement, legacy icons and integrated visual/interaction parity against the milestone matrix. Pin each accepted implementation separately from its archive commit. No flat fallback UI or visual equivalence claim based on unit tests alone.
3. **Reconcile the actual neutral candidate — WO-STD-009.** Only after both presentation orders close, EP verifies live refs, obtains named Owner asset disposition and scopes the actual residual diff against the final accepted platform SHA. Repeat Stages 2–5. Preserve neutral declarations and branding; propagate generic runtime and test changes only where missing. REV alone resolves the active 005 discrepancy after proving provenance. Stop on unexpected divergence rather than overwrite a lineage.
4. **Prove the pair before 009 closure.** EX records raw verification on both pinned trees, zero unexplained parity differences, exact neutral public inventory and two matching packages from one pinned input. Record branch, code, governance, deployment, tag and release identities separately, including verified absence. Any changed input invalidates the affected evidence. REV requires reproducible results before closure.
5. **Commission corrective assurance — Stages 6–7.** After all three closures, commission an independent AUD session from Git history, immutable orders and committed reports. Require a new M-05 report covering browser evidence, parity, release reproducibility, licensing, provenance and regression results. Critical or Major findings block progression. MCA assigns bounded corrections, requires re-audit of affected evidence and records disposition before sign-off. EP/REV reconcile the ledger; MCA removes only completed scope from this plan.
6. **Return to the Owner — Stage 8.** Present the accepted SHA pair, package digest, audit and verified live deployment identity. If live code differs, arrange only separately authorised publication of verified substantive work and recheck identity before visual acceptance. Obtain human visual acceptance, then explicit public tag and final seal authority. Neither audit passage nor a branch name releases the hold.