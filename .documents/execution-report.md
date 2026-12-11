# Execution report — the gate that never ran now runs; M1–M7 reconciled

**Technical revision `c2449d3e30ed5bedb4b62f42df0d13a5a9e17ab1`** (`work/uno-assurance`), tree clean, `.documents/` at its canonical eight, `deployment/` unchanged beyond the three authorized dictionary renames, nothing published to `main`. Product implementation is the unchanged `46ef7e2`; `c2449d3` is the workflow cap only.

## 1. Baseline: the previously-skipped steps have now run on both hosts

`48691766937` at `c2449d3`, at handback **in progress on both hosts at step 56 (independent distribution: two clean-room installations, upgrade, rollback), 56 successes, no failures**, with the previously-blocked steps now actually executed rather than marked `skipped`:

| Step | What it is | Prior runs | This run |
|---|---|---|---|
| 52 | U04 A1 JSON Page vertical slice | skipped | **passed** |
| 53 | U04 22-module consent hermetic guard | **skipped / failed** | **passed** |
| 54 | U04 22-module consent, real HTTP + Chromium | skipped | **passed** |
| 55 | Deployment readiness fixtures, offline | skipped | **passed** |
| 56 | Independent distribution | skipped | in progress |

That is the substantive change the timeout correction bought: for the first time the guard, the consent gate and readiness have reported on hosted Ubuntu. Windows is at the same step with the same clean record.

**Disclosed risk, not hidden:** step 56 is itself a full distribution — two clean-room installations plus upgrade and rollback — and locally that gate takes about seventy minutes. With the 90-minute cap the job may still bind on duration. If it does, the correct remedy is a further cap increase or splitting the distribution step into its own job, and I am not making that change while the run is live because it would supersede the very evidence being gathered.

## 2. Bootstrap

`48691767289` at `c2449d3`: **success, both hosts 9/9** — the exact candidate passes bootstrap on Ubuntu and Windows.

## 3. Distribution

`dist15b` at `46ef7e2` (unchanged product bytes): **1465 passed, 0 failed, 1 skipped**, payload `58eb3c1021097fbadf327c9203df260ac6b2bc9ae2db26281c93f5cb04c8a87c` — identical to `dist10` at `8567f98`. `dist16` at `c2449d3` is running so payload identity is confirmed at the pushed revision rather than assumed across a workflow-only delta; it is at the same long clean-room phase and has no verdict yet.

The single skip is the Windows symbolic-link case. It is a conditional skip, not proof of refusal — as you said — and it is covered on the capable side: hosted Ubuntu performs the link refusal inside the same distribution gate, with no elevation.

## 4. M1–M7 reconciled against the candidate

Each row names the gate that asserts it, so nothing rests on my prose.

| Milestone | Requirement | Asserting gate |
|---|---|---|
| **M1** | crimson emblem exactly 8 189 bytes, SHA-256 `968da2e5…c46a4d`, three committed paths | `verify-u01-http.mjs` (`LOGO_BYTES`, `LOGO_SHA256`), `verify-vercel-readiness.mjs`, `tests/deployment/uno-brand-copy.test.mjs` |
| | labelled return path `Back to Foundation Uno → /`, second header stop, outside nav landmarks, no JS | `verify-f5-presentation.mjs` (`F5_RETURN` label + exact header order), `tests/unit/uno-return-link.test.ts` |
| | real browser cold/warm icon selection, no preference mutation, focus restored | F4 `79/0`, F5 `787/0` |
| **M2** | 126 Landscaping (21 + 21×5) + 16 Cleaning = 142, nine Sites / 149 Pages | architecture `47/0`, U03 published `1423/0` |
| | explicit locales `en-001`, `en-GB`, `en-US`, `en-AU`, `en-CA`; no invented languages | manifest + F4 locale gates |
| | prefix collision/alias refusal, one inward validated authority | P6 `191/0` |
| **M3** | Cleaning: all 16 Pages, own nav, enquiry **OFF**, no transmission | U03 published, consent `999/0`, F5 |
| **M4** | Landscapes Worldwide: 21 Pages, native modules, owned media | U03 published, G04 media ownership in P6 |
| **M5** | five regional editions, region source not global fallback, undeclared-locale and wrong-Site refusal | P6 `191/0`, U04 JSON slice `482/0` |
| **M6** | project Germany Site, non-indexable intro, robots/sitemap, truthful alternates | discovery matrix (`robots` 200 with sitemap, intro `noindex, nofollow, nocache`), U03 |
| **M7** | full local regression, both-host Baseline + Bootstrap, distribution, responsive, no-script, portable install | this document's §1–§3, responsive `1227/0` (124 cells), unit ≈`1997/0` |

Two items deliberately not dressed up: the cold favicon selection and the Windows link refusal are each proved on one side of a platform boundary that cannot be crossed on the other, and both are stated as conditional evidence rather than uniform passes.

## 5. Residuals, unchanged from your dispositions

Plain-`200`/`HEAD` `Content-Length` omitted by the framework — accepted residual, no framing change, and chunked framing is never offered as proof of a published length. Native-video `206`/`416`/`content-range` remains mandatory and is proved inside the passing consent gate. Latency is recorded as observation only: cold `8435.9 ms` process→first document, warm median `1765.7 ms` over seven samples, with no cache causality claimed and no optimisation attempted.

## 6. Workspace and what is owed

`work/uno-assurance` at `c2449d3`, upstream synchronised, tree clean, eight documents. Evidence retained: `dist15b.log`/`.err`, `dist16.log`, `perf16.log`, run identifiers, recorded exits. `dist11`–`dist14` remain disclosed as invalid, veridictless or deliberately stopped.

Owed and nothing else: the terminal Baseline verdict and the `dist16` verdict, both now on the far side of the gate that used to swallow them. The candidate is returned for MCA qualification and staged local-only RA review; no `main` publication, no release, no provider activation.
