/**
 * Foundation Uno — the U05 contact, analytics and server-transport contracts.
 *
 * These tests pin what a default installation is allowed to do: nothing leaves the process, no field is accepted beyond its
 * bound, no private address can be a server destination, no redirect is followed, and analytics stay off unless an operator
 * authors them. The delivery tests drive an injected transport, so a success, a refusal, a redirect, a timeout and a network
 * failure are all exercised without a socket and without a provider.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  UNO_CONTACT_LIMITS,
  UNO_CONTACT_REFUSAL_REASONS,
  isUnoContactSubmissionWithinBodyBound,
  validateUnoContactSubmission,
} from "../../src/core/contact/uno-contact-submission";
import { UNO_CONTACT_RATE_LIMITS, createUnoContactRateLimiter } from "../../src/core/contact/uno-contact-rate-limit";
import {
  classifyPublicHttpsDestination,
  isUnoAllowlistedHost,
} from "../../src/core/efs/uno-public-destination";
import {
  UNO_ANALYTICS_EVENTS,
  validateUnoAnalyticsDeclaration,
  validateUnoAnalyticsEvent,
} from "../../src/core/analytics/uno-analytics";
import { resolveUnoAnalyticsForward } from "../../src/adapters/analytics/uno-analytics-forward";
import {
  UNO_CONTACT_WEBHOOK_ENV,
  UNO_CONTACT_WEBHOOK_LIMITS,
  deliverUnoContactWebhook,
  resolveUnoContactWebhookConfig,
  type UnoContactTransport,
  type UnoContactWebhookRequest,
} from "../../src/adapters/contact/uno-contact-webhook";

/** A minimal accepted submission for the delivery tests. */
const SUBMISSION: UnoContactWebhookRequest = Object.freeze({
  source: "uno-contact" as const,
  version: 1 as const,
  attempt: Object.freeze({ id: "7d0c1d4e-0a55-4f5b-9a4c-3f0f8f0b1c2d" }),
  page: Object.freeze({
    entityId: "foundation",
    facetId: "public",
    siteId: "main",
    pageId: "about",
    locale: "en-001",
    path: "/en-001/about",
    canonicalUrl: "https://uno.example/en-001/about",
    formRef: "about-form",
    publication: "published" as const,
  }),
  enquiry: Object.freeze({ name: "Ada", email: "ada@example.com", subject: "Question", message: "Hello." }),
  fields: Object.freeze(["name", "email", "subject", "message"]),
  envelope: Object.freeze({
    to: Object.freeze(["inbox@uno.example"]),
    from: "website@uno.example",
    subject: "Question",
    text: "Hello.",
  }),
});

/** Set the three webhook variables for one test, and always restore them afterwards. */
function configure(url: string, hosts: string, token?: string): void {
  process.env[UNO_CONTACT_WEBHOOK_ENV.url] = url;
  process.env[UNO_CONTACT_WEBHOOK_ENV.hosts] = hosts;
  if (token === undefined) delete process.env[UNO_CONTACT_WEBHOOK_ENV.token];
  else process.env[UNO_CONTACT_WEBHOOK_ENV.token] = token;
}

afterEach(() => {
  for (const name of Object.values(UNO_CONTACT_WEBHOOK_ENV)) delete process.env[name];
  delete process.env.UNO_ANALYTICS_FORWARD_URL;
  delete process.env.UNO_ANALYTICS_FORWARD_HOSTS;
  vi.restoreAllMocks();
});

describe("a contact submission is a closed shape with declared bounds", () => {
  it("accepts exactly the declared fields, normalized and unchanged in meaning", () => {
    const result = validateUnoContactSubmission({
      name: "  Ada Lovelace  ",
      email: "ada@example.com",
      subject: "  A question  ",
      message: "First line\r\nSecond line  \r\n",
    });
    expect(result.accepted).toBe(true);
    if (!result.accepted) return;
    expect(result.submission).toEqual({
      name: "Ada Lovelace",
      email: "ada@example.com",
      subject: "A question",
      message: "First line\nSecond line",
    });
    // A declaration that names no fields presents the complete approved contract.
    expect(result.fields).toEqual(["name", "email", "subject", "message"]);
  });

  it("validates against the declaration the Page made, and refuses a field it did not offer", () => {
    const three = ["name", "email", "message"] as const;
    expect(validateUnoContactSubmission({ name: "Ada", email: "a@b.co", message: "x" }, three))
      .toMatchObject({ accepted: true, fields: ["name", "email", "message"] });
    expect(validateUnoContactSubmission({ name: "Ada", email: "a@b.co", subject: "x", message: "x" }, three))
      .toMatchObject({ accepted: false, reason: "contact:undeclared-field" });
    // And a field the declaration *does* offer is required, not optional.
    expect(validateUnoContactSubmission({ name: "Ada", email: "a@b.co", message: "x" }))
      .toMatchObject({ accepted: false, reason: "contact:missing-field" });
  });

  it("refuses an extra field rather than ignoring it", () => {
    expect(validateUnoContactSubmission({ name: "Ada", email: "a@b.co", message: "x", role: "admin", page: "/x" }))
      .toMatchObject({ accepted: false, reason: "contact:unknown-field" });
  });

  it("refuses a filled honeypot before reading any other field", () => {
    expect(validateUnoContactSubmission({ website: "https://spam.example", name: "", email: "", message: "" }))
      .toMatchObject({ accepted: false, reason: "contact:honeypot-filled" });
  });

  it("holds each bound exactly: the limit is accepted and one code point past it is refused", () => {
    const atLimit = validateUnoContactSubmission({
      name: "n".repeat(UNO_CONTACT_LIMITS.nameCodePoints),
      email: "a@b.co",
      subject: "s".repeat(UNO_CONTACT_LIMITS.subjectCodePoints),
      message: "m".repeat(UNO_CONTACT_LIMITS.messageCodePoints),
    });
    expect(atLimit.accepted).toBe(true);
    expect(validateUnoContactSubmission({
      name: "Ada",
      email: "a@b.co",
      subject: "s".repeat(UNO_CONTACT_LIMITS.subjectCodePoints + 1),
      message: "m",
    })).toMatchObject({ accepted: false, reason: "contact:too-long" });
    expect(validateUnoContactSubmission({
      name: "n".repeat(UNO_CONTACT_LIMITS.nameCodePoints + 1),
      email: "a@b.co",
      subject: "s",
      message: "m",
    })).toMatchObject({ accepted: false, reason: "contact:too-long" });
    expect(validateUnoContactSubmission({
      name: "Ada",
      email: "a@b.co",
      subject: "s",
      message: "m".repeat(UNO_CONTACT_LIMITS.messageCodePoints + 1),
    })).toMatchObject({ accepted: false, reason: "contact:too-long" });
  });

  it("refuses control characters instead of stripping them", () => {
    expect(validateUnoContactSubmission({ name: "Ada\u0000", email: "a@b.co", message: "x" }))
      .toMatchObject({ accepted: false, reason: "contact:control-character" });
    expect(validateUnoContactSubmission({ name: "Ada\nLovelace", email: "a@b.co", message: "x" }))
      .toMatchObject({ accepted: false, reason: "contact:control-character" });
  });

  it("refuses a mailbox that is not conservative, and every non-object shape", () => {
    for (const email of ["ada", "ada@", "@example.com", "ada@example", "ada@@example.com", "ada@exa mple.com"]) {
      expect(validateUnoContactSubmission({ name: "Ada", email, message: "x" }))
        .toMatchObject({ accepted: false, reason: "contact:email-invalid" });
    }
    for (const input of [null, [], "string", 7]) {
      expect(validateUnoContactSubmission(input)).toMatchObject({ accepted: false, reason: "contact:not-an-object" });
    }
  });

  it("bounds the serialized body, and publishes its closed vocabulary", () => {
    expect(isUnoContactSubmissionWithinBodyBound("x".repeat(UNO_CONTACT_LIMITS.bodyBytes))).toBe(true);
    expect(isUnoContactSubmissionWithinBodyBound("x".repeat(UNO_CONTACT_LIMITS.bodyBytes + 1))).toBe(false);
    expect(UNO_CONTACT_REFUSAL_REASONS).toHaveLength(11);
  });
});

describe("abuse protection is bounded and forgets rather than grows", () => {
  it("allows the declared burst and then refuses with a bounded retry", () => {
    const clock = 0;
    const take = createUnoContactRateLimiter(() => clock);
    for (let index = 0; index < UNO_CONTACT_RATE_LIMITS.burst; index += 1) {
      expect(take("caller").allowed).toBe(true);
    }
    const refused = take("caller");
    expect(refused.allowed).toBe(false);
    if (refused.allowed) return;
    expect(refused.reason).toBe("spent");
    expect(refused.retryAfterMs).toBeGreaterThan(0);
    expect(refused.retryAfterMs).toBeLessThanOrEqual(UNO_CONTACT_RATE_LIMITS.windowMs);
  });

  it("refills over the window and keeps each caller independent", () => {
    let clock = 0;
    const take = createUnoContactRateLimiter(() => clock);
    for (let index = 0; index < UNO_CONTACT_RATE_LIMITS.burst; index += 1) take("first");
    expect(take("first").allowed).toBe(false);
    expect(take("second").allowed).toBe(true);
    clock += UNO_CONTACT_RATE_LIMITS.windowMs;
    expect(take("first").allowed).toBe(true);
  });

  it("refuses an unknown caller once the map is full of live debt, instead of evicting it", () => {
    // `C3`: rotating keys must not buy attempts. With every bucket still holding a debt, the limiter is saturated and says
    // so — it never manufactures room by forgetting a caller that is still inside its window.
    let clock = 0;
    const take = createUnoContactRateLimiter(() => clock);
    for (let index = 0; index < UNO_CONTACT_RATE_LIMITS.keys; index += 1) {
      clock += 1;
      expect(take(`caller-${index}`).allowed).toBe(true);
    }
    clock += 1;
    const saturated = take("never-seen-before");
    expect(saturated.allowed).toBe(false);
    if (saturated.allowed) return;
    expect(saturated.reason).toBe("saturated");
    expect(saturated.retryAfterMs).toBeGreaterThan(0);
    // And it stays bounded: the map never grew past its ceiling.
    expect(take(`caller-0`).allowed).toBe(true);
  });

  it("admits a fresh caller again once a bucket has fully refilled", () => {
    let clock = 0;
    const take = createUnoContactRateLimiter(() => clock);
    for (let index = 0; index < UNO_CONTACT_RATE_LIMITS.keys; index += 1) {
      clock += 1;
      take(`caller-${index}`);
    }
    // Every bucket is now idle: the oldest carries no state, so evicting it costs nothing and a new caller is admitted.
    clock += UNO_CONTACT_RATE_LIMITS.windowMs + 1;
    expect(take("fresh").allowed).toBe(true);
  });
});

describe("a server never opens a socket to a private address", () => {
  it("admits an ordinary public HTTPS endpoint and nothing else", () => {
    expect(classifyPublicHttpsDestination("https://hooks.example.com/contact")).toEqual({
      accepted: true,
      href: "https://hooks.example.com/contact",
      host: "hooks.example.com",
    });
  });

  it("refuses a non-HTTPS scheme, a credential, a port and a bare label", () => {
    expect(classifyPublicHttpsDestination("http://hooks.example.com/contact"))
      .toMatchObject({ accepted: false, reason: "destination:not-https" });
    expect(classifyPublicHttpsDestination("mailto:ada@example.com"))
      .toMatchObject({ accepted: false, reason: "destination:not-https" });
    expect(classifyPublicHttpsDestination("https://user:pass@hooks.example.com/x"))
      .toMatchObject({ accepted: false, reason: "destination:credentials" });
    expect(classifyPublicHttpsDestination("https://hooks.example.com:8443/x"))
      .toMatchObject({ accepted: false, reason: "destination:unsafe-syntax" });
    expect(classifyPublicHttpsDestination("https://intranet/x"))
      .toMatchObject({ accepted: false, reason: "destination:public-suffix-missing" });
  });

  it("refuses loopback, private, link-local, CGNAT, reserved and IPv6 literals", () => {
    const refused = [
      "https://127.0.0.1/x",
      "https://10.0.0.1/x",
      "https://172.16.4.2/x",
      "https://192.168.1.10/x",
      "https://169.254.169.254/latest/meta-data",
      "https://100.64.0.1/x",
      "https://198.18.0.1/x",
      "https://223.255.255.1/x",
      "https://0.0.0.0/x",
      "https://localhost/x",
      "https://api.localhost/x",
      "https://printer.local/x",
      "https://service.internal/x",
      "https://[::1]/x",
      "https://8.8.8.8/x",
    ];
    for (const href of refused) {
      const verdict = classifyPublicHttpsDestination(href);
      expect(verdict.accepted, href).toBe(false);
      if (verdict.accepted) return;
      expect(["destination:private-address", "destination:ip-literal"], href).toContain(verdict.reason);
    }
  });

  it("matches an allowlist by exact host or subdomain, never by suffix trickery", () => {
    const allowlist = ["hooks.example.com"];
    expect(isUnoAllowlistedHost("hooks.example.com", allowlist)).toBe(true);
    expect(isUnoAllowlistedHost("eu.hooks.example.com", allowlist)).toBe(true);
    expect(isUnoAllowlistedHost("evil-hooks.example.com", allowlist)).toBe(false);
    expect(isUnoAllowlistedHost("hooks.example.com.evil.test", allowlist)).toBe(false);
    expect(isUnoAllowlistedHost("hooks.example.com", [])).toBe(false);
  });
});


describe("delivery is off by default, and every transport outcome is closed", () => {
  it("opens no connector at all when nothing is configured", async () => {
    const transport = vi.fn() as unknown as UnoContactTransport;
    const outcome = await deliverUnoContactWebhook(SUBMISSION, transport);
    expect(outcome).toEqual({ status: "not-configured" });
    expect(transport).not.toHaveBeenCalled();
    expect(resolveUnoContactWebhookConfig()).toEqual({ status: "not-configured" });
  });

  it("refuses a configuration the policy rejects, without calling the connector", async () => {
    const transport = vi.fn() as unknown as UnoContactTransport;
    // A loopback destination is refused while the documented test seam is off, which is the only way it can be reached.
    configure("https://127.0.0.1/collect", "127.0.0.1");
    expect(await deliverUnoContactWebhook(SUBMISSION, transport))
      .toMatchObject({ status: "configuration-invalid" });
    configure("http://127.0.0.1:9000/collect", "127.0.0.1");
    expect(await deliverUnoContactWebhook(SUBMISSION, transport))
      .toEqual({ status: "configuration-invalid", reason: "destination:not-https" });
    configure("https://hooks.example.com/collect", "other.example.com");
    expect(await deliverUnoContactWebhook(SUBMISSION, transport))
      .toEqual({ status: "configuration-invalid", reason: "destination:not-allowlisted" });
    configure("https://hooks.example.com/collect", "");
    expect(await deliverUnoContactWebhook(SUBMISSION, transport))
      .toEqual({ status: "configuration-invalid", reason: "contact:allowlist-missing" });
    expect(transport).not.toHaveBeenCalled();
  });

  it("accepts only a 2xx, and never follows a redirect", async () => {
    configure("https://hooks.example.com/collect", "hooks.example.com", "s3cret");

    const accepted = vi.fn(async () => ({ kind: "response" as const, complete: true, status: 202, bodyBytes: 0 }));
    expect(await deliverUnoContactWebhook(SUBMISSION, accepted)).toEqual({ status: "accepted", httpStatus: 202 });
    const [url, init] = accepted.mock.calls[0] as unknown as [string, Record<string, unknown>];
    expect(url).toBe("https://hooks.example.com/collect");
    expect(init["method"]).toBe("POST");
    expect(init["allowLoopback"]).toBe(false);
    expect(init["totalTimeoutMs"]).toBe(UNO_CONTACT_WEBHOOK_LIMITS.timeoutMs);
    expect((init["headers"] as Record<string, string>)["authorization"]).toBe("Bearer s3cret");
    // `R1`: the body is the contract itself — provenance, enquiry fields and attempt id in their own places.
    expect(JSON.parse(String(init["body"]))).toEqual(SUBMISSION);

    const redirect = vi.fn(async () => ({ kind: "response" as const, complete: true, status: 302, bodyBytes: 0 }));
    expect(await deliverUnoContactWebhook(SUBMISSION, redirect))
      .toEqual({ status: "redirect-refused", httpStatus: 302 });

    const rejected = vi.fn(async () => ({ kind: "response" as const, complete: true, status: 422, bodyBytes: 2 }));
    expect(await deliverUnoContactWebhook(SUBMISSION, rejected))
      .toEqual({ status: "provider-rejected", httpStatus: 422 });
  });

  it("distinguishes a refusal, a timeout, a failure and an oversized answer", async () => {
    configure("https://hooks.example.com/collect", "hooks.example.com");

    const refused = vi.fn(async () => ({ kind: "refused" as const, reason: "destination:private-address" }));
    expect(await deliverUnoContactWebhook(SUBMISSION, refused))
      .toEqual({ status: "refused-destination", reason: "destination:private-address" });

    const timeout = vi.fn(async () => ({ kind: "timeout" as const }));
    expect(await deliverUnoContactWebhook(SUBMISSION, timeout)).toEqual({ status: "timeout" });

    const failure = vi.fn(async () => ({ kind: "error" as const }));
    expect(await deliverUnoContactWebhook(SUBMISSION, failure)).toEqual({ status: "network-error" });

    const oversized = vi.fn(async () => ({ kind: "response" as const, complete: true, status: 200, bodyBytes: 4096 }));
    expect(await deliverUnoContactWebhook(SUBMISSION, oversized))
      .toEqual({ status: "response-too-large", httpStatus: 200 });
  });

  it("never puts the submission or the credential in an error path", async () => {
    configure("https://hooks.example.com/collect", "hooks.example.com", "s3cret");
    const failure = vi.fn(async () => ({ kind: "error" as const }));
    const outcome = await deliverUnoContactWebhook(SUBMISSION, failure);
    const serialized = JSON.stringify(outcome);
    expect(serialized).not.toContain("ada@example.com");
    expect(serialized).not.toContain("Hello.");
    expect(serialized).not.toContain("s3cret");
  });
});

describe("analytics are opt-in, and off unless an operator authors them", () => {
  it("is off when absent, off when disabled, and only ever permission when enabled", () => {
    expect(validateUnoAnalyticsDeclaration(undefined)).toEqual({ enabled: false, reason: "analytics:not-declared" });
    expect(validateUnoAnalyticsDeclaration({ enabled: false })).toEqual({ enabled: false, reason: "analytics:disabled" });
    // Enabling is permission, never capability: the declaration carries no destination of its own.
    expect(validateUnoAnalyticsDeclaration({ enabled: true })).toEqual({ enabled: true });
    expect(validateUnoAnalyticsDeclaration({ enabled: true, endpoint: "https://collect.example.com/e" }))
      .toEqual({ enabled: false, reason: "analytics:unknown-key" });
    expect(validateUnoAnalyticsDeclaration({ enabled: "yes" }))
      .toEqual({ enabled: false, reason: "analytics:enabled-not-boolean" });
    expect(validateUnoAnalyticsDeclaration([])).toEqual({ enabled: false, reason: "analytics:not-object" });
  });

  it("admits exactly one event name and one bounded Path, and nothing identifying", () => {
    expect(UNO_ANALYTICS_EVENTS).toEqual(["page-view"]);
    expect(validateUnoAnalyticsEvent({ event: "page-view", path: "/en-001/about" }))
      .toEqual({ event: "page-view", path: "/en-001/about" });
    expect(validateUnoAnalyticsEvent({ event: "page-view", path: "/en-001", id: "abc" }))
      .toEqual({ refused: "analytics:unknown-key" });
    expect(validateUnoAnalyticsEvent({ event: "click", path: "/en-001" }))
      .toEqual({ refused: "analytics:event-invalid" });
    expect(validateUnoAnalyticsEvent({ event: "page-view", path: "https://elsewhere.test" }))
      .toEqual({ refused: "analytics:path-invalid" });
    expect(validateUnoAnalyticsEvent(null)).toEqual({ refused: "analytics:not-object" });
  });

  // `A1.1`: the verification seam that lets a local receiver be measured is refused on a hosted platform, exactly as the contact seam is. A
  // deployment must not be able to point measurement at a process on its own machine, and an operator who sets both is told so.
  it("refuses the verification-only loopback destination on a hosted platform", () => {
    process.env.UNO_ANALYTICS_FORWARD_URL = "http://127.0.0.1:4319/collect";
    process.env.UNO_ANALYTICS_FORWARD_HOSTS = "127.0.0.1";
    process.env.UNO_ANALYTICS_TEST_LOOPBACK = "1";
    try {
      // The seam works where it is meant to: a local verification run is not a hosted deployment.
      delete process.env.VERCEL;
      delete process.env.UNO_HOSTED;
      expect(resolveUnoAnalyticsForward().status).toBe("enabled");

      for (const marker of ["VERCEL", "UNO_HOSTED"]) {
        process.env[marker] = "1";
        const hosted = resolveUnoAnalyticsForward();
        expect(hosted).toEqual({ status: "configuration-invalid", reason: "analytics:loopback-refused-hosted" });
        delete process.env[marker];
      }

      // And a plain-`http` destination without the seam is refused for its shape, hosted or not.
      delete process.env.UNO_ANALYTICS_TEST_LOOPBACK;
      expect(resolveUnoAnalyticsForward().status).toBe("configuration-invalid");
    } finally {
      delete process.env.UNO_ANALYTICS_FORWARD_URL;
      delete process.env.UNO_ANALYTICS_FORWARD_HOSTS;
      delete process.env.UNO_ANALYTICS_TEST_LOOPBACK;
      delete process.env.VERCEL;
      delete process.env.UNO_HOSTED;
    }
  });
});

/**
 * `F6.10`: the receiver contract, as a receiver sees it.
 *
 * WHAT THIS PROVES. The pinned Foundation inquiry adapter posted the visitor's fields and little else; Uno's versioned contract posts the fields
 * **plus** the qualified provenance the publication authority proved, and never the visitor's address as an authority of its own. This suite reads
 * the body an operator's receiver actually gets, asserts every key of it, and asserts the shapes that must *not* appear — the legacy top-level
 * `name`/`email`/`message`, a recipient the visitor chose, a path a client claimed. It also proves the one-attempt rule: whatever the receiver
 * answers, the connector is called exactly once.
 */
describe("the enquiry webhook's wire contract", () => {
  /** A connector that records every call it is given, and answers with whatever the test asks for. */
  function recorder(answer: unknown = { kind: "response" as const, complete: true, status: 202, bodyBytes: 0 }) {
    const calls: {
      url: string;
      init: { method: string; headers: Record<string, string>; body: string; allowLoopback: boolean; totalTimeoutMs: number };
    }[] = [];
    const transport: UnoContactTransport = async (url, init) => {
      calls.push({ url, init: { ...init, headers: { ...init.headers } } });
      return answer as never;
    };
    return { calls, transport };
  }

  it("posts one versioned document carrying the enquiry and the provenance the plan proved", async () => {
    configure("https://inbound.example/hook", "inbound.example", "s3cret");
    const { calls, transport } = recorder();
    const outcome = await deliverUnoContactWebhook(SUBMISSION, transport);
    expect(outcome).toEqual({ status: "accepted", httpStatus: 202 });
    expect(calls).toHaveLength(1);

    const [call] = calls;
    expect(call?.url).toBe("https://inbound.example/hook");
    expect(call?.init.method).toBe("POST");
    expect(call?.init.headers["content-type"]).toBe("application/json");
    expect(call?.init.headers["authorization"]).toBe("Bearer s3cret");
    // Production never asks the connector to allow a loopback destination.
    expect(call?.init.allowLoopback).toBe(false);

    const body = JSON.parse(call?.init.body ?? "{}") as Record<string, unknown>;
    // Exactly these keys: a receiver can narrow on the ones it knows and ignore the rest, and nothing arrives that was not declared.
    expect(Object.keys(body).sort()).toEqual(["attempt", "enquiry", "envelope", "fields", "page", "source", "version"]);
    expect(body["source"]).toBe("uno-contact");
    expect(body["version"]).toBe(1);
    expect(body["page"]).toEqual({
      entityId: "foundation",
      facetId: "public",
      siteId: "main",
      pageId: "about",
      locale: "en-001",
      path: "/en-001/about",
      canonicalUrl: "https://uno.example/en-001/about",
      formRef: "about-form",
      publication: "published",
    });
    expect(body["fields"]).toEqual(["name", "email", "subject", "message"]);
    expect(body["enquiry"]).toEqual({ name: "Ada", email: "ada@example.com", subject: "Question", message: "Hello." });
    // The envelope is the operator's own private policy, prepared for the receiver; the visitor never chose these.
    expect(body["envelope"]).toEqual({
      to: ["inbox@uno.example"],
      from: "website@uno.example",
      subject: "Question",
      text: "Hello.",
    });
  });

  it("carries no legacy submission shape, and no address outside the validated fields", async () => {
    configure("https://inbound.example/hook", "inbound.example");
    const { calls, transport } = recorder();
    await deliverUnoContactWebhook(SUBMISSION, transport);
    const body = JSON.parse(calls[0]?.init.body ?? "{}") as Record<string, unknown>;
    // The pinned donor shape — the visitor's fields at the top level, with no version and no provenance — is not what a receiver gets.
    for (const legacy of ["name", "email", "subject", "message", "path", "site", "to", "from", "replyTo"]) {
      expect(Object.prototype.hasOwnProperty.call(body, legacy)).toBe(false);
    }
    // A mailbox reaches the receiver inside the validated fields and the operator's envelope, and nowhere else.
    expect(JSON.stringify(body["page"])).not.toContain("@");
    expect(Object.prototype.hasOwnProperty.call(body["envelope"], "replyTo")).toBe(false);
    // No credential was configured, so none is invented.
    expect(Object.prototype.hasOwnProperty.call(calls[0]?.init.headers ?? {}, "authorization")).toBe(false);
  });

  it("sends the reply address only when the operator's policy authored one", async () => {
    configure("https://inbound.example/hook", "inbound.example");
    const withReply: UnoContactWebhookRequest = {
      ...SUBMISSION,
      envelope: { ...SUBMISSION.envelope, replyTo: "ada@example.com" },
    };
    const { calls, transport } = recorder();
    await deliverUnoContactWebhook(withReply, transport);
    const body = JSON.parse(calls[0]?.init.body ?? "{}") as { envelope: Record<string, unknown> };
    expect(body.envelope["replyTo"]).toBe("ada@example.com");
  });

  it("makes exactly one attempt whatever the receiver answers", async () => {
    for (const answer of [
      { kind: "response", status: 202, bodyBytes: 0 },
      { kind: "response", status: 500, bodyBytes: 0 },
      { kind: "response", status: 302, bodyBytes: 0 },
      { kind: "timeout" },
      { kind: "refused", reason: "destination:private-address" },
      { kind: "error" },
    ]) {
      configure("https://inbound.example/hook", "inbound.example");
      const { calls, transport } = recorder(answer);
      await deliverUnoContactWebhook(SUBMISSION, transport);
      // No queue, no retry, no second socket: one attempt per authorised submission, in every outcome.
      expect(calls).toHaveLength(1);
      for (const name of Object.values(UNO_CONTACT_WEBHOOK_ENV)) delete process.env[name];
    }
  });

  it("refuses to send a body the declared ceiling cannot hold, and opens nothing", async () => {
    configure("https://inbound.example/hook", "inbound.example");
    const huge: UnoContactWebhookRequest = {
      ...SUBMISSION,
      enquiry: { message: "x".repeat(UNO_CONTACT_WEBHOOK_LIMITS.requestBytes) },
      envelope: { ...SUBMISSION.envelope, text: "x".repeat(UNO_CONTACT_WEBHOOK_LIMITS.requestBytes) },
    };
    const { calls, transport } = recorder();
    expect(await deliverUnoContactWebhook(huge, transport)).toEqual({
      status: "configuration-invalid",
      reason: "contact:payload-too-large",
    });
    expect(calls).toHaveLength(0);
  });

  // `F6.14`/`A1.1`: the Foundation receiver's shape, chosen explicitly. The body carries the facts that shape expects at the top level; the
  // provenance the body cannot carry travels as headers, so the qualified authorization is preserved rather than dropped to satisfy an older
  // parser.
  it("speaks the Foundation receiver's shape when the operator declares it, and keeps the provenance in headers", async () => {
    configure("https://inbound.example/hook", "inbound.example", "s3cret");
    process.env[UNO_CONTACT_WEBHOOK_ENV.format] = "foundation-v1";
    const { calls, transport } = recorder();
    const at = new Date("2026-12-01T09:30:00.000Z");
    expect(await deliverUnoContactWebhook(SUBMISSION, transport, () => at)).toEqual({ status: "accepted", httpStatus: 202 });

    const [call] = calls;
    const body = JSON.parse(call?.init.body ?? "{}") as Record<string, string>;
    // The pinned Foundation `WebhookInquiryPayload`, in that contract's own order, and nothing else.
    expect(Object.keys(body)).toEqual(["id", "name", "email", "subject", "message", "locale", "submittedAt"]);
    // `id` is the attempt's own identifier — one enquiry, one id, not a second one invented for the legacy shape.
    expect(body["id"]).toBe(SUBMISSION.attempt.id);
    expect(body["name"]).toBe("Ada");
    expect(body["email"]).toBe("ada@example.com");
    expect(body["subject"]).toBe("Question");
    expect(body["message"]).toBe("Hello.");
    expect(body["locale"]).toBe("en-001");
    // The instant is the server's, taken from the injected clock: no client timestamp is accepted anywhere.
    expect(body["submittedAt"]).toBe("2026-12-01T09:30:00.000Z");
    // `origin` is omitted rather than sent as an incompatible string. Foundation's qualified object requires
    // `publicationId` and `bindingId`, which a single-Entity Installation does not have; the field is optional there, so
    // omission is the compatible answer and fabrication is not an option (`R-A1`, `F-01`).
    expect(Object.prototype.hasOwnProperty.call(body, "origin")).toBe(false);
    // Provenance, attempt identity and the contract name arrive as headers, from the same proved request.
    const headers = call?.init.headers ?? {};
    expect(headers["x-uno-contract"]).toBe("foundation-v1");
    expect(headers["x-uno-attempt"]).toBe(SUBMISSION.attempt.id);
    expect(headers["x-uno-site"]).toBe("foundation/public/main");
    expect(headers["x-uno-page"]).toBe("about@en-001");
    expect(headers["x-uno-canonical"]).toBe("https://uno.example/en-001/about");
    expect(headers["authorization"]).toBe("Bearer s3cret");
    // One attempt, in this format too.
    expect(calls).toHaveLength(1);
  });

  // `R-A1`/`F-01`: `subject` is optional in the pinned Foundation payload, so a form that never asked for one must not
  // produce a `subject` key at all — an empty string would be a value nobody authored.
  it("omits the optional Foundation subject when the authored form offers none", async () => {
    configure("https://inbound.example/hook", "inbound.example");
    process.env[UNO_CONTACT_WEBHOOK_ENV.format] = "foundation-v1";
    const withoutSubject: UnoContactWebhookRequest = {
      ...SUBMISSION,
      fields: ["name", "email", "message"],
    };
    const { calls, transport } = recorder();
    expect(
      await deliverUnoContactWebhook(withoutSubject, transport, () => new Date("2026-12-01T09:30:00.000Z")),
    ).toEqual({ status: "accepted", httpStatus: 202 });
    const body = JSON.parse(calls[0]?.init.body ?? "{}") as Record<string, unknown>;
    expect(Object.keys(body)).toEqual(["id", "name", "email", "message", "locale", "submittedAt"]);
  });

  // `R-A1`/`F-01`: Foundation requires `name`, `email` and `message`. A subset missing one of them is refused before
  // anything is sent, so a receiver is never handed a document that looks Foundation-compatible but is not.
  it("refuses a field subset the pinned Foundation payload cannot satisfy", async () => {
    for (const missing of ["name", "email", "message"] as const) {
      configure("https://inbound.example/hook", "inbound.example");
      process.env[UNO_CONTACT_WEBHOOK_ENV.format] = "foundation-v1";
      const subset: UnoContactWebhookRequest = {
        ...SUBMISSION,
        fields: (["name", "email", "subject", "message"] as const).filter((field) => field !== missing),
      };
      const { calls, transport } = recorder();
      expect(
        await deliverUnoContactWebhook(subset, transport, () => new Date("2026-12-01T09:30:00.000Z")),
      ).toEqual({ status: "configuration-invalid", reason: "contact:foundation-fields-incomplete" });
      expect(calls).toHaveLength(0);
    }
  });

  // `A1.1`: a clock that cannot produce an instant refuses the exchange. The alternative — sending an empty or invented time — would make a
  // receiver's record of when an enquiry arrived a lie.
  it("refuses the exchange when the clock cannot produce an instant", async () => {
    configure("https://inbound.example/hook", "inbound.example");
    process.env[UNO_CONTACT_WEBHOOK_ENV.format] = "foundation-v1";
    const { calls, transport } = recorder();
    const outcome = await deliverUnoContactWebhook(SUBMISSION, transport, () => {
      throw new Error("no clock");
    });
    expect(outcome).toEqual({ status: "configuration-invalid", reason: "contact:clock-unavailable" });
    expect(calls).toHaveLength(0);
  });

  it("defaults to the product's own contract, and refuses a format it cannot speak", async () => {
    configure("https://inbound.example/hook", "inbound.example");
    const byDefault = recorder();
    await deliverUnoContactWebhook(SUBMISSION, byDefault.transport);
    expect(Object.keys(JSON.parse(byDefault.calls[0]?.init.body ?? "{}")).sort()).toEqual([
      "attempt",
      "enquiry",
      "envelope",
      "fields",
      "page",
      "source",
      "version",
    ]);
    expect(byDefault.calls[0]?.init.headers["x-uno-contract"]).toBeUndefined();

    // A name the adapter cannot speak refuses the configuration, and therefore sends nothing at all.
    for (const declared of ["foundation", "uno-v2", ""]) {
      configure("https://inbound.example/hook", "inbound.example");
      process.env[UNO_CONTACT_WEBHOOK_ENV.format] = declared;
      const refused = recorder();
      const outcome = await deliverUnoContactWebhook(SUBMISSION, refused.transport);
      expect(outcome.status).toBe(declared === "" ? "accepted" : "configuration-invalid");
      expect(refused.calls.length).toBe(declared === "" ? 1 : 0);
      for (const name of Object.values(UNO_CONTACT_WEBHOOK_ENV)) delete process.env[name];
    }
  });
});
