---
id: EXEC-XXX-r0
work_order: WO-STD-XXX
class: Standard
status: Submitted for Closure Review
milestone: M-XX
branch: wo/XXX-slug
rework_cycle: 0
base_commit: <40-char-sha>
head_commit: <40-char-sha>
updated_by: EX-Tier3
---

# Execution Report — EXEC-XXX-r0

## 1. Summary of Changes

<Concise factual summary of implemented changes within the authorised scope boundary.>

## 2. Raw Diff Proof

### `git diff --name-only <base-sha>..HEAD`

```text
<exact command output>
```

### `git diff --stat <base-sha>..HEAD`

```text
<exact command output>
```

## 3. Local Verification Results

| Command | Exit Code | Raw Summary |
| --- | --- | --- |
| `pnpm lint` | `0` | `<output>` |
| `pnpm typecheck` | `0` | `<output>` |
| `pnpm test` | `0` | `<output>` |
| `pnpm build` | `0` | `<output>` |

## 4. Workspace Hygiene Confirmation

- `.temp/` cleared: `YES`
- `git status --short`: clean

## 5. NEXT-AGENT HANDOFF

```markdown
### NEXT-AGENT HANDOFF
* **Current Stage:** Stage 4: Implementation
* **Target Role:** Reviewer (REV - Tier 2)
* **Active Work Order:** WO-STD-XXX-<slug>
* **Target Branch:** wo/XXX-<slug>
* **Base Commit SHA:** <base-sha>
* **Head Commit SHA:** <head-sha>
* **Artefacts Produced:**
  * `.docs/03-execution/reports/EXEC-XXX-r0.md`
* **Local Verification Status:**
  * `pnpm lint`: PASS
  * `pnpm typecheck`: PASS
  * `pnpm test`: PASS
  * `pnpm build`: PASS
* **Required Next Action:** Execute Stage 5 Closure Review; enforce diff boundary `git diff --name-only <base-sha>..HEAD`.
```
