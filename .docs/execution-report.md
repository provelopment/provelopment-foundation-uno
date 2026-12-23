# EX execution report — order UNO-M05-04 r2, attempt 1

Stream **S17** `record_revision` 5 → 6. Submitted for **independent REV acceptance**. **No integration.**

## Run identity

- **Role:** EX — local execution, local Git publication only. No GitHub/API write, no merge, no integration, no acceptance, no closure.
- **Assignment:** `.docs/assignments/UNO-M05-04.md` at order **r2**; stream **S17**; attempt **1**; workspace `UNO-PERSISTENT` (one persistent checkout, serial actors, no sibling clone, no worktree).
- **Authority read before any write:** the MCA/Owner EX-authority decision at `bf0d459a5980ab79f9449afe7c2d2fc02f98d299:.docs/execution-report.md` (the dispatch pin, fetched because the local tip was one behind). It grants **EX authority for order r2 only — candidate construction and local verification `C1`–`C9`, applicable `O5`/`O6` and containment** — and records the decision register. Readiness evidence reused, not re-run: `e4d13514c9dfddc53b612c77beac1f50049714ba:.docs/execution-report.md`.
- **Risk class / route:** **High-impact**, full route, **no delegation**. `P1`–`P6` confirmed as issued; `D1`–`D4` were not available and none was invoked.
- **Model route:** `deepseek-v4.1-flash` as dispatched. The provider is as assigned; the exact serving tag is not observable from inside this run, so it is recorded as **supplied**, not measured. No provider fallback occurred.
- **Candidate shape (observed):** main candidate — single parent `2843b41040d040178430241e054766ccd0bc05b3`, tree `4943b552e1a18dd242fd8629c3d56bffa15ae475`, **604** tracked paths. Neutral candidate — single parent `bc09fd0869183fcda4ec772ef019eeda1490f061`, tree `e39a869ca8c2d0da5865ea9f95f5baadea311759`, **431** tracked paths.
- **Environment:** Windows 11 Pro — Node **v26.13.1**, pnpm **11.6.0**, frozen lockfile. Linux — WSL **Ubuntu 26.04.1 LTS**, Node **v26.13.0**, pnpm **11.6.0**, frozen lockfile. This is a **local** matrix; it is not hosted CI (`C13`).

| Ref | Entry | Now | Moved? |
| --- | --- | --- | --- |
| `main` | `2843b41040d040178430241e054766ccd0bc05b3` | `2843b41…` | **no** |
| `origin/template/neutral` | `bc09fd0869183fcda4ec772ef019eeda1490f061` | `bc09fd08…` | **no** |
| `wo/main-next` | `2843b41…` (= `main`) | **`47f0734fde6b20dd60b99c95374b86c991859160`** | candidate published |
| `wo/009-neutral-reconciliation` | absent | **`143551f1a0811a1d14f5415090281658a61281aa`** | candidate published |

## Outcome

Both candidates were constructed on their authorised refs and published; platform parity was established and proved at blob level; the **full 28-gate matrix passed with exit 0 on both candidates on both hosts (112 of 112 gate executions)**; and the two candidates are submitted for independent REV acceptance. Nothing was integrated, accepted, closed, audited, released, deployed, tagged or deleted, and no worktree was created.

## Changed paths and exact revisions

### Main candidate `47f0734` — 4 paths, exactly section B

| Path | Change | Basis |
| --- | --- | --- |
| `docs/provenance/source-inventory.md` | one line: Vite `8.2.4` → Vite `8.2.6` (line 97, `Test runner` row) | `O6` (`C16`); matches the `package.json` `devDependencies` pin. Nothing else on the path changed. |
| `tests/unit/uno-site-navigation.test.ts` | declaration-derived repair (see `A6`) | `A6`/`P6` (`C5`) |
| `tests/unit/uno-context-choices.test.ts` | declaration-derived repair (see `A6`) | `A6`/`P6` (`C5`) |
| `tests/unit/uno-rail-icons.test.tsx` | declaration-derived repair (see `A6`) | `A6`/`P6` (`C5`) |

`git diff --name-status 2843b41… 47f0734…` returns exactly those four `M` lines. **No `P4` asset change** (both `public/brand/ashcombe-*.svg` retained on `main`) and **no `P5` correction** (`O1`/`O4` accepted as is), so no other product path changed.

### Neutral candidate `143551f` — 31 changed paths from the pin

`git diff --stat bc09fd08… 143551f…` = **31 files changed, 2769 insertions(+), 401 deletions(-)**: **1 deletion, 3 additions and 27 modifications** — the 28-path platform delta of the pin, **plus** the two P1 paths the main candidate newly changes (`docs/provenance/source-inventory.md` for `O6`, `tests/unit/uno-rail-icons.test.tsx` for `A6`), **plus** the single Form A deletion.

Per-path disposition for the whole residual delta (each path was read, not inferred):

| Class | Count | Disposition on the neutral candidate |
| --- | --- | --- |
| Platform paths differing from `main` at the pin (25 `M` + 3 `A`) | 28 | **propagated byte-identically** from the main candidate |
| `docs/provenance/source-inventory.md` (`O6`) | 1 | **propagated** (`8.2.6`) |
| `tests/unit/uno-rail-icons.test.tsx` (`A6`) | 1 | **propagated** |
| `.docs/02-work-orders/active/WO-STD-005-neutral-template-sync.md` | 1 | **deleted** — the single duplicate active record (`P2`, Form A) |
| Other `.docs` paths | 60 | `main`'s 60 paths, left byte-identical — no `.docs` path added, edited or further removed |
| `deployment/**` on `main` (174 paths) that the pin lacks | 162 `A` + 5 `M` | **not propagated** — the neutral candidate's own 12 `deployment/**` paths are byte-identical to the pin (`C3`) |
| Eleven demo-only `public/brand/` marks | 11 | **not propagated**, absent (`P3`) |
| `public/uno-logo.svg`, `public/brand/uno-logo.svg` | 2 | unchanged, byte-identical |

The workflow files, `package.json` and `pnpm-lock.yaml` were carried **byte-identically as parity propagation** — explicitly permitted by `P1` notwithstanding the prohibition on new workflow/dependency work — and **were not edited**: `git diff 2843b41… 47f0734… -- .github package.json pnpm-lock.yaml` is empty, so the main candidate changes none of them either.

## Acceptance criteria and verification evidence

| Criterion | Result | Evidence (observed on the exact candidate objects) |
| --- | --- | --- |
| `C1` entry and drift | **met** | `main` = `origin/main` = `wo/main-next` = `2843b41…` at entry; `origin/template/neutral` = `bc09fd08…`; `wo/main-next` = `main`. The neutral candidate was cut from the pinned SHA `bc09fd08…` read from the **remote** object; the stale local `template/neutral` (`106d54ef…`) was never used as an observation source or a parent. No unexpected ref moved. |
| `C2` Owner decisions before build | **met** | `P1`–`P6` recorded in the authority decision at `bf0d459…` before any build; `P4` = keep both SVGs, no asset change; `P5` = accept `O1`/`O4` as is, no visual correction. |
| `C3` neutral candidate shape (Form A) | **met** | `git diff --name-status bc09fd08… 143551f… -- .docs` = exactly one line: `D  .docs/02-work-orders/active/WO-STD-005-neutral-template-sync.md`; `git diff --name-status 143551f… 47f0734… -- .docs` = **empty**; archive blob on the candidate = `fb7924fc40c0cfa821018f2a4450e3ae3098a8e7` (identical on both candidates); `git diff --name-status bc09fd08… 143551f… -- deployment` = **empty**; `public/` on the candidate = exactly `public/uno-logo.svg` and `public/brand/uno-logo.svg`; `.documents` = 0 paths and `.seaop` = 0 paths (absent, as at the pin). |
| `C4` neutral parity — final candidates | **met** | P1 pathspec = every path of the final main candidate except `deployment/**`, `.docs/**`, `.documents/**`, `.seaop/**` and the eleven demo marks = **359** paths. `git diff --name-status 143551f… 47f0734… -- <those 359 paths>` = **empty**, and a per-path blob comparison (`git rev-parse <candidate>:<path>` on both) reports **0 mismatches of 359**. 359/359 present on both; none missing, none extra. |
| `C5` test-coupling repair | **met** | Same `tests/**` bytes on both candidates (a P1 path); the shared suite passes on both trees on both hosts (`84` files, `2036` tests, `0` failures each). Per-assertion disposition below; nothing deleted without an equivalent declaration-derived assertion; no bypass marker; no gate skipped. |
| `C6` neutral gates on two hosts | **met** | 28/28 exit 0 on `143551f…`, Windows **and** Linux. |
| `C7` main candidate shape | **met** | One single-parent commit above `2843b41…`; diff = exactly the four enumerated paths; nothing else. |
| `C8` main candidate gates on two hosts | **met** | 28/28 exit 0 on `47f0734…`, Windows **and** Linux. |
| `C9` submission | **met** | This report: exact diffs, per-path disposition, per-assertion disposition, and both hosts' per-gate results. |
| `C15` `O5` | **met** | Advisory feed re-run fresh at execution (never reused) — see `O5` below. |
| `C16` `O6` on both | **met** | `8.2.6` read back on `47f0734…:docs/provenance/source-inventory.md` and on `143551f…:docs/provenance/source-inventory.md`; single-line change on both. |
| `C17` `O1`–`O4` | **met** | `O1`/`O4` accepted as is under `P5`, no correction; `O2`/`O3` retained as editorial notes; no accepted evidence rewritten. |
| `C21` containment | **met** | No workflow, `.seaop`, plan, project or architecture file written; no release, tag, deployment, hosting, provider, credential or DNS act; no branch deleted; no worktree created; no paid runner or paid service. |
| `C10`–`C14`, `C18`–`C20` | **not reached** | Integration authority, integration, hosted green, digest, REV confirmation and the AUD/Join 1 gates are withheld by the authority and outside this run's scope. |

### The 28-gate matrix — actual per-gate results

Both hosts, both candidates, in declared order. Every gate `exit=0`; no gate skipped, weakened or bypassed. Cells are `exit / duration in seconds` measured on this machine.

| # | Gate | Win · neutral | Win · main | Linux · neutral | Linux · main |
| --- | --- | --- | --- | --- | --- |
| 1 | Assert Node 26 runtime | 0 / 1 | 0 / 1 | 0 / 0 | 0 / 0 |
| 2 | Report tool versions | 0 / 1 | 0 / 1 | 0 / 0 | 0 / 1 |
| 3 | Install (frozen lockfile) | 0 / 1 | 0 / 0 | 0 / 31 | 0 / 1 |
| 4 | Install pinned headless Chromium | 0 / 1 | 0 / 1 | 0 / 23 | 0 / 24 |
| 5 | Node 26 and dependency security floors | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| 6 | Installation eligibility and mutation authority | 0 / 10 | 0 / 14 | 0 / 2 | 0 / 2 |
| 7 | Brand and copy contract | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| 8 | Dependency-advisory exception guard tests | 0 / 0 | 0 / 0 | 0 / 1 | 0 / 0 |
| 9 | Dependency-advisory exception guard (unfiltered and production) | 0 / 3 | 0 / 3 | 0 / 3 | 0 / 3 |
| 10 | Dependency audit (production graph must be clean) | 0 / 1 | 0 / 1 | 0 / 0 | 0 / 1 |
| 11 | Dependency audit (high and critical must be zero) | 0 / 1 | 0 / 1 | 0 / 1 | 0 / 1 |
| 12 | Bootstrap governance gate | 0 / 3 | 0 / 2 | 0 / 1 | 0 / 1 |
| 13 | Architecture boundaries | 0 / 1 | 0 / 1 | 0 / 1 | 0 / 1 |
| 14 | Resolved dependency boundaries and module extensibility | 0 / 1 | 0 / 1 | 0 / 0 | 0 / 0 |
| 15 | Module extensibility | 0 / 51 | 0 / 57 | 0 / 55 | 0 / 66 |
| 16 | Lint | 0 / 8 | 0 / 9 | 0 / 10 | 0 / 9 |
| 17 | Typecheck | 0 / 2 | 0 / 3 | 0 / 8 | 0 / 6 |
| 18 | Unit tests | 0 / 8 | 0 / 28 | 0 / 7 | 0 / 21 |
| 19 | Production build | 0 / 6 | 0 / 6 | 0 / 5 | 0 / 4 |
| 20 | Client-bundle privacy (committed build) | 0 / 1 | 0 / 1 | 0 / 1 | 0 / 0 |
| 21 | Function-input contract | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| 22 | Contact request integrity | 0 / 22 | 0 / 36 | 0 / 21 | 0 / 32 |
| 23 | Contact lifecycle (real Chromium) | 0 / 28 | 0 / 112 | 0 / 27 | 0 / 99 |
| 24 | Private delivery provider contracts | 0 / 25 | 0 / 26 | 0 / 25 | 0 / 25 |
| 25 | Operator documentation and configuration example | 0 / 1 | 0 / 1 | 0 / 0 | 0 / 0 |
| 26 | Contact wiring guard | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| 27 | Contact lifecycle contract | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| 28 | Run production HTTP (English demonstration) | 0 / 2 | 0 / 381 | 0 / 2 | 0 / 312 |

Aggregate readings from the gate logs — identical, or installation-scaled exactly as expected:

- **Unit tests** — `84 passed (84)` files, `2036 passed (2036)` tests, `0` failed, on **both** candidates and **both** hosts. The identical file and test counts are the point: one shared suite, no tree-specific exclusion, no skipped file.
- **Bootstrap governance gate** — `verify-bootstrap: OK - 19 required files present, 8 governance directories verified, licence verified, scratch/worktree exclusions confirmed, no legacy .documents/ or Hub/Spoke data, no credential or private-path leaks.` on **both** trees. This is the behavioural proof that Form A `.docs` satisfies the unchanged gate.
- **Architecture boundaries** — `pass 24`, `fail 0` on both.
- **Contact lifecycle (real Chromium)** — `verify-u05-enabled-states: 97 passed, 0 failed` on both trees on both hosts.
- **Contact request integrity** — `verify-u05-request-integrity: 40 passed, 0 failed`; **provider contracts** — `verify-r1-provider-contracts: 113 passed, 0 failed`.
- **Run production HTTP** — `162 passed, 0 failed` on the one-Site neutral candidate; `764 passed, 0 failed` on the ten-Site main candidate. The difference is installation scale, not coverage: the same generator walks every declared Site, Page, locale and authored link, ending `OK - the English demonstration page served correctly over real HTTP.`
- **Production build** — `Compiled successfully`, 3 static pages.

## `A6` — per-assertion disposition of the coupling repair

The five static pre-flight candidates are accounted for individually. Two were already declaration-derived and are **unchanged**; three carried genuine inventory coupling and were repaired **identically on both trees**, so the same bytes express the platform rule on either installation.

**`tests/unit/uno-site-navigation.test.ts`** — the committed-content describe pinned demonstration data.

| Previous assertion | Replacement | Why coverage is not lost |
| --- | --- | --- |
| “ships the nine approved artwork files…” — a hardcoded nine-file name→SHA-256 map resolved from `public/brand` | “resolves every authored reference to a real flat brand file whose version stamp is its own content digest”: the reference set is **derived from the committed declaration**, and for each reference the test proves the file exists inside the brand zone, passes `isUnoBrandFileName`, is inert SVG by `validateUnoSvgArtwork`, and that `resolveUnoBrandAsset` returns `/brand/<file>?v=<sha256(file)[0..12]>` | **Stronger.** It no longer restates a stored digest; it proves the resolver's cache-busting stamp *equals the bytes actually read*, for whatever the installation declares — and it holds on a starter that ships none of the demo marks. |
| “declares the artwork only on demo Sites…” — demo Site names, a per-Page artwork map, placement per business | Split. **Platform half** → “states a placement only as a closed value, and artwork only where a Site authors it in full”: placement ∈ {absent, `top`, `bottom`}; artwork authored all-or-none per Site; a toggle pair complete or absent. **Owner-content half** → “keeps the demonstration's own authored inventory exactly as the Owner declared it, where it ships”, guarded by the demonstration's presence, retaining the exact `landscapes/ww` and `cleaning/ww` navigation lists and placements. | The platform rule is asserted over **every** committed Site on any installation; the Owner's demonstration is still asserted exactly on the tree that carries it. |
| Self-contained confinement describe: one assertion that `icon-home.svg` resolves to `/brand/icon-home.svg?v=cb742a3b1aa0` | The shorthand-vs-explicit equivalence proved on `uno-logo.svg` — the one brand mark every installation ships: `resolveUnoBrandAsset` of the flattened reference equals that of the explicit `{zone:"brand",path}` reference, and equals `/brand/uno-logo.svg?v=<sha256(file)[0..12]>` | Same property — the shorthand is the same confined declaration, not a second kind of asset — proved without depending on artwork a starter must not carry. This was the **only** assertion that failed when the neutral tree was first gated; it is recorded here rather than quietly removed. |

**`tests/unit/uno-context-choices.test.ts`** — the authored Facet order was read as `config.context.facets`, which an installation is entitled not to author (the neutral starter does not). Replacement: the authored order and labels where `context.facets` exists, otherwise the manifest's own Facet order and ids. No assertion was removed; the derived expectations (selector order, Facet order, eligible sets, single-choice-vs-dropdown, current marking, per-Page visibility, counterpart Pages, destination rejection) are unchanged and pass on both trees.

**`tests/unit/uno-rail-icons.test.tsx`** — “declares an explicit icon for every starter destination” read `sites[0]` and pinned a three-page list. Replacement: “declares an explicit, recognised icon for every destination the entry Site publishes” — the subject is the entry Site the **address declaration** names (`uno.config.json` `default`), and the expectation is that Site's `published` Pages read from the manifest; each destination must name a recognised token and no two may share one.

**`tests/unit/uno-serving-qualified-authority.test.ts`** — inspected: the entry binding is read from the committed selection, the address declaration from the file, and the two-Site fixture cloned from the entry Site. Already declaration-derived. **Unchanged.**

**`scripts/verify-u05-enabled-states.mjs`** — inspected: the authority comes from the committed selection, Site and Page from operator environment, the analytics opt-in from `sites[0]`, and the neutral home Page declares `interaction.contact`. Already declaration-derived. **Unchanged** — and gate 23 passed on the neutral candidate on both hosts, the behavioural proof that it needed no repair.

## `O5` and `O6`

- **`O6` — fixed on both candidates (`C16`).** `docs/provenance/source-inventory.md` line 97 now records Vite `8.2.6`, matching the `package.json` `devDependencies` pin. One line; nothing else on the path changed; byte-identical on both candidates.
- **`O5` — re-checked fresh, disclosed, never waived (`C15`).** The feed is external and time-varying, so it was re-run at execution rather than reused. On the candidate trees, both hosts: `pnpm audit --audit-level high` → **1 vulnerability, severity: low**; `pnpm audit --prod --audit-level high` → clean. The single residual is **`GHSA-3924-r96c-gp9w` — `minimatch` 11.0.9 — severity `low`**, development-only. The exception guard independently reports `waiver: none`, `workspace waivers: []`, unfiltered full-graph `{"info":0,"low":1,"moderate":0,"high":0,"critical":0}`, strict production audit all-zero, `registry repair available: false`, verdict `ACCEPTED (unwaived posture: no waiver, zero HIGH/critical, clean strict production audit)`. Both blocking audit gates exit 0 on both hosts and both candidates. **No fix was applied**: a remedy would touch dependency paths, which needs an authority that names them, and none was issued.

## Deviations, blockers and not-run checks

**Observed / supplied / pending / not run, kept separate.**

- **Observed.** Every structural claim above (refs, SHAs, trees, path counts, blob equality, `.docs`/`deployment`/`public` inventories, per-gate exit codes and durations, aggregate gate readings, the advisory identity and severity).
- **Supplied.** The assignment, the model route and the authority decision. The exact model serving tag is supplied, not measured.
- **Not run, and why.**
  - `C10`–`C14` and `C18`–`C20`: integration authority, integration, the **hosted** two-host green, the reproducible package digest, REV confirmation and the AUD/Join 1 gates. All are withheld by the authority. In particular the digest (`D`/`C14`) is defined on the **integrated `main`** SHA and was therefore not produced — no historical digest was relabelled, and none was invented for a candidate.
  - `F` (the independent M-05 corrective audit) belongs to a separate AUD assignment; no audit outcome is claimed.
- **One deviation, disclosed.** The Linux half of the matrix ran against a **materialisation of the exact candidate tree** rather than the persistent checkout: `git archive <candidate SHA> | tar -x` into a run-owned Linux-native directory under the home filesystem. Reason: a Linux `node_modules` (platform-specific optional binaries, pnpm symlink layout) cannot share the persistent checkout's Windows `node_modules`, and installing it across the WSL/NTFS mount would corrupt both toolchains. The trees were extracted **from the local object database by the exact candidate SHA**, so the materialised bytes are the candidate's own tree; `84` files / `2036` tests passing identically on both trees is the check that the materialisation is faithful. No sibling Git clone and no worktree was created.
- **Environment difference, disclosed.** CI's Ubuntu runner is `ubuntu-24.04`; this run used WSL `Ubuntu 26.04.1 LTS` as the order directs. Node is `26.13.1` on Windows and `26.13.0` on Linux — both satisfy the `26.x` floor, which gate 1 asserts explicitly on each host. The local matrix is **not** the hosted `C13` proof.
- **No blocker.** No stop condition was triggered: no ref drift, no path outside the permitted inventories, no demo content on neutral, no `.docs` deviation from Form A, no archive-blob change, no gate that could only pass by weakening, no workflow/dependency/contract/architecture change, no unresolved `P4`/`P5`.
- **Attempt accounting.** Still **attempt 1**. One assertion failed on the first neutral run of gate 18 (the demo-mark resolution recorded in `A6`); it was repaired inside the authorised `A6` rule and both candidates were rebuilt before publication, so no corrective *submission* occurred and no attempt was consumed.

## Workspace, documentation parity and hygiene

- **Workspace:** the single persistent checkout, used on `main`-candidate → `neutral`-candidate → `seaop/communication`; no second EX, no worktree, no sibling clone of the project.
- **Scratch (entry):** `.temp/` was **empty** at entry; no stale working directories or build outputs were present to promote or retire.
- **Scratch (this run, under `.temp/` unless stated):** the gate log corpora (`.temp/g-n-win`, `.temp/g-m-win`), the two `git archive` tarballs, the gate runners, the candidate-verification output, the audit capture, scratch `TEMP`/`TMP` redirected to `.temp/run-tmp`, and the Playwright browser cache at `.temp/uno-u03-browsers` (regenerable).
- **Run-owned external scratch (exceptional, recorded):** `/home/sean/.uno-m05-04-run` in the WSL Linux filesystem — the two materialised candidate trees, their `node_modules`, the locally installed pnpm 11.6.0 CLI and the per-host gate logs. It exists outside the project because a Linux install cannot live on the Windows tree. **Removed at exit**, together with `node_modules`, the tarballs and the logs; zero run-owned residue retained.
- **Git operations:** normal fast-forward only; both candidates sit one commit above their bases; no force, no merge commit, no tag, no branch deletion, no rebase, no destructive operation. Two local `--amend`s occurred **before** publication, on unpublished candidate commits only, to keep each candidate a single commit; nothing published was rewritten.
- **Communication publication stays separate:** this report and the stream record publish on `seaop/communication`; candidate trees are never mixed into it. The MCA decision that authorised this run stays reachable at `bf0d459a5980ab79f9449afe7c2d2fc02f98d299:.docs/execution-report.md` and is pinned above.

## Remaining work and next handoff

Successor: **independent REV acceptance** of both candidates (attempt 1). Nothing is integrated; acceptance must be independent of this implementation. On acceptance, the separate MCA/Owner integration authority per target, the serialised integration, the hosted green, the digest, REV confirmation and the AUD/Join 1 gates remain outstanding.

```text
ROLE: REV
ACTION: Independent acceptance review of UNO-M05-04 r2 attempt 1 — both candidates
STREAM: S17 (record_revision 6, submitted-for-review)
REPO: https://github.com/provelopment/provelopment-foundation-uno
MODE: local-execution (an authorised local reporting workspace is required)
LOCAL: UNO-PERSISTENT (exact root in the private Owner dispatch)
COMM: this publication (exact SHA in the Owner return) | BASE: main@2843b41040d040178430241e054766ccd0bc05b3
NEUTRAL PIN: origin/template/neutral@bc09fd0869183fcda4ec772ef019eeda1490f061
CANDIDATES: wo/main-next@47f0734fde6b20dd60b99c95374b86c991859160 (parent 2843b41)
            wo/009-neutral-reconciliation@143551f1a0811a1d14f5415090281658a61281aa (parent bc09fd08)
MODEL RECOMMENDATION: glm-5.4:cloud (a different qualified family from the EX route)
ASSIGNMENT: .docs/assignments/UNO-M05-04.md | REPORT/HANDOFF: .docs/execution-report.md
Follow AGENTS.md, the REV role/procedure and the review-assurance skill. Check C1–C9, C15–C17 and C21
independently on the exact candidate objects; decide acceptance or bounded rework. Withhold integration
authority, audit and release.
```

## Owner progress report

**What I did.** I read the authority at the dispatch pin, confirmed that `main` and `template/neutral` had not moved, and built both candidates from their authorised bases. The **main candidate** `47f0734` changes exactly four paths: the `O6` one-line Vite provenance correction (`8.2.4` → `8.2.6`), and the three tests that were coupled to the demonstration's inventory, rewritten so the same bytes express the platform rule on any installation. The **neutral candidate** `143551f` carries the completed platform onto the starter at parity: 359 P1 paths with **359/359 blobs identical** to the main candidate, its own 12 `deployment/**` paths untouched, exactly the two neutral marks in `public/`, `.documents`/`.seaop` untouched and absent, and the single duplicate active `WO-STD-005` retired under Form A with the archived record proven unchanged at `fb7924fc…`. The demonstration's two SVG marks were retained and `O1`/`O4` were left as accepted, per your dispositions. Both candidates are published.

**Evidence.** The full 28-gate matrix ran green on both candidates on both hosts — **112 of 112 gate executions exit 0**, none skipped or weakened. The shared suite reports the identical `84` files and `2036` tests on both trees, so the starter genuinely runs the platform's own tests rather than a reduced set; the bootstrap governance gate, the architecture boundaries and the real-Chromium contact lifecycle all pass on both. The advisory feed was re-checked fresh: the only residual is the known development-only `minimatch` low advisory, unwaived, with zero high/critical and a clean production audit.

**What remains.** Independent REV acceptance of both candidates; then the separate integration authority per target, the serialised integration, the hosted two-host green on the integrated `main`, the reproducible digest, REV confirmation, and the independent M-05 corrective audit that together form Join 1.

**Spend, CI and authority effect.** No CI run was created: both pushed refs are outside the workflow's `[main, work/uno-assurance]` push trigger, so nothing was dispatched, re-run or cancelled and no hosted minute was spent. No deployment, hosting call, credential, dependency change, tag or branch deletion occurred, and no paid service was used. Nothing was integrated, accepted, closed, audited or released.







