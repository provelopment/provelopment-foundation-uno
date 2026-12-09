# Execution report — discovery made correct, F3 and F4 qualified

**Tested technical revision `1df5f2f`** (serving module, one gate script per finding). Product and deployment inputs unchanged at
`c2c1d638dc9db63c36e53b885b48db66224c024c`; `deployment/` byte-identical to it. Verdict: **not yet qualified** — the hosted Baseline
passes 43 steps and stops at F5. No main publication, release, tag, donor change or provider activation.

## 1. The discovery cache was wrong, and is now correct

My previous cache keyed a discovery plan on the declaration snapshot and the hostname. That was a defect the MCA named precisely:
discovery reads Page **sources**, which can be edited, removed, malformed, restored or republished as the other kind with no
manifest or address change, so a plan cached against the declaration alone could serve a stale sitemap, stale navigation and stale
metadata. The cache is gone.

What replaced it is keyed on the thing the plan actually depends on — the bytes:

- the source is read on **every** request, then digested (`sha256` of kind + text);
- the entry is keyed by that digest with the authority snapshot, the Site and the address, so one Site's Page can never answer another's;
- an unreadable source is **never** cached, so a file that appears is picked up on the next request; a refusal is cached with the exact
  content that produced it, because identical bytes must refuse identically;
- entries are bounded (4096, cleared wholesale when reached) and die with the authority object, which `readAuthority()` replaces
  whenever the snapshot changes.

Measured, in-process, idle: discovery **1992 ms cold, 480 ms warm** (it was 1771 ms on every request uncached; the unsafe cache
reached 1 ms). Page plan 48 ms cold / 15 ms warm, media 15–24 ms, navigation 39–59 ms. Page time-to-first-byte over HTTP **9076 ms →
≈100 ms** warm. **Remaining limitation, disclosed:** the first render after boot still pays ≈9 s, once, and is not accepted performance.

`tests/unit/uno-discovery-source-cache.test.ts` pins the property that regressed: the read precedes any lookup, the key carries the
digest, the Site and the address, the entries are bounded, and the cache is per snapshot. It also plans a real authority twice and
requires the same answer.

## 2. F3 was never a metadata defect

The gate could not reach the Page. Its helper set `Host` through `fetch`, and the Fetch specification forbids that header, so the
runtime dropped it and the boundary answered 404 for every Page — then a `null` image crashed the run before the report printed, which
is why 75 assertions' worth of status looked like "the authored card is missing". The projection was correct all along.

## 3. F4: three fixture defects, one at a time

Each was isolated in-process against the real declaration, not guessed:

| Fixture patch | Result |
|---|---|
| `de-CH` declared for **every** Site, with no representation of it | `serving:publication-refused` — the Pages become unplannable |
| a `de-CH` representation for every Site whose source does not exist | `serving:authority-unavailable` — the whole manifest is refused |
| `locales.defaultLocale = "de-CH"` for **every** Site | `serving:authority-unavailable` — eight Sites now declared a default outside their own supported set, which is why *every* Page 404'd, the English ones included |

All three are scoped to the Site the phase actually publishes German for (`foundation/main`), with the duplicate guard kept.

Two expectations were then reconciled to the contracts that already exist elsewhere, not to whatever the product happened to emit:
the language switch form is `/uno-language/<target locale>/<current address>` — the form **F5**, the gate that owns that feature,
posts to; and a refusal speaks the Site's declared default **only when one Site owns the authority**, because a refusal names no Page
(the starter-versus-installation distinction). The dictionary expectation is derived from the authored keys rather than from the
starter's single locale.

**F4: 79 passed, 0 failed**, and hosted step 37 now passes on both hosts.

## 4. Finding for Owner and MCA, not silently accepted

`deployment/i18n/en-AU.json`, `en-CA.json` and `en-US.json` carry an **uppercase region tag**, outside the accepted lowercase
dictionary key form. They are therefore never enumerated: no diagnostic, no error, and the reader lists only `en-001` and `en-gb`.
Three authored dictionaries are ignored in the installation. Deployment content is the accepted baseline and not mine to rewrite
mid-qualification; the gate now states the rule instead of pretending those three answer.

## 5. Distribution verdict, recovered exactly

At `49f3ec5` the run produced **`exit=1`** after 28 streamed failures, with the revision recorded in its own first line and the verdict
written on `close` after the child's streams drained — heartbeat was never treated as success. Its classes: `U06_*` locale and
navigation completeness across six generations; `U06_SERVED` adopter media locators (`/uno-media/en-001/adopter/0`) answering 404;
`U06_INSTALLED R6` narrow/wide layout control unanswered. Evidence is preserved at `.temp/dist2.log`. None of it is transferred to
`1df5f2f`.

## 6. Measured state

| Gate | Result |
|---|---|
| Bootstrap `1df5f2f` ([48259236656](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/48259236656)) | **success, both hosts** |
| Baseline `1df5f2f` ([48259236549](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/48259236549)) | **43 steps pass**, fails **step 38** (F5), 20 downstream skipped; F1–F4 and the lifecycle green on both hosts |
| `pnpm test` | **83 files, 1981 tests, 0 failures** |
| `test:actions` (F1) · `test:media` (F2) | **52 / 0** · **65 / 0** |
| `test:seo` (F3) | **75 / 0** |
| `test:locale` (F4) | **79 / 0** |

Revision history this pass: `5d3a192` (media + discovery v1), `1df5f2f` (this correction and the gate reconciliations).

## 7. Open, in order

1. **F5 (step 38)** — presentation, preferences and recovery over real production HTTP and Chromium; the next frontier.
2. Behind it: responsive, U03/U04 and the distribution steps, none of which have run on this revision.
3. **Distribution reconciliation** — the three classes above need their own diagnosis; the adopter-media 404s come first, because that
   harness resolves locators itself and predates the public-address form.
4. A fresh distribution run at the final technical SHA, and final both-host Baseline/Bootstrap on that same SHA.

Prior reports by revision: `c7a4722`, `93dd7f4`, `11e5903`, `59ea420`. Workspace: `work/uno-assurance` at `1df5f2f`, tree clean,
`deployment/` byte-identical to the candidate.

Corrected: the helper is a first-party client sending `Host` with the forwarded pair, exactly as the edge does; failures stream as they
happen; and an absent card is reported rather than thrown on, so the byte assertions still report truthfully. **F3: 75 passed, 0
failed**, and hosted step 36 now passes on both hosts.
