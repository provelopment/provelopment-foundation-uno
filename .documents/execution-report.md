# Execution report — the navigation shell (`UX-A` … `UX-E`)

Owner request: complete the navigation-shell migrations against the pinned Foundation benchmark and hand back verified work on `work/uno-assurance`. No
production publication, release, tag, provider activation or unrelated change.

## Candidate

Technical branch `work/uno-assurance`, final candidate **`f414bc7`**. Canonical WIP is `94302f5`.

| Revision | What it is |
| --- | --- |
| `2cc7e06` | The rail, the two compositions and their preference addresses. |
| `368cde7` | **Rejected by review, correctly**: the serving surface read cookies to choose a composition and a rail state. |
| `15b6ce6` | **Rejected by lint** on both hosted jobs; the local gate set did not include `eslint`. |
| `7ef2829` | Lint corrected; the measured benchmark comparison introduced. |
| `dba3175` | Target floor made font-independent; the contact gate taught the two navigation preference families. |
| `65e7a33` | **Three-Site P6 corrected**: the German fixture catalogue completed. In-tree evidence copy retired; reference checkout deleted. |
| `f414bc7` | **Final candidate.** The U04 shell guard follows the skip affordance to the file that now carries it. |

## The two gates that failed after the responsive corrections were accepted

**P6 failed before its first assertion on both hosts** with a loopback readiness `404` for `host A /de-de`. The cause was a real consequence of this
migration: the dictionary reader will not render a Page in a catalogue missing keys the shell requires — it refuses rather than mistranslate — and the
navigation migration added four labels (`nav.rail.label`, `nav.composition.label`, `nav.composition.sidebar`, `nav.composition.bar`). A Site whose own default
locale is `de-DE` therefore had no complete catalogue and refused every one of its Pages. The fixture catalogue was completed; **no serving, publication or
readiness assertion was touched**, and the refusal that produced the 404 is exactly the one that should stay. `183 passed, 0 failed`.

**The U04 shell guard then failed**, and the reason matters: it required the skip link, its `href="#main"` and the `<main>` landmark in the *published Page*,
but the shell migration composed the shell at the edge and moved all three into `src/app/(site)/[...segments]/site-shell.tsx`. The guard was reading a file
that legitimately no longer holds them. The required tokens are unchanged — including the mutation half of the test, which proves each fails the audit when
removed — and the audit now reads the edge shell. `60 passed, 0 failed`.

## Verified locally at this candidate

| Gate | Result |
| --- | --- |
| `eslint .`, `tsc --noEmit` | exit 0 |
| unit (`npm test`) | **1939 passed, 0 failed**, 75 files |
| architecture boundaries / module boundaries shell-guard | **47 passed, 0 failed** / exit 0 |
| presentation (`F5`) | **782 passed, 0 failed** |
| responsive matrix (`UX-E`) | **789 passed, 0 failed**, 92 cells |
| three-Site P6 | **183 passed, 0 failed** |
| published Pages (`U03`) | OK — Pages, locale documents, canonical/hreflang/sitemap, strict refusals, declarations restored |
| twelve deployment guards | all exit 0, including the U04 shell guard at `60 passed, 0 failed` |
| distribution (`U06`) | **587 passed, 0 failed, 1 skipped**, digest `4a899628e14fd8e5bb6968198b4da6c7537f3824a74039aae80e0b2a22b03741` |

## Hosted qualification — actual outcome

| Workflow | Revision | Hosts | Result |
| --- | --- | --- | --- |
| Uno Bootstrap Verify (`47529580287`) | `f414bc7` | Ubuntu 24.04, Windows 2025 | **success, both** |
| Verify U01 baseline (`47529580257`) | `f414bc7` | Ubuntu 24.04 (`145703541643`), Windows 2025 (`145703541381`) | **failure, both** at `Verify U04 22-module and four-provider consent (real production HTTP and Chromium)` |

Baseline advanced past the responsive matrix, past the three-Site P6 gate that previously stopped it and past the U04 source audit, then stopped at the U04
**browser** consent gate on both hosts. That gate was not run locally, so its failure is un-diagnosed at handback: **this candidate is not fully qualified**.
The pattern of the last three failures is one thing worth naming — each was a consumer of a surface the shell migration moved (a catalogue, a source path, now
a browser observation), so the remaining one is most likely the third instance of the same class rather than a new defect.

## The comparative record, and where it lives

The approved benchmark **`fa599973a88ff77f6a8e012f3266c3c139b52c17`** was measured against this product in one browser: both compositions driven through each
product's own control, expanded and collapsed, at 1280px and 390px, through scroll, reload persistence, resize continuity, four enlargements kept apart by
mechanism, and the wide reading-mode geometry — **1248px** of a 1280px window in `bar`, **1020px** in `sidebar`, from the 640px column it opens in, zero
overflow at either. The record holds the benchmark identity, the candidate revision, a sha256 over the sources measured, 31 paired states and 46 screenshots.

It is retained as the `foundation-comparison-<os>` **artifact** of the qualification run that produced it, beside `ux-evidence-<os>` for the responsive matrix.
The copy briefly committed under `evidence/` is **removed from the technical tree**: an evidence archive is not a product document — the distribution gate
refused the tree for carrying sixty of them, correctly — and a second copy would rot. The artifact is the immutable copy.

## Workspace hygiene

- **Disposable reference checkout deleted** after confirming its server process had terminated (listener stopped, port verified free) and that the path
  resolved inside this workspace before deletion.
- **In-tree evidence directory removed**; `docs/` is back to twelve product documents.
- **The workflow step that republished the in-tree copy is removed**, so no qualification can fail on an absent directory.
- Remaining scratch is confined to `.temp/`, which Git ignores.

## Disclosed residual limitations

- **Baseline is not green at this candidate**; Bootstrap is, and every local gate above passes. The U04 browser consent gate is the outstanding failure.
- **The comparison measures one Page per product.** The benchmark's reading width is a build-time declaration with no visitor control, so only this product's
  wide geometry is measured; both numbers are in the record.
- **Adopter catalogues must be complete.** The refusal that produced the P6 failure is deliberate: adding a shell label is a breaking change for any Site whose
  catalogue is not updated. The fixture was corrected on that basis rather than by weakening the reader.

## State

`work/uno-assurance` at `f414bc7`, pushed. `main`, production deployment, release tagging, provider activation, DNS, credentials and integration transmission
are untouched; integrations remain OFF.

