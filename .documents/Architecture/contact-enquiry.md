# The contact enquiry — one use case, three ports, one policy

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

## Claims are never authority

`page`, `formRef` and `siteId` arrive as untrusted strings. Each is bounded and shape-checked in the use case; each is then
compared with what the server proved, and a difference is refused as itself (`contact:page-mismatch`,
`contact:form-mismatch`, `contact:publication-unproven`). An allowed decision binds a complete identity — Entity, Facet,
Site, Page, representation, publication and form reference — and the composer and the policy read only that.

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

- The four-field enquiry interface (the form renders the fields a Page declares; the honeypot field is the field contract's,
  not a new UI).
- Distributed abuse protection: the limiter is the process-local bucket it already was.
- The Resend provider adapter: unchanged, and delivery stays off in production.

`scripts/verify-u05-enabled-states.mjs` predates the current form and the policy requirement, so it cannot pass; it is not
part of CI, and rewriting it belongs to the enquiry-interface work.
