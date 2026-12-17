# Execution report

## Run identity

- **Actor / assignment / stream / attempt:** EX / UNO-M05-01 r2 / stream S03 / attempt 1.
- **Mode, workspace, report slot:** local-only; workspace alias `UNO-PERSISTENT` (exact root private in Owner dispatch); canonical report slot `.docs/execution-report.md`; state `.docs/state/streams/S03.yaml` `record_revision` 1 at entry.
- **Authority:** Owner dispatch 17 Dec 2026, with independent readiness `05199dbae3f656bc265288367dd131b3366cb68d:.docs/execution-report.md` and MCA conditional authority `2295f1fc377f24d358cf52894a8eb4d7470e106b:.docs/execution-report.md`; receiving assignment `.docs/assignments/UNO-M05-01.md` r2; handoff `.docs/handoffs/HO-UNO-MCA-EX-M05.md`. Scope: publish exactly one remote ref at the pinned existing commit. No other technical action.
- **Entry state (observed):** checkout `seaop/communication` at `05199dbae3f656bc265288367dd131b3366cb68d`; clean tree; no stash. The pinned communication tip `942c6b730451fdd5dc61922fe4ded68993a4d639` was two commits ahead. Safely fast-forwarded with `git merge --ff-only origin/seaop/communication` (exit 0; 12 `.docs` paths, 57 insertions, 207 deletions). Framework pack validated at the new tip: 32/32 manifest SHA-256 values match disk bytes; tracked inventory 32 equals manifest inventory 32.
- **Code refs:** technical baseline `2d926f6acc1b41458f6a964f4bd8dcc7dd8c6aa1`; main `0f615e3215df388f23aea536a7414efdad627f57`; existing lineage / candidate `1b17c393cf167003d2bd2f3037123ee9b83f6344`; frozen product head `d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc`; target `refs/heads/wo/008b-demo-header-verification`.
- **Model route:** supplied by the dispatch: qualified Ollama Cloud `deepseek-v4.1-flash:1214-cloud`, routine single pass. The actual serving model and tag, account entitlement and credits are not observable in this session; no fallback or provider switch was requested or made.
- **Environment:** Windows; Git in the persistent checkout; Python 3.13 used for local-only screening; `gh` used for read-only GitHub metadata. No Node/pnpm product gate, install, build, test or validator was run (not authorised).

## Outcome and work performed

**Decision: PASSED all pre-push gates; the one authorised remote ref is published at the exact pinned commit `1b17c393cf167003d2bd2f3037123ee9b83f6344`.** No sensitive material was found and no deployment, paid or PR effect was observed.

Work performed:

1. Validated the dispatch, authority evidence, assignment r2, S03 state (revision 1) and pack manifest; fast-forwarded the persistent communication checkout to `942c6b7…`.
2. **M01-1 pre-checks:** local ref `wo/008b-demo-header-verification` = `1b17c393…`; `git status --porcelain` empty (exit 0); `git ls-remote origin` had no such ref; `git diff --name-only d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc 1b17c393cf167003d2bd2f3037123ee9b83f6344 -- . ':!.docs'` printed nothing (exit 0); both `git merge-base --is-ancestor` checks (baseline `2d926f6a…` and frozen product `d5537ab4…` into `1b17c393…`) exited 0.
3. **M01-1A full-history screening (local only, PASS; redacted):**
   - **Basis:** remote reachable tips actually advertised by `git ls-remote origin` — the six branch heads (`main`, `docs/mca-ia`, `seaop/communication`, `temp/audit-authorities-481bc5e`, `template/neutral`, `work/uno-assurance`) plus `refs/pull/1/head` `85793a59…` (verified an ancestor of the lineage). Newly reachable set computed by `git rev-list --objects 1b17c393… --not <all remote tips>`.
   - **Coverage:** 27 commits (verified count; strictly linear single-parent chain), 217 newly reachable objects = 27 commits + 125 trees + 65 blobs; 1,429,246 blob bytes; 37 unique paths (identical set to the 37-path net diff; no path was ever added then deleted, and all intermediate overwritten blob versions are included — e.g. 12 versions of `.docs/state-ledger.md`, 6 of `master-plan.md`, 5 of `M-05-demo-header.md`, 4 each of `WO-STD-008` and `EXEC-008-r0`). All 37 paths are mode 100644 at the tip; 0 binary blobs (65 text blobs: 47 `.md`, 10 `.ts`, 5 `.json`, 2 `.tsx`, 1 `.css`); no symlinks or executables; no signed commits.
   - **Methods:** every newly reachable commit object, message and author/committer metadata inspected; every one of the 65 blob versions decoded and scanned locally for credentials/tokens/keys, connection strings, private paths and IPs, email addresses, phone numbers, URL hosts, personal-data keywords and high-entropy tokens; filenames and tree modes checked; authored configuration/content and documentation diffs reviewed contextually. No content was transmitted to external scanners, services or model calls; external calls were limited to read-only GitHub metadata and the authorised Git operations.
   - **Results:** 0 private-key blocks, certificates, SSH keys, AWS keys, GitHub/Slack/OpenAI/Stripe/Google/Resend tokens, JWTs, bearer tokens or credentialed connection strings; 0 private IPs; 0 local Windows/Unix user paths; 0 sensitive-disclosure words; 0 payment/identity-document keywords. The single generic `token|secret|password` assignment hit is a TypeScript type annotation (`token: string`) in `src/core/i18n/uno-dictionary.ts`, not a value. 5 email occurrences (4 unique) are reserved `.example` placeholders. 3 phone values are demo placeholders/Ofcom drama ranges. 21 unique URL hosts are public documentation/standards/company sites or reserved `.example` domains; company domains and the donor repository reference already appear in published `main` history (`0f615e32…`). Commit metadata uses the same author/committer identity as published `main` history. One non-secret historical provider deployment identifier appears in historical governance evidence; it carries no credential or access.
   - **Verdict:** PASS. Screening coverage is complete; no unresolved suspect item.
4. **M01-1B trigger/deployment safety (PASS):** repository is public (`visibility: public`, not archived/disabled, no Pages); 0 open PRs (1 historical closed PR), 0 hooks, 0 deployments, 0 environments, 0 releases, 0 tags. The lineage tree contains only `.github/workflows/verify-u01.yml` and `verify-bootstrap.yml`; both restrict `push` to `branches: [main, work/uno-assurance]` and are read-only, with no schedule, release or deploy job; `pull_request` exists only if a PR is opened (none). `.github`, `package.json`, lockfile, `vercel.json`, `next.config.ts`, `.vercelignore` and `pnpm-workspace.yaml` are unchanged from the technical baseline. A third registered workflow (`live-evidence.yml`) exists only on `docs/mca-ia` and triggers only on push to that branch/path; it is absent from the lineage tree and cannot fire. G08 class remains **public / no active deployment** per the Owner-supplied Vercel suspension; the suspension was not independently checked (no provider access). GitHub-side evidence shows no deployment automation or hook.
5. **Publication:** `git push origin refs/heads/wo/008b-demo-header-verification:refs/heads/wo/008b-demo-header-verification` returned `* [new branch]` and exit 0; no force, tag, PR, deletion or other ref. Post-push: remote ref equals `1b17c393cf167003d2bd2f3037123ee9b83f6344`; fetched tree equals local tree `e785e48e7ff5cab322d83db3f621bdb7ba321c4e`; Actions runs total stayed 927 (0 for branch, 0 for SHA); commit status total 0; open PRs 0; deployments/hooks/releases/tags 0.
6. Wrote this report, the S03 transition (`record_revision` 2) and the REV handoff, then published them on `seaop/communication` by normal fast-forward.

## Changed paths and exact revisions

One local commit on `seaop/communication` with parent `942c6b730451fdd5dc61922fe4ded68993a4d639`; its exact SHA is read back and pinned in the Owner return (a commit cannot cite its own SHA).

- `.docs/execution-report.md`: this EX report replaces the empty template at `942c6b7…`; prior reports stay reachable at `2295f1fc…` (MCA authority) and `05199db…` (REV readiness).
- `.docs/state/streams/S03.yaml`: `status` `authorised` → `submitted-for-review`; `candidate_sha` `null` → `1b17c393cf167003d2bd2f3037123ee9b83f6344`; `actor` `EX` → `REV`; `next_action` `screen-and-publish-exact-lineage` → `independent-lineage-publication-review`; `record_revision` 1 → 2. Stream id, assignment, revision, milestone, predecessors, gate, candidate_ref, base_sha, target_ref, workspace and attempt unchanged; key set within `.seaop/schemas/stream.schema.json`.
- `.docs/handoffs/HO-UNO-EX-REV-M05.md`: new handoff to REV for the conditional receiving assignment `.docs/assignments/UNO-M05-01-REV.md`.

No other path was written, added, deleted or modified. No product/configuration/test/workflow path changed; no branch, tag, stash or worktree was created, pruned or deleted.

## Acceptance criteria and verification evidence

- **M01-1 PASS.** Recorded above: local ref exact; clean `git status --porcelain`; `git ls-remote origin` before push had no `wo/008b-demo-header-verification`; product identity diff empty (exit 0); ancestry checks exit 0.
- **M01-1A PASS.** Full-history screening recorded above with redacted coverage, methods and counts: 27 commits, 217 objects (27/125/65), 37 paths, 65 blob versions, 0 binary, 0 credential/secret/private-path hits, placeholders only, PASS; no sensitive value or private path disclosed.
- **M01-1B PASS.** Public repo; open PRs 0; hooks/deployments/environments/releases/tags 0; lineage workflows push-filtered to `main`/`work/uno-assurance`; third workflow only on `docs/mca-ia`; no deploy job; G08 public/no active deployment per Owner-supplied suspension, not independently checked.
- **M01-2 PASS.** `git ls-remote origin refs/heads/wo/008b-demo-header-verification` → `1b17c393cf167003d2bd2f3037123ee9b83f6344`.
- **M01-3 PASS.** Local tree `e785e48e7ff5cab322d83db3f621bdb7ba321c4e` equals the fetched remote ref's tree; fetched HEAD equals `1b17c393…`.
- **M01-4 PASS.** Actions runs total 927 before and 927 after; runs for the new branch 0; runs for the commit SHA 0; commit status total 0; no run observed.
- **M01-5 PASS.** Before/after `git ls-remote origin`: `main` `0f615e3215df388f23aea536a7414efdad627f57`, `docs/mca-ia` `f59e3a6b9a243b6ff2702ee527514caaa0bd65b0`, `template/neutral` `bc09fd0869183fcda4ec772ef019eeda1490f061`, `work/uno-assurance` `2d926f6acc1b41458f6a964f4bd8dcc7dd8c6aa1`, `temp/audit-authorities-481bc5e` `37fa0dfbd564896a8a16471c1a90b30a3d5b598c` and `refs/pull/1/head` `85793a594a5e4db201329c0d8f85c91c6d0d36f5` unchanged; the only new ref is `refs/heads/wo/008b-demo-header-verification` at `1b17c393…`; `seaop/communication` remains `942c6b7…` until this single authorised report/state/handoff commit advances it. No tag, no PR, no technical file changed.
- **M01-6 PASS.** This report, S03 `record_revision` 2 (`submitted-for-review`, actor REV, candidate SHA exact, `next_action: independent-lineage-publication-review`) and `.docs/handoffs/HO-UNO-EX-REV-M05.md` are committed together on `seaop/communication` by local Git; remote readback and persistent local parity were verified after publication (Owner return).

## Deviations, blockers and not-run checks

- **Deviations:** none from the authorised scope. Two local tooling notes: (1) an early object-metadata helper invoked `git cat-file` in a way that waited on stdin; the run-owned process tree was identified and stopped, other processes/workspaces were left untouched, and no repository file or ref was affected; (2) read-only GitHub metadata was queried with `gh api` (`GET` only) to confirm visibility, refs, PRs, hooks, deployments, environments, releases, tags, workflows and Actions-run counts. Neither changed any remote state.
- **Not run (by assignment):** every product gate, install, build, test, validator, CI dispatch, pull request, merge, deployment, release, DNS, credential, provider or spend action. No self-acceptance; no UNO-M05-02 activity.
- **Supplied, not independently verified:** Vercel deployment suspension (Owner-supplied; no provider access), actual serving model/tag/entitlement/credits, private workspace-root mapping.
- **Blockers:** none for this assignment. Next gate: independent REV review of this exact publication under `.docs/assignments/UNO-M05-01-REV.md`.

## Workspace, documentation parity and hygiene

- **Scratch:** created `.temp/ex-uno-m05-01/` inside the project `.temp/` for screening helpers/output; removed before publication. No system-temp file was created by this run.
- **Pre-existing ignored artefacts:** `.next/`, `node_modules/`, `next-env.d.ts`, `tsconfig.tsbuildinfo` remain untouched; local `main`, `template/neutral` drift and the prunable worktree registration were not touched.
- **Refs/worktrees:** no branch, tag, stash or worktree created/deleted except the one authorised remote ref; no force operation. `git status --porcelain` clean before the report commit.
- **Parity:** before publication the persistent checkout equalled `seaop/communication` at `942c6b7…`; post-publication remote/local parity is recorded in the Owner return.

## Remaining work and next handoff

Next: independent REV review of the exact published lineage ref under `.docs/assignments/UNO-M05-01-REV.md`, on Owner dispatch only, with handoff `.docs/handoffs/HO-UNO-EX-REV-M05.md`. S03 is `submitted-for-review` at `record_revision` 2. UNO-M05-02 must not commence until this review is accepted and fresh authority is issued. No closure, retirement, deletion or next-step dispatch was made by EX.

