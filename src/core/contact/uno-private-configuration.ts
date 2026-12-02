/**
 * Foundation Uno — the private-configuration classification (`A-02`).
 *
 * WHAT THIS IS. One machine-readable statement of what each private configuration name *means*: a recipient list, a single
 * private sender, a Reply-To selector, a whole destination URL, a host allowlist, an opaque credential, the admitted provider
 * key, a platform marker or an ordinary control. It is the authority the client-bundle privacy gate enforces, and the shape a
 * future reader can consult instead of re-deciding by regex.
 *
 * WHY IT EXISTS. Classification by appearance is wrong in both directions. A mailbox-shaped string is not necessarily a
 * recipient, an `https://` string is not necessarily a destination, and a token has no shape at all — so a *short* or
 * *numeric* credential was invisible, a credential containing a comma was split into fragments that were not the credential,
 * and a Reply-To selector long enough to look like a token became a phantom needle. Meaning belongs to the name, which is the
 * one thing an operator and a reader both already agree on.
 *
 * WHAT IT IS NOT. It holds no value, reads no environment, imports nothing, and grants nothing. It does not name the modules that read a
 * variable: a framework-free core file must not name an adapter, and a list of import paths would be exactly that. The gate that consumes this
 * table reads those names from the reader modules themselves and refuses any disagreement in either direction — a name a reader reads but the
 * table does not classify, and a classified name no reader reads. That is enforcement against the real configuration surface without a second
 * copy of it living in the kernel.
 *
 * THE ABSENT STATE IS LEGITIMATE. Every entry is optional in the shipped OFF configuration. Only a *present but unclassifiable* name fails
 * closed.
 */

/** What a private configuration value means, which decides whether and how it becomes a bundle needle. */
export type UnoPrivateConfigurationKind =
  /** One or more mailboxes, comma-separated in the reader. Split, and each entry is a needle. */
  | "recipient-list"
  /** One private sender mailbox, never a list. The whole value is a needle whatever its shape. */
  | "sender-address"
  /** A closed selector for how a visitor address may be used (`visitor` | `none`). Never a needle. */
  | "reply-to-selector"
  /** One whole destination URL. The whole value is a needle; a comma inside it is part of it. */
  | "destination-url"
  /** One or more hostnames, comma-separated in the reader. Split, and each entry is a needle. */
  | "host-allowlist"
  /** An arbitrary credential with no shape. The exact value is a needle, at any length. */
  | "opaque-credential"
  /** The admitted provider API key. The exact value is a needle, at any length. */
  | "provider-key"
  /** A hosting marker (`VERCEL`, `UNO_HOSTED`). Public platform fact, never a needle. */
  | "platform-marker"
  /** Enablement, timeout, format, Site/Page identity — closed control values, never needles. */
  | "control";

/** One declared name: what it means, and why that meaning is the right one. */
export interface UnoPrivateConfigurationEntry {
  readonly name: string;
  readonly kind: UnoPrivateConfigurationKind;
  /** Why the kind is the right one, in one sentence a reviewer can check against the reader. */
  readonly note: string;
}


/**
 * Every private configuration name this build supports.
 *
 * The list is exhaustive on purpose: a reader that starts reading a new `UNO_*` or `RESEND_*` variable must add it here, and a
 * gate run fails until it does. Adding a name without deciding its kind is exactly the guess this file removes.
 */
export const UNO_PRIVATE_CONFIGURATION: readonly UnoPrivateConfigurationEntry[] = Object.freeze(
  [
    {
      name: "UNO_CONTACT_RECIPIENT",
      kind: "recipient-list",
      note: "The private delivery policy splits this on commas and requires each entry to be a mailbox.",
    },
    {
      name: "UNO_CONTACT_SENDER",
      kind: "sender-address",
      note: "One verified sender mailbox; the policy validates it as a single address, never a list.",
    },
    {
      name: "UNO_CONTACT_SENDER_DOMAINS",
      kind: "host-allowlist",
      note: "The policy splits this on commas into the domains a sender may belong to.",
    },
    {
      name: "UNO_CONTACT_REPLY_TO",
      kind: "reply-to-selector",
      note: "A closed selector (`visitor` | `none`); it carries no visitor or operator address of its own.",
    },
    {
      name: "UNO_CONTACT_FORM_ENABLED",
      kind: "control",
      note: "Enablement flag read as `1`/`true`; a control value, not a private fact.",
    },
    {
      name: "UNO_CONTACT_FORM_SITE",
      kind: "control",
      note: "The qualified `facetId/siteId` a form is enabled for; identity, not a secret.",
    },
    {
      name: "UNO_CONTACT_FORM_PAGE",
      kind: "control",
      note: "The Page id whose declared form may submit; identity, not a secret.",
    },
    {
      name: "UNO_CONTACT_WEBHOOK_URL",
      kind: "destination-url",
      note: "One whole receiver URL; the adapter parses it as a URL and never splits it.",
    },
    {
      name: "UNO_CONTACT_WEBHOOK_HOSTS",
      kind: "host-allowlist",
      note: "The adapter splits this on commas into the hosts a receiver may resolve to.",
    },
    {
      name: "UNO_CONTACT_WEBHOOK_TOKEN",
      kind: "opaque-credential",
      note: "An arbitrary shared secret with no shape or minimum length.",
    },
    {
      name: "UNO_CONTACT_WEBHOOK_FORMAT",
      kind: "control",
      note: "A closed wire-format selector (`uno-v1` | `foundation-v1`).",
    },
    {
      name: "UNO_CONTACT_WEBHOOK_TEST_LOOPBACK",
      kind: "control",
      note: "The `1` test seam, refused whenever a hosted marker is present.",
    },
    {
      name: "UNO_CONTACT_WEBHOOK_TIMEOUT_MS",
      kind: "control",
      note: "A bounded integer exchange deadline.",
    },
    {
      name: "RESEND_API_KEY",
      kind: "provider-key",
      note: "The admitted server-only provider credential; private at any length or shape.",
    },
    {
      name: "UNO_ANALYTICS_FORWARD_URL",
      kind: "destination-url",
      note: "One whole operator collector URL; parsed as a URL, never split.",
    },
    {
      name: "UNO_ANALYTICS_FORWARD_HOSTS",
      kind: "host-allowlist",
      note: "The forwarder splits this on commas into permitted collector hosts.",
    },
    {
      name: "UNO_ANALYTICS_TEST_LOOPBACK",
      kind: "control",
      note: "The `1` test seam, refused whenever a hosted marker is present.",
    },
    {
      name: "UNO_HOSTED",
      kind: "platform-marker",
      note: "A hosting marker read only as evidence that a deployment is hosted.",
    },
  ],
);

