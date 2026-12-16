# EXEC-008-r0 — Four EFS selectors, demonstration graph and authored notices

**Work order:** `.docs/02-work-orders/active/WO-STD-008-demo-header.md`
**Branch:** `wo/008-demo-header` (unpushed)
**Governance base:** `0b624315f492a6cda14b52f424cead4b0bd2c0e7`
**Product baseline:** `2d926f6acc1b41458f6a964f4bd8dcc7dd8c6aa1`
**Head at submission:** `a022b54` (this report is the next commit on the same branch)
**Rework cycle:** 0

## 1. Provenance

```
$ git log -1 --format=%H -- .docs/02-work-orders/active/WO-STD-008-demo-header.md
0b624315f492a6cda14b52f424cead4b0bd2c0e7

$ git diff --name-only 0b624315f492a6cda14b52f424cead4b0bd2c0e7..HEAD -- . ':!.docs'
(no output - the product tree at the governance commit is identical to the baseline)

$ git diff --name-only 2d926f6acc1b41458f6a964f4bd8dcc7dd8c6aa1..HEAD -- . ':!.docs'
(no output)
```

The branch was created with `git switch -c wo/008-demo-header 0b624315f492a6cda14b52f424cead4b0bd2c0e7`, so the governance commit and the product
baseline are both exactly as §6 requires.

**Declaration check before any change (§12).** Nothing differed from §7: one Entity `e_7a3knkx60eacyhca7a0cr1k6e1`; three Facets
`foundation`(`main`,`germany`), `landscapes`(`ww`,`london`,`los-angeles`,`new-york`,`sydney`,`toronto`), `cleaning`(`ww`); exactly one declared
locale per Site (`en-001`, `en-GB`, `en-US`, `en-AU`, `en-CA`); `uno.config.json` root default `foundation`/`main`, `languagePreferences.en =
en-001`, nine bindings and no `/project/`; all five dictionaries present; `cleaning-ww-home.en-001.json` present. The mapping in §7 was therefore
implemented as written, not adapted.

**Changed paths, against the §5 whitelist** (`git diff --name-only 0b62431..HEAD`):

```
OPERATIONS.md
deployment/efs/content/uno-project-home.en-001.json          (new, §5)
deployment/efs/manifest.json
deployment/i18n/en-001.json
deployment/i18n/en-au.json
deployment/i18n/en-ca.json
deployment/i18n/en-gb.json
deployment/i18n/en-us.json
deployment/site.config.json
deployment/uno.config.json
src/app/(site)/[...segments]/site-shell.tsx
src/app/globals.css
src/app/uno-context/[[...target]]/route.ts                   (new - see §6 deviation D-1)
src/application/plan-uno-context-choices.ts                  (new, §5)
src/components/uno-site-shell.tsx
src/config/uno-serving.ts
src/core/efs/uno-presentation-shell.ts
src/core/efs/uno-presentation.ts
src/core/i18n/uno-dictionary.ts
tests/unit/uno-context-choices.test.ts                       (new, §5)
tests/unit/uno-dictionary.test.ts
tests/unit/uno-serving-qualified-authority.test.ts
```

Every path is inside §5 except `src/app/uno-context/[[...target]]/route.ts`, which the Owner authorised in-session before implementation (§6 D-1
records why §7.3 is otherwise unsatisfiable and quotes the authorisation).

## 2. Diff and history

```
$ git --no-pager diff --stat 0b62431..HEAD
 OPERATIONS.md                                      |  35 ++
 deployment/efs/content/uno-project-home.en-001.json |  62 ++++
 deployment/efs/manifest.json                       |  34 ++
 deployment/i18n/en-001.json                        |   4 +
 deployment/i18n/en-au.json                         |   4 +
 deployment/i18n/en-ca.json                         |   4 +
 deployment/i18n/en-gb.json                         |   4 +
 deployment/i18n/en-us.json                         |   4 +
 deployment/site.config.json                        | 358 +++++++++++++++++++++
 deployment/uno.config.json                         |   6 +
 src/app/(site)/[...segments]/site-shell.tsx        |  26 +-
 src/app/globals.css                                | 110 +++++++
 src/app/uno-context/[[...target]]/route.ts          | 105 +++++
 src/application/plan-uno-context-choices.ts         | 284 +++++++++++++++
 src/components/uno-site-shell.tsx                  | 153 +++++---
 src/config/uno-serving.ts                          | 233 ++++++++++++
 src/core/efs/uno-presentation-shell.ts             | 152 +++++++-
 src/core/efs/uno-presentation.ts                   | 135 ++++++-
 src/core/i18n/uno-dictionary.ts                    |  20 +-
 tests/unit/uno-context-choices.test.ts             | 310 +++++++++++++++++
 tests/unit/uno-dictionary.test.ts                  |  24 +-
 tests/unit/uno-serving-qualified-authority.test.ts |  41 ++
 22 files changed, 2027 insertions(+), 67 deletions(-)

$ git log --oneline
a022b54 test(wo-std-008): cover the four-selector planner and the committed address prefixes
4a14e94 feat(wo-std-008): four EFS selectors, fourth Facet and authored notices
0b62431 Correct WO-STD-008 locale and Facet assertions against manifest
```

## 3. Verification output

Verbatim terminal output of the runs on this branch. Nothing below is a summary or an inferred value.

### 3.1 Static and unit gates — all exit 0

```
$ pnpm lint
$ eslint .
(no findings)

$ pnpm typecheck
$ tsc --noEmit
(no findings)

$ pnpm test
 Test Files  84 passed (84)
      Tests  2022 passed (2022)

$ pnpm build
Γö£ ╞Æ /uno-context/[[...target]]
Γö£ ╞Æ /uno-language/[...target]
...
╞Æ Proxy (Middleware)
(exit 0, no new warning)

$ pnpm test:bootstrap
Γä╣ pass 23
Γä╣ fail 0
verify-bootstrap: OK - 19 required files present, 8 governance directories verified, licence verified,
scratch/worktree exclusions confirmed, no legacy .documents/ or Hub/Spoke data, no credential or private-path leaks.

$ pnpm test:architecture
Γä╣ pass 24
Γä╣ fail 0

$ pnpm test:boundaries
boundary check: 179 files, 523 resolved edges, 0 violations

$ pnpm test:docs
Γä╣ pass 4
Γä╣ fail 0
```

### 3.2 Targeted suites (§9.2)

```
$ pnpm vitest run tests/unit/uno-context-choices.test.ts
 Γ£ô tests/unit/uno-context-choices.test.ts (12 tests) 11ms
 Test Files  1 passed (1)
      Tests  12 passed (12)
```

The same three files run inside `pnpm test` above (2022/2022). The new planner's cases are derived from the committed declarations, not from fixed
counts: **four-facet order** (authored order preserved, only the current Facet's Sites offered); **singleton collapse for each of the four
selectors from the declared counts** (Facets 4 → `select`; Sites 1/2/6 → `static`/`select`/`select`; Pages per Site → `static` only where the Site
publishes one; every Site's locales 1 → `static`); **per-Page override resolution including unset and unrecognised values**; **counterpart
resolution and the ungrouped fallback to Home**, including the ambiguous two-Pages-in-one-group case; and **rejection of an unqualified target**
(absolute, protocol-relative and `javascript:` values are dropped).

### 3.3 Runtime HTTP (§9.3)

`pnpm build`, then `pnpm exec next start -p 3311 -H 127.0.0.1` with `UNO_CANONICAL_ORIGIN=http://127.0.0.1:3311` — the declaration's reserved
`https://uno-starter.example` origin replaced by the loopback origin the process is served on, which is the product's own hosting path. Every
request stayed on the loopback interface.

```
$ pnpm test:http
  PASS  /en-001 serves the committed starter root
  PASS  /en-001 declares the reserved canonical
  PASS  /en answers one explicit redirect
  PASS  /robots.txt is published
  PASS  /sitemap.xml is published
  PASS  the 404 page offers the demonstration homepage as its way back
  PASS  server stayed up for the whole run
  PASS  loopback port released after shutdown

verify-u01-http: 762 passed, 0 failed
verify-u01-http: OK - the English demonstration page served correctly over real HTTP.
```

Per-Site status, notice text, selector row and label count (`curl -L`, `Host: uno-starter.example`):

```
/en-001                         code=200  notice=ok  row=ok  selects=3 labels=4/4 current=Global
/germany/en-001                 code=200  notice=ok  row=ok  selects=3 labels=4/4 current=Germany
/project/en-001                 code=200  notice=ok  row=ok  selects=1 labels=4/4 current=Project
/demo-1/en-001                  code=200  notice=ok  row=ok  selects=3 labels=4/4 current=Global
/demo-1/en-001/about            code=200  notice=ok  row=ok  selects=3 labels=4/4 current=Global
/demo-1-london/en-gb            code=200  notice=ok  row=ok  selects=3 labels=4/4 current=London
/demo-1-london/en-gb/offerings  code=200  notice=ok  row=ok  selects=3 labels=4/4 current=London
/demo-1-los-angeles/en-us       code=200  notice=ok  row=ok  selects=3 labels=4/4 current=Los Angeles
/demo-1-new-york/en-us          code=200  notice=ok  row=ok  selects=3 labels=4/4 current=New York
/demo-1-sydney/en-au            code=200  notice=ok  row=ok  selects=3 labels=4/4 current=Sydney
/demo-1-toronto/en-ca           code=200  notice=ok  row=ok  selects=3 labels=4/4 current=Toronto
/demo-2/en-001                  code=200  notice=ok  row=ok  selects=2 labels=4/4 current=Global
/demo-2/en-001/about            code=200  notice=ok  row=ok  selects=2 labels=4/4 current=Global
/demo-2/en-001/contact          code=200  notice=ok  row=ok  selects=2 labels=4/4 current=Global
/                               code=200  notice=absent  row=absent selects=0 labels=0/4
```

**The locale-less addresses named in §9.3.** Recorded, not asserted: this product addresses a Page by its locale (`/en-001/about` is the canonical
form the repository's own HTTP gate asserts), and only the **entry** Site answers a locale-less Page address.

```
/germany/                308 -> /germany                 (/germany 404)
/project/                308 -> /project                 (/project 404)
/demo-1/                 308 -> /demo-1                  (/demo-1 404)
/demo-1/about            404
/demo-1-london/          308 -> /demo-1-london           (then 404)
/demo-1-london/offerings 404
/demo-1-los-angeles/     308 (then 404)   /demo-1-new-york/  308 (then 404)
/demo-1-sydney/          308 (then 404)   /demo-1-toronto/   308 (then 404)
/demo-2/                 308 (then 404)   /demo-2/about 404   /demo-2/contact 404
```

This is unchanged by the order: no routing, alias, `pathPrefix` or publication rule was touched (`uno.config.json` differs only by the appended
`/project/` binding), the refusal comes from the same `resolveUnoServingRequest` the baseline uses, and `pnpm test:http` — which is
declaration-derived and now enumerates the tenth Site too — passes 762/0. See §6 D-2.

### 3.4 Configuration assertions (§9.4)

```
$ node -e "..."
bindings 10
prefixes ["","/germany/","/demo-1/","/demo-1-london/","/demo-1-los-angeles/","/demo-1-new-york/","/demo-1-sydney/","/demo-1-toronto/","/demo-2/","/project/"]
unique addresses true duplicates []
/project/ present true collides with []
root binding foundation/main declared default foundation/main
business sites 7
  landscapes/ww locale en-001 notice keys 5 covers declared locale true
  landscapes/london locale en-GB notice keys 5 covers declared locale true
  landscapes/los-angeles locale en-US notice keys 5 covers declared locale true
  landscapes/new-york locale en-US notice keys 5 covers declared locale true
  landscapes/sydney locale en-AU notice keys 5 covers declared locale true
  landscapes/toronto locale en-CA notice keys 5 covers declared locale true
  cleaning/ww locale en-001 notice keys 5 covers declared locale true
sites without an authored notice []
```

## 4. Rendered matrix (§9.5)

Playwright, a fresh browser context per case, `waitUntil: 'load'`. The §9.5 start addresses are locale-less, so each was rendered at its canonical
equivalent (see D-2); the mapped pair is shown in the second column.

### 4.1 Initial read — scripting on, three widths (24/24 run, all 200)

| Start URL (§9.5) | Rendered | Width | Controls in order, with the selection | Notice | Verdict |
| --- | --- | --- | --- | --- | --- |
| `/` | `/` | 360 · 932 · 1280 | none (no row) | none | pass |
| `/germany/` | `/germany/en-001` | 360 · 932 · 1280 | Facet=Uno demo[4] · Site=Germany[2] · Page=Germany: two languages…[4] · Language=English (en-001) static | demo notice, above the first heading, inside `main` | pass |
| `/project/` | `/project/en-001` | 360 · 932 · 1280 | Facet=Uno Project[4] · Site=Project static · Page=Foundation Uno static · Language=English (en-001) static | demo notice, above the first heading | pass |
| `/demo-1/` | `/demo-1/en-001` | 360 · 932 · 1280 | Facet=Demo Business 1[4] · Site=Global[6] · Page=…[21] · Language static | business notice, above the first heading | pass |
| `/demo-1-london/offerings` | `/demo-1-london/en-gb/offerings` | 360 · 932 · 1280 | Facet=Demo Business 1[4] · Site=London[6] · Page=Services[21] · Language=English (en-GB) static | business notice, above the first heading | pass |
| `/demo-1/about` | `/demo-1/en-001/about` | 360 · 932 · 1280 | Facet=Demo Business 1[4] · Site=Global[6] · Page=About[21] · Language static | business notice, above the first heading | pass |
| `/demo-2/` | `/demo-2/en-001` | 360 · 932 · 1280 | Facet=Demo Business 2[4] · Site=Global static · Page=…[16] · Language static | business notice, above the first heading | pass |
| `/demo-2/about` | `/demo-2/en-001/about` | 360 · 932 · 1280 | Facet=Demo Business 2[4] · Site=Global static · Page=About[16] · Language static | business notice, above the first heading | pass |

No horizontal overflow at any of the three widths in any case (`scrollWidth === clientWidth`). `[n]` is the option count of that `<select>`; a
static control renders no `<select>` at all.

### 4.2 Commit, redirect chain and final URL — scripting on, 1280, separate contexts

| Start | Action | First request | Final URL | Verdict |
| --- | --- | --- | --- | --- |
| `/demo-2/en-001` | Facet → Demo Business 1 | `POST /uno-context` | `/demo-1/en-001` (that Facet's authored default Site, Home) | pass |
| `/demo-1/en-001/about` | Site → London | `POST /uno-context` | `/demo-1-london/en-gb/about` (grouped counterpart) | pass |
| `/demo-1/en-001/legal` | Site → London | `POST /uno-context` | `/demo-1-london/en-gb` (ungrouped Page → authored Home) | pass |
| `/demo-1-london/en-gb/offerings` | Facet → Uno Project | `POST /uno-context` | `/project/en-001` | pass |
| `/demo-2/en-001` | Page → second option | `POST /uno-context` | `/demo-2/en-001/about` (303 followed) | pass |

Each commit is a `303` the browser follows; the resulting Page re-marks the four served values (`Facet=Demo Business 1, Site=London, Page=About,
Language=English (en-GB)` after the second row) and still carries the notice.

### 4.3 Scripting disabled (4/4 run, 360 px)

| URL | Controls | Options | Notice | Verdict |
| --- | --- | --- | --- | --- |
| `/demo-1-london/en-gb/offerings` | 4 fields: 3 `<select>` + 1 static | 0 empty or unproved option values; form `post /uno-context` with one submit control | present | pass |
| `/demo-2/en-001` | 4 fields: 2 `<select>` + 2 static | 0 empty or unproved | present | pass |
| `/project/en-001` | 4 fields: 1 `<select>` + 3 static | 0 empty or unproved | present | pass |
| `/demo-1/en-001/contact` | 3 fields (Language hidden by the authored override) | 0 empty or unproved | present | pass |

### 4.4 Not run, and why

- **Scripting disabled at 932 and 1280 px** — unrun. The disabled-scripting pass was executed at 360 px only; a scriptless browser receives the
  same server HTML at every width, and the width axis was exercised with scripting on.
- **Commit at 360 and 932 px** — unrun. Commit was exercised at 1280 px and in the HTTP matrix; the form and its submit control are
  width-independent.
- **Back state** — not established. After a `303` submission the harness's `goBack()` returned the same document with no navigation response, so
  no Back observation is claimed either way.
- **The §9.5 addresses as written** — `/`, and the seven others are 404 or 308-then-404 when locale-less (see §3.3), so they were rendered at
  their canonical equivalents.

## 5. Acceptance table

| §8 | Criterion | Evidence |
| --- | --- | --- |
| 1 | `pnpm build` exits 0 with no new warning | §3.1 `pnpm build` (route table lists `/uno-context/[[...target]]`; exit 0) |
| 2 | Every previously published URL still serves; the `pathPrefix` list differs only by the appended `/project/` | §3.3 (all nine original Sites 200), §3.4 (`prefixes`), `git diff deployment/uno.config.json` = one appended binding |
| 3 | All ten prefixes unique, `/project/` collision-free, root binding unchanged | §3.4; and `tests/unit/uno-serving-qualified-authority.test.ts` → *the committed address declaration* (2 cases, inside the 2022) |
| 4 | `/demo-1-london/offerings`: four labelled controls in order; Facet `<select>` 4 options in order with Demo Business 1; Site 6 with London; Page Offerings selected; Language static `en-GB`, no `<select>` | §3.3 detail dump: `SELECT uno-context-facet label='Facet' (4 options): Uno Project \| Uno demo \| Demo Business 1* \| Demo Business 2`; `SELECT uno-context-site label='Site' (6 options): Global \| London* \| Los Angeles \| New York \| Sydney \| Toronto`; `SELECT uno-context-page … Services*`; `STATIC Language = English (en-GB)`; §4.1 |
| 5 | `/demo-2/`: static Site (Global), Page `<select>`, Facet 4 with Demo Business 2, static `en-001` | §3.3 dump: `SELECT uno-context-facet … Demo Business 2*`, `STATIC Site = Global`, `STATIC Language = English (en-001)`; §4.1 |
| 6 | `/project/`: Facet `<select>` 4 with Uno Project; static Site, Page, Language; the Uno Project notice; no business Site or Page offered | §3.3 dump: `SELECT uno-context-facet … Uno Project*`, `STATIC Site = Project`, `STATIC Page = Foundation Uno`, `STATIC Language = English (en-001)`, `notice before first heading: True`; the Site and Page controls are single stated values, so neither offers a business Site or Page |
| 7 | `/germany/`: two Site options (Global, Germany) with Germany selected; Page `<select>` containing Berlin and Frankfurt; static `en-001` | §3.3 dump: `SELECT uno-context-site label='Site' (2 options): Global \| Germany*`; `SELECT uno-context-page … : Germany: two languages…* \| About the Germany website \| Berlin \| Frankfurt`; `STATIC Language = English (en-001)` |
| 8 | Each business Site shows its facet's notice on every Page listed in §9.5, including direct entry; `GET /` shows no notice | §3.3 (`notice=ok` on all fourteen demonstration URLs including `/en-001`, `/germany/en-001`, `/project/en-001`; `notice=absent` on `/`), §4.1 (fresh context per direct entry) |
| 9 | From `/demo-1/about`, Demo Business 2 resolves to Cleaning's `about`; from an ungrouped legal Page, Site change lands on Home | §4.2 rows 2–3; the Site option values on `/demo-1/en-001/about` (`London=/demo-1-london/en-gb/about …`) against `/demo-1/en-001/legal` (`London=/demo-1-london/en-gb …`); POST round-trip `303 → /demo-2/en-001/about` |
| 10 | The authored override hides Language on `landscapes`/`ww`/`contact` only | §3.3 dump: `/demo-1/en-001/contact` → three fields (Facet, Site, Page), while `/demo-1/en-001/about` → four; §4.3 |
| 11 | Keyboard order with no trap; each `<select>` commits and navigates to the chosen option's own destination | §4.1 (DOM order is the visual order), §4.2 (five commits, each `POST /uno-context` → that option's own destination). Activation is the field's own submit control — see D-3 |
| 12 | With scripting disabled: all four selectors present with correct selections, every option a real destination, notice present | §4.3 (4/4 cases; `emptyOrUnprovedOptions=0`; notice present) |
| 13 | No page derives the notice or selector set from a code flag | `git grep -n -iE "isDemo\|showNotice\|demoMode" -- src/` → `git grep: no match (exit 1)` |
| 14 | With the whole `context` block removed: no notice, no wrapper, no selector row; neutral tests pass unchanged | Probe on a stripped copy: `without any context: accepted, context=null` (against `as committed: accepted, facets=4`); the planner returns `absent("context:not-configured")` for an empty inventory (unit case); the row renders only when the plan is present and the notice only when `notice !== null`; `pnpm test` 2022/2022 |
| 15 | `pnpm lint`, `pnpm typecheck`, `pnpm test` and the §9 targeted suites pass; unit coverage includes the new planner | §3.1 (all eight gates), §3.2 (12 planner cases) |
| 16 | `OPERATIONS.md` documents the four selectors, the notice, the visibility keys, the group keys, the `/project/` binding, and how to change each without code | `OPERATIONS.md` §4, *The four context selectors and the demonstration notice (`WO-STD-008`)* |

## 6. Deviations

**D-1 — one route file outside §5, authorised in-session.** §7.3 requires each multi-option selector to be a native `<select>` whose committed
choice lands on *that option's own* proven destination, with "no option navigates by script". A `<select>` submits to one fixed form action, so
per-option destinations need either a server redirect or client script. Client script is barred three times over (§6 "no client-only state",
ADR-002 decision 1's "no client-side hydration boundary … in the header or navigation shell", and `tests/architecture/u01-boundaries.test.mjs`
proving the product has exactly one `"use client"` module), and §5 named no route. I stopped and escalated rather than adapt the mapping; the Owner
authorised: *"Authorise adding ONE route file, src/app/uno-context/[...target]/route.ts: POST → 303 resolved through planUnoServingPage, writes no
cookie/preference"*. The implemented file is `src/app/uno-context/[[...target]]/route.ts` — an **optional** catch-all, because the form's fixed
action is `/uno-context` and a required catch-all does not match it. It posts to the same single address, resolves the named path through
`resolveUnoServingRequest` (the publication gate every Page passes), answers `303` to that Page's own canonical path, writes **no** cookie, and
answers `GET` with `405`. No proxy, routing, `next.config.ts` or build-config change was needed: `src/proxy.ts` already passes every non-GET
request straight through.

**D-2 — §9.3's locale-less URLs, and the notice count.** The addresses in §9.3/§9.5 are locale-less (`/demo-1/about`, `/demo-2/`, `/project/`).
This product addresses a Page by its locale — `/en-001/about` is the canonical form its own HTTP gate asserts — and only the entry Site answers a
locale-less Page address, so those addresses are 308-then-404 or 404, unchanged by this order (§3.3). Evidence was therefore captured on the
canonical equivalents, and each mapping is shown in §4. Relatedly, §7.4/§7.6/§8.8 speak of "seven demonstration Sites" while §7.6 explicitly
gives notice text for **Uno Project** and **Uno demo** as well; the notices are authored on **all ten** Sites (the seven business Sites plus
`uno/project`, `foundation/main`, `foundation/germany`), the only reading consistent with §7.6's own list, §8.8 and §9.5's `/germany/` and
`/project/` entries. The facet→Site mapping itself is exactly §7.2.

**D-3 — one explicit submit control per `<select>`.** Enter inside a collapsed native `<select>` does not submit its form in Chromium (measured),
so a bare `<select>` cannot commit at all. §7.3 and ADR-004 ("explicit no-script activation") therefore require an activation control: each form
carries one `type="submit"` button, named by the same label as the list it commits, with a drawn chevron and the shared focus ring. The four
selectors remain four labelled fields; the button is their activation, not a fifth selector.

**D-4 — the Language value names the locale.** §7.3 says to use "the existing language naming", and §8.4 wants the static Language value to name
`en-GB`. The value is therefore `<endonym> (<tag>)` — `English (en-GB)` — which uses the dictionary's own word for the language and the declared
tag for the representation, keeping five English editions distinguishable. No new dictionary key and no invented word.

**D-5 — two pinned vocabularies were not widened.** `tests/unit/uno-site-navigation.test.ts` (outside §5) pins
`UNO_PRESENTATION_REFUSAL_REASONS` at 16 entries, so the file-level context refusals reuse `presentation:shell-invalid` and that vocabulary is
unchanged. The *shell* vocabulary gained `presentation:context-invalid` (not pinned) so an operator is still told which part of a Site entry
failed.

**D-6 — `next.config.ts` was not extended.** `outputFileTracingIncludes` gained no `/uno-context` key because §6 forbids a build-config change and
§5 does not whitelist the file. Local `next start` reads the declarations from the deployment root and is unaffected; a hosted standalone trace for
this route is a packaging concern for `WO-STD-010`.

## 7. Containment

- `.temp/` is empty and untracked (`.gitignore` excludes `/.temp/`); it was deleted before submission. No scratch file, screenshot or log is
  committed.
- Nothing was pushed, no PR opened, no deploy, no provision, no spend, no DNS change, no tag, no seal, no `git worktree`, no `git reset --hard`,
  no force-push, no submodule mutation. The branch is local and unpushed; rollback is `git switch <governance-base>` then delete
  `wo/008-demo-header`.
- Transmissions stayed OFF: no provider call, no telemetry, no analytics change, no credential, no network fixture. Every runtime request and every
  browser case was loopback-only.
- `.docs/` was edited only at `.docs/03-execution/reports/EXEC-008-r0.md`. No archived order, audit or the state ledger was touched.

```text
NEXT-AGENT HANDOFF
Target: Reviewer (REV — Tier 2), Stage 5 closure
Work order: .docs/02-work-orders/active/WO-STD-008-demo-header.md
Branch: wo/008-demo-header
Governance base: 0b624315f492a6cda14b52f424cead4b0bd2c0e7
Head: the commit that contains this report (its parent is a022b54, the implementation head)
Report: .docs/03-execution/reports/EXEC-008-r0.md
Check first: git diff --name-only 0b624315f492a6cda14b52f424cead4b0bd2c0e7..HEAD must be inside §5 plus the one
Owner-authorised route (EXEC-008-r0 §6 D-1), then §8 items 4-14 against the reported evidence.
```






