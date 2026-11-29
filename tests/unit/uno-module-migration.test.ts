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

/** The twelve capabilities this migration moved onto the framework. */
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
  it("is catalogued, bound exactly once, and leaves the ten remaining capabilities on the legacy path", () => {
    expect([...PAGE_CAPABILITY_IDS].sort()).toEqual([...MIGRATED].sort());
    for (const id of MIGRATED) {
      expect(pageCapabilityFor(id), id).toBeDefined();
      expect(pageModuleBindings[id], id).toBeTypeOf("function");
      expect(pageModuleRegistry().get(id as never)?.pageContract, id).toBe(pageCapabilityFor(id));
    }
    // The registry still holds all twenty-two: migrating an implementation never changes what a build enables.
    expect(pageModuleRegistry().enabled()).toHaveLength(22);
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
