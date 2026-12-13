---
id: M-03
title: Neutral Template Synchronisation
gate: Gate 3
status: Ready (Pre-Cleared by MCA post-Gate 2)
owner: MCA-Tier1
neutral_baseline_commit: 106d54ef8ed3315432265e8892ad12d235d43d25
gate2_approved_platform_commit: f8e1747d6821692926e44c05e595ef3b3e2e77f0
gate2_signoff_audit: AUD-M02-gate2 (a437907f40c46f619b01198883fbde7e63d46c89)
dependencies:
  - M-02 Gate 2 Audit PASS & MCA Stage 7 Sign-Off (Completed at a437907f)
  - Owner live visual review on uno.provelopment.com required prior to M-03 closure
---

# Milestone M-03 — Neutral Template Synchronisation

## Objective

Synchronise all Gate 2–approved generic platform, shell, CSS, governance, test, and documentation updates (`f8e1747d6821692926e44c05e595ef3b3e2e77f0`) onto the `template/neutral` consumer starter lineage (`106d54ef8ed3315432265e8892ad12d235d43d25`) while preserving strictly neutral single-Entity, single-Facet, single-Site branding, configuration, and content.

## Exact Architectural Boundary ([ADR-002](../../01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md))

1. **Byte-Identical Non-`deployment/` Platform Surface (`AUD-M02-01` Refined):**
   - Every tracked file outside `deployment/**`, `.docs/**`, and demo-only `public/brand/ashcombe-*.svg` (`src/**`, `scripts/**`, `tests/**`, `docs/**`, `.github/**`, `OPERATIONS.md`, `AGENTS.md`, `README.md`, `LICENSE`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig.json`, `eslint.config.mjs`, `next.config.ts`, `vercel.json`, `.gitignore`, `.vercelignore`, `.gitattributes`, `public/uno-logo.svg`, and `public/brand/uno-logo.svg`) must match the Gate 2–accepted platform commit (`f8e1747d6821692926e44c05e595ef3b3e2e77f0`) byte for byte.
   - **Neutral `public/` surface:** `public/brand/ashcombe-cleaning.svg` and `public/brand/ashcombe-landscapes.svg` (stripped in `106d54ef`) must **not** enter the neutral starter; `git ls-files public` must list exclusively `public/brand/uno-logo.svg` and `public/uno-logo.svg`.
   - **Governance scaffold migration on neutral lineage:** Retire legacy `.documents/**` (`git rm -r .documents`) and carry the current `.docs/` burn-down governance scaffold (`operating-procedure.md`, `00-master-plan/`, `01-architecture/`, `templates/`, `state-ledger.md`, directory `.gitkeep`s, and `WO-STD-005` execution/review reports) so `pnpm test:bootstrap` passes `23/23` (`verify-bootstrap: OK`).
2. **Strictly Neutral `deployment/**` Surface (12 Retained Paths from `106d54ef`):**
   - `deployment/actions.config.json`
   - `deployment/efs/capsule/e_7a3knkx60eacyhca7a0cr1k6e1/foundation/main/wo078-family-plate.png`
   - `deployment/efs/content/about.en-001.md`
   - `deployment/efs/content/components.en-001.json`
   - `deployment/efs/content/home.en-001.json`
   - `deployment/efs/content/home.en-001.md`
   - `deployment/efs/manifest.json`
   - `deployment/i18n/en-001.json` *(carries `"site.label": "Website"` so multi-Site expansion works out of the box without dictionary edits; single-Site runtime still omits the in-Site header switcher via `planUnoSiteSwitch`)*
   - `deployment/site.config.json`
   - `deployment/uno.config.json`
   - `deployment/uno.deploy.json`
   - `deployment/uno.env.example`
   - **Zero demo pollution:** No Ashcombe Landscaping, Cleaning, or `foundation/germany` assets, JSON content, locales (`en-au`, `en-ca`, `en-gb`, `en-us`), or multi-Site demo bindings may enter the neutral template.

## Branch & Worktree Isolation Precaution (§5.3 Compliance)

- Executors must branch from `106d54ef8ed3315432265e8892ad12d235d43d25` using a standard task branch (`git switch -c wo/005-neutral-template-sync 106d54ef8ed3315432265e8892ad12d235d43d25`) inside `<project-root>` **before** modifying any file (`REV-003-P1`).
- **Important Git note:** Because `template/neutral` remains referenced by a pre-existing prunable external worktree entry, no agent may run `git worktree` or access paths outside `<project-root>` without explicit written Owner authorisation. Implement, verify, and review on `wo/005-neutral-template-sync` (or a dedicated neutral integration branch `work/uno-neutral-assurance` if needed by `REV`), and escalate fast-forwarding the `template/neutral` branch ref to the Owner (or request explicit Owner `git worktree prune` authorisation) at merge/sealing time.

## Authorised Work-Order Manifest

> Closed & archived into `.docs/02-work-orders/archive/`: `WO-LTW-005a` (`REV-005a-r0`).

| Planned ID | Class | Target Branch | Core Deliverable |
| --- | --- | --- | --- |
| `WO-LTW-005b` | Lightweight (EP pre-authorised per §5.1) | `wo/005b-declaration-independent-unit-tests` (from `work/uno-assurance`) | Remove pre-existing 9-Site demo-topology assumptions from 5 unit test files (`efs-manifest-graph`, `efs-uno-published-page`, `uno-discovery-isolation`, `uno-media-address`, `uno-serving-qualified-authority`) via declaration-derived expectations / self-contained fixtures (`ADR-002` §3 & §14 ruling) so `pnpm test` passes `83/83` byte-identically on both the 9-Site demo and 1-Site neutral starter. |
| `WO-STD-005` | Standard (`Escalated` -> resumes at `8139e8fa` once `WO-LTW-005b` closes) | `wo/005-neutral-template-sync` (based on `106d54ef`; independent lineage per `C-2`) | Sync the 5 updated unit test files (and `.docs/` updates) from post-`WO-LTW-005b` `work/uno-assurance` HEAD onto `wo/005-neutral-template-sync`, re-confirm `0`-byte parity diff and `15/15` local gates exit `0` (including `pnpm test` `83/83`), submit `EXEC-005-r1.md`, and close in place via `REV`. |

## Acceptance Criteria (Gate 3)

1. `git diff f8e1747d6821692926e44c05e595ef3b3e2e77f0..wo/005-neutral-template-sync -- ":!deployment" ":!.docs" ":!public/brand/ashcombe-*.svg"` is completely empty (100% platform parity), `git ls-files .documents` is empty, and `git ls-files public` lists exclusively `public/brand/uno-logo.svg` and `public/uno-logo.svg`.
2. `deployment/**` contains exclusively the 12 neutral 1-Entity / 1-Facet / 1-Site starter files (`git diff 106d54ef8ed3315432265e8892ad12d235d43d25..wo/005-neutral-template-sync -- deployment` shows at most the 1-line `"site.label": "Website"` addition in `deployment/i18n/en-001.json`), with zero demo-business metadata, copy, locales, or assets.
3. Single-Site neutral build serves `/`, `/en-001`, `/en-001/about`, and `/en-001/components` cleanly with **no** `<details class="uno-sites__disclosure">` header Site switcher rendered on `/en-001*`, `1 declared Site Home link(s)` (`https://uno-starter.example/en-001`) recorded in raw `pnpm test:http` output on `GET /` (`AUD-M02-02`), and stable header/navigation geometry.
4. Full local verification suites (`test:bootstrap`, `test:architecture`, `test:boundaries`, `test:docs`, `lint`, `typecheck`, `test`, `build`, `test:http`, `test:contact`, `test:extension`, `test:contact:states`, `test:bundle:privacy`, `verify-u07-function-inputs.mjs`) pass cleanly (exit `0`) on `wo/005-neutral-template-sync`.
5. Independent Auditor (`AUD — Tier 1`) issues a `PASS` Gate 3 Audit Report (`.docs/05-audits/reports/AUD-M03-gate3.md`), Owner live visual review on `uno.provelopment.com` is confirmed, and MCA signs off Stage 7.
