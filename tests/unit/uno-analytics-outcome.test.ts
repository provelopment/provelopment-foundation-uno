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
import { EventEmitter } from "node:events";
import { afterEach, describe, expect, it } from "vitest";

import {
  createUnoAnalyticsTransport,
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

/**
 * `IC3.2`/`RR3-AN1`: the **connector's** own settlement, observed through the forwarder.
 *
 * The cases above inject a `UnoPinnedOutcome` directly, so they prove the forwarder's reading of an outcome but not the outcome
 * the connector produces. These drive the real pinned connector with a synthetic peer that sends headers and then stops, which is
 * the exchange that used to be reported as a plain transport error — discarding a known status and the bytes that had arrived.
 */
describe("an interrupted answer reaches the forwarder as an uncertain exchange", () => {
  /** A request function whose answer arrives and then breaks, after passing the connector's socket checks. */
  function interruptedAnswer(status: number, body: string) {
    return ((_options: Record<string, unknown>, callback: (response: unknown) => void) => {
      const call = new EventEmitter() as EventEmitter & { end: (payload: string) => void; destroy: () => void };
      call.end = () => {
        setImmediate(() => {
          const socket = new EventEmitter() as EventEmitter & { remoteAddress: string; destroy: () => void };
          socket.remoteAddress = "93.184.216.34";
          socket.destroy = () => undefined;
          call.emit("socket", socket);
          setImmediate(() => {
            socket.emit("connect");
            const response = new EventEmitter() as EventEmitter & { statusCode: number; destroy: () => void };
            response.statusCode = status;
            response.destroy = () => undefined;
            callback(response);
            setImmediate(() => {
              if (body.length > 0) response.emit("data", Buffer.from(body));
              // The peer stops mid-exchange: an incomplete answer, not a decision.
              response.emit("error", new Error("connection reset"));
            });
          });
        });
      };
      call.destroy = () => undefined;
      return call;
    }) as never;
  }

  it("reports a 2xx that never finished as uncertain, not as a delivery", async () => {
    enable();
    const outcome = await forwardUnoAnalyticsEvent(
      JSON.stringify({ name: "page-view", path: "/" }),
      createUnoAnalyticsTransport({
        resolve: async () => [{ address: "93.184.216.34", family: 4 }],
        request: interruptedAnswer(200, '{"accepted":tr'),
      }),
    );
    expect(outcome).toEqual({ status: "uncertain", reason: "analytics:incomplete-response" });
  });

  it("still reports a complete 2xx as forwarded", async () => {
    enable();
    const request = ((_options: Record<string, unknown>, callback: (response: unknown) => void) => {
      const call = new EventEmitter() as EventEmitter & { end: (payload: string) => void; destroy: () => void };
      call.end = () =>
        setImmediate(() => {
          const socket = new EventEmitter() as EventEmitter & { remoteAddress: string; destroy: () => void };
          socket.remoteAddress = "93.184.216.34";
          socket.destroy = () => undefined;
          call.emit("socket", socket);
          setImmediate(() => {
            socket.emit("connect");
            const response = new EventEmitter() as EventEmitter & { statusCode: number; destroy: () => void };
            response.statusCode = 204;
            response.destroy = () => undefined;
            callback(response);
            setImmediate(() => {
              response.emit("data", Buffer.from(""));
              response.emit("end");
            });
          });
        });
      call.destroy = () => undefined;
      return call;
    }) as never;
    const outcome = await forwardUnoAnalyticsEvent(
      JSON.stringify({ name: "page-view", path: "/" }),
      createUnoAnalyticsTransport({ resolve: async () => [{ address: "93.184.216.34", family: 4 }], request }),
    );
    expect(outcome).toEqual({ status: "forwarded" });
  });

  it("keeps the collector's own non-2xx decision even when the body is truncated", async () => {
    enable();
    const outcome = await forwardUnoAnalyticsEvent(
      JSON.stringify({ name: "page-view", path: "/" }),
      createUnoAnalyticsTransport({
        resolve: async () => [{ address: "93.184.216.34", family: 4 }],
        request: interruptedAnswer(403, "denied"),
      }),
    );
    expect(outcome).toEqual({ status: "refused", reason: "analytics:collector-rejected" });
  });
});
