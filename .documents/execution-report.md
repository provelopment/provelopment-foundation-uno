# Execution report — installation eligibility and mutation authority (`IC5.6`)

**Assignment:** [current WIP](plan/wip-plan.md). **Authority:** the Owner request that carried the current-WIP prompt, with
[AGENTS.md](../AGENTS.md) and the [MCA procedure](mca-sop.md). **Date:** 2026-12-04. **Assigned branch:** `work/uno-assurance`.
**Documentation branch:** `docs/mca-ia`.

This report is evidence, not authorization. Nothing here merges main, deploys, tags or releases, and every optional transmitting
integration stays OFF.

## 1. Revisions

| What | Where | Revision |
| --- | --- | --- |
| Canonical documentation base adopted by this work | `docs/mca-ia` | `0e6bc6fd7bdd4ebeede635f1c69a251bc0310574` |
| Previous technical head | `work/uno-assurance` | `67cb5cde50467d535b98567b97e1a2fd9fd1cb1c` |
| **Implementation head** | `work/uno-assurance` | `7590a76ada93827a70442184467e51443b36a577` |
| Preserved local implementation candidate (untouched) | `main` | `12743d8`, 43 commits ahead of the published baseline |
| Published production baseline (untouched) | `origin/main` | `cc78e3618d09a151d02dfc7960f74f2167b0383d` |
| This report | `docs/mca-ia` | the commit that contains this file |

Thirteen files changed against the previous head, +1,304 / −293: two shared contracts (`scripts/uno-installation-eligibility.mjs`,
`scripts/install-release.mjs`), the packager, the distribution gate, the workflow, the focused suite, and the canonical documents synced from
`0e6bc6f`. No production merge, no deployment, no release, no tag.

## 2. Preparation authority no longer infers absence from an eligibility failure

`inspectInstallTarget` returned `fresh: true` whenever no release **passed** inspection. A damaged completed generation, a completion that was
a link, a completion that existed beside its checkpoint and a directory nobody could classify were therefore all read as "nothing is
installed" — the silent-repair path that repoints an installation and abandons the adopter's Pages.

Absence is now **proved**:

| Target state | Answer |
| --- | --- |
| does not exist; empty; holds only `releases/` with generations *exclusively proven* abandoned | `fresh: true` |
| validated record naming an eligible active generation | `fresh: false, previous, completion` |
| record absent and the root holds anything other than `releases/` | `installation:record-absent-but-occupied` (the entry is named) |
| record absent and `releases/` is a link, a file, unreadable | `installation:releases-linked`, `installation:releases-invalid`, `installation:releases-unreadable` |
| record absent and a generation is completed | `installation:record-absent-but-completed` (unchanged) |
| record absent and a generation is not provably abandoned | `installation:record-absent-but-occupied`, naming the generation and the layer that failed (e.g. `completion:record-malformed`) |
| damaged or unreadable record; active generation ineligible | unchanged refusals |

## 3. Reclamation is not eligibility

`reclaimInterruptedGenerations` deleted a directory when `readCompletion(candidate)` was `null`. That function is `null` for a malformed
completion, a linked completion, a completion that is a directory, and a completion that exists **beside** a checkpoint — so "damaged" and
"both present" were deletable, and the checkpoint grammar was checked by a loose string comparison.

Deletion now requires the same predicate preparation uses, `inspectAbandonedPreparation`, and every part of it is read-only:

- the installation root is a parameter (the releases root is derived from it) and both are inspected with `lstat` — a junction at either is a
  refusal, not a traversed tree;
- the candidate is a real directory physically inside `releases/`, not reached through a link;
- completion presence is decided by `lstat`, where **only `ENOENT` is absence**. A file, a link, a directory or an unreadable entry is
  *protected*, regardless of whether the generation would be eligible;
- the checkpoint must be a real regular confined file whose `record`, `name`, `version`, `commit`, `digest`, `generationId`, `mode` and
  `startedAt` are valid — and its identity must be exactly the directory's name;
- the whole deletion plan is built before the first `rmSync`, under the documented exclusive-maintenance precondition;
- a plain file an operator left in `releases/` is preserved: this function's authority is over abandoned generations, nothing else.

## 4. Rollback authority and a predecessor identity that can be checked

`rollbackRelease` treated an absent current record as an empty installation and then restored the newest eligible candidate. That is a silent
repair of state nobody proved, and it also ignored what the record had promised: `previous` was a **path**, with no statement of *which*
generation was supposed to live there.

The record now carries `previousIdentity` — the six identity fields of the predecessor, projected from the predecessor's own validated
completion when the new generation is published. Never invented, never inherited from the release being installed.

| Rollback input | Behaviour |
| --- | --- |
| populated installation, record gone | `rollback:record-absent-but-installed` — reported, never recovered |
| target never installed | `rollback:nothing-to-restore` |
| `previous` + `previousIdentity`, path states that identity and is eligible | restored |
| `previous` + `previousIdentity`, path ineligible or stating another identity | `rollback:predecessor-mismatch` — never reinterpreted as "another generation" |
| `previous` only (a record written before this contract) | the promised path is honoured when it is independently eligible; otherwise the documented deterministic fallback (newest eligible, generation id tie-break) applies and says which generation it restored |
| `previousIdentity` with no `previous` | `installation:record-invalid` / `previousIdentity` when the record is read |
| publishing a predecessor without its identity | `installation:previous-identity-required` from `writeRecord`, and from `activatePreparedGeneration` **before** the launcher is replaced |

Every refusal preserves the active record, the launcher, the support module and both generations byte for byte; the controls assert that with a
full-tree inventory, not with a spot check.

## 5. Preconditions before mutation

`installRelease` created `releases/` and reclaimed *before* validating the proposed generation path and the pnpm that would run. A refused
toolchain could therefore still delete another installation's abandoned generation.

The sequence is now: release and identity → confinement → releases root (`lstat`) → preparation authority → **allocation, collision and the
path's link chain** → the actual pnpm → *then* `mkdir`, reclamation, copy, install, build. The collision check uses `lstat` through
`pathPresent`, so a **dangling** link is a collision — and the link check runs first, so it is named as the prohibited path it is. The
same-active no-op uses the completion this transaction already validated instead of parsing the same file a second time.

Two refusal proofs drive the real `installRelease` with a **real packaged candidate payload**:

1. a junction standing at exactly the generation the transaction would use (`createId` pinned) → `install:prepared-path-link:…`, the
   installation inventory byte-identical, nothing written through the link;
2. a `pnpm` shim that reports `7.0.0` → `install:toolchain-pnpm-unsatisfied:required=9:actual=7.0.0`, the inventory byte-identical, the
   abandoned generation still present — and the shim's invocation log contains **exactly `--version`**, so no install and no build ran.

## 6. Fail-closed payload inventory

The packager walked the filesystem with `stat` (which resolves links) and never asked git. A link inside a packaged input would have been
followed — copying an external tree into a candidate — and an ignored artefact could have entered a payload the commit does not describe.

`collect` now uses `lstat` and **refuses** a link (naming it) or a special file instead of following it, and every packaged path must be
tracked by git (`git ls-files -z`, one call) or the packager throws. Both directions are proved in the distribution gate: the built payload
carries no link, and a junction placed inside `docs/` makes `packageRelease` refuse rather than copy it. The payload identity changed with the
canonical README: `3ba315500cd7313226fa3c1d39b6cd5e510d426380fc4f078727fcba12106528`.

## 7. Small structural follow-through

- Canonical documents synced from `0e6bc6f`: `.documents/` still holds exactly the eight canonical files, and the MCA's README correction is
  adopted (the release excludes `.documents`; project-only links point at GitHub; development commands are source-checkout instructions).
- `docs/` still holds the twelve product documents; all twelve ship and no internal governance document does. Provenance bytes are untouched
  — the historical paths in `source-inventory.md` are historical and resolve through the architecture's immutable links.
- The focused suite is now a **blocking step on both hosts** in `Verify U01 baseline`. `pnpm test` selects `tests/unit` only and the workflow
  lists its deployment suites by name, so without that step these controls would never have run in CI.

## 8. Verification evidence

Local, Windows 11, Node `v26.13.1`, pnpm `11.6.0`, at `7590a76` with a clean working tree. The distribution gate and the packaged-payload
control both ran **after** the commit, because the packager refuses to label uncommitted bytes as the candidate — which is the production rule,
not a test convenience.

| Command | Result |
| --- | --- |
| `node --test tests/deployment/uno-installation-eligibility.test.mjs` | **68 passed, 0 failed, 0 skipped** — the 54 retained controls plus 14 new ones, including the packaged-payload ordering control |
| `pnpm test:distribution` | **493 passed, 0 failed, 1 skipped**; digest `3ba31550…` (was 491 passed; two new inventory controls) |
| `node --test tests/deployment` | **542 passed, 0 failed, 0 skipped** (was 528; the 14 new controls) |
| `node --test tests/bootstrap.test.mjs` + `node scripts/verify-bootstrap.mjs` | 20 passed; `OK — 12 required files, 8 canonical operating documents` |
| `node --test tests/architecture/u01-boundaries.test.mjs` | 47 passed, 0 failed |
| `pnpm test:architecture:graph` | graph 171 modules, 530 edges, 2 client modules — **PASS** |
| `pnpm test:boundaries` | 170 files, 483 resolved edges, **0 violations** |
| `node scripts/verify-vercel-readiness.mjs` | **PASS — 134 checks, 0 failed** |
| `pnpm test` (vitest) | 73 files, **1921 tests passed**, 0 failed |
| `pnpm lint` / `pnpm typecheck` | clean / clean |

The new controls, named as they run:

- **Preparation authority:** one table-driven control covers a damaged completed generation, a linked completion, a completion that is a
  directory, a completion beside its checkpoint, a checkpoint describing another generation, a directory that is neither preparing nor
  complete, and an entry this installer did not write. Each must be refused as *occupied*, and each refusal must name the layer that failed.
- **Reclamation:** one table-driven control covers nine protected states — malformed, linked, directory and present completions beside a
  checkpoint; a checkpoint with no commit, an impossible start time, another generation's identity and an unknown mode; and a directory with
  no checkpoint at all. Every one must survive, and `reclaimed` must be empty. Two further controls preserve an operator's own file in
  `releases/` and refuse a junction at the installation root or at `releases/` without deleting anything through it.
- **Rollback:** seven controls — a populated installation with no record, a target never installed, the recorded predecessor restored with the
  replaced generation's identity published, a predecessor that no longer states the recorded identity, a predecessor that can no longer start,
  a pre-`IC5.6` record whose promised path is honoured, and a record naming an identity without a path.
- **Record contract:** the writer refuses a predecessor without an identity and a malformed one, byte-identically; activation refuses an
  unidentified predecessor *before* the launcher is written and the generation that was serving still starts.
- **Ordering:** the packaged-payload control described in section 5, which asserts an unchanged full-tree inventory and a shim log of exactly
  `["--version"]`.

The one distribution skip is the case that gate already carried: this workstation refused to create a *file* symlink for "a payload file that is
a link is refused naming the file", so it reports the skip instead of assuming a pass. The packager's own link refusal is exercised
independently, at the packager boundary, through a junction.

## 9. Deployment history — observed, not assumed

| Commit | Branch | Vercel status | What it shows |
| --- | --- | --- | --- |
| `a148b0f`, `cd742b0`, `0e6bc6f` | `docs/mca-ia` | none | documentation-only commits on a branch whose suppression is committed |
| `e6adaa5`, `67cb5cd`, `7590a76` | `work/uno-assurance` | none | the technical branch produces no deployment at all |

No dashboard setting was changed, no deployment was requested, and production main is untouched at `cc78e36`.

## 10. Not verified in this session, and why

- **The browser suites** (`verify-u03-published-http`, `verify-u03-multisite-http`, the U04 JSON-slice browser runner, the U04 22-module
  browser runner and the contact/site browser gates) were not run locally: they drive Chromium through fixture installations, and this
  assignment changes none of them. The hosted job is the instrument that executes them; its result is reported above rather than assumed.
- **Ubuntu locally** — only Windows was available. The hosted `ubuntu-24.04` job ran the new focused-suite step and it passed there.
- **A pre-existing false positive was observed once.** `Contact lifecycle …` failed on `ubuntu-24.04` on the first attempt of run #328 and passed on
  the re-run (section 11); the mechanism is a `"ada"` substring test against a hexadecimal UUID. Nothing in this assignment can cause it, and it is
  not claimed as green on the strength of Windows alone.
- **The previous-identity requirement is a behaviour change for callers.** `writeRecord` now refuses to publish a predecessor without an
  identity, and `activatePreparedGeneration` refuses the same combination before writing the launcher. Any *out-of-tree* caller that passed a
  predecessor path alone would be refused; in this repository the only callers are the installer and the controls, and both supply it.

## 11. Hosted results

Pushed to `work/uno-assurance` as `7590a76ada93827a70442184467e51443b36a577`, which is the remote head.

| Workflow | Run | Result |
| --- | --- | --- |
| Uno Bootstrap Verify | [#335](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47259291982) | **completed successfully** on both hosts |
| Verify U01 baseline | [#328](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47259291967) | **completed successfully on both hosts** (first attempt: Ubuntu failed one unrelated control; the failed job was re-run and passed) |
| Installation eligibility and mutation authority (new blocking step) | [#328](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47259291967) | **success on both hosts** — the 68 controls ran on Windows and on Ubuntu |
| Independent distribution (two clean rooms, upgrade, rollback) | [#328](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47259291967) | **success on both hosts** on the re-run, so the new packager rules are proved against a real packaged candidate in CI |
| Uno Bootstrap Verify — previous head | [#334](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47250466520) | completed successfully |
| Verify U01 baseline — previous head `67cb5cd` | [#327](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47250466537) | completed successfully on both hosts |

**The first Ubuntu attempt failed one control that is not in this assignment's surface, and the failure is a false positive in the control
itself.** The exact control was `FAIL U05_TRANSPORT the attempt identifier carries nothing the visitor wrote —
["5ae46101-0cb4-4aa3-b9ba-00e414f1a9db","df515e94-0377-4dde-adab-f67e72e654a6"]`, reported as 82 passed / 1 failed by
`verify-u05-enabled-states`. Its assertion is:

```js
ids.every((id) => !String(id).includes("ada") && !String(id).includes("example.com"))
```

A v4 attempt identifier is hexadecimal by construction, and the second identifier contains the hex triplet `ada` inside `…-4dde-adab-…`. The
assertion therefore reports correct product behaviour as a failure when a random UUID happens to spell `ada`; the property it exists for cannot
be violated by a hexadecimal string, and the neighbouring control already asserts the UUID shape and that the two identifiers differ. On the
re-run the same step passed, and so did every step that had been skipped behind it — the full Ubuntu chain, including the distribution gate.

The IA has **not** changed that gate. It is outside this assignment, and editing an assertion so a red run turns green is not a side effect
unrelated work should have. It is recorded here with its mechanism so the MCA can direct the correction: assert against what a visitor could
actually have written (an address, a dotted host, a full name), not against a substring that hexadecimal can produce by chance.

## 12. Outcome

The four defects the MCA confirmed against the source are closed at the shared contract, not at each call site:

- **Preparation** proves absence instead of inferring it from an eligibility failure, so a damaged, ambiguous, linked or unknown target is
  refused by name rather than silently repointed.
- **Reclamation** deletes only what is *exclusively proven* abandoned, using the same predicate preparation uses, `lstat` presence semantics and
  the full checkpoint grammar — and it protects everything it cannot prove, including the operator's own files.
- **Rollback** refuses a populated installation with no pointer, and honours a recorded predecessor by path **and** identity, refusing a
  mismatch instead of reinterpreting it. Legacy records stay readable, with documented fallback semantics.
- **Ordering** puts every read-only precondition — including the proposed path's link chain and the pnpm that will actually run — before the
  first mutation, proved at the real boundary with a real packaged candidate and a shim log of exactly `["--version"]`.

The payload is fail-closed (no link, no untracked byte), the canonical documentation is synced, and the focused suite is a blocking gate on both
hosts rather than a suite that only ran when someone remembered it.

Nothing was merged into `main`, nothing was released, tagged or deployed, and contact and analytics remain OFF by default in every gate that
ran.

## 13. Remaining work

For the MCA to direct:

- **One unrelated gate carries a coincidence-based false positive.** `verify-u05-enabled-states` asserts that a contact attempt identifier does
  not contain `"ada"`, which a legitimate hexadecimal UUID can spell by chance (`…-4dde-adab-…`). It failed once on Ubuntu and passed on the
  re-run. The correction belongs to whoever owns that gate; the IA has not edited it, and the mechanism is recorded in section 11.
- **The continuous installation lifecycle** — mutation during a *prepared* generation's own build, concurrent operators, and the `IC6` outcome
  set — remains in the delivery plan. This assignment closed the consumer and mutation-authority gaps the WIP named, not the lifecycle itself.
- **`docs/provenance/source-inventory.md` still names two retired paths.** They are historical descriptions and resolve through the architecture's
  immutable links; the IA has not rewritten MCA-owned provenance.




