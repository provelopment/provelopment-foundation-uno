---
id: EXEC-007-r0
work_order: WO-LTW-007
class: Lightweight
status: Submitted for Closure Review
milestone: M-04
branch: wo/007-hosted-origin-route-target-resolution
rework_cycle: 0
base_commit: 1c2e364e40f354a87dc21e7e49b97d9338b19e96
head_commit: a88a506d29c71887f5b66e5d38c2531405beeddf
updated_by: EX-Tier3
---

# Execution Report — EXEC-007-r0

## 1. Root Cause & Fix Summary

Post-push live verification on `https://uno.provelopment.com` revealed that JSON Pages carrying `routeTarget` actions (`/demo-1/en-001`, `/demo-1-los-angeles/en-us/portfolio`, `/demo-2/en-001/testimonials`, etc.) returned `404` from `src/proxy.ts`, whereas non-`routeTarget` JSON/Markdown Pages (`/en-001`, `/germany/en-001`, `/demo-1/en-001/legal/cookies`, `/demo-1-london/en-gb/cookies`, `/demo-2/en-001/legal/cookies`) returned `200`.

In `src/config/uno-serving.ts:625-629`, `projectQualifiedRouteTarget` called `loadUnoCandidateSource` without `manifest: authority.manifest` and `selection: authority.selection` (the sole qualified caller in the codebase to omit them, unlike lines `747`, `1125`, and `1428`). Without `selection`, `loadUnoCandidateSource` fell back to raw `deployment/uno.config.json` on disk (`https://uno-starter.example`) instead of the hosted-origin-rewritten `authority.selection` (`https://uno.provelopment.com`), causing `candidate.host` (`uno.provelopment.com`) to mismatch and refuse every `routeTarget`-bearing Page on hosted deployments while passing locally on `uno-starter.example`.

## 2. Diff & Verification

- `git diff --name-only 1c2e364e40f354a87dc21e7e49b97d9338b19e96..HEAD`:
  - `src/config/uno-serving.ts` (`+2/-0`)
  - `tests/unit/uno-serving-qualified-authority.test.ts` (`+42/-2` — added declaration-independent `projects authored routeTarget links under the stated hosted origin instead of falling back to disk selection`)
  - `.docs/03-execution/reports/EXEC-007-r0.md`
- Local Verification (all exit `0`):
  - `eslint .`: `0` errors, `0` warnings
  - `tsc --noEmit`: `0` errors
  - `vitest run tests/unit`: `83/83` files, `2008/2008` tests passed
  - `next build`: compiled cleanly (`1103ms`)
  - `verify-uno-module-boundaries.mjs`: `177 files, 516 resolved edges, 0 violations`
  - `verify-bootstrap.mjs`: `verify-bootstrap: OK`
