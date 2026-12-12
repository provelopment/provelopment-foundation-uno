---
id: REV-XXX-r0
work_order: WO-STD-XXX
review_type: Closure Review
decision: Closed | Rework Required | Escalated
milestone: M-XX
branch: wo/XXX-slug
rework_cycle: 0
base_commit: <40-char-sha>
head_commit: <40-char-sha>
updated_by: REV-Tier2
---

# Review Report — REV-XXX-r0

## 1. Deterministic Scope Boundary Check (Diff-First)

Command executed: `git diff --name-only <base-sha>..HEAD`

- **Out-of-scope files detected:** `NONE` (if any, review fails immediately)
- **Raw file list verified against Section 5 whitelist:** `PASS | FAIL`

## 2. Verification & Quality Checks

- **Local verification suites passed with exit code 0:** `PASS | FAIL`
- **Absence of "tests on tests" (meta-tests / tautologies):** `PASS | FAIL`
- **Workspace hygiene (`.temp/` empty, no stray files):** `PASS | FAIL`
- **Architecture & EFS boundaries preserved:** `PASS | FAIL`

## 3. Findings

| Severity | Finding | Required Remediation |
| --- | --- | --- |
| None | — | — |

## 4. Circuit Breaker & Closure Decision

- **Rework cycle:** `0 / 2` (if Cycle 2 fails, must transition to `Escalated` — never re-issue `Rework Required`)
- **Decision:** `Closed | Rework Required | Escalated`
- **Archive & Ledger Action:** <If Closed: moved work order to `.docs/02-work-orders/archive/` and updated `.docs/state-ledger.md`.>

## 5. NEXT-AGENT HANDOFF

```markdown
### NEXT-AGENT HANDOFF
* **Current Stage:** Stage 5: Execution Review
* **Target Role:** <EP / EX / MCA / AUD>
* **Active Work Order:** WO-STD-XXX-<slug>
* **Target Branch:** wo/XXX-<slug>
* **Base Commit SHA:** <base-sha>
* **Head Commit SHA:** <head-sha>
* **Artefacts Produced:**
  * `.docs/04-reviews/reports/REV-XXX-r0.md`
* **Required Next Action:** <Exact next stage action>
```
