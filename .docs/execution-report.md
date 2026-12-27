# Execution report — UNO-HOST-01B r4 attempt 1 (EX)

## Run identity

- **Actor role / assignment type:** **EX** — subject order implementation (not a review assignment).
- **Subject order and plan:** [`.docs/assignments/UNO-HOST-01B.md`](assignments/UNO-HOST-01B.md) **r4** and [`.docs/execution-plan.md`](execution-plan.md) **revision 31**.
- **Stream / state transition / attempt:** `S09`, `record_revision` `11` -> `12`, `revision: 4`, `gate: acceptance`, `status: submitted-for-review`, `actor: REV`, **attempt 1** of 3.
- **Risk class / route / delegation:** **High-impact**, full non-delegable route, **`delegation: null`**. No `D1`-`D4` invoked and no gate combined; acceptance, integration authority, closure, AUD, release and deployment remain withheld.
- **Authority acted upon:** MCA decision at `seaop/communication` `3cdb318cdf0d49e27c5b62baf9a0afa7e9e5f844` (`.docs/execution-report.md`, `S09` `record_revision: 11`, `status: authorised`, `actor: EX`), above REV's readiness acceptance at `c08dd20faa83f375c935fb509b833d5716a5285c`.
- **Owner binding direction applied:** forward-only. No regression to a previous stage or accepted milestone; every discrepancy met was non-critical and was resolved inside this authorised activity. No Owner discussion was required because no critical defect was found, nothing was weakened and no accepted milestone was reopened.
- **Workspace / mode / environment:** persistent local checkout `UNO-PERSISTENT`, `MODE: local-only`. Windows 11 Pro (Node `v26.13.1`, pnpm `11.6.0`, Next `16.4.6`) plus a native ext4 Linux tree under WSL Ubuntu `26.04.1` LTS (Node `v26.13.0`, pnpm `11.6.0`, Next `16.4.6`). Zero external Vercel access, zero Railway activation, zero deployment, zero DNS/credential acts, zero tag, zero branch or stash deletion, zero worktree creation, zero manual CI dispatch and zero spend.

## Outcome

**Implementation complete on both candidates; submitted for independent REV acceptance (`gate: acceptance`).**

The preserved r3 checkpoint was resumed exactly as authorised — `git stash apply ebbd718c2d6ae50d999f826e095a4f57daccb929`, never `pop`, never deleted (all three stashes remain) — and all **7/7** restored blobs verified byte-identical to the checkpoint (`git hash-object` versus `ebbd718c:<path>` for the five tracked paths, `ebbd718c^3:<path>` for the two added files). The four files proved green in attempt 1 (`next.config.ts`, `src/adapters/i18n/uno-dictionary-reader.ts`, `scripts/verify-u07-function-inputs.mjs`, `OPERATIONS.md`) were kept intact; only the **three already-authorised files** named by MCA were corrected for `r4`.

### The three bounded corrections (`r4` Option R1)

1. **`tests/deployment/uno-portable-delivery.test.mjs` — four sequential lifecycles** (`O7`). Lifecycle 1 is the operator default with forwarded-header trust **unset** and asserts the fail-closed matrix (`403 contact:origin-refused` with a same-origin `Origin`, `403 contact:publication-unproven` without one, analytics `403`/`503`), **never** `2xx` or `409`. Lifecycle 2 is the single **controlled trusted-ingress probe** (`UNO_TRUST_FORWARDED_HEADERS=1`, distinct injected `PORT`) asserting `409 contact:site-disabled` with and without `Origin`, analytics `503`, and a foreign `Origin` still `403 contact:origin-refused`, behind a mandatory header comment stating the probe-only/proven-ingress precondition. Lifecycles 3 and 4 are the canonical-origin override and the fail-closed invalid-origin refusal, both with trust unset. `startPortableServer` additionally **refuses to inherit** trust from the ambient environment, so setting it on any other lifecycle fails closed rather than answering `409` (`Stop Condition 4.3`).
2. **`docs/operations/hosting.md` — both postures stated truthfully** (`C8`, `O8.2`). The §1 table row and §6 verification step that asserted `409` unconditionally were reconciled, and a new §2 subsection *The frozen OFF posture, and which posture answers what* gives the two-row posture matrix, the exact refusal vocabulary, the **body-read distinction** (a request carrying `Origin` is refused before any body is read; a request without one is read within the bounded limit and then refused as unproven / answered by the disabled collector), and the operator consequence that a `403` means OFF exactly as designed. The variable inventory row for `UNO_TRUST_FORWARDED_HEADERS` now states that it changes which OFF answer a POST receives, never whether the integration is OFF.
3. **`tests/deployment/r2-operator-docs.test.mjs` — blocking coverage** (`C9`). All existing tests are preserved verbatim; one focused test was added that requires each posture's exact answer, both posture labels, the body-read distinction, the operator warnings, and the absolute rule that **no** line in the runbook may mention `409` without naming the proven-ingress condition.

### Observations carried from REV

- **`O6` (editorial prose citations in the order and the execution plan):** EP-owned documents; the authoritative `S09.yaml` and Git ancestry remain correct, and the correction belongs to EP's next authorised edit of those files. Recorded here, not edited by EX (an EX write to the assignment or plan is outside this order's authorised paths).
- **`O7`:** implemented as four lifecycles as directed. **`O8.1`:** checkpoint applied, stash retained. **`O8.2`:** both untrusted contact cases documented and asserted exactly. **`O8.3`:** the `C6a` heading wording is an order-text matter, left to EP.

## Candidate refs and exact revisions

| Lineage | Ref | Commit | Tree | Tracked | Parent |
| --- | --- | --- | --- | --- | --- |
| main | `wo/main-next` | `c2b6d0c1cc8f247d3dca9b43422742a6a40941e1` | `650ecf2324bbfee47e83c8fb1f84d6334eabe411` | 611 | `5f867db6db8190c9beaa4bd01d9e9ecbdc897039` |
| neutral | `wo/009-neutral-reconciliation` | `6698e3bf1d30ade9af0f17f9d45b3e1f1cd3218b` | `3f73a92121952df9d389e808cb8f0ab30435e950` | 438 | `350494532f0c7a90f886085ca794426b2e173666` |

Both are single-parent commits above their exact bases and are published on `origin`. `main` remains `5f867db6…` and `origin/template/neutral` remains `35049453…` — **zero product refs advanced beyond the two candidate refs**, because no integration authority exists.

- **main candidate touches exactly 7 paths (2 A, 5 M):** `M OPERATIONS.md`, `A docs/operations/hosting.md`, `M next.config.ts`, `M scripts/verify-u07-function-inputs.mjs`, `M src/adapters/i18n/uno-dictionary-reader.ts`, `M tests/deployment/r2-operator-docs.test.mjs`, `A tests/deployment/uno-portable-delivery.test.mjs`.
- **neutral candidate touches exactly 14 paths (6 A, 8 M):** the 7 above plus `A src/app/api/uno-ready/route.ts`, `M src/config/uno-serving.ts`, `A src/core/deploy/uno-readiness.ts`, `M tests/architecture/u01-boundaries.test.mjs`, `A tests/unit/uno-host-posture.test.ts`, `A tests/unit/uno-readiness.test.ts`, `M vercel.json` — every blob byte-identical to `wo/main-next`.

## Acceptance criteria — observed evidence

| Criterion | Verdict | Observed raw evidence |
| --- | --- | --- |
| `C1` live authority and base pins | **PASS** | `git ls-remote origin`: `main` = `wo/main-next` base = `5f867db6…`, `template/neutral` = `wo/009-neutral-reconciliation` base = `35049453…`, `seaop/communication` = `3cdb318…`, zero tags; `gh pr list --state open` = `[]`. SEAOP v0.10 manifest recomputed from raw Git bytes at `3cdb318`: `listed=32 inventory=32 mismatch=[] missing=[] extra=[] unique=true`. Stale local `refs/heads/template/neutral@106d54ef…` (tree `451d21e7…`) never used or cited. |
| `C2` exact minimal path inventories | **PASS** | main candidate diff = exact 7 paths (2 A, 5 M), **611** tracked; neutral candidate diff = exact 14 paths (6 A, 8 M), **438** tracked. Zero paths outside Scope on either. |
| `C3` Option B tracing proven by emitted traces | **PASS** | `verify-u07-function-inputs` **23 passed / 0 failed** on both lineages: all 19 declared consumers carry their own `requires`, all **21** emitted traces classified exactly once (19 consumers + 2 non-consumers), `PASS trace containment: 0 forbidden paths across 21 emitted traces`. `UNO_DEPLOYMENT_INPUTS` gained exactly `./deployment/i18n/**/*.json` and `./deployment/actions.config.json`; the only new key is `'/_not-found'`; `'/api/uno-ready'` preserved verbatim; no `'/'`, no bracket/wildcard key, no wholesale `deployment/**`. |
| `C4` gate complete and sensitive | **PASS** | `--self-test` passed on both hosts and both lineages (refuses every omitted input, an unclassified synthetic trace and injected forbidden paths, with clean `.temp/` teardown). |
| `C5` clean `0.0.0.0` sequence with injected `PORT` | **PASS** | `pnpm install --frozen-lockfile --ignore-scripts` and `pnpm build` green on all four host/lineage combinations; every server instance launched as `pnpm start -H 0.0.0.0` on an ephemeral non-default injected `PORT` with zero `VERCEL*`/`RAILWAY_*` vars; probes on `http://127.0.0.1:<PORT>`; full process-tree teardown and port release after each lifecycle. |
| `C6a` default-distrust fail-closed matrix | **PASS** | Lifecycle 1 on Windows and Linux, both candidates: contact `403 {"status":"unauthorized","reason":"contact:origin-refused"}` with `Origin`, `403 {"status":"unauthorized","reason":"contact:publication-unproven"}` without; analytics `403` (with `Origin`) / `503` (without), empty bodies. No `2xx`, no `409`, zero transmission. |
| `C6b` controlled trusted-ingress OFF contract | **PASS** | Lifecycle 2 (`UNO_TRUST_FORWARDED_HEADERS=1`, distinct `PORT`) on Windows and Linux, both candidates: contact `409 {"status":"off","reason":"contact:site-disabled"}` with **and** without `Origin`; analytics `503` quiet; foreign `Origin: http://attacker.example` still `403 contact:origin-refused`; zero local writes. |
| `C7` restart without local writes, origin override, fail-closed refusal | **PASS** | Four sequential lifecycles on distinct ports; zero files added, removed or modified across `deployment/`, `public/` and `.next/` after **each** lifecycle (path + SHA-256 snapshot); override lifecycle serves canonical `https://portable-check.example/en-001` and refuses `uno-starter.example` and `uno.provelopment.com` with `404`; invalid origin answers `503 {"status":"not-ready","reason":"readiness:origin-invalid"}`; ports released. |
| `C8` truthful operator runbooks | **PASS** | Runbook states the distrust default (`403` fail-closed, precise body-read rule) beside the proven-ingress posture (`409`/`503`), with no line implying `409` without naming the condition; `OPERATIONS.md` keeps every heading and anchor and links `docs/operations/hosting.md`. |
| `C9` blocking doc coverage | **PASS** | `pnpm test:docs` = **7/7** on all four host/lineage combinations (4 original tests byte-preserved + 2 carried + 1 new posture test). |

| `C10` `P1` 366/366 and Form A 60/60 | **PASS** | `P1` set computed from the final main candidate = **366** paths; per-path blob comparison against the final neutral candidate: **0 unequal**. `.docs/**` diff between candidates: **empty** (60/60). Neutral adds nothing outside the union. |
| `C11` neutral template invariants | **PASS** | `git diff 35049453… 6698e3b… -- deployment/** public/**` = **empty** (12 `deployment/**` incl. `uno.deploy.json` = `https://uno-starter.example`, 2 `public/` marks); `.documents/**` and `.seaop/**` absent on neutral; zero Railway manifest/requirement. |
| `C12` two-host matrix on both candidates | **PASS** | Full 28-step matrix plus delivery, `--self-test` and `pnpm test:distribution` green on Windows 11 Pro **and** native ext4 Ubuntu 26.04, on both candidates — per-step results below. |
| `C13` deterministic cross-host package proof | **PASS** | Two clean `requireClean` packagings per host per lineage, repeatable, and **byte-identical Windows == Linux**: payload, `RELEASE.json` metadata, archive, 3-line `SHA256SUMS` — table below with counts `396/397/399` and `223/224/226`. |
| `C14` live advisory feed re-run | **PASS (disclosed)** | `pnpm audit --prod --audit-level high`: **No known vulnerabilities found** (both hosts, both lineages); guard reports `counts={"info":0,"low":0,"moderate":0,"high":0,"critical":0}` and `ACCEPTED (unwaived posture)`. Unfiltered `pnpm audit --audit-level high` exits `0` with **1 low, dev-only**: `minimatch` `GHSA-3924-r96c-gp9w` (`>=11.0.6 <=11.0.9`), reached only through `@typescript-eslint/*` tooling paths. Disclosed, not waived. `AUD-M05-O4` remains carried; `P4`/`P5` unchanged. |
| `C15` strict containment, zero external acts | **PASS** | Zero edits to any excluded path (`package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `scripts/package-release.mjs`, `scripts/install-release.mjs`, `scripts/verify-u06-distribution.mjs`, `tests/deployment/u06-deterministic-archive.test.mjs`, `.github/workflows/**`, `.vercelignore`, `AGENTS.md`, `README.md`, `deployment/**`, `public/**`, `.docs/**` on product refs); the only `src/**` change on `main` is the authorised reader; zero `'/'`/bracket/wildcard tracing keys; zero `Dockerfile`/`railway.*`/`RAILWAY_*` in `src/**`; zero Vercel access, Railway activation, deployment, DNS/credential act, tag, release, branch/stash deletion, worktree creation, manual CI dispatch or spend. |
| `C18` workspace hygiene and reporting | **PASS** | Run scratch inside `.temp/ex-host01b-r4/` removed before return; Linux clone and its scratch removed; zero system-temp residue; `.git/index` intact; all three stashes and the pre-existing `.temp/C19-r27/` preserved; this report and `S09.yaml` published to `seaop/communication` with remote readback. |

`C16` (integration) and `C17` (hosted CI on integrated `main`) are **not applicable to this attempt**: both require the separate MCA/Owner integration authority that this order withholds.

### Two-host matrices (every step freshly executed on both candidates)

**Windows 11 Pro — `main` `c2b6d0c`** (Node `v26.13.1`): install `0.5 s` / chromium `25.4 s`; node26 floor `0.3`; installation eligibility `3.5` (6 skipped); brand/copy `0.3`; u04 guard tests `0.3`; u04 guard `3.1` (counts all zero, ACCEPTED); audit prod `0.9` clean; audit `0.9` (1 low, disclosed); bootstrap `2.1`; architecture `0.7`; boundaries `0.6` (`181 files, 527 resolved edges, 0 violations`); extension `51.3` (`53 passed`); lint `7.4`; typecheck `1.8`; unit `25.9`; build `5.9`; bundle privacy `1.0`; u07 `0.3` (**23/23**); u07 self-test `0.5`; contact integrity `31.4` (`40 passed`); contact states `91.6` (`97 passed`); providers `25.1` (`113 passed`); operator docs `0.6` (`7 passed`); wiring `0.3`; lifecycle contract `0.3`; production HTTP `306.2` (`764 passed`); portable delivery `22.7` (**1/1**); distribution `2423.5` (`1477 passed, 0 failed, 1 skipped`, digest `0e6f56eb…`). **All exit `0`.**

**Windows 11 Pro — `neutral` `6698e3b`**: install `0.5` / chromium `1.2`; the fourteen fast steps all `0` (eligibility `9.5`, 2 skipped; extension `48.1`; lint `12.0`; typecheck `2.0`; unit `9.3`); build `6.7`; bundle privacy `1.1`; u07 `0.4` (**23/23**); self-test `0.6`; contact, states, providers, docs, wiring and lifecycle contract all `0`; production HTTP `1.8` (`162 passed`); portable delivery `10.3` (**1/1**); distribution `311.4` (`594 passed, 0 failed, 1 skipped`, digest `21ed07ad…`). **All exit `0`.**

**Ubuntu 26.04.1 LTS (native ext4) — `main` `c2b6d0c`** (Node `v26.13.0`): install `1.1 s` / chromium `42 s`; all fourteen fast steps `0` (eligibility `2.9`; extension `43`; lint `7`; typecheck `5`; unit `18`); build `4`; privacy `0`; u07 (**23/23**); self-test; contact `28` (`40 passed`); states `76` (`97 passed`); providers `24` (`113 passed`); docs; wiring; contract; production HTTP `232` (`764 passed`); portable delivery `19` (**1/1**); distribution `1445` (`1478 passed, 0 failed, 0 skipped`, digest `0e6f56eb…`). **All exit `0`.**

**Ubuntu 26.04.1 LTS (native ext4) — `neutral` `6698e3b`**: install `0.4` / chromium `1`; fourteen fast steps `0`; build `4`; privacy `0`; u07 (**23/23**); self-test; contact `20`; states `22`; providers `25`; docs; wiring; contract; production HTTP `2` (`162 passed`); portable delivery `8` (**1/1**); distribution `88` (`595 passed, 0 failed, 0 skipped`, digest `21ed07ad…`). **All exit `0`.**

`pnpm lint` (`eslint .`, which includes the new delivery suite) and `pnpm typecheck` (`tsc --noEmit`) are green on all four combinations; `tsconfig.json` does not typecheck `tests/**`, as `N5` records.

### Deterministic package proof (`C13`)

Each row is two clean `requireClean`, `identity: candidate` packagings, the second compared to the first (`repeatable: true` on payload, archive, `SHA256SUMS` and manifest).

| Lineage | Host | Payload | `MANIFEST` lines | Members | Payload digest | Metadata digest | Archive SHA-256 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| main `c2b6d0c` | Windows | 396 | 397 | 399 | `0e6f56eb3a1ee88408779f6d8e38a58c0d7c00290cdbb23d9ba217e6213618d5` | `b48bc136da26bd88c2960e7fbd4b08ce2d5c70b902d99ce3fbf7eaeffc6136b8` | `94c55f949f40a2a05ad4e7e6d16efbf0b72a75db5a99668178502cfe721039c8` |
| main `c2b6d0c` | Linux | 396 | 397 | 399 | `0e6f56eb3a1ee88408779f6d8e38a58c0d7c00290cdbb23d9ba217e6213618d5` | `b48bc136da26bd88c2960e7fbd4b08ce2d5c70b902d99ce3fbf7eaeffc6136b8` | `94c55f949f40a2a05ad4e7e6d16efbf0b72a75db5a99668178502cfe721039c8` |
| neutral `6698e3b` | Windows | 223 | 224 | 226 | `21ed07adede952d5f41decde2d44db5fbb176b44dacbef218d6d0404df8d3d9a` | `9f717a1e2f7bb6e85d0ab1e24993b03aa6250eccb7c98af128a953eeb8c579bd` | `93c712ecadb3c58e3bf714630bc289c0e7cc05a09624570324a95d1dadac4390` |
| neutral `6698e3b` | Linux | 223 | 224 | 226 | `21ed07adede952d5f41decde2d44db5fbb176b44dacbef218d6d0404df8d3d9a` | `9f717a1e2f7bb6e85d0ab1e24993b03aa6250eccb7c98af128a953eeb8c579bd` | `93c712ecadb3c58e3bf714630bc289c0e7cc05a09624570324a95d1dadac4390` |

Counts reconcile exactly with the order: *payload* is the committed shipped file set (396 main / 223 neutral); `MANIFEST.sha256` carries one line per payload file plus the generated `NOTICE.md` (397 / 224); the archive carries payload + `NOTICE.md` + `RELEASE.json` + `MANIFEST.sha256` (399 / 226). `docs/operations/hosting.md` is present in both payloads and `deployment/uno.deploy.json` absent from both. Windows and Linux produce **identical bytes** although the Windows checkout reports `workingTreeDivergence` 32 (line-ending checkout) against Linux 0: the payload is read from the commit, so no host can influence it. **This is source packaging proof only — not a hosting image digest and not a release.**

## Reused evidence and checks not re-run

- **Reused (unchanged objects, pinned):** `UNO-HOST-01A` closure `41265774…`, acceptance `77195e3e…`, hosted run `51953187415`; `UNO-M05-04` closure `53bacfd1…`, `C19` audit `eefde325…`, `D1` confirmation `ea42fbac…`; ADR-005 `4294cf4d…`. These cover the `D1` packager/installer implementation and the unchanged `UNO-HOST-01A` runtime sources **as design/implementation evidence only** — every candidate-phase gate (`C12`), every cross-host digest (`C13`) and the live advisory feed (`C14`) were re-executed fresh here.
- **Not run:** hosted `verify-u01` (`C17`) — it runs on `main` and is triggered only by integration; external Vercel access, Railway activation, deployment and release are outside authority. No manual CI dispatch, re-run or cancel was performed.

## Deviations, blockers and not-run checks

- **Resolved ordering discrepancy (non-critical, inside this activity):** `pnpm test:distribution` first exited `1` in `2.7 s` with `package-release: the payload may contain only tracked files; 1 are not committed: docs/operations/hosting.md`. The packager refuses an untracked payload by design; the candidate simply had to be committed before packaging. Nothing was edited or weakened: the candidate was committed to its own ref and the gate then passed. No regression, no Owner decision required.
- **Pre-existing remote branch `temp/audit-authorities-481bc5e`** (`37fa0dfb…`) exists on `origin` and is not one of the five pinned refs; it does not touch `main`, `wo/main-next`, `template/neutral`, `wo/009-neutral-reconciliation` or `seaop/communication`, so there is no drift under Stop Condition 1. Recorded, untouched.
- **Windows `verify-u06-distribution` reports one skip** (`U06_CONFINE a payload file that is a link is refused` — the Windows host refused to create the link the case needs); Linux executes it and reports `0 skipped`. The same refusal path is proved on Windows by the other confinement cases.
- **Blockers:** none. No Stop Condition was triggered.

## Workspace, parity and hygiene

- **Local checkout (`UNO-PERSISTENT`):** `seaop/communication` after publication, working tree clean; `main` still `5f867db6…`; `.git/index` intact; zero worktrees created.
- **Preserved untouched (G06):** all three stashes (`stash@{0}` `ebbd718c…` retained per `O8.1`, plus `492cf367…` and `fb2d723e…`), the stale local `refs/heads/template/neutral@106d54ef…`, the prunable worktree registration, and the pre-existing `.temp/C19-r27/` (2.0 GB, `UNO-M05-04` `C19` scratch — regenerable, but another run's evidence to retire, so reported as unresolved ownership rather than deleted).
- **Scratch (G05):** this run used only `.temp/ex-host01b-r4/` (matrix and packaging runners, advisory capture), `.temp/auth/` (authority extracts) and `.temp/uno-u03-browsers/` (the pinned headless Chromium fixture the pipeline installs); all removed before return. The Linux verification used a native ext4 clone at `~/uno-h01b` with `~/run-matrix.sh` and `~/uno-scratch`, all removed. Zero run-owned system-temp paths and zero residue.
- **Parity:** `P1` `366/366` equal blobs, Form A `.docs` `60/60`, neutral `deployment/**`/`public/**` byte-identical to `35049453…`. Communication materialisation stayed strictly separate from technical checkout content.

## Remaining work and next handoff

- **From / to role / action / access mode:** `EX` -> **`REV`** | independent **acceptance** review of `UNO-HOST-01B` r4 attempt 1 (acceptance only; `D3` unavailable) | `MODE: local-review` (product files strictly read-only; report published through local Git).
- **Repo URL / stream / assignment + revision:** `https://github.com/provelopment/provelopment-foundation-uno` | `S09` (`record_revision: 12`) | subject order `UNO-HOST-01B` **r4**, `.docs/execution-plan.md` **revision 31** | **attempt 1**.
- **Communication ref:** `seaop/communication` at the publication SHA supplied in the Owner return (parent `3cdb318cdf0d49e27c5b62baf9a0afa7e9e5f844`).
- **Candidates (acceptance objects):** `wo/main-next` = `c2b6d0c1cc8f247d3dca9b43422742a6a40941e1` (tree `650ecf2324bbfee47e83c8fb1f84d6334eabe411`, 611 tracked) and `wo/009-neutral-reconciliation` = `6698e3bf1d30ade9af0f17f9d45b3e1f1cd3218b` (tree `3f73a92121952df9d389e808cb8f0ab30435e950`, 438 tracked). Bases for post-integration checks: `main` = `5f867db6db8190c9beaa4bd01d9e9ecbdc897039`; `origin/template/neutral` = `350494532f0c7a90f886085ca794426b2e173666` (tree `4fe1c8975d5caade24b24f25458521462dc0683d`; stale local `106d54ef…` forbidden).
- **Gates granted by this run:** **none**. Implementation is complete and submitted; acceptance is REV's, and integration authority must come separately, per target, from MCA/Owner.
- **Gates still withheld:** acceptance, `D3`, integration authority, integration, closure, `D4`, AUD, release/sealing, deployment, external Vercel access, Railway activation/staging, DNS/credential acts, branch/stash deletion, manual CI dispatch and every reserved Owner decision.
- **Read:** `AGENTS.md`; `.seaop/roles/rev.md`; `.seaop/procedures/rev.md`; `.seaop/skills/git-github/SKILL.md`; `.seaop/skills/model-allocation/SKILL.md`; `.seaop/skills/verification/SKILL.md`; `.seaop/skills/review-assurance/SKILL.md`; `.seaop/schemas/stream.schema.json`.
- **Model route:** Owner-selected independent review model from a different qualified family than this EX run; local Windows/Linux and GitHub only, no silent provider fallback, no unapproved expenditure.

## Owner progress report

EX completed `UNO-HOST-01B` **r4 attempt 1** on both lineages and submitted it for independent acceptance. **What was done:** resumed the preserved r3 checkpoint with `git stash apply` (stash retained, 7/7 blobs verified byte-identical) and made exactly the three bounded `r4` corrections MCA authorised — the delivery suite now drives **four sequential lifecycles** (default-distrust fail-closed `403` matrix; one controlled trusted-ingress `409`/`503` probe with a mandatory probe-only header and a hard refusal to inherit trust; canonical-origin override; invalid-origin refusal), the public runbook states **both** trust postures truthfully with the body-read distinction and reconciles the two unconditional-`409` lines, and the operator-doc test now blocks any line that mentions `409` without naming the proven-ingress condition. The four files proved green in attempt 1 were kept intact. The neutral starter received the exact **14-path** union (6 added, 8 modified), every blob byte-identical to the main candidate.

**Evidence:** `C1`-`C15` and `C18` all pass — `32/32` SEAOP manifest digests, exact 7/14-path scopes (611 and 438 tracked), `P1` **366/366**, Form A `.docs` **60/60**, neutral `deployment/**`/`public/**` untouched, trace gate **23/23** with all **21** traces classified and **zero** forbidden paths on both lineages, `--self-test` green, and a **fresh full two-host matrix** (Windows 11 Pro Node `26.13.1`; native ext4 Ubuntu 26.04 Node `26.13.0`) on **both** candidates including `test:distribution` on both hosts. The deterministic package proof is byte-identical Windows↔Linux on both lineages: main `0e6f56eb…` payload / `b48bc136…` metadata / `94c55f94…` archive with `396/397/399`; neutral `21ed07ad…` / `9f717a1e…` / `93c712ec…` with `223/224/226`. Live advisory re-run: production graph clean and unwaived, with one **low, dev-only** `minimatch` advisory (`GHSA-3924-r96c-gp9w`) disclosed rather than waived.

**What remains:** independent REV acceptance, then a separate per-target MCA/Owner integration authority (`main`, then `template/neutral`), EX integration, REV confirmation, MCA/Owner closure and eventual release/deployment decisions.

**Effect:** two candidate refs published; `main` and `template/neutral` untouched; zero CI minutes consumed (pushing `wo/*` starts no run and no manual dispatch was used), zero deployment, zero external hosting access, zero spend. One non-critical ordering issue (packaging refuses an untracked payload) was resolved inside this activity by committing the candidate before packaging; nothing was weakened and no accepted milestone was reopened.





