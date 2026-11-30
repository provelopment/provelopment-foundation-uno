/**
 * Foundation Uno — project a Page's public contact facts (`U05`, completed by `P3`).
 *
 * WHAT THIS IS. The seam between the governed fact architecture and the Connect module. It resolves the facts of one
 * **fully qualified branch** — Entity → Facet → Site → Page → localized representation — keeps exactly the facts that are
 * public *and* explicitly exposed as public contact, translates them into Connect's configuration document, supplies the
 * runtime-proved authority, and returns Connect's decision unchanged.
 *
 * ONE AUTHORITY. There is no second public-contact path. A governed branch is resolved additively by `resolveUnoPageFacts`;
 * a branch that still authors scalar `contact.*` properties is resolved by the same function through the compatibility
 * bridge, and nothing else reads a contact property for publication. The scalar cascade's nearest-wins answer is restated
 * as an adopted fact, so an existing installation keeps its observable result while the source of truth is one contract.
 *
 * WHY THE TRANSLATION LIVES HERE. Facts know authorship; Connect knows publication. Neither learns the other's rules: a
 * public fact that names no surface becomes no method at all, a suppressed fact is gone before this function sees it, and
 * an internal fact can never be described to Connect at all.
 *
 * WHAT IT IS NOT. It does not read a request, a file, an environment value, a clock or a database, it does not render, and
 * it knows nothing about message delivery, recipients or transport. It is a pure function of the validated manifest plus
 * the authority and identity the caller already proved.
 */
import type { UnoManifestGraph } from "../core/efs/manifest-graph";
import { validateUnoManifestGraph } from "../core/efs/manifest-graph";
import { inspectUnoPublicFacts, type UnoResolvedFact } from "../core/efs/property-facts";
import {
  PUBLIC_CONTACT_EXPOSURE,
  PUBLIC_CONTACT_LIMITS,
  projectPublicContact,
  type PublicContactConfiguration,
  type PublicContactMethodDeclaration,
  type PublicContactProjection,
} from "../connect/public-contact";
import { resolveUnoPageFacts, type UnoPageFactsResult } from "./resolve-uno-page-facts";

/** Everything the projection needs, all of it already proved by the caller. */
export interface UnoPublicContactInput {
  /** The validated-or-untrusted authored manifest; it is validated here, never trusted. */
  readonly manifest: unknown;
  readonly facetId: string;
  readonly siteId: string;
  /** The served Page's own id: the fact ancestry is qualified down to the Page being rendered. */
  readonly pageId: string;
  /** The localized representation being rendered: another locale is another branch and another fact set. */
  readonly localeTag: string;
  /** The verified request host. */
  readonly host: string;
  /** The canonical URL the planner proved for this publication; it is the authorisation reference. */
  readonly canonicalUrl: string;
  readonly publicationPublic: boolean;
}

/** The resolved fact set of one Page, or `null` when the graph cannot contain the identity the caller named. */
function resolveFacts(graph: UnoManifestGraph, input: UnoPublicContactInput): UnoPageFactsResult | null {
  if (graph.entities.length !== 1) return null;
  const entity = graph.entities[0];
  if (entity === undefined) return null;
  const facet = entity.facets.find((candidate) => candidate.id === input.facetId);
  if (facet === undefined) return null;
  const site = facet.sites.find((candidate) => candidate.id === input.siteId);
  if (site === undefined) return null;
  return resolveUnoPageFacts({
    graph,
    identity: {
      entityId: entity.id,
      facetId: facet.id,
      siteId: site.id,
      pageId: input.pageId,
      localeTag: input.localeTag,
    },
  });
}


/**
 * Project the public contact facts of one served Page.
 *
 * Every failure to find the identity is `absent`, not `unavailable`: an installation that offers nothing is not broken.
 * A malformed declaration is `unavailable`, and a branch whose facts were all withdrawn is `absent` with
 * `nothing-exposed`, because a public surface cannot be told more than "there is nothing here" without leaking what was
 * withheld.
 *
 * The branch's facts are inspected once: `none` publishes nothing, and `one` and `many` are **both** translated, each
 * method carrying the qualified fact id it came from. Refusing to pick between several is Connect's job, not this
 * function's, so the ambiguity survives all the way to the layer that can act on it.
 */
export function projectUnoPublicContact(input: UnoPublicContactInput): PublicContactProjection {
  const validated = validateUnoManifestGraph(input.manifest);
  // A manifest the graph refuses is not an installation that offers nothing: the declaration itself is unusable, and
  // saying so is the difference between "we publish no contact details" and "our contact details are broken".
  if (!validated.accepted) return { kind: "unavailable", reason: "malformed" };

  const facts = resolveFacts(validated.graph, input);
  if (facts === null || facts.kind === "absent" || facts.kind === "withdrawn") {
    return { kind: "absent", reason: "not-declared" };
  }
  if (facts.kind === "refused") {
    // An identity this graph does not contain is not a broken declaration: it is a branch that publishes nothing. Every
    // other refusal is the author's to fix, and only then is the installation reported as unavailable.
    return facts.reason === "fact:invalid-id"
      ? { kind: "absent", reason: "not-declared" }
      : { kind: "unavailable", reason: "malformed" };
  }

  // Eligibility has exactly one definition, and it is the contract's: public exposure **and** the named
  // `publicContact` grant. `inspectUnoPublicFacts` answers `none` / `one` / `many` per kind and never selects, so every
  // eligible fact reaches Connect and Connect is the layer that refuses to choose between several.
  const visible: UnoResolvedFact[] = [];
  for (const kind of ["phone", "email"] as const) {
    const state = inspectUnoPublicFacts(facts.facts, kind);
    if (state.state === "one") visible.push(state.fact);
    if (state.state === "many") visible.push(...state.facts);
  }
  if (visible.length === 0) {
    // A fact that exists but exposes no public surface is a different state from no fact at all, and the author is told
    // which — without being told what the internal value is.
    const anyFact = facts.facts.phones.length + facts.facts.emails.length > 0;
    return { kind: "absent", reason: anyFact ? "nothing-exposed" : "not-declared" };
  }

  const methods: PublicContactMethodDeclaration[] = [];
  for (const fact of visible.slice(0, PUBLIC_CONTACT_LIMITS.methods)) {
    methods.push({
      channel: fact.kind === "email" ? "email" : "telephone",
      value: fact.value,
      ...(fact.label === undefined ? {} : { label: fact.label }),
      ...(fact.kind === "phone" && fact.extension !== undefined ? { extension: fact.extension } : {}),
      expose: [PUBLIC_CONTACT_EXPOSURE],
      factId: fact.id,
      // Provenance is the declaring tier: the last tier of the qualified branch the fact itself carries.
      origin: { level: fact.owner.level, id: fact.owner.id },
    });
  }

  const entity = validated.graph.entities[0];
  const site = entity?.facets
    .find((candidate) => candidate.id === input.facetId)
    ?.sites.find((candidate) => candidate.id === input.siteId);
  if (entity === undefined || site === undefined) return { kind: "absent", reason: "not-declared" };

  const configuration: PublicContactConfiguration = {
    sites: { [site.id]: { siteId: site.id, authorizationRef: input.canonicalUrl, methods } },
  };

  return projectPublicContact({
    authority: {
      deploymentId: input.host,
      ownerId: entity.id,
      siteId: site.id,
      authorizationRef: input.canonicalUrl,
      publicationPublic: input.publicationPublic,
    },
    configuration,
  });
}

