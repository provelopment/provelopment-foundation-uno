# Execution report

<!-- SEAOP v0.10 execution report — EP run. This slot replaces the consumed EX attempt-1 report, which remains durably reachable at `f5cf1e2d0826087d37767b757a0d5a9f959d4e91:.docs/execution-report.md` and is pinned by the r4 order and the S09 record. -->

## Run identity

- **Actor role / assignment type:** **EP** — planning, assignment and execution-plan authorship only. No source, test, executable script, build/workflow/deployment config or implementation write; no acceptance, integration, closure, AUD, release, deployment, hosting activation or spend authority.
- **Subject order & plan:** [`.docs/assignments/UNO-HOST-01B.md`](assignments/UNO-HOST-01B.md) **r4** (authored and published by this run) and [`.docs/execution-plan.md`](execution-plan.md) **revision 31**.
- **Basis of this run:** EX attempt 1 for `r3` blocked before candidate commit under binding Stop Condition 4 at `seaop/communication` `f5cf1e2d0826087d37767b757a0d5a9f959d4e91` (`S09` `record_revision` 8, `status: blocked`), routed explicitly to EP for bounded reconciliation of Scope item 7, `C6`, `C8` and Stop Condition 4.
- **Stream / state transition / attempt:** `S09`; `record_revision` 8 -> **9**; `revision: 3` -> **4**; `gate: implementation` -> **`readiness`**; `status: blocked` -> **`submitted-for-readiness`**; `actor: EP` -> **`REV`**; **`attempt: 1`** (no EX attempt was consumed — none exists to consume; implementation attempts remain 1 of 3).
- **Risk class / route / delegation:** **High-impact** (neutral propagation plus security-posture-adjacent contract reconciliation), full non-delegable route, **`delegation: null`** — no `D1`, `D2`, `D3` or `D4`; no AUD gate in `UNO-HOST-01B`; no release authority.
- **Access mode / workspace / environment:** `MODE: local-only`; `UNO-PERSISTENT`, the single persistent checkout (no sibling clone or worktree created); Windows 11 Pro, Node `v26.13.1`, pnpm `11.6.0`, Next.js `16.4.6`. Zero external Vercel access, zero Railway activation/provisioning/deployment, zero CI dispatch, zero spend.
- **Pinned refs validated live at entry and re-checked before publication (`git ls-remote --heads origin`):**
  - `refs/heads/seaop/communication` = `f5cf1e2d0826087d37767b757a0d5a9f959d4e91` (parent of this publication).
  - `refs/heads/main` = `refs/heads/wo/main-next` = `5f867db6db8190c9beaa4bd01d9e9ecbdc897039`.
  - `refs/heads/template/neutral` = `refs/heads/wo/009-neutral-reconciliation` = `350494532f0c7a90f886085ca794426b2e173666`.
  - Zero remote tags. `git branch -a -vv` shows the stale local `template/neutral@106d54ef…` (tree `451d21e7…`) untouched and never used or cited as the neutral base.
- **Framework manifest re-verified on the pinned SHA:** SEAOP **v0.10**, **32/32** raw Git blob SHA-256 digests matched, **0** missing, **0** extra, **0** mismatched (digests computed from `git cat-file blob` bytes, not from text-normalised output).
- **Preserved local checkpoints (untouched by this run):** `stash@{0}` = `ebbd718c2d6ae50d999f826e095a4f57daccb929` (EX's exact seven-path r3 checkpoint — five modified blobs in the stash commit plus the two added files in its untracked parent `6bfdd5e9…`); `stash@{1}` = `492cf367…`; `stash@{2}` = `fb2d723e…`.

## Outcome and work performed

**Outcome: `UNO-HOST-01B` r4 and `.docs/execution-plan.md` revision 31 authored and published; routed directly to independent REV readiness. Option R1 adopted. No product ref moved.**

### 1. Diagnosis of the blocker (accepted, not re-litigated)

`r3` Scope item 7 required a *direct*, default-distrust instance (`pnpm start -H 0.0.0.0`, `UNO_HOSTED=1`, `UNO_TRUST_FORWARDED_HEADERS` unset) to answer `POST /api/contact` with `409 contact:site-disabled` and `POST /api/analytics` with `503` for a request naming `Host: uno-starter.example` + `Origin: http://uno-starter.example`. That combination is not satisfiable without changing behaviour:

- on `next start -H 0.0.0.0` the framework builds the request URL from the bind address, so `request.url` is `http://0.0.0.0:<PORT>/api/...`;
- `NextServer` mirrors `Host` into `x-forwarded-host`;
- both unchanged handlers ignore `x-forwarded-host` while trust is `untrusted` and resolve the *bind* authority, which no publication declares;
- only trusting forwarded headers on that instance, or editing the routers/`uno-request-integrity.ts`, would yield `409` — each a posture/scope regression the order itself forbids (`C15`, Stop Condition 2, ADR-005 item 4, `C3_TRUST`).

I read the referenced framework lines directly rather than relying on EX's quotation: `node_modules/next/dist/server/next-server.js:1298-1301` (`attachRequestMeta` → `initUrl` uses `this.fetchHostname` and `this.port`) and `node_modules/next/dist/server/base-server.js:601` (`req.headers['x-forwarded-host'] ??= req.headers['host'] ?? this.hostname`).

### 2. Independent empirical verification performed by EP before publishing

Not reused from EX: I ran the real production server myself. The `.next` output present in the checkout is the checkpoint build (`.next/BUILD_ID` written 27 Dec 12:34, after EX's `pnpm build` and before the 12:43 stash), so no product file had to be applied, edited or rebuilt. Two sequential instances on distinct ephemeral non-default ports, `pnpm start -H 0.0.0.0`, `UNO_HOSTED=1`, `VERCEL` removed, probed with `curl.exe` against `http://127.0.0.1:<PORT>`, then killed with `taskkill /PID <pid> /T /F`; scratch confined to `.temp/ep-r4/` and removed before return.

| Posture | Request | Observed |
| --- | --- | --- |
| trust **unset** (port `62161`) | `POST /api/contact`, `Host: uno-starter.example`, `Origin: http://uno-starter.example`, `{"page":"/en-001","formRef":"home-enquiry"}` | **`403`** `{"status":"unauthorized","reason":"contact:origin-refused"}` |
| trust **unset** (port `62161`) | `POST /api/contact`, same body, **no `Origin`** | **`403`** `{"status":"unauthorized","reason":"contact:publication-unproven"}` |
| trust **unset** (port `62161`) | `POST /api/analytics`, same-origin `Origin`, `{"event":"page-view","path":"/en-001"}` | **`403`**, empty body |
| trust **unset** (port `62161`) | `POST /api/analytics`, **no `Origin`** | **`503`**, empty body |
| **`UNO_TRUST_FORWARDED_HEADERS=1`** (port `62162`) | `POST /api/contact`, same-origin `Origin` | **`409`** `{"status":"off","reason":"contact:site-disabled"}` |
| **`UNO_TRUST_FORWARDED_HEADERS=1`** (port `62162`) | `POST /api/contact`, **no `Origin`** | **`409`** `{"status":"off","reason":"contact:site-disabled"}` |
| **`UNO_TRUST_FORWARDED_HEADERS=1`** (port `62162`) | `POST /api/contact`, **foreign** `Origin: http://attacker.example` | **`403`** `{"status":"unauthorized","reason":"contact:origin-refused"}` |
| **`UNO_TRUST_FORWARDED_HEADERS=1`** (port `62162`) | `POST /api/analytics`, same-origin `Origin` | **`503`**, empty body |

Both instances reported `- Network: http://0.0.0.0:<PORT>` and `✓ Ready in ~130 ms`; both ports were released after teardown. Conclusion: EX's blocker is real and reproducible; the `409`/`503` pair is a **trusted-ingress** answer and the default posture's answer is a fail-closed `403`. Proving the OFF contract therefore requires **two** postures, not a weaker default.

### 3. Reconciliation adopted — Option R1

Chosen because it preserves the exact inventories, every security property and every count while making the assertions true:

1. **Scope item 7** keeps lifecycle 1 as the default-distrust posture but asserts the real matrix (`403 contact:origin-refused` with a same-origin `Origin`; `403 contact:publication-unproven` without one; `403`/`503` for analytics), forbids asserting `409` or any `2xx` there, and adds a **dedicated Lifecycle 2** (`UNO_TRUST_FORWARDED_HEADERS=1`, distinct injected `PORT`) proving `409 contact:site-disabled` (with and without `Origin`), analytics `503`, a foreign `Origin` still refused `403`, zero transmission and zero writes, with a mandatory header comment that the posture is a probe valid only behind proven ingress overwrite. The restart lifecycles become **3** and **4**, otherwise unchanged and still distrusting.
2. **`C6` is split:** `C6a` = readiness/probe isolation/brand/confinement **plus the default-distrust fail-closed matrix**; `C6b` = the single controlled trusted-ingress OFF contract.
3. **`C8`** now requires both postures to be stated truthfully in `docs/operations/hosting.md` and explicitly forbids implying `409` on an untrusted direct instance.
4. **Stop Condition 4** is posture-scoped: a binding `403` contract on any untrusted instance; binding `409`/`503` plus foreign-origin `403` on the one trusted lifecycle; and an explicit stop for trusting any other instance, relaxing the untrusted assertions, editing `src/app/api/{contact,analytics}/route.ts` or `src/core/contact/uno-request-integrity.ts`, or disabling `C3_TRUST`.
5. **New empirical-basis item `2a`** records the mechanics (framework lines, handler lines, `submit-uno-contact-enquiry.ts:153-164`) so REV and EX need not rediscover them.
6. **Decision register** records Option R1 and rejects the alternatives: trusting the default instance; reading `Host` when untrusted; enabling framework host-header trust (for example `experimental.trustHostHeader`); deleting the untrusted proof.
7. **Predecessors and reusable evidence** pin EX's blocked report and the checkpoint as the resume path, and state precisely which observed results may be reused and which must be re-run.

### 4. Deliberately unchanged

The **exact 7-path `main`** and **14-path neutral** inventories; `C1`–`C5`, `C7`, `C9`–`C18`; `P1` 366/366; Form A 60/60; payload/manifest/archive counts `396/397/399` and `223/224/226`; the single authorised `src/**` path (`src/adapters/i18n/uno-dictionary-reader.ts`); Stop Conditions 1, 2, 3, 5 and 6; the neutral template invariants; `C3_TRUST`; and the full non-delegable High-impact route with `delegation: null`.

## Changed paths and exact revisions

- **Product refs: NONE moved.** `main` = `origin/main` = `wo/main-next` = `origin/wo/main-next` = `5f867db6db8190c9beaa4bd01d9e9ecbdc897039`; `origin/template/neutral` = `origin/wo/009-neutral-reconciliation` = `350494532f0c7a90f886085ca794426b2e173666`. No candidate, tag, branch, stash or worktree created, deleted or advanced; zero CI triggered.
- **Communication ref (`seaop/communication`), parent `f5cf1e2d0826087d37767b757a0d5a9f959d4e91` — exactly four governance files:**

| Path | Status | Purpose |
| --- | --- | --- |
| `.docs/assignments/UNO-HOST-01B.md` | M | r3 → **r4**: header/revision/authority (`record_revision` 6), empirical basis item `2a`, Scope item 7 (default-distrust matrix + new Lifecycle 2 + renumbered 3/4), `C6a`/`C6b`, `C8` truthfulness, posture-scoped Stop Condition 4, Option R1 decision register, predecessors, reusable evidence, required output paths |
| `.docs/execution-plan.md` | M | revision 30 → **31**: revision paragraph, §1 authority line, §3 row, §4 chain, §6 references, §7 B, §8 consumed reviews / next actionable / refs, §9 retirement |
| `.docs/state/streams/S09.yaml` | M | `record_revision` 8 → **9**, `revision` 3 → **4**, `gate: readiness`, `status: submitted-for-readiness`, `actor: REV`, new predecessor entry, new `next_action` |
| `.docs/execution-report.md` | M | this EP r4 run report (replaces the consumed EX report, still reachable at `f5cf1e2…`) |

- **Preserved checkpoint verified intact at the end of the run:** `stash@{0}` = `ebbd718c2d6ae50d999f826e095a4f57daccb929` with parent `5f867db6…` and untracked parent `6bfdd5e9…`.

## Acceptance criteria and verification evidence

EP's run is a planning publication; the `C1`–`C18` candidate checks are EX's obligations under the r4 order. What this run verified itself:

| Check | Status | Raw evidence |
| --- | --- | --- |
| Live authority and exact pins | **PASS** | `git ls-remote --heads origin` returned the four pinned SHAs above; zero tags; local `main`, `wo/main-next`, `origin/template/neutral`, `origin/wo/009-neutral-reconciliation` unchanged; stale local `template/neutral@106d54ef…` untouched and uncited |
| SEAOP v0.10 framework manifest on the pinned SHA | **PASS** | `32/32` raw Git blob SHA-256 digests matched, `0` missing, `0` extra, `0` mismatched (byte-accurate `git cat-file blob` + `crypto` SHA-256) |
| Default-distrust contract reproduced | **PASS** | Independent probes on port `62161`: `403 origin-refused` (with `Origin`), `403 publication-unproven` (without `Origin`), analytics `403`/`503`; never `2xx`, never `409` |
| Controlled trusted-ingress OFF contract reproduced | **PASS** | Independent probe on port `62162`: `409 {"status":"off","reason":"contact:site-disabled"}` with and without `Origin`, analytics `503` empty, foreign `Origin` still `403 origin-refused` |
| Framework mechanism re-read, not quoted | **PASS** | `next-server.js:1298-1301`, `base-server.js:601` inspected directly in the installed Next `16.4.6` |
| Probed build is the checkpoint build, not a re-build | **PASS** | `.next/BUILD_ID` 27 Dec 12:34 (pre-stash); `(site)` and `_not-found` traces each carry **5** `deployment/i18n/` inputs; `api/brand` carries **0** `deployment/` inputs — independently corroborating EX's Option B tracing result without re-running `pnpm build` |
| Scope and security posture preserved | **PASS** | r4 diff touches only the reconciliation areas (Scope item 7, `C6`, `C8`, Stop Condition 4, empirical basis, decision register, predecessors, evidence, output paths); 7/14-path inventories, counts, single `src/**` path and `C3_TRUST` unchanged |
| Plan revision 31 consistent | **PASS** | 8 plan line-changes; no remaining current-step reference to `record_revision` 5, revision 30 or "r3 submitted"; historical r3 references retained only where accurate |
| S09 record valid for the schema | **PASS** | All 13 required keys present; `status` in the enum; `revision: 4`, `record_revision: 9`, `actor: REV`, `attempt: 1`, `delegation: null`, `risk_class: high-impact` (visual + structural validation; no YAML parser is installed locally) |
| Report + state + order + plan publication | **PENDING AT WRITE TIME** | Committed and pushed by this publication; remote readback SHA and path verification are reported in the post-publication Owner return, not pre-attested here |
| Local hygiene | **PASS** | `.temp/ep-r4/` removed before return; both probe ports released; no system-temp residue; product tree restored to clean `main`; `stash@{0..2}` intact |

## Deviations, blockers and not-run checks

- **Deviation (disclosed):** publication required checking out `seaop/communication` in the single persistent checkout (no worktree permitted under G06). That lineage carries an older product tree, so product files in the working directory were temporarily replaced; only `.docs/**` paths were staged and committed, and the checkout was restored to `main` afterwards with a clean `git status` and unmoved product refs. No product file was edited, built from, or committed.
- **Disclosed method:** the empirical probe reused EX's checkpoint build (`.next`) instead of rebuilding, because the checkpoint's product files were stashed and the build demonstrably contains the Option B tracing. This is a verification shortcut with a stated provenance, not a gate waiver — EX must run `pnpm build` and the full matrix fresh in `C5`/`C12`.
- **Not run (correctly out of EP scope):** all `C1`–`C18` candidate-phase implementation, build, packaging, two-host and hosted-CI checks; `pnpm audit` (time-varying, `C14`); any WSL Ubuntu matrix; integration, closure, AUD and release. No build, test, lint or packaging gate was executed by EP, and none is claimed.
- **Blockers:** none. EX's Stop Condition 4 is resolved by reconciliation rather than waived; if REV finds the two-posture proof insufficient, the correct route is MCA design authority for a router/integrity change (Option R2), not a further order revision under EP authority.

## Workspace, documentation parity and hygiene

- **Local checkout (`UNO-PERSISTENT`):** one checkout, no clone, no worktree, no branch or stash deleted. `main`/`wo/main-next` remain at `5f867db6db8190c9beaa4bd01d9e9ecbdc897039`; `origin/template/neutral` and `origin/wo/009-neutral-reconciliation` remain at `350494532f0c7a90f886085ca794426b2e173666`; the stale local `template/neutral@106d54ef…` is left exactly as found.
- **Preserved pre-existing items (G06):** `.temp/C19-r27/`, the prunable `00.foundation-uno-neutral` worktree registration, and all three stashes (`stash@{0}` = `ebbd718c…` checkpoint, `stash@{1}` = `492cf367…`, `stash@{2}` = `fb2d723e…`) untouched.
- **Scratch and hygiene (G05):** all probe scratch lived in `.temp/ep-r4/` with `TEMP`/`TMP` redirected there; server logs, the encoding probe and the directory itself are removed before return; zero system-temp paths created; both probe ports verified released.
- **Communication/technical separation:** governance content was written only on `seaop/communication`; the technical tree was not modified, built from, or committed to; product refs never moved.
- **G08:** `public / no active deployment`; zero Vercel access, zero Railway activation/provisioning/deployment, zero DNS/credential acts, zero tag/release, zero CI dispatch, zero spend.

## Remaining work and next handoff

- **From / to role / action / access mode:** `EP` -> **`REV`** | independent **readiness review only** of `UNO-HOST-01B` **r4** and `.docs/execution-plan.md` **revision 31** | `MODE: local-only` (`UNO-PERSISTENT`; report slot `.docs/execution-report.md`).
- **Repo / stream / order:** `https://github.com/provelopment/provelopment-foundation-uno` | `S09` (`record_revision` 9, `revision: 4`, `gate: readiness`, `status: submitted-for-readiness`, `attempt: 1`) | `.docs/assignments/UNO-HOST-01B.md` (r4).
- **Communication ref:** `seaop/communication` at the publication SHA supplied in the post-publication Owner return (parent `f5cf1e2d0826087d37767b757a0d5a9f959d4e91`).
- **Product refs (unmoved):** `main` = `origin/main` = `wo/main-next` = `5f867db6db8190c9beaa4bd01d9e9ecbdc897039` (tree `6b1f0adbdd5a4d77eb818b66fd805e9521648688`); `origin/template/neutral` = `origin/wo/009-neutral-reconciliation` = `350494532f0c7a90f886085ca794426b2e173666` (tree `4fe1c8975d5caade24b24f25458521462dc0683d`); preserved seven-path checkpoint `ebbd718c2d6ae50d999f826e095a4f57daccb929`.
- **What REV must judge:** that `C6a` (default-distrust fail-closed matrix) and `C6b` (single trusted-ingress `409`/`503` with foreign-origin `403`) are both **satisfiable on `5f867db6…` and `35049453…`** without any additional `src/**` edit; that Stop Condition 4 now forbids exactly the regressions it must; that `C8` truthfulness is testable within the existing doc assertions; that inventories, counts, `P1`/Form A and `C3_TRUST` are untouched; and that the checkpoint-based resume path is legitimate.
- **Gates granted or withheld:** REV grants or withholds readiness only. EX authority, acceptance, integration authority, closure, AUD, release, deployment, hosting activation and spend remain withheld and require the separate authorities named in the order (`delegation: null`; no `D2`).
- **Read:** `AGENTS.md`; `.seaop/roles/ep.md`; `.seaop/procedures/ep.md`; `.seaop/skills/{git-github,model-allocation,project-planning}/SKILL.md`; `.seaop/schemas/stream.schema.json`; `.seaop/templates/execution-report.md`; `.docs/plan.md`; `.docs/execution-plan.md`; `.docs/assignments/UNO-HOST-01B.md` (r3); `.docs/state/streams/S09.yaml`; EX's blocked report at `f5cf1e2…`; `src/app/api/{contact,analytics}/route.ts`; `src/core/contact/uno-request-integrity.ts`; `src/application/submit-uno-contact-enquiry.ts`; `src/core/contact/uno-contact-authorization.ts`; `scripts/verify-u05-request-integrity.mjs` (L441–465); `node_modules/next/dist/server/{next-server,base-server}.js`; the checkpoint's `tests/deployment/uno-portable-delivery.test.mjs` and `docs/operations/hosting.md`.
- **Model capability / provider route:** REV uses a different qualified family from EX (for example `glm-5.4:cloud`), per the order.

## Owner progress report

EP reconciled the `UNO-HOST-01B` Stop Condition 4 blocker instead of overriding it. I independently reproduced both runtime postures on the real production server before publishing anything: under the default posture (`UNO_TRUST_FORWARDED_HEADERS` unset, `pnpm start -H 0.0.0.0`) the contact endpoint answers `403 contact:origin-refused` with a same-origin `Origin` and `403 contact:publication-unproven` without one, and analytics answers `403`/`503` — never `409`; under a single controlled trusted-ingress posture (`UNO_TRUST_FORWARDED_HEADERS=1`) the frozen OFF contract holds exactly (`409 contact:site-disabled`, analytics `503`) and a foreign `Origin` is still refused `403`. I read the two Next.js 16.4.6 framework lines myself rather than trusting the report, and confirmed the probed build really is EX's checkpoint build (all five dictionaries traced into `(site)` and `_not-found`; `api/brand` carries zero `deployment/` inputs).

**Published:** `UNO-HOST-01B` r4 (Scope item 7 posture-split OFF contract with a new trusted-ingress lifecycle, `C6a`/`C6b`, `C8` truthfulness, posture-scoped Stop Condition 4, Option R1 decision register), `.docs/execution-plan.md` revision 31, this report and `S09` `record_revision` 9 — routed **directly to independent REV readiness**.

**Unchanged and preserved:** the exact 7-path `main` / 14-path neutral inventories, `P1` 366/366, Form A 60/60, package counts `396/397/399` and `223/224/226`, the single authorised `src/**` path, `C3_TRUST`, and the seven-path checkpoint `ebbd718c…`. **Not touched:** product refs, source, tests, workflow, deployment config, external hosting, CI and spend — all zero.

**What remains:** REV readiness, then MCA/Owner EX authority, then EX resumes from the checkpoint to run the full two-host matrix and deterministic package proof. No acceptance, integration, release, deployment or hosting authority exists; overall completion is unchanged at roughly 98% with the same remaining tail (`UNO-HOST-01B` EX acceptance → `UNO-HOST-01C`–`E` → `UNO-BASE-01` → `UNO-VIS-01` → `UNO-SEAL-01`).
