# Execution report — the navigation shell (`UX-A` … `UX-E`)

Owner request: complete the navigation-shell migrations against the pinned Foundation benchmark and hand back verified work on `work/uno-assurance`. No
production publication, release, tag, provider activation or unrelated change.

## Candidate

Technical branch `work/uno-assurance`, final candidate **`dba3175`**. Canonical WIP is `94302f5`.

| Revision | What it is |
| --- | --- |
| `2cc7e06` | The rail, the two compositions and their preference addresses. |
| `368cde7` | **Rejected by review, correctly**: the serving surface read cookies to choose a composition and a rail state. |
| `6781bd1` | The distribution gate's form list widened to the composition submission. |
| `1c47966` | The shell composed at the edge; distinguishable marks; a persistent bar; the responsive matrix. |
| `15b6ce6` | **Rejected by lint** on both hosted jobs: an unused constant and an unused map parameter, in a run where every later gate was skipped and no evidence was produced. The local gate set did not include `eslint`, which is why a candidate that could never qualify was pushed. `eslint .` is now part of every run below. |
| `7a50ba1` | The two lint failures corrected; the measured benchmark comparison introduced; CSS zoom separated from browser zoom. |
| `7ef2829` | **Final candidate.** The enlarged-root deficiency resolved rather than bounded; four enlargements separated by mechanism with screenshots taken while applied; the benchmark measured in both compositions through expand, collapse, scroll, reload and resize; the undersized-target exceptions evidenced; the shell contract free of superseded text. |

## The architecture correction, kept

Composition, rail state, colour scheme and reading width are resolved **once, at the edge**, in `src/app/(site)/[...segments]/site-shell.tsx`. The Page renders
one document for every visitor: heading, description, body, structured data. `tests/architecture/u01-boundaries.test.mjs` holds **unchanged at 47 assertions** —
no cookie, header or environment read in the serving surface.

`POST /uno-rail/<compact|expanded>/<path>` and `POST /uno-nav/<bar|sidebar>/<path>` are `POST`-only (`GET` → `405`, `Allow: POST`), deliberate-intent gated,
answered `303` with a relative `Location` and `no-store`. **Both ask before they record**: a composition is stored only where the Site enabled the chooser
(`unoCompositionChoiceOffered`), a rail state only where a rail can appear at all (`unoRailChoiceOffered`).

## Verified on this host at the final candidate

| Gate | Result | Command |
| --- | --- | --- |
| unit | **1939 passed, 0 failed**, 75 files | `npm test` |
| architecture boundaries | **47 passed, 0 failed** | `node --test tests/architecture/u01-boundaries.test.mjs` |
| presentation (`F5`) | **782 passed, 0 failed** | `npm run test:presentation` |
| responsive matrix (`UX-E`) | **787 passed, 0 failed**, 92 cells, 108 retained artefacts | `npm run test:responsive` |
| distribution (`U06`) | **587 passed, 0 failed, 1 skipped**, digest `730df87198144da59d8b2c5e73354b71ced4be0769829f29d0960c3c87c1521b` | `node scripts/verify-u06-distribution.mjs` |
| reference comparison | **31 paired states, 0 divergent in overflow**, 44 artefacts, both identities recorded | `npm run test:reference` |
| `eslint .`, `tsc --noEmit`, `next build` | clean, exit 0 | — |

`npm test` is the repository's own unit command (`vitest run tests/unit --exclude "**/.temp/**"`). A bare `vitest run` also collects the `node:test` gate files,
which report "no test suite found" by design; that is a property of the command, not of the candidate.
## `UX-E`: the comparative matrix, and what it proves

`scripts/verify-ux-responsive.mjs` drives a real Chromium against a production build: sixteen widths from 320 to 2560 across both bands, both compositions, both
rail states, five short and landscape windows, four further authored surfaces, keyboard traversal, disclosure continuity in both directions, composition
switching both ways, a no-script context, a no-preference context, four enlargements kept apart, and the stress cases a real Site produces. Every cell writes
geometry and a screenshot to `.temp/ux-evidence/`; the hosted workflow uploads that directory as `ux-evidence-<os>`.

**Four enlargements, four different claims, each with its own assertion.** Naming one as another is the easiest available lie, and this report made exactly
that mistake once: it called CSS `zoom` "browser zoom".

| Measurement | Mechanism | Claim | Result |
| --- | --- | --- | --- |
| Equivalent viewport reflow, 100/200/400% | a 1280px window laid out at 1280/640/320 CSS px | must not scroll sideways (WCAG 1.4.10) | **0px at every factor**, both compositions |
| CSS element zoom 200% | the page's own `zoom`, which re-lays out | must not scroll sideways | **0px**; document height 2360 → 6149px, so it really did reflow |
| Visual viewport scaling 200% | CDP `setPageScaleFactor`, the pinch scale | must not re-lay out at all | scale 2, layout width and document height **unchanged** |
| Enlarged root, 32px and 64px at 320px | the page's own text scaling, window unchanged | no criterion requires it; measured anyway | **0px at both roots**, both compositions |

Screenshots are taken **while** each state is applied. The enlarged root is the one that changed most: it was 432px when this operation began, 182px and 134px
when the previous candidate handed back, and it is now zero because the two causes were found and fixed rather than bounded.

**What the enlarged root actually was.** Two defects, neither visible to inspection:

1. A flex basis of `min(22rem, 100%)`. A percentage inside `min()` is not resolvable at computed-value time, so Chromium resolves the basis to the content's
   max-content size: the business section kept its natural 374px width at a 64px root while `min-inline-size: 0` sat beside it unable to help. A plain basis
   with a zero minimum shrinks to the line, and `max-inline-size: min(32rem, 100%)` keeps the reading width when there is room.
2. The shell's own padding was `clamp(1.25rem, 4vw, 2.5rem)` — a rem *minimum*, so 80px a side at a 64px root, 160px of a 320px window. It is now capped by
   the viewport as well, which changes nothing at ordinary text sizes.

The skip link was measured against its container while being placed inside a 0.5rem inset, so 100% was already 100% too wide; it is measured against its
insets now.

**Standalone targets.** WCAG 2.5.8 applies to targets a reader aims at. Navigation, footer and list links were 21px high — the line box of a 16px label with no
vertical padding — and `padding-block: 0.125rem` makes them 25px. The matrix fails the run if any standalone target is under 24px at 320px in either composition.

**Stress cases.** A label longer than the column (one unbreakable 41-character token) must not scroll sideways and must keep the target at 24px or more. Two
destinations that read the same must both stay reachable with exactly one announced as the Page in view — counted over *visible* links only, because a
composition renders its navigation on more than one surface and counting a closed one would report a duplicate no reader can meet. The panel open while the
window moves 320 → 767 → 1024 → 390 must not scroll sideways at any step. The panel is a disclosure, not a modal dialog: it claims no modality and does not
take the document's scrolling away, which is what separates it from an overlay that traps a reader.
## Foundation reference comparison — measured, not claimed

The approved benchmark **`fa599973a88ff77f6a8e012f3266c3c139b52c17`** was materialised and run. The reference repository was **never written to**: its tree was
exported with `git archive <sha> | tar -x` into a disposable directory inside this workspace, where `pnpm install --frozen-lockfile` (35s) and `pnpm build` both
succeeded and `next start` served the benchmark's own capsule (`/ww/en/home`, `/ww/en/about`, `/ww/de/home` — `200`, 45–49KB) under its declared host
`foundation-template.provelopment.com`. Its `HEAD` and worktree were unchanged afterwards.

`scripts/verify-reference-comparison.mjs` measures **both products in the same browser**, each asked by the name its own deployment declares, and each
composition driven through **that product's own control**: the benchmark through its layout `<select>` (its `data-ui-shell-layout` attribute), this product
through its `POST /uno-nav/...` form. Both are measured at 1280px and 390px, expanded and collapsed, after scrolling, across a reload and across a resize in
both directions. The artefact records both identities — benchmark `fa59997…`, candidate `7ef2829…` — with 31 paired states and 44 screenshots in
`.temp/ux-evidence/reference/`.

| Property | Benchmark | This product |
|---|---|---|
| Document overflow, every state, width and enlargement | **0px** | **0px** |
| Navigation still on screen after scrolling to the document's end | yes, both compositions | yes, both compositions |
| Collapsed state survives a reload | yes | yes |
| Composition preserved across a resize down and back | yes | yes |
| Smallest standalone target | 16–18px | **25px** |
| Standalone targets under 24px | 1–4, per state | **0** |
| Page width at a 1280px window, sidebar composed | 1244px, 1060px with the panel open | 640px, unchanged |

**The 1px control I reported last time was not a 1px target.** It is the benchmark's skip link, `a.sr-only`: 1×1 while it does not hold focus, and full size the
moment it does. Measuring it in its unfocused state was a category error on my part. The comparison now excludes controls that are hidden until focused and
measures them separately *while focused*, the only state in which a reader meets them.

The benchmark's genuine undersized controls are two 16×24 icon links and one 18px inline link, and the exceptions the criterion provides are decided by
measurement rather than by argument: the inline link is `display: inline` inside a sentence, which the criterion exempts explicitly, and the icon links sit
**24px apart** centre to centre, which satisfies the spacing exception. Both facts are recorded per state in the artefact. This product has no undersized
standalone target, so it needs no exception at all.

The Page-width difference is real and is not a defect in either product: the benchmark spends the whole window on its content column, while this product's
Page composes a 640px reading column by its own design and holds it whether or not navigation is open. What the shell must not do is take width from the Page
unasked, and it does not.

## What the shell contract no longer says

`docs/architecture/connect-shell.md` carried two live versions of the same rule: a reconciled table stating a **48rem** band with a compact strip beside the Page
and a panel over it, and — ten lines later — an orphaned paragraph still asserting a **56rem** band where the landmark "sits above the content". The fragment is
gone, the band is stated once, the preference table lists all five addresses, the module that reads the cookie is named where the shell is composed, and the
evidence section names the current counts. There is one active contract.

## The two hosted failures, and what they were

Both are quoted from the runs, not inferred. Run `47518673797` at `7ef2829` failed twice, and each failure hid the other: the Ubuntu job died in the
responsive matrix, so its contact gate never ran; the Windows job passed the matrix and died in the contact gate.

**Four Ubuntu target-size failures.** The smallest standalone target measured **23px**, where this host measured 25px. The cause is a real mistake in the
first correction: `padding-block: 0.125rem` was added to an *inline* box, and an inline box's height is the font's own ascent and descent — so the floor was
never a floor, it was a property of whichever fallback font the host happened to resolve. The standalone links are now inline-blocks with their own padding,
and every aimable control carries `min-block-size: 24px`, a floor in CSS pixels that no font can move. The assertion is unchanged — no target under 24px —
and the matrix now proves the floor across five font families, monospace included, because that is the family whose tight metrics reproduced the failure.

**Three Windows contact-gate failures.** `CONTACT <path> exposes only authorised preferences and channel destinations` failed on three published Pages. The
gate holds a closed set of controls and accepts three preference families — language, scheme, width. The navigation migration added two more, and the gate
refused them as unexpected. It now recognises the composition submissions (`form.uno-mode__form`, submitted to `/uno-nav/<bar|sidebar><served>`) and the rail
disclosure (`nav.uno-rail form.uno-rail__toggle`, submitted to `/uno-rail/<compact|expanded><served>`), each by class, region, submitted address, single-button
shape, and the marking it must carry — `aria-current="true"` on the active option, `aria-expanded` plus `aria-controls` on the rail. Everything else is still
refused, and the refusal of unauthorised contact and transmitting controls is untouched: the gate's remaining assertions on inert fields, refused POSTs and
absent beacons did not change.

## Qualification at this candidate

| Host | Job | Result |
| --- | --- | --- |
| Ubuntu 24.04 | `145686706037` | **success** — matrix, contact gate, distribution, evidence upload |
| Windows 2025 | `145686705704` | **success** — the same set |

Run `47524128142` is that pair. The two failing jobs this report replaces were `145669858736` and `145669858951`.

**The comparative record is retained as an artifact.** `evidence/foundation-comparison/` holds the two machine-readable records and 46 screenshots from one
run of `scripts/verify-reference-comparison.mjs`, and the qualification uploads them as `foundation-comparison-<os>` with thirty-day retention. Inside:
benchmark `fa599973a88ff77f6a8e012f3266c3c139b52c17`, candidate `595c7fb…` with `sourcesDigest 6fd228af…` computed over the sources that were measured, 31
paired states, and the wide reading-mode geometry — this product's Page at **1248px** of a 1280px window in the `bar` composition and **1020px** in `sidebar`,
against 640px and 640px in the narrow mode it opens in, with zero overflow at either. The benchmark resolves its reading width from the Site's declaration at
build time and exposes no visitor control for it, which the record states rather than imitating.

A commit id cannot be written into the artefact the commit carries, so the digest is the identity that does not move: changing `src`, `deployment` or the
lockfile moves it, and the documentation and evidence commits that followed do not.

## Disclosed residual limitations

- **The comparison measures one Page per product** — this product's home Page and the benchmark's home Page. It is a shell comparison, not a page-by-page one.
- **The benchmark's reading width is a build-time declaration** in its own configuration, so its wide geometry is not measured; this product's is, and both
  numbers are in the record.
- **The transient panel's landing** is asserted on one destination per composition, not on every destination; the presentation gate follows every destination
  in 24 configurations.
- **The local distribution gate** was re-run after the evidence directory moved out of `docs/`; the hosted job is the authority for that gate at this revision.

## State

`work/uno-assurance` at `dba3175`, pushed. `main`, production deployment, release tagging, provider activation, DNS, credentials and integration transmission are
untouched; integrations remain OFF.
