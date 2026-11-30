/**
 * Foundation Uno — resolve the governed contact facts of one authored Page (`P2`, completed by `P3`).
 *
 * WHAT THIS IS. The seam between the validated EFS graph and the serving lifecycle. Given the graph the planner already
 * accepted and the **fully qualified** identity of the Page being served — Entity, Facet, Site, Page and locale — it
 * returns the fact set that ancestry owns: every fact inherited from an ancestor, every additive local fact, every
 * suppression and every canonical conflict, each carrying the branch that declares it.
 *
 * WHY THE IDENTITY IS THE WHOLE BRANCH. A Page id is unique inside its Site, a Site id inside its Facet, a Facet id
 * inside the single Entity, and a locale inside its Page. Any shorter identity would let two branches collide, and a
 * resolver that accepted one would be resolving somebody else's contact details.
 *
 * FOUR OUTCOMES, NOT TWO. `absent` (nothing was authored anywhere in the branch), `withdrawn` (something was authored and
 * every effective fact was then suppressed), `resolved` (at least one effective fact) and `refused` (an authored
 * declaration the contract cannot accept). Collapsing `withdrawn` into `absent` would erase exactly the provenance an
 * owner needs in order to see that their suppression worked, so the two are separate, and `withdrawn` carries the
 * qualified suppression record — or, on the compatibility path, the scalar key and the owner whose `null` withdrew it.
 *
 * DIAGNOSTICS SURVIVE. A branch that cannot be restated in fact form says so: the compatibility bridge's `unadopted`
 * notes (a national number with no canonical form, an address that is not a mailbox) are returned on every outcome that
 * produced a fact set, so a caller never has to guess why an authored value is missing.
 *
 * TWO SOURCES, NEVER MIXED. A branch authors either scalar `properties` or governed `facts`; the graph refuses a branch
 * that authors both (`fact:competing-authority`). This function therefore reports **which** mechanism produced the set:
 * `governed` for an additive resolution of authored facts, `scalar` for the compatibility adoption of a nearest-ancestor
 * scalar resolution. Adoption restates one result per kind, so a caller can never mistake it for additive inheritance.
 *
 * AUTHORITY. Nothing here publishes, routes, renders or delivers. A fact — public or internal — confers no publication
 * authority: the Page's own `publication: "published"` declaration and the delivery plan remain the only gates, and this
 * function is called *after* both have already accepted. A refusal is reported as a value, so an authored contact detail
 * can never turn a served Page into a 404.
 *
 * PURITY. Framework-free and dependency-free beyond Uno's own core: no `fs`, no process, environment, clock, network,
 * adapter, Next.js or React.
 */
import type { UnoManifestGraph, UnoManifestRepresentation } from "../core/efs/manifest-graph";
import {
  resolveUnoFactAncestry,
  type UnoFactBag,
  type UnoFactOwner,
  type UnoFactRefusal,
  type UnoResolvedFacts,
} from "../core/efs/property-facts";
import { adoptUnoScalarProperties } from "../core/efs/property-facts-compat";
import {
  resolveUnoProperties,
  type UnoPropertyAncestryEntry,
  type UnoPropertyBag,
  type UnoPropertyKey,
  type UnoPropertyLevel,
} from "../core/efs/properties";

/** The qualified identity of one served Page and the representation being served. */
export interface UnoPageFactsIdentity {
  readonly entityId: string;
  readonly facetId: string;
  readonly siteId: string;
  readonly pageId: string;
  readonly localeTag: string;
}

/** Which mechanism produced a resolved fact set. */
export type UnoPageFactsSource = "governed" | "scalar";

/** One tier of the branch that authored something, and what it authored. */
export interface UnoPageFactsAuthoring {
  readonly level: UnoPropertyLevel;
  readonly id: string;
  /** True when this tier authored a governed `facts` bag. */
  readonly facts: boolean;
  /** The scalar property keys this tier authored, sorted, so the provenance is deterministic. */
  readonly properties: readonly UnoPropertyKey[];
}

/** One authored value the governed contract cannot carry, and the closed reason why. */
export interface UnoPageFactsUnadopted {
  readonly propertyKey: UnoPropertyKey;
  readonly reason: UnoFactRefusal;
}

/** One fact (or scalar key) that was withdrawn, with the provenance of the withdrawal. */
export type UnoPageFactsWithdrawal =
  | {
      readonly source: "governed";
      readonly factId: string;
      readonly suppressedPath: readonly UnoFactOwner[];
      readonly by: readonly UnoFactOwner[];
    }
  | {
      readonly source: "scalar";
      readonly propertyKey: UnoPropertyKey;
      /** The owner whose `value: null` withdrew the key — the only owner the scalar cascade still remembers. */
      readonly by: { readonly level: UnoPropertyLevel; readonly id: string };
    };

/** The fact outcome of one Page: nothing authored, nothing left, one resolved set, or one closed refusal. */
export type UnoPageFactsResult =
  | { readonly kind: "absent" }
  | {
      readonly kind: "withdrawn";
      readonly source: UnoPageFactsSource;
      readonly facts: UnoResolvedFacts;
      readonly authored: readonly UnoPageFactsAuthoring[];
      readonly unadopted: readonly UnoPageFactsUnadopted[];
      readonly withdrawals: readonly UnoPageFactsWithdrawal[];
    }
  | {
      readonly kind: "unusable";
      readonly source: UnoPageFactsSource;
      readonly facts: UnoResolvedFacts;
      readonly authored: readonly UnoPageFactsAuthoring[];
      readonly unadopted: readonly UnoPageFactsUnadopted[];
      readonly withdrawals: readonly UnoPageFactsWithdrawal[];
    }
  | {
      readonly kind: "resolved";
      readonly source: UnoPageFactsSource;
      readonly facts: UnoResolvedFacts;
      readonly authored: readonly UnoPageFactsAuthoring[];
      readonly unadopted: readonly UnoPageFactsUnadopted[];
      /** The facts this branch withdrew, even when other facts remain effective. */
      readonly withdrawals: readonly UnoPageFactsWithdrawal[];
    }
  | { readonly kind: "refused"; readonly reason: UnoFactRefusal };

/** One located branch: the five owners of the served Page, from the Entity down to its representation. */
interface LocatedBranch {
  readonly entityId: string;
  readonly facetId: string;
  readonly siteId: string;
  readonly pageId: string;
  readonly representation: UnoManifestRepresentation;
}

/**
 * Locate one Page's branch in a graph that has already been validated.
 *
 * The walk is by **exact identifier at every tier**, never by a nearest match, never across a sibling Facet or Site and
 * never by a guessed locale. A missing tier means the caller's identity does not describe this graph, which is refused
 * rather than repaired: serving must not fall back to a neighbouring Page's facts.
 */
function locate(graph: UnoManifestGraph, identity: UnoPageFactsIdentity): LocatedBranch | null {
  if (graph.entities.length !== 1) return null;
  const entity = graph.entities[0];
  if (entity === undefined || entity.id !== identity.entityId) return null;
  const facet = entity.facets.find((candidate) => candidate.id === identity.facetId);
  if (facet === undefined) return null;
  const site = facet.sites.find((candidate) => candidate.id === identity.siteId);
  if (site === undefined) return null;
  const page = site.pages.find((candidate) => candidate.id === identity.pageId);
  if (page === undefined) return null;
  const representation = page.representations.find((candidate) => candidate.locale === identity.localeTag);
  if (representation === undefined) return null;
  return {
    entityId: entity.id,
    facetId: facet.id,
    siteId: site.id,
    pageId: page.id,
    representation,
  };
}

/**
 * Resolve the governed facts of one served Page.
 *
 * The result is a value, never a throw: a malformed or contradictory authored declaration is reported as `refused` with
 * the fact contract's own closed reason, so a consumer learns that the facts are unavailable while the Page it belongs to
 * stays served exactly as before.
 */
export function resolveUnoPageFacts(input: {
  readonly graph: UnoManifestGraph;
  readonly identity: UnoPageFactsIdentity;
}): UnoPageFactsResult {
  try {
    return analyzePageFacts(input.graph, input.identity);
  } catch {
    return Object.freeze({ kind: "refused" as const, reason: "fact:unreadable" as const });
  }
}

/** One tier of the branch as the resolver reads it: its owner, and whatever it authored. */
interface BranchTier {
  readonly level: UnoPropertyLevel;
  readonly id: string;
  readonly facts: UnoFactBag | undefined;
  readonly properties: UnoPropertyBag | undefined;
}

/** One mechanism's answer: the fact set, what it could not carry, and what it withdrew. */
type BranchResolution =
  | {
      readonly accepted: true;
      readonly resolved: UnoResolvedFacts;
      readonly unadopted: readonly UnoPageFactsUnadopted[];
      readonly withdrawals: readonly UnoPageFactsWithdrawal[];
    }
  | { readonly accepted: false; readonly reason: UnoFactRefusal };

/** The guarded resolution. Every failure returns before a fact set is produced. */
function analyzePageFacts(graph: UnoManifestGraph, identity: UnoPageFactsIdentity): UnoPageFactsResult {
  const located = locate(graph, identity);
  if (located === null) return Object.freeze({ kind: "refused" as const, reason: "fact:invalid-id" as const });

  const entity = graph.entities[0];
  const facet = entity?.facets.find((candidate) => candidate.id === located.facetId);
  const site = facet?.sites.find((candidate) => candidate.id === located.siteId);
  const page = site?.pages.find((candidate) => candidate.id === located.pageId);
  if (entity === undefined || facet === undefined || site === undefined || page === undefined) {
    return Object.freeze({ kind: "refused" as const, reason: "fact:invalid-id" as const });
  }

  const representation = located.representation;
  const tiers: readonly BranchTier[] = [
    { level: "entity", id: entity.id, facts: entity.facts, properties: entity.properties },
    { level: "facet", id: facet.id, facts: facet.facts, properties: facet.properties },
    { level: "site", id: site.id, facts: site.facts, properties: site.properties },
    { level: "page", id: page.id, facts: page.facts, properties: page.properties },
    {
      level: "representation",
      id: representation.locale,
      facts: representation.facts,
      properties: representation.properties,
    },
  ];

  const authored: UnoPageFactsAuthoring[] = [];
  let governed = false;
  for (const tier of tiers) {
    const propertyKeys =
      tier.properties === undefined ? [] : (Object.keys(tier.properties) as UnoPropertyKey[]).sort();
    if (tier.facts !== undefined) governed = true;
    if (tier.facts === undefined && propertyKeys.length === 0) continue;
    authored.push(
      Object.freeze({
        level: tier.level,
        id: tier.id,
        facts: tier.facts !== undefined,
        properties: Object.freeze(propertyKeys),
      }),
    );
  }

  if (authored.length === 0) return Object.freeze({ kind: "absent" as const });

  const resolved = governed ? resolveGoverned(tiers) : resolveScalar(tiers);
  if (!resolved.accepted) return Object.freeze({ kind: "refused" as const, reason: resolved.reason });

  const effective = resolved.resolved.phones.length + resolved.resolved.emails.length;
  const source = governed ? ("governed" as const) : ("scalar" as const);
  const base = {
    source,
    facts: resolved.resolved,
    authored: Object.freeze(authored),
    unadopted: resolved.unadopted,
    withdrawals: resolved.withdrawals,
  };
  if (effective === 0) {
    // Nothing survived, but *why* matters. A branch whose facts were all withdrawn is a deliberate state, and a branch
    // whose only authored values the governed contract cannot restate is an authoring fault: both are named, with their
    // provenance, rather than being flattened into "nothing was ever authored".
    if (resolved.withdrawals.length > 0) return Object.freeze({ kind: "withdrawn" as const, ...base });
    if (resolved.unadopted.length > 0) return Object.freeze({ kind: "unusable" as const, ...base });
    return Object.freeze({ kind: "absent" as const });
  }

  return Object.freeze({ kind: "resolved" as const, ...base });
}


/** The additive resolution of a branch that authored governed facts. */
function resolveGoverned(tiers: readonly BranchTier[]): BranchResolution {
  const resolved = resolveUnoFactAncestry(
    tiers.map((tier) =>
      Object.freeze({
        level: tier.level,
        id: tier.id,
        ...(tier.facts === undefined ? {} : { facts: tier.facts }),
      }),
    ),
  );
  if (!resolved.accepted) return { accepted: false, reason: resolved.reason };
  // Every suppression the governed walk actually applied is reported with both qualified branches, so a branch whose
  // entire fact set was withdrawn still says exactly what was withdrawn and by whom.
  const withdrawals: UnoPageFactsWithdrawal[] = resolved.resolved.suppressed.map((entry) =>
    Object.freeze({
      source: "governed" as const,
      factId: entry.id,
      suppressedPath: entry.suppressedPath,
      by: entry.by,
    }),
  );
  return {
    accepted: true,
    resolved: resolved.resolved,
    unadopted: Object.freeze([]),
    withdrawals: Object.freeze(withdrawals),
  };
}

/**
 * The compatibility resolution of a branch that authored scalar properties.
 *
 * The scalar cascade decides exactly as it always has — nearest declaration wins, omission inherits, `null` suppresses —
 * and its single result per kind is then adopted into governed form, qualified by this branch. That ordering matters: the
 * branch is **not** made additive, because doing so would silently publish numbers the author believed were overridden.
 *
 * The cascade's own losses are preserved rather than dropped: a key its `null` withdrew becomes a withdrawal note naming
 * the owner that withdrew it, and a value the governed contract cannot restate becomes an `unadopted` note with the
 * contract's closed reason.
 */
function resolveScalar(tiers: readonly BranchTier[]): BranchResolution {
  const entries: UnoPropertyAncestryEntry[] = tiers.map((tier) =>
    Object.freeze({
      level: tier.level,
      id: tier.id,
      ...(tier.properties === undefined ? {} : { properties: tier.properties }),
    }),
  );
  const resolved = resolveUnoProperties(entries);
  if (!resolved.accepted) {
    // The scalar contract owns its own refusals; this module reports the fact contract's closed vocabulary, so a shape
    // failure stays "unreadable" and every declaration failure stays "invalid-declaration".
    return {
      accepted: false,
      reason: resolved.reason === "property:unreadable" ? "fact:unreadable" : "fact:invalid-declaration",
    };
  }

  const declared = resolved.resolved.properties;
  const withdrawals: UnoPageFactsWithdrawal[] = [];
  for (const propertyKey of ["contact.phone", "contact.email"] as const) {
    const entry = declared[propertyKey];
    if (entry === undefined || entry.status !== "suppressed") continue;
    withdrawals.push(
      Object.freeze({
        source: "scalar" as const,
        propertyKey,
        by: Object.freeze({ level: entry.origin.level, id: entry.origin.id }),
      }),
    );
  }

  const adopted = adoptUnoScalarProperties(
    resolved.resolved,
    tiers.map((tier) => Object.freeze({ level: tier.level, id: tier.id })),
  );
  if (!adopted.accepted) return { accepted: false, reason: adopted.reason };

  return {
    accepted: true,
    resolved: adopted.resolved,
    unadopted: Object.freeze(
      adopted.unadopted.map((note) => Object.freeze({ propertyKey: note.propertyKey, reason: note.reason })),
    ),
    withdrawals: Object.freeze(withdrawals),
  };
}

