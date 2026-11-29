/**
 * Foundation Uno — the Page capability catalog and its registrations (registry inversion step 2).
 *
 * WHAT THIS IS. The one place that knows which capabilities this build implements *operationally* — a props reader, a
 * subtree policy and a renderer binding — as opposed to which capability ids the vocabulary approves. The vocabulary is
 * `capability-registry.ts` and stays closed at twenty-two; this file says which of those ids are dispatched through the
 * module contract, and it is the only place an implementation is attached to an id.
 *
 * OWNERSHIP IS INDEPENDENT OF AVAILABILITY. `layout.stack` and `layout.grid` are *catalogued*: the reader must never fall
 * back to legacy dispatch for them, so removing or disabling one makes the Page refuse rather than quietly reverting to
 * the branch it replaced. Every other approved id remains on the explicit legacy path until its own migration.
 *
 * THE EXTENSION SEAM. `registerPageExtension` admits a capability whose id lives in the reserved `extension.` namespace.
 * That namespace can never collide with the approved vocabulary, and nothing is registered there unless a composition
 * explicitly asks for it, so the permanent production vocabulary is unchanged by construction. An extension is a
 * verification capability: it is registered, validated, composed, rendered, disabled and removed through the same Page
 * lifecycle as a catalogued one, and it disappears from the build when no composition asks for it.
 */
import { CAPABILITY_IDS } from "./capability-registry";
import { CONTENT_ACTIONS_CAPABILITY } from "./builtin/content-actions";
import { CONTENT_HEADING_CAPABILITY } from "./builtin/content-heading";
import { CONTENT_HERO_CAPABILITY } from "./builtin/content-hero";
import { CONTENT_PRICING_CAPABILITY } from "./builtin/content-pricing";
import { CONTENT_PROSE_CAPABILITY } from "./builtin/content-prose";
import { CONTENT_STATS_CAPABILITY } from "./builtin/content-stats";
import { CONTENT_TESTIMONIALS_CAPABILITY } from "./builtin/content-testimonials";
import { CONTENT_TIMELINE_CAPABILITY } from "./builtin/content-timeline";
import { LAYOUT_BENTO_CAPABILITY } from "./builtin/layout-bento";
import { INTERACTION_ACCORDION_CAPABILITY } from "./builtin/interaction-accordion";
import { INTERACTION_CONTACT_CAPABILITY } from "./builtin/interaction-contact";
import { INTERACTION_MODAL_CAPABILITY } from "./builtin/interaction-modal";
import { INTERACTION_TABS_CAPABILITY } from "./builtin/interaction-tabs";
import { DESIGN_MOTION_CAPABILITY } from "./builtin/design-motion";
import { DESIGN_WATERMARK_CAPABILITY } from "./builtin/design-watermark";
import { MEDIA_CAROUSEL_CAPABILITY } from "./builtin/media-carousel";
import { MEDIA_GALLERY_CAPABILITY } from "./builtin/media-gallery";
import { MEDIA_IMAGE_CAPABILITY } from "./builtin/media-image";
import { MEDIA_VIDEO_CAPABILITY } from "./builtin/media-video";
import { LAYOUT_GRID_CAPABILITY } from "./builtin/layout-grid";
import { LAYOUT_LAYERS_CAPABILITY } from "./builtin/layout-layers";
import { LAYOUT_STACK_CAPABILITY } from "./builtin/layout-stack";
import {
  UNO_MODULE_CONTRACT_VERSION,
  isUnoContractId,
  type UnoModuleContract,
} from "./module-contract";
import { createUnoModuleRegistry, type UnoModuleRegistry } from "./module-registry";

/** The ids this build implements through the module contract. Adding one is a migration, never a convenience. */
const PAGE_IMPLEMENTATIONS = Object.freeze([
  LAYOUT_STACK_CAPABILITY,
  LAYOUT_GRID_CAPABILITY,
  LAYOUT_BENTO_CAPABILITY,
  LAYOUT_LAYERS_CAPABILITY,
  CONTENT_HEADING_CAPABILITY,
  CONTENT_PROSE_CAPABILITY,
  CONTENT_ACTIONS_CAPABILITY,
  CONTENT_HERO_CAPABILITY,
  CONTENT_STATS_CAPABILITY,
  CONTENT_TESTIMONIALS_CAPABILITY,
  CONTENT_PRICING_CAPABILITY,
  CONTENT_TIMELINE_CAPABILITY,
  MEDIA_IMAGE_CAPABILITY,
  MEDIA_VIDEO_CAPABILITY,
  MEDIA_GALLERY_CAPABILITY,
  MEDIA_CAROUSEL_CAPABILITY,
  DESIGN_WATERMARK_CAPABILITY,
  DESIGN_MOTION_CAPABILITY,
  INTERACTION_TABS_CAPABILITY,
  INTERACTION_ACCORDION_CAPABILITY,
  INTERACTION_MODAL_CAPABILITY,
  INTERACTION_CONTACT_CAPABILITY,
] as const);

/** The catalogued capability ids: dispatched by contract, never by a legacy branch. */
export const PAGE_CAPABILITY_IDS: readonly string[] = Object.freeze(
  PAGE_IMPLEMENTATIONS.map((implementation) => implementation.id),
);

/** The catalogued id union, so a consumer can narrow on exactly the ids this build dispatches by contract. */
export type PageCapabilityId = (typeof PAGE_IMPLEMENTATIONS)[number]["id"];

/** The reserved namespace an extension capability id must use. */
export const PAGE_EXTENSION_PREFIX = "extension." as const;

/** True when the id is catalogued: a migrated capability that must never fall back to legacy dispatch. */
export function isCataloguedPageId(id: string): boolean {
  return (PAGE_CAPABILITY_IDS as readonly string[]).includes(id);
}

/** True when the id is a well-formed id in the reserved extension namespace. */
export function isPageExtensionId(id: string): boolean {
  return id.startsWith(PAGE_EXTENSION_PREFIX) && isUnoContractId(id);
}

/** True when the id is dispatched by a registration: a catalogued capability, or an extension id this build carries. */
export function isPageCapabilityId(id: string): boolean {
  return isCataloguedPageId(id) || isPageExtensionId(id);
}

/** One capability's operational shape, as the reader and the renderer host consume it. */
export type PageCapability = UnoModuleContract<unknown>;

/** The lookup the reader performs: a contract for an id this build dispatches through, or `undefined`. */
export type PageCapabilityLookup = (id: string) => PageCapability | undefined;

/** One closed registration failure. */
export type PageExtensionIssue =
  | "extension:invalid-id"
  | "extension:reserved-id"
  | "extension:incompatible-version"
  | "extension:duplicate"
  | "extension:not-frozen";

/** The result of one registration. */
export type PageExtensionResult =
  | { readonly ok: true; readonly value: PageCapability }
  | { readonly ok: false; readonly reason: PageExtensionIssue };

/** The extensions this process has registered, in registration order. */
const registeredExtensions = new Map<string, PageCapability>();

/** The extensions that are registered but currently disabled. */
const disabledExtensions = new Set<string>();

/**
 * Build one module registry over the whole approved vocabulary, attaching each migrated implementation to its own id.
 *
 * The registry's authority is unchanged: it answers which of the *approved* twenty-two modules exist in this build, so
 * an extension id is never smuggled into the vocabulary. A migrated id additionally carries its Page contract, so
 * admission, enable/disable and the Page walker consult the same implementation.
 */
export function createPageRegistry(): UnoModuleRegistry {
  const registry = createUnoModuleRegistry();
  for (const id of CAPABILITY_IDS) {
    const implementation = PAGE_IMPLEMENTATIONS.find((entry) => entry.id === id);
    const registered = registry.register({
      id,
      version: 1,
      renderKey: id,
      ...(implementation === undefined
        ? {}
        : { pageContract: implementation as UnoModuleContract<unknown> }),
    });
    if (!registered.ok) throw new Error(registered.reason);
  }
  return registry;
}

/**
 * The lookup over one registry: the contract for an id this build dispatches through, or `undefined`.
 *
 * An id answers only while its descriptor is present, enabled and still carries a contract that names it, so disabling or
 * removing a catalogued capability makes the Page refuse instead of silently selecting another path.
 */
export function lookupForRegistry(registry: UnoModuleRegistry): PageCapabilityLookup {
  return (id) => {
    const descriptor = registry.isEnabled(id as (typeof CAPABILITY_IDS)[number])
      ? registry.get(id as (typeof CAPABILITY_IDS)[number])
      : undefined;
    const contract = descriptor?.pageContract;
    if (descriptor === undefined || contract === undefined || contract.id !== id) return undefined;
    return contract;
  };
}

/** The registry this process dispatches through. */
const activeRegistry: UnoModuleRegistry = createPageRegistry();

/** The live registry for the approved vocabulary. Read it at use time. */
export function pageModuleRegistry(): UnoModuleRegistry {
  return activeRegistry;
}

/**
 * The live lookup, used by the reader and the renderer unless a caller supplies its own.
 *
 * A catalogued capability answers through the registry, so enable/disable/remove is the registry's own decision; an
 * extension answers through its registration unless it has been disabled. Nothing else answers at all.
 */
export function pageCapabilityFor(id: string): PageCapability | undefined {
  const catalogued = lookupForRegistry(activeRegistry)(id);
  if (catalogued !== undefined) return catalogued;
  if (disabledExtensions.has(id)) return undefined;
  return registeredExtensions.get(id);
}

/**
 * Register one extension capability.
 *
 * The id must be in the reserved `extension.` namespace, must not be an approved capability, must be a frozen contract
 * of the current version and must not already be registered. On success the id is admitted, looked up by the reader and
 * dispatched by the renderer exactly like a catalogued capability — while remaining outside the approved vocabulary.
 */
export function registerPageExtension(contract: PageCapability): PageExtensionResult {
  if (typeof contract?.id !== "string" || !isPageExtensionId(contract.id)) {
    return { ok: false, reason: "extension:invalid-id" };
  }
  if (contract.contract !== UNO_MODULE_CONTRACT_VERSION) return { ok: false, reason: "extension:incompatible-version" };
  if (!Object.isFrozen(contract)) return { ok: false, reason: "extension:not-frozen" };
  if (registeredExtensions.has(contract.id)) return { ok: false, reason: "extension:duplicate" };
  registeredExtensions.set(contract.id, contract);
  disabledExtensions.delete(contract.id);
  return { ok: true, value: contract };
}

/** Remove one extension registration, so the id stops being admitted, looked up or rendered. */
export function unregisterPageExtension(id: string): boolean {
  disabledExtensions.delete(id);
  return registeredExtensions.delete(id);
}

/**
 * Disable one registered extension: it stays owned — the id is still the composition's — but it is no longer available, so
 * the walker refuses it and the renderer draws nothing. `enable` reverses it.
 */
export function disablePageExtension(id: string): boolean {
  if (!registeredExtensions.has(id)) return false;
  disabledExtensions.add(id);
  return true;
}

/** Re-enable one disabled extension registration. */
export function enablePageExtension(id: string): boolean {
  if (!registeredExtensions.has(id)) return false;
  return disabledExtensions.delete(id);
}

/** True when this build holds a registration for the extension id, whether or not it is currently enabled. */
export function isRegisteredPageExtension(id: string): boolean {
  return registeredExtensions.has(id);
}

/** The extension ids this process currently dispatches through, in registration order. */
export function pageExtensionIds(): readonly string[] {
  return Object.freeze([...registeredExtensions.keys()]);
}
