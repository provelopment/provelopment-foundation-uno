# Execution report — the guard was the blocker, and it is now green

**Technical revision `46ef7e2`** (`work/uno-assurance`). `deployment/` still equals candidate
`c2c1d638dc9db63c36e53b885b48db66224c024c` apart from the three authorized dictionary renames.

## 1. What actually failed at `f84ca5b`, and why my local result misled me

Baseline `48545023626` failed on Ubuntu at **step 53, `U04 22-module consent hermetic guard`**, and Windows was cancelled by matrix fail-fast at step 49 — the same shape of cancel as before, so nothing was learned from Windows. The failing assertion was **`the intact runner satisfies every invariant`**, not the gate itself.

Two distinct defects were mine:

1. **Line endings.** My rewrite of `scripts/verify-u04-22-module-consent.mjs` wrote the whole file as CRLF (8029 CRLF, 0 LF). The guard compares runner text against LF-shaped expectations, so one of its cases began comparing a `\r\n` string with a `\n` one.
2. **A stale invariant.** The guard *requires* the literal restore statement `is restored to its committed bytes`, and separately proves that removing it fails the audit. I had strengthened restoration to compare against **the bytes this run captured before writing** — a stronger proof than "committed bytes", because a committed digest cannot tell an authorized activation from drift and that is precisely the failure this gate kept producing. The invariant list therefore still named the weaker statement.

My local `999/0` was truthful about the gate and silent about the guard: I ran the gate and not `tests/deployment/u04-22-module-consent.test.mjs`. That is a verification omission, not a product fault.

**Correction:** the runner is normalised back to LF (`git diff --ignore-cr-at-eol` on it is now **empty** — its committed content was already right), and the guard's invariant and its mutation case were moved to the stronger phrase. Now:

- `node --test tests/deployment/u04-22-module-consent.test.mjs` → **exit 0**, including every "the audit genuinely fails when …" case
- `npm run lint` → **exit 0**
- the gate itself → **999 passed, 0 failed**

## 2. HEAD length: measured, bounded, and left for MCA decision

I did not change production framing. What is measured:

| Evidence | Value |
|---|---|
| GET body | exactly the owned bytes (`963952/963952`, `766075/766075`) |
| GET type | `image/png` |
| GET framing | length **absent**, `transfer-encoding: chunked` — proved by the gate passing only on that branch |
| HEAD | `200`, same type, `length=none`, **body empty** |
| Route source | `servedHeaders(mime, length)` sets `content-length` for both verbs; the route also publishes `accept-ranges`, `206` slices and `416` with `content-range` |

So this is a **framework limitation, not an ownership defect**: the route declares the authorized length and the runtime drops it for the framings it chose. The oracle is not weakened — a response carrying neither the exact number nor an explicit chunked framing fails — but chunked framing is **not** offered as proof of a published length, so the plain-`200`/`HEAD` length remains a disclosed metadata gap. Tightening it would need a framing change, which is out of scope without a decision; I am reporting it rather than forcing it.

## 3. Verdicts: one honest stop, none invented

- **Distribution at `f84ca5b` was stopped by me, mid-run.** Once the guard failed hosted, that candidate was unqualified; letting it finish would have produced a verdict for a revision I already knew could not pass its own guard. It had reached `packaged` and no further line. Recorded as *not a verdict*.
- `dist10` (`1465/0/1`, payload SHA256 `58eb3c1021097fbadf327c9203df260ac6b2bc9ae2db26281c93f5cb04c8a87c`) remains the last certified verdict. `dist11` invalid, `dist12` no verdict, `dist13` never started.
- **Cold/warm at the final candidate: not measured.** Measuring while a distribution runs is exactly the contamination I have refused to report, and distribution must now re-run at `46ef7e2`.

## 4. Exact state and what is owed

Workspace: `work/uno-assurance` at `46ef7e2`, tree clean, `.documents/` complete with all eight files. Both hosted workflows were left preserved and read-only until they reached terminal state.

Owed, in order, and nothing else: **Baseline and Bootstrap at `46ef7e2`** (dispatched on push), **distribution at `46ef7e2`** with a clean tree and no concurrent fixture gate, then **cold/warm** on the idle candidate. The last two are the only items standing between this candidate and qualification, and both are uncontaminated-run problems rather than product problems.
