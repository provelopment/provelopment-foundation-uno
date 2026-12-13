---
id: EXEC-005-r0
work_order: WO-STD-005
class: Standard
status: Blocked — escalated to MCA per §14
milestone: M-03
branch: wo/005-neutral-template-sync
rework_cycle: 0
base_commit: 106d54ef8ed3315432265e8892ad12d235d43d25
head_commit: 7311ce4042ef0f3d0cd05099fea8ed78f9c9adc2
updated_by: EX-Tier3
---

# Execution Report — EXEC-005-r0

**Work Order:** `WO-STD-005` — Neutral Template Synchronisation & Verification
**Branch:** `wo/005-neutral-template-sync`, cut from `106d54ef8ed3315432265e8892ad12d235d43d25` **before any file was edited**, per `REV-003-P1`.

> **Outcome: 14 of 15 Section 10 gates exit `0`; `pnpm test` cannot, inside this work order's scope.** The sync itself is complete and exactly as specified: 100 % platform parity outside `deployment/`/`.docs/`, `.documents/` retired, `.docs/` scaffold in place, and `deployment/**` differing from the neutral baseline by precisely one added dictionary key. The single red gate is **ten unit tests that assert the nine-Site demonstration's committed topology** — `['main','germany']`, prefixed Sites, several Sites sharing one authority — in five test files that are **identical in both lineages and outside the §5 whitelist**, and which already failed on this lineage at `106d54e` before this work order existed. `WO-STD-005` §14 names this exact condition as an escalation trigger, so execution halts here and escalates to MCA. No test was edited, skipped or weakened to manufacture a green run.

## 1. Identity

| Field | Value |
| --- | --- |
| Branch | `wo/005-neutral-template-sync` |
| Branch base (neutral baseline) | `106d54ef8ed3315432265e8892ad12d235d43d25` |
| Platform source (`<platform-sha>`) | `d9186517740fb886c80cb2696f1c0f443964cdfe` |
| Implementation commit | `7311ce4042ef0f3d0cd05099fea8ed78f9c9adc2` |
| Report commit | the commit carrying this file |
| `work/uno-assurance` at run time | `d9186517`, **unmoved** (verified before and after) |
| `template/neutral` / external worktree | untouched; zero `git worktree` commands issued |

```text
$ git switch -c wo/005-neutral-template-sync 106d54ef8ed3315432265e8892ad12d235d43d25
Switched to a new branch 'wo/005-neutral-template-sync'
$ git branch --show-current
wo/005-neutral-template-sync
$ git rev-parse work/uno-assurance
d9186517740fb886c80cb2696f1c0f443964cdfe
$ git status --short
(clean)
```

## 2. What Was Synchronised

| Group | Paths | Result |
| --- | --- | --- |
| Legacy governance retired | 8 × `.documents/**` | `git ls-files .documents` → **empty** |
| Governance scaffold | 47 × `.docs/**` | restored from `d9186517` |
| Platform files | 29 × whitelisted non-`deployment/` paths | byte-identical to `d9186517` |
| Neutral dictionary | 1 × `deployment/i18n/en-001.json` | `+  "site.label": "Website",` — 1 insertion, 0 deletions |

The 29 paths were checked out with `:(literal)` pathspecs so that `src/app/(site)/[...segments]/…` — which contains glob characters — matched exactly one file each and not a set.

Before editing, the platform-vs-neutral delta was enumerated to confirm the whitelist is complete and no file falls outside it:

```text
$ git diff --name-status 106d54e d9186517 -- . ':!deployment' ':!.docs'
D  .documents/**                                     (8)
M  .github/**, .gitignore, .vercelignore, AGENTS.md, OPERATIONS.md, README.md,
   docs/architecture/connect-shell.md, eslint.config.mjs, next.config.ts, package.json,
   scripts/**, src/app/(demo)/page.tsx, src/app/(site)/[...segments]/{page,site-shell}.tsx,
   src/app/globals.css, src/components/uno-site-shell.tsx, src/config/uno-serving.ts,
   src/core/i18n/uno-dictionary.ts, tests/architecture/u01-boundaries.test.mjs,
   tests/bootstrap.test.mjs, tests/unit/uno-dictionary.test.ts, tsconfig.json   (27)
A  public/brand/ashcombe-cleaning.svg, public/brand/ashcombe-landscapes.svg     (2, excluded)
A  src/application/plan-uno-site-switch.ts, tests/unit/uno-site-switch.test.ts  (2)
```

27 modified + 2 added = the 29 whitelisted paths; the two `ashcombe` vectors are the only entries deliberately not taken. **No path in the delta falls outside §5.**


## 3. Parity and Neutrality Proofs

```text
$ git diff d9186517740fb886c80cb2696f1c0f443964cdfe -- . ':(exclude)deployment' ':(exclude).docs' \
      ':(exclude)public/brand/ashcombe-cleaning.svg' ':(exclude)public/brand/ashcombe-landscapes.svg'
0 bytes — completely empty (100 % platform parity)
```

```text
$ git ls-files public
public/brand/uno-logo.svg
public/uno-logo.svg

$ git ls-files .documents
(empty)

$ git ls-files deployment
deployment/actions.config.json
deployment/efs/capsule/e_7a3knkx60eacyhca7a0cr1k6e1/foundation/main/wo078-family-plate.png
deployment/efs/content/about.en-001.md
deployment/efs/content/components.en-001.json
deployment/efs/content/home.en-001.json
deployment/efs/content/home.en-001.md
deployment/efs/manifest.json
deployment/i18n/en-001.json
deployment/site.config.json
deployment/uno.config.json
deployment/uno.deploy.json
deployment/uno.env.example
(12 paths — exactly the neutral starter set)
```

```text
$ git diff 106d54e -- deployment
@@ -5,6 +5,7 @@
   "nav.composition.label": "Navigation style",
   "nav.composition.sidebar": "Sidebar",
   "nav.composition.bar": "Menu bar",
+  "site.label": "Website",
   "language.label": "Language",

$ git diff --numstat 106d54e -- deployment
1       0       deployment/i18n/en-001.json
```

```text
$ git diff --stat 106d54e..HEAD
 84 files changed, 6166 insertions(+), 573 deletions(-)

$ git diff --name-status 106d54e..HEAD   →  A 48, D 7, M 28, R086 1
   .docs/**                 47   (46 added + the renamed architecture document)
   platform paths           29   (27 modified + 2 added)
   .documents/**             8   (7 deleted + 1 detected as a rename to .docs/01-architecture/architecture.md)
   deployment/**             1   (the dictionary key)
```

The `R086 .documents/architecture.md -> .docs/01-architecture/architecture.md` row is Git's rename detection describing one retirement and one scaffold restore; `.documents/` itself has zero tracked files at `HEAD`, which is the requirement. Neutrality holds: no `en-au`/`en-ca`/`en-gb`/`en-us` locale, no `ashcombe`/`landscapes`/`cleaning`/`germany` asset or binding, and no transmitting integration entered the branch.

## 4. Section 10 Verification Gates

Run on the committed tree at `7311ce4`, with `$env:PLAYWRIGHT_BROWSERS_PATH = ".temp/uno-u03-browsers"`.

| # | Command | Exit | Raw summary |
| --- | --- | --- | --- |
| 01 | `pnpm test:bootstrap` | **0** | `fail 0`; `verify-bootstrap: OK - 19 required files present, 8 governance directories verified, licence verified, scratch/worktree exclusions confirmed, no legacy .documents/ or Hub/Spoke data, no credential or private-path leaks.` |
| 02 | `pnpm test:architecture` | **0** | `pass 24`, `fail 0` |
| 03 | `node --test tests/deployment/node26-security-floor.test.mjs` | **0** | `pass 31`, `fail 0` |
| 04 | `pnpm test:boundaries` | **0** | `boundary check: 177 files, 516 resolved edges, 0 violations` |
| 05 | `pnpm test:docs` | **0** | `pass 4`, `fail 0` |
| 06 | `pnpm lint` | **0** | `eslint .` — no findings |
| 07 | `pnpm typecheck` | **0** | `tsc --noEmit` — no findings |
| 08 | `pnpm test` | **1** | `Test Files 5 failed \| 78 passed (83)`, `Tests 10 failed \| 1997 passed (2007)` — see §5 |
| 09 | `pnpm build` | **0** | `✓ Compiled successfully in 501ms`; static and dynamic routes emitted |
| 10 | `pnpm test:bundle:privacy` | **0** | `result: PASS (no environment name, credential, private address or operator destination in the client bundle)`; `fail 0` |
| 11 | `node scripts/verify-u07-function-inputs.mjs` | **0** | `verify-u07-function-inputs: 6 passed, 0 failed` |
| 12 | `pnpm test:http` | **0** | `verify-u01-http: 162 passed, 0 failed`; `verify-u01-http: OK - the English demonstration page served correctly over real HTTP.` |
| 13 | `pnpm test:contact` | **0** | `verify-u05-request-integrity: 40 passed, 0 failed` |
| 14 | `pnpm test:extension` | **0** | `verify-u04-module-extension: 53 passed, 0 failed` |
| 15 | `pnpm test:contact:states` | **0** | `verify-u05-enabled-states: 97 passed, 0 failed` |

**Gate 12 is the proof this work order exists for.** The same `scripts/verify-u01-http.mjs` that reported `758 passed` on the nine-Site platform reports **`162 passed, 0 failed`** here, with every check named after the neutral Site:

```text
PASS  the Website Directory lists each declared Site Home exactly once
PASS  foundation/main: theme control answers 303
PASS  foundation/main: theme control returns to the same Page
PASS  foundation/main: layout control answers 303
PASS  foundation/main: rail control answers 303
PASS  foundation/main: nav control answers 303
PASS  foundation/main: language control answers 303
PASS  foundation/main: language control records its cookie
PASS  /en-001 serves the committed starter root
PASS  /en returns one explicit redirect
```

That is `WO-LTW-005a`'s derivation working across lineages: the preference-control target resolved to the entry Site, and the tightened directory guard passed with one declared Home and one rendered link.

**Gate 14 was red on the first pass and green on the second, and the difference was mine.** The extension gate asserts the committed deployment tree is clean *before* it mutates it; my first run had the dictionary edit still uncommitted, so it reported `failed: the committed deployment tree is clean before the gate (M deployment/i18n/en-001.json)`. §7.7 requires committing the synced tree first, which I had not yet done. After `7311ce4` the same gate reports `53 passed, 0 failed`. No code changed to fix it.


## 5. Blocker — `pnpm test`: Ten Declaration-Shape Assertions Outside the Whitelist

`pnpm test` fails, on the committed tree, with ten failures in five files. None is a platform regression; every one asserts the **nine-Site demonstration's committed topology** against the neutral installation's declarations.

| Test file | Failing test | Assertion |
| --- | --- | --- |
| `tests/unit/efs-manifest-graph.test.ts:232` | accepts exactly the committed one-Entity topology | `expected [ 'main' ] to deeply equal [ 'main', 'germany' ]` |
| `tests/unit/efs-uno-published-page.test.ts:427` | plans public discovery, robots and sitemap from the same authority | `expected { …(3) } to be undefined` (expects three declared Sites) |
| `tests/unit/uno-discovery-isolation.test.ts:211` | baseline: the plan, the sitemap and one Page all answer from the copy | `expected 3 to be greater than 100` (cost assertion sized for the 149-Page demonstration) |
| `tests/unit/uno-discovery-isolation.test.ts:271` | applies visibility to a prefixed Site's Page | needs a prefixed Site; the neutral declares none |
| `tests/unit/uno-discovery-isolation.test.ts:351` | separates Sites that share one authority | `expected 'not-served' to be 'served'` (needs two Sites) |
| `tests/unit/uno-media-address.test.ts:80` | resolves a prefixed Site's Home at its own address | `expected 'serving:publication-refused' not to be 'serving:publication-refused'` |
| `tests/unit/uno-serving-qualified-authority.test.ts:47` | answers on the origin the deployment states | `expected 'not-served' to be 'served'` |
| `tests/unit/uno-serving-qualified-authority.test.ts:58` | publishes discovery and the sitemap under the stated origin | `expected 'unavailable' to be 'planned'` |
| `tests/unit/uno-serving-qualified-authority.test.ts:108` | reads an authored entry that is not the first binding | `expected false to be true` (the entry names `germany`) |
| `tests/unit/uno-serving-qualified-authority.test.ts:120` | names nothing when several Sites are declared and no entry is authored | `expected { facetId: 'foundation', …(4) } to be undefined` |

### Why this is not fixable inside `WO-STD-005`

1. **They predate the work order.** All five files are byte-identical in both lineages — none appears in the platform-vs-neutral delta — and the baseline copies at `106d54e` already carry the same assertions:

   ```text
   $ git show 106d54e:tests/unit/efs-manifest-graph.test.ts | Select-String "germany"
   232: expect(foundation!.sites.map((candidate) => candidate.id)).toEqual(["main", "germany"]);

   $ git show 106d54e:tests/unit/uno-serving-qualified-authority.test.ts | Select-String "first binding"
   105: it("reads an authored entry that is not the first binding", () => {
   106:   const declaration = { ...selection(), default: { facetId: "foundation", siteId: "germany" } };
   ```

   The neutral manifest declares one Site (`foundation/main`) and no prefixed Site, so a suite that expects `germany` was already red on `template/neutral` before any file was synced by this branch.

2. **No whitelisted file can change the outcome.** The five suites are outside the 29-path list, so they may not be edited. The declarations they read (`deployment/efs/manifest.json`, `deployment/uno.config.json`) are frozen by §5/§8 — adding a second Site or a prefix would destroy the neutrality this work order exists to preserve. The synced files that do affect this behaviour are the platform's own and must remain byte-identical.

3. **They are green on the platform.** `EXEC-004-r0` and `EXEC-005a-r0` recorded `83 files / 2007 tests` passing on the nine-Site lineage; the ten failures appear only where the nine-Site declaration is absent.

`WO-STD-005` §14 names this case verbatim — *"Any Section 10 verification script fails due to an unexpected multi-Site demo assumption outside `scripts/verify-u01-http.mjs`"* — so execution halts here rather than editing a test to fit the answer.

## 6. Single-Site Runtime Proof (Independent of the Gate)

A clean loopback production server (`next start`, `Host: uno-starter.example`, ephemeral port, stopped afterwards) was read directly:

```text
readiness: 200 on /
/en-001            -> status 200, uno-sites__disclosure=0, uno-sites=0
/en-001/about      -> status 200, uno-sites__disclosure=0, uno-sites=0
/en-001/components -> status 200, uno-sites__disclosure=0, uno-sites=0
GET / -> status 200, declared Site Home links=1 ["https://uno-starter.example/en-001"]
GET / -> approved SOURCE_URL anchors=2
server stopped
```

Three pages, HTTP `200`, **zero** `uno-sites__disclosure` and zero `uno-sites` markup: the header Site switcher is omitted automatically because `planUnoSiteSwitch` answers `site-switch:single-site` with fewer than two proven candidates. `GET /` advertises exactly **one** declared Site Home alongside the two approved repository anchors — `AUD-M02-02`'s property, observed on the neutral installation rather than inferred from the platform.


## 7. Escalation to MCA (`Tier 1`) — per §14

**Halt condition met:** a Section 10 gate fails because of a multi-Site demonstration assumption in files outside the whitelist. Nothing was patched, skipped, tagged or filtered to change the verdict.

**Achieved and verified:** platform parity (empty diff outside `deployment/`/`.docs/`), `.documents/` retired, `.docs/` scaffold synced, one-key neutral dictionary delta, 14/15 gates green, and the neutral runtime proof in §6.

**Blocked:** `pnpm test` (`10 failed / 1997 passed`) cannot go green without touching one of two frozen surfaces.

| Option | Shape | Consequence |
| --- | --- | --- |
| **A (recommended)** | Bounded follow-on (`WO-LTW-005b`) making these five suites derive their expectations from the committed declarations — the same generic-derivation pattern `WO-LTW-005a` applied to `verify-u01-http.mjs` — landed on **both** lineages so parity survives | Durable: the suites then prove any installation, demo or neutral; small reviewable diff; unblocks `WO-STD-005` on a re-run |
| B | Add the five files to this work order's whitelist and rewrite them neutral-side only | **Breaks the empty platform diff** (§9 first criterion), i.e. abandons the parity invariant this work order exists to establish |
| C | Record a scoped waiver for `pnpm test` on the neutral lineage at Gate 3, enumerating these ten failures as declaration-shape assertions | Fastest, but ships a red suite inside the template consumers adopt, and normalises a red gate |
| D | Re-baseline `template/neutral` from a declaration-consistent commit | No such commit exists; it would discard the Gate 2 platform |

Until MCA rules, `WO-STD-005` cannot reach Stage 5: §9 requires all fifteen gates at exit `0`, and `C-2` requires `REV` to verify this branch in place.

## 8. Hygiene

- Working tree clean at `7311ce4` (`git status --short` empty); this report is the only path added afterwards.
- `.temp/uno-u03-browsers` preserved untouched; the run's scratch directory, gate logs and the loopback probe were deleted before submission.
- No `git push`, tag, deployment or transmitting integration; no `git worktree`; no destructive Git operation. `template/neutral`, `main` and `work/uno-assurance` are untouched, and `C-2` is honoured — this branch is never merged into `work/uno-assurance`.

## 9. NEXT-AGENT HANDOFF

```markdown
### NEXT-AGENT HANDOFF
* **Current Stage:** Stage 4: Implementation (HALTED — Section 10 gate 08 red, escalated per §14)
* **Target Role:** Master Chief Architect (MCA - Tier 1) for the §14 ruling
* **Active Work Order:** WO-STD-005-neutral-template-sync
* **Target Branch:** wo/005-neutral-template-sync (independent lineage; NEVER merge into work/uno-assurance — C-2)
* **Base Commit SHA:** 106d54ef8ed3315432265e8892ad12d235d43d25
* **Head Commit SHA:** 7311ce4042ef0f3d0cd05099fea8ed78f9c9adc2 (implementation; this report follows)
* **Platform Source SHA:** d9186517740fb886c80cb2696f1c0f443964cdfe (work/uno-assurance, unmoved)
* **Artefacts Produced:**
  * synchronised neutral tree at 7311ce4 (29 platform paths, 47 .docs paths, 8 .documents retirements, 1 dictionary key)
  * `.docs/03-execution/reports/EXEC-005-r0.md`
* **Local Verification Status:**
  * 14 / 15 gates PASS (exit 0): bootstrap, architecture, node26-security-floor, boundaries (177/516/0), docs, lint, typecheck, build, bundle-privacy, function-inputs, **test:http 162/0**, contact 40/0, extension 53/0, contact-states 97/0
  * Gate 08 `pnpm test` FAIL (exit 1): `10 failed | 1997 passed` — five suites asserting the nine-Site committed topology; byte-identical at 106d54e; outside the §5 whitelist
  * Parity: `git diff d9186517 -- :!deployment :!.docs :!ashcombe-*.svg` = 0 bytes; `git ls-files .documents` empty; `public` = 2 neutral marks; `deployment` = 12 paths with exactly `+ "site.label": "Website"` vs 106d54e
  * Runtime: `/en-001`, `/en-001/about`, `/en-001/components` = 200 with `uno-sites__disclosure=0`; `GET /` = 1 declared Site Home + 2 SOURCE_URL anchors
* **Required Next Action:** MCA rules on the §5/§14 conflict (recommended Option A: a bounded `WO-LTW-005b` making the five suites derive expectations from the committed declarations on **both** lineages). On that ruling, `EX` re-runs gate 08 (re-syncing any path the platform change touches), then hands to `REV — Tier 2` for Stage 5 closure review under `C-2` (verify this branch in place; retain it for Gate 3 `AUD-M03-gate3.md` and Owner fast-forward of `template/neutral`).
```

**One correction, disclosed.** My first attempt inserted the dictionary key by line number and landed it one position early, adding a stray blank line. The file was restored from `d9186517` instead (`git checkout <platform-sha> -- deployment/i18n/en-001.json`, explicitly permitted by §7.4), which is why the final delta is exactly one insertion with no deletions. Nothing else was affected.
