# The contact enquiry — one use case, three ports, one policy, one four-field contract

This document states how an enquiry is authorised, composed and delivered (`C1`), where each decision lives, and what an
operator can rely on. It is the architecture the code is expected to match; the code is where the detail is.

## The shape

| Layer | File | What it decides |
|---|---|---|
| Driving adapter | `src/app/api/contact/route.ts` | media type, request origin, rate-limit token, bounded body read, JSON parse, HTTP status |
| Use case | `src/application/submit-uno-contact-enquiry.ts` | the whole authorised transaction: claims, publication, declaration, enablement, authorization, fields, composition, policy, one send |
| Ports | `src/core/ports/uno-enquiry-ports.ts` | what the use case needs from outside: the served Page, the operator's declaration, one delivery attempt |
| Policy | `src/core/contact/uno-contact-authorization.ts`, `uno-contact-enablement.ts`, `uno-contact-delivery-policy.ts`, `uno-contact-message.ts`, `uno-contact-submission.ts` | pure decisions over server-proved facts |
| Composition root | `src/config/uno-contact-enquiry.ts` | binds the ports to the committed authority, the environment and the mail adapters |
| Driven adapters | `src/adapters/mail/*`, `src/adapters/contact/*` | transport selection, provider exchange, environment reads |

The boundary gate enforces the direction: `application` may see `core`, `connect` and itself — never `adapters`, `config` or
`next`; `config` is where an application use case meets an adapter, which is why the composition root lives there rather
than in `src/composition` (a layer the gate forbids from seeing the application at all).

## What the handler is allowed to know

The handler knows HTTP and nothing else. It does not read the manifest, an environment variable or a transport, and it holds
no authority of its own: past the media-type, origin, limiter and body checks it hands the verified host and the parsed
payload to the use case and maps the closed outcome onto a status. `accepted` 202, `accepted-not-sent` 202, `invalid` 400,
`too-large` 413, `off` 409, `unauthorized` 403, `unavailable` 503, `refused` 502, `ambiguous` 504.

## One eligibility chain

`evaluateEligibility` in `uno-contact-authorization.ts` is the only place the ordered decision exists, and both entry points
call it:

1. the Page was planned and served for this request;
2. that Page's delivery decision is public;
3. the Page's own validated document declares exactly one contact form;
4. an operator enabled a form for this Site;
5. the operator named this very Page as the form's placement;
6. a transport exists.

`authorizeUnoContactRender` returns it unchanged. `authorizeUnoContactSubmission` first compares the three client claims
with the proved identity and then returns the same chain. The two therefore agree by construction, and
`tests/unit/uno-contact-authorization-equivalence.test.ts` proves it exhaustively over all 648 combinations of the seven
inputs — same `kind`, same `reason`, same `outcome`.

The consequence is the one `C1` adds: a Page that is served but **not public** hides its form, because a submission from it
would be refused. The renderer asks one question — `formAuthorized` — instead of re-deriving the trio.

## The approved four-field contract (`C2`)

The enquiry asks for four fields, in this order: **Name**, **Email**, **Subject**, **Message**. The order is part of the
contract, not a preference, and one list is the source of everything:

| Stage | What reads it |
|---|---|
| The Page's document | `interaction.contact` props: an optional selection, which must be a subsequence of the four or is refused as `document:invalid-props` |
| The renderer | `readUnoContactFormDeclaration` returns exactly that selection; a module that selects **no** field declares **no** form and renders the honest notice with no controls |
| The endpoint | the same declaration travels through the publication port, and `validateUnoContactSubmission` requires exactly those fields |
| The message | `composeUnoContactMessage` labels exactly the values the form declared |

So a three-field Page and a four-field Page both work, and neither can drift: the fields the visitor was shown, the fields
the endpoint accepts and the fields the message carries are one decision read from one document. A field the form did not
offer is refused as `contact:undeclared-field`; a field it did offer is required.

**The bounds are limits.** Name 100 code points, email 254, subject 160, message 4000, body 8 KB. A value at its limit is
accepted and one code point past it is refused; nothing is truncated, padded or re-encoded. Values are normalized (outer
whitespace, folded line endings) and any control character is refused rather than stripped, so what is validated is exactly
what any later transport would carry.

**Header injection is structurally impossible.** The submission has one subject, one recipient list, one sender and at most
one `Reply-To`; a second of any of them cannot be constructed. The visitor's subject never becomes a header on its own: the
mail subject is server-composed from the Site's authored name, the visitor's single-line subject and the Page, folded and
bounded. A line break in any non-message field is refused by the field contract, and the composer folds again before use.

**The visitor controls nothing private.** The recipient list, the sender, the Reply-To policy and the transport come from the
operator's validated configuration; the payload can only name its own four fields plus the routing claims, and every extra
key is refused as `contact:unknown-field`.

## Claims are never authority

`page`, `formRef` and `siteId` arrive as untrusted strings. **Omission and malformation are different answers**: the Site is
optional, so leaving it out is legitimate and the served identity supplies it, but a Site claim that is *supplied* and
unreadable (`"MAIN;DROP"`, `42`, an object) is refused as `contact:claim-malformed` rather than being read as absent — a
claim that cannot be compared cannot be treated as agreement. The Page and form claims are required, so omitting one is a
mismatch, and a supplied-but-unreadable one is malformed.

Each readable claim is then compared with what the server proved, and a difference is refused as itself
(`contact:page-mismatch`, `contact:form-mismatch`, `contact:publication-unproven`). An allowed decision binds a complete
identity — Entity, Facet, Site, Page, representation, publication and form reference — and the composer and the policy read
only that.

## The operational form is the shared decision, including the private policy (`C2`)

The eligibility chain gained one step, and it is the same one for both entry points: after the transport comes the
**validated private delivery policy**. A transport with no usable policy has nowhere to deliver, so it is not a form this Page
may present as operational — the renderer hides it and the endpoint answers `unavailable` with the policy's own reason
(`contact:policy-not-configured`, `contact:policy-invalid`, `contact:policy-unauthorized-sender`,
`contact:policy-unauthorized-recipient`). The renderer asks one question, `formAuthorized`, and the answer is the chain's.

## The interface is accessible, localized and truthful

- **Localized by the proven locale.** The copy table is keyed by language with English as a complete fallback; the server
  passes the locale the publication proved, and the client renders that set. Four labels, four hints, the summary heading,
  every outcome and every field error are translated (`es` complete, others fall back).
- **Labeled and described.** Every control has a bound `<label>`, a hint and — while it has a problem — `aria-invalid` plus
  its own error sentence named by `aria-describedby`, so no error is only a colour.
- **Addressable and unique.** Identifiers are derived from the form's own id (`uno-contact-form-<formRef>-<field>`), so two
  contact forms on one Page cannot collide and every summary link has a target.
- **Keyboard and focus.** The tab order follows the approved order and ends at the submit control. An incomplete submit
  renders a `role="alert"` summary listing each problem as a link to its field and moves focus to that summary; every other
  outcome moves focus to the status region, which is also a polite live region.
- **Truthful outcomes.** The status region carries `data-outcome` and one sentence per closed answer. `accepted-not-sent`
  (the offline demonstration) and `accepted` (a provider took the message) are different sentences, and neither claims a
  receipt: "handed to the mail service. Receipt is not confirmed" is the strongest thing a provider acceptance can say.
- **Nothing private in the client.** The island receives copy, the served path, the form reference, the Site and the field
  list. The recipient, sender, transport selection and every credential stay on the server, and the enabled-state gate
  asserts that neither configured address appears in the served HTML or the scripts.

## Private delivery is independent, and single

Nothing on the enquiry path reads a public contact fact: the publication port returns only the Page identity and its declared
form reference, and the enablement port reads the operator's own declaration, policy and transport. Publishing a `mailto:`
cannot enable a form; enabling a form cannot publish an address; enabling either cannot change a recipient.

The recipient list, the sender and whether a Reply-To carries the visitor's address come from the operator's validated
policy. Delivery happens once, through the transport the authorization named: the delivery port re-reads the selection and
refuses a mismatch rather than sending through a different adapter, and there is no queue, retry, fallback, store or log.
`accepted` means a provider took the message; `accepted-not-sent` means the offline demonstration did and nothing left the
process.

## Diagnostics, without a new interface

`readUnoServingContactFacts` returns `publicContactDiagnostics`: closed codes and, at most, the channel names an ambiguity
concerns — `contact-facts-none`, `-withdrawn`, `-unusable`, `-unexposed`, `-refused`, `-ambiguous`. They carry no address, no
number, no fact id and no owner, they are not rendered, and they exist so an author or an operator can be *told* why a Page
publishes nothing instead of inferring it. The committed starter reports none.

## What this increment deliberately did not do

- The Resend provider adapter: unchanged, and delivery stays off in production.
- Distributed abuse protection. `C2` fixed the stale enabled-state gate instead of widening it: the gate now drives the
  committed Page through the offline transport, and the wider enabled-state integration plus the final hosted pipeline
  coverage belong to `C4`.

`scripts/verify-u05-enabled-states.mjs` was rewritten by `C2` and passes: it drives the committed Home Page through the
non-transmitting offline transport and proves the off state, the four-field interface, accessibility, the endpoint's own
refusals, an unusable policy, a revoked placement, the limiter, no private value in client output and byte-identical
restoration. It remains outside the default `npm test` chain, as the other deployment gates are.
