# Execution report — R3.1 fixture integrity, R3.2 installed-release serving

Owner authority: the corrections R3.1, R3.2, R4.1 and R4.2. This report replaces the previous account and states what was
changed, what was verified, and what remains open. It is evidence, not authorization.

## Candidate

Technical branch `work/uno-assurance`, HEAD **`aeaa533`**, four commits on top of `0e35385`:

| Commit | Subject |
| --- | --- |
| `c60dd86` | R3.1: remove committed fixture residue, guard interruption, and send the declared request authority |
| `11372db` | R3.1: keep the absent-header contract the refusal checks compare against |
| `56be991` | R3.2: assert the docs payload by document, not by a count pin |
| `aeaa533` | R3.2: probe the installed release on its declared authority, not loopback |

The completed content migration, native module compositions, qualified preference controls and the approved nine-Site,
149-Page topology are untouched: the declaration digests are still `2bba1cab…` (manifest), `071c9e4d…` (selection) and
`8b1644bc…` (presentation), byte-identical to the authorised values. No main publication, release, tag, donor modification,
provider activation or reduction of scope.

## R3.1 — fixture transaction integrity (done, verified)

### Origin of the hosted report

Both symptoms of run `48004747079` reproduce locally in one gate, `scripts/verify-u04-module-extension.mjs`, and both had
identifiable origins:

1. **Pre-existing fixture files.** Three files were committed into the content root: `module-extension.en-001.json`,
   `module-extension-home.en-001.json`, `module-extension-control.en-001.json`. `git log` names the commit that introduced
   them: **`aed5650`** — my own broad `git add -A` in the previous stage swept up residue that an earlier interrupted run had
   left on disk. The transaction itself was not at fault: it refuses precisely because `lstat` finds the file
   (`fixture:pre-existing:<path>`), which is correct and was reported as a failure.
2. **HTTP 404 for the committed starter Home.** Not a product defect and not caused by the residue. The gate requested
   `/en-001` with **no `Host` header**, so the request authority was `127.0.0.1:<port>`. A version-2 declaration binds an
   origin per Site and the serving boundary refuses an authority no binding declares — correctly. The fixture phases passed

### Corrections

- **Residue removed**, and made impossible to re-commit silently: `.gitignore` now excludes
  `/deployment/efs/content/module-extension*.json` with the reason recorded. They are generated fixture sources, never
  content, and must never be packaged.
- **Interruption guard.** `try/finally` covers a throw but not a signal, which is how the residue was created. The transaction
  module now exports `armUnoFixtureInterruptionGuard()`, which restores through the same identity-checked removal and
  byte-exact write on the first `SIGINT`/`SIGTERM`, reports the outcome, and exits `130`/`143` so an interrupted run can never
  read as a pass. A second signal is ignored so a restore is never torn in half. It is wired around the installed window in the
  gate and disarmed on the normal path.
- **Residue is now named, not inferred.** `fixtureResidue()` probes the fixture paths with `lstat`, and the gate asserts
  absence **before** and **after** the run — the before-check is why this class of pollution is now a diagnosis rather than an
  unexplained refusal. A `fixture:pre-existing:` refusal is labelled "the deployment content root holds no leftover fixture
  source (…)".
- **Request authority corrected.** The gate now sends the authority the *currently installed* declaration declares
  (`declaredRequestHost()`, reading the live selection in both forms) — and, critically, does so through `node:http` rather than
  `fetch`, because the WHATWG fetch standard makes `Host` a forbidden header: a "fetch with Host" silently left as
  `127.0.0.1:<port>`, which is why the first attempt at this fix appeared to change nothing.

### Verification

| Check | Result |
| --- | --- |
| `node scripts/verify-u04-module-extension.mjs` | **53 passed, 0 failed** (was 17/4) |
| `node --test tests/deployment/u03-fixture-transaction.test.mjs` | **31 passed, 0 failed** (was 28; three new interruption cases) |
| `pnpm typecheck`, `pnpm lint` | clean |
| Residue after the run | 0 files; `git status` clean |

The refusal checks were not deleted and mutation sensitivity was not weakened. The suite's exact-export invariant was
**extended, not relaxed** — it now names all three surfaces with the reason each exists. Three new cases prove an interrupted
transaction restores byte-exact originals, removes every fixture source, and exits `130`/`143` exactly once; a fourth proves a
refused transaction leaves the tree untouched. The seven deterministic write-fault cases and the fail-closed scratch-retention

## R3.2 — installed-release serving and discovery (root cause corrected; full run not completed)

**Every one of the 65 remaining clean-room failures has one cause, and it is in the harness.** The distribution gate probed
content on `localhost:<port>`, from an explicit comment that this was "the documented operator check". Under a version-1
declaration that was true; under the approved version-2 topology it is false, because an undeclared authority is refused. That
single line produced the whole cluster: `robots.txt` 404, `sitemap.xml` 404, therefore a sitemap with **0** of 149 addresses,
therefore no Page to iterate, therefore "every published Page is served" over an empty list and "the starter Home renders"
unproven. Installation, packaging, upgrade, rollback and the adopter phases all passed — which is exactly why the cluster looked
like a product defect rather than a probe defect.

Corrected in `scripts/verify-u06-distribution.mjs`:

- content checks send the **declared canonical authority** (`base.host` from the entry binding, resolved in either declaration
  form);
- the **readiness probe** sends it too — a loopback probe could never observe readiness on a bound installation, so the gate
  would have waited out its timeout on a server that was up the whole time;
- the docs inventory assertion is the **per-document** check it was already written to be, with a floor instead of a count pin.
  The 13th document is `docs/provenance/web1-demo-migration.md`, which the distribution must carry: a count pin made adding a
  document fail instead of requiring it to be shipped.

**Not claimed.** The corrected run did not complete within this session, so I have no verdict for it and assert none. What the
attempt did establish is a measured cost, recorded so the next execution is planned rather than discovered: with serving
actually working the gate performs roughly **600 real Page renders across four installations at about 2 s of CPU per render**
(~1 500 s of CPU in 25 minutes before it was stopped). It needs on the order of an hour of exclusive machine time and must not
share the machine with other gates — a full-suite run alongside it produced one flaky failure
(`tests/unit/uno-serving-qualified-authority.test.ts`) that passes **6/6 in isolation**.

## Not done

- **R3.2 is incomplete.** The correction is applied and its root cause proved against the code and by direct experiment, but the
  full clean-room run is outstanding, so no distribution claim is made and the obligation that no failed applicable distribution
  assertion may remain is **not yet satisfied**.
- **R4.1 not run.** The complete Baseline/Bootstrap sequence (browser, responsive, security, media, SEO, contact, distribution)
  was not executed end to end. What *was* re-verified after the gates that did run: declaration digests unchanged (`2bba1cab…`,
  `071c9e4d…`, `8b1644bc…`), `git status` clean, no fixture residue, no stray processes.
- **R4.2 not run.** Nothing was pushed as a candidate for hosted verification in this stage, no hosted job was inspected and no
  workflow was dispatched. Both-host qualification therefore remains outstanding.
- Nothing was published to main, tagged, released or activated.

case still pass unchanged.

   because a version-1 declaration binds no origins to check, so only the committed phase failed. Proven by direct experiment:
   the same build answers `200` for `/en-001` when `Host: uno-starter.example` is sent and `404` when it is not.
