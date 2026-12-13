---
id: REV-XXX-r0
work_order: WO-STD-XXX
class: Standard | Lightweight | Spike
status: Approved | Approved with Conditions | Rejected | Closed | Rework Required | Escalated
review_type: Specification Review (Stage 3) | Closure Review (Stage 5)
decision: Approved | Approved with Conditions | Rejected | Closed | Rework Required | Escalated
milestone: M-XX
branch: wo/XXX-slug
rework_cycle: 0
base_commit: <40-char-sha>
head_commit: <40-char-sha>
updated_by: REV-Tier2
---

# Review Report — REV-XXX-r0

> **Decision vocabulary is stage-specific (delete the line that does not apply):**
> - **Stage 3 — Specification Review:** `Approved` | `Approved with Conditions` | `Rejected`.
> - **Stage 5 — Closure Review:** `Closed` | `Rework Required` | `Escalated`.
>
> `class`, `status`, `review_type` and `decision` mirror the values recorded in `work_order` and in `.docs/state-ledger.md`.

## 1. Deterministic Scope Boundary Check (Diff-First)

Command executed: `git diff --name-only <base-sha>..HEAD`

- **Out-of-scope files detected:** `NONE` (if any, review fails immediately)
- **Raw file list verified against the work order whitelist:** `PASS | FAIL`

## 2. Verification & Quality Checks

- **Local verification suites passed with exit code 0:** `PASS | FAIL`
- **Absence of "tests on tests" (meta-tests / tautologies):** `PASS | FAIL`
- **Workspace hygiene (`.temp/` transient residue cleared, `.temp/uno-u03-browsers` preserved):** `PASS | FAIL`
- **Architecture & EFS boundaries preserved:** `PASS | FAIL`

## 3. Findings

| Severity | Finding | Required Remediation |
| --- | --- | --- |
| None | — | — |

## 4. Circuit Breaker & Closure Decision

- **Rework cycle:** `0 / 2` (if Cycle 2 fails, must transition to `Escalated` — never re-issue `Rework Required`)
- **Stage 3 decision:** `Approved | Approved with Conditions | Rejected` (delete this line for a Stage 5 report)
- **Stage 5 decision:** `Closed | Rework Required | Escalated` (delete this line for a Stage 3 report)
- **Archive & Ledger Action:** <If Closed: moved work order to `.docs/02-work-orders/archive/` and updated `.docs/state-ledger.md`; if Approved with Conditions: recorded the conditions in the work order `status` frontmatter and the state ledger.>

## 5. NEXT-AGENT HANDOFF

```markdown
### NEXT-AGENT HANDOFF
* **Current Stage:** Stage 3: Work-Order Review & Authorisation | Stage 5: Execution Review
* **Target Role:** <EP / EX / MCA / AUD>
* **Active Work Order:** WO-STD-XXX-<slug>
* **Target Branch:** wo/XXX-<slug>
* **Base Commit SHA:** <base-sha>
* **Head Commit SHA:** <head-sha>
* **Artefacts Produced:**
  * `.docs/04-reviews/reports/REV-XXX-r0.md`
* **Local Verification Status:**
  * `pnpm lint`: PASS | FAIL (<raw summary>)
  * `pnpm typecheck`: PASS | FAIL (<raw summary>)
  * `pnpm test`: PASS | FAIL (<raw summary>)
  * `pnpm build`: PASS | FAIL (<raw summary>)
* **Required Next Action:** <Exact next stage action>
```

