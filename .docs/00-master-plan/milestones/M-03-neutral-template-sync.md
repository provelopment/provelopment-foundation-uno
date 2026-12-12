---
id: M-03
title: Neutral Template Synchronisation
gate: Gate 3
status: Open
owner: MCA-Tier1
neutral_baseline_commit: 106d54ef8ed3315432265e8892ad12d235d43d25
dependencies:
  - M-02 (Gate 2 Audit PASS and Owner live visual acceptance of shared platform changes)
---

# Milestone M-03 — Neutral Template Synchronisation

## Objective

Synchronise all Gate 2–approved generic platform, shell, CSS, governance, test, and documentation updates onto the `template/neutral` consumer starter lineage (`106d54ef8ed3315432265e8892ad12d235d43d25`) while preserving strictly neutral single-Entity, single-Facet, single-Site branding, configuration, and content.

## Exact Architectural Boundary ([ADR-002](../../01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md))

1. **Byte-Identical Non-`deployment/` Platform Surface:**
   - Every tracked file outside `deployment/**` (`src/**`, `scripts/**`, `tests/**`, `docs/**`, `.docs/**`, `.github/**`, `OPERATIONS.md`, `AGENTS.md`, `README.md`, `LICENSE`, `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig.json`, `eslint.config.mjs`, `next.config.ts`, `vercel.json`, `.gitignore`, `.vercelignore`, `.gitattributes`) must match the Gate 2–accepted platform commit byte for byte.
2. **Strictly Neutral `deployment/**` Surface (12 Retained Paths from `106d54ef`):**
   - `deployment/actions.config.json`
   - `deployment/efs/capsule/e_7a3knkx60eacyhca7a0cr1k6e1/foundation/main/wo078-family-plate.png`
   - `deployment/efs/content/about.en-001.md`
   - `deployment/efs/content/components.en-001.json`
   - `deployment/efs/content/home.en-001.json`
   - `deployment/efs/content/home.en-001.md`
   - `deployment/efs/manifest.json`
   - `deployment/i18n/en-001.json` *(may carry optional `"site.label": "Website"` so multi-Site expansion works out of the box without dictionary edits; single-Site runtime must still omit the switcher)*
   - `deployment/site.config.json`
   - `deployment/uno.config.json`
   - `deployment/uno.deploy.json`
   - `deployment/uno.env.example`
   - **Zero demo pollution:** No Ashcombe Landscaping, Cleaning, or `foundation/germany` assets, JSON content, locales (`en-au`, `en-ca`, `en-gb`, `en-us`), or multi-Site demo bindings may enter the neutral template.

## Branch & Worktree Isolation Precaution (§5.3 Compliance)

-Executors must branch from `106d54ef8ed3315432265e8892ad12d235d43d25` using a standard task branch (`git checkout -b wo/005-neutral-template-sync 106d54ef8ed3315432265e8892ad12d235d43d25`) inside `<project-root>`.
- **Important Git note:** If `template/neutral` remains referenced by a pre-existing prunable external worktree entry, no agent may run `git worktree` or access paths outside `<project-root>` without explicit written Owner authorisation. Implement and verify on `wo/005-neutral-template-sync`, and escalate fast-forwarding the `template/neutral` branch ref to the Owner (or request explicit Owner `git worktree prune` authorisation) at merge time.

## Planned Work-Order Manifest

| Planned ID | Class | Target Branch | Core Deliverable |
| --- | --- | --- | --- |
| `WO-STD-005` | Standard | `wo/005-neutral-template-sync` (based on `106d54ef`) | Synchronise exact approved non-`deployment/` platform tree onto `106d54ef`, confirm single-Site neutral runtime omits the Site switcher cleanly and renders stable header/bar/rail presentation, and pass all local verification suites against the neutral starter. |

## Acceptance Criteria (Gate 3)

1. `git diff <gate2-approved-sha>..wo/005-neutral-template-sync -- ":!deployment" ":!.docs"` is completely empty (100% platform parity).
2. `deployment/**` contains exclusively the neutral 1-Entity / 1-Facet / 1-Site starter files with zero demo-business metadata, copy, or assets.
3. Single-Site neutral build serves `/`, `/en-001`, `/en-001/about`, and `/en-001/components` cleanly with no Site switcher rendered and stable header/navigation geometry.
4. Full local verification suites (`test:bootstrap`, `test:architecture`, `test:boundaries`, `test:docs`, `lint`, `typecheck`, `test`, `build`, `test:http`, `test:bundle:privacy`, `verify-u07-function-inputs.mjs`) pass cleanly on the neutral starter branch.
5. Independent Auditor (`AUD — Tier 1`) issues a `PASS` Gate 3 Audit Report (`.docs/05-audits/reports/AUD-M03-gate3.md`) and MCA signs off Stage 7.
