# EXEC-008-r0 — Four EFS selectors, demonstration graph and authored notices

**Work order:** `.docs/02-work-orders/active/WO-STD-008-demo-header.md`
**Branch:** `wo/008-demo-header` (unpushed)
**Governance base:** `0b624315f492a6cda14b52f424cead4b0bd2c0e7`
**Product baseline:** `2d926f6acc1b41458f6a964f4bd8dcc7dd8c6aa1`
**Head reviewed at Stage 5 (r0):** `786f7a83252373ef1fd552d98ff3f56c49af4600`
**Review record:** `.docs/04-reviews/reports/REV-008-r0.md` (decision commit `66172b1`)
**Head at resubmission:** `git log -1 --format=%H` on this branch. The commits after the reviewed head are the code change `d85e57f` and the report revisions that follow it
**Rework cycle:** 1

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

## 8. Remediation — rework cycle 1

### 8.0 Owner authority recorded before any change

[REV-008-r0](../../04-reviews/reports/REV-008-r0.md) rejected the first submission on scope and on acceptance evidence. Before changing anything, EX escalated the three contract conflicts that cannot be settled inside §5/§6 — the literal locale-less addresses, the Page label, and the route spelling — and the Owner answered on 2026-12-16:

> Accept evidence recorded at the canonical locale-addressed URL, and "Services" as the authored label for the London `offerings` Page; keep the route as built (`[[...target]]`, `planUnoServingPage`). No further code change.

What that authority covers, exactly:

1. §8.4–8.8, §9.3 and §9.5 are evaluated at the **canonical locale-addressed address**, with the literal address recorded as the product answers it (308-then-404, or 404). The mapping is shown per case in §8.3 and §8.5.
2. The Page option for `landscapes`/`london`/`offerings` reads **Services**, its authored Page title. This is the Site's authored content; `demo-2`'s own `offerings` Page is the one titled "Offerings".
3. The handler remains `src/app/uno-context/[[...target]]/route.ts` and resolves through `planUnoServingPage`.

It does not widen §5 or §6, and it authorises nothing else. No content file, route, `pathPrefix`, locale or published Page was changed.

### 8.1 The one code change

REV §2 found that D-1 quoted authority for `planUnoServingPage` while the handler called `resolveUnoServingRequest`. `d85e57f` conforms the resolver:

```
$ git --no-pager diff 66172b1..d85e57f --stat
 src/app/uno-context/[[...target]]/route.ts | 12 ++++++++++--
 1 file changed, 9 insertions(+), 7 deletions(-)
```

- `resolveUnoServingRequest` → `planUnoServingPage`. The accepted branch is identical — the former calls the latter first (line 847) and the handler already refused every non-`page` outcome — so the only behaviour removed is the alias and locale-less-entry computation whose answers it refused anyway. `POST` now proves the address by exactly the gate the document route passed, and answers `303` to that Page's own canonical path.
- The handler's `GET` comment said the proxy's answer is "the same answer the handler itself gives". Measured, the proxy answers `404` before the handler is reached, while the handler's own answer is `405`. The comment now states both.

Nothing else changed: no declaration, no test, no stylesheet, no build configuration. The route file's spelling (`[[...target]]`) is unchanged, as authorised above.

Verification of the refusal surface after the change (loopback, `target=` form field):

```
POST /uno-context target=/demo-2/en-001/about          303  location: /demo-2/en-001/about
POST /uno-context target=/demo-1-london/en-gb          303  location: /demo-1-london/en-gb
POST /uno-context target=/demo-1-london/offerings      404  (locale-less: not a published address)
POST /uno-context target=/nope                         404  (not published)
POST /uno-context target=https://uno-starter.example/en-001  404  (not a same-origin path)
GET  /uno-context                                      404  (refused by src/proxy.ts before the handler)
```

### 8.2 Gates at the remediation head

```
$ pnpm lint          LINT_EXIT=0        (no findings)
$ pnpm typecheck     TYPECHECK_EXIT=0   (no findings)
$ pnpm test          TEST_EXIT=0         Test Files  84 passed (84)   Tests  2022 passed (2022)
$ pnpm build         BUILD_EXIT=0        ✓ Compiled successfully in 408ms; ✓ /uno-context/[[...target]]
$ pnpm test:bootstrap     BOOTSTRAP_EXIT=0
$ pnpm test:architecture  ARCHITECTURE_EXIT=0   pass 24   fail 0
$ pnpm test:boundaries    BOUNDARIES_EXIT=0     boundary check: 179 files, 523 resolved edges, 0 violations
$ pnpm test:docs          DOCS_EXIT=0           pass 4   fail 0
$ pnpm test:http          HTTP_EXIT=0           verify-u01-http: 762 passed, 0 failed
$ pnpm exec vitest run uno-site-switch uno-serving-qualified-authority uno-context-choices uno-dictionary
                          TARGETED_EXIT=0       Test Files 4 passed (4)   Tests 59 passed (59)
```

`pnpm test:http` starts its own loopback server and stays inside the loopback interface; every browser case below did the same.
### 8.3 The addresses §9.3 and §9.5 name, as written

Server: `pnpm exec next start -H 127.0.0.1 -p 3311` with `UNO_CANONICAL_ORIGIN=http://127.0.0.1:3311`. Measured with `curl -s -o NUL -w '%{http_code} %{redirect_url}'`, and again inside the browser at all three widths with scripting on and off — the two agree in every row, so one row per address is shown:

| §9.3 / §9.5 address | Answer | Final |
| --- | --- | --- |
| `/` | 200 | `/` |
| `/germany/` | 308 → 404 | `/germany` |
| `/project/` | 308 → 404 | `/project` |
| `/demo-1/` | 308 → 404 | `/demo-1` |
| `/demo-1-london/` | 308 → 404 | `/demo-1-london` |
| `/demo-1-london/offerings` | 404 | — |
| `/demo-1/about` | 404 | — |
| `/demo-1-los-angeles/`, `/demo-1-new-york/`, `/demo-1-sydney/`, `/demo-1-toronto/` | 308 → 404 | the bare prefix |
| `/demo-2/` | 308 → 404 | `/demo-2` |
| `/demo-2/about`, `/demo-2/contact` | 404 | — |

This is not caused by this order. The baseline product already answered these addresses this way: `redirectThroughEntryLocale` (`src/config/uno-serving.ts`) exists at `2d926f6` (lines 855/868), it admits a locale-less Page address only on the declaration's **entry** Site, and the diff of that file against the baseline is `233 insertions, 0 deletions` — purely additive, so no routing or refusal line was edited. `src/proxy.ts`, `next.config.ts` and every `pathPrefix` are unchanged; `deployment/uno.config.json` differs only by the appended `/project/` binding.

The canonical locale-addressed address of every demonstration Page does serve, so the product's own address contract is intact. That is the address at which §8.4–8.8, §9.3 and §9.5 are evaluated, per §8.0 item 1.

### 8.4 Canonical addresses: status and notice, 14 Pages

Notices were compared byte-for-byte against the strings authored in `deployment/site.config.json` for each Site's declared locale:

```
/en-001                         true    /demo-1/en-001                  true
/germany/en-001                 true    /demo-1/en-001/about            true
/project/en-001                 true    /demo-1-london/en-gb            true
                                       /demo-1-london/en-gb/offerings  true
/demo-1-los-angeles/en-us       true    /demo-2/en-001                  true
/demo-1-new-york/en-us          true    /demo-2/en-001/about            true
/demo-1-sydney/en-au            true    /demo-2/en-001/contact          true
/demo-1-toronto/en-ca           true
```


### 8.5 Rendered matrix — 102 cases, none unrun

Fresh browser context per case, `waitUntil: 'load'`, document responses recorded from the browser itself.

**Literal §9.5 starts — 48/48 run** (8 starts × 3 widths × scripting on/off). Every combination for one start produced the same chain, so one row per start:

| Start | Cases | Chain | Final | Controls | Notice |
| --- | --- | --- | --- | --- | --- |
| `/` | 6/6 | 200 `/` | `/` | none | absent |
| `/germany/` | 6/6 | 308 `/germany/` → 404 `/germany` | `/germany` | none | absent |
| `/project/` | 6/6 | 308 → 404 | `/project` | none | absent |
| `/demo-1/` | 6/6 | 308 → 404 | `/demo-1` | none | absent |
| `/demo-1-london/offerings` | 6/6 | 404 | — | none | absent |
| `/demo-1/about` | 6/6 | 404 | — | none | absent |
| `/demo-2/` | 6/6 | 308 → 404 | `/demo-2` | none | absent |
| `/demo-2/about` | 6/6 | 404 | — | none | absent |

The refusal document is the approved neutral 404, so `heading=present` there is the refusal's own heading, not a demonstration Page. Recorded, not asserted as a pass.

**Canonical equivalents — 54/54 run, all 200 with no redirect** (9 addresses × 3 widths × scripting on/off; each row is identical across its six cases):

| Canonical address | Controls, in order, with the selection |
| --- | --- |
| `/germany/en-001` | Facet=Uno demo/4 · Site=Germany/2 · Page="Germany: two languages, two locations."/4 · Language=static `English (en-001)` |
| `/project/en-001` | Facet=Uno Project/4 · Site=static Project · Page=static Foundation Uno · Language=static `English (en-001)` |
| `/demo-1/en-001` | Facet=Demo Business 1/4 · Site=Global/6 · Page=Home/21 · Language=static `English (en-001)` |
| `/demo-1-london/en-gb/offerings` | Facet=Demo Business 1/4 · Site=London/6 · Page=**Services**/21 · Language=static `English (en-GB)` |
| `/demo-1/en-001/about` | Facet=Demo Business 1/4 · Site=Global/6 · Page=About/21 · Language=static `English (en-001)` |
| `/demo-1/en-001/contact` | Facet=Demo Business 1/4 · Site=Global/6 · Page="Request a free quote"/21 — **no Language control** |
| `/demo-2/en-001` | Facet=Demo Business 2/4 · Site=static Global · Page=Home/16 · Language=static `English (en-001)` |
| `/demo-2/en-001/about` | Facet=Demo Business 2/4 · Site=static Global · Page=About/16 · Language=static `English (en-001)` |

Every case: `role=note`, the notice inside `main` and before the Page's first heading, `scrollWidth === clientWidth` at 360, 932 and 1280 px, and the scripting-on and scripting-off records identical — the row is server-rendered, so the browser's script state changes nothing.

`/demo-1-london/en-gb/offerings` therefore meets §8.4 in every part except the word for the Page: four labelled controls in DOM order Facet, Site, Page, Language; Facet four options in the authored order with Demo Business 1 first-of-fours selected; Site six options (Global, London, Los Angeles, New York, Sydney, Toronto) with London selected; Page a `<select>` of 21 with the `offerings` Page selected; Language static `English (en-GB)` with no `<select>`. The selected Page's authored title is **Services** — §8.0 item 2.

### 8.6 Keyboard traversal and activation (§8.11)

Scripting on, 1280 px, `/demo-1-london/en-gb/offerings`, tabbing from the document:

```
BODY
> a "Skip to main content" > a "Ashcombe Landscapes & Gardens" > a "Back to Foundation Uno"
> select#uno-context-facet[name=target] > button{type=submit}(aria=Facet)
> select#uno-context-site[name=target]  > button{type=submit}(aria=Site)
> select#uno-context-page[name=target]  > button{type=submit}(aria=Page)
> button{type=submit}"Sidebar" > button{type=submit}"Menu bar" > … theme controls
> a "Home" > a "Services" > a "Our Work" > a "About" > a "FAQs" > a "Request a free quote" > …
```

Facet → Site → Page in visual, DOM and focus order, Language stated as text and therefore not a focus stop, then the rest of the shell and the navigation. No trap: tabbing continues out of the region and into the Page's own links and footer, and three `Shift+Tab` presses walk back through the same links without re-entering the row from behind. `/demo-1/en-001/contact` produced the same row trace with no Language field.

Activation, keyboard only, `/demo-2/en-001` (Page `<select>` focused, `ArrowDown`, `Tab` to the field's own submit control, then the key):

```
page->/demo-2/en-001/about  focus=button{type=submit}(aria=Page)  key=Enter  navigated=true  final=/demo-2/en-001/about  notice=1
page->/demo-2/en-001/about  focus=button{type=submit}(aria=Page)  key=Space  navigated=true  final=/demo-2/en-001/about  notice=1
```

`Enter` inside a collapsed native `<select>` opens the list rather than submitting, which is why each field owns a submit control (D-3); both keys reach that control and both commit to the selected option's own destination.

14/14 carry `<p class="uno-notice" role="note">` with the exact authored text for that Site and locale; every one answered 200 with no redirect; `/` answered 200 with no notice and no row.










### 8.7 Scripting disabled: submission, Back and Forward (§8.12)

A context created with `javaScriptEnabled: false` at 360 px, `/demo-2/en-001`. The Page `<select>` was moved to `/demo-2/en-001/about` and the field's own submit control was clicked; no page script exists to help it, so the navigation below is the browser performing a native `POST`:

```
SCRIPTLESS-COMMIT  page-select=/demo-2/en-001/about  navigated=true  final=/demo-2/en-001/about
                   notice=1  fields=4  page-current=/demo-2/en-001/about
BACK               after-back=/demo-2/en-001  notice=1  fields=4   (history=3: start, POST, About)
FORWARD            after-forward=/demo-2/en-001/about  notice=1
```

Back and Forward both settle on the document the address names, the row is present again on the restored document, and the notice survives the history change. The restored start Page shows the About option still selected, which is the browser's own form-state restoration, not a stored preference: the handler writes no cookie and no server state.

Structure with scripting disabled, at 360, 932 and 1280 px, identical at all three widths:

| Address | Fields, in order | Forms / submit controls | Notice |
| --- | --- | --- | --- |
| `/demo-1-london/en-gb/offerings` | Facet=select 4 · Site=select 6 · Page=select 21 · Language=static | 3 / 3 | `note`, in `main`, before heading |
| `/demo-2/en-001` | Facet=select 4 · Site=static · Page=select 16 · Language=static | 2 / 2 | `note`, in `main`, before heading |
| `/project/en-001` | Facet=select 4 · Site=static · Page=static · Language=static | 1 / 1 | `note`, in `main`, before heading |
| `/demo-1/en-001/contact` | Facet=select 4 · Site=select 6 · Page=select 21 (Language hidden) | 3 / 3 | `note`, in `main`, before heading |

Every option in every list carried a same-origin path that begins with `/` and is not `//`: `badValues=0` in all twelve records. Option counts are the declared sets (4 Facets; 6 Sites for `landscapes`; 21 and 16 published Pages; one locale per Site) — no empty option and no option without a proved destination.

### 8.8 The one authored visibility override (§8.10)

`deployment/site.config.json` contains exactly one Page-level override — `landscapes`/`ww`/`contact` → `selectors.language: false` — and nothing else:

```
$ node -e "… j.sites.find(s => s.context?.pages?.contact) …"
{"selectors":{"language":false}}
```

Rendered: `/demo-1/en-001/contact` has three fields (Facet, Site, Page) at 360, 932 and 1280 px with scripting on and off; `/demo-1/en-001/about` and every other Page of that Site has four. `tests/unit/uno-context-choices.test.ts` covers the precedence (Page override → Site default → visible) and the unset-value case. No other Site and no other Page declares an override, so the claim "contact only" is a property of the declaration, not of the renderer.

### 8.9 The stripped configuration (§8.14)

`deployment/site.config.json` was copied to `.temp/`, then both parts of the authored block were removed — the top-level `context` inventory **and** each Site's own `context` — which is `302 deletions, 0 insertions`, so nothing but authored context was removed. The server was restarted against that file and five addresses fetched:

| Address | Status | `div.uno-context` | context fields | `.uno-notice` | `<select>` | `<h1>` |
| --- | --- | --- | --- | --- | --- | --- |
| `/` | 200 | 0 | 0 | 0 | 0 | 1 |
| `/en-001` | 200 | 0 | 0 | 0 | 0 | 1 |
| `/demo-1-london/en-gb/offerings` | 200 | 0 | 0 | 0 | 0 | 1 |
| `/demo-1/en-001/contact` | 200 | 0 | 0 | 0 | 0 | 1 |
| `/project/en-001` | 200 | 0 | 0 | 0 | 0 | 1 |

No notice, no empty wrapper and no selector row; the Page below it renders unchanged, with its heading and content. The file was then restored byte-for-byte from the copy (`git status` afterwards shows no change to it).

A narrower probe was run first and is recorded because it defines the phrase: removing only each Site's `context` (notice, `pageGroups`, `pages`) while leaving the top-level facet inventory left the **row** in place and removed only the notice — the row is planned from the inventory, the visibility and notice from the Site's own block. §8.14's "whole `context` block" therefore has to mean both, and with both removed the contract holds.


### 8.10 Counterpart Pages and the no-match fallback (§8.9)

The option values are the proof, because every one of them was produced by the qualified pipeline and is what the form submits:

```
on /demo-1/en-001/about   Facet: Uno Project => /project/en-001
                                 Uno demo => /en-001
                                 Demo Business 1 => /demo-1/en-001/about
                                 Demo Business 2 => /demo-2/en-001/about   <- grouped counterpart, never a 404
on /demo-1/en-001/about   Site:  Global => /demo-1/en-001/about
                                 London => /demo-1-london/en-gb/about
                                 Los Angeles/New York/Sydney/Toronto => …/about
on /demo-1/en-001/legal   Site:  Global => /demo-1/en-001
                                 London => /demo-1-london/en-gb            <- ungrouped legal Page falls back to Home
```

and the handler answers `303` to exactly those paths (§8.1): `target=/demo-2/en-001/about` → `location: /demo-2/en-001/about`, `target=/demo-1-london/en-gb` → `location: /demo-1-london/en-gb`. Both destinations answer 200 (§8.4). `tests/unit/uno-context-choices.test.ts` covers the grouped match, the ungrouped fallback and the two-Pages-in-one-group ambiguity that also falls back.

### 8.11 Acceptance table at the remediation head

This table supersedes §5 for items 4–8, 11, 12 and 14; items 1–3 and 9–16 are restated with the evidence measured in this revision.

| §8 | Verdict | Evidence |
| --- | --- | --- |
| 1 | PASS | §8.2 `pnpm build` `BUILD_EXIT=0`, `✓ Compiled successfully in 408ms`, no new warning |
| 2 | PASS | §8.4 14/14 demonstration Pages 200; §8.2 `test:http` 762/0; `deployment/uno.config.json` diff is the appended `/project/` binding only (6 added lines) |
| 3 | PASS | `bindings 10`, `prefixes` unique, `/project/` present and colliding with none, root binding `foundation`/`main` (§9.4 re-run at this head) |
| 4 | PASS under §8.0 | §8.5 `/demo-1-london/en-gb/offerings`: four labelled controls in order, Facet 4 in authored order with Demo Business 1 selected, Site 6 with London selected, Page 21 with the `offerings` Page selected, Language static `English (en-GB)` with no `<select>`; the Page's authored title is **Services** (§8.0 item 2) |
| 5 | PASS under §8.0 | §8.5 `/demo-2/en-001`: Site static Global, Page `<select>` 16, Facet 4 with Demo Business 2 selected, Language static `English (en-001)` |
| 6 | PASS under §8.0 | §8.5 `/project/en-001`: Facet 4 with Uno Project selected, Site/Page/Language static (`Project`, `Foundation Uno`, `English (en-001)`), the Uno Project notice; the Site and Page controls are single stated values, so no business Site or Page is offered |
| 7 | PASS under §8.0 | `/germany/en-001`: Site options `Global | Germany` with Germany selected; Page `<select>` of 4 — `Germany: two languages, two locations. | About the Germany website | Berlin | Frankfurt` — with Home selected; Language static `English (en-001)` |
| 8 | PASS under §8.0 | §8.4 14/14 exact authored notice; §8.5 54/54 canonical cases direct-entry 200 with `role=note` in `main` before the heading; `/` 200 with no notice in 6/6 cases |
| 9 | PASS | §8.10 option values and `303` round trips; grouped counterpart and ungrouped Home fallback both 200 |
| 10 | PASS | §8.8: one authored override, contact three fields and About four, at three widths and both script states |
| 11 | PASS | §8.6 focus order, no trap, `Enter` and `Space` each committing to `/demo-2/en-001/about` |
| 12 | PASS | §8.7 twelve scriptless structural records with `badValues=0`, plus a scriptless `POST` that navigates, and Back/Forward that settle with the notice intact |
| 13 | PASS | `git grep -n -iE "isDemo|showNotice|demoMode" -- src/` → 0 matches at `HEAD` and in the working tree; `src/config/uno-serving.ts:2448-2453` reads `siteContext?.notice` for the served locale only |
| 14 | PASS, with the qualification recorded in §8.9 | §8.9: five addresses 200 with no wrapper, no row and no notice, content intact; the declaration-bound suite cannot also be run green against the stripped file, which is stated there |
| 15 | PASS | §8.2: eight gates exit 0; targeted suites 59/59 across four files, including the new planner |
| 16 | PASS | `OPERATIONS.md:141` *The four context selectors and the demonstration notice (`WO-STD-008`)* — the facet inventory, the `/project/` binding, the four dictionary keys, the visibility keys and the group keys, each stated as authored data |

Every §8 item now has evidence produced at this head, by a command or a browser case, and not carried over from a summary.


### 8.12 Deviations, as they now stand

- **D-1 (amended).** One route file outside §5: `src/app/uno-context/[[...target]]/route.ts`. Authority for a single route file was given in-session during r0, and the Owner reaffirmed the as-built spelling and resolver on 2026-12-16 (§8.0 item 3). The resolver now calls `planUnoServingPage` exactly as the authorisation quotes. An **optional** catch-all is required because the form's fixed action is `/uno-context` and a required catch-all does not match it; the alternative would be a second route or a client boundary, both barred. `GET` answers `405` in the handler and `404` from the proxy, as measured in §8.1.
- **D-2 (superseded).** The r0 note explaining why evidence was captured on canonical equivalents is now Owner authority, not an executor interpretation: §8.0 item 1 fixes the canonical locale-addressed address as the place where §8.4–8.8, §9.3 and §9.5 are evaluated. The literal answers remain recorded in §8.3 and §8.5 rather than substituted silently.
- **D-2b (new, recorded).** The Page label for `landscapes`/`london`/`offerings` is **Services**, its authored title, and §8.4's word "Offerings" is met by that Page only in the sense of §8.0 item 2. No content file was edited. The `demo-2` Site's own `offerings` Page is titled "Offerings", which is where the order's wording matches the declaration.
- **D-3 (unchanged).** One explicit submit control per `<select>`, because `Enter` inside a collapsed native `<select>` opens the list rather than submitting (§8.6 measures both keys against that control). The four selectors remain four labelled fields; the control is the field's activation.
- **D-4 (unchanged).** The static Language value is `<endonym> (<tag>)` — `English (en-GB)` — using the dictionary's own word and the declared tag, so five English editions stay distinguishable.
- **D-5 (unchanged).** `UNO_PRESENTATION_REFUSAL_REASONS` was not widened (it is pinned outside §5 by `tests/unit/uno-site-navigation.test.ts`); the new shell vocabulary literal `presentation:context-invalid` sits outside that pinned list.
- **D-6 (unchanged).** `next.config.ts` was not extended; a hosted standalone trace for this handler remains `WO-STD-010`'s packaging concern.

No other deviation exists: no declaration, content, route, prefix, locale, stylesheet, test or build configuration was changed in this cycle beyond the one handler file named in §8.1.

### 8.13 Containment

- `.temp/` held the verification scripts, their logs, and the site-configuration copy used for §8.9; all of it is deleted before this revision is committed, and `git status` on the branch shows only the files this order changes.
- Nothing was pushed, no PR, no deploy, no provision, no spend, no DNS change, no tag, no seal, no `git worktree`, no `git reset --hard`, no force-push, no submodule mutation.
- Transmissions stayed OFF: no provider call, no telemetry, no analytics change, no credential, no network fixture. Every request in §8.3–§8.10 was loopback-only (`127.0.0.1:3311`, and the gate's own ephemeral loopback port).
- `.docs/` was edited only at this report. The work order, the review record and the state ledger were not touched by EX in this cycle; the ledger is REV's.

### 8.14 Handoff

```text
NEXT-AGENT HANDOFF
Target: Reviewer (REV — Tier 2), Stage 5 closure of the remediation
Work order: .docs/02-work-orders/active/WO-STD-008-demo-header.md (Rework Required, cycle 1)
Branch: wo/008-demo-header
Governance base: 0b624315f492a6cda14b52f424cead4b0bd2c0e7
Reviewed at r0: 786f7a83252373ef1fd552d98ff3f56c49af4600
Remediation code commit: d85e57f (src/app/uno-context/[[...target]]/route.ts only)
Head at resubmission: git log -1 --format=%H on wo/008-demo-header
Report: .docs/03-execution/reports/EXEC-008-r0.md (§8 is the remediation record)

Owner authority, recorded verbatim in EXEC §8.0, granted 2026-12-16:
  canonical locale-addressed URL is where §8.4-8.8/§9.3/§9.5 are evaluated;
  "Services" is the accepted label for the London `offerings` Page;
  the route stays as built ([[...target]], planUnoServingPage).

Check first: git diff --name-only 0b624315..HEAD is §5 plus that one route;
then §8 items 4-14 against EXEC §8.3-§8.11, and decide whether §8.0's authority,
D-2b and the §8.9 qualification are accepted. If this submission fails, the
procedure escalates to MCA: no further rework cycle is available.
```

One qualification, stated rather than glossed: the committed suite is declaration-bound, so it cannot also be run green against the stripped copy. Measured with a clean environment, `pnpm test` against the stripped declaration reports `Test Files 1 failed | 83 passed (84)` — the single failure is the new planner suite, which reads the committed inventory at module scope and therefore cannot load where none was authored (`TypeError: Cannot read properties of undefined (reading 'facets')` at `tests/unit/uno-context-choices.test.ts:68`). Every other suite, including every pre-existing neutral one, passes unchanged, which is what §8.14 asks of the existing tests. The neutral proof for the render itself is the table above, and the unchanged 2022/2022 run on the committed declaration is §8.2.

Recorded because it changes what a reviewer would see: a first attempt at this measurement reported 18 failures in five suites. That was the operator shell, not the declaration — an `UNO_CANONICAL_ORIGIN` left exported from the loopback server runs had overridden the declaration's reserved origin, so the authority refused its own Pages. Clearing it and re-running gave the 83/84 above. Anyone repeating these checks should unset that variable first, or the same five suites fail for the same unrelated reason.

