# REV execution report — independent integrated confirmation of order `UNO-M05-04` r2 (integrated refs, parity, hosted run and identity digest **confirmed**; `C14` **not met**; bounded rework required)

## Run identity

- **Role / mode / scope:** REV / local execution in the authorised persistent workspace `UNO-PERSISTENT` (exact root private in the Owner dispatch); product read-only. Authorised writes, both documentation on `seaop/communication` by local Git in **one publication**: this report (the confirmation decision, the rework direction and the MCA handoff) and `.docs/state/streams/S17.yaml` (`record_revision` **10**). No product, source, test, script, workflow, dependency, build, packaging or deployment path is written; no ref is created, moved or deleted; no merge, force-push, tag, release, deployment, hosting call, CI dispatch, re-run or cancel; no worktree (G06); no edit to `AGENTS.md`, `.seaop/**`, `.docs/plan.md`, `.docs/project.md`, `.docs/architecture.md`, `.docs/assignments/UNO-M05-04.md` or `.docs/execution-plan.md`.
- **Review assignment (the authority for this run):** the Owner dispatch — `ROLE: REV`; `ACTION: Independent integrated confirmation — UNO-M05-04 r2`; `STREAM: S17 — record_revision 9`; `REPO: https://github.com/provelopment/provelopment-foundation-uno`; `MODE: local-execution`; `LOCAL: C:\Users\Sean\Documents\Provelopment\00.foundation-uno`; `COMM: seaop/communication` at `df8efd3e17f089c3454ec8b3dee593c496baa098`; `MAIN: 47f0734fde6b20dd60b99c95374b86c991859160`; `NEUTRAL: 143551f1a0811a1d14f5415090281658a61281aa`; `CI RUN: 51270280063`.
- **Subject order versus review assignment:** `.docs/assignments/UNO-M05-04.md` r2 is the **subject order** and confers no authority on this run. Consumed inputs, each reachable at its pin by the same path: the EX integrated submission at `df8efd3e17f089c3454ec8b3dee593c496baa098:.docs/execution-report.md` (it replaces in the live slot the superseded first edition at `a25296cfa0ed343d83064141f41a98a1de4f1e87`, whose claims are identical); the MCA/Owner integration authority at `883ab2a479075e5effe09e19dfba6a2efd7195b5:.docs/execution-report.md` (Grant 1 and Grant 2); the independent acceptance at `7c9e160c1de421c0e4f3642ad9d236b79e5bb0de:.docs/execution-report.md`.
- **Class / route:** **High-impact — unchanged.** Full route, **no delegation**: EP order → independent REV readiness → MCA/Owner EX authority → EX → independent REV acceptance → separate MCA/Owner integration authority → EX integration → **independent REV confirmation (this decision)** → independent AUD (`C19`) → Join 1 (`C20`) → closure. `D1`–`D4` are unavailable to this step and none is invoked.
- **Independence:** this run implemented nothing and changed no product byte. It re-derived every structural fact from the Git objects and the Actions API, re-ran the advisory checks, and **rebuilt the release package in two clean rooms of its own, one per host**, rather than restating the EX report.
- **Stream / state:** `S17` advanced `record_revision` 9 → **10** — `revision: 2`; `gate: confirmation`; `status: rework-required`; `actor: MCA`; `attempt: 2` (the corrective submission on this objective is the second of three); `delegation: null`.
- **Model route (recorded before the first write):** `glm-5.4:cloud`, as the Owner recommended (a different family from the EX route). The actual serving provider and tag are not client-observable and are recorded as **supplied**; no fallback, provider switch or unapproved spend.
- **Environment / G08 class:** Windows 11 Pro; PowerShell 7.7.1; Git 2.56.0.windows.3; Node **v26.13.1**; pnpm **11.6.0**; System32 `bsdtar 3.8.9`; Git GNU tar 1.35 and gzip 1.15. Linux: WSL2 **Ubuntu 26.04.1 LTS**; Node **v26.13.0**; pnpm **11.6.0** (installed into run scratch and removed with it); Git 2.53.0; GNU tar 1.35; gzip 1.14. **Public / no active deployment.** Network use was read-only: `git ls-remote` and fetch, the public GitHub REST API, and the registry lookups that `pnpm install` and `pnpm audit` perform.
- **Framework integrity (observed):** `.seaop/manifest.json` version `0.10`; exact unique case-sensitive inventory — **32** declared, none missing, none extra; SHA-256 **32/32 on raw Git bytes and 32/32 on disk bytes** at `df8efd3`. The framework is untouched by this run.

## Outcome and decision

**The integration is correct and is confirmed. The reproducible-digest criterion is not met, and the stream returns for a bounded corrective.** No closure, no audit outcome, no release.

| Gate | Decision |
| --- | --- |
| `C11` `main` integration; `C12` neutral integration | **Confirmed** |
| `C4`/`C18` parity between the integrated refs; `C3` Form A; `C5` | **Confirmed** |
| `C13` hosted two-host green | **Confirmed** (read from the Actions API) |
| `C15`, `C16`, `C17`, `C21` | **Confirmed** |
| `C18` confirmation of the digest | **Confirmed for the identity digest only** |
| `C14` reproducible digest | **NOT MET**: `SHA256SUMS` is not identical between the two hosts (`D1` confirmed) |
| `C20` Join 1; closure | **Withheld** |
| `C19` independent AUD | Not granted here; its dispatch is left to the MCA |
| Release, tag, deployment, further ref movement | **Withheld** |

- **Gates granted by this decision:** confirmation only — `C11`, `C12`, `C13`, the parity half of `C18`, and `C3`, `C5`, `C15`, `C16`, `C17`, `C21` on the exact integrated objects. Nothing else.
- **Gates withheld by this decision:** `C14` (not met), `C18` in so far as it would attest `C14`, `C19`, `C20` and closure, and every release, tag, deployment, hosting activation, provider change and further ref movement.
- **Rework direction (REV diagnosis; the corrective design and class are not REV's to set):** see the two sections "`D1` — cause, established independently" and "`D1` — the minimum corrective scope" below.
- **Binding state:** `main` = `47f0734fde6b20dd60b99c95374b86c991859160` and `template/neutral` = `143551f1a0811a1d14f5415090281658a61281aa` remain the integrated refs. They are confirmed as integrated and are **not** rolled back. The defect lies in the packager's archive step; the corrective changes that step on both refs under fresh authority.

## Changed paths and exact revisions

- **Product refs:** none moved or written. Read from the remote at entry and again immediately before this publication, unchanged: `main` `47f0734fde6b20dd60b99c95374b86c991859160`, `template/neutral` `143551f1a0811a1d14f5415090281658a61281aa`, `wo/main-next` `47f0734…`, `wo/009-neutral-reconciliation` `143551f1…`, `work/uno-assurance` `2d926f6acc1b41458f6a964f4bd8dcc7dd8c6aa1`, `docs/mca-ia` `f59e3a6b9a243b6ff2702ee527514caaa0bd65b0`, `temp/audit-authorities-481bc5e` `37fa0dfbd564896a8a16471c1a90b30a3d5b598c`, `wo/008b-demo-header-verification` `baa2a351d49865ebcfa6b6b1e2c9649048b10273`. There is **no tag**. The only other remote ref is `refs/pull/1/head` (`85793a594a5e4db201329c0d8f85c91c6d0d36f5`), the head of a pull request closed on 5 December 2026.
- **Governance (on `seaop/communication`), parent `df8efd3`:** `.docs/execution-report.md` (this report; the EX submission stays reachable at `df8efd3` by the same path) and `.docs/state/streams/S17.yaml` (`record_revision` **10**: `gate: confirmation`, `status: rework-required`, `actor: MCA`, `attempt: 2`).

## Acceptance criteria and verification evidence

Every value below was produced by this run on the exact integrated objects unless it is marked reused or EX-reported.

| Criterion | Result | REV evidence |
| --- | --- | --- |
| `C1` entry and drift | Met | Every ref as dispatched at entry and unchanged at exit (`git ls-remote`). The stale local `template/neutral` (`106d54ef…`) is unchanged and was not used. |
| `C2` decisions before integration | Met | The integration authority `883ab2a` was committed 2026-12-23T06:49:17Z, before the hosted run the `main` push created at 06:53:23Z. It names both candidates, tips and inventories and restates `P4` (keep both `public/brand/ashcombe-*.svg`, no asset change) and `P5` (`O1`/`O4` accepted as is). |
| `C3` neutral shape (Form A) | Met | Reproduced. `git diff --name-status bc09fd08 143551f1 -- .docs` is exactly one `D` line, `.docs/02-work-orders/active/WO-STD-005-neutral-template-sync.md`. The `.docs` diff between the two integrated refs, and between `2843b41` and `47f0734`, is empty (60 of 60 paths). The archive blob is `fb7924fc40c0cfa821018f2a4450e3ae3098a8e7` on the pin and on both integrated refs. `.documents/**` and `.seaop/**` have 0 paths on both refs. Neutral `public/` is exactly `uno-logo.svg` and `brand/uno-logo.svg`. 0 of the 11 demo marks are present. The `deployment/` diff from the pin is empty and all 12 blobs equal the pin's. `ashcombe` occurs in no neutral `deployment/` or `public/` blob. |
| `C4` and the parity half of `C18` | Met | Reproduced between the **integrated** refs. `P1` is 359 paths: 0 missing, 0 blob or mode mismatches (root 14, `.github` 2, `docs` 13, `public` 2, `scripts` 44, `src` 183, `tests` 101). Nothing exists only on the neutral tree. The 173 main-only paths are 162 `deployment/**` paths and the 11 demo marks, nothing else. Five further `deployment/**` paths differ in place, so the residual difference is 178, with 0 `.docs` and 0 `P1` differences. |
| `C5` test coupling | Met | `tests/**` is inside `P1` and is 101/101 identical. The gate matrix that exercises it is **reused** from `7c9e160` (see reused evidence). |
| `C7` main shape | Met | Reproduced. Single parent `2843b41…`; exactly the four `M` paths of Grant 1; 157 insertions, 96 deletions. |
| `C11` `main` integration | Confirmed | Reproduced. `main` is `47f0734fde6b20dd60b99c95374b86c991859160`, tree `4943b552e1a18dd242fd8629c3d56bffa15ae475`, one commit above `2843b41…`, which is its ancestor (a fast-forward, no force); no merge commit; remote readback equal. |
| `C12` neutral integration | Confirmed | Reproduced. `template/neutral` is `143551f1a0811a1d14f5415090281658a61281aa`, tree `e39a869ca8c2d0da5865ea9f95f5baadea311759`, one commit above `bc09fd08…`, a fast-forward. Its 31 paths (27 `M`, 3 `A`, 1 `D`) match the Grant 2 inventory one for one; remote readback equal. |
| `C13` hosted two-host green | Met | Read from the Actions API; see below. |
| `C16` `O6` on both candidates | Met | Reproduced. Blob `a8fcaaf5d2024e4785a1d2b12ff4aba5a305e3e8` on both integrated refs (it was `2791af5c…` on both bases). One insertion, one deletion (`Vite 8.2.4` → `8.2.6`). `package.json` pins `"vite": "8.2.6"`, and both clean rooms resolved `vite 8.2.6`. |
| `C17` `O1`–`O4` | Met | `P5` is recorded. Neither integrated diff contains an asset or visual-correction path, and `main` changes no `.docs` path. |
| `C21` containment | Met | Reproduced. `main`'s change touches no workflow, `.seaop`, plan, project or architecture path. Both workflow blobs are identical on the two integrated refs (`39e35b84…`, `74c2094a…`) and equal `main`'s pre-change blobs. No branch deleted, no worktree created, no paid runner or service. This run wrote no product path. |

### `C13` — hosted evidence (Actions API, run `51270280063`)

- **Run:** `Verify U01 baseline`, path `.github/workflows/verify-u01.yml`, `event=push`, `head_branch=main`, `head_sha=47f0734fde6b20dd60b99c95374b86c991859160`, `run_attempt=1`, `completed` / **`success`**, created 2026-12-23T06:53:23Z and updated 07:06:43Z.
- **`verify (ubuntu-24.04)`:** 36 steps, 0 not successful, started 06:53:26Z and completed 07:02:03Z, **517 s**. The workflow at `47f0734` gives this job `timeout-minutes: 10`, that is 600 s.
- **`verify (windows-2025)`:** 36 steps, 0 not successful, 798 s (its limit is 20 minutes).
- Step 32 `Run production HTTP (English demonstration)` and step 27 `Contact lifecycle (enabled states, refused and ambiguous transports, real Chromium)` are `success` on **both** hosts.
- Exactly **1** run exists for `47f0734…`. **0** runs exist for `143551f1…`: the workflow's push trigger lists only `main` and `work/uno-assurance`.

### `C14` — reproducible package digest (two independent clean rooms, built by REV)

Each clean room is a fresh checkout of the integrated `main` commit `47f0734…` (tree `4943b552…`, 604 tracked paths, clean `git status`) in run scratch, then `pnpm install --frozen-lockfile --ignore-scripts` on the pinned toolchain, then the shipped `node scripts/package-release.mjs`. Both installs exited 0 and both packagings exited 0.

| Element | Windows clean room | Linux clean room | Identical |
| --- | --- | --- | --- |
| shipped payload inventory | 394 entries | 394 entries | **yes** |
| `MANIFEST.sha256` (SHA-256 of the file) | `5b5e7b3a21fefb5baad8ad86ca15a96643bb29ec037054ace83baa9657c33d3b` | same | **yes** |
| `RELEASE.json` tree digest (`RELEASE-DIGEST`) | `bb59e2a8be034ba79b1152acfec945287537492738b3176e7f4e32fedd7b0fc3` | same | **yes** |
| `RELEASE.json` (SHA-256 of the file = `RELEASE-METADATA`) | `7f4a3a2adbc2f3dbc0a0a72f26b84c6da7920649278713ac9eea5fd652119538` | same | **yes** |
| `EXPECTED.sha256` (SHA-256 of the file) | `287f11fb1b9a6d1ae2b6ae32c64534593f69712858a2828ee2e7b171e1af7b11` | same | **yes** |
| `RELEASE.json` facts | `identity candidate`, `commit 47f0734…`, `files 394`, `payload commit`, `builtAt 1970-01-01T00:00:00.000Z` | identical | **yes** |
| `SHA256SUMS` | **2 lines** (`RELEASE-DIGEST`, `RELEASE-METADATA`); no archive | **3 lines**: the same two **plus** `195058b66e6267dc0ea7db1120808f4cc9f6d0ecf29182a908a481f869cd1b9f  foundation-uno-0.1.0.tar.gz` (archive of 11,229,057 bytes) | **NO** |
| `pnpm test:distribution` | **not re-run by REV** | **not re-run by REV** | EX-reported exit 0 on both |

- **Result: `C14` is not met.** The criterion requires identical `SHA256SUMS` contents, and the two files differ. Every other element it names, including the tree digest, is identical and matches the EX figures exactly. The identity digest is attributed to `main` `47f0734fde6b20dd60b99c95374b86c991859160` alone; no historical digest is relabelled.
- **Deviation `D1` is confirmed.** The EX disclosure is accurate: the only difference is the optional convenience-archive line, which is present on Linux and absent on Windows.

### `D1` — cause, established independently

**Cause in the product.** At `47f0734`, `scripts/package-release.mjs` lines 654–671 run the platform `tar` with `execFileSync("tar", ["-czf", <absolute archive path>, "--mtime=1970-01-01", "--owner=0", "--group=0", "-C", <absolute output directory>, "<name>-<version>"], { stdio: "ignore" })` inside a `try`/`catch`. Any failure sets `archived=false`, the error is discarded, and the archive line is left out of `SHA256SUMS`. The file's content therefore depends on which `tar` the host resolves and how that `tar` behaves, not on the commit alone.

**Behaviour on each host, reproduced by this run with the packager and with the same argument shape:**

| Host and `tar` | Result |
| --- | --- |
| Windows, System32 `bsdtar 3.8.9` (what a default Windows shell resolves) | The child aborts with status `3221225477` (`0xC0000005`), with no message. A small isolated probe pins the trigger to `--mtime=1970-01-01`: without it the archive is written, with it the process aborts, with either absolute or relative archive names. |
| Windows, Git GNU tar 1.35 (what a `shell: bash` step resolves) | Fails with status 2, `tar (child): Cannot connect to C: resolve failed`. GNU tar reads the `C:` of the packager's absolute path as a remote host. |
| Windows, Git GNU tar 1.35 given a relative archive name from the release directory | Succeeds (exit 0, 478 entries), but the archive is **not byte-identical** to the Linux one: SHA-256 `0d335c84e3a3e6b5278279e16e2f2f662bdcc02b7a6c7e4a1bafff99a565f3e8` and 11,222,061 bytes, against Linux's `195058b6…` and 11,229,057 bytes. Windows records the owners as numeric `0/0` where Linux records `root/root`, and the compressed stream differs. |
| Linux, GNU tar 1.35 and gzip 1.14 | Succeeds (exit 0). The archive holds 396 files and 82 directories, all with owner `root/root` and time 1970-01-01 00:00:00. |

**Two further facts that fix the scope of any repair:**

1. **Making `tar` run on Windows is not enough.** Even a successful Windows archive differs from the Linux archive, so a path or PATH correction alone would still leave `SHA256SUMS` host-dependent.
2. **No gate or test protects this.** At `47f0734`, `scripts/verify-u06-distribution.mjs` and `tests/**` contain no reference to the archive or to `SHA256SUMS`. That is why `pnpm test:distribution` can exit 0 on a host where the archive is missing. The criterion, not the gate set, is what detects `D1`.

**Assessment of the EX conduct.** EX disclosed the deviation, edited no product path to hide it, and wrote no checksum it had not computed. That is the correct handling of a stop condition. Nothing here is an EX fault.

### `D1` — the minimum corrective scope (REV direction)

**The outcome the corrective must reach:** two independent clean-room builds from the integrated `main`, one on Windows and one on Linux, produce byte-identical `SHA256SUMS` files, and `pnpm test:distribution` exits 0 on that SHA. `C14` is not to be relaxed. REV identifies the following as the smallest scope that can reach it. The design belongs to the MCA and the decomposition to EP.

1. **One product path: `scripts/package-release.mjs`.** The archive step must produce the same archive bytes on every supported host, or it must stop placing host-dependent content in `SHA256SUMS`. Whichever design is chosen, a silent fallback must no longer decide the file's content: a host that cannot produce the agreed archive should fail packaging visibly.
2. **The same bytes on `template/neutral`.** The path is a `P1` path, so the change must be carried byte-identically on the neutral starter, or parity (`C4`) breaks.
3. **Only what the repair strictly entails.** A regression check that pins the repaired behaviour, because none exists today. A wording change to `OPERATIONS.md` or the installer only if the published form of `SHA256SUMS` changes. Nothing else: no workflow, dependency, architecture or contract change. If the chosen design needs one of those, it is a reserved decision for the MCA/Owner and is outside the minimum.
4. **Not acceptable as a correction:** relaxing or waiving `C14`; hand-writing or relabelling a checksum; suppressing the archive on Linux so that both hosts agree on its absence; configuring a host so that the check passes.
5. **Fresh evidence on the new objects.** Both trees change, so the gate matrix on both candidates and both hosts, the hosted two-host run, the complete `C14` on the new integrated `main`, and the parity between the new integrated refs must all be run fresh. The results confirmed here for `47f0734…` and `143551f1…` remain valid for those exact objects only.

**Route.** The corrective changes a shipped product path, carries it onto the neutral starter and settles a published distribution artefact. REV's reading is that this remains **High-impact** and follows the full route: EP authors the corrective (a repair of this order or a successor step) → independent REV readiness → MCA/Owner EX authority → EX as **attempt 2 of 3** on this objective → independent REV acceptance → separate integration authority → EX integration → independent REV confirmation → independent AUD → Join 1. The class is EP's to assign and REV's or the MCA's to confirm. REV does not lower it.

**The audit (`C19`).** The audit must attest digest reproducibility on the integrated state. REV recommends that its dispatch wait until the corrected state is integrated and confirmed, so that it is not run twice. That decision belongs to the MCA.

### `C15` — fresh advisory evidence (re-run by REV on both hosts)

The advisory feed is external and time-varying, so this run re-ran it in both clean rooms at the integrated SHA. Both hosts produced the same result:

- `node --test tests/deployment/u04-security-exception.test.mjs`: **21 pass, 0 fail, 0 skipped**, exit 0.
- `node scripts/verify-u04-security-exception.mjs`: `waiver: none`, `workspace waivers: []`, unfiltered full-graph audit `exit 0` with counts `{"info":0,"low":1,"moderate":0,"high":0,"critical":0}`, the isolated-directory audit identical, the strict production audit all zero, `registry repair available: false`, **`result: ACCEPTED`**.
- `pnpm audit --prod --audit-level high`: `No known vulnerabilities found`, exit 0.
- `pnpm audit --audit-level high`: `1 vulnerabilities found`, `Severity: 1 low`, exit 0.
- The advisory is **`GHSA-3924-r96c-gp9w`**, package `minimatch` `11.0.9`, severity **low**, development-only, patched `>=11.0.10`. It is recorded and **not waived**; no fix was applied.
- The advisory inputs are the same blobs on both integrated refs (`package.json` `f391a9f3…`, `pnpm-lock.yaml` `83ddff98…`, `pnpm-workspace.yaml` `f1ce05ab…`), so the result holds for both.

### Reused evidence (pin → criterion) and checks not re-run

- **Independent acceptance `7c9e160c1de421c0e4f3642ad9d236b79e5bb0de` → `C5`, `C6`, `C8`, `C9`.** That run re-executed 112 of 112 gate executions (28 gates × 2 candidates × 2 hosts) on the exact candidate trees. The integrated refs are the same commit objects, `47f0734…` and `143551f1…`, and the host and toolchain class is unchanged. **Not re-run:** the 28-gate local matrix.
- **Hosted run `51270280063`** independently covers `main`'s gates on both hosts for `47f0734…`.
- **Integration authority `883ab2a479075e5effe09e19dfba6a2efd7195b5`** supplied the two grants. Their inventories were compared one for one with the integrated diffs.
- **Re-derived rather than reused:** the parity between the integrated refs, the hosted evidence, the advisory feed, and the package digest, which was rebuilt on both hosts.
- **EX-reported and not independently re-executed:** `pnpm test:distribution` (1476 passed, 0 failed, 1 platform-declared skip on Windows; 1477 passed, 0 failed on Linux). The complete `C14` run that the corrective requires will replace it. The EX deviations `D2`–`D6` are likewise EX-reported.

## Deviations, blockers and not-run checks

Observed, supplied, reused and not-run are kept separate.

- **Observed.** Every ref, tree, blob, path count, parity figure, hosted run, job and step result, clean-room value, probe result and advisory identity in this report.
- **Supplied, not observed.** The Owner dispatch and its model route; the MCA/Owner integration authority; the EX-reported items listed under reused evidence.
- **`R1` — run scratch outside the project on Linux.** The Linux clean room, the pnpm 11.6.0 toolchain, an isolated package store and cache, temp and logs lived in `/home/sean/uno-m05-04-rev-confirmation` (790 MB, 42,772 files), because a Linux install cannot run inside the Windows tree. Every HOME-relative tool path for that run was redirected into it. It was removed at exit and verified absent. `/tmp` holds 0 entries from this run. The only remaining trace is the modified time of `/home/sean` itself, where the directory was created and removed.
- **`R2` — Windows package-manager cache.** The Windows clean room used the existing pnpm store under `%LOCALAPPDATA%\pnpm`. It is a cache in use, not residue. The Linux store was isolated in run scratch and removed with it.
- **`R3` — order of the two integrations.** That Grant 1 ran first, then `C13` went green, then Grant 2, is EX-reported. This run could not time-stamp it independently: the public API exposes no ref-update time, and the Events feed held no 23 December events when read. Two facts are corroborated: the authority was committed at 06:49:17Z, before the run the `main` push created at 06:53:23Z, and the final state is correct. The order has no effect on the final state.
- **`R4` — one probe mis-argued.** A first archive probe of this run passed an absolute archive name and failed with exit 2. That was this run's own argument error. The relative-name probe reported above replaced it, and no finding rests on the failed one.
- **`R5` — a path typo outside the project, corrected.** While assembling this report, one part was written to a mistyped parent directory, `C:\Users\Sean\Documents\Provestment\00.foundation-uno\.temp\rev-report\`, which created that directory chain outside the project. It held only empty directories and one copy of a report part. It was verified to contain nothing else and to have been created by this run, then removed in full. It is confirmed absent.
- **`R6` — repeated shell commands.** The client terminal failed to capture a few read-only commands, which were then repeated through script files. None touched the repository.
- **Not run, and why.** `pnpm test:distribution` (EX-reported; replaced by the complete `C14` run the corrective requires). The 28-gate local matrix (reused). `C19` and `C20` (other actors' gates, withheld).
- **Blockers.** None for the confirmation of the integration. `C14` unmet is the open item and is a product defect, not a blocker on any actor.

## Workspace, documentation parity and hygiene

- **Workspace:** the single persistent checkout, on `seaop/communication` for the whole run and never switched away. Product files were read from the pinned Git objects, never from the working tree.
- **Scratch at entry:** `.temp/` was **empty**.
- **Clean rooms:** one scratch checkout per host, inside run scratch (on Windows a local checkout that only reads this repository's object store). Both were removed at exit. No worktree was created (G06). The pre-existing prunable worktree registration `00.foundation-uno-neutral` at `106d54ef…` was not used, moved or pruned.
- **Scratch at exit:** `.temp/` is **empty** again. The Windows run directory, including the clean room, its install and its release output (23,227 files), is removed, and the Linux scratch is removed and verified absent.
- **System temp:** `TEMP` and `TMP` were redirected into run scratch for every child process this run started. Nothing was swept. There is **zero run-owned system-temp residue**. The entries present there belong to unrelated applications and the client tooling and were not touched.
- **Inherited ignored artefacts:** `.next/`, `tsconfig.tsbuildinfo`, `next-env.d.ts` and `node_modules/` sit in the checkout root (observation `OBS-3` of the acceptance decision). This run neither used nor altered them.
- **Git:** one commit on `seaop/communication` and a normal fast-forward push. No other ref is created, moved or deleted. No history is rewritten and no force is used.
- **Documentation parity:** the subject order, the execution plan, the master plan, the project definition and the architecture record are byte-unchanged by this run. Local and remote `seaop/communication` were identical at entry (`df8efd3`). The readback after this publication is stated in the Owner return, because a commit cannot attest its own publication.
- **Non-blocking observations carried forward.** None opens a step on its own.
  - `OBS-1` to `OBS-5` of the acceptance decision `7c9e160` are carried unchanged. `OBS-3` (ignored build residue in the checkout root) stays with the next authorised EX action or the Owner. `OBS-4` (execution-plan status wording) is for EP or the MCA at the next authorised edit of that document.
  - `OBS-6`: the distribution gate checks neither the archive nor `SHA256SUMS`. It belongs in the corrective order.
  - `OBS-7`: the packager discards the archive error, so a missing archive is silent. It has the same owner as `OBS-6`.
  - `OBS-8`: the EX first publication `a25296c` was malformed and is superseded by `df8efd3`. No gate depends on it.

## Remaining work and next handoff

Nothing is closed, audited, joined or released. The integration stands confirmed. The open item is `C14`, and the next decision is the MCA's.

**Handoff (UNO-M05-04 r2, after the REV integrated confirmation)**

- **From / to role / action / access mode:** REV → MCA / decide the corrective route for `UNO-M05-04` r2 after the integrated confirmation / direct-docs, or local-execution with the authorised local reporting workspace (Owner choice).
- **Repo URL / stream / assignment ID + revision:** `https://github.com/provelopment/provelopment-foundation-uno` / `S17`, `record_revision` 10 / `UNO-M05-04` r2.
- **Communication ref / code refs and SHAs:** `seaop/communication` at this publication (exact SHA in the Owner return); `main` `47f0734fde6b20dd60b99c95374b86c991859160`; `template/neutral` `143551f1a0811a1d14f5415090281658a61281aa`.
- **Combined decision / gates granted or withheld:** granted, confirmation of `C11`, `C12`, `C13`, the parity half of `C18`, and `C3`, `C5`, `C15`, `C16`, `C17`, `C21`; withheld, `C14` (not met), `C18` as to `C14`, `C19`, `C20`, closure and every release, tag, deployment and further ref movement.
- **Workspace alias, report slot, subject order, state path/revision and attempt:** `UNO-PERSISTENT` (exact root in the private Owner dispatch); `.docs/execution-report.md`; `.docs/assignments/UNO-M05-04.md`; `.docs/state/streams/S17.yaml` at `record_revision` 10, attempt 2.
- **Receiving-role assignment / previous report / required pinned repository evidence paths (no external document-store links):** this report is the MCA's assignment. The previous report is the EX submission at `df8efd3e17f089c3454ec8b3dee593c496baa098:.docs/execution-report.md`. Evidence: the integration authority `883ab2a479075e5effe09e19dfba6a2efd7195b5:.docs/execution-report.md`, the acceptance `7c9e160c1de421c0e4f3642ad9d236b79e5bb0de:.docs/execution-report.md`, and hosted run `51270280063` on `47f0734…`.
- **Decisions asked of the MCA:** confirm or return this diagnosis; choose the corrective design and who authors it (EP); confirm the class, which REV reads as High-impact; decide whether the `C19` audit is dispatched now or held until the corrected state is integrated and confirmed; then issue the next authority on the full route. Join 1 and closure stay withheld while `C14` is unmet.

```text
ROLE: MCA | ACTION: Decide the corrective route for UNO-M05-04 r2 after the REV integrated confirmation (integrated refs, parity, hosted run and identity digest confirmed; C14 not met: SHA256SUMS is host-dependent, D1 confirmed) | STREAM: S17 — record_revision 10
REPO: https://github.com/provelopment/provelopment-foundation-uno | MODE: direct-docs, or local-execution with the authorised local reporting workspace (Owner choice) | LOCAL: UNO-PERSISTENT (exact root in the private Owner dispatch; required for any local Actor)
COMM: seaop/communication at this REV publication (exact SHA in the Owner return)
CODE: main@47f0734fde6b20dd60b99c95374b86c991859160 ; template/neutral@143551f1a0811a1d14f5415090281658a61281aa
RUN: hosted verify-u01 51270280063 (ubuntu-24.04 success 517 s, windows-2025 success) on 47f0734
DIGEST: bb59e2a8be034ba79b1152acfec945287537492738b3176e7f4e32fedd7b0fc3 (commit 47f0734, 394 files) — reproduced on both hosts; SHA256SUMS is not identical across hosts (D1)
MODEL RECOMMENDATION: deepseek-v4.1-flash
ASSIGNMENT: .docs/assignments/UNO-M05-04.md | HANDOFF/REPORT: .docs/execution-report.md
Follow AGENTS.md, the MCA role/procedure and applicable skills. Decide the corrective route for D1 as this report states it: the minimum scope, who authors the order, and the class. Decide whether the C19 audit is dispatched now or held. High-impact: no delegation; Join 1 and closure stay withheld while C14 is unmet.
```

## Owner progress report

**What I did.** I independently checked the integration of both branches and everything the executor reported about them. I did not take the report on trust. I re-derived every figure from the repository and the GitHub run records, I re-ran the security checks on both computers, and I built the release package myself, once on Windows and once on Linux, to test the one open question.

**What is confirmed.**

- **Both branches are integrated exactly as authorised.** `main` is `47f0734` and the neutral template is `143551f1`. Each is the accepted commit itself, added as a straight fast-forward. Nothing else moved.
- **The automatic hosted run on the new `main` is green on both hosts** (run `51270280063`): all 36 steps passed on Ubuntu and all 36 on Windows. Ubuntu finished in 517 seconds, inside its 600-second limit.
- **The neutral starter now matches the platform byte for byte.** All 359 platform files are identical on both branches. The starter's own 12 configuration files are untouched and none of the 11 demonstration marks is present.
- **The release identity is the same on both computers.** I rebuilt the package on each and got the same identity value, `bb59e2a8…`, on both.
- **Security was re-checked today on both computers.** Production dependencies are clean. There is one low-severity advisory in a development-only tool (`minimatch`), which is disclosed and not waived. No waiver is in place.

**What is not met.** One criterion, the reproducible-digest check (`C14`), fails on one point. The `SHA256SUMS` file has two lines on Windows and three on Linux. The third line is the checksum of the optional `.tar.gz` archive, and Windows cannot produce that archive.

**Why.** The cause is in the packaging script, `scripts/package-release.mjs`. It runs whichever archive program it finds on the computer, ignores any error, and leaves the line out when the program fails. On Windows, both archive programs available fail: one crashes and the other misreads the Windows file path. I found two further facts. First, even when the archive is produced on Windows, its bytes differ from the Linux archive, so a small path correction would not be enough. Second, no test or gate checks this file, which is why the distribution check passed on Windows with the archive missing.

**My decision.** The integration is confirmed and stays in place. `C14` is not met and is not waived. As you directed, the milestone join and closure are withheld. The work goes back for a bounded correction. The smallest correction I could identify is a fix to the packaging script so that the checksum file is the same on every computer, with the same change copied onto the neutral starter and a check that pins the behaviour. The gates, the hosted run and the digest must then be repeated on the new commits.

**What remains.** The MCA decides how that correction is carried out. The correction is then built, reviewed, integrated and confirmed. After that come the independent audit of milestone M-05 and the milestone join.

**Things you should know.**

- **The executor reported this honestly.** The executor disclosed the problem, changed no product file to hide it, and wrote no checksum it had not computed. The error was not the executor's.
- **The correction will create new commits**, so the hosted run and the digest will need to be repeated for them. That means one more automatic run on the free public runner.
- **I recommend holding the independent audit** until the corrected state is in place, so that it is not done twice. That choice belongs to the MCA.
- **I did not repeat the long distribution test**, which is about 1,476 checks. I relied on the executor's result for it. The complete digest check that the correction requires will repeat it.
- **I did not repeat the 28-gate set on both branches.** The reviewer role ran all of it earlier today, before these commits were integrated, and the hosted run covers `main` on both hosts. I reused those results because the commits have not changed since.

**Spend, CI and authority effect.** This review created no hosted run and spent no hosted minute. Publishing this report creates none either, because the workflows run only on changes to `main`. There was no deployment, hosting call, credential use, dependency change, tag, branch deletion or worktree, and no paid service. This decision grants confirmation of the integration only. Nothing is closed, audited, joined or released. The choice of how to correct the defect now sits with the MCA.
