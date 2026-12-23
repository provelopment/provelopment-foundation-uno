# EX execution report — serial integration and combined verification, order `UNO-M05-04` r2 (both grants executed; submitted for independent REV confirmation)

## Run identity

- **Role / mode / scope:** EX / local execution in the authorised persistent workspace `UNO-PERSISTENT` (exact root private in the Owner dispatch). Authorised writes: two product refs under the two written grants, plus documentation on `seaop/communication` by local Git — this report and `.docs/state/streams/S17.yaml` (`record_revision` **9**). No merge commit, no force, no tag, no new branch, no branch deletion, no worktree (G06); no workflow, `.seaop/**`, `.docs/plan.md`, `.docs/project.md`, `.docs/architecture.md` or `.docs/execution-plan.md` write; no release, deployment, hosting, provider, credential or DNS act; no paid runner or paid service.
- **Integration assignment (the authority for this run):** the Owner dispatch — `ROLE: EX`; `ACTION: Serial integration and combined verification — UNO-M05-04 r2`; `STREAM: S17 — record_revision 8`; `REPO: https://github.com/provelopment/provelopment-foundation-uno`; `MODE: local-execution`; `LOCAL: C:\Users\Sean\Documents\Provelopment\00.foundation-uno`; `COMM: seaop/communication` at `883ab2a479075e5effe09e19dfba6a2efd7195b5`; `MAIN: 2843b41040d040178430241e054766ccd0bc05b3 → 47f0734fde6b20dd60b99c95374b86c991859160`; `NEUTRAL: bc09fd0869183fcda4ec772ef019eeda1490f061 → 143551f1a0811a1d14f5415090281658a61281aa`; model recommendation `deepseek-v4.1-flash`; `ASSIGNMENT: .docs/assignments/UNO-M05-04.md`; `REPORT: .docs/execution-report.md`.
- **Subject order versus review assignment:** `.docs/assignments/UNO-M05-04.md` r2 is the **subject order** and confers no authority on this run. The authority is the **MCA/Owner integration decision** at `883ab2a479075e5effe09e19dfba6a2efd7195b5:.docs/execution-report.md` (Grant 1 `main`, Grant 2 `template/neutral`), which is the consumed input replaced in the live slot by this report; it stays reachable at that pin and by the same path. The independent acceptance it acts on is `7c9e160c1de421c0e4f3642ad9d236b79e5bb0de:.docs/execution-report.md` (both candidates accepted, attempt 1).
- **Class / route:** **High-impact — confirmed, unchanged.** Full route, **no delegation**: EP order → independent REV readiness (`e4d13514c9dfddc53b612c77beac1f50049714ba`) → MCA/Owner EX authority (`bf0d459a5980ab79f9449afe7c2d2fc02f98d299`) → EX (`c16d364a9d0f3c4f500e8893db7169a1b232d535`) → independent REV acceptance (`7c9e160c1de421c0e4f3642ad9d236b79e5bb0de`) → **separate MCA/Owner integration authority, per target, serialised (`883ab2a479075e5effe09e19dfba6a2efd7195b5`)** → **EX integration and combined proof (this run)** → independent REV confirmation (`C18`) → independent AUD (`C19`) → Join 1 (`C20`) → closure. `D1`–`D4` are unavailable to this step and none was invoked.
- **Stream / state:** `S17` advanced `record_revision` 8 → **9** — `revision: 2`; `gate: confirmation`; `status: integrated`; `actor: REV` (the accountable next actor: independent confirmation); `attempt: 1`; `delegation: null`.
- **Model route (recorded before the first write):** `deepseek-v4.1-flash`, as the dispatch recommended. The actual serving provider and tag are not client-observable and are recorded as **supplied**; no fallback, provider switch or unapproved spend.
- **Environment / G08 class:** Windows 11 Pro; PowerShell 7.7.1; Git 2.56.0.windows.3; Node **v26.13.1**; pnpm **11.6.0**; Git Bash 5.3.15 (the workflow's `shell: bash`, GNU tar 1.35, gzip 1.15). Linux: WSL2 **Ubuntu 26.04.1 LTS**; Node **v26.13.0**; pnpm **11.6.0** (installed into run scratch and removed with it); Git 2.53.0; GNU tar 1.35, gzip 1.14. **Public / no active deployment.** Network use was read-only (`git ls-remote`, the public GitHub Actions API) plus the registry and Chromium downloads the gate commands themselves perform.
- **Framework integrity (observed):** `.seaop/manifest.json` version `0.10`; exact unique case-sensitive inventory — **32** declared, none missing, none extra; SHA-256 **32/32 on raw Git bytes and 32/32 on disk bytes** at `883ab2a`. The framework is untouched by this run.


## Outcome and decision

**Both grants were executed, serially, in the recorded order.** No self-acceptance, no closure, no audit outcome, no release.

| Grant | Target | Expected tip | Accepted candidate | Result |
| --- | --- | --- | --- | --- |
| 1 (first) | `main` | `2843b41…` | `47f0734…` (tree `4943b552…`) | **fast-forwarded to `47f0734…`**; remote readback verified |
| 2 (second, after Grant 1 and `C13` green) | `template/neutral` | `bc09fd08…` | `143551f1…` (tree `e39a869c…`) | **fast-forwarded to `143551f1…`**; remote readback verified |

- **Criterion status:** `C1`, `C2`, `C3`, `C4`, `C5`, `C7`, `C11`, `C12`, `C13`, `C15`, `C16`, `C17`, the parity half of `C18`, and `C21` are **met on the exact integrated objects**. `C14` is **met on every reproducibility-bearing element** with **one disclosed, reproducible deviation in the optional convenience-archive line of `SHA256SUMS`** — see "C14 — reproducible package digest" and "Deviations". `C6`/`C8` (the 28-gate matrix on both candidates on both hosts) are **reused** from the independent acceptance under the grant's express instruction not to re-run unchanged pinned local checks (`112/112` gate executions at `7c9e160`).
- **Gates granted by this run:** none. This is a submission of integrated evidence for independent confirmation; EX grants nothing.
- **Gates withheld (unchanged by this run):** `C18` independent REV confirmation, `C19` independent AUD outcome, `C20` Join 1 and closure, and every release, tag, deployment, hosting activation, provider change and further ref movement.
- **Binding:** the integrated state is `main` = `47f0734fde6b20dd60b99c95374b86c991859160` and `template/neutral` = `143551f1a0811a1d14f5415090281658a61281aa`. Any further movement of either ref before confirmation ends this submission for the affected target.

## Changed paths and exact revisions

- **Product refs (the two grants), fast-forward only:**
  - `refs/heads/main` `2843b41040d040178430241e054766ccd0bc05b3` → **`47f0734fde6b20dd60b99c95374b86c991859160`**; tree `485d1666…` → `4943b552e1a18dd242fd8629c3d56bffa15ae475`; exactly the **four** authorised paths, all `M`: `docs/provenance/source-inventory.md` (1/1), `tests/unit/uno-context-choices.test.ts` (20/7), `tests/unit/uno-rail-icons.test.tsx` (44/10), `tests/unit/uno-site-navigation.test.ts` (92/78).
  - `refs/heads/template/neutral` `bc09fd0869183fcda4ec772ef019eeda1490f061` → **`143551f1a0811a1d14f5415090281658a61281aa`**; tree `b558217d…` → `e39a869ca8c2d0da5865ea9f95f5baadea311759`; exactly the **31** authorised paths (27 `M`, 3 `A`, 1 `D`), enumerated and matched one-for-one against the grant.
  - Each push was issued against the **explicit remote target** for its ref. The stale local `refs/heads/template/neutral` (`106d54ef8ed3315432265e8892ad12d235d43d25`, checked out in a pre-existing prunable worktree) was **not used, not moved and not pruned**.
- **Governance (on `seaop/communication`), parent `883ab2a`:**
  - `.docs/execution-report.md` — this report (replaces the consumed MCA integration decision in the live slot; that decision stays reachable at `883ab2a` by the same path).
  - `.docs/state/streams/S17.yaml` — `record_revision` **9** (`gate: confirmation`, `status: integrated`, `actor: REV`, `attempt: 1`).
- **Nothing else moved.** All nine remote heads are in their expected state (`main` `47f0734…`, `template/neutral` `143551f1…`, `wo/main-next` `47f0734…`, `wo/009-neutral-reconciliation` `143551f1…`, `seaop/communication` advancing only by this publication, `work/uno-assurance` `2d926f6a…`, `docs/mca-ia` `f59e3a6b…`, `temp/audit-authorities-481bc5e` `37fa0dfb…`, `wo/008b-demo-header-verification` `baa2a351…`). There is **no tag**.


## Acceptance criteria and verification evidence

Entry state was read from the remote before any write: `main` = `origin/main` = `2843b41040d040178430241e054766ccd0bc05b3`, `origin/template/neutral` = `bc09fd0869183fcda4ec772ef019eeda1490f061`, `wo/main-next` = `47f0734…`, `wo/009-neutral-reconciliation` = `143551f1…`, `seaop/communication` = `883ab2a…`, no tags. Both candidates had the pinned tip as their single parent, both fast-forwards were proven with `merge-base --is-ancestor`, and the local stale `template/neutral` was observed at `106d54ef…` throughout and never consulted.

| Criterion | Result | EX evidence |
| --- | --- | --- |
| `C1` entry and drift | **Met** | All entry refs as dispatched; no drift at any stage. The neutral candidate is read from the pinned remote object `bc09fd08…`; the stale local `106d54ef…` is unchanged and was never an observation source or a parent. |
| `C2` Owner decisions before any build | **Met** | The MCA/Owner decision at `883ab2a` is in the history **before** either integration performed by this run, and it records `P1`–`P6` including `P4` (keep both `public/brand/ashcombe-*.svg`; no asset change) and `P5` (`O1`/`O4` accepted as is). |
| `C3` neutral candidate shape (Form A) | **Met** | Pin-to-integrated `.docs` diff is **exactly one** `D` line, `.docs/02-work-orders/active/WO-STD-005-neutral-template-sync.md`; the `.docs` diff between the two integrated refs is **empty** (60 of 60 paths byte-identical); the archived record's blob is `fb7924fc40c0cfa821018f2a4450e3ae3098a8e7` on the pin and on both integrated refs; `.documents/**` **absent** (0 paths); `.seaop/**` **absent** (0 paths); `public/` is exactly `public/uno-logo.svg` + `public/brand/uno-logo.svg`; **0** of the eleven demo marks present; `deployment/` diff from the pin is **0** lines with all **12** blobs identical; `ashcombe` occurs in **0** neutral `deployment/` or `public/` blobs. |
| `C4` neutral parity — final candidates | **Met** | The `P1` set is **359** paths (every path of the integrated `main` outside `deployment/**`, `.docs/**`, `.documents/**`, `.seaop/**` and the 11 demo marks): **0 missing, 0 blob mismatches, 0 mode mismatches — 359/359 equal**. By prefix: root 14/14, `.github` 2/2, `docs` 13/13, `public` 2/2, `scripts` 44/44, `src` 183/183, `tests` 101/101. Nothing exists only on the neutral tree (0 paths); the 173 paths only on `main` are all `deployment/**` or the 11 demo marks. Total residual difference **178** = 167 `deployment` + 11 demo marks + 0 `.docs`; every path dispositioned by blob id, no assumed replay. |
| `C5` test-coupling repair | **Met** | The `tests/**` paths are `P1` paths and are byte-identical on both integrated trees (101/101); the 28-gate matrix that exercises the shared suite on both trees was independently reproduced by REV at `7c9e160` (`84 files / 2036 tests` on both hosts and both candidates) and is **reused** on these unchanged blobs. |
| `C7` main candidate shape | **Met** | Single parent `2843b41…`; exactly the four authorised `M` paths; 157 insertions / 96 deletions; nothing else. |
| `C11` `main` integration | **Met** | `main` advanced `2843b41… → 47f0734fde6b20dd60b99c95374b86c991859160`; the integrated commit is the accepted candidate itself, so the accepted candidate tree `4943b552…` **is** the integrated tree; `git ls-remote` readback `47f0734…`; no force, no merge commit, no tag, no new branch. |
| `C12` neutral integration | **Met** | `template/neutral` advanced `bc09fd08… → 143551f1a0811a1d14f5415090281658a61281aa`; integrated tree `e39a869c…` = accepted candidate tree; remote readback `143551f1…`; normal fast-forward, no force; no other ref moved; the stale local ref untouched. |
| `C13` hosted two-host green | **Met** | Run **`51270280063`** (`Verify U01 baseline`, `event=push`, `head_branch=main`, `run_attempt=1`) on the exact integrated SHA `47f0734…`: `completed` / **`success`**. `verify (ubuntu-24.04)` and `verify (windows-2025)` each **36 steps, every step `success`**, including `Run production HTTP (English demonstration)` and `Contact lifecycle (enabled states, refused and ambiguous transports, real Chromium)` on **both** hosts. Ubuntu job elapsed **517 s**, inside the unchanged **600 s** budget. Exactly **one** run exists for this SHA; no `workflow_dispatch`, no re-run, no cancel; the neutral push produced **0** runs. |
| `C16` `O6` on both candidates | **Met** | `docs/provenance/source-inventory.md` changes **exactly one line** (`Vite 8.2.4` → `Vite 8.2.6`), numstat `1/1`, and the path's blob is `a8fcaaf5d2024e4785a1d2b12ff4aba5a305e3e8` on **both** integrated refs, matching the committed `"vite": "8.2.6"` pin; `pnpm install --frozen-lockfile` on both hosts resolved `vite 8.2.6`. |
| `C17` `O1`–`O4` | **Met** | `O1`/`O4` are accepted as is under `P5`; neither integrated diff contains a visual-correction path. `O2`/`O3` remain editorial notes; no accepted evidence is rewritten (neither integration changes a `.docs` path on `main`). |
| `C21` containment | **Met** | The neutral candidate carries `main`'s two workflow blobs as `P1` paths, unedited by this run; no `.seaop/**`, plan, project or architecture path is written on either ref (proved empty); no release, tag, deployment, hosting, provider, credential or DNS act; no branch deleted; no worktree created; no paid runner or paid service; exactly one automatic push-triggered hosted run and zero additional hosted minutes. |


### `C14` — reproducible package digest (two independent clean rooms)

Two independent clean rooms were materialised from the **integrated `main` SHA `47f0734…`**, one per host, each a fresh checkout at that commit with `pnpm install --frozen-lockfile` on the pinned toolchain and the pinned headless Chromium installed exactly as the workflow declares (`pnpm exec playwright install --only-shell chromium`).

| Element | Windows clean room | Linux clean room | Identical |
| --- | --- | --- | --- |
| checkout | `47f0734…`, tree `4943b552…`, clean, 604 paths | `47f0734…`, tree `4943b552…`, clean, 604 paths | yes |
| sorted payload inventory | 394 shipped entries | 394 shipped entries | **yes** |
| `MANIFEST.sha256` (sha256 of the file) | `5b5e7b3a21fefb5baad8ad86ca15a96643bb29ec037054ace83baa9657c33d3b` | same | **yes** |
| `RELEASE.json` tree digest (`RELEASE-DIGEST`) | `bb59e2a8be034ba79b1152acfec945287537492738b3176e7f4e32fedd7b0fc3` | same | **yes** |
| `RELEASE.json` sha256 = `RELEASE-METADATA` | `7f4a3a2adbc2f3dbc0a0a72f26b84c6da7920649278713ac9eea5fd652119538` | same | **yes** |
| `EXPECTED.sha256` (sha256 of the file) | `287f11fb1b9a6d1ae2b6ae32c64534593f69712858a2828ee2e7b171e1af7b11` | same | **yes** |
| `RELEASE.json` facts | `identity candidate`, `commit 47f0734…`, `files 394`, `payload commit`, `node 26.x`, `pnpm@11.6.0`, `builtAt 1970-01-01T00:00:00.000Z` | identical | **yes** |
| `pnpm test:distribution` | **1476 passed, 0 failed, 1 skipped**, exit **0** | **1477 passed, 0 failed, 0 skipped**, exit **0** | exit 0 on both |
| `SHA256SUMS` | **2 lines** (`RELEASE-DIGEST`, `RELEASE-METADATA`) | **3 lines** — the same two plus the convenience-archive digest `195058b66e6267dc0ea7db1120808f4cc9f6d0ecf29182a908a481f869cd1b9f  foundation-uno-0.1.0.tar.gz` | **no — deviation `D1`** |

- **The digest is attributed to that input alone**: `bb59e2a8be034ba79b1152acfec945287537492738b3176e7f4e32fedd7b0fc3` for `main` `47f0734fde6b20dd60b99c95374b86c991859160`, produced identically on Windows and Linux. No historical digest was relabelled.
- **The single Windows skip is the gate's own platform declaration**, not a weakened assertion: `SKIP U06_CONFINE a payload file that is a link is refused naming the file — this platform refused to create a link`. The same assertion runs and passes on Linux; on Windows the platform cannot create the fixture, and the gate reports a skip and exits 0.
- **Deviation `D1` (disclosed, not waived).** `SHA256SUMS` differs between the hosts in exactly one respect: the **optional convenience archive** line. On Windows the shipped packager's `tar` invocation cannot run, so `archived=false` and the line is omitted; the code deliberately continues, because the packager documents the archive as "a convenience: the digests are the identity, and they are computed from the directory it packages". Reproduced and diagnosed here: with System32 `bsdtar` the child aborts (`status 3221225477`, no archive); with Git's GNU tar 1.35 the call fails because the packager passes a Windows absolute path and MSYS tar reads `C:` as a remote host (`tar (child): Cannot connect to C: resolve failed`). Producing an identical archive line would require either editing `scripts/package-release.mjs` (a product path, outside this order's authority) or hand-writing a digest (fabrication, prohibited). **Every identity-bearing element is identical; only the convenience-archive line is host-dependent, and on Windows it is absent.** This run does not declare `C14` unconditionally met and puts `D1` to REV for its confirmation decision.


### `C15` — `O5` fresh advisory evidence

Re-run by this run on **both hosts** at the integrated SHA; the feed is external and time-varying, so it was never reused. Windows and Linux produced identical verdicts:

- `node --test tests/deployment/u04-security-exception.test.mjs` — **21 pass, 0 fail**, exit 0 (both hosts).
- `node scripts/verify-u04-security-exception.mjs` — `waiver: none`, `workspace waivers: []`, unfiltered full-graph `exit 0 counts={"info":0,"low":1,"moderate":0,"high":0,"critical":0}`, isolated-directory full-graph identical, strict production audit all-zero, `registry repair available: false`, **`result: ACCEPTED`** (both hosts).
- `pnpm audit --prod --audit-level high` — `No known vulnerabilities found`, exit 0 (both hosts).
- `pnpm audit --audit-level high` — `1 vulnerabilities found`, `Severity: 1 low`, exit 0 (both hosts).
- Advisory identity from the JSON audit: **`GHSA-3924-r96c-gp9w`**, package **`minimatch` 11.0.9**, severity **low**, `dev: true`, patched **`>=11.0.10`**. Recorded, **not waived**; no fix applied and no dependency path changed.
- The advisory inputs are byte-identical on both integrated trees, so the result holds for both: `package.json` `f391a9f3…`, `pnpm-lock.yaml` `83ddff98…`, `pnpm-workspace.yaml` `f1ce05ab…`.

## Reused evidence (pin → criterion) and checks not re-run

- **Independent acceptance `7c9e160c1de421c0e4f3642ad9d236b79e5bb0de` → `C5`, `C6`, `C8`, `C9`, and the `C15` candidate matrix.** REV re-executed **112/112** gate executions (28 gates × 2 candidates × 2 hosts) on the exact candidate trees, with `84 files / 2036 tests` and the bootstrap/architecture/Chromium counters recorded. The integrated refs are the **same commit objects** as the accepted candidates, so those results carry on unchanged bytes. **Not re-run:** the 28-gate local matrix, under the grant's express instruction.
- **Integration authority `883ab2a479075e5effe09e19dfba6a2efd7195b5` → the two grants**, read in full and applied as written (exact candidate SHAs, expected tips, path inventories, serial order).
- **Hosted run `51230836275` on `2843b41…`** — the pre-change baseline only; not reused for anything post-change.
- **Re-run rather than reused (external input or mandated fresh):** the advisory feed (`C15`, both hosts); the hosted two-host green on the integrated SHA (`C13`); the package digest and `test:distribution` on the integrated SHA (`C14`, both hosts); the parity proof between the **integrated** refs (`C4`/`C18`).

## Deviations, blockers and not-run checks

**Observed, supplied, reused and not-run are kept separate.**

- **Observed.** Every ref, tree, blob, path count, parity figure, gate counter, advisory identity, Actions run and job/step result in this report.
- **Supplied, not observed.** The Owner dispatch and its model route; the MCA/Owner integration decision.
- **`D1` — `SHA256SUMS` convenience-archive line.** Disclosed above; reproducible on this host; a property of the shipped packager plus the platform `tar`, not of the payload. **No product path was edited to hide or repair it, and no digest was hand-written.**
- **`D2` — first Windows distribution attempt did not complete and was discarded.** Launched from PowerShell with output piped through `Select-Object`, it advanced through several sandbox phases and then produced no further output for over twenty minutes with an idle driver while an adopter server child remained live. It was terminated and **produced no evidence**. The authoritative Windows run is the second one, executed in the workflow's declared shell (Git Bash) with the pinned `PLAYWRIGHT_BROWSERS_PATH`, exactly as CI runs it. Recorded so no reader mistakes the discarded attempt for a pass.
- **`D3` — first Linux distribution attempt failed on a missing prerequisite, then was re-run.** It exited 1 with `browserType.launch: Executable doesn't exist at /home/sean/.cache/ms-playwright/chromium_headless_shell-1255/...` at `checkInstalledAdopterGeometry`. The workflow declares `Install pinned headless Chromium (test-only, repo-local)` as a gate step; installing it (`pnpm exec playwright install --only-shell chromium`) made the gate runnable, and the re-run passed 1477/1477. This is prerequisite setup, not a workaround: no assertion, gate or control was altered.
- **`D4` — run scratch outside the project on Linux (exceptional, recorded).** The Linux clean room, toolchain, browsers, temp and logs lived in `/home/sean/uno-m05-04-ex-integration`, because a Linux install cannot run inside the Windows tree. Removed at exit and verified absent.
- **`D5` — the `O6` correction is documentation only.** The `Vite 8.2.6` line is provenance prose and changes no build input; `package.json` already pinned `8.2.6` on both trees.
- **`D6` — this report's first publication was malformed and was superseded.** The first attempt at this publication placed sections using line-offset insertions computed from a line count that ignored blank lines, so the published blob was misordered. It created no false evidence (no claim was altered) but was not a readable report. It was replaced by a correctly ordered rebuild in a follow-up commit on the same ref; the earlier blob remains reachable in history and no gate, finding or criterion depends on it.
- **Not run, and why.** `C18` independent confirmation, `C19` the independent AUD report and `C20` Join 1/closure lie after this run and belong to other actors. `C6`/`C8` were deliberately not re-run (reused, above). No hosted dispatch, re-run, cancel, deployment, release or tagging was performed, by design.
- **Blockers.** None for the two grants. `D1` is put to REV as a decision input, not as an EX blocker.


## Workspace, documentation parity and hygiene

- **Workspace:** the single persistent checkout, on `seaop/communication` for the whole run and never switched away. The two integrations fast-forwarded refs that were not checked out, and the neutral push went to the **explicit remote target**, so the stale local `template/neutral` branch and its pre-existing prunable worktree registration were left exactly as found. No sibling clone of the persistent project, no worktree (G06). The clean rooms were **scratch inside `.temp/`** (Windows) and run scratch outside the project (Linux, `D4`).
- **Scratch at entry:** `.temp/` was **empty**; no stale working directory or build output from an earlier run.
- **Inherited ignored artefacts (accounted for, not mine to delete):** the checkout root carries `.next/`, `tsconfig.tsbuildinfo`, `next-env.d.ts` and `node_modules/`, reported by REV as `OBS-3`. They are ignored by Git, regenerable and unrelated to this run's work; they were **preserved**, and no run-owned durable artefact was left among them. This run's Windows builds ran inside `.temp`, never in the checkout.
- **Scratch at exit:** `.temp/` is **empty** again (the Windows clean room, packaging outputs, `tar` probes and redirected `TEMP`/`TMP` removed — 1.43 M files, 21.5 GB, all run-owned). `/home/sean/uno-m05-04-ex-integration` (Linux clean room, pnpm toolchain, Playwright browsers, temp, logs) is removed and verified absent.
- **System temp:** `TEMP`/`TMP` were redirected into run scratch for every child tool that honours them; the WSL leg used `TMPDIR` inside run scratch. Nothing was swept and no unrelated file was touched.
- **Caches used, which are not residue:** the Windows and WSL pnpm stores, the nvm Node 26 install, and the pre-existing Playwright cache on Windows.
- **Git:** two normal fast-forward pushes (`refs/heads/main`, `refs/heads/template/neutral`) and fast-forward publications on `seaop/communication`; no other ref created, moved or deleted; no history rewritten; no force.
- **Documentation parity:** the subject order, the execution plan, the master plan, the project definition and the architecture record are byte-unchanged by this run. Local and remote `seaop/communication` were identical at entry (`883ab2a`) and are identical again after this publication; the post-push readback is stated in the Owner return, because a commit cannot attest its own publication.

## Remaining work and next handoff

Nothing is confirmed, audited, joined, closed or released. The next gate is **independent REV confirmation** (`C18`) of the integrated state, and it must decide three things:

1. **The integrated refs** — `main` `47f0734fde6b20dd60b99c95374b86c991859160` (tree `4943b552…`) and `template/neutral` `143551f1a0811a1d14f5415090281658a61281aa` (tree `e39a869c…`), both equal to their accepted candidates and both proven by remote readback.
2. **`C4`/`C18` parity between the integrated refs** — 359/359 `P1` blobs equal, Form A `.docs` 60/60 identical with one deletion and the archive blob unchanged, 12 `deployment` paths unchanged, exactly two neutral marks, no demo content.
3. **`C14` and deviation `D1`** — the digest `bb59e2a8be034ba79b1152acfec945287537492738b3176e7f4e32fedd7b0fc3` is identical on both hosts and `test:distribution` exits 0 on both; the only host-dependent element is the optional convenience-archive line of `SHA256SUMS`, which Windows cannot produce with the shipped `tar` invocation. REV should confirm `C14` as met on the identity elements with `D1` recorded, or direct rework. **EX does not decide this.**

After confirmation come the **independent AUD M-05 corrective audit** (`C19`) and **Join 1** (`C20`) — met only by `C19` **plus** the combined post-integration results `C13`+`C14` on `main`, never by either alone.

```text
ROLE: REV
ACTION: Independent confirmation of the serial integration and combined proof for UNO-M05-04 r2 (C18), including the parity of the integrated refs and the C14/D1 digest question
STREAM: S17 — record_revision 9
REPO: https://github.com/provelopment/provelopment-foundation-uno
MODE: local-execution with the authorised local reporting workspace
LOCAL: UNO-PERSISTENT (exact root in the private Owner dispatch; required for any local Actor)
COMM: seaop/communication at this EX publication (exact SHA in the Owner return)
CODE: main@47f0734fde6b20dd60b99c95374b86c991859160 ; template/neutral@143551f1a0811a1d14f5415090281658a61281aa
RUN: hosted verify-u01 51270280063 (ubuntu-24.04 success 517 s, windows-2025 success) on 47f0734
DIGEST: bb59e2a8be034ba79b1152acfec945287537492738b3176e7f4e32fedd7b0fc3 (commit 47f0734, 394 files) — identical on both hosts; see deviation D1
MODEL RECOMMENDATION: glm-5.4:cloud (different qualified family from the EX route)
ASSIGNMENT: .docs/assignments/UNO-M05-04.md | HANDOFF/REPORT: .docs/execution-report.md
Follow AGENTS.md, the REV role/procedure and applicable skills. Confirm C11, C12, C13, C14 with D1, C4/C18 parity between the integrated refs, C15, C16, C17 and C21 on the exact integrated objects; re-derive rather than restate. High-impact: no delegation; confirmation only, and every audit, join, closure and release gate stays withheld.
```


## Owner progress report

**What I did.** I integrated the two accepted candidates onto the two targets, in the order your MCA decision set, and then proved the result end to end.

- **`main`** went from `2843b41` to **`47f0734`** — a straight fast-forward, four files, nothing else.
- **`template/neutral`** went from `bc09fd08` to **`143551f1`** — a straight fast-forward, the 31 authorised paths, nothing else. The stale local copy of that branch was not touched.
- **The hosted run on the new `main`** is **green on both hosts** (run `51270280063`): every one of the 36 steps on Ubuntu and every one of the 36 on Windows succeeded, including the English demonstration served over real HTTP and the real-Chromium contact lifecycle on both. Ubuntu finished in 517 s, inside its unchanged 600 s budget. It was the single automatic run; nothing was dispatched, re-run or cancelled.

**Evidence.**

- **The neutral starter now carries the platform byte for byte.** All **359** platform paths are identical between the two live refs, its own 12 configuration files are untouched, its `public/` holds exactly the two Uno marks, none of the eleven demonstration marks is present, and its governance tree is `main`'s exactly — one duplicate record removed, the archived record unchanged.
- **The release identity is reproducible.** I built the package twice, in two clean rooms on two hosts, from the new `main`: the payload inventory (394 files), `MANIFEST.sha256`, `RELEASE.json` and the tree digest **`bb59e2a8…fedd7b0fc3`** came out **identical**, and the distribution gate passed on both — **1477 assertions on Linux, 1476 on Windows with one the platform itself declined to run (it cannot create a symbolic link), 0 failures either way**.
- **Security re-checked live on both hosts:** production dependencies clean; one low, development-only advisory (`minimatch`, `GHSA-3924-r96c-gp9w`), disclosed and **not waived**; the exception guard reports no waiver at all.
- **The Vite provenance line is corrected** to `8.2.6` on both trees, one line each, byte-identical.

**Two things worth your attention.**

1. The `SHA256SUMS` file differs between the two hosts in exactly one line: the checksum of the optional `.tar.gz` convenience archive. On Windows the shipped packager cannot produce that archive at all, because the `tar` it calls either crashes or rejects the Windows path — so the line is simply absent, by the packager's own design. Every value that actually identifies the release is identical. Fixing it properly means changing the packager (`scripts/package-release.mjs`), a product change outside this order's authority, so I have not touched it and I have not written a checksum I did not compute. I have put the question to the reviewer rather than declaring the criterion clean.
2. My first edition of this report was laid out wrongly — a formatting mistake in how I placed the sections, not a change to any finding — so I rebuilt it and republished it on the same branch. The incorrect version is a superseded draft reachable only in history, and nothing in it carried a wrong claim about the work.

**What remains.** The reviewer's independent confirmation of the integrated state, then the independent corrective audit of milestone M-05, and then the milestone join — which needs the audit **and** the green run plus the digest together, not either alone.

**Spend, CI and authority effect.** Exactly **one** hosted run was created, by the automatic push to `main`, on the free public runner; the neutral push triggered **no** run and spent nothing further. There was no dispatch, re-run, cancel, deployment, release, tag, hosting call, credential use, dependency change, branch deletion or worktree; no paid service was used. This run grants no gate: acceptance, confirmation, audit, join and closure remain with the reviewer, the auditor and you.

