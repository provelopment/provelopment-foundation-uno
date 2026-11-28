/**
 * Foundation Uno — the operational module contract (`U02`, registry inversion step 1).
 *
 * WHAT THIS IS. The single inward-owned shape every capability implements, whether it is one of the established
 * twenty-two or a module added later. It is deliberately a *contract*, not a registry: it describes what a module must be
 * able to answer, and says nothing about how a module is stored, discovered or rendered.
 *
 * WHY IT IS SEPARATE FROM THE REGISTRY. `module-registry.ts` answers "may this module be registered, and may it be
 * removed". This file answers "what does a registered module owe the Page pipeline". Keeping them apart is what lets the
 * generic reader depend on this contract — and only this contract — without importing a composition root, a React
 * component or an infrastructure adapter.
 *
 * WHAT A MODULE MAY NOT DO. A contract cannot publish, route, address a request, widen visibility or reach private data.
 * It receives one untrusted props value and a narrow context, and returns either validated props or nothing. It performs
 * no I/O and holds no authority; publication, identity and privacy stay outside every module.
 *
 * FRAMEWORK FREE. Nothing here imports React, Next, an adapter or a configuration module. That is deliberate: the Page
 * reader must be able to consult contracts in a plain Node process, and the boundary gate refuses the import graph that
 * would allow otherwise.
 */

/** The contract version this build understands. A change to the contract's own shape bumps this. */
export const UNO_MODULE_CONTRACT_VERSION = 1 as const;

/**
 * The narrow context a props reader may use, and the whole of it.
 *
 * Everything is a *recording* callback or a bounded number: a reader can declare that its props reference a section id,
 * an application link or an asset, and the document walker decides what that means. A reader cannot read another node,
 * cannot see the request, cannot see the Site and cannot mutate the document.
 */
export interface UnoModuleReadContext {
  /** The maximum number of code points a single text field may carry in this position. */
  readonly textLimit: number;
  /** Declare that this module's props address a same-document section id. */
  readonly requireSectionTarget: (targetId: string) => void;
  /** Declare that this module's props reference an authored application-link declaration. */
  readonly requireApplicationLink: (linkId: string) => void;
  /** Declare that this module's props reference an owned asset. */
  readonly requireAsset: (assetPath: string) => void;
}

/** What a module declares about its own subtree, so the walker enforces it instead of the module doing so. */
export type UnoModuleChildPolicy =
  /** The module owns its content and must not declare children. */
  | { readonly kind: "none" }
  /** The module must declare children, and they are read by the walker. */
  | { readonly kind: "required" }
  /** The module may declare children, and they are read by the walker. */
  | { readonly kind: "optional" };

/** One capability's operational contract. */
export interface UnoModuleContract<Props = unknown> {
  /** The approved capability id. Never a path, a package name or an authored string. */
  readonly id: string;
  /** The contract version this implementation was written against. */
  readonly contract: typeof UNO_MODULE_CONTRACT_VERSION;
  /** The subtree rule the walker enforces. */
  readonly children: UnoModuleChildPolicy;
  /**
   * Validate one untrusted `props` value.
   *
   * Returns the validated props the reader keeps, or `null` when the value is refused. A `null` is a refusal, not an
   * empty value: there is no path from a refused module to a rendered one.
   */
  readonly readProps: (input: unknown, context: UnoModuleReadContext) => Props | null;
  /** Modules that must be registered for this one to be meaningful. Declared, never inferred. */
  readonly requires?: readonly string[];
}

/** A closed refusal for a contract collection. */
export type UnoModuleContractIssue =
  | "contract:invalid-id"
  | "contract:incompatible-version"
  | "contract:duplicate"
  | "contract:missing-dependency"
  | "contract:dependency-cycle"
  | "contract:too-many"
  | "contract:not-frozen";

/** The most contracts one build may establish. A limit, never a default. */
export const UNO_MODULE_CONTRACT_LIMIT = 128;

/** The contracts one build has established, keyed by capability id. */
export type UnoModuleContractTable = ReadonlyMap<string, UnoModuleContract>;

/** True when the id is a lowercase dotted capability id and nothing else. */
export function isUnoContractId(value: unknown): value is string {
  return typeof value === "string" && /^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/u.test(value) && value.length <= 64;
}

/**
 * Collect contracts into one table, refusing anything that would make the table's answers ambiguous.
 *
 * Order of proof: identity, version, duplication, then dependencies. A contract that requires a module the table does not
 * establish is refused here rather than discovered halfway through a Page.
 */
export function collectUnoModuleContracts(
  contracts: readonly UnoModuleContract[],
):
  | { readonly ok: true; readonly value: UnoModuleContractTable }
  | { readonly ok: false; readonly reason: UnoModuleContractIssue } {
  if (contracts.length > UNO_MODULE_CONTRACT_LIMIT) return { ok: false, reason: "contract:too-many" };
  const table = new Map<string, UnoModuleContract>();
  for (const contract of contracts) {
    if (!isUnoContractId(contract.id)) return { ok: false, reason: "contract:invalid-id" };
    if (contract.contract !== UNO_MODULE_CONTRACT_VERSION) return { ok: false, reason: "contract:incompatible-version" };
    if (table.has(contract.id)) return { ok: false, reason: "contract:duplicate" };
    // A descriptor is frozen on entry, so no later holder can widen a module's declared requirements after the table has
    // answered for it. A mutable descriptor would make every decision below revisable.
    if (!Object.isFrozen(contract)) return { ok: false, reason: "contract:not-frozen" };
    table.set(contract.id, contract);
  }
  for (const contract of table.values()) {
    for (const dependency of contract.requires ?? []) {
      if (!table.has(dependency)) return { ok: false, reason: "contract:missing-dependency" };
    }
  }
  // Cycle refusal: a dependency graph with a loop can never be fully enabled or fully removed, so it is refused here
  // rather than discovered during a removal that has already started.
  const settled = new Set<string>();
  const visiting = new Set<string>();
  const visit = (id: string): boolean => {
    if (settled.has(id)) return true;
    if (visiting.has(id)) return false;
    visiting.add(id);
    for (const dependency of table.get(id)?.requires ?? []) {
      if (!visit(dependency)) return false;
    }
    visiting.delete(id);
    settled.add(id);
    return true;
  };
  for (const id of table.keys()) {
    if (!visit(id)) return { ok: false, reason: "contract:dependency-cycle" };
  }
  return { ok: true, value: table };
}

/**
 * The contract for one capability id, or `null`.
 *
 * A `null` means "this build has no contract for that id" — which the reader treats as a refusal, never as a licence to
 * fall back to a permissive default.
 */
export function contractFor(table: UnoModuleContractTable, id: string): UnoModuleContract | null {
  return table.get(id) ?? null;
}
