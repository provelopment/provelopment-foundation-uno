# Execution report — IC6 operational assurance, in four increments

**Assignment:** [current WIP](plan/wip-plan.md). **Authority:** the Owner request that carried the current-WIP prompt, with [AGENTS.md](../AGENTS.md)
and the [MCA procedure](mca-sop.md). **Date:** 2026-12-04. **Assigned branch:** `work/uno-assurance`. **Documentation branch:** `docs/mca-ia`.

Nothing here merges main, deploys, releases or tags, and every transmitting integration stays OFF. No provider was activated and no visitor data left
the machine.

## 1. Revisions

| What | Where | Revision |
| --- | --- | --- |
| Canonical documentation base adopted | `docs/mca-ia` | `85407f0d3957d16cee2e2fb15cb390891d04dc4c` |
| Previous technical head | `work/uno-assurance` | `2a182c4eb581facf4972b6439d36671fb6ab6b13` |
| **Implementation head** | `work/uno-assurance` | `4f6896132a0959653f7559fe2c9711bef236c11b` |
| Accepted candidate identity (unchanged) | payload / metadata | `585ca9ef8d6d8b990c90f27b449c417d0bbe87cf45d7b0947c14e90d4a0d1ed9` / `7aafdcb720e2c4e406b03bee051fca33fa8613d38715bc59794bdcfc653ebf3f` |
| Preserved local candidate (untouched) | `main` | `12743d8` |
| Published production baseline (untouched) | `origin/main` | `cc78e3618d09a151d02dfc7960f74f2167b0383d` |

Five commits, each one increment and each preserved only once its gates were green: `60fe3e4` (analytics POST boundary), `a507207` (keyboard and
contrast), `8e7b425` (preference geometry), `577d2ba` and `4f68961` (operational evidence and its two gate corrections). No installation, payload or
housekeeping work was repeated; the accepted payload digest is unchanged because nothing the release ships was touched.

## 2. Increment 1 — the analytics POST boundary

The outcome mapping lives in the handler and the forwarder's own tests stopped before it: they proved the connector classifies an interrupted
exchange, not that the collector tells the caller so. The gate's loopback peer now has an **interrupted-2xx mode** — it flushes `200` with a declared
length larger than the bytes it emits, writes a partial body and destroys the socket — and the real production build is driven against four endpoint
behaviours, with the transport left as the pinned connector. Nothing is stubbed.

| Case | Result |
| --- | --- |
| Interrupted 2xx, after headers | **504**, zero body bytes, `cache-control: no-store`, **exactly one** exchange carrying the validated event, and still one after a 600 ms wait — never retried |
| Complete 204 | **204**, zero body bytes, `no-store`, exactly one exchange |
| Hosted deployment pointed at the loopback seam | **502**, zero exchanges |
| Installation with no destination | **503**, zero exchanges |

A 504 rather than 502 is itself the proof that the connector observed the headers: a pre-header failure classifies differently, so the interrupted
case cannot pass by accident. Twelve new controls; `verify-u05-enabled-states` is **95 passed, 0 failed**, with every earlier malformed, foreign,
unauthorised, oversized, webhook and Resend control still in place.

## 3. Increment 2 — keyboard and accessibility

The expectation is computed **without pressing a key**: the controls a Page declares, in document order, as role + accessible name + target. The
traversal is then recorded and compared against it, forward and in reverse, at 320 px and 1280 px in both schemes.

- **Skip activation is an action.** The first stop is the skip affordance, and `Enter` moves the reader to the main landmark (hash or focus).
- **Forward traversal** matches the declared order exactly, at every one of the four configurations; **reverse traversal** matches the mirrored order;
  focus is never trapped, and one further Tab proves the page is still interactive after the round trip.
- **Every stop** is inside the viewport, nothing is painted over it (hit-testing at the control's centre), and a focus indicator is present. Measuring
  during an animated scroll was a harness artefact, so the walk waits for the rect to settle before reading it.
- **Contrast is measured from painted pixels.** A one-pixel screenshot is decoded through `zlib`, so a gradient, an image or the canvas colour is
  measured as painted rather than as declared — the CSS-chain sampler had reported 1.12:1 for dark text because every ancestor was transparent. Body
  text, a navigation link, an action label and a form label each meet **4.5:1** at 390 px and 1280 px in both schemes, and the focused control's
  indicator meets **3:1** against the surface beside it.
- **Recovery from the keyboard.** A refused address answers a real 404; Tab reaches the way home, `Enter` activates it, and the landing is the served
  shell.

`verify-f5-presentation` is **384 passed, 0 failed**. The sample is named and small: this is a measurement of those elements at those widths, not a
claim of exhaustive WCAG conformance.

## 4. Increment 3 — rendered preference geometry

The fixture Site declares the **wide** layout, so this is where the two layouts really draw differently. The choice is submitted through the form the
Page itself renders — a real POST, a real 303, a real cookie — and what is measured afterwards is `getBoundingClientRect` in the same context.

- Choosing **narrow** records `uno-layout=narrow`, renders `data-layout="narrow"` on the document, stays on the same Page and the same canonical, and
  **the reading column narrows** by a measured margin.
- Choosing **wide** again restores it **within two CSS pixels** of the baseline, on the same Page and locale, with the shell still interactive.
- The **colour scheme** is cycled dark → light → automatic in the same context: each choice is recorded, each is applied to the document, and the Page
  never moves.

Two harness corrections were needed and made: the composed layout is the frame's attribute while an explicit choice is the document's, and a choice is
read on the reader's **next** navigation — measuring the document that preceded the 303 made a working preference read as a broken one.

## 5. Increment 4 — operational evidence

The existing capture tool is now part of the baseline, on both hosts, writing outside the checkout and publishing a short-retention artifact per host.
It starts the production build on loopback, waits for it, and captures the three authored Pages, the discovery surfaces, the refusal rules, the
delivery defaults, the media bytes and the timings the browser measured.

Local run at `8e7b425`, `--base http://127.0.0.1:3213`: **63/63 observations pass**, **18 surfaces**, **23 screenshots**. Navigation timing as
measured (not modelled): TTFB 163/114/186/22 ms, DOMContentLoaded 244/153/269/51 ms, load 278/219/301/126 ms for `/en-001`, `/en-001/about`,
`/en-001/components` and `/`. First-paint, largest-paint and layout-shift entries were **not produced by this browser run** and are recorded as `null`
with that reason, never as zero — the record states what was observed and no field percentile is invented.

Three tool assumptions were corrected so that a local production build can be captured honestly: the declared canonical origin is read from the
product rather than assumed from `--base`; a preference is read on the next navigation; and the collection probe states its origin and accepts either
refusal an OFF installation gives (the `503` path is proved end to end in section 2). Two workflow-gate corrections were required in turn: the shell
trap no longer contains a bypass token the readiness audit refuses, and the step declares the pinned repo-local browser path, without which the
capture would fail on `chromium.launch()` on both hosts.

## 6. Verification

Local, at `4f68961`, clean tree:

| Command | Result |
| --- | --- |
| `pnpm test:contact:states` | **95 passed, 0 failed** (12 new boundary controls) |
| `pnpm test:presentation` | **384 passed, 0 failed** (traversal, contrast, geometry) |
| `pnpm test:distribution` | **518 passed, 0 failed, 1 skipped** |
| `node --test tests/deployment` | **552 tests: 550 passed, 0 failed, 2 skipped** |
| `pnpm test` (vitest) | 73 files, **1924 passed** |
| `pnpm test:boundaries` | 170 files, 483 edges, **0 violations** |
| `node scripts/verify-vercel-readiness.mjs` | **PASS — 134 checks, 0 failed** |
| `capture-production-evidence` | **63/63 observations**, 18 surfaces, 23 screenshots |
| `pnpm lint` / `pnpm typecheck` | clean / clean |

The two skips are the file-symlink controls this workstation will not create unprivileged; the Ubuntu job creates them.

## 7. Hosted results

| Workflow | Run | Revision | Result |
| --- | --- | --- | --- |
| Verify U01 baseline | [#337](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47291744520) | `4f68961` | **success on `windows-2025` and `ubuntu-24.04`** |
| Uno Bootstrap Verify | [#348](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47291744526) | `4f68961` | success |
| Uno Bootstrap Verify | [#347](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47291458818) | `577d2ba` | success |
| Verify U01 baseline | [#336](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47291458736) | `577d2ba` | **failure** — the first version of the evidence step: the readiness audit refused the shell trap as a bypass, and the step omitted the pinned browser path the workflow contract requires of any gate that launches Chromium. Both are my omissions, both were caught by existing gates, and both are fixed in `4f68961`; disclosed rather than hidden. |

Each baseline uploads two scoped artifacts per host: `distribution-identity-<os>` (the whole per-file manifest, unchanged from the accepted identity)
and `operational-evidence-<os>` (the capture directory: `run.json` and its screenshots). They are short-retention records of one build on one host, not
tracked evidence directories.

Both hosts were downloaded and compared, not assumed:

| Host | Payload identity | Files | Divergence | Evidence surfaces | Observations | TTFB / load |
| --- | --- | --- | --- | --- | --- | --- |
| `ubuntu-24.04` | `585ca9ef8d6d8b99…` | 211 | 0 | 18 | 63/63 pass, 0 failures | 43 ms / 109 ms |
| `windows-2025` | `585ca9ef8d6d8b99…` | 211 | 0 | 18 | 63/63 pass, 0 failures | 79 ms / 204 ms |

The payload identity is the accepted one on both hosts — this increment touched no shipped file — and the operational record is the same eighteen
surfaces on each, captured by the same pinned Chromium build.

## 8. Limitations, stated as they are

- **The contrast sample is small.** Four elements and one indicator, at two widths in both schemes. It measures those; it does not claim conformance.
- **First-paint, largest-paint and layout-shift were not produced** by the capture's browser run and are recorded as `null` with the reason. No field
  percentile is invented, and nothing here is deployment evidence — this is a local production build observed on loopback.
- **The traversal expectation is the document's declared order.** It is computed without pressing a key, but a control that is focusable in the DOM and
  not reachable by Tab would be reported as a mismatch rather than diagnosed as a trap; the trap check is a separate assertion on consecutive stops.
- **Preference geometry is measured on the fixture Site**, the one place where the two layouts draw differently. The shipped Site's default does not
  change the column, so a wide preference there is recorded but not a geometry claim.
- **`taskkill` on Windows** remains the one place where a tree is proved by its result plus the acknowledged leaf rather than by a query, as recorded
  in the previous report; nothing in this increment changed it.

## 9. Outcome

The four increments the accepted plan named are executed, in order, each with its own preserved commit: the analytics POST boundary answers what the
forwarder concluded, keyboard traversal and focus are compared against a declared order and contrast is measured from painted pixels, a preference is
submitted through the rendered control and its geometry is measured before and after, and the operational record is captured from the production build
on both hosts as a scoped artifact.

The accepted installation, payload and repository work was not repeated and its identity is unchanged. Nothing was merged, deployed, released, tagged
or transmitted; contact and analytics remain OFF, and the only network used is loopback.

**Next:** integrated independent review and authorized substantive publication, as the plan directs — where fresh exact-candidate HTTPS production
evidence becomes meaningful, because there is then a publication to observe.


