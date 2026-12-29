# Execution report — EX candidate authoring, OWNER-LIVE-04 r1

## Run identity

- Role **EX**, `OWNER-LIVE-04` r1, `S12` rr4 → rr5, `NEXT`, attempt 1, **High-impact** (neutral propagation and automatic production deployment from `main`), `delegation: null` (no D1–D4). G08 class: public / deployment; only free public CI was used, and no deployment, provider change, spend, rollback or release was performed. One serial `UNO-PERSISTENT` checkout on Windows (`win32`), Node `v26.13.1`, pnpm `11.6.0`, plus repository-local Linux copies in `.temp/` inside `node:26-bookworm`. No worktree, sibling clone or second Actor's checkout was used.
- Authority: the private MCA dispatch at communication `a6bbec57dccc254b1044a293bdeaf5edd9651ff9` grants EX serial candidate authoring for `main@f922b80461aac7b8fcb5cc17319d5a140ed9de00` → `wo/015-owner-live-04-main`, then `template/neutral@fe19d7179c04597bbf567fe5125943e42a2505e9` → `wo/016-owner-live-04-neutral`, AC1–AC5 inside the exact path boundary, local Windows/Linux gates, free sequential two-host `verify-u01.yml` dispatch, and publication of this report and `S12` rr5. Integration (either lineage), automatic production deployment, provider action, rollback, release, tag and closure remain withheld.
- Pinned inputs: `AGENTS.md`; the EX role and procedure; the `git-github` and `model-allocation` skills; [the order](../../../assignments/OWNER-LIVE-04.md) and `execution-plan.md` rev 35 at `62e5b60ed3f5912e387689eda9a9a8d97dcc1c3e`; [REV's readiness decision](../rev-readiness-r1/execution-report.md) at the same baseline; [the MCA EX authority](../mca-ex-authority-r1/execution-report.md) at `a6bbec5`; `.docs/plan.md`, `S12` rr4, and the preserved `S10` rr6, `S11` rr13 and canonical `.docs/execution-report.md`.
- Model: the Owner selects the model in the dispatch; this client cannot observe the exact serving tag, so none is claimed and no provider switch was made. Publication: communication was fast-forwarded `62e5b60 → a6bbec5` before reading, and both candidate refs were verified absent locally and remotely before either was created.

## Outcome and work performed

**Both exact candidates are authored, committed, pushed and green on free two-host CI at their own head SHAs (run_attempt 1).** AC1, AC4 and AC5 verify green on both lineages; AC2 and AC3 verify green over real HTTP on `main`. **One blocking finding (F1) prevents a green `test:distribution` on `main`**: the order's +113 authored bytes leave the upgrade fixture's re-serialised `deployment/site.config.json` at **32,770 B, 2 B over the product's 32,768 B cap**, so the presentation is correctly refused and the adopter's shell (navigation, footer, media) disappears. Neutral's exact-tree distribution is green. Candidate acceptance is therefore expected to be **withheld** until EP/MCA decide F1; the complete candidate pair and every other check are ready for that decision.

## Changed paths and exact revisions

| Lineage | Base (unchanged parent) | Candidate | Tree | Tracked | Delta |
| --- | --- | --- | --- | ---: | --- |
| `main` | `f922b80461aac7b8fcb5cc17319d5a140ed9de00` | `59a6cf4118890955ed22ba773c831ddd4b5fd5c7` (`wo/015-owner-live-04-main`) | `1a2df3af2a7eb2a0677729517686aa92d857f9e5` | 614 | 5 M, +641/−6 |
| `template/neutral` | `fe19d7179c04597bbf567fe5125943e42a2505e9` | `c8d488a7dde5130c314720387b06db765cd69935` (`wo/016-owner-live-04-neutral`) | `57c5b6960837689e96df47c46e3d973f30be8df6` | 441 | 4 M, +633 |

- `main` changes exactly the authorised paths: `deployment/site.config.json`, `src/app/globals.css`, `src/components/uno-focus-visibility.tsx`, `tests/unit/uno-site-navigation.test.ts`, `scripts/verify-u01-http.mjs`.
- `template/neutral` changes exactly the four shared files (`globals.css`, the focus island, the unit contract, the harness); **zero** `deployment/**` or `public/**` bytes changed.
- `deployment/site.config.json` on `main` is **32,564 B, LF only (0 CR)**, 204 B under the 32,768 B cap at authoring time. Identity (`uno/project`), route (`/project/en-001`), `brand.name`, the `Project` Site label, `deployment/efs/**` and `deployment/uno.config.json` are unchanged.
- No workflow, package, lockfile, Next/Vercel configuration, `src/core/**`, `src/config/**`, application, `public/**` or documentation file changed on either candidate; `S10`, `S11`, the canonical report and both plans are untouched.

### Shared parity (re-measured on the two exact candidate trees)

| Check | Result |
| --- | --- |
| Shared files outside `deployment/**`, `.docs/**`, `public/**` | **367 / 367** blob-identical, **0** differences, no extra and no missing path |
| Form A `.docs/**` | **60 / 60** identical |
| Neutral `deployment/**` | 12 files, byte-identical to `fe19d717…` |
| Neutral `public/**` | 2 files, byte-identical to `fe19d717…` |
| Main `deployment/**` change | only `deployment/site.config.json` |

## Acceptance criteria and verification evidence

### AC1 — Restored collapsed-navigation tooltips (shared, byte-identical)

**Implementation.** The authored label each link already owns (`entry.label`, resolved per locale by `planUnoSiteNavigation`) is painted as a tooltip from the stylesheet, only while that caption is otherwise hidden:

- `src/app/globals.css` adds one `@supports` block (anchor positioning, `anchor-scope` per destination) with three collapsed-state rules: the closed menu bar at any width, the compact rail at and above the band, and the narrow strip below it. Each box is `position: fixed`, token-coloured (`--uno-surface-strong` / `--uno-foreground` / `--uno-border`), opaque, non-focusable and motionless; the bar box is centred on its destination and clamped by its own declared maximum width so it stays inside the window at 320 px. A fixed box is not clipped by `.uno-rail__list`, the fixed strip or the narrow bar's own scroll boxes, and adds no document overflow. No `title`, no `aria-describedby`, no extra focus stop and no new client boundary was added.
- `src/components/uno-focus-visibility.tsx` (the existing island) gains `Escape` dismissal only: it marks the trigger with `data-uno-tooltip-dismissed` and clears that mark when focus leaves; a hover-only dismissal is cleared when the pointer leaves the destination. Focus never moves, and the rail panel's existing `Escape`/focus-return path is unchanged.
- `tests/unit/uno-site-navigation.test.ts` pins the contract: one localized caption per destination, `aria-label` equal to it, no `title`, the three collapsed selectors present, no rule matching an expanded bar or rail, and the island's dismissal key/pointer tracking without React state.

**Behavioural proof** (real Chromium `159.0.8154.6`, Playwright `1.65.1`, repository-local `.temp/uno-u03-browsers`, production build; every name and label read from the rendered document):

| Claim | Windows `main` 59a6cf4 | Windows neutral c8d488a |
| --- | --- | --- |
| `hover` shows the localized label in a collapsed top bar, unclipped (`elementFromPoint` resolves the label), `scrollWidth ≤ innerWidth + 1` | PASS | PASS |
| tooltip opens **below** the top-bar destination (and below the bar while sticky-pinned after scrolling) | PASS | PASS |
| tooltip survives the pointer travelling onto the box; closes on pointer leave | PASS | PASS |
| keyboard focus shows the same box; `Escape` hides it **without moving focus**; focusing another destination shows that one and hides the first | PASS | PASS |
| expanded bar renders the caption in place (`position: static`, no floating copy) | PASS | PASS |
| collapsed top-bar box inside the window at 320×640, 390×640, 768×720, 1280×400 and 1280×720 | PASS (5/5) | PASS (5/5) |
| Light **and** Dark: computed foreground/background contrast ≥ 4.5:1 | PASS | PASS |
| bottom bar: hover/focus shows the box **above** the destination, inside a 320 px window | PASS | PASS |
| compact rail: hover/focus shows the box at the destination's inline-end (`box.left == link.right`), vertically centred, unclipped, zero overflow | PASS | PASS |
| rail `Escape` hides without moving focus; expanded rail renders captions in place | PASS | PASS |
| narrow strip at 320 and 390 px: box inside the window, zero overflow; the open panel replaces the strip and shows its labels in place | PASS | PASS |
| no native `title` anywhere in the navigation | PASS | PASS |

Existing invariants stayed intact: `aria-label={entry.label}` and `aria-current` on every destination, one `<nav aria-label="Primary" class="uno-nav"` landmark, the decorative `.uno-nav__icon` counts, the native disclosure/pinning/clearance matrix, no-script navigation and the rail contract tests.

### AC2 — Foundation Uno directory grouping (`main` authored configuration only)

`context.facets` `foundation` now carries `defaultSiteId: "main"` and `directoryUseDefaultSite: true`; no platform source and no neutral change. `GET /` was read on the exact candidate: the Website Directory renders **exactly four** projected Homes, in the authored order, each with its own authored label, and every Home the grouping does not project is absent — all derived by the harness from the declarations, not hard-coded:

`Foundation Uno` → `/en-001`; `Ashcombe Landscapes & Gardens` → `/demo-1/en-001`; `Ashcombe Cleaning Co.` → `/demo-2/en-001`; `About Foundation Uno` → `/project/en-001`. `/germany/en-001` is **not** listed.

### AC3 — `Foundation Uno — project` → `About Foundation Uno` (`main` authored configuration only)

`uno/project` `seo.title` and the `uno` Facet's five authored locale labels are now `About Foundation Uno`; identity, route, `brand.name`, the single-Site label `Project`, `deployment/efs/**` and `deployment/uno.config.json` are unchanged. Over real HTTP the harness proves, from the declarations, that every Site's served `<title>` carries that Site's authored title (including `/project/en-001` → `About Foundation Uno`) and that each authored locale resolves its Facet labels: `en-001` renders the multi-option Facet selector whose options include every authored Facet label (including `About Foundation Uno`), while `en-GB`, `en-US`, `en-AU` and `en-CA` each publish a single eligible Facet, so their selector is the stated single choice and its authored label is proved in the served header. All four German routes (`/germany/en-001`, `/about`, `/berlin`, `/frankfurt`) return `200` with unchanged content, locale `en-001` and internal navigation, and remain reachable through the header Site switcher, whose `Global`/`Germany` choices are re-proved by the preserved `OWNER-LIVE-03` checks.

### AC4 — Shared parity and neutral isolation

Re-measured on the exact candidate trees: **367/367** shared blobs identical, **60/60** `.docs/**`, neutral's **12** `deployment/**` files and **2** `public/**` files byte-identical to `fe19d717…`, and no Foundation Uno name, ID or demo identifier added to shared code or tests (the harness derives every Site, label and destination from the declarations).

### AC5 — Preserved `OWNER-LIVE-03` behaviour

The full predecessor matrix stayed green on both candidates: hidden Facet/Site/Page captions with a visible Language control, commit-on-change (one POST per changed value, none for an unchanged or dismissed one), the native bar disclosure, sticky top pinning, bottom clearance, sidebar compact/expanded/mobile overlay, the Menu Location chooser (fresh Top default, legacy `uno-nav=bar` and `sidebar`), the Display chooser (`Light`, `Dark`, System OS-reactive), Ashcombe naming and Landscapes grouping, and the no-script controls. The memoisation and request-scoped discovery proofs from `OWNER-LIVE-01`/`03` are reused on the unchanged server/route files (`uno-serving.ts`, `uno-route-address.ts`, `layout.tsx`, `site-shell.tsx`, `site-discovery.ts`): those objects are byte-identical to the accepted baselines, so no performance sweep was repeated.

## Gate evidence

### Local Windows (exact candidate trees)

| Gate | `main` 59a6cf4 | `template/neutral` c8d488a |
| --- | --- | --- |
| `lint` / `typecheck` | PASS / PASS | PASS / PASS |
| `test` (unit) | **2075 / 2075** | **2075 / 2075** |
| `test:architecture` / `test:boundaries` | PASS / PASS (182 files, 531 edges, 0 violations) | PASS / PASS (182 / 531 / 0) |
| `test:docs` / `build` | PASS / PASS | PASS / PASS |
| `test:bundle:privacy` / function inputs | PASS / PASS (23 / 0) | PASS / PASS (23 / 0) |
| `test:http` (HTTP + Chromium) | **1009 / 0** (re-run on the final build) | **270 / 0** |
| `test:distribution` (exact tree, after commit) | **1458 / 10 / 1 skipped — FAIL (F1)** | **594 / 0 / 1 skipped** (Windows cannot create the link fixture) |

### Local Linux (`node:26-bookworm`, repository-local copy of the `main` candidate)

`lint`, `typecheck`, `test:architecture`, `test:boundaries`, `test:docs`, `build`, `test:bundle:privacy` and the function-input contract all passed. `test` reported **2073 / 2075** with two failures, both **5 s default-timeout** expiries in unrelated pre-existing tests (`uno-readiness.test.ts` `T9` and `uno-serving-qualified-authority.test.ts` "projects authored routeTarget links…"); re-running exactly those two files with `--testTimeout=20000` passed **26 / 26** in 9 s. `test:http` executed the declaration and HTTP matrix and then failed **only when launching Chromium** (`libnspr4.so` absent from the ephemeral container, before any product assertion ran); the same `pnpm test:http` — including the new Chromium tooltip checks — passes on `ubuntu-24.04` in the exact-head CI run below. Neutral's Linux exact-tree distribution was attempted in a real local clone of the neutral candidate and stopped after the packaging step made no further progress for about twenty minutes; the Windows exact-tree run below (594 / 0, one Windows-only symlink skip) remains the distribution evidence, and the Linux symlink fixture is recorded as not run rather than as a product failure.

### Free two-host CI (`verify-u01.yml`, `workflow_dispatch`, sequential)

| Candidate | Run | Head SHA | Attempt | Result |
| --- | --- | --- | --- | --- |
| `main` | `52444575290` | `59a6cf4118890955ed22ba773c831ddd4b5fd5c7` | 1 | **success** on `ubuntu-24.04` and `windows-2025` |
| `template/neutral` | `52445635264` | `c8d488a7dde5130c314720387b06db765cd69935` | 1 | **success** on `ubuntu-24.04` and `windows-2025` |

Both were dispatched by hand after the refs were confirmed free and non-deploying: the candidate branches match no `push` filter of the workflow, no pull request was opened, and the only runs recorded on either branch are these dispatches.

## F1 — blocking: the upgrade fixture's re-serialised `site.config.json` exceeds the product cap on `main`

**Observed.** On the exact `main` candidate, `test:distribution` fails **10** adopter-scenario checks (footer dictionary, page/theme/platform media, and current-Page/navigation in the upgrade, generation and rollback states), 1458 passed, 1 symlink skip. The adopter's Pages are served **without the site shell**, so navigation, footer and media are absent.

**Cause (measured, not inferred).**

1. The fixture writes its adopted Page and presentation by re-serialising `deployment/site.config.json` with `JSON.stringify(value, null, 2)`; it also replaces the first `"ariaLabel": "Primary"` with `"Adopter navigation"` (+11 B).
2. On `main@f922b80` (base): authored **32,451 B** → adopter file **32,657 B**, inside the limit, so the base passes.
3. On `main@59a6cf4`: authored **32,564 B** (LF, 204 B under the authored cap) → adopter file **32,770 B**, **2 B over** `UNO_SOURCE_LIMITS.configBytes` (`32 × 1024`).
4. The confined reader therefore refuses the selection document, the presentation is `null`, `planUnoSiteNavigation` answers `navigation:not-configured`, and `renderSiteShell` returns `null` (its own rule at `src/app/(site)/[...segments]/site-shell.tsx:93`), leaving the Page without its shell. This is the product behaving correctly on an over-cap declaration.
5. Formatting cannot recover the bytes: `JSON.stringify` normalises the file, and a compact authored form produced the identical adopter size. Only content bytes move this number.
6. Neutral is unaffected: its adopter config is 1,315 B and its exact-tree distribution is **594 / 0 / 1 skip**.

**Why EX cannot resolve it inside the current authority.** The AC2/AC3 authored values are fixed by the order (`defaultSiteId: "main"`, `directoryUseDefaultSite: true`, `About Foundation Uno` as the SEO title and five locale labels). Their +113 authored bytes consume the headroom the fixture needs; every remaining lever is outside the authorised edit set: shortening another authored value in `site.config.json` changes published copy, raising `UNO_SOURCE_LIMITS.configBytes` changes read-only `src/adapters/**`, and the fixture itself is read-only.

**Required decision.** EP/MCA (design/limit) must choose one of: (a) authorise a bounded content reduction of ≥ ~100 B in `main`'s `site.config.json` and EX re-authors `main` under a revised order; (b) authorise raising the declaration cap (High-impact, product limit); (c) authorise a fixture change so an at-cap declaration is not re-serialised/expanded; or (d) accept, with REV agreement, that the fixture's over-cap write is out of scope and that the product's refusal is the correct outcome. Until then `main` cannot present a green exact-tree distribution.

## Deviations, limitations and not-run checks

- **F1** above is the only failing required check. It is reproduced deterministically on Windows and is independent of platform, because the adopter file size is a property of the declaration content.
- **Local Linux `test:http`**: the ephemeral container lacked Chromium's OS libraries (`libnspr4.so`); the browser-free HTTP matrix ran, and the identical `pnpm test:http` is green on `ubuntu-24.04` in run `52444575290` at the exact head SHA. The browser libraries were installed afterwards only to run the distribution check; the full Linux HTTP pass was not repeated locally.
- **Local Linux `test:distribution` on `main`** was not run: F1's cause is platform-independent and already reproduced on Windows. Neutral's Linux distribution is recorded above.
- **Windows distribution** skips one symlink fixture (the platform refused to create the link); this is the pre-existing, documented skip. **Local Linux neutral distribution** was attempted in a real clone with Chromium present, reached `verify-u06-distribution: packaged`, then produced no further output for about twenty minutes and was stopped; it is recorded as not run, not as a product failure, and the Linux-only symlink fixture therefore remains uncovered locally.
- **Not run / outside EX authority**: any integration (both lineages), Railway/Vercel/DNS/provider access, rollback, release, tag, closure, `S11` work and `S10` replay. No historical performance sweep was repeated; the predecessor proofs are reused only on byte-identical server/route objects.
- **Editorial, non-blocking**: the order's byte estimate counted authored bytes only; the upgrade fixture's pretty-printing adds ~196 B before its own edits, which is what F1 measures. `plan.md`/`project.md` baseline wording and the neutral migration-script hygiene observation remain with their owning steps.

## Workspace, documentation parity and hygiene

- One `UNO-PERSISTENT` checkout was used, switched serially `seaop/communication → main → wo/015 → template/neutral → wo/016 → seaop/communication`; `git status` was clean at each product switch, no worktree or sibling clone was created, and the communication branch was fast-forwarded to `a6bbec5` before reading. All Git writes were ordinary local commits and normal fast-forward pushes; no force, merge commit or destructive operation.
- Repository-local `.temp/` only: `.temp/run` (logs, the browser probe and build/HTTP scratch), `.temp/linux` (Linux copy, dependencies, store and Playwright browsers), the distribution's `uno-u06-*` working directories and Playwright profile directories were this run's and were removed at exit. `.temp/uno-u03-browsers` is the pinned repository-local Chromium fixture and is retained. The pre-existing `.temp/C19-r27` tree (26 Dec, not this run, ownership unclear) was left untouched and is reported rather than swept. No system-temp residue was created; child commands were run with `TEMP`/`TMP`/`TMPDIR` pointed at `.temp/run`.
- Both candidate refs and the communication branch were read back from the remote at their exact SHAs; no open pull request exists; `S10`, `S11`, the canonical report and both plans are untouched; no provider, deployment or spend effect occurred.

## Remaining work and next handoff

**EX → independent REV, `S12` rr5 (attempt 1):** candidate acceptance of the exact pair `main@59a6cf4118890955ed22ba773c831ddd4b5fd5c7` (tree `1a2df3af…`) and `template/neutral@c8d488a7dde5130c314720387b06db765cd69935` (tree `57c5b696…`), both green on free two-host CI at attempt 1. AC1/AC4/AC5 verify green on both; AC2/AC3 verify green over real HTTP on `main`. **F1 blocks a green `main` exact-tree distribution and is outside EX authority**, so acceptance is expected to be withheld pending an EP/MCA decision on F1. If EP/MCA authorises option (a)/(b)/(c), EX re-authors only `main` within the revised boundary, re-runs the affected gates and resubmits; neutral's accepted evidence may be reused if its tree is unchanged. No integration, provider action, deployment, rollback, release, tag or closure is authorised by this submission; `S10`/`S11` stay untouched.

## Owner progress report

- **What I did.** Implemented AC1–AC5 inside the authorised boundary: restored the authored label as a collapsed-navigation tooltip (anchor-positioned, unclipped, hover/focus, `Escape` without focus loss, expanded states untouched, no new script or `title`), applied the `foundation` directory grouping and the `About Foundation Uno` naming on `main` only, and extended the unit contract and the Chromium harness with declaration-derived tooltip and projection proofs. Authored, committed and pushed `main` first and neutral second; ran the local Windows gate set, the Linux container gate set, and sequential free `verify-u01.yml` dispatches.
- **Evidence.** `main@59a6cf4` and `neutral@c8d488a` are green on `ubuntu-24.04` and `windows-2025` at attempt 1 (runs `52444575290`, `52445635264`); Windows HTTP + Chromium **1009/0** on `main` and **270/0** on neutral; unit **2075/2075** on both; parity **367/367** shared and **60/60** `.docs`; neutral distribution **594/0** (1 Windows symlink skip); Linux non-browser gates green with the two cold-container 5 s timeouts re-run to **26/26**; `main`'s only red check is F1, measured at **32,770 B vs the 32,768 B cap** in the upgrade fixture's re-serialised declaration.
- **What remains.** An EP/MCA decision on F1 (content budget, cap or fixture), then independent REV acceptance of the pair and, only under separate authority, neutral integration → `main` integration with the Owner's explicit deployment authority → live verification → closure. `S10` and `S11` remain untouched.
- **Spend, CI, deployment.** No paid processing, provider access, deployment, DNS or provider setting change. Two free public `workflow_dispatch` runs only, on candidate branches that trigger no deployment; no pull request was opened; no tag or release exists.
