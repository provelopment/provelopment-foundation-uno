/**
 * Foundation Uno — a context choice is the activation (`OWNER-LIVE-02`).
 *
 * WHAT THIS PROVES. The header's four context selectors no longer need an adjacent submission button: choosing an option commits the form, the
 * form itself is unchanged, and a no-script client still gets an explicit control. The suite is written against the component's own output and
 * against the shipped script text, not against a copy of either:
 *
 *  - a dropdown carries the commit-on-change contract and the served value it was rendered with;
 *  - the only submit control in the row is the one inside `<noscript>`, so a scripted client renders no redundant button;
 *  - exactly one script is emitted, and only where a dropdown exists — a row of stated values carries no mechanism at all;
 *  - the shipped listener submits on a *changed* value and never on an unchanged one, which is the "open and dismiss does nothing" property;
 *  - installing it twice adds no second listener, so one document cannot submit a choice twice.
 *
 * WHAT IT DOES NOT DO. It is not a browser: real pointer, keyboard, navigation and no-script behaviour is proved separately against the running
 * build. Nothing here asserts a demo Site, a Page id or a locale — every value is supplied by the test itself.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { UnoContextSelectorPlan } from "../../src/application/plan-uno-context-choices";
import { UNO_CONTEXT_COMMIT_ON_CHANGE, UnoCommitOnChange, UnoSiteContext } from "../../src/components/uno-site-shell";
import { UNO_DICTIONARY_REFERENCE, type UnoDictionary } from "../../src/core/i18n/uno-dictionary";

// The complete reference catalogue, so the component's own words are the test's words on either lineage: a neutral starter may omit the optional
// selector names, and this proof is about the markup contract rather than which words a particular installation authored.
const copy = UNO_DICTIONARY_REFERENCE as unknown as UnoDictionary;

/** One dropdown over two proved destinations, in the served state the planner produces. */
const dropdown = (): UnoContextSelectorPlan => ({
  key: "site",
  visible: true,
  kind: "select",
  currentLabel: "First Site",
  currentValue: "/first/en-001",
  options: [
    { value: "/first/en-001", label: "First Site", current: true },
    { value: "/second/en-001", label: "Second Site", current: false },
  ],
});

/** One stated value: exactly one eligible choice, so no control is rendered at all. */
const stated = (): UnoContextSelectorPlan => ({
  key: "page",
  visible: true,
  kind: "static",
  currentLabel: "Home",
  currentValue: "/first/en-001",
  options: [{ value: "/first/en-001", label: "Home", current: true }],
});

const render = (selectors: readonly UnoContextSelectorPlan[]): string =>
  renderToStaticMarkup(<UnoSiteContext copy={copy} selectors={selectors} />);

/** The header's one commit-on-change script, rendered by the component that owns every dropdown. */
const renderScript = (active: boolean): string => renderToStaticMarkup(<UnoCommitOnChange active={active} />);

/** Everything outside the no-script fallback, which is the only place a submit control may appear. */
const withoutNoScript = (markup: string): string => markup.replace(/<noscript>[\s\S]*?<\/noscript>/gu, "");


/** A fake document with just enough surface for the shipped listener: a root element and the one event it registers. */
function fakeDocument() {
  const attributes = new Set<string>();
  const listeners: ((event: { readonly target: unknown }) => void)[] = [];
  const document = {
    documentElement: {
      hasAttribute: (name: string) => attributes.has(name),
      setAttribute: (name: string) => {
        attributes.add(name);
      },
    },
    addEventListener: (type: string, listener: (event: { readonly target: unknown }) => void) => {
      if (type === "change") listeners.push(listener);
    },
  };
  return {
    document,
    installed: () => attributes.has("data-uno-commit-on-change-installed"),
    dispatch: (target: unknown) => {
      for (const listener of listeners) listener({ target });
    },
    listenerCount: () => listeners.length,
  };
}

/** One select as the browser presents it: the contract attribute, the served value, and its owning form. */
function fakeSelect(value: string, served: string) {
  const submissions: string[] = [];
  return {
    submissions,
    select: {
      tagName: "SELECT",
      value,
      hasAttribute: (name: string) => name === "data-uno-commit-on-change",
      getAttribute: (name: string) => (name === "data-uno-committed-value" ? served : null),
      form: { requestSubmit: () => submissions.push(value) },
    },
  };
}

/** Run the shipped text itself, not a re-implementation: its only ambient dependency is the document it is given. */
const runScript = (document: unknown): void => {
  const execute = new Function("document", UNO_CONTEXT_COMMIT_ON_CHANGE) as (document: unknown) => void;
  execute(document);
};

describe("the context selector commits its own choice", () => {
  it("renders the served value as the commit baseline the script compares against", () => {
    const markup = render([dropdown()]);
    expect(markup).toContain('class="uno-context__form"');
    expect(markup).toContain('action="/uno-context"');
    expect(markup).toContain('method="post"');
    expect(markup).toContain('name="target"');
    expect(markup).toContain('data-uno-commit-on-change=""');
    expect(markup).toContain('data-uno-committed-value="/first/en-001"');
    expect(markup).toContain('<option value="/second/en-001">Second Site</option>');
  });

  it("carries no submit control outside the no-script fallback", () => {
    const markup = render([dropdown()]);
    expect(markup).toContain("<noscript>");
    expect(markup).toContain('class="uno-context__go"');
    const scripted = withoutNoScript(markup);
    expect(scripted).not.toContain("uno-context__go");
    expect(scripted).not.toContain('type="submit"');
    // No inline handler either: the mechanism is one document-level listener, not an attribute per control.
    expect(markup).not.toContain("onchange");
    expect(markup).not.toContain("onChange");
  });

  it("applies the same contract to a Language dropdown, so every applicable selector behaves alike", () => {
    const markup = render([
      { ...dropdown(), key: "language", currentLabel: "English", currentValue: "/en-001", options: [
        { value: "/en-001", label: "English", current: true },
        { value: "/de-de", label: "Deutsch", current: false },
      ] },
    ]);
    expect(markup).toContain('id="uno-context-language"');
    expect(markup).toContain('data-uno-commit-on-change=""');
    expect(markup).toContain('data-uno-committed-value="/en-001"');
    expect(withoutNoScript(markup)).not.toContain('type="submit"');
  });

  it("renders the one script once, and only where the header owns a dropdown", () => {
    // `OWNER-LIVE-03`: the script moved from the context row to the header, which owns the context selectors and both choosers. One tag, one
    // delegated listener per document — a row of stated values still carries no mechanism at all.
    expect(render([dropdown()])).not.toContain("<script>");
    expect(renderScript(true).match(/<script>/gu)?.length ?? 0).toBe(1);
    expect(renderScript(false)).not.toContain("<script>");
    const statedOnly = render([stated()]);
    expect(statedOnly).not.toContain("<select");
    expect(statedOnly).not.toContain("<form");
  });

  it("hides only the Facet, Site and Page captions while keeping each control's programmatic name", () => {
    // `OWNER-LIVE-03` §1: the three captions are visually hidden but stay the label's text (and the no-script control's name); Language keeps its
    // visible caption wherever it is offered.
    const markup = render([
      { ...dropdown(), key: "facet", currentLabel: "Uno Project", currentValue: "/project/en-001" },
      { ...dropdown(), key: "page", currentLabel: "Home", currentValue: "/en-001" },
      { ...dropdown(), key: "language", currentLabel: "English", currentValue: "/en-001" },
    ]);
    expect(markup).toContain('<label class="uno-context__label uno-visually-hidden" for="uno-context-facet">Facet</label>');
    expect(markup).toContain('<label class="uno-context__label uno-visually-hidden" for="uno-context-page">Page</label>');
    expect(markup).toContain('<label class="uno-context__label" for="uno-context-language">Language</label>');
    // A stated value keeps its caption programmatically (visually hidden) and its value visible.
    const statedMarkup = render([{ ...stated(), key: "site" }]);
    expect(statedMarkup).toContain('class="uno-context__label uno-visually-hidden">Site</span>');
    expect(statedMarkup).toContain('<span class="uno-context__current">Home</span>');
  });

  it("submits a changed value and never an unchanged one", () => {
    const page = fakeDocument();
    runScript(page.document);
    expect(page.installed()).toBe(true);
    expect(page.listenerCount()).toBe(1);

    const unchanged = fakeSelect("/first/en-001", "/first/en-001");
    page.dispatch(unchanged.select);
    expect(unchanged.submissions).toEqual([]);

    const changed = fakeSelect("/second/en-001", "/first/en-001");
    page.dispatch(changed.select);
    expect(changed.submissions).toEqual(["/second/en-001"]);

    // A control that does not opt in is untouched, so the mechanism cannot leak onto another form.
    const foreign = fakeSelect("/elsewhere", "/somewhere-else");
    foreign.select.hasAttribute = () => false;
    page.dispatch(foreign.select);
    expect(foreign.submissions).toEqual([]);
  });

  it("installs once per document even when the script is present more than once", () => {
    const page = fakeDocument();
    runScript(page.document);
    runScript(page.document);
    expect(page.listenerCount()).toBe(1);

    const changed = fakeSelect("/second/en-001", "/first/en-001");
    page.dispatch(changed.select);
    expect(changed.submissions).toEqual(["/second/en-001"]);
  });
});
