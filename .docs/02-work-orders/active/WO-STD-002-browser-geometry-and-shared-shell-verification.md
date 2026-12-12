---
id: WO-STD-002
class: Standard
status: Approved with Conditions
milestone: M-02
branch: wo/002-browser-geometry-and-shared-shell-verification
rework_cycle: 0
base_commit: 4398d606952a5f35033d18a14cf371b4c1e32b3c
updated_by: REV-Tier2
---

# WO-STD-002: Real-Browser Geometry, Reflow, Site-Switcher & Shared Shell Verification

## 1. Identification

- **Work-Order ID:** `WO-STD-002`
- **Title:** Real-Browser Geometry, Reflow, Site-Switcher & Shared Shell Verification
- **Class:** `Standard`
- **Target Milestone:** `M-02`
- **Assignee Tier:** `EX-Tier3`
- **Branch Name:** `wo/002-browser-geometry-and-shared-shell-verification`

## 2. Traceability

- **Parent Milestone:** `.docs/00-master-plan/milestones/M-02-presentation-and-shared-nav.md`
- **Related ADRs:** `.docs/01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md`
- **Baseline Commit SHA:** `4398d606952a5f35033d18a14cf371b4c1e32b3c` (technical baseline `c44e29c8cc113a233d1e79d5fc6d42304dbb31ce`)

## 3. Objective

Verify rendered geometry, responsive reflow, Site-switcher usability, and `bar` <-> `sidebar` header/heading stability in real headless Chromium against a local production build, applying only minimal generic shared shell/CSS/serving corrections for any reproduced defect.

## 4. Background

Technical candidate `c44e29c8` refactored `.uno-header` into two regions (`.uno-header__identity`, `.uno-header__controls`), moved `bar` navigation into a persistent bottom landmark (`--uno-bar-reserve`), and added a native `<details>` Site switcher and `(demo)` Website Directory — but was handed back without any real-browser rendering inspection. Before Gate 2 Audit and live Owner review, real Chromium geometry measurements across desktop and mobile viewports and both navigation compositions must prove zero clipping, overlap, tagline/heading jumps, or mobile dropdown overflow.

## 5. Scope Boundary

Only the files explicitly whitelisted below may be modified (only when real-browser inspection reproduces an actual shared defect):

- `src/app/globals.css`
- `src/components/uno-site-shell.tsx`
- `src/app/(site)/[...segments]/site-shell.tsx`
- `src/app/(site)/[...segments]/page.tsx`
- `src/app/(demo)/page.tsx`
- `src/config/uno-serving.ts`
- `docs/architecture/connect-shell.md`
- `.docs/03-execution/reports/EXEC-002-r*.md`

No files under `deployment/**`, `tests/**`, `package.json`, or `scripts/**` may be modified in this work order.

## 6. Starting Conditions

- Clean working tree checked out at the latest accepted `work/uno-assurance` head (after `WO-STD-001` closes).
- Dedicated branch `wo/002-browser-geometry-and-shared-shell-verification` created from base commit.
- Local `pnpm build` succeeds and Playwright headless Chromium is available (`PLAYWRIGHT_BROWSERS_PATH=.temp/uno-u03-browsers` if cached, or standard repo-local Playwright shell).

## 7. Instructions

1. Start a local production server (`pnpm build` + `pnpm start`) bound to loopback and drive real headless Chromium (via an ephemeral script confined to `.temp/`, deleted before closure) against representative routes across `Host: uno-starter.example`:
   - `/` (project introduction + Website Directory)
   - `/en-001` (Foundation Main), `/germany/en-001` (Foundation Germany)
   - `/demo-1/en-001` (Ashcombe Landscaping Worldwide), `/demo-1/london/en-gb` (regional Landscaping)
   - `/demo-2/en-001` (Ashcombe Cleaning)
2. Measure and record bounding boxes and visual/accessibility behaviour across:
   - **Viewports:** Desktop (`1440x900`, `1280x800`) and Mobile (`390x844`, `360x800`)
   - **Compositions:** `bar`, `sidebar` (`compact`), and `sidebar` (`expanded`)
   - **Themes:** `light` and `dark`
   - **Exact checks:**
     a. `.uno-header` height/width/box stability and `.uno-brand` / return-link / tagline wrapping between `bar` and `sidebar` (desktop & mobile) — zero unexpected displacement of `.uno-page-head` H1.
     b. `.uno-header__controls` layout when all controls are active simultaneously (primary CTA, 9-Site `<details>` switcher, mode chooser, theme chooser, language selector) — zero horizontal page overflow (`documentElement.scrollWidth <= window.innerWidth`), zero clipping, and open `<details>` panel stays inside viewport bounds with readable contrast and z-index above page content.
     c. Persistent bottom `bar` clearance (`--uno-bar-reserve`) over footer and bottom-most interactive/focus targets; single navigation landmark per composition (`bar` has no rail; `sidebar` has no bar).
     d. Logo/mark aspect ratio preservation, keyboard focus visibility (`Tab` navigation), and clean Site-switch target URLs across all 9 demo Sites.
     e. Measure server-render response time across the 9-Site pages to confirm `planUnoServingSiteSwitch` memoisation keeps latency bounded (record measured ms; if material degradation is observed, document evidence or optimise cleanly within `src/config/uno-serving.ts` without breaking Home fallback).
3. If any check reproduces a genuine shared layout, overflow, clipping, contrast, or geometry-shift defect, implement the minimal generic correction within Section 5 Scope Boundary and re-measure in Chromium to prove before/after resolution.
4. Delete all ephemeral inspection scripts/artefacts from `.temp/` before closure submission (do not leave screenshots or scratch scripts in the repository).

## 8. Constraints

- **Strictly zero bespoke per-Site CSS overrides, zero hardcoded demo IDs (`cleaning`, `landscapes`, `london`, etc.), and zero client-side hydration boundaries added to `UnoSiteHeader` / `UnoSiteNavigation` / `UnoSiteRail` ([ADR-002](../../01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md)).**
- Never add new npm dependencies, test frameworks, or permanent screenshot matrices.
- No operations outside `<project-root>`; keep transmitting integrations OFF.
- Clear all transient `.temp/` artefacts before Stage 5 submission.

## 9. Acceptance Criteria

- Real Chromium measurements across desktop (`1440x900`, `1280x800`) and mobile (`390x844`, `360x800`) prove:
  - Zero horizontal overflow (`scrollWidth <= innerWidth`) across all tested routes, modes, and themes.
  - `.uno-header` box and `.uno-page-head` H1 remain geometrically stable when toggling `bar` <-> `sidebar` (`compact`/`expanded`).
  - Open `<details>` Site switcher panel is fully visible within the viewport on desktop and mobile (`360x800`), marks `aria-current`, and offers all 9 valid demo Sites.
  - Persistent bottom `bar` does not obscure footer content or focus targets.
- All Section 10 local verification gates exit `0`.

## 10. Verification Gate

Execute locally with exit code `0` (strict prohibition against "tests on tests"):

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm test:architecture`
- `pnpm test:boundaries`
- `pnpm test:docs`
- `pnpm build`
- `pnpm test:http`

## 11. Evidence Required

Commit `.docs/03-execution/reports/EXEC-002-r0.md` containing:

- Exact base and head 40-char commit SHAs
- Measured Chromium geometry table (viewport x composition x route: header rect, H1 `y`, `scrollWidth/innerWidth`, switcher panel rect, render latency ms — before and after any fix)
- Raw `git diff --name-only <base-sha>..HEAD` and `git diff --stat <base-sha>..HEAD`
- Unedited exit codes and command summaries for every Section 10 gate
- Clean `.temp/` confirmation

## 12. Completion Conditions

Stop work once real-browser verification proves all Section 9 criteria and all Section 10 gates pass locally, commit `.docs/03-execution/reports/EXEC-002-r0.md`, and emit the Stage 4 `NEXT-AGENT HANDOFF` block to **Reviewer (`REV — Tier 2`)**.

## 13. Dependencies

- Upstream closed work orders: `WO-STD-001` (recommended sequential merge onto `work/uno-assurance`).

## 14. Escalation Path

Halt immediately and escalate to **MCA (`Tier 1`)** if:

- Fixing a reproduced layout/navigation defect requires altering EFS contracts, adding a client-side shell boundary, or modifying files outside Section 5 Scope Boundary.
- Rework Cycle 2 fails Stage 5 Review (automatic circuit breaker).
