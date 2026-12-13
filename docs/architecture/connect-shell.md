# The presentation shell (`F5`)

How Foundation Uno composes a published Site's header, navigation, content column, footer and
business information — and which parts of a reference "starter shell" were **adopted** as they are,
**reconciled** with this product's contracts, or **refused** outright.

The contract lives in `src/core/efs/uno-presentation-shell.ts`; the composition is
`src/components/uno-site-shell.tsx`; the planner is `src/application/plan-uno-site-navigation.ts`; the
facts are `src/config/uno-shell-facts.ts` and `src/config/uno-public-locations.ts`. The website
switcher (`R1`) is `src/application/plan-uno-site-switch.ts`, proved per request by
`planUnoServingSiteSwitch` in `src/config/uno-serving.ts`.

The header is two regions and never three: the **identity** (mark, authored name, authored return
path) and the **controls** (primary action, website switcher, composition, colour scheme, language).
Navigation is never one of them — the `bar` is its own landmark at the foot of the window and the
`sidebar` is a landmark beside the content — so neither composition can rewrap the identity or move
the Page heading.

## What one Site may declare

| Key | Values | Meaning |
|---|---|---|
| `mode` | `bar`, `sidebar` | The navigation *architecture*. Authored once, preserved at every width. |
| `layout` | `narrow`, `wide` | The *content width*. Independent of the navigation. |
| `theme` | `light`, `dark`, `auto` | The default colour scheme; `auto` follows the visitor's own preference. |
| `primaryAction` | one Page id | A destination placed in the header, independent of the navigation. |
| `navigation` | ordered Page ids, an optional `icon` per item and optional `ariaLabel` | What the bar or rail lists. |
| `footer` | `navigation`, `legal`, `contact` sets | Named footer regions, each from the dictionary unless authored. |
| `branding` | `header`, `footer`, `icon` (zone `brand`) | Artwork inside `public/brand/` only. All three slots are composed. |
| `business` | classification, timeZone, hours, exceptional, social | Facts the owner states. Never inferred. |

One budget bounds the file: `labelEntries` (4096 total, shared by header and footer). There is no
per-item override count — a Site with sixty links declares sixty labels and nothing else.

## Navigation is an architecture, width is a measure

A `sidebar` renders its navigation as **its own landmark beside the content**
## Implemented contract, reconciled (`UX-A` … `UX-E`)

The sections below were written before the navigation-shell migration and are still the statement of intent; where they disagree with the implementation, **this
section wins** and the disagreement is named.

| The earlier text said | What is implemented, and why |
|---|---|
| The band is 56rem; below it a sidebar's landmark "sits above the content". | The band is **48rem**. Below it the rail is a **compact fixed strip beside the Page** whose labelled panel opens **over** the Page, so the reading column is never narrowed by navigation it did not ask for. Above it the rail is an in-flow, sticky column that collapses to the same strip. `bar` is a single **persistent menu bar at every width** — the same landmark, placed at the foot of the window in both bands — and the header carries no navigation at all, so no composition can rewrap the identity or move the Page heading. |
| Three preference addresses. | **Five**: the three below, plus `POST /uno-rail/<compact\|expanded>/<path>` and `POST /uno-nav/<bar\|sidebar>/<path>`. Each is `POST`-only (`GET` → `405`, `Allow: POST`), deliberate-intent gated, answered `303` with a **relative** `Location` and `no-store`. |
| The layout "states the two attribute preferences on `<html>`". | The scheme and the width are still attributes on `<html>`. The **composition and the rail state are not attributes**: they change *what is rendered*, so they are resolved by the shell (`src/app/(site)/[...segments]/site-shell.tsx`) as it composes the document. The Page still reads no cookie — `tests/architecture/u01-boundaries.test.mjs` holds unchanged. |
| Nothing about enablement. | Both new addresses are **gated on the Site's own declaration**: a composition is recorded only where the Site enabled the chooser (`unoCompositionChoiceOffered`), and a rail state only where a rail can appear at all (`unoRailChoiceOffered`). A Site that offered neither is refused, so no dormant preference is left to apply later on a visitor's behalf. |
| Nothing about the compact mark. | **Superseded by `S1`.** The strip no longer abbreviates a label. A navigation item may name **one icon from a closed vocabulary** (`home`, `about`, `components`, `contact`, `documents` in `src/core/efs/uno-navigation-icon.ts`); the product draws that glyph itself in `currentColor`, and an item that names none gets a neutral ring-and-dot fallback rather than letters. The same drawing appears in the compact strip, the expanded rail and the transient panel; the authored label stays the accessible name in every state, and an unknown token refuses the presentation (`presentation:item-invalid`) instead of being ignored. |
| Nothing about the surface's height. | **`S2`:** the rail is one painted surface with its own background and inline border, running from the header's lower edge to the footer's upper edge at every in-flow width, and the window's full height as the fixed strip below the band. The surface and the reachable region are separate elements: the `<nav>` paints and the inner `.uno-rail__inner` is `sticky` above the band (so the destinations stay in reach at any scroll position) and ordinary flow inside the fixed strip. With the `sidebar` composition the body row and the footer are contiguous — the footer's block start margin is removed — so the border is not interrupted. |

Two properties are worth stating because they are the ones a reader of the old text would get wrong:

- **The rail is permanent, the panel is transient.** At every width a `sidebar` Site shows a rail landmark. Below the band it is a strip whose *labelled panel*
  is a native `<details>` — document state, nothing stored, nothing reopened from a route. Above the band the rail's own disclosure is a submitted preference
  that survives navigation and reload in both directions.
- **Composition is an architecture, rail state is a comfort.** Choosing `bar` or `sidebar` moves where the landmark sits; it never changes what it contains,
  because both compositions render the same planned list. Which composition is in force can be the visitor's only where the Site offered the choice.
- **Below the band the strip is one width, whatever the visitor saved.** The persisted `expanded` state widens the in-flow rail above the band, where there
  is a column to expand into. Below it the rail is fixed over the Page, so the strip keeps the compact width: measured in Chromium at 390×844 and 360×800, a
  13.75rem strip covered the header's own controls — the website switcher could not be clicked, and its `<li>` covered the summary's centre — and left the
  reading column a sliver. The labelled panel, not the strip's width, is how a phone reads a destination's name.
- **The website switcher's panel is held inside the window, not to its control's trailing edge.** A panel aligned to that edge opened past the inline-start
  edge of a phone window — measured at 390px it began 41.3px off-screen and at 360px 42.5px, clipping the first characters of every label — so below the band
  both inline edges are held to a 0.5rem window inset while the unset block inset keeps the panel opening under its own summary. It reached 23.6px from the
  inline-start edge at 390px and stayed fully visible with all nine destinations.

The measured behaviour of both is held by `scripts/verify-ux-responsive.mjs` (123 cells: the two compositions at sixteen widths, four enlargements kept apart by mechanism, the long-label, duplicate-label and panel-open stress cases, and the `S1`/`S2` rail refinement — both states at 320/390/768/1280 on a long and a short Page, at the top, middle and footer of each, in both colour schemes, with three injected faults judged by the same function the passing rails pass) and by `tests/unit/uno-rail-contract.test.tsx` and `tests/unit/uno-rail-icons.test.tsx`.

The primary action is placed independently: a Site whose navigation already contains that Page
still gets the action, because the operator asked for it, and the two controls are distinguishable
by landmark and by name.

## Preferences are submitted, never crawled

Five first-party addresses record the five preferences, and all five answer **`POST` only**:

| Address | Records | Cookie |
|---|---|---|
| `POST /uno-language/<locale-key>/<route-path>` | An explicit language choice | `uno-language` |
| `POST /uno-theme/<light\|dark\|auto>/<route-path>` | A colour scheme | `uno-theme` |
| `POST /uno-layout/<narrow\|wide>/<route-path>` | A reading width | `uno-layout` |
| `POST /uno-rail/<compact\|expanded>/<route-path>` | How much of the rail is shown | `uno-rail` |
| `POST /uno-nav/<bar\|sidebar>/<route-path>` | Which composition is in force, where the Site offers the choice | `uno-nav` |

A preference is **state**: it outlives the navigation that set it. A `GET` that wrote one could be
triggered by a prefetch, a prerender, a crawler or a link checker, so `GET` answers `405` and writes
nothing. The controls are `<form method="post">` submissions — real buttons, no script, keyboard
operable — and the same rule (`readUnoPreferenceIntent`) refuses a foreign origin, a cross-site
frame and a speculative fetch even when they submit. A client that sends no fetch metadata at all is
treated as a client that submitted the form: absence is unknown, not suspicious.

Each answer is `303` to the representation's **canonical path**, derived from the publication plan —
so a hand-written locale key, an unpublished route, a foreign Site or an unlisted Page is refused
with the approved 404 rather than redirected. No answer is cached and none is indexed.

The published **Page reads no cookie**: the resolver is given the serialized cookie header by the one thin edge, which composes the document in
`src/app/(site)/[...segments]/site-shell.tsx` — the only module that reads the composition and the rail state. The layout states the two attribute
preferences (scheme, width) on `<html>`; the two preferences that change *what is rendered* are resolved where the shell is composed, not as attributes.
`tests/architecture/u01-boundaries.test.mjs` proves no Page, application or adapter module reads a header or a cookie.


## Entry precedence

A locale-less address (`/about`) is an *entry*, not a negotiation:

1. the visitor's **saved** choice, if this Page publishes it;
2. the declared short-locale mapping applied to `Accept-Language` (`de` → `de-CH` only because the
   Site said so);
3. the Site's **declared default**.

A malformed weight (`q=banana`) is unrankable and promotes nothing; a stale choice naming a locale
this Page does not publish is ignored, never forced. An address that names a full locale is served
as written and never redirected.

## Branding

`resolveUnoBrandAsset` looks inside one fixed directory (`public/brand/`), for one validated file
name, and answers whether a regular non-empty file is there. It reads no bytes; the file is served
by the ordinary static pipeline. A declared asset that is not there renders the Site's name as a
wordmark — never a broken image, never a refused Page. Traversal, subdirectories, devices, empty
files and oversized names are all refused (`tests/unit/uno-brand-asset.test.ts`).

The mark is `alt=""` together with `aria-hidden="true"`, because the Site's name labels the same link
beside it; announcing it twice would be the defect.

**Every slot is composed, and each one falls back honestly (`F6`).** The contract validates three independent slots —
`header`, `footer`, `icon` — and each may be declared alone:

- the **header** mark is painted beside the Site's name;
- the **footer** mark is painted in the footer, decorative and unannounced, because the header already names the Site. A footer slot the Site did
  not declare renders nothing, so an installation with one mark does not grow a second copy of its name; a footer slot whose file is absent renders
  the wordmark, exactly as the header does;
- the **icon** becomes the document's `<link rel="icon">`, with the media type its name declares. A Site that declares none — or whose file is
  missing — keeps the installation's own file-convention icon rather than linking to nothing.

**Ownership is the zone, not a label.** A declared asset names a `zone` and a file name in it. The zone must be `brand`, the one directory this
product publishes, so a declaration cannot claim another owner's zone and still be served out of it; the name must be a single file name (no
directory, no traversal) and its extension must be one of `svg`, `png`, `webp`, `avif`, `jpg`, `jpeg`. An unknown extension is refused rather than
served with a guessed content type, because a browser that guesses differently renders a broken image.

Every one of those refusals is a *declaration* refusal: the Site's whole presentation is refused with `presentation:asset-invalid`, so a half-read
shell can never show one Site's structure under another Site's authority.

## Business information

`business` states classification, zone, hours, exceptional days and social identities; the panel
formats times in the Site's zone and the served locale's weekday names, and states a closure as
closed. **Addresses are not declared here.** A location is rendered only from the established place
contract (`src/core/geo/uno-place.ts`): `exposure: "public"` **and** a `publicLocation` grant, resolved
for the served locale (a `local-international` place shows the international form), with the
direction supplied by the configured provider only where a `directions` grant exists. A private place
contributes nothing at all — not a blank block, not a name without an address.

**Two independent decisions, and a place that cannot be resolved is withheld (`F6`).** A place reaches the panel only when the owner exposed it
`public` **and** granted `publicLocation`; the directions link then needs its own `directions` grant and a provider that answers. When the served
locale's declaration cannot produce an address at all — a `de-CH` override that asks for the international form while the declaration never supplied
one — the resolver answers `null` and the place is **absent**: no local address shown as if it were the international one, no empty row, and no
directions link to a place the Page is not stating. The withheld place is withheld in the machine-readable graph by the same rule.

**A business section is visible copy until the owner says otherwise.** Classification, hours, exceptional days and social identities render in the
panel as authored, and reach the graph only through an explicit `expose` grant naming `structuredData` (`UNO_BUSINESS_SURFACES`). Omitting `expose`
means `["panel"]`, which is exactly what the declaration visibly is; naming `structuredData` without `panel` publishes the machine-readable claim and
hides the panel. Locations are unaffected either way: their grant lives in the place contract, not here.

## Recovery

| Surface | Language it claims | Why |
|---|---|---|
| The approved 404 from the responder | Reference English (`lang="en"`) | It answers before a Site is known, and names no Site. |
| The tree's `not-found` | The Site's **declared default**, carrying its own `lang` | One Site owns the authority; the copy states the language it is written in. |
| The error boundary | Reference English (`lang="en"`), `role="alert"` | The tree that knew the locale has already failed; guessing would be a lie. |

## Reconciliation with a reference starter shell

| Reference expectation | Disposition | Reason |
|---|---|---|
| Sticky header with brand, links, language and theme controls | **Reconciled** | The same brand, controls and (for a `bar` Site) destinations, in the same reading order — but the header holds the identity and the controls and the navigation is its own landmark, and nothing in it is sticky, because a header that pinned itself in one composition and not the other would answer the same question two ways. |
| A selector that moves between the websites of one installation | **Adopted** (`R1`) | One accessible disclosure in the controls region, listing only Sites this build binds and publishes, with the current one marked. It is a separate landmark from the language control, and a single-Site installation renders none. |
| A burger or collapsible drawer below a breakpoint | **Refused** | A second navigation architecture invented by a viewport. The authored mode survives; only its placement adapts. |
| Sidebar as a vertical list inside the header | **Refused** | A sidebar must be a real navigation region beside the content, or the declaration means nothing. |
| A "wide" mode that also widens the navigation | **Reconciled** | Width is a reading measure, not an architecture: `layout` and `mode` are separate declarations. |
| Client-side preference in `localStorage` | **Refused** | The Page reads no cookie and no storage; one first-party `POST` writes one cookie, and the document is identical for every visitor. |
| Preference links (`?lang=de`) | **Reconciled** | A link is not an interaction: the controls are `POST` forms, so a crawler cannot choose a language. |
| Theme toggle button flipping a class | **Reconciled** | Three explicit options submitted to one address; `auto` follows the visitor's own operating system. |
| Logo from a configured media library | **Reconciled** | One confined directory, one validated name, existence-only reading. |
| Address inside the business block | **Reconciled** | Rendered from the place contract with its own exposure and surface grants; never declared twice. |
| Cookie banner or analytics in the shell | **Refused** | No beacon, no storage and no identifier unless an operator declared and enabled one. |

## Evidence

`pnpm test:presentation` (`scripts/verify-f5-presentation.mjs`) drives a real production build over
real HTTP and real Chromium: **782 assertions** covering the committed starter, the five preference
submissions and their refusals, a two-locale fixture with a sidebar, wide column, independent action,
business information and a refused brand asset, recovery, the unlisted variant, four CSS widths in
both colour schemes with keyboard, reduced motion and overflow, and byte-for-byte restoration of
every fixture.

`scripts/verify-reference-comparison.mjs` measures this product against the approved Foundation
benchmark `fa59997` in the same browser: both compositions driven through each product's own control,
expanded and collapsed, at 1280px and 390px, plus scrolling, reload persistence, resize continuity,
the four enlargements and the undersized-target exceptions. It writes
`reference-comparison.json`, `reference-comparison.txt` and 46 screenshots into `.temp/ux-evidence/reference/`, and retains a copy under
`evidence/foundation-comparison/` that the qualification uploads as an artifact. It records both source identities, a digest of the sources it measured, the
wide reading-mode geometry and the undersized-target exceptions.
