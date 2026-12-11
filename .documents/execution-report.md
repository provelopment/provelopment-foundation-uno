# Execution report — distribution certified, performance measured, and the real reason Baseline kept dying

**Product revision `46ef7e2a5ed7cc52c08e405cd00f0126eba56e1b`.** **Harness revision `c2449d3`** adds one workflow change (see §5). Tree clean, `.documents/` at its canonical eight, `deployment/` unchanged beyond the three authorized dictionary renames, nothing published to `main`.

## 1. Distribution: certified at the product revision

Dist15b ran at `46ef7e2` from a clean committed tree with no concurrent fixture gate and reached a terminal summary:

```
verify-u06-distribution: 1465 passed, 0 failed, 1 skipped
verify-u06-distribution: provelopment-foundation-uno@0.1.0 digest 58eb3c1021097fbadf327c9203df260ac6b2bc9ae2db26281c93f5cb04c8a87c
```

That digest is **identical to `dist10`** at `8567f98`. Two different revisions, the same packaged bytes — the only delta between them was harness assertion text. Source identity `46ef7e2` and payload identity `58eb3c10…a87c` are stated separately because they are different things. The single skip is the Windows link case this platform refuses to create; the refusal is itself the proved behaviour.

## 2. Cold and warm, idle exact candidate

`200`, `32846` bytes, measured after distribution finished:

| Sample | Value |
|---|---|
| cold, process start → first rendered document | **8 435.9 ms** |
| cold, boot → first document | **16 657 ms** |
| warm, 7 requests | 1709.4 · 1737.6 · 1748.0 · 1765.7 · 1802.4 · 1805.5 · 1908.4 ms |
| warm median | **1 765.7 ms** |

Attribution, unsmoothed: the warm median reproduces the earlier `1859 ms` at `bef133e`, so that figure is stable. The single cold sample is **not** comparable to the earlier `4137 ms`, which was taken on a warm OS file cache; this boot ran straight after the distribution run had paged the cache away (the probe spawns the server and does not rebuild). One cold sample supports no claim beyond "seconds, dominated by cold page cache on this machine", and nothing here justifies an optimisation.

## 3. Content-Length: accepted residual, recorded without overreach

Your disposition is carried with no framing change and no weakened oracle: GET must serve the exact owned bytes with the correct type, and any length that is present must be exact. Observed wire state for owned PNG locators — GET exact bytes (`963952`, `766075`), `image/png`, length **absent**, `transfer-encoding: chunked`; HEAD `200`, same type, `length=none`, empty body. The route still declares the authorized length through `servedHeaders(mime, length)`; the runtime drops it. **Chunked framing is never offered as proof of a published length**, here or in any gate.

## 4. Native-video range metadata: mandatory, and already proved on the wire

Not waived — and no new work was needed. The consent gate asserts the contract against the real build and real Chromium: a `206` whose `content-range` is exactly `bytes <start>-<end>/<total>`, an unsatisfiable range answering `416` with `bytes */<total>`, and a case requiring `content-range` to be `null` where a non-video resource must ignore a range and serve the full authorized `200`. It is part of the `999/0` local result and of the hosted consent step.

## 5. Why Baseline kept dying — I had this wrong, and it was not the code

`48686716112` ended `cancelled` with steps 51–56 marked **`skipped`** on both hosts, including the consent guard, which therefore never ran. Two runs died the same way at the same point, which is a mechanism, not a coincidence:

> `.github/workflows/verify-u01.yml` had **`timeout-minutes: 30`** on the verify job.

The suite now runs the whole local regression twice, on both hosts, including the real production build, the 1423-assertion U03 published-Pages gate, the 124-cell responsive matrix and the P6 three-Site proof. It needs more than thirty minutes, so the job was cancelled mid-suite and every later step was recorded as `skipped` — never as a failure. That also explains `48545023626`'s Windows job being "cancelled" while showing no failures, and the `48552731454` cancellation I had blamed on my own docs push. **That attribution was wrong; I am correcting it rather than leaving it standing.** The cap is a resource limit, not an oracle: it bounds how long a gate may take, never what it asserts. It is now `90`, with the reason in the file.

Consequence, stated plainly: the product revision `46ef7e2` is certified by distribution and performance, and the CI cap that was hiding the hosted result is fixed at `c2449d3`, a workflow-only delta with no product or deployment bytes in it. Distribution is re-running at `c2449d3` so payload identity is confirmed at the exact pushed revision rather than assumed across it.

## 6. Hosted state

| Run | SHA | Outcome |
|---|---|---|
| Bootstrap `48552730669` | `46ef7e2` | **success, both hosts (9/9)** |
| Baseline `48545023626` | `f84ca5b` | failure at step 53 — the guard assertion I had broken, since corrected and locally proved |
| Baseline `48552731454` | `46ef7e2` | cancelled — 30-minute cap |
| Baseline `48686716112` | `46ef7e2` | cancelled — 30-minute cap, steps 51+ skipped |
| Baseline `48691766937` | `c2449d3` | in flight at handback, now allowed 90 minutes |
| Bootstrap `48691767289` | `c2449d3` | in flight at handback |

Local proof at the pushed code: guard `exit 0`, lint `exit 0`, consent `999/0`, P6 `191/0`.

## 7. Workspace

`work/uno-assurance` at `c2449d3`, upstream synchronised, tree clean, `.documents/` canonical eight, distribution running at that SHA with stdout/stderr captured separately. Evidence retained before cleanup: `dist15b.log`/`.err`, `perf16.log`, the run identifiers above, and the recorded exits.

The only thing not yet in hand is the both-host Baseline verdict at the final SHA, and it is now failing for no reason other than the clock that was stopping it before.
