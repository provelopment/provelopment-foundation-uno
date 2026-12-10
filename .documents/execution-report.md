# Execution report — G04 proved by bytes, confinement by exact origin, and the suite past P6

**Technical revision `f548d8e`** (`work/uno-assurance`). `deployment/` equals candidate
`c2c1d638dc9db63c36e53b885b48db66224c024c` apart from the three authorized dictionary renames, proved by digest and by tree identity (177 files,
`candidateExact: true`).

The media-ownership question is settled, the browser is confined by **exact origin** rather than by hostname, and the hosted suite has run **past the
P6 gates for the first time** — it now stops one step further out, at the U04 JSON slice, which is green locally.

## 1. G04: the obsolete premise replaced by proof, not by flipping 404 to 200

The old assertion held that `/uno-media/de-de/about/0` on `abc.example` was *ambiguous* because the root Site (`corporate/main`, address `/de-de/about`)
and the prefixed Site (`corporate/docs`, address `/docs/de-de/about`) share that authority — so it demanded a `404`. That premise predates the qualified
media address: the Page's **public address is part of the locator**, so the two Sites own *different* locators and neither is ambiguous. A `200` there is
the root owner answering correctly.

What replaced it, with three **distinct valid authored byte strings** so that "the right owner answered" cannot be confused with "some owner answered":

| Assertion | Result |
|---|---|
| each same-Host Site emits its own media locator, and the two locators differ | `ok` |
| the root Site's own locator serves **its** bytes, `image/png`, no foreign owner's bytes | `ok` (963 952 B exact) |
| the prefixed Site's locator serves **its** bytes | `ok` (766 075 B exact) |
| both answer `HEAD` with the same type and length, and an empty body | `ok` |
| the same path **without** the Site prefix belongs to the root Site, not the prefixed one | `ok` |
| an occurrence beyond the owner's assets · a locale the prefixed Site does not publish · a Page the prefixed Site does not have | all `404` |
| cross-authority, prefix, undeclared, malformed and alias refusals | retained |

Previously all three fixtures wrote the **same** plate bytes, which would have made a wrong-owner answer indistinguishable from a right one.
**`verify-u03-multisite-http`: 191 passed, 0 failed** (was 182/1).

## 2. Confinement: the exact origin, not the hostname

`assertConfinedTransport` now requires the transport to be plain HTTP on loopback **with a port**, carrying no credentials, path, query or fragment, and
the authority to be an **exact lowercase DNS hostname** — no scheme, port, userinfo, trailing dot, escape or uppercase, each of which is a different origin
to a browser. The resolver argument is built only from those validated values and re-checked against its own shape before launch.

Inside the browser, every context blocks service workers and aborts a request unless its origin is **exactly** `http://<authority>` — same hostname, plain
HTTP, **empty port**. The proofs, all `ok`:

- the browser addresses the declared authority, and the served document's origin is that authority (the installation cannot produce it otherwise);
- the transport socket cannot be navigated directly (`ERR_BLOCKED_BY_CLIENT`);
- the **same hostname on HTTPS** is refused, and on an **explicit alternate port** is refused;
- every navigation landed on the declared origin, with no port and no other scheme;
- **no request in the whole run reached any host but the declared authority**;
- the guard refuses **thirteen** shapes it exists to refuse (non-loopback transport, no port, credentials, path, port in authority, scheme in authority,
  userinfo, trailing dot, uppercase, illegal label character, leading hyphen, loopback-as-authority, absent authority).

**`verify-u03-published-http`: 1423 passed, 0 failed** (was 1415; the eight new origin proofs are the difference).

## 3. The gates behind those two, and what each needed

| Gate | Was | Now | What was wrong |
|---|---|---|---|
| `verify-u04-json-slice` | refused at preflight | **482 passed, 0 failed** | the **fourth** historical-digest pin on `uno.config.json`, plus a trace that called the real asset tree a leak |

## 4. Hosted: past P6, and the cancellation finally explained

| Run | Revision | Result |
|---|---|---|
| `48519611225` | `be96493` | **Ubuntu: 56 steps green**, then failure at *Verify U04 A1 JSON Page vertical slice*. That run passed the U03 published step **and both P6 gates** for the first time. **Windows: cancelled** at step 49. |
| `48526153102` | `783f7a8` | failure at step 32, *U04 JSON-slice hermetic contract*. Both hosts. Cause: the test's allowlist, now corrected. |
| `48493309134` | `5ce0c8d` | both hosts **cancelled** at step 54. |
| `48488908765` | `bef133e` | Ubuntu 55 steps then P6 failure; Windows cancelled after 53. |
| `48482178928` | `800385e` | cancelled at step 49. |

**The cancellations are two distinct causes, and neither is the product.** The matrix uses `fail-fast`, so when one host fails the other is cancelled at
whatever step it had reached — that is every *Windows cancelled* above, and it is why a green job and a red job never appear together. The two whole-run
cancellations (`800385e`, `5ce0c8d`) coincide with my own pushes: the repository cancels superseded jobs on a branch even for a documentation push that
creates no replacement run, and `cancel-in-progress: false` in the workflow does not prevent it. The suite can now be requested by hand, so a run can be
re-armed **without inventing a commit and without touching the branch** while another verification is active.

## 5. Local regression at `f548d8e`

| Gate | Result |
|---|---|
| `verify-u03-published-http` | **1423 passed, 0 failed** |
| `verify-u03-multisite-http` | **191 passed, 0 failed** |
| `verify-u04-json-slice` | **482 passed, 0 failed** |
| Responsive | **1227 passed, 0 failed, 124 cells** |
| F5 presentation | **787 passed, 0 failed** |
| F4 locale | **79 passed, 0 failed** |
| Architecture | **47 passed, 0 failed** |
| Lint · `tsc --noEmit` | clean · clean |
| Fixture preflight | `clean: true`, `candidateExact: true`, 177 files |

Cold/warm remains as measured at `bef133e` — cold **4137 ms** boot→first document, warm median **1859 ms** over seven samples — reported as observation,
not a threshold, with the re-read of the declaration per request named as the demonstrated avoidable cost.

## 6. Remaining

1. **Distribution at `f548d8e`** — running (log `dist12.log`). The previous attempt (`dist11`) reported one failure and is **discarded**: I ran a fixture
   gate concurrently with it, so its observation is not trustworthy. Recorded rather than explained away, and not repeated.
2. **A both-host green Baseline** at one revision: the U04 slice and its hermetic contract are green locally, so the step-32 failure is fixed; the next
   hosted run at this revision is the test of that.
3. The warm-latency finding, with its own before/after.

Workspace: `work/uno-assurance` at `f548d8e`; scratch in `.temp/` (`multi6.log` = the 191/0 P6 gate, `u03pubK.log` = the 1423/0 publication gate,
`u04c.log` = the 482/0 slice, `resp4.log`/`f5c.log`/`f4c.log` = the other local gates, `dist10.log` = the last certified distribution verdict,
`dist12.log` = the run in flight).

| `tests/deployment/u04-json-slice.test.mjs` | failure at hosted step 32 | passing | its hermetic allowlist did not admit the trace helper the gate now uses, or the bounded handoff file it deletes |
| `verify-u03-multisite-http` | 182/1 | **191/0** | the G04 premise above, plus its own two stale pins (semantic selection proof; restoration against this run's captured bytes) |

Every one of those pins was retired the same way: prove the declaration **semantically**, keep its historical digest as printed evidence, and compare
restoration against the bytes **this run** captured. Four gates carried the same stale constant; three of them refused before asserting anything about the
product, which is why each fix revealed the next.
