---
id: M-01
title: Governance & Workflow Migration
gate: Gate 1
status: Submitted for Gate 1 Audit
owner: MCA-Tier1
baseline_commit: c44e29c8cc113a233d1e79d5fc6d42304dbb31ce
pre_migration_head: 96f601b5d9642b02b8fdc962ce411ef6fa8eebf1
---

# Milestone M-01 — Governance & Workflow Migration

## Objective

Complete and verify the repository migration from the legacy `.documents/` two-role (`docs/mca-ia`) model to the `.docs/` 5-role burn-down governance model defined in [`.docs/operating-procedure.md`](../../operating-procedure.md), while preserving all tested and packaged public product documentation under `docs/`.

## Implemented Scope Boundary (Baseline Alignment)

- **Governance Tree (`.docs/`):**
  - `.docs/operating-procedure.md` (repository-tailored Project Operating Procedure)
  - `.docs/00-master-plan/master-plan.md` and milestone specifications `M-01`..`M-04`
  - `.docs/01-architecture/architecture.md` (migrated durable architecture contract) and `ADR-001`, `ADR-002`
  - `.docs/state-ledger.md`, queue directories (`02-work-orders/{active,archive}`, `03-execution/reports`, `04-reviews/reports`, `05-audits/reports`), and all six standardised templates in `.docs/templates/`
- **Legacy Retirement & Root Entry Points:**
  - Removed all eight legacy `.documents/**` files from active tracking (historical provenance preserved in Git)
  - Updated `AGENTS.md` and `README.md` to reference `.docs/` and the 5-role operating model while retaining all durable public truth disclaimers
- **Toolchain Exclusions (§5.3 & §6.4):**
  - `.gitignore`: keeps `.docs/` trackable; excludes `/.temp/` and `/.working-trees/`
  - `.vercelignore`: excludes `.docs/`, `.temp/`, `.working-trees/`, `tests/`, and `.github/`
  - `tsconfig.json`: excludes `node_modules`, `.temp`, and `.working-trees`
  - `eslint.config.mjs`: ignores `.temp/**` and `.working-trees/**`
  - `package.json`: `vitest` excludes `**/.temp/**` and `**/.working-trees/**`
- **CI Workflow Controls (§6.2 & §6.3):**
  - `.github/workflows/verify-bootstrap.yml` and `.github/workflows/verify-u01.yml`: configured top-level `concurrency` (`${{ github.workflow }}-${{ github.ref }}`, `cancel-in-progress: true`), `timeout-minutes: 10`, and `paths-ignore` for `.docs/**`, `AGENTS.md`, `README.md`, `deployment/{efs,content,i18n}/**`, `deployment/*.config.json`, and `public/**`, while **deliberately retaining `docs/**`**
- **Validators & Packaging Alignment:**
  - `scripts/verify-bootstrap.mjs` and `tests/bootstrap.test.mjs`: enforce `.docs/` required files/directories, `.temp`/`.working-trees` ignore rules, credential/private-path screening across `.docs/` and `docs/`, and active refusal of `.documents/`
  - `tests/architecture/u01-boundaries.test.mjs`, `scripts/package-release.mjs`, `scripts/verify-u06-distribution.mjs`, and `next.config.ts`: updated from `.documents/` to `.docs/`

## Work-Order Manifest

| Work Order | Class | Status | Notes |
| --- | --- | --- | --- |
| Baseline Migration (Owner-directed) | Governance Baseline | `Submitted for Gate 1 Audit` | Executed directly under Owner migration instruction to bootstrap `.docs/`; subject to independent Tier 1 Gate 1 Audit (`AUD-M01-gate1.md`) prior to M-02 execution. |

## Acceptance Criteria (Gate 1 Audit Checklist)

1. `.documents/` is completely removed from active Git tracking (`git ls-files .documents` returns empty).
2. `pnpm test:bootstrap` (`tests/bootstrap.test.mjs` + `scripts/verify-bootstrap.mjs`) passes with zero issues and refuses synthetic `.documents/` reintroduction.
3. Toolchain exclusions for `.temp/` and `.working-trees/` are verified across `.gitignore`, `.vercelignore`, `tsconfig.json`, `eslint.config.mjs`, and `package.json`.
4. `.github/workflows/verify-bootstrap.yml` and `.github/workflows/verify-u01.yml` enforce concurrency cancellation, explicit job timeouts, Node 26 security-floor compliance (`tests/deployment/node26-security-floor.test.mjs`), and `paths-ignore` without ignoring `docs/**`.
5. `pnpm test:architecture`, `pnpm test:boundaries`, `pnpm test:docs`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` pass cleanly locally.
6. Independent Auditor (`AUD — Tier 1`) commits a `PASS` Gate 1 Audit Report (`.docs/05-audits/reports/AUD-M01-gate1.md`) and MCA signs off Stage 7 burn-down of `M-01`.
