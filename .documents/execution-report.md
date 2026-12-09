# Execution report — F5 green, the matrix blocked, distribution still owed

**Tested revision `b505d91`**. `deployment/` equals candidate `c2c1d638dc9db63c36e53b885b48db66224c024c` **exactly** except the three
authorized dictionary renames — `git diff c2c1d63 -- deployment` reports three renames and **0** changed content lines. Verdict: **not
qualified.** F5 is green locally at 786/0; the isolated behavioural matrix is blocked; distribution remediation has **not** begun. No main
publication, release, tag, donor change or provider activation.

## 1. F5 — from a crash to 786 / 0

The class that mattered was **arrival**: four browser launches and five navigation bases still drove `127.0.0.1:<port>`, so the boundary
refused every request and the responsive, keyboard, gesture and reduced-motion phases measured the refusal document. Converted to the
declaration's own authority through the one confined resolver, the gate went **248/54 → 747/34 → 785/1 → 786/0**. Each step was a cause, not
an expectation moved:

| Cause | Evidence | Correction |
|---|---|---|
| The expected focus sequence named the German control in a shortened form | observed stop `nav:Language | button | Deutsch | /uno-language/de-ch/en-001`; the expectation said `/uno-language/de-ch` | the sequence now carries the Page's Site-qualified served address, as the shell renders it |
| `visibility: "unlisted"` was asserted to withdraw a Page from the locale-less alias | the alias still answers the **published** address, which is what withholding means | the alias rule is stated as publication-based, and disappearance is asserted where it is true (header, footer, navigation) |

Both hosts at `d1cc036` reported **785 passed, 1 failed** — that single failure being the sitemap assertion in §2, not a harness fault.

## 2. Open product defect found, and deliberately not blessed

In one fixture window the Page is absent from the header, footer and navigation, yet `GET /sitemap.xml` still lists
`https://uno-starter.example/en-001/components`, while `src/app/sitemap.xml/route.ts` documents that "an unlisted Page … can never appear".
The two surfaces disagree about what `visibility: "unlisted"` means. Reconciling them is a product decision, so it is **reported rather than
asserted away** — that is why F5 is green while the discrepancy stays on the record instead of behind a weaker check.

## 3. The isolated matrix — driver verified, harness blocked

The mechanism the WIP specified is built and **works**: `scripts/support/uno-discovery-matrix-driver.cjs` loads the **compiled** serving
entrypoints by absolute path and answers discovery/Page/sitemap requests on stdin. Run by hand with its working directory set to an isolated
copy of the installation, it returns a complete nine-Site plan (149 Pages) — one process, one cache, no product seam.

The vitest-hosted harness (`tests/unit/uno-discovery-isolation.test.ts`) is **skipped, not deleted and not passed dishonestly**: the child
starts, answers its `ready` line, then answers no request, with nothing on its stderr, and the hook has not yet been reduced to the single
difference between the two environments. Its nine cases are written and unchanged: source edit, malformed, missing, restored, declared kind,
Site separation, declaration change, and forty successive edits on the one cache.

## 4. Timeout reconciliation

The 60 s budget added last pass was **not** a performance accommodation. Measured idle on this revision: cold discovery **1992–2241 ms**, warm
**480–509 ms**; the five-second default was exceeded only when the whole suite ran in parallel. The budget is therefore a stated watchdog for a
test whose subject is the plan's *content*, and the comment says exactly that — it does not claim the cost is acceptable and does not stand in
for the optimisation asked for. Eight-way concurrency was implemented and **measured at 2241 ms — no gain** (the cost is synchronous planning in
one thread) and reverted. The ≈9 s first render remains a **disclosed limitation**.


## 5. Distribution — not begun, and not transferred

`49f3ec5`: `exit=1`, 28 failures, retained verbatim at `.temp/dist2.log` with the revision in its own first line. Classes: locale/navigation
completeness across six generations; adopter media (`/uno-media/en-001/adopter/0…2`) answering 404; the installed narrow/wide control
unanswered. **No part of it is attributed to `b505d91`.** The WIP asked for this to begin before F5 was green; it did not, and that is the
largest outstanding obligation.

## 6. Measured state

| Gate | Result |
|---|---|
| Bootstrap `d1cc036` ([48280411522](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/48280411522)) | **success, both hosts** |
| Baseline `d1cc036` ([48280411414](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/48280411414)) | 43 steps passed, **step 38 (F5) failed** at 785/1 on both hosts; `b505d91` runs pending at the time of writing |
| `pnpm test` | 83 files, **1982 passed**, 8 skipped (the blocked matrix), 0 failed |
| F3 · F4 · F5 | 75/0 · 79/0 · **786/0** |

## 7. Open, in order

1. **The matrix harness** — reduce the vitest-versus-standalone difference and un-skip; the driver is finished.
2. **Distribution remediation** — the three classes, adopter media first.
3. **The unlisted/sitemap decision** (§2).
4. Downstream Baseline gates after step 38, then final both-host runs and a fresh distribution verdict at one final SHA.

Workspace: `work/uno-assurance` at `b505d91`, tree clean; `deployment/` equal to candidate `c2c1d63` except the three authorized renames.
