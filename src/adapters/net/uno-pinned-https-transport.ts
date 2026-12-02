/**
 * Foundation Uno — the pinned HTTPS connector (`U05`).
 *
 * WHAT THIS IS. The one place in Uno that opens an outbound socket on the product's own initiative. It resolves the configured
 * host **before** connecting, classifies every address the resolver returned, refuses the connection if any of them is private,
 * loopback, link-local, reserved, multicast, documentation or an IPv4-mapped form of one, and then connects to **exactly the
 * address it validated** by pinning the resolver callback. The value that was checked is the value that is dialled, so a name
 * that changes its answer between the check and the connection cannot be reached.
 *
 * WHAT IT ALSO DOES. It sets the TLS server name from the configured host (so the certificate is checked against the name, not the
 * address), sends the host in `Host`, keeps no connection pool (`agent: false`), bounds the connect phase, the response headers, the
 * response body and the whole exchange, and verifies the socket's own remote address against the pinned one as a second,
 * independent check. A redirect is never followed: a `3xx` is returned as a status and the caller refuses it.
 *
 * WHAT IT CANNOT DO. It cannot see a proxy the platform injects, an intercepting resolver that answers a public address for a
 * name whose certificate does not match (the TLS check still fails), or a peer that changes its behaviour after connecting. It does
 * not implement retries, redirects, caching, connection reuse or a DNS cache.
 */
import { lookup as dnsLookup } from "node:dns/promises";
import { request as httpRequest } from "node:http";
import type { IncomingMessage } from "node:http";
import { request as httpsRequest } from "node:https";

import { classifyResolvedAddress } from "../../core/efs/uno-public-destination";

/** The declared connector bounds. Each is a limit, not a default. */
export const UNO_PINNED_HTTPS_LIMITS = Object.freeze({
  /**
   * How long the name may take to resolve.
   *
   * Resolution happens *before* a socket exists, so without its own bound a resolver that never answers would hold the attempt
   * open until the platform killed it — and the total deadline below could not help, because it would not have started yet.
   */
  resolveTimeoutMs: 2000,
  connectTimeoutMs: 4000,
  totalTimeoutMs: 8000,
  responseBytes: 2048,
  headerBytes: 8192,
});

/** One resolved address, as the platform resolver reports it. */
export interface UnoResolvedTarget {
  readonly address: string;
  readonly family: number;
}

/** The injected resolver. Production passes `dns.promises.lookup`; a test passes a fixed answer. */
export type UnoHostResolver = (host: string) => Promise<readonly UnoResolvedTarget[]>;

/** The injected request function. Production passes `node:https`; a test passes a recorder. */
export type UnoRequestFunction = typeof httpsRequest;

/** The closed outcome of one connection attempt. A refusal means no socket was opened and nothing was sent. */
export type UnoPinnedOutcome =
  | { readonly kind: "response"; readonly status: number; readonly bodyBytes: number; readonly complete: boolean }
  | { readonly kind: "refused"; readonly reason: string }
  | { readonly kind: "timeout" }
  | { readonly kind: "error" };

/** Everything one call may read from its caller, resolved there rather than here. */
export interface UnoPinnedRequestInit {
  readonly method: "POST";
  readonly headers: Readonly<Record<string, string>>;
  readonly body: string;
  /** True only when the operator enabled the documented loopback test seam; production never sets it. */
  readonly allowLoopback?: boolean;
  /** The whole-exchange bound. Omitted means the declared maximum. */
  readonly totalTimeoutMs?: number;
}

/** The default resolver: every address the platform reports, in the order it reports them. */
export const unoDefaultResolver: UnoHostResolver = async (host) => {
  const answers = await dnsLookup(host, { all: true, verbatim: true });
  return answers.map((answer) => ({ address: answer.address, family: answer.family }));
};

/** True when an address is the loopback of either family; used only by the documented test seam. */
function isLoopback(address: string): boolean {
  const text = address.trim().toLowerCase();
  return text === "127.0.0.1" || text === "::1" || text === "::ffff:127.0.0.1";
}

/** Read at most the declared number of bytes from a response, and say whether the response actually ended. */
/**
 * Read the answer body, bounded, and report both its size and whether it completed.
 *
 * `onProgress` receives the running total as it arrives, which is what lets an exchange interrupted **after** its headers still
 * report the status it received and the bytes that did arrive (`IC3.4`).
 */
function readBounded(
  response: IncomingMessage,
  onProgress: (bytes: number) => void = () => undefined,
): Promise<{ readonly bodyBytes: number; readonly complete: boolean }> {
  return new Promise((resolve) => {
    let total = 0;
    let settled = false;
    const finish = (complete: boolean) => {
      if (settled) return;
      settled = true;
      resolve({ bodyBytes: total, complete });
    };
    response.on("data", (chunk: Buffer) => {
      total += chunk.length;
      onProgress(total);
      if (total > UNO_PINNED_HTTPS_LIMITS.responseBytes) {
        response.destroy();
        finish(false);
      }
    });
    response.on("end", () => finish(true));
    // A truncated answer is not an answer: the peer stopped mid-body, and whether it acted on the request is unknown.
    response.on("aborted", () => finish(false));
    response.on("close", () => finish(false));
    response.on("error", () => finish(false));
  });
}

/**
 * Resolve one host, bounded.
 *
 * The resolver is the first thing an attempt touches and the last thing it can wait on, so it is raced against its own deadline
 * rather than trusted: a name service that never answers is indistinguishable, from here, from a destination that does not exist,
 * and both are answered as a refusal before anything is sent.
 */
async function resolveBounded(
  resolve: UnoHostResolver,
  host: string,
): Promise<readonly UnoResolvedTarget[] | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<null>((done) => {
    timer = setTimeout(() => done(null), UNO_PINNED_HTTPS_LIMITS.resolveTimeoutMs);
  });
  try {
    return await Promise.race([resolve(host), deadline]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/**
 * Create the pinned connector.
 *
 * The factory takes its resolver and its request function as parameters so a test can prove the refusal path without a network and
 * without a public name, and so production resolves both at call time rather than at import.
 */
export function createUnoPinnedTransport(options: {
  readonly resolve?: UnoHostResolver;
  readonly request?: UnoRequestFunction;
} = {}) {
  const resolve = options.resolve ?? unoDefaultResolver;

  return async function send(url: string, init: UnoPinnedRequestInit): Promise<UnoPinnedOutcome> {
    // The whole exchange is bounded from the first instruction, not from the first socket: resolution, connection, request and
    // answer share one deadline, so no phase can borrow time from another.
    const startedAt = Date.now();
    const totalTimeoutMs = init.totalTimeoutMs ?? UNO_PINNED_HTTPS_LIMITS.totalTimeoutMs;
    const remaining = (): number => Math.max(0, totalTimeoutMs - (Date.now() - startedAt));

    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return { kind: "refused", reason: "destination:unsafe-syntax" };
    }
    const plaintext = parsed.protocol === "http:";
    if (!plaintext && parsed.protocol !== "https:") return { kind: "refused", reason: "destination:not-https" };
    // The test seam is the only way a plaintext destination can reach this connector, and production never sets it.
    if (plaintext && init.allowLoopback !== true) return { kind: "refused", reason: "destination:not-https" };

    const host = parsed.hostname.toLowerCase();
    if (host.length === 0) return { kind: "refused", reason: "destination:unsafe-syntax" };
    // A destination this connector would dial must fit inside the time left for it; otherwise nothing is attempted at all.
    if (remaining() === 0) return { kind: "timeout" };

    let answers: readonly UnoResolvedTarget[] | null;
    // `R2`: this race used to leave its timer behind when the resolver won, so every attempt leaked one handle until the
    // deadline expired. It is now cleared whichever way the race ends — and deliberately *not* `unref`ed, because a timer that
    // cannot fire in an idle process would turn a bounded wait into an unbounded one.
    let raceTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      answers = await Promise.race([
        resolveBounded(resolve, host),
        new Promise<null>((done) => {
          raceTimer = setTimeout(() => done(null), remaining());
        }),
      ]);
    } catch {
      return { kind: "refused", reason: "destination:dns-unresolved" };
    } finally {
      if (raceTimer !== undefined) clearTimeout(raceTimer);
    }
    if (answers === null) return { kind: "refused", reason: "destination:dns-timeout" };
    if (answers.length === 0) return { kind: "refused", reason: "destination:dns-unresolved" };
    if (remaining() === 0) return { kind: "timeout" };

    // Every answer must be public: a name that answers with one public and one private address is refused outright, so no ordering,
    // retry or happy-eyeballs policy can ever reach the private one.
    let pinned: UnoResolvedTarget | null = null;
    for (const answer of answers) {
      const verdict = classifyResolvedAddress(answer.address);
      if (!verdict.public) {
        if (init.allowLoopback === true && isLoopback(answer.address)) {
          pinned = pinned ?? answer;
          continue;
        }
        return { kind: "refused", reason: verdict.reason };
      }
      pinned = pinned ?? answer;
    }
    if (pinned === null) return { kind: "refused", reason: "destination:private-address" };
    const target: UnoResolvedTarget = pinned;

    const port = parsed.port === "" ? (plaintext ? 80 : 443) : Number(parsed.port);
    const request = plaintext ? (httpRequest as UnoRequestFunction) : (options.request ?? (httpsRequest as UnoRequestFunction));

    return new Promise<UnoPinnedOutcome>((done) => {
      let settled = false;
      let outgoing: ReturnType<UnoRequestFunction> | null = null;
      // A socket as this connector uses it: two independent checks, and a way to be released without leaving listeners.
      type UnoPinnedSocket = NodeJS.ReadWriteStream & {
        readonly remoteAddress?: string | undefined;
        once(event: "connect" | "timeout", listener: () => void): unknown;
        destroy(): void;
        removeAllListeners(): unknown;
      };
      let socket: UnoPinnedSocket | null = null;
      /**
       * What is known about the answer so far (`IC3.4`): the status once headers arrive, and the bytes that have arrived. It is
       * the record every post-header settlement reads, so no competing handler can replace a received answer with "error".
       */
      const received: { status: number | null; bytes: number } = { status: null, bytes: 0 };
      /**
       * The one way this exchange ends. Every outcome releases the deadline timer, the socket listeners and the socket itself, and
       * then reports — so a refused, answered, truncated or timed-out exchange leaves nothing behind to run later, and nothing
       * that could keep a process alive.
       */
      const finish = (outcome: UnoPinnedOutcome) => {
        if (settled) return;
        settled = true;
        clearTimeout(deadline);
        try {
          socket?.removeAllListeners();
          socket?.destroy();
        } catch {
          // The socket may already be gone; the outcome is what matters.
        }
        try {
          outgoing?.removeAllListeners();
          outgoing?.destroy();
        } catch {
          // The request may already be closed; the outcome is what matters.
        }
        done(outcome);
      };

      // The deadline must be able to fire: it is the only thing that ends a silent peer. `finish` clears it on every other path,
      // so a completed, refused or failed exchange leaves no timer behind.
      const deadline = setTimeout(() => finish({ kind: "timeout" }), Math.max(1, remaining()));

      const call = request(
        {
          protocol: plaintext ? "http:" : "https:",
          hostname: host,
          port,
          path: `${parsed.pathname}${parsed.search}`,
          method: init.method,
          headers: { ...init.headers, host: parsed.host },
          // Pin the validated address: the resolver the socket uses is ours, and it answers only with the value already checked.
          lookup: ((_: string, __: unknown, callback: (error: Error | null, address: string, family: number) => void) => {
            callback(null, target.address, target.family);
          }) as unknown as never,
          // No pooled socket may be reused for a different destination, and no keep-alive may outlive this request.
          agent: false,
          servername: plaintext ? undefined : host,
          maxHeaderSize: UNO_PINNED_HTTPS_LIMITS.headerBytes,
          timeout: UNO_PINNED_HTTPS_LIMITS.connectTimeoutMs,
        },
        (response) => {
          const status = response.statusCode ?? 0;
          // `IC3.4`: ONE authoritative settlement after the headers arrive.
          //
          // WHAT WAS WRONG. Two handlers competed for the same exchange. The body reader resolved `{kind: "response", status,
          // complete}` while a second `response.on("error")` resolved `{kind: "error"}`, so a peer that sent headers and then
          // dropped the connection was reported as a plain error — the known status and the bytes that *did* arrive were
          // discarded, and a caller could not tell "refused with 403 and a truncated body" from "never answered".
          //
          // THE RULE. Before headers, an error or a timeout is its own closed outcome. After headers, there is exactly one
          // settlement: the body reader reports the status, the byte count and whether the body completed. Nothing else may
          // overwrite it, because the response *was* received — what is uncertain is only how much of it arrived.
          received.status = status;
          void readBounded(response, (bytes) => {
            received.bytes = bytes;
          }).then(({ bodyBytes, complete }) => {
            finish({ kind: "response", status, bodyBytes, complete });
          });
        },
      );
      outgoing = call;

      call.on("socket", (opened: typeof socket) => {
        socket = opened;
        // Second, independent check: the socket must be connected to the address that was validated.
        opened?.once("connect", () => {
          const remote = opened.remoteAddress ?? "";
          const verdict = classifyResolvedAddress(remote);
          const seamLoopback = init.allowLoopback === true && isLoopback(remote) && isLoopback(target.address);
          const sameAddress = remote === target.address || seamLoopback;
          if ((!verdict.public && !seamLoopback) || !sameAddress) {
            finish({ kind: "refused", reason: verdict.public ? "destination:address-mismatch" : verdict.reason });
          }
        });
        opened?.once("timeout", () => finish({ kind: "timeout" }));
      });

      call.on("error", () => {
        // `IC3.4`: after headers the answer is known, so an interruption is an **incomplete response**, not a plain error. The
        // body reader usually settles this first; this is the backstop for the paths it cannot see.
        if (received.status !== null) {
          finish({ kind: "response", status: received.status, bodyBytes: received.bytes, complete: false });
          return;
        }
        finish({ kind: "error" });
      });
      call.end(init.body);
    });
  };
}

