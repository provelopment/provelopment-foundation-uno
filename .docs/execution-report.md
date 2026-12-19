# EX execution report — UNO-M05-03 r4 attempt 3: evidence-only correction of WO-STD-008a attempt-2 evidence (F1, F2)

## Run identity

- **Role / assignment / stream / attempt:** EX / `.docs/assignments/UNO-M05-03.md` r4 (bounded evidence-only corrective attempt 3; subject `UNO-M05-03`) / stream S05 / attempt 3.
- **Mode / workspace / report slot:** local-only execution; workspace alias `UNO-PERSISTENT` (exact root private in the Owner dispatch); report slot `.docs/execution-report.md` (replaces the MCA decision report at `5e9e0ceb35c017fba6f7ac75c7e3ede59a2b53b0`; that report remains reachable there).
- **Authority:** Owner dispatch `UNO-M05-03-CORR-DECIDE` r1 publication `5e9e0ceb35c017fba6f7ac75c7e3ede59a2b53b0:.docs/execution-report.md`; handoff `.docs/handoffs/HO-UNO-MCA-EX-M05-03-CORR2.md`; REV rework determination `b9916fed95c5f1960b972a0dbfbda8583b19c9f6:.docs/execution-report.md`; conditional readiness `b90fd934a3d9789c437943580b511609750a8a1d:.docs/execution-report.md`; fresh corrective authority `e4d4c498928ad6dee81194e267f31543937dcc4c:.docs/execution-report.md`; both plans (revision 6, eleven steps). Scope: submission to independent review only; no acceptance, closure, integration, release or deployment.
- **Model route (C5, client-supplied before any execution write):** the Owner confirmed through the client that this session is served by Ollama Cloud `deepseek-v4.1-flash:1214-cloud` with task/tool/browser capability, entitlement and sufficient approved credits active. Not shell-observable (`CLINE_ACTIVE=true` only; no `OLLAMA_API_KEY`; `ollama list` returns no models). Recorded as supplied; no provider switch, fallback or retroactive qualification claimed.
- **Environment:** Windows; PowerShell 7.7.1; Git 2.56.0.windows.3 (paging disabled with `--no-pager` before the first Git command); Node v26.13.1; pnpm 11.6.0; Next 16.4.6; Playwright 1.65.1 (Chromium headless); loopback only.
- **Pins verified at entry (observed):** `seaop/communication` `5e9e0ceb35c017fba6f7ac75c7e3ede59a2b53b0` (local fast-forwarded from `b9916fe…` to the remote tip at entry; the publication parent is `b9916fe…`); `wo/008b-demo-header-verification` `9df8cb912ca98351d36e87db5389428a62b7f0b5`; `main` `0f615e3215df388f23aea536a7414efdad627f57`; `template/neutral` `bc09fd0869183fcda4ec772ef019eeda1490f061`; seven remote heads, no tags.

### Entry checks (confirmed before writes)

- **Prior REV exited; state matched.** S05 at `record_revision` 13, `status: authorised`, `actor: EX`, `candidate_sha: null`, `base_sha: 9df8cb912ca98351d36e87db5389428a62b7f0b5`, `attempt: 3`; tracked tree clean; `.temp/` empty; no listener.
- **Framework manifest valid.** `.seaop/manifest.json` version `0.9-pilot`: 32/32 raw Git bytes and 32/32 disk bytes match; exact case-sensitive inventory (32 files plus `AGENTS.md`), no extra or missing file.
- **Read:** `AGENTS.md`; `.seaop/roles/ex.md`; `.seaop/procedures/ex.md`; git-github, model-allocation, software-engineering and verification skills; `.docs/project.md`; `.docs/architecture.md`; `.docs/plan.md`; `.docs/execution-plan.md` (revision 6); assignment r4; handoff; MCA decision report; REV report at `b9916fe…`; the attempt-2 technical report at `9df8cb9…`.
## Outcome and work performed

**Evidence-only correction complete: F1 and F2 corrected on the unchanged product and submitted for independent review.** No product, script, style, test, configuration, dependency, lockfile, workflow or neutral path changed; the fifteen gates were not repeated for this documentation-only delta (the order records them not required and REV independently re-ran all fifteen on `453383e…` with exit 0); no assertion was weakened or removed.

**Technical evidence commit.** `baa2a351d49865ebcfa6b6b1e2c9649048b10273` on `wo/008b-demo-header-verification` (parent `9df8cb912ca98351d36e87db5389428a62b7f0b5`), one commit, only `.docs/03-execution/reports/EXEC-008a-r0.md` (+101/−67); fast-forward pushed; `git ls-remote origin refs/heads/wo/008b-demo-header-verification` read back `baa2a351d49865ebcfa6b6b1e2c9649048b10273`. The push target `wo/**` is outside the workflow push triggers (`branches: [main, work/uno-assurance]`), so no CI, PR, release or deployment effect.

**F1 — long-label mobile-overlay evidence re-exercised.** An isolated snapshot of the frozen product was extracted with `git archive` into the run scratch (619/619 files matched the `453383e…` tree; sampled blobs byte-identical), installed cache-only (`pnpm install --offline --frozen-lockfile`, exit 0), built (`pnpm build`, Next 16.4.6, exit 0) and served loopback (`next start -H 127.0.0.1 -p 3459`, `UNO_CANONICAL_ORIGIN=http://127.0.0.1:3459`, `NEXT_TELEMETRY_DISABLED=1`). Playwright 1.65.1 Chromium headless; fresh context per case; viewport height 850; deviceScaleFactor 0.5; JPEG quality 55; non-loopback requests blocked and counted 0; console errors 0; HTTP 200 at `/demo-1/en-001` with the product's own `uno-nav=sidebar` cookie; rail disclosure opened; 200 % text via `html { font-size: 200% !important }` after load. Replacement reached the visible panel labels and accessible names: `.uno-rail a` `aria-label` 12, `.uno-rail__panel-label` 6, `.uno-nav__label` 6, `.uno-context__label` 4, `.uno-context__current` 1, `.uno-context__select option` 31, `.uno-context__go` `aria-label` 3; every visible panel label and link `aria-label` then read "Frequently asked questions about our services and pricing".

| Case (product `453383e…`, panel open) | Visible panel links | Link height · lines | Label clipped | Panel width | `scrollWidth` / viewport | Crossing elements | Context select width | New capture (bytes · SHA-256 first 16) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 320 px, 100 % text | 6 | 56.16 px · 2 lines | no | 272 px | 320 / 320 | 0 | 206.4 | `long-320-sidebar-open.jpg` (6688 · `8e36ff39f5627754…`) |
| 360 px, 200 % text | 6 | 311.94 px · 6 lines | no | 306 px | 360 / 360 | 0 | 197.2 | `long-360-sidebar-open-200.jpg` (9038 · `3d1bd4da176414bd…`) |

The `.uno-rail__inner` box measured left 0 px in both cases; the 88 px summary target at 360 px/200 % spans 4–92 px inside the viewport; the rail strip is 48 px (320 px/100 %) and 54 px (360 px/200 %). No document horizontal overflow, no element crossing the viewport, no clipped label, no anchor overflow. No product defect was exposed; no product change made. The two §13.1 captures were replaced with captures that visibly show the long replacement labels (viewed); the attempt-2 captures remain reachable at `9df8cb9…` (5518 bytes · `8746b42351108e64…`; 3215 bytes · `ebd6b0c0ddf96606…`). The §12.5 note, two rows and closing paragraph were corrected in place with marked `[Attempt 3 correction: …]` notes; §0.4 records method and values.

**F2 — §13.2 index corrected.** All 54 listed names lost the doubled `.jpg.jpg` suffix; the 23 attempt-2 captures embedded in §13.1 now record `§13.1 embed` (19 new-at-attempt-2 rows and the regenerated `top-360.jpg` row were `§6 embed (same digest)`; 3 `digest-identical` rows keep that relation beside `§13.1 embed`; the regenerated `top-360.jpg` row notes the 1-byte difference from the §6 capture). Digests and byte counts of all other rows are unchanged; the two replaced rows carry the new values. Machine checks on the edited report: 49 embedded captures decode to their listed byte counts (23 in §13.1, 26 in §6), 54 rows, 0 doubled names, 0 row/embedded mismatches, 23 `§13.1 embed` rows, 16 `§6 embed` rows (the attempt-1 captures embedded in §6). Marked `[Attempt 3 correction: …]` notes added to §13.1 and §13.2; §0.4 added; header rows updated. All 26 attempt-1 captures and all unchanged attempt-2 captures are retained; prior blobs reachable (`56ae229…` attempt 1, `9df8cb9…` attempt 2).
## Changed paths and exact revisions

- **Technical ref `wo/008b-demo-header-verification`:** `9df8cb912ca98351d36e87db5389428a62b7f0b5` → `baa2a351d49865ebcfa6b6b1e2c9649048b10273` (single commit). Changed: `.docs/03-execution/reports/EXEC-008a-r0.md` (+101/−67). Product tree identity: `git diff --stat 453383e…baa2a35 -- . ':!.docs'` empty (exit 0); `git diff --name-status 9df8cb9…baa2a35` lists only the report; `git diff --name-status 453383e…baa2a35 -- public/brand` empty (nine artwork files identical).
- **Communication ref `seaop/communication`:** this report replaces the MCA decision report at `5e9e0ce…`; `.docs/state/streams/S05.yaml` `record_revision` 13 → 14 (`status: submitted-for-review`, `actor: REV`, `revision: 4`, `attempt: 3`, `base_sha: 9df8cb912ca98351d36e87db5389428a62b7f0b5`, `candidate_sha: baa2a351d49865ebcfa6b6b1e2c9649048b10273`, `next_action: independent-review-of-wo-std-008a-attempt-3-corrected-evidence`); new `.docs/handoffs/HO-UNO-EX-REV-M05-03-CORR2.md`. No other record changed; the subject order r4, the MCA handoff `HO-UNO-MCA-EX-M05-03-CORR2.md` and the conditional receiving assignment `UNO-M05-03-CORR-REV2.md` r1 stay in the tree and remain reachable at `5e9e0ce…`.

## Acceptance criteria and verification evidence

- **C3 (F1):** met on the record by the re-exercise above and the two replaced captures; every statement in the corrected §12.5 rows and paragraph is tied to the recorded rows and captures; no not-run case is claimed as exercised.
- **F2:** met; machine cross-checks listed above.
- **Product unchanged:** identity checks above; the fifteen gates are not re-run for this documentation-only delta (REV independently re-ran them on `453383e…`, exit 0) and none was waived or weakened.
- **R1–R7 and C1–C5:** unchanged from the independent re-verification (R1–R5 confirmed by REV; C1, C2 and C4 met; C3 corrected here; C5 recorded above).
- **Observed / supplied / not run:** observed — snapshot, build, browser measurements, capture digests, report machine checks, product identity, remote readback of the pushed commit; supplied — REV's fifteen-gate results for `453383e…` and the unchanged attempt-2 rows/captures; not run at attempt 3 — the fifteen gates, the other five long-label cases, the nine viewport/layout combinations and all other §12 browser runs (not required for this evidence-only delta; disclosed, not claimed as re-observed).

## Deviations, blockers and not-run checks

- **None for scope; no product defect.** The re-exercise confirmed the product wraps the long labels correctly in the open mobile panel.
- **Not run:** the fifteen gates (documentation-only delta; REV independently re-ran them on `453383e…`); all browser cases other than the two re-exercised long-label mobile-overlay cases; Windows/Linux both-candidate proof (UNO-M05-04); any integration, deployment, release, tag, branch deletion or CI dispatch.
- **Routine notes:** one run-owned file in the system temporary folder, created by an accidental shell redirect during read-only analysis, was removed and its absence verified (exact path kept in the private Owner return); all other scratch stayed under the run directory in `.temp/` with TEMP/TMP/TMPDIR redirected there.

## Workspace, documentation parity and hygiene

- **Checkout:** `seaop/communication` at `5e9e0ce…` before this commit; the technical lineage is not checked out; the two trees were kept separate.
- **Scratch:** the run directory under `.temp/` (product snapshot of `453383e…` with its build, harness scripts, `results.json`, two JPEG captures, logs, redirected temp) is removed before returning; `.temp/` verified empty; the probe server was killed and no listener remains on 127.0.0.1:3459; loopback only, no provider, deployment or CI call.
- **Pre-existing ignored artefacts** in the persistent checkout (`.next/`, `node_modules/`, `next-env.d.ts`, `tsconfig.tsbuildinfo`) were not touched.
- **Post-publication state:** `seaop/communication` fast-forward pushed to the remote; remote SHA and file readback verified in the Owner return.

## Remaining work and next handoff

- S05 `record_revision` 14: `status: submitted-for-review`, `actor: REV`, `revision: 4`, `attempt: 3`, `candidate_sha: baa2a351d49865ebcfa6b6b1e2c9649048b10273`, `next_action: independent-review-of-wo-std-008a-attempt-3-corrected-evidence`.
- Handoff: `.docs/handoffs/HO-UNO-EX-REV-M05-03-CORR2.md`. Independent REV review under conditional assignment `.docs/assignments/UNO-M05-03-CORR-REV2.md` r1, subject to explicit Owner dispatch; REV must qualify its own independent model family before acting.
- No acceptance, integration, release, deployment or successor authority is claimed. Owner visual judgment and the UNO-GOV-01 integration hold remain.
