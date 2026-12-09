# Execution report — a media locator names one public Page address

**Tested technical revision `49f3ec5`** (harness, serving, one application module, two routes). Product and deployment inputs unchanged
at `c2c1d638dc9db63c36e53b885b48db66224c024c`; `deployment/` byte-identical to it. Verdict: **not qualified.** Hosted Baseline now
reaches step 36; media is green on both hosts. No main publication, release, tag, donor change or provider activation; nine Sites,
149 Pages, starter, branding and navigation intact.

## The media defect, confirmed and corrected

The MCA's hypothesis was right, and the ambiguity was structural. Nine Sites answer one authority — `foundation/main` at the root and
eight under prefixes such as `/demo-1/` — and several publish a Home at the same Site-local path. The emitter wrote the **Site-local**
path (`/uno-media/en-001/1`), and the route turned it back into a Page by asking *every* binding that shares the authority and refusing
unless exactly one answered. With several Homes named `en-001`, more than one always answered, so the locator was refused even though
the Page had already passed media preflight.

Both halves are corrected, coherently:

- **Emitter** — `planUnoPageAssets(page, publicPath)` now takes the address the Page was actually served at, so a locator carries the
  public address (`/uno-media/demo-1/en-001/0`). A Page at the authority root keeps its existing form, so valid single-Site locators are
  unchanged. The address is validated against the very segment alphabet the route parses, so the emitter can never publish a locator
  that could not resolve.
- **Consumer** — `readUnoServingMedia` resolves the locator's address through `planUnoServingPage({ host, pathname: address })`, the same
  authoritative routing a Page request uses, and the sibling-probing resolver is gone. Ownership, occurrence, visibility, MIME, size,
  integrity and every refusal are untouched: nothing but the resolution of the address changed.

Runtime-owned media is preserved: the bytes are still read from confined physical files at request time by `readUnoOwnedMedia`, after
the same preflight the Page itself passed. No build-only asset, no public path, no arbitrary read.

**Evidence.** `pnpm test:media` **65 passed, 0 failed** locally, and the hosted F2 step passes on ubuntu-24.04 and windows-2025. New
regression tests (`tests/unit/uno-media-address.test.ts`) pin the defect and the fix: the locator carries the prefix; the root Site keeps
its form; an unparseable address is refused; `/en-001/0` and `/demo-1/en-001/0` both get past publication; `london/en-001/0` — a
Site-local spelling that is not an address — refuses; an undeclared authority and an out-of-range occurrence refuse.

## The latency, attributed

Measured in-process, no HTTP, on an idle machine: page plan **48 ms cold / 15 ms warm**, media **15–24 ms**, navigation **39–59 ms**,
discovery **1836 ms cold and 1771 ms warm**. Discovery was rebuilt on *every* request: nine Sites, every candidate Page read and
validated. It is now memoised per declaration snapshot (`WeakMap` keyed by the authority object, which `readAuthority()` replaces
whenever the snapshot changes, so invalidation is unchanged).

- Discovery: **1923 ms → 1 ms** warm.
- Page time-to-first-byte over HTTP: **9076 ms → 100 ms** warm; a prefixed Site **304 ms**.
- **Remaining limitation, disclosed:** the *first* render after boot still pays ≈9 s (the discovery computation itself, slower under the
  built server than in-process). It is one-time, not per-request, and it is measured rather than assumed.

## Verification and process lifetime

`scripts/support/durable-run.mjs` now records the exact revision with the run, writes output synchronously, and writes its verdict on
`close` — after the child's streams drain, not at `exit`. `scripts/verify-u06-distribution.mjs` streams a `start` and a `packaged`
marker and every failure the moment it happens, because the gate reports once at the end: three runs were lost to an empty log, and a
long run must leave evidence before it finishes.

The distribution run at `49f3ec5` is in flight with `start` and `packaged` recorded and its first streamed failures visible — **U06_UPGRADE**
locale and navigation completeness expectations. Those are evidence, not a verdict, and no earlier run's result is transferred.

## Hosted and local, measured

| Gate | Result |
|---|---|
| Bootstrap `49f3ec5` ([48254037493](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/48254037493)) | **success, both hosts** |
| Baseline `b728a2e` ([48253981589](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/48253981589)) | 41 steps pass, fails at **step 36** (SEO); F1 and F2 now pass on both hosts |
| Baseline `49f3ec5` ([48254037508](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/48254037508)) | pending when written |
| `pnpm test` | **82 files, 1975 tests, 0 failures** |
| `test:contact:states` | **97 / 0** |
| `test:actions` (F1) | **52 / 0** |
| `test:media` (F2) | **65 / 0** |
| `test:locale` (F4) | migrated to the declared authority; the committed Page now serves, next gaps below |

## Open, in order

1. **F3 (SEO)** — the authored `og:image` is absent, so `view.openGraph.image` is `null` and the authored card assertions cannot run. The
   default-card assertion expects `https://uno-starter.example/og/en-001`; the authored case expects a fixture-supplied image. The next
   step is the SEO projection's image decision, not the gate.
2. **F4 (locale)** — `/en-001/about` answers `404` under the authority, and the reader lists `["en-001","en-gb"]` where the gate expects
   the authored set.
3. **Behind them** — presentation, responsive, U03/U04 and the distribution steps have not run on this revision.
4. **Distribution verdict for `49f3ec5`**, whose streamed `U06_UPGRADE` failures are the current evidence.

Prior reports by revision: `93dd7f4`, `11e5903`, `59ea420`.
