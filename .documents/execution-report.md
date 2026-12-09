# Execution report — regional dictionaries corrected, F5 reached the browser phase

**Tested technical revision `0037798`** (product: serving module; gates: F5). `deployment/` now differs from candidate
`c2c1d638dc9db63c36e53b885b48db66224c024c` **only** by the three authorized dictionary renames below — zero content bytes changed. Verdict:
**not yet qualified.** F5 runs locally to 248 passed / 54 failed; the distribution remediation is not done. No main publication, release,
tag, donor change or provider activation.

## 1. Regional dictionaries — the authorized correction

`en-AU.json`, `en-CA.json`, `en-US.json` → `en-au.json`, `en-ca.json`, `en-us.json`, each a **pure rename** (Git reports `R`, `0` changed
lines; sha256 of every file unchanged). Renamed through an intermediate name so the case-insensitive Windows filesystem cannot collapse them;
no collisions, no other path referenced the old names. The reader now enumerates **all five** authored dictionaries (`en-001`, `en-au`,
`en-ca`, `en-gb`, `en-us`) instead of two, and F4 still passes **79 / 0** with the same assertions — the gate derives its expectation from
the authored keys, so it accepts the corrected inventory without being relaxed.

## 2. The discovery cache: description now matches behaviour

The MCA is right that the comment and the code disagreed. The store is reached only after the planner accepted, so **an accepted plan is
cached and nothing else**; a source that cannot be read, or that the planner refuses, is re-planned on the next request. The comment now says
so, and a test pins the ordering (`if (!planned.accepted) return null;` precedes `byKey.set(...)`).

Measured on this revision, idle, in-process: **cold 1992–2241 ms, warm 480–509 ms**; page plan 48 / 15 ms; media 15–24 ms; page TTFB
9076 ms → ≈100 ms warm. A concurrency experiment (eight candidates at a time) was implemented, **measured at 2241 ms — no gain** — and
reverted: the cost is synchronous validation and planning inside one thread, which promises cannot overlap. The ≈9 s first render after boot
remains a **disclosed limitation**, not accepted performance; it is now attributed to cold planning rather than discovery alone.

The heavy plan test that began timing out under full-suite load (2 s idle against a 5 s default budget) now states a 60 s budget with the
measured reason in the test, rather than the cost being hidden by a cache that was wrong.

**Still owed:** the isolated-fixture behavioural matrix the WIP asks for (source edit, visibility change, malformed / missing / restored
source, JSON-versus-Markdown precedence, qualified-Site separation, declaration change). It is not delivered, and the reason is structural:
the serving entrypoint resolves its root from the process working directory and takes no root argument, so an isolated fixture cannot be
addressed through the public API. The honest options are a test-only root parameter or moving the cache into its own module with an injected
loader; both are product-shape decisions, not gate edits, and I did not take one unilaterally.

## 3. F5 — from a crash to the browser phase

Hosted at `1df5f2f` it was 98 passed / 32 failed, then `Error: the run ended with an unhandled error` — the report printed, the process died,
and the crash was reported instead of the observation. Local: **98/32 → 126/4 → 198/3 → 248/54**, each step a cause found rather than an
expectation moved.

| Cause | Evidence | Correction |
|---|---|---|
| The fixture declared `de-CH` for **nine** Sites and gave all of them the **same** German source | in-process plan: `publication-refused`; the two-locale Page answered 404 and 24 assertions cascaded | scoped to `foundation/main`, duplicate guarded |
| The geometry phase drove the browser at `127.0.0.1:<port>` | frame `null`, reading column `0 px`, no layout control — all three are the refusal document | launched with the declaration's own authority, as the shell already was |
| The language control's address was expected in a shortened form | probe: `POST /uno-language/en-001/about` → **404**; `/uno-language/en-001/en-001/about` → **303 → /en-001/about**; `/uno-language/en-gb/about` → **303 → /demo-1-london/en-gb/about**, i.e. a bare path re-homes the visitor to another Site | expectations aligned to the Site-qualified served address in F4 and F5 |
| Two assertions required the **loopback** authority to answer a choice | `POST` on the socket name → 404, no cookie | rewritten as refusals: an unbound name may not record a preference |
| Two assertions required the locale-less entry to redirect on a **cookie** and on `Accept-Language` | probe: `/about` answers 307 → `https://uno-starter.example/en-001/about` for a plain request, with `uno-language=de-CH`, and with `Accept-Language: de` | rewritten to the accepted architecture: a Page never reads a cookie, so the entry answers the declared default to everyone and the document applies the saved choice |
| The crashing run **leaked its fixtures** | `uno.config.json` left patched, `home.de-ch.json`, `about.de-ch.md`, `de-ch.json`, brand files abandoned | removed; an un-awaited `waitForResponse` can no longer abort the run, and restores are reached |

The leak is why two earlier local runs disagreed with each other: they started from a tree a crashed run had already mutated.

**Remaining 54** are all `F5_BROWSER`: the responsive composition at four widths in both schemes. That phase had **never executed** before this
pass, because every earlier run died earlier. Four browser launches in that region (`1072`, `1478`, `1786`, `2111`) still start without the
declaration's resolver mapping and without the HTTPS-upgrade flag — the same arrival question, in the one place not yet converted.


## 4. Distribution — evidence retained, remediation not done

At `49f3ec5`: **`exit=1`**, 28 streamed failures, revision in the run's own first line, verdict written on `close` after the child's streams
drained. Retained verbatim at `.temp/dist2.log`. The three classes, from that log:

- `U06_CLEAN_A/B`, `U06_UPGRADE`, `U06_GENERATIONS_A2`, `U06_ROLLBACK`, `U06_CONTINUOUS_ROLLBACK` — *every Page declares the authored full
  locale* and *navigation links every other published Page*, across six generations;
- `U06_SERVED` — the adopter's own media (`/uno-media/en-001/adopter/0`, `…/1`, `…/2`) answering **404** where 74 bytes of runtime-owned
  bytes were declared;
- `U06_INSTALLED R6` — the installed narrow/wide control (`/uno-layout/narrow/en-001/about`) unanswered, with the layout, geometry and
  restoring submission assertions behind it.

None of this is transferred to `0037798` and none of it is claimed. Diagnosing and correcting it is the largest remaining obligation, and it
was not reached in this pass.

## 5. Measured state

| Gate | Result |
|---|---|
| Bootstrap `a61b163` ([48265675662](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/48265675662)) | **success, both hosts** |
| Baseline `a61b163` ([48265675545](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/48265675545)) | **in progress** at the time of writing; the last completed one (`1df5f2f`, [48259236549](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/48259236549)) passed 43 steps and stopped at step 38 (F5) |
| `pnpm test` | **83 files, 1982 tests, 0 failures** |
| `test:actions` (F1) · `test:media` (F2) | 52 / 0 · 65 / 0 (unchanged behaviour) |
| `test:seo` (F3) | **75 / 0** |
| `test:locale` (F4) | **79 / 0**, now over the corrected five-dictionary inventory |
| `test:presentation` (F5) | **248 / 54**, all remaining in `F5_BROWSER` |

Revisions this pass: `a61b163` (dictionaries, F5 scoping and arrival, cache wording), `0037798` (locale-less entry asserted to the
architecture; the gate reaches the responsive phase).

## 6. Open, in order

1. **F5_BROWSER** — convert the four remaining browser launches to the declaration's authority and re-run; then the responsive, gesture and
   recovery assertions can be judged on their merits for the first time.
2. **Distribution remediation** — the three classes above, starting with the adopter-media 404s, because that harness resolves locators itself
   and predates the public-address form, and with the locale/navigation completeness assertions that fail in *every* generation (which points
   at one shared expectation rather than at six regressions).
3. **The behavioural cache matrix** — requires the root-seam decision named in §2.
4. Downstream Baseline gates after step 38 — responsive, U03/U04 and the distribution steps — none of which have run on this revision; then
   final both-host runs and a fresh distribution verdict at one final SHA.

Prior reports by revision: `9a7d11b`, `1af5595`, `11e5903`, `59ea420`. Workspace: `work/uno-assurance` at `0037798`, tree clean;
`deployment/` equal to candidate `c2c1d63` except the three authorized dictionary renames.
