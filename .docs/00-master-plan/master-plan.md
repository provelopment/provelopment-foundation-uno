---
id: MASTER-PLAN
status: Active — Owner sealing on hold
owner: MCA-Tier1
baseline_commit: f218174935c2525c8dbc8db15051404ff28110a4
updated_at: 2026-12-16
---

# Master Plan — Foundation Uno: presentation, portable hosting and controlled Railway migration

## Governing Direction

Make Uno runnable on a standard Node host without either platform's account, SDK or environment markers. Target **Railway Websites → Server** for the hosted demonstration, not a static export. Retain Vercel as a fallback candidate; M-07 requires a verified, rehearsed fallback before cutover and preserves it until the Owner authorises release. If Vercel cannot qualify, cutover requires a separately Owner-approved and rehearsed alternative. Follow [ADR-005](../01-architecture/adrs/ADR-005-portable-hosting.md) for the programme-specific interpretation of procedure §§6.1, 6.4 and 9. No hosting vendor becomes an EFS authority or prerequisite for ordinary authoring, tests or distribution.

EP may plan the entire programme now, including read-only hosting discovery alongside M-05. Execution is sequential against accepted inputs. This plan does not authorise spending, service creation, connecting repositories, activation, DNS/TLS changes, traffic transfer, provider retirement, release tagging or sealing. Each external operation requires a named operator and written Owner authority for that scope. The former Vercel publication path is not authority for a Railway deployment.

Deliver **Facet → Site → Page → Language** as four independent, cascading selectors in the reusable Uno shell. Default each to visible when there are multiple eligible choices. Auto-select a sole option without a dropdown. A designer can hide any combination per Page without changing route authority. Never put locations in the Facet list or Sites in the Page list.

Author the demonstration installation's Facets in this order: **Uno Project**, **Uno demo**, **Demo Business 1**, **Demo Business 2**. Selecting Demo Business 1 exposes its locations only in Site. Selecting a Site scopes Page; selecting a Page scopes Language. These names and inventories are deployment data, not platform constants.

Meet or exceed [legacy Demo 1](https://demo-1.provelopment.com/ww/en) in function, look and feel, and visitor flow. Include a prominent localized notice at the top of **every demo Page**, independent of selector visibility. The notice is mandatory authored demo content, never a core template feature. Provide designer-configurable top or bottom menu bar placement and the same legacy sidebar artwork on the demos. Preserve one primary navigation landmark, accessible no-script use, ordinary authoring and neutral branding.

Follow the [procedure](../operating-procedure.md), [architecture contract](../01-architecture/architecture.md) and [ADR-004](../01-architecture/adrs/ADR-004-demo-presentation-authority.md). This Owner direction replaces the three-control design in [ADR-003](../01-architecture/adrs/ADR-003-demo-header-context.md) and qualifies the bottom-only bar and flat Site switch in [ADR-002](../01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md). Keep one Entity, three configuration authorities, inward dependencies and server rendering. No inferred counterparts, hardcoded demo inventories, per-business CSS, new assurance framework or tests of tests.

The baseline above pins the planning input, not a release. The [historical Gate 4 audit](../05-audits/reports/AUD-M04-sealing.md) stands only for its audited inputs. Do not alter closed archives or reuse prior sign-offs or digests. Keep transmitting integrations OFF. No documentation deployment or worktree operation is authorised by this plan.

## Active Burn-Down Milestones & Audit Gates

| Milestone | Title | Audit gate | Status | Specification |
| --- | --- | --- | --- | --- |
| M-05 | Demo header and candidate reconciliation | Independent corrective audit | Open; planning only, no EX authority | [M-05](milestones/M-05-demo-header.md) |
| M-06 | Portable Node runtime, refreshed candidate pair and Railway staging | Independent readiness audit | Discovery now; execution after M-05 acceptance | [M-06](milestones/M-06-portable-hosting.md) |
| M-07 | Controlled production migration and recovery | Independent migration audit | Blocked on M-06, healthy rollback and Owner go/no-go | [M-07](milestones/M-07-railway-cutover.md) |
| Release | Live acceptance, provider retirement decision and sealing | Stage 8 — human Owner | Hold through M-07 and MCA disposition | [Remaining evidence](../state-ledger.md) |

## Progression Sequence

1. **Bound the work — MCA → EP.** ADR-004 and ADR-005 record the §8 architecture dispositions. EP reconciles the [ledger](../state-ledger.md) to those decisions, confirms proposed IDs on both live queues and archives, completes the authorised rendered comparison and pins the four qualified Facet mappings, routes, authored content, eligible options and fallback cases. Resolve missing evidence before drafting. For each slice use a [14-section order](../templates/work-order-template.md), pinned base and exact whitelist. REV approves before EX starts and reviews paths first at closure, enforcing the two-cycle limit.
2. **Deliver and verify the visitor experience.** `WO-STD-008` (cascade, graph and demo content) remains Escalated. Under the [M-05 MCA ruling](milestones/M-05-demo-header.md#mca-stage-5-disposition--2026-12-16), EP confirms class, ID and base and drafts a separate report-only verification order (proposed 008b) against unchanged `d5537ab`. Independent Stage 3 approval → fresh verification → independent Stage 5 corrective closure → REV-only reassessment and closure of 008. No further 008 EX cycle. `WO-STD-008a` stays blocked until then; it delivers menu placement, legacy icons and integrated visual/interaction parity against the milestone matrix. Pin each accepted implementation separately from its archive commit. No flat fallback UI or visual equivalence claim based on unit tests alone.
3. **Reconcile the actual neutral candidate — WO-STD-009.** Only after both presentation orders close, EP verifies live refs, obtains named Owner asset disposition and scopes the actual residual diff against the final accepted platform SHA. Repeat Stages 2–5. Preserve neutral declarations and branding; propagate generic runtime and test changes only where missing. REV alone resolves the active 005 discrepancy after proving provenance. Stop on unexpected divergence rather than overwrite a lineage.
4. **Prove the pair before 009 closure.** EX records raw verification on both pinned trees, zero unexplained parity differences, exact neutral public inventory and two matching packages from one pinned input. Record branch, code, governance, deployment, tag and release identities separately, including verified absence. Any changed input invalidates the affected evidence. REV requires reproducible results before closure.
5. **Commission corrective assurance — Stages 6–7.** After the verification order, 008, 008a and 009 all close, commission an independent AUD session from Git history, immutable orders and committed reports. Require a new M-05 report covering browser evidence, parity, release reproducibility, licensing, provenance and regression results. Critical or Major findings block progression. MCA assigns bounded corrections, requires re-audit of affected evidence and records disposition before sign-off. EP/REV reconcile the ledger; MCA removes only completed scope from this plan.
6. **M-05 checkpoint.** Obtain Owner visual acceptance of the identified candidate on an authorised render. Do not seal or require a new Vercel production release to proceed. Carry the accepted pair, comparison record and digest into M-06 as baselines only.
7. **M-06 — 010 → 011 → 012.** Resolve hosting assumptions and prove provider-free operation; refresh both trees and package evidence; then, only after written staging and budget approval, prove a pinned dynamic Railway Website under a separate origin. Rehearse recovery. Independent AUD reviews the readiness dossier, MCA disposes findings, Owner accepts readiness separately from production authority.
8. **M-07 — 013 → 014.** Freeze the approved candidate. Verify the working fallback and cutover plan, secure written DNS, traffic and rollback authority, and move only the approved Uno host. Observe, recover on breach, or prove stable service. Require independent migration audit and MCA sign-off. If code, dependencies, packaging or deployment inputs change, reopen affected evidence under a new order, not a closed archive.
9. **Stage 8 — Owner only.** Present the actual production deployment identity, final pair, digest, audit dispositions and live visual comparison. Obtain acceptance and a separate decision on retaining or retiring Vercel after the recovery window. Public tagging and final sealing each require explicit authority. No automatic teardown, publication or seal.