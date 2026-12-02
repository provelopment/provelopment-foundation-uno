# Execution Report — Foundation Uno

**Current state.** The module migration is complete, published and live, and the governed-property campaign is complete:
`P1` built the fact contract and its scalar bridge, `P2` qualified fact identity across the whole EFS hierarchy, made
governed facts authorable at all five tiers and resolved them inside the published-Page lifecycle, and `P3` made those
facts the *only* public contact projection — both channels, explicit selection, through the established application-link
mechanism. `502c6f5` is the last published head before this increment; it was green on both hosted workflows on
`ubuntu-24.04` and `windows-2025`, and the production installation at `https://uno.provelopment.com` served `/en-001` and
`/en-001/about` with health `serving`. This increment's commit is the new head.


**How to read this file.** It is a chronological record. The sections after the two "Migration" entries below are the
history of earlier increments, kept as written at the time — including their own then-current state lines, test counts
and open questions. Where an older section disagrees with the state above, the state above is what is true, and the
earlier section is a record of a superseded moment rather than a live claim.

## Migration 07 — one module framework, published as `5e3c758`

**Outcome.** The registry inversion finished as a single coherent framework, with no legacy dispatch and no competing
operational authority left behind.

- Removed `UNO_RENDERABLE_MODULES`: availability is `isCataloguedPageId(id) || ownedExtension`, so the catalog is the only
  answer. The architecture guard derives the catalogued set from `PAGE_IMPLEMENTATIONS` plus each capability's declared
  `id` and asserts it equals the twenty-two approved ids.
- Removed the second renderer host and the descriptor `renderKey`, so bindings are keyed by the admitted id and there is
  one host, one key and one props path (`contract.readProps`).
- Retired the contract-table cluster (`collectUnoModuleContracts`, `UnoModuleContractTable`, `contractFor`,
  `UNO_MODULE_CONTRACT_LIMIT`, `UnoModuleContract.requires`, the descriptor `validate` hook): nothing dispatched through
  it, and each was a rival authority for a decision the registry or the contract already owns.
- `unoPageModulesAdmitted` collapsed to one rule, so the serving gate and the reader agree by construction.
- The intermittent image failure was a **measurement** race: the reading was taken after `waitUntil: "networkidle"`,
  which proves requests settled, not that the browser decoded the figures. Both cards transactions now wait
  deterministically with `decode()` under a bounded cap, scoped to the same selectors the verdict checks; a figure that
  cannot decode still reaches the verdict as unloaded. The assertion was not weakened.
- Hosted CI found a genuine defect the local sweep had missed: the deployment-readiness rule forbade any `process.env` in
  `next.config.ts`, while the build-time extension seam needs Next's `env:` block. The rule was narrowed to the two named,
  non-secret composition inputs, with a mutation probe proving a third environment read is still refused.

**Verification at `5e3c758` (local, then hosted):** unit **1,554**; declared architecture **47**; boundaries 112 files /
313 edges, **0 violations**; `tsc` clean; ESLint clean; `next build` clean; 22-module consent **997** (four consecutive
runs); extension **26**; JSON slice, native cards, family closure, published HTTP **1,386**, multi-site **181**; distribution
**195**; published baseline, trace and function inputs clean; readiness **133**. Hosted: both workflows green on both
hosts, including the two clean-room installations.

**Production.** `/api/uno-health` 200 `serving` with the canonical `/en-001`; `/` 200 with one `<h1>`; `/en-001` 200
carrying `data-uno-document-version` and `uno-json-*` markup; sitemap and robots 200; an unpublished address a real 404.

**Stated limitation, unchanged:** the agent holds no Vercel credentials, so the live deployment's exact commit is
evidenced by the push, the green CI at that head, the documented Git-integration push-to-deploy, and the live behaviour —
not by a deployment API read.


## Migration F4 — dictionaries, interface localization and language selection

**Outcome.** Uno now has one authored dictionary per locale, validated against a closed catalogue and layered with optional per-Site overrides, and a
language selector that offers only the locales a Page is published in. The interface speaks the served Page's own locale; authored content stays
authored content. Delivery remains **OFF**; nothing was sent, no provider was contacted and no credential exists.

### 1. Residual SEO corrections

The structured-data identity is now the **Site root**, not the origin: a Site published under a path prefix gets its own `WebSite` and `Organization`
`@id`s, so two Sites on one authority can no longer share one statement about two businesses. The complete telephone identity is preserved —
`+41441234567;ext=22` rather than a number that silently drops the extension the owner declared. The generated card's alternative text names the
Site once when the Site title *is* the Page title, and the card body now shows the same resolved description the metadata publishes (Page, else
Site for the exact locale). An authored image selection that cannot be resolved publishes **no** card rather than a generated substitute the author
did not choose, and a selection naming a non-image section still refuses the Page.

### 2–3. The dictionary, and what it localized

One catalogue (`src/core/i18n/uno-dictionary.ts`), one bounded reader (`src/adapters/i18n/uno-dictionary-reader.ts`), one composition-root answer
(`src/config/uno-dictionaries.ts`) that reports whether it was `exact`, the Site's **declared default**, or the product's English reference. A
dictionary must be complete; an unknown key, malformed text and a dropped or renamed `{token}` are each refused with a reason that names the file and
the key. The reference's language-base fallback (`fr-ca` → `fr`) is **refused**: a translation is never inferred from a language name. Retired into
the catalogue: `src/core/contact/uno-contact-copy.ts`. Localized now: skip link, navigation landmark, contact fields/validation/outcomes, video
consent and unload, carousel controls and position announcement, not-found and recovery copy, honeypot.

### 4. Language selection

The selector lists this Page's published locales from the discovery plan — the same plan the metadata alternates come from — with `aria-current`,
one ordinary link per other representation, its own endonym, `hreflang` and `lang`. A sibling Site, an unlisted representation and an unauthored
locale cannot appear. The visitor's preference is a **mark**, resolved from `Accept-Language` through the Site's declared short-locale keys;
`resolveUnoLanguagePreference` also validates a saved value, but **no surface stores one** — the architecture proves the Page reads no cookie and the
client island touches no cookie or storage, so a stored cookie changes nothing and the gate asserts exactly that.

### 5. Verification

`pnpm test:locale` — **67 checks** over a real build and real HTTP in two declaration states (committed one-locale; a two-locale fixture the gate
installs and removes with digests): the resolver's three answers and diagnostics, a Site override rewording one key on a real Page, German chrome on
the German Page, the selector's links and attributes, the preference mark and its absence, sitemap alternates, the neutral refusal plus the boundary's
German copy, and an unlisted Page that is served, unindexed and absent from the plan.

Unit **1,814**; architecture **47**; deployment **434**; action links **52**; media **65**; SEO **73**; locale **67**; consent **997**; published
HTTP **1,389**; multisite **181**; contract HTTP **135**; JSON slice **478**; states **72**; providers **113**; integrity **38**; distribution **218**;
extension **26**; function inputs **6**; trace, readiness, boundaries, typecheck, ESLint and `next build` clean.

**Remaining deficiencies.** The starter authors one locale; a second is proved by fixture, not committed content. `error.*` copy exists in the
catalogue but no error boundary yet — the shell's work. Authored action and gallery labels remain content, translated by authoring a representation.
The selector is styled with the shell's existing tokens only.

## Migration F3 — SEO metadata, social previews and structured data

**Outcome.** Every published Page now states what it is: a title that names the Page and its Site, a description from the Page or from the
Site's own per-locale sentence, the canonical URL the delivery plan proved, its alternates and `x-default` from the same plan, a robots
intent that merely restates that plan, an OpenGraph and Twitter/X card, a social image that is either authored or generated from the
accepted Page, and a structured-data graph that names the Site, the Page and — only where an owner granted that surface — the publisher.
Delivery remains **OFF**; nothing was sent, no provider was contacted and no credential exists.

### 1. The native-video migration path

`F2` made `captionsLang` required, which was right and which broke documents authored before it. `scripts/migrate-f3-captions-language.mjs`
is the documented way out: it **lists** every unlabelled native video and exits non-zero while any remains; it writes only when a person
names the language (`--set <stem>#<section>=<tag>`, or `--default <tag>` when the installation really is all in one language). It never
infers a tag from the locale directory, the Page or a default, because each of those derives a claim about the cues from a name that does not
describe them. Both writing forms validate the tag with the same pattern the document validator applies.

### 2–4. Metadata, cards and structured data

The reference's `seo-metadata.ts`, `StructuredData` and its test were read; every divergence is recorded as adopted, reconciled or refused in
`.documents/Architecture/connect-seo.md`. What was adopted: the OpenGraph field set and the `alternateLocale` idea. What was reconciled: the
fallback description is **per locale** (exact tag only), the card lives at one static `/og/<page path>` prefix and is rendered per request
from the canonical origin, and alternates come from the discovery plan rather than from configuration. What was refused: a Site-wide
shared image asset (Uno's pictures are owner-qualified, so a Page *selects* one of its own `media.image` sections instead), an empty
description fallback, and any business classification, opening hours, rating, social identity or logo — a generator that invents one
publishes a claim nobody made.

**Authorization is per surface.** `UnoFactSurface` and `UnoPlaceSurface` each gained `structuredData` beside their existing grants, so a
telephone displayed on a contact Page is not thereby harvested by crawlers; one shared rule (`inspectUnoSurfaceFacts`) serves both surfaces,
so they cannot drift into two notions of "public". A second eligible fact or place publishes **nothing** on that channel. An unlisted Page
advertises no card at all. A card exists exactly when the Page it describes exists.

**Serialization.** The graph is escaped after `JSON.stringify` — `<`, `>`, `&`, U+2028 and U+2029 — so it cannot leave its `<script>` while
remaining valid JSON; control characters are refused at the boundary, and the document contract refuses markup in authored metadata outright.

### 5. Publication and discovery integrity

Canonical, alternate, sitemap, robots, card URL and graph all derive from the accepted Page and its authority-scoped plan, so a refusal is
a refusal everywhere. The generated card route is excluded from the narrow 404 responder for the same reason `/uno-media` is: the responder
cannot see that a card performs the *same* decision on the Page path it names, and standing in front of it would have refused every card
before the route could decide.

### 6. Verification

`pnpm test:seo` — **73 checks** over a real build and real HTTP: title/description/precedence, canonical, alternates and `x-default`, robots,
every OpenGraph and Twitter field, the generated card fetched and parsed from its own PNG header (1200x630), an authored image selected by
the Page with its real dimensions and byte identity, the graph parsed as a crawler parses it, discovery consistency, four refusals, an
unlisted Page with no card, locale isolation, hostile authored values, and byte-for-byte restoration of every fixture.

Unit **1,793**; architecture **47**; deployment suite **434** (the workflow contract **38**, now covering a browser gate that declares no browser and a browser gate that does); consent **997**; published HTTP and browser **1,389**; multisite **181**; contract HTTP **135**; JSON slice **478**; states **72**; providers **113**; integrity **38**; actions **52**; media **65**; distribution **218**; extension **26**; function inputs **6**; trace, readiness, boundaries, typecheck, ESLint and `next build` clean.

**Remaining deficiencies.** No `sameAs`, `logo`, `openingHours` or business classification — each needs an authorized fact Uno does not have.
Media-control copy is still English-only. The generated card uses the platform's default font: a branded typeface is an owned asset with its
own licensing question, and this migration does not add one. Dictionaries, language switching and the presentation shell remain later
migrations — only the localized inputs accurate metadata needs were added.

## Migration F2 — media provider completion, native playback, and the F1 verification correction

**Outcome.** The F1 verification is coherent again — the hosted failure is fixed, the contract that should have caught it now does, and the
report says what actually happened. Both media halves are complete and proved through the served Page: the **consent-gated external embed**
for four providers, and the **owned native player** with its poster, caption track, image, gallery and carousel. Delivery is still **OFF**,
nothing was sent, no provider was contacted and no credential exists.

### 1. The F1 verification correction

- **The hosted failure, named.** The `c208476` push produced two runs: *Uno Bootstrap Verify* passed; *Verify U01 baseline* failed on both
  hosts (`46377353644`) because the new `pnpm test:actions` step had no `PLAYWRIGHT_BROWSERS_PATH`, so Playwright found no browser and
  `chromium.launch()` failed. The step now declares the same repository-local pinned Chromium every other browser gate uses.
- **The contract that missed it.** The workflow rule matched `PLAYWRIGHT_BROWSERS_PATH` *anywhere in the file*, so one gate's omission read
  green. It is now **per step** and it **discovers** browser gates instead of listing them: a step's commands are resolved — a
  `scripts/*.mjs` by name, or a `pnpm` script through `package.json` — and each file is asked, following its own relative imports up to four
  hops, whether it names Playwright. Two mutation probes prove the rule: removing the env from the action step fails it, and a *newly
  invented* browser step without the env fails it by name.
- **The Site ceiling.** `UNO_ACTIONS_LIMITS.sites = 64` was a product decision wearing a security bound's clothes. It is gone: a declaration
  may name as many Sites as its manifest declares, and what bounds the work is what bounds all parsing here — the 64 KiB cap on the file,
  checked when it is read. A destination longer than its bound is now **refused rather than truncated**, because a URL cut at an arbitrary
  byte is a different URL.
- **Protection diagnostics.** The report line now separates what Uno verified from what an operator declared: "single-instance: the
  process-local limiter is verified present; that this is the only process is the operator's declaration", and a platform marker is reported
  as contradicting that declaration rather than as a warning beside it.

### 2–4. Media

**Reconciliation.** The reference and Uno's implementation were read side by side, and the findings are recorded as three different things in
`.documents/Architecture/connect-media.md`: requirements already present and preserved (four providers, exact grammars, fixed endpoints,
`youtube-nocookie`, Vimeo `dnt=1`, owned purposes and zones, signature checks, byte caps, the media locator), defects corrected, and
functionality outside scope (presentation shell, structured data, provider SDKs). Two real defects came out of it; one known deficiency is
left recorded rather than hidden.

- **The caption track lied about its language.** The renderer emitted `srclang="en"` for every native video in every locale. A native video
  now **requires** `captionsLang` — a closed BCP-47 shape, refused when absent or malformed — and may carry `captionsLabel`; the track states
  both. Ten malformed tags and five valid ones are asserted at the document boundary.
- **"Unload video" dropped focus.** The handler focused the activation control while it was unmounted, so focus fell to the document root. The
  return is now committed in an effect keyed on the loaded state, and the browser gate proves it.
- **Consent is now observed, not inferred.** No gate had ever watched the network. Loading the Page is proved to attempt **zero**
  off-loopback requests, to contain no frame and no provider resource hint; activating one control with the keyboard attempts **exactly** that
  provider's fixed embed URL; unloading removes the frame, returns focus and attempts nothing further. Off-loopback requests are aborted at the
  interception layer, so the gate reports what the browser *would* ask for and no provider is a CI dependency.

**Kept, deliberately.** All 22 module capabilities, the governed properties, Connect SIMPLE, private delivery and the F1 action links are
unchanged; `F2` added no module, no dependency and no client bundle.

### 5. Verification

`pnpm test:media` — **65 checks** over a real build, a real server and Chromium: four provider destinations with their own fallbacks; no
frame, provider resource or third-party resource hint before consent; zero requests before consent; keyboard activation mounting exactly the
focused provider's sandboxed URL; unload removing the frame, returning focus and attempting nothing more; an unknown provider refusing the
document; the native player with `controls`, `playsinline`, `preload="metadata"`, an authored name, an owned poster and one
`<track kind="captions" default srclang="de" label="Untertitel">`; the poster and caption track fetched from the real route and proved to be a
real PNG and real WebVTT; two undeclared media occurrences refused with `404`; an image with an authored alternative; a gallery as a real
list; and a carousel advanced from the keyboard with its live position. The committed Home document is restored byte-for-byte and every
fixture asset removed.

Unit **1,776**; architecture **47**; deployment suite **434** (the workflow contract **38**, including the two new mutation probes);
boundaries 141 files / 396 edges, 0 violations; extension **26**; distribution **218**; readiness PASS; tsc, ESLint and `next build` clean.

**Remaining deficiencies.** Media-control copy ("Previous image", "Image 1 of 2") is still English-only: the localisation contract covers
contact copy, and extending it is a separate change. The reference's `business-info` address surface and structured data remain
unimplemented (SEO and the presentation shell are later migrations). No external provider has ever been reached from this repository —
deliberately, and no gate requires one.

## Migration F1 — maps, directions and external booking, with the last private-delivery corrections

**Outcome.** Two optional action capabilities are complete and proved through the served Page — **directions** from an authorised public
place, and **external booking** from validated operator configuration — and the residual private-delivery inconsistencies are resolved.
Delivery is still **OFF**, nothing was sent, no provider was contacted and no credential exists.

### 1. Residual private delivery

- **A single-instance declaration is refused where the platform proves it false.** Seven platform markers (`VERCEL`, `UNO_HOSTED`,
  `AWS_LAMBDA_FUNCTION_NAME`, `K_SERVICE`, `KUBERNETES_SERVICE_HOST`, `FLY_APP_NAME`, `RENDER`) are read as evidence *against* that
  declaration only. A contradicted declaration is `unavailable` with its own reason, `mail:protection-contradicted`, rather than being
  honoured because it was written down.
- **Independent and attested protection are now different things.** `single-instance` is the statement Uno can establish for itself;
  `platform` is the operator's attestation about infrastructure Uno cannot see. The distinction is carried in the value, printed by
  `pnpm report:contact` ("independent: the process limiter is the whole protection" versus "attested by the operator; Uno cannot verify
  it"), and only the attestation survives a platform marker — because it is a statement *about* that platform.
- **Server errors and idempotency conflicts follow the documented contract.** Resend documents `invalid_idempotent_request` and
  `concurrent_idempotent_requests` as `409`, and documents `5xx` as a server-side failure that cannot say whether an email was accepted.
  `409` is now a refusal with its own reason (`mail:provider-conflict`); `5xx` is `ambiguous` (`mail:provider-unavailable`), never sent and
  never refused; `400` joins `422`; `418` remains `mail:provider-rejected`. The 24-hour idempotency window is documented in the runbook.

### 2–4. Maps, directions and booking

- **Place.** A new closed contract (`src/core/geo/uno-place.ts`) validates one authored place: a postal address, an optional
  Latin/international form of the same address, an optional coordinate, an exposure decision and surface grants. It refuses a control
  character, a coordinate outside the globe, more than five decimals, an exposure value this build does not implement, an override that
  changes nothing, and a `local-international` mode with no international address.
- **Locale and publication.** `resolveUnoPlaceForLocale` merges a per-locale override line by line and never transliterates, guesses a
  country or fills a missing line from another locale; `projectUnoPublicPlace` publishes only a public place that granted
  `publicLocation`. Scope is structural: a resolver holds one Site's block, so another Site's place id cannot be selected.
- **Providers.** `UnoDirectionsProvider` and `UnoBookingProvider` are ports; Google Maps is one keyless adapter (coordinate first, encoded
  address search second, preferring the international representation when the mode asks for it) and `external-url` is the other, with an
  explicit `none` adapter for each disabled state.
- **Configuration.** `deployment/actions.config.json` is validated by a closed contract that keeps **disabled**, **configured** and
  **invalid** apart, records a refused place instead of dropping it, and is read once per render through the confined reader — the
  ownership inventory caught the first version reading the filesystem from the composition root, and the seam moved to an adapter.
- **Integration.** A Page declares an action with an application link and names a place with `place` (a different selector, and a
  different grammar, from `fact`); the composition root builds the resolvers, `composition` only assembles them, and the existing
  `content.actions`/`content.prose` bindings render an anchor or inert text. An authorised external destination opens with
  `target="_blank"` and `rel="noopener noreferrer"`.

### 5. Verification — and the hosted result, corrected by `F2`

The `c208476` push produced **two** workflow runs. *Uno Bootstrap Verify* passed; *Verify U01 baseline* **failed on both hosts**
(`ubuntu-24.04`, `windows-2025`, run `46377353644`) because the new `pnpm test:actions` step did not receive
`PLAYWRIGHT_BROWSERS_PATH`, so Playwright looked in the default cache and `chromium.launch()` failed. The wording this replaces claimed
both jobs were green; that was read from the wrong run and was wrong. `F2` fixes the step, extends the workflow contract so the omission
cannot recur, and records the real conclusions.

Unit **1,775**; architecture **47**; boundaries 141 files / 396 edges, 0 violations; tsc, ESLint and `next build` clean.
`pnpm test:actions` drives the **served** Page through a real production build and Chromium: **52** checks — the coordinate destination,
the encoded address destination, the international preference, the operator's booking destination, five inert states (provider disabled,
booking destination refused, place withdrawn, directions surface withheld, no declaration for the Site), no provider script, no iframe,
no geolocation, keyboard reachability and visible focus, and a digest-checked restore of the committed declaration. Provider contracts
**113**, request integrity **38**, enabled states **72**, published HTTP+browser **1,389**, U03 HTTP **135**, three-Site **181**, JSON
slice **478**, consent **997**, distribution **218**, deployment suite **432**, baseline **4**.

**A guard that had never run was found and repaired.** `tests/deployment/u05-integration-wiring.test.mjs` asserted five needles that the
`C1`–`C4` refactors had made stale, and because the file was not in the hosted pipeline nothing noticed. The needles now name the shipped
code, the guard passes, and it runs in CI beside the other contact guards.

**Reference evidence.** The behaviour was reconciled against the pinned Foundation reference held locally at
`provelopment/00.foundation-template` (`src/core/maps.ts`, `src/core/booking.ts`, `src/adapters/maps/google-maps.ts`,
`src/adapters/booking/*`, `src/application/{direction-link,booking-action}.ts`, `src/components/site/booking-action.tsx`). The reference
resolves directions from a `BusinessLocation` and throws `BookingMisconfigurationError` for a booking URL that is missing; Uno keeps both
behaviours *and* refuses an inadmissible destination (`javascript:`, `http:`, credentials, a foreign host) as a state the operator can see,
which the reference did not check. No equivalence is claimed for anything the reference carries outside these two capabilities.

**Remaining deficiencies.** Abusive traffic remains limited per process unless a platform rule is declared, and `platform` is an
attestation rather than a proof. No adapter has reached a real provider from this repository. The reference's `business-info` presentation
(an address block with hours and structured data) is **not** reproduced: `F1` delivers the actions, and the address itself is used to build
the destination rather than rendered as its own surface. Video providers, SEO and the presentation shell remain subsequent migrations.

## Migration R2 — operator setup, integration assurance and distribution

**Outcome.** Private delivery is complete, operable and distributable. Delivery stays **off** in this repository, in every
packaged release and in production; no credential, provider call, DNS change or transmission was made.

**Residual integration, resolved.**

- *Contract compatibility.* The webhook contract required name, subject and message, so a Page whose form declared a two-field
  selection would have been authorised and then refused at the last moment. The enquiry facts are now optional in the same order
  the form declares them, the contract carries `fields` so a receiver distinguishes an absent field from an empty one, and a new
  pure policy (`uno-mail-contract.ts`) answers whether the selected adapter can carry the declaration at all. That answer is a
  step in the shared eligibility chain, so the renderer and the endpoint refuse together — proven over **2,592** combinations,
  up from 1,296.
- *Complete provenance.* The message port and the webhook contract now carry the whole qualified branch — Entity, Facet, Site,
  Page, representation, the Page's own served path, its canonical address, the declared form reference and the publication
  state — taken from the identity the authorization bound, so nothing is re-derived and no adapter may rewrite it.
- *One envelope rule.* The webhook adapter transmitted without re-reading the private policy, which `R1` had fixed only for
  Resend. `confirmUnoContactEnvelope` is now the single check both transmitting adapters perform immediately before opening a
  connection: recipients, sender, the Reply-To decision and the header-bound subject, against the policy as it is *now*.
- *Connector cleanup.* The resolution race left its timer behind when the resolver won, and socket and request listeners
  survived every outcome. Every timer the connector creates is cleared on every path, every outcome releases the socket and the
  request, and the gate measures pending timers across answered, truncated, failed and timed-out exchanges. The deadline stays
  referenced and is cleared rather than `unref`ed: an unreferenced timer would turn a bounded wait into an unbounded one in an
  idle process, which the first version of this change did and the gate caught.
- *Classification.* A non-`2xx` status is the provider's decision and is now a refusal even when its body did not finish; only an
  answer that could not be bounded, or a `2xx` that never completed, is ambiguous. `400` joins `422` as `mail:invalid-message`,
  and `429` is its own closed reason.
- *Documentation.* The port comment, the runbook and the operator guide no longer imply duplicate-request protection: two
  identical submissions are two attempts with two identifiers and two possible deliveries.

**Production protection eligibility.** The built-in limiter is per process and always was. Transmitting delivery now requires
`UNO_CONTACT_ABUSE_PROTECTION` to declare either `single-instance` (the process limiter *is* the whole protection) or `platform`
(rate limiting and WAF rules in front of every instance). With nothing declared, a configured provider is `invalid` /
`mail:abuse-protection-unavailable`, the form is not presented, the endpoint answers `unavailable`, and `pnpm report:contact`
names what is missing. `platform` is recorded as the operator's attestation — Uno cannot verify a platform rule and does not
pretend to. The `offline` demonstration needs nothing, because it sends nothing.

**Operator configuration.** `.documents/Architecture/connect-mail.md` is now a complete runbook: fourteen sections covering
defaults, the three adapters, form enablement, the private policy, protection eligibility, Resend account and domain setup with
MFA, SPF, DKIM and DMARC, key scoping and environment separation, secret storage, rotation and revocation, the versioned webhook
contract with receiver requirements, the closed outcome table, the full configuration surface, privacy and retention, quotas,
testing, disablement, rollback, incident response, distribution and the official references. `deployment/uno.env.example`
carries every name with placeholder values only; the retired second allowlist (`UNO_CONTACT_FROM`, `UNO_CONTACT_TO`,
`UNO_CONTACT_FROM_DOMAINS`) is gone from the example and from the runbook's configuration table, and `OPERATIONS.md` points at
the runbook and names the protection variable.

**Licensing and distribution.** The generated `NOTICE.md` now states where the operator runbook lives and that delivery is OFF
in the distribution, beside the existing Owner-direction record for the incorporated Connect module and the runtime dependency
licences. The distribution gate proves the release carries the runbook and the configuration example, that the example selects
no transport and declares no protection, that it holds no credential-shaped value and no address outside the documented
placeholder domains, and that the notice states OFF — on top of the two clean-room installations, the upgrade and the rollback
it already performed.

**Verification.** Unit **1,736**; architecture **47**; boundaries 127 files / 362 edges, 0 violations; tsc, ESLint and
`next build` clean. Provider contracts **110** (was 72) — selection, substitution refusal, destination protection, exact
requests, the versioned contract, complete provenance, contract compatibility, the shared envelope rule, protection
eligibility, timer hygiene and secret isolation. Operator documentation contract **4**. Distribution **216** (was 195).
Request integrity **38**, enabled states **72**, lifecycle contract **6**, diagnostics **3**, published HTTP+browser **1,388**,
U03 HTTP **135**, three-Site **181**, JSON slice **478**, consent **997**, extension **26**, trace OK, function inputs clean,
readiness PASS, baseline **4**.

**Remaining limitations.** Abuse protection is per process unless a platform rule is declared, and `platform` is an attestation
rather than a proof. No adapter has ever reached a real provider from this repository: the contracts are proved against
deterministic answers, not against Resend. Delivery stays OFF here, so the operator's first live send is theirs to make, with one
recipient they control.

## Migration R1 — private delivery adapters, completed and proved

**Outcome.** The three delivery adapters are complete, explicitly selected, bound to one attempt each, and verified against
deterministic provider answers. Delivery remains **off** in normal production and distribution; no key, no provider call, no DNS
change and no transmission was made.

**One coherent selection mechanism.** `UNO_CONTACT_TRANSPORT` now names exactly one of `offline`, `resend` or `webhook`. The
defect this migration removed was implicit activation: a configured `UNO_CONTACT_WEBHOOK_URL` used to *select itself* when no
selector was set, so an installation that had never named a transport began transmitting because a URL appeared in its
environment. A configured-but-unselected adapter is now **inert** — reported by `pnpm report:contact`, able to send nothing, and
refused if an attempt names it. Selection is fail-closed: an unknown selector is a refusal, a provider named without a key or
without a usable policy is `invalid` with the operator's own reason, and there is still no fallback from one adapter to another.

**An attempt is bound to the exact adapter.** The enablement port now carries the selected adapter beside the capability class the
authorization policy judges, and `bindUnoSelectedTransport` is the one place the substitution rule lives: a selection that changed
between the authorization read and the delivery call is refused, so an attempt authorised for a feed can never be delivered by a
receiver — or by a different provider, which a bare `provider` label could not even express.

**The connector, reconciled.** The whole exchange is bounded from its first instruction rather than from its first socket, so
resolution, connection, request and answer share one deadline; resolution has its own declared bound and a resolver that never
answers is a refusal (`destination:dns-timeout`) before anything is sent. Every answer now reports whether it actually ended, so a
truncated response is `mail:incomplete-response` and an oversized one is `mail:response-too-large` — both ambiguous, neither
mistaken for acceptance. SSRF protection, validated-address pinning, TLS verification by name, destination allowlisting and
redirect refusal are unchanged. The verification-only loopback seam is now refused whenever a hosted deployment marker
(`VERCEL=1`, `UNO_HOSTED=1`) is present.

**The Resend adapter, completed.** One fixed destination, one server-only credential, plain text only, the attempt as
`Idempotency-Key`, and no provider body ever parsed — `providerRef` stays `null` because nothing is read. The envelope is no longer
configured twice: `UNO_CONTACT_FROM`, `UNO_CONTACT_TO` and `UNO_CONTACT_FROM_DOMAINS` are gone, and the adapter confirms each
message against the single private delivery policy instead, so an installation can no longer be authorised to deliver and refused
by its own adapter. The status contract is complete: `401` a rejected credential, `403` an unauthorised sender, `422` a refused
message, `429` `mail:rate-limited`, other non-2xx `provider-rejected`, `3xx`, truncation, oversize and silence ambiguous.

**The webhook, as a contract.** The adapter used to send the attempt identifier in `page` and the subject and text in a
submission's `name` and `message`. It now sends `version: 1` of the Foundation inquiry contract: `attempt.id`, the qualified
`page` provenance (path, Site, Page, locale, canonical URL), the `enquiry` fields as authored, and the authorised `envelope`.
No field is repurposed, and a message without provenance is refused rather than rendered.

**One attempt, and no more.** Every path makes exactly one exchange. There is no queue, no retry, no fallback adapter, no
persistence and no deduplicating store — which is why the documentation no longer implies duplicate-request protection: two
identical submissions are two attempts with two identifiers and two possible deliveries, and the `Idempotency-Key` exists only so
a provider that remembers keys for a window is not sent the *same* attempt twice.

**Verification.** The new hermetic gate `scripts/verify-r1-provider-contracts.mjs` proves **72** checks — selection and inertness,
substitution refusal, private/loopback/link-local/mapped/mixed-answer refusal before any socket, the bounded resolver, the pinned
address actually dialled, unpooled and redirect-free options, the exact Resend body and headers, the whole status table, the
versioned inquiry contract, hosted-seam refusal and secret isolation — with no socket, no name and no real credential. Its own
contract test (`tests/deployment/r1-provider-contract.test.mjs`, 3 checks) fails if the gate stops running on both hosts, becomes
conditional, loses an assertion, or grows a way to reach the network. Both are executed by the hosted pipeline on both operating
systems.

**Remaining limitations.** Abuse protection is still **process-local** and described that way. Delivery is off in normal
production and distribution, and no adapter has ever spoken to a real provider: this migration proves what the installation can
*do*, not what a provider would *answer*. Operator setup, packaged documentation for the new contract and the end-to-end
integration assurance are `R2`.

## Migration C4 — enabled-state integration and permanent verification

**Outcome.** Connect SIMPLE is complete and continuously verified: the request boundary now compares a whole origin and names one
caller per address, the complete enquiry lifecycle is exercised through the real production build and real Chromium, and both
proofs run on every change on both hosted operating systems instead of by hand. Delivery remains off; nothing was transmitted.

**Residual request-security gaps, closed.** An `Origin` is compared on **scheme, host and port** against the origin the request
actually arrived on — the forwarded host and `x-forwarded-proto` under proved trust, the request's own URL otherwise — so a downgrade
or another port is another origin and is refused. Caller addresses are **canonicalised** before they key a bucket: every correct
spelling of one IPv6 address is one caller, an IPv4-mapped address is the IPv4 address it names, and a zone identifier or a
leading-zero octet is refused rather than keyed, so a client can no longer spell its way into a fresh burst. Cleanup after a refusal
is bounded: a stream that ignores `cancel` is abandoned after 250 ms rather than awaited, so neither the read deadline nor the
concurrency slot can be extended by a producer that refuses to finish.

**The lifecycle, proven through the real application.** `scripts/verify-u05-enabled-states.mjs` grew from 54 to **71** checks and now
walks the whole transaction: delivery off; the authorised four-field form with its labels, order, identifiers, described-by wiring,
alert summary, focus movement and per-field errors; local refusal of a malformed mailbox with no request at all; offline acceptance
that states nothing was sent; the endpoint's own refusals (malformed mailbox, empty subject, header-injecting subject, unknown field,
foreign form, malformed Site claim, a Page that declares no form); a form placed on another Page and a form enabled for another
**Site** (the revoked case); an unusable private policy; a **known refusal** and an **ambiguous outcome** through deterministic
loopback transports, where the same receiver also proves that two identical submissions carried two different attempt identifiers
and that the identifier contains nothing the visitor wrote; the read deadline with an interrupted body that blocks nobody and is
never accepted; the abuse limit; and the in-flight ceiling refusing at capacity and recovering by itself — all of it restored and
digest-verified afterwards.

**Permanent verification.** `.github/workflows/verify-u01.yml` now runs both contact gates on `ubuntu-24.04` and `windows-2025`
unconditionally, runs the module-extensibility gate that had never been wired, and runs two new hermetic contract tests.
`tests/deployment/u05-lifecycle-contract.test.mjs` reads the runners, the workflow and the manifest and fails if either gate stops
being executed, becomes conditional, loses one of its named assertions, selects the provider transport, names a provider endpoint,
configures a provider credential, stops restoring the presentation from its captured bytes, or starts writing the committed Page
content. Wiring the module-extensibility gate — which had never run in CI — exposed exactly the failure it guards: it launches Chromium and
had no browser pin, so it failed on a clean runner. The pin is now declared on the step and asserted by the contract test, which is
the general rule: a browser-driven gate without the installation the workflow made is a gate that only passes on a developer`s
machine. `tests/deployment/u05-diagnostics.test.mjs` runs the operator report with a synthetic installation and fails if a recipient,
sender, domain, token or URL appears in its output.

**Safe operator diagnostics.** `src/core/contact/uno-contact-answers.ts` is now the single closed vocabulary of endpoint answers, with
the HTTP status and meaning of each, and the route is typed against it. `pnpm report:contact` prints that vocabulary, the declared
bounds and this installation's state — forwarded-header trust and why, the Site and Page the form is enabled for, the selected
transport and whether it transmits, the usability of the private policy, the in-flight ceiling — and then answers whether a form
would be presented. It opens no socket, reads no request and prints no address, token or URL.

**One new operator knob, bounded.** `UNO_CONTACT_MAX_IN_FLIGHT` declares the per-process in-flight ceiling within `1`..`256`
(default 24); an unusable value falls back to the default, so a mistake can only make the endpoint stricter. The lifecycle gate
lowers it to one to prove the refusal and the recovery deterministically.

**Verification at this commit.** Unit **1,726**; architecture **47**; boundaries 124 files / 349 edges, **0 violations**; `tsc`,
ESLint and `next build` clean. Gates: published HTTP + browser **1,388**, U03 HTTP **135**, three-Site **181**, JSON slice **478**,
consent **997**, distribution **195**, extension **26**, enabled states **71**, request integrity **38**, lifecycle contract **6**,
diagnostics contract **3**, trace OK, function inputs clean, readiness PASS, baseline **4**.

**Remaining limitations.** Abuse protection is still **process-local** and is described that way everywhere: N concurrent instances
permit up to N× the burst, a restart starts empty, and no shared limiter is provisioned. Delivery is off in normal production and
distribution; the Resend and webhook adapters remain unexercised against a real provider, which is `R1`'s work.

## Migration C3 — request integrity, bounded handling, abuse protection and attempt identity

**Outcome.** The contact boundary now establishes its own integrity before it reads a byte, bounds every resource it touches,
refuses to present process-local limits as distributed protection, and names each authorised attempt with an opaque
identifier instead of a hash of what the visitor wrote. Delivery remains off; nothing was transmitted.

**Request integrity is one pure module.** `src/core/contact/uno-request-integrity.ts` answers four questions and nothing else.
The media type is compared **exactly** — `application/json`, optionally `charset=utf-8` — so `application/jsonp`,
`application/json-patch+json`, `application/ld+json` and `charset=latin1` are refused instead of being decoded as JSON. Trust is
*derived from the deployment*: `VERCEL=1`, or an operator's explicit `UNO_TRUST_FORWARDED_HEADERS=1`, and otherwise **no
forwarded header is read for identity at all**. That last clause is the security fix: previously a client could rotate
`x-forwarded-for` to obtain a fresh bucket per request, so the limiter was optional in practice. The `Origin` must parse, be
http(s) and name the host the request actually arrived on; `Origin: null` is refused.

**Claims cannot be confused, and `null` is not an omission.** The three routing claims are now a tagged union
(`omitted`/`malformed`/`supplied`) rather than `string | null | "malformed"`, so a legitimate claim whose text is literally
`malformed` can never collide with the internal marker. An explicit `"siteId": null` is a supplied claim that says nothing and is
refused as `contact:claim-malformed`; only an absent key is an omission.

**Bounded handling.** `src/core/contact/uno-request-body.ts` reads at most 8 KB and at most 5 s, refuses from a declared length
without reading when it can, decodes strict UTF-8, and cancels plus releases the reader exactly once on every path. `408` is
returned for a body abandoned at the deadline, `413` for an oversized one, and a disconnected caller is never processed on its
behalf. The field contract additionally refuses unpaired surrogates (`contact:invalid-encoding`): JSON can spell them and UTF-8
cannot carry them, so the platform would silently substitute U+FFFD between validation and transport.

**Abuse and concurrency, with the scope in the type.** The limiter gained a reason (`spent` | `saturated`) and a saturation rule
that evicts only a bucket that has fully refilled; when none is idle it refuses the unknown caller rather than manufacturing room,
which closes the key-rotation bypass the previous eviction policy allowed. A new `createUnoContactConcurrencyGate` caps 24
in-flight enquiries per process and refuses at the ceiling instead of queueing. `UnoAbuseLimiter.scope` is `"process"`, so no
code — and no document — can call this distributed: N instances permit up to N× the burst and a restart starts empty. A shared
limiter would need shared infrastructure; none was provisioned, no credential is read, and `src/core/ports/uno-abuse-limiter.ts`
is the seam where one would report `scope: "shared"`.

**Opaque attempt identity.** The FNV key derived from Site, form, route, address and message lengths is gone. Each authorised
attempt is named by `crypto.randomUUID()` from the platform generator, minted only after every refusal and carried verbatim into
the composition (`attemptId`) and onto the one transport attempt. Two people who write the same words — or the same lengths — are
two attempts. A generator that fails or returns a malformed value refuses the attempt (`unavailable`) rather than inventing an
identifier, and there is still no retry, no queue and no cross-instance exactly-once claim.

**Verification.** Unit **1,715** (up from 1,681, including new suites for request integrity, the bounded reader, the concurrency
gate and the attempt identity); architecture **47**; boundaries 123 files / 348 edges, **0 violations**; `tsc`, ESLint and
`next build` clean. Deployment gates: published HTTP + browser **1,388**, U03 HTTP **135**, three-Site **181**, JSON slice
**478**, consent **997**, distribution **195**, enabled states **54**, and the new `scripts/verify-u05-request-integrity.mjs`
**33/33** — exact media types, origin decisions, both trust modes (a forged address buys nothing unproved; distinct trusted
callers are isolated), oversized declared and streamed bodies, an interrupted body that blocks nobody and is never accepted, the
concurrency ceiling refusing at capacity and recovering by itself, the spent and saturated limiter with retry hints, and two
identical enquiries both accepted.

**Two verified limits worth stating.** An interrupted request cannot be answered on its own connection: the HTTP layer withholds
the response until the body it is parsing completes, so the `408` is proven at unit level (with a real stalled stream and a real
cancellation) while the gate proves the operational consequence — no acceptance, no blocking, full recovery. And the concurrency
ceiling is per process, like the limiter.

**Remaining deficiencies.** Distributed abuse protection is still not provisioned (deliberately, and documented as such); the
Resend adapter is untouched with delivery off; the wider enabled-state integration and final hosted pipeline coverage remain
`C4`.

## Migration C2 — the four-field enquiry contract and its accessible localised interface

**Outcome.** The approved enquiry contract is complete end to end — Name, Email, Subject, Message — declared once in the
Page's own document and read by the renderer, the endpoint and the composer. The interface is accessible, localised by the
proven locale and truthful about the offline demonstration. Delivery remains off; nothing was transmitted and no provider
was activated.

**Form authorisation includes the private policy.** The shared eligibility chain gained one step after the transport: the
validated private delivery policy. A transport with no usable policy has nowhere to deliver, so the renderer hides the form
and the endpoint answers `unavailable` with the policy's own reason. `evaluateUnoContactEnablement` now carries
`delivery: "configured" | "invalid"`, and both entry points read it from the same place. The equivalence grid grew to
**1,296** combinations and still proves render and submit agree on `kind`, `reason` and `outcome`.

**Omission and malformation are different answers.** The optional Site claim may be left out and the served identity supplies
it; a Site claim that is *supplied* and unreadable (`"MAIN;DROP"`, `42`, an object) is refused as `contact:claim-malformed`
rather than being read as absent, so a client cannot probe the endpoint by sending garbage. The Page and form claims remain
required, so omitting one is a mismatch.

**The contract is the declaration.** `interaction.contact` now carries the four approved fields, and a selection must be a
subsequence of them or is refused at document validation (`document:invalid-props`). A module that selects no field declares
no form: it renders the honest notice with no controls, which is what the committed family sample relies on. The declaration
travels through the publication port as `fields`, so `validateUnoContactSubmission` requires exactly the fields the visitor
was shown, refuses a field the form did not offer (`contact:undeclared-field`) and a missing one (`contact:missing-field`).
The committed Home Page now declares `home-enquiry` with the four fields; no other committed Page changed.

**Composition stays server-composed and injection-proof.** The visitor's subject reaches the *body* as `Subject:` and the
*mail subject* only through a server-composed string — Site name, the folded single-line subject, the Page — bounded to 160
code points. There is exactly one subject, one recipient list, one sender and at most one `Reply-To`, so a second of any of
them cannot exist. A line break in a single-line field is refused; an interior tab is accepted and folded.

**Accessibility and localisation.** Four bound labels in the approved order, a hint per control, `aria-invalid` plus a
per-field error sentence named by `aria-describedby`, form-scoped unique ids (`uno-contact-form-<formRef>-<field>`), a
`role="alert"` summary that lists each problem as a link to its field and receives focus, and a polite live status region
that receives focus for every other outcome. `data-outcome` distinguishes every closed answer, and `accepted-not-sent` says
in words that the demonstration did not send a message while `accepted` says only that the mail service took it, with receipt
unconfirmed. The copy table gained `labelSubject`, `summaryHeading` and `fieldTooLong`, complete in English and Spanish.

**Verification.** Unit **1,681**; declared architecture **47**; boundaries 119 files / 345 edges, **0 violations**; `tsc`,
ESLint and `next build` clean. Deployment gates: published HTTP + browser **1,388**, U03 HTTP **135**, three-Site **181**,
JSON slice **478**, consent **997**, distribution **195**, published baseline **4**, trace OK, function inputs clean,
readiness PASS, extension **26** (re-run after the commit, because that gate requires a clean tree).

**The enabled-state gate is repaired, not weakened.** `scripts/verify-u05-enabled-states.mjs` now drives the **committed**
Home Page — no content is rewritten — through the production build and Chromium with `UNO_CONTACT_TRANSPORT=offline`, and
passes **54/54**: the off state and its read-only controls, the four labelled fields in order with unique scoped ids and the
expected tab order, the empty-submit summary with focus and per-field errors, a local mailbox refusal that asks the endpoint
for nothing, an authorised enquiry reported as `accepted-not-sent` and never as delivered, six endpoint-level refusals
(malformed mailbox, empty subject, control character, unknown field, foreign form, supplied-but-malformed Site), a Page with
no form, an unusable policy that hides the form and answers `unavailable`, a form placed on another Page, five accepted and
the sixth limited, no cookie, neither configured address in the HTML or scripts, and byte-identical restoration of the
presentation. The one published-gate assertion this contract invalidated was re-pointed at a Page that genuinely declares no
form, so it still proves the same property.

**Remaining deficiencies.** The four-field interface ships with the fields a Page declares; the wider enabled-state
integration and the final hosted pipeline coverage remain `C4`. Distributed abuse protection is still the process-local
limiter, and the Resend adapter is untouched, with delivery off. The contact diagnostics still have no rendered or operator
surface beyond the serving facts and the gates.

## Migration C1 — the SIMPLE enquiry use case and one shared authorization

**Outcome.** The enquiry transaction now has a proper hexagonal shape: one application use case owns it, three inward-owned
ports hide the outside world, the HTTP handler only does HTTP, and rendering and submission evaluate one eligibility chain.
Delivery remains off, no provider was activated and no message was transmitted.

**Residual governed fact corrections.** `resolveUnoPageFacts` reports five outcomes — `absent`, `withdrawn`, `unusable`,
`resolved`, `refused`. `unusable` is the state that used to vanish: a branch authored a value the governed contract cannot
restate, so the bridge's `unadopted` diagnostics are returned instead of an empty answer. `withdrawals` now travels on
`resolved` as well, so a Site that withdraws one number while another stays published still says what it withdrew. Both are
proved in `uno-governed-public-contact`. Ambiguity finally has a voice: `inspectUnoPublicContact` returns closed,
value-free diagnostics (`contact-facts-none`/`-withdrawn`/`-unusable`/`-unexposed`/`-refused`/`-ambiguous` with channel
names only), which `readUnoServingContactFacts` exposes and the committed starter reports as empty. No new interface, no
value, no fact id, no owner. `brand.name` and `contact.name` are untouched.

**The use case** (`src/application/submit-uno-contact-enquiry.ts`). Claims, publication, declaration, enablement,
authorization, field validation, composition, the private policy and exactly one send — in that order, with every refusal
returning before the next step. It imports no framework, no request, no environment and no provider; everything arrives
through `src/core/ports/uno-enquiry-ports.ts` (publication, enablement, delivery). The handler
(`src/app/api/contact/route.ts`) now decides media type, origin, limiter and body bound and then maps the closed outcome to
a status: 202/202/400/413/409/403/503/502/504. `src/config/uno-contact-enquiry.ts` is the composition root, because the
boundary gate forbids `src/composition` from seeing the application layer at all.

**One shared authorization.** `evaluateEligibility` is the single ordered chain (served → public → declared → Site enabled
→ form enabled → placement → transport), called by both `authorizeUnoContactRender` and `authorizeUnoContactSubmission`,
which additionally compares the three claims first. `uno-contact-enablement.ts` derives `site`/`form`/`placement` once, and
both the renderer and the use case use it. An allowed submission binds a **complete** identity: Entity, Facet, Site, Page,
representation, publication and form reference. The reconciliation has teeth: a served but non-public Page now hides its
form, because a submission from it would be refused, and the renderer asks one question (`formAuthorized`) instead of
re-deriving three.

**Private delivery independence, structurally.** The enquiry path no longer reads the public contact projection at all —
the publication port returns only identity and the declared form reference, and the enablement port reads the operator's own
declaration, policy and transport. A `mailto:` cannot enable a form; a form cannot publish an address; a fact cannot change
a recipient. The delivery port re-reads the transport selection and refuses a mismatch rather than sending through another
adapter, so exactly one authorised attempt happens, with no queue, retry, fallback or store.

**Verification.** New `tests/unit/uno-contact-enquiry.test.ts` (**23 cases**) drives the use case through fake ports: the
accepted envelope, honest offline acceptance, both Reply-To policies, transport refusal/unavailability/ambiguity/throw,
every claim failure, Site and Page isolation, enablement and placement, the policy refusal before any send, the field
contract, and the independence of recipients from the payload. New
`tests/unit/uno-contact-authorization-equivalence.test.ts` enumerates all **648** combinations of the seven eligibility
inputs and proves render and submit agree on `kind`, `reason` and `outcome`, plus "a claim never widens eligibility" and
the non-public-Page fix. Whole tree: unit **1,671**; declared architecture **47** (two new core files declared); boundaries
119 files / 341 edges, **0 violations**; `tsc`, ESLint and `next build` clean. Deployment gates: published HTTP + browser
**1,388**, three-Site **181**, JSON slice **478**, consent **997**, distribution **195**, published baseline **4**, trace
OK (10 project entries), function inputs clean, readiness PASS.

**Integrated evidence through the real lifecycle, with delivery OFF.** With the operator's declaration enabled for
`foundation/main` on `components` and `UNO_CONTACT_TRANSPORT=offline`, the production build rendered the form, and a real
HTTP submission carrying the Page's own form reference and the served path was answered `202 accepted-not-sent` — accepted
by the offline demonstration, nothing transmitted. Foreign form and Site claims answered 403 as themselves, a Page with no
form answered 409 `off`, an unknown field answered 400, a submission with no Page claim answered 403 before the authority
was consulted, and the committed document was byte-identical afterwards (11/11 checks).

**Remaining deficiencies.** `scripts/verify-u05-enabled-states.mjs` cannot pass: it predates the four-field form, never
declared the operator's enablement and never configured a delivery policy, so it is stale rather than failing; it is not in
CI and rewriting it belongs to the enquiry-interface increment. The four-field interface, distributed abuse protection and
the Resend adapter remain subsequent migrations, and the contact diagnostics still have no rendered or operator surface
beyond the serving facts and the gates.

## Migration P3 — the governed public contact projection

**Outcome.** The scalar public contact path is gone. A served Page's public contact destinations are now projected from the
governed facts of that Page's qualified branch — both telephone and mailbox — and reach the document through the same
generic application-link mechanism that already existed, with an explicit way to name which fact is meant.

**Complete resolution outcomes** (`src/application/resolve-uno-page-facts.ts`). `absent`, `withdrawn`, `resolved` and
`refused` are now four distinct results. `withdrawn` exists because a branch whose every fact was suppressed is a
deliberate state, not an empty one: it carries the qualified suppression record — `factId`, `suppressedPath`, `by` — or, on
the compatibility path, the scalar key and the owner whose `null` withdrew it. Every outcome that produced a fact set also
carries `unadopted`, so the bridge's closed reasons for a value it cannot restate (a national number with no canonical
form, an address that is not a mailbox) survive to the caller instead of vanishing.

**Connect projects governed facts** (`src/application/project-uno-public-contact.ts`, `src/connect/public-contact.ts`).
The projection resolves the served Page's branch from its **qualified identity including the locale**, asks the contract's
own `inspectUnoPublicFacts` which facts are eligible (public **and** granted `publicContact`), and translates each into a
Connect method carrying its qualified `factId`, declaring owner and extension. A scalar installation reaches the same
function through the bridge, so there is exactly one projection and one publication mechanism. Connect keeps every distinct
eligible fact, reports `ambiguous` per channel, and `primaryPublicContactHref` answers `null` rather than choosing. Its
method bound is now sixteen — the exact sum of the contract's eight telephones and eight mailboxes — so a bound can never
silently drop an authored fact.

**Both channels through the generic link mechanism** (`src/core/links/uno-application-link.ts`,
`src/core/page-document.ts`, `src/composition/uno-application-links.ts`). Two application keys are composed:
`public-contact-email` and `public-contact-telephone`. A document may now select a fact explicitly —
`{ reference: "applicationLink", key: "public-contact-telephone", fact: "entity:…#reception" }` — validated as a
well-formed qualified fact id, passed to the resolver as an opaque selector, and answered only if the projection holds it;
without a selection a channel answers only when it holds exactly one eligible fact. The application-link boundary admits a
`tel:` destination **only** as a resolver's answer and only in the closed shape `tel:+<digits>` with at most one
`;ext=<digits>`; `classifyAuthorDestination` still refuses every authored `tel:`, so the authoring contract is unchanged.
An extension travels as the registered `;ext=` parameter, and an extension on a mailbox is `malformed`.

**Authored compatibility and the committed migration** (`deployment/efs/manifest.json`,
`deployment/efs/content/home.en-001.json`, `scripts/uno-published-baseline.mjs`). The demonstration declaration moved from
the scalar `contact.email` property to a governed fact (`hello`, public, granted `publicContact`) with no change to its
public meaning, and the telephone channel joined it (`reception`, public, granted) with a `Call the team` list item on the
Home Page. The baseline now proves the Entity's facts semantically — the same refs, values, exposures and grants, and no
extra kind — with mutation cases for a lost grant, a fact flipped to internal, a withdrawn telephone fact and an
undeclared fact kind. Eleven mutations, all refused.

**Verification.** New `tests/unit/uno-governed-public-contact.test.ts` (**19 cases**): five-level inheritance,
suppression, withdrawal provenance, internal facts never described, explicit selection, several eligible facts left inert,
extensions, a canonical-but-unusable number, an unaccepted manifest, an extension on a mailbox, a non-public publication,
Site and locale isolation, the document's selection validation, and the composed serving seam over the committed
authority. Updated `uno-connect-contact` (**17**) and `uno-application-links` (**7**) for the governed gate and the closed
telephone literal. Whole tree: unit **1,638**; declared architecture **47**; boundaries 115 files / 328 edges,
**0 violations**; `tsc`, ESLint and `next build` clean. Deployment gates: published HTTP + browser **1,388** (including 147
browser checks), three-Site **181**, JSON slice **478**, consent **997**, distribution **195**, published baseline **4**,
readiness PASS, trace and function inputs clean, module extension **26**.

**Real-lifecycle evidence.** The committed starter serves
`<a class="uno-json-list-link" href="mailto:hello@example.com" rel="noreferrer noopener">` and
`<a class="uno-json-list-link" href="tel:+41441234567" rel="noreferrer noopener">` on `/en-001`, and a real Chromium run
confirmed both anchors (authored labels, `noopener`, keyboard focus, no private fact anywhere in the document). The gate
that proves the committed starter now asserts one authorised destination per channel, the closed telephone literal, and
the absence of any unpublished fact.

**Remaining deficiencies.** An ambiguous channel is reported internally (`ambiguous`, a `null` destination) but no
author-facing surface lists it: the author learns of it from a test or a gate, not from a dashboard. `brand.name` and
`contact.name` still have no governed kind. `scripts/verify-u05-enabled-states.mjs` is stale relative to the contact
**form** — its expected field set predates the current form, and it never declared the operator's form enablement — so it
cannot pass; it is not part of CI, it concerns the enquiry surface rather than the contact facts, and repairing it belongs
to the SIMPLE/Resend work.

## Migration P2 — governed properties in the authoring and serving lifecycle

**Outcome.** Governed contact facts now have unambiguous identity across the complete EFS hierarchy, are authored and
validated at all five tiers, and are resolved for the Page being served — without gaining any publication authority and
without changing what the committed installation publishes.

**Qualified identity** (`src/core/efs/property-facts.ts`). P1's `<level>:<owner>#<ref>` was ambiguous the moment two
branches reused a child id: a Page id is unique inside its Site, a Site id inside its Facet, a locale inside its Page. The
id is now the **whole branch** — `entity:<e>/facet:<f>/site:<s>/page:<p>/representation:<locale>#<ref>` — parsed only when
it is contiguous from the Entity (`isUnoFactPathPrefix` is the single prefix comparison). Suppression therefore names one
fact in one branch, `suppressed`/`by` record both qualified branches, and an id `idLength` bound of 384 documents that a
qualified id spells out every tier.

**Effective uniqueness.** After suppressions, resolution now refuses two facts of one kind that share a canonical identity
across the *whole inherited set* (`fact:conflicting`), where P1 refused that only inside one authored list. The remedy is
an explicit suppression, never a silent pick.

**Authoring** (`src/core/efs/manifest-graph.ts`). An optional `facts` bag is accepted at Entity, Facet, Site, Page and
representation, validated by the fact contract and mapped onto five closed graph codes that keep the category an author
needs (`fact:invalid-bag`, `fact:invalid-declaration`, `fact:duplicate`, `fact:unauthorized-exposure`,
`fact:competing-authority`). The **compatibility policy** is applied per branch: scalar `contact.phone`/`contact.email` and
governed facts may not both claim contact authority in one Entity → … → representation path, so the graph refuses rather
than letting either mechanism win; `brand.name`/`contact.name` are labels and stay valid beside facts, and sibling branches
remain independent. Nothing is discarded: every scalar manifest — including the committed one — still validates and still
resolves exactly as before.

**Lifecycle** (`src/application/resolve-uno-page-facts.ts`, `plan-uno-published-page.ts`). `resolveUnoPageFacts` locates
the served Page by its fully qualified identity, then returns `absent`, `resolved` (with `source: "governed"` for an
additive resolution or `source: "scalar"` for the compatibility adoption, plus per-tier authoring provenance) or `refused`
with a closed reason. The accepted plan attaches it as `facts`, and only when the branch authored something, so an
installation that authors no contact property keeps its exact plan shape. Resolution runs **after** the Page's
`publication` declaration and the delivery plan have accepted: a refusal is reported beside a Page that still serves, a
draft Page with facts is still refused, and Site/locale isolation holds because the identity *is* the branch.

**Verification.** New `tests/unit/efs-manifest-facts-authoring.test.ts` (**8 cases**) and
`tests/unit/efs-governed-page-facts.test.ts` (**14 cases**, including the real planner over a committed fixture manifest
and over the committed installation), plus the P1 suite extended to qualified identity (**40 cases**). Whole tree: unit
**1,616**; declared architecture **47**; boundaries 115 files / 326 edges, **0 violations**; `tsc` clean; ESLint clean;
`next build` clean; 22-module consent **997**; extension **26**; published HTTP **1,386**; JSON slice, published baseline,
trace and function inputs clean; distribution **195** (two clean-room installations); readiness PASS.

**Deliberately not done** (P3): the public contact projection still reads the scalar resolution, the committed manifest's
`contact.email` is therefore still scalar, and no Connect, Resend or presentation work was touched.



**Outcome.** The approved additive fact architecture exists as a typed, framework-free contract, with the scalar cascade
reconciled to it through an explicit compatibility bridge rather than a rewrite that changes what installations publish.

**Typed fact contracts** (`src/core/efs/property-facts.ts`, new). Two kinds (`phone`, `email`); a stable owner-scoped id
`"<level>:<owner>#<ref>"` that embeds the declaring owner, so a descendant can never re-declare or hijack an ancestor's
fact; canonical E.164 (`+`, 1–15 digits, non-zero leading) with an optional separate 1–8 digit extension and a bounded
plain label (≤ 40 code points, no control characters); explicit `exposure` (`internal` default, `public`) with a separate
named-surface grant (`publicContact`) that a public fact may or may not carry; declared bounds (≤ 8 per owner per kind, ≤ 8
suppressions per owner, ≤ 8 effective phones, ≤ 8 effective emails, ≤ 5 levels). Refusals are one closed vocabulary:
unreadable, invalid bag/key/declaration/ref/phone/extension/email/label/exposure/id/ancestry, `unauthorized-exposure`
(a grant on a non-public fact), `duplicate` (repeated ref or suppression), `conflicting` (two declarations with the same
canonical identity at one owner), `too-many-facts`, `too-many-suppressions`, `invalid-suppression`, `unknown-suppression`.

**Additive inheritance** (`resolveUnoFactAncestry`). A contiguous five-level chain (a gap is `fact:invalid-ancestry`, the
same positional rule the scalar contract uses). Per level: suppressions are applied to what was inherited — an id must
name a fact an **ancestor** declared, and an unknown id is refused rather than ignored — then the level's own facts are
added beside it. Facts keep their id, ref, owner and fields throughout; `status` is `declared` at the last level and
`inherited` above it; order is deterministic and the result is deeply frozen. Nothing is merged, nothing is overwritten,
and siblings are never combined. `suppressed` records every withdrawal with both owners. `inspectUnoPublicFacts` reports
`none`, `one` or `many` and **never selects** among several public facts.

**Compatibility** (`src/core/efs/property-facts-compat.ts`, new). `adoptUnoScalarProperties` restates a *scalar
resolution* (never a pile of declarations) as governed facts, preserving the scalar origin as the owner, the grant as the
grant and the scalar status verbatim; a `+`-prefixed display number is normalised once, here, by removing separators and
re-applying the strict E.164 check, while a national number is reported as unadopted rather than given a country code the
author never wrote. `src/core/efs/properties.ts`, the manifest graph and the Connect projection are untouched, so every
currently valid authored value keeps its observable meaning.

**Not treated as equivalent.** The suite proves the difference on the same authored data: a phone at the Entity and
another at the Site yield one value under the scalar cascade and one adopted fact, but two facts — and `many` public —
under the governed contract. Adoption restates a result precisely because converting declarations would silently change
what an installation publishes.

**Verification.** New `tests/unit/efs-property-facts.test.ts`: **39 cases** — canonicalisers, ids (build, parse, every
level, malformed), bag refusals one per literal, hostile input (hole, accessor refused without invocation, non-plain
prototype), additive inheritance, suppression (including self-level and descendant refusals), the eight-fact bound with
the suppression that makes room again, public inspection (`none`/`one`/`many`, public-without-surface), the value
projection, and the compatibility bridge including the non-equivalence proof. Whole tree after the increment: unit
**1,593**; declared architecture **47**; boundaries 114 files / 320 edges, **0 violations**; `tsc` clean; ESLint clean.
`src/core/efs/uno-presentation.ts` now exports `isUnoDisplayText` so the fact labels and the presentation contract share
one definition of plain display text instead of drifting apart.

**Deliberately not done** (next increment): manifest authoring of governed bags, the public-contact projection reading
`inspectUnoPublicFacts`, a governed kind for `brand.name`/`contact.name`, and any Connect or delivery work.



Both hosted jobs failed at `Run production HTTP and browser (U03 published Pages, restored afterwards)` with:

```text
FAIL  DURABLE_FAMILY_SOURCE the appended sections are the composer's own output
verify-u03-published-http: the durable family source proof failed; no build was attempted.
verify-u03-published-http: 68 passed, 1 failed
```

The durable Page is deliberately never rewritten (`UNO-WO-123 / R06`), so it still carries the *historical* Features outline — a `layout.stack` wrapper with an authored level-2 heading, a plain prose lede and an ordinary `layout.grid` of `itemSemantics: "list"` stacks — while the adapter now composes the accepted native `layout.grid` **features** node (`UNO-WO-125 / R05`). The unit suite and the C2 evidence knew that three sections differ; the production verifier still permitted only two:

```text
committed vs composed differing ids: ["family-5-gallery","family-15-cards","family-16-features"]
verifier permitted:                  ["family-5-gallery","family-15-cards"]
```

Reproduced with the real gate before any edit (log above), and independently with a differential probe over the real composer and the committed bytes. The defect was a stale allow-list in one production predicate, not a fault in the Features implementation, the durable Page or the composer.

## Exact changes

- `scripts/u03/durable-features-equivalence.mjs` (new): one pure comparator, `featuresEquivalenceDelta`, deciding eight load-bearing clauses between the historical wrapper and the native node — stable identity and module pairing; representation (three committed children, authentically childless native node whose empty consumer list is non-enumerable); authored heading and its level 2 on both sides; authored lede with no invented Markdown declaration; authored column intent; unit count, order and titles against the level-3 title contract; absence of body, bodyMarkdown, icon, meta, image, action and surface; and closed authored key sets on both sides, so a dropped field and an extra field both fail.
- `scripts/verify-u03-published-http.mjs`: the appended-section predicate now permits exactly the three representation differences and still requires every other appended section to be byte-identical; a new semantic check credits Features only when the comparator holds **and** the composed node is recognised as a native features grid; a second check requires the composed node to be childless and to survive the strict Page reader round-trip; the served-HTML phase now pins the Features family to its authored heading, lede and three unit titles in order and requires the native icon treatment to be absent.
- `tests/deployment/u03-durable-features-equivalence.test.mjs` (new): 38 assertions over the real fixtures. One test pins the baseline as eight true clauses; one refuses a missing node; 36 mutation cases each require a named clause to fail after altering, dropping, adding or reordering units, altering headings, levels, lede or columns, inventing an icon, body, meta, action or surface, crossing a module or id, authoring a native `children` list, adding a wrapper child, adding a wrapper prop, or dropping the committed grid.
- `tests/deployment/u04-22-module-consent.test.mjs`: the hermetic guard now requires the new labels, the comparator import and call, the reader acceptance, the childless requirement and the served icon refusal, and its neutering list proves each clause is load-bearing.

## Security

A fresh full-graph audit reported one moderate development-only finding absent from the earlier record: `GHSA-g3hv-75wg-m249` on `minimatch` (`>=7.0.0 <11.0.1`), reachable only through `@typescript-eslint/*`. A patched range is published, so the repair was adopted instead of waived: `@typescript-eslint/parser` and `typescript-eslint` moved 8.72.2 → 8.74.0, which depends on `minimatch ^11.0.1`. No override, no suppression and no waiver was added. `pnpm audit` now reports **no known vulnerabilities** on the unfiltered graph; the production audit was already clean. The retired picomatch disclosure is preserved as history in `pnpm-workspace.yaml`; it was never repaired, only retired from the reported graph. The review date 2026-12-18 needed no extension because nothing was extended.

## Executed verification (local, Node 26.13.1, pnpm 11.6.0)

| Gate | Result |
| --- | --- |
| `pnpm install --frozen-lockfile --ignore-scripts` | clean |
| `pnpm audit --prod --audit-level high` / `pnpm audit --audit-level high` | clean / **no known vulnerabilities** |
| Node 26, security-floor, brand-copy and exception suites | 31 pass; exception guard ACCEPTED |
| Bootstrap | 19 tests, scaffold verifier OK |
| Architecture | 47 pass |
| Lint / typecheck | clean, no suppressions |
| Unit | 1427 pass, 36 files |
| Deployment suites | **388 pass, 0 fail** (349 + 38 new equivalence + 1 minimatch repair) |
| U04 JSON vertical slice (test + production HTTP/Chromium) | pass, byte-exact restoration |
| Production build / bounded trace | compiled, zero warnings; only declared inputs ship |
| U01 production HTTP | OK |
| U03 locale and discovery refusals | OK |
| U03 published Page HTTP + Chromium | **1005 pass, 0 fail** (was 68 passed / 1 failed before the build) |
| U03 fixture transaction | 28 pass; fixtures restored byte-exactly |
| Multi-Site contract + HTTP | pass; two-phase restoration byte-exact |
| U04 22-module and consent gate | **969 pass, 0 fail** |
| Closure oracle (unchanged) | C2 reproduced: `U04_PARITY=15/17`, `U04_PROXY=57/59`, `PARITY_FEATURES=PASS`, `PARITY_CARDS=PASS`; closed interim still 14/17 and 56/59 |
| Deployment readiness | PASS, `VERCEL_NOT_DEPLOYED_BY_AGENT` |

## Checkpoint D earned — all seventeen families

The same unchanged evaluator, fed only evidence this run executed, now credits **every** family and returns `U04_PARITY=17/17`
and `U04_PROXY=59/59` under the declared **D** checkpoint, with `PARITY_ACTIONS=PASS` and `PARITY_CONTACTFORM=PASS`. `actions`
and `contactForm` each earned seven dimensions:

| Dimension | `actions` | `contactForm` |
| --- | --- | --- |
| source | Composed `content.actions` with two authored same-document targets, frozen props, ids unchanged | Composed `interaction.contact` with props exactly `{}`, reference validated then discarded |
| reader | Strict reader re-accepting both targets from serialized JSON | Strict reader re-accepting the empty node |
| renderer | Served `<ul class="uno-json-actions">` of two `<li>` and two native `<a>`, authored order, no control | Served `<section class="uno-json-contact">` with only the fixed OFF line, no control or echoed reference |
| http | Accepted production response that delivered the list | Accepted production response that delivered the notice |
| browser | Chromium at 390 and 1280: exactly two reachable same-document links | Chromium at 390 and 1280: visible inert notice plus same-document navigation that reaches it |
| refusal | Seven closed refusals: external, mail and site-route destinations, unknown target, nested target, unknown field, empty label | Six closed refusals: missing acknowledgement, mismatched reference, non-`delivery-off` mode, unacknowledged reference, donor delivery field, invalid grammar |
| rights | Ledger row source identity under the ledger's Apache-2.0 donor declaration | Same provenance chain |

The C2 row (15/17, 57/59), the Cards interim (14/17, 56/59) and every earlier checkpoint stay reproduced as history. The
`features` rights predicate was tightened from a case-insensitive `MIT` match — which "limit" could satisfy — to the ledger's
real chain: the row must name its `page-document.ts` donor provenance and the ledger must declare the donor licence.

Contact remains presentation-only: delivery is switched off, no provider, recipient, credential or submission path exists.

## Hosted CI at the corrected head

`1485354` was pushed non-force (`58ac18c..1485354`) and every check run at that exact SHA completed successfully:

| Check run | Status | Conclusion | Completed |
| --- | --- | --- | --- |
| `verify (ubuntu-24.04)` | completed | **success** | 13:19:35Z |
| `verify (windows-2025)` | completed | **success** | 13:21:06Z |
| `verify (windows-2025)` (bootstrap) | completed | **success** | 13:16:15Z |
| `verify (ubuntu-24.04)` (bootstrap) | completed | **success** | 13:16:04Z |


## Authorization and outstanding work

- `1485354` is pushed and green on both hosts. This increment (the D row and its guard) is local only; a further push needs
  separate Owner authorization.
- U04 remains **OPEN** on its non-family obligations, which family parity does not satisfy: one coherent presentation shell,
  accessible responsive navigation and public Page locale behaviour, keyboard access and visible focus, semantic markup,
  contrast and dark-mode and reduced-motion behaviour, the 320/390/768/1280 matrix, owned-asset licensing boundaries,
  validated configuration and fail-closed behaviour, and the absence of unauthorised publication or data exposure.
- Independent acceptance is the Chief Master Architect's; this report does not self-accept or self-close the stage.


## U04 presentation shell — requirement to evidence

The Owner's eleven exit obligations were audited against the implementation and the executing gates. Two genuine gaps were
found and corrected, in that order: the **published** shell had a `<main>` with no `id` and no skip affordance (they existed
only on the demonstration route), and it had no cross-Page navigation. Everything else was already implemented and is now
backed by executed readings rather than by the existence of a test.

| Requirement | Implementation | Executed evidence |
| --- | --- | --- |
| One coherent shell | `src/app/(site)/[...segments]/layout.tsx` (one `<html lang>`), `page.tsx` (skip link, header, one `<main id="main">`), one stylesheet | U04 gate 320/390/768/1280: exactly one main landmark, one skip anchor first in the body, overflow 0 |
| Accessible, responsive navigation | `planUnoSiteNavigation` + `deployment/site.config.json`, rendered as `header > nav[aria-label] > ul > li > a` | Published gate: 324 `SHELL_NAV` readings — order, authored labels, destinations, `aria-current`, keyboard reach with the token ring, four widths, no overflow |
| Public Page navigation and locale | Serving composition, canonical/`hreflang`/`x-default`, alias redirect, 404 boundaries | Published gate: each Page declares its authored language; x-default only where authored; sitemap and robots agree; Multi-Site gate byte-exact; no destination outside the served Page's locale |
| Keyboard operation and visible focus | Global `:focus-visible` 3px token ring; disclosures, tabs, modal, table scroll and every nav destination | U04 gate: skip link is the first Tab stop, becomes visible, ring is 3px solid `--uno-focus`; Enter lands on `#main`; published gate: every nav destination is a Tab stop with the same ring |
| Semantic markup and interactions | One `<main>`, one `<h1>`, native `ul/ol/figure/details/blockquote/table` and `nav/ul/li/a` | U04 gate: 17 family ids in order, unique ids, level-3 outlines, native disclosures, table scopes |
| Colour contrast, light and dark | Tokenised palette with `prefers-color-scheme: dark` | U04 gate: measured WCAG ratios at four widths — light and dark, body ≥ 4.5:1, large ≥ 3:1 |
| Reduced motion | `@media (prefers-reduced-motion: reduce)` clamps transitions and motion modules | 16-case matrix (four widths × two schemes × two motions), the dark/reduced family loop, and the nav present under dark+reduce |
| Responsive 320/390/768/1280 | Fluid shell, no fixed widths, wrapping navigation | `MATRIX_WIDTHS` matrix and `SHELL_NAV_WIDTHS`: zero horizontal overflow in every case |
| Owned-asset confinement and licensing | Owned-media policy, four zones, binding ceilings, ledger provenance | U04 gate: 4/4 zones, 22/22 modules, owned locators only; ledger rows record donor source and Apache-2.0 |
| Validated configuration, fail-closed | Declaration validation, closed refusals, strict reader, presentation envelope | Readiness 131 checks; published gate refusals; 22-module refusal matrices; `VERCEL_NOT_DEPLOYED_BY_AGENT`; invalid presentation removes navigation and leaves Pages served |
| No unauthorised publication or exposure | Delivery-OFF contact, no provider call, no private path or credential in the payload | Readiness and trace gates; U04 gate contact refusals; bootstrap leak scan; navigation advertises no refused or unlisted address |


## U04 navigation — the remaining obligation, resolved

Navigation is implemented inside the existing shell: no navigation Page module, no change to the 22-module vocabulary, no
reopening of the family campaign, no new dependency.

**The configuration is not authority.** `deployment/site.config.json` (version 1, closed envelope) declares, per Site, an
optional brand name plus home Page id, and an ordered list of Page-id references with optional per-locale label overrides. It
cannot publish, unlist, redirect, translate, bind a Site or invent a destination: it is read through a fixed declaration path
like the other two, validated by `validateUnoPresentationConfig` with a closed refusal vocabulary, and it only *orders and
names* what the routing authority already accepts.

**Navigation is derived.** `planUnoSiteNavigation` builds entries from the Site's **accepted** plans only, requiring
`delivery.public`, `!delivery.unlisted`, `document.visibility === "public"`, the same facet and Site id, and the current
locale. A reference to an unlisted, unpublished, foreign, malformed, refused or missing Page yields no entry at all — never a
link, never a refusal of the Page being served. `href` is always `identity.pathname`, the address the routing authority
decided, so no base path, locale prefix or redirect can be invented, and labels are the target Page's own authored title
unless the configuration authors an override for exactly that locale.

**The shell renders it natively.** One `<header>` with an optional brand link and `<nav aria-label="Primary"><ul><li><a>`,
`aria-current="page"` on exactly the served Page when that Page is offered, the same 3px `--uno-focus` ring on every
destination, and the existing wrapping layout. Absent configuration renders no navigation; a malformed file removes
navigation and leaves every Page served. The skip link stays first; the demonstration route is untouched; the build's traced
payload now includes the presentation file, and the trace gate refuses an authored-but-untraced one.

**Evidence.** 324 `SHELL_NAV` readings in the published gate over the committed starter Pages and then the two-locale
fixture; 17 unit tests pinning the validator, the planner, every exclusion, the locale-isolation case and the agreement
between the committed configuration and the committed manifest; a deployment guard requiring each clause and each route
attribute, and refusing their removal or neutering; and a trace-gate rule for the optional declaration.

## Verification — current head (local, Node 26.13.1, pnpm 11.6.0)

| Gate | Result |
| --- | --- |
| U04 22-module, consent and closure | **996 checks, 0 failed** (unchanged closure oracle: 17/17 and 59/59) |
| Published Page HTTP + Chromium | **1329 checks, 0 failed** (1005 + 324 `SHELL_NAV`) |
| Deployment suites | **400 passed, 0 failed** |
| Unit / architecture / bootstrap | 1444 / 47 / 19 pass |
| Lint, typecheck, build, trace | clean, zero warnings; only declared inputs ship |
| Readiness, Multi-Site, U01/U03 HTTP | pass; no known vulnerabilities |

## Proposed U04 closure determination (for independent acceptance)

**Not self-accepted.** Every one of the eleven obligations now has an executed reading. The proposed determination is:

- **Satisfied:** one coherent shell; accessible and responsive navigation; public Page navigation and locale behaviour;
  keyboard operation and visible focus; semantic markup and interactions; contrast in both schemes; reduced motion;
  responsive operation at 320/390/768/1280; owned-asset confinement, provenance and licensing; validated configuration and
  fail-closed behaviour; absence of unauthorised publication, external delivery and private-data exposure.
- **Outstanding limitation:** the presentation entry is authored per Site. A Site added to the manifest without one is served
  correctly but carries no navigation until an operator authors it — the designed fail-closed behaviour, covered by a test.
- **Recommendation:** accept U04, and authorise U05 to begin at safe contact functionality and approved integrations.

## U05 — approved website functionality

The inspection came first: `mailto:`, `https` and same-document actions were already admitted by the unchanged
`classifyAuthorDestination`, the contact module was already a truthful delivery-OFF surface, and public-only property exposure
already held. What was genuinely missing was a contact *interface*, an optional server-only transport, and opt-in analytics —
each of which is now implemented inside the existing boundaries rather than beside them.

**Safe authored actions — unchanged and verified, not reopened.** `content.actions`, hero, card and list-item actions still
admit exactly a same-document fragment or a static `mailto:`/`https:` destination classified by the unchanged policy. That policy
already refuses unsafe schemes, credentials in an origin, protocol-relative values, character references, nested encoding,
malformed escapes, markup, whitespace, backslashes and ambiguous relative values, and it accepts the original bytes unchanged —
so a maps, directions or booking link is validated by the same rule as any other authored link. No new action kind, no embedded
engine, no geolocation.

**Contact interface (new).** `interaction.contact` now renders one accessible form — three labelled fields, `role="status"`, a
`role="alert"` summary that receives focus, `aria-invalid`/`aria-describedby` wiring, a disabled `aria-busy` submit — **only when**
the server holds a validated webhook configuration. With delivery off, which is what ships, the module renders the same inert
notice as before, so the family evidence is unchanged. Local validation refuses an incomplete form before any request, and the
form has exactly four outcomes: accepted by the configured endpoint, invalid, not delivered, unavailable.

**Server-only transport (new, OFF by default).** `POST /api/contact` validates a bounded JSON body against the closed contact
contract (three fields, declared code-point bounds, conservative mailbox, control characters refused, unknown fields refused, a
honeypot refused before any field is read), applies a bounded in-memory token bucket, and then — only with a configured
`UNO_CONTACT_WEBHOOK_URL`, `UNO_CONTACT_WEBHOOK_HOSTS` allowlist and optional `UNO_CONTACT_WEBHOOK_TOKEN` — makes one `POST` with
`redirect: "manual"`, an 8-second timeout and a bounded response read. The destination must pass the new
`classifyPublicHttpsDestination`: `https` only, no credentials, no port, no IP literal, no loopback, RFC 1918, link-local, CGNAT,
reserved, multicast or documentation address, no bare label. `accepted` is only ever a 2xx from that endpoint; a redirect, a peer
refusal, a timeout and a network failure each answer their own status. Nothing is logged, stored, queued or retried.

**Analytics (new, OFF by default).** A Site's presentation entry may carry `analytics: {enabled, endpoint}`. Absent is off;
`enabled: false` is off; `enabled: true` requires a public-HTTPS endpoint, and a declaration that fails that policy refuses the
whole presentation (`presentation:analytics-invalid`) rather than being quietly ignored. When it is on, the single client island
posts one `page-view` to the product's **own** `/api/analytics` with `credentials: "omit"`, `referrerPolicy: "no-referrer"`,
`cache: "no-store"` and no identifier, cookie or storage write; that route answers `204` and stores nothing, forwarding only to an
allowlisted public-HTTPS endpoint when an operator configured one. In the shipped state the beacon is never rendered, so no request
exists to be made.

**Boundaries preserved.** One Entity per Installation, concurrent Facets and Sites, authored full-locale representations,
validated routing and publication authority, public/unlisted distinctions, public-only property defaults, owned-asset
confinement, the single presentation shell, the 22 module IDs and the earned `17/17`/`59/59` are untouched. Exactly one
`"use client"` boundary still exists — the U04 island, which now also owns the form and the beacon — and the architecture test
requires its two, and only two, request sites to be `/api/contact` and `/api/analytics`.


| Requirement | Implementation | Executed evidence |
| --- | --- | --- |
| Safe authored actions | Unchanged `classifyAuthorDestination`; fragment or `mailto`/`https` only | Unit suite 1465 pass, including the classifier's refusal matrix; U04 gate 996/0 |
| Independent accessible contact UI | `interaction.contact` → one island form, native validation, status region, alert summary | Published gate: form absent and notice present in the shipped state; architecture test pins the island contract |
| Optional server-only webhook, OFF by default | `resolveUnoContactWebhookConfig` + `deliverUnoContactSubmission` + `POST /api/contact` | Published gate: a valid submission answers `not-configured` 503 with no delivery claim; unit suite: 2xx accepted, 302 refused, 422 rejected, timeout, network error, oversized response |
| Valid and invalid input, bounds | Closed contact contract | Published gate: invalid mailbox, empty field, unknown field and honeypot each refused by name; 9 KB body → 413; `text/plain` → 415; malformed JSON → 400; unit suite: exact limit accepted, limit + 1 refused |
| Abuse protection | Bounded token bucket, honeypot, body bound, media-type check | Published gate: sixth rapid submission from one caller → 429 with `retry-after`; unit suite: burst, refill, caller isolation, eviction ceiling |
| Destination allowlisting, SSRF, redirects | `classifyPublicHttpsDestination` + `isUnoAllowlistedHost` + `redirect: "manual"` | Unit suite: 15 private/loopback/link-local/CGNAT/reserved/IPv6 destinations refused; suffix trickery refused; a redirect is answered `redirect-refused` |
| Server-only credentials, no leakage | Env read at call time; token added to the one allowlisted request | Unit suite: no error path contains the submission, the mailbox or the token; published gate: no response echoes a submitted value, sets a cookie or is cacheable |
| Accepted ≠ delivered | `accepted` only for 2xx; `not-delivered`/`unavailable`/`not-configured` otherwise | Published gate + unit suite; the UI has no success wording on any non-2xx path |
| Opt-in analytics, OFF default | Presentation declaration + same-origin beacon + `/api/analytics` | Committed config declares none; the browser proof requires zero `/api/analytics` and `/api/contact` requests on every Page; unit suite: absent/disabled/enabled/invalid declarations and the one-event shape |
| Public-only exposure, privacy, licensing | Public property defaults; no new dependency, SDK or donor code | Bootstrap leak scan, readiness PASS, `pnpm audit` no known vulnerabilities, ledger untouched |

**Verified at this head (local, Node 26.13.1, pnpm 11.6.0).** U04 gate **996/0**, with the closure oracle still crediting the D row
at **17/17** and **59/59**; published HTTP + Chromium **1379/0**; deployment suites **405/0**; unit **1465**; architecture **47/0**;
bootstrap **19**; lint and typecheck clean; build and bounded trace clean; readiness PASS; Multi-Site, U01 and U03 HTTP pass; audit
clean.

**Limitations, stated plainly.** Configured success, rejection, redirect, timeout and network failure are proven with an injected
transport in the unit suite, not against a live provider: no credential, endpoint or real submission was created and no external
delivery was activated. The enabled analytics path is proven at the contract level and its disabled path in the browser; enabling
it in a browser run would require committing an operator declaration and a destination, which remains an Owner decision. The
limiter is per-process and in-memory, so several instances each hold their own buckets.

**Authorization status.** No provider, credential, DNS record, deployment, release, tag or external delivery was created, and
analytics remain off. Both routes read `process.env` inside the request, so no value is baked into the build.

## U05 — finalization against the canonical contract

The Owner's five specific matters were resolved at their cause, and one of them changed the design rather than the wording.

**A. Contact interface independence.** The interface no longer depends on delivery being available. With a validated webhook it
renders the live form; without one it renders the same inert fields, its authored labels and its honest "delivery is switched off"
notice, and the notice is now named (`id`) and referenced by the inert field group and the disabled submit through
`aria-describedby` — so the OFF state is *described*, not merely disabled. Nothing is collected, persisted or transmitted: the
fields are `readOnly`, there is no `<form>` in the OFF state, and the module renders no transport. The describing `id` is emitted
**only when there are inert controls to describe**, so a contact node that authors no fields stays byte-identical to the earned U04
evidence — the family suite and the closure oracle (`17/17`, `59/59`) are unchanged.

**B. Outbound transport security — rebuilt around the connection, not the string.** Lexical validation alone cannot answer "where
does this name go?", so the connector resolves first: `src/adapters/net/uno-pinned-https-transport.ts` asks the platform resolver
for **every** address, classifies each one (`classifyResolvedAddress`: IPv4 loopback/RFC 1918/link-local/CGNAT/reserved/multicast/
documentation, IPv6 loopback/ULA/link-local/multicast/documentation, and IPv4-mapped and NAT64 forms unwrapped), refuses the
connection if **any** answer is private, and then dials **only the address it validated** by pinning the socket's resolver. DNS
rebinding is therefore not a race: the value that was checked is the value that is connected to, and the socket's own
`remoteAddress` is checked again against it. TLS verification uses the configured name (`servername`), not the address; the exchange
has no pool (`agent: false`), a connect bound, a header bound, a response-body bound and a whole-exchange bound; and a `3xx` is a
status the caller refuses, never a second request. The contact webhook and the analytics forwarder share this one connector, so the
product has one outbound path.

**Limiter, stated accurately.** The limiter is a bounded in-memory token bucket (burst 5 per 60 s, 2,048 keys, oldest-idle
eviction) keyed by the first forwarded address. What it protects: one process against a naive flood, with memory bounded so a flood
of distinct keys cannot grow it. What it does **not** do: it is not distributed, not persistent and not restart-surviving; several
instances each hold their own budget. The gate proves both halves — five rapid submissions accepted, the sixth refused with
`retry-after`, and the refused one never reaching the destination.

**C. Analytics integrity — one policy, incoherence removed.** The demonstration route's approved `@vercel/analytics` integration
fired on every view, which contradicted the canonical opt-in/OFF default; it now renders only when an operator sets
`UNO_DEMO_ANALYTICS=1`, read at request time from an explicitly dynamic route. The product's Site analytics are a one-boolean
declaration that is **permission, never capability**: it names no endpoint, the destination is a server-only environment value, and a
beacon is rendered only when both are present. The collector is no longer an event-discarding endpoint: with no destination it
answers `503` and accepts nothing; with one it forwards the single validated event through the same pinned connector, and Uno stores
nothing. One policy, two opt-in switches, no unapproved provider, no new SDK, no storage.


**D. Enabled-state production evidence.** `scripts/verify-u05-enabled-states.mjs` installs a temporary synthetic configuration, runs
the **real production build** and real Chromium, and restores every byte. Proven: the OFF state (notice, no form, read-only
controls, no request); the seam requirement (the same loopback destination is refused with the seam off, and reaches nothing); field
labels and required/described controls; keyboard order name→email→message→submit; local validation refusing an empty and a malformed
form before any request, with focus moved to the `role="alert"` summary and `aria-invalid` on each field; the endpoint refusing the
same malformed mailbox independently; the observable pending state (`aria-busy`, disabled) and its announcement; acceptance
described as "reached the configured endpoint" with exactly one request carrying the synthetic bearer token and the three fields
only — no address, agent, cookie or clock; rejection, redirect refusal and an oversized answer each reported honestly with exactly
one request and no acceptance wording; the redirect target never followed; a timeout reported honestly, once, never retried; five
rapid submissions accepted and the sixth refused; analytics fired once per Page view only when opted in, forwarded once, with no
cookie and no foreign host; and byte-exact restoration of both the Page and the presentation, after which the OFF state returns.
**57 assertions, 0 failures.**

**E. Action and property assurance.** The approved authored actions already work through the unchanged policy: `mailto:` for a
contact address and `https:` for maps, directions and external booking are admitted; `tel:`, `javascript:`, `data:`, `http:`,
protocol-relative, credentialed and relative forms are refused as `document:unsafe-link`; and the hero, card, list-item and
stand-alone action readers all delegate to that one classifier, so no second destination rule was introduced. The contact facts exist
as the canonical keys (`contact.name`, `contact.email`, `contact.phone`), every declared `contact.*` property is `public: false`, the
renderer and the island never construct a `mailto:` or `tel:` value, and the published gate now asserts that no served Page carries a
contact transport at all.

**U05 result at this head.** Unit **1481**, deployment **405/0**, architecture **47/0**, bootstrap **19/0**, published HTTP +
Chromium **1381/0**, U04 gate **996/0** with the closure oracle at **17/17** and **59/59**, enabled-state gate **57/0**; lint,
typecheck, build and bounded trace clean; readiness PASS; `pnpm audit` no known vulnerabilities.

**U05 status: implementation and evidence complete; submitted for independent acceptance and Owner closure.** Two limitations are
stated rather than papered over: success, rejection, redirect and timeout are proven against a deterministic local receiver through
the documented test seam (never a live provider), and the limiter is per-process as described above.


## U05 — canonical contact property contract, confirmed and scoped

The Owner asked for the positive half of the property boundary: proving internal information never leaks is necessary but not
sufficient. Both halves are now covered, and the unresolved decision is named rather than invented.

**Supported: an authored public contact fact is published.** `tests/unit/u05-action-assurance.test.ts` renders a Page whose
`content.actions` section authors `mailto:hello@example.com`, and asserts the served HTML carries `href="mailto:hello@example.com"`
as a live anchor — the destination character for character, no rewriting, no `javascript:`. The same address is absent from a Page
that does not author it. That is the supported way to publish a contact fact: **author it as content**.

**Unresolved, stated explicitly.** The property layer is closed and its `public` boolean is authorship metadata only —
`src/core/efs/properties.ts` says so in terms ("in U02 it never projects anywhere"), and the test asserts that sentence still holds.
There is therefore **no** property-to-Page projection: marking `contact.email` public does not render anything, and this increment
did not invent one. The canonical schema decision that remains open is whether public properties should project at all and, if so,
how a projected value is named, escaped and placed. Until the Owner decides, the authored-content path above is the sanctioned
behaviour, and the private path stays proven: every declared `contact.*` property is `public: false`, the renderer and the island
never construct `mailto:`/`tel:`, and the published gate asserts no served Page carries a contact transport.

## U06 — independent distribution: defect found, cause corrected, distribution proven

**The first actual divergence.** The development runtime served `/en-001` with `200`; both clean-room installations answered `404`
from the demonstration's global not-found shell while `/` answered `200`. The route manifests were identical, the compiled site route
was present, and the declarations and content sources were present. Instrumenting the installed release directly produced the
answer: the installation was entered through a **directory junction**, `process.cwd()` reported the link path, and
`src/adapters/efs/uno-confined-source-reader.ts` refuses a root whose `lstat` says `symlink` (`root:symlink`). Every publication
decision therefore refused, and only the static demonstration route survived. The distribution was never broken; the installer's
blue/green **link** design was, and the product's confinement rule was correct and was not touched.

A second, smaller harness fault was found and removed: the gate had been rewriting `base.canonical` to `http://localhost:<port>`, and
an `https`-only canonical is refused, which produced the same `404` for an unrelated reason. The gate now edits nothing and proves the
release as shipped.

**The correction.** The installer no longer creates any link. An installation is a real directory holding `installation.json`, a
generated `start.mjs`, and `releases/<name>-<version>-<digest12>/` — each release a real directory, built in place, so no
package-manager link dangles and no served decision ever sees a symlinked root. `installation.json` names the active release and
carries that release's own digest, version, commit and preserved list; the launcher reads the record and starts the server **in** the
active release's directory. Rollback is a record change that restores the previous release's own identity, and the release it
replaces is kept for inspection. The installer also records how dependencies were obtained (`--offline` first, registry fallback) and
refuses a release path that is itself a link (`install:release-path-is-a-link`).


**Executed evidence — `scripts/verify-u06-distribution.mjs`, 195 assertions, 0 failures.** Packaged from the working tree and
transferred to a fresh location; the transferred copy keeps the packaged digest; two installations into empty directories **outside
the repository** succeed and record the same digest; each installation is a physical directory whose active release is physical and
inside it; each is started through the documented `start.mjs`; and against each, from real HTTP carrying the declared authority: the
demonstration root answers `200` and stays unindexed; `robots.txt` names the declared sitemap; `sitemap.xml` lists one address per
published Page on the declared canonical origin; every one of those addresses serves `200` with its own `rel="canonical"` and its
authored `lang="en-001"`; Home, About and Components render their authored JSON and Markdown; one navigation landmark marks
`aria-current="page"` and links every other Page; an unowned media address is refused; an unpublished address answers a genuine `404`
that is not a Page; no authority is redirected to another origin and a refused address is refused under any authority; the declared
canonical authority also serves the home Page; contact is OFF (no form, no transport, `POST /api/contact` → `503 not-configured`, no
GET); analytics is OFF (no beacon, `POST /api/analytics` → `503`); no served Page exposes an installation path or `deployment/efs`;
and the operator guide ships and answers all nine required topics.

Distribution mechanics are proven alongside: a genuine upgrade to a **different** release (one source comment, re-digested, so it is a
valid release in its own right) moves the active release, preserves the adopter's Page and presentation byte for byte and records what
it preserved, and the upgraded installation is then re-proven operationally; a modified file and an unlisted file are each refused by
name and change nothing; rollback restores the release that was running **and** that installation is re-proven operationally; an
interrupted install leaves the previous complete active release and no incomplete release behind; and the same tree packages to the
same digest twice.

**Blocking pipeline.** `pnpm test:distribution` runs the gate, and `.github/workflows/verify-u01.yml` runs that script as a blocking
step on both hosts, after the readiness step. The clean-room proof is no longer an optional local exercise.

**A Linux-only gate defect, found by that step and corrected.** The first hosted run of the distribution step did not finish on
Ubuntu: the gate's readiness loop swallowed every error and retried until its two-minute bound, so a defect in the harness looked
like a slow installation, and a killed launcher left its server running on POSIX. The gate now starts the installation server in its
own process group, kills the group on shutdown, retries only genuinely transient connection errors and rethrows anything else at
once, and every child command the installer runs is bounded. After that correction `fb83169` passes the step on both hosts.

**Not claimed.** No public release, tag, deployment or domain activation was performed, and none is claimed.

## U07 — release-candidate readiness: requirement-to-evidence matrix

The release candidate is the committed tree at the pushed head. Its packaged identity is **`provelopment-foundation-uno@0.1.0`,
85 files, tree digest `798bdab8d89fe18c1d1b025e0fb6e60f1a003f3e10c41f3471869b796d766e90`** (commit recorded at push). This section states the
requirement, the evidence and the result; it is submitted for independent acceptance and does not close the stage.

| Requirement | Evidence | Result |
| --- | --- | --- |
| Approved functionality (contact, transport, opt-in analytics, OFF defaults) | enabled-state gate **57/0** through the real build and Chromium; published gate **1381/0**; unit **1483** | PASS |
| Architecture and ownership integrity | `tests/architecture` **47/0**; confined reads, zero proprietary TSX, adapters enumerated | PASS |
| Source provenance and licensing | `LICENSE`, `NOTICE.md` generated from the real runtime dependency licences, no donor code; release contents asserted | PASS |
| Dependency and application security | `pnpm audit` no known vulnerabilities; security-exception guard PASS; readiness guard **132 checks, 0 failed** | PASS |
| Exact-head hosted CI | `fb83169` — `verify (ubuntu-24.04)` **success**, `verify (windows-2025)` **success**, both bootstrap runs **success**; the clean-room distribution step runs inside that job on both hosts | PASS |
| Production HTTP and Chromium | published gate **1381/0**; U04 gate **996/0** with the closure oracle at **17/17** and **59/59** | PASS |
| SEO and publication behaviour | sitemap, robots, canonical and `hreflang` assertions in the published gate and the distribution gate | PASS |
| Accessibility | U04 shell readings (landmark, first Tab stop, 3px token ring, Enter lands, WCAG AA ratios light and dark at four widths) plus the contact keyboard and focus assertions | PASS |
| Two independent clean-room installations | distribution gate: two installations outside the checkout, both operational | PASS |
| Upgrade, rollback and recovery | genuine upgrade to a distinct release, preservation, rollback with operational re-proof, interruption recovery | PASS |
| Artifact identity and integrity | per-file `MANIFEST.sha256`, tree digest, `RELEASE.json`, `SHA256SUMS`, byte-exact refusal of tampering, reproducible re-packaging | PASS |
| Operator documentation | `OPERATIONS.md` shipped and asserted across all nine topics | PASS |

**Stated limitations.** Success, rejection, redirect refusal and timeout — and the limiter — are proven against a deterministic local
receiver through the documented test seam, never a live provider; the limiter is per process; public contact properties do not
project (U05); and the demonstration route's approved `@vercel/analytics` integration is opt-in only, so the shipped default measures
nothing. Public release publication, tagging, deployment, domain activation, live analytics and external delivery remain the Owner's
separate decisions.

## U07 — live installation at uno.provelopment.com: state, corrections and the remaining blocker

**Production identity reconciled.** The GitHub head and the Vercel production deployment are produced by the repository's own Git
integration — not by an agent-initiated deployment — and `uno.provelopment.com` is assigned to that production deployment. Earlier
statements in this report that “nothing is deployed” described the agent's own actions and were wrong about the product; they are
corrected here.

**Why every Site address was refused, and the configuration that fixes it.** The neutral distribution declares the reserved,
non-routable `https://uno-starter.example`; the live installation is served on `uno.provelopment.com`. Uno does not infer publication
authority from a `Host` header, so it refused — correctly. A deployment now states its own origin through three layered statements: the
server-only `UNO_CANONICAL_ORIGIN`, the committed hosting profile `deployment/uno.deploy.json` (consulted only on a hosted deployment
and excluded from the distributable), and the platform's `VERCEL_PROJECT_PRODUCTION_URL` (production only). Every candidate is judged
by the same canonical validator, the profile may only replace the reserved example origin, and an invalid statement refuses rather
than falling back. **Proven live:** `robots.txt` names `https://uno.provelopment.com/sitemap.xml`, the sitemap lists all three Pages on
that origin with `hreflang`, and `/api/uno-health` answers `200 {"status":"serving","canonical":"https://uno.provelopment.com/en-001"}`.

**Two genuine defects found on the live path and corrected at their cause.**

1. The refusal responder (`src/proxy.ts`) makes the same serving decision as the Page, but a hosting platform bundles it separately and
   its bundle carried the authored content **without** the three declaration files. Locally it read them from disk; in production it
   could not, so it refused published addresses. The responder now distinguishes a decision it could not make
   (`serving:authority-unavailable`) from one that refused an address and continues on a read failure — the Page, which owns the same
   decision and has the declarations, remains the authority. A bundling omission can no longer become an outage.
2. The responder also matched `/api/*`, so a route handler was answered by the responder instead of by itself. `/api` is now outside its
   remit by prefix and by matcher; a handler owns its own method semantics, as it already did for writes.

An operational `GET /api/uno-health` was added and documented: it reports the decision in a closed vocabulary, carries no content,
path, environment or caller value, is `no-store` and `noindex`, and grants nothing.

**Remaining blocker, stated exactly.** On the live deployment the three Site addresses return Next's error shell (`__next_error__`, 404)
while the **same** build serves them `200` locally in three runtime shapes — webpack `next start`, Turbopack `next start`, and the
standalone server (`output: 'standalone'`, `server.js`) — and while the platform itself proves the decision is correct
(`/api/uno-health` = serving, correct canonical). The failure is therefore in **rendering** on the platform's function runtime, not in
the publication decision, the authority, the canonical origin or the distribution. Locally it is not reproducible, and this session's
Vercel MCP connection returned `Unauthorized`, so the deployment's function logs could not be read.

**Next diagnostic, in order.** (a) Read the Vercel function log for `GET /en-001` on this deployment — the throwing frame and the error
digest are the missing fact; (b) if logs stay unavailable, refactor the two-root-layout structure (`(demo)` + `(site)` with
`experimental.globalNotFound`) into a single root layout that resolves the document language from the same decision, which removes the
exact structure whose error fallback produces `__next_error__`. The second is a design change to routing shape only: same authority,
same decision, same refusals.

**U07 is NOT accepted, and the live Site does not yet serve its Pages.** Family parity 17/17, proxy 59/59, 22/22 module IDs, 195/195
distribution assertions, enabled-state 57/0 and the full local pipeline remain green at this head; the live installation does not.

**Reproduced at the cause, and what remains.** Removing the declarations locally reproduces the live failure exactly: `/en-001` renders
Next's error shell on a 404 and `/api/uno-health` answers `503 serving:authority-unavailable`. Comparing the emitted bundles shows the
asymmetry: the `route.js` bundles (`/robots.txt`, `/sitemap.xml`, `/api/uno-health`) carry the declarations, while the `page.js` bundle and
the refusal responder bundle carry the authored content but **not** the declarations — an exact-file `outputFileTracingIncludes` entry is
honoured for a route handler and silently dropped for a page bundle in this build. Three bounded attempts were made and measured, none of
which closed it: an exact-file entry under the group-qualified, page-qualified and app-path keys; the same set expressed as bounded globs;
and `vercel.json` `functions[].includeFiles`. The declaration reads were also rebuilt from literal path components, mirroring the trick the
content reader already uses; that changed no measured bundle and crossed an architectural boundary (the configuration layer must not
carry the literal `deployment/` path), so it was reverted rather than kept for its intent.

**Recommendation for the next increment, in order of cost.** (a) Read the deployment's function log for `GET /en-001`: the throwing frame
settles whether the failure is the missing declarations or a render-time throw, and this session's Vercel MCP connection returned
`Unauthorized`, so it could not be read here. (b) If the declarations are confirmed absent, carry them into the page bundle by importing
`deployment/efs/manifest.json`, `deployment/uno.config.json` and `deployment/site.config.json` as build inputs for a *verification-only*
module, so the bundler includes them by construction rather than by a tracing hint; the runtime reads stay as they are, so the fixture
gates keep working. (c) Only if both fail, replace the two-root-layout structure with a single root layout that resolves the document
language from the same decision.

**Current live state, measured.** `/` 200; `/robots.txt` 200 on the production origin; `/sitemap.xml` 200 listing all three Pages with
`hreflang`; `/api/uno-health` 200 `serving`; `/en-001`, `/en-001/about`, `/en-001/components`, `/en` and `/en-001/no-such-page` return Next's
error shell with 404. The demonstration and every discovery surface are correct; the three authored Pages are not yet served.

## U07 — resolved: the packaged function now carries what it reads, and the live installation serves

**The divergence between the health route and the Page, settled from the build artifact.** A hosting platform packages each server route
separately and decides what a function carries from the build's file trace; that trace follows *literal* path components. The declarations
were read through a path assembled from a constant, so the Page and refusal-responder bundles carried the authored content and **not**
`manifest.json`, `uno.config.json` or `site.config.json`, while the health, robots and sitemap handlers did. The cause was proved twice over:
the emitted traces showed the asymmetry directly (`page.js.nft.json` contained no declaration and no media-zone file at all — so
`outputFileTracingIncludes` was not being applied to that bundle), and removing the declarations locally reproduces the live failure
byte for byte (`/en-001` renders the error shell; health answers `503 serving:authority-unavailable`). The Architect's runtime log contained
no throwing frame because there was none: the Page was deciding, correctly, on an input it did not have.

**Correction, at the cause and inside the architecture.** The confined reader now exposes `readUnoDeclarationJson`/`Value`, which builds
each declaration path from literal components, and the owned-media reader selects each of the four zone roots the same way — keeping
`unoOwnedMediaZoneRoot` the single authority and refusing any disagreement before a read. The serving composition now reads declarations
*through* the adapter, so `src/config` touches no filesystem at all; the architecture guard was tightened to require exactly that. Every consuming bundle — Page, responder, health, robots, sitemap and owned media — now physically carries what it reads.

**A gate that would have caught it.** `scripts/verify-u07-function-inputs.mjs` reads the emitted file traces, the contract a platform
consumes, and fails unless each consuming bundle carries its inputs; `--self-test` proves sensitivity by omitting each input in turn. It is a
blocking CI step after the build, and it fails against the previous head.

**Live installation, verified at `6376965`** (deployment produced by the repository's Git integration; the deployed tree is proven to be that
commit by copy that exists only in it, and the same behaviour was re-verified after the two gate-only commits that follow it. Final head is
`ca90989`, green on both hosts and on both bootstrap runs; it changes only test gates, copy contracts and evidence, so the served product
is identical to what was verified. Distribution at that head: 90 files, digest
`604e191ab0f4f4f1a11c00e779d43bf8dfa34999fdff48fd608937825fd37075`.

| Address | Result |
| --- | --- |
| `/` | 200, `lang=en`, `noindex, nofollow, nocache` preserved |
| `/en-001`, `/en-001/about`, `/en-001/components` | 200, `lang=en-001`, canonical on `https://uno.provelopment.com/…`, `index, follow` |
| `/en` | 307 → `/en-001` (the declared locale alias) |
| `/robots.txt` | 200, sitemap on the production origin |
| `/sitemap.xml` | 200, three authored URLs with `hreflang` |
| `/api/uno-health` | 200 `serving`, canonical `…/en-001` — agrees with the Page |
| `/en-001/no-such-page`, `/zzz` | genuine 404 with the approved refusal document |
| `/uno-media/en-001/components/{0,1,2}` | 200 `image/png` (owned media) |
| `/uno-media/en-001/0` | 404 (undeclared occurrence refused) |

**Visual and interaction review** (pinned Chromium, 320/390/768/1280 px, light and dark, reduced motion): sixteen page-and-width combinations,
all 200, no overflow, no broken image, no console error, no uncaught exception, no failed request. Skip navigation is the first keyboard stop
and moves the document to `#main`; focus rings are visible at every stop; the four native disclosures toggle; the table carries scoped header
cells; the delivery-off notice is present and no form is served. Measured: TTFB 61–62 ms, LCP 412 ms (Home) and 432 ms (Components), nine
resources. Evidence: `.documents/Reports/evidence/u07-live/`.

**Demonstration corrected.** The false statement that publication selects one public Site at a time is replaced with the concurrent-Sites
truth; the future-tense descriptions now describe what is implemented and verified; and the demonstration's primary call to action opens the
published Site, with Home, About and Components linked directly from it. The retired claims are pinned in the copy contract so they cannot
return, and the non-indexable policy is unchanged.

**U07 evidence is complete and submitted for independent acceptance.** Contact and analytics remain OFF on the live installation and no
provider, credential, tag or release was activated.

**One environment-only failure, corrected honestly.** The published-Pages step failed on the hosted Ubuntu runner while passing on Windows and on
Linux in a clean container with a real clone, a real build and the pinned Chromium (1381/0). Its cause class was a `networkidle` navigation:
network silence is a convenience, never a correctness condition, and a streamed RSC response or a keep-alive connection can keep one open on a
slower runner. Every navigation in the browser gate now waits for `load`, attempts quiet for a bounded five seconds and proceeds; the assertions
are unchanged, and both hosts are green at `ca90989`.

## `F5` — the presentation shell, preferences and business information

`F5` published the presentation layer the earlier migrations had left as a capability: one Site
declares a shell, and the product composes it. `src/core/efs/uno-presentation-shell.ts` holds the
contract (navigation `mode`, content `layout`, `theme` with `auto`, branding, footer sets and a
business block) with a closed refusal vocabulary; `src/components/uno-site-shell.tsx` composes the
document; `src/application/plan-uno-site-navigation.ts` plans it from the same discovery plan every
other public surface reads. The reconciliation with a reference starter shell — what was adopted,
what was reconciled, what was refused, and why — is recorded in
`.documents/Architecture/connect-shell.md`.

**A sidebar became a real region.** It renders as its own navigation landmark beside the content,
before `<main>`, vertical at every width; below 56rem it moves above the content and stays vertical.
Navigation mode and content width are separate declarations, so `wide` never becomes "a wide rail".
The primary action is placed independently of the navigation: a Site whose navigation already
contains that Page still gets its action.

**Preferences changed from links to submissions.** A preference is state — it outlives the
navigation that set it — so all three first-party addresses (`/uno-language`, `/uno-theme`,
`/uno-layout`) answer `POST` only and return `405` to `GET`. The controls are `<form method="post">`
with real buttons: no script, keyboard operable, and impossible for a prefetch, a prerender or a
crawler to trigger. `readUnoPreferenceIntent` still refuses a foreign origin, a cross-site frame and
a speculative fetch; a client that sends no fetch metadata is treated as a client that submitted.

**Two defects were found by the work and fixed.** The layout handed the entry resolver a bare cookie
*value* where it parses a serialized header, so a saved language choice was never honoured and every
locale-less address fell through to the declared default. And a place declared `local-international`
was rendered in its local form; the location projection now follows the same mode rule the
machine-readable graph does.

**Business information reuses the established authorities.** Addresses are not declared in the shell
at all: `readUnoServingPublicLocations` renders a place only with `exposure: "public"` **and** a
`publicLocation` grant, resolved for the served locale, with directions supplied by the configured
provider only where a `directions` grant exists. The committed starter's own authorized location now
appears with its provider destination. Branding is confined to `public/brand/`, existence-only read;
a declared asset that is not there renders the wordmark.

**Recovery states only the language it can know.** The responder's approved 404 is reference English
because it answers before a Site is known; the tree's refusal speaks the Site's declared default and
now carries its own `lang`; the error boundary is `lang="en"`, `role="alert"`, with a retry and a way
home, because the tree that knew the locale has already failed.

**Four integration failures were resolved by cause, not by weakening.** The language control's
`hrefLang` was emitted as authored (HTML attribute names are case-insensitive), so the gate now reads
one attribute at a time instead of matching serialized markup; the social-identity assertion had
named the wrong list; the German fixture used transliterations where the gate expected umlauts; and
the saved-choice failure was the layout defect above. Guards across four suites were reconciled with
the new mechanism rather than relaxed: the thin-edge rule now requires the serialized cookie header
and forbids naming a cookie constant, the distribution gate reads the *contact* form rather than any
form, and the workflow contract names all five accepted product gates.

**Verified at this candidate (local, all green):** `tsc --noEmit` clean; ESLint clean; production
build clean; unit **1836/1836**; architecture **47/47**; deployment contracts **434/434**; module
boundaries `166 files, 469 edges, 0 violations` with its self-test; `F1` actions **52**, `F2` media
**65**, `F3` SEO **73**, `F4` locale **68**, `F5` presentation **229** — every one 0 failed;
independent distribution **216/216** across two clean-room installations, upgrade and rollback.

**Hosted coverage.** `pnpm test:presentation` is a blocking step in `.github/workflows/verify-u01.yml`
on Ubuntu and Windows, against the pinned repo-local headless Chromium, and
`tests/deployment/node26-security-floor.test.mjs` now fails if any of the five product gates or the
pinned browser path is dropped from the workflow.

**Genuine remaining limitations, not claimed.** The localized tree-level refusal is reachable only
where a document renders a refusal; an unknown path is refused earlier by the byte-stable responder
and therefore always speaks the reference language. The navigation labels of a Site that authors
none come from the served dictionary, so an upgraded installation whose dictionary predates the
footer vocabulary shows the reference words there. Business hours are formatted by the runtime's
`Intl` data, so a runtime without the zone's data falls back to the authored `HH:MM`. The brand asset
reader deliberately accepts only SVG/PNG-style file names inside one directory — no raster pipeline,
no responsive variants. Private delivery remains **OFF**, and no live provider was activated.

### F5.14 — the published-Page gate reconciled, and the full pipeline run in workflow order

**The published baseline was red at `aa102c3`, and the cause was the gate.** `Verify U01 baseline`
failed on both hosts (run `46433241180`) inside `scripts/verify-u03-published-http.mjs` at **607 passed,
11 failed**, and because that phase failed the gate never installed its multilingual fixture. The
eleven were read from the served documents, not from the assertions:

- five were the gate counting the shell's **authorised preference forms**. `Components` carries three
  scheme submissions in the header and two reading-width submissions in the footer, each
  `<form method="post">` with one real submit button; the page's authored content carries none. The
  census now recognises a control by region, class, exact action, `method="post"` and a single
  `type="submit"` child that owns the form, removes exactly those, and fails on anything left — so a
  delivery form placed outside `<main>` still fails, and so does a preference form that lost its method,
  its action or its button.
- the `CONTACT` failure was the same mistake in a different shape: the committed Home serves **two**
  anchors per channel (the authored contact list and the footer panel), not one. The rule the product
  actually holds is *one authorised destination per channel*, repeated only across authorised
  presentation surfaces; `tel:` and `mailto:` are now parsed per channel and confined to
  `footer .uno-footer__contact` and, on Home, `main #home-contact-links`.
- the Home enquiry is neither absent nor an operated form: it is four `readonly` fields and a
  `disabled` `type="button"` with no form owner, beside the delivery-OFF notice. The gate now requires
  exactly that inert shape rather than "no controls", which is a stronger statement than the one it
  replaced.
- private-data refusal stayed **whole-document** on the raw response; it was never narrowed.
- the level-3 outline failure was an exclusion that spanned the document:
  `<button[^>]*>[\s\S]*?family-3-faq` can start at a shell button and end at the FAQ. It is now confined
  to the FAQ region's own markup.
- the five browser failures were one cause: `form, input, textarea, button` counted document-wide. The
  browser proof now counts controls inside `<main>`, and the aggregate requires **each of the five
  durable cases by name** (`1280x720 light`, `390x844 light`, `1280x720 dark`, `390x844 dark`,
  `1280x720 light reduced-motion`) instead of accepting any single `DURABLE_FAMILY_BROWSER` pass. The
  same five-case requirement replaces the four weaker tokens the audit suite pinned.

**Two adjacent gates were wrong for the same reason, and one fixture was genuinely incomplete.** The
JSON-slice static-action proof asserted the absence of `<form` over the whole document — the shell's
five preference forms — and its browser half counted the same controls; both now read `<main>`. The
22-module proof compared the document's level-2/3 totals, which include the shell footer's `Locations`,
against a main-region expectation; it now counts inside `<main>`. And the multisite fixture publishes
German-default Sites without installing a German catalogue, so F4's own refusal made the gate's server
unreachable at `/de-de`; the fixture now installs its own `deployment/i18n/<locale>.json` in both
transaction phases, which is what an operator publishing a locale actually does. That gate also gained
the one piece of direct cross-Site branding evidence that was missing: no Site renders brand artwork
another Site declared, and none borrows the one brand directory.

**Verified locally at `0b9731a` by running every blocking `run:` step of both workflows in their
declared order** (`verify-bootstrap.yml` then `verify-u01.yml`, 50 steps, fail-fast, pinned Chromium in
`.temp/uno-u03-browsers`): bootstrap 19 tests; architecture **47/47**; module boundaries with its
self-test; extension **26**; both audits; lint; typecheck; unit **1836/1836** in 69 files; the JSON-slice
contract; a clean production build; the committed trace inspection; function inputs **6** and its
self-test; request integrity **38**; enabled states **72**; provider contracts **113**; `F1` **52**;
`F2` **65**; `F3` **73**; `F4` **68**; `F5` **229**; docs; the U05 wiring, lifecycle and diagnostics
suites; U01 HTTP **109**; U03 HTTP **135**; the fixture-transaction suite; **U03 published HTTP
1402/1402** through both fixture phases and byte-exact restoration; the multisite contract;
**multisite HTTP 182/182** including the two-phase permutation and the new branding check; **JSON slice
478/478**; the 22-module contract and **HTTP 997/997**; the Vercel readiness contract and script; and
independent distribution **216/216** across two clean-room installations, upgrade and rollback.

**Hosted at `0b9731a`, both workflows, both hosts.** `Verify U01 baseline` (run `46563387465`):
`ubuntu-24.04` **success**, `windows-2025` **success**. `Uno Bootstrap Verify` (run `46563387498`):
**success** on both hosts. The Ubuntu leg is the one that failed at `aa102c3`; it is green here.

**Production identity and behaviour.** The commit status on `0b9731a` carries one Vercel status,
`success`, for deployment `9fTVUiXYf4szAJUgeYww8b3ZexcK`. This increment changes no `src/` and no
`deployment/` byte — it changes gates, one test fixture and documentation — so the served product is
the one already verified at `aa102c3`; the deployment is recorded because it is what the platform
reports for the exact SHA, not because it changed a Page. Probed live with private delivery OFF:

| Probe | Result |
| --- | --- |
| `/api/uno-health` | 200 `{"status":"serving","address":"/en-001","locale":"en-001","canonical":"https://uno.provelopment.com/en-001","origin":"declared"}` |
| `/en-001`, `/en-001/about`, `/en-001/components` | 200, `lang=en-001`, 31 607 / 23 523 / 55 031 bytes |
| `/de-de`, `/en-001/no-such-page` | 404, `lang=en`, **808 bytes, byte-identical** |
| `POST /api/contact` (no verified claim) | 403 `{"status":"unauthorized","reason":"contact:page-mismatch"}` — nothing sent, nothing stored |
| `POST /api/analytics` | 503, empty body — no collector configured |
| `GET /uno-theme`, `/uno-layout`, `/uno-language` | 405 on every one, no `Set-Cookie` |
| `POST /uno-theme/dark/en-001`, `POST /uno-layout/wide/en-001/about` | 303 → the Page's own canonical, with `uno-theme=dark` / `uno-layout=wide`, `SameSite=lax`, one year |
| Home contact anchors | one `mailto:hello@example.com` and one `tel:+41441234567` destination, each in the authored contact list and the footer panel — no third destination, no second number |
| Components controls | five shell preference submissions and the inert delivery-OFF enquiry; no operated form |
| Language control | **absent**, because the Site publishes one locale: a single destination is not a choice |

**Genuine deficiencies, stated rather than smoothed over.** `branding.footer` and `branding.icon` are
validated and then never composed: a declared footer mark renders no footer artwork, and a declared
icon does not become the document icon — the document still carries the static `/icon.svg` from the App
Router's file convention. Both slots are inert rather than refused, and
`.documents/Architecture/connect-shell.md` now says so, where it previously implied the icon was
served. Withholding a location because its locale cannot resolve is proved at the contract level
(`uno-place-resolution`, `place:international-required`) and the served German form-versus-local choice
is proved over HTTP, but no served fixture authors a place a locale *cannot* resolve, so "withheld" is
not exercised end to end. Finally, this evidence is recorded in its own commit after the verified head:
the code, gate and documentation correction is `0b9731a`, and the report commit changes no served byte.

## `F6` — functional parity reconciliation: the inventory, and the four contracts that were accepted but inert

`F6` did not start from a promise that the product was complete; it started from a list of every applicable functional contract and asked, one at a
time, what the reference shows, what Uno implements, and what evidence exists. The list is `.documents/Architecture/f6-functional-inventory.md`:
twenty-eight contracts across installation and publication, locale and governed facts, the presentation shell, branding, business information, SEO,
modules and families, actions and media, contact, Connect, analytics and the distribution lifecycle. Each row names its reference evidence, its Uno
implementation, its positive **and** refusal readings, and one disposition: equivalent, deliberate adaptation, gap closed here, gap remaining, or out
of scope.

**The measurement trap, named in the inventory.** Seventeen of seventeen families, fifty-nine of fifty-nine proxy expectations and twenty-two module
identities were all true before this migration and none of them was a statement about functionality. A family can be credited while the shell that
presents it cannot render a footer mark, and a registry can hold every module ID while the graph publishes no opening hours. `F6` therefore treats
those numbers as scoped evidence — the family surface, and a registry — and makes its completeness claim contract by contract instead.

**Four contracts were accepted by the contract and published nowhere.**

- **Footer branding.** `branding.footer` was validated, then never composed: an operator could declare a footer mark and see nothing. The footer now
  paints the declared mark, decoratively and unannounced because the header already names the Site; a slot that was never declared renders nothing,
  so a Site with one mark does not grow a second copy of its name; a declared slot whose file is absent renders the wordmark, exactly as the header does.
- **Site-specific icon.** `branding.icon` was validated and unused, so every Site advertised the installation's own favicon. `metadata.icons` now
  states the Site's own icon with the media type its file name declares, and a Site that declares none keeps the installation icon rather than a link
  to nothing.
- **Qualified asset ownership.** The `zone` token was accepted and then ignored, so a declaration could name another owner's zone and still be served
  out of `public/brand/`; and any extension was served, with the content type left to the platform to guess. The zone must now be `brand`, the name must
  be one flat file name, and the extension must be one of six artwork types whose media type the document then states. Every one of those refusals
  refuses the whole presentation, so a half-read shell cannot appear.
- **The withheld localized place.** A place whose served locale could not resolve an address was skipped in code and never exercised: no served
  fixture authored one, so "withheld" was a claim without a reading. The gate now declares a place whose `de-CH` override asks for the international
  form and never supplies one, and proves the place — and its directions — absent from the German Page, absent from its graph, and present in the
  English Page where the form *was* supplied. Exactly one address survives, so the withheld place is absent rather than an empty row.

**Structured data now follows the authored business and branding contracts, and only where they granted it.** The publisher node can state the
classification the owner chose as its `@type`, the Site's own mark as an absolute `logo`, the authored social identities as `sameAs`, the weekly hours
as `openingHoursSpecification` with schema.org weekday names in the contract's own `0 = Monday` order, and exceptional days as
`specialOpeningHoursSpecification` with a closure written the way the vocabulary writes one — a zero-length range on that date. None of it is inferred
from visibility: a business section is visible copy until it names `structuredData` in a new `expose` grant (`panel`, `structuredData`), whose default is
the panel alone. The gate proves both halves from one server: the granted declaration publishes all of it, and the same declaration without the grant
publishes none of it while the panel still shows it.

**One action surface could not resolve the destinations the direction requires (`F6.4`).** The `content.actions` capability has always accepted a
same-document fragment, a classified `mailto:`/`https:` destination and an inert application reference; the `actions` *family* composed only the
fragment. An authored action list could therefore not point at the Site's own contact address or at a declared application link, although every other
action surface could. An entry now names exactly one of the three, a static destination is forwarded verbatim to the unchanged classifier (never
rewritten or vouched for), and an application reference is resolved by the document itself. `route`, `variant`, two destinations, an undeclared
reference and every destination the classifier refuses still refuse; the ledger row that recorded the narrower subset is marked superseded rather than
rewritten.

**Verified at this candidate (local).** Every blocking `run:` step of both hosted workflows, in their declared order — 50 steps, fail-fast, pinned
Chromium: bootstrap 19; architecture **47/47**; module boundaries with its self-test; extension **26**; both audits; lint; typecheck; unit
**1853/1853** in 70 files; the JSON-slice contract; a clean production build; the committed trace inspection; function inputs **6** and its self-test;
request integrity **38**; enabled states **72**; provider contracts **113**; `F1` **52**; `F2` **65**; `F3` **75**; `F4` **68**; `F5` **268**; docs;
the U05 wiring, lifecycle and diagnostics suites; U01 HTTP **109**; U03 HTTP **135**; the fixture-transaction suite; **U03 published HTTP
1402/1402**; the multisite contract; **multisite HTTP 183/183**; **JSON slice 478/478**; the 22-module contract and **HTTP 998/998**; the family
closure oracle **18/18**; the Vercel readiness contract and script; and independent distribution **216/216** across two clean rooms.

**Hosted confirmation and the production check are recorded at §8 of the inventory**, against `e9e0cf3`: `Verify U01 baseline` run
`46574189623` and `Uno Bootstrap Verify` run `46574189622`, each **success** on both `ubuntu-24.04` and `windows-2025`; the Vercel status for that
SHA, `success`, for deployment `GJiSpgXFj2nsgS6KtkqRwaEu3PvU`; and a live probe of `https://uno.provelopment.com` that shows the Site's own icon,
its graph's absolute `logo`, no unauthorized business claim, the byte-stable refusal, a refused submission and an unconfigured collector —
private delivery **OFF**, nothing transmitted.

**Genuine deficiencies, unchanged and not smoothed over.** `priceRange`, `aggregateRating`, `review` and `areaServed` have no authoring contract and
are not published; an opening-hours specification carries no time zone because schema.org has no property for one; media-control copy is English-only;
a runtime without `Intl` falls back to the authored `HH:MM`; an upgraded installation whose dictionary predates the footer and business vocabulary
shows reference words; and no reference source was ever *executed* in this workspace, so every reference row in the inventory is a reading of the
pinned commit rather than a run of it. Private delivery remains **OFF** and no provider was activated.

**Foundational contracts were reviewed rather than rebuilt.** Exactly one Entity, independent Facets and Sites, hostname and path-prefix publication,
Page and representation identity, JSON-before-Markdown precedence, the publication lifecycle, full-locale authority, governed properties with provenance,
suppression and exposure, and qualified public facts all keep their implementations and their evidence; the inventory says which is equivalent and
which is a deliberate adaptation, and why. The one shape difference previously asserted without proof — the donor's per-level
`declared`/`inherited`/`suppressed` maps against Uno's per-key cascade — is now stated as a test: an inherited value keeps its publication grant, and a
value a deeper level restates does **not** inherit an ancestor's grant, because carrying someone else's `publicContact` grant onto a value they never
saw would publish an address on the strength of their statement. Connect, the optional Resend and webhook adapters and opt-in analytics were reviewed
and left as they are: OFF by default, one attempt, no queue, no identifier, no live key — and this increment transmitted nothing.

## `F6.7`–`F6.11` — residual functionality closed, and one description corrected

**`F6.7`: the action surface is complete.** The donor's `actions` section authors four mutually exclusive destinations, a closed `variant`, and
a `heading`, `lede`, `align` and `surface` for the section itself. The capability it targets had always accepted three of those destination shapes;
what was missing was the fourth (`route`) and the whole presentation pair. An action now names exactly one of: a generated `#family-…` fragment, a
static `mailto:`/`https:` destination forwarded verbatim to the unchanged classifier, a **site-local route kept as an intent** that the publication
authority proves against this Site's own published Pages, or a declared application reference the document resolves itself. `route`, `variant`,
two destinations and an undeclared reference still refuse; the served proof is a real HTTP reading in which the proved route became the target
Page's own canonical address and the variant, alignment and surface reached the markup, with one labelled list item and no script, form or new
tab.

**`F6.8`: localization is complete, and it fails safely.** The last hardcoded interface string in the shell — an English `Telephone` label on a
contact fact the owner had not labelled — moved into the catalogue (`contact.labelPhone`), so a German footer is German in every word. The
fallback rule was wrong and is corrected: a Site's declared default could answer a Page written in **another language**, which is English chrome on
a German Page and indistinguishable from an authored translation. A same-language substitution is still allowed (`de-AT` answered by `de-CH`,
reported as a substitution, naming the locale that answered); a cross-language one now refuses the Page. Because the catalogue grows, an upgrade
needed a migration path rather than a wall: `scripts/uno-i18n-migration.mjs` audits every authored dictionary and Site override against the runtime
catalogue and names, per file, the exact keys an older file lacks — and invents no wording. The gate proves the complete installation, a stale
dictionary reported with precisely the key it lacks, and an override judged as the partial layer it is.

**`F6.9`: branding confinement is real, and ownership is distinguished from the zone.** The reader previously checked the *spelling* of a
declaration and a `stat` that follows links. It now proves the filesystem: `lstat` so a symbolic link is refused rather than followed, `realpath`
containment so a linked directory cannot carry a name out of the zone, a regular non-empty file of at most 256 KiB, a **signature match** against
the type the extension claims, and no `<script>` in an SVG. `public/brand/` is the zone; ownership is the declaration — a Site publishes a file by
naming it, so deliberate sharing is possible and a Site that names nothing references nothing. The gate declares a file whose bytes are HTML and
proves the word mark renders, the document never references it, and a *direct* request for it is answered by the static pipeline: the guarantee is
about the reference, not the file's presence.

**`F6.10`: the receiver contract is stated and verified, and one attempt is proved.** The versioned wire document is now asserted as a receiver
sees it: `source`/`version` literals, the `attempt` identity, the full qualified `page` provenance, the closed `fields` order, the `enquiry` the
contract accepted, and the operator's own `envelope` — with the credential present only when configured, and the legacy top-level
`name`/`email`/`message` shape asserted **absent**. Whatever the receiver answers — 2xx, non-2xx, redirect, timeout, refused destination, network
failure — the connector is called exactly once: no queue, no persistence, no retry. The deliberate differences from the pinned inquiry adapter are
recorded in `contact-enquiry.md`.

**`F6.11`: one description corrected, nothing replaced.** The inventory described the governed-property contract as scalar nearest-ancestor
semantics. That was a description error: Uno's governed public facts are **additive collections** — a deeper level adds its own telephone and email
facts, each with its own id, status and complete qualified branch as provenance, and an inherited fact is removed only by an explicit suppression
naming that fact's id. The nearest-wins scalar cascade that also exists is a separate authoring-compatibility surface for `brand.name` and
`contact.name`, not the public-fact contract. No implementation was replaced to make the document true; the document was corrected to match the
implementation, and the distinction between a genuine reference requirement and an optional vocabulary feature is now drawn explicitly, so
`priceRange`, `aggregateRating`, `review` and `areaServed` are recorded as not applicable rather than as deficiencies.

## Assurance concluded — independent acceptance, evidence reconciled, one scope decision open



**Independent verification and acceptance, recorded.** The Architect confirmed GitHub and Vercel production HEAD both at `ca90989`, both hosted
verification workflows successful, the demonstration and the three authored Pages serving, the production canonical URLs and locale declarations
correct, discovery, health, owned media and not-found responses correct, and the committed visual evidence sufficient to accept the responsive
starter. Operational production readiness is accepted. The production serving defect is closed. Nothing in this section is a self-assessment:
the acceptance is the Architect’s.

**Provenance, stated plainly.** Two kinds of statement appear above and they are not interchangeable.

- **Measured by the repository's own gates and evidence runs** — statuses, headers, languages, canonicals, robots directives, media types,
  overflow, broken images, console and request failures, focus order, disclosure state, structure counts, and the timing table (TTFB 61-62 ms,
  LCP 412/432 ms, nine resources). These come from the pinned Chromium and plain HTTPS requests, are reproducible, and are reported as measured
  values rather than certified performance.
- **Inspected independently** — the Architect’s review of the committed screenshots and of the live installation. That inspection is what the
  acceptance rests on; the measurements support it and do not substitute for it.

**Skip navigation, reconciled by a targeted re-test (no deployment).** The stored interaction JSON showed `firstFocus: null` and an empty hash for
one probe while the narrative reported a working skip link, so the reading was re-taken. From a fresh document, with no programmatic focus, one
Tab then Enter: the first keyboard stop is the skip link (`href="#main"`), activating it performs the fragment navigation and the reading
position moves to the landmark. `document.activeElement` remains `body`, because `<main id="main">` carries no `tabindex` — standard browser
behaviour for a fragment target that is not focusable. The earlier probe began from a page whose focus was already deep in the document, so it
measured a different start condition rather than different behaviour; the record is retained and labelled, and `skipRetest` in the same file is
now authoritative. An optional future improvement — `tabindex="-1"` on the landmark, which would also move the focus ring — is noted for the
next meaningful update and is **not** treated as a release defect, so no production change was made for it.

**Function-input gate, stated for what it is.** `scripts/verify-u07-function-inputs.mjs` enforces a **named** list of required inputs per
consuming bundle (the three declarations, the starter Home source and the owned-media zone for the Page; the declarations for the responder,
health, robots, sitemap and media bundles). It detects the defect class that broke production — a bundle that reads an input it does not carry —
for those named inputs. It does **not** discover new authored sources or assets by itself: a future input must be added to the contract by hand,
and `--self-test` proves only that the named requirements are enforced rather than merely reported.

## Open decision — U05 validated public contact-property projection

One decision remains. It is a scope decision, not a defect, and it is the only thing between the current release candidate and a clean release
statement.

**What exists today.** Publishing a contact fact is supported by authoring it: a Page whose `content.actions` authors `mailto:` or `tel:` renders
that destination character for character as a live anchor, and a Page that does not author it carries nothing. The closed property layer’s
`public` boolean is authorship metadata only and projects nowhere; every declared `contact.*` property is `public: false`, the renderer and the
island never construct `mailto:`/`tel:`, and the published gates assert no served Page carries a contact transport.

**Option A — complete the canonical projection.** Define an approved contract for how a validated `public` contact property is named, escaped and
placed in a Page, implement it, and gate it. Cost: an EFS schema decision plus renderer, presentation and publication-gate changes across the
property boundary — a contract change on the release path, with new canonical decisions (naming, escaping, placement, precedence against authored
content) that the Owner would have to approve before implementation.

**Option B — formally defer it from `0.1.0`.** Record that projection is out of scope for the first release, keep authored content as the
sanctioned way to publish a contact fact, and keep the property layer closed.

**Recommendation: Option B.** The user-visible capability already exists through the authored-content path and is proven in both directions; the
property layer is private and closed, which is the safer default. Deferring is explicit rather than silent, and it moves no contract onto the
release path for no new user-visible capability.

**Exact consequence of deferring.** For `0.1.0`, an adopter who marks `contact.email` public and authors no action sees **no** contact address
rendered: the flag has no rendering effect, and nothing leaks either. To publish a contact address, the adopter authors it in Page content. If the
Owner later approves Option A, that is a normal, separately gated increment rather than a correction.

## Release handoff

| Item | Value |
| --- | --- |
| Product | `provelopment-foundation-uno@0.1.0` |
| Git HEAD | `ca90989` (GitHub and Vercel production identical) |
| Hosted verification | both workflows successful on both hosts and both bootstrap runs |
| Distribution | 90 files, tree digest `604e191ab0f4f4f1a11c00e779d43bf8dfa34999fdff48fd608937825fd37075` |
| Production | `https://uno.provelopment.com` |
| Contact delivery | OFF |
| Analytics | OFF |

**Preserved and unchanged by this assurance pass.** The two independent clean-room installations, upgrade, rollback and recovery, the
security and privacy controls, licensing, the accessibility and responsive evidence, the 17/17 family parity, the 59/59 proxy parity, the 22/22
module identities, and the hosted cross-platform verification at `ca90989`.

**Not done, and not authorised here:** no release tag, no published package, no provider activation, no credential, no domain change, and no
deployment for this report. The stable production installation at `ca90989` was preserved exactly as the Architect verified it.

**Where this record lives.** These assurance notes are committed locally on top of `ca90989` and are deliberately **not** pushed, so that no build
is spent publishing a report. They ride with the next meaningful, verified repository update, as directed.

**Open items for the Owner.** One: the U05 projection decision above (recommended Option B). Everything else in Foundation Uno is verified and
operational.

## Completion pass — Owner-directed parity, hexagonal architecture, Connect, contact and Resend

**Applied direction.** The prepared roadmap amendment `1d91c09` was cherry-picked onto the local assurance history as
`e0f3685`, so `11dff19` and `b8927b8` are preserved. The Foundation reference is pinned at `fa599973` and `ca90989`
remains the last deployment. Nothing here is self-accepted; it is submitted for the independent audit.

**1. Modular hexagonal architecture, enforced rather than arranged.** Layers are now proven by a resolved-edge gate
(`scripts/verify-uno-module-boundaries.mjs`): **78 files, 169 resolved edges, 0 violations**, covering static imports,
type-only imports, `export … from`, side-effect imports and dynamic `import()`. Its `--self-test` builds a temporary
tree with one violation of each kind — a Node import in the framework-free core, an inward layer escaping outward, an
unresolved specifier, a client component importing a server adapter, and a cycle — and fails unless all five are
reported.

Responsibilities were moved, not renamed:

| Responsibility | Before | After |
| --- | --- | --- |
| Whether a form may render or submit | the route and a boolean prop | `src/core/contact/uno-contact-authorization.ts`, one policy for both |
| The message a provider receives | the route | `src/core/contact/uno-contact-message.ts` |
| Which transport exists | the route | `src/adapters/mail/uno-mail-transport-selection.ts` behind `src/core/ports/uno-mail-transport.ts` |
| Which modules this build enables | implicit | `src/composition/uno-composition.ts`, consulted by the serving path |
| Deployment environment names | `src/config` (reached by an adapter) | `src/core/deploy/uno-deploy-environment-names.ts` — a real violation the new gate found and this pass fixed |

**2. Module extensibility, proved by exercise.** `src/core/modules/module-registry.ts` is a typed, versioned,
fail-closed registry; `src/components/uno-module-host.tsx` is the only bridge to React. `tests/unit/uno-module-registry.test.ts`
registers an additional synthetic module, validates its props through its own reader, invokes and renders it, disables it
(render and validate both refuse), then removes it — and separately proves the refusals for an unknown capability, an
incompatible version, a duplicate, a missing dependency and a removal another module still requires. No unrelated
module, Page-document rule, routing policy or EFS declaration was edited to achieve it.

**3. Connect incorporated; licensing reconciled.** `src/connect/` is an adapted subset of the Owner-owned Connect
module (`modules/connect/src` at `fa599973`), incorporated under Uno’s Apache-2.0 `LICENSE` by the Owner’s direction of
2026-11-28. `src/connect/PROVENANCE.md` records the exact upstream contracts, the adaptation and the boundaries; the
distribution notice now states the incorporation instead of claiming no donor source ships. There is no external
Connect runtime, package dependency or submodule, and no earlier exclusion survives.

**4. Public contact and SIMPLE enquiries.** Publication and delivery are now independent, and neither is inferred.

- **Exposure is explicit.** `src/core/efs/properties.ts` gained one exposure token, `publicContact`, admissible only on
  `contact.email`/`contact.phone`, only with `public: true`, and never with a suppressed (`null`) value. `public` alone
  still publishes nothing.
- **Connect decides.** `projectPublicContact` answers `available`, `absent` or `unavailable` — three outcomes, never a
  boolean — keyed by the verified Site, checked against the verified authorisation reference and the Page’s own
  publicity, and it builds the finished `mailto:`/`tel:` itself. A mailbox that could carry a header, a parameter or a
  second recipient is refused.
- **Provenance survives.** `src/application/project-uno-public-contact.ts` carries the declaring level and identifier
  into the projection, so an inherited fact is published with the ancestry that authorised it.
- **One slot, resolved.** A Page asks with a declared `linkId` of `public-contact-email`; an unresolvable reference
  renders inert text. The demonstration now declares `contact.email` publicly and exposes it, and Home renders the live
  `mailto:hello@example.com`.
- **Submission re-establishes everything.** The handler re-plans the claimed Page through the same publication
  authority, reads the form reference from that Page’s own validated document, and refuses a claim that disagrees with
  what it proved. Render and submit share one policy, so they cannot disagree.
- **Bounded and closed.** The body is read as a bounded stream (8 KiB, reading stops at the bound), the origin must
  agree with the host when present, the honeypot is checked first, exactly one transport attempt is made, and there is
  no queue, retry, scheduler or store.
- **Truthful outcomes.** `off`, `unavailable`, `unauthorized`, `invalid`, `accepted`, `accepted-not-sent`, `refused`
  and `ambiguous` each render their own sentence, from localized copy (English and Spanish, with an English fallback).

**Findings from the earlier source audit, resolved:** the section-derived Page path (`page="/${node.id}"`) is gone —
the form posts the served route path; an unverified POST now re-plans the Page; whole-body buffering is replaced by a
bounded stream; duplicate DOM ids cannot occur because one Page declares at most one form reference; and global
enablement is replaced by three independent facts (a Site-authored contact fact, a Page-declared form, an
operator-selected transport).

**5. Optional Resend adapter.** `src/adapters/mail/uno-resend-mail-transport.ts` sits behind the mail port: one fixed
HTTPS destination, pinned resolution with private answers refused, no redirects, bounded request/response/exchange,
a sending-only key read at call time, a domain-restricted sender, server-allowlisted recipients, a validated visitor
`Reply-To`, plain-text-only messages, an opaque idempotency key, and closed redacted diagnostics. It ships with
`deployment/uno.env.example` (placeholders only) and `.documents/Architecture/connect-mail.md` (account security,
dedicated subdomain, SPF/DKIM/DMARC, key creation and least privilege, secret storage, environment separation, testing,
monitoring, rotation, revocation, disable and incident response). No key exists, no DNS record was touched, no provider
was activated and no real message was sent.

**6. Verification at this candidate.**

| Gate | Result |
| --- | --- |
| Unit (vitest) | **1513 pass, 0 fail** across 44 files |
| Architecture (`u01-boundaries`) | **47 pass, 0 fail** |
| Resolved dependency boundaries | **78 files, 169 edges, 0 violations**; self-test reports all 5 injected kinds |
| Lint / typecheck | clean |
| Production build | succeeds; `/`, the three Pages, `robots.txt`, `sitemap.xml`, `/api/contact`, `/api/analytics`, `/api/uno-health`, owned media and the proxy all emit |
| Function-input contract (`verify-u07-function-inputs`) | **6 pass, 0 fail** (named inputs per consuming bundle) |
| Packaging trace (`verify-u03-trace`) | only the declared inputs and authored sources ship |
| Distribution (`verify-u06-distribution`) | **195 pass, 0 fail** — two independent clean rooms, upgrade, rollback, recovery, reproducibility, contact OFF |
| Bootstrap | **19 pass, 0 fail** |

**Distribution identity at this candidate:** 108 files, tree digest
`73291436b0645a8b32fe09614ff3c58314ffbf4721cbf9d221f3c7fe210418e0` (it supersedes `604e191a…`, which described the
previous 90-file tree).

**7. What this pass did not do — stated, not hidden.**

- **Full Foundation parity is not claimed.** The family inventory (17/17), proxy parity (59/59) and module identities
  (22/22) measured slices, not the whole product. Remaining applicable gaps, carried forward explicitly: maps and
  directions adapters, a booking adapter, the OpenGraph image route, the contact-inquiry webhook provider variants and
  the video provider adapters. Each is a deliberate deferral chosen to keep this pass verifiable, and none is described
  as done.
- **Abuse protection is per instance.** The in-process limiter is not distributed, and the operator guide says so.
- **Connect is an adapted subset.** The upstream runtime, Hub/Spoke registry and durable delivery are not part of Uno and
  are not implied by SIMPLE.
- **No live provider.** Resend is proved with deterministic mocked responses only; contact delivery and analytics remain
  OFF in production.
- **No independent audit has occurred.** This report is the Implementation Agent’s statement of what was built and
  measured; the Architect prepares the audit, and the auditor inspects the codebase rather than this narrative.

**8. Live production verification of this candidate.** Candidate `179da66` was pushed (`ca90989..179da66`) and deployed by
the existing Git-to-Vercel integration. The deployment marker is behavioural: `/en-001` began serving the newly
authorised `mailto:hello@example.com`, which no earlier candidate could produce. Live HTTP: **17 of 17** checks pass
(three Pages, discovery, health, the `/en` redirect, the undeclared 404, production-origin canonicals, exactly one
public contact anchor in the markup with no invented `tel:`, an unverified submission refused `403` before any
transport, a form-less Page refused `409 off`, and an extra field never reaching composition). Live browser: **24 of 24**
combinations pass (two colour schemes, 320/390/768/1280 px, three Pages) with no overflow, broken image, console error or
failed request, the skip link still the first keyboard stop, and the contact anchor visible and focusable at 320 px.
Detailed evidence: `.documents/Reports/evidence/u08-live/findings.md`.

## Exact-head verification integrity and the contact/architecture corrections — candidate `5ce6b23`

**Why the hosted workflow failed, and what was actually wrong.** Both hosts failed at preflight because two gates compared
`deployment/efs/manifest.json` against the digest it had *before* the authorised public-contact declaration. Refreshing that
hash would have erased the only record of what changed; deleting the assertion would have removed the protection. The fix is
`scripts/uno-published-baseline.mjs`: a **semantic** expectation of the Entity, Facet, Site, locales, Pages, publications,
sources and governed properties; a **mutation proof** that applies nine mutations to a structured clone and reports what the
baseline said about each (a baseline that accepts its own mutations now fails); and a **byte-exact restore proof** that
captures digests at process start and compares against reality afterwards instead of a constant. The retired digest is kept
as recorded evidence, and the selection digest stays byte-pinned because nothing altered it. The same reconciliation is
applied to the published-HTTP, multisite, JSON-slice and 22-module gates, whose hermetic guard now asserts the semantic
markers and the mutation proof.

Three real defects surfaced while proving that fix, each fixed rather than worked around:

1. **A self-inflicted verification regression.** Rewriting files with CRLF broke the 22-module guard, which compares
   multi-line markers in the runner source. Authored text is now normalised to LF; the guard passes 60/60.
2. **A local-only build artefact polluted the trace proof.** A `release/` directory left by the packager was traced into the
   server payload, so the trace gate failed locally while CI would have passed. Removing the artefact restored a bounded
   payload (10 project entries).
3. **A directory import that built under Next and crashed a gate.** `src/connect` was imported as a directory, which
   TypeScript resolves and the Node ESM loader the gates use does not. Every specifier is now file-level, and the
   dependency gate reports `directory-import` as its own violation kind with a self-test case.

**Corrections delivered in the same candidate.** Generic application links now resolve through an inward-owned boundary:
`src/core/links/uno-application-link.ts` resolves a Page's declared `linkId` through injected resolvers keyed by the
declaration's application key, composition owns the only key-to-capability mapping, prose lists and stand-alone actions both
use it, an unresolved reference stays inert, and a `mailto:` that could carry a header or a second recipient is refused.
Private delivery is separated from public facts: recipient, sender and Reply-To come from a server-only policy; a form exists
only when an operator explicitly enables it and names the exact Site and Page; an enabled but unplaced form is refused for
both render and submission; and a contact fact no longer activates anything.

**Verified locally at this candidate:** unit 1518/1518; architecture 47/47; resolved boundaries 82 files / 174 edges / 0
violations with a 6-kind self-test; lint and typecheck clean; production build clean; published-Page gate **1386 passed, 0
failed** (the exact CI blocker); distribution **195 passed, 0 failed**, digest `8b5705fee36b349ac9d645a168844c383ec4cb34a2adc7fd7d85a4d819ccf825`.

**Still incomplete, and not claimed:** the Page reader remains a capability switch, so the registry is populated but the
production rendering path does not yet consume it and no genuinely new 23rd capability has been exercised end-to-end; the
contact submission is not yet behind one application use case (validation, policy, composition and transport are extracted,
the orchestration is not); page- and representation-level fact scopes are resolved by the property layer but not exercised by
the contact projection, and fact-level duplicate/collision rules are unchanged; the enquiry has no `subject` field; copy is
English and Spanish only; idempotency is an FNV digest rather than a high-entropy key; provider response classification has
not been re-reviewed against the live API contract; there is no multi-instance abuse mechanism; and the maps, booking,
OpenGraph image, video-provider, inquiry-webhook and localised-dictionary items remain deferred. The browser gates for the
multisite, JSON-slice and 22-module surfaces were not re-run locally in this pass, and the hosted workflow result at this
candidate was not yet observed when this section was written.


---

## R-A1–R-A4 remediation pass — independent audit findings

**Base candidate:** `481bc5e9e6dfafc48da16398b4b360f0346184f1` (A2 — documentation-only over `ffe053c`).
**Authority:** the canonical PLAN (`U00–U07` delivery gates; there is no U08) and BLUEPRINT (Approved A1), plus the
independent Cline Plan-mode audit verdict **REVISE**.

### Resolved

| Finding | Severity | Resolution |
| --- | --- | --- |
| **F-01** — `foundation-v1` emitted `origin` as a URL-origin *string*, not the pinned `ContactInquiryOrigin` object; `publicationId`/`bindingId` exist nowhere in Uno | High | The optional `origin` is now **omitted**, never fabricated. The pinned contract makes it optional, and a single-Entity Installation has no publication/binding identity to state. Provenance still reaches that receiver as `x-uno-*` headers. `canonicalOrigin()` removed. |
| **F-02** — body key order differed from the pinned sender while the comment claimed it matched | Low | Keys are emitted in Foundation's own order — `id, name, email, subject?, message, locale, submittedAt` — and `subject` is omitted when the authored form never offered one. |
| **F-01b** — an authored field subset could produce a *falsely* compatible Foundation document | High | `foundationFieldIssue()` refuses before serialization (`contact:foundation-fields-incomplete`) when `name`, `email` or `message` is absent. No send occurs. |
| **F-03** — mixed scalar/governed contact authoring appeared to silently discard scalar declarations | **Withdrawn** | Not a defect: `manifest-graph.ts:363` refuses a branch authoring both (`fact:competing-authority`) before the resolver runs, with coverage at `tests/unit/efs-manifest-facts-authoring.test.ts:168,203,238`. The finding was derived from reading the resolver in isolation; the graph gate was already correct. |
| **R-A2a** — inward-owned contact ports depended on a builtin implementation type | Medium | The enquiry-field vocabulary moved to the framework-free core contract `src/core/modules/contact-fields.ts`; `interaction-contact.ts` re-exports it unchanged, and `core/ports/uno-enquiry-ports.ts`, `core/contact/uno-mail-contract.ts` and `core/contact/uno-contact-submission.ts` now import the contract, not the implementation. |
| **R-A2b** — the bundle-privacy gate silently reported PASS when its configuration was unreadable | High | An unreadable/malformed `deployment/uno.config.json` is now a hard FAIL with a diagnostic. A deterministic sentinel `selfTest()` proves every rule actually detects (`--self-test`, wired first in `test:bundle:privacy`). |
| **F-04** — `source-inventory.md` presented a pre-implementation 17-family matrix as current | Low | The matrix is labelled **SUPERSEDED / historical**, points at the live `u04-family-parity.md` ledger, and states that families are compositions, not the 22 capability identities. |

### Verification actually executed (this tree, this pass)

| Check | Command | Result |
| --- | --- | --- |
| Typecheck | `tsc --noEmit` | exit 0 |
| Lint | `eslint .` | exit 0 |
| Unit suite | `vitest run tests/unit --exclude "**/.temp/**"` | 71 files, **1889 tests**, 0 failed |
| Contact delivery | `vitest run tests/unit/u05-contact-delivery.test.ts` | **34 tests** (2 new: optional-`subject` omission; required-field refusal) |
| Architecture | `node --test tests/architecture/u01-boundaries.test.mjs` | **47/47** |
| Dependency boundaries | `verify-uno-module-boundaries.mjs` (+`--self-test`) | 168 files, **482 resolved edges, 0 violations**; self-test reports **9 injected violations across 6 kinds** |
| Production build | `next build` | exit 0 |
| Client-bundle privacy | `verify-bundle-privacy.mjs` | 17 client files scanned, **PASS** |
| Privacy detection proof | `verify-bundle-privacy.mjs --self-test` | **5/5** rules detected on deterministic sentinels |
| Privacy fail-closed proof | gate run with `uno.config.json` absent | **exit 1** with `FAIL config`, then config restored |

### Historical evidence and scope notes (F-05, F-06)

- **`u07-live` / `u08-live` remain evidence for their *own* candidate** (`179da66`), not for this one. They are preserved
  unmodified. `u08` is **not** an approved stage: the canonical PLAN defines U00–U07 only.
- The root `/` informational demonstration is a **non-indexed** surface (`noindex,nofollow,nocache`) inside a protected
  route group. Non-indexability is **not** access protection and is not claimed as such; the three authored `en-001`
  starter Pages (Home, About, Components) are unchanged and no publication change was made.

### Genuine remaining limitations of this pass

Not executed here, and therefore **not** claimed as passing at this candidate: the `verify-u01`…`verify-u06` scripted
gates, real HTTP/browser evidence at 320/390/768/1280, the 22-module consent matrix, accessibility/contrast/performance
audits, two clean-room installations, upgrade/rollback/tamper/recovery, localised (full-locale) coverage, hosted
Ubuntu/Windows CI at this exact head, and live HTTPS verification at `https://uno.provelopment.com`. Delivery remains
**OFF**; no provider was activated, no message was transmitted, and no credential, DNS record or infrastructure change was
made.


---

## R-A1–R-A4 completion pass

**Base candidate:** `7171802c6ced6860319762eea32ece007d788b44`.
**Artifact digest (this tree):** `aece380cd9d4e0ff43b5c50290819bef9eab8392de963855c328a9113e7ca39c`.

### Residual R-A1 — explicit authored exposure (§5)

BLUEPRINT §5 requires every locally authored fact to carry an **explicit** `exposure: "public" | "internal"`. The reader
had accepted omission and silently defaulted to `internal`, which is not an authored declaration: one reader could call
silence "internal" while another read it as "public", and any future default change would publish a fact whose author
stated no intent.

- `readPhoneFact`/`readEmailFact` now refuse omission with the new closed reason `fact:missing-exposure`, added to
  `FACT_REFUSAL_REASONS` so it is enumerable and documented.
- The **shipped** `deployment/efs/manifest.json` already declared `exposure` on both facts, so nothing published changes.
- **No migration can expose a private fact.** The scalar compatibility bridge still maps `public: true` **without** an
  `expose` grant to `exposure: "public"` with no surface, which is inert (eligibility needs `expose`), and `public` absent
  to `internal`. The bridge is unchanged, and the existing proof that an unexposed fact is distinguishable from no fact at
  all still passes.
- Proof: `efs-property-facts.test.ts` gains "refuses a fact that states no exposure instead of defaulting one", asserting
  the refusal for both channels **and** that both intents remain accepted.

### Residual R-A2 — whole-tree dependency verification

- **Bare Node builtins** are now classified. `node:fs` and `fs` are the same module; only the prefixed form was recognised,
  so a framework-free-core file could reach the filesystem as a "harmless bare specifier". `NODE_BUILTINS` covers the whole
  stable surface, including subpaths (`node:fs/promises`).
- **Comments are stripped before scanning**, so a commented-out import is not an edge and a block comment cannot swallow
  the real import after it. Only whole-line `//` comments are removed, so a URL inside a string is never mistaken for one.
- **Mutation-sensitive evidence.** The self-test now injects **11 violations across 6 kinds** (was 9), and additionally
  asserts three spelling probes individually: a bare-builtin import in core is classified, a **multiline** import across a
  line break still resolves to a forbidden layer, and a **commented-out** import produces **no** edge. A silent spelling gap
  now fails the probe rather than passing it.

### Residual R-A2 — client-bundle privacy

- **Environment-backed private authorities.** The gate read only the committed configuration, so a destination supplied as
  `UNO_CONTACT_WEBHOOK_URL` — or a mailbox under any `UNO_*` name — could sit in a client chunk unreported. `UNO_*` values
  that are URL- or mailbox-shaped are now needles too; nothing is invented and no credential is used as a needle.
- **Redacted diagnostics.** An `operator-destination` finding previously printed the destination it found, turning the
  diagnostic into a second disclosure. `redact()` replaces the value with its length and a stable non-reversible fingerprint.
- The sentinel self-test now also asserts that **no diagnostic quotes the detected value**, and the fail-closed refusal for a
  missing or malformed configuration is preserved.

### Analytics, enablement and branding confinement

No dedicated gate script exists; the assurances are covered by gates that pass at this candidate: `verify-u06-distribution`
asserts *analytics is OFF by default: no beacon is rendered* and *the collector accepts nothing*, and
`uno-architecture-graph` reports `client modules: 2` with no client/server leak, so no analytics or branding module reaches
client bytes. No deficiency was demonstrated, so no speculative redesign was made.

### Verification executed at this candidate

| Gate | Result |
| --- | --- |
| `tsc --noEmit` / `eslint .` | 0 / 0 |
| Unit suite (`tests/unit`, `.temp` excluded) | **71 files, 1890 tests, 0 failed** |
| `test:architecture` | 47/47 |
| `test:boundaries` (+`--self-test`) | 168 files, **482 edges, 0 violations**; self-test 11 violations / 6 kinds |
| `test:architecture:graph` | 169 modules, 463 edges, PASS; 13/13 contract tests |
| `build` | exit 0 |
| `test:bundle:privacy` | 17 client files, PASS; 5/5 rules on sentinels, no diagnostic quotes a value |
| `test:distribution` | **216 passed, 0 failed**, reproducible digest `aece380c…` |
| `test:seo` `test:locale` `test:presentation` `test:actions` `test:media` `test:contact:states` `test:providers` `test:docs` | all exit 0 |
| `uno-brand-copy` `r1-provider-contract` `u05-integration-wiring` `u05-lifecycle-contract` `u04-22-module-consent` `u03-multisite-contract` `u03-fixture-transaction` `verify-vercel-readiness` `u04-json-slice` `node26-security-floor` `u04-security-exception` | all exit 0 |

### Historical versus current evidence

- `u07-live` and `u08-live` are evidence for **their own** candidate (`179da66`) only. They are preserved unmodified and
  are **not** evidence for this candidate. There is no U08 stage: the canonical PLAN terminates at U07.
- The root `/` informational demonstration is a **non-indexed** surface inside a protected route group. Non-indexability is
  **not** access protection and is not claimed as such. The three authored `en-001` starter Pages (Home, About,
  Components) are unchanged and no publication change was made.

### Genuine limitations of this pass

Not executed here, and therefore not claimed: the server- and browser-dependent hosted steps (`test:http`,
`verify-u03-http`, `verify-u03-published-http`, `verify-u03-multisite-http`, `verify-u04-json-slice`,
`verify-u04-22-module-consent`, `verify-vercel-readiness`, `test:contact`, `test:extension`, `pnpm audit`), confirmation of
hosted Ubuntu/Windows results at this head, and the fresh 320/390/768/1280 browser evidence set. Delivery remains **OFF**; no
provider was activated, no enquiry transmitted, and no credential, DNS record or infrastructure change was made.

---

## Verification-defect closure and integrated verification

**Base candidate:** `7365be02b619b7c8f5bbfffcac93e8028e8e483d`.
**Artifact digest: unchanged at** `aece380cd9d4e0ff43b5c50290819bef9eab8392de963855c328a9113e7ca39c` — this pass changes only the
verification mechanisms and their tests, so the shipped bytes are identical to the base candidate.

### Defect 1 — the combined dependency-scanner gap (closed)

The two scanners split the problem between them: `verify-uno-module-boundaries.mjs` read a multiline import but resolved no
alias, while `uno-architecture-graph.mjs` resolved `@/*` but stopped its import clause at the first line break. A core module
importing `@/adapters/...` across lines therefore escaped **both**.

- The graph's import clause is now newline-tolerant (`[^;]{0,400}?`), and both scanners classify a **bare builtin** (`fs`) as
the `node:` edge it is. The graph additionally treats an unprefixed builtin as `kind: "node"`, so a pure layer can no longer
reach the filesystem through the short spelling.
- The boundaries scanner now resolves `@/*` to `src/*`, and checks client/server separation **transitively**: a client module
reaching an adapter through a legal intermediate module is still a browser-bundle leak. Direct leaks remain reported as
before; only newly visible ones are reported by the transitive pass.
- **The gap was material and is now measured:** the graph's resolved edges rose from **463 to 529** (+66 previously invisible
edges) and it still reports **zero findings**, so the closures expose real structure without inventing violations.
- Mutation-sensitive proof: the boundaries self-test injects **16 violations across 6 kinds** (from 11) and asserts five
  spelling probes individually — bare builtin, multiline, commented-out (must stay silent), **aliased multiline**, and
  **transitive client/server**. The graph contract gained five cases, including the exact combination
  (`import {\n read,\n} from "@/adapters/io/reader"` in `core`) and a transitive leak routed through a legal intermediate.

### Defect 2 — environment-authority ingestion in the bundle-privacy gate (closed)

- The gate now takes its needle names from the **modules that read them** (`PRIVATE_AUTHORITY_MODULES`), not from a copy of
the list: a renamed variable either follows automatically or the extraction returns `null` and the gate **fails closed**.
- Values are split exactly as their readers split them, so a **comma-separated recipient list** contributes one needle per
recipient — a bundle carrying only the second of three is detected. A mailbox is an address, a URL a destination, and any
other value long enough to be a **token or API key** is compared **exactly**, because an arbitrary token has no shape a
pattern could find. Short and numeric scalars (`home`, `5000`) are deliberately not needles.
- A sixth rule, `configured-secret`, reports these; every diagnostic is redacted, and the sentinel self-test now also proves
that **no diagnostic quotes the detected value** and that a comma-separated list is genuinely split.
- Regression tests: 9 contract tests (from 5), all with deterministic synthetic values (`*.invalid` mailboxes, a fixed fake
token and a fixed fake provider key). No real credential is read, written or printed.

### Integrated verification actually executed at this candidate

| Gate | Result |
| --- | --- |
| `tsc --noEmit` / `eslint .` | 0 / 0 |
| `vitest tests/unit` | **71 files, 1890 tests, 0 failed** |
| `test:architecture` | 47/47 |
| boundaries `--self-test` / gate | 16 violations / 6 kinds; 168 files, 482 edges, 0 violations |
| graph contract / graph | 18/18; 169 modules, **529 edges**, 0 findings |
| `test:http` `verify-u03-http` `verify-u03-published-http` `verify-u03-multisite-http` | all exit 0 |
| `verify-u04-json-slice` `u04-json-slice` `verify-u04-22-module-consent` `u04-22-module-consent` | all exit 0 |
| `verify-vercel-readiness` (+ its contract) | exit 0 |
| `test:contact` / `test:extension` | exit 0 / exit 0 |
| `pnpm audit --prod --audit-level high` / `pnpm audit --audit-level high` | **No known vulnerabilities found**, exit 0 both |
| `build` | exit 0 |
| `test:bundle:privacy` | 17 client files PASS; 6/6 sentinel rules; split and redaction proven |
| `test:distribution` | **216 passed, 0 failed**, reproducible digest unchanged |

This closes the eleven locally omitted blocking commands named in the previous section.

---

## Consolidated remediation — CR1–CR6 (RR2–RR5 revisions)

**Base candidate:** `d97054264200088e185cba8ab9950290e8bcac0c`. The eleven Architect-accepted findings (A-01, A-02, RR2-M1,
RR2-M2, RR3-BR1, RR3-BR2, RR3-AN1, RR4-01, RR4-02, RR4-03, RR4-04) and the three RR5 findings are addressed below in the six bounded
increments the direction named. No U08 stage was introduced and no product stage was closed.

### CR1 — module lifecycle and architecture assurance

- **One prerequisite decision.** `src/core/modules/module-registry.ts` now derives availability — registered, not disabled, and every
  declared prerequisite available — and uses it for registration, enablement, disablement, removal, `enabled()`, `isEnabled()` and therefore
  the renderer host and live document admission (`unoPageModulesAdmitted` takes the lookup it is given, so a caller cannot bypass the rule).
  Disabling a prerequisite refuses while an available dependant declares it; removal refuses while any dependant exists; re-enablement after
  removal is `module:unknown-module`. New closed reason: `module:dependency-unavailable`.
- **Complete transitive dependency verification.** `scripts/uno-server-only-specifiers.mjs` is the one definition of a server-only package
  terminal; both scanners now walk the client closure and report the *intermediate's own* Node-builtin, server-only-package or server-layer
  edge. Negative controls: `node:fs`, bare `path` and `server-only` through a permitted component hop; positive control: `next/image` through
  the same hop stays silent. The graph's closure bug (the seeded set omitted direct targets) was found by these controls and fixed.
- **Extension gate reliability.** `runWithFinalChecks` derives the exit status **after** the final checks, so restoration and final-phase
  failures fail the build; `--self-test` proves failing-final → 1, sound-final → 0, failing-body → 1. The uncomposed refusal is now proved
  with the authored Page and route **held constant**: a control Page declaring only approved modules is served 200 in the same manifest in
  every state, so the refusal is the capability's decision, not a missing Page. Registration, admission, render, disablement, removal and
  independent restoration are each asserted.

### CR2 — authoritative private configuration assurance

- `src/core/contact/uno-private-configuration.ts` is one machine-readable classification (recipient list, sender, reply-to selector,
  destination URL, host allowlist, opaque credential, provider key, platform marker, control). It names no reader — a framework-free core file
  may not name an adapter — and the gate enforces it against the real readers in both directions.
- Ingestion is by **kind**, not shape: only a recipient list and a host allowlist split; a short, numeric, name-shaped or comma-bearing
  credential is a needle at any length; control values are never needles. Diagnostics quote neither the value nor a guess-checkable fingerprint.
- 17 deterministic self-test cases and 13 contract tests cover short/numeric/comma/name-shaped values, multiple recipients, the exact Resend
  key, partial and malformed authority, control values, clean bundles, and all three enforcement failures.

### CR3 — branding and analytics contracts

- **The whole namespace is mediated.** `next.config.ts` declares one `beforeFiles` rewrite — `/brand/:path*` → `/api/brand/:path*` — because a
  `beforeFiles` rewrite runs ahead of the filesystem, which is the only place the static handler could answer an existing file. The readiness
  gate was made structural: one `source`, one `destination`, both the approved literals, no redirect marker and no `afterFiles`/`fallback` entry,
  with a mutation probe. `src/proxy.ts` keeps its own early refusal for any `/brand/**` name this build does not admit, so the namespace has no
  unmediated remainder. Proven over the production serving pipeline: a nested file that exists on disk and a flat file of a non-artwork type are
  both refused with no bytes.
- **Inert artwork is positively defined.** `src/adapters/brand/uno-brand-asset.ts` now requires a real SVG document root in the SVG namespace,
  refuses `<!DOCTYPE>`/`<!ENTITY>` and any non-leading processing instruction, and admits only an allowlisted inert element vocabulary — so
  `<script>`, `<foreignObject>`, `<image>` (any embedded media, including an SVG data URI), animation, nested documents and every future element
  are refused without a threat list. References must be `#fragment` or an inert non-SVG data image; `@import` and fetching `url()` are refused.
  The committed mark still resolves and delivers its exact bytes. The trusted immutable deployment-tree assumption is stated in the reader.
- **Analytics tells the truth about a 2xx.** `forwardUnoAnalyticsEvent` returns `forwarded` only for a **complete** 2xx; a truncated 2xx, an
  oversized body and a redirect are `uncertain` with their own reason; a non-2xx is the collector's refusal; a timeout/transport error is a
  failure. The route answers `504` for `uncertain` and never retries. Eight injected-connector tests cover every case.

### CR4 — independent handoff and release identity

- **The installer travels inside the release.** `scripts/package-release.mjs` ships `scripts/install-release.mjs`, and `OPERATIONS.md` documents
  the literal commands (`verify`, `install`, `upgrade`, `rollback`) that run from the directory holding the release, not from a checkout.
- **Release identity is validated before any write.** `RELEASE.json` now records `record: 1`, the exact 40-character commit, name, version, the
  expected toolchain, file count and the aggregate digest; the packager refuses a tree without an exact commit. Manifest entries are confined to
  canonical relative paths (route groups and dynamic segments allowed, `.`/`..`/absolute/backslash/control characters refused), duplicates are
  refused, unlisted files are refused by name, and the installation destination is confined (no filesystem root, no overlap with the release).
- **Self-consistency is not authentication**, and the notice, `RELEASE.json` and the operator guide all say so: the anchor is `SHA256SUMS` or the
  archive checksum compared with a publisher value obtained by another channel.


### CR5 — adopter ownership, activation and recovery

- **The complete adopter inventory** is carried forward: authored content and declared media (`deployment/efs/content`, `deployment/efs/capsule`,
  `deployment/efs/assets`), adopter brand content (`deployment/content/assets`, `public/brand`), dictionaries (`deployment/i18n`), the EFS
  manifest, the address map, the presentation and the action/place declarations. Bytes are compared after the upgrade, and the upgraded
  installation serves the preserved Page and brand mark.
- **A completed release is a real boundary.** Dependencies, build, required runtime files, then `.uno-complete` with that release's own identity.
  A directory with a build marker and no completion record is neither active nor a rollback candidate, and an existing directory is reused only
  when its completion record matches the release being installed — a half-built tree from an interrupted run is prepared again.
- **Activation is atomic** (write, then rename the installation record), and rollback selects the most recent **completed** other release by its
  own `completedAt`, restoring that release's identity.
- **Real interruption, different digest.** The gate installs a genuinely different derived release, waits for an observed preparation checkpoint
  (the new release directory carries `package.json` and no completion record), terminates the process, proves it exited, proves the prior release
  is still recorded and still serves through the installed launcher with the adopter's bytes intact, retries, and then serves and rolls back the
  recovered release through the documented commands.

### CR6 — integrated verification and exact-candidate evidence

- **The media discrepancy was the capture, not the product.** Against a real production build, all three declared occurrences are
  `complete: false, naturalWidth: 0` before they are scrolled into view and `complete: true, 64×40` afterwards, rendered at 552×346 and 176×111,
  with `/uno-media/en-001/components/{0,1,2}` answering `200 image/png` (191 bytes each). The retained screenshot was full-page without scrolling,
  so lazy images had not loaded. The capture procedure now scrolls, decodes and waits; no product change was made for it.
- **A real defect was found by the production capture and corrected (`RR5-04`).** The colour-scheme and reading-width forms rendered their
  action without the Page's return path, so on a Site's Home Page they submitted to `/uno-theme/<value>` / `/uno-layout/<value>`; each route
  re-resolves the publication decision for the path it is handed, resolved `/` as the demonstration rather than the Home Page, and answered the
  approved 404. The controls were rendered and inoperable in production. The renderer now builds the action through `unoPreferenceHref`, which
  carries the Page's served pathname (unit-tested), and the F5 gate asserts both the action's shape **and** that the address the rendered control
  submits to is accepted (303 + the preference cookie) — the gate previously posted to the correct address by hand while asserting the action
  separately, which is why a form whose own target was refused passed both checks.
- **Gates at this candidate (local, this pass):** unit **1,904 / 1,904** (1,908 with the new preference-address tests); architecture 47/47;
  boundaries self-test **19 violations / 6 kinds** and 169 files / 482 edges / **0 violations**; architecture graph 170 modules / 529 edges / 0
  findings; bundle privacy 17 client files PASS with 16/16 self-test cases; distribution **308 passed, 0 failed**; presentation **284 passed, 0
  failed**; SEO, locale, actions, media, contact lifecycle, provider contracts, module extension (40 passed), trace, function inputs, U03 HTTP, U03
  published HTTP and the U04 JSON slice all exit 0; `tsc`, ESLint and `next build` clean.
- **Production run record (exact candidate).** `.documents/Reports/evidence/rr5-production/run.json` — **63/63 observations pass** over
  **18 surfaces** and **23 retained screenshots** (each with its SHA-256), observed **2026-12-02T05:40:54Z → 05:42:05Z** with Chromium
  `159.0.8154.6` against `https://uno.provelopment.com`, candidate `60fa5f1a7e27415c2898da60343e2c3b90ec31ad`. Highlights: TTFB 189/194/285/397 ms
  and load 720/720/911/1252 ms for `/en-001`, `/en-001/about`, `/en-001/components` and `/`; FCP/LCP 692/692/888/1228 ms; CLS **0** on all four;
  contrast 18.14:1 body, 5.92:1 link, 16.85:1 dark; scheme and width submissions accepted (`/uno-theme/dark/en-001`, `/uno-layout/wide/en-001`;
  the measure widens 640 → 1248 px at 1280); reduced motion leaves nothing animated; the disclosure toggles from the keyboard and keeps focus;
  all three media occurrences decode (64×40 natural, 552×346 and 176×111 rendered) with `200 image/png` (191 bytes each); canonical, `en-001`
  locale, indexable robots, OG and JSON-LD present on every authored Page; the sitemap lists exactly the three Pages and excludes `/`; `/en`
  answers `307 → /en-001`; an unpublished address is a real 404 with no canonical; the root demonstration is `lang="en"`, `noindex`, no canonical;
  delivery is OFF (`POST /api/contact` → 403 with four read-only fields and no posting form; `POST /api/analytics` → 503); the branded mark is
  `200 image/svg+xml` (8,247 bytes) and every unadmitted branding name is a bodiless 404.
- **Exact artifact identity.** `provelopment-foundation-uno@0.1.0`, release directory `provelopment-foundation-uno-0.1.0`, **214 files**,
  aggregate digest **`cd7d61bd88ad4738b52fe279133b0ef48bc8cdd5f435d11dfa26ad60d3b73020`**, exact commit
  `60fa5f1a7e27415c2898da60343e2c3b90ec31ad`, toolchain `node 26.x` / `pnpm@11.6.0`, `RELEASE.json` record 1. **No archive is supplied** —
  the packager's `tar` invocation is unavailable on this platform — so **no archive verification is claimed**; `SHA256SUMS` carries
  `cd7d61bd…  RELEASE-DIGEST` and nothing else. A first reading of the digest taken while a gate was mid-run was **discarded**: the working tree
  held 246 files and a different digest because the running gate had fixture representations installed. The identity above was taken on a quiet,
  clean tree and reproduces exactly.


