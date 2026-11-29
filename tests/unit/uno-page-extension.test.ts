/**
 * The synthetic extension capability (`extension.notice`) through the real Page lifecycle.
 *
 * This is the extensibility proof at the reader/renderer level: an id outside the approved twenty-two is authored,
 * validated, composed and rendered once a composition registers it, and refused again the moment it is disabled or
 * removed. The approved vocabulary never changes, and no generic reader or renderer code names the capability.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { UnoPageSections } from "../../src/components/uno-page-sections";
import { VERIFICATION_NOTICE_CAPABILITY } from "../../src/core/modules/builtin/verification-notice";
import { UNO_ALL_CAPABILITIES, unoModulesEnabled } from "../../src/core/modules/module-registry";
import {
  disablePageExtension,
  enablePageExtension,
  pageExtensionIds,
  pageModuleRegistry,
  registerPageExtension,
  unregisterPageExtension,
} from "../../src/core/modules/page-capabilities";
import { readUnoPageDocument, type UnoPageDocument } from "../../src/core/page-document";

/** One authored Page that declares a heading and the verification capability. */
const DOCUMENT = Object.freeze({
  version: 1,
  title: "Extension proof",
  sections: [
    { id: "intro", module: "content.heading", props: { text: "Extension proof", level: 2 } },
    { id: "notice", module: "extension.notice", props: { text: "Registered capability", tone: "accent" } },
  ],
});

/** Render one document exactly as the page component would. */
function render(document: unknown): string {
  return renderToStaticMarkup(createElement(UnoPageSections, { document: document as UnoPageDocument }));
}

describe("the verification extension capability", () => {
  it("is absent from the approved vocabulary before and after it is registered", () => {
    expect(UNO_ALL_CAPABILITIES).toHaveLength(22);
    expect((UNO_ALL_CAPABILITIES as readonly string[]).includes("extension.notice")).toBe(false);
    expect(pageExtensionIds()).toEqual([]);
    expect(registerPageExtension(VERIFICATION_NOTICE_CAPABILITY).ok).toBe(true);
    try {
      expect((UNO_ALL_CAPABILITIES as readonly string[]).includes("extension.notice")).toBe(false);
      expect(UNO_ALL_CAPABILITIES).toHaveLength(22);
    } finally {
      unregisterPageExtension("extension.notice");
    }
    expect(UNO_ALL_CAPABILITIES).toHaveLength(22);
  });

  it("is refused as unknown until a composition registers it, then accepted and rendered", () => {
    // Before registration the id is as unknown as any other capability this build does not carry.
    expect(readUnoPageDocument(DOCUMENT)).toEqual({ accepted: false, reason: "document:unknown-module" });
    expect(render(DOCUMENT)).toBe("");

    expect(registerPageExtension(VERIFICATION_NOTICE_CAPABILITY)).toEqual({
      ok: true,
      value: VERIFICATION_NOTICE_CAPABILITY,
    });
    try {
      const accepted = readUnoPageDocument(DOCUMENT);
      expect(accepted.accepted).toBe(true);
      if (!accepted.accepted) return;
      // The reader kept the capability's own validated props, and nothing generic read into them.
      const notice = accepted.document.sections[1];
      expect(notice?.module).toBe("extension.notice");
      expect(notice?.props).toEqual({ text: "Registered capability", tone: "accent" });

      const markup = render(DOCUMENT);
      expect(markup).toContain('<p class="uno-extension-notice" data-uno-tone="accent" id="notice">');
      expect(markup).toContain("Registered capability");
      // Extensibility did not add a script, a second landmark or a heading the document never authored.
      expect(markup).not.toContain("<script");
      expect(markup.match(/<main/gu)).toBeNull();
      expect(markup.match(/<h1[\s>]/u)).toBeNull();
    } finally {
      unregisterPageExtension("extension.notice");
    }
  });

  it("refuses its own malformed props through the shared readers", () => {
    registerPageExtension(VERIFICATION_NOTICE_CAPABILITY);
    try {
      const withProps = (props: unknown) => ({
        version: 1,
        title: "Extension refusal",
        sections: [{ id: "notice", module: "extension.notice", props }],
      });
      for (const props of [
        {},
        { text: "" },
        { text: "x", extra: true },
        { text: "x", tone: "loud" },
        { text: 42 },
        { text: "x".repeat(161) },
      ]) {
        expect(readUnoPageDocument(withProps(props)), JSON.stringify(props)).toEqual({
          accepted: false,
          reason: "document:invalid-props",
        });
      }
      // The capability declares no children: an authored subtree is a crossed shape and refuses the Page.
      expect(
        readUnoPageDocument({
          version: 1,
          title: "Extension children",
          sections: [
            {
              id: "notice",
              module: "extension.notice",
              props: { text: "x" },
              children: [{ id: "kid", module: "content.prose", props: { text: "Text." } }],
            },
          ],
        }),
      ).toEqual({ accepted: false, reason: "document:invalid-section" });
    } finally {
      unregisterPageExtension("extension.notice");
    }
  });

  it("stops being admitted, composed and rendered when it is disabled, and again when it is removed", () => {
    registerPageExtension(VERIFICATION_NOTICE_CAPABILITY);
    try {
      expect(readUnoPageDocument(DOCUMENT).accepted).toBe(true);
      expect(disablePageExtension("extension.notice")).toBe(true);
      // Still owned, no longer available: the Page refuses and nothing renders.
      expect(pageExtensionIds()).toEqual(["extension.notice"]);
      expect(readUnoPageDocument(DOCUMENT)).toEqual({ accepted: false, reason: "document:renderer-unavailable" });
      expect(render(DOCUMENT)).toBe("");
      // The admission check the serving path uses refuses the Page while the capability is disabled.
      expect(unoModulesEnabled(pageModuleRegistry(), ["extension.notice"])).toBe(false);

      expect(enablePageExtension("extension.notice")).toBe(true);
      expect(readUnoPageDocument(DOCUMENT).accepted).toBe(true);
      expect(render(DOCUMENT)).toContain("Registered capability");

      expect(unregisterPageExtension("extension.notice")).toBe(true);
      expect(pageExtensionIds()).toEqual([]);
      expect(readUnoPageDocument(DOCUMENT)).toEqual({ accepted: false, reason: "document:unknown-module" });
      expect(render(DOCUMENT)).toBe("");
      // A second removal is not a silent success.
      expect(unregisterPageExtension("extension.notice")).toBe(false);
    } finally {
      unregisterPageExtension("extension.notice");
    }
  });

  it("refuses a registration that would widen the vocabulary or leave it ambiguous", () => {
    /** The refusal reason, or `accepted` when the registration unexpectedly succeeded. */
    const refusal = (result: ReturnType<typeof registerPageExtension>): string =>
      result.ok ? "accepted" : result.reason;
    // An approved capability id can never become an extension.
    expect(refusal(registerPageExtension({ ...VERIFICATION_NOTICE_CAPABILITY, id: "layout.stack" }))).toBe(
      "extension:invalid-id",
    );
    expect(refusal(registerPageExtension({ ...VERIFICATION_NOTICE_CAPABILITY, id: "notice" }))).toBe(
      "extension:invalid-id",
    );
    expect(refusal(registerPageExtension({ ...VERIFICATION_NOTICE_CAPABILITY, contract: 1 as never }))).toBe(
      "extension:incompatible-version",
    );
    const mutable = { ...VERIFICATION_NOTICE_CAPABILITY };
    expect(refusal(registerPageExtension(mutable))).toBe("extension:not-frozen");
    expect(registerPageExtension(VERIFICATION_NOTICE_CAPABILITY).ok).toBe(true);
    try {
      expect(refusal(registerPageExtension(VERIFICATION_NOTICE_CAPABILITY))).toBe("extension:duplicate");
    } finally {
      unregisterPageExtension("extension.notice");
    }
    expect(pageExtensionIds()).toEqual([]);
  });
});
