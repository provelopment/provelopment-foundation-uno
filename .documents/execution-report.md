# Execution report — responsive authority cured, ownership reconciled, distribution running

**Technical revision `8567f98`** (`work/uno-assurance`). `deployment/` equals candidate
`c2c1d638dc9db63c36e53b885b48db66224c024c` apart from the three authorized dictionary renames, proved by digest and by tree identity rather than by
name patterns. **The distribution gate has now returned a terminal verdict at this revision: `1465 passed, 0 failed, 1 skipped`, payload digest
`58eb3c10…`.** Qualification is not complete — the hosted runs and two carried obligations remain (§5) — but the workstream that has been open since
`49f3ec5` is closed.

## 1. Hosted Baseline step 39: the document was a refusal, and the harness asked for it

The MCA's instruction was not to assume an arrival defect. The document was measured first, with the gate's own browser mapping, before anything was
changed:

| Address the browser was given | Status | Title | Frame | Rail | Toggle |
|---|---|---|---|---|---|
| `http://uno-starter.example:<port>/en-001` (gate's form: port in the address, mapping without one) | `404` | *Page not found* | `null` | absent | `0` |
| `http://uno-starter.example/en-001` (port in the mapping, authority in the address) | `200` | *Foundation Uno* | `narrow` | present | `1` |

So `.uno-rail__toggle-button` never appeared because the installation had served **its refusal document**: a port is part of an authority, the
installation compares `Host` exactly, and `uno-starter.example:4173` is not `uno-starter.example`. The selector was right; the address was wrong.

**Correction.** The gate now navigates at the declared authority and maps that host onto the loopback port (`--host-resolver-rules=MAP <authority>
127.0.0.1:<port>`), so the port never enters the header. The same confined resolver now applies to every phase, because every phase navigates through
one `base()`.

**A second, independent defect: the gate hid its own evidence.** The click threw, `main()` rejected, and the process died before printing 44
assertions it had already made. It now asserts the served shell renders the rail toggle *before* interacting with it, skips the interactions if it does
not, and prints its report even when a hard failure ends the run. **`pnpm test:responsive` → 1227 passed, 0 failed, 124 cells.**

## 2. Ownership: two fail-closed reasons, both proved, nothing weakened

`descendsFrom()` follows the real process table to a bounded depth. Two outcomes refuse: a pid the platform cannot describe (`unknown-ancestry`) and a
walk that exhausts the bound (`ancestry-too-deep`). The live outsider oracle demanded `unknown-ancestry` exactly, and the gate's own ancestry in CI is
deep enough to exhaust the bound first — so a correct refusal was reported as a failure.

The reconciliation accepts **either refusal** at the `ownership` layer for the *live probe only*, and proves each reason deterministically so neither is
left resting on this machine's process table:

| Proof | Result |
|---|---|
| a pid the platform cannot describe is refused as unknown ancestry | `descendsFrom(0, <live pid>)` → `unknown-ancestry` |
| an ancestry walk that exhausts its bound is refused as too deep | `descendsFrom(<live pid>, <grandparent>, 0)` → `ancestry-too-deep` |

The bound is **not** raised, an unknown owner is **not** accepted, and every other case in the table still demands its exact reason. What changed is
that a refusal is no longer scored as a failure for being the *other* refusal.

## 4. Distribution: the terminal verdict, and what it decides

`pnpm test:distribution` at `8567f98`, tree clean, **`1465 passed, 0 failed, 1 skipped`**, payload digest
`58eb3c1021097fbadf327c9203df260ac6b2bc9ae2db26281c93f5cb04c8a87c`.

What each formerly-failing class now reports:

| Class (historical count) | Verdict at `8567f98` | Evidence in the run |
|---|---|---|
| adopter media (3) + plate (1) | **pass** | `page/theme/platform media serves the adopter's exact bytes`; `the declared original plate is served before retirement with its content type and exact bytes`; `the removed plate is no longer served through its declared locator` |
| locale + navigation (12) | **pass** | every generation's locale and navigation assertions green |
| R6 installed geometry (12) | **pass** | `the active record carries all six identity fields`, `the installation declares the host it answers on`, the browser submissions, redirect and restore |
| ownership (1) | **pass** | the outsider refusal plus both deterministic reason proofs |
| release identity | **pass** | `a divergent checkout of the same commit packages the same payload` and `states the same metadata` |

The single skip is named and is a platform limitation, not a suppressed check: `U06_CONFINE a payload file that is a link is refused naming the file —
this platform refused to create a link`. Windows will not create a symbolic link without elevation, so the link fixture cannot exist; the refusal path
itself remains asserted wherever a link can be created.

Two process lessons are recorded rather than glossed: a gate run **died in its first minute** because this report was edited while it ran —
`package-release` refuses to label uncommitted bytes — and a previous run's click threw away 44 assertions it had already made (§1). Both are now
structural: the tree must be clean for the whole run, and a gate prints its report even when it stops early.

## 5. Measured state at `8567f98`

| Gate | Result |
|---|---|
| Distribution | **1465 passed, 0 failed, 1 skipped** — digest `58eb3c10…` |
| `pnpm test` | 85 files, **1997 passed, 0 failed** |
| Architecture | **47 passed, 0 failed** — discovery routes host-only, no env or forwarded read |
| F5 | **787 passed, 0 failed**, with the fail-closed fixture preflight in front of its first assertion |
| Responsive | **1227 passed, 0 failed, 124 cells** (was a hard throw that discarded 44 assertions) |
| `pnpm lint` · `tsc --noEmit` · `pnpm build` | clean · clean · exit `0`, sitemap and robots **Dynamic** |
| Fixture preflight | `clean: true`, `candidateExact: true`, 177 files |
| Media, installed server | `200` with exact PNG bytes on all four request shapes |
| Baseline / Bootstrap | last hosted runs at `85a1ea9`: Bootstrap success, Baseline failed at responsive step 39 — corrected in §1, **not yet re-run at `8567f98`** |

## 6. Remaining

1. **Both-host Baseline/Bootstrap at `8567f98`**, to replace the step-39 failure with a real run on the same revision.
2. Regional dictionary selection/completeness/diagnostics as their own proof, and the explicit cold/warm measurement kept separate from the
   correctness watchdog.
3. Re-state every figure from those runs; nothing carried across revisions.

Workspace: `work/uno-assurance` at `8567f98`; `deployment/` equal to `c2c1d63` except the three authorized dictionary renames and proved to be the
candidate's own tree; scratch in `.temp/` (`dist2.log` = exact `49f3ec5` evidence, `dist7.log` = the 13-failure run that located R6, `dist9.log` =
the terminal verdict, and the three `probe-*.mjs` installed probes).



## 3. Fixture preflight: from name patterns to the candidate's own bytes

The MCA is right that a residue-name scan cannot see a **modified existing declaration** left by a cancellation. The preflight now requires, in
addition to the name scan, that `git status --porcelain -- deployment public` is empty: a modified, deleted or untracked path in either root is residue
that would silently change what the gate proves. Authored locales are not filtered by name — they are committed, so they are part of the candidate and
pass; only a *difference from the candidate* fails. Current tree: `clean: true`, `candidateExact: true`, 177 files.
