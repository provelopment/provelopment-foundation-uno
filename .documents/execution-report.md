# Execution report — governance restored, consent gate green, two verdicts in flight

**Technical revision `f84ca5b`** (`work/uno-assurance`). `deployment/` equals candidate
`c2c1d638dc9db63c36e53b885b48db66224c024c` apart from the three authorized dictionary renames.

## 1. The governance break was mine, and it is repaired

I removed `.documents/execution-report.md` from the technical branch while publishing the previous report, which failed **both** hosted workflows at their
first governance check (`Bootstrap` step 5; `Baseline` step 18, 23 passed / 40 skipped). The file is restored by **selective synchronisation** from
`docs/mca-ia` — one path, `git checkout origin/docs/mca-ia -- .documents/execution-report.md`, no history rewritten, no guard touched — and the inventory is
now **exactly the eight canonical files**.

Proved locally before any push, then hosted:

| Run | Revision | Result |
|---|---|---|
| Bootstrap `48543758568` | `7d3df08` | **success, both hosts, 9/9 steps** |
| Bootstrap `48545023501` | `f84ca5b` | **success, both hosts** |
| Baseline `48545023626` | `f84ca5b` | **in progress** — Lint now green, Ubuntu at step 48, Windows at 45, no failures |

`node scripts/verify-bootstrap.mjs` reports `12 required files present, 8 canonical operating documents` locally.

## 2. The 22-module consent gate is green — 999 passed, 0 failed

The two failures the last Baseline reported were the **fifth instance of one pattern**: `deployment/uno.config.json` pinned to a historical digest, and
restoration compared to that same constant, so `M5.5`'s authorized Toronto activation made the gate refuse before it asserted anything about the product.
The selection is now proved **semantically** (each Site bound to a facet, a Site id and an absolute https origin; every preference naming a locale), its
historical digest printed as evidence, and restoration compared against the bytes **this run captured before writing**. The dead pin loops were then
removed rather than left as empty iterations — that removal was required because it broke `eslint`, and a clean lint is what let Baseline advance.

## 3. Owned-media `Content-Length`: measured, and the contract now demands it one way or the other

The route does supply it (`servedHeaders(mime, length)` in both `GET` and `HEAD`). On the wire it is **absent** — measured, not assumed: a
`length=none` on both verbs while the bytes are exact (`963952/963952`, `766075/766075`), the type is `image/png` and the `HEAD` body is empty. The
demonstrated cause is the framework: the node server re-frames a route-handler body as `transfer-encoding: chunked` and drops the route's own length.

The gate therefore no longer tolerates silence. It requires `framedLengthOrChunked` — the **exact authorized number** when the response carries a length, or
an **explicit chunked framing** when it does not — and any length that does appear on `HEAD` must equal the bytes, with an empty body. A response carrying
neither fails. **P6: 191 passed, 0 failed** with that stricter contract.

The residual is honest and recorded: the authorized length is not published as a header by this runtime, so a client cannot size the resource without
reading it. Correcting that is a framing change and I have not made one speculatively.

## 4. In flight, and what remains owed

- **Baseline `48545023626`** at `f84ca5b` — the furthest yet: Lint green, into the published-Pages step on both hosts with no failure. Its last blockers
  (governance, consent gate) are both cleared locally and hosted, so this is the run that can plausibly reach the end.
- **Distribution** started on the clean committed tree at `f84ca5b` with output and exit captured to `dist14.log`; still running. `dist10`
  (`1465/0/1`, payload `58eb3c1021097fbadf327c9203df260ac6b2bc9ae2db26281c93f5cb04c8a87c`) remains the last certified verdict; `dist11` stays disclosed as
  invalid (a concurrent fixture gate) and `dist12`/`dist13` yielded no verdict — `dist13` never ran because my inline redirect was malformed, which is a
  process fault of mine, not a product result.
- **Cold/warm** still not re-measured on the idle final candidate; the `bef133e` figures remain observations at that revision.

Workspace: `work/uno-assurance` at `f84ca5b`, tree clean, `.documents/` complete. Scratch in `.temp/` (`consent3.log` = 999/0 consent, `p6f.log` = 191/0 P6
with the stricter metadata contract, `dist14.log` = the run in flight, `dist11.log`/`dist12.log`/`dist13.log` retained as disclosed process failures).
