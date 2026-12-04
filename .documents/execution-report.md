# Execution report — exact candidate identity, residual installation evidence, and the operational-assurance position

**Assignment:** [current WIP](plan/wip-plan.md). **Authority:** the Owner request that carried the current-WIP prompt, with [AGENTS.md](../AGENTS.md)
and the [MCA procedure](mca-sop.md). **Date:** 2026-12-04. **Assigned branch:** `work/uno-assurance`. **Documentation branch:** `docs/mca-ia`.

This report is evidence, not authorization. Nothing here merges main, deploys, tags or releases, and every optional transmitting integration stays OFF.

## 1. Revisions

| What | Where | Revision |
| --- | --- | --- |
| Canonical documentation base adopted | `docs/mca-ia` | `0fa745f5faa3fc9f481912f138b55a7a81aa1769` |
| Previous technical head | `work/uno-assurance` | `a0ce8e04b4b82dcc7cca2db82c0f333b9aa5d72d` |
| **Implementation head** | `work/uno-assurance` | `a9333f24e5a452b124c23b7815f16701c636276a` |
| Preserved local candidate (untouched) | `main` | `12743d8` |
| Published production baseline (untouched) | `origin/main` | `cc78e3618d09a151d02dfc7960f74f2167b0383d` |

Three commits: `007c34f` (payload identity and per-host publication), `3cfe251` (owned-tree proof, plate, identity fields), `a9333f2` (the plate
restored in the rollback target after its removal was proved — the fix for the failure `3cfe251` produced, section 5). Five files changed across the
technically substantive work (+558 / −39): the packager, the distribution harness, the focused suite, the workflow and `.gitattributes`.

## 2. The distribution payload identity discrepancy — cause, proof, correction

The WIP recorded three different payload digests for one commit: Ubuntu `b032f0d5…`, Windows `37c469c4…`, and the IA's local `dfa4753a…`. It said
not to assume the cause. The cause was measured, not guessed.

**The payload was hashed from the working tree.** `git status` was clean, and it was right to be: normalisation makes a CRLF working file equal to
its LF blob, so `requireClean` could not see the difference. But the packager then read the bytes **on disk**. A working tree's line endings are a
property of the machine — `core.autocrlf`, a file written by an editor and never re-checked-out, a platform default — so the "candidate" was a
function of the host.

Measured evidence, on this workstation at `a0ce8e0`:

- **43 of 211** shipped paths had working-tree bytes that differed from the commit (42 text files plus one file whose difference was the same
  cause). Examples: `src/core/ports/uno-abuse-limiter.ts` (42 CR bytes on disk), `deployment/uno.env.example` (62), `tsconfig.json` (1).
- The **blobs are all LF** (CR-free) — the commit was always clean; only the checkout drifted.
- Four paths are written with CRLF even by a **fresh** Windows checkout, because `.gitattributes` enumerated `eol=lf` per extension and these have
  none: `deployment/uno.env.example` and the three `.svg` files. That is precisely why Windows and Ubuntu disagreed with each other, while my stale
  checkout disagreed with both.
- **`git archive` is not a safe oracle here**: for those same four paths it wrote CRLF on Windows (113 CR bytes in each SVG), applying the
  checkout's conversion. The verification therefore uses `git hash-object` against `git rev-parse HEAD:<path>` — git object identity, which is
  blind to how a file was checked out.

**Correction.** The packager now reads and ships the **committed blobs** (`git cat-file --batch`, parsed by length so binary payloads are exact),
records `payload: "commit"` and a diagnostic `workingTreeDivergence` count in `RELEASE.json`, and never consults the checkout for content.
`.gitattributes` now states `* text=auto eol=lf`, so checkouts are uniform too. A durable control, "every packaged byte is the committed byte",
compares all 211 packaged files against their commit objects on every distribution run; a companion control asserts the release states that its
payload is the commit.

**Proof — one identity, three hosts.** At `a9333f2`, from scoped workflow artifacts
([#335](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47279903644)) and the local run:

| Host | Payload digest | Metadata digest | Files | Manifest | Working-tree divergence |
| --- | --- | --- | --- | --- | --- |
| `ubuntu-24.04` | `585ca9ef8d6d8b990c90f27b449c417d0bbe87cf45d7b0947c14e90d4a0d1ed9` | `7aafdcb720e2c4e406b03bee051fca33fa8613d38715bc59794bdcfc653ebf3f` | 211 | `29e7390de8c09843bd294b66747ef90878ad8ac164fc9f1809a33c0eaaa5b32c` | 0 |
| `windows-2025` | `585ca9ef…` **identical** | `7aafdcb7…` **identical** | 211 | **byte-identical** | 0 |
| this workstation (Windows 11, Node 26.13.1), at the later commit `805b6d9` | `585ca9ef…` **identical** | `0b1987a8…` — a different commit, so a different `RELEASE.json` | 211 | **byte-identical** | **43** |

The workstation's metadata digest is *not* the hosted value, and that is correct rather than a regression: it packaged a later commit (`805b6d9`, the
documentation sync), so `RELEASE.json` names a different commit. Its **43 divergent working-tree paths** are the original defect still present in a
checkout that has never been re-read: the payload digest is nevertheless identical to both hosts, which is the property that matters — the candidate
no longer depends on the checkout at all.


The per-file manifests are byte-identical between hosts, not merely the same length. The only field that differs across the artifacts is the
recorded Node runtime (`v26.13.1` on Ubuntu, `v26.14.0` on Windows) — a fact about the host, not about the payload. No platform-specific payload
difference remains, so no separate qualified identities are needed; the earlier three values were three symptoms of one defect. No rights record was
touched.

## 3. Residual installation evidence — the corrections the WIP named

**The interruption is now proved, not observed** (`IC6.5`). The synthetic package manager answers `--version` as a supported pnpm would, then spawns a
**uniquely owned grandchild** and writes one acknowledgement naming its own pid, its parent, the grandchild's pid, its working directory and its
arguments, and waits. The gate validates that those processes are **live before it signals anything**, terminates the owned tree (POSIX process
group; Windows `taskkill /PID … /T /F` **with its result recorded**), and then proves the installer, the acknowledged shim **and** the grandchild are
gone by bounded liveness checks in which only `ESRCH` counts as absence — `EPERM` or any other answer is **not** proof. If the acknowledgement or
the termination proof fails, the scenario **stops before any retry or reclamation** and says so, because reclamation asks a directory to prove it was
abandoned and the gate may not ask that of a directory whose writer it cannot prove has stopped. Cleanup is `finally`-guarded and signals only the
pids this block started.

**The acknowledged generation is validated as what it claims to be.** It must be a **direct child** of this installation's `releases/` (physical
comparison, not a path prefix) and must not be the generation that is serving. Its checkpoint is **parsed** and compared field by field with the
attempt: `record`, `name`, `version`, `commit`, `digest` against the payload this run packaged, `generationId` against the directory name, `mode`
against `upgrade`, `startedAt` against a real timestamp — and the absence of a completion. A marker that merely exists proves nothing, and that is the
question reclamation will ask.

**The declared plate is fetched, not assumed** (`IC6.6`). The continuous sequence reads the plate from the serving generation, finds the `/uno-media/`
locator the Page actually renders, and asserts **200, `image/png` and exact bytes** *before* the generation that carries it is retired. The adopter's
removal is then observed three ways — refused on B1, still refused on A2 after the retry — and the asset is restored into the rollback target before
the rollback is verified, because a Page that declares media it does not have cannot be served at all and the rollback assertion would otherwise be
measuring the fixture rather than the rollback.

**The installation itself is compared, not just its digest.** The record, the launcher and the shared support are captured together and compared
across the interruption, so "the record is unchanged" is a statement about three files rather than about one digest. The restored B1 is compared on
**all six** independent identity fields (`generationId`, `name`, `version`, `commit`, `digest`, `metadataDigest`), and so is the `previousIdentity`
the rollback writes for the A2 it replaced — the earlier check compared two of the six.

**The no-op is a success, so it is refused when it is not earned.** Overwriting the retained launcher and repeating the same invocation must refuse
with the `install:launcher-*` vocabulary rather than report `unchanged`; restoring the bytes makes the same invocation a no-op again, which is what
proves the refusal was about the damage and not about the invocation. A changed zone under the same payload prepares an independent generation and
preserves the one it replaced.

**The focused suite gained the three rows that were missing** (`IC6.7`): a support source substituted *after* verification on an **existing**
installation (A serving, B otherwise eligible, the verified manifest digest as the expectation) → activation refuses with
`install:support-identity-mismatch`, the installation is byte-identical and **A still starts**; a **linked installed support file** whose bytes are
correct but whose location is outside the installation → the launcher refuses `startup:support-invalid` and starts no child; and a **self-referential
predecessor** → `rollback:predecessor-is-active`, with nothing repointed.

## 4. Verification, locally, at `a9333f2` with a clean tree

| Command | Result |
| --- | --- |
| `node --test tests/deployment/uno-installation-eligibility.test.mjs` | **78 tests: 76 passed, 0 failed, 2 skipped** |
| `node --test tests/deployment` | **552 tests: 550 passed, 0 failed, 2 skipped** |
| `pnpm test:distribution` | **518 passed, 0 failed, 1 skipped**; payload `585ca9ef…` — the same value both hosts published |
| `pnpm test` (vitest) | 73 files, **1924 passed**, 0 failed |
| `pnpm test:boundaries` | 170 files, 483 edges, **0 violations** |
| `node scripts/verify-vercel-readiness.mjs` | **PASS — 134 checks, 0 failed** |
| `pnpm lint` / `pnpm typecheck` | clean / clean |

The three skips are genuine capability limits of this workstation, each named where it happens: the distribution gate's file-symlink case, the
focused suite's dangling-file-link case and the new linked-support case — this platform refuses to create a file symlink for an unprivileged process.
The Ubuntu job creates them, so those controls execute there.

## 5. Hosted results

| Workflow | Run | Revision | Result |
| --- | --- | --- | --- |
| Verify U01 baseline | [#335](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47279903644) | `a9333f2` | **success on `windows-2025` and `ubuntu-24.04`** |
| Uno Bootstrap Verify | [#344](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47279903735) | `a9333f2` | success |
| Verify U01 baseline | [#333](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47276987489) | `007c34f` | success on both hosts — the run whose two identity artifacts are compared in section 2 |
| Verify U01 baseline | [#334](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47277628646) | `3cfe251` | **failure on both hosts at "Independent distribution"** — the plate removal left the `components` Page declaring media it did not have, so the post-rollback Page assertions found a 404. My defect, seen here first and fixed in `a9333f2`; disclosed rather than hidden |
| Uno Bootstrap Verify | [#342](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47276987470), [#343](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47277628906) | `007c34f`, `3cfe251` | success |

Each baseline now uploads a short-retention artifact per host (`distribution-identity-<os>`) carrying that host's whole per-file manifest, so the
comparison in section 2 is reproducible by anyone with repository read access rather than being an assertion in this report.

## 6. Deployment, transmission, and scope

No Vercel status exists for `007c34f`, `3cfe251` or `a9333f2`: no deployment was created. Production main remains `cc78e36`. Contact and analytics
remain OFF in every gate that ran; the only network the suite uses is loopback, and the analytics forwarder's test seam is refused outright when a
hosted marker is present.

## 7. Operational assurance — not delivered in this session

The WIP's primary outcome was operational assurance: accessibility and keyboard traversal across four viewports and both schemes, real preference
geometry, the analytics POST boundary, and captured operational evidence. **None of it was executed, and this report claims none of it.** The reason
is scope rather than an obstacle: the installation-evidence corrections and the payload-identity reconciliation consumed the session, and a rushed
accessibility or geometry control would be worse than an absent one — it would report conformance nobody measured.

What exists to build on, unchanged and still passing:
[`verify-f5-presentation.mjs`](https://github.com/provelopment/provelopment-foundation-uno/blob/a9333f24e5a452b124c23b7815f16701c636276a/scripts/verify-f5-presentation.mjs#L626-L683)
(first Tab, focus rings, light text/link and dark body contrast),
[`capture-production-evidence.mjs`](https://github.com/provelopment/provelopment-foundation-uno/blob/a9333f24e5a452b124c23b7815f16701c636276a/scripts/capture-production-evidence.mjs#L185-L415)
(scoped `--base`/`--out` capture with a unique-path manifest), and
[`uno-analytics-outcome.test.ts`](https://github.com/provelopment/provelopment-foundation-uno/blob/a9333f24e5a452b124c23b7815f16701c636276a/tests/unit/uno-analytics-outcome.test.ts#L156-L230)
(connector→forwarder, with the loopback seam `UNO_ANALYTICS_TEST_LOOPBACK=1`, `UNO_ANALYTICS_FORWARD_URL` and `UNO_ANALYTICS_FORWARD_HOSTS`, and the
interrupted-2xx→`uncertain` mapping the POST boundary must be shown to surface as `504`).

The next pass starts there. The analytics POST-boundary control is the smallest of the four and fully scoped: a synthetic allowlisted loopback peer,
one interrupted 2xx (headers then close) giving `504` with an empty `no-store` body and exactly one exchange, one complete `204`, and one OFF
configuration giving `503` with zero exchanges — all through the real route handler, with the transport left as the pinned connector.

## 8. Outcome and remaining work

One installation's whole lifecycle is proved in a single ordered run whose interruption is acknowledged by the process doing the work and whose
termination is proved for the tree it started — including the grandchild a direct-child kill would have left behind. The candidate's identity is no
longer a property of the machine that packaged it: three hosts, one payload digest, one manifest, byte for byte, with the control that keeps it that
way running on every distribution gate.

For the MCA to direct:

- **Operational assurance**, as scoped in section 7 — the next substantive assignment, and the one this session did not reach.
- **A stronger grandchild proof on Windows.** `taskkill /T /F` walks the tree, its result is recorded, and the acknowledged leaf is proved gone — but
  Windows offers no query that distinguishes "gone" from "not mine" as cleanly as `ESRCH`, so a `taskkill` that reported success on a grandchild it
  never reached would not be visible. POSIX proves the group; Windows proves the tree by its result and the acknowledged leaf.
- **`docs/provenance/source-inventory.md` still names two retired paths**, as historical descriptions resolved through the architecture's immutable
  links; the IA has not rewritten MCA-owned provenance.



