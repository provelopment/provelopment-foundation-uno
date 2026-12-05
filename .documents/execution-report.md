# Execution report — the navigation shell (UX-A … UX-E)

Owner request: execute the navigation-shell migrations against the pinned Foundation benchmark and hand back verified work on `work/uno-assurance`. No
production publication, release, tag or provider activation.

## The candidate

| Revision | What it is |
| --- | --- |
| `94302f5` | Canonical WIP as fetched from `docs/mca-ia` (the local copy had been truncated at `1924347`). |
| `2cc7e06` | The rail, the two compositions and their preference addresses. |
| `368cde7` | **Rejected by review, and correctly.** The serving surface read cookies to choose a composition and a rail state. |
| `6781bd1` | The distribution gate's form list widened to include the composition submission. |
| *(this commit)* | The shell composed at the edge, distinguishable marks, a persistent bar, and the responsive matrix that found four real defects. |

## What the shell is now

The composition, the rail state, the colour scheme and the reading width are resolved **once, at the edge**, in
`src/app/(site)/[...segments]/site-shell.tsx`, beside the layout that already read the scheme and the width. The Page renders the same document for every
visitor: its heading, its description, its body and its structured data. `tests/architecture/u01-boundaries.test.mjs` therefore holds unchanged — 47
assertions, no cookie in the serving surface — rather than being widened to accommodate the previous shape.

Two preference addresses are POST-only (`GET` answers 405 with `Allow: POST`), deliberate-intent gated, answered with a relative `303` and `no-store`:
`/uno-rail/<compact|expanded>/<path>` and `/uno-nav/<bar|sidebar>/<path>`. The cookie names are declared once. A recorded choice replaces the authored
composition only where the Site enabled the chooser; the rail state is always the visitor's own, and an absent value is the compact rail.

## Verified on this host at this revision

| Gate | Result |
| --- | --- |
| `tsc --noEmit` | clean |
| `next build` | clean; both preference routes and the Site route registered |
| `verify-f5-presentation` | 782 passed, 0 failed |
| `verify-ux-responsive` (new, `UX-E`) | 730 passed, 0 failed, 80 cells |
| `vitest` (unit) | 1931 passed, 0 failed |
| `u01-boundaries` | 47 passed, 0 failed |
| `verify-u06-distribution` | 581 passed, 0 failed, 1 skipped at `6781bd1` |
| hosted Verify U01 / Bootstrap | started on this push; the exact hosted result is the run's, not this document's |


## The comparative matrix (`UX-E`), and what it found

`scripts/verify-ux-responsive.mjs` drives a real Chromium against a production build of this candidate: sixteen widths from 320 to 2560 across both bands,
both compositions, both rail states, five short and landscape windows, four additional authored surfaces, keyboard traversal of the small-band panel,
disclosure continuity across navigation, reload and both resizes, composition switching in both directions, a no-script context, a no-preference context,
and a 400% text-size reflow. Every cell records geometry and a screenshot in `.temp/ux-evidence/`, with the raw JSON beside it.

It is **not** a comparison against the reference's runtime: the pinned Foundation checkout is read-only in this workspace and was never executed, so no
runtime parity is claimed. The comparison is against the accepted Uno baseline `396e3f1` — whose shell the accepted gates measured as a navigation block
above the Page below 56rem and an in-flow column above it — and against the architecture's criteria, which the matrix states as properties rather than as
pixels to copy.

It found four defects that reading the code had not:

1. **A fixed-position panel escaped its own closed `<details>`**, leaving a second, focusable copy of the same navigation over the strip at every width below
   the band. A `:not([open])` rule now renders nothing, and the strip's list steps aside while the panel is open.
2. **The statistic grid had a fixed column floor**, so at 400% text size it pushed the document sideways by 432px. The floor is now `min(9rem, 100%)`.
3. **The header and footer rows could not shrink below their longest word**, scrolling the document further under the same enlargement. Both now stack
   below the band and every item may shrink to the column.
4. **The compact rail's width was `3rem`**, which at an enlarged root becomes wider than the window. It is now `min(3rem, 15vw)`.

## Disclosed residual limitations

- **400% reflow is not clean.** At a 320px viewport with a 64px root the document still scrolls sideways: 333px in the bar composition and 381px in the
  rail composition. The fixes above reduced it from 432px and named the remaining control lists; the run reports both numbers rather than asserting a pass.
  This is a genuine WCAG 1.4.10 gap in the delivered chrome and the first thing the next operation should close.
- **No reference runtime was run**, so the benchmark is a pinned source comparison, not an executed one.
- **Compact marks are distinct within the authored set, not universal**: they lengthen until every destination in this Site's list differs, and no icon set
  is introduced.
- **The transient panel's dismissal is proven, its landing is not re-asserted.** Arrival is covered by the accepted presentation gate across 24
  configurations; the matrix asserts dismissal, because the walk into a `details` panel cannot be made unique when its first stop is the Page already open.
- **The German fixture is transient.** Multi-locale geometry is exercised by the presentation gate, which installs the German representation for its run, so
  the matrix measures the surfaces this checkout actually serves.
- **Hosted parity is pending.** The two hosted runs on this commit are the qualification; their result is the run's, not this document's.

## State

Local `work/uno-assurance` only. `main`, production deployment, releases, tags, provider activation, DNS, credentials and integration transmission are
untouched.
