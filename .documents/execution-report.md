# Execution report — the navigation shell (`UX-A` … `UX-E`)

Owner request: complete the navigation-shell migrations against the pinned Foundation benchmark and hand back verified work on `work/uno-assurance`. No
production publication, release, tag, provider activation or unrelated change.

## Candidate

Technical branch `work/uno-assurance`, **fully qualified candidate `ebe3afd`** (`ebe3afd4d5a75631cdf9872c24a59cccb6f818ce`). Canonical WIP is `94302f5`.

| Revision | What it is |
| --- | --- |
| `2cc7e06` | The rail, the two compositions and their preference addresses. |
| `368cde7` | **Rejected by review, correctly**: the serving surface read cookies to choose a composition and a rail state. |
| `15b6ce6` | **Rejected by lint** on both hosted jobs; the local gate set did not include `eslint`. |
| `7ef2829` | Lint corrected; the measured benchmark comparison introduced. |
| `dba3175` | Target floor made font-independent; the contact gate taught the two navigation preference families. |
| `65e7a33` | **Three-Site P6 corrected**: the German fixture catalogue completed; in-tree evidence copy retired. |
| `f414bc7` | The U04 shell guard follows the skip affordance to the file that now carries it. |
| `73a6981` | **The Page's metadata left `<main>`**: the graph and beacon render as the shell's trailer. |
| `80a326a` | The U05 wiring guard follows the beacon's OFF default into the trailer that owns it. |
| `84bfdce` | The band's height related to the content viewport through declared insets; the traversal measured at rest. |
| `c623977` | **Focus visibility from measured geometry**: a control clipped or covered by the band is revealed. |
| `6d4bb71` | The sticky header counts as a band, and the reverse observation retains its evidence. |

## The failures, and what each correction closed

**P6, the three-Site gate**, failed before its first assertion on both hosts with a loopback readiness `404` for `host A /de-de`: the dictionary reader refuses to
render a Page in a catalogue missing keys the shell requires, and the navigation migration added four labels, so a Site whose own default locale is `de-DE`
refused every Page. The fixture catalogue was completed; no serving, publication or readiness assertion was touched.

**The U04 shell guard** required the skip link, its `href` and the `<main>` landmark in the *published Page*, but the shell migration moved all three into the
route's edge composer. The tokens and the mutation half are unchanged; the audit reads the file that carries them.

**The U04 production assertions** failed on raw served HTML: between the last authored section and `</main>` sat the Page's `application/ld+json` graph, because
the shell took the Page's trailing nodes as children. The graph and beacon now render from `page-trailer.tsx` after `</main>`. No region was narrowed.

**The U05 wiring guard** pinned the beacon's OFF default in `page.tsx`; it moved with the beacon, so the guard follows it.

**The operational keyboard observations.** Two distinct defects, both measured rather than guessed. At 320px the band is a fixed bar: native focus-triggered
scrolling ignores the room it keeps, so a Tab-focused contact field settled with its bottom at 911px in a 900px viewport while 1190px of scroll remained, and an
explicit `scrollIntoView` on the same field placed it at 792–836px — inside the region the stylesheet already declares. At 1280px the band is the **sticky
header**, and a *reverse* traversal, which approaches controls from below, could leave one beneath it. The correction is now the viewport reduced by any band
the stylesheet has taken out of flow — fixed or sticky — that is anchored and overlapping at that moment.


## Verified locally at this candidate

| Gate | Result |
| --- | --- |
| `eslint .`, `tsc --noEmit` | exit 0 |
| unit (`npm test`) | **1939 passed, 0 failed** |
| architecture boundaries | **47 passed, 0 failed** |
| client-bundle privacy | passed |
| presentation (`F5`) | **782 passed, 0 failed** |
| responsive matrix (`UX-E`) | **801 passed, 0 failed**, 92 cells |
| operational capture | **66/66 observations**, 18 surfaces, 23 screenshots |

The keyboard traversal was additionally exercised as real key presses, forward and reverse, at 320×900 (25/25 stops, order exact, no problems), 320×480,
390×640, 768×600 and 1280×700, and at 32px and 64px roots, where the remaining flags are controls settling flush at the band edge rather than clipped.

Every other gate — three-Site P6, the published-Page gate, the U04 vertical slice and consent gate, readiness and independent distribution — was executed by the
hosted Baseline at this revision and passed on both hosts; its artifacts are the retained evidence.

## Hosted qualification — outcome

| Workflow | Run | Hosts | Result |
| --- | --- | --- | --- |
| Uno Bootstrap Verify | `47615542889` | Ubuntu 24.04, Windows 2025 | **success, both** |
| Verify U01 baseline | `47615542551` | Ubuntu 24.04 (`145974726473`), Windows 2025 (`145974726278`) | **success, both** |

Retained artifacts of `47615542551`, by id: `operational-evidence-ubuntu-24.04` `15973707613`, `operational-evidence-windows-2025` `15973718683`,
`ux-evidence-ubuntu-24.04` `15972944735`, `ux-evidence-windows-2025` `15973651796`, `distribution-identity-ubuntu-24.04` `15974075409`,
`distribution-identity-windows-2025` `15973588448`. The two distribution identities agree, as they must for one source tree.

## The focus-visibility correction, stated plainly

`src/components/uno-focus-visibility.tsx` compares the focused control's *actual rendered rectangle* with the region a reader can see, corrects only a control
that is genuinely clipped or covered, then corrects any fractional residual from the same geometry. It keeps focus identity (only the scroll position moves),
uses `behavior: "instant"` so there is nothing for `prefers-reduced-motion` to object to, holds no state and reads no cookie. Without scripting it never runs, so
document scrolling, scroll restoration, fragment navigation and the skip link keep their native behaviour, and full-page evidence capture is unaffected. It
corrects the vertical axis only, because only the vertical axis has been measured to fail; a horizontal correction would be speculative and was not added.

The reverse observation now retains the same individual problems as the forward one — control identity, bounding rectangle, viewport, scroll position and the
covering element with its position and stacking — so a hosted failure names what it is rather than only counting.

## Workspace hygiene

The disposable reference checkout was deleted after its server process was confirmed terminated and its path confirmed inside this workspace. The in-tree
evidence directory is gone (`docs/` holds twelve product documents) and the workflow step that republished it was removed. Scratch is confined to gitignored
`.temp/`.

## Disclosed residual limitations

- **The comparison measures one Page per product** — a shell comparison, not a page-by-page one — and the benchmark's reading width is a build-time declaration
  with no visitor control, so only this product's wide geometry is compared. Both numbers are in the retained record.
- **Adopter catalogues must be complete.** The refusal that produced the P6 failure is deliberate: adding a shell label is a breaking change for a Site whose
  catalogue is not updated.
- **The reveal corrects vertical geometry and the panel's own horizontal inset**, both from measured geometry; it does not model any other overlay, and none is rendered.

## Audit closure (F1, F2, F5)

The independent audit's three required closures are done at `ebe3afd`. **F1:** with the disclosure open at 390x900 in the `sidebar` composition every control reached
after the panel was covered by `UL.uno-rail__panel` — measured, not assumed — so the panel is dismissed when focus leaves it and on `Escape` (which returns focus to
its own summary), with no modality, no state and no change to the persisted desktop rail. The matrix walks the whole document forward and in reverse with the panel open at
390x900, 390x520 and 320x900, judging each stop against the layout width and against what is painted at its centre: `801 passed, 0 failed`. **F2:** the operational
capture judges the usable width rather than the window''s, so a classic scrollbar is not counted as space a control occupies. **F5:** `OPERATIONS.md` names the four
navigation catalogue keys this release adds and records why the starter ships `modeChooser` enabled and why omitting it keeps the authored composition. F3 and F4 remain
deferred by the MCA; F6 is accepted as recorded.

## State

`work/uno-assurance` at `6d4bb71`, pushed, tree clean, both workflows green on both hosts. `main`, production deployment, release tagging, provider activation,
DNS, credentials and integration transmission are untouched; integrations remain OFF.

