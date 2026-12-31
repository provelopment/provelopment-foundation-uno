/**
 * Foundation Uno — the sole client island's server-rendered contract (`UNO-WO-040 / R01`, U04).
 *
 * These tests render the island on the server and assert the accessibility semantics a browser then operates on: the
 * tab/panel relationship and roving tab stop, the dialog's trigger/title/close wiring, and the carousel's truthful
 * current item. Event-driven behaviour itself is proven in a real browser, not here.
 */
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";

import {
  UnoCarouselIsland,
  UnoContactForm,
  UnoModalIsland,
  UnoTabsIsland,
} from "../../src/components/uno-interaction-island";
import type { UnoDictionary } from "../../src/core/i18n/uno-dictionary";
import { pageModuleBindings } from "../../src/components/uno-page-module-bindings";
import { UNO_DICTIONARY_REFERENCE } from "../../src/core/i18n/uno-dictionary";

describe("UnoTabsIsland", () => {
  const markup = renderToStaticMarkup(
    <UnoTabsIsland
      id="tabs"
      label="Sections"
      tabs={[
        { sectionId: "panel-a", label: "Alpha" },
        { sectionId: "panel-b", label: "Beta" },
      ]}
      panels={[<p key="a">Alpha body</p>, <p key="b">Beta body</p>]}
    />,
  );

  it("renders one labelled tablist with a single roving tab stop", () => {
    expect(markup).toContain('role="tablist"');
    expect(markup).toContain('aria-label="Sections"');
    expect(markup).toContain('role="tab"');
    // The first tab is selected and is the only one in the tab order; the second is present but not a tab stop.
    expect(markup).toContain('aria-selected="true"');
    expect(markup).toContain('aria-selected="false"');
    expect(markup).toContain('tabindex="0"');
    expect(markup).toContain('tabindex="-1"');
    expect(markup).toContain('data-uno-active="true"');
  });

  it("wires every tab to its own panel and hides the inactive panel", () => {
    expect(markup).toContain('aria-controls="tabs-panel-panel-a"');
    expect(markup).toContain('id="tabs-tab-panel-a"');
    expect(markup).toContain('aria-labelledby="tabs-tab-panel-a"');
    expect(markup).toContain('role="tabpanel"');
    // Exactly one panel is visible; the other carries `hidden`, so it leaves the tab order and the a11y tree.
    expect(markup.match(/hidden=""/gu)?.length).toBe(1);
  });
});

describe("UnoModalIsland", () => {
  const markup = renderToStaticMarkup(
    <UnoModalIsland closeLabel="Close" id="modal" title="Details" triggerLabel="Open details">
      <p>Dialog body</p>
    </UnoModalIsland>,
  );

  it("renders a real dialog with an explicit trigger, title and close control", () => {
    expect(markup).toContain("<dialog");
    expect(markup).toContain('aria-haspopup="dialog"');
    expect(markup).toContain("Open details");
    expect(markup).toContain("Close");
    // The accessible name comes from `aria-labelledby` on a plain element, so no heading enters the outline.
    expect(markup).toMatch(/aria-labelledby="[^"]+"/u);
    expect(markup).not.toContain("<h2");
    // A closed dialog is `display: none` by the platform, and it is never opened in the server payload.
    expect(markup).not.toContain("open=");
  });
});

describe("UnoCarouselIsland", () => {
  it("states the truthful first item and offers both controls, in the words it was given", () => {
    const markup = renderToStaticMarkup(
      <UnoCarouselIsland
        count={3}
        id="carousel"
        items={[<p key="1">One</p>, <p key="2">Two</p>, <p key="3">Three</p>]}
        label="Selected work"
        nextLabel="Next image"
        positions={["Image 1 of 3", "Image 2 of 3", "Image 3 of 3"]}
        previousLabel="Previous image"
        roleDescription="carousel"
      />,
    );
    expect(markup).toContain('aria-roledescription="carousel"');
    expect(markup).toContain('aria-label="Selected work"');
    expect(markup).toContain("Image 1 of 3");
    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain('aria-label="Previous image"');
    expect(markup).toContain('aria-label="Next image"');
    // Exactly one item is on stage: the counter can never announce more than is present.
    expect(markup).toContain("One");
    expect(markup).not.toContain("Two");
  });

  // `F6.13`: the same control in another language, from announcements the *server* formatted out of the served dictionary's own template.
  // The component holds no English of its own and formats nothing, so a translated sentence reaches the visitor exactly as authored — even
  // one that repeats a placeholder.
  it("announces the position in the served locale, in finished sentences the server formatted", () => {
    const markup = renderToStaticMarkup(
      <UnoCarouselIsland
        count={2}
        id="carousel"
        items={[<p key="1">Eins</p>, <p key="2">Zwei</p>]}
        label="Zwei Beispielbilder"
        nextLabel="Nächstes Bild"
        positions={["Bild 1 von 2 — das 1. Bild", "Bild 2 von 2 — das 2. Bild"]}
        previousLabel="Vorheriges Bild"
        roleDescription="Karussell"
      />,
    );
    expect(markup).toContain("Bild 1 von 2 — das 1. Bild");
    expect(markup).toContain('aria-roledescription="Karussell"');
    expect(markup).toContain('aria-label="Vorheriges Bild"');
    expect(markup).not.toContain("Image");
    expect(markup).not.toContain("{index}");
  });

  it("renders nothing when the item count does not match", () => {
    const markup = renderToStaticMarkup(
      <UnoCarouselIsland
        count={3}
        id="broken"
        items={[<p key="1">One</p>]}
        label="Broken"
        nextLabel="Next image"
        positions={["Image 1 of 3", "Image 2 of 3", "Image 3 of 3"]}
        previousLabel="Previous image"
        roleDescription="carousel"
      />,
    );
    expect(markup).toBe("");
  });

  // A server that hands over fewer announcements than slides is a composition defect, not something to guess at: the island says nothing
  // rather than announcing a position it does not have.
  it("renders nothing when the announcements do not match the slides", () => {
    const markup = renderToStaticMarkup(
      <UnoCarouselIsland
        count={2}
        id="short"
        items={[<p key="1">One</p>, <p key="2">Two</p>]}
        label="Short"
        nextLabel="Next image"
        positions={["Image 1 of 2"]}
        previousLabel="Previous image"
        roleDescription="carousel"
      />,
    );
    expect(markup).toBe("");
  });
});

/**
 * `OWNER-LIVE-07`: one Contact Page per Site, and one client mount per Page.
 *
 * Every Site's Contact Page authors the same Section id, so the binding is rendered for the same id on several addresses at
 * once. The React key is what tells the reconciler those are different forms; without it a client navigation between two
 * Contact Pages kept the first Page's typed values and its delivery announcement. This proves the key is derived from the
 * *served* address and the Site, and that a Page the policy does not authorise still renders the honest notice instead.
 */
describe("the interaction.contact binding", () => {
  const props = {
    heading: "Send an enquiry",
    description: "Four fields and no account. Nothing is stored by this page.",
    fields: ["name", "email", "subject", "message"],
    submitLabel: "Send enquiry",
  };

  const contact = (overrides: Record<string, unknown> = {}) => ({
    siteId: "site-one",
    applicationLinks: new Map<string, string>(),
    formRef: "contact-enquiry",
    formFields: ["name", "email", "subject", "message"],
    formEnabled: true,
    formAuthorized: true,
    placement: "authorized",
    transport: "offline",
    routePath: "/prefix-1/en-001/contact",
    localeTag: "en-001",
    ...overrides,
  });

  const render = (overrides: Record<string, unknown> = {}) =>
    pageModuleBindings["interaction.contact"]?.({
      props,
      section: { id: "contact-enquiry", children: [] },
      context: { copy: UNO_DICTIONARY_REFERENCE, contact: contact(overrides) },
    }) as ReactElement;

  /** The first keyed element in the binding's output: the form itself, not the Section around it. */
  const keyedChild = (element: ReactElement): ReactElement | undefined => {
    let found: ReactElement | undefined;
    const walk = (node: unknown): void => {
      if (found !== undefined) return;
      if (Array.isArray(node)) {
        for (const item of node) walk(item);
        return;
      }
      if (typeof node !== "object" || node === null) return;
      const candidate = node as ReactElement & { readonly props?: { readonly children?: unknown } };
      if (candidate.key !== null && candidate.key !== undefined) {
        found = candidate;
        return;
      }
      walk(candidate.props?.children);
    };
    walk(element);
    return found;
  };

  it("keys the form on the served Page and the Site, so two Contact Pages are two mounts", () => {
    const first = render();
    const second = render({ routePath: "/prefix-2/en-gb/contact", siteId: "site-two" });
    expect(keyedChild(first)?.key).toBe("site-one:/prefix-1/en-001/contact:contact-enquiry");
    expect(keyedChild(second)?.key).toBe("site-two:/prefix-2/en-gb/contact:contact-enquiry");
    expect(keyedChild(second)?.key).not.toBe(keyedChild(first)?.key);
    expect(renderToStaticMarkup(first)).toContain("uno-contact-form");
  });

  it("renders the honest notice, and no form, when the policy does not authorise this Page", () => {
    const markup = renderToStaticMarkup(render({ formAuthorized: false, placement: "unauthorized" }));
    expect(markup).toContain("uno-json-contact-status");
    expect(markup).not.toContain("uno-contact-form");
  });
});


/**
 * `OWNER-LIVE-08` AC4 — the anti-spam trap is present in the posted form and absent from what a person perceives.
 *
 * WHY THIS IS A RENDERED CONTRACT. The defect was that the trap was *visible and clickable*: the markup alone therefore has
 * to carry the platform-level removal (`inert`, `aria-hidden`, `tabIndex=-1`) and the stylesheet has to take the wrapper out
 * of flow. Real geometry, pointer hit-testing and the Tab order are proved in Chromium by `verify-u05-enabled-states.mjs`;
 * here the served payload must not be able to regress either half.
 */
describe("UnoContactForm — the trap a person never fills in", () => {
  const render = (copy: UnoDictionary) =>
    renderToStaticMarkup(
      <UnoContactForm
        copy={copy}
        fields={["name", "email", "subject", "message"]}
        formRef="enquiry"
        page="/prefix-1/contact"
        siteId="site-one"
        submitLabel="Send"
      />,
    );

  const markup = render(UNO_DICTIONARY_REFERENCE as unknown as UnoDictionary);

  it("keeps the trap in the payload so the posted body still carries it", () => {
    expect(markup).toContain('class="uno-contact-honeypot"');
    expect(markup).toContain('name="website"');
    expect(markup).toContain('id="uno-contact-form-enquiry-website"');
  });

  it("removes the trap from the pointer, the tab order and the accessibility tree", () => {
    expect(markup).toMatch(/<div[^>]*aria-hidden="true"[^>]*class="uno-contact-honeypot"[^>]*inert/u);
    expect(markup).toContain('tabindex="-1"');
    // React keeps the authored camel-case attribute name in the served markup.
    expect(markup).toMatch(/autocomplete="off"|autoComplete="off"/u);
  });

  it("labels the trap with the served dictionary's own word rather than a literal", () => {
    // A dictionary that names the trap differently must reach the markup: the label is copy, not a constant in the island.
    const renamed = { ...UNO_DICTIONARY_REFERENCE, "contact.honeypot": "Leave this empty" } as unknown as UnoDictionary;
    const renamedMarkup = render(renamed);
    expect(renamedMarkup).toContain(">Leave this empty<");
    expect(renamedMarkup).not.toContain(">Website<");
  });
});

