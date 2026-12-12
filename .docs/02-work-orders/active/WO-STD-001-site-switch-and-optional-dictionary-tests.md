---
id: WO-STD-001
class: Standard
status: Approved with Conditions
milestone: M-02
branch: wo/001-site-switch-and-optional-dictionary-tests
rework_cycle: 0
base_commit: 4398d606952a5f35033d18a14cf371b4c1e32b3c
updated_by: REV-Tier2
---

# WO-STD-001: Direct Unit Coverage for Site-Switch Planner and Optional Dictionary Keys

## 1. Identification

- **Work-Order ID:** `WO-STD-001`
- **Title:** Direct Unit Coverage for Site-Switch Planner and Optional Dictionary Keys
- **Class:** `Standard`
- **Target Milestone:** `M-02`
- **Assignee Tier:** `EX-Tier3`
- **Branch Name:** `wo/001-site-switch-and-optional-dictionary-tests`

## 2. Traceability

- **Parent Milestone:** `.docs/00-master-plan/milestones/M-02-presentation-and-shared-nav.md`
- **Related ADRs:** `.docs/01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md`
- **Baseline Commit SHA:** `4398d606952a5f35033d18a14cf371b4c1e32b3c` (technical baseline `c44e29c8cc113a233d1e79d5fc6d42304dbb31ce`)

## 3. Objective

Author direct, non-tautological Vitest unit tests verifying the production contracts of `planUnoSiteSwitch` (`src/application/plan-uno-site-switch.ts`) and optional dictionary keys (`UNO_DICTIONARY_OPTIONAL_KEYS` / `site.label` in `src/core/i18n/uno-dictionary.ts`).

## 4. Background

Commits `b433f575` and `c44e29c8` added the unbounded Site-switch planner (`src/application/plan-uno-site-switch.ts`, 123 lines) and introduced `UNO_DICTIONARY_OPTIONAL_KEYS` (`site.label`) in `src/core/i18n/uno-dictionary.ts` so older dictionaries remain valid while malformed optional values are still refused. Neither contract currently has dedicated unit test coverage under `tests/unit/`.

## 5. Scope Boundary

Only the files explicitly whitelisted below may be created or modified. Any diff outside this list fails Stage 5 review immediately.

- `tests/unit/uno-site-switch.test.ts` (new file)
- `tests/unit/uno-dictionary.test.ts` (append optional-key test cases only)
- `.docs/03-execution/reports/EXEC-001-r*.md`

All files under `src/**`, `deployment/**`, `scripts/**`, and `docs/**` are strictly **read-only**.

## 6. Starting Conditions

- Clean working tree checked out at `4398d606952a5f35033d18a14cf371b4c1e32b3c` (or latest accepted `work/uno-assurance` head after `WO-LTW-000` if merged first).
- Dedicated branch `wo/001-site-switch-and-optional-dictionary-tests` created from the base commit.
- Read `src/application/plan-uno-site-switch.ts`, `src/core/i18n/uno-dictionary.ts`, and `tests/unit/uno-dictionary.test.ts` before editing.

## 7. Instructions

1. Create `tests/unit/uno-site-switch.test.ts` importing `planUnoSiteSwitch` directly from `../../src/application/plan-uno-site-switch` and assert real production behaviour across:
   - **Single-site / empty absence:** 0 candidates -> `{ status: "absent", reason: "site-switch:no-eligible-site" }`; 1 valid candidate -> `{ status: "absent", reason: "site-switch:single-site" }`.
   - **Unproven current Site:** 2+ valid sibling candidates where none matches `input.current` -> `{ status: "absent", reason: "site-switch:current-unproven" }`.
   - **Malformed candidate filtering:** reject candidates with non-HTTP(S) schemes (`javascript:`, `mailto:`, `data:`, relative `/en-001`), unparseable URLs, empty/untrimmed labels, or control characters (`\u0000`, `\n`, `\u007f`), verifying valid siblings remain planned (or return `absent` if <2 valid remain).
   - **Duplicate `{facetId, siteId}` deduplication & authored ordering:** duplicate site keys keep the first proven candidate; output order strictly preserves caller order (not sorted alphabetically or by `current`).
   - **Distinct facets with identical `siteId`:** e.g. `{facetId: "landscapes", siteId: "ww"}` vs `{facetId: "cleaning", siteId: "ww"}` are treated as distinct Sites and only the exact `{facetId, siteId}` pair receives `current: true`.
   - **Unbounded cardinality (>64 Sites):** pass 80 distinct valid candidates and verify all 80 options are returned with zero silent truncation.
2. Extend `tests/unit/uno-dictionary.test.ts` with direct contract assertions for `UNO_DICTIONARY_OPTIONAL_KEYS` (`site.label`):
   - A dictionary omitting optional key `site.label` passes `readUnoDictionary()` cleanly (`ok: true`) with `site.label` absent (`undefined`), and `formatUnoDictionaryText(dict, "site.label")` returns `""`.
   - A dictionary supplying a valid `site.label` passes and formats to that exact string.
   - A dictionary supplying a malformed `site.label` (empty/whitespace-only, non-string, control characters, or unexpected `{placeholder}`) is refused by `readUnoDictionary()` (never silently dropped).
   - Omitting any required key (`UNO_DICTIONARY_REQUIRED_KEYS`) still fails with `i18n:missing-key`.

## 8. Constraints

- Strictly no modifications to `src/**`, `deployment/**`, `scripts/**`, or `package.json`.
- Zero "tests on tests" (no meta-tests, no source-text regex assertions over production files, no mocking of `planUnoSiteSwitch` or `readUnoDictionary`).
- No hardcoded demo-business acceptance inventories; use neutral synthetic `{facetId, siteId}` fixtures and `.example` origins.
- No operations outside `<project-root>`; clear any transient files in `.temp/` prior to submission.
- No `git worktree`, `git push --force`, or `git reset --hard`.

## 9. Acceptance Criteria

- `tests/unit/uno-site-switch.test.ts` covers all 6 behavioural contract areas above.
- `tests/unit/uno-dictionary.test.ts` covers all 4 optional-key contract behaviours above.
- `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm test:architecture`, and `pnpm build` all exit `0` with zero errors or warnings.

## 10. Verification Gate

Execute locally with exit code `0` (strict prohibition against "tests on tests"):

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm test:architecture`
- `pnpm build`

## 11. Evidence Required

Commit `.docs/03-execution/reports/EXEC-001-r0.md` containing:

- Exact base and head 40-char commit SHAs
- Raw `git diff --name-only <base-sha>..HEAD` and `git diff --stat <base-sha>..HEAD`
- Unedited exit codes and command summaries for every Section 10 verification gate
- Confirmation that `.temp/` contains no transient files created by this run

## 12. Completion Conditions

Stop work once all Section 9 acceptance criteria and Section 10 local verification gates pass, commit `.docs/03-execution/reports/EXEC-001-r0.md`, and emit the Stage 4 `NEXT-AGENT HANDOFF` block to **Reviewer (`REV — Tier 2`)**.

## 13. Dependencies

- Upstream closed work orders: None (may execute immediately after Stage 3 REV approval).

## 14. Escalation Path

Halt immediately and escalate to **MCA (`Tier 1`)** if:

- Testing exposes a real defect in `src/application/plan-uno-site-switch.ts` or `src/core/i18n/uno-dictionary.ts` that requires editing `src/**` (outside Section 5 Scope Boundary).
- Rework Cycle 2 fails Stage 5 Review (automatic circuit breaker).
