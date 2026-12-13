---
id: EXEC-005a-r0
work_order: WO-LTW-005a
class: Lightweight
status: Submitted for Closure Review
milestone: M-03
branch: wo/005a-generic-http-preference-control-target
rework_cycle: 0
base_commit: 088d3c915bf9f296eb11e1e7a95c00ddbb068406
head_commit: 088d3c915bf9f296eb11e1e7a95c00ddbb068406
updated_by: EX-Tier3
---

# Execution Report — EXEC-005a-r0

**Work Order:** `WO-LTW-005a` — Derive Preference-Control HTTP Gate Target Generically & Tighten Directory Guard
**Branch:** `wo/005a-generic-http-preference-control-target`
**Scope:** two edits inside `scripts/verify-u01-http.mjs` and this report. Nothing else in the repository was touched.

> **Outcome:** both instructions are implemented and all seven Section 10 gates exit `0`, including `pnpm test:http` at **`758 passed, 0 failed`** (unchanged assertion count — no check was removed, relaxed or skipped). The gate now names no Site: `git grep -E "(demo-1|demo-2|landscapes|cleaning|germany|ashcombe)"` over the script returns **zero** matches, and the `siteHomeLinks.length === 0 ||` bypass is gone.

## 1. Pre-Flight and Identity

`REV-003-P1` requires the branch to exist and to be confirmed **before** any file is edited, because two earlier Executor runs committed while the shared branch was checked out.

```text
$ git switch -c wo/005a-generic-http-preference-control-target 088d3c915bf9f296eb11e1e7a95c00ddbb068406
Switched to a new branch 'wo/005a-generic-http-preference-control-target'
$ git branch --show-current
wo/005a-generic-http-preference-control-target
$ git rev-parse work/uno-assurance
088d3c915bf9f296eb11e1e7a95c00ddbb068406    # unmoved for the whole run
$ git status --short
(clean)
```

| Field | Value |
| --- | --- |
| Branch | `wo/005a-generic-http-preference-control-target` |
| Branch base / verification target | `088d3c915bf9f296eb11e1e7a95c00ddbb068406` (Stage 3 review head) |
| `WO-LTW-005a` frontmatter `base_commit` (for reference) | `284a4387323825fb3c49c97b48910d462f067837` (Stage 2 planning head) |
| `work/uno-assurance` at run time | `088d3c9`, unmoved |

The two SHAs differ by design: `284a438` is the Stage 2 planning commit the work order was authored against, `088d3c9` is the accepted head this branch was cut from, per the Stage 3 handoff and `REV-M02-stage3` cross-cutting condition 1.

## 2. Change 1 — the Directory Guard No Longer Short-Circuits (`AUD-M02-02`)

`checkHomePage`'s completeness assertion began with `siteHomeLinks.length === 0 ||`, which made the *whole* assertion pass whenever the introduction rendered no directory links. On an installation that declares Sites but whose `GET /` emitted none, that bypass hid exactly the regression the assertion exists to catch.

```diff
   check(
     "the Website Directory lists each declared Site Home exactly once",
-    siteHomeLinks.length === 0 ||
-      (uniqueSiteHomeLinks.size === siteHomeLinks.length &&
-        missingSiteHomeLinks.length === 0 &&
-        siteHomeLinks.length === declaredHomes.size),
+    uniqueSiteHomeLinks.size === siteHomeLinks.length &&
+      missingSiteHomeLinks.length === 0 &&
+      siteHomeLinks.length === declaredHomes.size,
     `rendered=${siteHomeLinks.length} unique=${uniqueSiteHomeLinks.size} declared=${declaredHomes.size} missing=${missingSiteHomeLinks.length}`,
   );
```

The three-way conjunction is now unconditional, and it stays correct across every declaration shape the product supports:

- **9-Site demonstration** — `rendered=9 unique=9 declared=9 missing=0` → passes, and `test:http` reports `PASS the Website Directory lists each declared Site Home exactly once`.
- **1-Site version-2 starter** — the directory plans `1` entry and `declaredHomes.size` is `1`, so `1 === 1 && 1 === 1 && 0 === 0` → passes. This is the state `AUD-M02-03(a)` already recorded as green on `template/neutral` (`106d54ef`).
- **Legacy version-1 authority** — no bindings, so `declaredHomes.size === 0` and `/` emits none: `0 === 0 && 0 === 0 && 0 === 0` → passes, exactly as the work order specifies.

## 3. Change 2 — the Preference-Control Target Is Derived (`C-1`)

The control proof was pinned to one demonstration: `controlPage = "/demo-2/en-001/about"` and `controlSite = "cleaning/ww"`, with the language row hardcoding `en-001` in the address *and* the expected cookie value. Any installation that renamed, re-prefixed or removed that Site would have failed this gate for a reason that has nothing to do with preferences.

A module-level `selectPreferenceControlTarget({ manifest, siteAddresses, presentation })` now answers the same question from the three declarations the gate already reads, and `main()` destructures its result where the two constants used to be:

```js
const { controlSite, controlPage, controlLocale } = selectPreferenceControlTarget({
  manifest,
  siteAddresses,
  presentation,
});
```

**Selection rules, in order.** Each step reads a declaration and invents nothing:

1. **No bindings → the legacy single-Site shape.** `siteAddresses.sites` absent or empty means there is no Site to choose between, so the helper answers `{ controlSite: "default", controlPage: "/en-001/about", controlLocale: "en-001" }` — precisely the fallback `C-1` prescribes.
2. **Every control must be live.** A Site qualifies only when its `site.config.json` entry declares `theme === "auto"`, `modeChooser === true` and a non-null `layout`; otherwise the proof would assert a control the visitor cannot see.
3. **It must be bound and must publish a Page.** The Site needs a binding in `uno.config.json` and a `published` route in its manifest entry, read in its `defaultLocale`. A Page is preferred in this order: `about`, then any published non-Home Page, then Home itself.
4. **A prefixed Site wins.** `candidates.find((c) => c.prefix !== "") ?? candidates[0]` — the regression being proved is a *prefixed* Site answering a Site-local redirect, so a prefix is worth more to this proof than an unprefixed Site. Order otherwise follows the presentation's own authored order, so the choice is deterministic and cannot drift with array position in the manifest.
5. **Address assembly.** `binding.pathPrefix` is stripped of any trailing `/` (declarations spell it slash-delimited), the locale is lowercased, and a Home Page contributes `${prefix}/${locale}` with **no** `/home` segment.

`C-1` compliance, clause by clause:

| `C-1` requirement | Implementation |
| --- | --- |
| Strip any trailing `/` from `binding.pathPrefix` | `String(binding.pathPrefix ?? "").replace(/\/$/u, "")` |
| Omit the `/home` segment when falling back to Home | `routePath === "" ? `${prefix}/${locale}` : `${prefix}/${locale}/${routePath}`` |
| Clean legacy-v1 fallback (`default`, `/en-001/about`, `en-001`) when `siteAddresses?.sites` is absent | `singleSite` constant returned when `bindings.length === 0` |

The language row follows the derived locale instead of the literal, in the address and in the expected cookie value:

```diff
-      ["language", `/uno-language/en-001${controlPage}`, "uno-language", "en-001"],
+      ["language", `/uno-language/${controlLocale}${controlPage}`, "uno-language", controlLocale],
```

**Observed selection on the 9-Site demonstration.** Presentation order places `foundation/main` first, but it has no prefix; the first prefixed Site that declares every control and publishes `about` is `foundation/germany` (`/germany/`, `en-001`). The run selected it and all five controls proved their properties under that Site:

```text
PASS  foundation/germany: theme control answers 303
PASS  foundation/germany: theme control returns to the same Page
PASS  foundation/germany: layout control returns to the same Page
PASS  foundation/germany: rail control returns to the same Page
PASS  foundation/germany: nav control returns to the same Page
PASS  foundation/germany: language control returns to the same Page
PASS  foundation/germany: language control records its cookie
PASS  foundation/germany: language control records nothing on a prefetch
```

Each control still asserts all eight properties — GET records nothing, GET writes no cookie, `303`, same-Page `Location`, cookie recorded, prefetch records nothing, no protocol-relative target recorded, and `404` for an unserved target — so the count of control assertions is unchanged; only their subject moved from a named Site to a declared one.


## 4. Section 10 Verification Gates

All seven commands were run on this branch at `088d3c9` with the two edits in place.

| # | Command | Exit | Time | Raw summary |
| --- | --- | --- | --- | --- |
| 01 | `node --check scripts/verify-u01-http.mjs` | **0** | 0.2s | no output (syntax accepted) |
| 02 | `pnpm lint` | **0** | 7.4s | `eslint .` — no findings |
| 03 | `pnpm typecheck` | **0** | 1.8s | `tsc --noEmit` — no findings |
| 04 | `pnpm test` | **0** | 22.3s | `Test Files 83 passed (83)`, `Tests 2007 passed (2007)`, `Duration 22.87s` |
| 05 | `pnpm build` | **0** | 5.3s | compiled; static pages generated |
| 06 | `pnpm test:http` | **0** | 290.8s | `verify-u01-http: 758 passed, 0 failed`, `verify-u01-http: OK - the English demonstration page served correctly over real HTTP.` |
| 07 | `pnpm test:bootstrap` | **0** | 1.9s | `pass 23`, `fail 0`, `verify-bootstrap: OK - 19 required files present, 8 governance directories verified, licence verified, scratch/worktree exclusions confirmed, no legacy .documents/ or Hub/Spoke data, no credential or private-path leaks.` |

**`758 passed, 0 failed` is the same figure the gate reported before this change**, so nothing was traded away to make the new derivation pass: the two edits replaced hardcoded *values*, not assertions.

### Acceptance checks from §7.3 and §9

```text
$ git grep -n -E "(demo-1|demo-2|landscapes|cleaning|germany|ashcombe)" -- scripts/verify-u01-http.mjs
(no output — 0 matches)

$ git grep -n -F 'siteHomeLinks.length === 0' -- scripts/verify-u01-http.mjs
(no output — 0 matches)

$ git grep -n -F 'selectPreferenceControlTarget' -- scripts/verify-u01-http.mjs
scripts/verify-u01-http.mjs:331:function selectPreferenceControlTarget({ manifest, siteAddresses, presentation }) {
scripts/verify-u01-http.mjs:748:    const { controlSite, controlPage, controlLocale } = selectPreferenceControlTarget({
```

Before the change the same first grep returned three matches — the comment and both constants. The `germany` token in the report above is quotation of observed check output, not a literal in the script.

## 5. Why the Same File Serves Both Lineages

`WO-STD-005` will run this byte-identical script against a 1-Site neutral starter whose declarations are already committed at `106d54ef`. Neither the guard nor the selector needs a second code path, and this is argued from those declarations rather than by running the neutral lineage (which is `WO-STD-005`'s own verification):

- **Bindings.** `106d54ef:deployment/uno.config.json` declares `version: 2` with exactly one entry — `foundation/main`, origin `https://uno-starter.example`, no `pathPrefix`.
- **Controls.** That Site's `site.config.json` entry declares `theme: "auto"`, `modeChooser: true` and a layout, so it satisfies rule 2.
- **Page.** Its manifest entry publishes `home`, `about` and `components` in `en-001`, so rule 3 selects `about`.
- **Result.** One candidate, prefix `""`, locale `en-001`, `routePath` `about` → `{ controlSite: "foundation/main", controlPage: "/en-001/about", controlLocale: "en-001" }`, which is exactly the target the work order names for the neutral starter.
- **Guard.** `AUD-M02-03(a)` records that on `template/neutral` the directory plans `1` entry and the gate passes (`1 === 1`); with the bypass removed the conjunction is `1 === 1 && 1 === 1 && 0 === 0`.

The legacy path is not exercised by either lineage, which is why `C-1` asked for it explicitly: it is the branch a pre-version-2 adopter takes, and it returns the single-Site shape without reading any Site declaration at all.


## 6. Hygiene and Diff Surface

```text
$ git diff --stat 088d3c915bf9f296eb11e1e7a95c00ddbb068406..HEAD
 scripts/verify-u01-http.mjs | 95 ++++++++++++++++++++++++++++++++++++-----
 1 file changed, 86 insertions(+), 9 deletions(-)

$ git status --short
(clean apart from this report before it is committed)
```

- No `src/**`, `tests/**`, `deployment/**`, `docs/**`, `.github/**` or other `scripts/**` file was modified; this report is the only added path, per §5.
- No `git push`, tag, deployment, Vercel action or transmitting integration; no destructive Git operation; the gate contacted no destination outside loopback.
- `.temp/uno-u03-browsers` preserved untouched; the run's scratch directory and gate logs were deleted before submission (`wo005a` residue: `0`). `.temp/` is wholly ignored, so `git status --short` is the precise hygiene answer.

## 7. NEXT-AGENT HANDOFF

```markdown
### NEXT-AGENT HANDOFF
* **Current Stage:** Stage 4: Implementation (complete — 7/7 gates exit 0)
* **Target Role:** Reviewer (REV - Tier 2)
* **Active Work Order:** WO-LTW-005a-generic-http-preference-control-target
* **Target Branch:** wo/005a-generic-http-preference-control-target
* **Base Commit SHA:** 088d3c915bf9f296eb11e1e7a95c00ddbb068406
* **Head Commit SHA:** 088d3c915bf9f296eb11e1e7a95c00ddbb068406 (code state under test; branch HEAD adds `scripts/verify-u01-http.mjs` and this report)
* **Artefacts Produced:**
  * `scripts/verify-u01-http.mjs` (+86/−9)
  * `.docs/03-execution/reports/EXEC-005a-r0.md`
* **Local Verification Status:**
  * `node --check` 0; `pnpm lint` 0; `pnpm typecheck` 0; `pnpm test` 83 files / 2007 tests 0; `pnpm build` 0; `pnpm test:http` 758 passed / 0 failed; `pnpm test:bootstrap` 23/23 + `verify-bootstrap: OK`
  * demo identifier grep over the script: 0 matches; `siteHomeLinks.length === 0` bypass: 0 matches
  * control target derived as `foundation/germany` (`/germany/en-001/about`, `en-001`); all 5 controls passed same-Page `303`, cookie, prefetch and hostile-target properties
* **Required Next Action:** Stage 5 Closure Review: `git diff --name-only 088d3c9..HEAD` (expect exactly `scripts/verify-u01-http.mjs` and `.docs/03-execution/reports/EXEC-005a-r0.md`), re-run `pnpm test:http` independently to confirm `758 passed, 0 failed`, verify both `C-1` clauses against §3, then on `Closed` archive `WO-LTW-005a`, update `.docs/state-ledger.md`, fast-forward merge into `work/uno-assurance`, and hand off **WO-STD-005-neutral-template-sync** to `EX — Tier 3` per `REV-M03-stage3` condition `C-2` (independent neutral lineage branch `wo/005-neutral-template-sync` rooted at `106d54ef`; never merged into the multi-Site branch).
```

- **Any declaration that emits nothing while declaring something** — `0 === 1` → **fails closed**, which is the point of the change.
