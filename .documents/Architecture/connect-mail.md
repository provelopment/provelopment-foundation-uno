# Connect and mail delivery — operator guide

Contact delivery is **OFF** in every default installation. This guide is what an operator reads before turning it
on. Nothing here is required to run Foundation Uno.

## What is on by default

| Capability | Default | What turns it on |
| --- | --- | --- |
| Public contact facts (`mailto:` / `tel:` projection) | publishes only what a Site authors and explicitly exposes | `contact.email` / `contact.phone` with `public: true` **and** `expose: ["publicContact"]` |
| SIMPLE contact form | inert notice | an authored `interaction.contact` section, a Site-authored contact fact, and a selected transport |
| Mail transport | none | `UNO_CONTACT_TRANSPORT` naming exactly one adapter: `offline`, `resend` or `webhook` |
| Contact form | absent | explicit `UNO_CONTACT_FORM_ENABLED`, `UNO_CONTACT_FORM_SITE`, `UNO_CONTACT_FORM_PAGE` **and** a private delivery policy |
| Private delivery policy | unset | `UNO_CONTACT_RECIPIENT`, `UNO_CONTACT_SENDER`, `UNO_CONTACT_SENDER_DOMAINS`, `UNO_CONTACT_REPLY_TO` |
| Analytics | off | an authored analytics declaration **and** an operator destination |

Publication, identity, ownership and privacy authority are decided outside these capabilities. Turning a transport on
never publishes a contact address, and publishing an address never enables a form.

## The transports

| Selection | Transmits | Outcome for an accepted submission |
| --- | --- | --- |
| unset | no | `unavailable` — nothing is sent or stored, even if a receiver or a key is configured |
| `offline` | **no** | `accepted-not-sent` — the whole path is exercised and the visitor is told nothing was sent |
| `resend` | yes, once | `accepted` — the provider accepted the message for delivery |
| `webhook` | yes, once | `accepted` — the operator's allowlisted receiver answered 2xx |

There is no queue, no retry, no scheduler and no persistence. One authorised submission makes exactly one attempt.

## Resend setup, in order

1. **Account security.** Create the account, then enable MFA on it and on the identity provider that guards it. Keep
   the account role-separated: the person who rotates keys need not be the person who reads mail.
2. **Dedicated sending subdomain.** Verify a subdomain used only for this application (for example
   `mail.example.com`), never the apex of a domain that also carries human mail.
3. **DNS.** Enter the **exact** SPF and DKIM records the dashboard supplies, at the provider that hosts the zone, and
   nothing else. Publish DMARC as monitoring first (`p=none` with a reporting address), read the reports, and only
   then move to `quarantine`/`reject`. Resend's documentation is authoritative: <https://resend.com/docs>.
4. **Least-privilege API key.** Generate a dedicated **sending-only** key restricted to the verified domain, and use a
   separate key per environment. See <https://resend.com/changelog/new-api-key-permissions>.
5. **Secret storage.** Put the key only in the hosting provider's secret store or an ignored local environment file.
   Never in Git, a client bundle, authored content, a screenshot or a ticket.
6. **Sender and recipients.** Configure the verified `From` and the operator's own recipients on the server. A
   visitor can never choose either: their address is only ever a `Reply-To`.
7. **Environment separation.** Production keys and domains in production only. A preview deployment should run
   `offline`; it should never be able to send real mail.
8. **Attempt identity, and what it is not.** Every attempt carries an opaque, non-PII `Idempotency-Key` minted for that one
   attempt. It is **not** a duplicate-request guarantee: this build keeps no record of a previous attempt, so two identical
   submissions are two attempts with two keys, two messages and two possible deliveries. The key exists so that a provider
   which *does* remember keys within a window — Resend does, briefly — is not sent the same attempt twice by a retried
   network exchange. A retry loop, a queue, a deduplicating store and any cross-instance exactly-once claim are all absent by
   design. See <https://resend.com/changelog/idempotency-keys>.

## What a form needs before it can appear (`C2`)

Three things, all explicit, and the form appears only when all three hold:

1. **A declaration in the Page.** The Page's own document must offer an `interaction.contact` module with a field selection —
   the committed Home Page's `home-enquiry` offers the approved four: name, email, subject, message. A module that selects no
   field is an acknowledged contact surface, not a form: it renders the notice and accepts nothing.
2. **The operator's enablement.** `UNO_CONTACT_FORM_ENABLED=1` with `UNO_CONTACT_FORM_SITE` naming this `facetId/siteId` and
   `UNO_CONTACT_FORM_PAGE` naming this Page id. Any of the three missing or different means no form on this Page.
3. **A usable private policy and a transport.** The recipients, the sender and the allowed sender domains must validate, and a
   transport must be selected. A configured-but-unusable provider now hides the form rather than promising a transaction the
   endpoint would refuse.

When any of these is absent the Page states that delivery is off and the endpoint answers `off` (409) or `unavailable` (503)
with a closed reason — never a success, never a silent failure.

## Configuration names

Copy `deployment/uno.env.example` and fill it in a secret store. The names are exact and the adapter reads no others.

| Name | Purpose |
| --- | --- |
| `UNO_CONTACT_TRANSPORT` | exactly one of `offline`, `resend`, `webhook`. Absent means no transport. |
| `RESEND_API_KEY` | the sending-only key (`re_…`). Server only. |
| `UNO_CONTACT_RECIPIENT` | the private recipient list (maximum 5). Never rendered, never returned |
| `UNO_CONTACT_SENDER` | the private sender. Must belong to a listed domain |
| `UNO_CONTACT_SENDER_DOMAINS` | the domains a sender may belong to |
| `UNO_CONTACT_REPLY_TO` | `visitor` (default) or `none` |
| `UNO_CONTACT_FORM_ENABLED` | `1`/`true` to allow a form at all |
| `UNO_CONTACT_FORM_SITE` | the exact `facetId/siteId` the form may serve |
| `UNO_CONTACT_FORM_PAGE` | the exact Page id whose declared form may submit |
| `UNO_TRUST_FORWARDED_HEADERS` | `1` only when the proxy in front of this process **overwrites** `x-forwarded-host`, `x-forwarded-proto`, `x-forwarded-for` and `x-real-ip` |
| `UNO_CONTACT_MAX_IN_FLIGHT` | how many enquiries may be in flight in one process: `1`..`256`, default `24` |

The adapter refuses a delivery when any of these is missing, malformed, or names a sender outside the listed
domains. It refuses rather than falling back.

## The webhook, as the Foundation inquiry contract (`R1`)

An operator who runs their own receiver selects `UNO_CONTACT_TRANSPORT=webhook` and configures one destination:

| Name | Purpose |
| --- | --- |
| `UNO_CONTACT_WEBHOOK_URL` | the exact HTTPS destination. It must be allowlisted and public; a redirect is refused |
| `UNO_CONTACT_WEBHOOK_HOSTS` | the hosts this destination may belong to |
| `UNO_CONTACT_WEBHOOK_TOKEN` | optional bearer token. Sent only in `authorization`, never in the body |

The receiver is sent one document, `version: 1`, and every field means what it says:

```json
{
  "source": "uno-contact",
  "version": 1,
  "attempt": { "id": "<opaque uuid>" },
  "page": { "path": "/en-001", "siteId": "main", "pageId": "home", "locale": "en-001", "canonicalUrl": "https://…/en-001" },
  "enquiry": { "name": "…", "email": "…", "subject": "…", "message": "…" },
  "envelope": { "to": ["…"], "from": "…", "replyTo": "…", "subject": "…", "text": "…" }
}
```

`page.path` is the Page's own served path — the same value a submission's page claim had to equal — and `attempt.id` is this one
attempt's identifier. Neither stands in for the other, and no visitor field is repurposed to carry transport metadata. A receiver
that answers `2xx` is reported as `accepted`; `3xx`, a truncated answer, an oversized answer, silence and a broken exchange are all
`ambiguous`, because the result is then genuinely unknown.

A configured destination that is not selected is **inert**: it receives nothing, and `pnpm report:contact` lists it as configured
but unused. The loopback seam (`UNO_CONTACT_WEBHOOK_TEST_LOOPBACK`) is for local verification only and is refused whenever a hosted
deployment marker (`VERCEL=1`, `UNO_HOSTED=1`) is present.

## Trusted proxy and rate limiting (`C3`)

`UNO_TRUST_FORWARDED_HEADERS` is a statement about your infrastructure, not a convenience switch. Set it **only** when a proxy you
control rewrites the forwarded headers on every request; the deployment platform sets `VERCEL=1`, which is trusted automatically
because the edge does the rewriting itself. With no proved trust the endpoint does not read a forwarded header for identity at all
and every caller shares one limiter bucket — the safe answer, because otherwise one client could claim every address in the world.

Rate limiting is **per process**: five submissions per caller per minute in this instance, and a deployment of N concurrent
instances permits up to N times that. A restart starts empty. Nothing in this build is a distributed limiter, and no response
claims to be. The per-process ceiling of 24 in-flight enquiries is likewise local. It may be lowered with `UNO_CONTACT_MAX_IN_FLIGHT` — a
value outside `1`..`256` falls back to the default, so a mistake can only make it stricter — and a verification gate lowers it to
one so that the refusal and the recovery are observable without opening two dozen sockets.

## Reading the configuration without a request (`C4`)

`pnpm report:contact` prints the endpoint's closed answer vocabulary, its declared bounds, and this installation's state — whether
forwarded headers are trusted and why, which Site and Page the form is enabled for, which transport is selected and whether it
transmits, whether the private policy is usable — and then says whether a form would be presented. Run it with the same environment
the server runs with. It prints no recipient, sender, token, URL or caller address, and it sends nothing.

## Behaviour an operator can rely on

- **One fixed destination.** The adapter dials `https://api.resend.com/emails` and nothing else; the host is
  resolved, every answer is classified, and the validated address is pinned. A redirect is refused, not followed.
- **Bounded.** Request and response are capped, the whole exchange has a deadline, and the response body is never
  parsed, echoed or stored.
- **Redacted diagnostics.** A failure is reported as one closed code (`mail:timeout`, `mail:provider-rejected`,
  `mail:unauthorized-recipient`, and so on). No key, address, subject or body is ever logged or returned.
- **Truthful outcomes.** `accepted` means the provider accepted the message. It never means delivered, opened or
  read. An ambiguous exchange is reported as `ambiguous`, never as success.

## Abuse, privacy and cost

- The form carries a honeypot, an origin check, server-side re-validation of the Page, form and Site, one shared
  authorisation policy for render and submit, and a bounded streamed body read.
- The in-process limiter is **per instance**. On a multi-instance deployment it is not distributed protection: add
  platform rate limiting and WAF rules for that, and do not describe the in-process limiter as distributed.
- Messages are transient: Uno stores nothing. The provider keeps its own logs, so retention and privacy notices must
  describe that; consent, retention and deletion belong to the operator policy.
- Monitor quota and spend in the provider dashboard. A contact form that starts sending to a large list is a billing
  incident before it is a mail incident.

## Testing, rotation and recovery

- **Controlled smoke test.** Set `UNO_CONTACT_TRANSPORT=offline`, submit the form, and confirm the visitor is told
  nothing was sent. Then switch to `resend` with a recipient you control and send one message.
- **Rotation.** Create the new key, deploy it to the secret store, confirm one successful send, then revoke the old
  key. Rotating on a schedule is cheaper than rotating after an incident.
- **Revocation.** Revoke in the dashboard; the adapter then answers `mail:unauthorized-sender` and nothing is sent.
  No Uno change is required.
- **Disable.** Remove `UNO_CONTACT_TRANSPORT` (or set it to `offline`) and redeploy. The form returns to its honest
  inert notice; nothing else about the Site changes.
- **Incident response.** Revoke and rotate the key, read the provider send log for the affected window, notify per
  your own policy, and record the window in the execution report. Uno stores no copy of any message, so the provider
  log is the only record of what was sent.
