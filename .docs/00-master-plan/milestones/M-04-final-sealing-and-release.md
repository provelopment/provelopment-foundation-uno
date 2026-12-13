---
id: M-04
title: Final Sealing & Release Readiness
gate: Gate 4
status: Active
owner: MCA-Tier1
platform_code_commit: 984eeb4ae87cf0c676fce663db60eacf537f9d24
neutral_candidate_branch: wo/005-neutral-template-sync
neutral_candidate_commit: d54c204f77a938b75ab0a5fb6fc123c0bc71306d
gate3_signoff_audit: AUD-M03-gate3 (edfe22159e266998fbc5ca8b555707bc32f23318)
production_baseline: e050c1a15f60b10476bd3b1f55c5f23e7da3a24d
---

# Milestone M-04 — Final Sealing & Release Readiness

## Objective

Execute end-to-end release-candidate packaging, Apache License 2.0 provenance and security verification, HTTP security-header and non-transmitting OFF contact-posture confirmation (across both the local release candidate and a read-only probe of live `uno.provelopment.com`), and pre-sealing workspace sanitisation (`AUD-M03-01`), culminating in `.docs/` queue burn-down, an independent Gate 4 Sealing Audit (`AUD-M04-sealing.md`), and Stage 8 Human Owner Sealing.

## Verified Candidate Lineages Entering M-04

| Candidate Surface | Branch | Code Commit SHA | Verified Audit Status |
| --- | --- | --- | --- |
| **Platform & 9-Site Demonstration** | `work/uno-assurance` | `984eeb4ae87cf0c676fce663db60eacf537f9d24` (Gate 2 audited at `f8e1747d`, augmented only by `WO-LTW-005a` & `WO-LTW-005b` test/gate generalisations) | Gate 2 `PASS` (`AUD-M02-gate2.md`) + `WO-LTW-005a`/`005b` `Closed` (`758/758` HTTP, `2007/2007` unit) |
| **1-Site Neutral Consumer Starter** | `wo/005-neutral-template-sync` (fast-forward descendant of `template/neutral` `106d54ef`) | `d54c204f77a938b75ab0a5fb6fc123c0bc71306d` | Gate 3 `PASS` (`AUD-M03-gate3.md` — `0`-byte platform parity diff, `0` demo pollution, `162/162` HTTP, `2007/2007` unit) |

## Authorised Work-Order Manifest

| Planned ID | Class | Target Branch & Whitelist | Core Deliverable |
| --- | --- | --- | --- |
| `WO-STD-006` | Standard | `wo/006-release-packaging-and-sealing-dossier` (from `work/uno-assurance`); whitelist strictly `.docs/03-execution/reports/EXEC-006-r*.md` (read-only across all product/config/test files; `/release/` deleted after digest capture) | 1. Run `node scripts/package-release.mjs` and `pnpm test:distribution`, capturing exact `RELEASE.json`, `SHA256SUMS`, and `MANIFEST.sha256` digests and confirming `docs/` inclusion + `.docs/`/`.documents/`/`.temp/`/`.working-trees/`/`tests/`/`.github/`/`deployment/uno.deploy.json` exclusion, then clean `/release/`.<br>2. Verify Apache-2.0 `LICENSE`, `NOTICE` (`scripts/uno-runtime-attribution.mjs`), `docs/provenance/*`, `src/connect/PROVENANCE.md`, `node scripts/verify-u04-security-exception.mjs`, `tests/deployment/node26-security-floor.test.mjs`, `tests/deployment/u04-security-exception.test.mjs`, and `pnpm audit --prod --audit-level high` + `pnpm audit --audit-level high` (recording raw online advisory output, or exact offline network error if network is blocked).<br>3. Verify candidate HTTP security headers (`Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`), canonicals, and non-transmitting OFF `/api/contact` + `/api/uno-health` posture locally (`pnpm build`, `pnpm test:http`, `pnpm test:contact`), plus a read-only HTTP probe of live `https://uno.provelopment.com` (`AUD-M03-02` — reporting truthfully whether live production still serves `e050c1a1` pending Stage 8 Owner publication).<br>4. Sanitise workspace (`AUD-M03-01`): delete empty untracked `docs/evidence/`, `/release/`, and all pre-migration transient `.temp/` log/scratch files (`*.log`, `*.txt`, `*.err`, `*.bak`, `wip*.md`), preserving **only** `.temp/uno-u03-browsers` for Gate 4 Auditor use. |

## Pre-Sealing Burn-Down Protocol (§12.2 & §14)

Once `WO-STD-006` passes Stage 5 Review (`REV — Tier 2`) and is archived into `.docs/02-work-orders/archive/`:

1. Verify `.docs/02-work-orders/active/` contains zero open work orders (`.gitkeep` only).
2. Transition `.docs/state-ledger.md` to `Submitted for Gate 4 Sealing Audit` (zero active work orders).
3. Initiate a pristine **Auditor (`AUD — Tier 1`)** session to author `.docs/05-audits/reports/AUD-M04-sealing.md`.
4. Following Gate 4 `PASS`, MCA executes final Stage 7 active-queue burn-down and hands the complete sealing dossier to the Human Repository Owner for **Stage 8 Owner Sealing**.

## Acceptance Criteria (Gate 4 & Stage 8 Owner Sealing)

1. Exact release-candidate commit SHAs recorded for both platform/demo (`work/uno-assurance` code tree `984eeb4ae87cf0c676fce663db60eacf537f9d24`) and neutral starter (`wo/005-neutral-template-sync` `d54c204f77a938b75ab0a5fb6fc123c0bc71306d`).
2. Apache License 2.0 `LICENSE`, runtime `NOTICE` attribution (`scripts/uno-runtime-attribution.mjs`), `docs/provenance/*` ledgers, `src/connect/PROVENANCE.md`, and `U04` / Node 26 security floors verified complete, advisory-clean, and leak-free.
3. Deterministic distribution package (`scripts/package-release.mjs` + `pnpm test:distribution`) exits `0`, ships `docs/`, excludes `.docs/`, `.documents/`, `.temp/`, `.working-trees/`, `tests/`, `.github/`, and `deployment/uno.deploy.json`, and leaves zero `/release/` residue after verification.
4. Candidate HTTP status codes, canonical/alternate links, security headers, and non-transmitting OFF contact posture verified locally (`exit 0`), alongside a truthful read-only HTTP status/header snapshot of live `uno.provelopment.com` (`AUD-M03-02`).
5. Active `.docs/02-work-orders/active/` queue burned down to empty, empty untracked `docs/evidence/` removed, and all transient `.temp/` scratch/log files cleared (`.temp/uno-u03-browsers` retained solely as local Playwright browser cache) (`AUD-M03-01`).
6. Independent Auditor (`AUD — Tier 1`) issues a `PASS` Gate 4 Sealing Audit Report (`.docs/05-audits/reports/AUD-M04-sealing.md`).
7. **Stage 8 (Human Owner Exclusive):** Repository Owner fast-forwards/publishes `main` (`uno.provelopment.com`) and `template/neutral` (`d54c204f`), completes final live web visual acceptance, and formally seals the release commit / Git tag.
