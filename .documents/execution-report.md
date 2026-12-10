# Execution report — distribution closed, three gate defects cured at the document

**Technical revision `f77840e`** (`work/uno-assurance`). `deployment/` equals candidate
`c2c1d638dc9db63c36e53b885b48db66224c024c` apart from the three authorized dictionary renames, proved by digest and by tree identity rather than by
name patterns. **The distribution gate returned a terminal verdict: `1465 passed, 0 failed, 1 skipped` at `8567f98`** — the workstream open since
`49f3ec5` is closed. Qualification is not finished: the hosted Baseline is running at `f77840e`, and one payload digest is owed (§7).

Three gate defects were cured this cycle and they were **one family**: a harness addressing the installation by something other than the authority it
declares, and then reading the refusal as a product failure.

| Defect | What was actually being measured | Cure |
|---|---|---|
| Hosted Baseline step 39 (responsive) | the refusal document — `404`, *Page not found*, no rail, `toggle: 0` — so a click waited 30 s for a control that could not exist | navigate at the declared authority; map the host to the loopback port |
| `verify-u03-http` (103/32 in CI) | 32 refusals: `fetch` cannot set `Host`, so every request was addressed to `127.0.0.1:<port>` | `node:http`, naming the reserved origin |
| R6 installed geometry (12 failures) | the same refusal, with the port in the address | navigate at the authority; the port stays in the resolver |

## 1. Step 39: the document was measured before any selector was touched

| Address the browser was given | Status | Title | Frame | Rail | Toggle |
|---|---|---|---|---|---|
| `http://uno-starter.example:<port>/en-001` (the gate's form) | `404` | *Page not found* | `null` | absent | `0` |
| `http://uno-starter.example/en-001` (port in the mapping) | `200` | *Foundation Uno* | `narrow` | present | `1` |

A port is part of an authority, the installation compares `Host` exactly, and `uno-starter.example:4173` is not `uno-starter.example`. The selector was
right and the address was wrong. **A second defect: the gate hid its own evidence** — the click threw, `main()` rejected, and 44 assertions already made
were never printed. It now asserts the shell renders the rail toggle before using it, skips the interactions if it does not, and prints its report even
when a hard failure ends the run. **`pnpm test:responsive` → 1227 passed, 0 failed, 124 cells.**

## 2. Downstream U03: the same family, reached for the first time

With step 39 gone the hosted suite reached gates it had never reached. `verify-u03-http` failed **103 passed, 32 failed**, reproduced locally: `fetch`
cannot set `Host`, so every request arrived addressed to the loopback socket and the installation answered with refusals. It now uses `node:http` and
names the reserved origin. Its sitemap assertion also demanded **"exactly three addresses"** — the neutral starter's count — against an installation
publishing 149 Pages; the expectation is now derived from the committed declaration, so a sitemap cannot pass by merely being the right length.
**→ 135 passed, 0 failed.**

## 3. Ownership: two fail-closed reasons, both proved, nothing weakened

`descendsFrom()` refuses in two ways: a pid the platform cannot describe (`unknown-ancestry`) and a walk that exhausts its bound
(`ancestry-too-deep`). The live outsider oracle demanded the first exactly, and CI's own ancestry is deep enough to produce the second — so a correct
refusal was scored as a failure. The oracle now accepts **either refusal** at the `ownership` layer for the live probe only, and each reason is proved
deterministically:

| Proof | Result |
|---|---|
| a pid the platform cannot describe | `descendsFrom(0, <live pid>)` → `unknown-ancestry` |
| a walk that exhausts its bound | `descendsFrom(<live pid>, <grandparent>, 0)` → `ancestry-too-deep` |

## 5. Distribution: the terminal verdict

`pnpm test:distribution` at `8567f98`, tree clean — **`1465 passed, 0 failed, 1 skipped`**, payload digest
`58eb3c1021097fbadf327c9203df260ac6b2bc9ae2db26281c93f5cb04c8a87c`.

| Class (historical count) | Verdict | Evidence in the run |
|---|---|---|
| adopter media (3) + plate (1) | **pass** | `page/theme/platform media serves the adopter's exact bytes`; `the declared original plate is served before retirement with its content type and exact bytes`; `the removed plate is no longer served through its declared locator` |
| locale + navigation (12) | **pass** | every generation's locale and navigation assertions green |
| R6 geometry (12) | **pass** | `the active record carries all six identity fields`, `the installation declares the host it answers on`, the browser submissions, the redirect and the restore |
| ownership (1) | **pass** | the outsider refusal plus both deterministic reason proofs |
| release identity | **pass** | `a divergent checkout of the same commit packages the same payload` and `states the same metadata` |

The single skip is named and is a platform limitation, not a suppressed check: `U06_CONFINE a payload file that is a link is refused naming the file —
this platform refused to create a link`. Windows will not create a symbolic link without elevation, so the fixture cannot exist here; the refusal is
still asserted wherever a link can be created.

## 6. Measured state

| Gate | Revision | Result |
|---|---|---|
| Distribution | `8567f98` | **1465 passed, 0 failed, 1 skipped** — digest `58eb3c10…` |
| U03 HTTP | `f77840e` | **135 passed, 0 failed** |
| Responsive | `f77840e` | **1227 passed, 0 failed, 124 cells** |
| F5 | `8567f98` | **787 passed, 0 failed**, fail-closed preflight in front |
| Unit · architecture | `24c7e7d`/`f77840e` | 1997/0 · **47/0** |
| Lint · typecheck · build | `f77840e` | clean · clean · `exit 0`, sitemap and robots **Dynamic** |
| Fixture preflight | `f77840e` | `clean: true`, `candidateExact: true`, 177 files |
| Hosted | `f77840e` | **Bootstrap `48460151848` success**; **Baseline `48460151870` running** at the time of writing |

## 7. Remaining

1. **Baseline `48460151870` outcome at `f77840e`** — it is the run that proves step 39 and the U03 defect are gone on both hosts.
2. **A distribution run at `f77840e`.** The verdict belongs to `8567f98`; the only later commit is the U03 gate script, which is not part of the served
   product (no Page, route, declaration or asset changed) but *is* part of the packaged payload. The behaviour is identical; the new payload digest is
   owed a run of its own rather than inferred.
3. Regional dictionary selection/completeness/diagnostics as their own proof, and the explicit cold/warm measurement kept separate from the correctness
   watchdog.

Workspace: `work/uno-assurance` at `f77840e`; `deployment/` equal to `c2c1d63` except the three authorized dictionary renames, proved to be the
candidate's own tree; scratch in `.temp/` (`dist2.log` = exact `49f3ec5` evidence, `dist7.log` = the 13-failure run that located R6, `dist9.log` = the
terminal verdict, `resp3.log` and `u03e.log` = the two cured gates, and the three `probe-*.mjs` installed probes).


The bound is not raised, an unknown owner is not accepted, and every other case still demands its exact reason.

## 4. Fixture preflight: from name patterns to the candidate's own bytes

A residue-name scan cannot see a **modified existing declaration** left by a cancellation. The preflight now also requires
`git status --porcelain -- deployment public` to be empty: a modified, deleted or untracked path in either root is residue that would silently change
what the gate proves. Authored locales are not filtered by name — they are committed, so they are part of the candidate and pass. Current tree:
`clean: true`, `candidateExact: true`, 177 files.
