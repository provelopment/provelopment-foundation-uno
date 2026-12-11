# Execution report — eligibility, confinement, health and live mode implemented and verified locally; hosted Baseline still in flight

**Technical revision `16744bdaf011aa62f59755a1d20391cf9dbfeb75`** on `work/uno-assurance` (parent `0ff12e0`), one push for the whole set. Canonical docs fetched at `0476b19`; `.documents/` differs from the canonical branch only in this report.

## 1. Sitemap oracle — authored eligibility, not existence

`scripts/verify-sitemap-completeness.mjs`, still derived only from `deployment/uno.config.json` and `deployment/efs/manifest.json`:

- **Actual source eligibility**: the *selected* source's own `visibility` decides. `unlisted` is published and deliberately absent; only `public` is listed. A file on disk publishes nothing.
- **Precedence with a bounded fallback**: `json` then `markdown`; Markdown stands in **only when the preferred source is absent**.
- **Malformed preferred source refused**: an existing but unreadable JSON source yields no address and is recorded as `malformed-json`, never demoted to its Markdown sibling.
- **Exact Home normalisation**: Home is the prefix root exactly when the route *is* Home; `home` elsewhere is an ordinary segment and is never stripped.
- **Qualified binding validation**: duplicate bindings, non-absolute or non-http(s) origins, unclean `pathPrefix` values, unclean route segments, and configuration entries the manifest does not declare are all fatal rather than silently skipped.
- **Neutral starter as its own declaration**: its own fixture sources (two locales, a Markdown-only Page, an `unlisted` Page, a malformed preferred source) with an exact expected URL list — `en-001`, `en-001/about`, `de-001/about`, `en-001/components` — plus mutation cases: omitted eligible regional, extra address, duplicate source.
- **Transport discipline**: loopback-only transport, clean-path guard and a bounded response before any comparison.

```
PASS the neutral starter yields exactly its authored addresses
PASS an unlisted Page is authored out of the listing
PASS Markdown stands in only because the preferred source is absent
PASS a malformed preferred source is refused rather than demoted
PASS mutation: an omitted eligible regional address is reported missing
PASS mutation: an extra address is reported extra
PASS mutation: a duplicate source cannot list an address twice
PASS the committed declaration authors no refused source
PASS every listed address serves its own canonical and is indexable

sitemap completeness: expected 149, served 149, missing 0, extra 0, unproven 0
```

## 2. Browser confinement — enforcement, with negative proofs

`scripts/support/confined-browser.mjs` is now the single construction path: `serviceWorkers: "block"`, a route handler that aborts **and records** any request whose origin is not exactly the declared one, and an arrived-origin record taken after navigation. The construction is spelled `browser["newContext"]` so a mechanical conversion of call sites can never rewrite it into a call to itself — the defect that made the withdrawn draft recurse.

All eight capture contexts are built through it, and the run asserts confinement **before** the record is written. `tests/deployment/u03-confinement.test.mjs`: **7/7** proofs — same-origin permitted with nothing recorded; foreign authority, declared authority on another port, declared authority over another scheme, and a sibling host all refused and recorded by origin; a redirect out of the origin never arrives; a service worker never comes to control a page. The scheme/port/foreign cases use a top-level navigation, so the refusal is the confinement's and not the browser's mixed-content policy.

Confined capture at `16744bd`: **66/66 observations pass**, 18 surfaces, 23 screenshots — the first capture in this cycle with confinement actually enforced.

## 3. Health regression coverage

`scripts/verify-uno-health.mjs`, against a running build: the declared authority answers `200`/`serving` with the authored probe address, its own canonical origin, `no-store`, `noindex` and JSON; no filesystem path and no environment value is disclosed; unknown, hostile, port-bearing, scheme-bearing and blank authorities are all refused `503` with a closed kebab-cased reason code and no fallback canonical. **All cases hold** for the declared authority.

## 4. Separate HTTPS live read-only mode

`scripts/capture-live-readonly.mjs` is a distinct mode: `https:` only, loopback and private addresses refused, credentials refused, origin-only targets, `GET` only (no method argument exists, no body, no cookie, no `Host` override), redirects recorded rather than followed, bodies bounded. `--self-check` proves the boundaries without a request: **9/9**. It has **not** been pointed at a public origin, so no live traffic has been generated.

## 5. Blocking integration

`test:sitemap`, `test:health`, `test:confinement` and `test:live:selfcheck` are npm scripts, and the evidence job runs the sitemap gate, the health gate and the live-mode self-check **before** capture, so a candidate cannot record a green capture over documents the declaration does not authorise. Readiness now asserts an exact `200` plus a canonical and a title, so it can no longer prove the wrong surface.

## 6. Hosted state — one verdict, one still running

- **`Uno Bootstrap Verify` `48723478181` — success**, 23s, at `16744bd`.
- **`Verify U01 baseline` `48723478174` — still in progress** on `windows-2025` and `ubuntu-24.04` at handback. **No verdict is claimed**, and no distribution digest is claimed: the local packaging run had not completed either, so the fresh payload identity and both-host final qualification remain outstanding at this revision.

## 7. Residuals

1. Both-host Baseline verdict and the fresh distribution digest at `16744bd` — only a completed run can supply them.
2. The live read-only mode has proof of its boundaries but no published-origin observation; running it needs an authorised public origin.
3. Prior performance and bounded plain-`200`/`HEAD` length dispositions are unchanged.

No accessibility loosening, no timeout change, no `main` publication, no release, no provider activation, no external traffic.

