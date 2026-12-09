# Execution report — installed media cured at the cause, guard restored, distribution in flight

**Technical revision `24c7e7d`** (`work/uno-assurance`). `deployment/` equals candidate
`c2c1d638dc9db63c36e53b885b48db66224c024c` apart from the three authorized dictionary renames. Verdict: **not qualified.** The distribution gate at
`5f21f51` reached the R6 scenario with **no media, locale or navigation failure** — so the two corrections below are confirmed by the gate itself —
and recorded 13 failures: the 12 R6 assertions, whose cause this report now proves and corrects, and one ownership assertion. That correction
postdates the run, so R6 is **fixed but not yet verified**, and no figure below is carried from a different revision.

## 1. The installed-media refusal was an authority defect, not a filesystem one

The MCA's direction was right and the earlier packaging/file hypothesis was wrong. `U06_SERVED` had proved the contradiction from both sides: a
Page answered `200` while the three locators it had just emitted answered `404`, and the same locators answered `200` once a trusted forwarded pair
was supplied.

**Cause.** `src/app/uno-media/[...segments]/route.ts` derived its authority from `request.url` — the *socket* — while every other surface derives it
from the request's `host`. In a clean room the socket names `127.0.0.1:<port>`, so each locator resolved against an authority the installation does
not bind, and the media route refused before any zone was read. That is why all three zones failed together, why the plate locator failed too, and
why `F2` passed: `F2` sends the declared host **and** a trusted forwarded pair, so the forwarded branch masked the defect.

**Correction.** The route now takes the request's own `host` as the primitive authority, keeps the socket URL only as a fallback for a request that
carries no `host` at all, and still lets a proved proxy's forwarded pair win. No filesystem resolution, packaging or confinement rule was changed —
the confinement model was never involved.

**Proof, in two independent forms.**

| Evidence | Before | After |
|---|---|---|
| Installed server, `Host` only (a browser's real request; the gate's `requestBytes()` shape) | `404` | **`200`, `image/png`, 191 bytes** |
| Installed server, `Host` + a forwarded pair with no declared trust | `404` | **`200`, `image/png`** |
| Installed server, declared trust + forwarded pair | `200` | `200` |
| Route-level test against the committed deployment | — | serves the plate, `HEAD` length with no body, and refuses an undeclared authority, a forged forwarded authority, an undeclared occurrence and a malformed locator |

## 2. The hosted architecture failure is resolved by restoring the guard, not by weakening it

My previous cycle put `process.env` and `x-forwarded-host` reads into `sitemap.xml` and `robots.txt`. The architecture guard says exactly the
opposite — the two route surfaces read the request's `host` from the request they are handed, and must not read the environment, a cookie or a
forwarded authority at all — which is what failed Ubuntu Baseline step 19.

Both routes are back to the thin contract (`renderUnoServingSitemap(request.headers.get('host') ?? '')`), the helper introduced for the forwarded
read is withdrawn, and the reason is recorded in the routes: a proxy reaches these documents because it rewrites the `host` it forwards, and a
second authority surface is precisely what the guard forbids. `await connection()` — the real fix for the prerender defect — is untouched.
**`node --test tests/architecture/u01-boundaries.test.mjs` → 47 passed, 0 failed.**

The shared-helper question the WIP raised was reviewed and left as established: a forwarded value that is not a usable authority is **ignored,
not carried**, falling back to the request's own origin. That fallback cannot manufacture a foreign authority — it is the authority the connection
itself named — so no trust is gained by sending a malformed header, and the existing contract and its tests stand.

## 3. Fixture integrity now covers what fixtures actually write

The previous proof watched `deployment/` only, which could never have caught a leaked `public/brand` plate — and `F5` installs into both
(`wo-f6-forged.svg`, `wo-f6-notes.txt`, `WO-F6-UPPER.svg`, plus the manifest, presentation, content and dictionaries).

`scripts/support/fixture-integrity.mjs` now inventories **`deployment/` and `public/`** (177 files) and has a third, fail-closed mode: `preflight`
refuses to start while any fixture-owned name is on disk, in either root. `F5` **runs it before its first assertion**, because a cancelled run
cannot restore what it installed and must therefore never contribute evidence.

| Path | Result |

## 4. R6: the same class of defect, one layer further out — and now proved on a browser

My previous cycle called R6 "corrected" because it stopped driving `127.0.0.1`. That correction was **insufficient and this report withdraws it**:
the gate then drove `http://<declared host>:<port>`, and a port is part of an authority. The installation compares the request's `Host` exactly, so
`uno-starter.example:4173` is not `uno-starter.example` and the browser was handed the **refusal document** — which is precisely what every R6
reading described: no `.uno-frame`, no canonical, no `h1` list, `0/0` geometry and no rendered preference form, hence `status: null` on every
submission.

A browser probe at both addresses, on one built server with the gate's own host mapping, settles it:

| Address the browser used | Status | Frame | Canonical | Column | Preference forms |
|---|---|---|---|---|---|
| `http://uno-starter.example:4331/en-001/about` | `404` | `null` | `""` | `0` | `0` |
| `http://uno-starter.example/en-001/about` | `200` | `narrow` | `https://uno-starter.example/en-001/about` | `560` | `2` |

The gate now navigates at the authority alone and lets `authorityArgs` map it onto the loopback port, so the port never enters the header. The
product is unchanged here: "the port is part of the authority" is its documented rule, and the gate was violating it. Whether the adopter's first
render matches its **declared** layout is now a measurable reading rather than a foregone refusal.

One continuous assertion also failed and is **not** explained here: `the acknowledgement outside the owned process tree is refused —
{"layer":"ownership","reason":"ancestry-too-deep"}`. It reports the ownership guard firing on the harness's own ancestry, which needs its own
diagnosis before it can be called either a harness artefact or a genuine finding.


## 5. Measured state at `24c7e7d`

| Gate | Result |
|---|---|
| `pnpm test` | 85 files, **1997 passed, 0 failed** (the six forwarded-authority cases withdrew with the helper; five route-level media cases replaced them) |
| `pnpm lint` · `tsc --noEmit` · `pnpm build` | **clean** · clean · exit `0`, `/sitemap.xml` and `/robots.txt` still **Dynamic** |
| Architecture | **47 passed, 0 failed** — the guard that failed hosted Baseline is satisfied |
| Media, installed server | authoritative `200` with exact PNG bytes on all four request shapes |
| Fixture preflight / integrity | clean (177 files) · byte-identical after a pass and after an injected failure |
| Distribution | `5f21f51`: media, locale and navigation **pass**; 12 R6 (cause proved, correction postdates the run) and 1 ownership assertion fail |
| Baseline / Bootstrap | last hosted runs at `fd5faa8`: Bootstrap success, Baseline failed at architecture step 19 — the defect now corrected here; **neither re-run at `5f21f51`** |

## 6. Remaining, in order

1. **Recover the distribution verdict** at a fixed revision, with exit code, assertion counts, skips and artefact/generation identities — including the
   R6 geometry and rollback behaviour that the run has not yet reached, and the three-zone media bytes plus the retired plate.
2. **Both-host Baseline/Bootstrap at one final SHA** after the distribution verdict, so the hosted architecture failure is proved gone rather than argued.
3. Regional dictionary selection/completeness/diagnostics, and the explicit cold/warm measurement kept separate from the correctness watchdog.
4. Re-state every number from the final runs; no figure carried across revisions.

Workspace: `work/uno-assurance` at `5f21f51` (this report's tree state: `.documents/execution-report.md`, `scripts/verify-f5-presentation.mjs` and
`scripts/support/fixture-integrity.mjs` pending commit); `deployment/` equal to `c2c1d63` except the three authorized renames; scratch in `.temp/`
(`dist2.log` = the exact `49f3ec5` evidence, `dist7.log` = the run in flight, `probe-media.mjs` = the installed probe).

|---|---|
| Preflight on the current tree | `clean: true`, 177 files, exit `0` |
| Normal `F5` pass (previous cycle, same fixture code) | 787/0, tree unchanged |
| Injected failure after a fixture install | run fails on the injection, tree **byte-identical** |

The cancellation path itself remains unproved and is now *bounded* rather than hidden: residue is detected and refused, never silently inherited.
