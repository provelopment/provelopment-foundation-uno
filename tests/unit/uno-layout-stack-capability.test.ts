import { describe, expect, it } from "vitest";

import { readLayoutStackProps } from "../../src/core/modules/builtin/layout-stack";

/**
 * `layout.stack` now owns its own property validation. What matters is that the module's answers are exactly the
 * reader's: same accepted shapes, same refusals, and no accepted document that a later holder could rewrite.
 */
describe("layout.stack capability implementation", () => {
  it("accepts the authored shapes the reader accepts", () => {
    expect(readLayoutStackProps({})).toEqual({});
    expect(readLayoutStackProps({ gap: "wide" })).toEqual({ gap: "wide" });
    expect(readLayoutStackProps({ gap: "tight", surface: "muted", position: "end" })).toEqual({
      gap: "tight",
      surface: "muted",
      position: "end",
    });
    // An absent property is omitted, never materialised as `undefined`, so serialization stays byte-exact.
    expect(Object.keys(readLayoutStackProps({}) ?? {})).toEqual([]);
  });

  it("refuses an undeclared key and every value outside a closed domain", () => {
    expect(readLayoutStackProps({ gaps: "wide" })).toBeNull();
    expect(readLayoutStackProps({ gap: "huge" })).toBeNull();
    expect(readLayoutStackProps({ gap: null })).toBeNull();
    expect(readLayoutStackProps({ gap: 8 })).toBeNull();
    expect(readLayoutStackProps({ surface: "raised" })).toBeNull();
    expect(readLayoutStackProps({ position: "middle" })).toBeNull();
    expect(readLayoutStackProps({ gap: "wide", className: "x" })).toBeNull();
  });

  it("returns frozen props, so an accepted stack cannot be revised afterwards", () => {
    const props = readLayoutStackProps({ gap: "normal" });
    expect(props).not.toBeNull();
    expect(Object.isFrozen(props)).toBe(true);
    expect(Object.isFrozen(readLayoutStackProps({}))).toBe(true);
  });
});
