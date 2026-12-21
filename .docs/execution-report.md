# MCA decision report - UNO-GOV-01 r1 attempt 1 accepted and preserved; integration deferred; bounded UNO-GOV-02 r1 dependency remediation directed and consumed records retired (S07)

## Run identity

- **Role / mode / scope:** MCA / direct-docs — authorised documentation only on `seaop/communication` via local Git: this decision report, `.docs/plan.md`, the S07 state record, the MCA-to-EP handoff, G11 retirement of consumed records, and the Owner-directed `.seaop` handoff-template and prompt-guidance update with its manifest hashes. No product, test, script, dependency, lockfile, workflow, build or deployment change; no integration, CI dispatch, release, deployment, tag, branch creation or deletion.
- **Authority:** Owner dispatch (ROLE: MCA, `UNO-GOV-01` post-acceptance decision, S07) pinned to `seaop/communication` @ `c2b472923d8b079e11072122b6e0631907a81844`; independent REV determination `.docs/execution-report.md` and `.docs/handoffs/HO-UNO-REV-MCA-GOV-01.md` at that publication; `AGENTS.md`; `.seaop/roles/mca.md`; `.seaop/procedures/mca.md`; the git-github, model-allocation and review-assurance skills; `.docs/project.md`; `.docs/architecture.md`; `.docs/plan.md`; `.docs/execution-plan.md` r7; subject order `.docs/assignments/UNO-GOV-01.md` r1; `.seaop/schemas/stream.schema.json`; `.seaop/templates/execution-report.md`; `.seaop/templates/handoff.md`.
- **Independence:** the accepted implementation determination was made by a separate REV session that authored none of the candidate, order or assignments. This run decides governance and sequencing only and re-performs no candidate verification; it neither self-approves nor re-opens the accepted review.
- **Workspace / report slot:** persistent checkout alias `UNO-PERSISTENT` (exact root only in the private Owner dispatch); report slot `.docs/execution-report.md`; this report replaces the REV report, which remains reachable at `c2b472923d8b079e11072122b6e0631907a81844:.docs/execution-report.md`.
- **Model route (recorded before the first write):** Owner-pinned qualified Ollama Cloud `deepseek-v4.1-flash:1214-cloud`, single pass; task capability high-impact governance decision and bounded remediation framing. Observable in this environment only as the agent-client session: no provider variable or local model list is exposed, so the actual serving route and tag are recorded as supplied by the Owner's client configuration. Entitlement and approved credits are as supplied by the Owner dispatch. No silent fallback, provider switch, paid processing or unapproved spend.
- **Environment / G08 class:** Windows; PowerShell 7.7.1; Node v26.13.1; pnpm 11.6.0; git 2.56.0.windows.3; repository `.gitattributes` `eol=lf`. Public / no active deployment: no workflow dispatch, pull request, schedule, release, deployment or paid processing; network use was limited to Git remote readback.
- **Pins verified at entry (observed):**
  - `seaop/communication` local `HEAD` and live `origin` tip equal `c2b472923d8b079e11072122b6e0631907a81844`, working tree clean; S07 at `record_revision` 5, `status: accepted`, `actor: MCA`, `candidate_sha: e9858c2cb1c7e349eb97ae417cb3a5f7a8018d8a`.
  - Remote heads read back live: `main` `0f615e3215df388f23aea536a7414efdad627f57`; `wo/main-next` `e9858c2cb1c7e349eb97ae417cb3a5f7a8018d8a`; `wo/008b-demo-header-verification` `baa2a351d49865ebcfa6b6b1e2c9649048b10273`.
  - `.seaop/manifest.json` version `0.9-pilot`, 32 listed files. Raw-byte SHA-256 verified for all 32 at `c2b4729` in an isolated run-owned extraction: 0 missing, 0 mismatched. Framework content is unaltered at entry.

## Outcome and work performed

**D1 — `UNO-GOV-01` r1 attempt 1 is accepted.** The independent REV determination is adopted: candidate `e9858c2cb1c7e349eb97ae417cb3a5f7a8018d8a` on `wo/main-next` satisfies review checks `V1`-`V6` and subject criteria `A1`-`A10` on exact evidence, including an independent re-run of the bootstrap, validator, architecture and Node 26 suites on the candidate tree. No rework is ordered and `UNO-M05-03` is not reopened.

**D2 — the accepted candidate is preserved and integration is deliberately deferred.** `e9858c2cb1c7e349eb97ae417cb3a5f7a8018d8a` is preserved unchanged on `wo/main-next` and must stay reachable: no rewrite, rebase, force-push or branch deletion. Integrating it alone would immediately fail the blocking dependency-audit steps of `verify-u01.yml` on `main`, leaving the integration target with a red mandatory gate. The Owner's direction — complete remediation and independent acceptance before integration — therefore governs: the remediation advances `wo/main-next` by normal fast-forward on top of `e9858c2`, so the accepted seven-path reconciliation remains its ancestor, and a single later integration authority promotes the final accepted tip carrying both scopes. Post-integration two-host green on `main` remains the integration gate.

**D3 — bounded remediation is ordered as `UNO-GOV-02` r1 (EP preparation).** EP prepares the assignment and the execution-plan revision for registry advisory `GHSA-p4f5-76q4-ffq7` under the binding envelope in `.docs/handoffs/HO-UNO-MCA-EP-GOV-02.md`: base `e9858c2…`, permitted writes exactly `package.json` and `pnpm-lock.yaml`, `vite` moved from the exact `8.2.4` pin to the minimum published patched release, no waiver, no suppression, no guard, test or workflow change, and the full blocking security gates re-verified on the exact candidate. EP owns decomposition and sequencing; the security-posture mechanism stays an MCA decision. No EX implementation starts before independent readiness and an explicit Owner dispatch.

**D4 — existing security controls and accepted product work are preserved.** The unwaived dependency posture (zero waiver entries in `pnpm-workspace.yaml`), the single `cross-spawn: "7.1.2"` repair override, the unfiltered full-graph guard `scripts/verify-u04-security-exception.mjs` with its declaration-baseline test, the strict production audit, the Node 26 security floor, both-host blocking steps and the absence of bypass markers stay exactly as accepted. The held accepted product `453383e046b54b494b03007d8fd7ad03930b97a1` and `wo/008b-demo-header-verification` at `baa2a351…` are untouched, and the M-05 product integration hold remains in force until `UNO-GOV-01` is integrated and separate integration authority is issued for the product. No advisory is waived, suppressed, ignored or reinterpreted in this decision.

**D5 — consumed records are retired under G11.** The accepted step's consumed operational records are deleted in this same transaction, all being reachable at `c2b472923d8b079e11072122b6e0631907a81844` (and prior commits) and pinned in this report and the new handoff: `.docs/assignments/UNO-GOV-01.md` r1, `.docs/assignments/UNO-GOV-01-REV.md` r1, `.docs/handoffs/HO-UNO-MCA-EX-GOV-01.md`, `.docs/handoffs/HO-UNO-EX-REV-GOV-01.md` and `.docs/handoffs/HO-UNO-REV-MCA-GOV-01.md`. The S07 record is replaced by the `UNO-GOV-02` record; the accepted determination survives by pin, not by a live archive. No completed checklist, register or cumulative log is created.

**D6 — Owner-directed prompt guidance updated.** `.seaop/templates/handoff.md` now requires `MODEL RECOMMENDATION: <recommended model tag>` in the Owner copy-paste dispatch, carrying only the recommended model tag, with a single instruction that Actor prompts stay concise, are carried by pinned paths and SHAs, and do not restate existing SEAOP rules. `.seaop/BOOTSTRAP.md` carries the same requirement for the bootstrap return dispatch. No existing SEAOP instruction is duplicated, the framework version stays `0.9-pilot`, and `.seaop/manifest.json` records the new raw-byte SHA-256 for both files.

## Changed paths and exact revisions

- **Product and technical refs:** none. `main`, `wo/main-next`, `wo/008b-demo-header-verification` and every other technical ref are unmodified; no dependency, lockfile, workflow or configuration file was edited. The accepted candidate remains `e9858c2cb1c7e349eb97ae417cb3a5f7a8018d8a`.
- **Communication (`seaop/communication`, parent `c2b472923d8b079e11072122b6e0631907a81844`; publication SHA read back and reported in the Owner return, not written here):**
  - Replaced: `.docs/execution-report.md` (this decision report); `.docs/state/streams/S07.yaml` (`record_revision` 5 to 6 with the previous value checked; `assignment` `UNO-GOV-02`; `gate: independent-readiness-review`; `status: authorised`; `actor: EP`; `base_sha` `e9858c2…`; `candidate_sha: null`; predecessors reduced to the still-needed pins).
  - Modified: `.docs/plan.md` (NEXT outcome and closing paragraph record the advisory repair obligation, the deliberate non-integration of the accepted candidate and the combined later promotion).
  - Added: `.docs/handoffs/HO-UNO-MCA-EP-GOV-02.md` (MCA-to-EP preparation handoff with the binding remediation envelope and a concise Owner dispatch).
  - Modified (framework): `.seaop/templates/handoff.md`, `.seaop/BOOTSTRAP.md`, `.seaop/manifest.json` (two updated hashes only).
  - Retired (G11 deletions): `.docs/assignments/UNO-GOV-01.md`, `.docs/assignments/UNO-GOV-01-REV.md`, `.docs/handoffs/HO-UNO-MCA-EX-GOV-01.md`, `.docs/handoffs/HO-UNO-EX-REV-GOV-01.md`, `.docs/handoffs/HO-UNO-REV-MCA-GOV-01.md`.
  - Untouched: `.docs/project.md`, `.docs/architecture.md`, `.docs/execution-plan.md` (EP-owned; revision 8 is EP's to write) and all other `.seaop/**` content.

## Acceptance criteria and verification evidence

This decision relies on the independent REV evidence and re-performs no product gate. Checks observed by this run:

| Check | Result | Evidence |
| --- | --- | --- |
| Dispatch validity and freshness | Met | Live `origin/seaop/communication` equals the pinned `c2b472923d8b079e11072122b6e0631907a81844`; S07 `record_revision` 5 `accepted` with `actor: MCA` matches the decision the record expects; no superseding assignment exists. |
| Accepted candidate preserved | Met | `git ls-remote origin refs/heads/wo/main-next` returns `e9858c2cb1c7e349eb97ae417cb3a5f7a8018d8a`; the ref is not rewritten, rebased or deleted by this run, and the remediation is required to fast-forward from it. |
| Framework manifest integrity at entry | Met | 32 listed files, exact case-sensitive inventory, raw-byte SHA-256 all matching at `c2b4729` (0 mismatches) from an isolated run-owned extraction. |
| Advisory facts used for the remediation envelope | Met (observed) | `package.json` pins `vite` `8.2.4` and `vitest` `4.1.12`; the lockfile resolves `vite@8.2.4` directly and beneath `vitest`; `@vitest/mocker@4.1.12` accepts `vite ^6.0.0 \|\| ^7.0.0 \|\| ^8.0.0`; the blocking audit steps are `pnpm audit --prod --audit-level high` and `pnpm audit --audit-level high`; `pnpm-workspace.yaml` declares zero waiver entries and the single `cross-spawn` repair override. |
| Framework and report hygiene after writing | Met | The two edited `.seaop` files and this report are pure LF (zero carriage-return bytes); manifest hashes recomputed from disk bytes equal the recorded values; no credential or private path written. |
| Single state increment | Met | One replacement only, `record_revision` 5 to 6, previous value read first; schema fields kept (`candidate_ref` present, `candidate_sha: null` permitted, `base_sha` a 40-hex object id, `actor: EP` allowed). |

**Not run:** no product test, lint, build, distribution, audit or security-guard command was executed by this decision, because MCA does not re-verify by re-running the candidate and doing so would add no authority; the independent REV evidence at `c2b4729` stands. No hosted CI, dependency change, remediation execution, integration, release, deployment or tag.

## Deviations, blockers and not-run checks

- **Model route not independently observable** in this environment (recorded above as supplied by the Owner's client configuration); the Owner may require the determination repeated on a route-verified model.
- **Hosted two-host CI still not run.** It follows only the later authorised integration to `main`; local Windows evidence plus the REV independent re-runs remain the current proof, so the Linux host proof stays a post-integration gate.
- **Integration target knowingly left with a red gate until remediation lands.** This is deliberate, not an omission: promoting `e9858c2…` alone would fail the blocking audit steps, so `main` stays untouched until the repaired tip is independently accepted.
- **Report slot replacement.** This report replaced the REV report in the canonical slot; the REV determination remains reachable at `c2b472923d8b079e11072122b6e0631907a81844:.docs/execution-report.md`.
- **Blockers:** none for this decision.

## Workspace, documentation parity and hygiene

- **Entry state:** `seaop/communication` clean at `c2b472923d8b079e11072122b6e0631907a81844`; `.temp/` empty; no non-sample local Git hook; the checkout was already on `seaop/communication`.
- **Scratch:** run-owned `.temp/mca-gov-01/` held the isolated manifest extraction and the report draft; both were removed before exit, and `.temp/` is empty afterwards. Every temp-capable process used the project scratch, so no run-owned path was created in the system temporary folder.
- **Git state at exit:** local `seaop/communication` parent is the pinned tip, with only the intended path set staged and committed; `main`, `wo/main-next`, `wo/008b-demo-header-verification`, local `template/neutral` and the prunable worktree registration were left exactly as found.
- **Documentation parity:** the publication changes only the `.docs` and `.seaop` paths listed above, all LF; remote readback of the ref and the exact file set is verified before the Owner return.

## Remaining work and next handoff

- **Stream S07:** `record_revision` 6, `assignment: UNO-GOV-02`, `status: authorised`, `actor: EP`, `revision: 1`, `attempt: 1`, `base_sha: e9858c2cb1c7e349eb97ae417cb3a5f7a8018d8a`, `candidate_sha: null`.
- **Next handoff:** `.docs/handoffs/HO-UNO-MCA-EP-GOV-02.md` — EP prepares `UNO-GOV-02` r1 and execution-plan revision 8 under the binding envelope, then submits both for independent REV readiness. EX implementation follows only after readiness acceptance and an explicit Owner dispatch.
- **Then:** EX remediation on `wo/main-next` fast-forwarded from `e9858c2…` (two permitted paths), REV independent acceptance, then a separate MCA integration authority naming the exact combined scope and requiring post-integration two-host green on `main`. Only after that integration does the first M-05 product integration become eligible.
- **Integration hold:** unchanged and active on `453383e046b54b494b03007d8fd7ad03930b97a1`. Nothing in this decision authorises implementation, integration, release, deployment, tagging, branch deletion or CI dispatch.



