# EX execution report — UNO-M05-03 r3 attempt 2: corrective implementation, verification and submission

## Run identity

- **Actor / assignment / stream / attempt:** EX / `UNO-M05-03` r3 (attempt 2; corrective order `UNO-M05-03-CORR-EX`) / stream S05 / attempt 2.
- **Mode, workspace, report slot:** local-only implementation; local Git for this report, the S05 transition and the receiving handoff. Workspace alias
  `UNO-PERSISTENT` (exact root only in the private Owner dispatch); canonical report slot `.docs/execution-report.md`.
- **Authority:** Owner dispatch for `UNO-M05-03` r3 attempt 2 carrying `.docs/assignments/UNO-M05-03.md` r3 and
  `.docs/handoffs/HO-UNO-MCA-EX-M05-03-CORR.md`; conditional readiness `b90fd934a3d9789c437943580b511609750a8a1d:.docs/execution-report.md` (C1–C5);
  fresh MCA authority `e4d4c498928ad6dee81194e267f31543937dcc4c:.docs/execution-report.md`; MCA disposition
  `9506ca4cdd09a3fe4e9309dc5224449bd910ee71:.docs/execution-report.md`; blocked attempt-1 review
  `e9c14ae9834acba18921f5acec710287d32e804f:.docs/execution-report.md`; attempt-1 assignment r2 at the same commit; attempt-1 EX report
  `6fe3d0477792da3e9bd8d5d70cbf2cd97e9de610:.docs/execution-report.md`. Implementation, evidence and submission only — no acceptance, integration,
  release, deployment, tagging, CI dispatch or successor authority.
- **Pins (observed at entry and before writes):** communication tip at entry `85b8567f97da0610ad71343fee4d04c76c7e9473` (local synchronised to it after
  entry checks; parent `e4d4c49…`); lineage ref `wo/008b-demo-header-verification` base and expected target tip
  `56ae22905467736f505cd00ba07ebe9d67544466`; F1 checkpoint `42b5dcf09bb199c9112b7bdc1ad4af8584584e61`; attempt-1 product
  `971f797003b36ab004e17adf1b8646d1402d80a2`; `main` `0f615e3215df388f23aea536a7414efdad627f57` (untouched); `template/neutral`
  `bc09fd0869183fcda4ec772ef019eeda1490f061` (untouched); donor `provelopment/provelopment-web-1` at
  `cf7596ff96e4d47ee74a7f8fc4ef8de216b76314`.
- **Entry checks (before any write):** prior REV exit confirmed (communication tip `85b8567` with the REV readiness commit `b90fd93` as its ancestor;
  no Git lock file, no stash; the inherited prunable `template/neutral` worktree registration recorded in the execution plan was not touched);
  exclusive `UNO-PERSISTENT` checkout on `seaop/communication`; Git paging disabled before the first Git command; framework manifest `0.9-pilot`
  32/32 files matched on raw Git bytes and 32/32 on disk bytes with the exact case-sensitive inventory; live refs verified against the dispatch.
- **Model entry (C5/R7):** the Owner dispatch selected Ollama Cloud `deepseek-v4.1-flash:1214-cloud`; because the shell cannot observe the serving
  route (`ollama list` returned no models, no `OLLAMA_API_KEY`, only `CLINE_ACTIVE=true`), the client-side confirmation recorded before the first
  execution write states that this session is served by **Ollama Cloud `deepseek-v4.1-flash:1214-cloud`** with task/browser capability,
  entitlement and sufficient approved credits. Client-supplied confirmation; no retroactive qualification claim; no provider switch, fallback or
  unapproved spend.
- **Environment:** Windows; PowerShell 7.7.1; Git 2.56.0; Node v26.13.1; pnpm 11.6.0; Next 16.4.6; Playwright 1.65.1 (Chromium headless);
  loopback only; `TEMP`/`TMP`/`TMPDIR` redirected into `.temp/ex-run/gtmp` for the gate runs.

## Outcome and work performed

**Outcome: attempt-2 corrective work complete and submitted to independent REV review of `WO-STD-008a`.** No acceptance, integration, release or
successor authority is claimed.

1. **R1 / C1 — narrow distribution whitelist.** `scripts/verify-u06-distribution.mjs` gained one predicate admitting the 008-era
   `/uno-<kind>/<value>` preference forms exactly as before and the exact `action="/uno-context"` (no trailing slash), anchored at an attribute
   boundary; self-assertions `U06_FORMS` admit six legitimate forms and refuse fifteen foreign/lookalike forms; two `U06_RELEASE` assertions check
   the shipped-artwork notice and that the full MIT text ships (and that a payload without the marks claims none). Every other negative/security
   assertion is untouched. `pnpm test:distribution` on the corrected product exits **0** (`1476 passed, 0 failed, 1 skipped`); the six previously
   failing `contact is OFF by default: no contact form is rendered` assertions now pass for all six installation labels.
2. **R2 — reflow at 320 px and 360 px with 200 % text.** `src/app/globals.css` lets the context row shrink (select `min-inline-size: 0; flex: 0 1 auto`
   under its unchanged `14rem` cap, form/control/field `min-inline-size: 0; max-inline-size: 100%`, submit button `flex: 0 0 auto`) and gives the row
   the column's width in the existing stacked-controls band. No `overflow`/`clip`/mask rule was added. Measured candidate vs baseline:
   320 px/200 % bar 541/320 → **320/320**; 360 px/200 % bar 542/360 → **360/360**; 320 px/100 % sidebar 325/320 → **320/320**; 360 px/200 % sidebar
   596/360 → **360/360**; 320 px/200 % sidebar 589/320 → **320/320**; 0 crossing elements; 932/1280 unchanged. All nine standard
   combinations re-measured at normal and 200 % text: no overflow, one primary landmark, notice in `main` before the `h1`, no covered/invisible tab
   stop in the first twelve stops.
3. **R3 — generated `NOTICE.md`.** `scripts/package-release.mjs` renders the `Content and media` section from the collected payload: for a payload
   carrying the demonstration marks it names the nine files, the eight unmodified Tabler Icons 3.46.0 pictograms under the MIT licence
   (Copyright (c) 2020-2026 Paweł Kuna), `icon-services.svg` as Provelopment original artwork, the shipped provenance ledger
   (`docs/provenance/web1-demo-migration.md`, which carries the full MIT text and per-file digests) and the donor-derived Pages/imagery; a payload
   without the marks keeps the earlier no-third-party statement. Existing packaging exclusions unchanged; no release built or tagged.
4. **R4 — preservation.** `git diff 56ae229…453383e` is three files (210 insertions, 10 deletions); `public/brand` is byte-identical (all nine
   approved artwork files); no dependency, lockfile, workflow, neutral or configuration change.
5. **R5 / C2 — evidence corrections.** The attempt-1 evidence report carries in-place marked corrections (13 added tests not 31; the unsupported
   "48 cases / `each` tables" claim withdrawn; the accurate cause — whitelist predates WO-STD-008, the `/uno-context` form arrived with WO-STD-008 at
   `4a14e94`; the "every applicable gate exits 0" bullet corrected to 14 of 15 at attempt 1; the `rail-mobile-open` row reconciled to 7/7; product
   and evidence commit pins distinguished and attempt-specific results kept separate), plus new §0 and §12–§13 on corrected product `453383e…`.
   Original observations and all 26 attempt-1 captures are retained; the attempt-1 blob remains reachable at `56ae229…`.
6. **R6 — missing visual evidence completed, C3 long labels exercised.** Legacy closed-rail capture, 932 px matched triplets for Demo Business 1 and
   Demo Business 2 (legacy/baseline/candidate), and post-navigation captures with Back were added; 25 of the 26 attempt-1 captures regenerate
   byte-identically on `453383e…`, `top-360.jpg` differs by 1 byte (8-row sub-pixel band); 23 new captures are embedded in §13.1 with a full
   digest index (§13.2). The long-label exercise (DOM-level stress in fresh contexts at 1280/360/320 and 200 % text) shows no document overflow, no
   clipped or masked label, and wrapping inside the expanded rail and mobile panel.
7. **Gates.** All fifteen applicable gates exit **0** on the exact `453383e…` tree (see the table below and technical report §0.3/§12.9).

## Changed paths and exact revisions

- **Lineage ref `wo/008b-demo-header-verification`** (ordinary fast-forward commits, then fast-forward push to the existing ref):
  - `882141478ffd6033569e4fdc62edfadce5e091b1` (parent `56ae229…`) — `scripts/verify-u06-distribution.mjs` (+106/−1: the predicate, the two
    `U06_FORMS` assertions, the two `U06_RELEASE` notice/MIT assertions); `scripts/package-release.mjs` (+90/−10: payload-driven `Content and media`
    notice section); `src/app/globals.css` (+23: context-row reflow).
  - `453383e046b54b494b03007d8fd7ad03930b97a1` (parent `8821414…`) — **final verified product**: one line in `scripts/package-release.mjs`
    (the notice's artwork sentence now leads with the bold **Demonstration navigation artwork.** heading the gate assertion checks).
  - `9df8cb912ca98351d36e87db5389428a62b7f0b5` (parent `453383e…`) — **attempt-2 evidence commit**: only
    `.docs/03-execution/reports/EXEC-008a-r0.md` (+567/−11; marked corrections, §0, §12–§13, embedded captures and digest index). This is the S05
    `candidate_sha`. Remote ref read back at `9df8cb912ca98351d36e87db5389428a62b7f0b5`.
  - Scope across `56ae229…9df8cb9`: exactly four paths (three product/script files + the evidence report); `public/brand` untouched; no dependency,
    lockfile, workflow, neutral, configuration or `main` change; F1 `42b5dcf…` and attempt-1 product `971f797…` preserved in the chain.
- **Communication `seaop/communication`** (one commit whose parent is `85b8567f97da0610ad71343fee4d04c76c7e9473`): this report
  (`.docs/execution-report.md`), `.docs/state/streams/S05.yaml` (`record_revision` 10 → 11, `status: submitted-for-review`, `actor: REV`,
  `candidate_sha: 9df8cb912ca98351d36e87db5389428a62b7f0b5`) and new `.docs/handoffs/HO-UNO-EX-REV-M05-03-CORR.md`. No other communication path
  is touched. The publication SHA is read back and reported in the Owner return, not written here.

## Acceptance criteria and verification evidence

| Criterion | Result | Evidence |
| --- | --- | --- |
| R1 / C1 — whitelist admits only `/uno-context` (no trailing slash); existing actions kept; negative/security assertions preserved; foreign/lookalike refusal demonstrated | **Met** | technical report §12.1 and §0.1; `U06_FORMS` PASS ×2 in the distribution log; the six previously failing `contact is OFF by default` assertions PASS; `test:distribution` exit 0 |
| R2 — no horizontal overflow at 320 px and 360 px with 200 % text; no clipping/masking; accepted 008 behaviour preserved | **Met** | technical report §12.2 (candidate vs baseline table; 0 crossing elements), §12.3 (nine combinations), §12.4 (skip/nav/Back); CSS diff adds no overflow/clip/mask rule; nine artwork and accepted behaviour unchanged |
| R3 — generated `NOTICE.md` reflects actual packaged artwork; full MIT attribution ships with the eight Tabler icons; neutral accuracy preserved; exclusions unchanged | **Met** | technical report §12.6 and §0.1; `U06_RELEASE the notice names…` and `U06_RELEASE the full MIT notice…` PASS; notice generated from payload |
| R4 — nine approved artwork files byte-identical; implementation outside corrective scope preserved | **Met** | `git diff 56ae229…453383e --stat` = 3 files; `git diff --name-only 56ae229…453383e -- public/brand` empty |
| R5 / C2 — correction of 13 added tests, 48-case claim, 4a14e94 cause, all-gates heading, rail-mobile-open 7/7, attempt/product pins | **Met** | technical report §0.2 and in-place marked corrections (§1, §4.5, §6.3, §6.8, §7.1, §9.1–§9.3, §8); §13.2 digest index |
| R6 — LF only; communication checkout restored and clean parity; run-owned scratch and the prior identified harness log handled after ownership confirmation; no unrelated cleanup | **Met** | this section's Workspace paragraph and technical report §12.8; post-publication Owner return |
| R7 / C5 — client-verified route, tag, entitlement and credits recorded before writes; no retroactive claim | **Met** | Run identity (Model entry) and technical report §12.7 |
| C3 — long-label exercise recorded (no not-run case) | **Met** | technical report §12.5 (seven fresh-context cases at 320/360/1280 and 200 % text) |
| A1–A12 — retained substantive requirements | **Met / held** | technical report §0, §12, §13; A1 F1 `42b5dcf…` intact; A2 base `56ae229…`; A3 scope = the r3 literal paths; A4–A8 evidenced in §12.3–§12.8 and §13; A9 fifteen gates exit 0 on `453383e…`; A10 evidence + report + state + handoff; A11 containment (below); A12 Owner judgment held |
| Fifteen gates on the exact corrected product | **All exit 0** | table below |

| Gate | Exit | Observed summary |
| --- | --- | --- |
| `pnpm lint` | 0 | `eslint .` clean |
| `pnpm typecheck` | 0 | `tsc --noEmit` clean |
| `pnpm test` | 0 | `Test Files  84 passed (84)` · `Tests  2035 passed (2035)` |
| `pnpm build` | 0 | Next 16.4.6 production build succeeded |
| `pnpm test:bootstrap` | 0 | `tests 23` · `verify-bootstrap: OK - 19 required files present, 8 governance directories verified, …` |
| `pnpm test:architecture` | 0 | `tests 24` |
| `pnpm test:boundaries` | 0 | `179 files, 524 resolved edges, 0 violations` |
| `pnpm test:docs` | 0 | `tests 4` |
| `pnpm test:extension` | 0 | `53 passed, 0 failed` |
| `pnpm test:providers` | 0 | `113 passed, 0 failed` |
| `pnpm test:contact` | 0 | `40 passed, 0 failed` |
| `pnpm test:contact:states` | 0 | `97 passed, 0 failed` |
| `pnpm test:bundle:privacy` | 0 | `tests 16`; client bundle scan: 18 files, 0 addresses, 0 secrets — PASS |
| `pnpm test:http` | 0 | `764 passed, 0 failed` · `OK` |
| `pnpm test:distribution` | 0 | `1476 passed, 0 failed, 1 skipped` · digest `9d91c306a534502b47dc1de2ea4173aca8c9b7855241c36503eaab15ab9580e8` |

## Deviations, blockers and not-run checks

- **Intermediate-commit distribution run (recorded, not hidden).** A first `pnpm test:distribution` run on `8821414…` reported one failing assertion —
  the newly added `U06_RELEASE the notice names the shipped demonstration artwork and its licence`, because the notice sentence did not lead with
  the capitalised phrase the assertion checks — and was stopped after 34 minutes without running to completion. The notice wording was corrected in
  `453383e…` (one line); all fifteen gates were then run on `453383e…` and exit 0 (table above). No assertion was weakened, skipped or removed.
- **Observed, not a blocker:** at 360 px with 200 % text and the mobile rail panel open, one internal fixed-strip box (`.uno-rail__inner`) sits 4 px
  before the inline-start edge (a 2.75 rem summary target is wider than the 54 px strip at a 32 px root) — pre-existing accepted-008 geometry,
  unrelated to the context row; document `scrollWidth = clientWidth = 360` (no horizontal overflow).
- **Not independently observable:** the serving model route (recorded as client-supplied confirmation; §Run identity and technical report §12.7).
- **Not run:** Windows + Linux both-candidate proof (UNO-M05-04); legacy live deployments (Owner-recorded HTTP 402); any integration, deployment,
  release, tag, branch deletion or CI dispatch; no gate was waived.
- **Blockers:** none.

## Workspace, documentation parity and hygiene

- **Technical tree:** evidence commit `9df8cb9…` pushed to `wo/008b-demo-header-verification`; remote read back equal; the lineage checkout showed a
  clean tracked tree after the commit.
- **Checkout restored:** the working checkout was returned to `seaop/communication` at `85b8567…` (then this commit), fast-forward only; the
  framework manifest re-validated 32/32 on raw Git bytes and 32/32 on disk bytes after restoration; every communication file is LF.
- **Scratch:** this run used only `.temp/ex-run/` (harness scripts, raw JSON results, captures, gate logs, three isolated snapshots — the corrected
  candidate build, a `git archive` of `42b5dcf…` as the baseline, and a pinned clone of the donor at `cf7596ff…` — and the distribution gate's
  sandbox under `.temp/ex-run/gtmp/` via TEMP/TMP/TMPDIR). It was removed at exit and `.temp/` verified empty. No blanket system-temp cleanup; no
  listener or server left running; no provider, deployment or CI call.
- **Pre-existing harness logs (private):** the prior run's identified harness log named in the private Owner dispatch was confirmed by content and
  timestamps to belong to the attempt-1 EX analysis and was removed (absence verified); the two command logs the agent harness wrote to the system
  temp folder for long-running gate commands of this run were removed and their absence verified. Their private paths are in the Owner return only
  and are not reproduced in any repository record.
- **Ignored artefacts:** `.next/`, `node_modules/`, `next-env.d.ts`, `tsconfig.tsbuildinfo` pre-exist and were left untouched. `.temp/` is ignored and
  empty.

## Remaining work and next handoff

- S05 is at `record_revision` 11, `status: submitted-for-review`, `actor: REV`, `candidate_ref`/`target_ref` `wo/008b-demo-header-verification`,
  `candidate_sha: 9df8cb912ca98351d36e87db5389428a62b7f0b5` (corrected product `453383e046b54b494b03007d8fd7ad03930b97a1`),
  `next_action: independent-corrective-implementation-review-of-wo-std-008a-attempt-2`. The handoff is
  `.docs/handoffs/HO-UNO-EX-REV-M05-03-CORR.md`; the conditional receiving assignment is `.docs/assignments/UNO-M05-03-CORR-REV.md` r1.
- Independent REV review requires a separate Owner dispatch and the REV's own client-verified model route (independent Ollama family preferred,
  `glm-5.4:cloud` if qualified). No acceptance, integration, release, deployment or successor dispatch follows from this report. Owner visual quality
  judgment and the UNO-GOV-01 integration hold remain binding.
