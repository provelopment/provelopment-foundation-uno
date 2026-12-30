# Foundation Uno — operator guide

This is the operator documentation for an installation of Foundation Uno. It covers prerequisites, first setup, startup and
shutdown, authored content and asset ownership, upgrades and rollback, integrity verification, failure recovery, the optional
provider configuration and its OFF defaults, and licensing and attribution.

Nothing here requires a provider account, a credential, a hosted service or a network call. An installation is a website one
organisation runs on its own machine or platform.

## 1. Prerequisites

| Requirement | Value | Why |
| --- | --- | --- |
| Node.js | 26.x | the release is built and run on Node 26 |
| pnpm | 11.6.0 (the `packageManager` value in `package.json`) | dependencies come from the committed lockfile |
| Disk | about 1 GB per release directory | `node_modules` and a production build live inside the release |
| Network | none at run time | the product calls no provider unless an operator configures one |
| Platform | Linux or Windows, x64 | verified on Ubuntu 24.04 and Windows Server 2025 |

An installation is a directory containing `installation.json`, `start.mjs` and a `releases/` directory. Each release inside
`releases/` is a complete, self-contained product directory. **The installation and every release in it must be real directories,
not symlinks or junctions**: Foundation Uno refuses a source root that is a link, because a link could be repointed behind the
product's back. The installer creates real directories; a link in the path is a defect to fix, not a state to work around.

## 2. Initial setup and configuration

1. Obtain the release: `foundation-uno-<version>.tar.gz`, or its unpacked directory, together with `SHA256SUMS`.
2. Verify it before installing (section 6).
3. Install into an empty target directory. **Run every command from the directory that holds the release, not from a source
   checkout.** That directory is the one working directory for the whole procedure: the installer ships *inside* the release as
   `<release>/scripts/install-release.mjs`, so it is named by its path within the release and never as a bare `scripts/…`.

   ```bash
   node ./provelopment-foundation-uno-<version>/scripts/install-release.mjs verify  ./provelopment-foundation-uno-<version>
   node ./provelopment-foundation-uno-<version>/scripts/install-release.mjs install ./provelopment-foundation-uno-<version> ./site
   node ./site/start.mjs
   ```

   The same three forms work on Windows PowerShell: the paths are relative and forward slashes are accepted, so nothing depends on
   a POSIX shell. The installation records both commands for itself in `installation.json`, where they are relative to `./site`.

4. Configure the origin the installation answers on, by editing `deployment/uno.config.json` inside the **active release**:

   ```json
   {
     "version": 1,
     "entityId": "e_7a3knkx60eacyhca7a0cr1k6e1",
     "selectedSite": { "facetId": "foundation", "siteId": "main" },
     "languagePreferences": { "en": "en-001" },
     "base": { "canonical": "https://www.example.org", "aliases": [] }
   }
   ```

   `base.canonical` **must be an `https` origin**. It is the origin every canonical link, `hreflang`, sitemap entry and
   `robots.txt` reference is built from, and an `http` or malformed value is refused rather than repaired: the installation answers
   `404` rather than publish an untruthful canonical address.

**A hosted deployment states its own origin.** The neutral distribution ships the reserved, non-routable
`https://uno-starter.example`, which a real installation replaces. Three statements are honoured, strongest first:

1. `UNO_CANONICAL_ORIGIN` — a server-only environment variable naming the exact origin the installation is served on
   (`https://www.example.org`).
2. `deployment/uno.deploy.json` — an optional committed profile `{ "version": 1, "canonical": "https://www.example.org" }`.
   It belongs to the hosting repository and is **never shipped** in the distributable artefact.
3. `VERCEL_PROJECT_PRODUCTION_URL` — the platform's statement of the production host, consulted only when `VERCEL_ENV` is
   `production`. A preview never claims the production canonical address.

Every candidate is judged by the same canonical validator as `base.canonical`, and the profile and platform statements apply
**only while the committed base is still the reserved example origin** — a committed base that names a real origin is your own
deliberate declaration and is never overwritten. An origin is never inferred from a request, a `Host` header or a forwarded
header, and a statement that is present and invalid refuses the whole Site rather than quietly falling back.


5. Edit the three starter Pages in `deployment/efs/content/` (`home.en-001.json`, `about.en-001.md`, `components.en-001.json`) and
   the Site presentation in `deployment/site.config.json`. They are neutral placeholders: an illustrative foundation, not a real
   organisation.

6. Start the installation (section 3) and check `/`, `/en-001`, `/en-001/about`, `/en-001/components`, `/robots.txt`, `/sitemap.xml`.

## 3. Startup and shutdown

```bash
node start.mjs -H 127.0.0.1 -p 3000
```

`start.mjs` reads `installation.json`, starts the **active release** from that release's own directory, and passes every argument to
`next start`. Running the server from the release directory matters: the product reads its declarations and content relative to the
process working directory, and refuses a symlinked root.

Stop it with `Ctrl+C` or with whatever your process supervisor uses. The server holds no state that must be flushed: it writes
nothing, and every request is served from the files on disk.

## 4. Authored content and asset ownership

- **Pages.** A Page is a JSON or Markdown file in `deployment/efs/content/`, declared in `deployment/efs/manifest.json` with a route,
  a publication state (`published`, `unlisted`, `draft`) and one representation per locale. Only `published` Pages are served;
  `unlisted` Pages render but are excluded from discovery; `draft` Pages are refused.
- **Locale identity.** A locale is the authored full tag (`en-001`, `de-DE`). It is never inferred from `Accept-Language`, a cookie
  or an environment value, and a locale that is not authored is refused.
- **Language names (`OWNER-LIVE-06`).** The words a visitor reads in a language selector come from `"language.name"` in
  `deployment/i18n/<locale>.json`. Name each edition as people say it — `"English (International)"`, `"English (UK)"`, `"English (US)"` —
  rather than leaving several editions called `English`: the product shows a unique authored name exactly as written, and never appends
  the locale tag to it. Two consequences worth knowing. If two offered dictionaries do author the same word (an older catalogue, or
  `Deutsch` for both `de-DE` and `de-CH`), only those colliding entries are qualified with their own region's localized name, so the list
  stays distinguishable without a technical code appearing. And a locale with no exact dictionary is named by the platform's own endonym
  for its language (ECMA-402 `Intl.DisplayNames`), never by another edition's variant name. Internal identities — the tag, the address,
  `<html lang>`, `hreflang`, canonical URLs and the preference cookie — are unaffected by any of this.
- **Markdown in prose (`OWNER-LIVE-06`).** A `content.prose` body (and a callout) may author the bounded Markdown subset: `**strong**`,
  `*emphasis*`, `` `code` ``, classified `https`/`mailto` links, `##`–`######` in-field headings, `-`/`1.` lists, fenced code and paragraph
  breaks. Declaring `"markdown": true` puts that field through the **strict** reader, which refuses the whole Page on raw HTML, images,
  an unsafe destination, unbalanced syntax or a cap breach — so declaration is the safer choice, and the migration tool that converts
  donor content declares it. A field that does **not** declare it is still read: the same reader decides whether the text authors
  Markdown, and renders it when it does, which is why a forgotten flag no longer publishes literal asterisks. A plain sentence, a
  soft-wrapped line or an intentional escape (`\*literal\*`) stays exactly as authored — a backslash escape is resolved by the reader and
  its backslash is never shown. Code spans and fenced blocks are always literal, including any asterisks inside them.
- **Media.** Every image must be owned by the operator and placed in the zone that actually serves it — there are four, and the reader
  declares them, so there is nothing to infer. **Authored Page media** goes under
  `deployment/efs/capsule/<entity>/<facet>/<site>/`, where the three trailing segments are the accepted Page's own identity: an asset can
  never be borrowed from another Entity, facet or Site. **Theme assets** go under `deployment/content/assets/`, **platform** assets under
  `public/platform/`, and generated output under `public/_uno-generated/` — the last is written by the product and is not operator source.
  A media address that is not owned and declared is refused; there is no fallback image, no remote fetch and no proxy.
  **Correction, `IC5.2`.** Earlier revisions of this guide said to place media under `deployment/efs/assets/`. That directory is not a media
  zone: no reader opens it, and it does not exist in a distribution. Following that instruction put artwork where nothing looks for it, and
  the request was then refused as unowned. The zone list above is the contract; `deployment/efs/assets/` is retained only as a
  **preserved** location so that an operator who has already placed files there keeps them across an upgrade. It is not served.
- **Properties.** `deployment/efs/manifest.json` also holds authored properties. `public` is authorship metadata: marking a property
  public does **not** project it into any Page. A fact you want visitors to see must be authored **as content** — for example a
  `mailto:` action in a `content.actions` section for a contact address.
- **Navigation.** `deployment/site.config.json` may order and name navigation entries and declare analytics, but it is presentation,
  not authority: it cannot publish, unlist, translate or invent an address.
- **Branding.** `branding` declares up to three independent slots — `header`, `footer`, `icon`. Each names the one owned zone
  (`"zone": "brand"`) and one flat file name inside `public/brand/` (`svg`, `png`, `webp`, `avif`, `jpg`, `jpeg`). The header mark is
  painted beside the Site name, the footer mark is painted in the footer, and the icon becomes the document's `rel="icon"` with its
  media type. A declared file that is not there renders the wordmark (header, footer) or keeps the installation's own icon; a zone
  other than `brand`, a subdirectory, a traversal or an unsupported extension refuses the **whole** presentation, so a half-read shell
  can never appear.
  **What the reader checks, and why it matters to you.** It does not trust the name: a symbolic link is refused rather than followed, the
  resolved path must still be inside `public/brand/`, the file must be an ordinary non-empty file of at most 256 KiB, its first bytes must
  match the type the extension claims, and an SVG carrying a `<script>` element is refused. Put artwork there and nothing else — the
  directory is public by definition, so a direct request for any file in it is answered whether or not a Site references it. Ownership is
  your *declaration*, not the directory: two Sites that name the same file are sharing it deliberately, and a Site that names nothing
  references nothing.
- **Business information.** `business` states `classification` (`Organization`, `LocalBusiness`, `OnlineBusiness`), a `timeZone`,
  weekly `hours`, `exceptional` days and `social` identities — each optional, none inferred. It is **visible copy** until you add an
  explicit grant: `"expose": ["panel", "structuredData"]`. `panel` (the default when `expose` is omitted) renders the footer block;
  `structuredData` is what lets the machine-readable graph state the classification, the hours, the closures, the social identities and
  the Site's own mark as its logo. Hours require a time zone; a business block that states nothing refuses. Addresses are never
  declared here: a location comes only from the place contract in `deployment/actions.config.json`, with its own exposure and surface
  grants, and a place whose served locale cannot be resolved is withheld together with its directions rather than shown in a substitute
  form.
- **Interface copy (`deployment/i18n/`).** One complete dictionary per authored locale (`<locale-tag>.json`), optionally reworded per Site in
  `sites/<facetId>/<siteId>/<locale-tag>.json`. A dictionary must supply **every** key in the product's catalogue: a missing or malformed key
  refuses the whole file, and a Page whose locale has no dictionary in its own language is refused rather than shown with another language's
  words. A Site's declared default may answer a regional locale of the **same** language (`de-AT` from `de-CH`) and the answer names the locale
  that answered; it never answers across languages.

### The four context selectors and the demonstration notice (`WO-STD-008`)

A Site's Pages are reached through four independent selectors — **Facet → Site → Page → Language** — rendered in that order as server HTML in the
header's controls region, before the navigation landmark. They are authored presentation data: everything below is edited in
`deployment/site.config.json` and `deployment/uno.config.json`, never in code.

- **The Facet inventory.** A top-level `context.facets` array, in the order visitors see it. Each Facet states its `facetId`, `labels` (one entry per
  authored locale tag), the `sites` it offers (each with its own `siteId` and `labels`) and optionally `defaultSiteId`, which must name one of that
  Facet's own Sites. Nothing is derived from an id, a list position or a Site title: the labels you write are the words on screen.
- **Directory grouping (`directoryUseDefaultSite`).** A Facet may set `"directoryUseDefaultSite": true` (it then **must** also name a valid
  `defaultSiteId`) to make the project introduction's website directory present that Facet through its one proved default-Site Home instead of one
  entry per Site. The entry appears only if that Home is proven published; if it is not, the group contributes nothing rather than substituting
  another Site. The flag is absent by default, so every existing inventory keeps one entry per proven Site, and it is presentation only: it
  publishes nothing, changes no address and does not relax the introduction's link confinement.
- **The `/project/` binding.** `deployment/uno.config.json` binds the `uno`/`project` Site at `{ "pathPrefix": "/project/" }`. That prefix collides
  with neither the root binding nor any other whole-segment prefix, and `tests/unit/uno-serving-qualified-authority.test.ts` re-checks the committed
  declaration on every run. A Site is offered only where it is bound to the authority the visitor is already reading.
- **Selector names.** Six optional dictionary keys — `context.facet`, `context.site`, `context.page`, `context.language`, and the Page selector's two
  group names `context.page.content` ("Content") and `context.page.legal` ("Legal") — present in the shipped English dictionaries. A dictionary
  written before them existed still renders: `context.site` falls back to `site.label`, `context.language` to `language.label`, the Page selector to
  the authored value it is already showing, and each group name to the required `nav.primary` and `footer.legal` words (never an invented English
  word in another language). Add the keys to any new locale you author.
- **Visible captions.** The Facet, Site and Page captions are visually hidden and remain each control's programmatic name; the selected value stays
  visible (and a one-choice selector still states its value as text). Language keeps its visible caption wherever it is offered, because an endonym
  does not state what it is. Nothing about eligibility, order or visibility changes.
- **One choice is not a choice.** A selector whose eligible set has one member renders that value as text, not a dropdown, and costs no focus stop.
  That is why Uno Project shows a static Site, Page and Language today, and why every Site shows Language as text: each declares exactly one locale.
  Declare a second locale on a Site and its Language becomes a dropdown with no code change.
- **Visibility.** Per Site, `context.selectors: { "facet": false, "site": …, "page": …, "language": … }`; per Page,
  `context.pages["<pageId>"].selectors: { … }`. Precedence is Page → Site → visible, and **an unset or unrecognised value means visible**. A hidden
  selector is omitted from the document entirely; hiding never unpublishes a Page and never changes what another selector offers. The demonstration
  ships exactly one override — `landscapes`/`ww`, Page `contact`, Language hidden — and every other Page of that Site still shows it.
- **Counterpart Pages.** `context.pageGroups` maps a published `pageId` to an authored group name. Switching Site lands on the Page carrying the
  same group in the target Site when that Site publishes one, and otherwise on that Site's authored Home. The demonstration groups `about`,
  `offerings`, `contact`, `faqs` and `testimonials` across its seven business Sites and deliberately leaves the legal Pages ungrouped, so the Home
  fallback is observable rather than hypothetical. Never rename a group to match a slug: the match is by authored name only.
- **Page names and grouping in the Page dropdown (`OWNER-LIVE-05`).** The Page selector keeps **every** eligible published Page of the current Site
  in the served locale and names each one concisely: an authored `navigation.items[].labels[<locale>]` override first (the same word the bar, rail
  and collapsed tooltip use), then the same override in `footer.navigation.items`, then in `footer.legal.items`, and only then the Page's own
  `title` heading. Pages are grouped from the declarations: those the footer's `legal.items` names (and the primary navigation does not) are
  **Legal**, and everything else — primary navigation in its authored order, then the footer navigation, then the remaining published Pages — is
  **Content**. When both groups exist the selector renders two native `<optgroup>` elements, Content first; a Site with only one group renders a
  flat option list and zero empty groups. Nothing is parsed from an id, a slug or a route, and grouping publishes nothing.
- **The notice.** `context.notice` is authored content for the one locale each Site declares: give it an entry for that Site's own locale (the
  shipped file now does exactly that), and the Site renders it as a single `role="note"` paragraph in the reading column, below the selector row
  and above the Page's first heading. It is authored demonstration content: not dismissible, not stored, not conditional on a locale guess and
  unaffected by selector visibility. A Site that authors no `notice` renders nothing at all — no paragraph and no wrapper — which is why an
  ordinary or neutral installation is unchanged.
- **How a choice is made.** Each multi-choice selector is a `<select>` inside `<form method="post" action="/uno-context">`, and choosing an option
  submits that form immediately — from a pointer or from the keyboard — so the choice is the activation and the row carries no adjacent button.
  One delegated `change` listener, installed once per document, acts only on a selector whose value actually changed, so opening a list and
  dismissing it commits nothing. A client with scripting unavailable falls back to a submit control rendered inside `<noscript>`, so the row works
  there too. The chosen option's value is the destination's own proved path, and `POST /uno-context` answers `303` to that Page's canonical
  address, refusing anything this authority does not publish. It writes no cookie: choosing a context chooses a destination, not a stored
  preference. `GET /uno-context` changes nothing.

### Navigation placement and artwork (`WO-STD-008a`)

Two optional presentation keys place the menu bar and name the artwork the navigation draws. Both are authored in
`deployment/site.config.json`; neither publishes, redirects, chooses a destination or invents a name, and an installation that authors neither
— the neutral starter, for example — is presented exactly as it was.

- **Bar placement (`barPosition`).** A Site entry may declare `"barPosition": "top" | "bottom"`. **Omitted means `bottom`**, which is the
  compatibility default every declaration written before this key existed asked for. A `top` bar is the same one primary navigation landmark,
  placed directly below the header (after it in the document, before the reading column) and held to the start of the window while the Page
  scrolls under it; a `bottom` bar stays at the foot of the window with its reserved clearance. The one `--uno-bar-reserve` is asked of the
  frame and of the scrolling box at the matching edge, and every focusable control takes the same reserve as a scroll margin, so no anchor,
  heading, notice, CTA, focus target or the footer is ever covered. A `sidebar` Site ignores the setting entirely — it renders the rail — and
  a visitor who returns to `bar` gets the Site's authored placement back, because the value is authored presentation and never a stored
  preference.
- **Menu location (`modeChooser` + `uno-nav`).** Where a Site sets `"modeChooser": true`, its footer offers one native chooser —
  **Sidebar**, **Menu Bar Top**, **Menu Bar Bottom** — and records the chosen location in the existing `uno-nav` cookie. A Site that omits the
  chooser keeps its authored `mode`/`barPosition`, renders no control and refuses the write. The saved values are `sidebar`, `bar-top` and
  `bar-bottom`; with no valid saved value a chooser-enabled Site presents **Menu Bar Top**, a legacy saved `bar` is interpreted through the Site's
  own authored placement (and the `bottom` default), and a legacy saved `sidebar` keeps its meaning. The chooser submits to
  `POST /uno-nav/choice/<served path>`, while `POST /uno-nav/<value>/<served path>` keeps every existing address working. The bar's own disclosure
  is native: expanded shows marks and labels, collapsed shows the same links, order and `aria-current` with the labels visually hidden (each link
  keeps its authored name), nothing is stored and a no-script client starts expanded.
- **Footer display preferences (`OWNER-LIVE-05`).** The footer groups three visibly labelled native dropdowns — **Layout** (`layout.label`;
  options Narrow/Wide, `#uno-layout-choice`), **Navigation style** (`nav.composition.label`) and **Colour scheme** (`theme.label`) — beside the
  Site's other authored footer facts, while the header keeps only its identity, primary action, context row and language list. The Layout chooser
  is offered only where the Site declares `layout: "narrow" | "wide"`; it submits to `POST /uno-layout/choice/<served path>` (the legacy
  `POST /uno-layout/<narrow|wide>/<served path>` still works), records `uno-layout` and answers `303` to the Page it came from. A saved width
  overrides the authored one on the document; an absent or unrecognised value leaves the Site's declaration in force; a Site that declares no
  width offers no control and the route refuses the write. The three choosers share one commit-on-change listener, emitted once per document, so a
  native `<select>` change is the activation and a no-script client still gets an explicit submit control inside `<noscript>`. The Colour-scheme
  chooser records `uno-theme` the same way and keeps System reactive to the operating system in the same open document.
- **Destination artwork (`navigation.items[].artwork`).** An item keeps its built-in `icon` token (the closed vocabulary in
  `src/core/efs/uno-navigation-icon.ts`, unchanged) and may additionally name **one** local artwork reference. Either the shared
  confined-asset declaration — `{ "zone": "brand", "path": "icon-home.svg" }` — or its flat file-name shorthand `"icon-home.svg"`; the zone
  is fixed (`public/brand/` is the only one the reader admits), so the shorthand normalises to the same declaration. The file is proved by
  the same confined reader a branding slot uses: a regular non-empty file inside `public/brand/`, of a served type, whose bytes match the
  name and (for SVG) are inert artwork. A reference that cannot be proved is not served — the destination falls back to its built-in
  drawing, and a destination with neither renders the neutral drawing. An artwork reference never changes a destination, and no spelling of
  it can carry SVG markup, a URL, a nested path or another owner's zone.
- **Disclosure artwork (`navigation.artwork`).** The rail's disclosure control may name its own pair: `"open"` (drawn while the rail is
  closed — the control offers to open it) and `"close"` (drawn while the rail is open). Each slot takes the same reference forms as a
  destination. Omit the pair and the shell keeps its drawn chevron; omit one state and that state keeps the chevron. The marks are
  decorative: the control's own accessible name, `aria-expanded` state, keyboard order and target are unchanged.
- **The shipped demonstration artwork.** The demonstration ships nine files in `public/brand/` used only by its demo Sites:
  `icon-home.svg`, `icon-services.svg`, `icon-portfolio.svg`, `icon-process.svg`, `icon-about.svg`, `icon-faq.svg`, `icon-contact.svg`,
  `sidebar-open.svg`, `sidebar-close.svg`. They are **not** part of the neutral starter and nothing in `src/` names them. Source pin, hashes,
  licences and the full notice are in `docs/provenance/web1-demo-migration.md`; the MIT notice for the Tabler-derived files must travel with
  any copy of them.

## 5. Upgrade and rollback

### The analytics collector (`F6.14`)

Analytics stay **off** unless a Site's presentation entry declares `"analytics": { "enabled": true }` *and* the deployment holds an allowlisted
destination (`UNO_ANALYTICS_FORWARD_URL` + `UNO_ANALYTICS_FORWARD_HOSTS`). With either half missing no beacon is rendered and the collector
answers `503`.

When both halves exist, `POST /api/analytics` accepts one closed event (`{"event":"page-view","path":"/<served path>"}`) and enforces, in this
order: the exact `application/json` media type (`415`); a request that arrived from the origin it claims (`403`); the caller's burst of 60 events
a minute (`429`) and the process's in-flight ceiling (`503`); one streamed read bounded to 512 bytes with a five-second deadline (`413`/`408`);
one closed event shape with no key beyond `event` and `path` (`400`); the destination (`503` when none, `502` when the configuration is invalid);
and finally the **publication and opt-in check** — the Path must be an address this product publishes, in a Site that opted in, or the collector
answers `403` and forwards nothing. Only then is one attempt made to the allowlisted endpoint (`204`), with no queue, no retry, no storage, no
cookie and no identifier.

The in-flight ceiling is held from admission to the end of the exchange (`A1.1`): the work of one request is not the body alone, it is the plan
resolution and the socket the forward holds, so releasing after the read would have bounded buffers rather than requests.

`UNO_ANALYTICS_TEST_LOOPBACK=1` is a **verification-only** seam for a local receiver on `http://127.0.0.1:<port>/…`, and it is refused whenever a
hosted deployment marker (`VERCEL=1`, `UNO_HOSTED=1`) is present — the same rule the contact webhook applies, so a deployment cannot measure into a
process on its own machine.

### Upgrading an installation that already has dictionaries (`F6.8`)



The interface catalogue grows as the product does, and a dictionary must be complete. After an upgrade, check yours before you restart:

```text
node -e "import('./scripts/uno-i18n-migration.mjs').then(async (m) => {
  const { UNO_DICTIONARY_CATALOGUE, UNO_DICTIONARY_OPTIONAL_KEYS } = await import('./src/core/i18n/uno-dictionary.ts');
  const report = m.auditUnoDictionaries({
    root: process.cwd(),
    keys: Object.keys(UNO_DICTIONARY_CATALOGUE),
    optionalKeys: [...UNO_DICTIONARY_OPTIONAL_KEYS],
  });
  console.log(JSON.stringify(report, null, 2));
})"
```

(`scripts/verify-f4-locale.mjs` runs the same audit — `pnpm test:locale` is the shorter path on a workstation. It loads the TypeScript catalogue
through `scripts/uno-typescript-resolve.mjs`; the one-liner above needs the same hook, or a Node that can import `.ts` directly.)

The report names every authored file, whether it is complete, and — for each one that is not — the **exact catalogue keys it lacks**. Add those
keys with your own wording: the product never fills them in, invents a translation or falls back to another language. A file that stays
incomplete is refused as a whole, so the Pages that use it are refused too, loudly and without a half-translated shell. A Site override is judged
as the partial layer it is: it may name a few keys, but never a key the catalogue does not have.

**The keys an upgrade adds.** Each of these arrived with a release, and a dictionary authored before it must declare them before that release will
serve the Page (the audit above names yours by exact key):

| Key | Added | What it is |
| --- | --- | --- |
| `carousel.role` | `A1.1` / `F6.13` | the role description a screen reader announces for a carousel — a noun, translated like any other word |
| `carousel.position` | `F4`, completed `F6.13` | the slide announcement, carrying `{index}` and `{count}` — either may repeat, and every occurrence is formatted |
| `nav.rail.label` | `UX-02` | the rail's own name: the small band's disclosure control, and the navigation landmark's label when the Site authors none |
| `nav.composition.label` | `UX-05` | the name of the group that offers the visitor a choice of navigation composition |
| `nav.composition.sidebar` | `UX-05` | the name of the `sidebar` composition inside that group |
| `nav.composition.bar` | `UX-05` | the name of the `bar` composition inside that group |
| `site.label` | `R1` | **optional** — the name of the control that moves a visitor between the published websites of this one Entity. A dictionary written before this key is still complete: the switcher is simply not rendered in that locale, and nothing else is affected |
| `nav.menu.label` | `OWNER-LIVE-03` | **optional** — the collapsed menu bar's disclosure control. An older catalogue falls back to `nav.rail.label` |
| `nav.menu.sidebar` | `OWNER-LIVE-03` | **optional** — the menu-location chooser's Sidebar option. Falls back to `nav.composition.sidebar` |
| `nav.menu.top` | `OWNER-LIVE-03` | **optional** — the Menu Bar Top option. Falls back to `nav.composition.bar` |
| `nav.menu.bottom` | `OWNER-LIVE-03` | **optional** — the Menu Bar Bottom option. Falls back to `nav.composition.bar` |

The four navigation keys are the ones this release adds, and they behave like every other key: a dictionary that predates them is incomplete, and the
product **refuses** to render a Page in that locale rather than showing it with English labels. That refusal is deliberate and was proved end to end — a
three-Site fixture whose default locale was `de-DE` answered `404` for every one of its own Pages until its catalogue carried the four keys. If your Site
authors a composition control or a rail, run the audit above after upgrading.
**One key is optional on purpose.** `site.label` is the exception to the paragraph above: an installation that upgrades without it is **not**
refused. The website switcher is the only thing that says that word, so a locale that does not carry the key renders no switcher — the same
outcome as a Site with no sibling — and every Page, every other control and every authored word is unaffected. Add the key when you want the
control; the audit above names it as absent-but-optional either way, so an upgrade never has to choose between a stale dictionary and an
unpublished website. The same rule is why the key is listed in `UNO_DICTIONARY_OPTIONAL_KEYS`: a key that is present is judged exactly as a
required one, so a badly spelled translation is still refused rather than silently dropped.



**The starter's composition default.** The shipped `deployment/site.config.json` sets `"modeChooser": true`, so a fresh installation demonstrates the
visitor choice rather than hiding it behind an unset flag — the capability is visible, reachable and covered by the responsive matrix on every installation.
It is a default, not a requirement: a Site that omits `modeChooser` (or sets it to `false`) keeps the composition it authored, renders no composition
control, and its preference address refuses a choice, because the route re-reads the same declaration the shell did before it records anything.

Nothing else in the authored contract changed in these releases. The three configuration names `A1.1` completed — `UNO_CONTACT_WEBHOOK_FORMAT`,
`UNO_ANALYTICS_TEST_LOOPBACK` and the hosted refusal it now shares with the webhook — are operator configuration, not authored content, and every
one of them is off unless you set it.



```bash
node ./provelopment-foundation-uno-<next-version>/scripts/install-release.mjs upgrade ./provelopment-foundation-uno-<next-version> ./site
```

The upgrade command runs from the same working directory as the install, and names the installer of the **new** release — the one
that is being prepared. An upgrade materialises the new release at its own path, installs dependencies, builds it, copies the adopter-owned authorities forward
(authored Pages and their media under `deployment/efs/content` and `deployment/efs/capsule`, adopter brand content under
`deployment/content/assets` and `public/brand`, the dictionaries under `deployment/i18n`, the EFS manifest, the address map, the
presentation and the action/place declarations), and only then replaces `installation.json` to name it — in one atomic rename, so the
launcher sees either the old active release or the new one. The previous release stays on disk, so rollback is a record change:

```bash
node ./provelopment-foundation-uno-<any-version>/scripts/install-release.mjs rollback ./site
```

Rollback needs *an* installer, because the installer travels inside each release rather than inside the installation; any extracted
release of this product on the machine will do, and the command above names the one already unpacked.

Rollback points `installation.json` back at the most recent other **complete** release — one that carries its own completion record with
its digest, version and commit — and leaves the replaced release in place for inspection. A directory left behind by an interrupted
preparation is never a rollback candidate.

It restores the release the record **promised**, not simply the newest one. `installation.json` carries `previous` (the absolute path of the
generation the active one replaced) and `previousIdentity` (that generation's six identity fields: name, version, commit, payload digest,
metadata digest and generation id). The two are validated together, so a rollback that finds a different generation at the promised path — or one
that can no longer start — is refused (`rollback:predecessor-mismatch`) instead of restoring something else and calling it the predecessor. The
generation being replaced is retained by path and identity in the new record, so the rollback can itself be undone the same way.

A record written before `previousIdentity` existed is still readable. It promises a path only; that path is honoured when it is independently
eligible, and when it is not the documented fallback applies — the newest independently eligible generation, generation id as the tie-break — and
the command reports which generation it actually restored. A record that names an identity with no predecessor is refused
(`installation:record-invalid`), and a rollback on an installation whose record is gone is refused (`rollback:record-absent-but-installed`) rather
than read as an empty target: a lost pointer is a state to report, not to repair. A promise that names the generation already serving is refused
(`rollback:predecessor-is-active`) rather than repointing the record at itself.

Running `install` again with the same release when nothing under the adopter-owned zones has changed is an exact **no-op**: the active record
is read for the answer and left in place, and no directory, dependency or build is touched. Change one authored Page and the same command
prepares a new generation instead, because *the same payload* and *nothing to do* are different questions. The answer is only "unchanged" while
the launcher and support that start that generation are still the established ones: a missing, linked or rewritten `start.mjs` or
`runtime-support/eligibility-v1.mjs` is refused with the `install:launcher-*` / `install:support-*` vocabulary below, because reporting success
would hand the operator an installation that cannot start.

Prepare a generation only on a target you know is yours. An installation whose record is malformed, whose active generation cannot start, or
whose record has been lost while a completed generation remains is **refused** rather than prepared over
(`installation:record-malformed`, `installation:active-ineligible`, `installation:record-absent-but-completed`), and so is a target holding
anything this installer did not write (`installation:record-absent-but-occupied`); see section 7. The installation root, its ancestors and its
`releases/` entry must be real directories: a root or a `releases/` junction is refused (`installation:root-ancestor-link`,
`generation:releases-linked`) rather than resolved, because every path below it would then describe another tree.

### The launcher and the support it runs (`IC5.4`)

An installation is three things: `installation.json` (what is serving), `start.mjs` (how it starts) and
`runtime-support/eligibility-v1.mjs` (the shared eligibility implementation the launcher loads). The launcher embeds the SHA-256 of that support
file and checks it before the module is imported, refusing `startup:support-identity-mismatch` if it differs. A digest read from the file being
checked would not be a check, so the anchor lives in the launcher text.

Install and upgrade **reuse or refuse** the installed support. A byte-identical module is left exactly as it is, because the active generation
may be executing it; a *different* module is refused (`install:support-identity-mismatch`) rather than replaced, because swapping code under a
running installation is not a repair. The digest compared against is the one the verified manifest carries — never one recomputed from the file
being installed, which would make the check agree with whatever was substituted.

Rollback keeps the established launcher and support. Before it republishes the record it proves the retained launcher is exactly what this
release's template renders, that it embeds one well-formed digest, and that the retained support hashes to it. A rollback onto missing, linked
or disagreeing support is refused (`install:launcher-missing`, `install:launcher-unconfined`, `install:launcher-identity-mismatch`,
`install:support-*`): repointing an installation at infrastructure that will refuse to start is not a rollback.

**One installation, one maintenance window.** Install, upgrade, rollback and reclamation are not safe concurrently against one installation,
and they do not take a lock — the supported precondition is an operator who runs one at a time. Before retrying an interrupted install, confirm
the previous installer and any process it started (a `pnpm install`, a `next build`) have actually stopped; a preparation marker is not proof
either way.

Reclamation is deliberately narrow. A generation is removed only when it is a real directory inside `releases/`, is not the active one, carries a
valid preparation checkpoint that describes exactly that directory, and carries **no** completion entry of any kind. A completion that is present
but unreadable, a completion that is a link, a completion beside its checkpoint, and a directory with no checkpoint are all left where they are:
they are states that need an operator, not tidying. A file you put in `releases/` yourself is never touched.

**What the support boundary claims, and what it does not.** It proves the module bytes are the ones the launcher was built to trust, and that
the module physically lives inside `runtime-support/` rather than behind a link. It does not defend against a process that can rewrite both the
launcher and the support while the installation runs, and it is no substitute for filesystem permissions on the installation directory.

## 6. Integrity verification

Every release carries `MANIFEST.sha256` (one line per file) and `RELEASE.json` (record version, exact source commit, name, version, the
Node and pnpm floors the release expects, file count and tree digest). Verify before installing and after transferring:

```bash
node ./provelopment-foundation-uno-<version>/scripts/install-release.mjs verify ./provelopment-foundation-uno-<version>
```

The command prints the verified identity and exits non-zero on any refusal. The equivalent by hand:

```bash
cd <release-dir>
sha256sum -c MANIFEST.sha256                       # Linux
Get-FileHash -Algorithm SHA256 -Path <file>        # Windows: compare each line by hand
```

**Self-consistency is not authentication.** `MANIFEST.sha256` and `RELEASE.json` prove the release is the release it describes; they
cannot prove *who* produced it, because anyone who changed a file could change the digest too. The trust anchor is the `SHA256SUMS`
entry (or the archive checksum) compared with the value you obtained from the publisher by another channel.

The installer performs the same verification and refuses a modified file (`install:file-mismatch:<path>`), a file the manifest does not
name (`install:unexpected-file:<path>`), an unsafe manifest path (`install:manifest-path-unsafe:<path>`), a malformed or missing
identity field (`install:facts-*`) or a digest that disagrees with `RELEASE.json` (`install:digest-mismatch`) **before it writes
anything**.

**Two identities, two questions.** The **payload** identity is what `verify` answers: `MANIFEST.sha256` over the distributed files, with
`RELEASE.json` naming the source commit, version, toolchain floors and tree digest. The **installed** identity is what `status` answers: the
completion record inside the active generation, reached through `installation.json`, naming that generation's own id, digest, commit and
metadata digest together with the adopter zones it was prepared with. They describe different objects — an installed generation deliberately
carries no `MANIFEST.sha256`, and after a build it contains `node_modules` and `.next`, which no payload manifest names — so asking `verify`
about an installed release can only ever answer `install:manifest-missing`.

Each generation is named `<name>-<version>-<digest-prefix>-<generationId>`, and is eligible only when it carries a completion record whose six
identity fields are internally valid and agree with the record that points at it, and when the runtime the launcher executes
(`node_modules/next/package.json`, `node_modules/next/dist/bin/next` and a non-empty `.next/BUILD_ID`) is present and physically confined to the
generation. `status` reports that installed identity and the zones; a refusal names the layer that failed instead of saying "not installed".

### Hosting platform packaging

A hosting platform bundles each server route separately, and each host resolves its build context differently. Keep all three
packaging surfaces distinct:

- **Next.js file tracing (`next.config.ts` and static literal anchors).** Every server bundle that reads declarations, authored
  Pages, owned media, locale dictionaries (`deployment/i18n/`), actions policy (`deployment/actions.config.json`) or mediated
  brand artwork (`public/brand/`) must physically carry those inputs in its emitted `.next/server/**/*.nft.json` trace.
  `UNO_DEPLOYMENT_INPUTS` declares the bounded named inputs (including `./deployment/i18n/**/*.json` and
  `./deployment/actions.config.json`) across the consuming routes including `/_not-found` and `/api/uno-ready`, and
  `node scripts/verify-u07-function-inputs.mjs` enforces complete consumer classification and zero non-delivery leaks on every
  build.
- **Optional Vercel compatibility metadata (`vercel.json` and `.vercelignore`).** `vercel.json` declares
  `includeFiles: "deployment/**"` on the Site document, its layout, the health route (`/api/uno-health`) and the readiness route
  (`/api/uno-ready`), and nothing else. `.vercelignore` applies only to Vercel CLI uploads — Git-connected imports read Git
  tracked bytes, and neither `vercel.json` nor `.vercelignore` is a Railway or generic Node control.
- **Distributable release tarball (`scripts/package-release.mjs`).** A packaged release ships the tracked product files plus
  `docs/` (including `docs/operations/hosting.md`) and deliberately excludes `deployment/uno.deploy.json`, `.docs/`, `.seaop/`,
  `tests/`, `.github/`, `.temp/` and `.working-trees/`.

On a generic Node host or Railway Website (Server mode), launch the built server with `pnpm start -H 0.0.0.0` on the injected
`PORT`. See `docs/operations/hosting.md` for the complete portable hosting, Railway Server mode and operator exit runbook.
Omit runtime inputs from a packaged bundle and every Site address answers `404` while the demonstration root still serves —
`/api/uno-health` then reports `serving:authority-unavailable`.

### Health check

`GET /api/uno-health` answers a small JSON document and is the first thing to read when an address that should be published is not:

```json
{ "status": "serving", "address": "/en-001", "locale": "en-001", "canonical": "https://www.example.org/en-001", "origin": "declared" }
```

It answers `503` with a closed `reason` code when nothing is served (`serving:authority-unavailable` means the declarations could not be
read; `serving:deploy-origin-invalid` means the stated origin was refused; `serving:publication-refused` means the authored Page is not
published for that address). It carries no content, no path, no environment value and no caller value, is never cached and is never
indexed.

### Readiness check

`GET /api/uno-ready` is the **startup readiness** answer and is deliberately a different question from the health check: readiness asks
whether this instance may serve its published content at all, while `/api/uno-health` reports whether one address is served under the
authority the caller reached. Readiness is proved from the validated declarations alone — the declarations are readable, the deployment
origin is valid, and an eligible **public** Home is planned — so it reads no request, no `Host` header, no forwarded header, no cookie and
no environment value. It answers `200` with `{"status":"ready"}`, or `503` with `{"status":"not-ready","reason":<closed code>}`, where the
code is `readiness:declarations-unavailable`, `readiness:origin-invalid` or `readiness:no-eligible-home`. The body carries no origin, host,
path, port, environment value or deployment identity, is never cached and is never indexed.

**Neither endpoint is uptime monitoring.** A platform's liveness probe, a synthetic monitor and an operator's incident dashboard all answer
different questions; a `200` from either endpoint is not a promise about latency, traffic or content.

**A platform health check may reach only `/api/uno-ready`.** A Railway-style health check (`healthcheck.railway.app`) must be pointed at
`/api/uno-ready` and must never be pointed at a business route: the readiness document is the only endpoint whose answer is about the
instance rather than about a visitor's address.

### Hosting markers and the origin

- **`UNO_CANONICAL_ORIGIN`** states the origin this deployment is actually served on. It is validated (absolute `https`, no credentials)
  and it is **fail-closed**: a statement that cannot be accepted refuses serving rather than silently keeping the reserved starter origin.
  A committed real origin is never overwritten, and no origin is ever inferred from a header, a branch or the request.
- **`UNO_HOSTED`** is a **safety marker**, recognised by the hosted safety checks and by the verification-seam refusal. It is **not** an
  origin selector: origin selection stays operator statement → committed deployment profile → platform production host → neutral
  declaration. Setting `UNO_HOSTED=1` neither selects nor changes an origin, and it does not tell the product that it is on Vercel.
- **`UNO_TRUST_FORWARDED_HEADERS=1`** may be set **only** where the ingress is documented and proven to overwrite `x-forwarded-host`,
  `x-forwarded-proto`, `x-forwarded-for` and `x-real-ip` for every header the product consumes. Anywhere else leave it unset: distrust is
  the default, and an unproven proxy must never be trusted to name the caller.

## 7. Failure recovery

- **A refused or interrupted install.** `installation.json` is not rewritten until the release has built and proved itself, so the running
  installation keeps running. Every transaction prepares a **new** physical generation; the next install reclaims a generation left behind by an
  interrupted preparation only when its checkpoint names that very directory, it carries no completion record, and it is not the active one.
  Everything else — a completed release, the active release, a directory whose checkpoint disagrees with its own name, an unreadable checkpoint —
  is left exactly where it is.
- **An install into a damaged or unrecorded installation.** It is refused rather than repaired: `installation:record-malformed`,
  `installation:record-invalid`, `installation:active-ineligible` and `installation:record-absent-but-completed` all mean *restore the record or
  choose another directory*. Preparing a generation over state nobody has proved would repoint the installation and leave your authored Pages
  behind in a generation nothing will adopt from again. A target that merely holds the remains of an interrupted first attempt is still a fresh
  target and is accepted.
- **A failed upgrade.** Re-run the install, or roll back (section 5).
- **Every Site address answers `404` while `/` answers `200`.** Ask `/api/uno-health` first. `serving:authority-unavailable` means the
  declarations were not readable (check that `deployment/` shipped and that the path holds no symlink); `serving:deploy-origin-invalid`
  means the stated origin was refused (check `UNO_CANONICAL_ORIGIN`, the hosting profile and that `base.canonical` is a valid `https`
  origin); `serving:publication-refused` means the Page is not published for that address.
- **A dependency problem.** The installer prefers the local store (`pnpm install --offline --frozen-lockfile`) and falls back to the
  registry with the same frozen lockfile; the release records which happened in `.uno-dependencies`.

## 8. Optional providers and their OFF defaults

Both optional capabilities are **OFF by default**, and neither can be switched on by authored copy.

**Public contact facts.** A Site publishes an address only when it authors `contact.email` or `contact.phone` with
`"public": true` **and** `"expose": ["publicContact"]`. `public` alone publishes nothing, a `null` value or `"public": false`
suppresses an inherited fact, and the destination is built by the Connect module (`src/connect/`), never by a renderer or by authored
copy. A Page asks for it with a declared `linkId` of `public-contact-email`; an unresolvable reference stays inert text.

**Contact delivery.** Unset, nothing is sent and the interface says so: the fields are read-only, there is no form, and no request
leaves the server. To enable it, set server-only environment variables:

| Variable | Meaning |
| --- | --- |
| `UNO_CONTACT_TRANSPORT` | exactly one of `offline` (non-transmitting demonstration), `resend` (one direct provider attempt) or `webhook` (one POST of the inquiry contract to your own receiver). Absent means no transport, and a configured adapter never selects itself |
| `UNO_CONTACT_ABUSE_PROTECTION` | `single-instance` or `platform`. Required by any adapter that can transmit, because the built-in limiter is per process. Absent means transmitting delivery is refused |
| `UNO_CONTACT_WEBHOOK_URL` | public `https` endpoint that receives one validated submission |
| `UNO_CONTACT_WEBHOOK_HOSTS` | comma-separated allowlist; the destination host must match an entry or a subdomain of one |
| `UNO_CONTACT_WEBHOOK_TOKEN` | optional bearer token sent to that endpoint |
| `UNO_CONTACT_RECIPIENT`, `UNO_CONTACT_SENDER`, `UNO_CONTACT_SENDER_DOMAINS`, `UNO_CONTACT_REPLY_TO` | the private delivery policy: the only authority for the envelope, re-confirmed by both transmitting adapters immediately before transmission |
| `UNO_CONTACT_MAX_IN_FLIGHT` | bounded integer: the ceiling on concurrent work for the two POST endpoints in **one process**. Absent means the declared default. It bounds buffered bodies and held sockets; it is not a substitute for platform rate limiting |
| `UNO_TRUST_FORWARDED_HEADERS` | `1` trusts the platform's forwarded headers so the caller identity is the real client instead of the platform's proxy. Set it only behind a platform that overwrites that header itself; absent everywhere else, because a forwarded header a client can choose is a caller identity a client can choose |

Every name above is classified in `src/core/contact/uno-private-configuration.ts` — the one machine-readable statement of what each
name *means*, which decides whether its value can ever become a client-bundle needle. A control value (a selector, a flag, a
timeout, a concurrency ceiling) is never a needle; a recipient, a sender, a whole destination, a host allowlist entry, an opaque
token or the provider key always is. `node scripts/verify-bundle-privacy.mjs --self-test` proves that classification, and the
gate refuses a reader that names an unclassified variable in either direction.

The Resend adapter and the complete private-delivery runbook (selection, protection eligibility, form enablement, the private
policy, account security, subdomain, SPF/DKIM/DMARC, key creation and storage, environment separation, the versioned webhook
contract, response classification, privacy and retention, quotas, rotation, revocation, rollback and incident response) is
`docs/operations/connect-mail.md`;
placeholder configuration is in `deployment/uno.env.example`. No key is shipped and delivery stays off until an operator sets one.

The destination is resolved before it is dialled, every resolved address is classified, and any private, loopback, link-local,
reserved, multicast, documentation or IPv4-mapped answer refuses the send. The address that was validated is the address that is
connected to. A `3xx` is refused, never followed; connect, headers, body and the whole exchange are bounded; the submission is never
logged, stored, retried or queued. "Accepted" means the endpoint answered `2xx` for that one attempt — never "delivered to an inbox".

The abuse limiter is per process: five submissions per caller per minute, bounded to 2,048 tracked callers. It does not survive a
restart and is not shared between instances; several instances each hold their own budget.

**Analytics.** Unset, no measurement happens: no beacon is rendered and the collector answers `503` rather than accepting and
discarding events. To enable it, set `UNO_ANALYTICS_FORWARD_URL` and `UNO_ANALYTICS_FORWARD_HOSTS` (same policy, same pinned
connector as contact) **and** declare `"analytics": { "enabled": true }` for the Site in `deployment/site.config.json`. Both are
required. The event is one name and one bounded Page path: no cookie, no identifier, no address, no user agent, no referrer, and Uno
stores nothing.

The demonstration route's separately approved `@vercel/analytics` integration renders only when `UNO_DEMO_ANALYTICS=1` is set; it is
off otherwise.

## 9. Licensing and attribution

`LICENSE` states the terms this distribution is offered under. `NOTICE.md` names every runtime dependency with its version and
licence, and records that this distribution contains no copied Foundation source, no donor component, no provider SDK and no
third-party copy, photograph, font file or trademark. Every image an installation serves must be owned by the operator, with one
recorded exception: the nine demonstration navigation marks shipped in `public/brand/` — `icon-home.svg`, `icon-services.svg`,
`icon-portfolio.svg`, `icon-process.svg`, `icon-about.svg`, `icon-faq.svg`, `icon-contact.svg`, `sidebar-open.svg` and
`sidebar-close.svg`. They are demo-only: declared, and referenced, only by the demonstration's demo Sites in
`deployment/site.config.json`, absent from the neutral starter and named nowhere in `src/`. `docs/provenance/web1-demo-migration.md`
records each file's source pin, blob id, byte hash, licence and attribution. One of the nine, `icon-services.svg`, is Provelopment
original artwork; the other eight derive from Tabler Icons 3.46.0 under the MIT licence (Copyright (c) 2020–2026 Paweł Kuna) and
that notice must travel with any copy of them. No other third-party artwork, icon set, photograph, font file or trademark is
included; the generated `NOTICE.md` content list has not yet been updated to name this demonstration set.

## 10. Existing Vercel deployment — operator and verification boundary

Vercel is retained as an **optional fallback compatibility profile** only. For the provider-independent generic Node host
procedure, the Railway Website (Server mode) profile, build-context/artifact inventories, build-time vs runtime variable rules
and host exit without source edits, follow [`docs/operations/hosting.md`](docs/operations/hosting.md). Nothing in this guide or
in `docs/operations/hosting.md` claims an active deployment or authorises Railway activation, staging rehearsal, cutover, Vercel
publication, credential changes or spend.

Where an optional Vercel compatibility deployment is separately authorised, use the existing Uno Git integration, repository root,
committed package/lockfile and current Node/pnpm configuration; do not import a sibling repository, a local `.next` directory or a
static export. Verify effective build and dependency versions from the actual deployment logs; do not change lockfiles or suppress
verification to fit the platform. Current production is the published main revision; technical and documentation branches are not
production publication sources. Repository-side branch/build suppression must be independently checked against actual platform
history. The Owner controls the account, visibility, access protection, domain and provider activation; the MCA may independently
inspect deployment identity and read-only HTTP evidence. No credentials in Git, client artifacts, authored content or diagnostics.
Git import uses tracked bytes; CLI exclusion (`.vercelignore`) is an additional Vercel CLI-only boundary, not proof of Git
exclusion and not a Railway control. Keep project planning/provenance and private environment material out of client outputs;
inspect traces and function inputs using the established gates.

For an authorized substantive publication, bind HTTPS observations to the actual deployment ID and source SHA, verify health and the published Site's declared full-locale Home/About/Components, aliases, canonical, robots, sitemap and negative publication routes. Root demonstration stays nonindexed; noindex is not access control. Verify authored locale, browser interaction, accessibility, performance and OFF/refusal states under the current architecture; do not use obsolete demonstration-only 404 expectations or infer actual collection/delivery from script presence. Report the exact evidence, not assumed deployment success. The historical manual handoff is preserved in the architecture's Git history links.
