/**
 * The twenty-two migrated capabilities through the real Page lifecycle.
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

/** All twenty-two established capabilities, which the completed migration set moved onto the framework. */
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
  "interaction.tabs",
  "interaction.accordion",
  "interaction.modal",
  "interaction.contact",
]);

/** No capability owns an explicit legacy branch any more: the migration is complete. */
const LEGACY: readonly string[] = Object.freeze([]);

/** Render one document exactly as the page component would. */
function render(document: unknown): string {
  return renderToStaticMarkup(createElement(UnoPageSections, { document: document as UnoPageDocument }));
}

/** One Page envelope. */
function page(...sections: Record<string, unknown>[]): Record<string, unknown> {
  return { version: 1, title: "Migration proof", sections };
}

describe("the migrated capability set", () => {
  it("is catalogued, bound exactly once, and leaves no capability on a legacy path", () => {
    expect([...PAGE_CAPABILITY_IDS].sort()).toEqual([...MIGRATED].sort());
    for (const id of MIGRATED) {
      expect(pageCapabilityFor(id), id).toBeDefined();
      expect(pageModuleBindings[id], id).toBeTypeOf("function");
      expect(pageModuleRegistry().get(id as never)?.pageContract, id).toBe(pageCapabilityFor(id));
    }
    // The registry still holds all twenty-two: migrating an implementation never changes what a build enables.
    expect(pageModuleRegistry().enabled()).toHaveLength(22);
    // The catalog covers the established vocabulary exactly, and nothing is left outside it.
    expect([...MIGRATED, ...LEGACY].sort()).toHaveLength(22);
    expect(LEGACY).toHaveLength(0);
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
          captionsLang: "en",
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

  it("renders the four interaction capabilities without widening the client boundary", () => {
    const document = page(
      {
        id: "tabs",
        module: "interaction.tabs",
        props: {
          label: "Evidence",
          tabs: [
            { sectionId: "panel-a", label: "First" },
            { sectionId: "panel-b", label: "Second" },
          ],
        },
        children: [
          { id: "panel-a", module: "content.prose", props: { text: "Panel A." } },
          { id: "panel-b", module: "content.prose", props: { text: "Panel B." } },
        ],
      },
      {
        id: "faq",
        module: "interaction.accordion",
        props: { items: [{ sectionId: "answer", label: "Why?" }], summaryHeadingLevel: 3, surface: "bordered" },
        children: [{ id: "answer", module: "content.prose", props: { text: "Because." } }],
      },
      {
        id: "dialog",
        module: "interaction.modal",
        props: { triggerLabel: "Open", title: "Details", closeLabel: "Close" },
        children: [{ id: "dialog-body", module: "content.prose", props: { text: "Inside." } }],
      },
      { id: "contact", module: "interaction.contact", props: { heading: "Contact", fields: ["name", "message"] } },
    );
    const accepted = readUnoPageDocument(document);
    expect(accepted.accepted).toBe(true);
    if (!accepted.accepted) return;

    const markup = render(document);
    // Tabs: panel ids derive from the proven section ids, and an unselected panel is `hidden` — out of the tab order and
    // out of the accessibility tree, not merely transparent.
    expect(markup).toContain('role="tablist"');
    expect(markup).toContain('id="tabs-tab-panel-a"');
    expect(markup).toContain('id="tabs-panel-panel-a"');
    expect(markup).toContain('id="tabs-panel-panel-b"');
    expect(markup).toContain('hidden="" id="tabs-panel-panel-b"');
    // Accordion: native disclosure elements, the authored level-3 summary heading and the closed section surface.
    expect(markup).toContain('data-uno-surface="bordered"');
    expect(markup).toContain("<details");
    expect(markup).toContain("<summary");
    expect(markup).toContain("<h3>Why?</h3>");
    // Modal: a real dialog carrying the authored name, with its content present in the served markup.
    expect(markup).toContain("<dialog");
    expect(markup).toContain('aria-haspopup="dialog"');
    expect(markup).toContain("Inside.");
    // Contact: no live transport was proved, so the surface is inert — read-only controls, no form and no submit path.
    expect(markup).toContain("uno-json-contact");
    expect(markup).toContain("readOnly");
    expect(markup).not.toContain("uno-contact-form");
    // Nothing here can widen what the document may say: no script, no style, no invented URL.
    expect(markup).not.toContain("<script");
    expect(markup).not.toContain("style=");
  });

  it("refuses a panel entry list that does not name its own children exactly", () => {
    const child = (id: string) => ({ id, module: "content.prose", props: { text: id } });
    const entry = (parent: string, sectionId: string, label: string) => ({ sectionId, label });
    const cases: Record<string, unknown>[] = [
      // Short, long, misordered, foreign and repeated entry lists are all composition failures.
      {
        id: "tabs",
        module: "interaction.tabs",
        props: { label: "L", tabs: [entry("tabs", "a", "A")] },
        children: [child("a"), child("b")],
      },
      {
        id: "tabs",
        module: "interaction.tabs",
        props: { label: "L", tabs: [entry("tabs", "a", "A"), entry("tabs", "b", "B"), entry("tabs", "c", "C")] },
        children: [child("a"), child("b")],
      },
      {
        id: "tabs",
        module: "interaction.tabs",
        props: { label: "L", tabs: [entry("tabs", "b", "B"), entry("tabs", "a", "A")] },
        children: [child("a"), child("b")],
      },
      {
        id: "tabs",
        module: "interaction.tabs",
        props: { label: "L", tabs: [entry("tabs", "a", "A"), entry("tabs", "elsewhere", "B")] },
        children: [child("a"), child("b")],
      },
      {
        id: "faq",
        module: "interaction.accordion",
        props: { items: [entry("faq", "a", "A"), entry("faq", "a", "A")] },
        children: [child("a"), child("b")],
      },
    ];
    for (const section of cases) {
      expect(readUnoPageDocument(page(section)).accepted, String(section.id)).toBe(false);
    }
  });

  it("refuses a tab list below the authored bound and a dialog with two content nodes", () => {
    const child = (id: string) => ({ id, module: "content.prose", props: { text: id } });
    // One panel is below the authored tab bound: a tab list needs at least two.
    expect(
      readUnoPageDocument(
        page({
          id: "tabs",
          module: "interaction.tabs",
          props: { label: "L", tabs: [{ sectionId: "a", label: "A" }] },
          children: [child("a")],
        }),
      ).accepted,
    ).toBe(false);
    // Two dialog children have no wrapper this order authorises.
    expect(
      readUnoPageDocument(
        page({
          id: "dialog",
          module: "interaction.modal",
          props: { triggerLabel: "Open", title: "T", closeLabel: "Close" },
          children: [child("one"), child("two")],
        }),
      ).accepted,
    ).toBe(false);
  });

  it("refuses an invented interaction intent instead of choosing one", () => {
    const leaf = [{ id: "a", module: "content.prose", props: { text: "x" } }];
    for (const section of [
      { id: "faq", module: "interaction.accordion", props: { items: [] }, children: [] },
      {
        id: "faq",
        module: "interaction.accordion",
        props: { items: [{ sectionId: "a", label: "A" }], summaryHeadingLevel: 2 },
        children: leaf,
      },
      {
        id: "faq",
        module: "interaction.accordion",
        props: { items: [{ sectionId: "a", label: "A" }], surface: "raised" },
        children: leaf,
      },
      { id: "dialog", module: "interaction.modal", props: { triggerLabel: "Open", title: "T" }, children: leaf },
      { id: "contact", module: "interaction.contact", props: { fields: ["name", "name"] } },
      { id: "contact", module: "interaction.contact", props: { fields: ["phone"] } },
      { id: "contact", module: "interaction.contact", props: { fields: [] } },
      { id: "contact", module: "interaction.contact", props: { action: "https://example.com" } },
    ]) {
      expect(readUnoPageDocument(page(section as Record<string, unknown>)).accepted, String(section.id)).toBe(false);
    }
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
