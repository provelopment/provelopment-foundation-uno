# SEO, social previews and structured data

## What this is

`F3` completes Uno's publication-aware metadata: the document title, description, canonical URL, locale alternates, robots intent, the
OpenGraph and Twitter/X cards, an authored or generated social image, and a structured-data graph — all derived from the accepted Page, its
Site and the authority-scoped discovery plan, and none of it able to widen publication.

## Reconciliation with the reference

The reference's own metadata contract (`src/core/seo-metadata.ts` in the pinned Foundation template) was read, together with its
`StructuredData` and `RegionStructuredData` components and `structured-data.test.ts`. Uno's implementation was read and then exercised
through the real server. The differences below are deliberate, and each is recorded as **adopted**, **reconciled** or **refused**.

| Reference behaviour | Disposition in Uno |
| --- | --- |
| `buildOpenGraphData` composes title, description, type, url, siteName, locale, images and `alternateLocale` | **Adopted** as `buildUnoPageMetadataView`, with the same field set plus an explicit `ogLocale` spelling step. |
| Page description, else a Site-level fallback description | **Reconciled**: the fallback is per **locale** (`seo.descriptions[localeTag]`, exact match only), because Uno may publish one Site in several locales and a `de` sentence is not a fallback for `de-CH`. |
| `og:locale:alternate` from the configured locales | **Adopted**, but the list comes from the discovery plan's own alternates for *this* Page — so an alternate can never point at a sibling Site — and `x-default` is never advertised as a language. |
| Generated per-locale image at `/<locale>/opengraph-image` | **Reconciled**: one static prefix `/og/<page path>`, rendered per request from the accepted Page, because Uno's card depends on the canonical origin of the authority serving it rather than on a build-time locale. |
| `site.assets.ogImage` — one shared Site-level asset | **Refused**: Uno's images are owner-qualified (`OwnedAssetRef` inside the Page's own capsule). A Site-wide asset would be a second ownership authority for pictures, so the Page document instead **selects** one of its own `media.image` sections (`openGraphImage`). |
| Description falls back to `""` | **Refused**: an empty description is not a description. Uno omits the field rather than publishing an empty claim. |
| `Organization` from `siteConfig.business.type`, `contactPoint`, `location[]`, `sameAs`, `logo` | **Partly adopted, deliberately narrowed**: `Organization` is emitted from the Site title the header already displays, with `telephone`/`email`/`address`/`geo` only where a governed fact or place granted `structuredData`. **No** `LocalBusiness`, `openingHours`, `priceRange`, `aggregateRating`, `sameAs` or `logo`: Uno has no authorized business classification, hours, rating, social identity or logo fact, and inventing one would publish a claim no owner made. |
| Contact details from `siteConfig.contact` | **Refused**: Uno publishes contact through governed facts with per-surface grants, never from configuration, and never from the private delivery policy — which describes how a message reaches a mailbox, not who the Site is. |


## Authorization, surface by surface

Publication, display and machine-readability are three separate disclosures, and the contracts now say so:

- `UnoFactSurface` gained **`structuredData`** beside `publicContact`. A number displayed on a contact Page is not therefore published in a
  graph that crawlers harvest; the owner grants each surface explicitly. `inspectUnoSurfaceFacts` applies one rule to both, so the two can
  never drift into two notions of "public".
- `UnoPlaceSurface` gained **`structuredData`** beside `publicLocation` and `directions`, for the same reason.
- `UnoBusinessSurface` (`F6`) does the same for the business section: `panel` is the visible footer block, `structuredData` is the graph, and an
  omitted `expose` means `["panel"]`. A classification, a set of hours or a social identity that a visitor can read is therefore not yet a claim a
  crawler may quote; the machine-readable projection always has to be asked for.
- A second eligible fact or place on one channel publishes **nothing** on that channel: choosing one would be a product decision made by a
  generator.
- An unlisted Page advertises **no** social image. It is published but asked not to be indexed, and a second crawlable URL carrying its title
  would be exactly the index entry its owner withheld.
- A card exists exactly when the Page it describes exists. An unknown path, an unbound authority, an unlisted Page, and a Page whose own
  image selection is refused all answer `404`.

## The card route

`/og/<page path>` renders a 1200x630 PNG with `next/og`, from the same projection the metadata reads: the Site title, the Page title and the
locale. It fetches nothing — no remote font, image, style or provider — and it is derived per request, so two authorities serving one Page
name two cards under their own origins. When the Page selected an authored image, its locator is the card URL instead, served by the media
route that already re-authorises every occurrence against the accepted Page.

## What the graph may say about a business (`F6`)

Four projections are emitted, each from a declaration that granted `structuredData`, and each in schema.org's own spelling:

- **`@type`** is the authored classification (`Organization`, `LocalBusiness` or `OnlineBusiness`). Absent, the node is `Organization` — the same
  truth the earlier migration told by refusing every trade type, now told by the owner's own statement instead of by the product's silence.
- **`logo`** is the Site's own declared mark resolved to an absolute address under that Site's root. Branding is its own publication: the mark is
  already painted on every Page of that Site, so restating it as the publisher's logo claims nothing new. A declaration whose file is absent states
  nothing at all, because a logo URL that 404s is a broken claim rather than a missing picture.
- **`sameAs`** is the authored social identities, in the authored order, duplicate-free and absolute.
- **`openingHoursSpecification`** and **`specialOpeningHoursSpecification`** are the authored weekly hours and exceptional days. Weekday names come
  from a fixed lookup in the contract's own `0 = Monday` order, never from a runtime locale, because the graph is read outside the language of any
  one Page and must not rename a day because a CLDR version differs. A closure is stated the way the vocabulary states one — a zero-length range
  on that date — rather than as a boolean it does not have. No time zone is attached to a time, because the vocabulary has nowhere truthful to put
  one; the hours are the business's local hours, which is what opening hours mean.

The Site's **document icon** comes from the same declaration (`branding.icon`), is accepted only when the confined reader proves the file exists
and its name carries a media type this product serves, and is stated with that type. A Site that declares none — or one whose file is missing —
keeps the installation's own file-convention icon, which is a true statement about this build rather than a link to nothing.

## Serialization

The graph is emitted inside `<script type="application/ld+json">`, so the serializer escapes every `<`, `>` and `&` to its `\u` form after
`JSON.stringify`, along with U+2028 and U+2029. The result is still valid JSON — a consumer that parses it gets the authored text back — while
the HTML parser can never see a `</` inside the payload. Control characters are refused at the boundary rather than escaped, and the document
contract refuses markup in authored metadata outright: a description carrying `</script>` does not publish at all.

## Localized inputs

Only what accurate metadata needs was added: an optional `seo` block per Site in `deployment/site.config.json` (a title and per-locale
descriptions). Dictionaries, language switching and the wider presentation shell remain subsequent migrations; nothing here translates
anything.

## Verification

`pnpm test:seo` — **75 checks** over a real production build and real HTTP: the title, description, description precedence, canonical URL,
alternate and `x-default` links, robots intent, every OpenGraph and Twitter field, the generated card fetched and parsed from its own PNG
header (1200x630), an authored image selected by the Page with its real intrinsic dimensions and byte identity, the graph parsed as a
crawler parses it (`WebSite`, `WebPage`, publisher by reference, granted telephone/email, the place's international address for the served
locale, authored coordinates, a publisher that stays the generic `Organization` when no classification was authored, and no business key an
unauthorized graph may not carry), discovery consistency (sitemap lists the canonical Page and no card, robots advertises the sitemap and no
card), refusals (an unpublished path, the bare prefix, an authority that serves no Page), an unlisted Page with no card, locale isolation
(a `de-CH` description never reaching `en-001`), hostile authored values (markup refused at the boundary; quotes and ampersands escaped and
intact in both the attribute and the graph), and byte-for-byte restoration of every fixture.

The **authorized** graph — classification, logo, hours, closure and social identities — is proved by `pnpm test:presentation`, which authors a
business section that grants `structuredData`, reads the served graph, then re-authors the same section without the grant and proves the graph
carries none of it.

## Known deficiencies

- The graph states no `priceRange`, `aggregateRating`, `review` or `areaServed`: each needs an authorized fact Uno has no contract for, and inventing
  one would publish a claim nobody made.
- No time zone accompanies an opening-hours specification; the vocabulary has no property for it, so the times are the business's local times and
  the declaration's zone is what the visible panel states.
- Media-control copy ("Previous image", "Image 1 of 2") remains English-only, as recorded in `connect-media.md`.
- The generated card uses the platform's default font. A branded typeface is an owned asset with its own licensing question, and this
  migration does not add one.
