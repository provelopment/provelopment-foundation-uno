# Execution report — the navigation shell (`UX-A` … `UX-E`)

Owner request: complete the navigation-shell migrations against the pinned Foundation benchmark and hand back verified work on `work/uno-assurance`. No
production publication, release, tag, provider activation or unrelated change.

## Candidate

Technical branch `work/uno-assurance`, **fully qualified candidate `692f35c`** (`692f35cf91e022e6a8cf27a3d3d51e0613f77400`), a single commit whose parent is the
previously audited `ebe3afd` (`ebe3afd4d5a75631cdf9872c24a59cccb6f818ce`). Canonical documentation `ba57dbd`
(`ba57dbd4eca6cf7fea77b3a1a50ace2a2c331612`); canonical WIP `94302f5`.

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
| `ebe3afd` | The audit's three required closures: the panel is dismissed when focus leaves it and on `Escape`, the operational capture judges the usable width, and `OPERATIONS.md` names the four navigation keys. |
| `692f35c` | **This correction.** The panel traversal is judged against the sequence the document declares, so it can no longer pass by omitting controls. |

## The traversal correction the re-review required

The independent re-review of `ebe3afd` accepted F2 and F5 and retained one blocking defect in F1's *verification*: the new walk asserted that the stops it
reached were visible and that there were at least thirteen of them (five in reverse), but never compared them with the sequence the document authors. A
disclosure that closed on the first `Tab` and skipped its own destinations could therefore satisfy every assertion, because the surviving stops were outside
controls that were visible and the final panel state was closed.

The correction replaces the count with an order, in three stages.

**The expected sequence is planned, not observed.** `PLAN_STOPS` reads the served markup before a single key is pressed and applies one documented rule — the
rule a browser applies: positive `tabindex` values first in ascending order, then every tabbable element in document order, each filtered for disabled,
`aria-hidden`, `inert`, `display: none`, `visibility: hidden`, no box at all, and a negative `tabindex`. Every planned control is stamped with its position, so
a stop is identified by where it belongs in the authored sequence rather than by its label: two destinations may read the same, and a skipped or repeated stop
has to stay visible as exactly that. The plan is also checked against the markup it came from — the panel must hold **every** destination it authors, and the
panel's list must be the rail's own list — so "nothing was omitted" is a comparison rather than a count.

**The walk is judged positionally, in both directions, at three geometries.** Forward starts on the control immediately before the disclosure and ends at the
document's last control; reverse starts on the panel's **final destination**, so its destinations are crossed in reverse, and ends at the skip affordance. Each
walk is compared stop by stop and must then leave the document, which is what proves completion at the intended endpoint rather than at a press allowance.
`SKIPPED`, `REPEATED`, `ORDER`, `UNPLANNED`, `EXTRA`, `TRUNCATED` and `INCOMPLETE` are separate named failures, so a walk of the wrong length is not mistaken
for a walk of the wrong order. Two further judgements run over the same stops: every declared control must be inside the usable window and unobscured at its
own centre, and the panel must be open at every one of its own destinations, closed at the **first** control after them, and closed thereafter — `PREMATURE`,
`NOT_DISMISSED` and `REOPENED`.

**The judgement is shown to discriminate.** Four faults are injected into a live document at 390×900 and each is judged by the same function that passes the
real walks: a destination stripped of its `href`, a destination that bounces focus back to the first, a `focusin` that closes the disclosure while its
destinations are still unvisited, and a control that blurs itself mid-document. They fail as `SKIPPED`, `REPEATED`, `PREMATURE` and `TRUNCATED` respectively.
Without those four, the strengthened assertions would be unfalsifiable prose.

Coverage is 320×900, 390×900 and 390×520, forward and reverse. At each geometry the two walks traverse the whole document between them — forward from the
disclosure to the end, reverse from the panel to the head — and every walk is recorded in the run's `matrix.json` with its planned sequence, its observed stops
and its verdict. The Escape, destination-activation, focus-visibility and persisted desktop-rail assertions are unchanged and still run.

**The product was not changed.** The correction is verification only: `scripts/verify-ux-responsive.mjs`. The dismissal behaviour, the disclosure markup, the
stylesheet and the focus-visibility island are exactly as the audit measured them.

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
| unit (`vitest run tests/unit`) | **1939 passed, 0 failed** |
| architecture boundaries | **47 passed, 0 failed** |
| architecture graph | `PASS` — 176 modules, 555 edges, 2 client modules |
| module boundaries | 23 injected violations reported; 175 files, 503 edges, **0 violations** |
| client-bundle privacy | `PASS` — 18 files, 0 addresses, 0 destinations, 0 secrets |
| presentation (`F5`) | **782 passed, 0 failed** |
| responsive matrix (`UX-E`) | **856 passed, 0 failed**, 102 cells |
| operational capture | **66/66 observations**, 18 surfaces, 23 screenshots |
| U04 module extension | **50 passed, 0 failed** |
| request integrity / enabled states / providers | 38 / 95 / 113 passed, 0 failed |
| published baseline, operator docs | 4 / 4 passed, 0 failed |
| actions, media, SEO, locale | 52 / 65 / 75 / 79 passed, 0 failed |
| `verify-u01-http` | **109 passed, 0 failed** |
| `verify-u06-distribution` | **586 passed, 1 failed, 1 skipped** — see below |

The distribution gate's single failure is its own **ownership guard** refusing the observation it was asked to make, not a packaging defect:
`an acknowledgement outside the owned process tree is refused — {"layer":"ownership","reason":"ancestry-too-deep","chain":[11 hops]}`. The guard walks parent
processes looking for the owned ancestor and gives up after a fixed number of hops; in this session's shell the ancestry is deeper than that limit (an IDE
terminal, the package runner and the build's own children), so it refuses safely rather than accepting an unproven acknowledgement. The skip is the same gate's
recorded platform limitation ("this platform refused to create a link"). Both are properties of the invoking environment on Windows and neither touches the
packaged bytes; the hosted Baseline executes the same gate on both hosts, and its result is the run's.

The keyboard traversal at the six geometries, from the run's own notes: **19/19** declared stops reached in order, forward, at 320×900, 390×900 and 390×520;
**10/10** in reverse at the same three geometries; the terminal observation present in every case. The four live negative controls fail as `SKIPPED`, `REPEATED`,
`PREMATURE` and `TRUNCATED`.

## Hosted qualification — outcome

| Workflow | Run | Revision | Jobs | Result |
| --- | --- | --- | --- | --- |
| Uno Bootstrap Verify | `47621506511` | `692f35c` | Ubuntu 24.04 (`145993409694`), Windows 2025 (`145993409539`) | **success, both** |
| Verify U01 baseline | `47621506492` | `692f35c` | Ubuntu 24.04 (`145993409846`), Windows 2025 (`145993410367`) | **success, both** |

Retained artifacts of `47621506492`, by id: `ux-evidence-ubuntu-24.04` `15975956621`, `ux-evidence-windows-2025` `15975947937`,
`operational-evidence-ubuntu-24.04` `15975789574`, `operational-evidence-windows-2025` `15976940585`,
`distribution-identity-ubuntu-24.04` `15975662843`, `distribution-identity-windows-2025` `15976356603`.

The hosted `ux-evidence` artifacts were read back rather than assumed. On **both** hosts the matrix records `19/19` declared stops reached in order forward and
`10/10` in reverse at 320×900, 390×900 and 390×520, the terminal observation in every case, the four negative controls failing as `SKIPPED`, `REPEATED`,
`PREMATURE` and `TRUNCATED`, and **no** `FAIL` line. The hosted Baseline therefore executes the strengthened verification, including the distribution gate on both
hosts — the execution the local ancestry-guard refusal above could not make.

## The focus-visibility correction, stated plainly

`src/components/uno-focus-visibility.tsx` compares the focused control's *actual rendered rectangle* with the region a reader can see, corrects only a control
that is genuinely clipped or covered, then corrects any fractional residual from the same geometry. It keeps focus identity (only the scroll position moves),
uses `behavior: "instant"` so there is nothing for `prefers-reduced-motion` to object to, holds no state and reads no cookie. Without scripting it never runs, so
document scrolling, scroll restoration, fragment navigation and the skip link keep their native behaviour, and full-page evidence capture is unaffected. It
corrects the vertical axis only, because only the vertical axis has been measured to fail; a horizontal correction would be speculative and was not added.

The transient panel's dismissal is the same island's second job: it closes when focus leaves the disclosure and on `Escape` (returning focus to the summary that
opened it), never traps focus, writes nothing and leaves the persisted desktop rail — a different control, a submission — alone. The reverse observation
retains the same individual problems as the forward one: control identity, bounding rectangle, viewport, scroll position, and the covering element with its
position and stacking, so a hosted failure names what it is rather than only counting.

## Workspace hygiene

The disposable reference checkout was deleted after its server process was confirmed terminated and its path confirmed inside this workspace. The in-tree
evidence directory is gone (`docs/` holds twelve product documents) and the workflow step that republished it was removed. Evidence for this correction lives in
the run's `.temp/ux-evidence/` (gitignored, disposable) and in the hosted artifacts named above, not in a growing tree. The candidate is one commit touching one
file; no fixture, dictionary, brand asset or configuration residue remains in the checkout.

## Disclosed residual limitations

- **The comparison measures one Page per product** — a shell comparison, not a page-by-page one — and the benchmark's reading width is a build-time declaration
  with no visitor control, so only this product's wide geometry is compared. Both numbers are in the retained record.
- **Adopter catalogues must be complete.** The refusal that produced the P6 failure is deliberate: adding a shell label is a breaking change for a Site whose
  catalogue is not updated.
- **The reveal corrects vertical geometry and the panel's own horizontal inset**, both from measured geometry; it does not model any other overlay, and none is
  rendered.
- **The planned order is a documented DOM rule, not the browser's internals.** It is applied to the served markup and stated in the script; a disagreement with
  what the browser actually does fails the run rather than passing quietly, which is why the six walks are the evidence and not the rule itself.
- **Centre-point hit-testing answers what receives the hit at a control's centre.** It does not, by itself, prove that every edge of a control is exposed; the
  usable-width and window-height bounds bound the rest of the box, and a control covered off-centre at 320×900, 390×900 or 390×520 was not observed.
- **The two orientations overlap only at the disclosure.** Forward crosses the disclosure and the document from there to its end; reverse crosses the panel and
  the document from there to its head. Every declared stop is crossed once between them, and neither walk is a full forward pass of the whole document.

## Audit closure (F1, F2, F5)

The audit's three required closures were delivered at `ebe3afd`. The targeted read-only re-review of that candidate accepted **F2** and **F5** and retained one
blocking defect in F1's verification, which `692f35c` closes.

**F1 — the panel's disclosure traversal.** The product behaviour is as `ebe3afd` measured it: with the disclosure open the panel is dismissed when focus leaves
it and on `Escape` (which returns focus to its own summary), with no modality, no state, no listener left behind, no change to the persisted desktop rail, and
the native disclosure still serving a reader without scripting. What changed is the proof. The walk is now compared with the sequence the document declares, so
a skipped destination, a repeated stop, a premature dismissal or a truncated traversal fails, and four live negative controls show each of those failing.

**F2 — the usable-width measurement.** The operational capture judges the focused control's right edge against `document.documentElement.clientWidth` rather than
`window.innerWidth`, so a classic scrollbar is not counted as space a control occupies, and it records both widths and the element actually hit at the control's
centre: 66/66 observations across 18 surfaces at 320, 390, 768 and 1280. `needsReveal` still bounds horizontally against `window.innerWidth`; a control that only
entered a scrollbar gutter would escape the *correction* and fail the *verification*, which is the safe direction, and none was observed.

**F5 — the catalogue guidance.** `OPERATIONS.md` names `nav.rail.label`, `nav.composition.label`, `nav.composition.sidebar` and `nav.composition.bar`, tells an
adopter how to audit and complete a dictionary, and preserves the deliberate refusal of an incomplete one rather than falling back to English.

F3 and F4 remain deferred by the MCA direction. F6 is accepted as recorded.

## State

`work/uno-assurance` at `692f35c`, pushed, tree clean, both workflows green on both hosts; the canonical report is replaced at this revision on `docs/mca-ia`.
`main`, production deployment, release tagging, provider activation, DNS, credentials and integration transmission are untouched; integrations remain OFF.
