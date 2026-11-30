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


/** One closed public-contact diagnostic. Codes and channel names only; never a value, an id or an owner. */
export type UnoPublicContactDiagnosticCode =
  | "contact-facts-none"
  | "contact-facts-withdrawn"
  | "contact-facts-unusable"
  | "contact-facts-unexposed"
  | "contact-facts-refused"
  | "contact-facts-ambiguous";

/** One inspection: the publication decision, plus what an author or operator should know about it. */
export interface UnoPublicContactInspection {
  readonly projection: PublicContactProjection;
  readonly diagnostics: readonly (
    | { readonly code: Exclude<UnoPublicContactDiagnosticCode, "contact-facts-ambiguous"> }
    | {
        readonly code: "contact-facts-ambiguous";
        readonly channels: readonly ("email" | "telephone")[];
      }
  )[];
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
  return inspectUnoPublicContact(input).projection;
}

/**
 * Project the public contact facts of one served Page, and say — in closed codes only — why they are what they are.
 *
 * The diagnostics are the author's and the operator's answer to "why does my page publish nothing?", and they are the
 * answer to an **ambiguous** channel in particular: several eligible facts on one channel is a deliberate refusal to
 * choose, not an absence, and an author needs to be told that rather than left guessing. Nothing here can carry a value,
 * an address, a fact id or an owner.
 */
export function inspectUnoPublicContact(input: UnoPublicContactInput): UnoPublicContactInspection {
  const validated = validateUnoManifestGraph(input.manifest);
  // A manifest the graph refuses is not an installation that offers nothing: the declaration itself is unusable, and
  // saying so is the difference between "we publish no contact details" and "our contact details are broken".
  if (!validated.accepted) {
    return {
      projection: { kind: "unavailable", reason: "malformed" },
      diagnostics: [{ code: "contact-facts-refused" }],
    };
  }

  const facts = resolveFacts(validated.graph, input);
  if (facts === null || facts.kind === "absent") {
    return { projection: { kind: "absent", reason: "not-declared" }, diagnostics: [{ code: "contact-facts-none" }] };
  }
  if (facts.kind === "withdrawn") {
    return { projection: { kind: "absent", reason: "not-declared" }, diagnostics: [{ code: "contact-facts-withdrawn" }] };
  }
  if (facts.kind === "unusable") {
    return { projection: { kind: "absent", reason: "not-declared" }, diagnostics: [{ code: "contact-facts-unusable" }] };
  }
  if (facts.kind === "refused") {
    // An identity this graph does not contain is not a broken declaration: it is a branch that publishes nothing. Every
    // other refusal is the author's to fix, and only then is the installation reported as unavailable.
    return facts.reason === "fact:invalid-id"
      ? { projection: { kind: "absent", reason: "not-declared" }, diagnostics: [{ code: "contact-facts-none" }] }
      : { projection: { kind: "unavailable", reason: "malformed" }, diagnostics: [{ code: "contact-facts-refused" }] };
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
    return anyFact
      ? { projection: { kind: "absent", reason: "nothing-exposed" }, diagnostics: [{ code: "contact-facts-unexposed" }] }
      : { projection: { kind: "absent", reason: "not-declared" }, diagnostics: [{ code: "contact-facts-none" }] };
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
  if (entity === undefined || site === undefined) {
    return { projection: { kind: "absent", reason: "not-declared" }, diagnostics: [{ code: "contact-facts-none" }] };
  }

  const configuration: PublicContactConfiguration = {
    sites: { [site.id]: { siteId: site.id, authorizationRef: input.canonicalUrl, methods } },
  };

  const projection = projectPublicContact({
    authority: {
      deploymentId: input.host,
      ownerId: entity.id,
      siteId: site.id,
      authorizationRef: input.canonicalUrl,
      publicationPublic: input.publicationPublic,
    },
    configuration,
  });

  // An ambiguous channel is the one diagnostic that needs a subject: several eligible facts on one channel is a deliberate
  // refusal to choose, and the author must be told which channel to disambiguate. Only the channel names are reported.
  if (projection.kind === "available" && projection.ambiguous.length > 0) {
    return {
      projection,
      diagnostics: [{ code: "contact-facts-ambiguous", channels: projection.ambiguous }],
    };
  }
  if (projection.kind === "unavailable") {
    return { projection, diagnostics: [{ code: "contact-facts-refused" }] };
  }
  return { projection, diagnostics: [] };
}

