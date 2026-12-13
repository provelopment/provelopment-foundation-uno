---
id: EXEC-002-r0
work_order: WO-STD-002
class: Standard
status: Submitted for Closure Review (blocking gate finding escalated)
milestone: M-02
branch: wo/002-browser-geometry-and-shared-shell-verification
rework_cycle: 0
base_commit: 6504e5822b49c1ba0d1ac782ff3be60881ec126d
head_commit: c11cd7701bc414e8cd7127d4596de1c98b6e77f1
updated_by: EX-Tier3
---

# Execution Report — EXEC-002-r0

**Work Order:** `WO-STD-002` — Real-Browser Geometry, Reflow, Site-Switcher & Shared Shell Verification
**Branch:** `wo/002-browser-geometry-and-shared-shell-verification`, created from `6504e5822b49c1ba0d1ac782ff3be60881ec126d` (`work/uno-assurance` HEAD after `WO-STD-001` closed at `REV-001-r0`).
**Implementation commit:** `c11cd7701bc414e8cd7127d4596de1c98b6e77f1` — this report is committed immediately after it.

> **Read Section 5 first.** Real Chromium reproduced **two** genuine shared defects; both are corrected in `src/app/globals.css` and re-measured. One Section 10 gate (`pnpm test:http`) fails on an assertion that is **provably pre-existing at the base commit** and cannot be satisfied inside this work order's whitelist — it is reported, evidenced, and escalated rather than worked around.

## 1. Summary of Changes

Two reported responsive defects, both reproduced in real headless Chromium against the local production build, both corrected with one generic rule each in the shared stylesheet. No per-Site CSS, no hardcoded demo identifiers, no new dependency, no client-side boundary, and no change to `UnoSiteHeader` / `UnoSiteNavigation` / `UnoSiteRail` markup (ADR-002 intact).

1. **`src/app/globals.css` — the mobile rail ignored its own band.** `.uno-rail[data-state="expanded"] { inline-size: var(--uno-rail-expanded) }` (0,2,0) outranked the mobile band's `.uno-rail { inline-size: var(--uno-rail-compact) }` (0,1,0), so a visitor who had saved "expanded" on a desktop got a **220px fixed strip on a 390px phone**. Measured: the strip covered the header's own controls — `document.elementFromPoint` at the Site-switch summary's centre returned an `<li>` of the rail's own list, and Playwright could not click the summary at all (`locator.click: Timeout 30000ms exceeded`, 57 retries) — and the reading column was left a sliver. Corrected by pinning the fixed strip to the compact width at any persisted state inside the existing `max-width: 47.999rem` band; the in-flow rail above the band still honours `expanded`.
2. **`src/app/globals.css` — the Site-switch panel opened off-screen on a phone.** `.uno-sites__panel` aligns its trailing edge to its control's trailing edge, and on a phone the controls row starts at the Page's own inline-start edge, so the 16rem panel opened **41.3px past the left edge at 390×844 and 42.5px at 360×800** — the first characters of every one of the nine labels were clipped (the document did not scroll, so nothing could reveal them). Corrected below the band by holding both inline edges to a 0.5rem window inset while leaving the block inset unset, so the panel still opens under its own summary.
3. **`docs/architecture/connect-shell.md`** — the two corrections and their measured numbers are recorded in the shell's reconciled contract, beside the existing `S1`/`S2` notes, so the next reader inherits the invariant rather than the bug.

## 2. Method

`pnpm build` and `pnpm start` on `127.0.0.1:3100`; real headless Chromium (`playwright@1.65.1`, cached at `.temp/uno-u03-browsers`) driven by an ephemeral harness in `.temp/`, deleted before submission.

The build binds an authority by **exact** `Host`, and a request carrying `uno-starter.example:3100` is not that authority (`404`), so every browser request was forwarded to the local server with `Host: uno-starter.example` — the same header `scripts/verify-u01-http.mjs` sends — and the response was fulfilled unchanged. Cookies, `accept-language` and every other browser header were forwarded too, so the composition (`uno-nav`), rail state (`uno-rail`) and scheme (`uno-theme`) preferences were genuinely in force: the sweeps render `sidebar` where `sidebar` was requested, which the earlier header-stripping draft did not.

Matrix: **6 routes** (`/`, `/en-001`, `/germany/en-001`, `/demo-1/en-001`, `/demo-1-london/en-gb`, `/demo-2/en-001`) × **3 compositions** (`bar`, `sidebar` + `compact`, `sidebar` + `expanded`) × **4 viewports** (`1440×900`, `1280×800`, `390×844`, `360×800`) × **2 schemes** = **144 navigations**, plus 72 open-panel measurements, 40 bar-clearance measurements, 9 live Site-switch target checks and 2×9 server-latency samples. **Zero non-200 responses, zero harness errors** (after the two corrections; the pre-fix sweep aborted on the unclickable control, which is itself the reproduction).

## 3. The Two Defects, Before and After

| # | Measurement (Chromium) | Before | After |
| --- | --- | --- | --- |
| 1 | Rail box, `sidebar` + `expanded`, 390×844 | `220 × 844` fixed strip over the Page | `48 × 844` fixed strip |
| 1 | Rail box, `sidebar` + `expanded`, 360×800 | `220 × 800` | `48 × 800` |
| 1 | Site-switch summary reachable by a real click, 390×844 / 360×800 | **NO** — `elementFromPoint` at its centre returned `div.uno-frame__body < nav.uno-rail < div.uno-rail__inner < ul.uno-rail__list < li`; Playwright timed out after 57 retries | **YES** in all five probed combinations; the panel opens with 9 options |
| 2 | Open panel, `bar`, 390×844 | `x = -41.3`, right `214.7 / 390` — left edge off-screen | `x = 23.6`, right `279.6 / 390` — fully inside |
| 2 | Open panel, `bar`, 360×800 | `x = -42.5`, right `213.5 / 360` | `x = 22.4`, right `278.4 / 360` — fully inside |
| 2 | Open panel, `sidebar` + `compact`, 390×844 | `x = -41.3` (all modes rendered `bar` in the pre-cookie draft) | `x = 71.6`, right `369.7 / 390` — fully inside |
| 2 | Panels outside the viewport, 72 measurements | 12 (every mobile `foundation-main` panel, both schemes) | **0** |

Defect 1 was found by the harness itself: the sweep aborted on `mobile-390x844 sidebar-expanded light /demo-1/en-001: locator.click: Timeout 30000ms exceeded`, and a targeted probe (`elementFromPoint`, rail box, `data-state`, computed `inline-size`) identified the 220px strip as the cause. Defect 2 was measured directly from the panel's own `getBoundingClientRect()`.

## 4. Measured Chromium Geometry (after correction)

Header box, H1 origin and horizontal overflow across every composition, viewport and the two representative Sites (`light`; the `dark` sweep returned identical geometry):

| Viewport | Composition | Rendered | Header h | H1 y | scrollWidth / innerWidth |
| --- | --- | --- | --- | --- | --- |
| 1440×900 | `bar` | bar | 73.8 | 169.8 | 1440 / 1440 |
| 1440×900 | `sidebar` compact | sidebar | 73.8 | 169.8 | 1440 / 1440 |
| 1440×900 | `sidebar` expanded | sidebar | 73.8 | 169.8 | 1440 / 1440 |
| 1280×800 | `bar` | bar | 73.8 | 169.8 | 1280 / 1280 |
| 1280×800 | `sidebar` compact | sidebar | 73.8 | 169.8 | 1280 / 1280 |
| 1280×800 | `sidebar` expanded | sidebar | 73.8 | 169.8 | 1280 / 1280 |
| 390×844 | `bar` | bar | 235.4 | 283.4 | 390 / 390 |
| 390×844 | `sidebar` compact | sidebar | 235.4 | 283.4 | 390 / 390 |
| 390×844 | `sidebar` expanded | sidebar | 235.4 | 283.4 | 390 / 390 |
| 360×800 | `bar` | bar | 235.4 | 283.4 | 360 / 360 |
| 360×800 | `sidebar` compact | sidebar | 235.4 | 283.4 | 360 / 360 |
| 360×800 | `sidebar` expanded | sidebar | 235.4 | 283.4 | 360 / 360 |

`/demo-1/en-001` (the same six cells per viewport) is identical at 1440, 1280 and 390 (`113.8 / 169.8`, `113.8 / 169.8`, `235.4 / 267.4`). At **360×800 only**, this Site and `/demo-1-london/en-gb` rewrap their control group when the 48px strip is present: header `235.4 → 245.3`, H1 `267.4 → 277.3` (**+9.9px**; london `+7.1px`). That is the strip's own width removing 48px of inline room from the header, not a layout fault — the identity, the controls and the H1 stay in order, nothing overlaps or clips, and both rail states agree with each other. Removing it would require reserving the same 48px in `bar` (a 48px empty gutter on every phone page) or letting the strip paint over the brand, so it is recorded as Observation `O-1` instead of being "fixed" by degrading the other composition.

Site-switch panel containment when open (72 measurements; **0** outside the viewport):

| Viewport | Composition | Route | Panel x | Panel right / innerWidth | Width | Options |
| --- | --- | --- | --- | --- | --- | --- |
| 1440×900 | `bar` | foundation-main | 645 | 901 / 1440 | 256 | 9 |
| 1440×900 | `sidebar` compact | landscapes-ww | 595 | 901.2 / 1440 | 306.1 | 9 |
| 1280×800 | `bar` | foundation-main | 565 | 821 / 1280 | 256 | 9 |
| 1280×800 | `sidebar` compact | cleaning-ww | 565.2 | 821.2 / 1280 | 256 | 9 |
| 390×844 | `bar` | foundation-main | 23.6 | 279.6 / 390 | 256 | 9 |
| 390×844 | `bar` | landscapes-ww | 23.6 | 321.7 / 390 | 298.1 | 9 |
| 390×844 | `sidebar` compact | foundation-main | 71.6 | 327.6 / 390 | 256 | 9 |
| 390×844 | `sidebar` compact | landscapes-ww | 71.6 | 369.7 / 390 | 298.1 | 9 |
| 360×800 | `bar` | foundation-main | 22.4 | 278.4 / 360 | 256 | 9 |
| 360×800 | `bar` | landscapes-ww | 22.4 | 320.5 / 360 | 298.1 | 9 |
| 360×800 | `sidebar` compact | foundation-main | 70.4 | 326.4 / 360 | 256 | 9 |
| 360×800 | `sidebar` compact | landscapes-ww | 70.4 | 345.6 / 360 | 275.2 | 9 |

Every open panel reported **9** options and exactly **1** `aria-current`; panel `z-index` is `18` (above page content, below nothing that overlaps it); measured contrast is **7.53–18.14** for a normal row and **12.38** minimum for the marked current row (WCAG AA text needs 4.5).

Persistent `bar` clearance at the document end (scrolled until the offset stops moving; `light`):

| Viewport | Route | Bar top | Bar height | Footer bottom | Last focus bottom | Reserved |
| --- | --- | --- | --- | --- | --- | --- |
| 1440×900 | foundation-main | 869.9 | 30.1 | 836.4 | 804.4 | 64px |
| 1440×900 | landscapes-ww | 869.9 | 30.1 | 835.8 | 803.8 | 64px |
| 1280×800 | foundation-main | 769.9 | 30.1 | 735.8 | 703.8 | 64px |
| 1280×800 | landscapes-ww | 769.9 | 30.1 | 735.8 | 703.8 | 64px |
| 390×844 | foundation-main | 813.9 | 30.1 | 780.5 | 554.3 | 64px |
| 390×844 | landscapes-ww | 782.5 | 61.5 | 779.5 | 747.5 | 64px |
| 360×800 | foundation-main | 769.9 | 30.1 | 736.5 | 510.3 | 64px |
| 360×800 | landscapes-ww | 738.5 | 61.5 | 735.6 | 703.6 | 64px |

The reserve (`--uno-bar-reserve`: `padding-block-end` **and** `scroll-padding-block-end`, both `64px`) clears the bar at its worst measured height, **61.5px** — the two-row wrapped bar on a phone. The footer's last focusable control sits above the bar's top in every cell, so nothing is obscured. **40 / 40 clearance measurements pass.**

Server render latency for the nine proven destinations (two passes, measured against the local server):

| Destination | Pass 1 | Pass 2 | Delta |
| --- | --- | --- | --- |
| `/en-001` | 1827.3 | 1729.6 | −5.3% |
| `/germany/en-001` | 1709.6 | 1731.3 | +1.3% |
| `/demo-1/en-001` | 1826.4 | 1805.7 | −1.1% |
| `/demo-1-london/en-gb` | 1830.2 | 1852.5 | +1.2% |
| `/demo-1-los-angeles/en-us` | 1778.9 | 1832.6 | +3.0% |
| `/demo-1-new-york/en-us` | 1801.4 | 1836.6 | +2.0% |
| `/demo-1-sydney/en-au` | 1841.7 | 1821.3 | −1.1% |
| `/demo-1-toronto/en-ca` | 1795.8 | 1825.2 | +1.6% |
| `/demo-2/en-001` | 1838.1 | 1840.3 | +0.1% |
| **total (9 destinations)** | **16249** | **16275** | **+0.2%** |

**Bounded, with a measured control.** The spread across all nine Sites is 1709.6–1841.7ms (**≤7.7%**), the second pass is **+0.2%** against the first (no growth, no leak), and a plain `404` — which never composes the shell or the switcher — measured **1596ms** against `/en-001`'s 1657–1808ms in the same session. The cost is therefore the shared request pipeline (authority resolution, EFS manifest validation, page planning), not `planUnoServingSiteSwitch`, which adds at most ~100–150ms. **No material degradation attributable to the switcher was observed, so `src/config/uno-serving.ts` was deliberately not optimised** — there was nothing to attribute, and Home fallback was left untouched.

Other measured facts: brand mark box **32×32** in every cell (`inline-size`/`block-size` 2rem, `object-fit: contain`); keyboard `Tab` path `button.uno-mode__link → button.uno-mode__link → button.uno-theme__link → button.uno-theme__link` with a visible outline at **every** stop on all four viewports; landmark structure `1 primary nav + 1 bar + 0 rail` in `bar` and `1 + 0 + 1` in `sidebar` in **144/144** rows; **9/9** Site-switch targets answered `200` with exactly one `aria-current` on the current Site.

| Site-switch target | Status |
| --- | --- |
| `https://uno-starter.example/en-001` | 200 (current) |
| `https://uno-starter.example/germany/en-001` | 200 |
| `https://uno-starter.example/demo-1/en-001` | 200 |
| `https://uno-starter.example/demo-1-london/en-gb` | 200 |
| `https://uno-starter.example/demo-1-los-angeles/en-us` | 200 |
| `https://uno-starter.example/demo-1-new-york/en-us` | 200 |
| `https://uno-starter.example/demo-1-sydney/en-au` | 200 |
| `https://uno-starter.example/demo-1-toronto/en-ca` | 200 |
| `https://uno-starter.example/demo-2/en-001` | 200 |

## 5. Findings

| ID | Severity | Finding | Evidence | Disposition |
| --- | --- | --- | --- | --- |
| `F-1` | **Major (blocking gate, pre-existing)** | `pnpm test:http` exits `1`: `verify-u01-http: 741 passed, 1 failed — the only absolute links are the two approved repository anchors (11 absolute links)`. The assertion (`scripts/verify-u01-http.mjs:369–373`) requires the intro page's raw HTML to carry exactly two `href="http(s)://…"` values. The committed starter's Website Directory (`R1`) renders **nine** proven Site Home links beside the two approved GitHub anchors: 2 + 9 = **11**. | Measured twice in this session: (a) on this branch at `c11cd77`; (b) with this work order's changes **stashed**, rebuilt at the base commit `6504e58` — identical `741 passed, 1 failed` and the identical message. Both runs' tails are quoted in Section 7. | **Not caused by `WO-STD-002`**, and not fixable inside its Section 5 whitelist: the assertion lives in `scripts/**` (not whitelisted), and the only in-scope alternative — making the Directory emit site-relative hrefs in `src/config/uno-serving.ts` — would replace each Site's own proven canonical destination with a relative one to satisfy a stale count, a behavioural regression dressed as a fix. **Escalated to MCA** with three candidate dispositions below. |
| `O-1` | Observation | At **360×800 only**, `/demo-1/en-001` and `/demo-1-london/en-gb` rewrap their header control group when the 48px rail strip is present: header `235.4 → 245.3`, H1 `267.4 → 277.3` (+9.9px; london +7.1px). Desktop (1440/1280) and 390×844 are identical across `bar` / `sidebar` compact / `sidebar` expanded, and both rail states agree with each other at 360. | Section 4 table A and the drift scan over all 144 rows: **4** groups (2 routes × 2 schemes) at 360×800, **0** elsewhere. | Reported, not patched. The shift is the composition's own 48px strip; removing it would cost a 48px empty gutter in `bar` on every phone page or let the strip paint over the brand. No overlap, clipping or overflow accompanies it. |
| `O-2` | Observation | The persisted `expanded` rail state has no width effect below the band after this correction (it still governs the in-flow rail above the band and the panel/strip semantics everywhere). | Defect 1's before/after table. | Intended: the strip is a fixed overlay below the band, where a 13.75rem expansion was the defect. Documented in `docs/architecture/connect-shell.md`. |

### `F-1` — candidate dispositions for the MCA (`Tier 1`)

1. **Reconcile the assertion in a follow-on work order** — amend `scripts/verify-u01-http.mjs` so the intro page may carry the nine declared Site origins (e.g. assert that the only absolute links are the two repository anchors **plus** origins declared in `deployment/uno.config.json`). This is the disposition that matches the committed product and keeps the gate meaningful.
2. **Authorise relative Directory hrefs** — change `planUnoServingSiteDirectory` to emit path-relative hrefs. A product decision: it makes the nine destinations relative to whichever host serves the page, which is arguably wrong for a multi-origin installation and would need its own ADR note.
3. **Record a waiver** — accept `pnpm test:http` as pre-existing red until the Gate 2 audit reconciles the U01 assertions with the `R1` Directory.

`WO-STD-002` does not choose between them: each exceeds its Section 5 boundary or changes product behaviour for a non-defect, which Section 14 sends to the MCA rather than to the Executor.

## 6. Section 9 Acceptance Criteria

| Criterion | Result |
| --- | --- |
| Zero horizontal overflow (`scrollWidth ≤ innerWidth`) across all tested routes, modes and themes | **PASS** — 144/144 rows equal |
| `.uno-header` box and `.uno-page-head` H1 stable when toggling `bar` ↔ `sidebar` (compact/expanded) | **PASS on desktop 1440/1280 and at 390×844 (all 6 routes).** At 360×800, 4 of 12 groups rewrap by 7.1–9.9px — see `O-1` |
| Open `<details>` panel fully visible within the viewport on desktop and mobile (`360×800`), marks `aria-current`, offers all 9 valid demo Sites | **PASS after correction** — 72/72 panels inside the viewport (12 were not, before), 9 options each, exactly 1 `aria-current` |
| Persistent bottom `bar` does not obscure footer content or focus targets | **PASS** — 40/40 clearance cells; reserve 64px ≥ worst bar 61.5px |
| All Section 10 gates exit `0` | **7 of 8 PASS.** `pnpm test:http` fails on the pre-existing `F-1` — escalated |

## 7. Local Verification Results

Executed from the repository root on `wo/002-browser-geometry-and-shared-shell-verification` at `c11cd77`. Windows (PowerShell 7). The local `pnpm start` server was **stopped** before `pnpm test:http` (Stage 3 condition; `test:http` starts its own server on an ephemeral loopback port).

| Command | Exit | Raw summary |
| --- | --- | --- |
| `pnpm lint` | `0` | `eslint .` — no output (0 errors, 0 warnings) |
| `pnpm typecheck` | `0` | `tsc --noEmit` — no output (0 errors) |
| `pnpm test` | `0` | `Test Files  83 passed (83)` / `Tests  2007 passed (2007)` / `Duration  23.22s` |
| `pnpm test:architecture` | `0` | `tests 24 / pass 24 / fail 0 / duration_ms 200.6985` |
| `pnpm test:boundaries` | `0` | `boundary check: 177 files, 516 resolved edges, 0 violations` |
| `pnpm test:docs` | `0` | `tests 4 / pass 4 / fail 0 / duration_ms 73.3951` |
| `pnpm build` | `0` | `Compiled successfully`; TypeScript finished; static pages generated; 13 routes + middleware proxy |
| `pnpm test:http` | **`1`** | `verify-u01-http: 741 passed, 1 failed` — `the only absolute links are the two approved repository anchors (11 absolute links)` |

Raw tail of the failing gate (unedited):

```text
PASS  the 404 page offers the demonstration homepage as its way back
PASS  the 404 page no longer mentions the old technical baseline
PASS  the 404 page does not advertise a published Site or Page
PASS  server stayed up for the whole run
PASS  loopback port released after shutdown
verify-u01-http: FAILED
  - the only absolute links are the two approved repository anchors (11 absolute links)

verify-u01-http: 741 passed, 1 failed
[ELIFECYCLE] Command failed with exit code 1.
```

The same gate at the **base commit** `6504e58`, with this work order's two files stashed and the tree rebuilt:

```text
PASS  the 404 page does not advertise a published Site or Page
PASS  server stayed up for the whole run
PASS  loopback port released after shutdown

verify-u01-http: 741 passed, 1 failed
verify-u01-http: FAILED
  - the only absolute links are the two approved repository anchors (11 absolute links)
[ELIFECYCLE] Command failed with exit code 1.
```

Identical counts, identical message: `F-1` predates this work order. All 741 other assertions pass on both trees.

## 8. Workspace Hygiene Confirmation

- **`.temp/uno-u03-browsers` preserved:** `YES` — present and untouched (`True` after the run); the Chromium sweep was pointed at it through `PLAYWRIGHT_BROWSERS_PATH`.
- **Run-created artefacts:** every harness script, matrix JSON, log, PID file and error dump this run produced was confined to `.temp/` and has been **deleted** (`.temp/wo002-*`); only the pre-existing browser cache remains. No screenshot or scratch script is left in the repository.
- **No pre-existing scratch touched:** no other file or directory under `.temp/` was created, modified or removed.
- **Local server:** stopped before `pnpm test:http`; `127.0.0.1:3100` confirmed free (`server stopped, port free`), and no `node` process from this run is left alive.
- **Transmitting integrations:** untouched and OFF — no enquiry dispatch, no analytics transmission, no credential, no DNS change.

## 9. Raw Diff Proof

Both commands were captured with `HEAD` at the implementation commit `c11cd7701bc414e8cd7127d4596de1c98b6e77f1`; this report is the commit that immediately follows.

### `git diff --name-only 6504e5822b49c1ba0d1ac782ff3be60881ec126d..HEAD`

```text
docs/architecture/connect-shell.md
src/app/globals.css
```

Two of the eight `WO-STD-002` Section 5 paths — the shared stylesheet and the shell's architecture note. `src/components/uno-site-shell.tsx`, `src/app/(site)/[...segments]/site-shell.tsx`, `src/app/(site)/[...segments]/page.tsx`, `src/app/(demo)/page.tsx` and `src/config/uno-serving.ts` are untouched, because real-browser inspection found no defect that required them. At submission the range additionally lists `.docs/03-execution/reports/EXEC-002-r0.md`, which Section 5 authorises via `EXEC-002-r*.md`.

### `git diff --stat 6504e5822b49c1ba0d1ac782ff3be60881ec126d..HEAD`

```text
 docs/architecture/connect-shell.md |  8 ++++++++
 src/app/globals.css                | 19 +++++++++++++++++++
 2 files changed, 27 insertions(+)
```

Zero deletions: both corrections are additive CSS rules inside the existing mobile band plus documentation, so no existing declaration was rewritten and no per-Site selector or demo identifier was introduced.

## 10. NEXT-AGENT HANDOFF

```markdown
### NEXT-AGENT HANDOFF
* **Current Stage:** Stage 4: Implementation (complete; one blocking gate finding escalated)
* **Target Role:** Reviewer (REV - Tier 2)
* **Active Work Order:** WO-STD-002-browser-geometry-and-shared-shell-verification
* **Target Branch:** wo/002-browser-geometry-and-shared-shell-verification
* **Base Commit SHA:** 6504e5822b49c1ba0d1ac782ff3be60881ec126d
* **Head Commit SHA:** c11cd7701bc414e8cd7127d4596de1c98b6e77f1 (implementation; branch HEAD adds this EXEC report as the following commit)
* **Artefacts Produced:**
  * `src/app/globals.css` (+19 lines: mobile rail width, panel containment)
  * `docs/architecture/connect-shell.md` (+8 lines: the two invariants and their measurements)
  * `.docs/03-execution/reports/EXEC-002-r0.md`
* **Local Verification Status:**
  * `pnpm lint`: PASS (0 errors, 0 warnings)
  * `pnpm typecheck`: PASS (0 errors)
  * `pnpm test`: PASS (83 files / 2007 tests)
  * `pnpm test:architecture`: PASS (24/24 tests)
  * `pnpm test:boundaries`: PASS (177 files, 516 edges, 0 violations)
  * `pnpm test:docs`: PASS (4/4 tests)
  * `pnpm build`: PASS (compiled, static pages generated)
  * `pnpm test:http`: FAIL (741 passed, 1 failed) — pre-existing at `6504e58`, proven with the work order's changes stashed; see `EXEC-002-r0.md` `F-1`
* **Required Next Action:** Execute Stage 5 Closure Review of `WO-STD-002` on `wo/002-browser-geometry-and-shared-shell-verification`: diff-first boundary check `git diff --name-only 6504e5822b49c1ba0d1ac782ff3be60881ec126d..HEAD` against Section 5 (expect `src/app/globals.css`, `docs/architecture/connect-shell.md`, `EXEC-002-r0.md`), confirm the two reproduced defects and their before/after Chromium numbers, verify zero "tests on tests", then decide on `F-1`: if you accept the base-commit proof that `pnpm test:http` was already red on the committed starter's Website Directory, close the work order with `F-1`/`O-1` recorded and escalate `F-1` to the MCA (`Tier 1`) for a gate-reconciliation work order; if you do not accept it, return `Rework Required` naming the evidence you require. Then hand off to Executor (EX - Tier 3) for `WO-STD-003` on `wo/003-secondary-demo-page-families-and-composition` only once `F-1` has an MCA disposition.
```






