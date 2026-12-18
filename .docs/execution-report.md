# Execution report — UNO-M05-03 r2: F1 redaction, WO-STD-008a implementation and submission to independent REV

## Run identity

- **Actor / assignment / stream / attempt:** EX / `UNO-M05-03` r2 (attempt 1) / stream S05 / attempt 1.
- **Mode, workspace, report slot:** local-only implementation; local Git for this report, the S05 transition and the receiving handoff. Workspace alias `UNO-PERSISTENT`
  (exact root only in the private Owner dispatch). Canonical report slot `.docs/execution-report.md`.
- **Authority:** Owner dispatch for `UNO-M05-03` r2; assignment `.docs/assignments/UNO-M05-03.md` r2; MCA/Owner decision
  `a8d9ce4a407c7f07f9ddf971a80045cf4754e508:.docs/execution-report.md` (two approved Tabler toggle alternatives); REV conditional readiness
  `f4f5f2d661d4b2d710dc4f241948bfba04dd235e:.docs/execution-report.md`; predecessor acceptance S04
  `b5168e601370bce289b45a7b66500906ead110c4:.docs/execution-report.md`. Implementation, evidence and submission only: no integration, release, deployment,
  tagging, CI dispatch or successor authority.
- **Pins:** communication tip at entry `ce22c51ad55df04fdc8fd34c4d5e7a4d6d9ef8b4`; lineage ref `wo/008b-demo-header-verification` base
  `ca5ab6658e53934fde0a16e5ebea95f69f1018f6`; frozen product `d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc`; donor `provelopment/provelopment-web-1` at
  `cf7596ff96e4d47ee74a7f8fc4ef8de216b76314`; `main` `0f615e3215df388f23aea536a7414efdad627f57` (untouched).
- **Entry state (observed):** clean tree on the lineage ref at `ca5ab66…`, no other run's scratch, framework manifest `0.9-pilot` 32/32 files matching on raw
  Git bytes (and on disk bytes in this EX checkout), inventory exact.
- **Model route:** the dispatch prefers qualified Ollama Cloud `deepseek-v4.1-flash:1214-cloud`. The serving model, account entitlement and credits were **not
  independently observable** here (`ollama list` empty, `OLLAMA_API_KEY` absent); no fallback or provider switch was requested or made, and this report does not
  claim the preferred route was used.
- **Environment:** Windows 11; PowerShell 7.7.1; Node v26.13.1; pnpm as installed; Next 16.4.6; Playwright 1.65.1 (Chromium headless); loopback only.

## Outcome and work performed

**Outcome: submitted to independent REV review of `WO-STD-008a`.** No acceptance, integration, release or successor authority is claimed.

1. **Phase A — F1 redaction (checkpoint `42b5dcf09bb199c9112b7bdc1ad4af8584584e61`).** One fast-forward commit on the lineage ref, parent `ca5ab66…`, changing only
   `.docs/03-execution/reports/EXEC-008b-r0.md`: the single exposed workspace-path token on line 131 became `[LOCAL_WORKSPACE_REDACTED]`, one line changed, every other
   byte preserved; the original blob `1fb78aa22fc29665f679df9a7db289f2f2de87ae` stays reachable at `ca5ab66…`; the private-path scan over the governance
   documentation returns 0 hits; no accepted 008b gate was re-run.
2. **Phase B — WO-STD-008a implementation** on the checkpoint (`74f97b0…`, `7872d87…`, `971f797…`): authored `barPosition: top | bottom` (omitted = bottom,
   sidebar ignores it, returning restores it), validated local navigation-artwork references (`navigation.items[].artwork`, `navigation.artwork.{open,close}`, flat
   filename shorthand normalised to the confined `{zone:"brand",path}` declaration) through the unchanged confined brand reader, the closed toggle-state vocabulary,
   the nine verified donor SVG marks, demo-only containment, the placement/rail-artwork stylesheet rules, the demonstration's authoring, and the unit tests
   (18 → 31 `it(` blocks).
3. **Verification.** Nine viewport/layout combinations (360/932/1280 × top/bottom/sidebar), compact/expanded/mobile rail, no-script, themes, skip link, anchors,
   footer reachability, zoom/reflow probes and a navigation probe — all in fresh browser contexts on loopback (no non-loopback request), with matched
   legacy/baseline/candidate captures embedded in the technical evidence report.
4. **Gates.** `pnpm lint`, `typecheck`, `test` (84 files / 2035 tests), `build`, `test:bootstrap`, `test:architecture`, `test:boundaries`, `test:docs`,
   `test:extension` (53), `test:providers` (113), `test:contact` (40), `test:contact:states` (97), `test:bundle:privacy`, `test:http` (764) all exit 0 on the verified
   tree. `pnpm test:distribution` exits 1: 6 assertions failing on its `/uno-context` form-action whitelist that predates accepted WO-STD-008 — recorded, not
   repaired (the gate script is outside the allowed paths), **no green claim**.
5. **Known inherited limits** recorded with measurements identical to the baseline: the accepted 008 context row overflows at 360 px with 200 % text (and by 5 px
   at 320 px in the sidebar composition); the generated `NOTICE.md` sentence from `scripts/package-release.mjs` still says no third-party icon set ships
   (`OPERATIONS.md` §9 was corrected inside the allowed paths).

## Changed paths and exact revisions

- **Lineage ref `wo/008b-demo-header-verification`** (fast-forward commits, then fast-forward push):
  - `42b5dcf09bb199c9112b7bdc1ad4af8584584e61` — Phase A: `.docs/03-execution/reports/EXEC-008b-r0.md` (1 insertion, 1 deletion).
  - `74f97b0464cb13d32ef1e48bed99d652056c8c17`, `7872d87b404e7b817e7f6343f03f6f2ea89de066`,
    `971f797003b36ab004e17adf1b8646d1402d80a2` — Phase B, 20 paths, +1116/−66: `deployment/site.config.json`; `src/core/efs/uno-navigation-icon.ts`;
    `src/core/efs/uno-presentation.ts`; `src/core/efs/uno-presentation-shell.ts`; `src/application/plan-uno-site-navigation.ts`;
    `src/app/(site)/[...segments]/site-shell.tsx`; `src/components/uno-site-shell.tsx`; `src/app/globals.css`; the nine `public/brand/*.svg` demo marks;
    `tests/unit/uno-site-navigation.test.ts`; `docs/provenance/web1-demo-migration.md`; `OPERATIONS.md`.
  - the next commit adds **only** `.docs/03-execution/reports/EXEC-008a-r0.md`; its SHA is the candidate `candidate_sha` recorded in S05 and the handoff (a commit
    cannot attest its own SHA).
- **Communication `seaop/communication`** (one commit whose parent is `ce22c51…`): this report (`.docs/execution-report.md`), `.docs/state/streams/S05.yaml`
  (`record_revision` 5 → 6, checked), `.docs/handoffs/HO-UNO-EX-REV-M05-03.md` (new). No other communication path is touched.

## Acceptance criteria and verification evidence

Every claim below is evidenced in `971f797003b36ab004e17adf1b8646d1402d80a2:.docs/03-execution/reports/EXEC-008a-r0.md` (sections in brackets; the evidence commit adds
that report and nothing else).

| Criterion | Result | Evidence |
| --- | --- | --- |
| A1 — F1 redaction | Met | [§2] one commit, one path, `--numstat` 1/1, original blob reachable, scan 0 hits, no gate re-run |
| A2 — Clean exact base | Met | [§3.1] product tree at `42b5dcf…` equals `d5537ab4…` (only `.docs` differs); clean tree; same lineage ref only |
| A3 — Closed scope | Met | [§3.3] every changed path maps to the literal list; no dependency/lockfile/build/script/workflow/neutral change |
| A4 — Authored placement | Met | [§4.1, §6.2] top/bottom/omitted, sidebar ignores, returning restores, reserve measured, one landmark |
| A5 — Nine-combination proof | Met, with one inherited baseline-identical note | [§6.2–6.6] nine combos, rail states, no-script, theme, zoom, focus, anchors, skip link, footer; 360 px/200 % overflow inherited [§9.2] |
| A6 — Artwork provenance/rights/bytes/containment | Met | [§5] donor pin, paths, blob SHA-1, bytes, SHA-256 for all nine; MIT notice; `icon-services.svg` Provelopment original; demo-only containment |
| A7 — Artwork behaviour/accessibility | Met | [§4.2, §6.3] validated local references, toggle states, decorative images, accessible names, current-Page, keyboard order, no-script |
| A8 — Integrated comparison | Met | [§6.7–6.8] matched legacy/baseline/candidate captures and task-by-task table; differences dispositioned (approved toggle, restored How it works) |
| A9 — Regression and gates | Met except `test:distribution` (inherited, not green) | [§7, §7.1] gate table with exit codes and raw summaries; distribution failure reported with cause |
| A10 — Evidence and reporting | Met | this report, the S05 transition, the handoff, the technical evidence report with embedded captures and digests [§11] |
| A11 — Containment/stop | Met | [§10] `.temp/ex-run` and run-owned temp removed, no listener left, clean tree, no force-push or rewrite |
| A12 — Owner judgment reserved | Held | no Owner acceptance, integration, release or successor claim anywhere |

## Deviations, blockers and not-run checks

- **Observed, inherited, not repaired:** `pnpm test:distribution` (6 assertions; `/uno-context` absent from the gate's form-action whitelist since `4a14e94`).
- **Observed, inherited:** horizontal overflow at 360 px with 200 % text and 5 px at 320 px in the sidebar composition — identical on the baseline snapshot.
- **Observed, inherited:** `scripts/package-release.mjs` still emits the stale "no third-party icon set" sentence in the generated `NOTICE.md`.
- **Not independently observable:** serving model, tag, entitlement and credits (disclosed in the technical report).
- **Not run:** Windows + Linux both-candidate proof (UNO-M05-04); legacy live deployments (Owner-recorded HTTP 402); any integration, deployment, release or CI
  dispatch; the nine accepted 008b gates for Phase A.
- **Blocker:** none; one gate failure and three inherited observations are recorded for REV/MCA disposition.

## Workspace, documentation parity and hygiene

The lineage checkout stayed on `wo/008b-demo-header-verification` with a clean tracked tree after the final commit. The communication commit was written through a
temporary Git index (the communication branch was never checked out into this working tree), so no second worktree was touched. `.temp/ex-run/` (harnesses, raw
JSON captures, snapshots, gate logs) and the run-owned `uno-u06-*` temp directories were removed after the evidence was embedded in the technical report; no loopback
listener remains; remote lineage and communication tips were read back after the pushes.

## Remaining work and next handoff

Independent REV review of `WO-STD-008a` under `.docs/assignments/UNO-M05-03-EX-REV.md` r1 (subject `UNO-M05-03` r2, attempt 1), then its decision and next handoff.
Integration to `main` remains gated on UNO-GOV-01 acceptance/integration and separate authority; Owner quality judgment is reserved.

