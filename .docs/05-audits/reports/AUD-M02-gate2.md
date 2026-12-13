---
id: AUD-M02-gate2
milestone: M-02
gate: Gate 2
decision: PASS
baseline_commit: e050c1a15f60b10476bd3b1f55c5f23e7da3a24d
gate1_signoff_commit: 4398d606952a5f35033d18a14cf371b4c1e32b3c
technical_baseline_commit: c44e29c8cc113a233d1e79d5fc6d42304dbb31ce
target_commit: f8e1747d6821692926e44c05e595ef3b3e2e77f0
updated_by: AUD-Tier1
updated_at: 2026-12-13
---

# Independent Audit Report — AUD-M02-gate2 (Gate 2: Presentation & Shared Navigation Completion Audit)

> Audited exclusively from committed Git history (`git log`, `git diff e050c1a15f60b10476bd3b1f55c5f23e7da3a24d..f8e1747d6821692926e44c05e595ef3b3e2e77f0`, `git show`), archived `.docs/` artefacts, and live post-closure verification suites in a Tier 1 read-only Auditor session (§8, §9, §12.4).

---

## 1. Audit Scope & Provenance

- **Milestone / Gate:** `M-02` — Presentation & Shared Navigation Completion / **Gate 2** (`.docs/operating-procedure.md` §9)
- **Target Branch:** `work/uno-assurance`
- **Evaluated Commit Range:**
  - Full production delta: `e050c1a15f60b10476bd3b1f55c5f23e7da3a24d..f8e1747d6821692926e44c05e595ef3b3e2e77f0` (`origin/main..HEAD`; 75 non-governance files changed: `2,715` insertions, `671` deletions)
  - Post-Gate-1 `M-02` execution range: `4398d606952a5f35033d18a14cf371b4c1e32b3c..f8e1747d6821692926e44c05e595ef3b3e2e77f0` (21 commits across Stage 2 planning, Stage 3 specification review, Stage 4 implementation, MCA escalation ruling on `F-1`/`O-1`, and Stage 5 closure reviews)
- **Other Verified Repository Refs:**
  - `origin/main`: `e050c1a15f60b10476bd3b1f55c5f23e7da3a24d` (untouched; stale local `main` at `12743d8254b0098765ba70bb81f58c43c7697df8` remains documented in `.docs/state-ledger.md`)
  - `template/neutral`: `106d54ef8ed3315432265e8892ad12d235d43d25` (untouched; cross-checked for `M-03` compatibility — see `AUD-M02-01` and `AUD-M02-03`)
- **Archived Work Orders Inspected (`.docs/02-work-orders/archive/`):**
  - `WO-LTW-000-governance-polish.md` (`Closed`, `rework_cycle: 0`)
  - `WO-STD-001-site-switch-and-optional-dictionary-tests.md` (`Closed`, `rework_cycle: 0`)
  - `WO-LTW-002a-reconcile-u01-http-directory-links.md` (`Closed`, `rework_cycle: 0`)
  - `WO-STD-002-browser-geometry-and-shared-shell-verification.md` (`Closed`, `rework_cycle: 0`, following MCA `ADR-002` §5 escalation disposition)
  - `WO-STD-003-secondary-demo-page-families-and-composition.md` (`Closed`, `rework_cycle: 0`)
  - `WO-STD-004-gate2-full-regression-and-candidate-readiness.md` (`Closed`, `rework_cycle: 0`)
  - Active queue (`.docs/02-work-orders/active/`): verified empty (`.gitkeep` only).
- **Execution & Review Reports Inspected:**
  - Execution Reports: `EXEC-000-r0.md`, `EXEC-001-r0.md`, `EXEC-002-r0.md`, `EXEC-002a-r0.md`, `EXEC-003-r0.md`, `EXEC-004-r0.md`
  - Review Reports: `REV-M02-stage3.md`, `REV-000-r0.md`, `REV-001-r0.md`, `REV-002-r0.md` (`Escalated`), `REV-002a-r0.md`, `REV-002-r1.md`, `REV-003-r0.md`, `REV-004-r0.md`
- **RBAC Compliance (§12.4):** Strictly respected during Stage 6 — Auditor created exclusively `.docs/05-audits/reports/AUD-M02-gate2.md`.

---

## 2. Gate 2 Verification Checklist (§9 & `ADR-002`)

| Gate 2 Verification Item | Status | Objective Evidence |
| --- | --- | --- |
| **1. Seamless Site switching across configured demo Sites with zero client-side layout flashing, `aria-current`, safe fallback, and single-Site / optional-key omission** | `PASS` | `src/application/plan-uno-site-switch.ts` (`123` lines, pure application contract, zero count ceiling, drops malformed schemes/labels, returns `site-switch:single-site` when `< 2` options and `site-switch:current-unproven` if current `{facetId, siteId}` is absent); `src/config/uno-serving.ts:1998-2138` (`proveSiteDestination`, `collectProvenSites`, `planUnoServingSiteSwitch`, `planUnoServingSiteDirectory`) proves same-route/same-locale first and falls back safely to target Site default-locale Home; `src/components/uno-site-shell.tsx:428-460, 513-515` renders pure server-HTML `<details className="uno-sites__disclosure">` with `aria-current="true"` and omits cleanly when `siteSwitch === null` or optional `copy["site.label"] === undefined`. `git grep -n "use client" src` confirms **zero** client hydration boundaries in `uno-site-shell.tsx` or `site-shell.tsx` (only `error.tsx`, `uno-focus-visibility.tsx`, and `uno-interaction-island.tsx`). Covered by 18 new direct unit tests in `tests/unit/uno-site-switch.test.ts` (13, incl. 80-Site cardinality proof) and `tests/unit/uno-dictionary.test.ts` (5) plus 758 live HTTP checks in `pnpm test:http`. |
| **2. Header, brand, tagline, and `.uno-page-head` stability across `bar` and `sidebar` (`compact`/`expanded`) compositions on desktop and mobile viewports** | `PASS` | `src/components/uno-site-shell.tsx:485-530` confines `.uno-header` strictly to two regions (`.uno-header__identity` and `.uno-header__controls`), keeping primary navigation in a separate persistent landmark (`UnoSiteNavigation[data-variant="bar"]` with `--uno-bar-reserve` or `UnoSiteRail`). In `WO-STD-002` (`c11cd770` / `EXEC-002-r0.md`), real headless-Chromium measurements across 144 navigations (6 routes × 3 compositions × 4 viewports × 2 colour schemes) reproduced and fixed two mobile defects in `src/app/globals.css`: (1) persisted `data-state="expanded"` rail below `48rem` now holds `inline-size: var(--uno-rail-compact)` (`48px` instead of `220px` covering controls), and (2) `.uno-sites__panel` below `48rem` uses `position: fixed; inset-inline: 0.5rem` (`0/72` panels clipped vs. `-41.3px` / `-42.5px` before). Desktop (`1440x900`, `1280x800`) and `390x844` header/H1 geometry are pixel-identical across `bar`, `sidebar-compact`, and `sidebar-expanded`; the `7.1–9.9px` responsive text wrap at `360x800` was formally reviewed and accepted by MCA in `ADR-002` Escalation Disposition (`O-1`). |
| **3. Shared presentation components and CSS contain zero bespoke per-Site overrides, zero hardcoded entity/demo branching, and zero meta-tests** | `PASS` | Full hunk inspection of `git diff e050c1a1..f8e1747d -- src/` (8 files, `837` added content lines) returned **`0` matches** for `ashcombe|landscapes|cleaning|london|los-angeles|new-york|sydney|toronto|demo-1|demo-2`. Every CSS selector added in `src/app/globals.css` is generic and state/attribute-driven (`[data-variant="bar"]`, `[data-state="expanded"]`, `[data-uno-variant="primary|secondary|link"]`, `[data-uno-columns="3|4"]`, `@container uno-sections`). All 33 secondary-page composition refinements in `WO-STD-003` (`58e8ad4c`) were achieved strictly through authored `deployment/efs/content/*.json` declarations (ledes, named link actions, Los Angeles portfolio localisation, deduplicated CTAs). Direct inspection of `tests/unit/uno-site-switch.test.ts`, `tests/unit/uno-dictionary.test.ts`, and `tests/bootstrap.test.mjs` confirmed neutral `.example` / `facet-a` fixtures and real production contract assertions with zero "tests on tests". |
| **4. Zero regressions in core One-Entity EFS isolation, hexagonal boundaries, Shell rendering, contact/provider lifecycle, or Gate 1 governance invariants** | `PASS` | Independently re-executed by `AUD — Tier 1` at `f8e1747d6821692926e44c05e595ef3b3e2e77f0`: `pnpm test:bootstrap` (`23/23`, `verify-bootstrap: OK` — including `WO-LTW-000` closure of `AUD-M01-03..06`), `pnpm test:architecture` (`24/24`), `pnpm test:boundaries` (`177 files, 516 edges, 0 violations`), `pnpm test:docs` (`4/4`), `node26-security-floor` (`31/31`), `pnpm lint` (`0`), `pnpm typecheck` (`0`), `pnpm test` (`83 files / 2007 tests`), `pnpm build` (Next.js 16.4.6 clean), and `pnpm test:http` (`758 passed, 0 failed`), corroborating the full 20/20 gate matrix (`test:extension` `53/53`, `test:contact` `40/40`, `test:contact:states` `97/97`, `test:providers` `113/113`, `test:bundle:privacy` `PASS`, `verify-u04-security-exception` `ACCEPTED`) in `EXEC-004-r0.md`. All transmitting integrations remain OFF. |

---

## 3. Post-Closure Verification Command Evidence (`f8e1747d6821692926e44c05e595ef3b3e2e77f0`)

Executed directly by `AUD — Tier 1` on the clean committed `work/uno-assurance` HEAD (`f8e1747d6821692926e44c05e595ef3b3e2e77f0`):

| Command | Exit Code | Raw Summary |
| --- | --- | --- |
| `pnpm test:bootstrap` | `0` | `23/23` passed; `verify-bootstrap: OK - 19 required files present, 8 governance directories verified` |
| `pnpm test:architecture` | `0` | `24/24` passed (`tests/architecture/u01-boundaries.test.mjs`) |
| `pnpm test:boundaries` | `0` | `boundary check: 177 files, 516 resolved edges, 0 violations` |
| `pnpm test:docs` | `0` | `4/4` passed (`tests/deployment/r2-operator-docs.test.mjs`) |
| `node --test tests/deployment/node26-security-floor.test.mjs` | `0` | `31/31` passed |
| `pnpm lint` | `0` | `eslint .` clean (`0` errors, `0` warnings) |
| `pnpm typecheck` | `0` | `tsc --noEmit` clean (`0` errors) |
| `pnpm test` | `0` | `83/83` test files, `2007/2007` tests passed |
| `pnpm build` | `0` | Next.js `16.4.6` production build compiled cleanly (`3/3` static pages + dynamic App Router routes) |
| `pnpm test:http` | `0` | `verify-u01-http: 758 passed, 0 failed` (`OK`; loopback port released after shutdown) |

---

## 4. Audit Findings (Classified Under Section 10)

Severity summary: **`0 Critical`** · **`0 Major`** · **`1 Moderate`** · **`2 Minor`** · **`1 Observation`**.

| ID | Severity | Area | Finding | Evidence Required to Close |
| --- | --- | --- | --- | --- |
| `AUD-M02-01` | **Moderate** | `.docs/01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md:31,46`<br>`.docs/00-master-plan/milestones/M-03-neutral-template-sync.md:20-35,50` | **`M-03` parity pathspec conflicts with neutral `public/brand/` demo-asset exclusion:** `ADR-002` §4 / Consequences and `M-03` Acceptance Criterion 1 require `git diff <gate2-approved-sha>..wo/005-neutral-template-sync -- ":!deployment" ":!.docs"` to be empty, while `M-03` Criterion 2 prohibits any Ashcombe Landscaping or Cleaning assets from entering `template/neutral`. Comparing `106d54ef8ed3315432265e8892ad12d235d43d25` against `f8e1747d` shows two demo vectors outside `deployment/**` — `public/brand/ashcombe-cleaning.svg` and `public/brand/ashcombe-landscapes.svg` — which were intentionally stripped when `106d54ef` was carved from `e050c1a1`. Without refining the `M-03` diff pathspec, `WO-STD-005` cannot satisfy Criterion 1 and Criterion 2 simultaneously. | During Stage 7 plan refinement (before authorising `M-03` / `WO-STD-005`), MCA updates `ADR-002` §4 / Consequences and `M-03-neutral-template-sync.md` to exclude `public/brand/ashcombe-*.svg` from the non-`deployment/` parity diff (e.g. `-- ":!deployment" ":!.docs" ":!public/brand/ashcombe-*.svg"`), explicitly retaining only neutral `public/uno-logo.svg` and `public/brand/uno-logo.svg` on `template/neutral`. |
| `AUD-M02-02` | **Minor** | `scripts/verify-u01-http.mjs:439-445` | **Leading `siteHomeLinks.length === 0 \|\|` clause in Website Directory completeness check:** Line `440` evaluates `siteHomeLinks.length === 0 \|\| (uniqueSiteHomeLinks.size === siteHomeLinks.length && missingSiteHomeLinks.length === 0 && siteHomeLinks.length === declaredHomes.size)`. If an installation declares `declaredHomes.size > 0` and a regression caused `GET /` to emit zero directory links, `siteHomeLinks.length === 0` would short-circuit the assertion to `PASS`. Removing `siteHomeLinks.length === 0 \|\|` still passes legacy v1 (`0 === 0`) while failing closed on an accidentally empty Directory. *(Non-blocking at Gate 2: live HTTP proof confirmed `rendered=9 unique=9 declared=9 missing=0`.)* | Optional 1-line tightening (`scripts/verify-u01-http.mjs:440`) if a maintenance `WO-LTW` is scheduled prior to `M-03`/`M-04`, or record disposition in Stage 7. |
| `AUD-M02-03` | **Minor** | `src/app/(demo)/page.tsx:90-113`<br>`.docs/02-work-orders/archive/WO-STD-003-*.md` (`f8e1747d`) | **(a) Plural directory lede on 1-Site v2 starter & (b) Stage 5 archival staging discipline:** (a) On a 1-Site v2 configuration (`template/neutral` `106d54ef`), `planUnoServingSiteDirectory()` returns `status: "planned"` with `1` entry (`https://uno-starter.example/en-001`), rendering the 1-item `<ul>` beneath *"One organisation, several websites"* while `planUnoSiteSwitch` properly omits the header Site switcher (`options.length < 2` -> `site-switch:single-site`) and `verify-u01-http.mjs` passes (`1 === 1`). (b) Two disclosed Executor pre-branch commit slips (`WO-LTW-002a`, `WO-STD-003`) were corrected and prevented in `WO-STD-004` via `REV-003-P1`, and an unstaged 2-line `REV-003` frontmatter edit on `archive/WO-STD-003-*.md` was staged in `REV-004-r0` (`f8e1747d`). | (a) MCA notes whether 1-Site v2 directory rendering on `/` is accepted as-is for `M-03` or refined via a bounded `WO-LTW` before `M-03` sync; (b) `REV` enforces `git status --short` empty check immediately after `git mv` so archived work orders are never touched in a later commit (§7 immutability). |
| `AUD-M02-04` | **Observation** | `work/uno-assurance` · `origin/main` · `.temp/` | **Operational readiness notes for live Owner review & `M-03`:** (1) `work/uno-assurance` holds 26 local verified commits ahead of `origin/work/uno-assurance` (`96f601b5`) including this audit report, and local `main` (`12743d82`) remains behind `origin/main` (`e050c1a1`); reconcile local `main` strictly by fast-forward to `origin/main` when Owner coordinates qualified `main`/Vercel publication for live review on `uno.provelopment.com`; (2) `.temp/uno-u03-browsers` is intact and zero `wo000..wo004` transient scratch files remain; (3) all transmitting integrations remain OFF. | Informational; carry forward through Stage 7, Owner live review, and `M-03`. |

---

## 5. Gate Decision & Veto Determination

- **Decision:** **`PASS`** (Zero `Critical` or `Major` findings; all four `.docs/operating-procedure.md` §9 Gate 2 criteria and `ADR-002` invariants verified from committed code, archived governance artefacts, and live post-closure verification; no Auditor veto triggered under §3.5 / §10).
- **Gate 1 Residual Closure Confirmation:** Non-blocking Gate 1 items `AUD-M01-03..06` were verified closed via archived `WO-LTW-000` (`68c1753d` / `REV-000-r0.md`).
- **MCA Sign-Off Required:** **Yes — Stage 7 (Corrective Action & Plan Refinement):**
  1. Resolve `AUD-M02-01` in `ADR-002` §4 / Consequences and `.docs/00-master-plan/milestones/M-03-neutral-template-sync.md` (explicitly excluding demo-only `public/brand/ashcombe-*.svg` from the `M-03` platform parity diff pathspec) and record dispositions for `AUD-M02-02` and `AUD-M02-03(a)`.
  2. Coordinate qualified publication to `main` / Vercel with the **Owner** for live visual review on `uno.provelopment.com` (`M-02` Acceptance Criterion 5 / `master-plan.md` §4) — noting that production branch publication and live visual acceptance rest under Owner authority.
  3. Upon Gate 2 sign-off and Owner confirmation to proceed, burn down `M-02` from `.docs/00-master-plan/`, promote `M-03` (`Neutral Template Synchronisation`) to `Active`, and authorise **Execution Planner (`EP — Tier 2`)** to author `WO-STD-005` on `wo/005-neutral-template-sync` from `106d54ef8ed3315432265e8892ad12d235d43d25`.

---

## 6. NEXT-AGENT HANDOFF

```markdown
### NEXT-AGENT HANDOFF
* **Current Stage:** Stage 6: Independent Audit (Gate 2: Presentation & Shared Navigation Completion Audit)
* **Target Role:** Master Chief Architect (MCA - Tier 1)
* **Active Milestone / Gate:** M-02 / Gate 2 (Decision: PASS — 0 Critical, 0 Major, 1 Moderate, 2 Minor, 1 Observation)
* **Target Branch:** work/uno-assurance
* **Base Commit SHA:** e050c1a15f60b10476bd3b1f55c5f23e7da3a24d (Gate 1 sign-off: 4398d606952a5f35033d18a14cf371b4c1e32b3c)
* **Audited Commit SHA:** f8e1747d6821692926e44c05e595ef3b3e2e77f0
* **Artefacts Produced:**
  * `.docs/05-audits/reports/AUD-M02-gate2.md`
* **Local Verification Status:**
  * `pnpm test:bootstrap`: PASS (23/23 tests passed; `verify-bootstrap: OK`)
  * `pnpm test:architecture`: PASS (24/24 tests passed)
  * `pnpm test:boundaries`: PASS (177 files, 516 resolved edges, 0 violations)
  * `pnpm test:docs`: PASS (4/4 tests passed)
  * `node --test tests/deployment/node26-security-floor.test.mjs`: PASS (31/31 tests passed)
  * `pnpm lint`: PASS (0 errors, 0 warnings)
  * `pnpm typecheck`: PASS (0 errors)
  * `pnpm test`: PASS (83 files / 2007 tests passed)
  * `pnpm build`: PASS (Next.js 16.4.6 production build clean)
  * `pnpm test:http`: PASS (758 passed, 0 failed; `verify-u01-http: OK`)
* **Required Next Action:** Execute Stage 7 (Corrective Action & Plan Refinement): resolve `AUD-M02-01` (`public/brand/ashcombe-*.svg` exclusion in `ADR-002` §4 and `M-03-neutral-template-sync.md`), record dispositions for `AUD-M02-02` and `AUD-M02-03(a)`, coordinate qualified `main`/Vercel publication with the Owner for live visual review on `uno.provelopment.com`, burn down `M-02` once accepted, and authorise Execution Planner (EP - Tier 2) for `M-03` (`WO-STD-005` from `106d54ef8ed3315432265e8892ad12d235d43d25`).
```
