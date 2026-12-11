# Execution report — distribution certified three ways, and a real hosted failure at the evidence capture

**Technical revision `c2449d3e30ed5bedb4b62f42df0d13a5a9e17ab1`** (`work/uno-assurance`), unchanged and clean, eight documents, `deployment/` untouched beyond the three authorized renames, nothing published to `main`. No workflow, timeout or implementation change was made this cycle.

## 1. Distribution: identical payload at three revisions

`dist16` at `c2449d3` finished with an empty stderr and a terminal summary:

```
verify-u06-distribution: 1465 passed, 0 failed, 1 skipped
verify-u06-distribution: provelopment-foundation-uno@0.1.0 digest 58eb3c1021097fbadf327c9203df260ac6b2bc9ae2db26281c93f5cb04c8a87c
```

That digest matches `dist15b` at `46ef7e2` and `dist10` at `8567f98`. **Three revisions, one payload** — the only deltas between them were harness assertion text and a workflow cap. Source identity and payload identity are different things and are stated separately.

## 2. Bootstrap

`48691767289` at `c2449d3`: **success, both hosts, 9/9**.

## 3. Baseline: 62 steps passed, then a real failure — not a clock, not a flake

`48691766937` at `c2449d3` completed **failure** on **both** hosts at **step 59, Operational evidence (local production build)**. Everything before it passed on both platforms, 62 successes each, no other failures:

| Step | Gate | Result |
|---|---|---|
| 52 | U04 A1 JSON Page vertical slice | passed |
| 53 | U04 22-module consent hermetic guard | **passed** — previously the blocker |
| 54 | U04 22-module consent, real HTTP + Chromium | passed |
| 55 | Deployment readiness fixtures (offline) | passed |
| 56 | Independent distribution (two clean-room installs, upgrade, rollback) | passed |
| 59 | Operational evidence capture | **failed: 31/62 Ubuntu, 32/62 Windows** |

The capture produced 18 surfaces and 21 screenshots on each host and still refused to pass, so this is a deterministic disagreement about behaviour, identical across platforms — the useful kind of failure. The failing observations:

- `every captured surface answered 200`
- `keyboard@320` and `keyboard@1280`: `the first keyboard stop is the skip affordance with a visible ring` — the observed first stop is `{"className":"","href":"/","outlineWidth":1,"outlineStyle":"auto"}`, an anchor to `/` carrying the user-agent outline rather than an authored ring
- `activating the skip affordance continues the keyboard path inside the main landmark` — activation lands on `BODY`, so the path does not continue into `main`
- `every keyboard stop shows a visible focus ring` — `[["A",1,"auto"]]`
- `reverse traversal returns through the same authored stops in reverse order`
- `text and link contrast meet 4.5:1 in the light scheme` — measured `body 15.91, paragraph 15.91, link 8.49, heading 15.91`, all comfortably above 4.5, with `current: null`

Two readings, offered as readings and not conclusions: the keyboard failures look like the capture asserting a first-stop ordering that the M1 return-link and header order changed, and the contrast failure appears driven by the absent `current` sample rather than by any measured ratio. Either way this is the capture's expectation set versus the shipped shell, and deciding which side is stale is the correction owed next.

**Disclosure on my own attempt:** I tried to reproduce step 59 locally and produced 13 cascading failures, all consistent with a stale `.next` left by an earlier fixture transaction rather than with the shipped code. That reproduction is worthless as evidence and is not cited as such.


## 4. M1–M7 reconciled, affected rows marked

| Milestone | Requirement | Asserting gate | State |
|---|---|---|---|
| **M1** | emblem 8 189 bytes, SHA-256 `968da2e5…c46a4d`, three paths | `verify-u01-http.mjs`, `verify-vercel-readiness.mjs`, `uno-brand-copy.test.mjs` | proved |
| | return path label/position, no JS | `verify-f5-presentation.mjs` `F5_RETURN` + exact header order, `uno-return-link.test.ts` | proved in F5 |
| | focus ring and keyboard order | step 59 capture | **failing — §3** |
| **M2** | 142 business Pages, nine Sites / 149 Pages, five locales | architecture `47/0`, U03 published `1423/0` | proved |
| | collision/alias refusal, one inward authority | P6 `191/0` | proved |
| **M3** | Cleaning 16 Pages, enquiry OFF, no transmission | U03 published, consent `999/0` | proved |
| **M4** | Landscapes Worldwide 21 Pages, owned media | U03 published, G04 ownership in P6 | proved |
| **M5** | regional editions, undeclared-locale and wrong-Site refusal | P6 `191/0`, U04 JSON slice `482/0` | proved |
| **M6** | project Germany Site, non-indexable intro, robots/sitemap | discovery matrix, U03 | proved |
| **M7** | local regression, both-host Baseline + Bootstrap, distribution, responsive, portable install | §1–§3, responsive `1227/0` (124 cells), unit ≈`1997/0` | **Baseline not green — step 59** |

Conditional limitations kept explicit: the Windows link refusal is a platform skip, covered on the capable side by hosted Ubuntu; cold favicon selection and warm navigation are browser-session evidence, not a uniform cross-platform pass.

## 5. Residuals unchanged

Plain-`200`/`HEAD` `Content-Length` omitted by the framework — accepted, no framing change, chunked framing never offered as proof of a published length. Native-video `206`/`416`/`content-range` mandatory and passing inside the consent gate. Latency recorded only as observation: cold `8435.9 ms` process→first document, warm median `1765.7 ms`, n=7, no cache causality, no optimisation.

## 6. Return

The candidate is returned **unchanged** at `c2449d3` for qualification, with one blocking failure now precisely located instead of hidden behind a clock: the operational-evidence capture disagrees with the shipped shell on the first keyboard stop, skip behaviour and the light-scheme `current` sample. Everything else — 62 hosted steps per host, bootstrap, distribution at three revisions with one payload, performance, range metadata and the residual disposition — is where it should be.

Owed next cycle: the bounded correction to that expectation set, or to the shell, whichever the evidence supports, then both-host Baseline to green. No `main` publication, no release, no provider activation.
