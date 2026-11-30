/**
 * Foundation Uno — the validated JSON Page section renderer (`UNO-WO-040 / R01`, U04).
 *
 * WHAT THIS IS. One original **server** React component that renders all twenty-two approved module IDs from a document
 * the Page-document contract has already accepted: the four layouts, the eight content modules, the four media modules,
 * the two design treatments and the four interactions. Owned media arrives as an already-resolved, server-built
 * projection; the component never reads a file, opens a socket or builds a URL of its own.
 *
 * PREFLIGHT. The component re-validates the document it is handed before emitting a single node. A document that no
 * longer validates renders **nothing at all**: there is no partial output, no "render what we can" path and no Markdown
 * rescue here. The page component decides *whether* a JSON Page may be served; this component only decides *how* an
 * already accepted document is displayed.
 *
 * SAFETY. Authored text is React text, never HTML: there is no `dangerouslySetInnerHTML`, no Markdown interpretation, no
 * inline style, no authored URL and no authored CSS. A same-document action is a real `<a href="#<section-id>">` whose
 * target the contract has already proved exists. Only the four interactive modules cross into client JavaScript, through
 * the single island: everything else is inert server markup.
 *
 * WHAT THIS IS NOT. It emits no `<main>` and no `<h1>`: the App Router page owns the single `main` landmark and the single
 * Page title, so a document can never produce a second one. It knows nothing about publication, locale, canonical URLs,
 * discovery, analytics or providers.
 *
 * PROVENANCE. Original **Uno-owned** implementation, class **NEW**. The pinned Foundation GEO-03 composer
 * (`fc35a52d6cfc5f114e50470e8286a89916cde801`) was read for semantic structure only in `UNO-WO-037 / R01`. No code, class
 * name, Markdown pipeline, link resolver or Tailwind token is copied: Uno renders inert text, its own `--uno-*` palette,
 * its own same-document anchors and images served by its own bounded media route.
 */
import { createUnoModuleHost } from "./uno-module-host";
import { pageModuleBindings } from "./uno-page-module-bindings";
import { isPageCapabilityId, pageCapabilityFor, type PageCapabilityId } from "../core/modules/page-capabilities";
import type { UnoSectionContact } from "./uno-page-markup";
import type { UnoPageMedia } from "../core/assets/uno-owned-media";
import { readUnoPageDocument, type UnoPageDocument, type UnoSectionNode } from "../core/page-document";
import { UNO_DICTIONARY_REFERENCE, type UnoDictionary } from "../core/i18n/uno-dictionary";

export type { UnoSectionContact } from "./uno-page-markup";

/** One validated document plus the server-resolved media its sections declared. */
export interface UnoPageSectionsProps {
  readonly document: UnoPageDocument;
  readonly media?: UnoPageMedia;
  /** UNO-WO-104 / R01: proven canonical URLs only; this component never computes one. */
  readonly routeHrefs?: ReadonlyMap<string, string>;
  /**
   * `U05`: the server-resolved contact facts. With delivery off (the shipped state) the contact module keeps
   * rendering its inert, honest notice, so "not sent" stays a structural fact rather than a client assumption.
   */
  readonly contact?: UnoSectionContact;
  /**
   * `F4`: the interface copy of the locale this Page is published in.
   *
   * The serving path **always** passes the resolved dictionary; the reference set is the default only for a renderer driven outside that path
   * (a unit test, a preview), so a component can never be rendered with no words at all. That the serving path really does pass it is proved by
   * `verify-f4-locale.mjs`, which asserts a non-English locale renders non-English chrome.
   */
  readonly copy?: UnoDictionary;
}

/** The node shapes a capability registration owns: the catalogued literals and the reserved extension namespace. */
type DispatchedPageNode = Extract<
  UnoSectionNode,
  { readonly module: PageCapabilityId | `extension.${string}` }
>;

/**
 * True for a node this build dispatches through a capability registration.
 *
 * All twenty-two established capabilities are registrations, so this predicate no longer separates migrated from unmigrated
 * work — it separates what the live registry can answer for from what it cannot, and a node it rejects renders nothing.
 */
function isDispatchedPageModule(node: UnoSectionNode): node is DispatchedPageNode {
  return isPageCapabilityId(node.module);
}

/**
 * The Page's registered-capability renderer.
 *
 * It is built once from the live lookup and the fixed binding table: an id answers only while the composition still
 * registers and enables it, so disabling or removing a registration stops the rendering with no legacy fallback.
 */
const renderRegistered = createUnoModuleHost(
  (id) => (isPageCapabilityId(id) ? pageCapabilityFor(id) : undefined),
  pageModuleBindings,
);

/**
 * Render one validated section node through its capability binding.
 *
 * There is no per-module dispatch left: every established capability carries a registration and a binding, so the only
 * decision here is whether the live registry still offers the id. Children are rendered by this same recursion, in authored
 * order, and handed to the binding already rendered — a binding never renders a child itself.
 */
function SectionNode({
  node,
  media,
  routeHrefs,
  contact,
  copy,
}: {
  readonly node: UnoSectionNode;
  readonly media: UnoPageMedia | undefined;
  readonly routeHrefs?: ReadonlyMap<string, string>;
  /** `U05`: the server-resolved contact facts, so a contact module renders what the server proved. */
  readonly contact?: UnoSectionContact;
  readonly copy: UnoDictionary;
}) {
  if (!isDispatchedPageModule(node)) return null;
  const children = ("children" in node ? node.children : []).map((child) => ({
    id: child.id,
    content: (
      <SectionNode key={child.id} contact={contact} copy={copy} media={media} node={child} routeHrefs={routeHrefs} />
    ),
  }));
  return renderRegistered(node.module, node.props, { id: node.id, children }, { media, routeHrefs, contact, copy });
}

/**
 * Render an accepted JSON Page document.
 *
 * The sections are wrapped in one `div` so the App Router page keeps its own `main` and heading structure. An invalid
 * document — which the serving gate should already have refused — renders nothing rather than a partial Page.
 */
export function UnoPageSections({ document, media, routeHrefs, contact, copy }: UnoPageSectionsProps) {
  const words = copy ?? UNO_DICTIONARY_REFERENCE;
  const validated = readUnoPageDocument(document);
  if (!validated.accepted) return null;

  return (
    <div className="uno-json" data-uno-document-version={validated.document.version}>
      {validated.document.sections.map((section) => (
        <SectionNode key={section.id} contact={contact} copy={words} media={media} node={section} routeHrefs={routeHrefs} />
      ))}
    </div>
  );
}
