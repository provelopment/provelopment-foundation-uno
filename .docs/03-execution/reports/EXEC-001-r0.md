---
id: EXEC-001-r0
work_order: WO-STD-001
class: Standard
status: Submitted for Closure Review
milestone: M-02
branch: wo/001-site-switch-and-optional-dictionary-tests
rework_cycle: 0
base_commit: bc0136de09c69965356aeaddbed70b25c148900e
head_commit: 4e11c976327e6141ff83a67ce5ed0ae2af340b7c
updated_by: EX-Tier3
---

# Execution Report — EXEC-001-r0

**Work Order:** `WO-STD-001` — Direct Unit Coverage for Site-Switch Planner and Optional Dictionary Keys
**Branch:** `wo/001-site-switch-and-optional-dictionary-tests`, created from `bc0136de09c69965356aeaddbed70b25c148900e` (the `work/uno-assurance` HEAD after `WO-LTW-000` closed at `REV-000-r0`).
**Implementation commit:** `4e11c976327e6141ff83a67ce5ed0ae2af340b7c` — this report is committed immediately after it, so `git rev-parse HEAD` on the branch is one commit later than the `head_commit` recorded above.

## 1. Summary of Changes

Both Section 7 instruction sets are complete, strictly within the Section 5 whitelist. `src/**`, `deployment/**`, `scripts/**`, `docs/**` and `package.json` are untouched; no production defect was found, so no escalation under Section 14 was required.

1. **`tests/unit/uno-site-switch.test.ts` (new, 226 lines)** — 13 tests over `planUnoSiteSwitch` imported directly from `../../src/application/plan-uno-site-switch`. Every fixture is a neutral synthetic `{facetId, siteId}` pair (`facet-a`, `facet-b`, `main`, `third`, `second`) with `.example` origins, per `REV-M02-stage3.md` §3, and every expectation is the planner's own tagged outcome — no mock, no source-text assertion.
2. **`tests/unit/uno-dictionary.test.ts` (appended, +63 lines)** — 5 new tests inside a new `describe("the optional dictionary keys", …)` block asserting the `UNO_DICTIONARY_OPTIONAL_KEYS` / `site.label` contract through `readUnoDictionary()` and `formatUnoDictionaryText()`. Nothing existing was rewritten: the only edit outside the appended block is the two import names (`UNO_DICTIONARY_OPTIONAL_KEYS`, `UNO_DICTIONARY_REQUIRED_KEYS`) needed to reach the contract under test.

### Contract coverage map (`WO-STD-001` §7)

| Required behaviour | Test |
| --- | --- |
| 0 candidates → `site-switch:no-eligible-site` | `plans nothing when no candidate was proven` |
| 1 valid candidate → `site-switch:single-site` | `plans nothing for the one Site an installation publishes` |
| 2+ valid siblings, none matches `current` → `site-switch:current-unproven` | `offers no siblings when the current Site's own destination could not be proven` |
| `current` marked when its exact pair is present | `marks the current Site once its exact pair is among the proven candidates` |
| Malformed hrefs (`javascript:`, `mailto:`, `data:`, `ftp:`, relative, protocol-relative, unparseable) dropped | `refuses every scheme a browser may not follow, and every address that does not parse` |
| Empty / untrimmed / control-bearing labels dropped | `refuses an empty, untrimmed or control-bearing label` |
| Valid siblings survive around malformed ones | `keeps the well-formed siblings planned around the malformed ones` |
| Duplicate key keeps the first proven candidate | `keeps a duplicate Site's first proven destination` |
| A later proven duplicate stands in for an unservable one | `lets a later well-formed duplicate stand in for one that could not be shown` |
| Authored order preserved (not sorted, `current` not hoisted) | `preserves the caller's order instead of sorting or hoisting the current Site` |
| Distinct facets sharing a `siteId` are distinct Sites | `treats the pairs as distinct Sites and marks only the exact pair current` |
| A Site is the whole pair, not one identifier | `plans no control when only one identifier of the current pair matches` |
| 80 candidates → 80 options, zero truncation | `offers all eighty published Sites, truncating nothing` |
| Optional key omitted → `ok: true`, `undefined`, formats to `""` | `accepts a dictionary authored before the key existed, and renders no text for it` |
| Valid `site.label` accepted and formatted exactly | `accepts and formats authored wording for the optional key` |
| Malformed `site.label` refused, never dropped | `refuses a malformed optional value instead of dropping it silently` |
| Omitting a required key still `i18n:missing-key` | `still refuses a dictionary that omits any required key` |
| `site.label` is the only optional key; reference set stays complete | *keeps `site.label` optional, and the reference set complete anyway* |

## 2. Raw Diff Proof

Both commands below were captured with `HEAD` at the implementation commit `4e11c976327e6141ff83a67ce5ed0ae2af340b7c` — the `head_commit` in the frontmatter. This report is the commit that immediately follows, so at submission `HEAD` the same range adds exactly one further whitelisted path, `.docs/03-execution/reports/EXEC-001-r0.md`.

### `git diff --name-only bc0136de09c69965356aeaddbed70b25c148900e..HEAD`

```text
tests/unit/uno-dictionary.test.ts
tests/unit/uno-site-switch.test.ts
```

Exactly the two test paths `WO-STD-001` Section 5 whitelists, plus this report at submission. No `src/**`, `deployment/**`, `scripts/**`, `docs/**`, or `package.json` entry appears.

```text
# at submission HEAD, the same command additionally prints:
.docs/03-execution/reports/EXEC-001-r0.md
```

### `git diff --stat bc0136de09c69965356aeaddbed70b25c148900e..HEAD`

```text
 tests/unit/uno-dictionary.test.ts  |  63 +++++++++++
 tests/unit/uno-site-switch.test.ts | 226 +++++++++++++++++++++++++++++++++++++
 2 files changed, 289 insertions(+)
```

## 3. Local Verification Results

All commands executed from the repository root on `wo/001-site-switch-and-optional-dictionary-tests` at `4e11c97`. Windows (PowerShell 7).

| Command | Exit Code | Raw Summary |
| --- | --- | --- |
| `pnpm lint` | `0` | `eslint .` — no output (0 errors, 0 warnings) |
| `pnpm typecheck` | `0` | `tsc --noEmit` — no output (0 errors) |
| `pnpm test` | `0` | `Test Files  83 passed (83)` / `Tests  2007 passed (2007)` / `Duration  20.70s` |
| `pnpm test:architecture` | `0` | `tests 24 / pass 24 / fail 0 / duration_ms 186.0724` |
| `pnpm build` | `0` | `Compiled successfully`; TypeScript finished; static pages generated; route table emitted (13 routes + middleware proxy) |

Per-file confirmation of the two suites under change:

| Suite | Result |
| --- | --- |
| `pnpm exec vitest run tests/unit/uno-site-switch.test.ts` | `13 passed (13)` |
| `pnpm exec vitest run tests/unit/uno-dictionary.test.ts` | `25 passed (25)` (20 pre-existing + 5 new) |

`pnpm test` moved from 82 files / 1989 tests at `bc0136de` to 83 files / 2007 tests: one new file, 18 new tests, no existing test altered or removed.

## 4. Two Expectation Corrections Made During Development (no production change)

Both were errors in an early draft of the new suite, corrected in the test file — neither exposed nor required a change to `src/**`:

1. `http:///no-host` was assumed to be a host-less address the planner would refuse. WHATWG URL parsing collapses the extra slash, so it yields `hostname: "no-host"` and is a legitimately servable HTTP address. The malformed-href matrix now uses `ftp://files.example/` (parses, host present, scheme not HTTP(S)) and `//a.example/` (protocol-relative, does not parse), each verified against Node's own `URL` before being asserted.
2. A "only one identifier matches" fixture passed `current` as `{facet-a, third}` while also supplying a `{facet-a, third}` candidate — which is the exact pair, so the planner correctly planned a control. The fixture now uses `{facet-a, elsewhere}`, leaving the facet matching but the pair unmatched.

Both corrections are recorded because the first test run of the new suite failed on them, and a Reviewer reading the commit should see that the failure was an expectation error rather than a silently weakened assertion.

## 5. Workspace Hygiene Confirmation

- **`.temp/uno-u03-browsers` preserved:** `YES` — present and untouched (`Test-Path .temp\uno-u03-browsers` → `True`), per `REV-M02-stage3.md` cross-cutting condition 2 for the later `WO-STD-002` / `WO-STD-004` Playwright runs.
- **Run-created transient files:** `NONE` — the verification gates are Vitest, `tsc`, ESLint, Node's test runner and `next build`; none of them writes into `.temp/`, and no scratch script or fixture file was created by this run.
- **No pre-existing scratch deleted or modified:** confirmed.
- **`git status --short` after the implementation commit:** clean apart from this report.

## 6. Conditions Recorded by Stage 3 Review

| Condition (`REV-M02-stage3.md` §2–§3) | Disposition |
| --- | --- |
| Cross-cutting 1 — branch from the latest accepted `work/uno-assurance` HEAD and record the exact 40-char `base_commit` | `MET` — branch created from `bc0136de09c69965356aeaddbed70b25c148900e`, recorded in the frontmatter and in both raw diff commands |
| Cross-cutting 2 — delete only own transient residue, never delete `.temp/uno-u03-browsers` | `MET` — see Section 5 |
| `WO-STD-001` (2) — neutral synthetic `{facetId, siteId}` identifiers instead of `landscapes` / `cleaning`, staying aligned with §8 | `MET` — every fixture uses `facet-a`, `facet-b`, `main`, `third`, `second`, `site-<n>`, with `.example` origins; neither legacy demo identifier appears in the new suite |
| Section 8 — zero "tests on tests", no `src/**` mocking, no source-text assertions, no hardcoded demo inventory | `MET` — every test calls the real exported function and asserts its returned value |

## 7. NEXT-AGENT HANDOFF

```markdown
### NEXT-AGENT HANDOFF
* **Current Stage:** Stage 4: Implementation (complete)
* **Target Role:** Reviewer (REV - Tier 2)
* **Active Work Order:** WO-STD-001-site-switch-and-optional-dictionary-tests
* **Target Branch:** wo/001-site-switch-and-optional-dictionary-tests
* **Base Commit SHA:** bc0136de09c69965356aeaddbed70b25c148900e
* **Head Commit SHA:** 4e11c976327e6141ff83a67ce5ed0ae2af340b7c (implementation; branch HEAD adds this EXEC report as the following commit)
* **Artefacts Produced:**
  * `tests/unit/uno-site-switch.test.ts` (new)
  * `tests/unit/uno-dictionary.test.ts` (+63 lines, appended optional-key block only)
  * `.docs/03-execution/reports/EXEC-001-r0.md`
* **Local Verification Status:**
  * `pnpm lint`: PASS (0 errors, 0 warnings)
  * `pnpm typecheck`: PASS (0 errors)
  * `pnpm test`: PASS (83 files / 2007 tests)
  * `pnpm test:architecture`: PASS (24/24 tests)
  * `pnpm build`: PASS (compiled, static pages generated)
* **Required Next Action:** Execute Stage 5 Closure Review of `WO-STD-001` on `wo/001-site-switch-and-optional-dictionary-tests`: diff-first boundary check `git diff --name-only bc0136de09c69965356aeaddbed70b25c148900e..HEAD` against the Section 5 whitelist (expect the two test paths + `EXEC-001-r0.md`), confirm all six behavioural areas and four optional-key behaviours are covered by direct production assertions, verify zero "tests on tests", then on `Closed`: move the work order to `.docs/02-work-orders/archive/`, update `.docs/state-ledger.md`, and hand off to Executor (EX - Tier 3) for `WO-STD-002` on `wo/002-browser-geometry-and-shared-shell-verification`.
```
