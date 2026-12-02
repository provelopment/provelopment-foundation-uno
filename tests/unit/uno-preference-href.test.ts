/**
 * Foundation Uno — the preference form address (`F5`, corrected by `RR5-04`).
 *
 * WHAT THIS PROVES. The theme and width routes record a choice only for a return path they can resolve back to a published Page. The form's
 * action must therefore carry the Page's **served** pathname. The renderer used the Page's route path, which is empty for a Site's Home, so the
 * Home Page's controls submitted to `/uno-theme/dark`; the route resolved `/` — the demonstration, not this Site's Home — and refused with the
 * approved 404. The control was rendered and inoperable.
 */
import { describe, expect, it } from "vitest";

import { unoPreferenceHref } from "../../src/config/uno-preference-href";

describe("the preference form address", () => {
  it("carries the served pathname, including on a Site's Home Page", () => {
    expect(unoPreferenceHref("uno-theme", "dark", "/en-001")).toBe("/uno-theme/dark/en-001");
    expect(unoPreferenceHref("uno-layout", "wide", "/en-001")).toBe("/uno-layout/wide/en-001");
  });

  it("returns to a nested Page as well", () => {
    expect(unoPreferenceHref("uno-theme", "light", "/en-001/about")).toBe("/uno-theme/light/en-001/about");
    expect(unoPreferenceHref("uno-layout", "narrow", "/en-001/components")).toBe("/uno-layout/narrow/en-001/components");
  });

  it("normalises a pathname that arrives without its leading separator", () => {
    expect(unoPreferenceHref("uno-theme", "auto", "en-001")).toBe("/uno-theme/auto/en-001");
  });

  it("does not validate the value: the route owns that decision", () => {
    expect(unoPreferenceHref("uno-theme", "neon", "/en-001")).toBe("/uno-theme/neon/en-001");
  });
});
