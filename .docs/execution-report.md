# Execution report — EX UNO-HOST-01C r2 attempt 2, `C0` implementation and verification

## Run identity

- **Actor / role:** EX. **Assignment:** `UNO-HOST-01C` **r2** (High-impact, full non-delegable route, `delegation: null`; `D1`–`D4` unavailable and not invoked). **Stream:** `S10`, `record_revision` 5 at entry → 6 at publication. **Attempt:** 2 on this objective (r1 attempt 1 readiness withheld; no failed r2 submission before this run).
- **Authority:** `AGENTS.md`; `.seaop/roles/ex.md`; `.seaop/procedures/ex.md`; `.seaop/skills/git-github`; `.seaop/skills/verification`; `.seaop/skills/software-engineering`; `.seaop/skills/model-allocation`; order `.docs/assignments/UNO-HOST-01C.md` r2; `.docs/execution-plan.md` revision 33; **MCA Gate 2 EX candidate-authoring authority** at `44eee18c4ed58cd558c1e6541ee48303299116ce:.docs/execution-report.md` (S10 `record_revision` 5), which is **candidate authoring and verification only**.
- **Model route:** dispatch pin `deepseek-v4.1-flash` (qualified Ollama Cloud default), one pass. Actual serving model/tag is not observable from this workspace; no fallback was selected, no premium provider was used and no expenditure occurred.
- **Dispatch validation:** repository `https://github.com/provelopment/provelopment-foundation-uno`; `local-execution`; workspace `UNO-PERSISTENT` (exact private root only in the Owner dispatch); communication pinned to **`44eee18c4ed58cd558c1e6541ee48303299116ce`**, fetched from `origin/seaop/communication` and confirmed the live tip before any write. `MAIN` = `c2b6d0c1cc8f247d3dca9b43422742a6a40941e1`; `NEUTRAL` = `6698e3bf1d30ade9af0f17f9d45b3e1f1cd3218b`; local `wo/main-next`, `wo/009-neutral-reconciliation` and both remote heads matched those bases at entry. No other stream's record was touched. **G08 class: public / no active deployment** — free public CI only.
- **Environment:** Windows 11 Pro; Node `v26.13.1`; pnpm `11.6.0`; git `2.56.0.windows.3`; `gh 2.103.2`; one persistent checkout, serial branch switching, **no worktree** (`O4`/`O5`). Scratch and child `TEMP`/`TMP`/`TMPDIR` under `.temp/uno-host-01c/`.

## Outcome and work performed

**Outcome: complete for the authorised scope.** `C0` — the bounded, default-off, build-time crawler exclusion — is implemented, verified and published as **one single-parent commit on each of the two candidate branches**. Nothing was integrated, deployed, provisioned, spent, released or closed; `main` and `origin/template/neutral` did not move.

1. Implemented `C0` on `wo/main-next` above `c2b6d0c1…` and, from the identical base blobs, the same three paths on `wo/009-neutral-reconciliation` above `6698e3bf…` (`.docs`/product trees kept separate; no governance file entered either candidate).
2. Ran the full local gate set of order §6.1 on both candidate trees, in the `O4` order (build before bundle-privacy/u07; commit before distribution).
3. Proved default-off parity (`K2`) against a base build of the same commit on each lineage, flag-on shape and reach (`K3`), documentation surface (`K6`), and re-derived parity/packaging arithmetic (`K7`).
4. Dispatched the two authorised `verify-u01.yml` `workflow_dispatch` runs **sequentially, main candidate first**, both green on `ubuntu-24.04` and `windows-2025` at `run_attempt: 1` (`K5`).
5. Published the two candidates to their approved refs and routed directly to **REV Gate 3 candidate acceptance**.

## Changed paths and exact revisions


| Target | Candidate commit | Tree | Parent | Inventory | Tracked |
| --- | --- | --- | --- | --- | --- |
| `main` lineage (`wo/main-next`) | **`33af7ad6f69e27834553d1b4d45d04b6abbc111d`** | `a2c9f0bce19f75d12d948916d20578af11ab7174` | `c2b6d0c1cc8f247d3dca9b43422742a6a40941e1` | 3 `M`, 0 added, 0 deleted | **611** |
| neutral lineage (`wo/009-neutral-reconciliation`) | **`75632898c3e97c235488786e6fba312b4104027f`** | `ef08400db7f03f4a747e522391141526830c2c8b` | `6698e3bf1d30ade9af0f17f9d45b3e1f1cd3218b` | 3 `M`, 0 added, 0 deleted | **438** |

`git diff --name-status <base>..<candidate>` on each target is exactly:

```
M	docs/operations/hosting.md
M	next.config.ts
M	tests/deployment/r2-operator-docs.test.mjs
```

**Byte identity across the two candidates** (the required property, not an assertion):

| Path | Base blob (both lineages) | Candidate blob (both lineages) |
| --- | --- | --- |
| `next.config.ts` | `b00fa3e817c1e129729ed59fc7d412c059f8c27a` | `6b6f6494ab9e7cd228590d6b1241d70d53afd23c` |
| `docs/operations/hosting.md` | `b8d5289c0a9def7f5e100023fe41fa1bb59fa929` | `b49cbf9c98e66fbb62beb15575bd401043321a34` |
| `tests/deployment/r2-operator-docs.test.mjs` | `e693fbad587e64c15b2aebd3a4db133637b4daf5` | `a48b2208b3643705adf6e3f7769596e0088e302c` |

Remote readback after publication: `origin/wo/main-next` = `33af7ad6…`; `origin/wo/009-neutral-reconciliation` = `75632898…`; `origin/main` = `c2b6d0c1…` and `origin/template/neutral` = `6698e3bf…` **unchanged**; zero tags; no pull request created.

### What `C0` is

- `next.config.ts` gains one build-time constant (`process.env.UNO_DEPLOYMENT_NOINDEX === '1'`) and **one** `headers()` function. Unset, `'0'`, `'true'` or `''` → `return []` (**an empty array, not an absent function**). Set to `'1'` at build time → exactly one entry, `source: '/:path*'`, exactly one header `X-Robots-Tag: noindex, nofollow`. No route, redirect, rewrite, trace input, dependency, metadata, workflow or script changed. The comment states it is crawler guidance, not access control.
- `docs/operations/hosting.md`: one §5 inventory row (`UNO_DEPLOYMENT_NOINDEX` — **Build-time only**, scope build, operator/host, **Unset (OFF)**, staging-only, **must remain unset for any production build**, a runtime value changes nothing) and one §3 Railway-profile sentence telling a staging rehearsal how to set it and that it changes no routing.
- `tests/deployment/r2-operator-docs.test.mjs`: one new hermetic test with three assertion groups — (a) the inventory row and the profile sentence; (b) **one** `headers()` function, gated on the literal `'1'`, **one** `source:` **inside the `headers()` body** (`O7`), the literal `noindex, nofollow`, and `X-Robots-Tag` only inside that entry; (c) `deployment/uno.env.example` does **not** carry the name. The assertion fails on disagreement, not on wording.

## Acceptance criteria and verification evidence

### `K1` — candidate identity and inventory (both targets)

Observed exactly as recorded in the table above, from `git rev-parse`, `git rev-list --parents -n1`, `git diff --name-status`, `git ls-tree -r --name-only | count`, and a clean `git status --porcelain`. Each candidate is one single-parent commit, three modified paths, zero added/deleted, 611 / 438 tracked, worktree clean.

### `K2` — default-off parity (both targets)

Two builds per lineage (base commit and candidate, flag unset), produced in this run on the same host:

| Lineage | Base sections digest | Candidate sections digest | Base manifest SHA-256 | Candidate manifest SHA-256 |
| --- | --- | --- | --- | --- |
| main | `b331234bf4b7317a8c3aaf04e0c3e78229967468db4d5ac5ab4d5749d5dd3f05` | *identical* | `23a4f4dfa46a171f61c81b396522493918d014cf9377dd8d520ab52ac4574e5f` | *identical* |
| neutral | `b331234bf4b7317a8c3aaf04e0c3e78229967468db4d5ac5ab4d5749d5dd3f05` | *identical* | `23a4f4dfa46a171f61c81b396522493918d014cf9377dd8d520ab52ac4574e5f` | *identical* |

- The sections digest covers `{headers, rewrites}` extracted from `.next/routes-manifest.json`; the diff of those sections is **empty**, and `headers` is `[]`.
- Loopback response matrix (`UNO_HOSTED=1`, `UNO_CANONICAL_ORIGIN=https://uno-starter.example`, declared `Host` authority — the method the repository's own gates use; a bare loopback address declares no Site and is correctly refused): **29 rows on main, 28 on neutral** covering §8 classes 1–9. Base and candidate matrices were compared cell by cell over `method, path, status, content-type, cache-control, x-robots-tag, location, bytes, canonical link, robots meta, body excerpt`: **zero differences** on both lineages. No added `x-robots-tag` appears anywhere.

Representative default-off observations (identical on both lineages): `/`, `/en-001`, `/en-001/about` (=`/about` on main), `/demo-1/en-001`, `/germany/en-001` → `200`, no `x-robots-tag`; `/robots.txt`, `/sitemap.xml` → `200`, none; `/icon.svg`, `/og/en-001` → `200`, none; `/brand/uno-logo.svg`, `/uno-logo.svg`, a `/_next/static/chunks/*.js` asset → `200`, none; `/api/uno-ready`, `/api/uno-health` → `200`, single route-owned `noindex, nofollow`; `/demo-1/` (main) and `/en-001/` (neutral) → `308`, none; `POST /uno-language/en-GB` → `303` (main) / `404` (neutral, no alternate locale declared), single route-owned `noindex, nofollow` on main; `/favicon.ico`, `/apple-icon.png`, `/manifest.webmanifest` → `404` (not emitted by this build); unknown paths, `/.docs/**`, `/deployment/**` and nested `/brand/**` → `404`; `POST /api/contact` → `403 contact:origin-refused` with `Origin` and `403 contact:publication-unproven` without; `POST /api/analytics` → `403` with `Origin`, `503` without.


### `K3` — flag-on shape and reach (both targets)

Built with `UNO_DEPLOYMENT_NOINDEX=1` in the **build** environment only, then served with the variable **unset at runtime** (proving the choice is baked in):

- `.next/routes-manifest.json` on each lineage carries **exactly one** headers entry: `{"source":"/:path*","headers":[{"key":"X-Robots-Tag","value":"noindex, nofollow"}],"regex":"…"}`. Main flag-on manifest SHA-256 `0b127fdf3b2cbf74dcfe7440679cf20fa8bf8290b9b12de4cd0b9f12c393161c`.
- Every `2xx` response in §8 classes 1–6 carried `x-robots-tag: noindex, nofollow`: **14 of 14** on main, **13 of 13** on neutral, **zero violations**. Class 5 (`/api/uno-ready`, `/api/uno-health`) shows a **single merged** `noindex, nofollow` value (the route header and the build header agree; no duplicated line).
- Redirects and refusals were recorded with their own header sets: the trailing-slash `308` carries **no** header on either lineage (recorded; allowed — a redirect is not a document); the `303` preference POST on main and every `404` observed carried the header; class 9 write refusals carried it because the rule reaches all paths, and no rule was required for them.
- **Runtime-only negative:** rebuilding with the variable unset and then starting with `UNO_DEPLOYMENT_NOINDEX=1` in the process environment produced **no** header on any document or asset on either lineage (main: none in classes 1–6; neutral: none except the two route-owned diagnostics). This is the concrete proof that the control is build-time.

### `K4` — full local gate set on both trees

Executed from each committed candidate with `TEMP`/`TMP`/`TMPDIR` under `.temp/uno-host-01c/`, in the `O4` order:

| Gate | main `33af7ad6…` | neutral `75632898…` |
| --- | --- | --- |
| `pnpm install --frozen-lockfile --ignore-scripts` | 0 | 0 |
| `pnpm lint` | 0 (14.7 s) | 0 (10.2 s) |
| `pnpm typecheck` | 0 (1.8 s) | 0 (1.8 s) |
| `pnpm test` | 0 (24.2 s) | 0 (7.2 s) |
| `pnpm test:architecture` | 0 | 0 |
| `pnpm build` (flag unset) | 0 (5.1 s) | 0 (5.1 s) |
| `pnpm test:bundle:privacy` | 0 | 0 |
| `node scripts/verify-u07-function-inputs.mjs` | 0 | 0 |
| `pnpm test:docs` | 0 (8/8 tests, including the new exclusion test) | 0 |
| `pnpm test:distribution` | 0 — **1477 passed, 0 failed, 1 skipped** (2 493.7 s) | 0 — **594 passed, 0 failed, 1 skipped** |

The single skip in each distribution run is the platform limitation the gate already records: Windows refused to create the symlink fixture (`U06_CONFINE a payload file that is a link is refused … this platform refused to create a link`). It is a limitation of this host, not a missing product check; the same assertion runs on the `ubuntu-24.04` CI job.

### `K5` — fresh two-host CI, sequential (main first)

| # | Ref / SHA | Run | Trigger | ubuntu-24.04 | windows-2025 | Steps | Attempt |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `wo/main-next` `33af7ad6…` | **`52117962417`** | `workflow_dispatch` | success, 13:48:06→13:56:37Z (**511 s** ≤ 600) | success, 13:48:06→13:59:22Z (**676 s** ≤ 1200) | 36 each | **1** |
| 2 | `wo/009-neutral-reconciliation` `75632898…` | **`52119347150`** | `workflow_dispatch` | success, 14:00:07→14:03:52Z (**225 s**) | success, 14:00:07→14:03:29Z (**202 s**) | 36 each | **1** |

Run 1 completed green before run 2 was dispatched. Every step in both jobs reports `success` (no skipped test step); the step list includes install, security floors, architecture/dependency boundaries, lint, typecheck, unit tests, production build, client-bundle privacy, function-input contract, contact integrity and lifecycle, provider contracts, operator documentation, contact wiring/contract and the production HTTP run. **No workflow file, job, matrix, timeout or permission was changed.** The only `verify-u01.yml` runs created are these two dispatches plus the pre-existing green `52089534272`; no stray push-triggered run appeared.


### `K6` — documentation surface proved

`pnpm test:docs` is green on both candidates (8/8 tests) and includes the new hermetic test. The three assertion groups passed: the §5 inventory row exists and carries the build-time/unset/production statements; `next.config.ts` holds exactly one `headers()` function with exactly one `source:` inside its body (`/:path*`), the literal `noindex, nofollow`, and `X-Robots-Tag` nowhere else; `deployment/uno.env.example` does not name the flag. `OPERATIONS.md` and `deployment/uno.env.example` were not modified, and the existing `OPERATIONS.md → docs/operations/hosting.md` link assertion still passes.

### `K7` — parity and packaging arithmetic, re-derived

| Measure | main `33af7ad6…` | neutral `75632898…` | Expected |
| --- | --- | --- | --- |
| Tracked paths | 611 | 438 | unchanged |
| Payload files | **396** | **223** | 396 / 223 |
| `MANIFEST.sha256` lines | **397** | **224** | 397 / 224 |
| Archive members (`tar -tzf` count) | **399** | **226** | 399 / 226 |
| `SHA256SUMS` lines | **3** | **3** | 3 |
| `P1` equal blobs (main candidate vs neutral candidate) | — | **366 / 366**, empty diff | 366/366 |
| Form A `.docs` | — | **60 / 60** | 60/60 |
| Neutral `deployment/**` paths | — | **12** | 12 |
| Neutral `public/` | — | `public/uno-logo.svg`, `public/brand/uno-logo.svg` | exactly 2 |
| Neutral `.documents/**` | — | absent | absent |

Informational digests (never a release identity): main payload `81f67d30ddaf81c702b6c3dcae6315f7a0e1c197450bf7952f9c540a12df94e6`, metadata `dd38cc9a81dde0d75ee8a8f5e68522eccf2faabf3b964c88fba1f04748866de5`, archive `9d26cd564d201fa65cb405063f67b458ecc8ba591a4cbecf3ad69c7870cc3f74`; neutral payload `7e7a5674825d6f6e58f3703e70153ae82efad7a4a41e8feafa56b0e251866834`, metadata `dc253b5621d24bc2a1dcec3d0d15ced8ab4d9a4d3e5a88ddd0a0d5cac4282a1c`, archive `82e75bc10a5b157654139b1df83115d69f05371417096fb6b5bd3ee0746746cc`. The writer (`scripts/package-release.mjs`) is unchanged; its cross-host determinism proof is reused, while every digest above is freshly re-derived because the changed bytes move them. `pnpm test:distribution` proved two packagings of each candidate agree on every artefact (`U06_REPRODUCIBLE`).

## MCA Gate 2 clarifications (`O4`–`O7`) and MCA notes

- **`O4` — ordering:** `pnpm build` ran **before** `pnpm test:bundle:privacy` and `node scripts/verify-u07-function-inputs.mjs`; each candidate was **committed before** `pnpm test:distribution`, so the packager read the commit and reported `identityKind: candidate` on both.
- **`O5` — one checkout:** all work used the single `UNO-PERSISTENT` checkout by serial branch switching; **no** `git worktree`, no sibling clone and no second EX checkout. Base builds for `K2` were produced by a detached checkout of the same commit in the same checkout.
- **`O6`/`O7` — scoped `source:` assertion:** the test extracts the `headers()` body by brace matching and asserts exactly one `source:` **there**, so the legitimate `rewrites()` `/brand/:path*` rule is neither forbidden nor able to hide a second headers entry.
- **Class inventory:** class 1 excludes any `/en` redirect (none is relied on; `/` and `/en-001` are `200` documents); class 3 uses `/og/en-001` and `/icon.svg` (`favicon.ico`, `apple-icon.png`, `manifest.webmanifest` answer `404` on this build and are recorded as absent, not as `2xx`); the class 5 merged single header is recorded above; the flag is build-time only and the runtime-only negative proves it.
- **Main integration will push CI later:** when Gate 4-A fast-forwards `main` to this candidate, the `main` push trigger will start one ordinary free CI run; that is expected and is not a stray run. No push-triggered run exists today.
- **Reuse:** hosted run `52089534272` and the closed `UNO-HOST-01B` evidence were reused **only** for unchanged object IDs and the same environment class (the `P1` paths other than the three, the packager, the trace gate). Nothing about the three changed paths, the built output, the payload/archive digests or the response matrix was reused; all of those are re-proved above.


## Deviations, blockers and not-run checks

- **No deviation from scope.** No fourth path, no added path, no dependency, lockfile, workflow, `package.json`, `deployment/**`, `public/**` or `src/**` change on either candidate. No gate was relaxed and no `--force` was used.
- **Execution notes resolved in-run (noncritical):** (a) the first `test:docs` attempt failed only because a test assertion looked for lowercase `staging` while the row says `Staging-only`; the assertion was corrected to the exact documented wording and the gate went green — no product or documentation text was changed to satisfy a test; (b) the first probe matrix writer serialised the row list as its type name; the writer was fixed and **every** matrix was re-captured from scratch (base, candidate default, flag-on, runtime-only) before any comparison, so no evidence above comes from the malformed file; (c) a checkout raced a transient `.git/index.lock` created by two concurrent read commands; no git process was running, no lock was removed manually, and the retry succeeded.
- **Not run (withheld by authority):** no integration (Gate 4-A/4-B), no staging rehearsal (`C1`–`C20`), no Railway or Vercel access, no provisioning, deployment, domain, exposure, teardown, spend, `AUD`, closure or release. No production DNS/TLS change and no credential created. The neutral candidate was never deployed and is not the deployment subject.
- **Limitations:** local verification ran on Windows only; Linux coverage is the green `ubuntu-24.04` CI job at each exact candidate SHA. The distribution gate's symlink confinement fixture is skipped on Windows (recorded by the gate itself). Local matrices use the declared `Host` authority because a bound Site is refused for an undeclared address — the same convention as `scripts/verify-u05-request-integrity.mjs` and `verify-u06-distribution.mjs`. The local distribution gate took ~42 min on main (Windows I/O across five clean-room servers); CI duration is unaffected because that gate is not a CI step, and the local result is green.
- **Observed / supplied / pending:** observed — every SHA, digest, matrix, gate exit, CI run and timing above. Supplied — the dispatch's pinned SHAs and the Gate 2 authority. Pending — REV Gate 3 acceptance. Not run — everything in the previous paragraph.

## Workspace, documentation parity and hygiene

- Candidates live only on `wo/main-next` and `wo/009-neutral-reconciliation`; `seaop/communication` carries this report and the stream record only. The two trees were never mixed: no `.docs` path entered a candidate and no product path entered the governance commit.
- **`.temp/`:** the run used `.temp/uno-host-01c/` for scratch, logs, matrices, extracted manifests and package readbacks, with child `TEMP`/`TMP`/`TMPDIR` inside it; the whole run directory was removed at exit and no run-owned process or system-temp path remains. The inherited `.temp/C19-r27/` was left exactly as found (G05 — not this run's ownership). No blanket clean, no recursive deletion of shared paths, no destructive Git operation; the three inherited stashes and the stale local `template/neutral` ref were left untouched.
- Local state at publication: `seaop/communication` at the report commit (above `44eee18`), clean; both candidate branches clean and equal to their remote heads; `main` and `template/neutral` refs untouched.

## Remaining work and next handoff

**Next: independent REV Gate 3 candidate acceptance**, per target, on the exact object IDs above. REV must decide on its own evidence; this report grants nothing and accepts nothing.

After acceptance, the route remains: separate MCA/Owner integration authority for `main` (expected tip `c2b6d0c1cc8f247d3dca9b43422742a6a40941e1`) → EX fast-forward → REV confirmation → separate MCA/Owner integration authority for `origin/template/neutral` (expected tip `6698e3bf1d30ade9af0f17f9d45b3e1f1cd3218b`) → EX fast-forward → REV confirmation → MCA/Owner Gate 5 staging authority (integrated `C0` SHA, G08 reassessment, workspace-wide `$5.00` hard limit statement, expiry teardown) → staging rehearsal. Acceptance of one target grants nothing for the other, and no integration is a deployment.

## Owner progress report

**What I did.** I implemented the Owner-authorised bounded staging crawler exclusion (`C0`) exactly on the three approved paths, on both lineages, as one commit each; proved it off-by-default against a base build of the same commit, proved it on when set at build time and proved a runtime value does nothing; ran the full local gate set on both trees; and dispatched the two authorised two-host CI runs in order, both green. The candidates are published on `wo/main-next` (`33af7ad6…`) and `wo/009-neutral-reconciliation` (`75632898…`).

**Evidence.** `K1`–`K7` are recorded above with exact SHAs, trees, parent commits, inventories, blob hashes, manifest digests, the 29/28-row response matrices and their empty default-off diff, gate exits and durations, the two CI run ids (`52117962417`, `52119347150`) with per-host durations and 36 succeeded steps at attempt 1, and the re-derived packaging counts and digests (396/397/399 and 223/224/226; `P1` 366/366; Form A 60/60).

**What remains.** Independent REV acceptance of both candidates, then the two separate per-target integration authorities and REV confirmations, then Gate 5 staging authority, the staging rehearsal, its independent acceptance and AUD, then MCA closure.

**Spend, CI, deployment and authority effect.** **No spend** (no paid runner, service, cloud agent, sandbox or template; Railway and Vercel untouched). **CI:** exactly two free public `workflow_dispatch` runs, as authorised, both green. **No deployment, exposure, integration, release or closure**, and no production DNS/TLS, credential or secret. **Authority granted by this run: none** — it implements and evidences Gate 2 scope and hands the decision to REV Gate 3.

