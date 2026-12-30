# Connect and private delivery — operator guide

Contact delivery is **OFF** in every default installation, and this guide is what an operator reads before turning it on.
Nothing here is required to run Foundation Uno. Every command and every value below was executed or read by the verification
gates in this repository; where a claim cannot be proved by this code — a provider's behaviour, a platform's rate limit — it is
stated as the operator's responsibility rather than as a guarantee.

The guide is written for the two states that matter: **delivery OFF** (the default, and the state of this distribution) and
**delivery ON**, which an operator reaches deliberately, in this order: enable a form, authorise a Site and Page, configure a
private policy, choose one transport, declare the abuse protection that covers it, and point it at a provider or a receiver of
their own.

## 1. What is on by default

| Capability | Default | What turns it on |
| --- | --- | --- |
| Public contact facts (`mailto:` / `tel:` projection) | publishes only what a Site authors and explicitly exposes | `contact.email` / `contact.phone` with `public: true` **and** `expose: ["publicContact"]` |
| SIMPLE contact form | inert notice | an authored `interaction.contact` section **and** explicit operator enablement **and** a selected transport |
| Mail transport | none | `UNO_CONTACT_TRANSPORT` naming exactly one adapter: `offline`, `resend` or `webhook` |
| Contact form enablement | absent | `UNO_CONTACT_FORM_ENABLED`, `UNO_CONTACT_FORM_SITE`, `UNO_CONTACT_FORM_PAGE` |
| Private delivery policy | unset | `UNO_CONTACT_RECIPIENT`, `UNO_CONTACT_SENDER`, `UNO_CONTACT_SENDER_DOMAINS`, `UNO_CONTACT_REPLY_TO` |
| Abuse protection for transmitting delivery | none declared | `UNO_CONTACT_ABUSE_PROTECTION` (`single-instance` or `platform`) |
| Analytics | off | an authored analytics declaration **and** an operator destination |

Publication, identity, ownership and privacy authority are decided outside these capabilities. Turning a transport on never
publishes a contact address; publishing an address never enables a form. Nothing in the environment can widen a Site's authored
authority.

## 2. The three transports

| `UNO_CONTACT_TRANSPORT` | Transmits | Outcome for an authorised submission |
| --- | --- | --- |
| unset | no | `unavailable` — nothing is attempted, even if a key or a destination is configured |
| `offline` | **no** | `accepted-not-sent` — the whole path runs, the visitor is told nothing was sent |
| `resend` | yes, once | `accepted` — the provider accepted the message for delivery |
| `webhook` | yes, once | `accepted` — your own allowlisted receiver answered `2xx` |

There is no queue, no retry, no scheduler, no fallback and no persistence. One authorised submission makes exactly one attempt.
An unrecognised value is refused rather than ignored, because a typo must never silently disable a provider you configured.

**Attempt identity, and what it is not.** Every attempt carries an opaque, non-PII identifier, minted for that attempt and sent as
the provider's idempotency key. It is **not** a duplicate-request guarantee: this build keeps no record of a previous attempt,
so two identical submissions are two attempts with two identifiers and two possible deliveries. The identifier exists so that a
provider that remembers keys for a short window is not sent the *same* attempt twice by a retried exchange, and for nothing else.

**A configured adapter does not select itself.** In earlier builds a `UNO_CONTACT_WEBHOOK_URL` in the environment was enough to
make the webhook the transport. That is gone: an adapter is used only when `UNO_CONTACT_TRANSPORT` names it. A configured but
unselected adapter is **inert** — it receives nothing, and `pnpm report:contact` lists it under `configured, unused`.

## 3. Enabling the form: Site, Page, field contract

Three things must all be true, and the form appears only when all three hold:

1. **The Page declares a form.** Its own document carries an `interaction.contact` module with a field selection — a
   subsequence of the approved four (**name**, **email**, **subject**, **message**), in that order. A module that selects no
   field is an acknowledged contact surface, not a form: it renders the notice and accepts nothing.
2. **The operator enables it for this Page.** `UNO_CONTACT_FORM_ENABLED=1`, `UNO_CONTACT_FORM_SITE` naming the exact
   `facetId/siteId`, and `UNO_CONTACT_FORM_PAGE` naming the exact Page id. Any of the three missing or different means no form
   on this Page — not a fallback, not a global enable.
   **Several Sites at once.** `UNO_CONTACT_FORM_SITE` also accepts a comma-separated list, so one installation can demonstrate
   a Contact Page on every Site it publishes. Each entry is either `facetId/siteId` — placed on the shared
   `UNO_CONTACT_FORM_PAGE` — or an explicit `facetId/siteId:pageId`, which is what places different Pages on different Sites:

   ```text
   UNO_CONTACT_FORM_ENABLED=1
   UNO_CONTACT_FORM_SITE=facet-a/site-one:contact,facet-b/site-two:contact,facet-c/site-three:home
   ```

   The list is bounded to 64 entries and read as **one** declaration: an empty, padded, repeated, wildcarded or malformed entry
   closes all of it, and nothing is enabled. A Site the list does not name still answers `409 contact:site-disabled`, and a Page
   it does not name still answers `403 contact:form-placement`. Leave `UNO_CONTACT_FORM_PAGE` unset when every entry carries its
   own `:pageId`. No additional environment name exists for this: the declaration an operator already wrote keeps its meaning.
3. **A transport exists that can carry what the Page declared.** The adapter must be able to express every field the form
   offers; today all three adapters carry the complete contract, and the check exists so a future narrower adapter cannot present
   a form it would refuse. The renderer and the endpoint evaluate the same chain, so a form is shown exactly when a submission
   would be accepted.

The visitor is shown exactly the fields the Page declared, the endpoint accepts exactly those fields, and the message labels
exactly those values. A field the form did not offer is refused; a field it did offer is required.
## 4. The private delivery policy

The recipient, the sender and whether a visitor address becomes a `Reply-To` are server configuration and nothing else. No
public contact fact feeds them, and no visitor value can name any of them.

| Name | Meaning |
| --- | --- |
| `UNO_CONTACT_RECIPIENT` | comma-separated recipients, at most five. Never rendered, never returned |
| `UNO_CONTACT_SENDER` | the sender. It must belong to one of the listed domains |
| `UNO_CONTACT_SENDER_DOMAINS` | comma-separated domains a sender may belong to |
| `UNO_CONTACT_REPLY_TO` | `visitor` (default) or `none` |

There is **one** authority for the envelope. Earlier builds also had `UNO_CONTACT_FROM`, `UNO_CONTACT_TO` and
`UNO_CONTACT_FROM_DOMAINS` for the Resend adapter, so an installation could be authorised to deliver and still be refused by its
own adapter. Those three names are **removed**: the policy above decides the envelope, and both transmitting adapters re-confirm
every message against it immediately before they transmit. If the policy has been withdrawn between authorisation and delivery,
nothing is sent.

## 5. Protection eligibility (`R2`)

The built-in limiter is **per process**: five submissions per caller per minute in this instance, nothing shared between
instances, and a restart starts empty. That is honest for a demonstration and insufficient for a live form on a platform that
runs many instances. Transmitting delivery therefore requires an explicit statement of what else limits abuse:

| `UNO_CONTACT_ABUSE_PROTECTION` | Meaning | Transmitting delivery |
| --- | --- | --- |
| unset | nothing declared; the process limiter is all there is | **refused** |
| `single-instance` | this installation runs exactly one process, so the process limiter is the whole protection | allowed |
| `platform` | you have configured rate limiting and WAF rules at the platform or proxy in front of **every** instance | allowed |
| anything else | a typo, reported as unrecognised rather than guessed at | **refused** |

With transmitting delivery refused the endpoint answers `unavailable` / `mail:abuse-protection-unavailable`, the form is not
presented, and `pnpm report:contact` says which declaration is missing. The `offline` demonstration is unaffected: it sends
nothing, so there is nothing to limit.

`platform` is an **attestation**, not something Uno can verify. If you declare it, you are stating that the protection exists in
front of every instance — an edge rate limit, a gateway quota, a WAF rule. On Vercel that means configuring platform-level
protection for the route; Uno will not infer it from `VERCEL=1`.

## 6. Resend: account, domain and keys

1. **Account security.** Create the account, then enable MFA on it and on the identity provider that guards it. Keep the account
   role-separated: the person who rotates keys need not be the person who reads mail.
2. **Dedicated sending subdomain.** Verify a subdomain used only for this application (for example `mail.example.com`), never
   the apex of a domain that also carries human mail.
3. **DNS.** Enter the exact SPF and DKIM records the dashboard supplies, at the provider that hosts the zone, and nothing else.
   Publish DMARC as monitoring first (`p=none` with a reporting address), read the reports, and only then move to
   `quarantine`/`reject`. Resend's documentation is authoritative for the record values.
4. **Least-privilege key.** Generate a dedicated **sending-only** key restricted to the verified domain, one key per environment.
   Uno accepts only a key beginning `re_`, at most 200 characters, with no line break.
5. **Secret storage.** Put the key only in the hosting provider's secret store or an ignored local file. Never in Git, a client
   bundle, authored content, a screenshot or a ticket.
6. **Environment separation.** Production keys and domains in production only. A preview deployment should run `offline`; it
   should never be able to send real mail.
7. **Sender and recipients.** Configure the verified sender and your own recipients through the policy above. A visitor can never
   choose either; their address is only ever a `Reply-To`.
## 7. The webhook, as the Foundation inquiry contract (`R1`, completed by `R2`)

Selecting `UNO_CONTACT_TRANSPORT=webhook` sends one POST to a destination you own and have allowlisted:

| Name | Purpose |
| --- | --- |
| `UNO_CONTACT_WEBHOOK_URL` | the exact HTTPS destination. It must be allowlisted and public; a redirect is refused |
| `UNO_CONTACT_WEBHOOK_HOSTS` | the hosts this destination may belong to |
| `UNO_CONTACT_WEBHOOK_TOKEN` | optional bearer token. Sent only in `authorization`, never in the body |

The receiver is sent one document, `version: 1`:

```json
{
  "source": "uno-contact",
  "version": 1,
  "attempt": { "id": "<opaque uuid>" },
  "page": {
    "entityId": "foundation", "facetId": "public", "siteId": "main", "pageId": "home",
    "locale": "en-001", "path": "/en-001", "canonicalUrl": "https://…/en-001",
    "formRef": "home-enquiry", "publication": "published"
  },
  "enquiry": { "name": "…", "email": "…", "subject": "…", "message": "…" },
  "fields": ["name", "email", "subject", "message"],
  "envelope": { "to": ["…"], "from": "…", "replyTo": "…", "subject": "…", "text": "…" }
}
```

`page` is the complete qualified branch the enquiry was authorised for — Entity, Facet, Site, Page, representation, the Page's
own served path, its canonical address, the form it came from and its publication state — so a receiver files the enquiry against
the exact address it came from. `page.path` is the same value a submission's page claim had to equal, and `attempt.id` is this one
attempt's identifier: neither stands in for the other, and no visitor field carries transport metadata.

`enquiry` carries exactly the fields the Page's form declared, and `fields` lists them in the approved order — a two-field form
sends two keys and no invented subject, and a receiver can tell an absent field from one nobody filled in. `envelope` is the
authorised envelope, presented for your receiver's use; this adapter does not re-send it anywhere.

**Receiver requirements.** Terminate TLS, answer `2xx` only after you have accepted the document, answer within the adapter's
total budget, and keep the body under the response bound (2 KB) or answer `204`. A redirect is never followed. Treat the payload
as personal data: it contains what a visitor wrote.

`UNO_CONTACT_WEBHOOK_TEST_LOOPBACK=1` is a **verification-only** seam for a local receiver on `http://127.0.0.1:<port>/…`. It is
refused whenever a hosted deployment marker (`VERCEL=1`, `UNO_HOSTED=1`) is present, so a deployment cannot be pointed at a
process on its own machine.

## 8. Truthful outcomes

Every exchange ends in one closed outcome, and the visitor is told which:

| Exchange | Reported | Visitor |
| --- | --- | --- |
| `2xx` with a complete answer | `accepted` (provider/webhook accepted for delivery — **not** delivered) | success |
| `3xx` | `ambiguous` / `mail:redirect-refused` | ambiguous (504) |
| `2xx` whose answer never finished | `ambiguous` / `mail:incomplete-response` | ambiguous (504) |
| answer past the read bound | `ambiguous` / `mail:response-too-large` | ambiguous (504) |
| no answer before the deadline | `ambiguous` / `mail:timeout` | ambiguous (504) |
| connection or TLS failure | `ambiguous` / `mail:transport-error` | ambiguous (504) |
| `400`, `422` | `refused` / `mail:invalid-message` | refused (502) |
| `401` | `refused` / `mail:configuration-invalid` | refused (502) |
| `403` | `refused` / `mail:unauthorized-sender` | refused (502) |
| `429` | `refused` / `mail:rate-limited` | refused (502) |
| any other non-`2xx` | `refused` / `mail:provider-rejected` | refused (502) |

A non-`2xx` status is the provider's decision and is reported as a refusal even when its body did not finish; an answer we could
not bound, or a `2xx` that never completed, is genuinely unknown and is never reported as success. `accepted` never means
delivered, opened or read.
## 9. The complete configuration surface

Copy `deployment/uno.env.example` and fill it in a secret store. Every name below is exact, and the adapters read no others.
Every example value in that file is a placeholder.

| Name | Purpose |
| --- | --- |
| `UNO_CONTACT_TRANSPORT` | exactly one of `offline`, `resend`, `webhook`. Absent means no transport |
| `RESEND_API_KEY` | the sending-only key (`re_…`). Server only. The only name the Resend adapter reads |
| `UNO_CONTACT_RECIPIENT` | the private recipient list (maximum 5) |
| `UNO_CONTACT_SENDER` | the private sender; must belong to a listed domain |
| `UNO_CONTACT_SENDER_DOMAINS` | the domains a sender may belong to |
| `UNO_CONTACT_REPLY_TO` | `visitor` (default) or `none` |
| `UNO_CONTACT_ABUSE_PROTECTION` | `single-instance` or `platform`; required for any transmitting adapter |
| `UNO_CONTACT_FORM_ENABLED` | `1`/`true` to allow a form at all |
| `UNO_CONTACT_FORM_SITE` | the exact `facetId/siteId` the form may serve, or a comma-separated list of `facetId/siteId` and `facetId/siteId:pageId` entries (maximum 64) |
| `UNO_CONTACT_FORM_PAGE` | the exact Page id whose declared form may submit, for every entry that names none itself |
| `UNO_CONTACT_WEBHOOK_URL` | the exact HTTPS destination (webhook only) |
| `UNO_CONTACT_WEBHOOK_HOSTS` | the hosts that destination may belong to |
| `UNO_CONTACT_WEBHOOK_TOKEN` | optional bearer token for that destination |
| `UNO_TRUST_FORWARDED_HEADERS` | `1` only when the proxy in front of this process **overwrites** `x-forwarded-host`, `x-forwarded-proto`, `x-forwarded-for` and `x-real-ip` |
| `UNO_CONTACT_MAX_IN_FLIGHT` | in-flight enquiries per process: `1`..`256`, default `24`; anything else falls back, so a mistake can only be stricter |

`UNO_TRUST_FORWARDED_HEADERS` is a statement about your infrastructure, not a convenience switch. With no proved trust the
endpoint reads no forwarded header for identity and every caller shares one limiter bucket — the safe answer, because otherwise
one client could claim every address in the world. The deployment platform sets `VERCEL=1`, which is trusted automatically
because the edge does the rewriting itself.

**Reading the configuration without a request.** `pnpm report:contact` prints the endpoint's closed answer vocabulary, its
declared bounds and this installation's state — forwarded-header trust and why, the enabled Site and Page, the selected adapter
and whether it transmits, which configured adapters are inert, whether the private policy is usable, the declared abuse
protection, and the in-flight ceiling — then says whether a form would be presented. Run it with the same environment the server
runs with. It prints no recipient, sender, token, URL or caller address, and it sends nothing. `pnpm report:contact --state`
adds the state section only.

## 10. Privacy, consent, retention and provider logs

- Uno **stores nothing**. There is no enquiry table, no queue, no retry record and no deduplicating store. A message exists in
  memory for one attempt and then only wherever the provider or your receiver put it.
- The visitor's address is used only as `Reply-To`, and only when `UNO_CONTACT_REPLY_TO=visitor`. It is never a recipient.
- Resend keeps its own delivery logs and your receiver keeps whatever you write. Your privacy notice must describe that
  processing, including retention and any sub-processor, and your lawful basis for it. Uno cannot delete what it never stored.
- Consent belongs to your Site's own policy. The form does not claim a lawful basis for you, and does not silently subscribe
  anyone to anything.
- Diagnostics are redacted by construction: a failure is one closed code, never a body, an address or a key. Nothing about a
  visitor is logged by this build.

## 11. Quotas and cost controls

- Monitor quota and spend in the provider dashboard. A form that starts sending to a large list is a billing incident before it
  is a mail incident.
- The per-process limiter and the in-flight ceiling bound this instance only. Real cost protection for a public form is the
  platform rate limit you declared, plus a provider-side sending quota.
- A hard provider quota returns `429`, reported as `mail:rate-limited` — a refusal, not a success, and the visitor is told the
  enquiry was refused rather than delivered.
## 12. Controlled testing, disablement, rollback and incident response

- **Controlled smoke test, without transmitting.** Set `UNO_CONTACT_TRANSPORT=offline`, submit the form, and confirm the visitor
  is told nothing was sent. This exercises claims, publication, enablement, validation and composition and stops before any
  socket.
- **Provider check.** Switch to `resend` with a recipient you control, declare `single-instance` (or `platform`), and send one
  message. Do not run a load test against a live provider.
- **Deterministic verification.** `pnpm test:providers` proves selection, substitution refusal, destination protection, the exact
  request, the versioned contract and every classification with mocked answers. It needs no key and sends nothing.
- **Disable.** Remove `UNO_CONTACT_TRANSPORT` (or set it to `offline`) and redeploy. The form returns to its inert notice; nothing
  else about the Site changes. Removing `UNO_CONTACT_ABUSE_PROTECTION` also disables transmitting delivery, which is a safe way
  to stop sending while keeping the configuration for a later return.
- **Rollback.** Releases are directories with recorded digests; `scripts/rollback-release.mjs` returns the installation to the
  previously active release without touching your environment or your authored Pages. Delivery stays OFF after a rollback unless
  your environment selects a transport, because the selector lives in the environment, not in the release.
- **Rotation.** Create the new key, deploy it to the secret store, confirm one successful send, then revoke the old key.
- **Revocation.** Revoke in the dashboard; the adapter then answers `mail:configuration-invalid` or
  `mail:unauthorized-sender` and nothing is sent. No Uno change is required.
- **Incident response.** Revoke and rotate the key, read the provider send log for the affected window, notify per your own
  policy, and record the window. Uno holds no copy, so the provider log and your receiver are the only record of what was sent.

## 13. Distribution: install, upgrade, rollback

The packaged release is self-contained: it carries `LICENSE`, `NOTICE.md`, `README.md`, `OPERATIONS.md`, this guide, the
architecture documents, the configuration example and everything the runtime reads.

- **Install.** Unpack the release, verify `MANIFEST.sha256` against the recorded digest, then run the installer that travels inside
  the release (`<release>/scripts/install-release.mjs`), from the directory that holds it. `OPERATIONS.md` §2 and §5 give the
  literal commands and the one working directory they are relative to.
  A release directory is never edited in place.
- **Upgrade.** Install the next release beside the current one and let the launcher point at it; the previous release remains for
  rollback. Your environment, your Pages and your private policy are yours and are not part of a release.
- **Rollback.** `scripts/rollback-release.mjs` returns to the previous release. Because delivery is chosen by the environment and
  nothing else, a fresh installation, an upgrade and a rollback all leave delivery **OFF** unless the operator's own environment
  selects a transport.

## 14. References

- Resend: <https://resend.com/docs> — API reference, domains, idempotency keys, API key permissions.
- Resend API errors: <https://resend.com/docs/api-reference/errors>
- Resend idempotency: <https://resend.com/changelog/idempotency-keys>
- SPF: RFC 7208 · DKIM: RFC 6376 · DMARC: RFC 7489 and <https://dmarc.org>
- SMTP message format: RFC 5322 (headers, folding, line length)
- Vercel rate limiting and firewalls: <https://vercel.com/docs/security/vercel-firewall>
- Node.js TLS and DNS: <https://nodejs.org/api/tls.html>, <https://nodejs.org/api/dns.html>
