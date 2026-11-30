/**
 * Foundation Uno — the bounded request body reader (`C3`).
 *
 * WHAT THIS IS. One function that turns an untrusted request stream into either the exact bytes it carried or one closed
 * refusal. It enforces three limits at once and never trusts a header to do it for it:
 *
 *   - **bytes**: the running total is checked before a chunk is retained, so an oversized request is abandoned at the bound
 *     rather than after it;
 *   - **time**: every read is bounded by one declared deadline, so a client that opens a stream and then dribbles can hold a
 *     worker only until that deadline;
 *   - **decode**: the bytes must be strict UTF-8, because a JSON body is UTF-8 and a lenient decoder would silently rewrite
 *     what it could not read.
 *
 * CANCELLATION. Whatever the outcome — bound hit, deadline passed, caller aborted, decode failed, success — the reader is
 * cancelled and its lock released exactly once, so no stream is left held and no upstream socket is left reading.
 *
 * WHAT IT IS NOT. No JSON parsing, no schema, no rate limiting. It decides whether a body may be read, and hands the text on.
 */

/** The declared body bounds. Each is a limit, never a default. */
export const UNO_REQUEST_BODY_LIMITS = Object.freeze({
  /** The most bytes this endpoint will ever buffer for one submission. */
  bytes: 8 * 1024,
  /** How long a client may take to deliver those bytes, in milliseconds. */
  readTimeoutMs: 5_000,
  /** How many chunks are retained before the reader gives up on a fragmented body. */
  chunks: 512,
});

/** One closed answer: the text, or the single reason it was refused. */
export type UnoBodyRead =
  | { readonly ok: true; readonly text: string }
  | { readonly ok: false; readonly reason: "empty" | "too-large" | "timeout" | "aborted" | "unreadable" };

/** Marker raised by the deadline timer so a slow read is distinguishable from a broken one. */
const DEADLINE = Symbol("uno-request-body-deadline");

/** A promise that rejects with the marker after `ms`, cleared when the read finishes first. */
function deadline(ms: number): { readonly promise: Promise<never>; readonly cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const promise = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(DEADLINE), ms);
  });
  return {
    promise,
    cancel: () => {
      if (timer !== undefined) clearTimeout(timer);
    },
  };
}

/**
 * Read one request body as bounded, strict UTF-8 text.
 *
 * The declared length is a cheap pre-check only: it can refuse an obviously oversized request without reading anything, but it
 * can never raise the real limit, because a header may be absent, wrong or a lie. The streamed bound is the authority.
 */
export async function readUnoRequestText(input: {
  readonly body: ReadableStream<Uint8Array> | null;
  /** The `content-length` header as a number, or `null` when absent or not a number. */
  readonly declaredLength: number | null;
  /** An optional caller signal, so a closed connection stops the read immediately. */
  readonly signal?: AbortSignal | null;
  readonly maxBytes?: number;
  readonly timeoutMs?: number;
}): Promise<UnoBodyRead> {
  const maxBytes = input.maxBytes ?? UNO_REQUEST_BODY_LIMITS.bytes;
  const timeoutMs = input.timeoutMs ?? UNO_REQUEST_BODY_LIMITS.readTimeoutMs;

  if (input.declaredLength !== null && input.declaredLength > maxBytes) return { ok: false, reason: "too-large" };
  const body = input.body;
  if (body === null) return { ok: false, reason: "empty" };
  if (input.signal?.aborted === true) return { ok: false, reason: "aborted" };

  // Read through a function so the compiler cannot narrow the flag away: an abort can happen during any await.
  const wasAborted = (): boolean => input.signal?.aborted === true;
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  const timer = deadline(timeoutMs);
  const onAbort = (): void => {
    void reader.cancel().catch(() => undefined);
  };
  input.signal?.addEventListener("abort", onAbort, { once: true });

  try {
    for (;;) {
      if (chunks.length >= UNO_REQUEST_BODY_LIMITS.chunks) return { ok: false, reason: "too-large" };
      const step = await Promise.race([reader.read(), timer.promise]);
      if (step.done) break;
      const value = step.value;
      if (value === undefined) continue;
      total += value.byteLength;
      if (total > maxBytes) return { ok: false, reason: "too-large" };
      chunks.push(value);
    }
  } catch (error) {
    if (error === DEADLINE) return { ok: false, reason: "timeout" };
    return { ok: false, reason: wasAborted() ? "aborted" : "unreadable" };
  } finally {
    timer.cancel();
    input.signal?.removeEventListener("abort", onAbort);
    // Exactly one release path: cancel the stream we no longer want and drop the lock we took. Both are idempotent here
    // because a cancelled reader refuses further reads rather than throwing into a caller.
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }

  // A caller that went away while its bytes were arriving is gone: the submission is not processed on its behalf.
  if (wasAborted()) return { ok: false, reason: "aborted" };
  if (total === 0) return { ok: false, reason: "empty" };

  const buffer = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return { ok: true, text: new TextDecoder("utf-8", { fatal: true }).decode(buffer) };
  } catch {
    return { ok: false, reason: "unreadable" };
  }
}
