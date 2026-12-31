# Execution report — EX, OWNER-LIVE-08 r1

## Run identity

- **Actor / role:** EX (implementation, local verification and candidate publication; no acceptance, integration, deployment or closure).
- **Assignment / revision / stream:** `OWNER-LIVE-08` r1; stream `S16`; milestone `NEXT`; attempt `1`; `record_revision` `1` → `2`.
- **Risk class / route / delegation:** **High-impact**, `delegation: null`. The Owner dispatch relayed MCA's written implementation and sequential free candidate CI authority, pinning bases `main@9e57ed6703c570045d109bea3d71ae439ffecea6` and `template/neutral@18c683074aa1131d9c56e738e45a1a39d8c68697`, the unoccupied candidate refs `wo/023-owner-live-08-main` / `wo/024-owner-live-08-neutral`, serial `UNO-PERSISTENT`, AC1–AC6 and sequential free candidate CI — with no integration, Railway/Vercel/DNS action, provider or variable change, closure or release.
- **Repository / workspace:** `https://github.com/provelopment/provelopment-foundation-uno`; serial `UNO-PERSISTENT` (single checkout, branch switching only, no worktree, no sibling clone). The private root is rendered only in the Owner return.
- **Pinned inputs:** `AGENTS.md`; `.seaop/roles/ex.md`; `.seaop/procedures/ex.md`; `.seaop/skills/{git-github,model-allocation,frontend-quality}/SKILL.md`; `.docs/{project,architecture,plan,execution-plan}.md` (rev 39); `.docs/assignments/OWNER-LIVE-08.md`; `.docs/state/streams/S16.yaml` rr1; `.seaop/schemas/stream.schema.json`; `.seaop/manifest.json` (33 entries).
- **Model route:** Owner-selected EX session; no model switch, no provider change, no spend. G08 compute class: **public / deployment**.

## Outcome

**Both authorised candidates were authored, verified on Windows and published; the pair is complete and green on every local gate, but the sequential free two-host candidate CI could not reach green because a security gate audits a live dependency-advisory feed that changed after the base was measured. That is an external input no EX may fix. The stream is therefore recorded `blocked` and routed upward; acceptance was not requested.**

## What was done

### Dispatch and materialisation

1. **Dispatch validation before any write.** `origin/seaop/communication` = `493054bae55c2b0099f689a9daae8490e283dc52` (the pin), `origin/main` = `9e57ed67…`, `origin/template/neutral` = `18c68307…`, both candidate refs absent locally and remotely, `0` open pull requests, `0` tags, Node `26.13.1`, pnpm `11.6.0`, frozen-lockfile install clean.
2. **A superseded product snapshot was detected and avoided.** The workspace HEAD (`seaop/communication`) carries a stale product tree: only `src/components/uno-interaction-island.tsx` matched `main@9e57ed67`; the other six in-scope files differed (for example `scripts/verify-u01-http.mjs` was `46,740` B on the communication tree against `144,994` B at the pinned tip). Every candidate was therefore materialised **from the pinned product commits**, never from the communication working tree, as `AGENTS.md` requires.
3. **Parity precondition checked before editing.** All seven shared in-scope files are byte-identical across `main@9e57ed67` and `template/neutral@18c68307` (blob equality on each), so a single shared edit could serve both lineages.

### AC3 reproduced in a real browser **before** the fix

Own scratch harness in repo-local `.temp/` (Node built-ins plus the pinned repository-local Playwright Chromium), serving the project's own production build behind the project's own declared-authority proxy, at `1280×720`, with the authored smooth scrolling settled before each measurement.

- **Browser:** Chromium **159.0.8154.6** (pinned `playwright@1.65.1`, `chromium_headless_shell-1255`).
- **Precondition:** a real focusable control focused, then the document scrolled so that control left the viewport with `document.activeElement` unchanged.
- **Result on the unmodified baseline `main@9e57ed67`:** the browser-equivalent restoration sequence (`window` `blur` → `visibilitychange` → `window` `focus` → `focusin` with `relatedTarget: null` on the still-active off-screen control, which is exactly what Chromium delivers when a tab or window returns) moved the document from `scrollY 0` to `1294` — **a jump of +1294 px**. The probe recorded exactly one `focusin`, on that control, with `relatedTarget: null`. **Primary root cause confirmed as `UnoFocusVisibility`'s unconditional `focusin` correction.**
- **Honest limitation recorded:** the four purely browser-driven scenarios (another page brought to front and back; dispatched `window` `blur`/`focus`; clicking the page margin; CDP `Page.setWebLifecycleState` frozen→active) produced **no** `focusin` in headless Chromium, so they could not exhibit the jump and showed `delta 0`. Headless Chromium does not perform the tab activation itself, which is why the proof reconstructs the exact event sequence rather than trusting a headless tab switch.
- **No secondary trigger found:** the sole inline script (`UNO_CONTEXT_COMMIT_ON_CHANGE`) has a `change` listener only and makes no `focus()`/`scroll*()` call, and no other client boundary scrolls.

### AC1 — contact form reset on success, preservation on failure (shared)

`src/components/uno-interaction-island.tsx`: `submit()` now records whether the endpoint took the message (`202` with `accepted` **or** `accepted-not-sent`) and, only then, clears every controlled value, resets the trap and clears `problems`. The success sentence and the focus move to `.uno-contact-status` are untouched, so a second visitor at the same screen cannot resend the first visitor's words and an immediate resubmit meets ordinary local validation. Every refusal path and the transport-failure path were left exactly as they were — they keep the words.

### AC2 — geographically appropriate Small commercial grounds copy (`main` ONLY)

The Owner's binding clarification extended AC2 beyond the EP's five files to London and Los Angeles portfolio detail pages, portfolio summaries, About and Service Area, and required consistent regional titles, headings, Page-selector labels and related prose. The boundary was extended accordingly and **16 authored JSON files** now carry the correction:

| Region | Files |
| --- | --- |
| London (`en-GB`) | `landscapes-london-commercial-grounds`, `-portfolio`, `-about`, `-connect`, `-faqs`, `-service-area`, `-testimonials`, `-courtyard-revamp`, `-rectory-plot-design-build`, `-countryside-restoration` |
| Los Angeles (`en-US`) | `landscapes-los-angeles-commercial-grounds`, `-portfolio`, `-courtyard-revamp`, `-rectory-plot-design-build`, `-countryside-restoration` |
| New York (`en-US`) | `landscapes-new-york-portfolio` |

- Every **fictional place** is gone from London and Los Angeles: no `Ashcombe town`, `Ashcombe high street`, `Ashcombe and the surrounding villages`, `Mellford Green`, `the old rectory plot`, `Easton`, `Lower Stoke` or `Barley End`. Illustrative regional locations replace them (`Clerkenwell`, `Highgate`, `Surrey Hills`; `Silver Lake`, `Pasadena`, `Altadena`), and London's service area now reads `Camden, Islington, Hackney and Wandsworth`.
- Titles, headings and Page-selector labels agree between each portfolio summary card and its detail Page; the detail Page title still drives `<title>`, `<h1>` and the header selector, so one authorised string moves all three.
- Los Angeles copy is `en-US` throughout the Small commercial grounds surface (`neighborhood`, `color`, `fall`, `organized`, `storefronts`, `drought-conscious`, `Southern California`), with zero `high-street` / `shop-and-office` / `colour` / `autumn` / `organised` leakage.
- London keeps its own `en-GB` voice (`high-street`, `shop-and-office`, `colour`, `autumn`, `organised`), and its illustrative outcome no longer asserts a live annual contract.
- **The brand is preserved.** `Ashcombe Landscapes & Gardens` is the business name on every Site including `ww`, Sydney and Toronto, so it was deliberately **not** treated as a fictional place; only place references were corrected.
- **Deliberate non-change, recorded.** The shared demonstration photograph `deployment/content/assets/landscapes/project-countryside-restoration.png` genuinely shows a stone house, a church spire and a village of stone cottages across fields. Its alt text therefore still describes it truthfully on both lineages. Making the London/LA imagery regionally truthful needs new Owner-authorised assets in `public/**`/assets, which is outside this order's boundary; rewriting the alt text would have falsified it.
- `deployment/site.config.json`, `deployment/efs/manifest.json` (`97,006` B), `uno.config.json`, `actions.config.json`, `uno.env.example` and `deployment/i18n/**` are byte-identical to the base.

### AC4 — the trap leaves the flow, the tab order, the pointer and the accessibility tree (shared)

`src/app/globals.css`: `.uno-contact-form` gains `position: relative`, and a new `.uno-contact-honeypot` rule takes the trap out of flow and out of paint (`absolute`, `1px × 1px`, `clip` / `clip-path`, `opacity: 0`, `pointer-events: none`, `user-select: none`, no margin/padding/border), so it costs no flex row and cannot affect the document's width. `src/components/uno-interaction-island.tsx`: the wrapper gains a boolean `inert` beside `aria-hidden="true"`, keeps `tabIndex={-1}`, `autoComplete="off"`, `name="website"` and its stable id, and its caption now comes from `copy["contact.honeypot"]` instead of a hardcoded literal. The posted body still carries `website`, so the server's `400 contact:honeypot-filled` refusal is unchanged and still proven.

### AC5 / AC6 — parity, portability and preservation

- **367/367** shared files outside `deployment/**`, `.docs/**` and `public/**` are byte-identical across the two candidates (`0` diffs, both trees enumerated file by file).
- Tracked counts stay **614** (`main`) and **441** (`template/neutral`); **0** added or deleted files on either.
- **Zero** edits under `template/neutral`'s `deployment/**` or `public/**` (`0` paths).
- Zero demo Facet/Site/Page identifiers, city names or demo addresses were added to shared code or shared tests: every shared assertion derives its target from the committed declarations, and the gate reports `not applicable` on a lineage that declares no demonstration Sites.
- All edited JSON is UTF-8 LF (`0` CR) on the committed blobs.

## Changed paths and exact revisions

**`wo/023-owner-live-08-main` — `8c4e8a1defbe8881f28479cd72c64dc930349051`** (single parent `9e57ed6703c570045d109bea3d71ae439ffecea6`, tree `479aadb9f7e94ca64cd67567e9ebab9307c5e3f4`, 614 tracked, 23 `M` / 0 `A` / 0 `D`)

- Shared: `src/components/uno-interaction-island.tsx`, `src/components/uno-focus-visibility.tsx`, `src/app/globals.css`, `tests/unit/uno-interaction-island.test.tsx`, `tests/unit/uno-site-navigation.test.ts`, `scripts/verify-u05-enabled-states.mjs`, `scripts/verify-u01-http.mjs`.
- Main-only authored content: the 16 JSON files tabled under AC2.

**`wo/024-owner-live-08-neutral` — `05ab262d33ebe43c01682ef9694dc5275095dfb9`** (single parent `18c683074aa1131d9c56e738e45a1a39d8c68697`, tree `898a0a1ef8802adaf797673fd258bcc9ed568db7`, 441 tracked, 7 `M` / 0 `A` / 0 `D`)

- The same seven shared files, at byte-identical blobs to the main candidate.

Both refs were verified unoccupied immediately before pushing, published by normal local-Git push, and read back from `origin` at exactly those SHAs. **No push touched `main` or `template/neutral`, so no deployment trigger was armed.**

## Verification evidence

**Windows, both candidates (Node 26.13.1, pnpm 11.6.0, frozen lockfile, repo-local `.temp/` scratch).** Every check below was run fresh against the exact committed candidate.

| Gate | `main` `8c4e8a1` | `neutral` `05ab262` |
| --- | --- | --- |
| `pnpm lint` | clean | clean |
| `pnpm typecheck` | clean | clean |
| `pnpm test` | **2151 / 2151** | **2151 / 2151** |
| `pnpm test:architecture` | 24 pass, 0 fail | 24 pass, 0 fail |
| `pnpm test:boundaries` | 182 files, 537 edges, **0 violations** | identical |
| `pnpm test:extension` | 53 pass, 0 fail | 53 pass, 0 fail |
| `pnpm build` | success | success |
| `pnpm test:bundle:privacy` | PASS (no env name, credential, private address or operator destination in the client bundle) | PASS |
| `verify-u07-function-inputs.mjs` | 23 pass, 0 fail | 23 pass, 0 fail |
| `pnpm test:contact` | 40 pass, 0 fail | 40 pass, 0 fail |
| `pnpm test:providers` | 113 pass, 0 fail | 113 pass, 0 fail |
| `pnpm test:docs` | 7 pass, 0 fail | 7 pass, 0 fail |
| `u05-integration-wiring` | 3 pass, 0 fail | 3 pass, 0 fail |
| `u05-lifecycle-contract` | 2 pass, 0 fail | 2 pass, 0 fail |
| `pnpm test:http` | **2014 pass, 0 fail** | **312 pass, 0 fail** |
| `pnpm test:contact:states` | **429 pass, 0 fail** | **309 pass, 0 fail** |
| `pnpm test:distribution` | **1478 pass, 0 fail, 1 skipped**; digest `7a0b7971e8685e9f88ae7354a6a49e8dab388b1abfd044a8c693ef5238792941` | **595 pass, 0 fail, 1 skipped**; digest `4aa12bc487e2ead50fbeae91d48fa54d9d22901d2ea0790603385969942f1573` |

The single Windows skip in `test:distribution` is the platform symlink case, covered by the Linux leg in CI; it is recorded rather than counted as a pass.

**Focused AC evidence on `main` (`test:http`, 2014/0):** the London and Los Angeles commercial-grounds titles each reach `<title>`, `<h1>` and the `#uno-context-page` Page selector; both portfolio summaries name the same regional project as their detail Page and carry no inherited fictional place; the Los Angeles content region is free of British spelling; `ww`, Sydney and Toronto keep their own authored wording; the focus-return cases hold (`|Δ scrollY| ≤ 1` for a restored focus, and a deliberate move still brings the control inside the region the bands leave visible).

**Focused AC evidence on both candidates (`test:contact:states`):** every declared control is empty after an acceptance; the trap is armed again; the success sentence survives and keeps focus; an immediate empty resubmit is validated locally with zero `/api/contact` requests; a fresh message submits cleanly and clears again; the trap paints nothing, accepts no pointer, is out of flow, is clipped to one pixel, is `inert` + `aria-hidden`, sits outside the tab order in both directions, holds the served dictionary caption, occupies no flex row, adds no overflow, and is never resolved by `elementFromPoint`. The endpoint still refuses a populated trap as `400 contact:honeypot-filled`.

## Blocked checkpoint

- **Failed criterion:** sequential free two-host candidate CI green at `run_attempt: 1` on the exact candidate SHAs — the gate the order requires immediately before independent REV candidate acceptance.
- **Failing step:** `Dependency-advisory exception guard (unfiltered and production proof)` → `node scripts/verify-u04-security-exception.mjs`, in `workflow_dispatch` run **`52914146389`** against `wo/023-owner-live-08-main` at head `8c4e8a1`, attempt `1`, **identical on `ubuntu-24.04` and `windows-2025`**. The twelve steps before it succeeded (including that guard's own unit tests); every technical gate that would have exercised this work — lint, typecheck, unit tests, build, bundle privacy, function inputs, contact integrity, contact lifecycle, providers, docs, wiring, lifecycle contract and production HTTP — was **skipped**, because the security step precedes them.
- **Cause (external and time-varying):** the guard audits the **live** dependency-advisory registry. It now reports `1 high` — `GHSA-2xrw-5p2q-h55j`, `js-yaml`, `severity=high`, `devOnly=true`, `occurrences=1` — and refuses: *"no waiver exists, so this is blocking"*. The **production** audit remains clean (`strict production audit: exit 0 counts={"high":0,"critical":0}`), and it reports `registry repair available: false`.
- **Not attributable to this order, and reproducible without it:** `package.json` (`7ab2e6d3ff054d024f94026853e8a19b73e69a14`) and `pnpm-lock.yaml` (`83ddff98d9896a3b76d76ba8984825d7211764c0`) are **byte-identical to both bases** — this candidate changes no dependency at all. The same guard reproduces the same refusal **locally** on the candidate (`exit=1`, same advisory), and the base commit's own CI run `52769386057` passed only because it executed before this advisory was published. Any ref in this repository would now fail that step.
- **Why EX stopped instead of working around it:** fixing it needs either a dependency change (`package.json` / `pnpm-lock.yaml` are read-only invariants of this order) or a new security waiver in `scripts/verify-u04-security-exception.mjs` (outside the candidate path boundary, and a security-posture decision reserved to MCA/Owner). Neither is an EX choice, and weakening or skipping the gate is forbidden.
- **The neutral candidate's dispatch was deliberately withheld.** Green was unattainable for the pair while this step is red, the same guard audits a graph whose lockfile is identical on both lineages, and a second free run could not change the verdict. No CI budget was spent without the prospect of a decision.
- **Options for the deciding authority:** (a) authorise a bounded dependency-remediation order to move `js-yaml` to a non-advisory resolution and re-issue the candidate CI; (b) authorise a time-bounded, explicitly scoped waiver for `GHSA-2xrw-5p2q-h55j` on the dev-only graph with the production graph staying clean, published as its own governed decision; (c) hold `OWNER-LIVE-08` until the advisory is repaired upstream. In every case the candidates are unchanged and complete, and only the CI gate needs re-running.
- **Resume gate:** the applicable authority's written decision above, then a fresh `workflow_dispatch` of `verify-u01.yml` on `wo/023-owner-live-08-main` (then `wo/024-owner-live-08-neutral`) at the SHAs recorded here, green at `run_attempt: 1` on both hosts. Nothing else in this order needs to be redone.
- **Ruled out as causes:** lint, typecheck, unit, architecture, boundary, extension, build, bundle-privacy, function-input, contact-integrity, provider, docs and both browser gates all pass locally on both candidates; the failure is one security step reading an external feed.

## Deviations, limitations and observations

- **AC2 boundary extended by the Owner, not by inference.** The Owner's binding clarification named London and Los Angeles portfolio detail pages, portfolio summaries, About and Service Area; the consistent-prose requirement pulled in FAQs, Connect and Testimonials so that one Site could not contradict itself. Consequence: `main` carries **23** modified files against the EP's "12 `M` max" for this order. The extension is the Owner's, is recorded here with the exact additional paths, and touches no shared file beyond the seven already listed.
- **Shared photography left truthful.** Recorded above: the demonstration image really is an English village with a church spire, so its alt text was not falsified. Regionally truthful imagery would need new Owner-authorised assets outside this boundary.
- **Non-blocking observation, deliberately not edited:** `deployment/efs/content/landscapes-los-angeles-offerings.en-US.json` still contains `autumn`. It is not a Small commercial grounds or named-surface file and the order lists all other `deployment/efs/content/**` files as read-only, so it was reported rather than changed.
- **Non-blocking observation, carried:** the shared `test:http` AC2 and AC3 checks report `not applicable` on `template/neutral` — its portable starter declares no demonstration Sites and serves no off-screen content control to restore focus to. AC1 and AC4 are nevertheless fully proven there (`test:contact:states` 309/0), and the focus island itself is byte-identical to the main candidate, whose browser proof passes.
- **Context7:** the Context7 MCP endpoints were not required for this work; the React 19 `inert` attribute, `focusin` / `visibilitychange` semantics, positioned-clip hiding and WCAG 2.2 SC 2.4.11 / 3.3.1 / 3.3.2 / 4.1.3 were applied against the installed versions (`next@16.4.6`, `react@19.2.9`, `playwright@1.65.1`) and verified by rendered behaviour, not by source inspection alone.

## Local state and hygiene

- Workspace returned to `seaop/communication` at `493054bae55c2b0099f689a9daae8490e283dc52`; working tree clean; no stash created; no published commit rewritten; no force-push, merge, worktree or destructive Git operation.
- **Scratch containment (G05):** all scratch lived in repo-local `.temp/uno-live08/` (place audit, AC2 transformer, AC3 reproduction harness, commit messages, distribution logs). Run-owned scratch was removed before return; pre-existing `.temp/` entries (`C19-r27/`, `system-commandline-sentinel-files/`, `uno-u03-browsers/`) were left untouched and none of their contents were used as inputs. No system-temp files were created by this run.
- `git switch` was used serially for materialisation; the communication tree was never mixed into a product tree, and no product file was taken from it.
- **No cost, deployment or provider effect:** zero Railway/Vercel/DNS access, zero variable or provider changes, zero actual message transmission (the enabled-state proofs run entirely on loopback with synthetic `.invalid` addresses), and one free `workflow_dispatch` run consumed of the two authorised.

## Remaining work and next handoff

- **From / to:** EX → **EP** (remediation decomposition), with the security decision reserved to **MCA/Owner**.
- **Reason:** a required CI gate fails on an external advisory feed; only EP can re-plan the bounded dependency work and only MCA/Owner can authorise a waiver or dependency change.
- **Repo / stream / assignment:** `https://github.com/provelopment/provelopment-foundation-uno` · `S16` · `OWNER-LIVE-08` r1 · attempt `1`.
- **Candidates (unchanged and complete):** `wo/023-owner-live-08-main@8c4e8a1defbe8881f28479cd72c64dc930349051` and `wo/024-owner-live-08-neutral@05ab262d33ebe43c01682ef9694dc5275095dfb9`, both verified present on `origin`.
- **Gates granted / withheld:** implementation, local verification and candidate publication performed. Candidate acceptance, integration, deployment, rollback, closure and release remain **withheld** — no acceptance was requested.
- **State:** `.docs/state/streams/S16.yaml` `record_revision` `2`, `gate: candidate-verification`, `status: blocked`, `actor: EP`.

## Owner progress report

- **What I did.** Validated the dispatch against `493054b`, avoided a stale product snapshot by materialising both candidates from the pinned tips, reproduced AC3 in real Chromium (**+1294 px** jump on the baseline, root cause confirmed) before changing anything, then implemented and verified all four corrections: the contact form now empties only after the server has taken the message and keeps every word on any failure; the anti-spam trap is invisible, unfocusable, unclickable and absent from the accessibility tree while still refusing bots; a returned tab no longer drags the page back to wherever the reader had left their focus while a deliberate `Tab` still reveals; and the London and Los Angeles Small commercial grounds copy — titles, headings, Page-selector labels and related prose across 16 authored files — is now geographically sane with no fictional village anywhere.
- **The evidence.** Every local gate green on both candidates (unit **2151/2151**, HTTP **2014/0** and **312/0**, contact states **429/0** and **309/0**, extension 53/0, providers 113/0, contact 40/0, exact-tree distribution **1478/0** and **595/0** with recorded digests), **367/367** shared blobs byte-identical, `0` neutral `deployment`/`public` edits, and both refs read back from `origin` at the exact SHAs.
- **What went wrong, honestly.** The main candidate's two-host CI run `52914146389` failed — but not on my work. A **new high-severity advisory (`GHSA-2xrw-5p2q-h55j`, `js-yaml`, dev-only)** appeared in the live feed after the base was measured, and the repository's security guard correctly refuses any high unfiltered advisory with no waiver. That step runs before every technical gate, so all of my own checks were skipped rather than failed. `package.json` and `pnpm-lock.yaml` are byte-identical to the base, the production graph is clean, and the refusal reproduces locally — no ref in this repository would pass that step today.
- **What remains, and what I need.** A decision only a higher actor can make: authorise a small dependency patch for `js-yaml`, or a scoped time-bounded waiver with the production graph staying clean — then re-run the two candidate dispatches at the SHAs recorded here. Everything else is finished; the candidates do not need to be rebuilt.
- **Spend, CI, deployment and authority effect.** **Zero spend**, **zero Railway/Vercel/DNS access or deployment**, **zero provider or environment-variable changes**, **zero message transmission**, and **one** free `workflow_dispatch` run consumed (the neutral candidate's was withheld because green was unattainable without the decision above). No integration, closure or release was performed or requested.






