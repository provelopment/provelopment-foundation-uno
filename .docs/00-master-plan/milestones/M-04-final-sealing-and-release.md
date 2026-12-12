---
id: M-04
title: Final Sealing & Release Readiness
gate: Gate 4
status: Open
owner: MCA-Tier1
dependencies:
  - M-03 (Gate 3 Audit PASS)
---

# Milestone M-04 — Final Sealing & Release Readiness

## Objective

Execute end-to-end release-candidate packaging, Apache License 2.0 provenance and security verification, live Vercel HTTP/header/browser confirmation, and complete `.docs/` burn-down closure, delivering a comprehensive Gate 4 Sealing Audit dossier to the human repository Owner for final visual acceptance and Git tag sealing (Stage 8).

## Planned Work-Order Manifest

| Planned ID | Class | Scope Boundary | Core Deliverable |
| --- | --- | --- | --- |
| `WO-STD-006` | Standard | Read-only release packaging & live verification evidence report (no unapproved runtime mutations; `/release/` cleaned after digest verification) | Execute `node scripts/package-release.mjs` and `pnpm test:distribution`, verify Apache-2.0 `LICENSE` / `NOTICE` / provenance ledgers, confirm `pnpm audit --prod --audit-level high` and `pnpm audit --audit-level high` report zero high/critical advisories, verify live `uno.provelopment.com` HTTP security headers and OFF contact state, and sanitise `.temp/` and `/release/` residue. |

## Pre-Sealing Burn-Down Protocol (§12.2 & §14)

Once `WO-STD-006` passes Stage 5 Review (`REV — Tier 2`) and is archived into `.docs/02-work-orders/archive/`:

1. Verify `.docs/02-work-orders/active/` contains zero open work orders.
2. Burn down `.docs/state-ledger.md` and `.docs/00-master-plan/` active queues to empty (retaining only the Gate 4 / Stage 8 Owner sealing handoff state).
3. Initiate a pristine **Auditor (`AUD — Tier 1`)** session to author `.docs/05-audits/reports/AUD-M04-sealing.md`.

## Acceptance Criteria (Gate 4 & Stage 8 Owner Sealing)

1. Exact release candidate commit SHAs recorded for both `main` and `template/neutral`.
2. Apache License 2.0 `LICENSE`, runtime `NOTICE` attribution (`scripts/uno-runtime-attribution.mjs`), and `docs/provenance/*` ledgers verified complete and leak-free.
3. Deterministic distribution package (`scripts/package-release.mjs` + `pnpm test:distribution`) passes all checks, ships `docs/`, and excludes `.docs/`, `.temp/`, `.working-trees/`, `tests/`, `.github/`, and `deployment/uno.deploy.json`.
4. Live `uno.provelopment.com` HTTP status codes, canonical/alternate links, security headers, non-transmitting OFF contact posture, and browser rendering verified.
5. All active work-order queues in `.docs/` burned down cleanly to empty, and `.temp/` is completely free of transient scratch files.
6. Independent Auditor (`AUD — Tier 1`) issues a clean `PASS` Sealing Audit Report (`.docs/05-audits/reports/AUD-M04-sealing.md`).
7. **Stage 8 (Human Owner Exclusive):** Repository Owner completes final live web visual acceptance and formally seals the release commit / Git tag.
