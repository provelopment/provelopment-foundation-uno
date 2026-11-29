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
import type { UNO_PAGE_DOCUMENT_LIMITS } from "./document-limits";
import type { UnoOwnedAssetRef, UnoOwnedMediaPurpose } from "../assets/uno-owned-media";
import type {
  UnoGridItemSemantics,
  UnoGridListSemantics,
  UnoGridRatio,
  UnoHeroActionVariant,
  UnoSectionAlign,
  UnoSectionSurface,
} from "./props-primitives";

/** The contract version this build understands. A change to the contract's own shape bumps this. */
export const UNO_MODULE_CONTRACT_VERSION = 2 as const;

/**
 * The closed refusal vocabulary a capability may raise.
 *
 * A capability never invents a new reason and never echoes a caller value: it either refuses with one of these literals
 * or accepts. Every literal is one the reader already publishes, so a migrated capability refuses with exactly the
 * reason the legacy dispatch gave the same document.
 */
export type UnoModuleRefusal =
  | "document:invalid-props"
  | "document:invalid-children"
  | "document:unsafe-text"
  | "document:unsafe-link"
  | "document:heading-order";

/** The same vocabulary as frozen data, so a caller can assert membership without copying literals. */
export const UNO_MODULE_REFUSALS: readonly UnoModuleRefusal[] = Object.freeze([
  "document:invalid-props",
  "document:invalid-children",
  "document:unsafe-text",
  "document:unsafe-link",
  "document:heading-order",
]);

/**
 * The one way a capability may abort its own read.
 *
 * A capability composes the document's authored-content readers, and those readers refuse by throwing. Rather than
 * duplicating their rules, the capability lets the signal escape: the walker catches it and turns the carried reason
 * into the document refusal it already means. Nothing else may throw across this boundary.
 */
export class UnoModuleRefusalSignal extends Error {
  readonly reason: UnoModuleRefusal;
  constructor(reason: UnoModuleRefusal) {
    super(reason);
    this.name = "UnoModuleRefusalSignal";
    this.reason = reason;
  }
}

/**
 * The bounded numeric caps a capability may consult.
 *
 * These are the document's own caps, projected read-only so a capability never imports the reader that dispatches to it.
 * A capability may not define a bound; it reads the one the document already publishes.
 */
export type UnoModuleLimits = typeof UNO_PAGE_DOCUMENT_LIMITS;

/** One authored media item: an owned image, its own alternative text and an optional plain caption. */
export interface UnoModuleMediaItem {
  readonly asset: UnoOwnedAssetRef;
  readonly alt: string;
  readonly caption?: string;
}

/** One authored hero action: a same-document fragment or one classified static outbound destination. */
export type UnoModuleHeroAction =
  | { readonly label: string; readonly targetId: string; readonly variant?: UnoHeroActionVariant }
  | { readonly label: string; readonly href: string; readonly variant?: UnoHeroActionVariant };

/** One authored stand-alone action: a fragment, an outbound destination or an application reference. */
export type UnoModuleContentAction =
  | { readonly label: string; readonly targetId: string }
  | { readonly label: string; readonly href: string }
  | { readonly label: string; readonly linkId: string };


/** One validated static outbound action: a plain label, an accepted destination and the closed optional variant. */
export interface UnoModuleOutboundAction {
  readonly label: string;
  readonly href: string;
  readonly variant?: UnoHeroActionVariant;
}

/** One authored section heading, with the level it claimed in the Page outline. */
export interface UnoModuleHeading {
  readonly heading?: string;
  readonly level?: 2 | 3 | 4 | 5 | 6;
}

/**
 * The document's own authored-content readers, narrowed for capability use.
 *
 * WHY THESE ARE PASSED IN. Reading bounded text, Markdown, owned assets and static actions is a *document*
 * responsibility — one implementation, one set of refusal reasons, one definition of "safe". A capability composes
 * them through this surface instead of importing the reader, so the dependency still runs reader → contract ←
 * capability and no rule is duplicated. Every reader either returns the value (or `undefined` when the property is
 * absent) or throws `UnoModuleRefusalSignal`.
 */
export interface UnoModuleAuthoredReaders {
  /** True when the record carries exactly the required keys and only the declared optional ones. */
  readonly hasExactlyKeys: (
    record: Readonly<Record<string, unknown>>,
    required: readonly string[],
    optional: readonly string[],
  ) => boolean;
  /** A plain own-data view of an untrusted object, or `null` when it is not a plain record. */
  readonly readPlainData: (value: unknown) => Readonly<Record<string, unknown>> | null;
  /**
   * One array index read as an own **data** property. A sparse index, a getter or an inherited value is refused, so a
   * capability reading an authored list never executes authored code.
   */
  readonly readArrayItem: (array: readonly unknown[], index: number) => unknown;
  /** One bounded, safe plain text at the given cap; `allowEmpty` is true only where an empty value is meaningful. */
  readonly readText: (
    value: unknown,
    maxCodePoints: number,
    allowNewlines: boolean,
    allowEmpty?: boolean,
  ) => string;
  /** One bounded, safe, well-formed Markdown-capable field in its plain form. */
  readonly readMarkdownCapableText: (value: unknown, maxCodePoints: number, allowNewlines: boolean) => string;
  /** The same field, or `undefined` when it is absent. */
  readonly optionalMarkdownCapableText: (
    value: unknown,
    maxCodePoints: number,
    allowNewlines: boolean,
  ) => string | undefined;
  /** A field declared as Markdown (`true`), refused when declared any other way. */
  readonly readMarkdownFlag: (value: unknown) => true | undefined;
  /** One field parsed by the document's single family-Markdown reader. */
  readonly readFamilyMarkdown: (value: unknown, codePointLimit: number, allowNewlines?: boolean) => string;
  /** One authored owned-asset reference for the given purpose. */
  readonly readOwnedAsset: (value: unknown, purpose: UnoOwnedMediaPurpose) => UnoOwnedAssetRef;
  /**
   * A bounded, ordered authored media item list: each item its own owned image, its own non-empty alternative and an
   * optional plain caption.
   *
   * Every media capability that carries a *collection* of figures uses this one reader, so no item can inherit, borrow or
   * silently reuse a neighbour's description, and the item contract has exactly one definition.
   */
  readonly readMediaItems: (value: unknown, min: number, max: number) => readonly UnoModuleMediaItem[];
  /** One authored static outbound action (`https`/`mailto` only). */
  readonly readOutboundAction: (value: unknown) => UnoModuleOutboundAction;
  /**
   * One optional authored section heading, claiming its level in the Page outline.
   *
   * The outline rule (`lastHeadingLevel + 1`) is the document's, not the module's: a module asks for a level and the
   * walker accepts or refuses it. `level` is required exactly when a heading is authored.
   */
  readonly readHeading: (props: Readonly<Record<string, unknown>>) => UnoModuleHeading;
  /** Claim one heading level in the Page outline, refusing a level that would skip a rank. */
  readonly claimHeadingLevel: (level: 2 | 3 | 4 | 5 | 6) => void;
  /** The closed optional section surface. */
  readonly readSurface: (value: unknown) => UnoSectionSurface | undefined;
  /** The closed optional column intent of a whole-section list. */
  readonly readGalleryColumns: (value: unknown) => 2 | 3 | 4 | undefined;
  /** The grid item semantics, including the grid-only `list`. */
  readonly readGridItemSemantics: (
    value: unknown,
  ) => UnoGridItemSemantics | UnoGridListSemantics | undefined;
  /** A two-column ratio, refused on any other column count. */
  readonly readGridRatio: (columns: 1 | 2 | 3 | 4, value: unknown) => UnoGridRatio | undefined;
  /** One optional bounded authored text; absent stays absent, a present value must be safe and non-empty. */
  readonly optionalText: (value: unknown, maxCodePoints: number, allowNewlines: boolean) => string | undefined;
  /** The closed optional section alignment. */
  readonly readAlign: (value: unknown) => UnoSectionAlign | undefined;
  /** A bounded hero action list, recording every same-document target and classifying every destination. */
  readonly readHeroActions: (value: unknown, max: number) => readonly UnoModuleHeroAction[];
  /** A bounded stand-alone action list, recording every fragment and application reference. */
  readonly readContentActions: (value: unknown) => readonly UnoModuleContentAction[];
  /** One authored application-link identity, recording the reference for the document's own resolution. */
  readonly readApplicationLinkId: (value: unknown) => string;
  /** True when the value is a well-formed section identifier. */
  readonly isSectionId: (value: unknown) => value is string;
  /** The document's own caps. */
  readonly limits: UnoModuleLimits;
}

/**
 * The narrow context a props reader may use, and the whole of it.
 *
 * Everything is a *recording* callback, a bounded number or one of the document's own readers: a reader can declare
 * that its props reference a section id, an application link or an asset, and the document walker decides what that
 * means. A reader cannot read another node, cannot see the request, cannot see the Site and cannot mutate the document.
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
  /** The document's authored-content readers. */
  readonly authored: UnoModuleAuthoredReaders;
}

/** What a module declares about its own subtree, so the walker enforces it instead of the module doing so. */
export type UnoModuleChildPolicy =
  /** The module owns its content and must not declare children. */
  | { readonly kind: "none" }
  /**
   * The module must declare children, and they are read by the walker between `min` and `max` inclusive.
   * The bounds are the module's own; an absent bound is the document's layout bound.
   */
  | { readonly kind: "required"; readonly min?: number; readonly max?: number }
  /** The module may declare children, within the same bounds. */
  | { readonly kind: "optional"; readonly min?: number; readonly max?: number };

/**
 * The child policy, or a plan that resolves it from the authored props record.
 *
 * A plan exists for a capability whose *variant* decides the subtree: `layout.grid` requires typed children in its
 * ordinary form and owns its content in its cards and features forms, and the walker has to know which before it reads
 * children. The plan is structural only — it decides which key set the node must satisfy, never whether a document is
 * acceptable, because every field it looks at is validated immediately afterwards.
 */
export type UnoModuleChildren =
  | UnoModuleChildPolicy
  | ((rawProps: unknown) => UnoModuleChildPolicy);

/** One props read: the validated props, or one closed refusal. */
export type UnoModulePropsReading<Props> =
  | { readonly ok: true; readonly props: Props }
  | { readonly ok: false; readonly reason: UnoModuleRefusal };

/** One capability's operational contract. */
export interface UnoModuleContract<Props = unknown> {
  /** The approved capability id. Never a path, a package name or an authored string. */
  readonly id: string;
  /** The contract version this implementation was written against. */
  readonly contract: typeof UNO_MODULE_CONTRACT_VERSION;
  /** The subtree rule the walker enforces, or the plan that resolves it from the authored props. */
  readonly children: UnoModuleChildren;
  /**
   * True when a childless node still carries an empty, never-authored `children` list.
   *
   * The list existed for consumers that read `children` from a node whose content lives in its props — `layout.grid`'s
   * cards and features representations — and it never serializes. A capability that has no such consumer leaves the key
   * absent, which is the honest shape of an authored childless node.
   */
  readonly exposesEmptyChildren?: boolean;
  /**
   * Validate one untrusted `props` value.
   *
   * Returns the validated props the reader keeps, or one closed refusal. A refusal is not an empty value: there is no
   * path from a refused module to a rendered one.
   */
  readonly readProps: (
    input: unknown,
    context: UnoModuleReadContext,
  ) => UnoModulePropsReading<Props>;
  /**
   * Validate props that must agree with the subtree the walker has already read.
   *
   * A layout may size its own children, and then its props can only be judged against those children's identities. This
   * runs after the children are read, so the capability sees validated child ids and nothing else: it cannot reorder,
   * add or remove a child, and the walker keeps sole ownership of the subtree.
   */
  readonly compose?: (
    props: Props,
    children: readonly UnoModuleComposedChild[],
  ) => UnoModulePropsReading<Props>;
  /** Modules that must be registered for this one to be meaningful. Declared, never inferred. */
  readonly requires?: readonly string[];
}

/** One already-validated child, as a composing capability may see it. */
export interface UnoModuleComposedChild {
  readonly id: string;
}

/** True when a bounded child policy carries usable bounds. */
function hasUsableBounds(policy: Extract<UnoModuleChildPolicy, { kind: "required" | "optional" }>): boolean {
  const min = policy.min ?? 1;
  const max = policy.max ?? Number.POSITIVE_INFINITY;
  return Number.isInteger(min) && Number.isInteger(max) && min >= 0 && max >= min;
}

/**
 * Resolve a contract's child policy for one authored props value.
 *
 * A static policy is returned as-is; a plan is asked once, and its answer is normalised so a capability cannot leave
 * the walker with a bound it does not implement: an unusable bound falls back to the document's own layout bound rather
 * than widening a subtree.
 */
export function resolveUnoModuleChildren(
  children: UnoModuleChildren,
  rawProps: unknown,
): UnoModuleChildPolicy {
  const policy = typeof children === "function" ? children(rawProps) : children;
  if (policy.kind === "none") return { kind: "none" };
  return hasUsableBounds(policy) ? policy : { kind: policy.kind };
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
