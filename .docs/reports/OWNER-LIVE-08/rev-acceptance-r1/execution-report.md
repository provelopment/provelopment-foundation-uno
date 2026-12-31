# Execution report — REV, OWNER-LIVE-08 r1 (independent candidate acceptance)

## Run identity

- **Actor / role:** REV (independent candidate acceptance; authorised documentation and state only — zero product, test, script, content, workflow, config or provider edits).
- **Assignment / revision / stream:** `OWNER-LIVE-08` r1; stream `S16`; milestone `NEXT`; REV review attempt `1`; `record_revision` `3` → `4`.
- **Risk class / route / delegation:** **High-impact**, `delegation: null`. Independent candidate acceptance only. Integration authority, production deployment, rollback, closure and release are **withheld** and cannot be granted by REV in this decision under any `D1`–`D4` grant.
- **Repository / workspace:** `https://github.com/provelopment/provelopment-foundation-uno`; serial `UNO-PERSISTENT`, single checkout on `seaop/communication@1fc608ffb1bd9e2a7a314b81709e3122ad8cc9a4` (local `HEAD` and `origin` identical, clean tree). No worktree, no sibling clone, no product checkout created.
- **Pinned inputs validated before any work:** `origin/seaop/communication` `1fc608ff…` (= local `HEAD`), `origin/main` `9e57ed67…`, `origin/template/neutral` `18c68307…`, `origin/wo/023-owner-live-08-main` `d726b8b3…`, `origin/wo/024-owner-live-08-neutral` `32432a65…`, `0` open pull requests.
- **Evidence read:** `AGENTS.md`; `.seaop/roles/rev.md`; `.seaop/procedures/rev.md`; `.seaop/skills/review-assurance/SKILL.md`; `.docs/assignments/OWNER-LIVE-08.md`; `.docs/state/streams/S16.yaml` rr3; `.docs/reports/OWNER-LIVE-08/{ep-r1,ex-r1,ex-r2}/execution-report.md`; both candidate trees; `.seaop/schemas/stream.schema.json`.
- **Model route:** Owner-selected REV session; no model switch, no spend. G08 compute class: **public / deployment**.

## Decision

**Candidate acceptance is REFUSED — `rework-required`.** Both candidates are topologically correct, scope-clean on the product surfaces, functionally sound on `AC1`–`AC4`, green on sequential two-host CI at the exact SHAs, and `367/367` / `60/60` parity-clean. **One stated acceptance criterion (`AC5`) is breached in a shared gate, and the EX report's compliance claim about it is factually wrong.** That is a gate-affecting finding against the written order, so it cannot be carried as a non-blocking observation and cannot be accepted or waived by REV.

This is a **corrective submission cycle, not a rejection of the corrections**. `AC1`, `AC2`, `AC3` and `AC4` are accepted as implemented; the rework is confined to how the shared `AC2` gate proves them, one line of a shared unit test, and one incorrect sentence in the evidence record.

**Corrective attempt budget:** `ex-r1` = attempt 1, `ex-r2` = attempt 2. The corrective submission authorised by this decision is **attempt 3 — the last permitted corrective attempt before escalation** under `AGENTS.md`. Attempt 3 must therefore be complete; a further refusal escalates rather than resets.

## Findings

### Blocking

**B1 — `AC5` breached: demonstration Facet/Site/Page identifiers and regional city names added to a shared gate.**

`AC5` requires *"Zero demo Facet/Site/Page identifiers, regional city names or demo emails/phones added to shared code or shared tests."* The `AC2` evidence row of the same order repeats it: *"AC2 (`main` only, verified over rendered HTTP/HTML — **zero hardcoded demo IDs in shared scripts**)"*.

`scripts/verify-u01-http.mjs` is a shared, byte-identical gate (`blob 1d12d9d87ca01dd4ba21b5c53f779cd9ff41e2c2` on both candidates). The new `checkRegionalCommercialCopy` hardcodes:

- `scripts/verify-u01-http.mjs:2246` — `facetId: "landscapes"`, `siteId: "london"`, `pageId: "commercial-grounds"`, plus the authored London title
- `scripts/verify-u01-http.mjs:2247` — `facetId: "landscapes"`, `siteId: "los-angeles"`, `pageId: "commercial-grounds"`, plus the authored Los Angeles title
- `scripts/verify-u01-http.mjs:2280` — `siteId: "london"`, `pageId: "portfolio"`
- `scripts/verify-u01-http.mjs:2281` — `siteId: "los-angeles"`, `pageId: "portfolio"`
- `scripts/verify-u01-http.mjs:2282` — `siteId: "new-york"`, `pageId: "portfolio"`
- `scripts/verify-u01-http.mjs:2305` — `pagePath("landscapes", "los-angeles", "commercial-grounds")`
- `scripts/verify-u01-http.mjs:2314` — `siteId: "ww"`, `pageId: "portfolio"`, expected `"shared retail courtyard"`
- `scripts/verify-u01-http.mjs:2315` — `siteId: "sydney"`, `pageId: "commercial-grounds"`, expected `"neighbourhood retail courtyard"`
- `scripts/verify-u01-http.mjs:2316` — `siteId: "toronto"`, `pageId: "commercial-grounds"`, expected `"neighbourhood retail courtyard"`

At the base `main@9e57ed67…` that same file contains **zero** occurrences of `landscapes`, `london`, `los-angeles`, `new-york`, `sydney` or `toronto` (`git grep -c` returns no match). All nine occurrences are new, so this is a discipline regression against the pattern the earlier streams established, not an inherited condition. `scripts/verify-u05-enabled-states.mjs` is clean in both base and candidate, so the `AC1`/`AC4` additions are compliant — the defect is confined to the `AC2` addition.

The behavioural consequence is mild: the script derives each route from `siteAddresses`/`manifest` and reports *not applicable* when a lineage declares no demonstration Sites, so `template/neutral` passes honestly and no demonstration data reaches the neutral product tree. The **criterion** consequence is not mild: a portable starter now ships a shared quality gate that names a demonstration world it does not contain, which is exactly the coupling `AC5` exists to prevent, and the order named it twice.

**B2 — the evidence record contains an unsupported compliance claim (`G07`).**

`.docs/reports/OWNER-LIVE-08/ex-r2/execution-report.md`, `AC5 / AC6` section, states:

> *"Zero demo Facet/Site/Page identifiers, city names or demo addresses were added to shared code or shared tests: every shared assertion derives its target from the committed declarations…"*

The committed blobs at `d726b8b3…` and `32432a65…` contradict that sentence (B1). `G07` requires evidence bound to the actual revision and forbids misleading evidence; `procedures/rev.md` forbids accepting *unsupported … claims*. The underlying work is sound — it is the claim that is wrong, and REV cannot accept a submission whose own compliance statement is false for the shipped bytes.

Attempt 3 must state what the shared gate actually contains. `ex-r1`/`ex-r2` are immutable evidence and are **not** to be edited.

**B3 — demonstration locale identifier added to a shared unit test.**

`tests/unit/uno-interaction-island.test.tsx:250` adds `page="/en-001"` to the new `UnoContactForm` render (shared file, `blob 94ac0a6519cb2f341c96cf6e72c9ba569e1de80f` on both candidates). `en-001` is the demonstration locale path key; the three pre-existing occurrences (`:185`, `:186`, `:221`) are synthetic `site-one` / `prefix-1` route fixtures. The new prop can use a synthetic path instead, so this is a one-line repair inside an already-authorised shared path.

### Non-blocking observations (recorded, no new work)

- **O1** `src/components/uno-focus-visibility.tsx:62–68` — `pointerInitiated` is cleared only by `pointerup`/`pointercancel`. A `pointerdown` whose release never reaches the document would latch suppression and swallow the next keyboard reveal (`UX-06`). Browsers deliver that release outside the window in practice, so this is a narrow residual, not a defect in the fix.
- **O2** `src/components/uno-focus-visibility.tsx:33–36` — exactly one `focusin` is suppressed after any window `blur` / `visibilitychange → hidden`. Assistive-technology programmatic focus arriving before any key or pointer event after a return would be suppressed once; the suppression is consumed by design, so a subsequent `Tab` still reveals (`WCAG 2.2 SC 2.4.11` edge only).
- **O3** `deployment/efs/content/landscapes-los-angeles-offerings.en-US.json:50` still reads `"An autumn courtyard…"`. Disclosed by EX, outside the `AC2` named surface and inside the read-only invariant set. The new spelling sweep reads only the `commercial-grounds` Page's `<main>`, so the residual is not gate-detected — an honest limitation of the gate, not a breach of scope.
- **O4** `deployment/efs/content/landscapes-ww-service-area.en-001.json` still names `Ashcombe town`, `Easton`, `Mellford Green`, `Lower Stoke` and `Barley End`. `landscapes/ww` is explicitly preserved by the order and self-describes as a fictional business, so this is the intended state.
- **O5** `deployment/efs/content/cleaning-ww-testimonials.en-001.json` still contains `Ashcombe high street`. `cleaning-*` is a read-only invariant and the string is present at the base, so nothing was introduced.



## What I verified independently

All of the following was read from Git objects and the GitHub API in this run; nothing was taken on trust from the EX reports.

| Check | `wo/023-owner-live-08-main` `d726b8b3…` | `wo/024-owner-live-08-neutral` `32432a65…` |
| --- | --- | --- |
| Single parent, no merge | `8c4e8a1d…` → base `9e57ed67…` | `05ab262d…` → base `18c68307…` |
| Tree | `179e3fda4782bb65535e0d35b1deac1d60796e98` | `ca8a3d6cf31ef493784dd664b97eea6111355ae6` |
| Tracked files | `614` | `441` |
| Cumulative diff vs base | `24 M` / `0 A` / `0 D` | `8 M` / `0 A` / `0 D` |
| `git diff --check` | exit `0` | exit `0` |
| CI (verified via `gh run view`) | run `52943813769`, `head d726b8b3…`, `conclusion=success`, `attempt=1`, `workflow_dispatch` | run `52945091375`, `head 32432a65…`, `conclusion=success`, `attempt=1`, `workflow_dispatch` |

- **Shared parity, independently enumerated:** `git diff --name-status` between the two candidate trees, excluding `deployment/**`, `.docs/**` and `public/**`, returns **0** entries; both trees hold exactly **367** files in that scope. `AC5`'s `367/367 byte-identical (0 diffs)` is satisfied.
- **Form A `.docs` parity:** `git diff --name-status` over `.docs/**` between the candidates returns **0** entries; both trees hold exactly **60** `.docs` files.
- **Neutral portability:** the neutral candidate's eight modified paths contain none under `deployment/**` or `public/**`; `deployment/site.config.json`, `package.json` and `pnpm-workspace.yaml` are blob-identical to its base.
- **Main read-only invariants:** `deployment/site.config.json`, `deployment/efs/manifest.json`, `deployment/uno.config.json`, `deployment/actions.config.json`, `deployment/uno.env.example`, `package.json` and `pnpm-workspace.yaml` are blob-identical to `main@9e57ed67…`. The byte-cap and `0 CR` claims are inherited from an unchanged blob, so REV did not re-measure them.
- **Lockfile patch (both lineages):** `pnpm-lock.yaml` is `blob 5e6553d19d3f6db9603628900ec0e0fb08d8e7bb` on both candidates; the diff is the three `js-yaml` entries `4.3.2` → `4.3.3` (`+4/-4`) with the `4.3.3` integrity hash, under `@eslint/eslintrc@3.3.7`'s `^4.3.2` range. Re-checked the advisory live in this run: `GHSA-2xrw-5p2q-h55j` / `CVE-2026-162278`, `severity: high`, published `2026-12-30T21:02:36Z`, `withdrawn_at: null`, vulnerable `>= 4.0.0, < 4.3.3`, first patched `4.3.3`. The patch is the correct minimum and needs no waiver. Because this input is external and time-varying, the guard must still be re-run at integration.
- **`AC2` content:** all 16 edited JSON files parse as valid JSON and carry **0** CR bytes. `git grep` for `Ashcombe high street` across `deployment/efs/content/landscapes-*` at the candidate returns **no match**, against four matches at the base. `neighbourhood` returns no match in the Los Angeles and New York `en-US` files. The remaining British variant in those files is `autumn` at `landscapes-los-angeles-offerings.en-US.json:50`, which is O3.
- **`AC2` copy quality:** titles, `<h1>`s and Page-selector labels agree between each portfolio summary card and its detail Page; London keeps `en-GB` (`high-street`, `shop-and-office`, `colour`, `autumn`, `organised`) with real London geographies (`Clerkenwell`, `Highgate`, `Surrey Hills`, `Camden`, `Islington`, `Hackney`, `Wandsworth`); Los Angeles is consistently `en-US` (`neighborhood`, `color`, `fall`, `organized`, `storefronts`, `drought-conscious`, `Southern California`); New York's single `neighbourhood` is corrected. Every page still self-describes as a fictional demonstration business, so no invented contract or completed real project is asserted. The London `s3-prose` edit removes the sentence that read as a live annual contract, which was the assigned defect.
- **`AC3` implementation:** the fix distinguishes arrival provenance (window `blur` / `visibilitychange → hidden` / pointer) from traversal, consumes the suppression on one event, clears it on `keydown` and pointer-down, and never consults `document.hasFocus()` on mount. Both guards precede `scrollIntoView`. The island keeps `0 useState`, `return null;`, the tooltip `Escape` dismissal, rail dismissal and `pointerover` tracking, and its listener set is added and removed symmetrically. The order's parenthetical `|Δ scrollY| ≤ 1 px` is proved as an observable bound by the browser gate rather than implemented as a scroll comparison — a stronger design that meets the same criterion.
- **`AC1` implementation:** `dealtWith` is a per-call local, set only for `202` with `accepted` or `accepted-not-sent`; the reset runs after the `try`/`catch` so no failure path can clear input; `setProblems({})` leaves the success sentence in `.uno-contact-status` and the existing `requestAnimationFrame` focus move intact; an empty resubmit is refused by `localProblems()` before `setOutcome({ kind: "sending" })`, so it issues no request. `AC1` is accepted.

## Railway production deployment determination (Owner question, read-only)

**Yes — fast-forwarding `main` to `d726b8b3…` will trigger an automatic Railway production deployment of service `d205f9a5-7c97-4c47-838e-50f14a613804`, gated by Wait for CI.**

Read-only evidence gathered in this run (no Railway change, no variable read, no deployment action):

- **Service source is the production branch.** Project `7eb19db7-106e-4566-baed-721902ec974f`, environment `production` `9bfb2722-15f4-4402-a67e-ad50083264a7`, service `provelopment-uno`: `source.repo = provelopment/provelopment-foundation-uno`, `source.branch = main`, `source.checkSuites = true`. `checkSuites: true` is the **Wait for CI** flag, not a deploy-suppression flag; per Railway's own documentation, *"services linked to a GitHub repository automatically deploy when new commits are pushed to the connected branch"*, and with Wait for CI enabled the deployment *"sits in a `WAITING` state until every GitHub Actions check suite on the commit has finished"*, a **failing workflow skips the deployment immediately**, and an unfinished suite after two hours skips it.
- **The push will produce a real check suite to wait on.** `.github/workflows/verify-u01.yml` triggers on `push: branches: [main, work/uno-assurance]` with `paths-ignore` covering `.docs/**`, `.seaop/**`, `AGENTS.md`, `README.md`, `deployment/efs/**`, `deployment/content/**`, `deployment/i18n/**`, `deployment/*.config.json` and `public/**`. This candidate also changes `src/**`, `tests/**`, `scripts/**` and `pnpm-lock.yaml`, none of which are ignored, and `paths-ignore` only skips a push that touches nothing else — so the two-host `36`-step suite will run and gate the deploy. (`verify-bootstrap.yml` is `workflow_dispatch` only.)
- **Observed history shows every `main` push deploying.** Ten prior deployments are on record, each `reason: deploy` against a `main` commit: `258f528c…` and `884a8fc7…` at `9e57ed6`, `9392d6f0…` at `5ca220a`, `e7e0115c…` at `8f97df0`, `3d14ae12…` at `7e14ecf`, `d3e8e194…` at `f922b80`, and earlier `c2b6d0c1` deployments. Those commits included `deployment/efs/content/**` and `deployment/*.config.json` changes, which is direct evidence that effective watch paths do **not** exclude the surfaces this candidate touches.
- **No config-as-code override exists in the repository.** The tree contains no `railway.json`, `railway.toml` or `railway.ts`; `deployment/uno.deploy.json` is a two-key application declaration (`version`, `canonical`), not Railway configuration. Dashboard settings therefore govern, and they are evidenced here by platform semantics plus observed behaviour rather than by reading a watch-path field.
- **Posture unchanged by this run.** No staged changes; latest deployment `258f528c-2415-44d4-a5ae-273f5c1d507f` `SUCCESS` at `2026-12-30T14:37:29Z` on `9e57ed6`; domains `https://provelopment-uno-production.up.railway.app`; tracing off; nine contact/host variable **names** present (`UNO_CANONICAL_ORIGIN`, `UNO_CONTACT_FORM_ENABLED`, `UNO_CONTACT_FORM_SITE`, `UNO_CONTACT_RECIPIENT`, `UNO_CONTACT_SENDER`, `UNO_CONTACT_SENDER_DOMAINS`, `UNO_CONTACT_TRANSPORT`, `UNO_HOSTED`, `UNO_TRUST_FORWARDED_HEADERS`), matching the offline inventory the order describes. Values were not read and nothing was modified.

**Limitation, stated plainly:** the per-service auto-deploy and watch-path fields are not exposed by the read-only surface available to this session. The determination is therefore **confirmed by documented platform behaviour plus the ten deployments on record, which cover every `main` commit the history returned — including commits that changed only `deployment/efs/content/**` and `deployment/*.config.json`** — and the residual uncertainty is only whether a watch-path exclusion exists that has never yet excluded a change of this shape. The integration decision should still treat the push as a production trigger and watch for a `WAITING` or `SKIPPED` deployment rather than assume one. **Vercel linkage is unverified** (access withheld); every prior publication to `seaop/communication` produced no observed effect, and this publication touches only `.docs/**` and follows the same practice.

## Frontend quality review (`frontend-quality` skill; Web Interface Guidelines fetched fresh)

Guidelines fetched this run from `https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md` and applied to the changed surfaces on the exact candidate blobs.

```text
## src/components/uno-interaction-island.tsx

src/components/uno-interaction-island.tsx:700 - pass (aria-hidden + inert + tabIndex=-1 on the trap; no focusable descendant exposed)
src/components/uno-interaction-island.tsx:701 - pass (label htmlFor bound to the control's id; caption from copy["contact.honeypot"])
src/components/uno-interaction-island.tsx:702 - pass (autoComplete="off" on a non-auth field)
src/components/uno-interaction-island.tsx:712 - pass (submit disabled only once the request starts, aria-busy during it)

## src/app/globals.css

src/app/globals.css:3821 - pass (position: relative supplies the containing block)
src/app/globals.css:3836 - pass (absolute, 1px, clipped, opacity 0, pointer-events none, user-select none; no transition, no outline-none, no animation)
```

No `transition: all`, no `outline: none`, no `autoFocus`, no icon-only button, no unlabelled control, no disabled-zoom directive and no gesture-only action is introduced by either candidate. The `AC1` success path keeps the `role="status"` announcement and the focus move, which is the accessible pattern for an asynchronous confirmation. **The changed UI surfaces pass.** Nothing here contributes to the refusal.


## Required corrective outcome (attempt 3)

**R1 — make the shared `AC2` gate demonstration-free (blocking; `AC5`, B1).** In `scripts/verify-u01-http.mjs`, `checkRegionalCommercialCopy` must contain **no** demonstration Facet, Site or Page identifier and **no** regional city name. Select every target from the committed declarations (`manifest` + `siteAddresses`) exactly as the base file already does elsewhere, and derive expectations from the served document or the authored declaration rather than from literals — for example: for each declared Site Page assert that `<title>`, `<h1>` and the matching `#uno-context-page` option agree with one another (which is what proves one authored string reaches all three), plus a locale-driven spelling sweep keyed on each Site's declared default locale (`en-US` content free of `neighbourhood`/`colour`/`organised`; `en-GB` content free of `neighborhood`/`color`/`organized`), and keep today's *not applicable* behaviour for a lineage that declares no Sites. `scripts/verify-u05-enabled-states.mjs` already demonstrates the compliant shape and needs no change.

**R2 — if R1 cannot still prove `AC2`.** Should EX conclude that a declaration-only gate cannot prove the specific authored strings the order names, **stop and return to EP** for a bounded order clarification (for example a main-only assertion file, which is a new path and needs EP authority), and EP routes the criterion change to MCA. Do not invent a wider reading of `AC5`, and do not widen the path boundary unilaterally. Either route is acceptable to REV; silently keeping the demo identifiers is not.

**R3 — repair the shared unit test (blocking; B3).** `tests/unit/uno-interaction-island.test.tsx:250` must use a synthetic `page` value consistent with the file's existing `prefix-1` / `site-one` fixtures instead of the demonstration locale key `en-001`.

**R4 — correct the evidence record (blocking; B2).** Attempt 3's report must describe the shared gate truthfully. `ex-r1` and `ex-r2` are immutable and must not be edited; the correction belongs in the new attempt's report.

**Scope of the rework:** `scripts/verify-u01-http.mjs` and `tests/unit/uno-interaction-island.test.tsx` only — both already inside the authorised shared path boundary. No product behaviour, content, CSS, workflow, dependency, `deployment/**` or `public/**` change is authorised or needed. `AC1`–`AC4` and the `js-yaml` patch stand as accepted and must not be reworked. Required re-verification after the edit: `pnpm test` and `pnpm test:http` on both lineages, then one fresh sequential free two-host `verify-u01.yml` `workflow_dispatch` on the new exact SHAs at `run_attempt: 1`, plus a recheck of `367/367` and `60/60` parity.

## Evidence classification

- **Observed in this run:** all live refs and `0` open PRs; both candidates' parents, trees, tracked counts, name-status diffs and `git diff --check`; `367/367` shared-scope and `60/60` `.docs` parity; per-path blob identity for the eight shared paths and the read-only invariants; JSON validity and `0 CR` across the 16 authored files; the fictional-place and British-spelling greps; CI run conclusions at the exact SHAs via `gh run view`; the live `GHSA-2xrw-5p2q-h55j` advisory record; the Railway service configuration, deployment history and variable *names*; and the Web Interface Guidelines fetch.
- **Reused, not re-run (unchanged objects, named pins):** EX's local gate suite on the same committed bytes (`unit 2151/2151`, `architecture 24/0`, `boundaries 182/537/0`, `extension 53/0`, `build`, `bundle:privacy`, `u07-function-inputs 23/0`, `contact 40/0`, `providers 113/0`, `docs 7/0`, `u05` wiring `3/0` and lifecycle `2/0`, `test:http 2014/0` and `312/0`, `test:contact:states 429/0` and `309/0`, exact-tree distribution digests `26eb04dc…` and `06e965c9…`) — corroborated rather than taken on trust, because all thirteen of those gates also ran fresh against the same SHAs on both hosts inside CI runs `52943813769` and `52945091375`. Also reused: the byte-cap and `0 CR` measurements of `deployment/site.config.json` and `deployment/efs/manifest.json`, whose blobs are unchanged from the base.
- **Not run by REV, deliberately:** REV did not rebuild, re-install or re-execute product gates — it holds no implementation authority and the CI runs it verified are the stronger evidence. REV did not read Railway variable values, did not open Vercel, did not dispatch CI and did not touch either candidate ref.

## Deviations and limitations

- **The refusal rests on a criterion breach, not on a functional defect.** Recorded explicitly so the record is not read as a rejection of the corrections: the product behaviour, the copy and the accessibility work all pass.
- **`AC2`'s gate does not cover `offline`/`webhook` on `template/neutral`** (declared *not applicable* there) and does not scan the `offerings` Page, which is why O3 survives undetected. Both are honest limitations of the gate, disclosed rather than hidden.
- **Railway watch-path and auto-deploy fields are not readable** through the surface available to this session; the determination is behavioural and documented, not field-level.
- **Vercel linkage is unverified**; publication practice is unchanged from the prior communication-branch publications.
- **Context7 was used** for the Railway auto-deploy / Wait-for-CI semantics, so this run has no reference gap to record, unlike the EP and EX sessions.
- **No `S10`–`S15` record, plan, project/architecture document, `.seaop/**` file or prior report was touched.** `execution-plan.md` was deliberately left at rev 39: the corrective path stays inside the existing step, so no replan is warranted and REV may not silently replan.


## Workspace, hygiene and publication

- Workspace started and ended on `seaop/communication@1fc608ffb1bd9e2a7a314b81709e3122ad8cc9a4` with a clean tree; no branch switch to a product ref, no worktree, no stash created or modified, no history rewrite, no force-push, no merge.
- **Scratch (G05):** all run scratch lived in repo-local `.temp/rev-live08/` (four diff extracts and one content extract) and was removed before return, verified absent. Pre-existing `.temp/` entries (`C19-r27/`, `system-commandline-sentinel-files/`, `uno-u03-browsers/`) were left untouched and none of their contents were read as inputs. Zero run-owned system-temp paths were created.
- **Publication gate checked before pushing:** pushes to `seaop/communication` fall outside `verify-u01.yml`'s `branches: [main, work/uno-assurance]` trigger and outside `verify-bootstrap.yml`'s `workflow_dispatch`-only trigger, and the Railway service tracks `main`, so this documentation publication arms no CI run and no deployment. Vercel effect unverified as recorded above.
- **Effect of this run:** zero spend, zero CI runs dispatched, zero Railway or Vercel changes, zero provider or variable changes, zero message transmission, zero product edits, zero integration. One documentation report and one state increment published.

## Remaining work and next handoff

- **From / to / action:** REV → **MCA**. MCA reviews this refusal and, if it concurs, issues written **corrective EX authority for attempt 3** pinning both candidates at their current SHAs, the same `UNO-PERSISTENT` workspace, R1–R4 above and the re-verification set; alternatively MCA routes R2 to EP for a bounded `AC5`/`AC2` clarification if it prefers that route.
- **Repo / stream / assignment:** `https://github.com/provelopment/provelopment-foundation-uno` · `S16` · `OWNER-LIVE-08` r1 · attempt 3.
- **Code refs (unchanged, verified on `origin`):** `wo/023-owner-live-08-main@d726b8b3e5f65c6ec96bf34b1c1238704ed4ee8e` (tree `179e3fda…`; CI `52943813769`) and `wo/024-owner-live-08-neutral@32432a65348808593785d51d0b8d0b9e446c966e` (tree `ca8a3d6c…`; CI `52945091375`). Expected targets untouched: `main@9e57ed67…`, `template/neutral@18c68307…`.
- **Gates:** candidate acceptance **refused**; integration authority **withheld** (High-impact requires separate MCA/Owner authority); deployment, rollback, closure and release **withheld**.
- **Handoff:** this report, at `.docs/reports/OWNER-LIVE-08/rev-acceptance-r1/execution-report.md`, together with `.docs/state/streams/S16.yaml` rr4.
- **Model route:** Owner selects the next actor's model (Ollama Cloud `deepseek-v4.1-flash` default per `model-allocation` unless the Owner chooses another).


## Owner progress report

- **What I did.** Independently reviewed both pinned candidates against `AC1`–`AC6`: re-validated every live ref, both commit topologies, both trees, all eight shared paths and all sixteen authored content files; confirmed `367/367` shared and `60/60` `.docs` parity, `0` neutral `deployment`/`public` edits, unchanged read-only invariants and the minimal `js-yaml` 4.3.2 → 4.3.3 lockfile patch against the live advisory; verified both two-host CI runs at the exact SHAs; fetched the current Web Interface Guidelines and reviewed the changed form and CSS against them; used Context7 plus read-only Railway reads to answer your deployment question; and published this decision with `S16` rr4.
- **The decision, and why.** **Acceptance refused — rework required, attempt 3.** The corrections themselves are good: the form now empties only after the server has taken the message and keeps every word on any failure; a returned tab no longer drags the page back; the trap is invisible, unreachable and absent from the accessibility tree while still refusing bots; and the London and Los Angeles copy is regionally sound with no fictional village left in any Small commercial grounds surface. But your own acceptance criterion `AC5` — *zero demo Facet/Site/Page identifiers, regional city names added to shared code or shared tests* — is breached in nine lines of the shared gate `scripts/verify-u01-http.mjs`, which now names `landscapes`, `london`, `los-angeles`, `new-york`, `ww`, `sydney`, `toronto` and their titles where the base named none of them. The EX report states the opposite, so the evidence record is wrong even though the work is right. I cannot accept a submission whose compliance claim is false for the bytes it ships, and I cannot quietly weaken a criterion you wrote.
- **Your deployment question, answered.** Yes — fast-forwarding `main` to the accepted SHA **will start a Railway production deployment** of `provelopment-uno`. The service tracks `main` with Wait for CI on, so the deployment waits for the GitHub check suites on that commit; your `verify-u01` workflow does run on `main` for this kind of change, so a green suite releases the deploy and a red one skips it, leaving production on `9e57ed6`. Every `main` commit in the deployment history has a deployment, including ones that only changed authored content, so watch paths are not filtering your surfaces. Two honest caveats: the per-service auto-deploy and watch-path fields are not readable from here, so this conclusion rests on documented platform behaviour plus that history, and Vercel linkage remains unverified.
- **What remains.** A written corrective EX order for attempt 3 that makes the shared `AC2` gate declaration-driven (or, if you and MCA prefer, a one-line EP clarification allowing a main-only assertion file), repairs the `en-001` prop in the shared unit test, and states the gate's contents truthfully — then `pnpm test` and `pnpm test:http` on both lineages and one fresh sequential two-host CI pair. No product code, content or dependency needs to change again. After that: acceptance, your separate integration and deployment authority, the two fast-forwards, live SHA-attributed verification and your visual acceptance. `S10`–`S15` remain untouched.
- **Spend, CI, deployment and authority effect.** **Zero spend**, **zero CI runs dispatched**, **zero Railway or Vercel changes or deployments**, **zero provider or environment-variable changes**, **zero message transmission**, **zero product edits**, and **zero integration, closure or release authority exercised or granted**.

- **`AC4` implementation:** `.uno-contact-form` gains `position: relative` and `.uno-contact-honeypot` is absolutely positioned, `1px × 1px`, clipped, `opacity: 0`, `pointer-events: none`, `user-select: none`, zero margin/padding/border; the markup carries boolean `inert` beside `aria-hidden="true"`, keeps `tabIndex={-1}`, `autoComplete="off"`, `name="website"` and its stable id, and takes its caption from `copy["contact.honeypot"]` (`"Website"` at `src/core/i18n/uno-dictionary.ts:442`). The posted body still carries `website`, so `400 contact:honeypot-filled` is unchanged. `AC4` is accepted.
