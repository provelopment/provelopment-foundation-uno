/**
 * Foundation Uno — the optional server-only contact webhook (`U05`).
 *
 * WHAT THIS IS. One adapter that reads a **server-only** configuration from the environment, validates it against the
 * public-destination policy and a declared host allowlist, and — only then — forwards one already-validated submission through
 * the pinned connector, which resolves the host, refuses any private answer and dials only the address it checked. Delivery is OFF
 * by default: with no configuration the adapter answers `not-configured` and no socket is opened, so the shipped product has no
 * transport at all.
 *
 * WHAT IT REFUSES. A non-`https` URL, a URL carrying credentials, a port, an IP literal, any private, loopback, link-local,
 * reserved or mapped address — lexically and again after resolution — a host outside the declared allowlist, a resolver that
 * answers with a private address, and any redirect the peer returns. A `3xx` is a status this adapter refuses; it is never followed.
 *
 * WHAT IT NEVER DOES. It never logs, stores, retries, queues or echoes the submission — not the body, not a field, not the caller's
 * address. It distinguishes an **accepted submission** from a **confirmed delivery** by returning one closed status, and `accepted`
 * is only ever produced by a 2xx response from the configured endpoint.
 *
 * TEST SEAM. `UNO_CONTACT_WEBHOOK_TEST_LOOPBACK` and `UNO_CONTACT_WEBHOOK_TIMEOUT_MS` exist so the enabled path can be proven end to
 * end against a deterministic local receiver through the real production build. They are read here and nowhere else, they are
 * never committed, the readiness gate refuses them, and with the seam off a loopback or plaintext destination is refused like any
 * other.
 *
 * IMPORT-CONTROL. This module is imported only by the contact route handler, which is server-only. It imports no React and no client
 * component, and it reads `process.env` inside the call rather than at module scope, so no value is baked into a build.
 */
import {
  classifyPublicHttpsDestination,
  isUnoAllowlistedHost,
} from "../../core/efs/uno-public-destination";
import {
  UNO_PINNED_HTTPS_LIMITS,
  createUnoPinnedTransport,
  type UnoHostResolver,
  type UnoPinnedOutcome,
  type UnoRequestFunction,
} from "../net/uno-pinned-https-transport";

/** The exact environment names this adapter reads. Nothing else is consulted. */
export const UNO_CONTACT_WEBHOOK_ENV = Object.freeze({
  url: "UNO_CONTACT_WEBHOOK_URL",
  hosts: "UNO_CONTACT_WEBHOOK_HOSTS",
  token: "UNO_CONTACT_WEBHOOK_TOKEN",
  format: "UNO_CONTACT_WEBHOOK_FORMAT",
  testLoopback: "UNO_CONTACT_WEBHOOK_TEST_LOOPBACK",
  timeoutMs: "UNO_CONTACT_WEBHOOK_TIMEOUT_MS",
} as const);

/**
 * The two wire formats this adapter can speak (`F6.14`).
 *
 * `uno-v1` is the default and the product's own contract: the versioned document whose keys are the enquiry, the provenance, the attempt and the
 * operator's envelope. `foundation-v1` is the **Foundation receiver's** shape — the approved fields at the top level, in the approved order — for
 * an operator whose receiver predates this contract. It is never inferred: an operator names it in the environment, an unknown name refuses the
 * configuration, and the qualified authorization, the transport rules, the attempt identity and the one-exchange rule are identical in both.
 */
export const UNO_CONTACT_WIRE_FORMATS = Object.freeze(["uno-v1", "foundation-v1"] as const);

/** One of the two closed wire formats. */
export type UnoContactWireFormat = (typeof UNO_CONTACT_WIRE_FORMATS)[number];

/** The default when the operator names none: the product's own versioned contract. */
export const UNO_CONTACT_DEFAULT_WIRE_FORMAT: UnoContactWireFormat = "uno-v1";

/** The declared transport bounds. */
export const UNO_CONTACT_WEBHOOK_LIMITS = Object.freeze({
  timeoutMs: UNO_PINNED_HTTPS_LIMITS.totalTimeoutMs,
  responseBytes: UNO_PINNED_HTTPS_LIMITS.responseBytes,
  requestBytes: 8 * 1024,
});

/** Why delivery did not happen, or that it did. Every literal is closed. */
export type UnoContactDeliveryStatus =
  | "not-configured"
  | "configuration-invalid"
  | "accepted"
  | "provider-rejected"
  | "redirect-refused"
  | "response-too-large"
  | "incomplete-response"
  | "refused-destination"
  | "timeout"
  | "network-error";

/** The delivery outcome: one status, plus the peer's HTTP status when there was one. */
export interface UnoContactDeliveryOutcome {
  readonly status: UnoContactDeliveryStatus;
  readonly httpStatus?: number;
  /** A bounded, non-sensitive explanation for operators. Never contains a field value. */
  readonly reason?: string;
}

/** The resolved server-only configuration. */
export interface UnoContactWebhookConfig {
  /** The exact URL the connector will dial, already classified and allowlisted. */
  readonly url: string;
  readonly host: string;
  readonly token: string | null;
  /** The wire format the operator declared, or the product's own when they declared none. */
  readonly format: UnoContactWireFormat;
  /** True only under the documented test seam; production never resolves this to true. */
  readonly testLoopback: boolean;
  /** The whole-exchange bound, `UNO_CONTACT_WEBHOOK_LIMITS.timeoutMs` unless the test seam shortens it. */
  readonly totalTimeoutMs: number;
}

/** A bounded environment accessor, so a hostile `process.env` cannot throw across the boundary. */
function readEnv(name: string): string | null {
  try {
    const value = process.env[name];
    return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
  } catch {
    return null;
  }
}

/** Parse the test-seam timeout, bounded to a value that keeps a gate fast without allowing an unbounded exchange. */
function testTimeout(): number {
  const raw = readEnv(UNO_CONTACT_WEBHOOK_ENV.timeoutMs);
  if (raw === null) return UNO_CONTACT_WEBHOOK_LIMITS.timeoutMs;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isInteger(parsed) || parsed < 100 || parsed > UNO_CONTACT_WEBHOOK_LIMITS.timeoutMs) {
    return UNO_CONTACT_WEBHOOK_LIMITS.timeoutMs;
  }
  return parsed;
}

/**
 * Resolve the webhook configuration.
 *
 * `{ status: "not-configured" }` is the normal shipped state. `{ status: "configuration-invalid" }` means an operator set
 * something the policy refuses: delivery stays off — never "try anyway" — and the reason names the refusal class, not the value.
 */
/** Read the declared wire format, or refuse a name this adapter cannot speak. */
function readWireFormat(): { readonly ok: true; readonly format: UnoContactWireFormat } | { readonly ok: false } {
  const raw = readEnv(UNO_CONTACT_WEBHOOK_ENV.format);
  if (raw === null) return { ok: true, format: UNO_CONTACT_DEFAULT_WIRE_FORMAT };
  const lowered = raw.toLowerCase();
  const match = UNO_CONTACT_WIRE_FORMATS.find((format) => format === lowered);
  return match === undefined ? { ok: false } : { ok: true, format: match };
}

export function resolveUnoContactWebhookConfig(): {
  readonly status: "not-configured" | "configuration-invalid" | "configured";
  readonly config?: UnoContactWebhookConfig;
  readonly reason?: string;
} {
  const url = readEnv(UNO_CONTACT_WEBHOOK_ENV.url);
  if (url === null) return { status: "not-configured" };
  // `F6.14`: the wire format is an explicit operator choice, and a name this adapter cannot speak refuses the whole configuration rather than
  // falling back to the default — a receiver would otherwise be sent a shape it never asked for.
  const format = readWireFormat();
  if (!format.ok) return { status: "configuration-invalid", reason: "contact:format-invalid" };

  const allowlistText = readEnv(UNO_CONTACT_WEBHOOK_ENV.hosts);
  if (allowlistText === null) return { status: "configuration-invalid", reason: "contact:allowlist-missing" };
  const allowlist = allowlistText.split(",").map((entry) => entry.trim()).filter((entry) => entry.length > 0);
  if (allowlist.length === 0) return { status: "configuration-invalid", reason: "contact:allowlist-missing" };

  // `R1`: the loopback seam exists for verification and is refused wherever a hosted platform marker is present, so a
  // deployment can never be pointed at a process on its own machine — and a local gate still can.
  const hosted = readEnv("VERCEL") === "1" || readEnv("UNO_HOSTED") === "1";
  const testLoopback = readEnv(UNO_CONTACT_WEBHOOK_ENV.testLoopback) === "1" && !hosted;
  const destination = classifyPublicHttpsDestination(url);
  if (!destination.accepted) {
    // The seam admits exactly one extra shape — a loopback literal — and nothing else about the policy changes.
    const seam = testLoopback ? /^http:\/\/127\.0\.0\.1:(\d{1,5})\/[A-Za-z0-9./_-]*$/u.exec(url) : null;
    if (seam === null) return { status: "configuration-invalid", reason: destination.reason };
    const host = "127.0.0.1";
    if (!isUnoAllowlistedHost(host, allowlist)) {
      return { status: "configuration-invalid", reason: "destination:not-allowlisted" };
    }
    const token = readEnv(UNO_CONTACT_WEBHOOK_ENV.token);
    return {
      status: "configured",
      config: Object.freeze({ url, host, token, format: format.format, testLoopback: true, totalTimeoutMs: testTimeout() }),
    };
  }
  if (!isUnoAllowlistedHost(destination.host, allowlist)) {
    return { status: "configuration-invalid", reason: "destination:not-allowlisted" };
  }

  const token = readEnv(UNO_CONTACT_WEBHOOK_ENV.token);
  return {
    status: "configured",
    config: Object.freeze({
      url: destination.href,
      host: destination.host,
      token,
      format: format.format,
      testLoopback: false,
      totalTimeoutMs: UNO_CONTACT_WEBHOOK_LIMITS.timeoutMs,
    }),
  };
}

/**
 * The Foundation inquiry webhook contract, version 1 (`R1`).
 *
 * WHAT THIS IS. The exact document an operator's receiver is sent. Every field means what it says: the enquiry fields are the
 * validated fields the visitor authored, the page fields are the provenance the publication authority proved, and the attempt is
 * its own opaque identifier. An earlier version of this adapter put the attempt identifier in `page` and the subject and text into
 * `submission.name` and `submission.message`; that is gone, because a receiver could not tell a Page path from a request key.
 *
 * WHY A VERSION. A receiver that has to change its parser needs to know which shape it is reading, and an adapter that changes the
 * shape without saying so is a silent break. `version` is a literal, so a reader can narrow on it.
 */
export interface UnoContactWebhookRequest {
  readonly source: "uno-contact";
  readonly version: 1;
  /** The opaque identifier of this one attempt. Not a Page, not a subject, not a delivery guarantee. */
  readonly attempt: { readonly id: string };
  /**
   * The complete qualified provenance: which Entity, Facet, Site, Page and representation the enquiry was authorised for, the
   * Page's own served path, its canonical address, the form it came from and the publication state. Nothing here is invented by
   * an adapter; every value is what the publication authority proved.
   */
  readonly page: {
    readonly entityId: string;
    readonly facetId: string;
    readonly siteId: string;
    readonly pageId: string;
    readonly locale: string;
    readonly path: string;
    readonly canonicalUrl: string;
    readonly formRef: string;
    readonly publication: "published";
  };
  /**
   * The validated visitor fields, exactly as the contract accepted them. A field the Page's form did not offer is absent: the
   * receiver is never sent an empty string standing in for something nobody was asked.
   */
  readonly enquiry: {
    readonly name?: string;
    readonly email?: string;
    readonly subject?: string;
    readonly message?: string;
  };
  /** The declared fields, in the approved order, so an absent field is distinguishable from one nobody filled in. */
  readonly fields: readonly string[];
  /** The envelope the operator's own private policy authorised. Presented for the receiver's use; not re-sent by this adapter. */
  readonly envelope: {
    readonly to: readonly string[];
    readonly from: string;
    readonly replyTo?: string;
    readonly subject: string;
    readonly text: string;
  };
}

/** The closed destination of the contract: one endpoint, one version, no negotiation. */
export const UNO_CONTACT_WEBHOOK_CONTRACT = Object.freeze({ source: "uno-contact", version: 1 } as const);

/** The injected connector: the pinned sender, or a recorder in a test. */
export type UnoContactTransport = (
  url: string,
  init: {
    readonly method: "POST";
    readonly headers: Readonly<Record<string, string>>;
    readonly body: string;
    readonly allowLoopback: boolean;
    readonly totalTimeoutMs: number;
  },
) => Promise<UnoPinnedOutcome>;


/**
 * The body one receiver is sent, in the format the operator declared (`F6.14`, completed by `A1.1`).
 *
 * `uno-v1` is the contract object itself, byte for byte. `foundation-v1` is the Foundation receiver's shape, whose body carries the facts that
 * shape expects at the top level:
 *
 *  - `id` — this attempt's opaque identifier. It is the **same** value as `attempt.id` and not a second identifier: a receiver that files by `id`
 *    and an operator that reconciles by `attempt.id` are looking at one enquiry, and inventing a second id would make a duplicate harder to
 *    recognise rather than easier.
 *  - `locale` — the representation the Page was served in, as the publication authority proved it. Not a request header, not a visitor choice.
 *  - `submittedAt` — the UTC instant of this one authorized exchange, taken from the server clock. It is deliberately **not** a visitor-supplied
 *    time: the product has no trustworthy client timestamp and will not accept one. It is computed per attempt and never stored.
 *  - `origin` — the scheme-and-host origin of the Page's canonical address: the site the enquiry was authorised for, never a forwarded header.
 *
 * The enquiry fields follow, in the approved order, and nothing else is added: no key the receiver does not know, no wrapper, no credential.
 */
function wireBody(request: UnoContactWebhookRequest, format: UnoContactWireFormat, submittedAt: string): string {
  if (format === "uno-v1") return JSON.stringify(request);
  const enquiry: Record<string, string> = {};
  for (const field of request.fields) {
    const value = request.enquiry[field as keyof UnoContactWebhookRequest["enquiry"]];
    if (typeof value === "string") enquiry[field] = value;
  }
  return JSON.stringify({
    id: request.attempt.id,
    locale: request.page.locale,
    submittedAt,
    origin: canonicalOrigin(request.page.canonicalUrl),
    ...enquiry,
  });
}

/**
 * The origin of one canonical address, or the address itself when it does not parse.
 *
 * A canonical URL is proved by the publication authority, so it is already an absolute `https` address; this only removes the path so a receiver
 * filing by origin groups one Site's enquiries together. It never consults a request header, so a forwarded `Origin` cannot choose it.
 */
function canonicalOrigin(canonicalUrl: string): string {
  try {
    return new URL(canonicalUrl).origin;
  } catch {
    return canonicalUrl;
  }
}

/**
 * The provenance a Foundation-shaped body cannot carry, sent as headers.
 *
 * A receiver of that format gets the fields it expects, and still learns which Entity, Facet and Site authorized the enquiry, which Page and
 * representation it came from, the canonical address it was served at and the opaque attempt it belongs to. Every value is what the publication
 * authority proved; nothing here is invented by the adapter.
 */
function provenanceHeaders(request: UnoContactWebhookRequest): Record<string, string> {
  return {
    "x-uno-contract": "foundation-v1",
    "x-uno-attempt": request.attempt.id,
    "x-uno-site": `${request.page.entityId}/${request.page.facetId}/${request.page.siteId}`,
    "x-uno-page": `${request.page.pageId}@${request.page.locale}`,
    "x-uno-canonical": request.page.canonicalUrl,
  };
}

/**
 * Forward one validated submission to the configured endpoint.
 *
 * Order of proof: configuration resolved and valid (otherwise no connector exists), body serialized and bounded, then one send.
 * The connector resolves the host, refuses a private answer, pins the validated address and refuses a redirect. A 2xx is
 * `accepted`; a `3xx` is `redirect-refused`; any other status is `provider-rejected`; an oversized body is `response-too-large`; a
 * refused destination is `refused-destination`; an expired exchange is `timeout`; anything else is `network-error`. Nothing about
 * the submission is logged or returned, and the peer's body is never echoed.
 */
export async function deliverUnoContactWebhook(
  request: UnoContactWebhookRequest,
  transport: UnoContactTransport,
  /** The clock behind `foundation-v1`'s `submittedAt`. Injected so the exchange is deterministic under test; never a client value. */
  now: () => Date = () => new Date(),
): Promise<UnoContactDeliveryOutcome> {
  const resolved = resolveUnoContactWebhookConfig();
  if (resolved.status === "not-configured") return { status: "not-configured" };
  if (resolved.status !== "configured" || resolved.config === undefined) {
    return { status: "configuration-invalid", reason: resolved.reason ?? "contact:configuration-invalid" };
  }

  // One document, one shape, in the format the operator declared, bounded before it is serialized.
  let submittedAt = "";
  if (resolved.config.format === "foundation-v1") {
    try {
      submittedAt = now().toISOString();
    } catch {
      submittedAt = "";
    }
    // A clock that cannot produce an instant refuses the exchange rather than sending an empty or fabricated time.
    if (submittedAt === "") {
      return { status: "configuration-invalid", reason: "contact:clock-unavailable" };
    }
  }
  const body = wireBody(request, resolved.config.format, submittedAt);
  if (new TextEncoder().encode(body).length > UNO_CONTACT_WEBHOOK_LIMITS.requestBytes) {
    return { status: "configuration-invalid", reason: "contact:payload-too-large" };
  }

  const headers: Record<string, string> = { "content-type": "application/json" };
  if (resolved.config.token !== null) headers["authorization"] = `Bearer ${resolved.config.token}`;
  if (resolved.config.format === "foundation-v1") Object.assign(headers, provenanceHeaders(request));

  const outcome = await transport(resolved.config.url, {
    method: "POST",
    headers,
    body,
    allowLoopback: resolved.config.testLoopback,
    totalTimeoutMs: resolved.config.totalTimeoutMs,
  });

  switch (outcome.kind) {
    case "refused":
      return { status: "refused-destination", reason: outcome.reason };
    case "timeout":
      return { status: "timeout" };
    case "error":
      return { status: "network-error" };
    default:
      break;
  }

  if (outcome.status >= 300 && outcome.status < 400) return { status: "redirect-refused", httpStatus: outcome.status };
  // `R2`: an answer we could not bound is not an answer we will act on, whatever its status.
  if (outcome.bodyBytes > UNO_CONTACT_WEBHOOK_LIMITS.responseBytes) {
    return { status: "response-too-large", httpStatus: outcome.status };
  }
  // A non-2xx status is the receiver's decision, and a truncated error body does not soften it.
  if (outcome.status < 200 || outcome.status > 299) return { status: "provider-rejected", httpStatus: outcome.status };
  // A 2xx that never finished is not an acceptance: the receiver may or may not have acted.
  if (!outcome.complete) return { status: "incomplete-response", httpStatus: outcome.status };
  return { status: "accepted", httpStatus: outcome.status };
}

/**
 * The production connector, built on the pinned sender.
 *
 * The resolver and the request function are injected so a test can prove the refusal path and the pinning without a network, and so
 * production reads neither at import time.
 */
export function createUnoContactTransport(seams: {
  readonly resolve?: UnoHostResolver;
  readonly request?: UnoRequestFunction;
} = {}): UnoContactTransport {
  const send = createUnoPinnedTransport(seams);
  return (url, init) => send(url, init);
}

/** The transport the route handler uses: the real pinned connector, with no injected seam. */
export const unoContactTransport: UnoContactTransport = createUnoContactTransport();
