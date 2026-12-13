---
id: EXEC-003-r0
work_order: WO-STD-003
class: Standard
status: Submitted for Closure Review
milestone: M-02
branch: wo/003-secondary-demo-page-families-and-composition
rework_cycle: 0
base_commit: cb5c07ff4204588677bab79b28b7aaab1a2c4932
head_commit: 58e8ad4cfc6272f8b9169ad21eb5f1e703231b19
updated_by: EX-Tier3
---

# Execution Report — EXEC-003-r0

**Work Order:** `WO-STD-003` — Secondary Demo Page Families & Regional Composition Polish
**Branch:** `wo/003-secondary-demo-page-families-and-composition`, created from `cb5c07ff4204588677bab79b28b7aaab1a2c4932`.
**Scope:** authored `deployment/efs/content/**` only. Zero `src/**`, `tests/**`, `scripts/**`, `docs/**`, `manifest.json`, `uno.config.json` or `uno.deploy.json` changes; zero new assets, images or modules.

> **Outcome:** four authored composition defects were found by rendering the pages, not by reading them, and fixed in 33 documents across all nine demo Sites. Every inspected page still returns `200` with zero console errors, zero horizontal overflow and zero broken or stretched images.

## 1. What Was Inspected

A production build was served on loopback and rendered in headless Chromium at **1440×900** and **390×844** — **63 pages × 2 viewports = 126 renders** — covering:

- **Ashcombe Landscaping Worldwide** (`/demo-1/en-001`): Home, `offerings`, `offerings/garden-maintenance`, `portfolio`, `portfolio/rectory-plot-design-build`, `about`, `service-area`, `testimonials`, `faqs`, `contact`.
- **Regional Landscaping Sites**: London (`en-gb`), New York (`en-us`), Los Angeles (`en-us`), Sydney (`en-au`), Toronto (`en-ca`) — Home, `offerings`, `about` for each.
- **Ashcombe Cleaning** (`/demo-2/en-001`): Home, `offerings`, `offerings/deep-cleaning`, `about`, `service-area`, `testimonials`, `faqs`, `contact`.
- **Foundation Main** (`/en-001`, `/en-001/about`, `/en-001/components`) and **Foundation Germany** (`/germany/en-001`, `/germany/en-001/about`).

Each render recorded: HTTP status, console and page errors, `scrollWidth − clientWidth`, every `main img` (`naturalWidth×Height`, rendered box, `object-fit`), the block rhythm of the page body with heights and text lengths, the heading outline, and every in-page link label.

### Measurement discipline

Two harness corrections were needed before any number could be trusted, and both are reported because they decide what "zero broken images" means:

1. **Deferred images read as broken.** The first pass reported 82 "broken" images; every one returned `200` with ~950 KB of PNG when fetched directly. They were `loading="lazy"` images below the fold. The harness now sets `loading="eager"`, scrolls to the foot of the page and awaits `img.decode()` before measuring — **0 broken** afterwards.
2. **`cover` is not distortion.** The first pass flagged 78 images as 20% "distorted"; they were 16:10 crops of 2:1 photographs under `object-fit: cover`, which crops and never stretches. Distortion is now computed only where `object-fit` is `fill`. **0 distorted** afterwards.

The build places a request by its **exact** `Host`, so Chromium's requests were proxied through `node:http` with `Host: uno-starter.example` — the same technique `WO-STD-002` established.

### Baseline result (before any refinement)

| Invariant | Result |
| --- | --- |
| Non-`200` responses | **0 of 126** |
| Console errors / page errors | **0** |
| Horizontal overflow | **0** |
| Broken images | **0** (after eager decode) |
| Stretched images | **0** (after `object-fit` awareness) |

The defects that remained were **compositional**, not technical — which is exactly what a rendered inspection is for.

## 2. Findings and Refinements

### F1 — Index pages opened with a bare heading and ended in four anonymous buttons (13 documents)

**Before.** `offerings` and `portfolio` on all six Landscaping Sites plus `offerings` on Ashcombe Cleaning rendered a 33–52 px head band containing only `<h1>Services</h1>`, then the card grid, then a row of **four pills all labelled "Learn more"** pointing at four different destinations. The page head has a lede slot (`.uno-page-head__lede`) that the document fills from `description`; these documents declared no `description`, so the slot was empty. The four links were also unattachable to their cards: nothing tied button one to card one, and four identical link labels give a screen-reader or keyboard user four indistinguishable destinations (WCAG 2.4.4, link purpose).

**After.** Each index page now carries one authored sentence of introduction, and the trailing row became a named index — `Garden maintenance · Landscaping & design · Planting & plant care · Seasonal & commercial` (Cleaning: `Regular home cleaning · Deep cleaning · End-of-tenancy cleaning · Small office cleaning`), rendered with the existing `variant: "link"` presentation so they read as an index of detail pages rather than four competing calls to action. Order still matches the cards above them.

**Measured:** head band `52 px → 158 px` with 163–183 characters of lede; four distinct labels; **0** duplicate link labels on the page.

### F2 — Portfolio index carried the wrong regional context in Los Angeles (6 + 1 documents)

**Before.** The same duplicate-label defect as F1. In addition, the Los Angeles portfolio still carried the Worldwide place names — *Ashcombe town*, *the old rectory plot*, *Mellford Green*, *Ashcombe high street* — while its own Home, testimonials and service-area copy are Los Angeles (*Pasadena*, *Glendale*, *Silver Lake*). New York, Sydney and Toronto had already been localised; Los Angeles had been missed.

**After.** Introduction sentence plus the four named project links, and the four Los Angeles card titles now read *Silver Lake courtyard*, *Pasadena family garden*, *Altadena hillside* and *neighbourhood retail courtyard*. Card bodies and alt text were already place-neutral and were not touched. The project routes (`countryside-restoration`, `rectory-plot-design-build`, …) are unchanged, so every internal link target still resolves.

### F3 — Testimonials pages were the only family with no onward action (7 documents)

**Before.** All seven `testimonials` pages rendered a bare `<h1>Testimonials</h1>` and three quotes, then stopped: **0 in-content links**, no head lede, and a large void between the last quote and the shell footer. A visitor who had just read three endorsements was given nothing to do next.

**After.** A lede naming what the three accounts cover, and a closing action pair — **Request a free quote** (primary) → `contact`, **See recent work** (secondary) → `portfolio` (Cleaning: **Get a cleaning quote** → `contact`, **See what we clean** → `offerings`).

**Measured:** in-content links `0 → 2`; head band `52 px → 128–158 px`; both targets return `200` and are asserted reachable by `pnpm test:http`.

### F4 — The same contact destination was offered twice in one row (12 documents)

**Before.** Six Landscaping `faqs` pages ended with a two-item action row that named `contact page` **twice**, and the six Landscaping `connect` pages opened their action row with the same pair — two identical pill labels, one destination. Toronto's `faqs` had the same duplication split across two single-item rows interleaved in the answer flow, and Ashcombe Cleaning's `faqs` had no closing action at all.

**After.** The `faqs` rows collapse to the one action they were meant to be — **Request a quotation** (primary) → `contact`; Cleaning `faqs` gains **Get a cleaning quote** (primary) → `contact`; Toronto keeps both in-flow calls but they now say **Request a quotation** (primary) and **Ask about your area** (link); the `connect` rows collapse to **Go to the contact page** (primary) → `contact`.

**Measured:** duplicate link labels across the whole inspected set **13 pages with `4×` and 12 pages with `2×` → 0**.

### Deliberate non-changes

- **Prose-led secondary pages keep their bare `<h1>`.** `about`, `service-area`, `contact`, the offering-detail and project-detail pages and the Foundation pages open with a real paragraph of their own; adding a head lede would say the same thing twice. A lede was added only where the first block is *not* prose (grid or quote), which is the rule applied throughout.
- **Foundation Main and Germany keep their `narrow` editorial framing**, with no index links, no commercial CTA and no widened column: `WO-STD-003` §8 forbids imposing uniformity across unrelated Sites. `foundation/main/about` therefore still has no in-content link, by design.
- **No `src/**` change was needed.** Every finding was authorable through modules that already exist (`layout.grid` card titles, `content.actions` labels and `variant`, document `description`) — no CSS, renderer or module-contract change was made or required.
- **No new media.** All imagery remains the committed owned assets under `deployment/content/assets/**`, served through the same `/uno-media/**` route.

## 3. After-State Measurements

The same 63-page matrix was re-rendered after the refinements, plus the seven `connect` pages (the twelfth family, added once the duplicate-action class was found there) — **70 pages × 2 viewports = 140 renders**:

| Invariant | Before | After |
| --- | --- | --- |
| Non-`200` responses | 0 | **0 of 140** |
| Console / page errors | 0 | **0** |
| Horizontal overflow | 0 | **0** |
| Broken images | 0 | **0** |
| Stretched images | 0 | **0** |
| Pages with a duplicate link label | **25** (13 with `4×`, 12 with `2×`) | **0** |
| In-content links on `testimonials` | 0 | **2** |
| Head band on index/quote pages | 33–52 px, bare `<h1>` | **128–158 px with lede** |

Across the 27 `offerings` / `portfolio` / `testimonials` / `faqs` pages at 1440×900, no page now has fewer than one in-content action, and the only remaining 52 px head bands are the prose-led `faqs` pages, which open with their own paragraph by design.

Screenshots were captured before and after at both viewports for `offerings`, `portfolio`, `testimonials` and `faqs`; the visible change on the index pages is a lede under the heading and a single row of four named text links where four identical grey pills used to sit, and on `testimonials` a lede plus a primary/secondary action pair where the page previously ended in empty space.

## 4. Local Verification Results

Executed on `wo/003-secondary-demo-page-families-and-composition` at the implementation commit, Windows (PowerShell 7), with **no local `pnpm start` process running** (the inspection server was stopped before `pnpm build` and `pnpm test:http`, per `REV-M02-stage3.md`).

| Command | Exit | Raw summary |
| --- | --- | --- |
| `pnpm lint` | `0` | `eslint .` — no output (0 errors, 0 warnings) |
| `pnpm typecheck` | `0` | `tsc --noEmit` — no output (0 errors) |
| `pnpm test` | `0` | `Test Files 83 passed (83)` / `Tests 2007 passed (2007)` / `Duration 27.22s` |
| `pnpm test:docs` | `0` | `cancelled 0`, `skipped 0`, `todo 0`, `duration_ms 58.2544` |
| `pnpm build` | `0` | compiled successfully; static pages generated; 13 routes + middleware proxy |
| `pnpm test:http` | **`0`** | `verify-u01-http: 758 passed, 0 failed` — `verify-u01-http: OK - the English demonstration page served correctly over real HTTP.` |

```text
PASS  loopback port released after shutdown

verify-u01-http: 758 passed, 0 failed
verify-u01-http: OK - the English demonstration page served correctly over real HTTP.
EXITCODE=0
```

The gate grew from `743` to `758` passing assertions because the new in-content actions are real, reachable, site-local links that the HTTP gate now follows and checks — the additional fifteen checks are new coverage of the refinements, not a relaxed standard.

## 5. Contract Integrity

- **EFS document contract:** every edited file remains `version: 1` with `title`, optional `description`, `visibility` and `sections` of registered modules only (`layout.grid`, `content.actions`, `content.testimonials`); no unknown module, no new prop, no section-id collision. `pnpm build` re-read and projected every one of them.
- **Locale integrity:** all five full BCP 47 tags (`en-001`, `en-GB`, `en-US`, `en-AU`, `en-CA`) are unchanged; no document was copied between locales.
- **Semantic ownership:** each document still belongs to its own Site — the Los Angeles titles moved *towards* their own Site's places, never away from them.
- **Fictional notices:** untouched. Every affected page still carries its Site's demonstration notice and the "fictional" framing in `about` / `service-area` / `legal`.
- **Internal targets:** every `routeTarget` used (`contact`, `portfolio`, `offerings`, `offerings/<slug>`, `<slug>`) resolves to a published Page in the same Site; `pnpm test:http` followed each one.
- **Transmitting integrations:** untouched and OFF — no enquiry dispatch, no analytics transmission, no credentials, no DNS, no deployment.

## 6. Workspace Hygiene

- **`.temp/uno-u03-browsers` preserved:** `YES` — present before and after, used as `PLAYWRIGHT_BROWSERS_PATH` and never written outside its own cache.
- **Ephemeral files deleted:** `wo003-probe.mjs`, `wo003-harness.mjs`, `wo003-analyse.mjs`, `wo003-content.mjs`, `wo003-shots.mjs`, `wo003-after.mjs`, `wo003-apply.mjs`, `wo003-apply2.mjs`, `wo003-apply3.mjs`, `wo003-apply4.mjs`, the captured matrix/log/screenshots under `.temp/wo003-*`, and the local server processes started for inspection — all removed, with `netstat` confirming no listener remains on the inspection port.
- **`git status --short`** lists only the authorised `deployment/efs/content/**` documents plus this report.

## 7. Branch Correction During Execution

The implementation commit was first created while `work/uno-assurance` was checked out, i.e. on the shared branch rather than on the dedicated work-order branch — the same execution error as `EXEC-002a-r0` §5, and corrected the same non-destructive way:

1. `git switch -c wo/003-secondary-demo-page-families-and-composition` created the work-order branch **at** the implementation commit, whose parent is the base commit `cb5c07f`.
2. `git branch -f work/uno-assurance cb5c07ff4204588677bab79b28b7aaab1a2c4932` returned the shared branch pointer to the state this work order was authorised from.

Verified afterwards: `work/uno-assurance` = `cb5c07f`, `wo/003…` = `58e8ad4` with parent `cb5c07f`, working tree clean apart from this report. **No `git reset`, no force-push, no worktree, no submodule action and no push of any kind took place**; `origin/work/uno-assurance` is untouched. The Reviewer should note that this is a repeat of the `WO-LTW-002a` slip — the corrective step is sound, but the root cause (committing without first checking out the work-order branch) is a process defect in this Executor's routine, not a one-off.

## 8. Raw Diff Proof

Captured with `HEAD` at the implementation commit `58e8ad4cfc6272f8b9169ad21eb5f1e703231b19`; this report is the commit that immediately follows, so the submission range additionally lists `.docs/03-execution/reports/EXEC-003-r0.md`.

### `git diff --name-only cb5c07ff4204588677bab79b28b7aaab1a2c4932..HEAD`

```text
deployment/efs/content/cleaning-ww-faqs.en-001.json
deployment/efs/content/cleaning-ww-offerings.en-001.json
deployment/efs/content/cleaning-ww-testimonials.en-001.json
deployment/efs/content/landscapes-london-connect.en-GB.json
deployment/efs/content/landscapes-london-faqs.en-GB.json
deployment/efs/content/landscapes-london-offerings.en-GB.json
deployment/efs/content/landscapes-london-portfolio.en-GB.json
deployment/efs/content/landscapes-london-testimonials.en-GB.json
deployment/efs/content/landscapes-los-angeles-connect.en-US.json
deployment/efs/content/landscapes-los-angeles-faqs.en-US.json
deployment/efs/content/landscapes-los-angeles-offerings.en-US.json
deployment/efs/content/landscapes-los-angeles-portfolio.en-US.json
deployment/efs/content/landscapes-los-angeles-testimonials.en-US.json
deployment/efs/content/landscapes-new-york-connect.en-US.json
deployment/efs/content/landscapes-new-york-faqs.en-US.json
deployment/efs/content/landscapes-new-york-offerings.en-US.json
deployment/efs/content/landscapes-new-york-portfolio.en-US.json
deployment/efs/content/landscapes-new-york-testimonials.en-US.json
deployment/efs/content/landscapes-sydney-connect.en-AU.json
deployment/efs/content/landscapes-sydney-faqs.en-AU.json
deployment/efs/content/landscapes-sydney-offerings.en-AU.json
deployment/efs/content/landscapes-sydney-portfolio.en-AU.json
deployment/efs/content/landscapes-sydney-testimonials.en-AU.json
deployment/efs/content/landscapes-toronto-connect.en-CA.json
deployment/efs/content/landscapes-toronto-faqs.en-CA.json
deployment/efs/content/landscapes-toronto-offerings.en-CA.json
deployment/efs/content/landscapes-toronto-portfolio.en-CA.json
deployment/efs/content/landscapes-toronto-testimonials.en-CA.json
deployment/efs/content/landscapes-ww-connect.en-001.json
deployment/efs/content/landscapes-ww-faqs.en-001.json
deployment/efs/content/landscapes-ww-offerings.en-001.json
deployment/efs/content/landscapes-ww-portfolio.en-001.json
deployment/efs/content/landscapes-ww-testimonials.en-001.json
```

### `git diff --stat cb5c07ff4204588677bab79b28b7aaab1a2c4932..HEAD`

### `git diff --stat cb5c07ff4204588677bab79b28b7aaab1a2c4932..HEAD`

```text
 .../content/landscapes-ww-portfolio.en-001.json    | 21 ++++++++++------
 .../content/landscapes-ww-testimonials.en-001.json | 19 +++++++++++++++
 33 files changed, 358 insertions(+), 178 deletions(-)
```

Every path is inside `deployment/efs/content/**`; no `src/**`, `tests/**`, `scripts/**`, `docs/**`, `manifest.json`, `uno.config.json`, `uno.deploy.json`, `site.config.json` or `deployment/i18n/**` file appears, and no asset was added.

## 9. NEXT-AGENT HANDOFF

```markdown
### NEXT-AGENT HANDOFF
* **Current Stage:** Stage 4: Implementation (complete)
* **Target Role:** Reviewer (REV - Tier 2)
* **Active Work Order:** WO-STD-003-secondary-demo-page-families-and-composition
* **Target Branch:** wo/003-secondary-demo-page-families-and-composition
* **Base Commit SHA:** cb5c07ff4204588677bab79b28b7aaab1a2c4932
* **Head Commit SHA:** 58e8ad4cfc6272f8b9169ad21eb5f1e703231b19 (implementation; branch HEAD adds this EXEC report as the following commit)
* **Artefacts Produced:**
  * 33 `deployment/efs/content/**` documents (+358 / −178): index-page ledes and named index links (13), Los Angeles portfolio regional context (1), testimonials ledes and closing actions (7), duplicate `contact page` / `Learn more` action rows collapsed or relabelled (12)
  * `.docs/03-execution/reports/EXEC-003-r0.md`
* **Local Verification Status:**
  * `pnpm lint`: PASS (exit 0, 0 errors, 0 warnings)
  * `pnpm typecheck`: PASS (exit 0, 0 errors)
  * `pnpm test`: PASS (83 files / 2007 tests)
  * `pnpm test:docs`: PASS (exit 0)
  * `pnpm build`: PASS (exit 0)
  * `pnpm test:http`: PASS (exit 0 — `758 passed, 0 failed`, `verify-u01-http: OK`)
  * Rendered inspection: 70 pages × 2 viewports = 140 headless-Chromium renders — 0 non-200, 0 console errors, 0 horizontal overflow, 0 broken images, 0 stretched images, 0 duplicate link labels
* **Required Next Action:** Execute Stage 5 Closure Review of `WO-STD-003` on `wo/003-secondary-demo-page-families-and-composition`: diff-first boundary check `git diff --name-only cb5c07ff4204588677bab79b28b7aaab1a2c4932..HEAD` against Section 5 (expect `deployment/efs/content/**` documents plus `EXEC-003-r0.md` only, with zero `src/**`, `tests/**`, `scripts/**`, `docs/**` or manifest/routing paths), confirm the EFS document contract and locale tags in the diff, confirm the four findings in §2 correspond to what the before/after screenshots show, and confirm the §7 branch correction is consistent with `work/uno-assurance` sitting at `cb5c07f` (note: this is the second occurrence of that slip — rule on whether a process observation should be recorded against the Executor stage before closing). On `Closed`: archive the work order, update `.docs/state-ledger.md`, fast-forward merge this branch, then hand off to Executor (EX - Tier 3) for `WO-STD-004-gate2-full-regression-and-candidate-readiness`.
```




