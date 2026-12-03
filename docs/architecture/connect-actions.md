# Maps, directions and external booking

## What this is

`F1` completes two optional, provider-neutral action capabilities through the architecture the contact form already established:

- **Directions** — a keyless deep link into a map provider, built from a place this Site has published.
- **External booking** — a link to an operator's own scheduling destination, or the deliberate absence of one.

Neither capability introduces a scheduling backend, an availability query, an embedded widget, a provider credential, a client script, a
geolocation prompt or a network request. A link is inert until a visitor follows it, and nothing is fetched while a Page is rendered.

The evidence this was reconciled against is the pinned Foundation reference, available locally as
`provelopment/00.foundation-template` (`src/core/maps.ts`, `src/core/booking.ts`, `src/adapters/maps/google-maps.ts`,
`src/adapters/booking/{external-url,none,index}.ts`, `src/application/{direction-link,booking-action}.ts`,
`src/components/site/booking-action.tsx`). The *behaviour* is reproduced; the code is Uno's own, in Uno's contracts.

## The layers

| Layer | File | What it decides |
| --- | --- | --- |
| Core value | `src/core/geo/uno-place.ts` | what an authored place may say: address, international form, coordinate, exposure, surface grants |
| Core policy | `src/core/geo/uno-place-resolution.ts` | the representation one locale reads, and whether that place may be published at all |
| Core value | `src/core/actions/uno-external-destination.ts` | what external destination a Page may point at |
| Core contract | `src/core/actions/uno-action-config.ts` | the closed declaration: which provider, which destination, which places |
| Ports | `src/core/ports/uno-directions-provider.ts`, `uno-booking-provider.ts` | the two provider-neutral questions |
| Adapters | `src/adapters/maps/uno-google-maps.ts`, `uno-none-maps.ts` | one provider's destination shape, and the disabled state |
| Adapters | `src/adapters/booking/uno-external-booking.ts`, `uno-none-booking.ts` | the operator's destination, and the disabled state |
| Adapter | `src/adapters/actions/uno-actions-declaration.ts` | the one bounded read of the declaration, through the confined reader |
| Application | `src/application/resolve-uno-actions.ts` | whether this Page may offer either action, asked in the right order |
| Composition | `src/config/uno-action-capabilities.ts`, `src/config/uno-action-resolvers.ts` | each capability's state, the constructed providers, and the two resolvers |
| Composition | `src/composition/uno-application-links.ts` | assembly of the resolver list — it knows no action policy |
| Rendering | the `content.actions` and `content.prose` bindings | the anchor, or inert text |

## Where a place comes from

A place is authored in the Site's own declaration, `deployment/actions.config.json`. It is **not** a governed contact fact: a mailbox and a
telephone number identify *who* is reachable, while a place identifies *where* something is, and its correctness rules are different — a
postal code has a shape per country, an address has a native and an international form, and a coordinate has a range rather than a syntax.
`UnoFactKind`'s own contract forbids a third kind without its own researched contract, so the place contract is its own.

A Page names a place with `place`, and never with a destination:

```json
{
  "links": {
    "directions": { "reference": "applicationLink", "key": "directions", "place": "studio" },
    "booking": { "reference": "applicationLink", "key": "booking" }
  }
}
```

`fact` selects a governed contact fact and `place` selects an authored place. They are different selectors with different grammars, and a
declaration that names both is refused rather than resolved by preference.


## The four states of a capability

| State | Declaration | Directions | Booking |
| --- | --- | --- | --- |
| **disabled** | absent block, or `provider: "none"` | inert text | inert text |
| **configured** | a provider this build implements | a link, when the place is published and granted `directions` | the operator's link |
| **invalid** | an unknown provider, a missing URL, an inadmissible destination, a malformed place | inert text, reported as invalid | inert text, reported as invalid |
| **unauthorised** | the place is internal, or grants no `publicLocation`/`directions` | inert text | the operator's link, unaffected |

`disabled` and `invalid` are deliberately different facts: the first is a decision, the second is a mistake to fix, and reporting a broken
deployment as "off" would hide it. `pnpm report:actions` says which is which, and names each refused place with its closed reason.

## How a direction is built

The Google Maps adapter is keyless by design: a coordinate is safe to place in a URL and needs no credential, so no key sits in the path of
every visitor.

1. **A coordinate**, when the resolved place publishes one: `https://www.google.com/maps?q=<lat>,<lng>`.
2. **An encoded address search**, when it does not: `https://www.google.com/maps/search/?api=1&query=<encoded>`.
3. **Nothing**, when it has neither.

The address query joins `street`, `city`, `region`, `postalCode` and `country`, omitting absent lines rather than emitting empty components,
and it uses `addressInternational` **when the resolved mode is `local-international` and the owner supplied one**. That preference is inside
one provider and is not a translation: the platform never transliterates and never invents a line.

## Locale and Site isolation

- A locale is a **presentation context**, never a country. Nothing maps `de-CH` to Switzerland or `ja` to Japan; an override is looked up by
  the exact key the Site serves, and a place with no override is returned unchanged. An override may change one line, or remove the
  coordinate (`"geo": null`), and never leaks into another locale.
- A place belongs to the Site that declared it, so scope is structural: the resolvers receive one Site's block, and a Page that selects
  another Site's place id is answered with nothing.
- A Page that offers an action but names no place is answered with nothing. Choosing a place for the author would be a publication
  decision.

## Safety

- **The destination rule.** `readUnoExternalDestination` admits exactly an absolute `https:` URL with no credentials, no control character,
  no port this build will not dial and no host outside a declared allowlist. It refuses `http:`, `javascript:`, `data:`, `file:`,
  protocol-relative `//host`, and any value long enough to be a payload.
- **No inference of private location.** Only an authored, publicly exposed place with a `publicLocation` grant is ever described; an
  internal place never leaves the server, and no coordinate is derived from an address, an IP address or a visitor.
- **No provider contact.** Rendering reads the declaration and builds a string. Nothing is fetched, geolocated, prefetched or tracked, and
  no provider script is loaded.
- **Away from the Page, without a referrer.** An action link the platform resolved opens with `target="_blank"` and
  `rel="noopener noreferrer"`, so the destination cannot reach back or learn where the visitor came from.
- **Keyboard first.** An action is an ordinary anchor in the tab order with a visible focus, proved by driving the keyboard in the gate.

## Verification

`pnpm test:actions` drives the **served** Page through a real production build and a real browser: the coordinate destination, the encoded
address destination, the international preference, the operator's booking destination, five inert states, and keyboard operation — with the
committed declaration restored and digest-checked afterwards. The unit suite proves the contracts, both providers, the declaration and the
resolvers, including cross-Site and cross-locale isolation.

| Command | What it proves |
| --- | --- |
| `pnpm test` | the place contract, the destination rule, both providers, the declaration and the resolvers |
| `pnpm test:actions` | the real Page over HTTP and a browser, in every state |
| `pnpm report:actions` | which capability is configured, disabled or invalid, and which places may publish |

## What is deliberately absent

- No embedded map, no iframe, no provider SDK and no client bundle for either capability.
- No availability, calendar, booking engine, payment or confirmation flow: booking is one link to the operator's own page.
- No geolocation, no visitor address, no distance or travel-time query, and no coordinate derived from anything but an authored place.
- No provider credential: the maps destination is a public URL, and the booking destination is the operator's own public page.
