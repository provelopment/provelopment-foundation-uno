# MCA execution report — governance baseline reconciliation and direction for the first M-05 product integration (r1) / project, S07 closed

## Run identity

- **Role / mode / scope:** MCA / direct-docs with an authorised local reporting workspace (`UNO-PERSISTENT`; exact root private in the Owner dispatch). Authorised writes, all documentation on `seaop/communication` by local Git: this report, `.docs/project.md`, `.docs/plan.md`. No product, source, test, script, workflow, dependency, build, packaging or deployment path; no merge, fast-forward, force-push, tag, release, deployment, pull request, schedule, CI dispatch or re-run; no paid runner or paid service.
- **Authority:** explicit Owner dispatch (`ROLE: MCA`; `ACTION: Governance baseline reconciliation and M-05 integration direction`; `STREAM: Project — S07 closed`; `MODE: direct-docs`; `COMM: seaop/communication` at `7ccc3ccf7af0023a98ff1dd43b21c1c0d81d0bab`; `BASE: main` at `e7d195bcf4352e5c787ec5557edaaa9651fed411`; `PRODUCT: 453383e046b54b494b03007d8fd7ad03930b97a1`; `MODEL RECOMMENDATION: deepseek-v4.1-flash`; `ASSIGNMENT`/`REPORT: .docs/execution-report.md`). Consuming input: the REV closure report and its embedded MCA handoff at `7ccc3cc…` (independently confirmed closure at `15dd067bcba675c35053939ea1045299b39c1fd0`).
- **Risk class / route:** this run is documentation-only — no gate, workflow, security control, contract, data, deployment or release effect — so no project route applies to it. **The step it directs is Standard**: it promotes only already-accepted product and artefact paths and changes no architecture, public contract, data or migration, security posture, credential, workflow trigger/permission/gate, framework, schema, release or deployment, preserving every gate.
- **Gates granted:** (1) reconciliation of `.docs/project.md` and `.docs/plan.md` with the closed governance baseline; (2) confirmation in substance of the mechanical closure repairs in execution-plan revision 16; (3) direction to EP to author the first M-05 integration order at the recorded class and route; (4) routing of the outstanding non-blocking observations.
- **Withheld:** any integration authority (no candidate exists), any EX implementation authority, release, deployment, tagging, branch creation or deletion, neutral propagation, final project closure, every reserved Owner decision, and any technical write.
- **Independence:** this run did not implement, integrate, accept or confirm any governance step; it reconciles the closure that REV independently confirmed at `15dd067…` and directs a future step.
- **Stream / state:** project; S07 closed at `record_revision` 24 and retired; no stream record is live, none is created here, and EP allocates the next stream id.
- **Model route (recorded before the first write):** `deepseek-v4.1-flash` as the Owner's recommendation and the model-allocation default for routine MCA planning; single pass. The actual serving provider and tag are not client-observable and are recorded as supplied; no fallback, provider switch or unapproved spend.
- **Environment / G08 class:** Windows; PowerShell 7.7.1; Node v26.13.1 used only for read-only in-memory hashing and inventory checks (no project code, gate or build executed). **Public / no active deployment.** The publication is documentation-only on `seaop/communication`: `push.branches` is `[main, work/uno-assurance]`, so a push to this branch starts no run, and the changed paths sit inside the workflow's `paths-ignore` surface in any case. Zero tags and no open pull request were verified; no deployment, schedule or paid service is affected.
- **Pins verified at entry (observed):** local `HEAD` = `origin/seaop/communication` = `7ccc3ccf…` (one parent `f107a0b`), working tree clean; remote URL equals the dispatch repository; `main` = `origin/main` = `wo/main-next` = `origin/wo/main-next` = `e7d195bcf4352e5c787ec5557edaaa9651fed411`, tree `e155dbf59e94f57d7727b0eec6d425affe61da0f`, parent `efd17cd4…`; held lineage `wo/008b-demo-header-verification` `baa2a351d49865ebcfa6b6b1e2c9649048b10273` holding product `453383e046b54b494b03007d8fd7ad03930b97a1` (parent `8821414…`, tree `48673a81…`, committed 2026-12-19); `template/neutral` `bc09fd08…`, `work/uno-assurance` `2d926f6a…`, `docs/mca-ia` `f59e3a6b…`, `temp/audit-authorities-481bc5e` `37fa0dfb…`; eight remote heads, zero tags, no open pull request; `.temp/` empty.
- **Framework integrity at entry (observed):** `.seaop/manifest.json` version `0.10`; exact inventory 32/32 — listed = present = 32, no missing, no extra, case-sensitively unique; SHA-256 **32/32 on raw Git bytes and 32/32 on disk bytes** at `7ccc3cc…`. The framework is untouched by this run.
- **Read at entry:** `AGENTS.md`; `.seaop/roles/mca.md`; `.seaop/procedures/mca.md`; `.seaop/skills/{git-github,model-allocation,project-planning,review-assurance}/SKILL.md`; `.seaop/templates/{handoff,report,execution-report}.md`; `.seaop/manifest.json`; `.docs/project.md`; `.docs/plan.md`; `.docs/execution-plan.md` (revision 16); `.docs/execution-report.md` (the REV closure report and its embedded MCA handoff); `.docs/architecture.md` (retained ADR-002 decisions, product contract and hosting context); and the technical objects named in the evidence table.

## Decisions

**D1 — The governance baseline is reconciled in the project definition and master plan.**

- **(a) `.docs/project.md`.** The stale baseline sentence carrying observation `K2` is replaced with confirmed facts: `main` `e7d195b…` (tree `e155dbf…`) is the `2d926f6a…` technical baseline plus the documentation-only governance pointer `0f615e32…`, the nine-path `UNO-GOV-01`+`UNO-GOV-02` integration `efd17cd…` and the one-line `UNO-GOV-03` per-host timeout correction, each integrated by normal fast-forward, with run `51036698465` green on both hosts and independently confirmed at `15dd067…`; `UNO-GOV-01`–`UNO-GOV-03` are closed with their consumed records retired; S07 is closed at `record_revision` 24 and retired with no live stream; and the accepted product `453383e0…` stays held on `baa2a351…`, is not a descendant of `main`, has met its two-host-green hold condition, and now rests only on a separate integration authority. The inherited-state heads are reconciled (`main` has advanced; `work/uno-assurance` unchanged), observation `K5` is recorded as information only (`live-evidence.yml` exists only on the read-only `docs/mca-ia` ref; `main` carries exactly two workflows), and the deferred-compatibility paragraph now states that the migration validator/packaging incompatibilities were delivered by `UNO-GOV-01` and are proven green on `main`, leaving only the historical `.docs` tree on `main`, the neutral template's pre-SEAOP pointers (→ `UNO-M05-04`) and the disclosed `minimatch` advisory (→ `UNO-M05-04`).
- **(b) `.docs/plan.md`.** The header names the closed technical and governance baseline; the `NEXT` row states the remaining outcome and carries the MCA direction and route; the completed `UNO-GOV-01`–`UNO-GOV-03` narrative is replaced by the minimal dependency evidence the remaining chain still needs (G11); the `K3` burn-down and `N3` precision work are routed to EP's revision 17.
- **(c) Execution-plan revision 16** is confirmed in substance — retired rows, baseline, heads, dependency chain, hold, next actionable step and the SHA pins for retired records are correct — and remains EP's artefact; this run does not edit it.

**D2 — Direction for the first M-05 product integration: class Standard.**

- **Classification and reason.** The step promotes only already-accepted product and artefact paths of `453383e0…` that implement already-architected M-05 behaviour. It changes no architecture, public contract, data or migration, security posture, credential, workflow trigger/permission/gate, framework or schema, and performs no release, deployment, destructive Git or neutral propagation; every existing gate is preserved and re-run. Uncertainty or a semantic conflict upgrades the class immediately and returns the step.
- **Route.** EP authors the executable order → independent REV readiness **and** EX authority in one decision (**D2**) → EX builds and submits the candidate → independent REV acceptance **and** written integration authority in one decision (**D3**, naming the exact candidate SHA, expected target tip, exact path inventory and checks) → EX integrates by normal fast-forward → independent REV confirmation and closure (**D4**). MCA is engaged on escalation only: a design-level conflict, a changed class, a gate or CI-timing change, or any reserved decision. No gate is skipped or weakened, and nothing is integrated without the written exact-candidate authority.
- **Candidate construction (binding facts, re-derived in this run).** From `main` `e7d195b…` (re-verified at execution) on `wo/main-next`, one single-parent candidate commit whose tree is `main`'s tree plus exactly the **37** non-`.docs` paths of `453383e0…` relative to `2d926f6a…`. `AGENTS.md`, `README.md` and every `.docs/**` path of the lineage are excluded, as is every governance path already integrated.
- **Byte identity and the two shared files.** The **35** product paths that `main` does not touch must be byte-identical to `453383e0…`. Only `scripts/package-release.mjs` and `scripts/verify-u06-distribution.mjs` are shared with `main`'s governance integration, and both hunk sets must be preserved: `main`'s `.seaop` entry in `EXCLUDE_SEGMENTS` and its `.seaop` distribution assertion, together with the product's artwork-attribution block, `contentMediaLines`, the provenance assertions and the preference-form action predicate. The changes sit in distinct, adjacent regions, so a clean non-overlapping merge is expected; any **semantic** conflict stops EX and returns for fresh review, and a behaviour-changing resolution returns to MCA.
- **Gates.** The full local gate set on the exact candidate (the gates the workflow declares, including the bootstrap governance, architecture boundaries, resolved-dependency boundaries, the security-exception guard and both blocking audits), then the push-triggered `verify-u01` two-host green on the exact integrated `main` SHA, including `Run production HTTP (English demonstration)` on Windows, followed by independent REV confirmation. No `continue-on-error`, `if:`, `|| true` or equivalent marker may be introduced.
- **Stop conditions.** `main` drift; any path outside the inventory; any `.docs`/`AGENTS.md`/`README.md` lineage content; a semantic conflict; a failing gate; or the `ubuntu-24.04` job exceeding its unchanged 10-minute budget (it used 8 min 08 s in run `51036698465` — `K4`). A budget change needs its own authority and is never a side effect of this integration.
- **Preserved hold.** No product path reaches `main` until the D3 decision names the exact candidate SHA, the expected target tip at that moment, the exact path inventory and the checks. This run grants no integration authority and integrates nothing.
- **Out of scope.** Neutral propagation (`UNO-M05-04` / `UNO-HOST-01B`, High-impact), hosting and Railway, release, sealing, tagging, branch creation or deletion, dependency repair (`O5`), and any workflow change.

## Observation routing

| Observation | Disposition |
| --- | --- |
| `K2` stale `.docs/project.md` baseline sentence | **Closed by this run** (D1(a)). |
| `K3` completed-step narrative and cumulative notes in the execution plan | Routed to **EP**, execution-plan revision 17 in the next planning pass. |
| `N3` §6.3 line and range precision | Routed to **EP**, revision 17 (same pass). |
| `K4` Ubuntu uses 8 min 08 s of its 10-minute budget | Routed to **EP** as an explicit stop condition in the integration order; no workflow change is authorised, and any budget change remains a separate decision. |
| `K5` third workflow on `docs/mca-ia` only | Recorded as information in `.docs/project.md`; no action. |
| `N1`, `N2` read-only evidence instructions | Consumed with the closed `UNO-GOV-03`; nothing live remains. |
| `O1`–`O4` rail/select geometry and two editorial notes | Stay with **`UNO-M05-04`** and Owner visual judgment, unchanged. |
| `O5` `GHSA-3924-r96c-gp9w` (development-only `minimatch`) | Stays with **`UNO-M05-04`** tooling upkeep, never waived; its advisory feed is time-varying, so it must be **re-checked** when that step runs. |
| `O6` stale `docs/provenance/source-inventory.md` Vite pin | Stays with **`UNO-M05-04`** documentation upkeep. |

## The directed path inventory (re-derived: `git diff --name-status 2d926f6a 453383e0 -- . ':!.docs'`)

24 modified, 13 added; exactly the list below and nothing else.

```text
M OPERATIONS.md
A deployment/efs/content/uno-project-home.en-001.json
M deployment/efs/manifest.json
M deployment/i18n/en-001.json
M deployment/i18n/en-au.json
M deployment/i18n/en-ca.json
M deployment/i18n/en-gb.json
M deployment/i18n/en-us.json
M deployment/site.config.json
M deployment/uno.config.json
M docs/provenance/web1-demo-migration.md
A public/brand/icon-about.svg
A public/brand/icon-contact.svg
A public/brand/icon-faq.svg
A public/brand/icon-home.svg
A public/brand/icon-portfolio.svg
A public/brand/icon-process.svg
A public/brand/icon-services.svg
A public/brand/sidebar-close.svg
A public/brand/sidebar-open.svg
M scripts/package-release.mjs
M scripts/verify-u06-distribution.mjs
M src/app/(site)/[...segments]/site-shell.tsx
M src/app/globals.css
A src/app/uno-context/[[...target]]/route.ts
A src/application/plan-uno-context-choices.ts
M src/application/plan-uno-site-navigation.ts
M src/components/uno-site-shell.tsx
M src/config/uno-serving.ts
M src/core/efs/uno-navigation-icon.ts
M src/core/efs/uno-presentation-shell.ts
M src/core/efs/uno-presentation.ts
M src/core/i18n/uno-dictionary.ts
A tests/unit/uno-context-choices.test.ts
M tests/unit/uno-dictionary.test.ts
M tests/unit/uno-serving-qualified-authority.test.ts
M tests/unit/uno-site-navigation.test.ts
```

## Changed paths and exact revisions

- **Publication 1 and Publication 2** on `seaop/communication` (parent `7ccc3ccf7af0023a98ff1dd43b21c1c0d81d0bab`): `.docs/execution-report.md` (this report, replacing the consumed REV closure report, which stays reachable at `7ccc3cc…` by the same path), `.docs/project.md`, `.docs/plan.md`; Publication 2 is a documentation-only correction that records the post-publication read-back in the evidence table and the second push. Neither publication changes a decision, gate, scope or direction. Both SHAs are read back after their pushes and reported in the Owner return; neither is predicted here.
- **Not changed:** every product, source, test, script, workflow, dependency, build and deployment path; `AGENTS.md`; `.seaop/**`; `.docs/architecture.md`; `.docs/execution-plan.md` (EP-owned); `main` and every technical ref; the held product `453383e0…`.

## Acceptance criteria and verification evidence

| Check | Result | Evidence (observed by this run unless marked reused) |
| --- | --- | --- |
| Dispatch validity | Met | Role, action, stream, repository URL, mode, communication and base refs, the three SHAs and both paths are present and consistent with the live repository; the consumed handoff names this MCA successor. |
| Live tips and authority | Met | Local `HEAD` = `origin/seaop/communication` = `7ccc3cc…` (one parent `f107a0b`), clean; `main` = `origin/main` = `wo/main-next` = `origin/wo/main-next` = `e7d195b…`; eight remote heads; zero tags; no open pull request. |
| Framework integrity | Met | Manifest `0.10`; listed = present = 32, no missing/extra/duplicate; SHA-256 32/32 on raw Git bytes and 32/32 on disk bytes at `7ccc3cc…`; unchanged by this run. |
| Product lineage facts | Met | `453383e0…` is a commit with parent `8821414…` and tree `48673a81…`; merge-base with `main` is `2d926f6a…`; it is an ancestor of `baa2a351…` and is not an ancestor of `main`. |
| Directed path inventory | Met | `git diff --name-status 2d926f6a 453383e0 -- . ':!.docs'` returns exactly 37 paths (24 `M`, 13 `A`), listed above. |
| Overlap analysis | Met | `main`'s own delta from `2d926f6a…` is 11 paths (+70/−98); the overlap with the 37 is exactly `scripts/package-release.mjs` and `scripts/verify-u06-distribution.mjs`, so the other 35 product paths must apply byte-identically. |
| Shared-file hunk analysis | Met | `main` changes the `EXCLUDE_SEGMENTS` line (adds `.seaop`) and the `.seaop` distribution assertion; the product adds a distinct artwork-attribution block, `contentMediaLines`, provenance assertions and the preference-form predicate; the regions are adjacent but disjoint, and the semantic-conflict stop condition is recorded. |
| Workflow trigger analysis | Met | `main` carries exactly two workflows; `verify-u01` pushes only on `[main, work/uno-assurance]` with a nine-entry `paths-ignore` covering `.docs/**`, `.seaop/**`, `AGENTS.md`, `README.md`, `deployment/efs/**`, `deployment/content/**`, `deployment/i18n/**`, `deployment/*.config.json`, `public/**`; `docs/**` and workflow files are never ignored and mixed pushes run, so the product integration push will trigger the two-host run while this documentation push cannot. |
| Governance closure facts | Reused, not re-run | Pin `15dd067bcba675c35053939ea1045299b39c1fd0:.docs/execution-report.md` (run `51036698465`: both hosts `success`, 31/31 declared steps each, zero cancelled jobs, one attempt; `C1`–`C10` confirmed). The objects are unchanged (`main` `e7d195b…`, the same run ID). No job-level hosted call was made by this run; the only hosted call was a read-only Actions run-list read after Publication 1, which still shows `51036698465` as the latest run and `success` on `main` `e7d195b…`, and which also shows no run for this branch's pushes. |
| State record | Met | S07 is retired; no `.docs/state` path exists; this run creates no stream record, and EP allocates the next id. |
| No side effects | Met | Documentation-only push; no CI run, spend, deployment, tag, release or pull request; `.temp/` 0 entries at entry and at exit; no system-temp path used. |
| Report and state separation | Met | All writes of this run are documentation on `seaop/communication`; `main` is untouched and carries no SEAOP record. |
| M-05 product hold | Preserved | No integration authority is granted; the product, its lineage ref and every gate are unchanged. |

## Deviations, blockers and not-run checks

- **No blocker, no drift, no rework.** The dispatch, the pinned publication, the subject records and the live tips matched at entry; no conflicting authority or unsafe side effect was found.
- **Not run (disclosed):** no product build, lint, typecheck, unit, integration, security or packaging gate and no `pnpm` command or dependency operation; no CI dispatch, re-run or cancel; no pull request, tag, release, deployment or hosting change; no paid service.
- **Reused, not re-run (with pin):** the hosted two-host run facts of `15dd067…`, for the unchanged objects named in the table above.
- **Supplied, not observed:** the Owner dispatch and its model route; the hosted run facts as recorded in `15dd067…`.

## Workspace, documentation parity and hygiene

- **Scratch:** none. All inspection and verification ran in memory (Git blobs and disk files hashed by one read-only Node one-liner; Git and CLI reads only). No run-owned directory was created, `.temp/` held 0 entries at entry and holds 0 entries at exit, and no system-temp path was used.
- **Local state:** the persistent checkout stays on `seaop/communication` with no branch switch and no worktree; after the push it is clean and equal to `origin/seaop/communication`. Local `main` and `wo/main-next` equal their remote refs at `e7d195b…`. Ignored artefacts (`node_modules/`, `.next/`, `next-env.d.ts`, `tsconfig.tsbuildinfo`) are untouched. The inherited local `template/neutral` lag and the prunable worktree registration are left as found (G06).
- **Parity:** five live project records (`.docs/architecture.md`, `.docs/execution-plan.md`, `.docs/execution-report.md`, `.docs/plan.md`, `.docs/project.md`), no live state record, framework untouched. The exit checks (working tree, remote equality, exact local and remote file set, framework hashes, `.temp/`) are performed after the push and attested in the Owner return that follows them.

## Remaining work and next handoff

- **State:** S07 closed at `record_revision` 24 and retired; no live stream; `main` `e7d195b…` two-host green and independently confirmed; the M-05 product hold is intact and nothing was integrated.
- **Next planned step:** the first M-05 product integration, class Standard, under the route in D2. EP authors the executable order and the next stream.
- **Evidence paths:** this report at its publication (the live slot); REV closure report `7ccc3ccf7af0023a98ff1dd43b21c1c0d81d0bab:.docs/execution-report.md` (and `15dd067bcba675c35053939ea1045299b39c1fd0:.docs/execution-report.md`); execution plan revision 16 at `f107a0b`; the product `453383e046b54b494b03007d8fd7ad03930b97a1` on `wo/008b-demo-header-verification` `baa2a351…`.
- **Handoff (embedded; one successor).**

```text
ROLE: EP | ACTION: Author the executable order for the first M-05 product integration (accepted product 453383e0 onto main e7d195b, class Standard) as revision 17 of the execution plan, allocate the next unused stream (do not reuse S07), submit it for independent REV readiness under D2 and burn down K3 and N3 | STREAM: project (S07 closed and retired)
REPO: https://github.com/provelopment/provelopment-foundation-uno | MODE: direct-docs | LOCAL: UNO-PERSISTENT (exact root in the private Owner dispatch; one persistent checkout on seaop/communication)
COMM: seaop/communication at the publication of this report (SHA read back in the Owner return; not predicted here) | CODE: main e7d195bcf4352e5c787ec5557edaaa9651fed411 (tree e155dbf59e94f57d7727b0eec6d425affe61da0f); held product 453383e046b54b494b03007d8fd7ad03930b97a1 on wo/008b-demo-header-verification baa2a351d49865ebcfa6b6b1e2c9649048b10273; delta base 2d926f6acc1b41458f6a964f4bd8dcc7dd8c6aa1
READ: AGENTS.md; .seaop/roles/ep.md; .seaop/procedures/ep.md
SKILLS: .seaop/skills/git-github/SKILL.md; .seaop/skills/model-allocation/SKILL.md; .seaop/skills/project-planning/SKILL.md
MODEL RECOMMENDATION: deepseek-v4.1-flash
ASSIGNMENT: this report's embedded MCA direction (pin it in the order) | SUBJECT: .docs/execution-plan.md revision 17 and the new .docs/assignments/<NEW-ID>.md order | REPORT: .docs/execution-report.md (EP's own local run report replaces this slot; pin this report's publication first)
Check the live tip and the subject authority before acting. Materialise the direction in MCA D2 of this report as a complete executable order: objective; class Standard with its reason; the 37-path inventory re-derived by `git diff --name-status 2d926f6a 453383e0 -- . ':!.docs'` and listed verbatim; the single-parent candidate built on wo/main-next above main e7d195b (re-verified at execution); byte identity for the 35 non-shared paths; both hunk sets preserved in scripts/package-release.mjs and scripts/verify-u06-distribution.mjs; the full gate set at the candidate; the two-host green on the exact integrated main SHA; observable criteria; evidence requirements; stop conditions including semantic conflict, main drift, any path outside the inventory, and the Ubuntu 10-minute budget (K4); and the exclusions (no .docs/AGENTS.md/README.md lineage content, no neutral propagation, no workflow change, no dependency repair). Author no EX authority: readiness and EX authority are the independent REV D2 decision. Add the new step and stream to the execution plan, burn down the completed-step narrative (K3) and the §6.3 precision note (N3), and keep O1-O6 with UNO-M05-04 (O5 re-checked when that step runs). No release, deployment, tagging, branch creation or deletion, integration, or CI dispatch/re-run.
```

## Owner progress report

- **What I did:** I reconciled the project definition and the master plan with the closed governance baseline and fixed the stale baseline sentence the reviewer flagged. I then set the direction for the first M-05 product integration: I re-derived the exact 37-path product delta, the two files that overlap the governance integration, the workflow trigger behaviour and the live hold conditions, classified the step as **Standard** with a written reason, fixed the route (EP order → REV readiness + EX authority → EX → REV acceptance + integration authority → EX fast-forward → REV confirmation and closure), and sent EP the order to author it. I left the product hold in force and integrated nothing.
- **Evidence:** `main` is `e7d195b…`, unchanged by this run, with its two-host green of run `51036698465` independently confirmed by the reviewer at `15dd067…`. The held product is `453383e0…` on `baa2a351…`, not a descendant of `main`; its delta is 37 paths, of which only `scripts/package-release.mjs` and `scripts/verify-u06-distribution.mjs` overlap work already on `main`. The framework is unchanged at 32/32 hashes on both raw Git and disk bytes.
- **What remains:** EP authors the integration order and the next execution-plan revision; independent REV readiness and EX authority follow; the product is integrated only after a written exact-candidate integration authority, and the post-integration two-host green then needs independent confirmation. Two documentation clean-ups (`K3`, `N3`), one CI-budget note (`K4`) and the `K5` information note are routed to their owners; observations `O1`–`O6` stay with `UNO-M05-04`.
- **Effects:** this run makes two documentation-only pushes to `seaop/communication` — this report with `.docs/project.md` and `.docs/plan.md`, then one correction to this report's own evidence statement about the post-publication read-back — with no CI run, no spend, no deployment, no tag, no release and no change to `main` or any held branch.


