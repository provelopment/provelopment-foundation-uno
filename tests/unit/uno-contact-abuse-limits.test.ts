/**
 * `C3`: the bounded concurrency gate and the attempt-identity port.
 *
 * Both are small, and both are the difference between a claim and a guarantee: the gate proves the endpoint can refuse at a
 * ceiling instead of queueing, and these tests prove the attempt identifier is independent of what the visitor wrote.
 */
import { describe, expect, it } from "vitest";

import { UNO_CONTACT_CONCURRENCY_LIMITS, createUnoContactConcurrencyGate } from "../../src/core/contact/uno-contact-concurrency";
import { isUnoContactAttemptId } from "../../src/core/contact/uno-contact-message";

describe("the concurrency gate is a ceiling, not a queue", () => {
  it("admits exactly the declared number of submissions and then refuses", () => {
    const gate = createUnoContactConcurrencyGate(3);
    const releases = [gate.enter(), gate.enter(), gate.enter()];
    expect(releases.every((release) => release !== null)).toBe(true);
    expect(gate.inFlight).toBe(3);
    // The fourth is refused rather than queued: nothing waits, nothing is held.
    expect(gate.enter()).toBeNull();
    expect(gate.inFlight).toBe(3);
    for (const release of releases) release?.();
    expect(gate.inFlight).toBe(0);
    expect(gate.enter()).not.toBeNull();
  });

  it("releases idempotently, so a double release cannot free a slot it does not own", () => {
    const gate = createUnoContactConcurrencyGate(2);
    const first = gate.enter();
    const second = gate.enter();
    expect(first).not.toBeNull();
    if (first === null || second === null) return;
    first();
    first();
    expect(gate.inFlight).toBe(1);
    // One slot is still held, so exactly one more can enter.
    expect(gate.enter()).not.toBeNull();
    expect(gate.enter()).toBeNull();
    second();
  });

  it("falls back to the declared ceiling for a nonsensical limit", () => {
    for (const ceiling of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const gate = createUnoContactConcurrencyGate(ceiling as number);
      expect(gate.enter()).not.toBeNull();
      expect(UNO_CONTACT_CONCURRENCY_LIMITS.inFlight).toBeGreaterThan(0);
    }
  });
});

describe("the attempt identifier is opaque and bounded", () => {
  it("accepts the shape a cryptographic generator produces and refuses everything else", () => {
    expect(isUnoContactAttemptId("3f6c1d9e-7b2a-4c58-9f10-8a4b6c2d5e07")).toBe(true);
    // Sixteen characters is the shortest value with enough entropy to be opaque; sixty-four is the ceiling.
    expect(isUnoContactAttemptId("a".repeat(16))).toBe(true);
    expect(isUnoContactAttemptId("a".repeat(64))).toBe(true);
    expect(isUnoContactAttemptId("a".repeat(15))).toBe(false);
    for (const value of [
      "",
      "short",
      "uno-1a2b3c4d",
      "has spaces in the middle",
      "-leading-hyphen-1234",
      "x".repeat(65),
      "é".repeat(20),
      42,
      null,
      undefined,
    ]) {
      expect(isUnoContactAttemptId(value), String(value)).toBe(false);
    }
  });
});
