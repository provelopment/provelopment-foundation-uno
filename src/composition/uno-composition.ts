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
import { isCapabilityId, type UnoModuleRegistry } from "../core/modules/module-registry";
import { isCataloguedPageId, pageCapabilityFor, pageModuleRegistry } from "../core/modules/page-capabilities";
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
 * Used by the serving path as the renderer admission check: a Page whose document names a module this composition does
 * not enable is not served, rather than rendered partially. A registered capability answers through its registration —
 * so a composed extension is admitted, a disabled one is refused, and a catalogued capability that lost its registration
 * is refused rather than served without a renderer. With the full vocabulary registered the answer is otherwise always
 * true for a valid document.
 */
export function unoPageModulesAdmitted(sections: unknown): boolean {
  for (const id of collectUnoModuleIds(sections)) {
    if (pageCapabilityFor(id) !== undefined) continue;
    if (isCataloguedPageId(id)) return false;
    if (!isCapabilityId(id) || !unoComposition.isEnabled(id)) return false;
  }
  return true;
}
