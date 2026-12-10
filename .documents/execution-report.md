# Execution report — U03 browser closed by proven confinement; the gates behind it reached

**Technical revision `bef133e`** (`work/uno-assurance`). `deployment/` equals candidate
`c2c1d638dc9db63c36e53b885b48db66224c024c` apart from the three authorized dictionary renames, proved by digest and by tree identity.

**`verify-u03-published-http` — the gate that had never once run past its own preflight — reports `1415 passed, 0 failed`**, including its real-browser
phase, its synthetic fixture phase and the restoration afterwards. **Distribution at this candidate: `1465 passed, 0 failed, 1 skipped`**, payload digest
`58eb3c1021097fbadf327c9203df260ac6b2bc9ae2db26281c93f5cb04c8a87c` — **byte-identical** to the `8567f98` run. That identity settles the digest that was
owed: the packaged product has not changed, and every commit since that verdict is test tooling outside the payload.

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


## 4. Measured state at `bef133e`

| Gate | Result |
|---|---|
| `verify-u03-published-http` | **1415 passed, 0 failed** — browser phase, fixture phase and restoration |
| `verify-u03-multisite-http` | **182 passed, 1 failed** — the one failure is named in §6 |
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

## 6. The next frontier, named rather than absorbed

With the published-Pages gate green, the suite reaches the **three-Site P6 gate** (`verify-u03-multisite-http`), which had been failing on the *same
historical-digest pin* as the other two — this time on `deployment/uno.config.json` and, separately, in its restoration check. Both were retired the way
the gate already retires the manifest digest: the selection is proved **semantically** (every Site bound to a facet, a Site id and an absolute https
origin; every preference naming a locale), the historical digest is printed as evidence, and restoration is compared against **the bytes that run
captured before it wrote anything**. That is a stronger restoration claim than matching a digest chosen in an earlier cycle.
`182 passed, 1 failed`.

**The one remaining failure is not a harness artefact and has not been suppressed:**
`G04 a locator two same-Host Sites both own is refused rather than guessed — status 200`. Two Sites on one Host, a media locator both claim, and the
installation **answered rather than refusing**. Either the fixture's premise is wrong (the locator is not in fact owned by both) or the runtime resolves
an ambiguous owner silently, which would be a real ownership defect in exactly the area this campaign has already corrected once. It needs the fixture's
declarations read against the served response, which is the next piece of work — and it is written here with its evidence rather than reinterpreted as a
pass.

## 7. Hosted: the step that failed is now behind both hosts

| Run | Revision | Result |
|---|---|---|
| Baseline `48488908765` | `bef133e` | **failure** — Ubuntu passed **55 steps**, including the U03 published-Pages step that had failed since `51aa6be`, then failed at the three-Site P6 gate (the same 182/1 above); Windows reached step 48. Bootstrap `48488908629` **success** on the same revision. |
| Baseline (new) | `5ce0c8d` | started with both pin fixes in place |
| Baseline `48482178928` | `800385e` | cancelled mid-run by my own documentation push — the repository cancels superseded jobs even though the workflow sets `cancel-in-progress: false`. The suite can now be requested by hand, so re-arming never requires inventing a commit. |

## 8. Remaining

1. **The G04 ambiguity finding** — read the fixture's two Site declarations against the served response and decide, from evidence, whether the premise or
   the runtime is wrong.
2. **Both-host green Baseline** at one revision, once G04 is settled.
3. The warm-latency finding of §4, with its own measured before/after.

Workspace: `work/uno-assurance` at `5ce0c8d`; `deployment/` equal to `c2c1d63` except the three authorized dictionary renames, proved to be the
candidate's own tree; scratch in `.temp/` (`probe-u03-transport.mjs` = the interception-versus-resolver measurement, `probe-controls.mjs` = the served
control inventory, `probe-performance.mjs` = the cold/warm measurement, `u03pubH.log` = the 1415/0 gate, `multi4.log` = the 182/1 gate, `dist10.log` =
the distribution verdict).

