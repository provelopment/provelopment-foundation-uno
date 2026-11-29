/**
 * `layout.grid` through the module framework: one capability, three authored shapes, no legacy path.
 *
 * What matters here is that the *registered* capability decides the tree and the markup. The ordinary grid keeps typed
 * children and its native presentations; the cards and features representations keep their own content, bounds and
 * refusal reasons; and removing or disabling the registration refuses the Page instead of selecting the branch the
 * migration retired.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { UnoPageSections } from "../../src/components/uno-page-sections";
import { LAYOUT_GRID_CAPABILITY } from "../../src/core/modules/builtin/layout-grid";
import { pageModuleRegistry } from "../../src/core/modules/page-capabilities";
import { readUnoPageDocument, type UnoPageDocument } from "../../src/core/page-document";

/** Render one document exactly as the page component would. */
function render(document: unknown): string {
  return renderToStaticMarkup(createElement(UnoPageSections, { document: document as UnoPageDocument }));
}

/** One Page envelope around the given sections. */
function page(...sections: Record<string, unknown>[]): Record<string, unknown> {
  return { version: 1, title: "Grid migration", sections };
}

/** The ordinary grid, with a list semantic and one authored child. */
const ORDINARY = page({
  id: "grid",
  module: "layout.grid",
  props: { columns: 2, itemSemantics: "list", ratio: "start-wide" },
  children: [{ id: "cell", module: "content.prose", props: { text: "One cell." } }],
});

describe("layout.grid on the registered path", () => {
  it("is the same implementation the registry carries", () => {
    const descriptor = pageModuleRegistry().get("layout.grid");
    expect(descriptor?.pageContract).toBe(LAYOUT_GRID_CAPABILITY);
    expect(descriptor?.pageContract?.id).toBe("layout.grid");
  });

  it("accepts all three shapes and renders each with its own presentation", () => {
    const ordinary = readUnoPageDocument(ORDINARY);
    expect(ordinary.accepted).toBe(true);
    if (ordinary.accepted) {
      const node = ordinary.document.sections[0];
      expect(node?.module).toBe("layout.grid");
      expect(node?.props).toEqual({ columns: 2, itemSemantics: "list", ratio: "start-wide" });
      expect(node !== undefined && "children" in node ? node.children.length : -1).toBe(1);
    }
    const listMarkup = render(ORDINARY);
    expect(listMarkup).toContain(
      '<ul class="uno-json-grid" data-uno-columns="2" data-uno-item-semantics="list" data-uno-ratio="start-wide" id="grid" role="list">',
    );
    expect(listMarkup).toContain('<li class="uno-json-cell" data-uno-cell-id="cell">');
    expect(listMarkup).toContain("One cell.");

    const article = page({
      id: "grid",
      module: "layout.grid",
      props: { columns: 2, itemSemantics: "article" },
      children: [{ id: "cell", module: "content.prose", props: { text: "Article cell." } }],
    });
    expect(render(article)).toContain('<article class="uno-json-card" data-uno-card-id="cell">');

    const cards = page({
      id: "cards",
      module: "layout.grid",
      props: { cards: [{ title: "Owned", meta: "Meta", body: "Body." }], columns: 3, heading: "Cards", level: 2 },
    });
    const cardsAccepted = readUnoPageDocument(cards);
    expect(cardsAccepted.accepted).toBe(true);
    if (cardsAccepted.accepted) {
      const node = cardsAccepted.document.sections[0];
      // Authored childlessness is preserved: no children key was authored, and the empty list never serializes.
      expect(JSON.stringify(node)).not.toContain("children");
    }
    const cardsMarkup = render(cards);
    expect(cardsMarkup).toContain('<div class="uno-json-cards-section" id="cards">');
    expect(cardsMarkup).toContain('<h2 class="uno-json-heading" id="cards-heading">Cards</h2>');
    expect(cardsMarkup).toContain('<ul class="uno-json-cards" data-uno-columns="3" id="cards-list" role="list">');

    const features = page({
      id: "features",
      module: "layout.grid",
      props: { features: [{ title: "Icon-led" }] },
    });
    expect(readUnoPageDocument(features).accepted).toBe(true);
    expect(render(features)).toContain('<div class="uno-json-features-section" id="features">');
    expect(render(features)).toContain('<h2 class="uno-json-feature-title">Icon-led</h2>');
  });

  it("refuses the shapes the retired branch refused, with the same reasons", () => {
    const children = [{ id: "cell", module: "content.prose", props: { text: "Cell." } }];
    expect(readUnoPageDocument(page({ id: "g", module: "layout.grid", props: { columns: 5 }, children }))).toEqual({
      accepted: false,
      reason: "document:invalid-props",
    });
    // An owned-content grid that also declares children is a crossed shape, refused at the node's key set.
    expect(
      readUnoPageDocument(page({ id: "g", module: "layout.grid", props: { cards: [{ title: "A" }] }, children: [] })),
    ).toEqual({ accepted: false, reason: "document:invalid-section" });
    // An unsafe card action is the shared classifier's refusal, not a generic props refusal.
    expect(
      readUnoPageDocument(
        page({
          id: "g",
          module: "layout.grid",
          props: { cards: [{ title: "A", action: { label: "Go", href: "javascript:alert(1)" } }] },
        }),
      ),
    ).toEqual({ accepted: false, reason: "document:unsafe-link" });
    // An authored heading that skips a level is the document's outline rule, applied to the capability's heading.
    expect(
      readUnoPageDocument(
        page({ id: "g", module: "layout.grid", props: { cards: [{ title: "A" }], heading: "Deep", level: 5 } }),
      ),
    ).toEqual({ accepted: false, reason: "document:heading-order" });
    // Raw markup in a declared-Markdown card body is the document's own unsafe-text refusal.
    expect(
      readUnoPageDocument(
        page({
          id: "g",
          module: "layout.grid",
          props: { cards: [{ title: "A", body: "<script>x</script>", bodyMarkdown: true }] },
        }),
      ),
    ).toEqual({ accepted: false, reason: "document:unsafe-text" });
  });

  it("refuses the Page when the registration is disabled or removed, and restores it exactly", () => {
    const registry = pageModuleRegistry();
    const original = registry.get("layout.grid");
    expect(original).toBeDefined();
    const markup = render(ORDINARY);

    expect(registry.disable("layout.grid").ok).toBe(true);
    try {
      expect(readUnoPageDocument(ORDINARY)).toEqual({ accepted: false, reason: "document:renderer-unavailable" });
      expect(render(ORDINARY)).toBe("");
    } finally {
      expect(registry.enable("layout.grid").ok).toBe(true);
    }
    expect(render(ORDINARY)).toBe(markup);

    expect(registry.remove("layout.grid").ok).toBe(true);
    try {
      expect(readUnoPageDocument(ORDINARY)).toEqual({ accepted: false, reason: "document:renderer-unavailable" });
      expect(render(ORDINARY)).toBe("");
    } finally {
      if (original !== undefined) expect(registry.register(original).ok).toBe(true);
    }
    expect(render(ORDINARY)).toBe(markup);
  });
});
