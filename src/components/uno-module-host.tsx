/**
 * Foundation Uno — the module renderer host (`U02`, strengthened).
 *
 * WHAT THIS IS. The one bridge between the framework-free registry and React. A host is created from a registry and
 * a binding table (render key → renderer), and it renders exactly one module: the one whose id is enabled and whose
 * render key has a binding.
 *
 * FAIL-CLOSED. A disabled module, an unknown id, an unbound render key and refused props all render nothing at all
 * — never a placeholder, never partial markup, never a thrown error that would become an error page.
 *
 * WHAT IT IS NOT. It does not own routing, publication, the Page document or the section tree. It exists so an added
 * module can be rendered without editing any other module, which is what module extensibility means in practice.
 */
import type { ReactNode } from "react";

import type { PageCapabilityLookup } from "../core/modules/page-capabilities";

/** One already-rendered child: its authored id and its rendered content, in document order. */
export interface UnoModuleChildRender {
  readonly id: string;
  readonly content: ReactNode;
}

/** The subtree the walker already validated and rendered, handed to a binding so it never recurses itself. */
export interface UnoModuleSectionRender {
  readonly id: string;
  readonly children: readonly UnoModuleChildRender[];
}

/** What one renderer receives: its validated props, the rendered subtree and the server facts it may consult. */
export interface UnoModuleRendererInput {
  readonly props: unknown;
  /** The node's own id and its rendered children. Absent only for a childless render exercise. */
  readonly section?: UnoModuleSectionRender;
  /** Server facts the binding needs (resolved media, proven route hrefs, contact facts). Opaque to the host. */
  readonly context?: unknown;
}

/** A renderer. A plain function, so nothing here depends on a component convention. */
export type UnoModuleRenderer = (input: UnoModuleRendererInput) => ReactNode;

/** The host: render one module by id, or nothing. */
export type UnoModuleHost = (
  id: string,
  input: unknown,
  section?: UnoModuleSectionRender,
  context?: unknown,
) => ReactNode | null;


/**
 * Create the Page renderer host: one live lookup, one binding table, one rendering decision.
 *
 * The Page renderer has just re-read the whole document through the same contract table, so every node it holds is accepted
 * output: re-validating one node in isolation would lose the document context (the heading outline, for one) and could only
 * weaken the decision. This host therefore answers one question — is this id admitted by the live registry, and is it bound
 * — and renders exactly what it was handed. An unregistered, disabled or unbound id renders nothing, never a placeholder
 * and never a legacy fallback.
 *
 * There is deliberately one host, not two: a second, registry-keyed host with its own props path would be a competing
 * authority for the same decision, and the Page contract's reader is the only place props are validated.
 */
export function createUnoModuleHost(
  lookup: PageCapabilityLookup,
  bindings: Readonly<Record<string, UnoModuleRenderer>>,
): UnoModuleHost {
  return function renderModule(id, input, section, context) {
    if (lookup(id) === undefined) return null;
    const renderer = Object.hasOwn(bindings, id) ? bindings[id] : undefined;
    if (renderer === undefined) return null;
    return renderer({
      props: input,
      ...(section === undefined ? {} : { section }),
      ...(context === undefined ? {} : { context }),
    });
  };
}
