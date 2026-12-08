# Execution report — corrections R1–R4, as executed

Owner authority: the corrections R1–R4 against the confirmed nine-Site, 149-Page topology. This report replaces the previous
account and states what was changed, what was actually verified, and what remains open. It is evidence, not authorization.

## Candidate

Technical branch `work/uno-assurance`, HEAD **`1b3a481`**, six commits on top of the accepted `80d8eeb`:

| Commit | Subject |
| --- | --- |
| `aed5650` | R1/R2: native link-bearing compositions and Site-correct preference controls |
| `06cffb5` | R1/R2: drop the temporary document probe |
| `1fe2977` | R1/R2: prove link activation and preference-control activation over real HTTP |
| `7bc3ec8` | R3: teach the distribution gate the version-2 declaration |
| `c5eabd3` | R3: resolve the adopter identity in either declaration form |
| `1b3a481` | R3: make the adopter fixture declaration-form agnostic |

No main publication, release, tag, donor modification or provider activation. The donor was read only through
`git show <pin>:<path>`. The topology and the 149-Page inventory are unchanged: 1 Entity, 3 Facets, 9 Sites, 149 Pages.

## R1 — functional content and module compositions (done, verified)

The previous stage had flattened interactive content into text because the *Page-level* Markdown renderer refuses links. That was
the wrong lever: the **family Markdown** a JSON `content.prose` field owns carries emphasis, code, lists, in-field heads and an
outbound anchor, and a site-local destination has its own contract (`routeTarget`, proved against the same Site's published Pages
at the serving boundary).

Representation changes, all in the generator (`scripts/migrate-web1-demo.mjs`), regenerated for all nine Sites:

| Donor content | Before | Now |
| --- | --- | --- |
| Cards grid with owned images and links | heading + image + prose, link flattened to text | native `layout.grid` cards with title, owned image, body; outbound destinations in the card's own `action`, site-local ones as a proved `content.actions` list beside the grid |
| Prose with links | `label (address)` text | family Markdown with real anchors; internal destinations lifted into `content.actions` |
| Callout | plain prose | `content.prose` `variant: "callout"` with the donor's closed tone |
| Hero with actions | actions dropped | outbound actions in the hero, site-local ones as a proved action list |
| Prose Pages (`.md`) | inert Markdown, links impossible | JSON Pages: bounded family-Markdown prose + actions |

Composition after regeneration, counted from the committed content: `content.actions` 139, `layout.grid` 16,
`interaction.accordion` 30, `content.hero` 31, `content.testimonials` 22, `media.image` 53, `media.gallery` 1,
`content.timeline` 1, `content.stats` 1, `interaction.contact` 2, `layout.stack` 5. Two Markdown Pages remain — the neutral

## R2 — presentation controls (done, verified)

Two defects, both real and both fixed at the contract:

1. **Wrong return address.** All four preference routes answered `303` to `decision.page.identity.pathname`, which is spelled
   *inside* the Site (`/en-001/about`). A visitor choosing a colour scheme on `/demo-2/en-001/about` was redirected to the entry
   Site's Page. The routes now answer the Page's own canonical path (`unoPreferenceReturnPath`, which refuses a protocol-relative
   or backslash form).
2. **Ambiguous language choice.** Seven of the nine Sites publish `offerings`, so `planUnoLanguageChoice` refused every choice as
   `choice:ambiguous` — a 404 on every language control. The planner now takes the Site the visitor is on (resolved from the
   submitted path) and narrows to that Site's representation of the same Page.

The shell submits each Page's **served** path (prefix and locale included) rather than its Site-local route path.

**Verification** (real production HTTP, on a prefixed Site): the theme, layout, rail, navigation and language controls each answer
`303` back to the *same* Page, record their cookie, record **nothing** on a prefetch, never record a protocol-relative target, and
refuse an unserved target with the approved 404.

## Local qualification actually run

| Gate | Result |
| --- | --- |
| `pnpm typecheck` | clean |
| `pnpm lint` | clean |
| `pnpm test` | **79 files**, all passing; all 149 declared Pages are planned and served by the suite |
| `pnpm build` | production build succeeds |
| `node scripts/verify-u01-http.mjs` | **738 passed, 0 failed** |
| `pnpm test:baseline` | passes |
| `pnpm test:bootstrap` | passes |
| `pnpm test:architecture`, `test:architecture:graph` | pass |

## R3 — starter and deployment qualification (baseline fixed; clean-room open)

**The failed hosted step reproduces locally and is fixed.** `pnpm test:baseline` — the "Published-declaration baseline (semantic,
mutation-sensitive)" step — failed two ways, which is why run `47851072891` failed on both hosts:

- `manifest:expected-one-facet`: the semantic expectation demanded exactly one Facet, one Site and three Pages, so the approved
  nine-Site declaration could never satisfy it;
- the `deployment/uno.config.json` byte pin was still the neutral starter's.

The baseline now proves **both outcomes distinctly**: the starter's Entity, Facet, Site, three Pages, properties and governed facts
are still compared *exactly*, and any further Facet, Site or Page is accepted only when it is well formed — distinct ids, a
declared locale it also defaults to, at least one Page, and a representation whose source is inside the content root. Eleven
mutations — a fourth starter Page, a withdrawn publication, a moved route, a dropped locale, a source outside the content root, a
second Entity and others — are still refused. A retired digest no longer asserts anything: the current digests are the authorised
ones, and the starter's are retained as history with the reason they were retired.

**Also fixed here:** the distribution gate read only the version-1 declaration (`base.canonical`, `entityId`, `selectedSite`), so
it threw on a version-2 candidate instead of testing it. It now resolves the entry binding, the selected Site and the adopter's
origin in either form.

**A verification step was caught mutating the committed declaration.** During this operation one gate left
`deployment/uno.config.json` rewritten to the legacy one-Site form, which silently removed the authority for eight Sites. The
declarations were regenerated from the generator and the bytes now match the authorised digests. This is exactly the drift the
baseline's byte-exact restore proof exists to catch, and it is reported rather than hidden.

**Still open.** `node scripts/verify-u06-distribution.mjs` runs the clean-room installation to completion but reports
**498 passed, 66 failed, 1 skipped**. The failures are concentrated in the clean-room serving surfaces: the sitemap publishes **0**
addresses where 149 Pages are published, `robots.txt` answers 404, and the starter's own Pages do not render — while the same run
passes "the demonstration root answers", the per-Page canonical and locale checks, and the whole packaging, upgrade and rollback
sequence. The candidate is therefore **not** clean-room qualified, and this report does not claim it is. The remaining defect is
in the discovery projection of an installed release, not in the declaration, packaging or install sequence.

## Not done

- **Hosted qualification was not run.** No workflow was dispatched, no hosted job inspected and no deployment target contacted;
  the only hosted evidence available is the failing run this report names. Both-host verification remains outstanding.
- **R4 is incomplete**: the local gates above were run, but the hosted half of R4 and the clean-room distribution proof remain
  open, so this handback is partial.
- Nothing was published to main, tagged, released or activated.

| `pnpm test:boundaries` | 176 files, 511 edges, 0 violations |
| `pnpm test:extension` | passes |

starter's own `home` and `about` — so that representation stays exercised.

Two destination bugs were found and fixed while doing this: a `mailto:` link was being rewritten as a site path, and an internal
destination kept the donor's upper-case locale (`/en-GB/`) instead of the path key (`/en-gb/`). A donor link that names a path the
Site does not publish (the donor's `/cookies` where the Page lives at `legal/cookies`) now resolves against the Site's own route
set, or yields no link at all — never a dead one.

**Verification.** `scripts/verify-u01-http.mjs` walks all 149 addresses against a production build, and for each Page that declares
a destination it requires the served HTML to carry it as a real `href`, plus that no flattened remnant renders.
