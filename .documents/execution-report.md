# Execution report — capture transport corrected and proven; three observations still to reconcile

**Technical revision `c2449d3e30ed5bedb4b62f42df0d13a5a9e17ab1`** plus the bounded harness correction described here. Tree otherwise clean, eight documents, no `main` publication.

Canonical docs were fetched at `b937c93`. `.documents/` on the technical branch differs from the canonical branch only in `execution-report.md` and `plan/wip-plan.md`, so nothing else required synchronising.

## 1. Distribution: unchanged and still the strongest result

Both hosted gates passed **1466 assertions, 0 failures, 0 skips**, including the symbolic-link and payload-file-link refusals; payload SHA-256 `58eb3c1021097fbadf327c9203df260ac6b2bc9ae2db26281c93f5cb04c8a87c`, matching `dist15b` and `dist10`. Local `dist16` is 1465/0/1 at the same revision; hosted proves the one local skip.

## 2. The root cause, measured

On a fresh production build (`next build`, exit 0) served on `127.0.0.1:3210`:

| `Host` | Result |
|---|---|
| `127.0.0.1:3210` | 404 — the product's own `Page not found` |
| `uno-starter.example:3210` | 404 |
| `uno-starter.example` | **200** |

The authority is matched **without** the port. The capture addressed loopback, so every surface was a refusal document, and the 31/62 and 32/62 keyboard, skip, focus-ring, reverse-traversal and `current: null` observations measured that document. Per the WIP they were not "corrected".

## 3. Implemented, following the established patterns

`scripts/capture-production-evidence.mjs` now separates the declared authority from the socket, reusing the native `node:http` adapter pattern of `requestAs()` in `verify-u03-multisite-http.mjs` and the byte/header responses of `verify-u03-published-http.mjs`:

- **`requestAs(hostHeader, path, options)`** — the request is addressed at the loopback socket (`TRANSPORT.hostname`/`TRANSPORT_PORT`) and carries an explicit, port-free `host` header. Method, exact body bytes, headers, bounded timeout and non-following redirects are supported; a socket failure resolves to `status: 0` with its error, never a silent pass.
- **Authority chosen by evidence** — every origin the candidate declares is asked for the first captured Page, with `Host` as the declared authority; the origin that answers `200` with its canonical is used. No positional guess, no canonical read back through the transport under test.
- **`probe(path, options)`** — an adapter presenting `status()`, `headers()`, `text()` and `body()` so every existing consumer keeps its shape. All eleven direct probes (robots, sitemap, alias, refusal, contact `POST`, analytics `POST`, brand, media ×3, health) now go through it. **No browser `APIRequestContext` and no global `fetch` remains** (`apiCtx 0`, `await fetch( 0`).
- **Confined browser transport** — navigation to the port-free declared authority, with `--host-resolver-rules=MAP <authority> 127.0.0.1:<port>`, so the Host stays port-free and the port lives only in the mapping.
- **Bounded readiness** — the readiness gate now waits for the *intended* document on the declared authority and raises a named error if it never arrives, instead of asking loopback for `/en-001` and silently exhausting its loop before starting the capture.
- **Declared origin from evidence** — the self-derived canonical fetch is gone; the comparison origin is the authority confirmed above.

**Proven independently before any capture run** (`prove22.mjs`, native transport only):

```
/en-001  200  title "Foundation Uno"  canonical https://uno-starter.example/en-001  32846 B
robots   200  sitemap: true          sitemap.xml 200 (full qualified set)
/en      307  location https://uno-starter.example/en-001
/en-001/no-such-page  404  lang="en"
/api/contact  403  {"status":"unauthorized","reason":"contact:page-mismatch"}
/api/analytics 403  (origin refused)
/api/uno-health 503 {"reason":"serving:publication-refused", ...}
/brand/uno-logo.svg  200 image/svg+xml 8189 B
/uno-media/en-001/components/0  200 image/png 191 B
```

## 4. What remains, with measurements rather than guesses

Three of the capture's historical expectations are now known to disagree with the candidate's actual declaration, and must be reconciled against it rather than assumed:

1. **Sitemap scope.** The capture asserts exactly the three starter Pages. The candidate publishes a full qualified set across the nine Sites; the observation must compare against the independently expected eligible set, with the neutral starter kept as its own legitimate three-Page case.
2. **Analytics origin.** The probe is refused with `403` (`origin-refused`) when it states `http://<authority>` while the Sites declare `https://<authority>`; the stated origin must match the declared publication origin, not the transport scheme.
3. **Health on the intended Page.** `/api/uno-health` reports `serving:publication-refused` while `/en-001` serves `200` with its full shell. That is either the correct statement of an installation whose publication decision is separate from its serving, or a genuine product defect. It is **not** concluded here; it has to be settled on the successful Page before any product change, exactly as the keyboard family was.

No accessibility assertion was relaxed, no timeout or product code changed, and no speculative workflow change was made.

## 5. Return

The candidate returns unchanged at `c2449d3` with the harness correction above, which is proven at the transport layer and not yet green at the observation layer. The next action is the three reconciliations in §4, a complete clean local step 59, then both-host Baseline on the same final SHA. No `main` publication, no release, no provider activation.
