---
id: AUD-MXX-gate
milestone: M-XX
gate: Gate X
decision: PASS | FAIL
baseline_commit: <40-char-sha>
target_commit: <40-char-sha>
updated_by: AUD-Tier1
---

# Independent Audit Report — AUD-MXX-gate

> Audited exclusively from Git history (`git log`, `git diff <baseline>..<target>`) and archived `.docs/` artefacts in a pristine Tier 1 session.

## 1. Audit Scope & Provenance

- **Milestone / Gate:** `M-XX` / `Gate X`
- **Commit Range:** `<baseline-sha>..<target-sha>`
- **Archived Work Orders Inspected:** <list>
- **Execution & Review Reports Inspected:** <list>

## 2. Gate Verification Checklist

| Verification Item | Status | Evidence |
| --- | --- | --- |
| <Gate criterion> | `PASS \| FAIL` | `<commit / test / diff evidence>` |

## 3. Findings (by Severity)

Severity levels: `Critical` (absolute blocker), `Major` (blocks closure/audit), `Moderate` (conditional), `Minor`, `Observation`.

| ID | Severity | Area | Finding | Evidence Required to Close |
| --- | --- | --- | --- | --- |
| — | None | — | — | — |

## 4. Gate Decision & Veto Determination

- **Decision:** `PASS | FAIL (Veto)`
- **MCA Sign-Off Required:** <Yes — Stage 7 plan burn-down / corrective action>

## 5. NEXT-AGENT HANDOFF

```markdown
### NEXT-AGENT HANDOFF
* **Current Stage:** Stage 6: Independent Audit
* **Target Role:** Master Chief Architect (MCA - Tier 1)
* **Milestone / Gate:** M-XX / Gate X
* **Target Commit SHA:** <target-sha>
* **Artefacts Produced:**
  * `.docs/05-audits/reports/AUD-MXX-gate.md`
* **Required Next Action:** <Stage 7 burn-down & next milestone authorisation, or corrective work orders>
```
