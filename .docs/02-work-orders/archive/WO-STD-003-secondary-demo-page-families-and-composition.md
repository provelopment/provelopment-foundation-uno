---
id: WO-STD-003
class: Standard
status: Approved with Conditions
milestone: M-02
branch: wo/003-secondary-demo-page-families-and-composition
rework_cycle: 0
base_commit: 4398d606952a5f35033d18a14cf371b4c1e32b3c
updated_by: REV-Tier2
---

# WO-STD-003: Secondary Demo Page Families & Regional Composition Polish

## 1. Identification

- **Work-Order ID:** `WO-STD-003`
- **Title:** Secondary Demo Page Families & Regional Composition Polish
- **Class:** `Standard`
- **Target Milestone:** `M-02`
- **Assignee Tier:** `EX-Tier3`
- **Branch Name:** `wo/003-secondary-demo-page-families-and-composition`

## 2. Traceability

- **Parent Milestone:** `.docs/00-master-plan/milestones/M-02-presentation-and-shared-nav.md`
- **Related ADRs:** `.docs/01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md`
- **Baseline Commit SHA:** `4398d606952a5f35033d18a14cf371b4c1e32b3c`

## 3. Objective

Inspect representative non-Home demo page families and regional Home pages in real Chromium and refine authored `deployment/` JSON and presentation declarations so every demo Site achieves cohesive, Web-1 reference-grade visual quality using existing shared modules only.

## 4. Background

Commit `b433f575` rebuilt only the 7 business Home JSON pages (replacing regional Home local essays with module cards), leaving secondary page families (`offerings`, offering details, `portfolio`, project details, `about`, `service-area`, `testimonials`, `faqs`, `contact`, plus Foundation `main` and `germany`) uninspected in a rendered browser. This work order completes authored composition polish strictly within `deployment/` without touching platform source code.

## 5. Scope Boundary

Only the files explicitly whitelisted below may be modified:

- `deployment/efs/content/**`
- `deployment/site.config.json`
- `deployment/i18n/**`
- `.docs/03-execution/reports/EXEC-003-r*.md`

All files under `src/**`, `tests/**`, `scripts/**`, `docs/**`, and `deployment/efs/manifest.json` / `deployment/uno.config.json` / `deployment/uno.deploy.json` are strictly **read-only**.

## 6. Starting Conditions

- Clean working tree checked out at the latest accepted `work/uno-assurance` head after `WO-STD-002` is closed and merged.
- Dedicated branch `wo/003-secondary-demo-page-families-and-composition` created from that base commit.

## 7. Instructions

1. Build and serve the local production app and inspect representative rendered pages in headless Chromium (ephemeral `.temp/` script, removed before closure) across:
   - Ashcombe Landscaping Worldwide (`/demo-1/en-001` + `offerings`, one offering detail, `portfolio`, one project detail, `about`, `service-area`, `testimonials`, `faqs`, `contact`)
   - Regional Landscaping Sites (London `en-gb`, New York `en-us`, Los Angeles `en-us`, Toronto `en-ca`, Sydney `en-au` — Home + representative secondary pages)
   - Ashcombe Cleaning (`/demo-2/en-001` + `offerings`, one offering detail, `about`, `service-area`, `testimonials`, `faqs`, `contact`)
   - Foundation Main (`/en-001`, `/en-001/about`, `/en-001/components`) and Foundation Germany (`/germany/en-001`, `/germany/en-001/about`)
2. Evaluate section rhythm, visual balance, image aspect/crop integrity, CTA hierarchy, empty-space anomalies, and regional context completeness against the shared module catalog.
3. Apply targeted authored JSON/presentation refinements strictly inside `deployment/efs/content/**`, `deployment/site.config.json`, and `deployment/i18n/**` (e.g., restoring concise regional context sections below cards where helpful, tightening sparse prose-only pages using existing supported built-in modules and existing owned media assets).
4. Preserve all semantic content ownership, full BCP 47 locales, fictional demonstration notices, real public internal link targets, and OFF transmitting integrations.
5. Delete all ephemeral inspection files from `.temp/` before closure submission.

## 8. Constraints

- **Strictly zero source code edits (`src/**`), zero manifest/routing schema changes, and zero new external images or third-party assets.**
- Reuse existing supported built-in modules and existing owned media under `deployment/content/assets/**` / `deployment/efs/capsule/**` only.
- Do not impose artificial visual uniformity across unrelated Sites; preserve Foundation Main/Germany `narrow` editorial framing alongside business `wide` framing.
- Zero "tests on tests"; no operations outside `<project-root>`; clear `.temp/` before submission.

## 9. Acceptance Criteria

- Every inspected representative page across all 9 demo Sites renders HTTP `200` with zero broken images, zero console/page errors, zero horizontal overflow, and balanced section rhythm.
- All fictional notices, full locale tags, and valid EFS/module document contracts remain 100% intact.
- All Section 10 local verification gates exit `0`.

## 10. Verification Gate

Execute locally with exit code `0`:

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm test:docs`
- `pnpm build`
- `pnpm test:http`

## 11. Evidence Required

Commit `.docs/03-execution/reports/EXEC-003-r0.md` containing:

- Exact base and head 40-char commit SHAs
- Concise before/after visual inspection observations per page family
- Raw `git diff --name-only <base-sha>..HEAD` and `git diff --stat <base-sha>..HEAD`
- Unedited exit codes and command summaries for every Section 10 gate
- Clean `.temp/` confirmation

## 12. Completion Conditions

Stop work once all representative page families are verified and all Section 10 gates pass locally, commit `.docs/03-execution/reports/EXEC-003-r0.md`, and emit the Stage 4 `NEXT-AGENT HANDOFF` block to **Reviewer (`REV — Tier 2`)**.

## 13. Dependencies

- Upstream closed work orders: `WO-STD-002` (shared CSS and shell geometry must be settled before authoring secondary page adjustments).

## 14. Escalation Path

Halt immediately and escalate to **MCA (`Tier 1`)** if:

- Achieving reference-grade presentation on any secondary page family reveals a platform CSS or module-renderer defect requiring changes in `src/**` (outside Section 5 Scope Boundary).
- Rework Cycle 2 fails Stage 5 Review (automatic circuit breaker).
