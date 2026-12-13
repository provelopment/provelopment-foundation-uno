---
id: REV-M03-stage3
work_order: WO-LTW-005a, WO-STD-005
class: Standard
status: Approved with Conditions
review_type: Specification Review (Stage 3)
decision: Approved with Conditions
milestone: M-03
branch: work/uno-assurance
rework_cycle: 0
base_commit: b9333cb266da59bda1877584d1c33bcd8072879a
head_commit: 284a4387323825fb3c49c97b48910d462f067837
updated_by: REV-Tier2
---

# Review Report — REV-M03-stage3

> **Stage 3 — Specification Review:** `Approved with Conditions`
> `class`, `status`, `review_type` and `decision` mirror `.docs/02-work-orders/active/WO-LTW-005a-generic-http-preference-control-target.md`, `.docs/02-work-orders/active/WO-STD-005-neutral-template-sync.md`, and `.docs/state-ledger.md`.

## 1. Deterministic Scope Boundary Check (Diff-First)

Command executed: `git diff --name-only b9333cb266da59bda1877584d1c33bcd8072879a..284a4387323825fb3c49c97b48910d462f067837`

```text
.docs/02-work-orders/active/WO-LTW-005a-generic-http-preference-control-target.md
.docs/02-work-orders/active/WO-STD-005-neutral-template-sync.md
.docs/state-ledger.md
```

- **Out-of-scope files detected:** `NONE` (strictly within `EP — Tier 2` `R/W` RBAC boundaries under §12.4)
- **Raw file list verified against EP RBAC & §5.1–5.2 work-order standards:** `PASS`

## 2. Verification & Quality Checks

- **Specification completeness (§5.1–5.2, §12.5):** `PASS` — `WO-LTW-005a` satisfies all Lightweight fields with a tight 2-path whitelist (`scripts/verify-u01-http.mjs`, `.docs/03-execution/reports/EXEC-005a-r*.md`); `WO-STD-005` satisfies all 14 mandatory Standard sections with an explicit 29-path non-`deployment/` whitelist + 8 `.documents/**` deletions + `.docs/**` scaffold sync + 1 neutral dictionary key (`deployment/i18n/en-001.json`) and explicit prohibition of `public/brand/ashcombe-*.svg` (`AUD-M02-01`).
- **Sequencing & dependency integrity:** `PASS` — `WO-LTW-005a` correctly precedes `WO-STD-005` on `work/uno-assurance` so `scripts/verify-u01-http.mjs` is byte-identical across both the 9-Site demo and the 1-Site neutral starter.
- **Absence of "tests on tests" (meta-tests / tautologies):** `PASS` — Both specifications assert exclusively real HTTP serving, single-Site runtime switcher omission, and deterministic Git parity checks.
- **Workspace hygiene & Git safety (§5.3–5.4, `REV-003-P1`):** `PASS` — Both specifications mandate pre-flight `git switch -c wo/<id>-<slug>` verification before file edits, forbid `git worktree` and destructive Git mutations, preserve `.temp/uno-u03-browsers`, and require clean `.temp/` sanitisation prior to submission.
- **Architecture & EFS boundaries preserved (`ADR-002`):** `PASS` — Zero `src/**` modifications in `WO-LTW-005a`; zero demo pollution in `WO-STD-005`.

## 3. Conditions (Non-Blocking Clarifications for Execution & Closure)

| ID | Applies To | Condition |
| --- | --- | --- |
| `C-1` | `WO-LTW-005a` | In `selectPreferenceControlTarget`, strip any trailing `/` from `binding.pathPrefix`, omit the `/home` segment completely when falling back to a Site's Home page (`${prefix}/${controlLocale}`), and provide a clean legacy-v1 fallback (`default`, `/en-001/about`, `en-001`) if `siteAddresses?.sites` is absent. |
| `C-2` | `WO-STD-005` | `wo/005-neutral-template-sync` is an independent neutral starter lineage rooted at `106d54ef8ed3315432265e8892ad12d235d43d25` and must **never** be merged into multi-Site `work/uno-assurance`. At Stage 5 closure, `REV` verifies `wo/005-neutral-template-sync` in place (retaining it for Gate 3 `AUD-M03-gate3.md` and Owner fast-forward of `template/neutral`) and commits `EXEC-005-r0.md`, `REV-005-r0.md`, and archived `WO-STD-005` cleanly on `work/uno-assurance` with `git status --short` verified empty prior to commit (`AUD-M02-03(b)`). |

## 4. Circuit Breaker & Authorisation Decision

- **Rework cycle:** `0 / 2`
- **Stage 3 decision:** `Approved with Conditions` (`C-1` on `WO-LTW-005a`; `C-2` on `WO-STD-005`)
- **Ledger & Frontmatter Action:** Updated `status: Approved with Conditions` in both active work orders and updated `.docs/state-ledger.md` authorising `EX — Tier 3` to execute `WO-LTW-005a` first.

## 5. NEXT-AGENT HANDOFF

```markdown
### NEXT-AGENT HANDOFF
* **Current Stage:** Stage 3: Work-Order Review & Authorisation (M-03 Queue Approved with Conditions)
* **Target Role:** Executor (EX - Tier 3)
* **Active Work Order:** WO-LTW-005a-generic-http-preference-control-target
* **Target Branch:** wo/005a-generic-http-preference-control-target
* **Base Commit SHA:** <stage3-head-sha>
* **Artefacts Produced:**
  * `.docs/04-reviews/reports/REV-M03-stage3.md`
  * `.docs/02-work-orders/active/WO-LTW-005a-generic-http-preference-control-target.md` (`status: Approved with Conditions`)
  * `.docs/02-work-orders/active/WO-STD-005-neutral-template-sync.md` (`status: Approved with Conditions`)
  * `.docs/state-ledger.md`
* **Local Verification Status:**
  * `pnpm test:bootstrap`: PASS (23/23 tests passed; `verify-bootstrap: OK`)
* **Required Next Action:** Execute **Stage 4: Implementation** for `WO-LTW-005a` on `wo/005a-generic-http-preference-control-target` (branched from the Stage 3 `work/uno-assurance` HEAD **before** editing any file per `REV-003-P1`), satisfying Condition `C-1` in `REV-M03-stage3.md`, strictly within `scripts/verify-u01-http.mjs` and `.docs/03-execution/reports/EXEC-005a-r0.md`. Run all Section 10 local verification gates (`node --check`, `lint`, `typecheck`, `test`, `build`, `test:http`, `test:bootstrap`) to exit `0` and hand back to Reviewer (`REV - Tier 2`) for Stage 5 Closure Review. (Do not begin `WO-STD-005` until `WO-LTW-005a` is `Closed` and merged into `work/uno-assurance`.)
```
