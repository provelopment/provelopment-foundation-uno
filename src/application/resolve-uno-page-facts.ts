/**
 * Foundation Uno — resolve the governed contact facts of one authored Page (`P2`).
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
import type { UnoFactBag } from "../core/efs/property-facts";
import {
  resolveUnoFactAncestry,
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

/** The fact outcome of one Page: nothing authored, one resolved set, or one closed refusal. */
export type UnoPageFactsResult =
  | { readonly kind: "absent" }
  | {
      readonly kind: "resolved";
      readonly source: UnoPageFactsSource;
      readonly facts: UnoResolvedFacts;
      readonly authored: readonly UnoPageFactsAuthoring[];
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
  // A branch that authors only labels owns no contact fact, so the honest answer is "nothing", not an empty set.
  if (resolved.resolved.phones.length === 0 && resolved.resolved.emails.length === 0) {
    return Object.freeze({ kind: "absent" as const });
  }
  return Object.freeze({
    kind: "resolved" as const,
    source: governed ? ("governed" as const) : ("scalar" as const),
    facts: resolved.resolved,
    authored: Object.freeze(authored),
  });
}


/** The additive resolution of a branch that authored governed facts. */
function resolveGoverned(
  tiers: readonly BranchTier[],
):
  | { readonly accepted: true; readonly resolved: UnoResolvedFacts }
  | { readonly accepted: false; readonly reason: UnoFactRefusal } {
  return resolveUnoFactAncestry(
    tiers.map((tier) =>
      Object.freeze({
        level: tier.level,
        id: tier.id,
        ...(tier.facts === undefined ? {} : { facts: tier.facts }),
      }),
    ),
  );
}

/**
 * The compatibility resolution of a branch that authored scalar properties.
 *
 * The scalar cascade decides exactly as it always has — nearest declaration wins, omission inherits, `null` suppresses —
 * and its single result per kind is then adopted into governed form, qualified by this branch. That ordering matters: the
 * branch is **not** made additive, because doing so would silently publish numbers the author believed were overridden.
 */
function resolveScalar(
  tiers: readonly BranchTier[],
):
  | { readonly accepted: true; readonly resolved: UnoResolvedFacts }
  | { readonly accepted: false; readonly reason: UnoFactRefusal } {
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
  const adopted = adoptUnoScalarProperties(
    resolved.resolved,
    tiers.map((tier) => Object.freeze({ level: tier.level, id: tier.id })),
  );
  return adopted.accepted ? adopted : { accepted: false, reason: adopted.reason };
}
