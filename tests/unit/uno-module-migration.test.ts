/**
 * The twelve migrated capabilities through the real Page lifecycle.
 *
 * Each one is validated by its own registered contract and drawn by its own registered binding, and the walker keeps
 * every cross-cutting rule. What this file proves is the property the migration exists for: the catalog decides, and
 * removing a registration refuses the Page instead of silently re-selecting the branch it replaced.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { UnoPageSections } from "../../src/components/uno-page-sections";
import { pageModuleBindings } from "../../src/components/uno-page-module-bindings";
import {
  PAGE_CAPABILITY_IDS,
  pageCapabilityFor,
  pageModuleRegistry,
} from "../../src/core/modules/page-capabilities";
import { readUnoPageDocument, type UnoPageDocument } from "../../src/core/page-document";

/** The eighteen capabilities this migration set moved onto the framework. */
const MIGRATED = Object.freeze([
  "layout.stack",
  "layout.grid",
  "layout.bento",
  "layout.layers",
  "content.heading",
  "content.prose",
  "content.actions",
  "content.hero",
  "content.stats",
  "content.testimonials",
  "content.pricing",
  "content.timeline",
  "media.image",
  "media.video",
  "media.gallery",
  "media.carousel",
  "design.watermark",
  "design.motion",
]);

/** The four capabilities that still own an explicit legacy branch, in dispatch order. */
const LEGACY = Object.freeze([
  "interaction.tabs",
  "interaction.accordion",
  "interaction.modal",
  "interaction.contact",
]);

/** Render one document exactly as the page component would. */
function render(document: unknown): string {
  return renderToStaticMarkup(createElement(UnoPageSections, { document: document as UnoPageDocument }));
}

/** One Page envelope. */
function page(...sections: Record<string, unknown>[]): Record<string, unknown> {
  return { version: 1, title: "Migration proof", sections };
}

describe("the migrated capability set", () => {
  it("is catalogued, bound exactly once, and leaves the four remaining capabilities on the legacy path", () => {
    expect([...PAGE_CAPABILITY_IDS].sort()).toEqual([...MIGRATED].sort());
    for (const id of MIGRATED) {
      expect(pageCapabilityFor(id), id).toBeDefined();
      expect(pageModuleBindings[id], id).toBeTypeOf("function");
      expect(pageModuleRegistry().get(id as never)?.pageContract, id).toBe(pageCapabilityFor(id));
    }
    // The registry still holds all twenty-two: migrating an implementation never changes what a build enables.
    expect(pageModuleRegistry().enabled()).toHaveLength(22);
    // The catalog and the legacy set partition the established vocabulary exactly.
    expect([...MIGRATED, ...LEGACY].sort()).toHaveLength(22);
    for (const id of LEGACY) {
      expect(pageCapabilityFor(id), id).toBeUndefined();
      expect(pageModuleBindings[id], id).toBeUndefined();
    }
  });

  it("validates every media alternative and draws nothing without its server-resolved media", () => {
    const document = page(
      { id: "photo", module: "media.image", props: { asset: { zone: "page", path: "a.png" }, alt: "A photo." } },
      {
        id: "clip",
        module: "media.video",
        props: {
          asset: { zone: "page", path: "a.mp4" },
          captions: { zone: "page", path: "a.vtt" },
          title: "A clip",
        },
      },
      {
        id: "embed",
        module: "media.video",
        props: { source: "external", provider: "youtube", videoId: "dQw4w9WgXcQ", title: "An embed" },
      },
      {
        id: "gallery",
        module: "media.gallery",
        props: {
          columns: 2,
          items: [
            { asset: { zone: "page", path: "a.png" }, alt: "One." },
            { asset: { zone: "page", path: "b.png" }, alt: "Two." },
          ],
        },
      },
      {
        id: "slides",
        module: "media.carousel",
        props: {
          label: "Slides",
          items: [
            { asset: { zone: "page", path: "a.png" }, alt: "One." },
            { asset: { zone: "page", path: "b.png" }, alt: "Two." },
          ],
        },
      },
    );
    const accepted = readUnoPageDocument(document);
    expect(accepted.accepted).toBe(true);
    if (!accepted.accepted) return;
    expect(accepted.document.sections.map((node) => node.module)).toEqual([
      "media.image",
      "media.video",
      "media.video",
      "media.gallery",
      "media.carousel",
    ]);
    // No resolved media means no markup for an owned asset: a media binding never draws an unresolved asset or an
    // unvalidated frame. The consent-gated embed is still drawn, because it owns no asset and needs no resolution.
    const markup = render(document);
    expect(markup).not.toContain("uno-json-media-image");
    expect(markup).not.toContain("<video");
    expect(markup).toContain('class="uno-video-consent"');
    expect(markup).toContain("dQw4w9WgXcQ");
    // Consent is a gate, not a comment: nothing is embedded before the visitor asks for it.
    expect(markup).not.toContain("<iframe");
  });

  it("renders the design capabilities in their final state, with no style, script or invented value", () => {
    const document = page(
      { id: "wash", module: "design.watermark", props: { text: "Draft" } },
      { id: "wash-placed", module: "design.watermark", props: { text: "Placed", align: "end", strength: "regular" } },
      {
        id: "still",
        module: "design.motion",
        props: { effect: "none" },
        children: [{ id: "still-body", module: "content.prose", props: { text: "Immediately readable." } }],
      },
      {
        id: "fade",
        module: "design.motion",
        props: { effect: "fade", speed: "short" },
        children: [{ id: "fade-body", module: "content.prose", props: { text: "Readable at once." } }],
      },
    );
    const accepted = readUnoPageDocument(document);
    expect(accepted.accepted).toBe(true);
    if (!accepted.accepted) return;

    const markup = render(document);
    // `none` is a real authored choice, never the absence of one, and an unauthored intent keeps the stylesheet's default
    // rather than an invented attribute value.
    expect(markup).toContain('data-uno-effect="none"');
    expect(markup).toContain('data-uno-effect="fade" data-uno-speed="short"');
    expect(markup).toContain('data-uno-align="center" data-uno-strength="subtle"');
    expect(markup).toContain('data-uno-align="end" data-uno-strength="regular"');
    // Decorative and inert: announced to nobody, and never a target.
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).not.toContain("<script");
    expect(markup).not.toContain("style=");
    // The wrapped content is present in its final state: no animation is required to reach it.
    expect(markup).toContain("Immediately readable.");
    expect(markup).toContain("Readable at once.");
  });

  it("refuses an unauthored or invented design intent instead of choosing one", () => {
    for (const section of [
      { id: "bad-motion", module: "design.motion", props: {}, children: [
        { id: "bad-motion-child", module: "content.prose", props: { text: "x" } },
      ] },
      { id: "bad-effect", module: "design.motion", props: { effect: "spin" }, children: [
        { id: "bad-effect-child", module: "content.prose", props: { text: "x" } },
      ] },
      { id: "bad-speed", module: "design.motion", props: { effect: "fade", speed: "fast" }, children: [
        { id: "bad-speed-child", module: "content.prose", props: { text: "x" } },
      ] },
      { id: "bad-align", module: "design.watermark", props: { text: "x", align: "left" } },
      { id: "bad-strength", module: "design.watermark", props: { text: "x", strength: "strong" } },
      { id: "bad-extra", module: "design.watermark", props: { text: "x", opacity: 0.5 } },
      { id: "bad-empty", module: "design.watermark", props: { text: "" } },
    ]) {
      const outcome = readUnoPageDocument(page(section as Record<string, unknown>));
      expect(outcome.accepted, String(section.id)).toBe(false);
    }
    // A motion with no children at all is a children refusal, not a silently empty effect.
    const childless = readUnoPageDocument(
      page({ id: "childless", module: "design.motion", props: { effect: "fade" } }),
    );
    expect(childless.accepted).toBe(false);
  });

  it("validates and renders one Page that uses every migrated content capability", () => {
    const document = page(
      { id: "intro", module: "content.heading", props: { text: "Programme", level: 2 } },
      {
        id: "grid",
        module: "layout.grid",
        props: { columns: 2 },
        children: [{ id: "grid-cell", module: "content.prose", props: { text: "In the grid." } }],
      },
      {
        id: "bento",
        module: "layout.bento",
        props: {
          columns: 2,
          tiles: [
            { sectionId: "tile-a", span: "feature" },
            { sectionId: "tile-b", span: "standard" },
          ],
        },
        children: [
          { id: "tile-a", module: "content.prose", props: { text: "A." } },
          { id: "tile-b", module: "content.prose", props: { text: "B." } },
        ],
      },
      {
        id: "layers",
        module: "layout.layers",
        props: { mode: "overlap", align: "center" },
        children: [
          { id: "layer-one", module: "content.prose", props: { text: "One." } },
          { id: "layer-two", module: "content.prose", props: { text: "Two." } },
        ],
      },
      {
        id: "hero",
        module: "content.hero",
        props: { eyebrow: "Eyebrow", lede: "Lede.", actions: [{ label: "Back", targetId: "intro" }] },
      },
      { id: "actions", module: "content.actions", props: { items: [{ label: "Write", href: "mailto:a@b.invalid" }] } },
      {
        id: "stats",
        module: "content.stats",
        props: { items: [{ value: "12", label: "Weeks" }], heading: "By the numbers", level: 2 },
      },
      { id: "quotes", module: "content.testimonials", props: { items: [{ quote: "Evidence." }] } },
      {
        id: "prices",
        module: "content.pricing",
        props: { items: [{ label: "Plan", amount: "9" }], heading: "Prices", level: 2 },
      },
      { id: "steps", module: "content.timeline", props: { items: [{ title: "Start", status: "current" }] } },
      { id: "list", module: "content.prose", props: { variant: "list", items: [{ label: "One" }] } },
      { id: "table", module: "content.prose", props: { variant: "table", columns: ["A"], rows: [["1"]] } },
      { id: "rule", module: "content.prose", props: { variant: "divider" } },
      { id: "note", module: "content.prose", props: { variant: "callout", text: "Note." } },
    );
    const accepted = readUnoPageDocument(document);
    expect(accepted.accepted).toBe(true);
    if (!accepted.accepted) return;
    // The reader kept each capability's own validated props, and a childless capability authored no children key.
    for (const node of accepted.document.sections) {
      expect(Object.isFrozen(node.props), node.id).toBe(true);
      if (node.module !== "layout.grid" && node.module !== "layout.bento" && node.module !== "layout.layers") {
        expect("children" in node, node.id).toBe(false);
      }
    }
    const markup = render(document);
    for (const expected of [
      '<h2 class="uno-json-heading" id="intro">Programme</h2>',
      'class="uno-json-bento"',
      'data-uno-mode="overlap"',
      'class="uno-json-hero"',
      'class="uno-json-actions" id="actions"',
      'class="uno-json-stats"',
      'class="uno-json-testimonials"',
      'class="uno-json-pricing"',
      'class="uno-json-timeline"',
      '<hr class="uno-json-divider" id="rule"/>',
      'class="uno-json-callout"',
    ]) {
      expect(markup, expected).toContain(expected);
    }
  });

  it("refuses the Page when a registration is removed, and restores it byte for byte", () => {
    const document = page(
      { id: "intro", module: "content.heading", props: { text: "Heading", level: 2 } },
      { id: "body", module: "content.prose", props: { text: "Body." } },
      { id: "quotes", module: "content.testimonials", props: { items: [{ quote: "Quote." }] } },
    );
    const before = render(document);
    for (const id of ["content.heading", "content.prose", "content.testimonials"] as const) {
      const descriptor = pageModuleRegistry().get(id);
      expect(descriptor, id).toBeDefined();
      expect(pageModuleRegistry().remove(id).ok, id).toBe(true);
      try {
        expect(readUnoPageDocument(document), id).toEqual({
          accepted: false,
          reason: "document:renderer-unavailable",
        });
        expect(render(document), id).toBe("");
      } finally {
        if (descriptor !== undefined) expect(pageModuleRegistry().register(descriptor).ok, id).toBe(true);
      }
      expect(render(document), id).toBe(before);
    }
  });
});
