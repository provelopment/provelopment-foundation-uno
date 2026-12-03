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

## Request integrity at the boundary (`C3`)

Four facts are established before a byte of a submission is read, by one pure module
(`src/core/contact/uno-request-integrity.ts`) so the rules are testable without a server:

| Fact | Rule |
|---|---|
| Media type | Exactly `application/json`, optionally with a UTF-8 `charset`. `application/jsonp`, `application/json-patch+json`, `application/ld+json` and `charset=latin1` are refused — prefix matching is what let a JSON-shaped type be decoded here and something else downstream |
| Trust | `VERCEL=1` (set by the platform) or an explicit `UNO_TRUST_FORWARDED_HEADERS=1`; absent both, forwarded headers are **never read for identity** |
| Host | The forwarded host under proved trust, otherwise the request's own host; anything that is not a host shape is ignored rather than carried |
| Origin | Absent is admitted (a non-browser client); present must parse, be http(s) and name the host the request actually arrived on. `Origin: null` is refused |

**Forwarded headers are claims, not facts.** Honouring `x-forwarded-for` without proving who wrote it lets one client claim every address
in the world and never spend a limiter token. So without proved trust every caller shares one bucket, and the gate proves exactly that:
five submissions from five *claimed* addresses are accepted, the sixth is refused, and a freshly forged address changes nothing.

**Omission and malformation are different answers**, and the claims are a tagged union rather than a string sentinel: an explicit
`"siteId": null` is a supplied claim that says nothing (`contact:claim-malformed`), not an omission, and a claim whose text happens to
be `malformed` cannot collide with an internal marker because the marker is a tag.

## Bounded request handling (`C3`)

`src/core/contact/uno-request-body.ts` reads at most 8 KB and at most 5 s, whichever comes first. The declared `content-length` is a
cheap pre-filter (it can refuse without reading), never the real limit, because a header can be absent, wrong or a lie. Bytes are
decoded as strict UTF-8 — a lenient decoder silently rewrites what it could not read — and whichever way the read ends, the reader is
cancelled and its lock released exactly once. An abandoned body is answered `408`; an oversized one `413`; a caller that disconnected is
never processed on its behalf.

The field contract refuses what a decoder cannot round-trip: control characters, line breaks in single-line fields, and **unpaired
surrogates** (`contact:invalid-encoding`), which JSON can spell but UTF-8 cannot carry — the platform would substitute U+FFFD, so what was
validated and what a transport sends would differ.

## Abuse and concurrency, stated accurately (`C3`)

Two mechanisms, both bounded, both with the scope written into their types:

- **Rate:** `createUnoContactRateLimiter` — five submissions per caller per minute, a 2,048-bucket map, and a refusal that names itself
  (`spent` or `saturated`). When the map is full it evicts only a bucket that has *fully refilled* — one carrying no state — and if none
  is idle it refuses the unknown caller. Rotating keys therefore cannot buy attempts, which is what the previous eviction policy allowed.
- **Concurrency:** `createUnoContactConcurrencyGate` — 24 enquiries in flight per process, refusing at the ceiling with a retry hint. It
  never queues: a queue is unbounded memory by another name.

**Neither is distributed, and nothing claims otherwise.** `UnoAbuseLimiter.scope` is `"process"`, so N instances permit up to N times the
burst and a restart starts empty. A shared limiter would need shared infrastructure (a KV counter or an edge rate-limit rule); none is
provisioned, no credential is read, and `src/core/ports/uno-abuse-limiter.ts` is where such an implementation would attach and report
`scope: "shared"`. The gate proves the process-local behaviour it actually has: 24 interrupted requests hold the ceiling, the 25th is
refused at capacity, and every slot is released by itself.

## One opaque attempt identity (`C3`)

Each authorised attempt is named by `crypto.randomUUID()` from the platform's own generator, minted after every refusal, carried verbatim
into the composition and onto the one transport attempt. It replaces a content-derived FNV key, which made two people who wrote the same
words — or merely the same *lengths* — share one identity. The identifier carries nothing about the visitor, is never logged, and is not
an exactly-once mechanism: there is no retry, no queue and no cross-instance delivery claim, and two identical enquiries are two
enquiries.

## The whole origin, and one name per caller (`C4`)

Two residual gaps were closed at the boundary. An origin is now compared on **scheme, host and port** against the origin the request
actually arrived on — under proved trust the forwarded host *and* `x-forwarded-proto`, otherwise the request's own URL — so
`http://uno.example` is not `https://uno.example` and `https://uno.example:8443` is not `https://uno.example`. And caller addresses are
**canonicalised** before they become a bucket key: `2001:DB8:0:0:0:0:0:1`, `2001:db8::1` and `[2001:db8::1]` are one caller, an
IPv4-mapped `::ffff:192.0.2.9` is `192.0.2.9`, and a zone identifier, a leading-zero octet or any other unnameable shape is refused
rather than keyed. A limiter keyed on text is a limiter a client can spell its way around.

Cleanup after a refusal is bounded too. Cancelling a stream is a courtesy to the producer, not a precondition for answering: a
stream that ignores `cancel` is abandoned after `cleanupMs` instead of awaited, so a client cannot extend the read deadline — or hold
its concurrency slot — by refusing to finish.

## One closed vocabulary, and an operator report that cannot leak (`C4`)

`src/core/contact/uno-contact-answers.ts` is the complete list of answers the endpoint can give, with the HTTP status and one sentence
each. The route is typed against it, so the vocabulary a client can receive and the vocabulary an operator is told about cannot drift.

`pnpm report:contact` prints that vocabulary, the declared bounds, and this installation's *state*: whether forwarded headers are
trusted and why, which Site and Page the form is enabled for, which transport is selected and whether it transmits, whether the private
policy is usable, and the in-flight ceiling — then answers the only question an operator actually has, "would a form be presented".
It names no recipient, sender, token, URL or caller address, by construction and by test, and it opens no socket.

## The receiver contract, and what deliberately differs from the reference (`F6.10`)

The optional webhook posts **one versioned document** to one allowlisted `https` endpoint:

```json
{
  "source": "uno-contact",
  "version": 1,
  "attempt": { "id": "<opaque per-attempt identifier>" },
  "page": {
    "entityId": "…", "facetId": "…", "siteId": "…", "pageId": "…",
    "locale": "…", "path": "…", "canonicalUrl": "…", "formRef": "…", "publication": "published"
  },
  "enquiry": { "name": "…", "email": "…", "subject": "…", "message": "…" },
  "fields": ["name", "email", "subject", "message"],
  "envelope": { "to": ["…"], "from": "…", "subject": "…", "text": "…", "replyTo": "…" }
}
```

`enquiry` carries only the fields the Page's form offered, so an absent field is absent rather than an empty string. `envelope` is the
operator's own private delivery policy, prepared for the receiver to send; a visitor never chooses it. `replyTo` appears only when that policy
authored it. The credential, when configured, is a `Bearer` header; nothing else about the exchange is added.

**Deliberate differences from the pinned Foundation inquiry adapter.** The reference posts the visitor's fields as the body, which forces a
receiver to infer everything else. Uno's contract states what the publication authority proved and leaves nothing to inference:

| Reference behaviour | Uno's contract | Why |
| --- | --- | --- |
| Fields at the top level, no envelope | `enquiry` beside `fields` and `envelope` | A receiver must not have to guess which keys were asked for, nor assemble a message the operator's policy owns. |
| No provenance | `page` names the Entity, Facet, Site, Page, representation, served path, canonical URL, form and publication state | An enquiry is only meaningful against the publication it was authorised for; a receiver that cannot see it cannot route, audit or answer correctly. |
| No version | `source` + `version` literals | A parser that must change needs to know which shape it is reading. |
| No attempt identity | `attempt.id`, opaque and non-PII | One identifier per authorised attempt, so a duplicate is recognisable without claiming exactly-once delivery. |
| Visitor's address may reach the receiver as an authority | The address reaches it as a **validated field** and, only if the policy authored one, as `replyTo` | A visitor may not choose the recipient, the sender or the header. |
| Delivery attempted against whatever the operator typed | `https` only, no credentials, no port, no IP literal, host allowlist, private/loopback/link-local refused lexically **and** after resolution, redirects refused | The endpoint is a security boundary, not a convenience. |

**One attempt, always.** Whatever the receiver answers — `2xx`, a non-`2xx`, a redirect, a timeout, a refused destination, a network failure —
the connector is called exactly once. There is no queue, no persistence and no retry: `SIMPLE` delivery is one attempt whose outcome is reported
truthfully, and the `attempt.id` is what lets an operator recognise a duplicate that a visitor resubmitted.

**What is not sent.** No cookie, no header value the visitor controls, no client-posted path, Site or form identity (all of it is re-derived
server-side from the publication and compared before this adapter is reached), no attachment, no HTML, no IP address, and no field the form did
not offer. A body above the declared ceiling is refused before any socket is opened.

**How this is proved.** `tests/unit/u05-contact-delivery.test.ts` reads the exact body a recorder receives — every key, every provenance value,
the field order, the envelope, the credential's presence and absence — and asserts the legacy top-level shape is **not** what a receiver gets.
`tests/unit/uno-contact-authorization-equivalence.test.ts` proves the render and submission decisions are one policy, and
`verify-u05-enabled-states.mjs` drives the enabled, refused, offline, accepted and ambiguous outcomes over the real production build with an
injected transport. Nothing here transmits: the suite injects the connector, and the shipped configuration is OFF.

**Two wire formats, one authorization (`F6.14`).** An operator whose receiver predates this contract can name the Foundation shape explicitly:

```text
UNO_CONTACT_WEBHOOK_FORMAT=foundation-v1   # or uno-v1, the default when nothing is declared
```

| | `uno-v1` (default) | `foundation-v1` |
| --- | --- | --- |
| Body | the versioned document above, byte for byte | `id`, `locale`, `submittedAt`, `origin`, then the approved fields in the approved order |
| Provenance | inside `page` and `attempt` | body-level `id`/`locale`/`origin` **and** `x-uno-contract`, `x-uno-attempt`, `x-uno-site`, `x-uno-page`, `x-uno-canonical` headers |
| Authorization, transport, attempt identity, one exchange | identical | identical |

The four body-level semantics are derived only from what the publication authority proved (`A1.1`):

- **`id`** is the attempt's own opaque identifier — the same value as `attempt.id`, not a second one, so a receiver filing by `id` and an operator
  reconciling by `attempt.id` are looking at one enquiry.
- **`locale`** is the representation the Page was served in, as proved. Never a request header, never a visitor choice.
- **`submittedAt`** is the UTC instant of this one authorized exchange, taken from the **server's** clock. The product accepts no client timestamp:
  it has no trustworthy one, and a receiver's record of when an enquiry arrived must not be a value a browser chose. It is computed per attempt,
  never stored, and a clock that cannot produce an instant refuses the exchange (`contact:clock-unavailable`) rather than sending an empty time.
- **`origin`** is the scheme-and-host origin of the Page's canonical address — the site the enquiry was authorised for — never a forwarded header.

The format is **never inferred**: an unset variable means `uno-v1`, and a name the adapter cannot speak refuses the whole configuration
(`contact:format-invalid`) rather than falling back — a receiver must not be sent a shape it never asked for. Nothing is enabled by declaring a
format: a URL and an allowlist are still required, and production ships with none.

## The lifecycle, proven end to end (`C4`)



`scripts/verify-u05-enabled-states.mjs` now walks the whole SIMPLE transaction through the real build and real Chromium: delivery off;
the authorised four-field form; offline acceptance that says nothing was sent; invalid fields and unauthorised claims; a form placed on
another Page and a form enabled for another *Site* (the revoked case); an unusable policy; a **refusal** and an **ambiguous** outcome
through deterministic loopback transports, where the receiver also proves that two identical submissions carried two different attempt
identifiers; the read deadline with an interrupted body; the abuse limit; and the in-flight ceiling refusing at capacity and recovering by
itself. Every byte it installs is restored and asserted identical.

Both that gate and the request-integrity gate are executed by the hosted pipeline on both operating systems, and
`tests/deployment/u05-lifecycle-contract.test.mjs` fails if either stops being executed, becomes conditional, loses one of its
assertions, transmits, or stops restoring what it installs.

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
- **Distributed** abuse protection. `C3` made the process-local limiter honest and hard to evade, and documented the seam a shared
  limiter would satisfy, but it provisioned nothing: there is no shared counter, no edge rule and no credential. The wider
  enabled-state integration and the final hosted pipeline coverage belong to `C4`.

`scripts/verify-u05-request-integrity.mjs` (`C3`, 33 checks) proves the boundary over real HTTP: the exact media type, the origin
decision, both trust modes, oversized and interrupted bodies, the concurrency ceiling refusing and recovering, the spent and saturated
limiter, and that two identical enquiries are two enquiries.

`scripts/verify-u05-enabled-states.mjs` was rewritten by `C2` and passes: it drives the committed Home Page through the
non-transmitting offline transport and proves the off state, the four-field interface, accessibility, the endpoint's own
refusals, an unusable policy, a revoked placement, the limiter, no private value in client output and byte-identical
restoration. It remains outside the default `npm test` chain, as the other deployment gates are.
