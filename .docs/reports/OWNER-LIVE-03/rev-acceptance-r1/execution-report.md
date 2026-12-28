# Execution report — REV, OWNER-LIVE-03 r1 independent candidate acceptance (attempt 1)

## Run identity

- **Actor / role:** REV (independent candidate acceptance reviewer, `local-review+direct-docs`, product read-only).
- **Assignment / revision / stream:** `OWNER-LIVE-03` r1; stream `S11` rr5 → rr6; milestone `NEXT`; attempt `1`.
- **Risk class / route / delegation:** **High-impact**, full non-delegable route, `delegation: null` (no `D1`–`D4` applied).
- **Repository / workspace / report slot:** `https://github.com/provelopment/provelopment-foundation-uno`; local workspace alias `UNO-PERSISTENT` (serial after EX, product read-only); allocated report slot `.docs/reports/OWNER-LIVE-03/rev-acceptance-r1/execution-report.md`.
- **Pinned inputs:** `seaop/communication@08cf07e82ffde5f676c9fa7f98bc132521158ba5` (EX handoff `.docs/reports/OWNER-LIVE-03/ex-r1/execution-report.md`, `S11.yaml` rr5, `.docs/assignments/OWNER-LIVE-03.md`, `.docs/execution-plan.md` rev 34); MCA EX authority `d722a26668f23f8291c35a7c8453860f643d3f6a` (`.docs/reports/OWNER-LIVE-03/mca-ex-authority-r1/execution-report.md`, binding `O1`–`O6`); REV readiness `06ce9b008defb6955848862d4233d447d7275371`; MCA planning authority `ead4a1f1c57a47314eb1a98d2d045e7cabeb0463`; Owner-authorised bounded intervention **D** recorded in `ex-r1`.
- **Reviewed candidates and expected targets (read-only via Git):**

| Lineage | Expected target / base | Candidate ref | Candidate SHA | Tree | Commits above base |
| --- | --- | --- | --- | --- | --- |
| `main` | `d64e74e817cae1d39dfb37ec70829fa19bbe380c` | `wo/013-owner-live-03-main` | `0399fb225eb32ff8dc6bcd2ec63604b765e81606` | `019828e6ccf92bb33b1869a417e91d2932449133` | 3 linear (`f0973cf9` → `a6d4c25e` → `0399fb22`), 23 M / 0 A / 0 D |
| `template/neutral` | `06276eccf9fb3a1557fa32bb22d0115389ebe60e` | `wo/014-owner-live-03-neutral` | `2c32b4c0d990188f72673ed7cc3c2ad4989e4cbd` | `8c0a47dfd089d89e1259408d14824e95178fec7a` | 1 single-parent (`2c32b4c0`), 20 M / 2 A / 0 D |

- **G08 compute class:** `public / deployment`. Zero CI triggers, zero spend, zero provider/Railway/Vercel/DNS writes, zero product edits.
- **Environment:** Windows 11, local read-only Git inspection (`--no-optional-locks`, `-c core.fsmonitor=false`) plus read-only GitHub API verification of open PRs, tags, and CI runs `52277234379` / `52278486716`.

## Outcome and work performed

**Decision: CANDIDATE ACCEPTANCE WITHHELD — REWORK REQUIRED (attempt 1 failed; route to EX for corrective attempt 2).**

- **Gates granted:** None.
- **Gates explicitly withheld (High-impact, non-delegable):** Candidate acceptance on both exact candidates (`0399fb22…` and `2c32b4c0…`), neutral integration authority, `main` integration authority, automatic Railway production deployment authority, rollback authority, live verification acceptance, AUD, closure/G11 retirement, S10 progression, and release/tag.
- **Blocking findings:** **5 (`F1`–`F5`)** — all bounded within the existing MCA-authorised EX path boundary (`d722a266…`, plus Owner intervention D). No planning or readiness decision is reopened.
- **Non-blocking observations:** **4 (`N1`–`N4`)** — folded into EX attempt 2.

Work performed:
1. Validated live remote refs (`git ls-remote origin`), zero tags, zero open PRs, zero push-triggered runs on either candidate branch, exact SEAOP v0.10 32/32 manifest inventory and raw Git + disk SHA-256 parity, and read-only integrity of `S10`, canonical `.docs/execution-report.md`, and predecessor reports.
2. Independently audited the complete committed diffs of both candidates across all 23 modified `main` files and 22 modified/added `template/neutral` files, re-derived tracked/parity counts, verified read-only invariants and Owner intervention **D**, and audited every line of source, CSS, routes, deployment configs, i18n, unit tests, and `scripts/verify-u01-http.mjs` against all six Owner requirements, `OWNER-LIVE-03.md`, `O1`–`O6`, and G07.
3. Independently verified free two-host GitHub Actions runs `52277234379` (`wo/013-owner-live-03-main` at `0399fb22…`) and `52278486716` (`wo/014-owner-live-03-neutral` at `2c32b4c0…`) via read-only GitHub API readback.

## Changed paths and exact revisions

Published together in one local-Git commit on `seaop/communication` above `08cf07e82ffde5f676c9fa7f98bc132521158ba5`:

- `A` `.docs/reports/OWNER-LIVE-03/rev-acceptance-r1/execution-report.md` — this independent REV candidate-acceptance decision, findings `F1`–`F5`, observations `N1`–`N4`, exact remediation guidance, EX attempt-2 handoff, and Owner progress report.
- `M` `.docs/state/streams/S11.yaml` — `record_revision` `5` → `6`, `gate: candidate-acceptance`, `status: rework-required`, `actor: EX`, `attempt: 1` (EX increments to `2` on resubmission), `candidate_sha: 0399fb225eb32ff8dc6bcd2ec63604b765e81606` (paired with `main` `base_sha`; `candidate_ref` and `target_ref` carry both exact lineages), `risk_class: high-impact`, `delegation: null`.

Zero product, test, script, workflow, deployment, public, canonical-report, S10, `plan.md`, `project.md`, `architecture.md`, `execution-plan.md`, `OWNER-LIVE-03.md`, or `ex-r1` files were modified.

## Acceptance criteria and verification evidence

### Independent assessment summary (observed vs supplied vs pending vs not run)

| Area | Verdict | Independently observed evidence |
| --- | --- | --- |
| Lineage, path boundary & Intervention D | **PASS (observed)** | Both candidates sit cleanly on their pinned bases; zero PRs, zero tags, zero push-triggered CI runs. Every changed path is inside the accepted path boundary plus Owner-authorised Intervention **D** (`scripts/verify-u05-enabled-states.mjs` compact fixture write + removing three redundant `defaultSiteId` keys on `uno`, `foundation`, `cleaning` — each equal to `sites[0].siteId`, verified identical resolution in `src/application/plan-uno-context-choices.ts:240-242`). Main `deployment/site.config.json` is `32,451` bytes LF (`hasCR=False`) ≤ `32,768` (`O1`). All read-only invariants untouched. |
| Neutral parity & LIVE-01 carry | **PASS on parity; FAIL on shared-test demo coupling (`F4`)** | Re-derived counts: `main` `614` tracked, `template/neutral` `441` tracked. Outside `deployment/**`, `.docs/**`, and `public/**`, **367/367** shared files are byte-identical (`0` differences); Form A `.docs/**` is **60/60** identical; neutral retains `12` `deployment/**` files (only `deployment/i18n/en-001.json` updated with 4 optional menu keys) and `2` `public/**` marks (`11` main-only demo SVGs omitted). All 4 LIVE-01 carry-only paths (`page.tsx`, `site-discovery.ts`, `uno-route-address.ts`, `uno-route-index-memo.test.ts`) are byte-identical to `main` base. However, shared `tests/unit/uno-serving-qualified-authority.test.ts` introduces hardcoded Ashcombe/demo assertions into `template/neutral` (`F4`). |
| Req #1 — Header captions & LIVE-02 | **PASS (observed)** | `UnoSiteContext` hides Facet/Site/Page captions with `.uno-visually-hidden`, preserves localized programmatic names, visible selected values, singleton text, omitted unavailable selectors, and visible Language caption. `UnoCommitOnChange` moved once to `UnoSiteHeader` (emitted only when a `<select>` exists), keeping LIVE-02 single-delegate changed-value commit and `<noscript>` fallback. |
| Req #2 — Top bar & disclosure | **PASS on structure; GAPS in browser proof (`F5`) & minor CSS (`N1`)** | One primary landmark (`<nav aria-label=... class="uno-nav" data-variant="bar">`) directly after `<header>` (never inside), native `<details open>` disclosure (document-only, no hydration boundary, no second focusable list, usable without script), confined mark or built-in glyph + `aria-label` on links, sticky top / fixed bottom / rail rules preserved. Browser proof omits collapsed-across-resize, collapsed-while-pinned, bottom-bar clearance after switching, sidebar states, and no-script menu submission (`F5`). |
| Req #3 — Menu location & legacy cookies | **FAIL (`F1`, `F2`, `F3`, `F5`)** | **`F1`:** `unoResolveMenuLocation` defaults absent/invalid `uno-nav` cookies on chooser-enabled Sites to `authored` (`"bar-bottom"` on 9/10 `main` Sites and 1/1 `template/neutral` Site) instead of `"bar-top"`. **`F2`:** legacy `uno-nav=bar` on a chooser-enabled `sidebar`-authored Site returns `"sidebar"` instead of `barPosition === "top" ? "bar-top" : "bar-bottom"`. **`F3`:** `MenuControl` falls back to identical `"Menu bar"` text for both Top and Bottom when optional keys are omitted (violating binding `O4`). **`F5`:** HTTP preference matrix was not extended as claimed. |
| Req #4 — Display chooser & OS reactivity | **PASS on core code; GAPS in proof (`F5`) & `null` consistency (`N2`)** | Native `<select>` (`Light` / `Dark` / `System`), `uno-theme/choice` + legacy path POST, fixed authored themes enforced in `layout.tsx` and `uno-theme` route (`O3`), single request-scoped `readSiteNavigationPlan`, `auto` clears `data-theme` so CSS tracks OS scheme live. Missing `Light` fixed override, `light → dark → light` round-trip, reload persistence, and fixed-theme route refusal proof (`F5`); `unoResolveTheme(null, stored)` inconsistency (`N2`). |
| Req #5 & #6 — Authored names, directory & regional | **PASS on implementation; FAIL on test coupling & missing proof (`F4`, `F5`)** | `Ashcombe Landscapes & Gardens` and `Ashcombe Cleaning Co.` authored across all 5 main locales; fail-closed `directoryUseDefaultSite` in `uno-presentation.ts` and pure `groupUnoSiteDirectoryEntries` in `planUnoServingSiteDirectory` keep `collectProvenSites`, URL confinement, and regional Sites intact; zero demo strings in `src/**`. Missing fail-closed parser refusal unit tests and regional base-vs-candidate diff/navigation evidence (`F4`, `F5`). |
| Performance & host CI | **PASS on CI at attempt-1 SHAs; GAPS in perf & package evidence (`F5`)** | Verified CI runs `52277234379` (main `0399fb22…`, `ubuntu-24.04` 4m07s / `windows-2025` 5m55s, 36/36 steps green) and `52278486716` (neutral `2c32b4c0…`, `ubuntu-24.04` 3m52s / `windows-2025` 5m09s, 36/36 steps green), `workflow_dispatch` only. Attempt-1 CI runs cannot be reused after rework; fresh two-host CI runs are required on the new attempt-2 SHAs. Package evidence (`pnpm test:distribution`) not recomputed on final `0399fb22…` or neutral `2c32b4c0…`; performance report omits raw warm/cold/POST timings and interleaved neutral rounds (`F5`). |

### Reused evidence (pinned unchanged objects only)

- Planning authority (`ead4a1f`), accepted order (`5a3f438`), REV readiness (`06ce9b0`), and MCA EX authority (`d722a26`) were reused without reopening planning or readiness. No attempt-1 build/test/CI verdict may be carried forward onto modified attempt-2 commits; unchanged read-only baselines (`main` `d64e74e8…`, `template/neutral` `06276ecc…`) remain valid bases unless live tips drift.

## Blocking findings and concrete remediation (EX attempt 2)

### F1 (Critical / Blocking) — Absent/invalid `uno-nav` cookie on chooser-enabled Sites defaults to Bottom instead of Top
- **Failed criterion:** MCA `ead4a1f` Req #3 (*"Top default only absent saved preference"*); `OWNER-LIVE-03.md` §3 (*"In chooser-enabled Sites, absent/invalid preference safely resolves to Top; valid saved values always take precedence"*).
- **Observed evidence:** `src/core/efs/uno-presentation-shell.ts:90-103` (`unoResolveMenuLocation`) returns `authored = unoAuthoredMenuLocation(plan)` for absent/invalid cookies. In committed `deployment/site.config.json`, 9/10 `main` Sites (`foundation/main`, `foundation/germany`, `landscapes/ww`, `landscapes/london`, `landscapes/los-angeles`, `landscapes/new-york`, `landscapes/sydney`, `landscapes/toronto`, `uno/project`) and 1/1 `template/neutral` Site (`foundation/main`) have `mode: "bar"`, `modeChooser: true`, and `barPosition` omitted or `"bottom"`. Every fresh visitor therefore receives `"bar-bottom"` instead of `"bar-top"`. `tests/unit/uno-site-navigation.test.ts:802-807` masked this by only testing an authored `barPosition: "top"` fixture, and `scripts/verify-u01-http.mjs:724` never asserted the fresh initial selection before selecting `"bar-top"`.
- **Required outcome:** When `plan.navigationChooser === true`, absent or invalid `stored` MUST resolve to `"bar-top"`. When `plan.navigationChooser === false`, keep `unoAuthoredMenuLocation(plan)` regardless of cookie.

### F2 (Major / Blocking) — Legacy `uno-nav=bar` on a chooser-enabled `sidebar`-authored Site resolves to `"sidebar"`
- **Failed criterion:** `OWNER-LIVE-03.md` §3 (*"Preserve `uno-nav=sidebar`; interpret legacy `uno-nav=bar` with that Site's authored `barPosition`, or existing `bottom` fallback"*).
- **Observed evidence:** `src/core/efs/uno-presentation-shell.ts:101` (`if (stored === "bar") return authored;`) returns `"sidebar"` whenever a chooser-enabled Site authored `mode: "sidebar"`.
- **Concrete solution for F1 + F2 (`src/core/efs/uno-presentation-shell.ts`):**
```ts
export function unoResolveMenuLocation(
  plan: {
    readonly mode: UnoNavigationMode | null;
    readonly barPosition: UnoBarPosition | null;
    readonly navigationChooser: boolean;
  },
  stored: string | null | undefined,
): UnoMenuLocation {
  if (!plan.navigationChooser) return unoAuthoredMenuLocation(plan);
  if (isUnoMenuLocation(stored)) return stored;
  if (stored === "bar") return plan.barPosition === "top" ? "bar-top" : "bar-bottom";
  return "bar-top";
}
```
- **Required verification:** Unit tests in `tests/unit/uno-site-navigation.test.ts` covering `navigationChooser: true` with `mode: "bar"` + `barPosition: "top" | "bottom" | null` and `mode: "sidebar"` + `barPosition: "top" | null` across `stored` ∈ `{undefined, "nonsense", "bar", "sidebar", "bar-top", "bar-bottom"}`, plus `navigationChooser: false` ignoring all stored values.

### F3 (Major / Blocking) — Binding clarification O4 violated: ambiguous duplicate fallback labels in `MenuControl`
- **Failed criterion:** `mca-ex-authority-r1` / `rev-readiness-r1` binding clarification `O4` (*"optional dictionary keys with unambiguous legacy fallback"* / *"unambiguous non-English-safe fallback when older catalogues omit them"*).
- **Observed evidence:** `src/components/uno-site-shell.tsx:202-206` maps both `bar-top` and `bar-bottom` to `copy["nav.composition.bar"]`, rendering two identical options (`[Sidebar, Menu bar, Menu bar]`) when optional `nav.menu.top` / `nav.menu.bottom` are absent.
- **Concrete solution (`src/components/uno-site-shell.tsx`):** Use distinct, non-English-safe fallbacks when the optional keys are omitted — e.g.:
```ts
const options: readonly { readonly value: UnoMenuLocation; readonly label: string }[] = [
  { value: "sidebar", label: copy["nav.menu.sidebar"] ?? copy["nav.composition.sidebar"] },
  { value: "bar-top", label: copy["nav.menu.top"] ?? `${copy["nav.composition.bar"]} ↑` },
  { value: "bar-bottom", label: copy["nav.menu.bottom"] ?? `${copy["nav.composition.bar"]} ↓` },
];
```
- **Required verification:** Unit test rendering `UnoSiteHeader` (or `MenuControl`) with a dictionary omitting `nav.menu.*` asserting all three `<option>` labels are non-empty and pairwise distinct.

### F4 (Major / Blocking) — Ashcombe/demo inventory assertions in shared unit test shipped on `template/neutral` & missing fail-closed parser tests
- **Failed criterion:** `OWNER-LIVE-03.md` §5 (*"No Ashcombe names, IDs, prefixes or inventory rules in shared code"*), neutral parity (*"no Ashcombe data"* / *"no historical governance or demo copy"*), `architecture.md` Owner direction 2026-12-11 (tests must be generic and independent of mutable demo content), and binding `O4` (fail-closed validation of `directoryUseDefaultSite`).
- **Observed evidence:** `tests/unit/uno-serving-qualified-authority.test.ts:319-345` (copied byte-identically to `template/neutral`) hardcodes `"landscapes"`, `"cleaning"`, `"Ashcombe Landscapes & Gardens"`, and `"Ashcombe Cleaning Co."`, which breaks `pnpm test:unit` for any adopter who adds `context.facets` to the neutral starter. Separately, zero unit tests exercise `src/core/efs/uno-presentation.ts:537-540` refusal paths (`directoryUseDefaultSite` non-boolean or `true` without valid `defaultSiteId`).
- **Concrete solution:** Replace lines `319-345` of `tests/unit/uno-serving-qualified-authority.test.ts` with (1) generic committed-declaration invariants (every opted-in facet names a `defaultSiteId` present in its own `sites`, and every declared facet label is non-empty, zero demo identifiers), and (2) synthetic `validateUnoPresentationConfig` refusal tests proving `presentation:shell-invalid` for non-boolean `directoryUseDefaultSite`, `directoryUseDefaultSite: true` with omitted `defaultSiteId`, and `directoryUseDefaultSite: true` with unknown `defaultSiteId`. Prove the two main Ashcombe facet names across all 5 authored locales in the EX report's main-lineage verification evidence instead of hardcoding them in shared tests.

### F5 (Major / Blocking) — Material G07 evidence gaps and inaccurate preference-matrix claim
- **Failed criterion:** `AGENTS.md` G07 and `OWNER-LIVE-03.md` *Candidate checks and submission evidence* (*Scope and lineage*, *Browser controls*, *Preferences*, *Demo and starter*, *Performance*).
- **Observed evidence:**
  1. `ex-r1` claims the HTTP gate's preference block exercised default Top, reload of each location, legacy `bar` across authored placements, sidebar, invalid values, and fixed Sites — but `scripts/verify-u01-http.mjs:1178-1234` was unchanged from base and tested none of those.
  2. `checkBrowserControls` omitted: fresh-profile Top default assertion (`#uno-menu-location` = `"bar-top"`, `data-bar="top"`); collapsed bar persistence across resize in both directions (`1280 → 320 → 1280`); collapsed bar across sticky top pin threshold; `bar-bottom` fixed clearance and footer reachability after switching to `bar-bottom`; sidebar compact/expanded and mobile overlay at narrow/desktop widths; no-script Menu location chooser (`.uno-menu__go`) submission; distinct localized programmatic names for Facet/Site/Page + visible Language + context Escape dismissal; reload persistence after selecting each menu location and each display choice; `Light` fixed override vs OS dark; `light → dark → light` OS round-trip on `System`; menu/theme/width/rail cookie independence; and route refusal proof for chooser-disabled `uno-nav` and fixed-theme `uno-theme`.
  3. Package evidence (`pnpm test:distribution`) was not recomputed on the final committed `main` tree (`0399fb22…`) or on `template/neutral` (`2c32b4c0…`), and touched blob manifests were omitted.
  4. Base-vs-candidate regional diff evidence (route, canonical, locale, content, ordered business navigation, and actual navigation into/among Worldwide, London `/demo-1-london/en-gb`, Los Angeles `/demo-1-los-angeles/en-us`, New York `/demo-1-new-york/en-us`, Sydney `/demo-1-sydney/en-au`, Toronto `/demo-1-toronto/en-ca`) was not provided.
  5. Performance report omitted raw warm durations, cold timings, request counts, selection POST/redirect timings, and interleaved base/candidate rounds on `template/neutral`.
- **Required outcome:** Extend `scripts/verify-u01-http.mjs` (keeping within existing two-host CI budgets) and direct unit/route tests to genuinely cover all items in (1)–(2) above — including legacy `uno-nav=bar` on authored `top`, `bottom`, and omitted `barPosition`, invalid cookies, reload persistence, fixed-Site refusals, and browser checks — then supply exact recomputed `pnpm test:distribution` package evidence and touched blob SHAs on both final trees, exact base-vs-candidate regional diff + navigation evidence, and full raw/cold/POST/interleaved performance evidence for both lineages.

### Non-blocking observations folded into EX attempt 2 (`N1`–`N4`)

- **N1 (`src/app/globals.css`):** Add spacing between mark and label on `.uno-nav[data-variant="bar"] a` (e.g., `gap: 0.4rem`, matching `.uno-rail a`) and a visual current-Page indicator that stays visible when collapsed to marks alone (e.g., `background-color: var(--uno-accent-soft)` on `.uno-nav[data-variant="bar"] a[aria-current="page"]`, matching `.uno-rail`).
- **N2 (`src/core/efs/uno-presentation-shell.ts`):** Align `unoResolveTheme(null, stored)` with `unoThemeChoiceOffered(null) === false` so a Site with omitted `theme` returns `{ document: null, choice: "auto" }` instead of applying a leftover cookie from another Site.
- **N3 (`OPERATIONS.md`):** Update the Menu location paragraph in `OPERATIONS.md` to reflect `F1` (chooser-enabled Sites default to Menu Bar Top when no valid preference is stored; legacy `uno-nav=bar` resolves through the Site's authored `barPosition` or `bottom` fallback).
- **N4 (Submission accounting):** `ex-r1` miscounted modified files (24/23 instead of actual 23/22). Report exact re-derived diff counts, touched blob SHAs, and exact parity counts (`367/367` shared, `60/60` `.docs`, `12` neutral `deployment`, `2` neutral `public`) on attempt 2.

## Deviations, blockers and not-run checks

- **Deviations:** None by REV. EX's Owner-authorised Intervention **D** was audited and confirmed valid within scope.
- **Blockers:** Five blocking defects (`F1`–`F5`) prevent candidate acceptance on attempt 1.
- **Not run (outside REV product-read-only authority):** No builds, tests, browser runs, CI dispatches, integrations, deployments, Railway/Vercel/DNS checks, rollback, AUD, or G11 retirement.

## Workspace, documentation parity and hygiene

- Workspace `UNO-PERSISTENT` started clean on `seaop/communication@08cf07e82ffde5f676c9fa7f98bc132521158ba5`; no product files were modified or checked out.
- **Scratch containment (G05):** Zero run-owned scratch files in `.temp/` or system temp were created; zero run-owned system-temp residue exists. Observed `.temp/` contains only inherited `C19-r27/`, `system-commandline-sentinel-files/`, and regenerable `uno-u03-browsers/` (left untouched). Pre-existing historical stashes (`stash@{0..2}` from `UNO-HOST-01A/01B`) left untouched.
- **Protected records untouched:** Canonical `.docs/execution-report.md`, `S10.yaml`, `UNO-HOST-01C.md`, `ex-r1/execution-report.md`, and all prior reports/plans remain untouched.

## Remaining work and next handoff

- **From / to role / action / access mode:** Independent REV → **EX** for **corrective rework (attempt 2)** within existing MCA EX implementation authority (`d722a26668f23f8291c35a7c8453860f643d3f6a` + Owner Intervention D); `local-only` Git publication on the two existing candidate refs.
- **Repo URL / stream / assignment ID + revision:** `https://github.com/provelopment/provelopment-foundation-uno` · stream `S11` · `OWNER-LIVE-03` r1 · `record_revision` 6 · attempt `1` failed → EX submits attempt `2` (escalation required if attempt 3 fails).
- **Communication ref / code refs and SHAs:** `seaop/communication` at this verified publication SHA (rendered privately in Owner return after remote readback); expected bases/targets unchanged (`main` `d64e74e817cae1d39dfb37ec70829fa19bbe380c`, `template/neutral` `06276eccf9fb3a1557fa32bb22d0115389ebe60e`); existing candidate refs `wo/013-owner-live-03-main` (current `0399fb22…`) and `wo/014-owner-live-03-neutral` (current `2c32b4c0…`) — advance by normal fast-forward local Git only (no force-push).
- **Combined decision / gates granted or withheld:** Candidate acceptance **WITHHELD** (`rework-required`). All downstream gates (candidate acceptance, neutral integration, `main` integration, automatic Railway deployment, rollback, AUD, closure, release) remain **WITHHELD**.
- **Workspace alias / report slot / state:** `UNO-PERSISTENT` (serial); REV decision `.docs/reports/OWNER-LIVE-03/rev-acceptance-r1/execution-report.md`; EX attempt-2 report slot `.docs/reports/OWNER-LIVE-03/ex-r1-a2/execution-report.md` (distinct slot; preserve `ex-r1` and canonical `.docs/execution-report.md`); state `.docs/state/streams/S11.yaml` rr6 → rr7 on submission (`attempt: 2`).
- **Read:** `AGENTS.md`; `.seaop/roles/ex.md`; `.seaop/procedures/ex.md`; `.seaop/skills/git-github/SKILL.md`; `.seaop/skills/model-allocation/SKILL.md`; `.seaop/skills/verification/SKILL.md`; `.docs/assignments/OWNER-LIVE-03.md`; `.docs/execution-plan.md` (rev 34); `.docs/reports/OWNER-LIVE-03/mca-ex-authority-r1/execution-report.md`; `.docs/state/streams/S11.yaml`; this REV report.
- **Model route:** Owner selects EX model.
- **Required EX output / authority:** Resolve blocking findings `F1`–`F5` and fold non-blocking `N1`–`N4` strictly within the existing MCA-authorised path boundary + Owner Intervention D, maintaining 100% shared-byte parity across both candidates. Re-run local Windows and Linux gates (including recomputed `pnpm test:distribution` on both final trees), regional diff/navigation proof, full raw/interleaved performance rounds, and fresh sequential free `verify-u01.yml` `workflow_dispatch` runs on both new exact candidate SHAs (main first, neutral second, green on `ubuntu-24.04` and `windows-2025`, zero PRs/push triggers/deployments). Publish EX attempt-2 report at `.docs/reports/OWNER-LIVE-03/ex-r1-a2/execution-report.md` and `S11.yaml` rr7 (`attempt: 2`), routing back to independent REV candidate acceptance. No integration, deployment, Railway/Vercel/DNS write, spend, closure, or release authority.

## Owner progress report

- **What I did.** Completed the independent REV candidate-acceptance audit of `OWNER-LIVE-03 r1` attempt 1 on `wo/013-owner-live-03-main@0399fb22…` and `wo/014-owner-live-03-neutral@2c32b4c0…`. **Decision: CANDIDATE ACCEPTANCE WITHHELD (rework required, attempt 1 → EX attempt 2).** Five blocking defects (`F1`–`F5`) were confirmed directly in the committed trees: (1) fresh/invalid `uno-nav` cookies on chooser-enabled Sites default to Bottom instead of Top on 9/10 `main` Sites and on `template/neutral` (violating Requirement #3); (2) legacy `uno-nav=bar` on a chooser-enabled `sidebar`-authored Site resolves to `sidebar` instead of `bar-top`/`bar-bottom`; (3) older dictionaries omitting `nav.menu.*` render duplicate identical `"Menu bar"` labels for Top and Bottom (violating binding `O4`); (4) shared `tests/unit/uno-serving-qualified-authority.test.ts` ships hardcoded Ashcombe/demo assertions into `template/neutral` and omits fail-closed parser refusal tests for `directoryUseDefaultSite`; and (5) EX's claimed HTTP preference matrix was not actually added to `scripts/verify-u01-http.mjs`, alongside specific browser, `test:distribution`, regional-diff, and performance evidence gaps. Owner Intervention **D**, Requirement #1, Requirement #2 structure, Requirement #4 core behaviour, Requirement #5/#6 implementation, and 367/367 shared-byte parity were verified sound.
- **The evidence.** Verified live remote refs, 32/32 SEAOP v0.10 manifest digests, zero open PRs/tags, green attempt-1 CI runs `52277234379` & `52278486716` (`workflow_dispatch` only), exact full diffs (`23` M on main, `20` M + `2` A on neutral), exact parity (`367/367` shared, `60/60` `.docs`, `12` neutral `deployment`, `2` neutral `public`), `deployment/site.config.json` `32,451` bytes LF, and exact offending code lines in `src/core/efs/uno-presentation-shell.ts`, `src/components/uno-site-shell.tsx`, `tests/unit/uno-serving-qualified-authority.test.ts`, and `scripts/verify-u01-http.mjs`.
- **What remains.** EX executes bounded corrective rework (`F1`–`F5`, plus non-blocking `N1`–`N4`) on attempt 2 within existing MCA EX authority, re-verifies locally (Windows + Linux + `test:distribution` + regional diff + interleaved perf) and via fresh two-host free CI on both new SHAs, and resubmits for independent REV candidate acceptance before any separate neutral integration authority, pre-`main` Railway readback/deployment authority, `main` integration, live verification, AUD, or closure.
- **Spend, CI, deployment and authority effect.** **Zero spend**, **zero CI runs triggered by REV**, **zero Railway/Vercel/DNS access or deployment**, and **zero product file changes**. Candidate acceptance and every downstream gate remain withheld; routing goes to EX for corrective attempt 2 (no planning/readiness reopening).
