---
id: WO-LTW-000
class: Lightweight
status: Approved with Conditions
milestone: M-02
branch: wo/000-governance-polish
rework_cycle: 0
base_commit: 4398d606952a5f35033d18a14cf371b4c1e32b3c
updated_by: REV-Tier2
---

# WO-LTW-000: Gate 1 Routine Governance, Template & Validator Polish

> **Class:** Lightweight Work Order (§5.1). Stage 3 Review is optional (low-risk routine maintenance) and submitted alongside `WO-STD-001`..`WO-STD-004` for unified Stage 3 queue clearance.
> **Traceability:** `.docs/05-audits/reports/AUD-M01-gate1.md` (`AUD-M01-03`, `AUD-M01-04`, `AUD-M01-05`, `AUD-M01-06`), `.docs/01-architecture/adrs/ADR-001-governance-and-workflow-migration.md`, `.docs/00-master-plan/milestones/M-02-presentation-and-shared-nav.md`.

## 1. Scope

Remediate the non-blocking `Minor` findings (`AUD-M01-03`, `AUD-M01-04`, `AUD-M01-05`) and distribution symmetry observation (`AUD-M01-06`) recorded in Gate 1 Audit Report `AUD-M01-gate1.md`, without altering runtime application code (`src/**`) or product documentation (`docs/**`).

## 2. Task

1. **`.docs/templates/review-report-template.md` (`AUD-M01-03`):**
   - Add `class` (`Standard | Lightweight | Spike`) and `status` frontmatter keys matching §12.5.
   - Support both Stage 3 (`Specification Review`: `Approved | Approved with Conditions | Rejected`) and Stage 5 (`Closure Review`: `Closed | Rework Required | Escalated`) decisions.
   - Add `Local Verification Status` lines to the §8.1 `NEXT-AGENT HANDOFF` block.
2. **`.docs/operating-procedure.md` (`AUD-M01-04`):**
   - Harmonise §12.3 directory tree (`docs/architecture/`, `docs/operations/`, `docs/provenance/` instead of `docs/runbooks/`).
   - Harmonise §3.4 diff command (`git diff --name-only <base-sha>..HEAD`) and illustrative artefact naming examples (`WO-<CLASS>-<NUM>-<slug>.md`, `EXEC-<NUM>-r<cycle>.md`) to match §12.5.
3. **`scripts/verify-bootstrap.mjs` & `tests/bootstrap.test.mjs` (`AUD-M01-05`):**
   - Tighten `.gitignore` screening check in `validateBootstrap()` so wildcard/prefix rules matching `.docs` (e.g. `.docs/**`, `.docs/*`) are refused alongside exact `.docs`.
   - Deduplicate `OBSOLETE_README_CLAIMS` checking in `README_TRUTH_ISSUES()` so an obsolete claim emits one diagnostic instead of two.
   - Add a direct refusal test in `tests/bootstrap.test.mjs` covering a missing `.docs/templates/*.md` file and a wildcard `/.docs/**` ignore rule. (Direct `validateBootstrap()` fixtures only — zero meta-tests.)
4. **`scripts/verify-u06-distribution.mjs` (`AUD-M01-06`):**
   - Add `".working-trees"` to the forbidden-paths array on line `1873` alongside `"node_modules", ".next", ".git", ".temp", "tests", ".github"` for symmetry with `scripts/package-release.mjs:62`.

## 3. Authorised Files (Scope Boundary Whitelist)

- `.docs/templates/review-report-template.md`
- `.docs/operating-procedure.md`
- `scripts/verify-bootstrap.mjs`
- `tests/bootstrap.test.mjs`
- `scripts/verify-u06-distribution.mjs`
- `.docs/03-execution/reports/EXEC-000-r*.md`

## 4. Verification

Execute locally with exit code `0` and attach raw outputs + `git diff --name-only <base-sha>..HEAD` + `git diff --stat <base-sha>..HEAD` in `.docs/03-execution/reports/EXEC-000-r0.md`:

- `pnpm test:bootstrap`
- `pnpm test:architecture`
- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`

## 5. Acceptance Criteria

- All four task items completed strictly within the Section 3 whitelist.
- All local verification commands exit `0` with zero errors or warnings.
- Zero "tests on tests" introduced.
- All transient files in `.temp/` cleared before closure submission.
