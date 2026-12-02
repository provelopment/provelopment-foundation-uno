/**
 * Foundation Uno — the analytics outcome contract (`U05`, completed by `RR3-AN1`).
 *
 * WHAT THIS PROVES. A 2xx is not an acceptance until the answer has *finished*. The forwarder used to return `forwarded` for any
 * 2xx status, so a truncated body, an oversized body or a redirect was reported as delivered when the endpoint may have recorded
 * nothing. Each of those is now `uncertain`, a non-2xx is a refusal the collector itself made, and a timeout or transport error is
 * a failure. Nothing is retried: an uncertain event is dropped rather than sent twice.
 *
 * HOW IT IS PROVED. One injected connector per case, against a synthetic allowlisted destination and a fixed `.invalid` host. No
 * socket is opened, no name is resolved and no real collector exists.
 */
import { afterEach, describe, expect, it } from "vitest";

import {
  forwardUnoAnalyticsEvent,
  type UnoAnalyticsTransport,
} from "../../src/adapters/analytics/uno-analytics-forward";
import { UNO_PINNED_HTTPS_LIMITS } from "../../src/adapters/net/uno-pinned-https-transport";

const DESTINATION = "https://collect.example.invalid/ingest";
const HOST = "collect.example.invalid";

/** The environment this file found, restored verbatim after every case. */
const NAMES = [
  "UNO_ANALYTICS_FORWARD_URL",
  "UNO_ANALYTICS_FORWARD_HOSTS",
  "UNO_ANALYTICS_TEST_LOOPBACK",
  "VERCEL",
  "UNO_HOSTED",
] as const;
const SAVED = new Map<string, string | undefined>(NAMES.map((name) => [name, process.env[name]]));

/** Configure the forwarder for one case, as an operator would. */
function enable(): void {
  process.env.UNO_ANALYTICS_FORWARD_URL = DESTINATION;
  process.env.UNO_ANALYTICS_FORWARD_HOSTS = HOST;
  for (const name of ["UNO_ANALYTICS_TEST_LOOPBACK", "VERCEL", "UNO_HOSTED"] as const) delete process.env[name];
}

afterEach(() => {
  for (const name of NAMES) {
    const value = SAVED.get(name);
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

/** One injected connector that answers with a fixed pinned outcome, and records how often it was called. */
function transportAnswering(outcome: Awaited<ReturnType<UnoAnalyticsTransport>>): {
  readonly transport: UnoAnalyticsTransport;
  readonly calls: () => number;
} {
  let calls = 0;
  return {
    transport: async () => {
      calls += 1;
      return outcome;
    },
    calls: () => calls,
  };
}

const EVENT = JSON.stringify({ event: "page-view", path: "/en-001" });

describe("the analytics outcome contract", () => {
  it("reports a complete 2xx as forwarded, and sends exactly once", async () => {
    enable();
    const { transport, calls } = transportAnswering({ kind: "response", status: 204, bodyBytes: 0, complete: true });
    expect(await forwardUnoAnalyticsEvent(EVENT, transport)).toEqual({ status: "forwarded" });
    expect(calls()).toBe(1);
  });

  it("reports a truncated 2xx as uncertain rather than forwarded, and never retries", async () => {
    enable();
    const { transport, calls } = transportAnswering({ kind: "response", status: 200, bodyBytes: 40, complete: false });
    expect(await forwardUnoAnalyticsEvent(EVENT, transport)).toEqual({
      status: "uncertain",
      reason: "analytics:incomplete-response",
    });
    expect(calls()).toBe(1);
  });

  it("reports a 2xx past the response ceiling as uncertain", async () => {
    enable();
    const { transport } = transportAnswering({
      kind: "response",
      status: 200,
      bodyBytes: UNO_PINNED_HTTPS_LIMITS.responseBytes + 1,
      complete: false,
    });
    expect(await forwardUnoAnalyticsEvent(EVENT, transport)).toEqual({
      status: "uncertain",
      reason: "analytics:response-too-large",
    });
  });

  it("reports a redirect as uncertain, because the collector's intent is unknown", async () => {
    enable();
    const { transport } = transportAnswering({ kind: "response", status: 302, bodyBytes: 0, complete: true });
    expect(await forwardUnoAnalyticsEvent(EVENT, transport)).toEqual({
      status: "uncertain",
      reason: "analytics:redirect-unexpected",
    });
  });

  it("keeps a non-2xx answer a refusal the collector made", async () => {
    enable();
    const { transport } = transportAnswering({ kind: "response", status: 429, bodyBytes: 0, complete: true });
    expect(await forwardUnoAnalyticsEvent(EVENT, transport)).toEqual({
      status: "refused",
      reason: "analytics:collector-rejected",
    });
  });


  it("keeps a pre-connection refusal and a transport failure distinct from an uncertain answer", async () => {
    enable();
    const refused = transportAnswering({ kind: "refused", reason: "destination:not-allowlisted" });
    expect(await forwardUnoAnalyticsEvent(EVENT, refused.transport)).toEqual({
      status: "refused",
      reason: "destination:not-allowlisted",
    });
    const timedOut = transportAnswering({ kind: "timeout" });
    expect(await forwardUnoAnalyticsEvent(EVENT, timedOut.transport)).toEqual({
      status: "failed",
      reason: "analytics:timeout",
    });
    const errored = transportAnswering({ kind: "error" });
    expect(await forwardUnoAnalyticsEvent(EVENT, errored.transport)).toEqual({
      status: "failed",
      reason: "analytics:network-error",
    });
  });

  it("stays off, and opens no connection, when the operator configured no destination", async () => {
    delete process.env.UNO_ANALYTICS_FORWARD_URL;
    const { transport, calls } = transportAnswering({ kind: "response", status: 204, bodyBytes: 0, complete: true });
    expect(await forwardUnoAnalyticsEvent(EVENT, transport)).toEqual({ status: "not-enabled" });
    expect(calls()).toBe(0);
  });

  it("fails closed on an unusable configuration before any exchange", async () => {
    process.env.UNO_ANALYTICS_FORWARD_URL = DESTINATION;
    delete process.env.UNO_ANALYTICS_FORWARD_HOSTS;
    for (const name of ["UNO_ANALYTICS_TEST_LOOPBACK", "VERCEL", "UNO_HOSTED"] as const) delete process.env[name];
    const { transport, calls } = transportAnswering({ kind: "response", status: 204, bodyBytes: 0, complete: true });
    const outcome = await forwardUnoAnalyticsEvent(EVENT, transport);
    expect(outcome.status).toBe("failed");
    expect(calls()).toBe(0);
  });
});
