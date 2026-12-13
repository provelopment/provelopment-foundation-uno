---
id: MASTER-PLAN
status: Active
owner: MCA-Tier1
baseline_commit: c44e29c8cc113a233d1e79d5fc6d42304dbb31ce
gate1_audit_commit: 820f522c5fc59c964eee4d081be4bb1828addcf7
gate2_audit_commit: a437907f40c46f619b01198883fbde7e63d46c89
gate3_audit_commit: edfe22159e266998fbc5ca8b555707bc32f23318
platform_code_commit: 984eeb4ae87cf0c676fce663db60eacf537f9d24
neutral_candidate_commit: d54c204f77a938b75ab0a5fb6fc123c0bc71306d
production_commit: e050c1a15f60b10476bd3b1f55c5f23e7da3a24d
neutral_template_commit: 106d54ef8ed3315432265e8892ad12d235d43d25
updated_at: 2026-12-13
---

# Master Plan — Foundation Uno Completion, Neutral Synchronisation, and Release Sealing

This is the single authoritative, burn-down Master Plan for **Provelopment Foundation Uno** (`provelopment/provelopment-foundation-uno`), maintained by the **Master Chief Architect (MCA — Tier 1)** under the [Project Operating Procedure](../operating-procedure.md) and protected by the [Architecture Contract](../01-architecture/architecture.md) (which serves as the repository's `BLUEPRINT.md` equivalent; see [ADR-001](../01-architecture/adrs/ADR-001-governance-and-workflow-migration.md)).

Active governance operates strictly on a **burn-down basis**: only remaining open milestones, audit gates, and planned work-order tracks appear here.
- **Milestone `M-01` (Gate 1: Governance & Workflow Migration):** Passed independent audit ([`AUD-M01-gate1.md`](../05-audits/reports/AUD-M01-gate1.md)) and burned down into Git history (`4398d606`).
- **Milestone `M-02` (Gate 2: Presentation & Shared Navigation Completion):** All 6 engineering work orders closed and archived; **Gate 2 Independent Audit PASSED** ([`AUD-M02-gate2.md`](../05-audits/reports/AUD-M02-gate2.md) at `a437907f`) and signed off by MCA ([ADR-002](../01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md)); Stage 8 Owner live visual review on `uno.provelopment.com` tracked into `M-04` / Stage 8 Owner Sealing.
- **Milestone `M-03` (Gate 3: Neutral Template Synchronisation):** All 3 work orders (`WO-LTW-005a`, `WO-LTW-005b`, `WO-STD-005`) closed and archived; **Gate 3 Independent Audit PASSED** ([`AUD-M03-gate3.md`](../05-audits/reports/AUD-M03-gate3.md) at `edfe2215`) on independent neutral candidate `wo/005-neutral-template-sync` (`d54c204f77a938b75ab0a5fb6fc123c0bc71306d`, `0`-byte non-`deployment/` parity diff, `0` demo pollution, `15/15` gates green); `M-03` burned down into Git history, with Owner fast-forward of `template/neutral` -> `d54c204f` queued for Stage 8 Owner Sealing.

---

## 1. Repository Baseline & Release-Candidate Branch Topology

| Surface | Branch / Ref | Commit SHA | Verified State |
| --- | --- | --- | --- |
| **Platform & 9-Site Demo Candidate** | `work/uno-assurance` | Code head `984eeb4ae87cf0c676fce663db60eacf537f9d24` (Gate 3 audit head `edfe2215`) | Gate 1, Gate 2, and Gate 3 `PASS`; `758/758` HTTP checks, `2007/2007` declaration-independent Vitest tests, real-Chromium geometry verified; ready for `M-04` (`WO-STD-006`) release packaging & sealing dossier. |
| **1-Site Neutral Starter Candidate** | `wo/005-neutral-template-sync` (from `template/neutral` `106d54ef`) | `d54c204f77a938b75ab0a5fb6fc123c0bc71306d` | Gate 3 `PASS` (`AUD-M03-gate3.md`): `0`-byte non-`deployment/` parity diff vs `984eeb4a`, `0` demo pollution, `162/162` HTTP checks, `2007/2007` Vitest tests; preserved intact for Stage 8 Owner fast-forward of `template/neutral`. |
| **Published Production** | `origin/main` | `e050c1a15f60b10476bd3b1f55c5f23e7da3a24d` | Live Vercel deployment (`uno.provelopment.com`); untouched pending Stage 8 Owner-authorised fast-forward / publication and live visual acceptance. |

---

## 2. Non-Negotiable Architectural & Delivery Invariants

1. **One-Entity EFS & Hexagonal Purity:** `Installation -> 1 Entity -> 1..* Facets -> 1..* Sites -> 1..* Pages -> 1..* full-locale representations`. Pure framework/Node-free `src/core/**`, adapter-free `src/application/**`, confined IO `src/adapters/**`, inert server shell `src/components/**`, thin route composition `src/app/**` and `src/config/**`.
2. **Generic Platform vs. Authored Content ([ADR-002](../01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md)):** Zero bespoke per-Site CSS overrides, zero hardcoded demo Facet/Site/Page IDs in `src/**` or verification suites, zero multi-Entity Hub/Spoke constructs, and zero arbitrary Site/locale cardinality ceilings.
3. **Zero "Tests on Tests":** Tests assert only real production contracts, runtime security, boundary invariants, and user-facing rendering behaviour.
4. **Strict Separation of `.docs/` and `docs/`:** `.docs/` is internal burn-down governance (excluded from CI triggers, Vercel uploads, and release archives). `docs/` is tested, packaged public product documentation (`pnpm test:docs`, `scripts/package-release.mjs`) and must never be added to CI `paths-ignore`.
5. **Local-First Verification & Transmitting Integrations OFF:** Outbound mail, webhooks, live credentials, DNS mutations, force-pushes, and `git worktree` mutations remain strictly OFF / prohibited without separate written Owner authorisation.
6. **Owner Sealing Authority:** Production `main` publication, `template/neutral` fast-forward, live web visual acceptance, public release tagging, live provider activation, and final repository sealing belong exclusively to the human repository Owner (Stage 8).

---

## 3. Active Burn-Down Milestones & Calibrated Audit Gates

| Milestone | Title | Audit Gate | Status | Authorised Work-Order Tracks | Specification |
| --- | --- | --- | --- | --- | --- |
| `M-02` | Presentation & Shared Navigation Completion | **Gate 2** (`PASSED` — `AUD-M02-gate2.md`) | **`Gate 2 Signed Off` (Stage 8 Owner Live Review Pending)** | _Zero engineering WOs remaining._ Converges with Stage 8 Owner `main`/Vercel publication & live visual review on `uno.provelopment.com`. | [M-02-presentation-and-shared-nav.md](milestones/M-02-presentation-and-shared-nav.md) |
| `M-04` | Final Sealing & Release Readiness | **Gate 4:** Final Sealing & Release | **`Active` (Authorised for Stage 2 `EP`)** | `WO-STD-006` (Release packaging `package-release.mjs` + `pnpm test:distribution`, Apache-2.0 provenance & `pnpm audit`, candidate + live HTTP/header/OFF-contact dossier, and `AUD-M03-01` `.temp/` + `docs/evidence/` sanitisation) -> Gate 4 Sealing Audit -> Stage 8 Owner Sealing | [M-04-final-sealing-and-release.md](milestones/M-04-final-sealing-and-release.md) |

---

## 4. Remaining Critical-Path Progression Sequence

```text
[M-04 Active: EP Authors WO-STD-006 + Updates state-ledger.md (burns down M-03)]
                                  |
                                  v
   [REV Stage 3 Approval] ---> [EX Executes WO-STD-006 on wo/006-* & Cleans .temp/ + /release/]
                                  |
                                  v
              [REV Stage 5 Closure & Archive of WO-STD-006 (Active Queue Empty)]
                                  |
                                  v
            [Gate 4 Independent Sealing Audit (AUD-M04-sealing.md)]
                                  |
                                  v
     [Stage 7 Final Active-Queue Burn-Down] ---> [Stage 8 Human Owner Publication, Live Review & Tag Sealing]
```
