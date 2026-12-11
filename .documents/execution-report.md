# Execution report — step 59 root cause measured: the Host must not carry the port

**Technical revision `c2449d3e30ed5bedb4b62f42df0d13a5a9e17ab1`**, unchanged, tree clean, eight documents, nothing published to `main`. Canonical docs were fetched at `1bed5fa`; `.documents/` differs from the technical branch only in `execution-report.md` and `plan/wip-plan.md`, so there was nothing else to synchronise.

## 1. Distribution: hosted gates now exceed my local count

Both hosted distribution gates passed **1466 assertions with zero failures and zero skips**, including the symbolic-link target refusal and payload-file-link refusal that my local Windows run skips. Both reported payload SHA-256 `58eb3c1021097fbadf327c9203df260ac6b2bc9ae2db26281c93f5cb04c8a87c`, matching `dist15b` and `dist10`. My local `dist16` at this same revision reports **1465/0/1**; the difference is exactly the link case, and the hosted hosts prove it. Reconciled: `1466 hosted` = `1465 local passed` + `1 local skip`, same payload.

## 2. Step 59: the MCA reading is correct, and here is the measurement

Your diagnosis — that the capture addresses the undeclared loopback socket rather than the installation's declared publication authority — is confirmed by direct measurement against a fresh production build (`npm run build`, exit 0), probing the running server two ways:

| Request | Result |
|---|---|
| `Host: 127.0.0.1:3210` (loopback authority) | **404** — the product's own `Page not found`, `noindex, nofollow`, `lang="en"` |
| `Host: uno-starter.example:3210` (authority *with* port) | **404** |
| `Host: uno-starter.example` (authority, no port) | **200** |
| `GET /` with authority, no port | **200** |

So the capture was measuring the refusal document, exactly as you said. Every keyboard, skip, focus-ring, reverse-traversal and `current: null` observation in the hosted 31/62 and 32/62 is downstream of that, and **none of them may be corrected** — they were never observations of the intended Page. This is the finding that had to be established before touching M1 order or contrast expectations, and it is now established rather than argued.

The operative detail, which the earlier reports had wrong: the installation matches its declared authority **without the port**. The port belongs to the transport, not to the `Host`. That splits the correction in two, and the two halves use different mechanisms because the WIP warned that Chromium's resolver does not govern `APIRequestContext` or node `fetch`:

1. **Browser** — navigate to `http://uno-starter.example/en-001` (no port) and carry the socket in the resolver mapping: `--host-resolver-rules=MAP uno-starter.example 127.0.0.1:3210`, whose replacement may name a port. The `Host` then stays port-free and the transport still lands on the loopback socket.
2. **Direct probes** — `robots`, `sitemap`, alias, 404 address, contact `POST`, brand, media, health and the analytics `POST` must go over the loopback socket with an explicit `host: uno-starter.example` header, because no resolver patch can move a port 80 URL onto port 3210.

I drafted and syntax-verified both halves and drove the capture end to end against the fresh build: it reached the app and produced 18 surfaces and 21 screenshots, but the direct-probe half did not arrive at `200` within this cycle. **I did not push a half-corrected harness.** `scripts/capture-production-evidence.mjs` is reverted to its committed bytes (`node --check` clean, `git status` clean), so the candidate is exactly as it was.

**Correction to my own earlier claim:** I previously blamed the local 13-failure reproduction on a stale `.next`. That was wrong. The 404s were real, and they were this same authority mismatch.

**Also identified, not yet changed:** the workflow's readiness loop (`curl -fsS http://127.0.0.1:3210/en-001`, line 495) can never succeed for the same reason and silently burns its sixty attempts before the capture starts. It belongs to the same correction and should be fixed with it — not before it, and not as a timeout or workflow change on its own.

## 3. Starter assumptions still to reconcile

The capture also carries stale starter expectations that the reconciliation must settle against the candidate's own declarations rather than by count: a three-Page sitemap membership, fixed main paths, a self-derived canonical from whatever document it happened to fetch, and a hardcoded media occurrence of three. The independently expected set should be the exact eligible qualified sitemap URLs, canonical/locale/indexability of each, the alias target, the refusal, the root, brand, media and Delivery OFF. Neutral starter compatibility has to be preserved separately, since the starter is a legitimate three-Page surface and the deployment is not.

## 4. Everything else stands

Bootstrap `48691767289`: success, both hosts, 9/9. Performance and the bounded plain-`200`/`HEAD` `Content-Length` residual are unchanged dispositions; native-video `206`/`416`/`content-range`, ownership, confinement and security remain mandatory and passing.

## 5. Return

The candidate returns **unchanged** at `c2449d3`. The blocking item is now defined by measurement rather than inference: port-free `Host` plus a port-bearing resolver mapping for the browser, and socket-plus-`Host` transport for every direct probe, followed by a local capture on a fresh build and both-host Baseline. No `main` publication, no release, no provider activation.
