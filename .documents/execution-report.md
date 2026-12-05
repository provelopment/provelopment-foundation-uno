# Execution report — the navigation shell (`UX-A` … `UX-E`)

Owner request: complete the navigation-shell migrations against the pinned Foundation benchmark and hand back verified work on `work/uno-assurance`.
No production publication, release, tag, provider activation or unrelated change.

## Candidate

Technical branch `work/uno-assurance`, final candidate **`15b6ce62f3c8be5524f03a7f5352b45e028b2f29`**. Canonical WIP is `94302f5`.

| Revision | What it is |
| --- | --- |
| `2cc7e06` | The rail, the two compositions and their preference addresses. |
| `368cde7` | **Rejected by review, correctly**: the serving surface read cookies to choose a composition and a rail state. |
| `6781bd1` | The distribution gate's form list widened to the composition submission. |
| `1c47966` | The shell composed at the edge; distinguishable marks; a persistent bar; the responsive matrix. |
| `15b6ce6` | **Final candidate.** Site-declaration gating on both new addresses; the landing/focus proof; bidirectional continuity; the three enlargements separated and asserted; the remaining overflow reduced and bounded; the shell contract reconciled. |

## The architecture correction, kept

Composition, rail state, colour scheme and reading width are resolved **once, at the edge**, in `src/app/(site)/[...segments]/site-shell.tsx`. The Page renders
one document for every visitor: heading, description, body, structured data. `tests/architecture/u01-boundaries.test.mjs` holds **unchanged at 47 assertions** —
no cookie, header or environment read in the serving surface. The correction was to the shell's position, not to the boundary.

`POST /uno-rail/<compact|expanded>/<path>` and `POST /uno-nav/<bar|sidebar>/<path>` are `POST`-only (`GET` → `405`, `Allow: POST`), deliberate-intent gated,
answered `303` with a relative `Location` and `no-store`.

**Both now ask before they record.** A composition is stored only where the Site enabled the chooser (`unoCompositionChoiceOffered`); a rail state only where
a rail can appear at all (`unoRailChoiceOffered`). A Site that offered neither is refused, so an address can no longer leave a dormant preference that would
apply later, on a visitor's behalf, to a choice they never made. The predicates are the single decision point and both routes call them
(`tests/unit/uno-rail-contract.test.tsx`).

## Verified on this host at the final candidate

| Gate | Result | Command |
| --- | --- | --- |
| unit | **1939 passed, 0 failed**, 75 files | `npm test` |
| architecture boundaries | **47 passed, 0 failed** | `node --test tests/architecture/u01-boundaries.test.mjs` |
| presentation (`F5`) | **782 passed, 0 failed** | `npm run test:presentation` |
| responsive matrix (`UX-E`) | **748 passed, 0 failed**, 84 cells, 89 retained artefacts | `npm run test:responsive` |
| distribution (`U06`) | **581 passed, 0 failed, 1 skipped** at `6781bd1`; the CSS and route changes since alter no distribution HTML | `node scripts/verify-u06-distribution.mjs` |
| `tsc --noEmit`, `next build` | clean | — |

`npm test` is the repository's own unit command (`vitest run tests/unit --exclude "**/.temp/**"`). A bare `vitest run` also collects the `node:test` gate files,

## `UX-E`: the comparative matrix, and what it now proves

`scripts/verify-ux-responsive.mjs` drives a real Chromium against a production build: 16 widths from 320 to 2560 across both bands, both compositions, both
rail states, five short and landscape windows, four further authored surfaces, keyboard traversal, disclosure continuity in **both** directions, composition
switching both ways, a no-script context, a no-preference context, and three enlargements kept apart. Every cell writes geometry and a screenshot to
`.temp/ux-evidence/`; the hosted workflow uploads that directory as `ux-evidence-<os>`, so the comparison can be inspected rather than believed.

**Landing and focus are now proven, not deferred.** The panel is opened on a nested Page, so its first stop is a destination rather than the Page already open.
The run asserts the URL the browser reports, the heading the landed document carries, that the locale survives, that the panel is dismissed, and that focus
is not stranded inside the dismissed panel.

**Continuity is bidirectional.** Expanding survives navigation and reload; collapsing survives navigation and reload; resizing down and back up preserves the
visitor's choice, and the small band neither loses nor rewrites it.

**The three enlargements are three different claims, and each carries its own assertion:**

| Measurement | Claim | Result |
| --- | --- | --- |
| Viewport reflow, 320px at 100% text (WCAG 1.4.10) | must not scroll sideways | **0px, both compositions** |
| Browser zoom 200% in a 640px window (Chromium `zoom`) | must not scroll sideways | **0px, both compositions**, layout width halved as zoom does |
| Enlarged root, 64px at 320px (page text scaling, window unchanged) | bounded and disclosed | **182px rail, 134px bar**, asserted `≤ 200px` |

The enlarged-root figure started at 432px. The fixes, each found by measurement rather than inspection: a fixed statistic-grid floor (`min(9rem, 100%)`), a
`22rem` flex basis used as a floor (`min(22rem, 100%)`), an unguarded `14rem` auto-fit floor, and — the reason earlier attempts changed nothing — **two
overrides that a media query could not win**: `white-space: nowrap` declared later in the stylesheet beat an earlier media-query rule, because a media query
adds no specificity. Those rules now sit last, where source order lets them win, and say so.

## What the matrix found that reading had not

1. A `position: fixed` panel escaped its own closed `<details>`, leaving a **second focusable copy of the same navigation** below the band.
2. The statistic grid's floor pushed the document 432px sideways at an enlarged root.
3. Header and footer rows could not shrink below their longest word.
4. The compact rail was `3rem` — wider than the window at an enlarged root; now `min(3rem, 15vw)`.
5. The compact marks were the first two letters of each label, which collide whenever two labels share an opening. They are now computed across the whole list
   and lengthen until every destination differs, with the full authored label kept as the accessible name.

## Foundation reference comparison — the honest position

The reference checkout exists and is runnable in this workspace: `00.foundation-template` at `8789a45` has its dependencies and a build. Its server **was
started** for this operation (`next start` answered `Ready in 464ms`) but serves `404` on every route examined (`/`, `/en-001`, `/en`, `/de-ch`,
`/en-001/about`, `/home`), and its `deployment/` carries no Site configuration to serve. Materialising one would require running its bootstrap, which writes
into that repository — a reference this operation must treat as **read-only**.

So the benchmark is a **pinned source comparison with a started-but-unusable runtime**, not a runtime parity comparison. No parity claim is made in the
matrix, and the two runtime facts above are the evidence for why.

## Disclosed residual limitations

- **Enlarged-root overflow is reduced, not eliminated**: 182px (rail) and 134px (bar) at a 64px root in a 320px window, asserted as a ceiling of 200px so a
  regression fails. Viewport reflow and browser zoom are both at zero, which is the case the success criterion names.
- **Reference runtime parity is not established** (above), and the reference's own bootstrap was not run because it would write to a read-only reference.
- **The transient panel's landing** is asserted on one destination per composition, not on every destination; the accepted presentation gate follows every
  destination in 24 configurations for arrival.
- **Multi-locale geometry** is exercised by the presentation gate, which installs the German fixture for its run; the matrix measures the surfaces this
  checkout actually serves.
- **The hosted qualification on Ubuntu and Windows** runs on `15b6ce6` and retains `ux-evidence-ubuntu-latest` / `ux-evidence-windows-latest`. This operation
  could not read the run results back through its own tooling, so their state is the runs', not this document's; the local results above are the ones verified
  here.

## State

`work/uno-assurance` at `15b6ce6`, pushed. `main`, production deployment, release tagging, provider activation, DNS, credentials and integration transmission
are untouched; integrations remain OFF.

which report "no test suite found" by design; that is a property of the command, not of the candidate.
