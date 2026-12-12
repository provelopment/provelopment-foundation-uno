---
id: REV-M02-stage3
work_order: WO-LTW-000, WO-STD-001, WO-STD-002, WO-STD-003, WO-STD-004
class: Standard
status: Approved with Conditions
review_type: Specification Review (Stage 3)
decision: Approved with Conditions
milestone: M-02
branch: work/uno-assurance
rework_cycle: 0
base_commit: 4398d606952a5f35033d18a14cf371b4c1e32b3c
head_commit: e8c45ef515b2b20d38386ca0dbafc9b86fc40bac
updated_by: REV-Tier2
updated_at: 2026-12-12
---

# Stage 3 Work-Order Review & Authorisation Report — REV-M02-stage3

## 1. Diff-First Stage 2 Scope Verification

Command executed: `git diff --name-only 4398d606952a5f35033d18a14cf371b4c1e32b3c..e8c45ef515b2b20d38386ca0dbafc9b86fc40bac`

- **EP RBAC Boundary Check (§12.4):** `PASS` — Stage 2 commit `e8c45ef5` modified exclusively `.docs/state-ledger.md` and the five active work orders under `.docs/02-work-orders/active/`.
- **Specification Compliance (§5.1, §5.2, §12.5, `ADR-002`):** `PASS` — All five work orders include valid §12.5 YAML frontmatter, deterministic file whitelists (including `EXEC-XXX-r*.md`), explicit anti-meta-test prohibitions, and `ADR-002` architectural boundaries.

## 2. Cross-Cutting Conditions (Mandatory for All Five Work Orders)

1. **Dynamic `base_commit` Tracking:** Each Executor (`EX — Tier 3`) must branch its `wo/<num>-<slug>` branch from the latest accepted `work/uno-assurance` HEAD after its upstream dependencies merge, and record that exact 40-char `base_commit` SHA in `EXEC-<NUM>-r0.md` and `git diff --name-only <base-sha>..HEAD`.
2. **`.temp/` Hygiene & Playwright Cache Preservation:** `.temp/uno-u03-browsers` is present locally and required by `WO-STD-002` and `WO-STD-004`. Executors must delete **only transient scripts/artefacts created by their own run** and **must not delete `.temp/uno-u03-browsers`**, confirming zero run-created residue via `git status --short`.

## 3. Per-Work-Order Decisions & Specific Conditions

| Work Order | Class | Decision | Specific Execution Conditions |
| --- | --- | --- | --- |
| `WO-LTW-000` | Lightweight | **`Approved with Conditions`** | (1) Cross-cutting conditions 1–2; (2) also run `pnpm build` (§6.1) and `node --check scripts/verify-u06-distribution.mjs`; (3) scoped RBAC carve-out authorises edits strictly to the 5 whitelisted files + `EXEC-000-r*.md`. |
| `WO-STD-001` | Standard | **`Approved with Conditions`** | (1) Cross-cutting conditions 1–2; (2) in `tests/unit/uno-site-switch.test.ts`, use neutral synthetic `{facetId, siteId}` identifiers (e.g., `facet-a` / `facet-b`, `siteId: "main"`) instead of `landscapes`/`cleaning` to stay strictly aligned with §8. |
| `WO-STD-002` | Standard | **`Approved with Conditions`** | (1) Cross-cutting conditions 1–2 (branch post-`WO-STD-001`); (2) cleanly terminate local `pnpm start` after Chromium inspection and before `pnpm test:http` (note: if zero defects reproduce, a report-only diff with `EXEC-002-r0.md` is valid). |
| `WO-STD-003` | Standard | **`Approved with Conditions`** | (1) Cross-cutting conditions 1–2 (branch post-`WO-STD-002`); (2) cleanly terminate local `pnpm start` after Chromium inspection and before `pnpm test:http`; (3) scoped RBAC confirmation authorises edits strictly to the 3 whitelisted `deployment/` paths + `EXEC-003-r*.md`. |
| `WO-STD-004` | Standard | **`Approved with Conditions`** | (1) Cross-cutting conditions 1–2 (branch post-`WO-LTW-000` and `WO-STD-001`..`003`); (2) use PowerShell 5.1 syntax (`$env:PLAYWRIGHT_BROWSERS_PATH = ".temp/uno-u03-browsers"`) for `pnpm test:extension` and `pnpm test:contact:states`; (3) verify zero bespoke per-Site CSS or hardcoded demo identifiers in `src/` via content-level diff hunks (`git diff e050c1a15f60b10476bd3b1f55c5f23e7da3a24d..HEAD -- src/`), not `--name-only` alone. |

## 4. Recommended Execution Sequence

1. **`WO-LTW-000`** (`wo/000-governance-polish`) — independent; closes Gate 1 minor template/validator items first.
2. **`WO-STD-001`** (`wo/001-site-switch-and-optional-dictionary-tests`) — independent; establishes direct unit tests for `planUnoSiteSwitch` and `UNO_DICTIONARY_OPTIONAL_KEYS`.
3. **`WO-STD-002`** (`wo/002-browser-geometry-and-shared-shell-verification`) — depends on `WO-STD-001`.
4. **`WO-STD-003`** (`wo/003-secondary-demo-page-families-and-composition`) — depends on `WO-STD-002`.
5. **`WO-STD-004`** (`wo/004-gate2-full-regression-and-candidate-readiness`) — depends on `WO-LTW-000` and `WO-STD-001`..`003`.
