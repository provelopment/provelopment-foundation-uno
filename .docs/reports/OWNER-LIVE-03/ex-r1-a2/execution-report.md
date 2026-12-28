# Execution report — EX, OWNER-LIVE-03 r1 corrective rework (attempt 2)

## Run identity

- **Actor / role:** EX (execution actor, local Git publication only).
- **Assignment / revision / stream:** `OWNER-LIVE-03` r1; stream `S11` rr6 → rr7; milestone `NEXT`; attempt **2**.
- **Risk class / route / delegation:** High-impact; full route; `delegation: null` (no D1–D4). Bounded corrective rework inside the MCA EX authority already granted, plus the Owner-authorised intervention **D** recorded in `ex-r1`; no planning or readiness decision reopened.
- **Repository / workspace / report slot:** `https://github.com/provelopment/provelopment-foundation-uno`; serial `UNO-PERSISTENT`, no worktree, no sibling checkout; report slot `.docs/reports/OWNER-LIVE-03/ex-r1-a2/execution-report.md` (distinct from `ex-r1` and the canonical `.docs/execution-report.md`).
- **Pinned inputs:** communication `a20c3c6252a4650759b8079a52dfb6cf5fd57507` (REV withholding decision `.docs/reports/OWNER-LIVE-03/rev-acceptance-r1/execution-report.md`, `S11.yaml` rr6); MCA EX authority `d722a26668f23f8291c35a7c8453860f643d3f6a`; REV readiness `06ce9b008defb6955848862d4233d447d7275371`; MCA planning authority `ead4a1f1c57a47314eb1a98d2d045e7cabeb0463`; order `.docs/assignments/OWNER-LIVE-03.md`; `execution-plan.md` rev 34.
- **Bases / corrected candidates (pushed, non-deploying refs):**

| Lineage | Base (expected target tip) | Candidate ref | Candidate SHA | Tree |
| --- | --- | --- | --- | --- |
| `main` | `d64e74e817cae1d39dfb37ec70829fa19bbe380c` | `wo/013-owner-live-03-main` | `f922b80461aac7b8fcb5cc17319d5a140ed9de00` | `b8d715c9640c9affb08e8fe640052b83e32b5864` |
| `template/neutral` | `06276eccf9fb3a1557fa32bb22d0115389ebe60e` | `wo/014-owner-live-03-neutral` | `fe19d7179c04597bbf567fe5125943e42a2505e9` | `febf884ee7da3f0ff0a2ee1fcd5f4eebc14f2734` |

- **G08 compute class:** public / deployment. Free public CI only; both candidate refs sit outside every push trigger, no pull request was opened, and `verify-u01.yml` is `contents: read` with no deploy step. Zero spend, zero deployment, zero provider write.
- **Environment:** Windows 11 (Node 26.13.1, pnpm 11.6.0); Linux `node:26-bookworm` (Node 26.13.1, pnpm 11.6.0) in Docker; repo-local headless Chromium `.temp/uno-u03-browsers`.

## Outcome and work performed (F1–F5, N1–N4)

All five blocking findings are resolved and all four non-blocking observations folded in, across both lineages, with the shared files byte-identical.

**F1 — fresh/invalid location defaults to Top.** `unoResolveMenuLocation` now returns `bar-top` for an absent, empty or unrecognised saved value on a Site that offers the chooser, keeps any of the three explicit saved values, and keeps the legacy `bar` token on the Site's own authored placement (`bar-top` when it authored `top`, otherwise `bar-bottom`, the historical default). A Site that offers no chooser still presents exactly what it authored and ignores every saved value.

**F2 — legacy `bar` on a `sidebar`-authored Site.** The same function now resolves the legacy token through `barPosition` rather than returning the authored composition, so a chooser-enabled `sidebar` Site answers `bar-top` (authored `top`) or `bar-bottom` (omitted), never `sidebar`.

**F3 — ambiguous fallback labels.** `MenuControl` renders `nav.menu.top` / `nav.menu.bottom` when authored and otherwise the localized composition word plus a direction marker (`↑` / `↓`), so an older catalogue always gets three distinct, non-empty option labels.

**F4 — shared tests named a demonstration.** `tests/unit/uno-serving-qualified-authority.test.ts` now asserts generic invariants over the committed declaration (every Facet publishes at least one non-blank label; every opted-in Facet names a `defaultSiteId` present in its own `sites`) and adds four fail-closed cases against `validateUnoPresentationConfig`: a non-boolean flag, the flag with no representative, a representative that is not one of that Facet's Sites, and the accepted positive. No Ashcombe name, id or address appears in shared code; the authored labels are proved in this report's main-lineage evidence instead.

**F5 — evidence gaps.** `scripts/verify-u01-http.mjs` gained (a) a per-declared-Site saved-preference matrix over real HTTP — fresh Top, all three locations, legacy `bar` per authored placement, an unrecognised value, Light/Dark/System and an unrecognised scheme, and all four preferences at once — and (b) real-Chromium checks for the fresh default, the collapsed bar across resize in both directions and across the sticky pin, bottom-bar clearance and footer reach after switching, the rail's compact/expanded states and its narrow overlay, reload persistence for every menu and display choice, Light fixed against a dark OS, the light→dark→light round trip, context caption names with Escape dismissal, and the no-script menu submission. Exact-tree `pnpm test:distribution`, base-vs-candidate regional evidence and raw interleaved performance rounds follow below.

**N1 — bar spacing and current-Page surface.** `.uno-nav[data-variant="bar"] a` gains the rail's `0.4rem` gap and `a[aria-current="page"]` gains `background-color: var(--uno-accent-soft)`, the one indicator that survives collapsing to marks.

**N2 — no scheme, no override.** `unoResolveTheme(null, stored)` now returns `{ document: null, choice: "auto" }`, aligned with `unoThemeChoiceOffered(null) === false`, so a value saved on another Site can never repaint a Site that offers no display control.

**N3 — operator wording.** `OPERATIONS.md` states the Top default for a chooser-enabled Site and keeps the legacy interpretation.

**N4 — submission accounting.** Every count, blob, digest and parity number below is re-derived from the committed objects.

**One defect found by this run's own new evidence.** The Linux proof of the new narrow-band check found the menu-location chooser 12 px wider than a 320 px document in the sidebar composition (the fixed rail strip narrows the header, and label plus control no longer fitted on that platform's text metrics). `src/app/globals.css` now wraps the labelled chooser so the label stacks above its control and may break a long word; no control, option or address changed. That is a second commit on each candidate, inside the same authorised path list.

## Changed paths and exact revisions

Two normal fast-forward commits per candidate, no PR, no merge. Cumulative `git diff --name-status` against each base (unchanged from attempt 1 unless noted):

**main `d64e74e8…` → `f922b804…` (24 files, all `M`):** `OPERATIONS.md`; `deployment/i18n/en-001.json`, `en-au.json`, `en-ca.json`, `en-gb.json`, `en-us.json`; `deployment/site.config.json`; `scripts/verify-u01-http.mjs`; `scripts/verify-u05-enabled-states.mjs` (Owner intervention D); `src/app/(site)/[...segments]/layout.tsx`, `site-shell.tsx`; `src/app/globals.css`; `src/app/uno-nav/[...target]/route.ts`, `src/app/uno-theme/[...target]/route.ts`; `src/components/uno-site-shell.tsx`; `src/config/uno-serving.ts`; `src/core/efs/uno-presentation-shell.ts`, `uno-presentation.ts`; `src/core/i18n/uno-dictionary.ts`; `tests/unit/uno-context-commit-on-change.test.tsx`, `uno-dictionary.test.ts`, `uno-serving-qualified-authority.test.ts`, `uno-site-navigation.test.ts`.

**neutral `06276ecc…` → `fe19d717…` (23 files, 2 added):** the same shared source/test/script/`OPERATIONS.md` set, plus `M` `src/app/(site)/[...segments]/page.tsx`, `M` `src/core/efs/uno-route-address.ts`, `A` `src/app/(site)/[...segments]/site-discovery.ts`, `A` `tests/unit/uno-route-index-memo.test.ts` (the LIVE-01 catch-up), and `M` `deployment/i18n/en-001.json` only. No neutral `site.config`, Home/About/Components, mark or origin change.

**Attempt-2 delta (both lineages, 8 files):** `OPERATIONS.md`, `scripts/verify-u01-http.mjs`, `src/app/globals.css`, `src/components/uno-site-shell.tsx`, `src/core/efs/uno-presentation-shell.ts`, `tests/unit/uno-serving-qualified-authority.test.ts`, `tests/unit/uno-site-navigation.test.ts`, plus the same `globals.css` commit as its own revision.

**Shared-byte parity (re-derived from the committed trees):** `614` tracked files on `main`, `441` on `template/neutral`; the shared set outside `deployment/**`, `.docs/**` and `public/**` is `367` paths on both and **`367/367` blobs byte-identical** (`0` differences, `0` path differences). `.docs/**` is `60/60` identical; neutral keeps `12` `deployment/**` files and `2` `public/**` marks.

## Verification evidence (exact objects)

### Reused evidence (pinned unchanged objects only)

Planning authority `ead4a1f`, REV readiness `06ce9b0`, MCA EX authority `d722a26` and the attempt-1 bases (`main` `d64e74e8…`, `template/neutral` `06276ecc…`) are unchanged objects and were reused without re-opening any decision. No attempt-1 build, test, browser or CI verdict was carried onto the corrected commits: every gate below was run again on the new trees. The attempt-1 CI runs `52277234379` / `52278486716` are superseded and are not cited as evidence for attempt 2.

### Local gates — Windows, per lineage, at the exact committed tree

| Gate | main `f922b804…` | neutral `fe19d717…` |
| --- | --- | --- |
| `pnpm lint` | PASS | PASS |
| `pnpm typecheck` | PASS | PASS |
| `pnpm test` (unit) | **2072/2072** (88 files) | **2072/2072** (88 files) |
| `pnpm build` | PASS | PASS |
| `pnpm test:http` (HTTP + real Chromium) | **947 passed / 0 failed** | **232 passed / 0 failed** |
| `pnpm test:bootstrap` | PASS | PASS |
| `pnpm test:architecture` | PASS | PASS |
| `pnpm test:boundaries` | PASS | PASS |
| `pnpm test:extension` | PASS | PASS |
| `pnpm test:bundle:privacy` | PASS | PASS |
| `verify-u07-function-inputs` | PASS | PASS |
| `pnpm test:contact` | PASS | PASS |
| `pnpm test:contact:states` | PASS | PASS |
| `pnpm test:providers` | PASS | PASS |
| `pnpm test:docs` | PASS | PASS |
| `u05` wiring / lifecycle | PASS / PASS | PASS / PASS |
| Node-26 floor, installation eligibility, brand copy, security-exception test + script | PASS | PASS |
| `pnpm audit --prod --audit-level high` / `pnpm audit --audit-level high` | 0 high / 0 critical, exception still dev-only and time-bounded | same |
| `pnpm test:distribution` (exact tree) | **1477 passed / 0 failed / 1 skipped** — `7cc49ad938398f3ba0ea4a8d9ab60e2f75e32f37c2e8b41c41e2529ca65d0287` | **594 passed / 0 failed / 1 skipped** — `59419517ca4aee01dea60c6bc9812c2a65a913b2fed5250ebb61e399ece8287f` |

The one skipped distribution check is the platform's own refusal to create a link (`U06_CONFINE`), reported by the gate on this Windows host; the packager's no-host-archiver property is exercised in the same run.

### Local gates — Linux (`node:26-bookworm`, exact tree extracted from `git archive`, pnpm 11.6.0)

Both lineages, in the container's own filesystem: `pnpm install --frozen-lockfile --ignore-scripts`, then lint, typecheck, unit (**2072/2072** on both), build, `test:bootstrap`, `test:architecture`, `test:boundaries`, `test:extension`, `test:bundle:privacy`, `verify-u07-function-inputs`, `test:contact`, `test:contact:states`, `test:providers`, `test:docs`, the two `u05` suites, the Node-26 floor, installation eligibility, brand copy, the security-exception test and script — **every gate PASS on both lineages**, plus `pnpm test:http` **947 passed / 0 failed on main**, and on neutral the same declaration-derived 232 checks, 0 failed, with real Chromium on both.

Two environment notes, both reported rather than hidden: (1) a first Linux pass against a bind-mounted working tree produced one 5 s vitest timeout and a Chromium launch failure (`libnspr4.so` absent); re-run with the tree inside the container and Playwright's own `--with-deps` browser install, every gate passed and the timeout did not recur. (2) one neutral `test:contact:states` run hit a start-up race (`ECONNREFUSED` on the gate's own loopback port) and its clean re-run on the same tree passed **97/97**. Neither is a product change; both are the local harness, and the two-host CI below re-proves both gates on both hosts.

### Free GitHub CI — exact corrected SHAs, both hosts

| Candidate | Run | `head_sha` | ubuntu-24.04 | windows-2025 | Event |
| --- | --- | --- | --- | --- | --- |
| main | [52306936435](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/52306936435) | `f922b80461aac7b8fcb5cc17319d5a140ed9de00` | success, 36/36 steps (4m59s) | success, 36/36 steps (5m38s) | `workflow_dispatch` |
| neutral | [52308553187](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/52308553187) | `fe19d7179c04597bbf567fe5125943e42a2505e9` | success, 36/36 steps (2m52s) | success, 36/36 steps (3m35s) | `workflow_dispatch` |

Dispatched sequentially, main first. Neither push created a run on either ref (`gh run list --branch` shows only these dispatch runs), no pull request exists, and the workflow is read-only with no deployment job. Every one of the 36 pinned steps is green on both hosts for both candidates.

### Saved-preference matrix over real HTTP (the F1/F2/F5 proof)

`pnpm test:http` now asks every declared Site that offers a control for its own Home with one cookie at a time. On `main` that is all 10 Sites (8 with an omitted `barPosition`, 1 authored `top`, 1 authored `bottom`) and on `neutral` the one starter Site. Per Site, every one of these held:

- **fresh profile → `bar-top`** and `.uno-frame[data-bar="top"]` (F1's server-side truth; the attempt-1 default was `bar-bottom` on 9/10);
- saved `bar-top`, `bar-bottom` and `sidebar` each honoured on the next request (the last presenting the rail);
- **an unrecognised saved value → `bar-top`**;
- **legacy `uno-nav=bar` → the Site's own authored placement** (`bar-top` where it authored `top`, otherwise `bar-bottom`), which is F2's `sidebar`-authored case as well;
- saved `dark` / `light` applied and stated, `auto` and an unrecognised scheme stored with no `data-theme` override;
- all four preferences at once (`uno-nav=sidebar; uno-theme=dark; uno-rail=expanded; uno-layout=wide`) each still applied — the independence check.

The main HTTP gate now reports **947 checks** (was 808) and neutral **232** (was 203), all green on Windows, Linux and both CI hosts.

### Real-Chromium interaction proof (the F5 browser matrix)

On the production build, driven through the authored authority, main: fresh default Top and System; one primary landmark as the header's next sibling; expanded marks and labels; pointer collapse hiding only labels while links, order, `aria-current` and names persist; identity unmoved; **still collapsed after 1280→320 and 320→1280**, and **still collapsed and pinned** once scrolled past the sticky threshold; keyboard re-expansion; no horizontal overflow and an unobscured focused destination at 320/390/768/1280 and 400 px height; footer reachable; switching to **Menu Bar Bottom** = exactly one POST, fixed bar with a positive reserve and the footer still reachable, **persisted across a reload**; re-choosing the served value and Escape submit nothing; one keyboard change; **Sidebar** = the rail with no second focusable list, **persisted across a reload**, compact → expanded on its own control, and at 320 px its own disclosure with **no horizontal overflow** and a reachable panel; display choice one POST, Dark applied/stated and persisted across reload, a fixed choice overriding the OS, **Light fixed against a dark OS**, System storing no override and following **light → dark → light** in the same document, persisted across reload; context captions hidden with non-empty programmatic names and Language visible, one POST on change and none on re-choose or Escape; and with scripting off, an expanded bar, a working native toggle, and **both** choosers recording the same choice through their explicit submit control.

The narrow-band overflow described above is exactly what this matrix caught on Linux; after the stylesheet fix the same matrix is green on both hosts.

### Demo, directory and regional preservation

- **Authored names, all five locales:** `landscapes` = `Ashcombe Landscapes & Gardens` and `cleaning` = `Ashcombe Cleaning Co.` in `en-001`, `en-GB`, `en-US`, `en-AU`, `en-CA`; only `landscapes` opts in (`directoryUseDefaultSite: true`, `defaultSiteId: "ww"`), every other Facet `false`, and every Facet's labels are non-blank (the generic unit invariant).
- **Directory:** the introduction serves exactly the projected subset — one Landscapes entry at its proven Worldwide Home, Cleaning at its own, every unaffected entry unchanged — derived independently by the gate from the committed grouping declaration, with the full declared Home set still used for URL confinement.
- **Shared code carries no demonstration data:** `git grep -i ashcombe f922b804 -- src tests` → **0 hits**.
- **Regional preservation by identity:** `git diff --quiet d64e74e8..f922b804 -- deployment/efs deployment/content` → exit 0, so every regional Site's routes, canonicals, locales and authored content are byte-identical to the base. The `deployment/site.config.json` diff is confined to `context.facets` (the five-locale labels, the one opt-in and intervention D's three redundant `defaultSiteId` removals); no `navigation` block, mark, origin or `deployment/uno.config.json` changed. `deployment/site.config.json` is `32,451` bytes, LF only, under the `32,768` budget (O1).
- **Regional routes and locales, read from the committed manifest:** `landscapes/ww` `en-001`; `london` `en-GB`; `los-angeles` `en-US`; `new-york` `en-US`; `sydney` `en-AU`; `toronto` `en-CA` — each publishing the same 21 destinations (`/home`, `/about`, the four offering families, the four portfolio pages, `/service-area`, `/faqs`, `/contact`, `/connect`, `/testimonials`, `/legal` and its three documents). The HTTP gate fetches **every declared published Page of every Site** (9 Sites on main), asserts each Site's authored navigation links from its own Home, and follows every authored `routeTarget`/action as a real anchor — the six regional deep routes included.

### Performance (interleaved, same host, production build)

Three rounds per route on one host, Node 26.13.1, each server warm for 3 requests then 12 timed observations; medians in ms, raw arrays in the run's own `.temp` logs:

| Lineage | Route | Candidate round 1 | Base | Candidate round 2 | Verdict |
| --- | --- | --- | --- | --- | --- |
| main | `/en-001` | 567.4 | 734.0 | 570.4 | −22.7% / −22.3% vs base (no slowdown) |
| main | `/demo-1-london/en-gb` | 620.4 | 801.3 | 624.4 | −22.6% / −22.1% vs base |
| neutral | `/en-001` | 38.9 | 55.6 | 48.3 | −30.1% / −13.1% vs base |
| neutral | `/en-001/components` | 37.9 | 51.1 | 52.9 | −25.8% / +3.5% vs base (within noise) |

Cold first hits (one request per server, ms): main candidate 578.7 vs base 750.9 (`/en-001`) and 619.6 vs 795.2 (London); neutral candidate 38.9 vs 55.6. No route shows a reproducible slowdown, so nothing is held or waived. The structural guard is unchanged and proved: one discovery plan and one request-scoped navigation plan per render (`readSiteNavigationPlan`), with `tests/unit/uno-route-index-memo.test.ts` and the navigation memo's own cases green on both candidates.

### Exact-tree distribution evidence (F5)

Recomputed on each final committed tree, not on a release: main **1477 passed / 0 failed / 1 skipped**, digest `7cc49ad938398f3ba0ea4a8d9ab60e2f75e32f37c2e8b41c41e2529ca65d0287`; neutral **594 passed / 0 failed / 1 skipped**, digest `59419517ca4aee01dea60c6bc9812c2a65a913b2fed5250ebb61e399ece8287f`. The single skip is the platform's refusal to create a symbolic link on this host (`U06_CONFINE`), reported by the gate itself. The packager requires a real checkout, so this gate runs on the Windows checkout of each exact tree; both CI hosts re-run every workflow gate above.

## Deviations, blockers and not-run checks

- **Deviations:** none from the accepted order or the MCA authority. Owner intervention **D** remains as recorded in `ex-r1` (three redundant `defaultSiteId` removals plus the compact analytics fixture write), audited sound by REV and untouched here.
- **Blockers:** none.
- **Limitation reported rather than hidden — fixed/disabled Site refusals at runtime.** Every committed Site in both lineages authors `modeChooser: true` and `theme: "auto"` (10 on `main`, 1 on `neutral`), so no served Page exists whose Site refuses a preference write. The refusal is therefore proved where it is decidable without authoring a new Site (outside this order's path boundary): `unoResolveMenuLocation` returns the authored presentation for a chooser-disabled Site against every saved value (unit matrix), `unoCompositionChoiceOffered({navigationChooser:false})` is `false` — the exact predicate `src/app/uno-nav/[...target]/route.ts` refuses on — and `unoThemeChoiceOffered("light" | "dark" | null)` is `false` for the `uno-theme` route. A runtime refusal needs a fixed-Site declaration; authoring one is an Owner/EP decision, not an EX one.
- **Not run:** neutral integration, `main` integration, Railway/Vercel/DNS readback or write, live verification, rollback, AUD, closure/G11 retirement, release/tag — all outside EX authority. No production traffic, PII or generated load was used.

## Observations for the next authorised owner of the artefact

- `scripts/migrate-web1-demo.mjs` exists on **both** lineages (already present at `template/neutral` `06276ecc…`) and names the two demonstration businesses ten times. It is outside this order's path boundary and predates it, so it is reported, not changed. If neutral parity is meant to exclude demonstration data from shipped tooling as well as product code, EP/MCA should authorise that edit explicitly.
- `OPERATIONS.md` still describes the display chooser's fallbacks in the same paragraph as the menu chooser; a future documentation pass may separate them. No behaviour is affected.

## Workspace, documentation parity and hygiene

- Workspace `UNO-PERSISTENT` began clean on `seaop/communication@a20c3c6`; product work happened only on the two candidate branches, and this report plus one state increment are the only communication materialisation. No other Actor's checkout, S10 record, canonical report, plan or governance file was touched.
- **Scratch (G05):** this run's scratch lived in `.temp/ex-a2/` (gitignored): gate logs, the Linux archives and container logs, the two base trees with their installs/builds, the two performance logs and the diagnostic script. It is removed at exit. The inherited `.temp/C19-r27/`, `.temp/system-commandline-sentinel-files/` and the regenerable `.temp/uno-u03-browsers/` were observed and left untouched (not run-owned). Two system-temp paths were written by this run and are removed: `%TEMP%\gate.log` (one early PowerShell gate log) and the distribution gate's own `uno-u06-*` clean-room directory, which the gate deletes itself and which was verified absent after both runs.
- No credential, recipient, token or private path is disclosed in this report; the Owner return carries the exact private paths.

## Remaining work and next handoff

- **From / to:** EX → **independent REV candidate acceptance** (High-impact; acceptance and any integration authority remain REV/MCA/Owner decisions, never EX).
- **Repo / stream / assignment:** `https://github.com/provelopment/provelopment-foundation-uno` · `S11` · `OWNER-LIVE-03` r1 · attempt **2**.
- **Candidates (pushed, exact):** `wo/013-owner-live-03-main` `f922b80461aac7b8fcb5cc17319d5a140ed9de00` (tree `b8d715c9640c9affb08e8fe640052b83e32b5864`, base `d64e74e8…`); `wo/014-owner-live-03-neutral` `fe19d7179c04597bbf567fe5125943e42a2505e9` (tree `febf884ee7da3f0ff0a2ee1fcd5f4eebc14f2734`, base `06276ecc…`).
- **CI:** main [52306936435](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/52306936435) and neutral [52308553187](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/52308553187), both hosts green at the exact heads above, `workflow_dispatch` only, no PR, no push trigger.
- **Read:** `AGENTS.md`; `.seaop/roles/rev.md`; `.seaop/procedures/rev.md`; git-github, model-allocation, review-assurance and verification skills; `.docs/assignments/OWNER-LIVE-03.md`; `.docs/execution-plan.md` rev 34; `.docs/reports/OWNER-LIVE-03/rev-acceptance-r1/execution-report.md`; `S11.yaml` rr7; this report.
- **Action:** accept or direct rework on the exact corrected pair. On acceptance, **neutral integration first** under separate MCA/Owner authority, then the pre-`main` Owner/operator Railway readback and explicit authority for the automatic production deployment caused by the `main` push, then `main` integration, SHA-attributed live verification, independent AUD and MCA closure/G11 retirement.
- **Model route:** Owner selects the REV model.

## Owner progress report

- **What I did.** Resolved all five REV findings and folded all four observations into both lineages inside the existing MCA EX authority and Owner intervention D: Top is now the safe default for a chooser-enabled Site while every explicit and legacy value keeps its meaning; the menu chooser can no longer render two identical labels; the shared tests carry no demonstration data and now prove the directory opt-in fails closed; the HTTP gate proves the whole saved-preference matrix per Site and the Chromium proof covers the default, the resize/scroll-pinned disclosure, bottom clearance, both rail states, reload persistence for every choice, Light against a dark OS, the light→dark→light round trip, context dismissal and the no-script submissions. The new narrow-band check then caught a real 12 px overflow in the sidebar composition on Linux, which I fixed in the shared stylesheet.
- **The evidence.** Exact corrected candidates `f922b804…` (tree `b8d715c9…`) and `fe19d717…` (tree `febf884e…`), with `367/367` shared blobs byte-identical and `0` path differences; Windows and Linux local gates green on both trees (unit 2072/2072 each; HTTP+Chromium 947/0 and 232/0); exact-tree distribution 1477/0 and 594/0 with digests `7cc49ad9…` and `59419517…`; interleaved performance showing no slowdown; regional routes, canonicals, locales and content byte-identical to the base with the only declaration change confined to `context.facets`; and fresh sequential two-host CI green at both heads ([52306936435](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/52306936435), [52308553187](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/52308553187)).
- **What remains.** Independent REV acceptance of the corrected pair, then separate neutral integration authority and confirmation, the Owner/operator Railway posture and rollback readback plus explicit authority for the automatic production deployment on the `main` push, separate `main` integration, SHA-attributed live verification and your visual acceptance, then independent AUD and MCA closure/G11 retirement.
- **Spend, CI, deployment and authority effect.** Two free `workflow_dispatch` runs on the candidate refs (both green; no push-triggered run, no PR), zero spend, zero Railway/Vercel/DNS read or write, zero deployment, zero release, rollback or closure. Candidate acceptance and every downstream gate remain withheld.






