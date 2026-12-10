# Execution report — distribution closed, one family of harness defects found and cured

**Technical revision `51aa6be`** (`work/uno-assurance`). `deployment/` equals candidate
`c2c1d638dc9db63c36e53b885b48db66224c024c` apart from the three authorized dictionary renames, proved by digest and by tree identity rather than by
name patterns.

**The distribution verdict is in: `1465 passed, 0 failed, 1 skipped` at `8567f98`**, payload digest
`58eb3c1021097fbadf327c9203df260ac6b2bc9ae2db26281c93f5cb04c8a87c`. The workstream that has been open since `49f3ec5` is closed.

Qualification is not complete: the hosted Baseline at `f77840e` failed at the U03 published‑Pages step, and §7 says exactly why and what cures it.

## 1. One family of defects, not five separate ones

Every failure this cycle had the same shape: **a gate addressed the installation by something other than the authority it declares, and then read the
refusal document as a product failure.**

| Gate | What was being measured | Cure |
|---|---|---|
| Baseline step 39 (responsive) | the refusal — `404`, *Page not found*, no rail, `toggle: 0` — so a click waited 30 s for a control that could not exist | navigate at the declared authority; port in the resolver |
| `verify-u03-http` (103/32 in CI) | 32 refusals: `fetch` cannot set `Host`, so every request went to `127.0.0.1:<port>` | `node:http`, naming the reserved origin |
| R6 installed geometry (12 failures) | the same refusal, with the port in the address | navigate at the authority |
| `verify-u03-published-http` | a **historical digest pin** on a declaration `M5.5` legitimately rewrote | semantic proof; historical digest kept as evidence |
| sitemap `exactly three addresses` (3 gates) | the neutral starter's count against a 149‑Page installation | derived from the committed declaration |

## 2. Step 39: the document was measured before any selector was touched

| Address the browser was given | Status | Title | Frame | Rail | Toggle |
|---|---|---|---|---|---|
| `http://uno-starter.example:<port>/en-001` (the gate's form) | `404` | *Page not found* | `null` | absent | `0` |
| `http://uno-starter.example/en-001` (port in the mapping) | `200` | *Foundation Uno* | `narrow` | present | `1` |

A port is part of an authority, the installation compares `Host` exactly, and `uno-starter.example:4173` is not `uno-starter.example`. The selector was
right and the address was wrong. **A second defect in the same gate: it hid its own evidence** — the click threw, `main()` rejected, and 44 assertions
already made were never printed. It now asserts the shell renders the toggle before using it, skips the interactions if it does not, and prints its
report even when a hard failure ends the run. **`pnpm test:responsive` → 1227 passed, 0 failed, 124 cells.**

## 3. Downstream U03 HTTP: reached for the first time, cured

`verify-u03-http` failed **103 passed, 32 failed** in CI and reproduced locally: `fetch` cannot set `Host`, so every request arrived addressed to the
loopback socket. It now uses `node:http` and names the reserved origin. Its sitemap assertion also demanded *exactly three addresses* against a 149‑Page
installation; the expectation is now derived from the committed declaration. **→ 135 passed, 0 failed.**

## 4. Ownership: two fail-closed reasons, both proved, nothing weakened

`descendsFrom()` refuses in two ways — a pid the platform cannot describe (`unknown-ancestry`) and a walk that exhausts its bound
(`ancestry-too-deep`). The live outsider oracle demanded the first exactly, while CI's own ancestry is deep enough to produce the second, so a correct
refusal was scored as a failure. The oracle now accepts **either refusal** at the `ownership` layer for the live probe only, and each reason is proved
deterministically: `descendsFrom(0, <live pid>)` → `unknown-ancestry`, and `descendsFrom(<live pid>, <grandparent>, 0)` → `ancestry-too-deep`. The
bound is not raised and an unknown owner is not accepted.

## 5. Fixture preflight: from name patterns to the candidate's own bytes

A residue‑name scan cannot see a **modified existing declaration** left by a cancellation. The preflight now also requires
`git status --porcelain -- deployment public` to be empty, so a modified, deleted or untracked path in either root is refused. Authored locales are not
filtered by name — they are committed, so they pass. Current tree: `clean: true`, `candidateExact: true`, 177 files. `F5` runs this preflight before

## 6. Distribution: the terminal verdict

`pnpm test:distribution` at `8567f98`, tree clean — **`1465 passed, 0 failed, 1 skipped`**, digest `58eb3c10…`.

| Class (historical count) | Verdict | Evidence |
|---|---|---|
| adopter media (3) + plate (1) | **pass** | `page/theme/platform media serves the adopter's exact bytes`; `the declared original plate is served before retirement with its content type and exact bytes`; `the removed plate is no longer served through its declared locator` |
| locale + navigation (12) | **pass** | every generation's locale and navigation assertions green |
| R6 geometry (12) | **pass** | `the active record carries all six identity fields`, `the installation declares the host it answers on`, the browser submissions, the redirect and the restore |
| ownership (1) | **pass** | the outsider refusal plus both deterministic reason proofs |
| release identity | **pass** | `a divergent checkout of the same commit packages the same payload` and `states the same metadata` |

The single skip is named and is a platform limitation, not a suppressed check: `U06_CONFINE a payload file that is a link is refused naming the file —
this platform refused to create a link`. Windows will not create a symbolic link without elevation; the refusal is still asserted wherever one can
exist.

## 7. `verify-u03-published-http`: what is fixed, and the one blocker left

This gate had never run past its own preflight: it pinned `deployment/uno.config.json` to a **historical digest**, and `M5.5` had legitimately
rewritten that file when it activated the Toronto Site. A hash cannot tell an authorised change from an unauthorised one — the gate already said so
about the manifest — so `SELECTION` is now proved the way the manifest is: it must declare the origin and preferences the gate reads (both the
version‑1 and version‑2 forms), its historical digest is retained as evidence, and byte-exactness after the fixture is proved against a digest captured
at process start.

That change is verified by what happened next: the semantic check passes, `INFO … historical digest … retired` prints, and the gate now walks its
entire committed‑starter HTTP phase — including `DURABLE_FAMILY_MEDIA occurrence 0/1/2 is the exact owned bytes`, `HEAD agrees with GET`, and all seven
denial cases — before reaching the browser.

**The blocker, stated exactly.** The browser phase navigates the **loopback address**, so requests arrive as `127.0.0.1:<port>` and the installation
refuses them: `/en-001 @ desktop 1280x720` reads *Page not found*. The gate also carries a deliberate safety guard — *"the browser proof only navigates
a loopback origin"* — which must not be weakened, and that is exactly why the authority‑mapping cure used elsewhere does not transfer. The cure that
keeps both properties is Playwright **request interception** setting `host` while the URL stays loopback. I tried the mapping first and **reverted it**
when it tripped the guard, which was the guard doing its job. The fix belongs in the next cycle, tested, not guessed.

## 8. Measured state

| Gate | Revision | Result |
|---|---|---|
| Distribution | `8567f98` | **1465 passed, 0 failed, 1 skipped** — digest `58eb3c10…` |
| Responsive | `f77840e` | **1227 passed, 0 failed, 124 cells** |
| U03 HTTP | `51aa6be` | **135 passed, 0 failed** |
| F5 | `8567f98` | **787 passed, 0 failed**, fail‑closed preflight in front |
| Unit · architecture | `24c7e7d`…`51aa6be` | 1997/0 · **47/0** |
| Lint · typecheck · build | `51aa6be` | clean · clean · `exit 0`, sitemap and robots **Dynamic** |
| Fixture preflight | `51aa6be` | `clean: true`, `candidateExact: true`, 177 files |
| `verify-u03-published-http` | `51aa6be` | preflight and the whole HTTP/media phase pass; **browser phase blocked** (§7) |
| Hosted | `f77840e` | **Bootstrap `48460151848` success**; **Baseline `48460151870` failed** at the U03 published‑Pages step — a gate masked behind step 39 for several cycles |

## 9. Remaining

1. **The U03 browser phase** — Playwright request interception setting `host`, with the loopback guard intact, then both sitemap constants it still
   carries re‑checked.
2. **Both‑host Baseline/Bootstrap on one final technical SHA**, to replace the step‑39 and U03 failures with real runs.
3. **A distribution run at that final SHA.** The verdict belongs to `8567f98`; commits after it are gate scripts only — not part of the served product —
   but they *are* part of the packaged payload, so the new digest is owed a run rather than inferred.
4. Regional dictionary selection/completeness/diagnostics as their own proof, and the explicit cold/warm measurement kept separate from the correctness
   watchdog.

Workspace: `work/uno-assurance` at `51aa6be`; `deployment/` equal to `c2c1d63` except the three authorized dictionary renames and proved to be the
candidate's own tree; scratch in `.temp/` (`dist2.log` = exact `49f3ec5` evidence, `dist7.log` = the 13‑failure run that located R6, `dist9.log` = the
terminal distribution verdict, `resp3.log` / `u03e.log` / `u03pubB.log` = the cured and blocked U03 gates, and three `probe-*.mjs` installed probes).

its first assertion and fails closed.
