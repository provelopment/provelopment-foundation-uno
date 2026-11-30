/**
 * `U05` / `R1`: the optional Resend adapter, proved with deterministic mocked provider responses.
 *
 * No key, no DNS and no socket: the pinned connector is given a fixed resolver and a request function that answers exactly what each
 * case needs. The suite asserts the closed outcome of every provider answer, the fixed destination, the envelope checks that happen
 * before any request, and that neither the credential nor the body is ever read back or returned.
 */
import { describe, expect, it } from "vitest";

import {
  createUnoResendMailTransport,
  UNO_RESEND_ENDPOINT,
  UNO_RESEND_LIMITS,
} from "../../src/adapters/mail/uno-resend-mail-transport";
import type { UnoMailMessage } from "../../src/core/ports/uno-mail-transport";

/** One message exactly as the private policy composes it. */
const message: UnoMailMessage = {
  to: ["owner@example.test"],
  from: "noreply@example.test",
  replyTo: "visitor@example.net",
  subject: "Example contact — /en-001",
  text: "Name: Ada\nEmail: visitor@example.net\n\nHello.",
  idempotencyKey: "7d0c1d4e-0a55-4f5b-9a4c-3f0f8f0b1c2d",
};

/** The adapter's own configuration: the credential, and nothing else. */
const configured = () => ({ status: "configured" as const, config: { apiKey: "re_test_key_only" } });

/** The private delivery policy, which owns the envelope. */
const policy = () => ({
  ok: true as const,
  policy: { recipients: ["owner@example.test"], sender: "noreply@example.test", replyTo: "visitor" as const },
});

/** A fixed public answer, so no name is ever resolved. */
const resolver = async () => [{ address: "93.184.216.34", family: 4 }];

/**
 * One request function that answers with a status and a body size, an error, a truncation, or nothing at all, and records what it was
 * given. `truncated` reports a response that started and never ended.
 */
function fakeRequest(outcome: { status: number; bytes?: number; truncated?: boolean } | "error") {
  const calls: Record<string, unknown>[] = [];
  const bodies: unknown[] = [];
  const fn = ((options: Record<string, unknown>, callback: (response: unknown) => void) => {
    calls.push(options);
    const handlers: Record<string, ((...args: unknown[]) => void)[]> = {};
    const request = {
      on(event: string, handler: (...args: unknown[]) => void) {
        (handlers[event] ??= []).push(handler);
        return request;
      },
      end(body?: unknown) {
        bodies.push(body);
        if (outcome === "error") {
          for (const handler of handlers["error"] ?? []) handler(new Error("boom"));
          return;
        }
        const responseHandlers: Record<string, ((...args: unknown[]) => void)[]> = {};
        const response = {
          statusCode: outcome.status,
          on(event: string, handler: (...args: unknown[]) => void) {
            (responseHandlers[event] ??= []).push(handler);
            if (event === "end" && outcome.truncated !== true) {
              setTimeout(() => {
                // The connector counts the bytes it is willing to read, so the answer has to carry them.
                if ((outcome.bytes ?? 0) > 0) {
                  for (const each of responseHandlers["data"] ?? []) each(Buffer.alloc(outcome.bytes ?? 0));
                }
                for (const each of responseHandlers["end"] ?? []) each();
              }, 0);
            }
            if (event === "aborted" && outcome.truncated === true) {
              setTimeout(() => {
                for (const each of responseHandlers["aborted"] ?? []) each();
              }, 0);
            }
            return response;
          },
          destroy() {},
        };
        callback(response);
      },
      destroy() {},
    };
    return request as never;
  }) as never;
  return { fn, calls, bodies };
}

/** Build the adapter over one answered request, with the policy and configuration supplied directly. */
function adapter(outcome: Parameters<typeof fakeRequest>[0]) {
  const recorded = fakeRequest(outcome);
  const transport = createUnoResendMailTransport({
    request: recorded.fn,
    resolve: resolver,
    configuration: configured,
    policy,
  });
  return { transport, recorded };
}


describe("the Resend adapter", () => {
  it("posts one fixed-endpoint, plain-text, idempotent request and reports provider acceptance", async () => {
    const { transport, recorded } = adapter({ status: 202, bytes: 2 });

    const outcome = await transport.send(message);
    // Provider acceptance is never delivery, and no identifier is invented from an unread body.
    expect(outcome).toEqual({ kind: "accepted", providerRef: null });

    expect(recorded.calls).toHaveLength(1);
    const call = recorded.calls[0] as unknown as {
      hostname: string;
      path: string;
      method: string;
      headers: Record<string, string>;
    };
    // The destination is fixed by contract: no environment name can move it.
    expect(UNO_RESEND_ENDPOINT).toBe("https://api.resend.com/emails");
    expect(call.hostname).toBe("api.resend.com");
    expect(call.path).toBe("/emails");
    expect(call.method).toBe("POST");
    expect(call.headers["idempotency-key"]).toBe(message.idempotencyKey);
    expect(call.headers["authorization"]).toBe("Bearer re_test_key_only");

    const body = JSON.parse(String(recorded.bodies[0])) as Record<string, unknown>;
    // Plain text only: no HTML part, no attachment, no cc or bcc, and every value is the policy's or the composer's.
    expect(Object.keys(body).sort()).toEqual(["from", "reply_to", "subject", "text", "to"]);
    expect(body["to"]).toEqual(["owner@example.test"]);
    expect(body["from"]).toBe("noreply@example.test");
    expect(body["reply_to"]).toBe("visitor@example.net");
    // The credential appears in exactly one place — the authorization header — and never in the body or the outcome.
    expect(JSON.stringify(body)).not.toContain("re_test_key_only");
    expect(JSON.stringify(outcome)).not.toContain("re_test_key_only");
  });

  it("maps each provider answer onto one closed outcome, and never retries", async () => {
    const cases: readonly [Parameters<typeof fakeRequest>[0], unknown][] = [
      [{ status: 302 }, { kind: "ambiguous", reason: "mail:redirect-refused" }],
      [{ status: 401 }, { kind: "refused", reason: "mail:configuration-invalid" }],
      [{ status: 403 }, { kind: "refused", reason: "mail:unauthorized-sender" }],
      [{ status: 422 }, { kind: "refused", reason: "mail:invalid-message" }],
      [{ status: 429 }, { kind: "refused", reason: "mail:rate-limited" }],
      // `F1`: a documented `409` is a refusal with its own reason; a documented `5xx` cannot say whether an email was accepted
      // before it failed, so it is ambiguous — never sent, never refused.
      [{ status: 409 }, { kind: "refused", reason: "mail:provider-conflict" }],
      [{ status: 500 }, { kind: "ambiguous", reason: "mail:provider-unavailable" }],
      [{ status: 503 }, { kind: "ambiguous", reason: "mail:provider-unavailable" }],
      [{ status: 503, bytes: UNO_RESEND_LIMITS.responseBytes + 1 }, { kind: "ambiguous", reason: "mail:response-too-large" }],
      [{ status: 202, truncated: true }, { kind: "ambiguous", reason: "mail:incomplete-response" }],
      ["error", { kind: "ambiguous", reason: "mail:transport-error" }],
    ];
    for (const [answer, expected] of cases) {
      const { transport, recorded } = adapter(answer);
      expect(await transport.send(message), JSON.stringify(answer)).toEqual(expected);
      // Exactly one exchange per attempt, whatever it produced.
      expect(recorded.calls).toHaveLength(1);
    }
  });


  it("refuses a foreign recipient, a foreign sender and an unusable policy without any request", async () => {
    const cases: readonly [UnoMailMessage, unknown][] = [
      [{ ...message, to: ["someone@else.test"] }, { kind: "refused", reason: "mail:unauthorized-recipient" }],
      [{ ...message, to: ["owner@example.test", "someone@else.test"] }, { kind: "refused", reason: "mail:unauthorized-recipient" }],
      [{ ...message, to: [] }, { kind: "refused", reason: "mail:unauthorized-recipient" }],
      [{ ...message, from: "noreply@other.test" }, { kind: "refused", reason: "mail:unauthorized-sender" }],
      [{ ...message, replyTo: "not-an-address" }, { kind: "refused", reason: "mail:invalid-message" }],
      [{ ...message, subject: "two\nlines" }, { kind: "refused", reason: "mail:invalid-message" }],
      [{ ...message, subject: "" }, { kind: "refused", reason: "mail:invalid-message" }],
      [{ ...message, text: "" }, { kind: "refused", reason: "mail:invalid-message" }],
    ];
    for (const [sent, expected] of cases) {
      const { transport, recorded } = adapter({ status: 202 });
      expect(await transport.send(sent), JSON.stringify(sent).slice(0, 70)).toEqual(expected);
      expect(recorded.calls).toHaveLength(0);
    }
  });

  it("refuses a Reply-To the policy did not authorise, even when the address itself is valid", async () => {
    const requests = fakeRequest({ status: 202 });
    const noReply = createUnoResendMailTransport({
      request: requests.fn,
      resolve: resolver,
      configuration: configured,
      policy: () => ({
        ok: true as const,
        policy: { recipients: ["owner@example.test"], sender: "noreply@example.test", replyTo: "none" as const },
      }),
    });
    expect(await noReply.send(message)).toEqual({ kind: "refused", reason: "mail:invalid-message" });
    expect(requests.calls).toHaveLength(0);
  });

  it("reports an absent credential, a malformed credential and a withdrawn policy as unavailable", async () => {
    const requests = fakeRequest({ status: 202 });
    const withoutKey = createUnoResendMailTransport({
      request: requests.fn,
      resolve: resolver,
      configuration: () => ({ status: "not-configured" as const }),
      policy,
    });
    expect(await withoutKey.send(message)).toEqual({ kind: "unavailable", reason: "mail:not-configured" });

    const badKey = createUnoResendMailTransport({
      request: requests.fn,
      resolve: resolver,
      configuration: () => ({ status: "configuration-invalid" as const, reason: "mail:configuration-invalid" }),
      policy,
    });
    expect(await badKey.send(message)).toEqual({ kind: "unavailable", reason: "mail:configuration-invalid" });

    const noPolicy = createUnoResendMailTransport({
      request: requests.fn,
      resolve: resolver,
      configuration: configured,
      policy: () => ({ ok: false as const, reason: "contact:policy-not-configured" as const }),
    });
    expect(await noPolicy.send(message)).toEqual({ kind: "unavailable", reason: "mail:configuration-invalid" });
    expect(requests.calls).toHaveLength(0);
  });

});
