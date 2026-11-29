import { LAYOUT_STACK_CAPABILITY } from "./builtin/layout-stack";
import { UNO_ALL_CAPABILITIES, createUnoModuleRegistry, type UnoModuleRegistry } from "./module-registry";
import { collectUnoModuleContracts, type UnoModuleContract } from "./module-contract";

// Ownership is independent of availability: removing a registration must not select legacy dispatch.
const implementations = Object.freeze([LAYOUT_STACK_CAPABILITY] as const);
export type RegisteredPageId = (typeof implementations)[number]["id"];
type Operational<C extends (typeof implementations)[number]> = C extends unknown
  ? Pick<C, "id" | "children"> & UnoModuleContract<NonNullable<ReturnType<C["readProps"]>>>
  : never;
type PageContract = Operational<(typeof implementations)[number]>;

export function isRegisteredPageId(id: string): id is RegisteredPageId {
  return implementations.some((entry) => entry.id === id);
}

export type PageCapabilityLookup = (id: RegisteredPageId) => PageContract | undefined;

export function createPageRegistry(): UnoModuleRegistry {
  const result = collectUnoModuleContracts(implementations);
  if (!result.ok) throw new Error(result.reason);
  const registry = createUnoModuleRegistry();
  for (const id of UNO_ALL_CAPABILITIES) {
    const implementation = implementations.find((entry) => entry === result.value.get(id));
    const registered = registry.register({
      id, version: 1, renderKey: id,
      ...(implementation && { pageContract: implementation, validate: implementation.readProps }),
    });
    if (!registered.ok) throw new Error(registered.reason);
  }
  return registry;
}

export function lookupForRegistry(registry: UnoModuleRegistry): PageCapabilityLookup {
  return (id) => {
    const descriptor = registry.isEnabled(id) ? registry.get(id) : undefined;
    if (descriptor?.renderKey !== id || descriptor.pageContract?.id !== id) return undefined;
    // Narrow the registered contract to the build's typed catalog, not just a matching id.
    return implementations.find((entry) => entry === descriptor.pageContract && entry.readProps === descriptor.validate);
  };
}

export const pageModuleRegistry = createPageRegistry();
export const pageCapabilityFor = lookupForRegistry(pageModuleRegistry);