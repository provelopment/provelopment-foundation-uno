# Execution report — EX Owner intervention `OWNER-LIVE-02` (header selector interaction)

## Run identity

- **Actor / role:** EX. **Workspace:** `UNO-PERSISTENT` (this checkout). **Repository:** `provelopment/provelopment-foundation-uno`.
- **Authority:** the Owner dispatch of 2026-12-28, “OWNER-LIVE-02 — Header selector interaction correction”, which records the confirmed root cause (a dropdown choice does nothing until an adjacent button is pressed) and mandates a changed value executing its action immediately, removal of the redundant adjacent buttons, the same behaviour for every applicable header selector, no action when a list is opened or dismissed unchanged, the smallest generic accessible mechanism, preserved server-side validation and boundaries, no demo-specific behaviour, neutral parity, real-browser mouse and keyboard proof, Windows and Linux local proof, integration into `main` and green GitHub CI.
- **This is an Owner-authorised bounded governance intervention, not a project step.** It creates no stream, mutates no step record and grants nothing to `UNO-HOST-01C`, whose `S10` state (`record_revision` 6, submitted for review) is untouched. No `UNO-HOST-01C` ref was read as authority.
- **Report slot:** this distinct allocated slot. The canonical `.docs/execution-report.md` still carries EX's `UNO-HOST-01C` r2 `C0` submission, which REV has not yet reviewed, so it is left exactly as found.
- **Attempt:** 1 (initial) on this objective. **Stream:** none created.
- **Base / candidate / target (main):** `main` = `origin/main` = `ee09bca23f384ffa771f6b8be142823f57bd046d`; candidate `wo/011-header-selector-commit-on-change` = **`d64e74e817cae1d39dfb37ec70829fa19bbe380c`** (single parent `ee09bca`, 614 tracked, 4 paths — 3 modified, 1 added); target `main`, integrated by normal fast-forward to `d64e74e`.
- **Base / candidate / target (neutral):** `origin/template/neutral` = `6698e3bf1d30ade9af0f17f9d45b3e1f1cd3218b`; candidate `wo/012-neutral-header-commit-on-change` = **`06276eccf9fb3a1557fa32bb22d0115389ebe60e`** (single parent `6698e3bf`, 439 tracked, same 4 paths); target `origin/template/neutral`, integrated by normal fast-forward to `06276ec`.
- **G08 class:** public / deployment (the live Railway service). No new service, secret, variable or domain; the only deployment effect is the `main` push the dispatch ordered.
- **Model:** this client session only; no provider switch, no fallback.

## Outcome

**Outcome: corrected, verified in a real browser, integrated on both lineages, and green on GitHub CI for the exact candidate.**

A changed dropdown value now submits its own form immediately, from a pointer or from the keyboard. No submit control is rendered beside a dropdown in a scripted browser; a client without scripting still gets the one explicit control, inside `<noscript>`. Opening and dismissing a list, or re-choosing the option already served, submits nothing. Nothing on the server side changed: the same `POST /uno-context`, the same publication gate, the same refusal for an unpublished address, no new cookie and no new route.
### The mechanism, and why it is the smallest one

A `<select>` has no per-option destination a browser can follow; the chosen option is a form field and the form has one fixed action. The platform offers no declarative way to submit a form when a field changes, so a script is unavoidable — and the smallest one is a single delegated `change` listener, installed once per document, that acts only on a `<select data-uno-commit-on-change>` whose value differs from the value the server rendered for it (`data-uno-committed-value`). It calls `form.requestSubmit()`, so the platform's own submission algorithm runs exactly as the button's would; `form.submit()` is the fallback for a browser that predates it.

- **Not a client component and not a hydration boundary.** The script is one inline `<script>` in the server-rendered row. It holds no state, reads no cookie, stores nothing, starts no request of its own and never rewrites the chosen value. The shell is still server-rendered HTML, and no React client island was added to the header or the shell.
- **Generic, not demo-specific.** The contract is a data attribute on the control plus one document-level listener, so every dropdown the planner produces — Facet, Site, Page, Language or any future selector — behaves alike, and a row of stated values carries no script at all. Nothing in the change names a demo Site, Page, Facet or locale.
- **Accessible in both directions.** The label still names the control; the native select keeps the platform's keyboard, option-list and touch behaviour; the `<noscript>` control keeps the 44 px target and the visible focus ring for a client that cannot commit on change.
- **Unchanged boundaries.** `/uno-context` still resolves the submitted path through `planUnoServingPage` and answers `303` only to a Page this authority publishes; the refusal document, the `no-store`/`noindex` headers, the `GET → 405` refusal and the “writes no cookie” property are untouched, and the browser run below re-proves the round trip end to end.

### Theme and the other presentation preferences

`Theme`, reading width and navigation composition were never dropdowns: each is already a row of one-click submit controls, so one click already performs the action and there is no adjacent button to remove. They were therefore verified rather than changed — one click on each applied and recorded its preference (evidence below). `Language` appears twice: as the context selector (a dropdown wherever a Site declares more than one locale, stated text where it declares one) and as its own control row. Both are covered by the same contract; on this installation every Site declares one locale, so the context Language selector renders as stated text and the mechanism never appears for it. The unit suite renders a Language dropdown explicitly to prove the contract applies wherever one exists.

## Changed paths and exact revisions

| Lineage | Candidate commit | Parent | Paths | Tracked |
| --- | --- | --- | --- | --- |
| `main` (`wo/011-header-selector-commit-on-change`) | **`d64e74e817cae1d39dfb37ec70829fa19bbe380c`** | `ee09bca23f384ffa771f6b8be142823f57bd046d` | 3 `M`, 1 added | **614** |
| neutral (`wo/012-neutral-header-commit-on-change`) | **`06276eccf9fb3a1557fa32bb22d0115389ebe60e`** | `6698e3bf1d30ade9af0f17f9d45b3e1f1cd3218b` | 3 `M`, 1 added | **439** |

`git diff --name-status` against each base is exactly (no deletions, no fourth path):

```
MOPERATIONS.md
Msrc/app/globals.css
Msrc/components/uno-site-shell.tsx
Atests/unit/uno-context-commit-on-change.test.tsx
```**Byte identity across the two candidates** (parity measured, not asserted):

| Path | Blob on both lineages |
| --- | --- |
| `src/components/uno-site-shell.tsx` | `712e2ee6b55d403518363515743c2948446c9f07` |
| `src/app/globals.css` | `59fd57ec4c3415fab5e050f17055c1406831138d` |
| `OPERATIONS.md` | `222ecce903a0d63a1a4cd14852dd9c501195480d` |
| `tests/unit/uno-context-commit-on-change.test.tsx` | `fbc05b1c0be07a1f23209208e82ec808e13b7523` |

### What each path does

- **`src/components/uno-site-shell.tsx`** — one exported script constant and four changes inside `UnoSiteContext`: the `<select>` gains `data-uno-commit-on-change` and `data-uno-committed-value`; the former submit button moves inside `<noscript>`; the script is emitted once, and only when at least one visible selector is a dropdown. The route, the planner, the labels, the option values and the visibility rules are untouched.
- **`src/app/globals.css`** — comments corrected to describe the fallback instead of the removed button. No rule was added: the user agent's own `noscript { display: none }` is what keeps the fallback out of a scripted document, and a rule here (the first attempt used `display: contents`) overrode it and exposed the raw fallback markup as visible text. The browser run caught that, not the unit suite; it is recorded under *Deviations* and the final tree carries no such rule.
- **`OPERATIONS.md`** — the “How a choice is made” paragraph now describes the commit-on-change behaviour, the changed-value guard and the `<noscript>` fallback instead of “one explicit submit control”. No other operator statement changed.
- **`tests/unit/uno-context-commit-on-change.test.tsx`** — six hermetic tests: the rendered contract and baseline; no submit control outside the fallback; exactly one script and only where a dropdown exists; a Language dropdown carrying the same contract; the shipped listener submitting a changed value, ignoring an unchanged one and ignoring a control that did not opt in; and one listener per document even when the script text appears twice.

## Acceptance criteria and verification evidence

### 1–4. Real browser, real server, real choices (Chromium 1255, production build, Windows 11)

The built output of the exact candidate was served on loopback under its declared authority (`uno-starter.example` resolved to loopback in Chromium, so the browser sends the authority the deployment sends — an authority carrying a different port matches no binding by design). **27/27 checks passed**; each asserts the destination the browser actually landed on, and the request log proves the number of `POST /uno-context` submissions.

| Owner requirement | Browser check | Observed |
| --- | --- | --- |
| a changed value executes its action immediately | pointer selection on **Facet** | `/project/en-001` (option *Uno Project*), rendered `h1` *Foundation Uno*, **exactly one** `POST /uno-context` |
| ″ | pointer selection on **Site** | `/germany/en-001` (option *Germany*), rendered `h1` *Germany: two languages, two locations.*, one POST |
| ″ | pointer selection on **Page** | `/en-001/about` (option *About this starter*), rendered `h1` *About this starter*, one POST |
| ″ | **keyboard** selection (focus + `ArrowDown`, no `Enter`) | `/en-001/about`, committed with no further key |
| redundant adjacent buttons removed | DOM and locator query in the scripted browser | `form.uno-context__form button` count **0**; `.uno-context__go` count **0** |
| ″ | served HTML, per context form | 3 forms of 3 dropdowns, each with **no** `type="submit"` and no `uno-context__go` outside `<noscript>` |
| opening/dismissing executes nothing | open the list, `Escape`, click away, wait 1.5 s | URL unchanged, **0** POSTs |
| re-choosing the served option executes nothing | `selectOption` with the value already served | URL unchanged, **0** POSTs |
| a `change` event carrying no changed value executes nothing | synthetic `change` dispatched on the served value | URL unchanged, **0** POSTs |
| Theme and other presentation preferences | one click on the scheme control | `data-theme="light"`, cookie `uno-theme=light` |
| ″ | one click on the reading-width control | `data-layout="wide"`, cookie `uno-layout=wide` |
| ″ | one click on the navigation-composition control | `data-nav="bar"`, cookie `uno-nav=bar` |
| the row still works without scripting | Chromium context with `javaScriptEnabled: false` | 3 fallback controls for 3 dropdowns; a selection **alone** committed nothing; **one click** on the fallback committed `/en-001/about` |
| the contract is on every dropdown | the scripted page | facet (4 options), site (2), page (3) all carry `data-uno-commit-on-change` and `data-uno-committed-value` equal to the served value |
Screenshots from that run were produced in the run-owned scratch and inspected: one shows Facet, Site and Page dropdowns with **no** button beside them, the other shows the same row in a scripting-disabled browser **with** the one explicit control per dropdown. Scratch is not retained (G05), so the observed values are recorded in the table above.

**One defect was found and fixed by this browser run.** The first implementation styled the fallback wrapper with `.uno-context__control noscript { display: contents }` so the button would be a flex item in the no-script case. That rule overrode the user agent's own `noscript { display: none }` and made the raw fallback markup visible as text in a scripted browser — invisible to `renderToStaticMarkup`, visible in a screenshot. The rule was removed (the user agent already provides the correct behaviour in both cases), the build was repeated, and the browser run above is the re-verified final tree: the scripted header carries no stray text and no button, and the no-script header still shows the working control.

### 5. Local gate set — Windows 11, Node 26.13.1, pnpm 11.6.0

| Gate | Result at `d64e74e` |
| --- | --- |
| `pnpm test` | **88 files, 2058 tests passed** |
| `pnpm typecheck` | 0 |
| `pnpm lint` | 0 |
| `pnpm test:docs` | 0 (7/7) |
| `pnpm test:architecture` | 0 (24/24) |
| `pnpm test:boundaries` | 182 files, 530 edges, **0 violations** |
| `pnpm test:extension` | 53/53 |
| `pnpm test:contact` | 40/40 |
| `pnpm test:contact:states` | 97/97 |
| `pnpm test:providers` | 113/113 |
| `pnpm test:bootstrap` | OK (19 required files, 8 governance directories) |
| `pnpm build` | 0 |
| `pnpm test:bundle:privacy` | 0 |
| `pnpm test:http` | **764 passed, 0 failed** |
| `pnpm test:distribution` | **1477 passed, 0 failed, 1 skipped**, digest `bd047163ec6865940abdde9a43c1ca2948c12c4ebab688ecd3116523f5191a1e` |

The single skip is the platform limitation the gate already records: Windows refused to create the symlink fixture (`U06_CONFINE`), which the `ubuntu-24.04` CI job exercises.

### 6. Local gate set — Linux (`node:26-bookworm`, the candidate tree cloned at `d64e74e`)

`pnpm install --frozen-lockfile`, `typecheck`, `lint`, `test:docs`, `test:architecture`, `test:boundaries`, the unit suite (**88 files, 2058 tests passed**), `build`, `test:http` (**764 passed, 0 failed**) and `test:bundle:privacy` — all green in one clean run each. The unit suite ran with `--testTimeout=120000` because a Docker-Desktop bind mount of a Windows directory is slow enough to trip vitest's 5 s default; that is an I/O characteristic of the mount, and no test failed at any point.

### 7. Fresh two-host GitHub CI, on the exact candidate and on the integrated commit

| Ref / SHA | Run | Trigger | ubuntu-24.04 | windows-2025 | Attempt |
| --- | --- | --- | --- | --- | --- |
| `wo/011-header-selector-commit-on-change` `d64e74e` | **`52216057581`** | `workflow_dispatch` | success 03:20:04→03:25:28Z (324 s) | success 03:20:03→03:26:00Z (357 s) | 1 |
| `main` `d64e74e` (push) | **`52217330942`** | `push` | success 03:30:24→03:34:54Z (270 s) | success 03:30:23→03:36:29Z (366 s) | 1 |

No workflow file, job, matrix, timeout or permission was changed.

### 8. Integration readback

`git push origin main` moved `origin/main` `ee09bca..d64e74e` by fast-forward (normal push, no force, no merge commit, no pull request); `git push origin HEAD:refs/heads/template/neutral` moved `origin/template/neutral` `6698e3bf..06276ec` on the candidate `06276ec`. Both were verified by fetching and re-reading the remote-tracking refs afterwards; the local `main` branch holds `d64e74e` and the local neutral candidate holds `06276ec`.

### 9. Neutral-starter parity

The four changed blobs are byte-identical on both lineages. The neutral starter authors no context inventory, so its header renders no selector row at all: the correction is inert there. Its own gate set ran on the neutral candidate before integration — unit **87 files, 2054 tests passed**, `typecheck`, `lint`, `test:docs`, `test:architecture`, `test:boundaries` (181 files, 527 edges, 0 violations), `test:bootstrap`, `build`, `test:bundle:privacy`, `test:http` (**162 passed, 0 failed**) — all green. A browser pass against the neutral build confirmed the header has no dropdown, and therefore no button, no script and no behaviour to change.
## Deviations, blockers and not-run checks

- **Live confirmation is not run, and it is the one outstanding step.** EX has no Railway access in this session (the Railway integration reports *not connected* and no provider credential exists), and G03 forbids EX remote provider writes, so the redeploy cannot be triggered or observed from here. The `main` push is the deployment trigger the dispatch ordered; the corrected build is on `origin/main` at `d64e74e` and CI is green on both hosts. What remains is the Owner's dashboard action if the push did not queue a build, and then a five-minute live check: load the ten published addresses, and change one Facet, one Site and one Page in a browser and watch each destination render with no button pressed.
- **No neutral CI run.** The workflow triggers on `main`/`work/uno-assurance` pushes and on `workflow_dispatch`; one dispatch was used for the main candidate (`52216057581`) and none for neutral, because the four changed blobs are byte-identical and the neutral starter renders no selector row. Neutral evidence is its local gate set plus blob identity, stated as such rather than implied to be CI.
- **One measurement artefact, disclosed.** An early attempt ran several specialist gates concurrently in the one checkout; the extension gate mutates authored fixtures for its own duration, so the concurrent unit run reported 62 spurious failures. Every gate in this report was then re-run **sequentially** on the committed tree, and the tables above are that clean sequence. No product or test change was made in response to it.
- **Architecture wording (MCA-owned, observation only).** `.docs/architecture.md` states that the shell remains pure server-rendered HTML/CSS with no client-side hydration boundary. That remains true — this change adds one inline script and no client component — but the document does not mention the script, and reconciling that sentence is MCA's edit, not EX's. It affects no gate.
- **Distribution digest is informational.** `bd04716…` is this run's own packaging of `d64e74e`; it is not a release identity and no release was cut.
- **Not run:** any Railway, Vercel, DNS or TLS action; any staging rehearsal; any `AUD` pass (none assigned); any release, closure or retirement; any change to `.docs/plan.md`, `.docs/execution-plan.md`, `deployment/**`, `public/**`, workflows, dependencies or the lockfile.

## Workspace, documentation parity and hygiene

- **Local state at publication:** `seaop/communication` holds this report; `main` = `origin/main` = `d64e74e`; `wo/011-header-selector-commit-on-change` = `d64e74e`; `wo/012-neutral-header-commit-on-change` = `origin/template/neutral` = `06276ec`. Working tree clean; no untracked product file.
- **Scratch (G05):** all of this run lived in `.temp/owner-live-02/` — the browser and diagnostic scripts, the Linux clone, the distribution and Linux logs and the screenshots — with child `TEMP`/`TMP` redirected there for every subprocess. One Docker container (`uno-live02-linux`, `node:26-bookworm`) was created for the Linux proof and exited; it is removed with the clone and the rest of the directory before return, and no run-owned process or system-temp path remains.
- **Inherited scratch left untouched.** `.temp/C19-r27/` (two full clones with their own `node_modules`, from a closed earlier cycle) is not this run's property. It was inventoried, not deleted: provenance is plausible but unconfirmed, and G05 forbids sweeping another stream's material. **Owner or EP may confirm it is disposable.**
- **Not touched:** `.docs/plan.md`, `.docs/execution-plan.md`, `.docs/architecture.md`, `.docs/state/streams/S10.yaml`, the canonical `.docs/execution-report.md`, `.seaop/**`, `AGENTS.md`, `deployment/**`, `public/**`, `.github/workflows/**`, `package.json`, the lockfile, and every `UNO-HOST-01C` ref and record.

## Remaining work and next handoff

1. **Owner:** confirm the Railway service built `main` `d64e74e` (dashboard → service → Deploy if the push did not queue one), then run the live check: ten published addresses `200`; one Facet, one Site and one Page changed in a browser with each destination rendering and no button pressed; `/sitemap.xml` and `/robots.txt` unchanged. Expected destinations are exactly the option values the page publishes.
2. **Owner decision (optional, separate order):** whether `Theme`, reading width and navigation composition should also become dropdowns. They are one-click controls today and behave correctly; converting them would be a design change, not this correction.
3. **MCA (editorial):** reconcile the shell sentence in `.docs/architecture.md` with the inline script, when convenient.
4. **Not part of this intervention:** neutral CI automation (the workflow does not trigger on that branch), `UNO-HOST-01C` progression, release or closure.

## Handoff (Owner return — no successor Actor)

- **Role/action:** Owner — deploy/confirm `main` `d64e74e` on Railway and perform the live interaction check in item 1 above. No further EX, REV, MCA, EP or AUD assignment is required for this intervention unless the live check fails.
- **Repository / access:** `provelopment/provelopment-foundation-uno`, Owner GitHub + Railway dashboard; EX had local Git only.
- **Refs:** `main` = `d64e74e817cae1d39dfb37ec70829fa19bbe380c`; `origin/template/neutral` = `06276ec`; candidates `wo/011-header-selector-commit-on-change` (`d64e74e`) and `wo/012-neutral-header-commit-on-change` (`06276ec`); this report at `.docs/reports/OWNER-LIVE-02/ex-live-02/execution-report.md` on `seaop/communication`.
- **CI:** runs `52216057581` (candidate) and `52217330942` (main push), both green on `ubuntu-24.04` and `windows-2025`, attempt 1.
- **Required reading for any successor:** `AGENTS.md`, `.seaop/roles/<role>.md`, `.seaop/procedures/<role>.md`, this report.
## Owner progress report

- **What I did.** I replaced the header's “choose then press” interaction with a “choosing is the action” one, generically: each dropdown now carries a data contract and one inline, delegated `change` listener submits its own form the moment the value changes, from a pointer or the keyboard; the adjacent button is gone from every scripted browser; a `<noscript>` fallback keeps the explicit control for a client without scripting; and a changed-value guard means opening a list, dismissing it or re-choosing what is already served submits nothing. Theme, reading width and navigation composition were already one-click controls and were verified rather than changed. The server side — the `POST /uno-context` publication gate, the refusal path, the no-cookie property — is untouched.
- **The evidence.** A real Chromium run against the production build: 27/27 checks, with Facet → `/project/en-001`, Site → `/germany/en-001`, Page → `/en-001/about` each landing on the rendered destination with exactly one POST and no button pressed; a keyboard `ArrowDown` committing the same way; zero visible controls beside the dropdowns; zero POSTs for open/dismiss, re-choose and an unchanged `change`; one click each for theme, reading width and composition; and, with scripting off, a selection that commits nothing until the fallback control is clicked. That run also caught a real styling defect in my first attempt (a `display: contents` rule exposed the fallback markup as text), which I fixed and re-verified. Local gates are green on Windows (2058 unit tests, 764 HTTP assertions, 1477 packaging assertions, every specialist gate) and on Linux in `node:26-bookworm` (2058 unit tests, 764 HTTP assertions, all gates). `main` is `d64e74e` and `origin/template/neutral` is `06276ec`, both fast-forward integrations of byte-identical four-path candidates; GitHub CI is green on both hosts for the candidate and for the `main` push.
- **What remains.** The live check is the only outstanding step and it needs your Railway dashboard: confirm the service built `main` `d64e74e` (EX has no Railway access and may not trigger it), then change one Facet, one Site and one Page on the live URL and watch each destination render with no button pressed. Everything else in the dispatch is done and evidenced.
- **Spend, CI, deployment and authority effect.** No spend, no paid runner or service, no new Railway service, secret, variable, domain or DNS/Vercel change, no forwarded-header trust. Two free public two-host CI runs: one `workflow_dispatch` on the candidate and one `push` run on `main`, both green at attempt 1. The `main` push and the neutral fast-forward are the two integrations the dispatch ordered; the Railway build is expected from the `main` push and has not been observed from here.