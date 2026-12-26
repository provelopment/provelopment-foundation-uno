# Execution report

EX resumed run on order `UNO-HOST-01A` **r2**, attempt **1 of 3**, under REV's reconciled Standard **`D2`** authority — the **ten-path delta is complete**, the full **28-step `verify-u01` matrix passes on both hosts**, and the **candidate `5f867db` is published** on `wo/main-next` for independent REV acceptance.

## Run identity

- **Role:** EX (implementation, local verification and candidate publication only; no acceptance, integration, closure or release).
- **Assignment / subject order:** the Owner dispatch for this run (EX, `UNO-HOST-01A` r2 resume, stream S08 `record_revision` 6, attempt 1, mode local-execution, communication pin `ec033b26e5e380dc5f9678f2ae6184fafb0f4363`) as the *assignment*; the **subject order** is `.docs/assignments/UNO-HOST-01A.md` **r2** as reconciled by REV's decision at that pin.
- **Stream / attempt:** S08; reviewed at `record_revision` 6, recorded at `record_revision` 7. **Order revision stays 2.** Attempt stays **1 of 3** — this is the resumed first attempt, not a corrective submission.
- **Risk class / route:** **Standard**, as issued: EP order -> REV readiness + `D2` (`a6bcfcd`) reconciled by one path (`ec033b2`) -> **EX (this run)** -> independent REV acceptance (`D3` available) -> integration -> REV confirmation (`D4`).
- **Model route:** as dispatched — qualified Ollama Cloud `deepseek-v4.1-flash`, single pass. The serving tag is not observable from this environment and is not asserted.
- **Base / environment:** local execution; **Windows 11 Pro** (Node `v26.13.1`, pnpm `11.6.0`) and **WSL Ubuntu-26.04** (Node `v26.13.0`, pnpm `11.6.0`), frozen lockfile; persistent checkout `UNO-PERSISTENT`.
- **Refs at entry and re-checked at exit:** `main` = `origin/main` = `69ca3bcf81726205721a7812faf6f47af0407323`; `wo/main-next` was `69ca3bcf` at entry and is now `5f867db6db8190c9beaa4bd01d9e9ecbdc897039` (this run's candidate); `origin/template/neutral` = `350494532f0c7a90f886085ca794426b2e173666`, unchanged and not a target. **No ref other than `wo/main-next` moved.**

## Outcome

The preserved nine-path checkpoint was re-verified blob-for-blob, the one authorised registration line was added, and the complete ten-path delta was implemented, verified on both hosts and published as a single-parent candidate.

**Checkpoint integrity on entry.** All nine blobs matched the reconciled table exactly in the `wo/main-next` working tree (the second copy in `stash@{0}` was left untouched and unused). No path was re-derived and no governance-tree copy was used (`F7` honoured).

**Path 10 — the authorised registration.** Exactly one line added to `tests/architecture/u01-boundaries.test.mjs`:

```
   'src/core/deploy/uno-deploy-environment-names.ts',
+  'src/core/deploy/uno-readiness.ts',
   'src/core/efs/identity.ts',
```

`git diff --numstat` for that path: **1 insertion, 0 deletions**. No edit to `readTree`, no exclusion, filter, count, sort change, skipped test or renamed test; the assertion keeps its meaning and now compares equal sets.

**The blocker is cleared by becoming true, not weaker.** Step 13 on the candidate: **24 pass, 0 fail** on both hosts — the same gate, the same tests, with the declared kernel now exactly the walked kernel.

## Changed paths and exact revisions

**Candidate `5f867db6db8190c9beaa4bd01d9e9ecbdc897039`** — one single-parent commit directly above `69ca3bcf`, tree `6b1f0adbdd5a4d77eb818b66fd805e9521648688`, `10 files changed, 634 insertions(+), 2 deletions(-)`:

| Path | Disposition | Lines |
| --- | --- | --- |
| `src/core/deploy/uno-readiness.ts` | new | +94 |
| `src/config/uno-serving.ts` | modified | +138 / -2 |
| `src/app/api/uno-ready/route.ts` | new | +35 |
| `next.config.ts` | modified | +4 |
| `vercel.json` | modified | +3 |
| `scripts/verify-u07-function-inputs.mjs` | modified | +8 |
| `OPERATIONS.md` | modified (additive) | +29 |
| `tests/unit/uno-readiness.test.ts` | new | +226 |
| `tests/unit/uno-host-posture.test.ts` | new | +98 |
| `tests/architecture/u01-boundaries.test.mjs` | modified (registration) | +1 |

`git diff --stat 69ca3bcf..5f867db` names **exactly these ten paths and nothing else** (`C3`). No workflow, dependency, lockfile, `.github/**`, `deployment/**`, `public/**`, `docs/**`, `.seaop/**` or neutral path appears. Remote readback: `origin/wo/main-next` = `5f867db` with tree `6b1f0ad`, identical to the local candidate tree; `main` and `origin/template/neutral` unmoved.

**The delta as implemented (unchanged from the verified checkpoint except path 10).** `uno-readiness.ts` is the pure contract — closed `UnoReadinessReason` (`readiness:declarations-unavailable` | `readiness:origin-invalid` | `readiness:no-eligible-home`), `UNO_READINESS_REASONS`, `decideUnoReadiness`, `readinessHttpStatus` (200/503), `readinessBody` with no internals; no dependency, no Node or framework import. `planUnoReadiness(root?)` in `uno-serving.ts` proves readiness from the validated declarations in **both** accepted forms — version-2 Site-bound (entry `default` binding else declaration order, host `hostOfOrigin(binding.origin)`, locale-root `${pathPrefix}/${localePathKey(defaultLocale)}`) and version-1 single-Site (`selectedSite` + committed base + explicit `languagePreferences`), each planned through `planUnoPublishedPage`; eligibility requires `delivery.public`; a refused authority maps `serving:deploy-origin-invalid` -> `origin-invalid` and any other refusal -> `declarations-unavailable`. The route declares `dynamic = "force-dynamic"` and `GET()` with **no request parameter**, returning `readinessBody`/`readinessHttpStatus` with `content-type: application/json; charset=utf-8`, `cache-control: no-store`, `x-robots-tag: noindex, nofollow`, `x-content-type-options: nosniff`.

## Two-host verification — the full 28 declared steps, in declared order

Each step was run exactly as `.github/workflows/verify-u01.yml` declares it (name and command), on the exact candidate content, and every step exited 0.

| # | Step | Windows (s) | Linux (s) |
| --- | --- | --- | --- |
| 1 | Assert Node 26 runtime | 0.6 | 0 |
| 2 | Report tool versions | 0.8 | 0 |
| 3 | Install (frozen lockfile) | 0.8 | 2 |
| 4 | Install pinned headless Chromium (repo-local) | 24.7 | 21 |
| 5 | Node 26 and dependency security floors | 0.3 | 1 |
| 6 | Installation eligibility and mutation authority | 3.7 | 1 |
| 7 | Brand and copy contract | 0.4 | 0 |
| 8 | Dependency-advisory exception guard tests | 0.3 | 0 |
| 9 | Dependency-advisory exception guard | 3.4 | 3 |
| 10 | Dependency audit (production graph) | 1.0 | 1 |
| 11 | Dependency audit (high and critical) | 1.0 | 1 |
| 12 | Bootstrap governance gate | 2.6 | 1 |
| 13 | **Architecture boundaries** | **0.9** | **0** |
| 14 | Resolved dependency boundaries | 0.8 | 1 |
| 15 | Module extensibility | 79.5 | 55 |
| 16 | Lint | 11.0 | 9 |
| 17 | Typecheck | 2.8 | 5 |
| 18 | Unit tests | 33.8 | 20 |
| 19 | Production build | 7.3 | 4 |
| 20 | Client-bundle privacy | 1.0 | 1 |
| 21 | Function-input contract | 0.3 | 0 |
| 22 | Contact request integrity | 34.2 | 31 |
| 23 | Contact lifecycle | 121.5 | 85 |
| 24 | Private delivery provider contracts | 25.3 | 25 |
| 25 | Operator documentation and configuration example | 1.2 | 0 |
| 26 | Contact wiring guard | 0.4 | 0 |
| 27 | Contact lifecycle contract | 0.4 | 1 |
| 28 | Run production HTTP (English demonstration) | 408.5 | 265 |

**28 of 28 exit 0 on both hosts.** No step skipped, weakened, reordered or bypassed, and no bypass marker. Selected raw results, identical in substance on both hosts:

- **Step 13:** `pass 24 / fail 0` — the gate that blocked attempt 1 now passes with every test green.
- **Step 18:** `Test Files 86 passed (86)`, `Tests 2048 passed (2048)`. `pnpm test` carries `--exclude "**/.temp/**"`, so the count is unaffected by run scratch and matches the pre-step baseline.
- **Step 21:** `verify-u07-function-inputs: 7 passed, 0 failed`, including `PASS the readiness route: carries all 4 inputs it reads` — the packaged readiness bundle physically carries `DECLARATIONS` **and** the exact `AUTHORED_SOURCE` file, and the health consumer still passes.
- **Step 10:** `No known vulnerabilities found` (production graph). **Step 11:** `1 vulnerabilities found / Severity: 1 low` — `AUD-M05-O5`, disclosed and unwaived, below the `high` threshold, with no dependency or lockfile change.
- **Step 25:** `pnpm test:docs` green, so the additive `OPERATIONS.md` sections break no documented claim.

**Named behavioural tests (`C4`, `C5`, `C8`, `C9`).** `vitest run` with the verbose reporter names all twelve: `T1` (closed-vocabulary mapping, 200/503 mapping, exactly-two-key body), the refusal-mapping case (`origin-invalid` when the declarations are readable but the stated origin is refused), `T2` (version-2 entry Site proved at `uno-starter.example` / `/en-001`), `T3` (declaration-less root -> `declarations-unavailable`), `T9` (version-1 single-Site public Home, and not-ready when it cannot be proved), `T4` (route status, body, exact headers, no internals, no request parameter), `T5` (tracing key, `vercel.json` entry, gate consumer with `AUTHORED_SOURCE`, both `/api` exclusions, no `RAILWAY_` in `src/**`, analytics confined and gated), `T6`/`T7`/`T8` (hosted stays a platform fact and selects no origin; forwarded trust off by default including under `UNO_HOSTED=1`; both loopback seams refused on a hosted instance).

## Acceptance criteria

- `C1` entry and drift — **met.** All refs verified at entry and after publication; only `wo/main-next` advanced, `69ca3bcf` -> `5f867db`.
- `C2` authority before any build — **met.** The reconciled `D2` (`ec033b2`) names the exact ten-path inventory, base and candidate ref, and was read before any build.
- `C3` candidate shape — **met.** One single-parent commit above `69ca3bcf`; `git diff --stat` names exactly the ten paths.
- `C4` host-independent endpoint, no internals — **met** (`T4`; `GET()` takes no request parameter).
- `C5` real proof, positive and negative, in both forms — **met** (`T1`, `T2`, `T3`, `T9`, refusal-mapping case).
- `C6` wiring and the blocking function-input gate — **met** (step 21 on both hosts; `T5` structural parts).
- `C7` proxy/ingress — **met** (`T5` asserts both `/api` exclusions; `OPERATIONS.md` states the `healthcheck.railway.app` restriction).
- `C8` hosted/origin/trust reconciliation, no semantic change — **met** (`T6`, `T7`, `T8`).
- `C9` no provider coupling, no simulation, transmitting OFF — **met** (`T5`, `T8`).
- `C10` health retained — **met.** `src/app/api/uno-health/route.ts` is not in the diff and its function-input consumer still passes.
- `C11` operator documentation — **met** (additive only; step 25 green).
- `C12` two-host matrix — **met.** 28/28 Windows and 28/28 Linux on the exact candidate content.
- `C13` submission — **this report**, with the exact diff, per-path disposition, both hosts' results and every check not run.
- `C14`–`C16` (integration authority, integration, hosted green) — **not applicable and withheld**; they follow independent acceptance.
- `C17` neutral untouched — **met**; `template/neutral` stays `35049453…`.
- `C18` observations carried, no waiver — **met**; `AUD-M05-O5` re-observed and disclosed, `AUD-M05-O4` not owned here.
- `C19` containment — **met.** No workflow, dependency, lockfile, deployment, release, provider, branch or worktree act; no `.seaop`/plan/project/architecture write on product refs.

## Deviations, incidents and not-run checks

- **One environment incident, corrected, no product change.** The first Linux attempt ran the matrix on the copy held under `/mnt/c` (the 9p mount). Every step passed except **step 15 `Module extensibility`, which failed with an HTTP client `timeout`** inside `scripts/verify-u04-module-extension.mjs` after 292 s; the same step had passed in 79.5 s natively on Windows. That is a mount-performance artefact, not a product failure: a real Ubuntu host is ext4. Rather than widen a product timeout (which would be an unauthorised change), the tree was re-materialised on the **WSL-native filesystem**, its ten authoritative paths were re-verified byte-for-byte against the candidate blobs (`OK` on all ten), and the **entire 28-step matrix was re-run from step 1 there** — 28/28 exit 0, step 15 in 55 s. The `/mnt/c` results are recorded as an environment artefact only and are **not** offered as the Linux evidence.
- **No deviation from authority.** Every byte written is inside the ten authorised paths; no gate was skipped, weakened or worked around; nothing outside the scope was touched.
- **Not run, deliberately.** No CI dispatch, no re-run, no hosted `verify-u01` trigger, no deployment, no provider access — none is authorised at this step (`C16` belongs to the integrated result under a separate authority). The live advisory feed **was** re-run (steps 10–11) and is disclosed above.
- **One extra local check, for naming only.** The two new test files were run once with the verbose reporter to name `T1`–`T9` individually (12 tests, exit 0). That run used bare path arguments, so vitest's own `--exclude "**/.temp/**"` was not applied and it also matched the run's scratch copies; the authoritative counts are step 18's (86 files / 2048 tests), which carries the exclude.
- **Hygiene.** No credentials, no secret value and no private path appear in this record beyond the workspace alias.

## Workspace, documentation parity and hygiene

- **One persistent checkout**, `UNO-PERSISTENT`, serial actors; no sibling clone, no worktree, no branch created or deleted. Product refs: `main` `69ca3bcf` (unchanged), `wo/main-next` `5f867db` (this candidate), `template/neutral` `35049453` (unchanged).
- **Scratch.** One in-project directory, `.temp/uno-host01a-r3/` — the driver scripts, per-step logs for both hosts, the materialised Linux trees and the base archive. It was removed after publication and verified absent; `.temp/` again holds only the inherited `.temp/C19-r27/`, which is not this run's and was left exactly as found.
- **Run-owned external scratch, recorded and removed.** The Linux host needed a native-filesystem tree (the reason is in the incident above). This run created **`/home/sean/uno-host01a-r3`** inside WSL Ubuntu-26.04, used only for the definitive Linux matrix, and **removed it at exit** (verified absent). It held no secret: a copy of the candidate source, its own `node_modules`, `.next` and downloaded test browser. The Linux `pnpm` content store under `~/.local/share/pnpm` and the Chromium download are ordinary tool caches reused by any local run, not project artefacts.
- **Parity.** Governance `.docs` publishes on `seaop/communication` only; product and governance trees were never mixed. The previous report at `ec033b2:.docs/execution-report.md` remains reachable in history, so replacing the live slot consumed no evidence.
- **G08 class unchanged:** public / no active deployment — no CI trigger, dispatch, re-run, paid runner, provider access, release or deployment. **No spend.** No Railway, Vercel or hosting access was used; the authenticated Railway CLI/MCP were not invoked, and subscription payment and deployment authority remain reserved to the Owner.

## Remaining work and next handoff

**Handoff — EX -> REV, independent acceptance of `UNO-HOST-01A` r2 attempt 1 (`D3` integration authority available in that decision).**

- **From / to role / action / access mode:** EX -> REV; independent acceptance (and, where `D3` conditions hold, per-target integration authority); **local-review + GitHub** only — no hosting, Vercel or Railway access, no deployment, no CI dispatch.
- **Repo URL / stream / assignment ID + revision:** `https://github.com/provelopment/provelopment-foundation-uno`; stream **S08**; order `UNO-HOST-01A` **r2** as reconciled; **attempt 1 of 3**.
- **Communication ref / code refs and SHAs:** `seaop/communication` at the SHA returned in the post-publication Owner return (carrying this report and S08 `record_revision` 7). **Candidate:** `wo/main-next` = `5f867db6db8190c9beaa4bd01d9e9ecbdc897039`, tree `6b1f0adbdd5a4d77eb818b66fd805e9521648688`, one single parent `69ca3bcf81726205721a7812faf6f47af0407323`. **Target:** `main`, expected tip `69ca3bcf…`, normal fast-forward only under a **separate** written integration authority naming the candidate, tip, inventory and checks. `origin/template/neutral` = `350494532f0c7a90f886085ca794426b2e173666`, unchanged, not a target.
- **Combined decision / gates granted or withheld:** this submission carries **no** gate of its own — EX cannot accept, integrate or close. Acceptance, `D3`, integration, closure, `D4`, AUD, release, tag, deployment, hosting activation, provider/DNS/credential acts, neutral propagation, dependency/lockfile change, workflow change, branch deletion, worktree creation and spend are **withheld** pending the REV decision.
- **Workspace alias, report slot, subject order, state path/revision, attempt:** `UNO-PERSISTENT` (exact root only in the private Owner dispatch); report slot `.docs/execution-report.md`; subject order `.docs/assignments/UNO-HOST-01A.md` r2; state `.docs/state/streams/S08.yaml` `record_revision` 7; attempt 1.
- **Read:** `AGENTS.md`; `.seaop/roles/rev.md`; `.seaop/procedures/rev.md`; `.seaop/skills/git-github/SKILL.md`; `.seaop/skills/model-allocation/SKILL.md`; the order; REV's reconciled `D2` at `ec033b2`; this report; `.docs/execution-plan.md`; `.docs/plan.md`.
- **Model capability / provider route / cloud authority / phase / draft:** a qualified family distinct from the EX `deepseek-v4.1-flash`, as the Owner selects; local review only; G08 public / no active deployment.
- **Required output / routing / authority:** accept the exact candidate or direct rework with the failing criterion and the required outcome; where `D3` applies, name the exact candidate SHA, expected target tip `69ca3bcf`, the ten-path inventory and the checks in the same decision. Reuse pinned evidence only for unchanged objects: the ten paths are **changed**, so the two-host matrix must be judged on the evidence above and re-run only if a path changes again.

## Owner copy-paste dispatch

```
ROLE: REV | ACTION: accept UNO-HOST-01A r2 attempt 1 and grant D3 integration authority where its conditions hold | STREAM: S08
REPO: https://github.com/provelopment/provelopment-foundation-uno | MODE: local-review | LOCAL: <UNO-PERSISTENT root from the private Owner dispatch>
COMM: seaop/communication@<publication SHA from the post-publication readback> | CODE: candidate wo/main-next 5f867db6db8190c9beaa4bd01d9e9ecbdc897039 (tree 6b1f0ad); base/expected target main 69ca3bcf81726205721a7812faf6f47af0407323; neutral 350494532f0c7a90f886085ca794426b2e173666
READ: AGENTS.md; .seaop/roles/rev.md; .seaop/procedures/rev.md
SKILLS: .seaop/skills/git-github/SKILL.md; .seaop/skills/model-allocation/SKILL.md; .seaop/skills/review-assurance/SKILL.md
MODEL RECOMMENDATION: glm-5.4:cloud
ASSIGNMENT: .docs/assignments/UNO-HOST-01A.md (r2, as reconciled) | HANDOFF: <publication SHA>:.docs/execution-report.md | REPORT: .docs/execution-report.md
Check live tip and subject authority per AGENTS.md before acting. Retrieve pinned inputs (locally for every local Actor); validate authority; execute; publish required local-Git report and authorised next handoff; verify remote availability. Apply project G08 CI/CD class; no unauthorised paid processing or deployment.
```

## Owner progress report

The step is done and green on both hosts: EX resumed the preserved checkpoint, added the single authorised registration line, and published candidate `5f867db` — ten paths, one single parent above `69ca3bcf`, `+634/−2`. **The blocker is gone in the only way that weakens nothing:** step 13 `Architecture boundaries` now reports **24 pass, 0 fail on Windows and on Linux** — the same gate, the same 24 tests, with the declared kernel finally equal to the walked kernel. **Verification, on the exact candidate content, the full 28 declared steps in declared order, every one exit 0 on both hosts:** Windows 11 Pro (Node v26.13.1, pnpm 11.6.0) and WSL Ubuntu-26.04 (Node v26.13.0, pnpm 11.6.0) — unit suite **86 files / 2048 tests**, function-input contract **7 consumers / 0 failed** including `the readiness route: carries all 4 inputs it reads`, production build, bundle privacy, contact integrity and lifecycle, provider contracts, and the 408 s / 265 s production HTTP demonstration. Dependent audits re-ran on the live feed: the production graph is clean and the full graph reports **1 low** (`AUD-M05-O5`), disclosed and unwaived. **One incident, handled honestly:** the first Linux attempt ran over the `/mnt/c` 9p mount and step 15 hit an HTTP timeout after 292 s — an artefact of that filesystem, not of the product. Rather than widen a product timeout, which would have been an unauthorised change, I re-verified the ten paths byte-for-byte on a native ext4 tree and re-ran the **whole** matrix there from step 1: 28/28, step 15 in 55 s. The `/mnt/c` numbers are recorded as an artefact and are not offered as the Linux evidence. **State:** `main` `69ca3bcf` and `template/neutral` `35049453` are untouched; only `wo/main-next` advanced to the candidate; no workflow, dependency, lockfile, deployment, release, provider or neutral change; no CI dispatch, no Railway/Vercel/hosting access, no spend, and the reserved payment and deployment authority was not touched. **Remains:** REV accepts (with `D3` available in that decision), EX integrates `main` by normal fast-forward under that authority, REV confirms and closes under `D4`, then `UNO-HOST-01B`. **Cleanup:** in-project scratch removed and verified absent (only the inherited `.temp/C19-r27/` remains); the run-owned WSL-native tree `/home/sean/uno-host01a-r3` removed and verified absent.
