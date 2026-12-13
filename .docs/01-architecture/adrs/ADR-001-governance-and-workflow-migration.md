---
id: ADR-001
title: Migrate Governance to 5-Role .docs Burn-Down Model
status: Accepted
date: 2026-12-12
author: MCA-Tier1
baseline_commit: c44e29c8cc113a233d1e79d5fc6d42304dbb31ce
---

# ADR-001: Migrate Governance to 5-Role `.docs/` Burn-Down Model

## Context

Provelopment Foundation Uno previously operated under a two-role (`docs/mca-ia`) workflow with eight fixed files inside `.documents/`, including a cumulative prose changelog (`.documents/plan/history/accepted.md`) and a single overwritten execution report. Driving Foundation Uno from technical candidate `c44e29c8` through real-browser presentation verification, neutral-template synchronisation (`106d54ef`), and Owner sealing requires strict role separation, file-whitelisted work orders, a 2-cycle rework circuit breaker, independent Git-based milestone audits, and burn-down documentation discipline.

## Decision

1. **Adopt the 5-Role Operating Model & Model Tier Configuration:**
   - **Tier 1 (`Gemini 4 Carbon`):** Master Chief Architect (`MCA`) and independent Auditor (`AUD`), operating in isolated sessions.
   - **Tier 2 (`Gemini 4 Neon`):** Execution Planner (`EP`) and diff-first Reviewer (`REV`).
   - **Tier 3 (`DeepSeek 4.1 Flash`):** File-bounded Executor (`EX`) operating on `wo/<id>-<slug>` branches.
2. **Replace `.documents/` with `.docs/` Burn-Down Governance:**
   - Retire `.documents/**` and `docs/mca-ia` from active tracking (preserving historical records in Git).
   - Establish `.docs/` (`operating-procedure.md`, `00-master-plan/`, `01-architecture/`, `02-work-orders/{active,archive}/`, `03-execution/reports/`, `04-reviews/reports/`, `05-audits/reports/`, `templates/`, `state-ledger.md`).
   - Active governance files (`master-plan.md`, `milestones/*.md`, `state-ledger.md`) hold **only remaining open work** and burn down to empty at milestone/project closure. Cumulative prose changelogs (`accepted.md`) are permanently prohibited.
3. **Canonical Architecture Asset Mapping (`BLUEPRINT.md` -> `.docs/01-architecture/architecture.md`):**
   - Where `.docs/operating-procedure.md` (§3.1, §8, §11) refers generically to `BLUEPRINT.md`, the authoritative protected asset in Foundation Uno is [`.docs/01-architecture/architecture.md`](../architecture.md), supplemented by the tested public specialist contracts under `docs/architecture/*.md`. Neither may be altered without explicit MCA authorisation and an ADR.
4. **Strict Separation of `.docs/` and `docs/`:**
   - `.docs/` is internal governance: excluded from remote CI triggers (`paths-ignore`), excluded from Vercel CLI uploads (`.vercelignore`), and excluded from standalone release archives (`scripts/package-release.mjs`).
   - `docs/` is public product documentation: continuously verified by `pnpm test:docs` and `scripts/verify-bootstrap.mjs`, packaged by `scripts/package-release.mjs`, and **never** added to CI `paths-ignore`.
5. **Toolchain & CI Controls:**
   - Exclude `.temp/` and `.working-trees/` across `.gitignore`, `.vercelignore`, `tsconfig.json`, `eslint.config.mjs`, and Vitest (`package.json`).
   - Enforce top-level workflow `concurrency` (`cancel-in-progress: true`), `timeout-minutes: 10`, and `paths-ignore` in `.github/workflows/verify-bootstrap.yml` and `.github/workflows/verify-u01.yml`.
   - **Protected Integration Branch Authorisation (`AUD-M01-02`):** `work/uno-assurance` is explicitly authorised alongside `main` in `on.push.branches` as the repository's pre-sealing integration branch so accepted milestone integration candidates receive full hosted two-host verification prior to `main` publication. All individual work-order execution remains isolated on local `wo/<id>-<slug>` branches (never pushed unverified, and never added to `on.push.branches`).

## Gate 1 Audit Sign-Off & Finding Disposition (`AUD-M01-gate1`)

Independent Gate 1 Audit (`.docs/05-audits/reports/AUD-M01-gate1.md`, commit `820f522c5fc59c964eee4d081be4bb1828addcf7`) returned **`PASS`** (`0 Critical`, `0 Major`, `2 Moderate`, `3 Minor`, `1 Observation`). MCA Stage 7 disposition:

- **`AUD-M01-01` (`Moderate` — Closed in Stage 7):** All 15 relative product-doc links in `.docs/01-architecture/architecture.md:180-183` updated from `../` to `../../` and verified to resolve cleanly against repository root.
- **`AUD-M01-02` (`Moderate` — Closed in Stage 7):** Resolved in Decision §5 above by formally designating `work/uno-assurance` as the pre-sealing integration branch alongside `main`, with optional draft-PR job suppression included in routine maintenance `WO-LTW-000`.
- **`AUD-M01-03`, `AUD-M01-04`, `AUD-M01-05` (`Minor` — Non-blocking):** Scheduled into bounded Lightweight Work Order `WO-LTW-000` under `M-02` (`review-report-template.md` Stage 3/5 states & `class`/`status` frontmatter, `.docs/operating-procedure.md` example harmonisation, and `verify-bootstrap.mjs` `.docs*` prefix/dedup polish) so modifications occur within `EP`/`EX`/`REV` RBAC boundaries.
- **`AUD-M01-06` (`Observation`):** Carried forward in `M-02`..`M-04` work-order hygiene constraints (`.temp/` pre-closure sanitisation and hosted `windows-2025` timeout monitoring).

## Observations & Operational Notes

- **CI Timeout Observation (`verify-u01.yml`):** Both workflows enforce `timeout-minutes: 10` per §6.3 of the Project Operating Procedure. Historical commit `c2449d3` recorded that full two-host matrix runs (`ubuntu-24.04` + `windows-2025`) executing Next.js production builds and Playwright suites previously required >10 minutes on hosted Windows runners prior to the `ba5f38d` meta-test cleanup. Local-first verification (§6.1) remains the primary gate; if hosted `windows-2025` runs of `verify-u01.yml` hit the 10-minute ceiling on valid PRs, MCA will record a bounded timeout calibration ADR with Owner concurrence rather than weakening test steps.

## Consequences

- `scripts/verify-bootstrap.mjs` and `tests/bootstrap.test.mjs` actively refuse `.documents/` reintroduction and verify the `.docs/` scaffold, `.temp`/`.working-trees` ignore rules, and secret/private-path hygiene.
- Every subsequent modification proceeds strictly through numbered work orders (`WO-STD-*`, `WO-LTW-*`, `WO-SPK-*`), diff-first Stage 5 reviews, and independent Gate 1–4 audits.
