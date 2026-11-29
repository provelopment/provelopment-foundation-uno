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
 * WHAT IT IS NOT. It does not own routing, publication, the Page document or the built-in section renderer. It exists
 * so an added module can be rendered without editing the built-in switch, which is what module extensibility means
 * in practice.
 */
import type { ReactNode } from "react";

import { isCapabilityId, type UnoModuleRegistry } from "../core/modules/module-registry";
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

/** What one renderer receives: the descriptor that admitted it, its validated props and its rendered subtree. */
export interface UnoModuleRendererInput {
  readonly renderKey: string;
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
 * Create a host bound to one registry and one binding table.
 *
 * The binding table is a frozen record keyed by `renderKey`, so a module cannot be rendered by guessing an id, and
 * two descriptors cannot share one renderer unless the composition says so explicitly.
 */
export function createUnoModuleHost(
  registry: UnoModuleRegistry,
  bindings: Readonly<Record<string, UnoModuleRenderer>>,
): UnoModuleHost {
  return function renderModule(id, input, section, context) {
    const descriptor = isCapabilityId(id) && registry.isEnabled(id) ? registry.get(id) : undefined;
    if (descriptor === undefined) return null;
    const renderer = Object.hasOwn(bindings, descriptor.renderKey) ? bindings[descriptor.renderKey] : undefined;
    if (renderer === undefined) return null;
    const validated = registry.validate(descriptor.id, input);
    if (!validated.ok) return null;
    return renderer({
      renderKey: descriptor.renderKey,
      props: validated.props,
      ...(section === undefined ? {} : { section }),
      ...(context === undefined ? {} : { context }),
    });
  };
}

/**
 * Create a host for nodes the document walker has already validated.
 *
 * The Page renderer has just re-read the whole document through the same contract table, so every node it holds is
 * accepted output: re-validating one node in isolation would lose the document context (the heading outline, for one)
 * and could only weaken the decision. This host therefore answers one question — is this id admitted by the live
 * registry, and is it bound — and renders exactly what it was handed. An unregistered, disabled or unbound id renders
 * nothing, never a placeholder and never a legacy fallback.
 */
export function createUnoValidatedModuleHost(
  lookup: PageCapabilityLookup,
  bindings: Readonly<Record<string, UnoModuleRenderer>>,
): UnoModuleHost {
  return function renderValidatedModule(id, input, section, context) {
    if (lookup(id) === undefined) return null;
    const renderer = Object.hasOwn(bindings, id) ? bindings[id] : undefined;
    if (renderer === undefined) return null;
    return renderer({
      renderKey: id,
      props: input,
      ...(section === undefined ? {} : { section }),
      ...(context === undefined ? {} : { context }),
    });
  };
}
