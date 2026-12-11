# Execution report — presentation completion at `b433f57`

One coherent implementation handback for the Owner's live review of 2026-12-11. The Owner rejected four things, and this revision answers them: no website switcher, an unstable tagline/header/content position between the two navigation compositions, business websites below the quality of the Web-1 reference, and authored Home pages that did not use the platform's own capabilities.

| | |
| --- | --- |
| Technical candidate | `b433f57` on `work/uno-assurance`, parent `a42a7ac` |
| Canonical documentation reconciled | `.documents/` taken verbatim from `origin/docs/mca-ia` at `35c04acfb4fddb1ff63a19a51a3fec338b6b7763` (commit `a42a7ac`) |
| Neutral template | untouched at `106d54ef8ed3315432265e8892ad12d235d43d25` |
| `main` | untouched (`25a0982`); no release, tag, provider activation, DNS change or deployment of this work by me |

21 files changed, 1 448 insertions, 224 deletions. No test, workflow, packaging tool, dependency or lockfile change. No new script, fixture or acceptance gate.

## 1. What I could and could not inspect, stated first

**Compared against.** The pinned Web-1 reference source at `cf7596ff96e4d47ee74a7f8fc4ef8de216b76314` — `src/components/site/site-header.tsx`, `src/components/site/spoke-switcher.tsx` and the header sections of `src/app/globals.css` — plus the **served HTML of the live reference** at `demo-1.provelopment.com` and of the live Uno demonstration at `uno.provelopment.com/en-001`.

**Limitation, and it is the important one.** This checkout has **no browser transport available** (both the Playwright and Chrome DevTools bridges answered `Not connected`), so I could not take screenshots, measure geometry, or exercise the pages in a real window. Everything below was established from the reference's own source, the served documents of both products, the CSS cascade and one local production server. That is enough to identify the causes and to state what the documents now contain; it is **not** a pixel comparison, and I claim no visual acceptance. The Owner's live review is the acceptance step.

## 2. Root causes of the reported defects

1. **The tagline and the Page heading moved because the navigation shared the header's row.** The bar landmark was a third flex child of `.uno-header__row` beside the identity and the controls, in a wrapping row. Adding the navigation — which is exactly what choosing `bar` does — changed how the authored name wrapped and how tall the header was, so the `h1` and the sentence under it moved. A long authored name, "Ashcombe Landscapes & Gardens", made this visible on every page.
2. **There was no website switcher at all.** Navigation is derived per Site from that Site's own published Pages, and nothing above it could name a sibling Site. Web-1 offers the equivalent control on every page it serves; Uno offered nothing.
3. **Every Page was a narrow text column.** `.uno-json` capped the *whole document* at `64ch` and `layout: narrow` capped the column at `40rem`, so cards, galleries and heroes could never use the width the Page had. The authored business Home pages were therefore two prose paragraphs at 40rem, with the same paragraph printed twice — once truncated to a 320-character description ending in "take…".
4. **The module presentation was thinner than the reference's.** Card images had no ratio (three tiles, three heights); a section heading, its lede and its list had no rhythm between them; the hero lede was body-text size; and every authored action rendered as the same neutral grey box.
5. **Regional Sites were indistinguishable.** All six Landscaping Sites published the identical `seo.title`, so any selector built from authored names would have offered six identical labels.

## 3. Shared platform corrections (generic — no Site, Facet, Page or demo identity in them)

**The header is two regions and never three** (`src/components/uno-site-shell.tsx`, `globals.css`). `.uno-header__identity` owns the mark, the authored name and the authored return path; `.uno-header__controls` owns the primary action, the website switcher, the composition, the colour scheme and the language, anchored to the right edge by an auto margin. The navigation is no longer a child of the header, so **no composition can rewrap the identity or move the heading**: the header markup is identical in both compositions apart from the inert `data-nav` attribute the stylesheet reads.

**The `bar` composition is one persistent menu bar at every width.** It was already the bottom bar below `48rem`; it is now the same landmark above it, centred inside the same 68rem measure, exactly as the reference presents its menu bar. That removes the last cause of content displacement: in `sidebar` the rail is beside the Page, in `bar` the menu is at the foot of the window, and in neither does the Page begin at a different height. `--uno-bar-reserve` remains the single declared relationship between the bar and the document, and is now also declared on `html`, where `scroll-padding` is actually read, so a focused control can no longer settle behind the bar.

**A new Site-switching capability, proved end to end** (`src/application/plan-uno-site-switch.ts`, `src/config/uno-serving.ts`, `UnoSiteSwitcher`):

- `planUnoSiteSwitch` is pure and only selects and orders what it is given: at least two options, a truthful label, an absolute HTTP(S) destination, one option per Site, and the current Site among them and marked. Otherwise it answers `site-switch:single-site`, `…:current-unproven` or `…:no-eligible-site` — an absence of the control, never a refusal of the Page.
- `planUnoServingSiteSwitch` is the composition root's half: the declared Sites in the presentation file's own order, each bound to this Installation's address authority, each destination **proved by the same confined read, the same publication planner and the same identity check this Page passed**. The target is the same Page route in the same locale when that Site publishes it publicly, otherwise that Site's Home in its own declared default locale. Nothing is guessed, no unlisted or draft Page is offered, and no request header is consulted.
- The control is a native `<details>` disclosure in the controls region: a visible caption, the current Site as its value, and a panel of ordinary links. It needs no script, every option is a real link a crawler may read, `aria-current` marks the current website, and it is a **separate landmark from the language control** — choosing a website changes the whole context, choosing a language does not.
- One Site renders no control at all.

**Page head and reading measure** (`page.tsx`, `globals.css`). The title and description now sit in one `.uno-page-head` region inside the one `<main>` (a `header` there is not a banner landmark), with a fluid display scale for the title and a lede size for the sentence under it. `.uno-json` is no longer capped at `64ch`: the **text** carries the declared measure, the compositions do not — so a wide Page is a wide Page. `main` gains block padding for `wide` Pages, which previously began flush against the header rule.

**Module presentation** (`globals.css`), all from the existing `--uno-*` tokens:

- card rows are sized by the **section's** own width through a named container query, so `columns: 4` is four across on a full-width Page and two across beside an expanded rail, with the viewport queries kept as the fallback;
- card images take one 16/10 ratio and gallery entries one 4/3 ratio, so a row reads as a row;
- card and gallery sections gain the rhythm between heading, lede and list that only a `<div>` of blocks had before;
- section headings scale with the viewport while card titles stay smaller; the hero lede, statistic values and testimonial text sit at their own sizes;
- the three authored action variants (`primary`, `secondary`, `link`) now have closed, token-based treatments, and `.uno-json-card-action` stops naming a colour token that never existed (`--uno-on-accent` → `--uno-accent-contrast`);
- the brand lockup is a wordmark rather than an uppercase, letter-spaced label, with `object-fit: contain` so a non-square adopter mark cannot be stretched.

**One interface key.** `site.label` is added to the catalogue, the five shipped English dictionaries and the upgrade table in `OPERATIONS.md`. A dictionary authored before this release is incomplete until it declares the key — the same deliberate refusal the four navigation keys already carry, documented in the same place.

## 4. Authored corrections (configuration and content only)

- **Seven business Home pages rebuilt** from existing modules and the eleven owned photographs: hero, a four-card service grid with prices, a statistics band, and a primary/secondary action pair. The two Worldwide Homes also carry a testimonial; the five regional Homes carry a two-paragraph local note instead. Titles and descriptions are authored per Site, and the truncated duplicate paragraph is gone.
- **Regional Sites became distinguishable**: `seo.title` now reads "Ashcombe Landscapes & Gardens — London" and so on, which is the label the switcher shows.
- **Every Site's Home navigation entry carries an authored "Home" label**, so the menu bar reads `Home · Services · Our Work · About · FAQs · Request a free quote` instead of printing the Home page's headline.
- **The seven business Sites declare `layout: "wide"`.** The two Foundation Sites keep `narrow` deliberately: they are the short project Sites, and they now demonstrate the other reading width.

No bespoke template, no Site-specific CSS, no hardcoded route, no demonstration identity and no unrelated capability was added. Removing any one authored Site leaves the platform and the remaining Sites working.

## 5. Proportionate checks actually run

| Check | Result |
| --- | --- |
| `pnpm lint` | clean |
| `pnpm typecheck` | clean |
| `pnpm test` (existing unit suite, unchanged) | 82 files, **1 989 tests passed** |
| `pnpm build` | success; every declared route plus the proxy emitted |
| Local production server, `Host: uno-starter.example` | `/en-001`, `/germany/en-001`, `/demo-1/en-001`, `/demo-1/en-001/{offerings,portfolio,faqs,contact}`, `/demo-1-london/en-gb`, `/demo-1-los-angeles/en-us`, `/demo-1-new-york/en-us`, `/demo-1-sydney/en-au`, `/demo-1-toronto/en-ca`, `/demo-2/en-001`, `/demo-2/en-001/{offerings,contact}`, `/` — **all 200** |
| Exactly one navigation landmark per composition | `bar`: one `aria-label="Primary"` nav and no rail. `sidebar` (after the real preference POST): one rail and **no** bar. |
| The switcher on `/demo-1/en-001` | nine options, absolute canonical targets, the current Site marked: `/en-001`, `/germany/en-001`, `/demo-1/en-001`, `/demo-1-london/en-gb`, `/demo-1-los-angeles/en-us`, `/demo-1-new-york/en-us`, `/demo-1-sydney/en-au`, `/demo-1-toronto/en-ca`, `/demo-2/en-001` |
| Same-route switching | on `/demo-1/en-001/contact` the Cleaning Site is offered at `/demo-2/en-001/contact`; a Site that does not publish that route is offered at its Home |
| Authored prose | the regional note renders as two separate paragraphs (`markdown: true`) |
| Container-query CSS | `@container uno-sections` survives the production build |

Nothing was added to the test suite, and no screenshot matrix, distribution run, installer run, workflow dispatch or packaging run was performed. No evidence directory was created.

## 6. Before and after, as the documents now serve them

- **Before**: a header whose identity rewrapped depending on the composition; one `h1`; the same paragraph twice, once truncated; no image; no call to action; a 40rem column; and no way to reach the other eight websites.
- **After**, the same address serves a stable identity line and one control cluster in both compositions; a display-scale headline over a one-sentence lede; a hero band; four service cards with photographs, prices and copy; four statistics; a testimonial or a local note; and a `Book a free visit` / `See recent work` pair — inside a wide column whose prose is still measured at 64ch.
- **Foundation Sites** keep their authored content and narrow reading width, and gain the Page head, the module rhythm and the switcher.
- **The neutral starter** is untouched on its own branch and will receive only these generic platform corrections once the Owner accepts them.

## 7. Remaining limitations and known costs

- **No pixel evidence from this environment**, as stated in §1. Nothing here is a claim about how the live pages look on the Owner's screen; the CSS is reviewed against the reference's own rules, not rendered.
- **Locally the deployment statement is not applied.** `deployment/uno.deploy.json` names `https://uno.provelopment.com`, but a local `next start` keeps the reserved example origin — the neutral declaration stands unless the process is hosted. So the switcher's absolute targets read `https://uno-starter.example/…` locally and will read the real origin in the hosted build. The hosted behaviour is the one the Owner will see, and I could not exercise it before publication.
- **Render cost.** A page render now plans up to two candidates per sibling Site to prove the switcher's destinations. Those plans are memoised by source digest and are the same plans discovery already makes, but on this nine-Site demonstration the extra work is real and I did not measure it. If it proves material live, the honest fix is to prove only Home destinations — the documented safe fallback — and drop the same-route attempt.
- **Content was replaced, not preserved in place.** The five regional Home pages no longer carry their long local essay; the detail remains on each Site's `service-area`, `offering` and `about` pages, and the previous text remains in Git. If the Owner wants that essay back on Home, it belongs below the cards rather than in place of them.
- **Invented figures.** The statistics bands and the Cleaning testimonial are new illustrative copy for a fictional demonstration business, in the same spirit as the prices and testimonials already there. The Sites' fictional notices are unchanged.
- **The new dictionary key** must be added to any dictionary authored before this release, per `OPERATIONS.md`; a dictionary that stays incomplete refuses its Pages, as designed.
- **The switcher lists what the authority binds.** A Site declared in presentation but absent from `uno.config.json` is silently not offered: a mis-declared address looks like a missing website rather than an error.

## 8. Status

Implementation handback only. `work/uno-assurance` at `b433f57` is pushed as a stable, verified candidate, and the branch head is a documentation-only commit on top of it; `main`, `template/neutral`, releases, tags, DNS and providers are untouched, and every integration remains OFF. I claim no Owner visual acceptance and no publication: the next step is MCA inspection of this revision and the existing hosted results, then the qualified publication the Owner has authorized so the corrected websites can be judged **live** — the only review that settles whether the presentation now matches or beats the reference.

