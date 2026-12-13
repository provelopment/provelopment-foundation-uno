---
id: WO-LTW-005b
class: Lightweight
status: Approved
milestone: M-03
branch: wo/005b-declaration-independent-unit-tests
rework_cycle: 0
base_commit: 95f3f0d8da2989101b3beb83ce0b368b1f9125d7
updated_by: EP-Tier2
---

# WO-LTW-005b: Remove Demo-Topology Hardcodes from Five Unit Test Suites

> **Class:** Lightweight Work Order (`.docs/operating-procedure.md` §5.1 — pre-authorised by EP per MCA §14 ruling in `ADR-002`, subject to mandatory Stage 5 diff-first Closure Review by `REV — Tier 2`).

## 1. Identification

- **Work-Order ID:** `WO-LTW-005b`
- **Title:** Remove Demo-Topology Hardcodes from Five Unit Test Suites
- **Class:** `Lightweight`
- **Target Milestone:** `M-03` (pre-resumption prerequisite for `WO-STD-005`)
- **Assignee Tier:** `EX-Tier3`
- **Branch Name:** `wo/005b-declaration-independent-unit-tests`

## 3. Objective

Replace the 10 pre-existing 9-Site demo-topology assumptions across 5 unit test files with declaration-derived assertions and self-contained multi-Site/prefixed fixtures (`ADR-002` §3 & MCA §14 ruling) so the byte-identical unit test suite passes `83/83` files (`exit 0`) on **both** the 9-Site demonstration (`work/uno-assurance`) and the 1-Site neutral starter (`wo/005-neutral-template-sync`) with zero weakened assertions, zero skipped tests, and zero "tests on tests".

## 5. Scope Boundary

Only the files explicitly whitelisted below may be modified. Any diff outside this list fails Stage 5 review immediately.

- `tests/unit/efs-manifest-graph.test.ts`
- `tests/unit/efs-uno-published-page.test.ts`
- `tests/unit/uno-discovery-isolation.test.ts`
- `tests/unit/uno-media-address.test.ts`
- `tests/unit/uno-serving-qualified-authority.test.ts`
- `.docs/03-execution/reports/EXEC-005b-r*.md`

## 7. Instructions

1. **Pre-Flight Branch Discipline (`REV-003-P1`):** Before editing any file, create and confirm the dedicated task branch from `work/uno-assurance`:
   - `git switch -c wo/005b-declaration-independent-unit-tests <base-commit-sha>`
   - Verify `git branch --show-current` outputs `wo/005b-declaration-independent-unit-tests` and `work/uno-assurance` remains unmoved.
2. **Make All 10 Affected Unit Tests Declaration-Independent (Zero Skipped Tests, Zero Weakened Contracts):**
   - **`tests/unit/efs-manifest-graph.test.ts:232`:** Replace `expect(foundation!.sites.map((candidate) => candidate.id)).toEqual(["main", "germany"])` with asserting that `"main"` is present (`expect(foundation!.sites.map((candidate) => candidate.id)).toContain("main")`) while preserving lines `235–251` proving 1:1 parity between `manifest.json` Sites and `uno.config.json` bindings and `foundation/main`'s `["home", "about", "components"]` pages.
   - **`tests/unit/efs-uno-published-page.test.ts:427–428`:** Derive the committed Site count from `readCommittedManifest()` first: when the installation declares more than one Site, assert `discovery.plan.site` and `discovery.plan.defaultLocale` are `undefined`; when the installation declares exactly one Site (neutral starter), assert `discovery.plan.site` equals that declared `{ facetId, siteId }` and `discovery.plan.defaultLocale` equals its declared `defaultLocale`.
   - **`tests/unit/uno-discovery-isolation.test.ts:211, 267–295, 347–366`:**
     - Line `211`: Derive the expected baseline entry count from the committed manifest's published public Pages (asserting `entries.length` matches the declared published public Pages, `>= 3`, rather than hardcoded `> 100`).
     - Lines `267–295` (`applies visibility to a prefixed Site's Page as well`) and `347–366` (`separates Sites that share one authority`): When the copied `deployment/` fixture already has a prefixed Site with an `about` page, exercise it; when the copied fixture has no prefixed Site (1-Site neutral starter), add a minimal neutral prefixed sibling Site (e.g. `foundation/secondary` at `/secondary/` with `home` + `about` JSON sources) inside the existing isolated temp copy (with full cleanup in `finally`), so both visibility on a prefixed Site and multi-Site isolation on a shared authority are genuinely exercised on every installation.
   - **`tests/unit/uno-media-address.test.ts:78–81`:** For `resolves a prefixed Site's Home at its own address`, derive the first prefixed Site from committed `deployment/uno.config.json` when present; when the committed starter declares no prefixed Site (1-Site neutral starter), exercise `readUnoServingMedia` against a minimal self-contained temp directory (restoring `process.cwd()` in `finally` and cleaning up `.temp/` after the test) containing a bound prefixed Site so prefixed-Site media resolution is genuinely proven on both lineages.
   - **`tests/unit/uno-serving-qualified-authority.test.ts:43–74, 105–121`:**
     - Lines `43–74` (`answers on the origin the deployment states`, `publishes discovery and the sitemap under the stated origin`): Read `src/core/deployment/uno-deploy-origin.ts` (read-only) to confirm how `deployment/uno.deploy.json` interacts with `VERCEL_PROJECT_PRODUCTION_URL` / `UNO_CANONICAL_ORIGIN`. Ensure the test sets the hosted origin in a way that exercises the real production hosted-origin rewrite regardless of whether `deployment/uno.deploy.json` carries `https://uno.provelopment.com` (demo) or `https://uno-starter.example` (neutral starter).
     - Lines `105–121` (`reads an authored entry that is not the first binding`, `names nothing when several Sites are declared and no entry is authored`): Build a clean in-memory 2-Site manifest + address-config fixture (e.g. `foundation/main` + `foundation/secondary`) rather than assuming `"germany"` exists in `deployment/efs/manifest.json`, exercising `validateUnoSiteAddressConfig` and `selectUnoEntryBinding` directly on both lineages.
3. **Constraints & Hygiene:**
   - Zero edits to `src/**`, `deployment/**`, `scripts/**`, `docs/**`, or any test file outside Section 5.
   - Zero `.skip`, zero `if (!hasSecondSite) return;` vacuous skips, and zero "tests on tests".
   - Delete any run-created temporary files in `.temp/` while preserving `.temp/uno-u03-browsers`.
   - Commit implementation and `.docs/03-execution/reports/EXEC-005b-r0.md` on `wo/005b-declaration-independent-unit-tests`.

## 9. Acceptance Criteria

- `git diff --name-only <base-sha>..HEAD` lists exclusively files in Section 5.
- Zero `.skip` / `it.skip` / vacuous early-return skips in any modified test file; all 10 affected contracts remain actively asserted against real production code.
- All Section 10 local verification commands exit `0` on `work/uno-assurance` (including `pnpm test` `83/83` files, `2007/2007` tests).
- Working tree clean (`git status --short` empty) and `.temp/` hygiene verified (`.temp/uno-u03-browsers` preserved).

## 10. Verification Gate

Execute locally with exit code `0` before submission:

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm test:architecture`
- `pnpm build`
- `pnpm test:bootstrap`
