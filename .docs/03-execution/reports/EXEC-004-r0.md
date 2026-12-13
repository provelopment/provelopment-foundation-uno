---
id: EXEC-004-r0
work_order: WO-STD-004
class: Standard
status: Submitted for Closure Review
milestone: M-02
branch: wo/004-gate2-full-regression-and-candidate-readiness
rework_cycle: 0
base_commit: d8c4df00f75431b53e366cd2ec2cf0b73d9af63a
head_commit: d8c4df00f75431b53e366cd2ec2cf0b73d9af63a
updated_by: EX-Tier3
---

# Execution Report — EXEC-004-r0

**Work Order:** `WO-STD-004` — Gate 2 Full Regression Verification & Live-Review Candidate Readiness
**Branch:** `wo/004-gate2-full-regression-and-candidate-readiness`, created **before any edit or commit** from the integrated `work/uno-assurance` closure head, per the `REV-003-P1` pre-flight condition.
**Scope:** verification only. Nothing under `src/**`, `tests/**`, `deployment/**`, `docs/**`, `scripts/**` or `.github/**` was modified; this report is the only added path.

> **Outcome:** all **20/20** Section 7 commands exited `0` on the integrated `M-02` candidate, at base `d8c4df00f75431b53e366cd2ec2cf0b73d9af63a`. The `src/**` content audit found zero bespoke per-Site CSS overrides and zero hardcoded demo identifiers. One pre-existing, out-of-scope working-tree mutation was found on arrival — a `REV`-owned archive frontmatter edit — and is disclosed in §5 rather than touched.

## 1. Pre-Flight and Identity

The `REV-003-P1` process condition required the work-order branch to exist **before** any file was created or committed, since the two preceding Executor runs both committed while the shared branch was checked out.

```text
$ git switch -c wo/004-gate2-full-regression-and-candidate-readiness d8c4df00f75431b53e366cd2ec2cf0b73d9af63a
$ git branch --show-current
wo/004-gate2-full-regression-and-candidate-readiness
$ git rev-parse HEAD
d8c4df00f75431b53e366cd2ec2cf0b73d9af63a
$ git rev-parse work/uno-assurance
d8c4df00f75431b53e366cd2ec2cf0b73d9af63a
```

The branch was confirmed as the current branch **before** the gate runner was written, and `work/uno-assurance` stayed at the same commit for the whole run — no `git switch -c`-after-commit correction was needed this time.

| Field | Value |
| --- | --- |
| Branch | `wo/004-gate2-full-regression-and-candidate-readiness` |
| Base commit (branch point, verification target) | `d8c4df00f75431b53e366cd2ec2cf0b73d9af63a` |
| Milestone baseline (`WO-STD-004` §2, for reference only) | `4398d606952a5f35033d18a14cf371b4c1e32b3c` |
| `work/uno-assurance` at run time | `d8c4df00f75431b53e366cd2ec2cf0b73d9af63a` (unmoved) |
| Report commit | the commit carrying this file; branch HEAD after it |

The two SHAs are deliberately different things: `4398d60` is the milestone baseline the work order traces to, `d8c4df0` is the integrated closure head the branch was cut from, per §6 and `REV-M02-stage3` condition 1.

## 2. `src/**` Content Audit (not name-only)

`REV-M02-stage3` condition 3 requires the anti-bespoke check to read **hunk content**, because a per-Site CSS override or a hardcoded demo identifier cannot be detected from a path list.

```text
$ git diff --stat e050c1a15f60b10476bd3b1f55c5f23e7da3a24d..HEAD -- src/
 src/app/(demo)/page.tsx                     |  44 ++-
 src/app/(site)/[...segments]/page.tsx       |  12 +-
 src/app/(site)/[...segments]/site-shell.tsx |  32 +-
 src/app/globals.css                         | 446 +++++++++++++++++++++++-----
 src/application/plan-uno-site-switch.ts     | 123 ++++++++
 src/components/uno-site-shell.tsx           | 107 +++++--
 src/config/uno-serving.ts                   | 190 ++++++++++++
 src/core/i18n/uno-dictionary.ts             |  63 +++-
 8 files changed, 910 insertions(+), 107 deletions(-)
```

**Check 1 — hardcoded demo identifiers.** Every added line in that diff was scanned case-insensitively for `cleaning`, `landscapes`, `ashcombe`, `london`, `toronto`, `sydney`, `new-york`, `los-angeles`, `demo-1`, `demo-2`:

```text
$ git diff e050c1a1..HEAD -- src/ > src-diff.txt      # 67,877 bytes, 8 files
$ Select-String src-diff.txt -Pattern '^\+[^+].*(cleaning|landscapes|ashcombe|london|toronto|sydney|new-york|los-angeles|demo-1|demo-2)' -CaseSensitive:$false
(no matches)
$ Select-String src-diff.txt -Pattern 'cleaning|landscapes|ashcombe|london|demo-1|demo-2' -CaseSensitive:$false   # whole diff, added *and* removed
(0 matches)
```

The scan was proven live against the same file with a control token (`uno-` → 216 matches), so the zero is a real absence and not a broken pattern. The locale literals `en-001`, `en-GB`, `en-US`, `en-AU`, `en-CA` were scanned the same way: **zero** added occurrences — locale values reach the runtime through the declared EFS data, never through `src/**`.

**Check 2 — bespoke per-Site CSS.** Every selector added to `src/app/globals.css` was extracted (`+…{` lines) and reviewed by hand. All 33 are structural or compositional, keyed on declared state rather than on a Site:

- `data-*` state: `.uno-nav[data-variant="bar"]`, `.uno-frame[data-nav="bar"]`, `.uno-rail[data-state="expanded"]`, `.uno-sites__panel a[aria-current="true"]`, `.uno-json-action[data-uno-variant="primary"|"secondary"|"link"]`;
- component and container queries: `.uno-sites`, `.uno-sites__summary`, `.uno-sites__panel`, `.uno-page-head`, `.uno-page-head__title`, `.uno-page-head__lede`, `.uno-actions--list`, `.uno-json-table-lede`, `@container uno-sections (min-width: 40rem|56rem)`;
- element-level, site-neutral rhythm: `main { padding-block: clamp(2rem, 4.5vw, 3.5rem); }`, whose own comment states the reason (a `wide` Page would otherwise begin flush against the header rule) and which applies to every Site equally.

No selector contains a demo name, a facet/site id, a path prefix, an `:nth-child` keyed to a fixed position, or a `:has()` chain whose argument names a demo. **Result: PASS** — zero bespoke per-Site overrides, zero hardcoded demo identifiers.


## 3. The Twenty-Command Verification Matrix

Every command was executed sequentially in one uninterrupted run on branch `wo/004-…` at `d8c4df0`, with `$env:PLAYWRIGHT_BROWSERS_PATH = ".temp/uno-u03-browsers"` set in the shell before the run (PowerShell 5.1-compatible syntax, per `REV-M02-stage3` condition 2). Each row's log is the untouched stdout+stderr of that command.

| # | Command | Exit | Raw summary |
| --- | --- | --- | --- |
| 01 | `pnpm test:bootstrap` | **0** | `verify-bootstrap: OK - 19 required files present, 8 governance directories verified, licence verified, scratch/worktree exclusions confirmed, no legacy .documents/ or Hub/Spoke data, no credential or private-path leaks.` (node:test `fail 0`) |
| 02 | `pnpm test:architecture` | **0** | `pass 24`, `fail 0`, `duration_ms 170.6703` |
| 03 | `node --test tests/deployment/node26-security-floor.test.mjs` | **0** | `pass 31`, `fail 0`, `duration_ms 89.9665` |
| 04 | `node --test tests/deployment/u04-security-exception.test.mjs` | **0** | `pass 21`, `fail 0`, `duration_ms 66.3869` |
| 05 | `node scripts/verify-u04-security-exception.mjs` | **0** | `result: ACCEPTED (unwaived posture: no waiver, zero HIGH/critical, clean strict production audit)`; isolated full-graph `{"high":0,"critical":0}` and strict production audit `{"high":0,"critical":0}` |
| 06 | `pnpm test:boundaries` | **0** | `boundary check: 177 files, 516 resolved edges, 0 violations` |
| 07 | `pnpm lint` | **0** | `eslint .` — no findings |
| 08 | `pnpm typecheck` | **0** | `tsc --noEmit` — no findings |
| 09 | `pnpm test` | **0** | `Test Files 83 passed (83)`, `Tests 2007 passed (2007)`, `Duration 26.71s` |
| 10 | `pnpm build` | **0** | `✓ Compiled successfully in 471ms`, `✓ Generating static pages using 19 workers (3/3) in 681ms` |
| 11 | `pnpm test:bundle:privacy` | **0** | `result: PASS (no environment name, credential, private address or operator destination in the client bundle)`; `fail 0` |
| 12 | `node scripts/verify-u07-function-inputs.mjs` | **0** | `verify-u07-function-inputs: 6 passed, 0 failed` (sitemap 3/3, owned-media 4/4 inputs carried) |
| 13 | `pnpm test:docs` | **0** | `pass 4`, `fail 0`, `duration_ms 69.9846` |
| 14 | `pnpm test:providers` | **0** | `verify-r1-provider-contracts: 113 passed, 0 failed` (incl. `R1_SECRET` no token/url in any reported outcome) |
| 15 | `node --test tests/deployment/u05-integration-wiring.test.mjs` | **0** | `pass 3`, `fail 0`, `duration_ms 92.4274` |
| 16 | `node --test tests/deployment/u05-lifecycle-contract.test.mjs` | **0** | `pass 2`, `fail 0`, `duration_ms 63.4316` |
| 17 | `pnpm test:http` | **0** | `verify-u01-http: 758 passed, 0 failed`, `verify-u01-http: OK - the English demonstration page served correctly over real HTTP.` |
| 18 | `pnpm test:contact` | **0** | `verify-u05-request-integrity: 40 passed, 0 failed` |
| 19 | `pnpm test:extension` | **0** | `verify-u04-module-extension: 53 passed, 0 failed` |
| 20 | `pnpm test:contact:states` | **0** | `verify-u05-enabled-states: 97 passed, 0 failed` |

**20 / 20 exit `0`.** The matrix exercised 23 bootstrap + 24 architecture + 31 + 21 + 6 security-exception + 177-file/516-edge boundary graph + 2007 unit + 4 docs + 113 provider + 3 + 2 contact-wiring + 758 HTTP + 40 request-integrity + 53 extension + 97 enabled-state assertions. No command exited non-zero, so no Section 14 escalation is required and nothing was patched.

### Raw closing output of the four long-running gates

```text
17  PASS  server stayed up for the whole run
    PASS  loopback port released after shutdown
    verify-u01-http: 758 passed, 0 failed
    verify-u01-http: OK - the English demonstration page served correctly over real HTTP.

18  PASS  C3_CONCURRENCY every slot is released again, so the endpoint recovers by itself
    PASS  C3_TRUST an authorized submission without trusted address information is accepted, and shares one bucket
    PASS  C3_TRUST the shared bucket is the addressless one: a caller that states an address is unaffected
    verify-u05-request-integrity: 40 passed, 0 failed

19  PASS  HTTP (committed) the committed entry root is served
    PASS  HTTP (committed) the fixture route is gone with the restored declarations
    PASS  HTTP (committed) the withdrawn capability is never drawn
    verify-u04-module-extension: 53 passed, 0 failed

20  PASS  U05_RESTORE the presentation is byte-identical after the enabled runs
    PASS  U05_RESTORE the restored configuration renders no live form
    PASS  U05_RESTORE the restored configuration states delivery is off
    verify-u05-enabled-states: 97 passed, 0 failed
```

Gates 19 and 20 temporarily rewrite declarations to exercise the extension and enabled-contact paths, then restore them. Their own `U05_RESTORE` assertions require the restored presentation to be byte-identical, and the repository confirms it independently: after the full matrix the only tracked change in the working tree is the pre-existing archive edit disclosed in §5 — **zero** `deployment/` or `src/` residue.


## 4. Deliverable Integrity for Gate 2

- **No transmitting integration was enabled.** Contact delivery remained OFF for the whole matrix; the enabled states were exercised only inside gate 20's sandboxed rewrite, and that gate proves the restored configuration renders no live form and states delivery is off.
- **No push, tag, deployment or Vercel trigger.** No `git push`, `git tag`, `vercel` or DNS action was taken; no credential was read or written; no destination outside loopback was contacted.
- **No destructive Git operation.** No `reset --hard`, no force-push, no worktree, no submodule action, no branch deletion.
- **Read-only scope respected.** `git status --short` after the full matrix shows no modification to any file under `src/**`, `tests/**`, `deployment/**`, `docs/**` or `scripts/**`.
- **Candidate readiness signal.** A clean `next build`, a 758-assertion HTTP sweep across all nine Sites, a privacy-clean client bundle and a zero-violation boundary graph are the evidence Gate 2 Audit needs; every figure here is re-derivable by re-running the same twenty commands at `d8c4df0`.

## 5. Pre-Existing Working-Tree Mutation (Disclosure, Out of Scope)

The work order's starting condition asks for a clean working tree. On arrival the tree was **not** clean: one path was already modified, and it was not created by this work order.

```text
$ git status --short                      # first command of this run, before the branch existed
 M .docs/02-work-orders/archive/WO-STD-003-secondary-demo-page-families-and-composition.md
```

```text
$ git diff -- .docs/02-work-orders/archive/WO-STD-003-...md
@@ -1,11 +1,11 @@
 id: WO-STD-003
 class: Standard
-status: Approved with Conditions
+status: Closed
 milestone: M-02
 branch: wo/003-secondary-demo-page-families-and-composition
 rework_cycle: 0
-base_commit: 4398d606952a5f35033d18a14cf371b4c1e32b3c
+base_commit: cb5c07ff4204588677bab79b28b7aaab1a2c4932
 updated_by: REV-Tier2
```

**What it is.** `REV-003-r0` §4 states that `WO-STD-003` was archived with `status: Closed` and that the archived document mirrors the review report. The archive file's frontmatter correction was made but never committed: the closure commit `d8c4df0` moved the file into `.docs/02-work-orders/archive/` while it still read `status: Approved with Conditions` and `base_commit: 4398d60`. The working copy holds the intended values.

**Why it was left untouched.** It is a `REV`-owned artefact under `.docs/02-work-orders/archive/`, which `WO-STD-004` §5 does not whitelist and §8 forbids modifying. Committing it would be an Executor writing another role's closure record; discarding it would destroy the Reviewer's intended correction. Neither is mine to do, so the diff is preserved verbatim and escalated here.

**Impact on this work order: `none`.**

- It is a Markdown governance record excluded from CI triggers and from deployment packaging.
- No command in the Section 7 matrix reads it: the matrix passed **20/20** with the mutation present, and `pnpm test:bootstrap` — which validates `.docs` structure, required files and leak scanning — reported `verify-bootstrap: OK`.
- Acceptance criterion §9 asks for a tree "clean aside from `EXEC-004-r0.md`". That cannot be literally satisfied while this pre-existing mutation stands; the achievable and reported state is *exactly one `REV`-owned modification plus this report*, itemised above.


## 6. Workspace Hygiene and Git Evidence

**`.temp/` state.** `.temp/uno-u03-browsers` was preserved untouched for the whole run (the Chromium cache used by gates 19 and 20); it is the only `.temp/` entry this work order is required to keep. The runner script and the twenty per-gate logs it produced were the only files this run created, and they were deleted before submission.

```text
$ git status --ignored -- .temp
!! .temp/

$ Test-Path .temp/uno-u03-browsers
True
```

`.temp/` is ignored wholesale by the repository, so `git status --short` never lists it; the ignored-state query above is the precise answer to §7.3. Run-created residue inside it: **zero** (`wo004-gates.ps1` and `.temp/wo004/` removed).

**Working tree at submission.**

```text
# during verification, before this report existed
 M .docs/02-work-orders/archive/WO-STD-003-secondary-demo-page-families-and-composition.md
?? .docs/03-execution/reports/EXEC-004-r0.md

# at submission, this report committed on the branch
 M .docs/02-work-orders/archive/WO-STD-003-secondary-demo-page-families-and-composition.md   # pre-existing, §5
```

The archive mutation from §5 is the **only** tracked change on the tree. Nothing else is modified, staged or untracked.

**Commit range.** `git diff --name-only d8c4df00f75431b53e366cd2ec2cf0b73d9af63a..HEAD` returns **no paths** at the verification target — the base commit *is* the verified code state, so a verification-only work order adds no code — and exactly one path once this report is committed:

```text
.docs/03-execution/reports/EXEC-004-r0.md
```

That is the strongest available form of the §5 boundary: the entire M-02 candidate was audited at one immutable commit, and this branch changes nothing except its own dossier.

## 7. NEXT-AGENT HANDOFF

```markdown
### NEXT-AGENT HANDOFF
* **Current Stage:** Stage 4: Verification (complete — 20/20 gates exit 0)
* **Target Role:** Reviewer (REV - Tier 2)
* **Active Work Order:** WO-STD-004-gate2-full-regression-and-candidate-readiness
* **Target Branch:** wo/004-gate2-full-regression-and-candidate-readiness
* **Base Commit SHA:** d8c4df00f75431b53e366cd2ec2cf0b73d9af63a
* **Head Commit SHA:** d8c4df00f75431b53e366cd2ec2cf0b73d9af63a (verified code state; branch HEAD adds only `.docs/03-execution/reports/EXEC-004-r0.md`)
* **Artefacts Produced:**
  * `.docs/03-execution/reports/EXEC-004-r0.md` — the only added path; zero `src/**`, `tests/**`, `deployment/**`, `docs/**`, `scripts/**` or `.github/**` changes
* **Local Verification Status:**
  * 20 / 20 Section 7 commands: PASS (exit 0) — `test:bootstrap` 23 + verify OK; `test:architecture` 24; node26-security-floor 31; u04-security-exception 21; verify-u04-exception ACCEPTED (no waiver, zero HIGH/critical); `test:boundaries` 177 files / 516 edges / 0 violations; `lint` clean; `typecheck` clean; `test` 83 files / 2007 tests; `build` compiled; `test:bundle:privacy` PASS; verify-u07-function-inputs 6; `test:docs` 4; `test:providers` 113; u05-integration-wiring 3; u05-lifecycle-contract 2; `test:http` 758; `test:contact` 40; `test:extension` 53; `test:contact:states` 97
  * `src/**` content audit: PASS — zero hardcoded demo identifiers in added lines (control token proven), zero bespoke per-Site CSS selectors
  * `.temp/`: `.temp/uno-u03-browsers` preserved, zero run-created residue, `git status --ignored -- .temp` -> `!! .temp/`
* **Required Next Action:** Execute Stage 5 Closure Review of `WO-STD-004`: re-derive the boundary with `git diff --name-only d8c4df00f75431b53e366cd2ec2cf0b73d9af63a..HEAD` (expect only `EXEC-004-r0.md`), spot-check the `src/**` hunk audit in §2 against `git diff e050c1a1..HEAD -- src/`, confirm the 20/20 exit ledger, then (a) **resolve `REV-003`'s uncommitted archive correction** disclosed in §5 by committing the `WO-STD-003` frontmatter as part of your own archive/ledger action, and (b) on `Closed`, archive `WO-STD-004`, update `.docs/state-ledger.md`, fast-forward merge this branch, and hand off to Auditor (AUD - Tier 1) for the **Gate 2 Audit** of the integrated M-02 candidate at the sealed closure head.
```

**Recommended resolution (Reviewer, at Stage 5 of this work order).** Commit the two-line frontmatter correction as part of `REV-004-r0`'s own archive/ledger action, so the archived `WO-STD-003` matches the review report that closed it. It should not be folded into the Executor commit.
