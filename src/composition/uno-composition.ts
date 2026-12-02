/**
 * Foundation Uno — the composition root.
 *
 * WHAT THIS IS. The one place that decides which modules this build enables. It is deliberately thin: it registers
 * the approved capability vocabulary, exposes the page-admission check the serving path uses, and nothing else. It
 * owns no business rule, no rendering, no transport and no request handling.
 *
 * WHY A COMPOSITION ROOT. Dependencies point inward everywhere else. A module does not know whether it is enabled,
 * an adapter does not know who calls it, and the serving path does not know how a module is built. Only this file
 * puts them together, so "which modules exist in this build" has exactly one answer a reviewer can read.
 */
import type { UnoModuleRegistry } from "../core/modules/module-registry";
import type { PageCapabilityLookup } from "../core/modules/page-capabilities";
import { pageCapabilityFor, pageModuleRegistry } from "../core/modules/page-capabilities";
import { composeUnoPageExtensions } from "./uno-page-extensions";

/**
 * Compose this build's modules.
 *
 * The approved vocabulary is registered in full, exactly as before, and any verification extension the environment asks
 * for is registered beside it. The result is the live registry, so a caller observes the same composition the reader and
 * the renderer consult.
 */
export function createUnoComposition(): UnoModuleRegistry {
  composeUnoPageExtensions(
    process.env.UNO_BUILD_VERIFICATION_EXTENSIONS ?? "",
    process.env.UNO_BUILD_VERIFICATION_DISABLED ?? "",
  );
  return pageModuleRegistry();
}

/** The production composition, built once per process at import time. */
export const unoComposition: UnoModuleRegistry = createUnoComposition();

/** Collect every module id a validated section tree declares, in document order. */
export function collectUnoModuleIds(sections: unknown, into: string[] = []): readonly string[] {
  if (!Array.isArray(sections)) return into;
  for (const section of sections) {
    if (typeof section !== "object" || section === null) continue;
    const record = section as { readonly module?: unknown; readonly children?: unknown };
    if (typeof record.module === "string") into.push(record.module);
    if (Array.isArray(record.children)) collectUnoModuleIds(record.children, into);
  }
  return into;
}

/**
 * True when this build enables every module one Page declares.
 *
 * Used by the serving path as the renderer admission check: a Page whose document names a module this composition does not
 * enable is not served, rather than rendered partially. There is exactly one admission rule — the live lookup — so an
 * unknown id, a catalogued capability that lost its registration, a disabled capability, a capability whose declared
 * prerequisite is unavailable, and a disabled or removed extension are all refused by the same answer. A caller may pass
 * its own lookup (a verification registry, for one) and still receives that same rule, because the lookup *is* the rule:
 * there is no second prerequisite check to drift from it.
 */
export function unoPageModulesAdmitted(
  sections: unknown,
  lookup: PageCapabilityLookup = pageCapabilityFor,
): boolean {
  return collectUnoModuleIds(sections).every((id) => lookup(id) !== undefined);
}
