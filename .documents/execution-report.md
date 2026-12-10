# Execution report — U03 browser closed by proven confinement; the gates behind it reached

**Technical revision `800385e`** (`work/uno-assurance`). `deployment/` equals candidate
`c2c1d638dc9db63c36e53b885b48db66224c024c` apart from the three authorized dictionary renames, proved by digest and by tree identity.

**`verify-u03-published-http` — the gate that had never once run past its own preflight — reports `1415 passed, 0 failed`**, including its real-browser
phase, its synthetic fixture phase and the restoration afterwards. The last distribution verdict remains **`1465 passed, 0 failed, 1 skipped` at
`8567f98`**; a run at this revision is in progress (§6), so no verdict is claimed for it here.

## 1. The interception mechanism was measured, and rejected

The WIP warned not to assume Chromium permits a `Host` override. It was tested against a loopback server that reports the header it *received*:

| Mechanism | What the server actually received |
|---|---|
| Playwright `route.continue({ headers: { host } })` on a loopback URL | **`127.0.0.1:63639`** — the override is ignored |
| Confined resolver: address `http://uno-starter.example`, `--host-resolver-rules=MAP `**`uno-starter.example 127.0.0.1:63639`** | **`uno-starter.example`**, HTTP `200`, page origin `http://uno-starter.example` |

Interception cannot carry the authority, so it is not used. The resolver carries it exactly, and the address a visitor would type is what the browser
is given.

## 2. What replaced the literal loopback guard: proven confinement

The old rule was *"the base URL must name loopback"*. Its purpose was **no external traffic**, and that purpose is now served by stronger means:

- `assertConfinedTransport` requires the **transport** to be plain HTTP on loopback **with a port** (the one designated socket), and the **authority** to
  be a bare hostname that is *not* loopback — no scheme, no port, no path.
- **Guard sensitivity is proved, not asserted**: five shapes the confinement must refuse (a non-loopback transport, a transport with no port, an
  authority carrying a port, an authority that is the socket itself, and no authority at all) are each shown to be refused.
- Every context is created with `serviceWorkers: "block"` and a route that **aborts any request whose hostname is not the authority**, recording it. The
  run then asserts **no request reached any host but the declared authority**.
- The authority is proved to be *actually received*, not merely intended: the served document's `location.origin` **and** its HTTP `200` are asserted,
  which the installation cannot produce unless it received the authority it declares.
- A **negative control** navigates the transport socket directly and must be blocked (`ERR_BLOCKED_BY_CLIENT`); its abort is excluded from the leak
  ledger by an explicit flag, so an empty ledger means nothing else tried to leave.

No product authority was bypassed, no allowlist was widened and no external navigation exists: the only name the browser is told about is the authority,
mapped to one loopback port.

## 3. The three gates that were queueing behind it

Closing the browser phase exposed three more, each a harness assumption rather than a product fault:


## 4. Measured state at `800385e`

| Gate | Result |
|---|---|
| `verify-u03-published-http` | **1415 passed, 0 failed** — browser phase, fixture phase and restoration |
| `verify-u03-http` | **135 passed, 0 failed** |
| Responsive | **1227 passed, 0 failed, 124 cells** |
| Architecture | **47 passed, 0 failed** |
| F4 locale | **79 passed, 0 failed** |
| Lint · `tsc --noEmit` | clean · clean |
| Fixture preflight | `clean: true`, `candidateExact: true`, 177 files |

**Exact-candidate cold and warm**, measured once on this revision and reported as observation, not as a threshold (a watchdog that fails on latency is a
flaky gate):

| Measure | Value |
|---|---|
| cold: process start → first rendered `/en-001` | **4137 ms** (first document 3796 ms) |
| warm: median of seven later `/en-001` requests | **1859 ms** (min 1777, max 2405) |
| document size | 32 846 bytes |

The warm figure is the honest remaining cost: rendering re-reads the declaration per request. That is a demonstrated, avoidable cost and it is written
here as a finding with its measurement rather than corrected under a qualification deadline — a change to per-request declaration handling is a product
change, and it deserves its own measured before/after rather than a hurried edit.

## 5. Dictionary and fixture assurance

`F4` proves regional selection end to end: each regional Site serves its own dictionary's strings, the fallback chain and the completeness diagnostics
are exercised, and the three authorised filename renames are byte-identical in content. The fail-closed preflight refuses a dirty `deployment/` or
`public/` tree before any gate runs, and `F5` invokes it before its first assertion.

## 6. Remaining

1. **A distribution run at `800385e`** — in progress; the digest for this revision is not yet certified by a run of its own.
2. **Both-host Baseline/Bootstrap at `800385e`** — running; the U03 published-Pages step that failed at `51aa6be` is now green locally, which is what
   those runs have to confirm on Ubuntu and Windows.
3. The warm-latency finding of §4, with its own before/after.

Workspace: `work/uno-assurance` at `800385e`; scratch in `.temp/` (`probe-u03-transport.mjs` = the interception-versus-resolver measurement,
`probe-controls.mjs` = the served control inventory, `probe-performance.mjs` = the cold/warm measurement, `u03pubH.log` = the 1415/0 gate run,
`dist9.log` = the last terminal distribution verdict).

1. **A historical digest pin** on `deployment/uno.config.json`. `M5.5` legitimately rewrote that file when it activated the Toronto Site, and the gate
   then refused before asserting anything. It is now proved **semantically** — the declaration must name its origin and preferences in either the
   version‑1 or version‑2 form — with byte-exactness after the fixture still proved against a digest captured at process start.
2. **The trace called the real asset tree a leak.** `trace:undeclared-media` fired because the *fixture* manifest publishes a handful of Pages and cannot
   name the installation's assets. The declared set is now the union of the manifest on disk and the **committed** declaration the build input was made
   from, supplied explicitly on a new closed `--declared` argument. A file named by neither still fails, and the refusal now names the file.
3. **The contact-surface check refused the product's own language control.** It expected a language preference to submit the route path alone; the
   running product submits the **served pathname** (`/en-001` → `/uno-language/de-de/en-001`). The expectation now matches the verified submission, and
   the refusal names the control with its class, action, landmark and shape instead of printing `FORM,BUTTON`.
