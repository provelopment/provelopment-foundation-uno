---
id: WO-LTW-005a
class: Lightweight
status: Approved with Conditions
milestone: M-03
branch: wo/005a-generic-http-preference-control-target
rework_cycle: 0
base_commit: 284a4387323825fb3c49c97b48910d462f067837
updated_by: REV-Tier2
---

# WO-LTW-005a: Derive Preference-Control HTTP Gate Target Generically & Tighten Directory Guard

> **Class:** Lightweight Work Order (`.docs/operating-procedure.md` §5.1 — 6 core fields; queued alongside `WO-STD-005` for Stage 3 `REV` review and mandatory Stage 5 diff-first Closure Review).

## 1. Identification

- **Work-Order ID:** `WO-LTW-005a`
- **Title:** Derive Preference-Control HTTP Gate Target Generically & Tighten Directory Guard
- **Class:** `Lightweight`
- **Target Milestone:** `M-03` (pre-sync prerequisite for `WO-STD-005`)
- **Assignee Tier:** `EX-Tier3`
- **Branch Name:** `wo/005a-generic-http-preference-control-target`

## 3. Objective

Replace the hardcoded demo preference-control path (`"/demo-2/en-001/about"` / `"cleaning/ww"`) in `scripts/verify-u01-http.mjs:674-693` with a generic target derived from the active installation's committed declarations and remove the redundant `siteHomeLinks.length === 0 ||` short-circuit on line `440` (`AUD-M02-02`) so the byte-identical `scripts/verify-u01-http.mjs` passes unchanged across both the 9-Site demo (`work/uno-assurance`) and the 1-Site neutral starter (`wo/005-neutral-template-sync`).

## 5. Scope Boundary

Only the files explicitly whitelisted below may be modified. Any diff outside this list fails Stage 5 review immediately.

- `scripts/verify-u01-http.mjs`
- `.docs/03-execution/reports/EXEC-005a-r*.md`

## 7. Instructions

1. **Pre-Flight Branch Discipline (`REV-003-P1`):** Before modifying any file, create and confirm the dedicated task branch from `work/uno-assurance`:
   - `git switch -c wo/005a-generic-http-preference-control-target <base-commit-sha>`
   - Verify `git branch --show-current` outputs `wo/005a-generic-http-preference-control-target` and `work/uno-assurance` remains unmoved.
2. **Tighten Website Directory Completeness Guard (`AUD-M02-02`):**
   - At `scripts/verify-u01-http.mjs:439-445`, remove the leading `siteHomeLinks.length === 0 ||` clause so the assertion evaluates strictly:
     `uniqueSiteHomeLinks.size === siteHomeLinks.length && missingSiteHomeLinks.length === 0 && siteHomeLinks.length === declaredHomes.size`.
   - Confirm this still passes when `declaredHomes.size === 0` (legacy v1: `0 === 0 && 0 === 0 && 0 === 0`) while failing closed if an installation declares `declaredHomes.size > 0` and `GET /` emits zero directory links.
3. **Derive Preference-Control Target Generically (`scripts/verify-u01-http.mjs:670-695`):**
   - Add a small helper `selectPreferenceControlTarget({ manifest, siteAddresses, presentation })` that reads only the already-loaded `manifest`, `siteAddresses`, and `presentation` declarations (zero hardcoded Site names, prefixes, or locale literals):
     - Enumerate bound Sites whose `site.config.json` entry declares `theme === "auto"`, `modeChooser === true`, and a non-null `layout` (so all five controls — `theme`, `layout`, `rail`, `nav`, `language` — are active).
     - Prefer a bound **prefixed** Site (`binding.pathPrefix` non-empty) that publishes a non-Home Page (e.g. `about`, else `home`) in its `defaultLocale`, so multi-Site installations continue to exercise the prefixed-Site same-Page redirect regression proof; otherwise fall back to the first matching entry Site (selecting `foundation/main` at `/en-001/about` on the 1-Site neutral starter).
     - Return `{ controlSite: "${facetId}/${siteId}", controlPage: "${prefix}/${defaultLocale}/${routePath}", controlLocale: defaultLocale.toLowerCase() }` (omitting trailing `/` when `routePath` is `"home"`).
     - Update the `language` row in the control loop (`scripts/verify-u01-http.mjs:693`) to use `controlLocale` rather than hardcoded `"en-001"`.
   - Confirm `git grep -n -E "(demo-1|demo-2|landscapes|cleaning|germany|ashcombe)" scripts/verify-u01-http.mjs` returns zero matches.
4. **Constraints & Hygiene:**
   - Do not modify `src/**`, `tests/**`, `deployment/**`, `docs/**`, or any other file outside Section 5.
   - Confine any scratch files to `.temp/`, delete run-created scratch files before submission, and preserve `.temp/uno-u03-browsers`.
   - Commit implementation and `.docs/03-execution/reports/EXEC-005a-r0.md` on `wo/005a-generic-http-preference-control-target`.

## 9. Acceptance Criteria

- `git diff --name-only <base-sha>..HEAD` lists exclusively `scripts/verify-u01-http.mjs` and `.docs/03-execution/reports/EXEC-005a-r0.md`.
- `scripts/verify-u01-http.mjs` contains zero hardcoded demo identifiers (`demo-1`, `demo-2`, `cleaning`, `landscapes`, `germany`, `ashcombe`) and zero `siteHomeLinks.length === 0 ||` bypass.
- On the 9-Site demo (`work/uno-assurance`), `selectPreferenceControlTarget` selects a prefixed Site and all 5 preference controls pass same-Page `303` redirect, cookie, prefetch, and hostile-target checks.
- All Section 10 local verification gates exit `0`, including `pnpm test:http` (`758 passed, 0 failed`).

## 10. Verification Gate

Execute locally with exit code `0` before submission:

- `node --check scripts/verify-u01-http.mjs`
- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm build`
- `pnpm test:http`
- `pnpm test:bootstrap`
