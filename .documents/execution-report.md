# Execution report — hosted suite past P6 and the U04 slice; two verdicts still owed

**Technical revision `5f106fd`** (`work/uno-assurance`). `deployment/` equals candidate
`c2c1d638dc9db63c36e53b885b48db66224c024c` apart from the three authorized dictionary renames, proved by digest and by tree identity (177 files,
`candidateExact: true`).

## 1. The hosted suite now runs to step 59 — P6 and the U04 slice are behind it

`Baseline 48528311159` at `f548d8e`, both hosts starting together, **no failure at any step before 49**:

| Host | Outcome |
|---|---|
| Ubuntu | **58 steps green**, then failure at *Verify U04 22-module and four-provider consent* (16 passed, 2 failed) |
| Windows | **cancelled** at step 49 — the matrix's `fail-fast`, not a product failure |

The steps that had blocked this campaign for several cycles now pass on a real hosted runner: **U03 published Pages (49)**, **Multi-Site P6 contract
(50)**, **three-Site P6 with its default-bearing and default-free phases (51)** and the **U04 A1 JSON slice**. That is the furthest the suite has ever
reached.

**The two failures at step 59 were the fifth instance of one pattern**, and are corrected here: `deployment/uno.config.json` was pinned to a historical
digest, and restoration was compared to that same constant. `M5.5` legitimately rewrote that file when it activated the Toronto Site, so the gate refused
— and the "is restored" assertion could never succeed. Both are now proved the way this file already proves the manifest: the selection is checked
**semantically** (each Site bound to a facet, a Site id and an absolute https origin; every preference naming a locale), its historical digest printed as
evidence, and restoration compared against **the bytes this run captured before it wrote anything**.

That correction is committed but **not yet verified locally or hosted** — it is the next thing to run, and it is stated here rather than assumed.

## 2. What this cycle's chain of pins taught, in one line each

Five gates carried the same stale constant, and each refusal hid the next: publication gate → multisite gate → U04 slice → its hermetic contract → the
22-module consent gate. None was a product defect; every one refused *before* asserting anything about the product, which is exactly why they surfaced in
sequence rather than together. The cure is uniform and now applied everywhere: **prove the declaration's meaning, keep its digest as evidence, prove
restoration against the run's own capture.**

## 3. G04 and confinement, as verified earlier this cycle (unchanged here)

- **G04 ownership by bytes**: three **distinct** valid authored PNGs, one per Site; each Site emits its own locator; each locator serves **that Site's**
  bytes with `image/png` and no foreign owner's bytes; `HEAD` agrees with an empty body; stripping the Site prefix changes the owner; three further
  locators refuse. **191 passed, 0 failed.**
- **Exact-origin confinement**: transport must be loopback *with a port*, no credentials/path/query; authority must be an exact lowercase DNS hostname;
  the resolver argument is validated before launch; every context blocks service workers and aborts anything whose origin is not exactly
  `http://<authority>` with an empty port. HTTPS-on-same-host, alternate-port and direct-socket navigations are each refused, and the guard refuses
  thirteen malformed shapes. **1423 passed, 0 failed.**

## 4. Open items, stated rather than implied

1. **`Content-Length` on owned media.** The route supplies it explicitly (`servedHeaders(mime, length)`), but my P6 assertion currently accepts its absence,
   and the served response was observed without one. The MCA is right that a missing header is not a successful metadata proof: the assertion must
   **require** it, and if the runtime strips it the route's framing must be corrected so the header survives. Not yet done.
2. **No distribution verdict at this revision.** `dist10` (`1465/0/1`, payload `58eb3c10…`) is the last certified verdict and was proved byte-identical to
   the `8567f98` run, so the packaged product is unchanged — but no run has certified this revision's payload. `dist11` is **invalid** (I ran a fixture
   gate concurrently; its single failure is disclosed, not erased) and `dist12` **exited without a summary line**, so it yields no verdict either. Two
   attempts lost to my own process handling, recorded here as such.
3. **A both-host green Baseline** on one revision, once item 1 and the step-59 correction are verified.
4. **Cold/warm re-measurement** on the idle final candidate; the `bef133e` figures (4137 ms cold, 1859 ms warm median over seven samples) are observations
   at that revision, not final-candidate measurements, and no attribution beyond "declaration re-read per request" has been demonstrated.

Workspace: `work/uno-assurance` at `5f106fd`; scratch in `.temp/` (`multi6.log` = 191/0 P6, `u03pubK.log` = 1423/0 publication, `u04c.log` = 482/0 slice,
`resp4.log`/`f5c.log`/`f4c.log` = responsive/F5/F4, `dist10.log` = last certified distribution verdict, `dist11.log` = the disclosed invalid run,
`dist12.log` = the run that exited without a verdict).
