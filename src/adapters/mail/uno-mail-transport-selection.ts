/**
 * Foundation Uno — the mail transport selection (`U05`, reconciled by `R1`).
 *
 * WHAT THIS IS. The one place an operator's choice of delivery is read. `UNO_CONTACT_TRANSPORT` is the only selector, and it names
 * exactly one adapter: `offline` (the non-transmitting demonstration), `resend` (the provider) or `webhook` (the operator's own
 * receiver). Absent means no transport at all, which is the shipped state.
 *
 * WHAT CHANGED IN `R1`, AND WHY. Previously a configured `UNO_CONTACT_WEBHOOK_URL` **selected itself** when no selector was set.
 * That was implicit provider activation: an installation that had never named a transport began transmitting because a URL
 * appeared in its environment. The webhook is now selected only by name. A configured-but-unselected destination is reported as
 * `inert` — visible to an operator, able to send nothing.
 *
 * FAIL-CLOSED. An unknown selector, or a provider with an incomplete private policy, selects nothing and reports why. There is no
 * "best effort" branch and no fallback from one adapter to another: a Site that asked for a provider and did not configure one
 * gets `unavailable`, never a silent offline acceptance and never a different provider than the one it named.
 */
import type { UnoMailAdapter, UnoMailOutcome, UnoMailTransport } from "../../core/ports/uno-mail-transport";
import { readUnoContactPolicy } from "./uno-contact-delivery-environment";
import {
  readUnoContactPlatformFacts,
  readUnoContactProtection,
  readUnoContactProtectionEligibility,
} from "../../core/contact/uno-contact-protection";
import { createUnoOfflineMailTransport } from "./uno-offline-mail-transport";
import { createUnoResendMailTransport, resolveUnoResendConfig } from "./uno-resend-mail-transport";
import { createUnoWebhookMailTransport } from "./uno-webhook-mail-transport";
import { resolveUnoContactWebhookConfig } from "../contact/uno-contact-webhook";

/** The exact environment name this selection reads. */
export const UNO_MAIL_SELECTION_ENV = Object.freeze({ transport: "UNO_CONTACT_TRANSPORT" } as const);

/** The three selectable adapters, in the order an operator should consider them. */
export const UNO_MAIL_SELECTIONS = Object.freeze(["offline", "resend", "webhook"] as const);

/** The selection: nothing, a chosen adapter, or the closed reason nothing was chosen. */
export type UnoMailSelection =
  | { readonly status: "none"; readonly inert: readonly UnoMailAdapter[] }
  | {
      readonly status: "invalid";
      readonly reason:
        | "mail:configuration-invalid"
        | "mail:unauthorized-sender"
        | "mail:unauthorized-recipient"
        | "mail:not-configured"
        | "mail:abuse-protection-unavailable"
        | "mail:protection-contradicted";
      /** Adapters whose configuration is present but which were not selected, so an operator can see what is unused. */
      readonly inert: readonly UnoMailAdapter[];
    }
  | {
      readonly status: "selected";
      /** The exact adapter this installation delivers through. An attempt is bound to this value, not to a capability class. */
      readonly adapter: UnoMailAdapter;
      /** True only for an adapter that can actually transmit. */
      readonly transmits: boolean;
      readonly transport: UnoMailTransport;
      readonly inert: readonly UnoMailAdapter[];
    };

/** A bounded environment read, so a hostile `process.env` cannot throw across the boundary. */
function readSelection(): string | null {
  try {
    const value = process.env[UNO_MAIL_SELECTION_ENV.transport];
    return typeof value === "string" && value.trim().length > 0 ? value.trim().toLowerCase() : null;
  } catch {
    return null;
  }
}

/** Report which adapters are configured but not selected. Never a value: only which of the closed names. */
function unselected(selected: string | null): readonly UnoMailAdapter[] {
  const configured: UnoMailAdapter[] = [];
  // An adapter is "configured" when its own resolver accepts its own environment. Both resolvers are pure reads.
  if (resolveUnoResendConfig().status !== "not-configured") configured.push("resend");
  if (resolveUnoContactWebhookConfig().status !== "not-configured") configured.push("webhook");
  return Object.freeze(configured.filter((adapter) => adapter !== selected));
}

/**
 * Resolve the transport an operator selected, or the reason none is available.
 *
 * Called per request, deliberately: the selector is read at call time so a redeploy is the only way it changes, and no adapter
 * instance is shared across requests.
 */
export function selectUnoMailTransport(): UnoMailSelection {
  const selected = readSelection();
  const inert = unselected(selected);

  if (selected === null) return { status: "none", inert };

  if (selected === "offline") {
    return { status: "selected", adapter: "offline", transmits: false, transport: createUnoOfflineMailTransport(), inert };
  }

  if (selected === "webhook") {
    const configuration = resolveUnoContactWebhookConfig();
    if (configuration.status === "not-configured") return { status: "invalid", reason: "mail:not-configured", inert };
    if (configuration.status !== "configured") {
      return { status: "invalid", reason: "mail:configuration-invalid", inert };
    }
    // `R2`: a transmitting adapter needs protection that covers every process that could run this form.
    const protection = readUnoContactProtectionEligibility({
      transmits: true,
      protection: readUnoContactProtection(),
      platform: readUnoContactPlatformFacts(),
    });
    if (!protection.ok) return { status: "invalid", reason: protection.reason, inert };
    return { status: "selected", adapter: "webhook", transmits: true, transport: createUnoWebhookMailTransport(), inert };
  }

  if (selected === "resend") {
    // A provider also needs somewhere to deliver to. The private delivery policy is that authority, and the adapter confirms
    // the envelope against it rather than against a second allowlist of its own.
    const policy = readUnoContactPolicy();
    if (!policy.ok) {
      const refined =
        policy.reason === "contact:policy-unauthorized-sender"
          ? "mail:unauthorized-sender"
          : policy.reason === "contact:policy-unauthorized-recipient"
            ? "mail:unauthorized-recipient"
            : "mail:not-configured";
      return { status: "invalid", reason: refined, inert };
    }
    const configuration = resolveUnoResendConfig();
    if (configuration.status === "not-configured") return { status: "invalid", reason: "mail:not-configured", inert };
    if (configuration.status !== "configured") {
      return { status: "invalid", reason: "mail:configuration-invalid", inert };
    }
    // `R2`: the same protection eligibility the webhook branch applies, because it is a property of transmitting, not of a provider.
    const protection = readUnoContactProtectionEligibility({
      transmits: true,
      protection: readUnoContactProtection(),
      platform: readUnoContactPlatformFacts(),
    });
    if (!protection.ok) return { status: "invalid", reason: protection.reason, inert };
    return { status: "selected", adapter: "resend", transmits: true, transport: createUnoResendMailTransport(), inert };
  }

  // An unrecognised selector is refused rather than ignored: a typo must not silently disable a configured provider.
  return { status: "invalid", reason: "mail:configuration-invalid", inert };
}


/**
 * Bind one attempt to the exact adapter it was authorised for.
 *
 * WHAT THIS IS. The one place the substitution rule lives, so the composition root and the verification gate cannot disagree about
 * it. The selection is re-read here rather than trusted from the caller: an adapter that changed between the authorization read and
 * this call is refused, never substituted — including one provider for another, which a `provider`/`offline` label could not express.
 *
 * WHY A RESULT AND NOT AN EXCEPTION. The refusal is one of the port's own closed outcomes, so the caller reports it exactly as it
 * reports any other refusal and nothing has to be caught.
 */
export function bindUnoSelectedTransport(
  adapter: UnoMailAdapter,
): { readonly ok: true; readonly transport: UnoMailTransport } | { readonly ok: false; readonly outcome: UnoMailOutcome } {
  const selection = selectUnoMailTransport();
  if (selection.status === "none") return { ok: false, outcome: { kind: "unavailable", reason: "mail:not-configured" } };
  // A configured-but-unusable adapter is an operator refusal, not an outage: the closed vocabulary says which.
  if (selection.status === "invalid") {
    // A protection refusal is not the operator's mistake about a provider: nothing is configured wrongly, something is absent,
    // so the honest answer is `unavailable` (the endpoint may work once it is declared) rather than a provider refusal.
    if (
      selection.reason === "mail:abuse-protection-unavailable" ||
      selection.reason === "mail:protection-contradicted"
    ) {
      return { ok: false, outcome: { kind: "unavailable", reason: selection.reason } };
    }
    return { ok: false, outcome: { kind: "refused", reason: selection.reason } };
  }
  if (selection.adapter !== adapter) return { ok: false, outcome: { kind: "refused", reason: "mail:configuration-invalid" } };
  return { ok: true, transport: selection.transport };
}
