---
id: EXEC-005-r1
work_order: WO-STD-005
class: Standard
status: Submitted for Closure Review
milestone: M-03
branch: wo/005-neutral-template-sync
rework_cycle: 0
base_commit: 106d54ef8ed3315432265e8892ad12d235d43d25
platform_sha: 984eeb4ae87cf0c676fce663db60eacf537f9d24
head_commit: 3818dbcc48090a43e250c58ad4ae6dcf16c7c223
updated_by: EX-Tier3
---

# Execution Report — EXEC-005-r1

**Work Order:** `WO-STD-005` — Neutral Template Synchronisation & Verification
**Branch:** `wo/005-neutral-template-sync` (resumed in place at `8139e8fa`; `rework_cycle: 0` per the `ADR-002` §14 ruling, because the halt was an out-of-scope pre-existing defect rather than an implementation error).

> **Outcome: all 15 Section 10 gates exit `0`, and the gate that halted `r0` — `pnpm test` — now passes `83/83` files and `2007/2007` tests on the neutral starter.** The only change to the tree since `r0` is the one the ruling authorised: the five declaration-independent unit suites from `<platform-sha>`, plus the `.docs/` scaffold. Parity with the platform is `0` bytes outside `deployment/`, `.docs/` and the demo-only brand marks; the neutral `deployment/` delta is still the single `"site.label": "Website"` line; `public/` still holds exactly the two neutral logos.

## 1. Identity

| Field | Value |
| --- | --- |
| Platform source SHA (`<platform-sha>`) | `984eeb4ae87cf0c676fce663db60eacf537f9d24` |
| Neutral baseline SHA | `106d54ef8ed3315432265e8892ad12d235d43d25` |
| `r0` halt commit (this branch) | `8139e8fa9684e3e82509e151cfc8874dce892742` |
| Implementation commit (`r1`) | `3818dbcc48090a43e250c58ad4ae6dcf16c7c223` |
| Report commit | the commit carrying this file |
| `work/uno-assurance` | `984eeb4a`, **unmoved** — never merged into (`C-2`) |

```text
$ git branch --show-current
wo/005-neutral-template-sync
$ git rev-parse HEAD            # before any edit
8139e8fa9684e3e82509e151cfc8874dce892742
$ git rev-parse work/uno-assurance
984eeb4ae87cf0c676fce663db60eacf537f9d24
```

## 2. What Changed Since `r0`, and Why

`r0` halted at `14/15` gates: `pnpm test` reported `10 failed | 1997 passed`, because five pre-existing suites asserted the nine-Site demonstration's committed topology. `WO-LTW-005b` removed those assumptions from the platform lineage, and the `ADR-002` §14 ruling fixed the resumption precisely:

> "`EX` checks out the 5 updated unit test files (plus `.docs/` updates) from `<platform-sha>` onto `wo/005-neutral-template-sync`, re-confirms `0`-byte parity diff, re-runs `pnpm test` (confirming `83/83` pass) + `pnpm lint` + `pnpm typecheck` + `pnpm build` + `pnpm test:bootstrap`, submits `EXEC-005-r1.md`, and hands off to `REV — Tier 2` for Stage 5 closure in place under `REV-M03-stage3.md` Condition `C-2`."

Executed exactly:

```text
$ git checkout 984eeb4ae87cf0c676fce663db60eacf537f9d24 -- .docs
$ git checkout 984eeb4ae87cf0c676fce663db60eacf537f9d24 -- \
    tests/unit/efs-manifest-graph.test.ts \
    tests/unit/efs-uno-published-page.test.ts \
    tests/unit/uno-discovery-isolation.test.ts \
    tests/unit/uno-media-address.test.ts \
    tests/unit/uno-serving-qualified-authority.test.ts
```

The synced delta was exactly seven `.docs/` paths — `M-03-neutral-template-sync.md`, `ADR-002-…md`, `state-ledger.md`, `archive/WO-LTW-005b-…md` (added), `EXEC-005b-r0.md` (added), `REV-005b-r0.md` (added) — and the five suites. Nothing else moved: the platform delta since `8139e8fa` also carries the demonstration's `deployment/**` content (cleaning/landscapes Pages, `en-au`/`en-ca`/`en-gb`/`en-us` dictionaries, manifest and address-map edits) and the two `ashcombe-*.svg` marks, and **none** of it was checked out.

### Scope note (disclosed, not incidental)

Section 5 enumerates 29 non-`deployment/` platform paths and predates `WO-LTW-005b`, so it does not name the five unit suites. They are nonetheless **required** by the primary acceptance criterion: `git diff <platform-sha>..HEAD -- ":!deployment" ":!.docs" ":!public/brand/ashcombe-*.svg"` can only be empty if they are synced. The `ADR-002` §14 ruling authorises exactly this ("plus `.docs/` updates"), and `WO-LTW-005b` is `Closed` with `REV-005b-r0` in the same synced scaffold. §5's enumeration is therefore read as the pre-ruling list; no other path outside it was touched.


## 3. Parity and Neutrality Evidence (raw)

```text
$ git diff 984eeb4ae87cf0c676fce663db60eacf537f9d24..HEAD \
    -- ":!deployment" ":!.docs" ":!public/brand/ashcombe-*.svg"
(no output — 0 bytes)

$ git ls-files .documents
(no output — 0 paths)

$ git ls-files public
public/brand/uno-logo.svg
public/uno-logo.svg

$ git diff 106d54ef8ed3315432265e8892ad12d235d43d25..HEAD -- deployment
diff --git a/deployment/i18n/en-001.json b/deployment/i18n/en-001.json
index fac766c..7b52176 100644
--- a/deployment/i18n/en-001.json
+++ b/deployment/i18n/en-001.json
@@ -5,6 +5,7 @@
   "nav.composition.label": "Navigation style",
   "nav.composition.sidebar": "Sidebar",
   "nav.composition.bar": "Menu bar",
+  "site.label": "Website",
   "language.label": "Language",
   "language.name": "English",
   "language.current": "Current language",
```

`git ls-files deployment` returns strictly the twelve neutral starter paths (`actions.config.json`, the `wo078-family-plate.png` capsule asset, `about.en-001.md`, `components.en-001.json`, `home.en-001.json`, `home.en-001.md`, `manifest.json`, `i18n/en-001.json`, `site.config.json`, `uno.config.json`, `uno.deploy.json`, `uno.env.example`).

```text
$ git diff --stat 106d54ef8ed3315432265e8892ad12d235d43d25..HEAD
 93 files changed, 7302 insertions(+), 633 deletions(-)
```

Of those 93 paths: `8` are the retired `.documents/**` deletions, `51` are `.docs/**` (the governance scaffold plus this report), and `35` are non-governance — the 29 whitelisted platform files, the five ruling-authorised unit suites, and `deployment/i18n/en-001.json`. `git diff --name-status 106d54e..HEAD -- ":!.docs" ":!.documents"` lists no other path.

## 4. Section 10 — 15/15 Gates, Exit `0`

Run on `3818dbcc` with `PLAYWRIGHT_BROWSERS_PATH = ".temp/uno-u03-browsers"`.

| # | Command | Exit | Raw summary |
| --- | --- | --- | --- |
| 01 | `pnpm test:bootstrap` | **0** | `verify-bootstrap: OK - 19 required files present, 8 governance directories verified, licence verified, scratch/worktree exclusions confirmed, no legacy .documents/ or Hub/Spoke data, no credential or private-path leaks.` |
| 02 | `pnpm test:architecture` | **0** | `pass 24`, `skipped 0`, `todo 0` |
| 03 | `node --test tests/deployment/node26-security-floor.test.mjs` | **0** | `skipped 0`, `todo 0` |
| 04 | `pnpm test:boundaries` | **0** | `boundary check: 177 files, 516 resolved edges, 0 violations` |
| 05 | `pnpm test:docs` | **0** | `skipped 0`, `todo 0` |
| 06 | `pnpm lint` | **0** | `eslint .` — no findings |
| 07 | `pnpm typecheck` | **0** | `tsc --noEmit` — no findings |
| 08 | `pnpm test` | **0** | `Tests 2007 passed (2007)` — `83/83` files |
| 09 | `pnpm build` | **0** | compiled; static and dynamic routes emitted |
| 10 | `pnpm test:bundle:privacy` | **0** | bundle privacy assertions pass |
| 11 | `node scripts/verify-u07-function-inputs.mjs` | **0** | `verify-u07-function-inputs: 6 passed, 0 failed` |
| 12 | `pnpm test:http` | **0** | `verify-u01-http: 162 passed, 0 failed` |
| 13 | `pnpm test:contact` | **0** | `verify-u05-request-integrity: 40 passed, 0 failed` |
| 14 | `pnpm test:extension` | **0** | `verify-u04-module-extension: 53 passed, 0 failed` |
| 15 | `pnpm test:contact:states` | **0** | `verify-u05-enabled-states: 97 passed, 0 failed` |

Gate `08` is the `r0` blocker and now reports the platform's figure exactly: **`2007/2007`**, the same count the demonstration reports. No test is skipped on either lineage.

### Gate `12` evidence, and one wording correction

`verify-u01-http` proves the single-Site directory and the preference controls from the declaration rather than from a hardcoded inventory (`WO-LTW-005a`, closed under `REV-005a-r0`). Its current raw lines are:

```text
PASS  every other absolute link is a Site Home this installation declares
PASS  the Website Directory lists each declared Site Home exactly once
PASS  foundation/main: navigation to home is authored
PASS  foundation/main: home links /en-001
PASS  foundation/main: navigation to about is authored
PASS  foundation/main: home links /en-001/about
PASS  foundation/main: navigation to components is authored
PASS  foundation/main: home links /en-001/components
PASS  foundation/main: /en-001 serves its Page
PASS  foundation/main: /en-001/about serves its Page
PASS  foundation/main: /en-001/components serves its Page
verify-u01-http: 162 passed, 0 failed
```

The literal string `1 declared Site Home link(s)` that `§7.5` and `§11` quote **no longer exists in the script**: `WO-LTW-005a` replaced the counted assertion with the two declaration-derived lines above, which on this installation accept exactly one Site Home (`https://uno-starter.example/en-001`) and require the Directory to list it once. The reconciliation was reviewed and closed before this work order resumed; it is recorded here rather than quoted as a line the run cannot produce.

## 5. Single-Site Runtime Proof

A clean local loopback read of the produced production server (`next start`, `Host: uno-starter.example`), started and stopped within the run:

```text
/en-001            status=200 uno-sites__disclosure=0 uno-sites=0 bytes=33081
/en-001/about      status=200 uno-sites__disclosure=0 uno-sites=0 bytes=25271
/en-001/components status=200 uno-sites__disclosure=0 uno-sites=0 bytes=56901
```

All three neutral Pages answer `200`, and the switcher/disclosure markup is absent on every one — the single-Site omission through `planUnoSiteSwitch` → `site-switch:single-site`, as `AUD-M02-02` requires. The server was stopped and the loopback port released before submission.


## 6. Constraints and Hygiene

- Working tree clean at `3818dbcc` (`git status --short` empty); this report is the only path added afterwards.
- `.temp/` hygiene: the runtime-proof script and both run logs were deleted (`r005*`: `0`, `g12*`: `0`, `wo005*`: `0`); `.temp/uno-u03-browsers` preserved.
- No `git worktree`, no `git push`, no tag, no deployment, no `git submodule`, no destructive Git operation; `work/uno-assurance` untouched at `984eeb4a` and never merged into this branch (`C-2`).
- Zero demo branding, copy, locales or assets entered the branch: no `cleaning`/`landscapes`/`germany` content, no `en-au`/`en-ca`/`en-gb`/`en-us` dictionary, no `ashcombe-*.svg` — all of it was present in the platform delta and none of it was checked out.
- Transmitting integrations remain **OFF**: no enquiry dispatch, no analytics transmission change, no credential or DNS change.
- No `src/**` or `deployment/**` edit was authored by this stage; both trees are byte-identical to `<platform-sha>` (source) and to `106d54ef` plus one dictionary line (`deployment`).

## 7. Acceptance Criteria Disposition

| §9 criterion | Disposition |
| --- | --- |
| Platform parity diff empty | **Met** — `0` bytes outside `deployment/`, `.docs/` and the two demo marks |
| `git diff --name-only 106d54e..HEAD` inside Section 5 | **Met**, with the one disclosed reading in §2: the five unit suites are added under the `ADR-002` §14 ruling and are required by the parity criterion itself |
| `.documents` empty; `public` two logos; `deployment` twelve paths | **Met** — `0`, exactly two, exactly twelve |
| Three neutral Pages `200`, no switcher markup, `GET /` single Site Home | **Met** — runtime table in §5; gate `12` declaration-derived Site Home assertions in §4 |
| All 15 Section 10 commands exit `0` | **Met** — §4 table, `15/15` |
| Clean tree, no `.temp` residue, browsers preserved | **Met** — §6 |

## 8. NEXT-AGENT HANDOFF

```markdown
### NEXT-AGENT HANDOFF
* **Current Stage:** Stage 4: Implementation (complete — 15/15 Section 10 gates exit 0)
* **Target Role:** Reviewer (REV - Tier 2)
* **Active Work Order:** WO-STD-005-neutral-template-sync
* **Target Branch:** wo/005-neutral-template-sync (Stage 5 closure **in place** under REV-M03-stage3.md Condition C-2; never merge into work/uno-assurance)
* **Platform Source SHA:** 984eeb4ae87cf0c676fce663db60eacf537f9d24
* **Neutral Baseline SHA:** 106d54ef8ed3315432265e8892ad12d235d43d25
* **Head Commit SHA:** 3818dbcc48090a43e250c58ad4ae6dcf16c7c223 (implementation; EXEC-005-r1.md follows)
* **Artefacts Produced:**
  * synchronised five declaration-independent unit suites + `.docs/` scaffold
  * `.docs/03-execution/reports/EXEC-005-r1.md`
* **Local Verification Status:**
  * 15/15 Section 10 gates exit 0: bootstrap 23/23 + OK, architecture 24/24, node26 security floor, boundaries 177 files/0 violations, docs, lint 0, typecheck 0, test 83/83 files + 2007/2007 tests, build 0, bundle:privacy, u07 function inputs 6/6, http 162/0, contact 40/0, extension 53/0, contact:states 97/0
  * parity: `git diff 984eeb4..HEAD -- ":!deployment" ":!.docs" ":!public/brand/ashcombe-*.svg"` = 0 bytes
  * deployment: one line, `"site.label": "Website"`
  * runtime: `/en-001`, `/en-001/about`, `/en-001/components` all 200, `uno-sites__disclosure` = 0
* **Required Next Action:** Stage 5 Closure Review **in place** on `wo/005-neutral-template-sync` per `REV-M03-stage3.md` Condition `C-2`:
  1. `git diff --name-only 106d54e..HEAD` — confirm the non-governance set is the 29 whitelisted platform files + the five ruling-authorised suites + `deployment/i18n/en-001.json`, and that §2's disclosed scope reading is acceptable.
  2. Re-run `pnpm test` (expect `83/83`, `2007/2007`) and the parity diff independently.
  3. Confirm the `.docs` sync did not resurrect `.documents/` and that `EXEC-005-r0.md` is retained beside `r1`.
  4. On `Closed`, update `.docs/state-ledger.md`, then hand to `AUD — Tier 1` for the M-03 sealing audit; the Owner fast-forward of `template/neutral` to this branch's head is the remaining authority step (Gate 3), and this branch must never be merged into `work/uno-assurance`.
```

`EXEC-005-r0.md` is **retained**: it is absent at `<platform-sha>` (it was written on this branch), and `git checkout -- .docs` adds and updates but never deletes, so the earlier report survives alongside this one.
