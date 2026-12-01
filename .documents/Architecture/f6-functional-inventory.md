# Foundation Uno — `F6` functional inventory

**Status:** working inventory for migration `F6` · **Reference pin:** `fa599973a88ff77f6a8e012f3266c3c139b52c17`
**Purpose:** say, for every applicable Foundation and Uno-specific functional contract, what the reference shows, what Uno implements, what
evidence exists, and what remains. It is not an acceptance record and not a claim of parity by measurement.

## 1. How to read this

Each row is one **functional contract** — a capability a Site can be authored to use — not a file and not a stage. A stage can be green while a
contract is inert, and a file can exist while nothing serves it; both happened in this project and both are recorded here.

Dispositions are the four the Owner direction allows:

| Disposition | Meaning |
| --- | --- |
| **Equivalent** | The reference behaviour is present and proved, with the same meaning. |
| **Adaptation** | Uno deliberately does something different, and the difference is recorded with its reason. |
| **Gap — closed here** | The contract was missing or inert, and this migration implements it. |
| **Gap — remaining** | The contract is missing and is *not* claimed. |
| **Out of scope** | The reference behaviour belongs to multi-Entity Hub/Spoke or to an unapproved provider, and Uno refuses it. |

**What "proved" means in the evidence column.** A `gate` count is a run of a real production build over real HTTP (and, where stated, Chromium)
that failed-zero at the head recorded in the execution report. A `unit`/`architecture` count is a test suite. A contract with only a schema and no
served reading is written as *schema only*, because that is what it is.

## 2. Reference evidence actually available

| Item | Value | How it was established |
| --- | --- | --- |
| Approved comparison pin | `fa599973a88ff77f6a8e012f3266c3c139b52c17` | `source-inventory.md` §1 (GitHub API, 2026-11-15; commit *"R9 post-audit corrections"*) |
| Blob identities read at that pin | 9 tracked files recorded by git blob | `source-inventory.md` §1.2 |
| Family and module vocabulary | 17 families, 22 capability IDs | `source-inventory.md` §13 (families) and §"22 A1 capability contracts" |
| Donor field-level evidence | per-family field lists with donor blob ids | `u04-family-parity.md` |
| Connect source | Owner-owned, granted under Uno's Apache-2.0 | `src/connect/PROVENANCE.md`, roadmap §3 (2026-11-28) |
| Brand mark | Uno-authored derivative of the Owner's own emblem | `.documents/Brand/uno-mark-provenance.md` |

**Not available, and not invented.** No *executed* reference test evidence exists in this workspace: the pinned template was never built or run here
(`source-inventory.md` §3.2, §12). Two upstream draft PRs (#273, #274) reshape the publication layer and retire the country-code generator, so
reference *behaviour* is read at the pin, never assumed current. There is no Foundation `NOTICE` file at the pin, and no reference UI string
catalogue was copied: Uno authors its own dictionaries (`deployment/i18n/*.json`). Where a claim below needs behaviour the pin does not show, the
row says so instead of inferring.

## 3. The inventory

### 3.1 Installation, identity and publication

| # | Contract | Reference evidence | Uno implementation | Positive / refusal evidence | Disposition |
| --- | --- | --- | --- | --- | --- |
| 1 | **Exactly one Entity per installation** | `src/core/efs/identity.ts`; `deployment/efs/manifest.json` (two Entities at the pin — what Uno removes) | `src/core/efs/identity.ts` (copied, blob-verified), `src/core/efs/manifest-graph.ts`, `deployment/efs/manifest.json` | `efs-identity`, `efs-manifest-graph` unit suites; `verify-u01-http` 109 | **Adaptation** — one Entity is the only admissible topology; zero and two are refused by name |
| 2 | **Independently publishable Facets and Sites** | `src/config/efs/{manifest,owner}.ts`; per-Site pages and locales at the pin | `src/core/efs/uno-config.ts`, `src/application/plan-uno-published-page.ts`, `buildUnoSiteRouteIndex` | `verify-u03-multisite-http` 183 (three Sites in one process: independent canonicals, locales, prefixes, branding, refusals) | **Equivalent** for concurrent Sites; **out of scope** for Spoke-owned publication |
| 3 | **Qualified hostname and path-prefix publication** | `src/core/efs/publication.ts` (`matchBindingHost`, `normalizePrefix`, `bindingIssues`), Spoke-parameterised | `src/core/efs/uno-canonical-base.ts`, `src/config/uno-deploy-origin.ts`, `resolveUnoCommittedBase` | `verify-u01-http` 109 (host/prefix resolution; nested and sibling prefix refusal); `efs-uno-canonical-base` unit | **Adaptation** — the binding match is kept; the Spoke parameter and `presentationSiteCode` are gone |
| 4 | **Page and representation identity** | `src/core/{page-content,page-route-path,site-identity}.ts`; `canonicalLocaleTag` **vs** `localePathKey` | `src/core/page-document.ts`, `src/core/efs/uno-route-address.ts`, `src/core/efs/uno-locales.ts` | `page-document`, `page-route-path`, `efs-uno-route-address`, `uno-locales` unit suites; `verify-u03-http` 135 | **Equivalent**, including the deliberate two-function locale split |
| 5 | **Authored JSON and Markdown, with source precedence** | `src/adapters/content/{json-page,frontmatter,page-sources}.ts` | `src/adapters/efs/uno-confined-source-reader.ts`, `src/application/resolve-declared-page-source.ts` | `resolve-declared-page-source`, `efs-source-resolution-pipeline`, `efs-confined-source-reader` unit; `verify-u03-http` 135 | **Equivalent** — JSON before Markdown per representation, and a fallback never rescues a refused preferred source |
| 6 | **Publication lifecycle: public, unlisted, refused** | `src/core/efs/publication.ts`; donor `visibility` on the Page document | `plan-uno-published-page` (`public` / `unlisted` / `indexable`), `src/proxy.ts` responder | `verify-u03-published-http` 1402 (real 404s, an unlisted Page with no alternate, a byte-stable refusal) | **Equivalent** |

### 3.2 Locale authority and governed facts

| # | Contract | Reference evidence | Uno implementation | Positive / refusal evidence | Disposition |
| --- | --- | --- | --- | --- | --- |
| 7 | **Full-locale authority and language preference** | `src/core/efs/locales.ts`: `localeTagIssue`, `canonicalLocaleTag`, `localePathKey`, `parseAcceptLanguage`, `cookieLocalePreference`, `selectEntryLocale`, `advertisedHreflang` | `src/core/efs/uno-locales.ts`, `src/core/i18n/{uno-language-preference,uno-preference-intent}.ts`, `src/config/uno-language-entry.ts`, `src/application/plan-uno-{site-entry,language-choice}.ts` | `verify-f4-locale` 68 (saved → header → declared default, explicit URLs never redirected, a Page published once refuses the other locale); `uno-language-lifecycle`, `uno-locales` unit; three `POST`-only preference addresses proved in `verify-f5-presentation` | **Adaptation** — a full locale (`en-001`) is required and a bare language is refused; preference is *state*, so it is submitted by `POST` and never crawled |
| 8 | **Additive governed property inheritance** | `src/core/efs/properties.ts` `PROPERTY_LEVELS`; donor typed-string facts; the donor's `declared`/`inherited`/`suppressed` maps | **Two contracts, deliberately distinct.** *Governed public facts* (`src/core/efs/property-facts.ts`) are **additive collections** of telephone and email facts: a deeper level **adds** its own facts to its ancestors', each has its own fact id, its own `declared`/`inherited` status, and the **complete qualified branch** as provenance (`path`, plus `owner`); an inherited fact is removed only by an **explicit suppression naming its fact id** (`suppress`), which reports both sides of the suppression. *Legacy authored properties* (`src/core/efs/properties.ts`, `brand.name`/`contact.name`) remain a nearest-wins scalar cascade kept for authoring compatibility | `efs-property-facts` (collections, provenance paths, suppression by id, suppression of a grandparent's fact, a near-miss id refusing); `efs-properties` (the legacy cascade); `uno-governed-public-contact`, `uno-connect-contact`; `verify-u03-published-http` 1406 (two eligible facts on one channel publish nothing) | **Equivalent** to the donor's additive model for the governed facts, with provenance recorded per fact; the scalar cascade is a **compat surface**, not the public-fact contract |
| 9 | **Provenance, suppression and explicit exposure** | donor typed facts plus publication ownership | `inspectUnoSurfaceFacts` (`publicContact`, `structuredData`), `UnoFactExposure` (`internal`/`public`), `UNO_PROPERTY_EXPOSURES`, `UnoPlaceSurface` (`publicLocation`, `directions`, `structuredData`), `UnoBusinessSurface` (`panel`, `structuredData`) | `efs-property-facts`, `uno-governed-public-contact`; `verify-f3-seo` 75 (a `publicContact` number is not a graph number); `verify-f5-presentation` 272 (a panel-only business section publishes no claim) | **Equivalent**, with each surface a closed vocabulary and `public` necessary but never sufficient |
| 10 | **Qualified public and internal fact handling** | donor `public` flag on authored facts | `property-facts.ts` (`one` / `none` / `ambiguous` / `not-public` over the *resolved collection*), `uno-public-locations.ts`, `uno-seo-facts.ts` | `efs-property-facts`; `verify-f5-presentation` 272 (a private place contributes nothing at all — not a blank block); `verify-u03-published-http` 1406 (no private value in any served byte) | **Equivalent** — a fact's reach is decided per fact against one surface, so two eligible facts make the channel publish nothing rather than "the first one" |


### 3.3 The presentation shell, branding, business information and SEO

| # | Contract | Reference evidence | Uno implementation | Positive / refusal evidence | Disposition |
| --- | --- | --- | --- | --- | --- |
| 11 | **Shell: navigation, layout, theme** | donor `src/core/ui/**` (presentation contract, layout, shell, vocabulary) | `src/core/efs/uno-presentation-shell.ts`, `uno-presentation.ts`, `plan-uno-site-navigation.ts`, `uno-site-shell.tsx` | `verify-f5-presentation` 268 (bar and sidebar, four widths, both schemes, keyboard, reduced motion, overflow); `uno-site-navigation` unit | **Adaptation** — a sidebar is a real region beside the content, not a tall list in the header; width and navigation mode are separate declarations |
| 12 | **Branding artwork: header, footer, icon** | donor `assets/brand/{logo,favicon}.svg` (one header-style mark) | `src/adapters/brand/uno-brand-asset.ts`, `src/config/uno-shell-facts.ts`, `uno-site-shell.tsx`, `metadata.icons` | `verify-f5-presentation` 268 (header mark, footer mark painted and decorative, icon advertised with its media type, wordmark fallback, browser paint check); `uno-business-projection` unit (zone and media-type refusals) | **Gap — closed here.** All three slots were validated and inert; the footer mark and the document icon are now composed, with the owner's zone enforced as the ownership qualification |
| 13 | **Footer sets and governed contact facts** | donor footer legal/contact sets | `plan-uno-site-navigation.ts` (`footerSetOf`), `uno-shell-facts.ts` (`publicContact` only) | `verify-f5-presentation` 268 (footer navigation, contact panel, width control; a footer whose every item is ineligible disappears) | **Equivalent** |
| 14 | **Business information: classification, hours, exceptions, social** | donor `src/core/{business,business-hours,region-hours}.ts` (reference behaviour, not read as a contract here) | `readUnoBusiness`, `BusinessPanel` in `uno-site-shell.tsx` | `verify-f5-presentation` 268 (German labels, the closure word, no invented field); `uno-business-projection` unit (hours require their zone; duplicate days, closed-and-open, unknown fields refused) | **Equivalent** for the panel; **gap — closed here** for the machine-readable grant (`expose`) |
| 15 | **Public locations and directions** | donor `src/core/{location-selection,maps}.ts`, `src/application/direction-link.ts` | `src/core/geo/{uno-place,uno-place-resolution}.ts`, `src/config/uno-public-locations.ts`, `src/adapters/maps/*` | `verify-f5-presentation` 268 (the granted place with its provider destination; a place the served locale cannot resolve is withheld together with its directions; exactly one address remains); `verify-u03-published-http` 1402 (a private place is absent from every byte) | **Equivalent**, **gap — closed here** for the withheld-localized-place case, which no served fixture exercised |
| 16 | **Structured data about the publisher** | donor `seo-metadata.ts`; schema.org vocabulary | `src/core/seo/uno-structured-data.ts`, `src/config/uno-seo-facts.ts` | `verify-f3-seo` 75 (`WebSite`, `WebPage`, publisher by reference, granted telephone/email, place address and coordinates, no unauthorized key); `verify-f5-presentation` 268 (authorized `@type`, absolute `logo`, `sameAs`, opening hours, closure; nothing published without the grant); `uno-business-projection` 15 unit | **Gap — closed here.** Classification, hours, exceptional hours, social identities and the Site's own logo were accepted by the contract and published nowhere |
| 17 | **Document metadata: title, description, canonical, alternates, robots, cards** | donor `seo-metadata.ts` | `src/core/seo/{uno-metadata,uno-site-seo,uno-open-graph-image}.ts`, `/og/[...segments]` | `verify-f3-seo` 75 (every field, the generated card read from its own PNG header, an authored image with real dimensions, an unlisted Page with no card) | **Equivalent** |

### 3.4 Modules, families, actions and media

| # | Contract | Reference evidence | Uno implementation | Positive / refusal evidence | Disposition |
| --- | --- | --- | --- | --- | --- |
| 18 | **22 capability modules, generic execution** | donor module vocabulary (§"22 A1 capability contracts") | `src/core/modules/**`, `src/core/page-document.ts`, `src/components/uno-module-host.tsx` | `capability-registry`, `uno-module-*`, `u04-verification-modules` unit; `verify-u04-module-extension` 26 (a synthetic module registers, validates, renders, disables and is removed without editing another module); `verify-uno-module-boundaries` with its self-test | **Equivalent** — 22 identity-preserving modules, independently registered, closed per-module props |
| 19 | **17 Foundation Page families** | `u04-family-parity.md` per-family donor field lists | `src/application/compose-uno-foundation-families.ts`, `src/core/page-document.ts` | `u04-family-closure` 18 (the unchanged oracle returns 17/17 families and 59/59 proxy); `verify-u04-json-slice` 478; `verify-u04-22-module-consent` 997 | **Equivalent with recorded donor-field adaptations** — the proxy counts measure the family surface, not total functionality, which is why the rest of this table exists |
| 20 | **Safe actions: mailto, tel, https, application links, booking** | donor `safe-url.ts`, `page-route-path.ts`, `booking-action` | `src/core/{safe-author-url,actions/uno-external-destination,links/uno-application-link}.ts`, `src/adapters/booking/*` | `verify-f1-action-links` 52; `uno-actions`, `uno-action-resolvers`, `uno-application-links`, `safe-author-url` unit | **Equivalent** — every destination is resolved from an authored key, never assembled from a request |
| 21 | **Owned media, gallery, carousel, video providers** | donor `page-document` media schemas and image pipeline | `src/core/assets/uno-owned-media.ts`, `/uno-media/[...segments]`, `media-*` modules, `src/core/video/uno-video-embeds.ts` | `verify-f2-media` 65 (byte identity, an undeclared occurrence refused, caption language, native playback, provider allowlist); `uno-owned-media`, `uno-video-embeds` unit | **Equivalent** — owned bytes only, no remote loader and no provider SDK |

### 3.5 Contact, Connect, analytics and the installation lifecycle

| # | Contract | Reference evidence | Uno implementation | Positive / refusal evidence | Disposition |
| --- | --- | --- | --- | --- | --- |
| 22 | **Public contact projection (literal `mailto:`/`tel:`)** | donor `src/adapters/connect/public-contact.ts`, `contact-enquiry-renderer.ts` | `src/connect/public-contact.ts`, `src/application/project-uno-public-contact.ts`, `uno-contact-address.ts` | `uno-governed-public-contact`, `uno-connect-contact` unit; `verify-u03-published-http` 1402 (one authorized destination per channel); `verify-f5-presentation` 268 (footer shows only `publicContact` facts) | **Equivalent** — an absent, private, suppressed or ambiguous fact is inert text, never a guessed address |
| 23 | **SIMPLE enquiry: server-side re-establishment, one transport attempt, honest outcomes** | donor Connect SIMPLE submission path (Owner-owned, granted Apache-2.0) | `src/application/submit-uno-contact-enquiry.ts`, `src/core/contact/**`, `src/app/api/contact/route.ts`, `src/adapters/mail/*` | `verify-u05-request-integrity` 38, `verify-u05-enabled-states` 72 (OFF, unavailable, invalid, offline-accepted, provider-accepted, refusal, ambiguous), `uno-contact-*` unit suites (authorization equivalence, abuse limits, streamed body, idempotency); `verify-u03-published-http` 1402 (the form is inert when delivery is OFF) | **Equivalent** — one attempt, no queue, no retry, no visitor-controlled recipient or sender |
| 24 | **Optional Resend adapter and operator setup** | provider documentation linked from the Owner direction; **no reference code** at the pin | `src/adapters/mail/uno-resend-mail-transport.ts`, `src/adapters/net/uno-pinned-https-transport.ts`, `src/adapters/mail/uno-contact-delivery-environment.ts` | `verify-r1-provider-contracts` 113; `uno-resend-transport`, `u05-transport-security` unit (pinned TLS, no redirects, bounded response, injected faults) | **Adaptation** — server-only, OFF by default, no live key and no transmission; the reference has no adapter to compare against |
| 25 | **Optional enquiry webhook** | donor `src/adapters/contact-inquiry/webhook.ts` | `src/adapters/contact/uno-contact-webhook.ts`, `src/adapters/mail/uno-webhook-mail-transport.ts` | `verify-r1-provider-contracts` 113; `u05-contact-delivery`, `u05-action-assurance` unit | **Equivalent**, bounded to one allowlisted HTTPS destination with delivery OFF by default |
| 26 | **Opt-in analytics** | donor `src/adapters/analytics/**` (`@vercel/analytics` — a platform SDK Uno does not adopt) | `src/core/analytics/uno-analytics.ts`, `src/adapters/analytics/uno-analytics-forward.ts`, `src/app/api/analytics/route.ts` | `verify-u05-enabled-states` 72 (no beacon, request, cookie or identifier unless an operator enables it); `UnoAnalyticsBeacon` absent from every committed Page | **Adaptation** — provider-neutral one-way forward, no identifier, no cookie, OFF by default; the donor's SDK is refused rather than vendored |
| 27 | **Connect ownership and licensing** | `modules/connect/LICENSE-CONNECT.md` at the pin (a separate instrument) | `src/connect/PROVENANCE.md`, root `LICENSE` | `tests/deployment/uno-brand-copy.test.mjs` and `verify-bootstrap` licence assertions; no `LICENSE-CONNECT.md` remains in the tree | **Adaptation** — the Owner's 2026-11-28 direction grants Connect under Uno's Apache-2.0; attribution is retained and no third-party IP is relicensed |
| 28 | **Installation, upgrade, rollback and distribution** | donor `src/core/foundation-installation/**`, `scripts/{release,installation}/**` | `scripts/package-release.mjs`, `scripts/verify-u06-distribution.mjs`, `start.mjs` launcher | `verify-u06-distribution` 216 (two clean rooms, upgrade with adopter preservation, tamper refusal, rollback, interruption recovery, reproducible packaging) | **Equivalent** for a single-Entity installation; the donor's release policy files are not adopted |

## 4. What the measurements do **not** mean

Three numbers are routinely quoted and none of them is a completeness measure:

- **17/17 families** is the closure oracle's count over the *family surface* (`u04-family-closure`). A family can be credited while a *shell* or
  *SEO* contract it depends on is inert — which is exactly what rows 12, 14, 15 and 16 were before this migration.
- **59/59 proxy** counts donor field-level expectations on that same surface, by construction not a functional audit.
- **22 module identities** is a registry fact: the IDs exist, are independently registered, and refuse closed props. It says nothing about whether a
  Site can *author* a footer mark or publish its own opening hours.

The only completeness claim this project makes is the table above, one contract at a time, each with a served or unit-level reading.

## 5. Gaps this migration closed (`F6.2`)

| Gap | What was wrong | Where it is now | Evidence |
| --- | --- | --- | --- |
| Operational footer branding | `branding.footer` validated, never composed; a Site could declare it and see nothing | `UnoSiteFooter` renders the declared mark (decorative) or the wordmark when the file is absent, and nothing when the slot is undeclared | `verify-f5-presentation` 268; `uno-business-projection` unit |
| Site-specific document icon | `branding.icon` validated, never used; every Site advertised the installation icon | `metadata.icons` from the Site's own resolved icon, with its media type; absence keeps the installation icon | `verify-f5-presentation` 268 (positive, absent-file and browser cases) |
| Qualified asset ownership | the `zone` token was accepted and ignored, so a declaration could claim another owner's zone and still be served; and an unknown extension was served with a guessed type | zone must be `brand`; a single flat file name; closed media-type allowlist with the type stated in the document | `uno-business-projection` unit (zone, nesting, extension, empty file) |
| Withheld localized place and directions | a place the served locale could not resolve was skipped in code but never exercised, and the rule was undocumented | absent from the panel **and** from the graph, without a local-form substitute and without its directions link | `verify-f5-presentation` 268 (`de-CH` override asking for the international form it never supplied) |
| Structured data from business and branding | classification, hours, exceptional hours, social identities and the Site's logo were accepted and published nowhere | `@type`, `logo`, `sameAs`, `openingHoursSpecification`, `specialOpeningHoursSpecification`, each behind an authored `structuredData` grant | `verify-f5-presentation` 268 and `verify-f3-seo` 75 (authorized and unauthorized halves) |
| Business publication grant | none: a business section was visible copy with no statement about machine readability | `UnoBusinessSurface` (`panel`, `structuredData`), defaulting to `panel` | `uno-business-projection` unit; `verify-f5-presentation` 268 |
| Action surfaces could not resolve a safe `mailto:` or an application link (`F6.4`) | the `actions` family composed only a same-document fragment, although the `content.actions` capability it targets has always accepted a classified `mailto:`/`https:` destination and an inert application reference | an action entry now names exactly one of: a generated `#family-…` fragment, a static `mailto:`/`https:` destination forwarded verbatim to the unchanged classifier, or a declared application reference; `route`, `variant`, two destinations and an undeclared reference still refuse | `uno-foundation-families.test.ts` (composed + refusal, 224); `verify-u04-22-module-consent` 998 (`FAMILY_ACTIONS_DESTINATIONS`, `FAMILY_ACTIONS_REFUSALS`); `u04-family-parity.md` row superseded |

## 6. Gaps that remain, stated rather than smoothed over

| Remaining | Why it is not closed here |
| --- | --- |
| No reference *executed* evidence | The pinned template was never installed, built or run in this workspace (`source-inventory.md` §3.2); every reference row above is a source reading, and the dispositions say so. |
| `priceRange`, `aggregateRating`, `review`, `areaServed` | No authoring contract exists, and inventing one would publish a claim no owner made. |
| Time zone on opening hours | schema.org has no property for it; the panel states the zone, the graph states local times. |
| Media-control copy is English-only | Recorded in `connect-media.md`; localizing it needs dictionary keys the reference does not supply. |
| `Intl`-less runtimes | Business hours fall back to the authored `HH:MM`; the visible behaviour is still truthful, the localized formatting is absent. |
| Upgraded installations with older dictionaries | A dictionary that predates the footer/business vocabulary shows reference words; the product does not translate for the operator. |
| Multi-Entity Hub/Spoke | Refused by design (`src/core/efs/identity.ts`, `verify-u01-http`); out of scope, not a gap. |

## 8. Verification log at the published head

Every number below is a run of the repository's own gate at this candidate, not a recollection. The sequence is the one the two hosted workflows
declare, executed locally in the same order and fail-fast.

| Gate | Count | What it is |
| --- | --- | --- |
| `pnpm test:bootstrap` | 19 + bootstrap assertions | repository truthfulness, licence, forbidden files |
| `pnpm test:architecture` | 47 | inward dependencies, confined readers, one Entity |
| `pnpm test:boundaries` | 166 files / 469 edges / 0 violations | resolved import edges, cycles, server/client boundary |
| `pnpm test:extension` | 26 | a synthetic module registers, validates, renders, disables and is removed |
| `pnpm lint` · `pnpm typecheck` | clean | ESLint and `tsc --noEmit` |
| `pnpm test` | 1853 in 70 files | unit suites |
| `pnpm build` · `verify-u03-trace` | clean · committed | production build, emitted file traces |
| `verify-u07-function-inputs` | 6 (+ self-test) | each consuming bundle carries what it reads |
| `verify-u05-request-integrity` | 38 | SIMPLE submission policy |
| `verify-u05-enabled-states` | 72 | OFF, unavailable, invalid, offline, provider-accepted, refused, ambiguous |
| `verify-r1-provider-contracts` | 113 | Resend and webhook adapter contracts, no live key |
| `verify-f1-action-links` | 52 | authored destinations and their refusals |
| `verify-f2-media` | 65 | owned media, captions, playback, provider allowlist |
| `verify-f3-seo` | 75 | metadata, cards, graph, discovery, the unauthorized-graph guard |
| `verify-f4-locale` | 68 | locale authority, preference precedence, per-locale isolation |
| `verify-f5-presentation` | 268 | shell, preferences, branding, business, graph grant, withheld place, Chromium |
| `r2-operator-docs` | 4 | the shipped operator guide matches the implementation |
| U05 wiring · lifecycle · diagnostics | suite | contact capability wiring and outcomes |
| `verify-u01-http` | 109 | the baseline proof over real HTTP |
| `verify-u03-http` | 135 | routing, locales, discovery, refusals |
| `u03-fixture-transaction` | suite | the reversible fixture's own guards |
| `verify-u03-published-http` | 1406 | published Pages, both fixture phases, byte-exact restoration |
| `u03-multisite-contract` | suite | three-Site fixture contract |
| `verify-u03-multisite-http` | 183 | three Sites in one process, cross-Site isolation |
| `u04-json-slice` (contract + HTTP) | 478 | the JSON Page slice end to end |
| `u04-22-module-consent` (contract + HTTP) | 998 | 22 modules, consent, families, action destinations |
| `u04-family-closure` | 18 | the unchanged closure oracle: 17/17 families, 59/59 proxy |
| `verify-vercel-readiness` (contract + script) | suite | the deployment shape the platform is given |
| `pnpm test:distribution` | 216 | two clean rooms, upgrade, rollback, recovery |

**Hosted and production, at `e9e0cf3`.** `Verify U01 baseline` (run `46574189623`): `ubuntu-24.04` **success**, `windows-2025` **success**.
`Uno Bootstrap Verify` (run `46574189622`): **success** on both hosts. The commit status for that SHA carries one Vercel status, `success`, for
deployment `GJiSpgXFj2nsgS6KtkqRwaEu3PvU` — and unlike the previous increment this one changes served bytes, so that deployment is a real
publication of the contracts above.

Live probe of `https://uno.provelopment.com` after the deployment:

| Probe | Result |
| --- | --- |
| `/en-001/about` | 200, `lang=en-001`, 23 598 bytes |
| its `<link rel="icon">` | `href="/brand/uno-logo.svg" type="image/svg+xml"` — the Site's own icon, not the installation's |
| its footer | no image: the committed Site declares no footer slot, so nothing is fabricated for it |
| its graph | `"logo":"https://uno.provelopment.com/brand/uno-logo.svg"`, and **no** `LocalBusiness`, `openingHoursSpecification`, `specialOpeningHoursSpecification` or `sameAs` — the committed Site authorized no business section |
| `/brand/uno-logo.svg` | 200, `image/svg+xml`, 8 247 bytes |
| `/api/uno-health` | 200 `serving`, canonical `…/en-001` |
| `/en-001`, `/en-001/components` | 200, `lang=en-001` |
| `/de-de`, `/en-001/no-such-page` | 404, `lang=en`, 808 bytes each |
| `POST /api/contact` | 403 `{"status":"unauthorized","reason":"contact:page-mismatch"}` — nothing sent, nothing stored |
| `POST /api/analytics` | 503, empty body — no collector configured |

## 10. Corrections and additions made in `F6.7`–`F6.11`

**A corrected description, not a changed implementation.** Earlier revisions of this inventory described the governed-property contract as
"scalar nearest-ancestor semantics". That was wrong, and the error was in the description: Uno's governed public facts are **additive
collections**. A deeper level adds its own telephone and email facts to its ancestors'; every fact keeps its own id, its own
`declared`/`inherited` status and the complete qualified branch that owns it (`path`, `owner`); and an inherited fact is removed only by an
explicit `suppress` naming that fact's id, which reports both sides. The nearest-wins **scalar** cascade that also exists
(`src/core/efs/properties.ts`, `brand.name`/`contact.name`) is a separate *authoring-compatibility* surface, and it is not the public-fact
contract. Rows 8–10 above now say this, and nothing in the implementation was replaced.

**Contracts completed in this increment.**

| Contract | What changed | Evidence |
| --- | --- | --- |
| `actions` family destinations (`F6.7`) | The four mutually exclusive destination forms the donor authors are all composed: a same-document fragment, a classified static `mailto:`/`https:` `href`, a site-local `route` kept as an intent and proved by the publication authority, and a declared application reference | `uno-foundation-families` 228; `verify-u04-json-slice` 481 (a proved route served as the target Page's canonical address); `verify-u04-22-module-consent` 998 |
| `actions` family presentation (`F6.7`) | Per-action closed `variant`; section `heading`, `lede` (Markdown-capable), `align` and `surface`, composed through the same helper every other family uses so the document outline stays the document's | `uno-page-sections` 65 (rendered markup, attributes, inert unproved route, accessibility); `verify-f5-presentation` 272 |
| Localization completeness (`F6.8`) | The last hardcoded interface string left the shell: a contact fact with no authored label is now labelled by the Page's own dictionary (`contact.labelPhone`). A default-locale substitution is allowed **only inside one language**; across languages the Page is refused instead of publishing English chrome | `verify-f4-locale` 78; `uno-i18n-migration` 7 |
| Dictionary migration path (`F6.8`) | `scripts/uno-i18n-migration.mjs` audits every authored dictionary and override against the runtime catalogue and names, per file, the exact keys an older file lacks — without inventing a word. A Site override is a partial layer and is judged as one | `verify-f4-locale` 78 (`F4_MIGRATION`); `uno-i18n-migration` 7 |
| Branding confinement (`F6.9`) | The reader now proves the filesystem rather than the spelling: `lstat` (a symlink is refused, never followed), `realpath` containment inside the zone, a regular non-empty file, a byte ceiling, a signature match against the declared type, and no `<script>` in an SVG | `uno-brand-asset` 11 (link, linked directory, directory, missing file, missing zone, forged bytes, scripted SVG, sharing); `verify-f5-presentation` 272 (forged file refused over HTTP, never referenced, and the direct static response distinguished from the reference) |
| Receiver contract (`F6.10`) | The versioned wire document is now asserted key by key, including the provenance, the field order, the envelope, the credential's presence and absence, the absence of the legacy top-level shape, and one attempt in every outcome | `u05-contact-delivery` 30; `verify-u05-enabled-states` 83 |
| Dependency security (`F6.12`) | `GHSA-ghv9-86vm-4v8m` (cross-spawn, command injection on Windows, critical) resolved by pinning the published fix `7.1.2` in the workspace overrides — a repair, not a waiver: no advisory suppressed, no runtime package touched | unfiltered full-graph, isolated-directory and strict production audits all report zero findings; `verify-u04-security-exception` accepts |
| Branding delivery (`F6.13`) | `/brand/<file>` no longer reaches the static pipeline: `src/proxy.ts` rewrites it to the one route that applies the reader's proof — regular bounded non-link file inside the zone, signature match, and an SVG with no script, handler, nested document, external reference or entity — answering `404` with no body, and serving proved bytes under a no-script policy with `sandbox`, `nosniff` and an inline disposition | `uno-brand-asset` 13; `verify-f5-presentation` 274 |
| Media localization (`F6.13`) | The carousel's role description became a catalogue key, and its position is now formatted on the server by the product's single rule, which replaces **every** occurrence of a repeated placeholder rather than the first | `uno-interaction-island` 7; `uno-dictionary` (formatter); `verify-f4-locale` 79 |
| Wire compatibility (`F6.14`) | An operator may name `foundation-v1`, which sends the approved fields at the top level and carries provenance, attempt and canonical address as headers; `uno-v1` stays the default, and an unspoken format refuses the configuration rather than falling back | `u05-contact-delivery` 30 |
| Analytics lifecycle (`F6.14`) | The collector runs the contact endpoint's chain — media type, proven origin, burst, in-flight ceiling, one streamed bounded read — and then a **publication and opt-in** check, so an unpublished or non-opted-in Path is refused; the collector declares its own bounds through the one limiter implementation | `verify-u05-enabled-states` 83 |
| Foundation wire semantics (`A1.1`) | `foundation-v1` carries the body-level `id`/`locale`/`submittedAt`/`origin` the receiver files by, derived only from proved facts (one attempt id, the served representation, the server's own instant, the canonical origin); `uno-v1` is unchanged byte for byte | `u05-contact-delivery` 32 |
| Branding delivery (`A1.1`) | One read, one proof, one delivery: the bytes validated are the bytes served, the zone itself is refused when it is a link, and the whole document is scanned rather than a window | `uno-brand-asset` 15 |
| Whole-tree architecture (`A1.2`) | Every authored module and every resolved edge — direction, kernel purity, cycles, client/server separation, ports, framework edge, resolution — with the gate mutation-tested | `uno-architecture-graph` 13; 168 modules / 462 edges |
| Client-bundle privacy (`A1.3`) | The one privacy proof that reads what a browser downloads: no environment name, credential, declared private address or operator destination in the built client bundle | `a1-bundle-privacy` 5; 17 chunk files scanned |



**Zone, ownership and sharing, stated once.** `public/brand/` is the **zone**: one public directory of artwork, and the only one this product
reads. **Ownership** is not the zone; it is the declaration. A Site publishes a file by naming it in its own `branding`, so two Sites that name
the same file are sharing it deliberately, and a Site that names nothing references nothing — proved across three Sites by the multisite gate
(`G01 no Site advertises another Site's icon or publisher logo`). The zone holds artwork and nothing else, and it is public by definition: a
direct request for a file there is answered by the static pipeline whether or not a Site references it, which is why the product's guarantee is
about the **reference** it makes and never about the file's presence.

**Reference requirement, or optional vocabulary.** The schema.org vocabulary offers more than any of this product's contracts authorize:
`priceRange`, `aggregateRating`, `review` and `areaServed` have no authoring path, and adding them to satisfy the vocabulary would publish claims
no owner made. They are recorded as *not applicable* rather than as deficiencies. The reverse distinction matters too: a **genuine reference
requirement** that this product had not met — the four `actions` destination forms, the footer and icon slots, the business graph, the
withheld localized place — is a gap and is closed above.

## 11. The security, privacy and licensing baseline (`A1.3`)

The implementation was read, not assumed. What it does, and the evidence for it:

| Property | What the code does | Evidence |
| --- | --- | --- |
| Request authorization | One pure module decides trust, host and origin for every write path; a request that cannot prove the host it arrived on is refused | `uno-request-integrity`, `verify-u05-request-integrity` 38 |
| Bounded resources | One streamed read with a byte ceiling and a deadline on both write paths; a declared length over the bound is refused unread | `u05-contact-delivery` 32, `verify-u05-enabled-states` 83 |
| Abuse protection | One token bucket per caller and one in-flight ceiling per process, each declaring its own bounds, both stating their `process` scope honestly | `uno-contact-abuse-limits`, `uno-contact-delivery-policy` |
| Destination validation | Public HTTPS only, no credential in the URL, no port, no IP literal, allowlist required, private/loopback/link-local refused lexically and after resolution | `uno-public-destination`, `u05-contact-delivery` |
| DNS pinning and TLS | The address that is checked is the address that is dialled: one pinned connector, no redirect followed, the certificate checked against the pinned host | `uno-pinned-https-transport` |
| Idempotency and truthful outcomes | One attempt per submission, an opaque attempt id, and one closed outcome vocabulary the visitor is told | `u05-contact-delivery` 32 |
| Secret isolation | Secrets are read from the environment inside the adapter that uses them, never at import time, never rendered, never in a client bundle | `verify-bundle-privacy`, `verify-u05-request-integrity` |
| Internal facts and private recipients | The public projection refuses to describe an internal fact; the distribution ships no real address at all | `verify-u03-published-http` 1407, `uno-business-projection` |
| Connect provenance | Owner direction of 2026-11-28, the pinned reference commit and the exact adapted contracts | `src/connect/PROVENANCE.md`, generated `NOTICE.md` |
| Dependency licensing | Every runtime dependency listed with its own licence in the generated notice; the full graph audited unfiltered | `verify-u06-distribution`, `pnpm audit` 431 dependencies → 0 findings |
| Branding rights | No third-party mark ships; artwork is operator-owned and the reader refuses anything it cannot prove | `uno-brand-asset` 15, `NOTICE.md` |

**Dependency posture, unfiltered.** `pnpm audit` over all 431 dependencies reports zero findings at every severity, the production graph (93
dependencies) is clean, the workspace declares no advisory waiver, and the `cross-spawn` remediation of `F6.12` is the pinned published fix rather
than a suppression. `scripts/verify-u04-security-exception.mjs` refuses a waiver, an ignored CVE, an ignored package or a dirty audit, so the
posture is enforced rather than described.

**The one privacy proof that reads a download.** Every other privacy gate reads what a server renders. `scripts/verify-bundle-privacy.mjs` reads
the built client bundle — 17 chunk files — and refuses an `UNO_*` environment name, a credential shape, a private address the deployment declares,
and any operator destination other than the public canonical base. It is mutation-tested, and it runs in the hosted baseline immediately after the
production build.


## 9. Re-running every claim


```text
pnpm test:bootstrap        # licence and repository truthfulness (19 + verify-bootstrap)
pnpm test:architecture     # inward dependencies, confined readers (47)
pnpm test:boundaries       # resolved import edges and cycles, with its self-test
pnpm test:extension        # a synthetic module registers, renders, disables, is removed (26)
pnpm lint && pnpm typecheck && pnpm test      # unit suites, 1883 across 71 files
pnpm build && node scripts/verify-u03-trace.mjs --expect committed
pnpm test:providers        # 113   pnpm test:actions  # 52   pnpm test:media  # 65
pnpm test:seo              # 75    pnpm test:locale   # 79   pnpm test:presentation  # 274
pnpm test:contact          # 38    pnpm test:contact:states  # 83
pnpm test:http             # 109   node scripts/verify-u03-http.mjs  # 135
node scripts/verify-u03-published-http.mjs    # 1407
node scripts/verify-u03-multisite-http.mjs    # 183
node scripts/verify-u04-json-slice.mjs        # 482
node scripts/verify-u04-22-module-consent.mjs # 998
node --test tests/deployment/u04-family-closure.test.mjs   # 18
pnpm test:distribution     # 216 across two clean rooms
```

**The result at the published candidate.** Every step above is green on this tree, and the hosted pipeline (`Uno Bootstrap Verify`) is green on
`ubuntu-24.04` and `windows-2025` at the published head. The dependency-advisory guard that refused the previous head now **accepts**: `F6.12`
resolved the advisory against `cross-spawn` by pinning the published fix, so the unfiltered full graph, the isolated-directory graph and the strict
production graph all report zero findings at every severity and the workspace still declares no waiver. The published candidate therefore passes
the complete blocking sequence, including the step that had blocked it.







