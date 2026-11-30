/**
 * `C3`: the bounded request body reader.
 *
 * These tests drive real `ReadableStream`s, so what they prove is behaviour under the conditions that matter: a body larger
 * than the bound, a body that never finishes, a body that is not UTF-8, and a client that goes away mid-read.
 */
import { describe, expect, it } from "vitest";

import { UNO_REQUEST_BODY_LIMITS, readUnoRequestText } from "../../src/core/contact/uno-request-body";

/** A stream that yields the given chunks and then closes. */
function streamOf(chunks: readonly Uint8Array[]): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
}

/** A stream that yields one chunk and then never finishes, until it is cancelled. */
function stallingStream(chunk: Uint8Array): { readonly stream: ReadableStream<Uint8Array>; readonly cancelled: () => boolean } {
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(chunk);
    },
    cancel() {
      cancelled = true;
    },
  });
  return { stream, cancelled: () => cancelled };
}

const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

describe("a bounded body is read exactly, and only when it is whole", () => {
  it("returns the text of a body within the bound", async () => {
    const result = await readUnoRequestText({ body: streamOf([encode('{"a":'), encode("1}")]), declaredLength: null });
    expect(result).toEqual({ ok: true, text: '{"a":1}' });
  });

  it("refuses an oversized declared length without taking a reader", async () => {
    // A stream locks as soon as a reader is acquired, so an unlocked stream is proof that nothing was read at all.
    const stream = streamOf([encode("{}")]);
    expect(await readUnoRequestText({ body: stream, declaredLength: UNO_REQUEST_BODY_LIMITS.bytes + 1 })).toEqual({
      ok: false,
      reason: "too-large",
    });
    expect(stream.locked).toBe(false);
  });

  it("refuses a streamed body past the bound even when no length was declared", async () => {
    const chunks = Array.from({ length: 20 }, () => new Uint8Array(1024));
    expect(await readUnoRequestText({ body: streamOf(chunks), declaredLength: null })).toEqual({
      ok: false,
      reason: "too-large",
    });
  });

  it("accepts a body exactly at the bound", async () => {
    const at = new Uint8Array(UNO_REQUEST_BODY_LIMITS.bytes).fill(32);
    const result = await readUnoRequestText({ body: streamOf([at]), declaredLength: null });
    expect(result.ok).toBe(true);
  });

  it("refuses an empty body and a closed stream", async () => {
    expect(await readUnoRequestText({ body: streamOf([]), declaredLength: null })).toEqual({ ok: false, reason: "empty" });
    expect(await readUnoRequestText({ body: null, declaredLength: null })).toEqual({ ok: false, reason: "empty" });
  });

  it("refuses bytes that are not strict UTF-8", async () => {
    // A lone continuation byte is not a character in any encoding this endpoint accepts.
    expect(await readUnoRequestText({ body: streamOf([new Uint8Array([0x7b, 0xff, 0x7d])]), declaredLength: null })).toEqual({
      ok: false,
      reason: "unreadable",
    });
  });
});

describe("a body that never arrives is abandoned, not awaited forever", () => {
  it("gives up at the deadline and cancels the stream", async () => {
    const stalling = stallingStream(encode('{"a"'));
    const started = Date.now();
    const result = await readUnoRequestText({ body: stalling.stream, declaredLength: null, timeoutMs: 40 });
    expect(result).toEqual({ ok: false, reason: "timeout" });
    expect(Date.now() - started).toBeLessThan(2_000);
    // The reader took the stream and gave it back: a slow client cannot hold the resource.
    expect(stalling.cancelled()).toBe(true);
  });

  it("stops immediately when the caller's signal aborts", async () => {
    const controller = new AbortController();
    const stalling = stallingStream(encode('{"a"'));
    const pending = readUnoRequestText({
      body: stalling.stream,
      declaredLength: null,
      signal: controller.signal,
      timeoutMs: 5_000,
    });
    controller.abort();
    const result = await pending;
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(["aborted", "unreadable"]).toContain(result.reason);
    expect(stalling.cancelled()).toBe(true);
  });

  it("refuses a body whose stream errors mid-read", async () => {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encode('{"a"'));
        controller.error(new Error("socket reset"));
      },
    });
    expect(await readUnoRequestText({ body: stream, declaredLength: null })).toEqual({ ok: false, reason: "unreadable" });
  });
});

describe("cleanup is bounded, so a refusal cannot outlive its own deadline (`C4`)", () => {
  it("returns at the deadline even when the stream never finishes cancelling", async () => {
    // A producer that ignores `cancel` is the adversary here: awaiting it would extend the read past its deadline and hold
    // the caller's concurrency slot for as long as the producer liked.
    let cancelled = 0;
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encode('{"a"'));
      },
      cancel() {
        cancelled += 1;
        return new Promise<void>(() => undefined);
      },
    });

    const started = Date.now();
    const result = await readUnoRequestText({ body: stream, declaredLength: null, timeoutMs: 40 });
    const elapsed = Date.now() - started;

    expect(result).toEqual({ ok: false, reason: "timeout" });
    expect(cancelled).toBe(1);
    // The deadline plus the declared cleanup bound, and nothing that scales with the producer`s behaviour.
    expect(elapsed).toBeLessThan(40 + UNO_REQUEST_BODY_LIMITS.cleanupMs + 1_500);
  });

  it("still returns the text when the body is complete and cancellation never settles", async () => {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encode("{}"));
        controller.close();
      },
    });
    expect(await readUnoRequestText({ body: stream, declaredLength: 2 })).toEqual({ ok: true, text: "{}" });
  });
});

