import { describe, expect, it } from "vitest";

import {
  hasExactlyKeys,
  readOptionalSectionPosition,
  readOptionalSectionSurface,
} from "../../src/core/modules/props-primitives";

/**
 * These primitives are the shared source of truth for value domains that the reader and every capability module both
 * need. The point of the suite is the *domain*, not the function: a value is accepted only if it is one of the closed
 * literals, and a refusal is returned as `null` rather than thrown, so no error type has to cross the boundary.
 */
describe("inward-owned property primitives", () => {
  it("accepts exactly the closed position domain and refuses everything else", () => {
    expect(readOptionalSectionPosition("start")).toBe("start");
    expect(readOptionalSectionPosition("end")).toBe("end");
    expect(readOptionalSectionPosition(undefined)).toBeUndefined();

    for (const value of ["middle", "", "Start", 0, 1, null, {}, [], true]) {
      expect(readOptionalSectionPosition(value)).toBeNull();
    }
  });

  it("accepts exactly the closed surface domain and refuses everything else", () => {
    expect(readOptionalSectionSurface("plain")).toBe("plain");
    expect(readOptionalSectionSurface("muted")).toBe("muted");
    expect(readOptionalSectionSurface("bordered")).toBe("bordered");
    expect(readOptionalSectionSurface(undefined)).toBeUndefined();

    for (const value of ["raised", "", "Plain", 0, null, {}, [], false]) {
      expect(readOptionalSectionSurface(value)).toBeNull();
    }
  });

  it("enforces the closed key set in both directions", () => {
    expect(hasExactlyKeys({ a: 1, b: 2 }, ["a"], ["b"])).toBe(true);
    expect(hasExactlyKeys({ a: 1 }, ["a"], ["b"])).toBe(true);
    // an undeclared key is refused
    expect(hasExactlyKeys({ a: 1, c: 3 }, ["a"], ["b"])).toBe(false);
    // a missing required key is refused
    expect(hasExactlyKeys({ b: 2 }, ["a"], ["b"])).toBe(false);
    // a present-but-undefined required key is present, not missing
    expect(hasExactlyKeys({ a: undefined }, ["a"], [])).toBe(true);
    expect(hasExactlyKeys({}, [], [])).toBe(true);
  });

  it("is a leaf: no read of ambient state can change its answers", () => {
    // The same input must always answer the same way, and the answer must not depend on the caller's identity.
    const answers = new Set([
      String(readOptionalSectionSurface("plain")),
      String(readOptionalSectionSurface("plain")),
      String(readOptionalSectionSurface("raised")),
    ]);
    expect(answers).toEqual(new Set(["plain", "null"]));
  });
});
