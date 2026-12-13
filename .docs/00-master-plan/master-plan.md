---
id: MASTER-PLAN
status: Active
owner: MCA-Tier1
baseline_commit: c44e29c8cc113a233d1e79d5fc6d42304dbb31ce
gate1_audit_commit: 820f522c5fc59c964eee4d081be4bb1828addcf7
gate2_approved_platform_commit: f8e1747d6821692926e44c05e595ef3b3e2e77f0
gate2_audit_commit: a437907f40c46f619b01198883fbde7e63d46c89
production_commit: e050c1a15f60b10476bd3b1f55c5f23e7da3a24d
neutral_template_commit: 106d54ef8ed3315432265e8892ad12d235d43d25
updated_at: 2026-12-13
---

# Master Plan — Foundation Uno Completion, Neutral Synchronisation, and Release Sealing

This is the single authoritative, burn-down Master Plan for **Provelopment Foundation Uno** (`provelopment/provelopment-foundation-uno`), maintained by the **Master Chief Architect (MCA — Tier 1)** under the [Project Operating Procedure](../operating-procedure.md) and protected by the [Architecture Contract](../01-architecture/architecture.md) (which serves as the repository's `BLUEPRINT.md` equivalent; see [ADR-001](../01-architecture/adrs/ADR-001-governance-and-workflow-migration.md)).

Active governance operates strictly on a **burn-down basis**: only remaining open milestones, audit gates, and planned work-order tracks appear here.
- **Milestone `M-01` (Gate 1: Governance & Workflow Migration):** Passed independent audit ([`AUD-M01-gate1.md`](../05-audits/reports/AUD-M01-gate1.md)) and burned down into Git history (`4398d606`); residual items `AUD-M01-03..06` closed in `WO-LTW-000`.
- **Milestone `M-02` (Gate 2: Presentation & Shared Navigation Completion):** All 6 work orders (`WO-LTW-000`, `WO-STD-001`, `WO-LTW-002a`, `WO-STD-002`, `WO-STD-003`, `WO-STD-004`) closed and archived; **Gate 2 Independent Audit PASSED** ([`AUD-M02-gate2.md`](../05-audits/reports/AUD-M02-gate2.md) at `a437907f`, platform tree `f8e1747d`) and signed off by MCA ([ADR-002](../01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md)). Only the Human Owner live visual review checkpoint on `uno.provelopment.com` remains before `M-02` burns down completely.

---

## 1. Repository Baseline & Branch Topology

| Surface | Branch / Ref | Commit SHA | Verified State |
| --- | --- | --- | --- |
| **Assurance Integration Branch** | `work/uno-assurance` | Platform target `f8e1747d6821692926e44c05e595ef3b3e2e77f0` (Gate 2 audited at `a437907f`) | Gate 2 `PASS` & MCA signed off (`20/20` local gates green, `758/758` HTTP checks, `2007/2007` Vitest tests, real-Chromium mobile/desktop geometry verified, 33 secondary demo Pages refined); qualified for Owner-authorised `main`/Vercel publication and `M-03` neutral template synchronisation. |
| **Published Production** | `origin/main` | `e050c1a15f60b10476bd3b1f55c5f23e7da3a24d` | Live Vercel deployment (`uno.provelopment.com`); untouched pending Owner-authorised fast-forward / merge of Gate 2–signed candidate. *(Reconcile stale local `main` ref strictly via fast-forward to `origin/main` first.)* |
| **Neutral Starter Template** | `template/neutral` | `106d54ef8ed3315432265e8892ad12d235d43d25` | Clean 1-Entity, 1-Facet (`foundation`), 1-Site (`main`), 3-Page (`Home`/`About`/`Components`) starter carved from `e050c1a1`; ready for `M-03` (`WO-STD-005` on `wo/005-neutral-template-sync`). |

---

## 2. Non-Negotiable Architectural & Delivery Invariants

1. **One-Entity EFS & Hexagonal Purity:** `Installation -> 1 Entity -> 1..* Facets -> 1..* Sites -> 1..* Pages -> 1..* full-locale representations`. Pure framework/Node-free `src/core/**`, adapter-free `src/application/**`, confined IO `src/adapters/**`, inert server shell `src/components/**`, thin route composition `src/app/**` and `src/config/**`.
2. **Generic Platform vs. Authored Content ([ADR-002](../01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md)):** Every visual and navigation improvement must live in generic shared components/CSS or valid authored `deployment/` JSON/configuration. **Zero bespoke per-Site CSS overrides, zero hardcoded demo Facet/Site/Page IDs, zero multi-Entity Hub/Spoke constructs, and zero arbitrary Site/locale cardinality ceilings.**
3. **Zero "Tests on Tests":** New or updated tests may assert only real production contracts, runtime security, boundary invariants, and user-facing rendering behaviour. Meta-tests, source-text audits of test scripts, and demo-inventory acceptance gates are strictly prohibited.
4. **Strict Separation of `.docs/` and `docs/`:** `.docs/` is internal burn-down governance (excluded from CI triggers and Vercel uploads, omitted from release packages). `docs/` is tested, packaged public product documentation (`pnpm test:docs`, `scripts/package-release.mjs`) and must never be added to CI `paths-ignore`.
5. **Local-First Verification & Transmitting Integrations OFF:** Every slice must pass local `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and applicable targeted suites on dedicated `wo/<id>-<slug>` branches before integration. Outbound mail, webhooks, live credentials, DNS mutations, force-pushes, and `git worktree` mutations remain strictly OFF / prohibited without separate written Owner authorisation.
6. **Owner Sealing Authority:** Production `main` publication, live web visual acceptance, public release tagging, live provider activation, and final repository sealing belong exclusively to the human repository Owner (Stage 8).

---

## 3. Active Burn-Down Milestones & Calibrated Audit Gates

| Milestone | Title | Audit Gate | Status | Authorised / Planned Work-Order Tracks | Specification |
| --- | --- | --- | --- | --- | --- |
| `M-02` | Presentation & Shared Navigation Completion | **Gate 2:** Presentation & Shared Nav (`PASSED` — `AUD-M02-gate2.md`) | **`Gate 2 Signed Off` (Awaiting Owner Live Review)** | _Zero engineering WOs remaining._ Pending Owner-authorised `main`/Vercel publication & live visual review on `uno.provelopment.com` prior to `M-03` closure. | [M-02-presentation-and-shared-nav.md](milestones/M-02-presentation-and-shared-nav.md) |
| `M-03` | Neutral Template Synchronisation | **Gate 3:** Neutral Template Sync | **`Ready` (Pre-Cleared by MCA for Stage 2 `EP`)** | `WO-STD-005` (Byte-identical platform sync of `f8e1747d` onto `106d54ef` neutral starter excluding `public/brand/ashcombe-*.svg`, `.docs/` scaffold sync, + full neutral verification) | [M-03-neutral-template-sync.md](milestones/M-03-neutral-template-sync.md) |
| `M-04` | Final Sealing & Release Readiness | **Gate 4:** Final Sealing & Release | `Open` (blocked on Gate 3 sign-off & Owner live review) | `WO-STD-006` (Release packaging, Apache-2.0 provenance, security & live HTTP dossier) -> Gate 4 Sealing Audit -> Stage 8 Owner Sealing | [M-04-final-sealing-and-release.md](milestones/M-04-final-sealing-and-release.md) |

---

## 4. Remaining Critical-Path Progression Sequence

```text
[M-02 Gate 2 PASSED (AUD-M02-gate2) & MCA Stage 7 Signed Off (ADR-002)]
                                  |
         +------------------------+------------------------+
         | (Owner Checkpoint)                              | (MCA Pre-Cleared M-03 Track)
         v                                                 v
[Qualified Main/Vercel Publication]       [M-03 Stage 2: EP Authors WO-STD-005 & Updates state-ledger.md]
[Owner Live Review on uno.provelopment.com]                |
         \                                                 v
          \                               [REV Stage 3 -> EX on wo/005-* from 106d54ef -> REV Stage 5]
           \                                               |
            +---------------------+------------------------+
                                  |
                                  v
            [Gate 3 Audit (AUD-M03-gate3) & MCA Stage 7 Burn-Down of M-02 + M-03]
                                  |
                                  v
            [M-04: WO-STD-006 Release Dossier & Queue Burn-Down]
                                  |
                                  v
            [Gate 4 Sealing Audit (AUD-M04-sealing)] ---> [Stage 8 Owner Sealing]
```

1. **Owner Live Visual Review Checkpoint (`M-02` Stage 8 Checkpoint):** With Gate 2 audited (`AUD-M02-gate2.md`) and signed off by MCA, the Owner either (a) authorises publishing the `f8e1747d` candidate to `main` / Vercel for live review on `uno.provelopment.com` now (allowing `M-02` to burn down immediately upon acceptance), or (b) directs Execution Planner (`EP — Tier 2`) to proceed with `M-03` (`WO-STD-005`) while completing live review on `uno.provelopment.com` prior to `M-03` closure.
2. **Neutral Template Synchronisation (`M-03` — Pre-Cleared for Stage 2 `EP`):** `EP` updates `.docs/state-ledger.md` and authors 14-section Standard Work Order `WO-STD-005-neutral-template-sync.md` in `.docs/02-work-orders/active/`. `WO-STD-005` passes Stage 3 `REV` review, branches `wo/005-neutral-template-sync` from `106d54ef8ed3315432265e8892ad12d235d43d25`, retires `.documents/` for `.docs/`, carries every non-`deployment/` file from `f8e1747d` except demo-only `public/brand/ashcombe-*.svg`, keeps all 12 neutral `deployment/` files free of demo content, passes all local suites, and undergoes Gate 3 audit (`AUD-M03-gate3.md`).
3. **Final Sealing & Release (`M-04`):** `WO-STD-006` validates deterministic release packaging (`scripts/package-release.mjs`, `pnpm test:distribution`), Apache-2.0 notices, zero high/critical advisories, and live Vercel HTTP/security headers. Active `.docs/` queues burn down to empty, `AUD` delivers `.docs/05-audits/reports/AUD-M04-sealing.md`, and the dossier is handed to the Owner for Stage 8 final acceptance and Git tag sealing.
