# Execution report — sidebar refinement and the Owner's emblem (`S1` … `S4`)

Owner approval 2026-12-06: the collapsed sidebar shows graphical destination icons only, the expanded sidebar shows icons **and** labels, the sidebar
extends the whole Page, and the supplied `UNO_v1_25pct_fade.svg` replaces the logo and favicon. Preserve all previously accepted functionality. No
production publication, release, tag, provider activation or unrelated change.

## Candidate

Technical branch `work/uno-assurance`, **candidate `bafd68c`** (`bafd68ce626a4877d1d9c16ec9f9036254357a7a`). Its parent `cd3c74f`
(`cd3c74f8ff1a42bd497c62e566f1c65303bdb99c`) carries the whole change; `bafd68c` adds one line to the architecture gate's pinned core-file list, which is
the gate that names the authored core kernel exactly. The accepted, published baseline is `8ba5182`
(`8ba5182435fd5035977d34456c392a767cbb9c74`); canonical documentation is `a6d7028`
(`a6d7028a5f90e09b1557f2371a62f50908ae3633`).

| Revision | What it is |
| --- | --- |
| `8ba5182` | Accepted baseline: the published responsive UX campaign, production READY. |
| `cd3c74f` | **`S1`–`S3`**: drawn destinations, the continuous rail surface, and the Owner's emblem installed byte for byte. |
| `bafd68c` | **This qualified candidate.** The new pure contract is declared in the architecture gate's core file set. |

The first push (`cd3c74f`) is **not** the qualified candidate: its hosted `Verify U01 baseline` run `47652879818` failed in 1m16s at the architecture gate,
which asserts that the authored core kernel is exactly its declared list — `S1` added one pure contract module and the list had not named it. `bafd68c`
declares it, and both hosts then passed the whole suite (run `47653128419`). `Uno Bootstrap Verify` passed for both revisions (`47652879847`, `47653128310`).
Nothing else changed between the two revisions.

The local checkout was reconciled before work began: `work/uno-assurance` fast-forwarded from `692f35c` to the accepted baseline `8ba5182` (documentation
only), and local `docs/mca-ia` set to the canonical `a6d7028`. No local technical work was reset or merged away.

## `S1` — the rail's destinations are drawn, not abbreviated

The compact rail used to abbreviate the authored label (`marksOf`): `FO`, `AB`, `CO`. That is a name the Site never wrote, and it is what the Owner asked to
replace.

**A closed, presentation-only contract.** `src/core/efs/uno-navigation-icon.ts` declares the five drawings this product makes (`home`, `about`,
`components`, `contact`, `documents`) and one predicate. A navigation item may name **one** of them; the key is optional, so every existing
`deployment/site.config.json` remains valid. An unknown token, a path, a URL or inline markup is `presentation:item-invalid` — it refuses rather than being
ignored, because a silently discarded icon would render a fallback the operator neither asked for nor could see. The planner copies the token to the entry
(`icon`), and nothing derives it from a Page id, a route or a label.

**The drawings are the product's own.** `UnoNavigationGlyph` renders 24-unit stroke geometry in `currentColor`, 20 × 20 CSS pixels, `aria-hidden` and
`focusable="false"`. There is no icon library, no remote service, no optimizer and no new dependency. The same drawing is used by the compact strip, the
expanded rail and the transient panel; an item that names no icon gets a neutral ring-and-dot — a graphical mark, never letters.

**The closed rail carries no visible text.** The compact strip renders the drawing only (the label's span is `display: none`, the link's `aria-label` is the
authored name), the disclosure's own control shows the current destination's drawing, and its toggle is a drawn chevron rather than a typed `«`/`»`. The
expanded rail and the mobile panel render the drawing **and** the full localised label.

**Nothing else moved.** `deployment/site.config.json` declares `home`, `about` and `components` explicitly. The `bar` composition is untouched, the current-page
marker is still one `aria-current="page"` per rendered list, the 2.75rem target floor and the long-label wrapping are unchanged, and the two lists remain one
resolved navigation rendered twice with only one focusable copy at a time.

## `S2` — one surface from the header to the footer

**What was measured first.** With the accepted CSS the rail's own box stopped at the reading column's height: at 1280 × 900 on `/en-001` the rail ended at
626px while the footer began at 674px — a 48px break, because the footer carried `margin-block-start: 3rem`. On a short Page it was shorter still, and the
"sticky" rail could not move at all once it was stretched.

**The structure now.** The `<nav>` is the **painted surface**: full height of the body row, its own background, its own inline border. The reachable region is a
separate `.uno-rail__inner`, `sticky` at `1rem` above the band, bounded by `calc(100dvh - 2rem)`, with the destination list scrolling inside it. Below the band
the strip stays `fixed` for the whole window height and the inner region is ordinary flow. The body row stretches (`align-items: stretch`) and grows in the
frame column (`flex: 1 1 auto`), so a short Page still fills the window. With the `sidebar` composition the body and footer are contiguous, so the border is
unbroken; the reading column keeps its own block padding and the footer its internal one.

**Measured, not asserted from a class name.** At 1280 × 900 the rail is 1720px tall and ends exactly at the footer (1794/1794); at 768 × 900 it is 1651px and
ends at the footer (1725/1725); below the band the strip is the window's full 900px at both 320 and 390. Those are the run's own rectangles.

**The judgement discriminates.** `judgeRailSurface` names `NOT_FROM_HEADER`, `NOT_TO_FOOTER`, `NOT_REACHABLE`, `MISSING_ICON`, `VISIBLE_LABEL` and
`MISSING_LABEL`, and the passing rails are judged by it. Three faults are injected into a live document **after** the passing observation and judged by the
same function: a rail truncated to 320px fails `NOT_TO_FOOTER`, a compact rail forced to show its label fails `VISIBLE_LABEL`, and an expanded rail with its
drawings removed fails `MISSING_ICON`.

## `S3` — the Owner's emblem, installed unaltered

The supplied `UNO_v1_25pct_fade.svg` was verified against the work order **before** it was copied: **8,189 bytes**, SHA-256
`968da2e5d9124f1b4a3dec7a2db1181676efab3ab7eec48a986005c682c46a4d`. Those exact bytes are now `public/brand/uno-logo.svg` (the Site-declared header and icon
slot), `public/uno-logo.svg` (the root demonstration surface) and `src/app/icon.svg` (the installation favicon). The committed blobs are the working-tree bytes
(`git hash-object` equal for all three; `git cat-file -s` = 8189), so the packaged artwork is byte-identical.

Colour, transparency, the 2048-unit canvas and the **75% emblem opacity** are the file's own and are asserted rather than described: the network keeps its
original `#C5161D`, the numeral stays `#000000`, `opacity="0.75"` must be present, and the superseded `#101620`/`#36454f` colours and any 128-unit canvas are
refused. Readiness, brand/copy, HTTP and provenance pins move together: `LOGO_BYTES`/`LOGO_SHA256`/`LOGO_VIEWBOX` in `scripts/verify-vercel-readiness.mjs` and
`scripts/verify-u01-http.mjs`, the palette and opacity assertions in both, the digest/parity/superseded fixtures in `tests/deployment/uno-brand-copy.test.mjs`
and `tests/deployment/verify-vercel-readiness.test.mjs`, and `docs/provenance/uno-mark-provenance.md`. The SVG is still admitted by the product's own
restricted-document validator, so the confinement, signature, inert-artwork, MIME, CSP and 404-on-refusal behaviour of `/brand/<file>` are unchanged. No
adopter artwork was touched, and the adopter-preservation checks are untouched.

An SVG may legitimately begin with an XML declaration, and the supplied file does; the "is this a vector" assertions now accept exactly one leading
declaration instead of requiring the root element on byte one.

The shell contract (`docs/architecture/connect-shell.md`) records both refinements: the icon token in the navigation row, the drawn-mark rule that replaced
`marksOf`, and the surface/reachable-region split with the contiguous sidebar footer.


## Qualification — local

Every gate the hosted Baseline runs was executed locally against `bafd68c` on Windows, Node 26.13.1, with the repository-local pinned Chromium.

| Gate | Result |
| --- | --- |
| Node 26 floor / installation eligibility / runtime attribution | 31 / 73 / 11 passed, 0 failed |
| Brand and copy contract | **30 passed, 0 failed** |
| Published-declaration baseline | 4 passed, 0 failed |
| Dependency-advisory exception (tests and unfiltered proof) | 21 passed, 0 failed; **ACCEPTED**, zero HIGH/critical |
| Bootstrap governance | 20 passed, 0 failed |
| Architecture boundaries / whole-tree graph / resolved boundaries | 47 / 23 / 0 violations (176 files, 506 edges) |
| Module extension | 50 passed, 0 failed |
| Lint / typecheck | clean / clean |
| Unit tests | **1,945 passed, 0 failed** (75 files) |
| U04 JSON-slice contract | 14 passed, 0 failed |
| Production build, bounded trace, client-bundle privacy | build OK / trace OK / 16 passed, **PASS** |
| Function-input contract | 6 passed, 0 failed (self-test passed) |
| Contact integrity / enabled states / provider contracts | 38 / 95 / 113 passed, 0 failed |
| Actions / media / SEO / locale | 52 / 65 / 75 / 79 passed, 0 failed |
| Presentation (`F5`, `F6`) | **782 passed, 0 failed** |
| Responsive matrix (`UX-E`, with `S1`/`S2`) | **1,227 passed, 0 failed, 124 cells** |
| Operator documentation / provider contract / contact wiring | 4 / 3 / 5 passed, 0 failed |
| Readiness (offline) and its fixtures | **135 checks PASS** / 93 passed |
| Distribution (two clean-room installations, upgrade, rollback) | see below |
| HTTP baseline (`verify-u01-http`) | **110 passed, 0 failed** |

The responsive matrix is the gate the refinement is judged by. It runs the two compositions at sixteen widths, both rail states, both colour schemes, the
long-label, duplicate-label and panel-open stress cases, and now: both states at 320 / 390 / 768 / 1280 on a **long** Page (`/en-001`) and a **short** one
(`/en-001/about`), at the top, the middle and the footer of each; enlarged text (200% root); a 520px-tall viewport; a resize across the band and back; a
navigation longer than the rail; and three injected rail faults. The F1 panel traversal is untouched and still passes at 320×900, 390×900 and 390×520 in both
directions (19/19 forward, 10/10 reverse, terminal observation present), and its four negative controls still fail as `SKIPPED`, `REPEATED`, `PREMATURE` and
`TRUNCATED`.

The rail's geometry from that run, as recorded in its `matrix.json`:

| Cell | Surface | Result |
| --- | --- | --- |
| `/en-001` 320 and 390, compact/expanded | fixed strip | **900px** — the whole window, icons only, disclosure drawing present |
| `/en-001` 768, compact/expanded | in flow | **1651px**, bottom **1725** = footer top **1725**, inner `sticky` |
| `/en-001` 1280, compact/expanded | in flow | **1720px**, bottom **1794** = footer top **1794**, inner `sticky` |
| `/en-001/about` 768 and 1280 | in flow | short Page: the frame fills the window and the surface meets its footer |

Negative controls of the refinement, each judged by `judgeRailSurface`: a rail truncated to 320px → `NOT_TO_FOOTER`; a compact rail forced to show a label →
`VISIBLE_LABEL`; an expanded rail with its drawings removed → `MISSING_ICON`. In every case the undisrupted rail passed the same function first.

The emblem was proven three ways: the digest of the supplied file before copying (`968da2e5…`, 8,189 bytes), the committed blob (`git cat-file -s` = 8189,
`git hash-object` equal for all three paths), and the packaged manifest of `bafd68c`, which lists
`968da2e5d9124f1b4a3dec7a2db1181676efab3ab7eec48a986005c682c46a4d  public/brand/uno-logo.svg` and the same digest for `public/uno-logo.svg`. The served bytes
are re-checked over HTTP (`verify-u01-http`) and the browser's own icon link and the served artwork are checked by `verify-f5-presentation`.

## Qualification — hosted

Both workflows ran the pushed candidate `bafd68c`; both jobs of each succeeded.

| Workflow | Run | Revision | Jobs | Result |
| --- | --- | --- | --- | --- |
| Uno Bootstrap Verify | `47653128310` | `bafd68c` | Ubuntu 24.04 (`146093422208`), Windows 2025 (`146093422433`) | **success, both** |
| Verify U01 baseline | `47653128419` | `bafd68c` | Ubuntu 24.04 (`146093422525`), Windows 2025 (`146093422724`) | **success, both** |

Retained artifacts of `47653128419`, by identity: `ux-evidence-ubuntu-24.04` `15990025264`, `ux-evidence-windows-2025` `15989990800`,
`operational-evidence-ubuntu-24.04` `15989533533`, `operational-evidence-windows-2025` `15989743943`,
`distribution-identity-ubuntu-24.04` `15989478182`, `distribution-identity-windows-2025` `15990226224`.

The `ux-evidence` artifacts were downloaded and read back rather than assumed. On **both** hosts: **no `FAIL` line**, `124` cells, `16` rail-refinement cells,
the three rail negative controls failing as `NOT_TO_FOOTER`, `VISIBLE_LABEL` and `MISSING_ICON`, and the F1 traversal unchanged at **19/19** forward and
**10/10** reverse at 320×900, 390×900 and 390×520. The Windows artifact's own `rail-refinement-long-Page-1280-compact.png` shows the compact rail with its
three drawings, the continuous border and the new emblem, which is the same document the local run measured.

The two `distribution-identity` artifacts are identical where it matters: `commit` = `bafd68c…`, `payload` = `288f65e39ff8a7aee22544afac76928e5b3bf0cff1ac30f83afe29bf9137ceac`,
`files` = 217 — the same digest the local package produced. The emblem appears in that manifest at both public paths with its exact digest
(`968da2e5…  public/brand/uno-logo.svg`, and the same for `public/uno-logo.svg`), so the artwork is byte-identical in the packaged payload on each host.

## Local distribution result, stated exactly

`verify-u06-distribution` locally: **586 passed, 1 failed, 1 skipped**, digest
`288f65e39ff8a7aee22544afac76928e5b3bf0cff1ac30f83afe29bf9137ceac` — the same digest the two hosted hosts published. The one failure is the gate's own
ownership guard refusing an acknowledgement it was asked to make from this IDE terminal: `{"layer":"ownership","reason":"ancestry-too-deep"}` after its fixed
hop limit. The skip is the same gate's recorded platform limitation on Windows ("this platform refused to create a link"). Neither touches the packaged bytes,
and the hosted Ubuntu and Windows jobs both executed the gate successfully — that is the substantive packaging proof.

## Before and after

- **Emblem.** The accepted baseline's blob (`8ba5182:public/uno-logo.svg`, green network, 8,247 bytes) and the supplied file were rendered side by side in
  Chromium at 120 × 120 on light and dark surfaces: the network colour is the supplied `#C5161D`, the numeral remains true black, and the 75% opacity is
  visible in both.
- **Rail.** The refinement's own screenshots are in the hosted `ux-evidence` artifacts above — `rail-refinement-{long,short}-Page-{320,390,768,1280}-{compact,expanded}.png`,
  `rail-scheme-{light,dark}.png` and `rail-long-navigation.png`. The "before" state is the accepted baseline's own retained evidence from run `47621506492`
  (`ux-evidence-*` `15975956621` / `15975947937`): letter marks in a rail that stopped at the reading column.

## Limitations

- The rail's "before" pictures are the accepted baseline's retained artifact; the baseline was not rebuilt for a fresh side-by-side because the published
  artifact already carries it. The emblem comparison was rendered locally from the committed blobs.
- The distribution gate's ownership refusal and symlink skip are properties of this invoking environment, not of the payload; both hosted hosts ran the gate
  to completion.
- The mobile panel was inspected open at 390 (icons and full labels) and the compact strip at 320 and 1280 (drawings only). The panel's own keyboard traversal
  is the unchanged F1 suite.
- No main publication, release tag, provider activation, credential or DNS change was made. Main remains at the accepted `8ba5182`; this candidate is on
  `work/uno-assurance` for MCA qualification.

## Closure

`S1` replaces the invented abbreviations with the Site's own declared drawings and gives the product a closed, validated icon contract with an honest neutral
fallback. `S2` makes the rail one continuous surface from the header to the footer, with the reachable region separated from the painted one, and proves it by
rectangle at four widths, on a long and a short Page, at three scroll positions, in both states and both colour schemes. `S3` installs the Owner's supplied
emblem unaltered, at every path that renders it, with the pins that guard it. `S4` ran the same gates the hosted baseline runs, on both hosts, against this
exact revision.


