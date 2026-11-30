/**
 * Foundation Uno — the optional Resend mail adapter (`U05`, completed by `R1`).
 *
 * WHAT THIS IS. One server-only driven adapter behind `UnoMailTransport`. It is OFF by default, it is selected only by name, it
 * reads one environment name — the API key — and it talks to exactly one fixed, validated HTTPS destination through the pinned
 * connector (`src/adapters/net/uno-pinned-https-transport.ts`), which resolves the host, refuses any private answer and dials only
 * the address it validated.
 *
 * ONE AUTHORITY FOR THE ENVELOPE. The recipient, the sender and whether a Reply-To is used are decided by the private delivery
 * policy, and by nothing else. Earlier this adapter kept a *second* allowlist (`UNO_CONTACT_TO`, `UNO_CONTACT_FROM`,
 * `UNO_CONTACT_FROM_DOMAINS`) that had to agree with the policy before anything was sent, so an installation could be authorised
 * to deliver and still be refused by its own adapter. The adapter now confirms the message it was handed against the one policy —
 * a check that costs nothing and can only tighten — and a message naming anything the policy did not authorise is refused.
 *
 * BOUNDED. One attempt, one request, one deadline that starts before resolution, no redirect, no retry, no pool. A `3xx` is a
 * redirect refusal; `401` is a rejected credential; `403` an unauthorised sender; `422` a refused message; `429` a rate limit;
 * anything else outside `2xx` a provider refusal. An oversized, incomplete or timed-out answer is ambiguous, because whether the
 * provider acted on the request is then genuinely unknown.
 *
 * HONESTY. `accepted` means Resend accepted the message for delivery. It never means delivered, read or stored. The response body
 * is counted and never parsed, so no provider text, identifier or error can be echoed, logged or stored — which is also why
 * `providerRef` is always `null` here.
 */
import { confirmUnoContactEnvelope } from "../../core/contact/uno-contact-envelope";
import type { UnoMailMessage, UnoMailOutcome, UnoMailTransport } from "../../core/ports/uno-mail-transport";
import {
  UNO_PINNED_HTTPS_LIMITS,
  createUnoPinnedTransport,
  type UnoHostResolver,
  type UnoPinnedOutcome,
  type UnoRequestFunction,
} from "../net/uno-pinned-https-transport";
import { readUnoContactPolicy } from "./uno-contact-delivery-environment";

/** The one destination this adapter will ever dial. Fixed by contract, not configurable from the environment. */
export const UNO_RESEND_ENDPOINT = "https://api.resend.com/emails";

/** The exact environment name this adapter reads. Nothing else is consulted: the envelope belongs to the policy. */
export const UNO_RESEND_ENV = Object.freeze({ apiKey: "RESEND_API_KEY" } as const);

/** The declared bounds. Each is a limit, never a default. */
export const UNO_RESEND_LIMITS = Object.freeze({
  apiKeyLength: 200,
  recipients: 5,
  subjectChars: 200,
  requestBytes: 8 * 1024,
  timeoutMs: 8000,
  /** The answer bound the connector enforces. Declared here too, so an oversized answer is named rather than guessed at. */
  responseBytes: UNO_PINNED_HTTPS_LIMITS.responseBytes,
});

/** The validated configuration. Never logged, never returned to a visitor. */
export interface UnoResendConfig {
  readonly apiKey: string;
}

/** A bounded environment read, so a hostile `process.env` cannot throw across the boundary. */
function readEnv(name: string): string | null {
  try {
    const value = process.env[name];
    return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
  } catch {
    return null;
  }
}

/**
 * Resolve the adapter's configuration.
 *
 * `not-configured` is the normal shipped state. `configuration-invalid` means a key is present but is not the shape a Resend key
 * has; delivery then stays off, never "try anyway", and the reason names the refusal class rather than a value.
 */
export function resolveUnoResendConfig(): {
  readonly status: "not-configured" | "configuration-invalid" | "configured";
  readonly config?: UnoResendConfig;
  readonly reason?: string;
} {
  const apiKey = readEnv(UNO_RESEND_ENV.apiKey);
  if (apiKey === null) return { status: "not-configured" };
  if (apiKey.length > UNO_RESEND_LIMITS.apiKeyLength || !apiKey.startsWith("re_") || /[\r\n]/u.test(apiKey)) {
    return { status: "configuration-invalid", reason: "mail:configuration-invalid" };
  }
  return { status: "configured", config: Object.freeze({ apiKey }) };
}

/** Compose the exact JSON body the provider receives. Plain text only: no HTML part, no attachment, no `cc`/`bcc`. */
function composeBody(message: UnoMailMessage): string {
  return JSON.stringify({
    from: message.from,
    to: [...message.to],
    subject: message.subject,
    text: message.text,
    ...(message.replyTo === undefined ? {} : { reply_to: message.replyTo }),
  });
}

/**
 * Map one pinned outcome onto the port's closed vocabulary.
 *
 * No provider text is read, so none can leak. The mapping is by status class, which is the only thing a provider contract promises
 * reliably, and every branch that leaves the result unknown is reported as ambiguous rather than as a refusal.
 */
function mapOutcome(outcome: UnoPinnedOutcome): UnoMailOutcome {
  if (outcome.kind === "refused") return { kind: "unavailable", reason: "mail:configuration-invalid" };
  if (outcome.kind === "timeout") return { kind: "ambiguous", reason: "mail:timeout" };
  if (outcome.kind === "error") return { kind: "ambiguous", reason: "mail:transport-error" };

  const status = outcome.status;
  // `R2`: the status line is the provider's decision, and the body never changes it — we do not read the body, and a truncated
  // error body does not make a refusal uncertain. What *is* uncertain is an answer we could not bound, or a `2xx` whose exchange
  // never finished: in both cases the provider may or may not have acted, so neither is reported as acceptance.
  if (outcome.bodyBytes > UNO_PINNED_HTTPS_LIMITS.responseBytes) {
    return { kind: "ambiguous", reason: "mail:response-too-large" };
  }
  if (status >= 300 && status < 400) return { kind: "ambiguous", reason: "mail:redirect-refused" };
  if (status >= 200 && status < 300) {
    return outcome.complete ? { kind: "accepted", providerRef: null } : { kind: "ambiguous", reason: "mail:incomplete-response" };
  }

  // Known refusals, by the provider's documented contract (https://resend.com/docs/api-reference/errors): the request was
  // rejected, so nothing was queued and nothing will arrive. The classification is by status because the body is never read.
  if (status === 400 || status === 422) return { kind: "refused", reason: "mail:invalid-message" };
  if (status === 401) return { kind: "refused", reason: "mail:configuration-invalid" };
  if (status === 403) return { kind: "refused", reason: "mail:unauthorized-sender" };
  // `F1`: `invalid_idempotent_request` and `concurrent_idempotent_requests` are both documented as `409` and both mean the
  // same thing for us — this key is already attached to a different request, or to a request still in flight. The provider did
  // not accept *this* message, so it is a refusal with its own reason, not an ambiguous exchange.
  if (status === 409) return { kind: "refused", reason: "mail:provider-conflict" };
  if (status === 429) return { kind: "refused", reason: "mail:rate-limited" };
  // `F1`: a documented server-side failure. The documentation says the request failed; it cannot say whether an email was
  // accepted before the failure, and this build keeps no record that would let it find out. Reported as ambiguous, never as sent
  // and never as refused.
  if (status >= 500) return { kind: "ambiguous", reason: "mail:provider-unavailable" };
  return { kind: "refused", reason: "mail:provider-rejected" };
}


/**
 * Create the Resend adapter.
 *
 * The request function, the resolver and both configuration readers are injectable so a test proves every branch — acceptance, each
 * refusal class, redirect, timeout, oversized answer, truncated answer — with deterministic responses, without a key, a network or
 * a live send. Production resolves all of them at call time, never at import.
 */
export function createUnoResendMailTransport(options: {
  readonly request?: UnoRequestFunction;
  readonly resolve?: UnoHostResolver;
  readonly configuration?: () => ReturnType<typeof resolveUnoResendConfig>;
  readonly policy?: () => ReturnType<typeof readUnoContactPolicy>;
} = {}): UnoMailTransport {
  const send = createUnoPinnedTransport({
    ...(options.request === undefined ? {} : { request: options.request }),
    ...(options.resolve === undefined ? {} : { resolve: options.resolve }),
  });
  const readConfiguration = options.configuration ?? resolveUnoResendConfig;
  const readPolicy = options.policy ?? readUnoContactPolicy;

  return Object.freeze({
    name: "resend" as const,
    transmits: true,
    async send(message: UnoMailMessage): Promise<UnoMailOutcome> {
      const resolved = readConfiguration();
      if (resolved.status === "not-configured") return { kind: "unavailable", reason: "mail:not-configured" };
      if (resolved.status !== "configured" || resolved.config === undefined) {
        return { kind: "unavailable", reason: "mail:configuration-invalid" };
      }

      // The envelope is policy, not input. Re-read here so a configuration change between authorization and delivery is a refusal
      // rather than a message sent to an address the operator has since withdrawn.
      const policy = readPolicy();
      if (!policy.ok) return { kind: "unavailable", reason: "mail:configuration-invalid" };
      // `R2`: the one envelope rule every transmitting adapter applies, immediately before it composes a request.
      const envelope = confirmUnoContactEnvelope({ message, policy: policy.policy });
      if (!envelope.ok) return { kind: "refused", reason: envelope.reason };
      if (message.subject.length > UNO_RESEND_LIMITS.subjectChars || message.text.length === 0) {
        return { kind: "refused", reason: "mail:invalid-message" };
      }

      const body = composeBody(message);
      if (new TextEncoder().encode(body).length > UNO_RESEND_LIMITS.requestBytes) {
        return { kind: "refused", reason: "mail:invalid-message" };
      }

      const outcome = await send(UNO_RESEND_ENDPOINT, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${resolved.config.apiKey}`,
          "idempotency-key": message.idempotencyKey,
        },
        body,
        totalTimeoutMs: UNO_RESEND_LIMITS.timeoutMs,
      });
      return mapOutcome(outcome);
    },
  });
}
