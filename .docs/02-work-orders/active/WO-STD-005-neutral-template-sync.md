---
id: WO-STD-005
class: Standard
status: Approved with Conditions
milestone: M-03
branch: wo/005-neutral-template-sync
rework_cycle: 0
base_commit: 106d54ef8ed3315432265e8892ad12d235d43d25
updated_by: REV-Tier2
---

# WO-STD-005: Neutral Template Synchronisation & Verification

> **Class:** Standard Work Order (`.docs/operating-procedure.md` §5.1–5.2 — all 14 sections mandatory; Stage 3 `REV` approval and Stage 5 diff-first Closure Review required).

## 1. Identification

- **Work-Order ID:** `WO-STD-005`
- **Title:** Neutral Template Synchronisation & Verification
- **Class:** `Standard`
- **Target Milestone:** `M-03`
- **Assignee Tier:** `EX-Tier3`
- **Branch Name:** `wo/005-neutral-template-sync`

## 2. Traceability

- **Parent Milestone:** `.docs/00-master-plan/milestones/M-03-neutral-template-sync.md`
- **Related ADRs:**
  - `.docs/01-architecture/adrs/ADR-001-governance-and-workflow-migration.md`
  - `.docs/01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md` (Decision §4 & Gate 2 Sign-Off Disposition `AUD-M02-01..04`)
- **Gate 2 Audit Provenance:** `.docs/05-audits/reports/AUD-M02-gate2.md` (`PASS`, audited platform commit `f8e1747d6821692926e44c05e595ef3b3e2e77f0`)
- **Neutral Starter Baseline Commit SHA:** `106d54ef8ed3315432265e8892ad12d235d43d25`
- **Platform Source Commit SHA:** `work/uno-assurance` closure HEAD immediately after `WO-LTW-005a` closes (`REV-005a-r0`), whose non-`.docs/` tree equals `f8e1747d6821692926e44c05e595ef3b3e2e77f0` plus the generic `scripts/verify-u01-http.mjs` fix from `WO-LTW-005a`.

## 3. Objective

Synchronise the Gate 2–approved generic platform, shell, CSS, governance scaffold, tests, scripts, and product documentation onto the `106d54ef8ed3315432265e8892ad12d235d43d25` neutral starter lineage on branch `wo/005-neutral-template-sync` while preserving strictly neutral single-Entity, single-Facet, single-Site branding, configuration, and content and passing all local verification suites.

## 4. Background

`template/neutral` (`106d54ef8ed3315432265e8892ad12d235d43d25`) was carved from production commit `e050c1a1` prior to `M-01` (governance migration to `.docs/`) and `M-02` (composition-independent two-region header, persistent bottom `bar`, unbounded Site switcher, mobile rail/panel CSS fixes, unit tests, and Website Directory HTTP checks). To maintain one authoritative platform engine across both the full multi-Site demonstration and the neutral consumer starter (`ADR-002` §4), every non-`deployment/` platform file (excluding demo-only `public/brand/ashcombe-*.svg`) must match the Gate 2–approved platform tree byte for byte, legacy `.documents/` must be retired in favour of `.docs/`, and all 12 neutral `deployment/**` files must remain strictly free of demo branding, copy, locales, or multi-Site bindings.

## 5. Scope Boundary

Only the files/directories explicitly whitelisted below may be added, modified, or deleted on `wo/005-neutral-template-sync` relative to `106d54ef8ed3315432265e8892ad12d235d43d25`. Any diff outside this list fails Stage 5 review immediately.

- **Deleted legacy governance (8 paths):**
  - `.documents/**` (all 8 files retired)
- **Synchronised governance scaffold & execution report:**
  - `.docs/**` (copied from the post-`WO-LTW-005a` `work/uno-assurance` HEAD, plus `.docs/03-execution/reports/EXEC-005-r*.md`)
- **Synchronised non-`deployment/` platform, toolchain, test, script, and public-doc files (29 paths, byte-identical to post-`WO-LTW-005a` `work/uno-assurance` HEAD):**
  - `.github/workflows/verify-bootstrap.yml`
  - `.github/workflows/verify-u01.yml`
  - `.gitignore`
  - `.vercelignore`
  - `AGENTS.md`
  - `OPERATIONS.md`
  - `README.md`
  - `docs/architecture/connect-shell.md`
  - `eslint.config.mjs`
  - `next.config.ts`
  - `package.json`
  - `tsconfig.json`
  - `scripts/package-release.mjs`
  - `scripts/uno-i18n-migration.mjs`
  - `scripts/verify-bootstrap.mjs`
  - `scripts/verify-u01-http.mjs`
  - `scripts/verify-u06-distribution.mjs`
  - `src/app/(demo)/page.tsx`
  - `src/app/(site)/[...segments]/page.tsx`
  - `src/app/(site)/[...segments]/site-shell.tsx`
  - `src/app/globals.css`
  - `src/application/plan-uno-site-switch.ts`
  - `src/components/uno-site-shell.tsx`
  - `src/config/uno-serving.ts`
  - `src/core/i18n/uno-dictionary.ts`
  - `tests/architecture/u01-boundaries.test.mjs`
  - `tests/bootstrap.test.mjs`
  - `tests/unit/uno-dictionary.test.ts`
  - `tests/unit/uno-site-switch.test.ts`
- **Single optional neutral dictionary key addition (1 path in `deployment/`):**
  - `deployment/i18n/en-001.json` (adding `"site.label": "Website"` ONLY; all other 11 neutral `deployment/**` files MUST remain byte-identical to `106d54ef8ed3315432265e8892ad12d235d43d25`)

**Explicitly Forbidden Paths:**
- `public/brand/ashcombe-cleaning.svg` and `public/brand/ashcombe-landscapes.svg` MUST NOT be added (`git ls-files public` MUST equal strictly `public/brand/uno-logo.svg` and `public/uno-logo.svg`).
- Zero files may be added to `deployment/**`, and zero edits may occur to the other 11 neutral `deployment/**` files (`actions.config.json`, `wo078-family-plate.png`, `about.en-001.md`, `components.en-001.json`, `home.en-001.json`, `home.en-001.md`, `manifest.json`, `site.config.json`, `uno.config.json`, `uno.deploy.json`, `uno.env.example`).

## 6. Starting Conditions

- `WO-LTW-005a` is `Closed` and merged into `work/uno-assurance` (let `<platform-sha>` denote that verified `work/uno-assurance` HEAD).
- Clean working tree inside `<project-root>` (`git status --short` empty).
- Local Playwright browser cache `.temp/uno-u03-browsers` is present and preserved.
- Pre-existing external worktree entry on `template/neutral` is untouched (zero `git worktree` commands).

## 7. Instructions

1. **Pre-Flight Branch Discipline (`REV-003-P1`):**
   - Record `<platform-sha> = git rev-parse work/uno-assurance`.
   - Create and switch to the neutral sync branch strictly from `106d54ef8ed3315432265e8892ad12d235d43d25` BEFORE modifying any file:
     `git switch -c wo/005-neutral-template-sync 106d54ef8ed3315432265e8892ad12d235d43d25`
   - Confirm `git branch --show-current` outputs `wo/005-neutral-template-sync` and `work/uno-assurance` remains unmoved at `<platform-sha>`.
2. **Retire Legacy `.documents/` & Sync `.docs/` Governance Scaffold:**
   - Remove legacy `.documents/`: `git rm -r .documents`
   - Restore `.docs/` from `<platform-sha>`: `git checkout <platform-sha> -- .docs`
3. **Synchronise Exact Non-`deployment/` Platform Files (29 Paths):**
   - Check out the exact 29 whitelisted non-`deployment/` platform paths from `<platform-sha>` via `git checkout <platform-sha> -- <paths...>` so they are byte-identical to `<platform-sha>`.
   - Do **not** check out `public/brand/ashcombe-cleaning.svg` or `public/brand/ashcombe-landscapes.svg`.
4. **Update Single Neutral Dictionary Key:**
   - Sync `deployment/i18n/en-001.json` from `<platform-sha>` (or add `"site.label": "Website"` in exact key order matching `<platform-sha>:deployment/i18n/en-001.json`), and confirm `git diff 106d54ef8ed3315432265e8892ad12d235d43d25 -- deployment` shows **only** that 1-line addition in `deployment/i18n/en-001.json`.
5. **Verify Parity & Neutrality Deterministically:**
   - Confirm `git diff <platform-sha> -- ":!deployment" ":!.docs" ":!public/brand/ashcombe-*.svg"` returns empty output (0 bytes).
   - Confirm `git ls-files .documents` returns empty output.
   - Confirm `git ls-files public` returns strictly `public/brand/uno-logo.svg` and `public/uno-logo.svg`.
   - Confirm `git ls-files deployment` returns strictly the 12 neutral starter paths from `106d54ef8ed3315432265e8892ad12d235d43d25`.
6. **Execute Full Local Verification Suites & Single-Site Runtime Proof:**
   - Run every command in Section 10 locally (`$env:PLAYWRIGHT_BROWSERS_PATH = ".temp/uno-u03-browsers"` before Playwright suites).
   - In `pnpm test:http` raw output, confirm and record:
     - `GET /` emits `1 declared Site Home link(s)` (`https://uno-starter.example/en-001`) (`AUD-M02-02`), and
     - Preference controls pass on `foundation/main` (`/en-001/about`).
   - Verify via a clean local loopback HTTP read (or build output / production server check, stopping the server cleanly before submission) that `/en-001`, `/en-001/about`, and `/en-001/components` all return HTTP `200` and contain **zero** `uno-sites__disclosure` / `uno-sites` switcher markup (single-Site automatic omission via `planUnoSiteSwitch` -> `site-switch:single-site`).
7. **Hygiene & Submission:**
   - Delete any run-created temporary scripts or logs in `.temp/` while preserving `.temp/uno-u03-browsers`.
   - Commit the synchronised tree on `wo/005-neutral-template-sync`, then write and commit `.docs/03-execution/reports/EXEC-005-r0.md`.
   - Do **not** push or alter `template/neutral`, `main`, or `work/uno-assurance`.

## 8. Constraints

- Never read, write, or execute outside `<project-root>`.
- Never run `git worktree`, `git push --force`, `git push --force-with-lease`, `git reset --hard`, `git filter-repo`, or `git submodule`.
- Zero demo-business branding, copy, locales (`en-au`, `en-ca`, `en-gb`, `en-us`), or assets (`ashcombe-*.svg`, `landscapes`, `cleaning`, `germany`) may enter `wo/005-neutral-template-sync`.
- Zero bespoke per-Site CSS overrides, zero new client hydration boundaries, and zero "tests on tests".
- Keep all transmitting integrations OFF.

## 9. Acceptance Criteria

- `git diff <platform-sha>..HEAD -- ":!deployment" ":!.docs" ":!public/brand/ashcombe-*.svg"` is completely empty (100% platform parity).
- `git diff --name-only 106d54ef8ed3315432265e8892ad12d235d43d25..HEAD` contains exclusively Section 5 whitelisted paths.
- `git ls-files .documents` is empty; `git ls-files public` contains exclusively `public/brand/uno-logo.svg` and `public/uno-logo.svg`; `git ls-files deployment` contains exclusively the 12 neutral starter paths (11 byte-identical to `106d54ef`, plus `"site.label": "Website"` in `deployment/i18n/en-001.json`).
- Served neutral starter pages (`/en-001`, `/en-001/about`, `/en-001/components`) return HTTP `200` with zero header Site switcher markup (`uno-sites__disclosure` absent), and `GET /` proves `1 declared Site Home link(s)` in raw `pnpm test:http` output.
- All 15 local verification commands in Section 10 exit `0`.
- Working tree is clean (`git status --short` empty) and zero `wo005*` residue exists in `.temp/` (`.temp/uno-u03-browsers` preserved).

## 10. Verification Gate

Execute locally with exit code `0` on `wo/005-neutral-template-sync` before submission (with `$env:PLAYWRIGHT_BROWSERS_PATH = ".temp/uno-u03-browsers"`):

- `pnpm test:bootstrap`
- `pnpm test:architecture`
- `node --test tests/deployment/node26-security-floor.test.mjs`
- `pnpm test:boundaries`
- `pnpm test:docs`
- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm build`
- `pnpm test:bundle:privacy`
- `node scripts/verify-u07-function-inputs.mjs`
- `pnpm test:http`
- `pnpm test:contact`
- `pnpm test:extension`
- `pnpm test:contact:states`

## 11. Evidence Required

Record in `.docs/03-execution/reports/EXEC-005-r0.md`:

- Exact `<platform-sha>`, base commit (`106d54ef8ed3315432265e8892ad12d235d43d25`), implementation commit SHA, and report commit SHA
- Raw empty output of `git diff <platform-sha>..HEAD -- ":!deployment" ":!.docs" ":!public/brand/ashcombe-*.svg"`
- Raw output of `git ls-files public`, `git ls-files deployment`, `git ls-files .documents`, and `git diff 106d54ef8ed3315432265e8892ad12d235d43d25..HEAD -- deployment`
- Raw `git diff --stat 106d54ef8ed3315432265e8892ad12d235d43d25..HEAD` and `git diff --name-only 106d54ef8ed3315432265e8892ad12d235d43d25..HEAD`
- Unedited exit codes and summary outputs for all 15 Section 10 verification commands (explicitly quoting the `1 declared Site Home link(s)` and `foundation/main` preference-control lines from `pnpm test:http`)
- Single-Site header switcher absence proof (`uno-sites__disclosure` count = `0` on `/en-001`, `/en-001/about`, `/en-001/components`)
- Clean `git status --short` and `.temp/` hygiene proof (`.temp/uno-u03-browsers` preserved; zero `wo005*` residue)

## 12. Completion Conditions

Stop execution and emit the Stage 4 `NEXT-AGENT HANDOFF` block to **Reviewer (`REV — Tier 2`)** once all Section 9 acceptance criteria and all 15 Section 10 verification commands exit `0` and `.docs/03-execution/reports/EXEC-005-r0.md` is committed on `wo/005-neutral-template-sync`.

## 13. Dependencies

- Upstream closed work orders: `WO-LTW-005a` (must be `Closed` and merged into `work/uno-assurance` prior to creating `wo/005-neutral-template-sync`).

## 14. Escalation Path

Halt execution immediately and escalate to MCA (`Tier 1`) if:

- Any Section 10 verification script fails due to an unexpected multi-Site demo assumption outside `scripts/verify-u01-http.mjs`.
- Required edits exceed the Section 5 Scope Boundary or conflict with `ADR-002` §4 neutrality invariants.
- Rework Cycle 2 fails Stage 5 review (automatic circuit breaker).
