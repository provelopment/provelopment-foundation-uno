# Dictionaries and locale functionality

## What this is

`F4` gives Uno one authored, typed and validated vocabulary for the words the **product** says, and a language selector that offers only the
locales a Page is actually published in. Authored content stays authored content: the dictionary describes the interface, never the adopter's
prose.

## The architecture, in three pieces

| Piece | Where it lives | What it decides |
| --- | --- | --- |
| The catalogue | `src/core/i18n/uno-dictionary.ts` | Which keys exist, which placeholders each may carry, what "complete" means, and how a bound is formatted. Pure; no file, no request, no clock. |
| The authored files | `deployment/i18n/<locale-tag>.json`, plus optional `sites/<facetId>/<siteId>/<locale-tag>.json` | What the deployment says in one locale, and how one Site rewords some of those keys for itself. Read through one bounded reader. |
| The answer | `src/config/uno-dictionaries.ts` (`readUnoServingDictionary`) | Which of three answers a Page receives — and it says which: `exact`, `default` (the Site's **declared** default) or `reference` (the English set compiled into the product). |

### Completeness is the point

A dictionary is only useful if it is whole: one missing key is a visible English sentence in the middle of a German page. So a dictionary must
supply **every** catalogue key; an unknown key is refused rather than ignored; a value that is not bounded, trimmed, control-character-free text
is refused; and a translation that drops or renames a `{token}` is refused, because formatting it would either throw or print braces. Five closed
reasons name the file and the key: `i18n:unknown-key`, `i18n:missing-key`, `i18n:invalid-text`, `i18n:placeholder-mismatch`, `i18n:not-object`.

### Nothing is inferred from a language name

The reference's registry falls back to a locale's **language base** (`fr-ca` → `fr`). Uno deliberately does not: a `de-CH` Page is not served the
`de-DE` dictionary, and a `de` request is not widened into whichever German locale happens to exist. The one substitution permitted is the Site's
**declared** default locale, and it is reported as a substitution (`source: "default"`) so a gate can refuse a deployment that needs it. A bare
language range in `Accept-Language` is mapped **only** through the Site's own declared short-locale keys (`languagePreferences`), which is the same
table the router already uses for short-locale URLs.

### No ceiling

There is no site, locale or key ceiling imposed by the product: the catalogue is the bound on *keys*, and the deployment may author as many locale
files as it publishes. The declared bounds are on one file's size and one string's length.

## What was localized

Navigation and accessibility labels (`a11y.skipToContent`, `nav.primary`), language selection (`language.*`), contact fields, validation and
transactional outcomes (all the `contact.*` keys), video consent, activation, unload and the honest "cannot confirm playback" note (`video.*`),
carousel controls and the live position announcement (`carousel.*`), the not-found and recovery presentations (`notFound.*`, `error.*`), and the
honeypot label. Two independent tables were retired into it: `src/core/contact/uno-contact-copy.ts` is gone.

**Authored content stays authored.** Page titles, section copy, action labels (`content.actions` items), gallery names and place descriptions are the
adopter's words and are localized by the adopter authoring a representation — they are never dictionary keys.

## Language selection

The selector lists the **published** locales of the Page being served: the current representation marked `aria-current`, and one ordinary link per
other representation, labelled with that language's own name (`language.name` from that locale's own dictionary), carrying `hreflang` and `lang` so
a screen reader announces the destination's language. The list comes from the authority-scoped discovery plan — the same plan the metadata's
`hreflang` alternates come from — so a sibling Site, an unlisted representation and an unauthored locale cannot appear in it.

**The product stores no preference.** `resolveUnoLanguagePreference` accepts a saved value and validates it, and
`tests/unit/uno-dictionary.test.ts` exercises that contract, but no surface may store one: the architecture proves the Page surface reads no cookie
and the client island touches no cookie or storage. A cookie the browser happens to hold therefore changes nothing, which `verify-f4-locale.mjs`
asserts directly. The mark beside a destination comes from the request's own `Accept-Language`, mapped through the declared keys — a decision the
visitor can see in the address bar.


## Dispositions against the reference

| Reference behaviour | Disposition |
| --- | --- |
| Zod schema with `z.infer` for the dictionary type | **Reconciled**: a hand-written catalogue and validator, because Uno carries no runtime schema dependency. The property that matters is kept — the component-visible key type and the runtime validator are both derived from `UNO_DICTIONARY_CATALOGUE`, so they cannot drift. |
| Language-base fallback (`fr-ca` → `fr`) | **Refused**: it infers a translation from a language name. The declared default is the only substitution, and it is reported. |
| Site overrides `sites/<site>/<locale>.json`, keyed by a Site code | **Adopted**, keyed by the Site's own `facetId/siteId` pair so two Facets may each own a Site called `main`. |
| Registry `get` / `applicable` / `all` / `overrides` | **Adopted in substance** as one `readUnoServingDictionary` answer that names its source, plus `listUnoDictionaryLocales` and `listUnoDictionaryOverrides`. |
| An override may address a locale's language base | **Refused**, for the same reason as the base fallback. |
| A malformed dictionary throws at load | **Reconciled**: a request path may not throw, so a malformed file becomes a bounded diagnostic and the Page is served in the declared default language. A gate refuses that state. |

## Verification

`pnpm test:locale` — **67 checks** on a real build and real HTTP, in two declaration states: the committed one-locale installation, and a two-locale
installation (German Home and About, a declared `de` → `de-CH` key, and a German default) that the gate installs and removes with a digest per file.
It proves the resolver's three answers and their diagnostics, a Site override rewording exactly one key on a real Page, German chrome on the German
Page (skip affordance, navigation name, carousel controls and position, video consent, contact notice and field labels), the selector's links and
their `hreflang`/`lang`/endonym, the preference mark from the header and its absence for an unmapped range or a stored cookie, the sitemap's
alternates, the neutral refusal document and the boundary's German copy, and an unlisted Page that is served, unindexed and absent from the plan.

## Known deficiencies

- The starter authors one locale (`en-001`); the two-locale behaviour is proved by `verify-f4-locale.mjs`, which installs and removes its own German
  fixture. Enabling a second locale is authoring a dictionary and a representation — nothing in the product is capped.
- Error-boundary copy (`error.*`) is in the catalogue but no `error.tsx` exists yet: that is the presentation shell's work.
- Media and action **authored** labels (a gallery's name, an action's own label) are content, not interface copy, and remain the adopter's to
  translate per representation.
- The language selector is styled only with the shell's existing tokens: the wider presentation shell owns layout.
