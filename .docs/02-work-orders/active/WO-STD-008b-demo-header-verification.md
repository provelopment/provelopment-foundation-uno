---
id: WO-STD-008b
class: Standard
status: Draft
milestone: M-05
branch: wo/008b-demo-header-verification
rework_cycle: 0
base_commit: 4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda
updated_by: EP-Tier2
---

# WO-STD-008b: Independent verification of unchanged WO-STD-008

## 1. Identification

- **Work-Order ID:** `WO-STD-008b`
- **Title:** Independent verification of unchanged `WO-STD-008` (evidence only)
- **Class:** `Standard`
- **Target Milestone:** `M-05`
- **Assignee Tier:** `EX-Tier3` (fresh session, independent of the `WO-STD-008` executor)
- **Branch Name:** `wo/008b-demo-header-verification`

### 1.1 EP class determination (confirmed, not proposed)

The [MCA Stage 5 disposition](../../00-master-plan/milestones/M-05-demo-header.md#mca-stage-5-disposition--2026-12-16) left the class open: `WO-LTW-008b` only if EP establishes low risk under [procedure §5.1](../../operating-procedure.md#51-work-order-classes); otherwise Standard. **EP confirms Standard.** Reasons, from §5.1's own wording:

- §5.1 assigns Lightweight to "documentation typo fixes, isolated copy updates, static styles". This order's deliverable is a rendered browser-evidence matrix across three widths and two script modes, with keyboard activation and history observation against a live loopback server. None of those is a copy or style edit.
- §5.1 gives Lightweight five core fields and optional Stage 3. A five-field order cannot carry the exact committed-path whitelist, the four required keyboard observations, the per-cell evidence columns and the count reconciliation this task depends on. The MCA requires 14 sections and independent Stage 3 approval "either way", so a Lightweight label would carry no procedural saving while understating consequence.
- The consequence is High, not Low: this report is the sole evidence basis for REV's Stage 5 reassessment of an Escalated Standard order. A wrong observation set either closes `008` on insufficient proof or fails an accepted implementation.

The identifier therefore follows §5.1's Standard format: `WO-STD-008b`. The Master Plan's working name (`008b`) and proposed branch slug (`wo/008b-demo-header-verification`) are retained unchanged.

### 1.2 Identifier reservation record

`008b` was unreserved before this order. Verified on `4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda` (2026-12-16) before drafting:

- `git for-each-ref` over `refs/heads`, `refs/remotes` and `refs/tags`: no `008b` or `demo-header-verification` reference. Zero tags. `git ls-remote origin` advertises only `main`, `docs/mca-ia`, `template/neutral`, `work/uno-assurance` and `temp/audit-authorities-481bc5e`.
- Queue and archive: `.docs/02-work-orders/active/` holds only `WO-STD-008-demo-header.md`; `.docs/02-work-orders/archive/` holds no `008b` entry.
- Pull requests, all states (`gh api --paginate .../pulls?state=all`, 1 PR total): no `008b` or `demo-header-verification` match.
- History: no `.docs/` path containing `008b` or `demo-header-verification` was ever added on any ref; no commit subject or `-G` match outside the MCA ruling and the Stage 2 planning review that name the *proposal*.


## 2. Traceability

- **Parent Milestone:** [`.docs/00-master-plan/milestones/M-05-demo-header.md`](../../00-master-plan/milestones/M-05-demo-header.md) — "Separate verification order — EP to specify, not dispatch" and "Closure sequence".
- **Governing disposition:** [MCA Stage 5 disposition, 2026-12-16](../../00-master-plan/milestones/M-05-demo-header.md#mca-stage-5-disposition--2026-12-16).
- **Master Plan:** [`.docs/00-master-plan/master-plan.md`](../../00-master-plan/master-plan.md) — burn-down items 2 and 5.
- **Related ADRs:** [ADR-004](../../01-architecture/adrs/ADR-004-demo-presentation-authority.md) (presentation authority — accepted, unchanged here); [ADR-002](../../01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md) (neutral sync invariants — unchanged).
- **Verified subject order:** [`.docs/02-work-orders/active/WO-STD-008-demo-header.md`](WO-STD-008-demo-header.md) — **read-only for this order**.
- **Verified SHAs:**
  - `008` governance base: `0b624315f492a6cda14b52f424cead4b0bd2c0e7`
  - Frozen implementation head (product tree under verification): `d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc`
  - Escalation base named by REV: `4b92184fdae1aed19b59bd4498643573d580f800`
  - Governance base of this order: `4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda`
- **Prior evidence (read-only; never edited by this order):** [`.docs/03-execution/reports/EXEC-008-r0.md`](../../03-execution/reports/EXEC-008-r0.md); [`.docs/04-reviews/reports/REV-008-r0.md`](../../04-reviews/reports/REV-008-r0.md); [`.docs/04-reviews/reports/REV-008-r1.md`](../../04-reviews/reports/REV-008-r1.md).
- **Lineage proven before drafting:** `git merge-base --is-ancestor` returns 0 for `0b62431→d5537ab`, `d5537ab→4b92184`, `4b92184→4e5b57e`. `git diff --name-only d5537ab 4e5b57e` lists exactly five paths, all governance: `master-plan.md`, `milestones/M-05-demo-header.md`, `active/WO-STD-008-demo-header.md`, `04-reviews/reports/REV-008-r1.md`, `state-ledger.md`. No product, configuration, test or deployment path differs between the frozen implementation and this base.
- **New report path reserved by this order:** `.docs/03-execution/reports/EXEC-008b-r0.md`.

## 3. Objective

Produce independent, reproducible browser and gate evidence on the unchanged `d5537ab` product tree that closes the three evidence defects the MCA identified — the four missing Facet/Site keyboard activations, the unreconciled §9.5 case count, and the missing per-case navigation and Back records — without altering any product code, configuration, test, earlier order, earlier report or ledger entry.

## 4. Background

`WO-STD-008` is Escalated on evidence, not on a demonstrated implementation defect. [REV-008-r1](../../04-reviews/reports/REV-008-r1.md) found a chronology error and two evidence gaps and halted the branch at rework cycle 1. The MCA declined a second EX attempt on `008` and ordered a separate report-only verification order instead, with the accepted product contract preserved exactly as built: canonical locale-addressed evaluation, London `offerings` authored as **Services**, `[[...target]]` routed through `planUnoServingPage`.

Three defects must be closed, and only these:

1. **Keyboard (§8.11/§7.3).** `EXEC-008-r0` §8.6 records focus traversal and Enter/Space committing the **Page** field on `/demo-2/en-001` (Cleaning Home → About). It records no key committing a **Facet** or a **Site** choice. Tab stops, shared markup and the earlier direct `POST` examples do not establish those observations. Static Language has no activation requirement.
2. **Count (§9.5/§10).** §8.5 claims "102 cases, none unrun" and "54/54 canonical" (nine addresses × six). It lists **eight** canonical rows, which is 48 cells. Eight literal starts × six = 48. The enumerated total is therefore **96**, not 102. Six root cases (`/`) are a 200 directory with no controls and no notice; they cannot be counted as canonical notice-bearing renders, and `/` must not be double-counted.
3. **Per-cell proof (§9.5/§10).** §8.7 covers one interaction at one width in one script mode (Cleaning Home → About, 360 px, scripting off). The order requires, per applicable case, first navigation request and status, redirect chain, final URL, and observed Back URL and restored state. Initial loads across widths and script modes are not history tests, and §8.7 shows the restored **About** selection on Home — which must be recorded as observed, not assumed to reset.

The MCA's authority correction carries forward verbatim: the Owner ratified the result **after** the `d85e57f` resolver change and initial probes; §8.0 is evidence of ratification, not advance permission. REV's §8.14 acceptance stands unchanged: five stripped renders, and the *existing neutral tests* passing unchanged, with the inventory-dependent planner suite not loading (83/84 with the environment cleared). That is not a green stripped full suite and no fixture fix is ordered.

This order deliberately excludes: any product, configuration, test, style, content or deployment change; any re-execution of `008`; any edit to `WO-STD-008`, `EXEC-008-r0` or `REV-008-r0/r1`; the ledger; `008a` (blocked until REV closes `008`); and the Stage 6–7 corrective audit.

## 5. Scope Boundary

This is a report-only order. **Exactly one path may be created by EX:**

- `.docs/03-execution/reports/EXEC-008b-r0.md`

Everything else is forbidden, including — explicitly and without exception:

- every product, configuration, content, dictionary, asset, style, route, proxy and deployment path (`src/**`, `deployment/**`, `public/**`, `tests/**`, `scripts/**`, `next.config.*`, `package.json`, `pnpm-lock.yaml`, `OPERATIONS.md`, `docs/**`);
- this order file, `WO-STD-008-demo-header.md`, `.docs/00-master-plan/**`, `.docs/01-architecture/**`, `.docs/state-ledger.md`, `.docs/02-work-orders/archive/**`, `.docs/04-reviews/**`, `.docs/05-audits/**`;
- the prior `008` reports — `EXEC-008-r0.md`, `REV-008-r0.md`, `REV-008-r1.md`. Corrections to earlier evidence are made **only** by stating the correction in the new report and cross-referencing the earlier one; prior files are never rewritten.

`.temp/` is permitted for scratch (screenshots, logs, scripts) but is `.gitignore`d, is never committed, and must be empty at submission.

## 6. Starting Conditions

- Repository `provelopment/provelopment-foundation-uno`, inside `<project-root>`.
- `git status --porcelain` empty; branch `wo/008b-demo-header-verification` checked out. `HEAD` must be the **EP planning commit** that contains this order — record it with `git log -1 --format=%H -- .docs/02-work-orders/active/WO-STD-008b-demo-header-verification.md`. Its parent is `4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda`, and `git diff --name-only 4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda..HEAD` lists this order file and nothing else. If `HEAD` is any other commit, stop and report — do not rebase, reset or force.
- `git merge-base --is-ancestor 4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda HEAD` and `git merge-base --is-ancestor d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc HEAD` both exit 0.
- **Pre-test product identity check:** `git diff --name-only d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc..HEAD -- . ':!.docs'` prints **nothing**. Record the command, its empty output and the exit code. A non-empty result stops the order before any browser work and escalates to MCA.
- Branch state: `git switch -c wo/008b-demo-header-verification 4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda` if the local branch is absent; the branch is unpushed and stays unpushed.
- Tooling already present at this base: Node.js 26.x, pnpm 11.6.0, Next.js 16.4.6, Playwright 1.65.1 as a dev dependency. **No dependency may be added, removed or upgraded**; no lockfile change.
- A fresh EX session that has never executed `WO-STD-008`. Prior `008` terminal state is not carried over.
- `UNO_CANONICAL_ORIGIN` must be **unset** in the shell that runs the unit and docs gates (see §7.1). If it is set from an earlier loopback run it overrides the declaration's reserved origin and five suites fail for an unrelated reason.
- No live deployment is required or permitted as an evidence source. Every rendered observation is taken from a loopback server on the local tree.

## 7. Instructions

Run everything in this order. Paste raw command output; never summarise a gate, never retype a value you did not observe.

**7.1 Gates first, on the untouched tree**

1. In a shell with `UNO_CANONICAL_ORIGIN` **unset** (verify with `Get-ChildItem Env:UNO_CANONICAL_ORIGIN` and record that it is absent), run and record the exit code of each: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:bootstrap`, `pnpm test:architecture`, `pnpm test:boundaries`, `pnpm test:docs`, `pnpm test:http`.
2. Run `git grep -n -iE "isDemo|showNotice|demoMode" -- src/` and record its (expected empty) output and exit code.
3. Record `git status --porcelain`, `git log --oneline -5` and `git diff --stat d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc..HEAD -- . ':!.docs'`.
4. If any gate fails, stop. A failing gate on a tree you have not modified is an MCA escalation, not a repair task.

**7.2 Loopback server**

1. Start the built app bound to loopback only: `pnpm exec next start -H 127.0.0.1 -p <free-port>` with `UNO_CANONICAL_ORIGIN=http://127.0.0.1:<free-port>` set for that process only. Record the port.
2. Confirm `GET /` answers 200 from loopback before continuing.
3. No request may leave `127.0.0.1`. Transmissions stay off; no provider, telemetry, DNS, deployment or external fixture.

**7.3 The four missing keyboard observations (closes §8.11)**

Use `/demo-1-london/en-gb/offerings`, which is the page that renders **both** the Facet and the Site `<select>`. Scripting on, one width (state which; 1280 px unless a reason is recorded). Keyboard only — no pointer interaction with any control.

Record four rows, each in its own fresh context:

| # | Field | Key | Recorded |
| --- | --- | --- | --- |
| K1 | Facet | Enter | focus before the key, key, chosen option label, chosen option's own recorded destination, actual navigation, final URL, final Facet selection, HTTP status, notice present |
| K2 | Facet | Space | as K1 |
| K3 | Site | Enter | as K1, plus final Site selection |
| K4 | Site | Space | as K3 |

- Move the `<select>` value with `ArrowDown` only, then `Tab` to **that field's own submit control**, then send the key. Record the focused element's accessible name with each row — it must be the Facet control for K1/K2 and the Site control for K3/K4.
- The expected destination is whatever the chosen option itself declares; read it from the option, do not assert an assumed URL. Navigation must equal that value, answer 200, and the resulting page must show the corresponding selection and that Site's exact authored notice.
- Also record, once, that the four controls appear in visual, DOM and tab order (Facet, Site, Page, Language) with Language a static non-focusable value, and that tabbing continues out of the row and back with `Shift+Tab` without a trap.
- **Preserve the existing Page evidence.** Re-run Cleaning Home → About (`/demo-2/en-001`, Page field, Enter and Space, its own submit control) and record the two rows again, or cite `EXEC-008-r0` §8.6 by file and line for those two rows. Do not delete, restate differently or "improve" that evidence.

**7.4 Case-count reconciliation (closes §9.5/§10)**

Reproduce `EXEC-008-r0` §8.5's two enumeration blocks and count them yourself; do not carry the stated totals forward.

| Block | Rows actually listed | Cells per row | Cells |
| --- | --- | --- | --- |
| Literal §9.5 starts | 8 (`/`, `/germany/`, `/project/`, `/demo-1/`, `/demo-1-london/offerings`, `/demo-1/about`, `/demo-2/`, `/demo-2/about`) | 3 widths × 2 script modes = 6 | 48 |
| Canonical rows | 8 (`/germany/en-001`, `/project/en-001`, `/demo-1/en-001`, `/demo-1-london/en-gb/offerings`, `/demo-1/en-001/about`, `/demo-1/en-001/contact`, `/demo-2/en-001`, `/demo-2/en-001/about`) | 6 | 48 |
| **Enumerated total** | | | **96** |

- Of the 48 literal cells, six are `/` (a 200 directory with no controls and no notice) and **42 are refusals** — direct 404, or 308→404 to the bare prefix. A refusal is not a demonstration render.
- Seven canonical rows are the canonical counterparts of §9.5 starts; the eighth, `/demo-1/en-001/contact`, is the §8.10 visibility-override row and is not a counterpart of any §9.5 start.
- The report claims "54/54 canonical" (nine addresses × six) but lists and names only eight. Resolve the discrepancy in exactly one of two ways, and state which you chose:
  - **(a) Substantiate.** Name the ninth canonical address, show that §9.5 requires it, and give its six cells with the §7.5 columns and raw records. The totals then stand at 54 and 102.
  - **(b) Correct.** State 48 canonical and **96** total, and restate every dependent claim by naming the earlier line it supersedes: the §8.5 heading, the §8.11/§10 acceptance-table entry quoting "54/54", the §8.12 deviation note and the handoff block. `EXEC-008-r0` stays unedited; the correction is asserted in the new report.
- Never double-count `/`. Never score a refusal as a pass. Never score an initial load as a history test. Never let a canonical row stand in for a literal address without recording that address's own answer beside it.
- This step corrects arithmetic only. **Do not** change §8.4's 14/14 exact-notice evidence, REV's §8.14 acceptance, the §8.10 override observation, or the Owner-ratified product contract (canonical locale-addressed evaluation, London `offerings` titled **Services**, `[[...target]]` through `planUnoServingPage`).

**7.5 Per-cell proof (closes §9.5/§10)**

Report one row per cell — all 96, or the substantiated larger total — with these columns, in this order:

`case id · address evaluated (canonical form, plus the literal start when substituted) · width (360/932/1280 CSS px) · scripting (on/off) · fresh context (yes) · run state (run / N/A / unrun) · controls in order with current selections · exact notice text and position, or "absent" · initial load (status, redirect chain, final URL) · chosen interaction (field, option label, commit method) · first navigation request and status · redirect chain · final URL · Back: observed URL, status, row present, restored selection, notice · verdict`

- Fresh browser context per case; no shared storage; state the Playwright wait condition.
- Keep **entry** (initial load) strictly separate from **submission** (the chosen interaction). One does not evidence the other.
- For every cell where an interaction is possible, record one Back observation after it: press Back once, then record the URL, the status, whether the selector row is present, which option is **restored as selected**, and whether the notice survives. Report what the browser did; do not assume a reset.
- Where no interaction exists (for example `/` has no controls), write `N/A` **with the reason**. Do not omit the cell and do not leave a blank.
- Keep a separate, explicit list of unrun cells and the reason for each. Untested required behaviour blocks closure; a network or infrastructure failure is not a product defect, and both must be labelled as what they are.
- Reusable evidence must be cited precisely (case id and record), never implied. `EXEC-008-r0` §8.7 covers **only** Cleaning Home → About at 360 px with scripting off — cite it for that case and supply the missing per-case rows for every other applicable case.

**7.6 Evidence that must not drift**

- The seven demonstration Sites keep 14/14 exact authored notices, compared byte-for-byte with `deployment/site.config.json`; `/` keeps 200 with no notice and no selector row; `landscapes`/`ww`/`contact` keeps the one authored `language: false` override; the notice stays inside `main` before the Page's first heading; `scrollWidth === clientWidth` holds at all three widths.
- §8.14 stays as accepted: five stripped renders plus the *existing neutral tests* unchanged, with 83/84 files and the inventory-dependent planner suite not loading. Never record the stripped full suite as green and never mix in an earlier contaminated run. No fixture fix.
- Product identity: no non-governance delta against `d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc` at the start and again at closure.

**7.7 Containment and local commit**

1. Delete everything in `.temp/` except the report-in-progress source material you still need; then delete that too before submission. `git status --ignored --porcelain` must show `.temp/` only as an empty ignored directory or not at all.
2. Stage exactly one path: `git add .docs/03-execution/reports/EXEC-008b-r0.md`.
3. Commit locally with a message naming `WO-STD-008b`. Confirm `git show --stat --oneline HEAD` lists that single file and `git status --porcelain` is empty.
4. Stop. Do not push, do not open a pull request, do not deploy, tag, seal, provision, mutate DNS or activate any provider.

## 8. Constraints

- **Verification only.** No product, configuration, content, dictionary, asset, style, route, proxy, test, script or deployment edit — not even a "harmless" comment, formatting change or fixture repair. A defect found here is reported, never fixed.
- **No reopening `008`.** No rework cycle, no cycle reset, no waiver, no promotion, no merge, no archive, no `008a` dispatch. EP does not close `008`; only independent REV may, after Stage 5 acceptance of this correction.
- **No evidence rewriting.** `EXEC-008-r0`, `REV-008-r0`, `REV-008-r1`, `WO-STD-008` and the ledger are read-only. Corrections are stated in the new report and cross-referenced.
- **No new claims.** Record only what a run produced. No inferred values, no browser default presented as an observation, no "expected" figure substituted for a measured one, no rounding or tidying of counts.
- **No transmissions.** No provider call, telemetry, analytics change, credential, DNS change, deployment or external network fixture. All traffic is loopback.
- **Scratch confined** to `.temp/` (already `.gitignore`d) and cleared before submission. Screenshots stay in `.temp/` and are never committed.
- **Prohibited Git operations:** `git push`, `git worktree`, `git submodule` mutation, `git reset --hard`, `git push --force`, `git push --force-with-lease`, `git filter-repo`, and any rebase of a shared branch. One local commit on `wo/008b-demo-header-verification` only.
- **No new dependency** and no lockfile change; a fresh `pnpm install` must not alter `pnpm-lock.yaml`.
- **No "tests on tests"** — no meta-test, no tautological assertion, no test of the harness, the mock or another test. This order adds no test at all.
- No bespoke per-Site CSS, no hardcoded demo identity, nothing outside `<project-root>`.

## 9. Acceptance Criteria

Each is a review checkpoint; independent REV verifies every one against the recorded evidence.

1. **Clean start.** `git status --porcelain` empty; `HEAD` is the EP planning commit that contains this order (record it via `git log -1 --format=%H -- .docs/02-work-orders/active/WO-STD-008b-demo-header-verification.md`), its parent is `4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda`, and `git diff --name-only 4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda..HEAD` lists only this order file; `git merge-base --is-ancestor d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc HEAD` exits 0.
2. **No product delta before testing.** `git diff --name-only d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc..HEAD -- . ':!.docs'` printed nothing, with the command and exit code recorded.
3. **One committed path.** `git show --stat --name-only HEAD` lists exactly `.docs/03-execution/reports/EXEC-008b-r0.md`; `<planning-head>..HEAD` contains that file and nothing else; and `4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda..HEAD` contains this order file plus that report, with no third path.
4. **Gates green and recorded raw.** §7.1 commands each exit 0 with full output pasted, `UNO_CANONICAL_ORIGIN` confirmed absent in that shell, and `git grep -n -iE "isDemo|showNotice|demoMode" -- src/` empty.
5. **Four keyboard records.** K1–K4 present, each naming its focused control, the key, the chosen option, the option's own declared destination, the actual navigation, the final URL and status, the resulting selection and the notice — for a Facet change and a Site change, each committed with Enter **and** Space.
6. **Page keyboard evidence preserved.** The Cleaning Home → About Enter and Space rows are retained, either re-run or cited by file and line to `EXEC-008-r0` §8.6, unchanged in substance.
7. **Order and no trap.** Visual, DOM and tab order recorded as Facet, Site, Page, Language with Language static and non-focusable; no keyboard trap; no control bypassed.
8. **Count reconciled and stated.** The eight literal and eight canonical rows are counted from the source, the 48 + 48 = 96 arithmetic is shown, and the 54/102 discrepancy is resolved by option (a) with a named ninth address and its six evidence cells, or option (b) with 48/96 and every dependent claim restated against the lines it supersedes. No `/` double-count; refusals never scored as passes.
9. **Every cell accounted for.** All 96 cells (or the substantiated total) appear, each marked run, N/A with reason, or unrun; unrun cells listed separately with reasons.
10. **Per-cell navigation and Back.** Each applicable cell records the first navigation request and status, the redirect chain, the final URL, and an observed Back URL with the restored selection and notice state — entry kept distinct from submission.
11. **Preserved acceptance.** 14/14 exact authored notices against `deployment/site.config.json`; `/` 200 with no notice and no row; the single `language: false` override intact; notice inside `main` before the first heading; no horizontal overflow at 360, 932 or 1280 px; §8.14 stated exactly as accepted (five stripped renders, existing neutral tests unchanged, 83/84, no green stripped suite, no fixture fix).
12. **Contract unchanged.** Evidence remains on the canonical locale-addressed addresses; London `offerings` is titled **Services**; the route stays `[[...target]]` through `planUnoServingPage`; no non-governance delta appears at closure either.
13. **Containment proven.** `.temp/` empty or absent; `git status --porcelain` empty after the commit; transmissions, providers, deployments, DNS, tags and unrelated infrastructure untouched; no push, PR or force operation.
14. **Report self-consistent.** No count, URL, status or notice string contradicts another statement in the same report; every cross-reference resolves to a real file and section.

## 10. Verification Gate

Execute locally and record raw output with exit codes:

```
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:bootstrap
pnpm test:architecture
pnpm test:boundaries
pnpm test:docs
pnpm test:http
```

On the loopback server, also run `curl -sS -o NUL -w '%{http_code} %{redirect_url}'` for every address the matrix depends on, and the Playwright runs that produce K1–K4 and the per-cell table. Playwright and Next are already present; add nothing.

**"Tests on tests" is prohibited.** No gate may be weakened, skipped, retried until green, or replaced by an assertion about the harness. A pre-existing failure on this unmodified tree is reported verbatim and escalated — not repaired and not explained away.

## 11. Evidence Required

`.docs/03-execution/reports/EXEC-008b-r0.md` must contain, in this order:

1. **Scope statement** — the single committed path, the branch name, and one sentence naming the three defects this report exists to close.
2. **Provenance** — governance base `4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda`, verified product head `d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc`, escalation base `4b92184fdae1aed19b59bd4498643573d580f800`, `HEAD`, `uname`/OS and Node/pnpm versions, and the Playwright `waitUntil` condition used.
3. **Diff and history** — the exact `git diff --name-only` and `git diff --stat` for `d5537ab4…HEAD -- . ':!.docs'` (empty) and for `4e5b57eb…HEAD` (this order plus the report, no third path), plus `git log --oneline` of the branch.
4. **Gate output** — §10 commands verbatim with exit codes, the `UNO_CANONICAL_ORIGIN`-absent evidence, and the `isDemo|showNotice|demoMode` grep result.
5. **Keyboard** — the K1–K4 table, the preserved Page Enter/Space rows, and the order/no-trap record.
6. **Count reconciliation** — the two enumeration blocks, the cell arithmetic, the stated resolution (a) or (b), and, for (b), the superseded-claim list naming each earlier line corrected.
7. **Per-cell matrix** — one row per cell with the §7.5 columns; `N/A` reasons; then a separate list of unrun cells and reasons.
8. **Preserved evidence** — the 14/14 exact-notice comparison, the `/` and override records, the notice-position and overflow checks, and the §8.14 statement as accepted.
9. **Acceptance table** — §9 items 1–14 mapped to the artefact and line, or the command and its output, that prove each.
10. **Deviations** — anything done differently from §7 and why, or `None`.
11. **Containment** — `.temp/` empty, `git status --ignored` clean, and confirmation that transmissions, providers, deployments, DNS, tags and unrelated infrastructure were untouched, and that nothing was pushed.

## 12. Completion Conditions

Stop and submit the Stage 4 handoff when, and only when: all fourteen §9 criteria are satisfied or an unrun cell is explicitly declared with its reason, the report is committed as the only change on top of the EP planning commit, `.temp/` is empty and the tree is clean. Stop **earlier** and escalate if any §14 trigger fires.

Do not mark this order complete, do not close `008`, do not start `008a`, and do not attempt any corrective code.

```text
NEXT-AGENT HANDOFF
Target: Reviewer (REV — Tier 2), Stage 5 corrective closure review
Work order: .docs/02-work-orders/active/WO-STD-008b-demo-header-verification.md
Branch: wo/008b-demo-header-verification
Governance base: 4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda
Planning head: <SHA of the commit containing the order>
Verified product head: d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc
Head: <SHA>
Report: .docs/03-execution/reports/EXEC-008b-r0.md
Check first: git diff --name-only <planning-head>..HEAD   must contain only the report, and
  git diff --name-only d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc..HEAD -- . ':!.docs'
  must be empty — scope and product identity before any prose.
Then: §9 items 1-14, the K1-K4 keyboard rows, the 96-cell reconciliation,
  and the per-cell Back records, against the raw evidence rather than the summary.
Not yours here: closing 008, dispatching 008a, or rewriting prior evidence.
```

## 13. Dependencies

- **Upstream closed orders required:** none. This order starts from a governance commit whose product tree equals the frozen implementation, so nothing must be closed first.
- **Blocks:** REV's Stage 5 reassessment and closure of [`WO-STD-008`](WO-STD-008-demo-header.md). `WO-STD-008a` stays blocked until REV closes `008`; its own Stage 3 and Stage 5 approvals still apply. `WO-STD-009`, the M-05 corrective audit (Stages 6–7), Owner live review and sealing remain downstream and unauthorised.
- **Assumption:** the demo declarations, addresses and counts recorded in `EXEC-008-r0` §8.3–§8.7 still describe this tree, and `d5537ab` is unchanged. If either fails, stop — a changed declaration or a drifted product tree invalidates the reconciliation and returns the order to EP/MCA.
- **Assumption:** the loopback server reproduces the address behaviour recorded at `008` (canonical locale-addressed Pages serve 200; locale-less demonstration addresses refuse with 308→404 or 404). If a canonical Page fails to serve here, that is a finding for MCA, not a licence to substitute a different address.
- **Assumption:** `REV-008-r1`'s §8.14 acceptance and the Owner's product-contract ratification remain in force; this order neither reopens nor enlarges them.

## 14. Escalation Path

Halt immediately and escalate to MCA (Tier 1) — with the command, the raw output and the exact state — if:

- `git diff --name-only d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc..HEAD -- . ':!.docs'` is **not** empty at the start or at closure.
- Any gate in §10 fails on the unmodified tree, or a gate can only pass by being weakened, skipped or modified.
- A real product defect appears while verifying: report it with its reproduction and stop. This order does not authorise a fix.
- The four keyboard observations cannot be produced, or a Facet/Site activation does not navigate to the chosen option's own destination.
- The 96-cell reconciliation cannot be closed by option (a) or (b) without changing §8.4's notice evidence, REV's §8.14 acceptance, or the ratified product contract.
- A required change would fall outside the single-path §5 whitelist, or would touch product, configuration, tests, the original order, prior evidence or the ledger.
- The procedure's architectural invariants (`architecture.md`, One-Entity EFS, hexagonal layering) conflict with any instruction here.
- Rework Cycle 2 fails Stage 5 review (automatic circuit breaker).

## Review and Approval

- **Drafted:** EP-Tier2, 2026-12-16, against the [MCA Stage 5 disposition](../../00-master-plan/milestones/M-05-demo-header.md#mca-stage-5-disposition--2026-12-16).
- **Stage 3 review:** pending. This order may not be dispatched, and EX may not start, until independent REV approves it in a new `REV-M05-stage3` report. Approval conditions are binding and are read before execution.
- **Authorisation:** report-only verification on `wo/008b-demo-header-verification`, from the governance base named in §6, within the single-path §5 whitelist. Nothing here authorises a product change, a second `008` cycle, a merge, an archive, a release or `008a`.

