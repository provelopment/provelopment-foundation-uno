---
id: MASTER-PLAN
status: Active
owner: MCA-Tier1
baseline_commit: c44e29c8cc113a233d1e79d5fc6d42304dbb31ce
production_commit: e050c1a15f60b10476bd3b1f55c5f23e7da3a24d
neutral_template_commit: 106d54ef8ed3315432265e8892ad12d235d43d25
updated_at: 2026-12-12
---

# Master Plan — Foundation Uno Completion, Neutral Synchronisation, and Release Sealing

This is the single authoritative, burn-down Master Plan for **Provelopment Foundation Uno** (`provelopment/provelopment-foundation-uno`), maintained by the **Master Chief Architect (MCA — Tier 1)** under the [Project Operating Procedure](../operating-procedure.md) and protected by the [Architecture Contract](../01-architecture/architecture.md) (which serves as the repository's `BLUEPRINT.md` equivalent; see [ADR-001](../01-architecture/adrs/ADR-001-governance-and-workflow-migration.md)).

Active governance operates strictly on a **burn-down basis**: only remaining open milestones, audit gates, and planned work-order tracks appear here. Completed cleanup, prior assurance cycles, and retired `.documents/` records live permanently in Git history.

---

## 1. Repository Baseline & Branch Topology

| Surface | Branch / Ref | Commit SHA | Verified State |
| --- | --- | --- | --- |
| **Technical Candidate** | `work/uno-assurance` | `c44e29c8cc113a233d1e79d5fc6d42304dbb31ce` (`96f601b5` doc head prior to M-01) | Contains initial shared two-region header, persistent bottom bar, unbounded Site switcher, optional `site.label` dictionary key, introduction Website Directory, and 7 rebuilt business Home pages (24 product/doc files over `e050c1a1`), awaiting real-browser visual verification, unit coverage for new planner logic, secondary page review, and Gate 2 audit. |
| **Published Production** | `origin/main` | `e050c1a15f60b10476bd3b1f55c5f23e7da3a24d` | Live Vercel deployment (`uno.provelopment.com`); untouched during M-01 governance transition. *(Note: reconcile stale local `main` ref fast-forward to `origin/main` before any M-02 publication comparison.)* |
| **Neutral Starter Template** | `template/neutral` | `106d54ef8ed3315432265e8892ad12d235d43d25` | Clean 1-Entity, 1-Facet (`foundation`), 1-Site (`main`), 3-Page (`Home`/`About`/`Components`) starter carved from `e050c1a1`; held untouched until M-02 passes Gate 2 and live Owner review. |
| **Legacy Governance** | `docs/mca-ia` | `f59e3a6b9a243b6ff2702ee527514caaa0bd65b0` | Retired and superseded by `.docs/` on active branches ([ADR-001](../01-architecture/adrs/ADR-001-governance-and-workflow-migration.md)). |

---

## 2. Non-Negotiable Architectural & Delivery Invariants

1. **One-Entity EFS & Hexagonal Purity:** `Installation -> 1 Entity -> 1..* Facets -> 1..* Sites -> 1..* Pages -> 1..* full-locale representations`. Pure framework/Node-free `src/core/**`, adapter-free `src/application/**`, confined IO `src/adapters/**`, inert server shell `src/components/**`, thin route composition `src/app/**` and `src/config/**`.
2. **Generic Platform vs. Authored Content ([ADR-002](../01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md)):** Every visual and navigation improvement must live in generic shared components/CSS or valid authored `deployment/` JSON/configuration. **Zero bespoke per-Site CSS overrides, zero hardcoded demo Facet/Site/Page IDs, zero multi-Entity Hub/Spoke constructs, and zero arbitrary Site/locale cardinality ceilings.**
3. **Zero "Tests on Tests":** New or updated tests may assert only real production contracts, runtime security, boundary invariants, and user-facing rendering behaviour. Meta-tests, source-text audits of test scripts, and demo-inventory acceptance gates are strictly prohibited.
4. **Strict Separation of `.docs/` and `docs/`:** `.docs/` is internal burn-down governance (excluded from CI triggers and Vercel uploads, omitted from release packages). `docs/` is tested, packaged public product documentation (`pnpm test:docs`, `scripts/package-release.mjs`) and must never be added to CI `paths-ignore`.
5. **Local-First Verification & Transmitting Integrations OFF:** Every slice must pass local `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and applicable targeted suites on dedicated `wo/<id>-<slug>` branches before push. Outbound mail, webhooks, live credentials, DNS mutations, force-pushes, and `git worktree` mutations remain strictly OFF / prohibited without separate written Owner authorisation.
6. **Owner Sealing Authority:** Live web visual acceptance, public release tagging, live provider activation, and final repository sealing belong exclusively to the human repository Owner (Stage 8).

---

## 3. Active Burn-Down Milestones & Calibrated Audit Gates

| Milestone | Title | Audit Gate | Status | Planned Work-Order Tracks | Specification |
| --- | --- | --- | --- | --- | --- |
| `M-01` | Governance & Workflow Migration | **Gate 1:** Governance Migration | `Submitted for Gate 1 Audit` | Baseline migration committed directly under Owner direction; ready for `AUD-M01-gate1` | [M-01-governance-migration.md](milestones/M-01-governance-migration.md) |
| `M-02` | Presentation & Shared Navigation Completion | **Gate 2:** Presentation & Shared Nav | `Open` (blocked on Gate 1 sign-off) | `WO-STD-001` (Site-switch & optional-key unit tests)<br>`WO-STD-002` (Real-browser geometry, reflow & shared CSS verification/fixes)<br>`WO-STD-003` (Secondary demo page families & regional composition polish)<br>`WO-STD-004` (Full regression proof & qualified live-review publication prep) | [M-02-presentation-and-shared-nav.md](milestones/M-02-presentation-and-shared-nav.md) |
| `M-03` | Neutral Template Synchronisation | **Gate 3:** Neutral Template Sync | `Open` (blocked on Gate 2 + Owner live review) | `WO-STD-005` (Byte-identical platform sync onto `106d54ef` neutral starter + neutral verification) | [M-03-neutral-template-sync.md](milestones/M-03-neutral-template-sync.md) |
| `M-04` | Final Sealing & Release Readiness | **Gate 4:** Final Sealing & Release | `Open` (blocked on Gate 3 sign-off) | `WO-STD-006` (Release packaging, Apache-2.0 provenance, security & live HTTP dossier) -> Gate 4 Sealing Audit -> Stage 8 Owner Sealing | [M-04-final-sealing-and-release.md](milestones/M-04-final-sealing-and-release.md) |

---

## 4. Critical-Path Progression Sequence

```text
[M-01 Committed]
       |
       v
[Gate 1 Audit (AUD)] ---> [MCA Stage 7 Burn-Down of M-01 & M-02 Authorisation]
                                  |
                                  v
                    [EP Authors WO-STD-001..004] ---> [REV Stage 3 Approval]
                                                              |
                                                              v
                                            [EX Implements on wo/00X-* & REV Closes]
                                                              |
                                                              v
                                            [Gate 2 Audit (AUD) & MCA Sign-Off]
                                                              |
                                                              v
                                     [Qualified Main/Vercel Publication & Owner Live Review]
                                                              |
                                                              v
                                     [M-03: WO-STD-005 Neutral Sync] ---> [Gate 3 Audit (AUD)]
                                                                                  |
                                                                                  v
                                     [M-04: WO-STD-006 Release Dossier & Queue Burn-Down]
                                                                                  |
                                                                                  v
                                     [Gate 4 Sealing Audit (AUD)] ---> [Stage 8 Owner Sealing]
```

1. **Gate 1 Assurance (`M-01`):** Independent Auditor (`AUD — Tier 1`) inspects the committed `M-01` migration diff against Section 9 Gate 1 criteria and emits `.docs/05-audits/reports/AUD-M01-gate1.md`. Upon `PASS`, MCA burns down `M-01` and authorises Execution Planner (`EP — Tier 2`) to initiate Stage 2 for `M-02`.
2. **Presentation & Shared Navigation Completion (`M-02`):** EP authors bounded Standard Work Orders (`WO-STD-001`..`WO-STD-004`) to harden and visually verify the `c44e29c8` presentation candidate in real headless Chromium across viewports/compositions, complete secondary page family polish, and pass Gate 2 audit before qualified `main`/Vercel publication for live Owner visual review.
3. **Neutral Template Synchronisation (`M-03`):** Only after Gate 2 passes and the Owner accepts the live presentation direction on `uno.provelopment.com`, `WO-STD-005` carries the exact approved non-`deployment/` platform files onto `106d54ef` (`template/neutral` lineage) while keeping all 12 neutral `deployment/` files strictly free of demo branding, copy, or assets, followed by Gate 3 audit.
4. **Final Sealing & Release (`M-04`):** `WO-STD-006` validates deterministic release packaging (`scripts/package-release.mjs`, `pnpm test:distribution`), Apache-2.0 notices, zero high/critical advisories, and live Vercel HTTP/security headers. Active `.docs/` queues burn down to empty, `AUD` delivers `.docs/05-audits/reports/AUD-M04-sealing.md`, and the dossier is handed to the Owner for Stage 8 final acceptance and Git tag sealing.
