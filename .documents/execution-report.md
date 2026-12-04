# Execution report — the continuous installation transaction (`IC6`)

**Assignment:** [current WIP](plan/wip-plan.md). **Authority:** the Owner request that carried the current-WIP prompt, with [AGENTS.md](../AGENTS.md)
and the [MCA procedure](mca-sop.md). **Date:** 2026-12-04. **Assigned branch:** `work/uno-assurance`. **Documentation branch:** `docs/mca-ia`.

This report is evidence, not authorization. Nothing here merges main, deploys, tags or releases, and every optional transmitting integration stays OFF.

## 1. Revisions

| What | Where | Revision |
| --- | --- | --- |
| Canonical documentation base adopted | `docs/mca-ia` | `686577189335ece806c5803467b30ca37e51e2c5` |
| Previous technical head | `work/uno-assurance` | `7590a76ada93827a70442184467e51443b36a577` |
| **Implementation head** | `work/uno-assurance` | `b130286f894a881a78ba293ee959926c455ba53c` |
| Prose-only follow-through (observed separately) | `work/uno-assurance` | `c655faa` |
| Current branch head (documents sync) | `work/uno-assurance` | `700b525` |
| Preserved local candidate (untouched) | `main` | `12743d8` |
| Published production baseline (untouched) | `origin/main` | `cc78e3618d09a151d02dfc7960f74f2167b0383d` |

Six commits against `7590a76`, twelve files changed (+1,345 / −303) in the technical work: the shared eligibility contract, the installer, the
packager, the U05 gate and its unit control, the distribution harness, the focused suite, and the operator guide — plus the canonical documents
synced from `6865771`.

## 2. Residual consumer boundaries (the corrections confirmed against the source)

**Confinement is proved with `lstat`, not with resolved paths.** `inspectCompletedGeneration` compared `realpathSync` results, which resolve a
junction silently: a root reached *through* a link, or a `releases/` entry that redirects into another tree, agreed with itself. The installation
root, its ancestors and its `releases/` entry are now inspected as entries (`installation:root-ancestor-link`, `generation:releases-linked`,
`generation:releases-invalid`), and preparation uses the same rule. Presence of the preparation marker is decided by `lstat`, so a **dangling**
marker link is an unfinished preparation rather than an absent one — which is how a redirected preparation used to become eligible.

**A record-less installation is refused by its sharpest reason.** The generations are classified first, so a lost record beside a completed
generation still answers `installation:record-absent-but-completed`; anything else at the root that is not `releases/` (`start.mjs`,
`runtime-support/`) is `installation:record-absent-but-occupied` rather than fresh.

**Rollback refuses a promise that names what is already serving.** `rollback:predecessor-is-active`, compared physically, so a record cannot repoint
itself and call it a restore. The predecessor identity and the documented legacy fallback are unchanged.

**An unchanged invocation is only a no-op while the infrastructure still matches.** `installRelease` now requires the retained launcher and support
to be the established ones before it reports `unchanged`, with the existing manifest-anchored reuse-or-refuse policy untouched. A no-op that would
hand an operator an installation which cannot start is not a no-op.

**The packager refuses rather than omits.** A declared input that is missing or unreadable throws instead of contributing an empty list, and the
payload is verified in **both** directions against the commit: every collected file is tracked, and every tracked file under a declared input was
collected. Both refusals happen before the output directory is touched, and the distribution gate proves the output is unchanged.

**The `ada` assertion is corrected, not the generator.** `verify-u05-enabled-states` no longer asserts that a hexadecimal identifier never contains
`ada` — a legitimate UUID spelled `…-4dde-adab-…` and failed a correct product. The served-page control now asserts that no *submitted value* appears
in the identifier, and the substantive independence proof moved to `tests/unit/uno-contact-enquiry.test.ts`: the real use case is driven with a
controlled identifier that **does** spell `ada`, three complete and varied visitor submissions that never change it, and a visitor-derived identifier
that both the grammar control and the submission control reject (and that the composer refuses outright, `contact:attempt-invalid`).

## 3. The continuous transaction (primary outcome)

The gate's earlier interruption was an observation, not a proof: it polled for `package.json` in a new release directory and killed the direct child,
which on Windows left the real work running. It is replaced by one continuous sequence on **one** installation (`cleanA`), with `cleanB` kept as the
independent second installation:

1. **A1 → no-op.** An unchanged same-active invocation reports `unchanged`, runs against a recording package-manager shim, records **zero**
   invocations, and leaves the installation byte-identical (protected-tree snapshot).
2. **A1 → B1.** The adopter's About edit is *served* on A1 before retirement, then carried into B1 by an ordinary upgrade; B1 is a different payload
   and a different physical generation, and A1's full inventory is preserved.
3. **B1 → interrupted attempt at A.** Further adopter work on B1 (About mark, an addition inside an adopter zone observed to change that zone's
   identity, then that addition's removal), then an attempt at the original payload with a **synthetic package-manager shim** that answers `--version`
   with a supported version and, on any other invocation, writes one acknowledgement naming **its own pid, its working directory and its arguments**
   and waits. The gate waits for that acknowledgement, proves the acknowledged directory carries a checkpoint and **no** completion, terminates the
   **owned tree** (POSIX process group; Windows `taskkill /PID … /T /F`), and confirms both the installer and the acknowledged child are gone. B1 stays
   recorded, byte-identical, and still starts and serves the latest adopter work.
4. **Retry → A2.** With the real toolchain, the acknowledged generation is reclaimed; A2 is a new physical generation distinct from A1, B1 and the
   interrupted path, carries a completion, and its zone inventory **equals B1's immediately before the retry** — including the removal, which stays a
   removal. B1 is preserved byte for byte, and A2 serves the adopter's latest work.
5. **Rollback → B1.** The shipped rollback command restores the recorded B1 (not merely the newest), with B1's own six identity fields, the retained
   launcher and support, the replaced generation recorded beside it by path **and** identity, and the adopter's work served again after a real restart.

## 4. Verification evidence

Local, Windows 11, Node `v26.13.1`, pnpm `11.6.0`, at `b130286` with a clean working tree (the packager refuses to label uncommitted bytes as the
candidate, so the packaging controls run once the work is committed).

| Command | Result |
| --- | --- |
| `node --test tests/deployment/uno-installation-eligibility.test.mjs` | **75 tests: 74 passed, 0 failed, 1 skipped** — 54 retained + 21 new controls |
| `node --test tests/deployment` | **549 tests: 548 passed, 0 failed, 1 skipped** |
| `pnpm test:distribution` | **494 passed, 0 failed, 1 skipped**; payload `dfa4753afb210e673cfc83c16bc2dd2a3d0f5d63d9faf3c7923c18aef27e80b1` |
| `pnpm test:contact:states` (real Chromium) | **83 passed, 0 failed** — includes the corrected identifier control |
| `npx vitest run tests/unit/uno-contact-enquiry.test.ts` | **38 passed** (3 new controls) |
| `pnpm test` (vitest) | 73 files, **1924 tests passed**, 0 failed |
| `node --test tests/architecture/u01-boundaries.test.mjs` | 47 passed, 0 failed |
| `pnpm test:boundaries` | 170 files, 483 edges, **0 violations** |
| `node scripts/verify-vercel-readiness.mjs` | **PASS — 134 checks, 0 failed** |
| `pnpm lint` / `pnpm typecheck` | clean / clean |

The twenty-one new focused controls cover a completion whose directory name belongs to another generation, disagreement with an expected commit and
with an expected payload, duplicated and omitted ownership entries, an impossible timestamp, a blank `BUILD_ID`, a Next package that is not Next, a
generation reached through a junction, a nested generation, a generation in another tree, a confined runtime junction that stays eligible, a runtime
junction that leaves the generation, a redirected `releases/` root (with the launcher refusing and starting no child), a dangling preparation link
(with reclamation protecting it), and a four-case refusal table over a **real packaged candidate** — record gone, malformed record, active generation
unable to start, and an expectation that does not describe the payload — each asserting a byte-identical installation, an untouched abandoned
generation and **zero** package-manager invocations; plus the unavailable and unrecognised pnpm shims, which assert exactly one `--version`
invocation and no install or build.

Both skips are named capability limits of this workstation: the distribution gate's file-symlink case and the focused suite's dangling-file-link case,
which this platform refuses to create unprivileged. The same controls run on the Ubuntu job (section 5).

## 5. Hosted results

| Workflow | Run | Revision | Result |
| --- | --- | --- | --- |
| Verify U01 baseline | [#331](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47270800741) | `b130286` | **success on `windows-2025` and `ubuntu-24.04`** |
| Uno Bootstrap Verify | [#338](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47270800817) | `b130286` | **success on both hosts** |
| Verify U01 baseline | [#330](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47270654849) | `85ab744` | failure in the new focused-suite step on both hosts — my own two test-setup defects (a record-less fixture answered by its sharper reason, and damage applied to the predecessor instead of the active generation), both fixed in `b130286`. Disclosed rather than hidden. |
| Verify U01 baseline | [#329](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47270368198) | `0edf371` | the same defect in its first form |
| Uno Bootstrap Verify | [#337](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47270654775) | `85ab744` | success on both hosts |

The hosted Ubuntu job is where the two Windows capability skips are exercised: it creates the file symlinks this workstation cannot, so the packager
link refusal and the dangling-marker control run there.

## 6. Deployment, and what a prose push actually does

No Vercel status exists for any commit on this branch: `0edf371`, `85ab744`, `b130286` and `c655faa` were each checked, and none produced a
deployment. Production main remains `cc78e36`.

A prose-only commit (`c655faa`, one operator-guide paragraph about the reclamation rule) was pushed separately to **observe** the filter rather than
assume it. The observation: the full baseline **ran** on both hosts, because `OPERATIONS.md` is a shipped, gate-read document and is deliberately
absent from the workflow's `paths-ignore` list — a change to it is a change to a verified input. That is the filter's documented intent, and it is
what happened; the run is [#332](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47272161952).

The cheap case was then observed with a real purpose. `700b525` is a **`.documents/`-only** commit (it syncs this report onto the technical branch):

| What | Observation |
| --- | --- |
| `Uno Bootstrap Verify` | ran and succeeded — [#340](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47273373251) |
| `Verify U01 baseline` | **no run was created at all**: `paths-ignore` skipped the workflow for a commit that touched nothing else |
| Vercel | no status, no deployment |

So the two cases behave as documented: prose inside the shipped tree costs a full two-host baseline, and an operating-documentation-only sync costs
only the governance gate.

## 7. Not verified in this session, and why

- **The browser suites** (U03 published and multi-Site HTTP, the U04 runners, F2–F5) were not run locally; the hosted job executes them and its
  result is reported in section 5.
- **Ubuntu locally** — only Windows was available. Both hosts ran the focused suite, the distribution gate and the browser gates in
  [#331](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47270800741).
- **A Windows termination difference.** Owned-tree termination is `taskkill /PID <installer> /T /F` on Windows. The gate proves the installer and the
  acknowledged child exit; Windows cannot query a grandchild's absence with the directness POSIX gives, so the acknowledged pid plus the installer's
  exit is the evidence there, and this report says so rather than implying symmetry.
- **No guarantee against arbitrary concurrent edits.** The supported precondition remains exclusive maintenance; nothing here defends against an
  operator editing an installation while an installer runs, or replacing the launcher and support simultaneously.

## 8. Outcome

One installation now runs the whole lifecycle in a single, ordered proof: a no-op that really does nothing, an upgrade that carries adopter work, an
interruption acknowledged by the process doing the work and terminated as an owned tree, a retry that reclaims exactly that generation and adopts the
last state, and a rollback that restores the promised generation by identity. The residual consumer boundaries are refused by precise reason, and the
one confirmed CI false positive is fixed at its source with a sensitivity proof rather than a weakened assertion.

Nothing was merged into `main`, nothing was released, tagged or deployed, and contact and analytics remain OFF by default in every gate that ran.

## 9. Remaining work

For the MCA to direct:

- **`IC6` operational assurance** — the following WIP's subject — remains open: sustained operation, provider activation authority, and the
  operational runbook's evidence.
- **The Windows grandchild-absence proof** could be strengthened if the platform offers a deterministic tree query; today the acknowledged pid plus the
  installer's exit is the evidence.
- **`docs/provenance/source-inventory.md` still names two retired paths**, as historical descriptions resolved through the architecture's immutable
  links; the IA has not rewritten MCA-owned provenance.


