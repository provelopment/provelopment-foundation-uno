/**
 * Foundation Uno — the server-only multi-Site serving composition (`UNO-WO-028 / R01`, `UNO-WO-095 / R01`).
 *
 * The single trusted IO boundary between Next.js and the accepted U03/U04 contracts. It reads the two fixed committed
 * declarations through one fixed deployment root, resolves the committed authority (the legacy one-Site form or the
 * version-2 all-Sites address declaration) and answers one question per request: which Site owns this authority and
 * whole-segment prefix, and may that Site serve this address?
 *
 * The request `host` is a plain **untrusted lookup key**. It is lowercased, shape-checked and compared for exact equality
 * against the origins the validated declaration already binds; it is never used to construct an origin and never falls back
 * to a default, an entry position, a forwarded header, the scheme or the environment. An authority no binding declares
 * matches nothing. This module reads no request header itself: only the thin document edge does, and it passes the value
 * here as an argument.
 */
import { createHash } from "node:crypto";

import {
  readUnoDeclarationSnapshot,
  readUnoDeclarationValue,
  type UnoDeclarationSnapshot,
} from "../adapters/efs/uno-confined-source-reader";
import { readUnoOwnedMedia, type UnoOwnedMediaOwner } from "../adapters/assets/uno-owned-media-reader";
import { planUnoPageAssets, readUnoPageAssetOccurrence, type UnoPageAssetPlan } from "../application/plan-uno-page-assets";
import { planUnoPublicDiscovery, type UnoPublicDiscoveryEntry } from "../application/plan-uno-public-discovery";
import { planUnoPublishedPage, type UnoPublishedPageAccepted } from "../application/plan-uno-published-page";
import { resolveUnoCommittedBase } from "../application/resolve-uno-committed-base";
import { readUnoDeployEnvironment, type UnoDeployEnvironment } from "../adapters/deploy/uno-deploy-environment";
import { resolveUnoDeployOrigin, UNO_NEUTRAL_BASE_CANONICAL } from "./uno-deploy-origin";
import { resolveUnoCommittedLocales } from "../application/resolve-uno-committed-locales";
import {
  UNO_SOURCE_LIMITS,
  loadUnoCandidateSource,
} from "../adapters/efs/uno-confined-source-reader";
import {
  UNO_MEDIA_NOMINAL_SIZE,
  readUnoOwnedAssetRef,
  unoOwnedMediaImageSize,
  type UnoPageMedia,
  type UnoResolvedImage,
  type UnoResolvedMedia,
} from "../core/assets/uno-owned-media";
import {
  UNO_SITE_ADDRESS_CONFIG_VERSION,
  selectUnoEntryBinding,
  validateUnoSiteAddressConfig,
  type UnoSiteAddressBinding,
  type UnoSiteAddressConfig,
} from "../core/efs/uno-config";
import { decideUnoReadiness, type UnoReadinessOutcome } from "../core/deploy/uno-readiness";
import { localePathKey } from "../core/efs/uno-locales";
import {
  resolveUnoLanguageLabels,
  UNO_DICTIONARY_REFERENCE_LOCALE,
  unoLanguageEndonym,
} from "../core/i18n/uno-dictionary";
import {
  validateUnoPresentationConfig,
  selectUnoPresentationSite,
  type UnoPresentationConfig,
  type UnoPresentationRefusal,
  type UnoPresentationSiteKey,
} from "../core/efs/uno-presentation";
import { planUnoSiteNavigation, type UnoSiteNavigationOutcome } from "../application/plan-uno-site-navigation";
import {
  planUnoSiteSwitch,
  type UnoSiteSwitchAbsence,
  type UnoSiteSwitchCandidate,
  type UnoSiteSwitchPlan,
} from "../application/plan-uno-site-switch";
import {
  planUnoContextChoices,
  resolveUnoContextGroupTarget,
  type UnoContextChoicesAbsence,
  type UnoContextFacetCandidate,
  type UnoContextLanguageCandidate,
  type UnoContextPageCandidate,
  type UnoContextSelectorPlan,
  type UnoContextSiteCandidate,
} from "../application/plan-uno-context-choices";
import { readUnoServingDictionary } from "./uno-dictionaries";
import { unoPreferenceReturnPath } from "./uno-preference-href";
import { resolveUnoContactWebhookConfig } from "../adapters/contact/uno-contact-webhook";
import { inspectUnoPublicContact } from "../application/project-uno-public-contact";
import { authorizeUnoContactRender } from "../core/contact/uno-contact-authorization";
import { readUnoContactContractCompatibility } from "../core/contact/uno-mail-contract";
import { evaluateUnoContactEnablement } from "../core/contact/uno-contact-enablement";
import { selectUnoMailTransport } from "../adapters/mail/uno-mail-transport-selection";
import { readUnoContactFormEnablement, readUnoContactPolicy } from "../adapters/mail/uno-contact-delivery-environment";
import {
  UNO_CONTACT_CAPABILITY_ID,
  type UnoContactField,
} from "../core/modules/builtin/interaction-contact";
import { resolveUnoApplicationLinks } from "../core/links/uno-application-link";
import { readUnoActionFacts, type UnoActionFacts } from "./uno-action-capabilities";
import { createUnoActionResolvers } from "./uno-action-resolvers";
import { createUnoApplicationLinkResolvers } from "../composition/uno-application-links";
import { unoPageModulesAdmitted } from "../composition/uno-composition";
import { resolveUnoAnalyticsForward } from "../adapters/analytics/uno-analytics-forward";
import {
  buildUnoCandidateRouteIndex,
  buildUnoSiteRouteIndex,
  matchUnoSiteRouteCandidate,
  type UnoRouteCandidate,
  type UnoSiteRouteCandidate,
} from "../core/efs/uno-route-address";
import { HOME_CONTENT_SLUG } from "../core/page-content";
import type { UnoSectionNode } from "../core/page-document";

/** The closed refusal vocabulary of this boundary: one literal per failure family. */
export type UnoServingRefusal =
  | "serving:input-invalid"
  | "serving:authority-unavailable"
  | "serving:deploy-origin-invalid"
  | "serving:publication-refused"
  | "serving:renderer-unavailable"
  | "serving:media-unavailable"
  | "serving:discovery-unavailable";

/** A Page that may be served: an accepted published plan plus the media and occurrence ledger it declared. */
export type UnoServingPageOutcome =
  | {
      readonly status: "served";
      readonly page: UnoPublishedPageAccepted;
      readonly media?: UnoPageMedia;
      readonly assets?: UnoPageAssetPlan;
      /** `UNO-WO-104 / R01`: proven, server-only canonical URLs keyed `${section.id}:${itemIndex}`. */
      readonly routeHrefs?: ReadonlyMap<string, string>;
    }
  | { readonly status: "not-served"; readonly reason: UnoServingRefusal };

/** A short-alias outcome: one temporary redirect target, or nothing at all. */
export type UnoServingAliasOutcome =
  | { readonly status: "redirect"; readonly location: string }
  | { readonly status: "none"; readonly reason: UnoServingRefusal };

/** One request decision, as the document, metadata, route and refusal responder each need it. */
export type UnoServingDecision =
  | {
      readonly kind: "page";
      readonly page: UnoPublishedPageAccepted;
      readonly media?: UnoPageMedia;
      readonly routeHrefs?: ReadonlyMap<string, string>;
    }
  | { readonly kind: "redirect"; readonly location: string }
  | { readonly kind: "refused"; readonly reason: UnoServingRefusal };


/** The committed authority: the legacy one-Site form, the version-2 all-Sites form, or a refusal. */
type ServingAuthority =
  | {
      readonly mode: "legacy";
      readonly root: string;
      readonly manifest: unknown;
      readonly selection: unknown;
      readonly canonical: string;
      readonly aliases: readonly string[];
    }
  | {
      readonly mode: "qualified";
      readonly root: string;
      readonly manifest: unknown;
      readonly selection: unknown;
      readonly bindings: readonly UnoSiteAddressBinding[];
    }
  | { readonly mode: "refused"; readonly reason: UnoServingRefusal };

/** The qualified branch, named so helpers need no narrowing gymnastics. */
type QualifiedAuthority = Extract<ServingAuthority, { mode: "qualified" }>;

/** The declared version of an untrusted declaration record, or `null` when it states none. */
function declaredVersion(value: unknown): number | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const version = (value as { readonly version?: unknown }).version;
  return typeof version === "number" && Number.isInteger(version) ? version : null;
}

/**
 * The declaration is resolved **once per process**, and re-resolved when it changes.
 *
 * WHY. `readAuthority` validates the whole authored graph, so its cost grows with the number of Pages, and every planner entry
 * point calls it. Discovery plans each candidate through one of those entry points, which made a sitemap plan cost
 * `Pages × validate(whole graph)` — measured at 19 ms per published Page, 2.8 s for the 149-Page demonstration, on every call.
 * The sitemap route pays that per request, and a unit test with a five-second budget was the first thing to hit it. The
 * declaration is a build input: it does not change while a process serves it, so the second and later reads are pure waste.
 *
 * WHY THIS KEY. A cache that cannot notice a change would be worse than the cost it removes, so the key carries the identity the
 * answer actually depends on: each declaration file's size and modification time (a regenerated manifest invalidates), and the
 * deployment statement's own environment (a hosted origin replaces the reserved example origin, and a test that states a
 * different deployment must not read the previous answer). Nothing else is memoised: every request still reads its Page source,
 * still resolves its addresses and is still validated.
 */
let authorityMemo: { readonly key: string; readonly value: ServingAuthority } | null = null;

/**
 * Freeze one resolved declaration, in place, once per snapshot (`UNO-LIVE-01`).
 *
 * WHY. The route index is memoised against the identity of the two declarations it was built from, and an identity-keyed cache is
 * only sound while the value behind that identity cannot change. The declarations this module resolves are a snapshot: they are
 * read as content, validated once, and replaced wholesale when the files they came from differ. Freezing them says so in the type
 * system's own terms, so nothing downstream can rewrite a declaration into disagreement with an answer already derived from it —
 * and it is what allows the index memo to engage at all, because an unfrozen value never gets a memoised answer.
 *
 * WHAT IT DOES NOT DO. It changes no value, adds no field and refuses nothing: a declaration that was accepted before this freeze
 * is accepted with exactly the same content after it.
 */
function freezeDeclarationValue<T>(value: T): T {
  if (typeof value !== "object" || value === null) return value;
  for (const child of Object.values(value as Record<string, unknown>)) freezeDeclarationValue(child);
  return Object.freeze(value);
}

/** Freeze the declarations one resolved authority was built from. A refused authority carries none. */
function freezeAuthorityDeclarations(authority: ServingAuthority): ServingAuthority {
  if (authority.mode === "refused") return authority;
  freezeDeclarationValue(authority.manifest);
  freezeDeclarationValue(authority.selection);
  return authority;
}

/**
 * Resolve the committed authority from the two fixed declarations.
 *
 * A version-2 declaration is validated **once**, so the validated binding set is the only authority downstream and an
 * invalid multi-Site declaration can never be partially served.
 */
function readAuthority(root: string = process.cwd()): ServingAuthority {
  // One snapshot, one statement: the identity and the authority it names come from the same read of the same files.
  const snapshot = readUnoDeclarationSnapshot(root);
  const statement = readUnoDeployEnvironment();
  const key = `${root}::${snapshot.identity}::${JSON.stringify(statement)}`;
  if (authorityMemo !== null && authorityMemo.key === key) return authorityMemo.value;
  const value = freezeAuthorityDeclarations(resolveAuthority(root, snapshot, statement));
  authorityMemo = Object.freeze({ key, value });
  return value;
}

/** Resolve and validate the declaration now, bypassing the memo — from the snapshot that produced the identity. */
function resolveAuthority(
  root: string,
  snapshot: UnoDeclarationSnapshot,
  statement: UnoDeployEnvironment,
): ServingAuthority {
  const manifest = snapshot.manifest;
  const selection = snapshot.selection;
  if (manifest === null || selection === null) {
    return { mode: "refused", reason: "serving:authority-unavailable" };
  }

  if (declaredVersion(selection) === UNO_SITE_ADDRESS_CONFIG_VERSION) {
    const addresses = validateUnoSiteAddressConfig(selection, manifest);
    if (!addresses.accepted) return { mode: "refused", reason: "serving:authority-unavailable" };
    // The deployment statement applies to an address map exactly as it applies to a single base: a **hosted** deployment that
    // states the origin it is served on replaces the reserved example origin, and nothing else. A binding that names a real
    // origin is the adopter's own declaration and is never rewritten, so a Facet with an unrelated domain keeps it.
    const entry = selectUnoEntryBinding(addresses.config);
    const committedCanonical =
      entry === undefined ? UNO_NEUTRAL_BASE_CANONICAL : `${entry.origin}${entry.pathPrefix}`;
    const deployed = resolveUnoDeployOrigin({
      statement,
      committedCanonical,
      profile: snapshot.deploymentProfile,
    });
    if (deployed.mode === "refused") return { mode: "refused", reason: "serving:deploy-origin-invalid" };

    const bindings =
      deployed.mode === "declared"
        ? addresses.config.sites.map((binding) =>
            binding.origin === UNO_NEUTRAL_BASE_CANONICAL
              ? Object.freeze({ ...binding, origin: deployed.origin })
              : binding,
          )
        : addresses.config.sites;

    // Fail closed if the statement would make two Sites claim one address: the declared map was valid, and a rewrite must not
    // turn two distinct owners into one.
    const claimed = new Set<string>();
    for (const binding of bindings) {
      const address = `${binding.origin}${binding.pathPrefix}`;
      if (claimed.has(address)) return { mode: "refused", reason: "serving:authority-unavailable" };
      claimed.add(address);
    }
    // Downstream publication inputs re-read the declaration, so the statement must be carried **in** it: routing and
    // publication then agree about which origin each Site answers on, and no second copy of the rule exists. The sites are
    // re-spelled in their **authored** form — an empty prefix or alias list is omitted, because a validated binding
    // serialises `pathPrefix: ""` and that is not an accepted *input* spelling of "no prefix".
    const authoredSites = (list: readonly UnoSiteAddressBinding[]): readonly unknown[] =>
      list.map((binding) => ({
        facetId: binding.facetId,
        siteId: binding.siteId,
        origin: binding.origin,
        // The declared spelling of a prefix is slash-delimited; the validated one is not, so it is re-spelled here.
        ...(binding.pathPrefix === "" ? {} : { pathPrefix: `${binding.pathPrefix}/` }),
        ...(binding.aliases.length === 0 ? {} : { aliases: [...binding.aliases] }),
      }));
    const resolved =
      deployed.mode === "declared"
        ? { ...(selection as Record<string, unknown>), sites: authoredSites(bindings) }
        : selection;
    return { mode: "qualified", root, manifest, selection: resolved, bindings };
  }

  const committed = resolveUnoCommittedBase({ manifest, selection });
  if (!committed.accepted) return { mode: "refused", reason: "serving:authority-unavailable" };
  // A deployment states the origin it is actually served on. The neutral declaration stands when no statement exists; a
  // statement that is present and invalid refuses, because serving the reserved example origin as if it were real would
  // publish canonical metadata no visitor can reach.
  const deployed = resolveUnoDeployOrigin({
    statement,
    committedCanonical: committed.base.canonical,
    profile: snapshot.deploymentProfile,
  });
  if (deployed.mode === "refused") return { mode: "refused", reason: "serving:deploy-origin-invalid" };

  return {
    mode: "legacy",
    root,
    manifest,
    selection,
    canonical: deployed.mode === "declared" ? deployed.origin : committed.base.canonical,
    aliases: committed.base.aliases,
  };
}


/** One absolute address of this build, or `null` when the shape cannot be one. */
function normalizePathname(pathname: unknown): string | null {
  if (typeof pathname !== "string") return null;
  if (pathname.length === 0 || pathname.length > 240) return null;
  if (!pathname.startsWith("/")) return null;
  if (/[?#%\\:\s]/u.test(pathname)) return null;
  if (pathname.length > 1 && pathname.endsWith("/")) return null;
  return pathname;
}

/**
 * Normalize an untrusted request authority for exact comparison against a configured origin.
 *
 * Only a lowercase DNS authority with an optional explicit port survives; a scheme, credentials, path, space, bracket,
 * trailing dot or empty label is refused. A different port, case or punycode form therefore simply matches no binding.
 */
function normalizeHost(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (value.length === 0 || value.length > 260) return null;
  const host = value.toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::\d{1,5})?$/u.test(host)) return null;
  if (host.includes("..")) return null;
  return host;
}

/** One request authority, where the empty string means the legacy, authority-less form. */
function readHost(hostInput: unknown): string | null {
  if (hostInput === undefined || hostInput === "") return "";
  return normalizeHost(hostInput);
}

/** The declared authority of one configured origin: scheme removed, lowercased, port preserved. */
function hostOfOrigin(origin: string): string | null {
  const marker = origin.indexOf("://");
  if (marker < 0) return null;
  return normalizeHost(origin.slice(marker + 3));
}

/** One whole-segment, lowercase public path prefix, as a validated declaration spells it. */
const DECLARED_PATH_PREFIX = /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*)(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/u;

/**
 * Split one stored alias string into the authority and the path prefix it claims.
 *
 * The stored form is the validator's own `origin + pathPrefix` string, so this only re-reads it: the authority is
 * normalized exactly as a request authority is, and a prefix survives only when it is a whole-segment lowercase path.
 * Anything else yields `null` and therefore claims nothing at all.
 */
function splitDeclaredAddress(address: string): { readonly host: string; readonly prefix: string } | null {
  const marker = address.indexOf("://");
  if (marker < 0) return null;
  const rest = address.slice(marker + 3);
  const slash = rest.indexOf("/");
  const host = normalizeHost(slash < 0 ? rest : rest.slice(0, slash));
  if (host === null) return null;
  const prefix = slash < 0 ? "" : rest.slice(slash);
  if (prefix !== "" && !DECLARED_PATH_PREFIX.test(prefix)) return null;
  return { host, prefix };
}

/** One declared alias already translated into the address its owning Site actually publishes. */
export interface UnoServingAliasTarget {
  readonly facetId: string;
  readonly siteId: string;
  /** The owning Site's canonical authority, taken from its stored origin — never from the request. */
  readonly host: string;
  /** The owning Site's canonical pathname: the alias prefix replaced by that same binding's canonical prefix. */
  readonly pathname: string;
  /** The owning Site's canonical URL, assembled from stored values only. */
  readonly canonicalUrl: string;
}

/** The verdict of matching one request against every declared Site-address alias. */
export type UnoServingAliasAddressMatch =
  | { readonly status: "match"; readonly match: UnoServingAliasTarget }
  | { readonly status: "none" }
  | { readonly status: "ambiguous" };

/**
 * Translate one request into the canonical address of the Site that declared it as an alias.
 *
 * This is a **pure** translation: it reads nothing, binds nothing and publishes nothing. A request matches an alias only
 * by exact authority equality and a whole-segment prefix, so `/docs-older` never matches `/docs-old`, a different
 * authority matches nothing, and a suffix is carried over unchanged instead of a locale being invented. An alias root
 * (`/docs-old` with no suffix) names no authored locale and therefore claims nothing. Two claims on one request are
 * reported as ambiguous — never resolved by declaration order, array position or a default.
 */
export function matchUnoServingAliasAddress(
  bindings: readonly UnoSiteAddressBinding[],
  host: unknown,
  pathname: unknown,
): UnoServingAliasAddressMatch {
  const requestHost = normalizeHost(host);
  const requestPath = normalizePathname(pathname);
  if (requestHost === null || requestPath === null) return { status: "none" };

  const claims: UnoServingAliasTarget[] = [];
  for (const binding of bindings) {
    const canonicalHost = hostOfOrigin(binding.origin);
    if (canonicalHost === null) continue;
    for (const alias of binding.aliases) {
      const declared = splitDeclaredAddress(alias);
      if (declared === null || declared.prefix === "" || declared.host !== requestHost) continue;
      const suffix =
        requestPath === declared.prefix
          ? ""
          : requestPath.startsWith(`${declared.prefix}/`)
            ? requestPath.slice(declared.prefix.length)
            : null;
      if (suffix === null || suffix === "") continue;
      const canonicalPath = `${binding.pathPrefix}${suffix}`;
      // The translated address must itself be a whole-segment public path: no dot segment, empty segment or stray
      // character may ride across from the alias request into the destination.
      if (!DECLARED_PATH_PREFIX.test(canonicalPath)) continue;
      claims.push({
        facetId: binding.facetId,
        siteId: binding.siteId,
        host: canonicalHost,
        pathname: canonicalPath,
        canonicalUrl: `${binding.origin}${canonicalPath}`,
      });
    }
  }

  if (claims.length === 0) return { status: "none" };
  if (claims.length > 1) return { status: "ambiguous" };
  return { status: "match", match: claims[0] as UnoServingAliasTarget };
}


/** The bindings one request authority owns. An unknown authority owns none, so it can authorise nothing. */
function bindingsForHost(authority: ServingAuthority, host: string): readonly UnoSiteAddressBinding[] {
  if (authority.mode !== "qualified" || host.length === 0) return [];
  return authority.bindings.filter((binding) => hostOfOrigin(binding.origin) === host);
}

/** The Site-local path of one candidate, spelled as a request pathname carries it. */
function requestPathOf(binding: UnoSiteAddressBinding, candidatePathname: string): string {
  return binding.pathPrefix === "" ? candidatePathname : `${binding.pathPrefix}${candidatePathname}`;
}

/**
 * Both accepted call shapes, normalized once.
 *
 * The `(pathname)` string form carries no request authority and therefore never qualifies a version-2 request; the
 * `{ host, pathname }` object form is the qualified one. One helper serves every entry point, so no caller can silently
 * drop its pathname and no entry point can disagree with another about the same request.
 */
function readRequestInput(
  request: unknown,
  pathnameInput?: unknown,
): { readonly host: string; readonly pathname: string } | null {
  const stringForm = typeof request === "string";
  const host = stringForm ? "" : readHost((request as { readonly host?: unknown } | null)?.host);
  const rawPathname = stringForm
    ? request
    : (pathnameInput ?? (request as { readonly pathname?: unknown } | null)?.pathname);
  const pathname = normalizePathname(rawPathname);
  if (host === null || pathname === null) return null;
  return Object.freeze({ host, pathname });
}


/** One mutable section projection while a plan is resolved into render-ready media. */
interface MutableSectionMedia {
  image?: UnoResolvedImage;
  video?: UnoResolvedMedia;
  poster?: UnoResolvedImage;
  captions?: UnoResolvedMedia;
  items?: UnoResolvedImage[];
}

/** The accepted Page's own identity: the only thing that may select a `page`-zone capsule directory. */
function ownerOf(page: UnoPublishedPageAccepted): UnoOwnedMediaOwner {
  return { entityId: page.identity.entityId, facetId: page.identity.facetId, siteId: page.identity.siteId };
}

/**
 * Resolve and verify every asset one accepted Page declares.
 *
 * All-or-nothing: a missing, oversized, wrongly signed, escaping or integrity-mismatched occurrence refuses the whole Page
 * rather than dropping one module from a published document.
 */
function resolvePageMedia(
  root: string,
  page: UnoPublishedPageAccepted,
  plan: UnoPageAssetPlan,
): { readonly ok: true; readonly media: UnoPageMedia } | { readonly ok: false } {
  const owner = ownerOf(page);
  const bySection = new Map<string, MutableSectionMedia>();

  for (const occurrence of plan.occurrences) {
    const decision = readUnoOwnedAssetRef(occurrence.ref, occurrence.purpose);
    if (!decision.ok) return { ok: false };

    const read = readUnoOwnedMedia({
      repoRoot: root,
      owner,
      decision: decision.decision,
      full: occurrence.purpose !== "video",
    });
    if (!read.accepted) return { ok: false };

    const current = bySection.get(occurrence.sectionId) ?? {};
    if (occurrence.purpose === "captions") {
      current.captions = { src: occurrence.url, type: decision.decision.mime };
    } else if (occurrence.purpose === "video") {
      current.video = { src: occurrence.url, type: decision.decision.mime };
    } else {
      const size = unoOwnedMediaImageSize(read.bytes, decision.decision.extension);
      const image: UnoResolvedImage = {
        src: occurrence.url,
        type: decision.decision.mime,
        width: size?.width ?? UNO_MEDIA_NOMINAL_SIZE.width,
        height: size?.height ?? UNO_MEDIA_NOMINAL_SIZE.height,
      };
      if (occurrence.slot === "poster") {
        current.poster = image;
      } else if (occurrence.itemIndex >= 0) {
        const items = current.items === undefined ? [] : [...current.items];
        items[occurrence.itemIndex] = image;
        current.items = items;
      } else {
        current.image = image;
      }
    }
    bySection.set(occurrence.sectionId, current);
  }

  return { ok: true, media: bySection as UnoPageMedia };
}

/** Whether the loader's own candidate is exactly the request-scoped match: no sibling Site may substitute. */
function sameQualifiedCandidate(loaded: UnoRouteCandidate, matched: UnoSiteRouteCandidate): boolean {
  return (
    loaded.facetId === matched.facetId &&
    loaded.siteId === matched.siteId &&
    loaded.entityId === matched.entityId &&
    loaded.pathname === matched.pathname
  );
}

/** Whether a planned Page is exactly the matched candidate's Site and declared public address. */
function sameQualifiedPage(page: UnoPublishedPageAccepted, candidate: UnoSiteRouteCandidate): boolean {
  return (
    page.identity.facetId === candidate.facetId &&
    page.identity.siteId === candidate.siteId &&
    page.identity.entityId === candidate.entityId &&
    page.delivery.canonicalUrl === candidate.address
  );
}

/** One authored `routeTarget` occurrence, keyed by its already validated section id and item index. */
interface UnoRouteIntent {
  readonly key: string;
  readonly target: string;
}

/**
 * `UNO-WO-104 / R01`: collect every authored site-local route intent in one accepted Page, walking nested layout
 * children rather than only a top-level list. The key is deterministic `${section.id}:${itemIndex}`.
 */
function collectRouteIntents(nodes: readonly UnoSectionNode[], out: UnoRouteIntent[]): void {
  for (const node of nodes) {
    if (node.module === "content.prose") {
      const props = node.props as { readonly variant?: unknown; readonly items?: unknown };
      if (props.variant === "list" && Array.isArray(props.items)) {
        props.items.forEach((item: unknown, index: number) => {
          if (item === null || typeof item !== "object") return;
          const routeTarget = (item as { readonly routeTarget?: unknown }).routeTarget;
          if (typeof routeTarget === "string") out.push({ key: `${node.id}:${index}`, target: routeTarget });
        });
      }
    }
    // `F6.7`: a stand-alone action list carries the same intent, keyed by its own section id and index, so one action route
    // is proved exactly like one list route — by this Site's publication authority, never by being spelled in JSON.
    if (node.module === "content.actions") {
      const props = node.props as { readonly items?: unknown };
      if (Array.isArray(props.items)) {
        props.items.forEach((item: unknown, index: number) => {
          if (item === null || typeof item !== "object") return;
          const routeTarget = (item as { readonly routeTarget?: unknown }).routeTarget;
          if (typeof routeTarget === "string") out.push({ key: `${node.id}:${index}`, target: routeTarget });
        });
      }
    }
    const children = (node as { readonly children?: readonly UnoSectionNode[] }).children;
    if (Array.isArray(children)) collectRouteIntents(children, out);
  }
}

/** Finish one accepted plan: the renderer gate, then the all-or-nothing owned-media preflight. */
function finishPage(
  root: string,
  planned: UnoPublishedPageAccepted,
  publicPath: string,
  routeHrefs?: ReadonlyMap<string, string>,
): UnoServingPageOutcome {
  if (planned.document.kind !== "json") return { status: "served", page: planned };
  if (planned.document.pageDocument === undefined) {
    return { status: "not-served", reason: "serving:renderer-unavailable" };
  }
  // The composition root is the one authority on which modules this build enables. A document naming a module it
  // does not enable is refused rather than rendered partially.
  if (!unoPageModulesAdmitted(planned.document.pageDocument.sections)) {
    return { status: "not-served", reason: "serving:renderer-unavailable" };
  }
  // The locator carries the address this Page was served at, so it names one Page even when several Sites share the authority.
  const assets = planUnoPageAssets(planned, publicPath);
  if (assets.status !== "planned") return { status: "not-served", reason: "serving:media-unavailable" };
  const resolved = resolvePageMedia(root, planned, assets.plan);
  if (!resolved.ok) return { status: "not-served", reason: "serving:media-unavailable" };
  return routeHrefs === undefined
    ? { status: "served", page: planned, media: resolved.media, assets: assets.plan }
    : { status: "served", page: planned, media: resolved.media, assets: assets.plan, routeHrefs };
}

/**
 * `UNO-WO-104 / R01`: prove one authored route intent on the **same** qualified Site as the source Page.
 *
 * Nothing is derived from request authority: candidate, host, prefix and canonical all come from the stored declaration,
 * and `planUnoPublishedPage()` remains the sole publication authority. A missing, draft, unlisted, wrong-Facet,
 * wrong-Site, wrong-locale, ambiguous or mismatching target yields one closed refusal, so the whole source Page is
 * refused rather than a partially linked list.
 */
async function projectQualifiedRouteTarget(
  authority: Extract<ServingAuthority, { readonly mode: "qualified" }>,
  source: UnoPublishedPageAccepted,
  target: string,
): Promise<string | null> {
  const index = buildUnoSiteRouteIndex(authority.manifest, authority.selection);
  if (!index.accepted) return null;
  const matches = index.candidates.filter(
    (candidate) =>
      candidate.entityId === source.identity.entityId &&
      candidate.facetId === source.identity.facetId &&
      candidate.siteId === source.identity.siteId &&
      candidate.localeTag === source.identity.localeTag &&
      candidate.routePath === target,
  );
  if (matches.length !== 1) return null;
  const candidate = matches[0];
  if (candidate === undefined) return null;
  const storedPathname = `${candidate.pathPrefix}${candidate.pathname}`;
  const loaded = await loadUnoCandidateSource({
    repoRoot: authority.root,
    host: candidate.host,
    pathname: storedPathname,
    manifest: authority.manifest,
    selection: authority.selection,
  });
  if (!loaded.accepted || !sameQualifiedCandidate(loaded.candidate, candidate)) return null;
  const planned = planUnoPublishedPage({
    manifest: authority.manifest,
    selection: authority.selection,
    site: { facetId: candidate.facetId, siteId: candidate.siteId },
    host: candidate.host,
    pathname: storedPathname,
    loadedSource: { accepted: true, candidate: loaded.candidate, kind: loaded.kind, text: loaded.text },
  });
  if (!planned.accepted) return null;
  if (
    !planned.delivery.public ||
    !sameQualifiedPage(planned, candidate) ||
    planned.identity.entityId !== source.identity.entityId ||
    planned.identity.facetId !== source.identity.facetId ||
    planned.identity.siteId !== source.identity.siteId ||
    planned.identity.localeTag !== source.identity.localeTag ||
    planned.identity.routePath !== target ||
    planned.delivery.canonicalUrl !== candidate.address
  ) {
    return null;
  }
  return planned.delivery.canonicalUrl;
}

/** The legacy one-Site proof: same accepted Site and full locale, exact relative route, `public`, stored base only. */
async function projectLegacyRouteTarget(
  authority: Extract<ServingAuthority, { readonly mode: "legacy" }>,
  source: UnoPublishedPageAccepted,
  target: string,
): Promise<string | null> {
  const index = buildUnoCandidateRouteIndex(authority.manifest, authority.selection);
  if (!index.accepted) return null;
  const matches = index.candidates.filter(
    (candidate) =>
      candidate.entityId === source.identity.entityId &&
      candidate.facetId === source.identity.facetId &&
      candidate.siteId === source.identity.siteId &&
      candidate.localeTag === source.identity.localeTag &&
      candidate.routePath === target,
  );
  if (matches.length !== 1) return null;
  const candidate = matches[0];
  if (candidate === undefined) return null;
  const loaded = await loadUnoCandidateSource({ repoRoot: authority.root, pathname: candidate.pathname });
  if (!loaded.accepted) return null;
  const planned = planUnoPublishedPage({
    manifest: authority.manifest,
    selection: authority.selection,
    base: { canonical: authority.canonical, aliases: [...authority.aliases] },
    pathname: candidate.pathname,
    loadedSource: { accepted: true, candidate: loaded.candidate, kind: loaded.kind, text: loaded.text },
  });
  if (!planned.accepted || !planned.delivery.public) return null;
  if (
    planned.identity.entityId !== source.identity.entityId ||
    planned.identity.facetId !== source.identity.facetId ||
    planned.identity.siteId !== source.identity.siteId ||
    planned.identity.localeTag !== source.identity.localeTag ||
    planned.identity.routePath !== target
  ) {
    return null;
  }
  return planned.delivery.canonicalUrl;
}

/**
 * Project every authored route intent of one accepted source Page, or refuse the whole Page.
 *
 * Each distinct target is proven once per request; nothing is cached across requests and no caller may supply a URL.
 */
async function projectRouteTargets(
  authority: ServingAuthority,
  source: UnoPublishedPageAccepted,
): Promise<ReadonlyMap<string, string> | null> {
  if (authority.mode === "refused") return null;
  if (source.document.kind !== "json" || source.document.pageDocument === undefined) return new Map();
  const intents: UnoRouteIntent[] = [];
  collectRouteIntents(source.document.pageDocument.sections, intents);
  if (intents.length === 0) return new Map();
  const proven = new Map<string, string>();
  const byTarget = new Map<string, string | null>();
  for (const intent of intents) {
    if (!byTarget.has(intent.target)) {
      const url =
        authority.mode === "qualified"
          ? await projectQualifiedRouteTarget(authority, source, intent.target)
          : await projectLegacyRouteTarget(authority, source, intent.target);
      byTarget.set(intent.target, url);
    }
    const url = byTarget.get(intent.target);
    if (url === undefined || url === null) return null;
    proven.set(intent.key, url);
  }
  return proven;
}

/**
 * Decide whether one request may be served as a published Page of the Site that owns it.
 *
 * Authority first, then — for a version-2 declaration — the authority/prefix placement, then the confined source load, then
 * the published-Page planner, then the renderer capability. The matched `{facetId, siteId}` is passed unchanged to the
 * loader and the planner, the loader's candidate must be that same pair at that same pathname, and the planner's own
 * identity and canonical must equal the matched candidate's address. Any disagreement is `not-served`.
 */
export async function planUnoServingPage(request: unknown, pathnameInput?: unknown): Promise<UnoServingPageOutcome> {
  const input = readRequestInput(request, pathnameInput);
  if (input === null) return { status: "not-served", reason: "serving:input-invalid" };
  const { host, pathname } = input;

  const authority = readAuthority();
  if (authority.mode === "refused") return { status: "not-served", reason: authority.reason };

  if (authority.mode === "qualified") {
    const matched = matchUnoSiteRouteCandidate(host, pathname, authority.manifest, authority.selection);
    if (!matched.accepted) return { status: "not-served", reason: "serving:publication-refused" };

    const loaded = await loadUnoCandidateSource({
      repoRoot: authority.root,
      host,
      pathname,
      manifest: authority.manifest,
      selection: authority.selection,
    });
    if (!loaded.accepted) return { status: "not-served", reason: "serving:publication-refused" };
    if (!sameQualifiedCandidate(loaded.candidate, matched.candidate)) {
      return { status: "not-served", reason: "serving:publication-refused" };
    }

    const planned = planUnoPublishedPage({
      manifest: authority.manifest,
      selection: authority.selection,
      site: { facetId: matched.candidate.facetId, siteId: matched.candidate.siteId },
      host,
      pathname,
      loadedSource: { accepted: true, candidate: loaded.candidate, kind: loaded.kind, text: loaded.text },
    });
    if (!planned.accepted) return { status: "not-served", reason: "serving:publication-refused" };
    if (!sameQualifiedPage(planned, matched.candidate)) {
      return { status: "not-served", reason: "serving:publication-refused" };
    }
    const routeHrefs = await projectRouteTargets(authority, planned);
    if (routeHrefs === null) return { status: "not-served", reason: "serving:publication-refused" };
    return finishPage(authority.root, planned, pathname, routeHrefs);
  }

  const loaded = await loadUnoCandidateSource({ repoRoot: authority.root, pathname });
  if (!loaded.accepted) return { status: "not-served", reason: "serving:publication-refused" };

  const planned = planUnoPublishedPage({
    manifest: authority.manifest,
    selection: authority.selection,
    base: { canonical: authority.canonical, aliases: [...authority.aliases] },
    pathname,
    loadedSource: { accepted: true, candidate: loaded.candidate, kind: loaded.kind, text: loaded.text },
  });
  if (!planned.accepted) return { status: "not-served", reason: "serving:publication-refused" };
  const routeHrefs = await projectRouteTargets(authority, planned);
  if (routeHrefs === null) return { status: "not-served", reason: "serving:publication-refused" };
  return finishPage(authority.root, planned, pathname, routeHrefs);
}

/**
 * Resolve one declared Site-address alias into a temporary redirect to that Site's own canonical Page.
 *
 * Order of proof: the alias must translate to exactly one owning Site (`matchUnoServingAliasAddress`), the **canonical
 * binding's own host** must then accept the translated pathname through the ordinary qualified publication gate, the
 * planned identity must be that same Site, the planned canonical URL must equal the address assembled from stored values,
 * and the Page must be `public`. Anything else returns `null`, so the caller answers its normal refusal: an alias never
 * serves a document, never redirects to another alias, never redirects an unlisted, draft or absent Page, and never lets
 * a request authority reach the destination.
 */
async function redirectThroughAlias(host: string, pathname: string): Promise<{ readonly location: string } | null> {
  const authority = readAuthority();
  if (authority.mode !== "qualified") return null;

  const matched = matchUnoServingAliasAddress(authority.bindings, host, pathname);
  if (matched.status !== "match") return null;
  const target = matched.match;

  const planned = await planUnoServingPage({ host: target.host, pathname: target.pathname });
  if (planned.status !== "served") return null;
  if (!planned.page.delivery.public) return null;
  if (planned.page.identity.facetId !== target.facetId || planned.page.identity.siteId !== target.siteId) return null;
  if (planned.page.delivery.canonicalUrl !== target.canonicalUrl) return null;
  return { location: planned.page.delivery.canonicalUrl };
}

/**
 * The single request decision the document, metadata, route and refusal responder all consume.
 *
 * It is deliberately non-throwing: every failure is a `refused` value, never an exception, so the document layout renders for
 * any address, the Page performs the App Router refusal, and the pre-render responder can answer a refused address before a
 * Flight-only shell is produced. The canonical Page is always tried first, so a declared alias can never displace an accepted
 * canonical owner; a declared Site-address alias may then become one temporary redirect to that same Site's own public
 * canonical Page; only then may a single-segment address fall through to an explicit short alias, and only that Site's own
 * stored mapping is read.
 */
export async function resolveUnoServingRequest(request: unknown, pathnameInput?: unknown): Promise<UnoServingDecision> {
  const input = readRequestInput(request, pathnameInput);
  if (input === null) return { kind: "refused", reason: "serving:input-invalid" };
  const { host, pathname } = input;

  const served = await planUnoServingPage({ host, pathname });
  if (served.status === "served") {
    return served.routeHrefs === undefined
      ? { kind: "page", page: served.page, media: served.media }
      : { kind: "page", page: served.page, media: served.media, routeHrefs: served.routeHrefs };
  }

  const aliased = await redirectThroughAlias(host, pathname);
  if (aliased !== null) return { kind: "redirect", location: aliased.location };

  const parts = pathname.slice(1).split("/");
  const [single] = parts;
  if (parts.length === 1 && single !== undefined) {
    const alias = await resolveUnoServingAlias(single, host);
    if (alias.status === "redirect") return { kind: "redirect", location: alias.location };
  }

  // A **locale-less Page address** enters its Site's declared default. The entry Site is the one the declaration names, and the
  // address must be a Page that entry Site actually publishes and makes public — nothing is invented, and a sibling Site's
  // address can never be reached through the entry Site's authority without its own prefix.
  const entered = await redirectThroughEntryLocale(host, pathname);
  if (entered !== null) return { kind: "redirect", location: entered.location };

  return { kind: "refused", reason: served.reason };
}

/**
 * One temporary redirect from a locale-less Page address to the entry Site's declared default representation.
 *
 * The entry Site is read from the declaration, the path it would serve is assembled from that Site's own prefix and stored
 * default locale, and the ordinary publication gate must then accept it. A locale that is already present, a multi-segment
 * address, and an unpublished or private Page all answer nothing.
 */
async function redirectThroughEntryLocale(
  host: string,
  pathname: string,
): Promise<{ readonly location: string } | null> {
  if (pathname === "/") return null;
  const authority = readAuthority();
  if (authority.mode !== "qualified") return null;
  if (bindingsForHost(authority, host).length === 0) return null;
  const addresses = validateUnoSiteAddressConfig(authority.selection, authority.manifest);
  if (!addresses.accepted) return null;
  const entry = selectUnoEntryBinding(addresses.config);
  if (entry === undefined) return null;
  if (hostOfOrigin(entry.origin) !== host) return null;

  const stored = resolveUnoCommittedLocales({
    manifest: authority.manifest,
    selection: authority.selection,
    site: { facetId: entry.facetId, siteId: entry.siteId },
  });
  if (!stored.accepted) return null;
  let targetKey: string;
  try {
    targetKey = localePathKey(stored.localePolicy.defaultLocale);
  } catch {
    return null;
  }
  // A locale-less address is one whose first segment is not itself the Site's locale key.
  if (pathname === `/${targetKey}` || pathname.startsWith(`/${targetKey}/`)) return null;

  const target = await planUnoServingPage({ host, pathname: requestPathOf(entry, `/${targetKey}${pathname}`) });
  if (target.status !== "served") return null;
  if (!target.page.delivery.public) return null;
  return { location: target.page.delivery.canonicalUrl };
}

/**
 * The entry binding a version-2 declaration names, in the declaration's own order.
 *
 * The declaration's authored `default` decides the entry Site; with no `default`, the first declared binding does. That is the rule this
 * readiness proof follows — and it is deliberately **not** `selectUnoEntryBinding`, which answers `undefined` when several Sites are
 * declared and no `default` is stated. A site-less publication reader refuses in that case, but readiness asks a different question: *is
 * there one deterministic declared address whose public Home proves this installation ready?* Declaration order answers it deterministically
 * for a multi-Site declaration too, so a supported installation is never reported not-ready merely because it names no entry default.
 */
function entryBindingOf(config: UnoSiteAddressConfig): UnoSiteAddressBinding | undefined {
  const target = config.defaultSite;
  if (target === undefined) return config.sites[0];
  return config.sites.find(
    (binding) => binding.facetId === target.facetId && binding.siteId === target.siteId,
  );
}

/** The locale-root pathname of one Site: its declared prefix plus the default locale's own path key, or `null` when that key is unusable. */
function localeRootPathname(prefix: string, defaultLocale: string): string | null {
  let key: string;
  try {
    key = localePathKey(defaultLocale);
  } catch {
    return null;
  }
  if (key.length === 0) return null;
  return `${prefix}/${key}`;
}

/**
 * Prove that the version-2 Site-bound form has an eligible public Home — from its validated declarations only.
 *
 * Nothing here reads a request, a `Host`, a forwarded header, a cookie or an environment value: the host is the entry binding's own
 * declared origin, the pathname is that Site's committed default locale at its own prefix, and the publication planner is the same authority
 * the Site route uses. Media is not resolved, because readiness is about whether the authored Home is publishable, not about rendering it.
 */
async function proveQualifiedEntryHome(authority: QualifiedAuthority): Promise<boolean> {
  const addresses = validateUnoSiteAddressConfig(authority.selection, authority.manifest);
  if (!addresses.accepted) return false;
  const entry = entryBindingOf(addresses.config);
  if (entry === undefined) return false;
  const host = hostOfOrigin(entry.origin);
  if (host === null) return false;
  const stored = resolveUnoCommittedLocales({
    manifest: authority.manifest,
    selection: authority.selection,
    site: { facetId: entry.facetId, siteId: entry.siteId },
  });
  if (!stored.accepted) return false;
  const pathname = localeRootPathname(entry.pathPrefix, stored.localePolicy.defaultLocale);
  if (pathname === null) return false;

  const loaded = await loadUnoCandidateSource({
    repoRoot: authority.root,
    host,
    pathname,
    manifest: authority.manifest,
    selection: authority.selection,
  });
  if (!loaded.accepted) return false;
  if (loaded.candidate.facetId !== entry.facetId || loaded.candidate.siteId !== entry.siteId) return false;

  const planned = planUnoPublishedPage({
    manifest: authority.manifest,
    selection: authority.selection,
    site: { facetId: entry.facetId, siteId: entry.siteId },
    host,
    pathname,
    loadedSource: { accepted: true, candidate: loaded.candidate, kind: loaded.kind, text: loaded.text },
  });
  if (!planned.accepted || !planned.delivery.public) return false;
  return planned.identity.facetId === entry.facetId && planned.identity.siteId === entry.siteId;
}

/**
 * Prove that the version-1 single-Site form has an eligible public Home — from its validated declarations only.
 *
 * The Site comes from the validated `selectedSite`, the base from the declaration's own committed base (as the serving authority resolved
 * it), and the default locale from the stored locale policy, which the version-1 contract requires to state its `languagePreferences`
 * mapping explicitly. A declaration that cannot state those facts is **not** papered over: it yields no eligible Home, exactly as its own
 * serving refusal does, so readiness refuses instead of claiming an installation is ready on a guess.
 */
async function proveLegacyHome(authority: Extract<ServingAuthority, { readonly mode: "legacy" }>): Promise<boolean> {
  const stored = resolveUnoCommittedLocales({
    manifest: authority.manifest,
    selection: authority.selection,
  });
  if (!stored.accepted) return false;
  const pathname = localeRootPathname("", stored.localePolicy.defaultLocale);
  if (pathname === null) return false;

  const loaded = await loadUnoCandidateSource({ repoRoot: authority.root, pathname });
  if (!loaded.accepted) return false;
  if (loaded.candidate.facetId !== stored.site.facetId || loaded.candidate.siteId !== stored.site.siteId) {
    return false;
  }

  const planned = planUnoPublishedPage({
    manifest: authority.manifest,
    selection: authority.selection,
    base: { canonical: authority.canonical, aliases: [...authority.aliases] },
    pathname,
    loadedSource: { accepted: true, candidate: loaded.candidate, kind: loaded.kind, text: loaded.text },
  });
  if (!planned.accepted || !planned.delivery.public) return false;
  return planned.identity.facetId === stored.site.facetId && planned.identity.siteId === stored.site.siteId;
}

/**
 * Decide whether this installation is ready to serve, from its validated declarations in **either** accepted declaration form.
 *
 * The three facts are established in the order the answer depends on: the authority read (declarations readable, origin valid), then one
 * eligible public Home. A refused authority is translated into that vocabulary rather than restated — `serving:deploy-origin-invalid` is the
 * origin, and every other refusal means the declarations could not be read or validated. The optional `root` exists so the proof can be
 * exercised against a fixture without changing any existing caller's behaviour (the authority memo already keys on the root).
 */
export async function planUnoReadiness(root?: string): Promise<UnoReadinessOutcome> {
  const authority = readAuthority(root);
  if (authority.mode === "refused") {
    // A refused deployment origin is the **one** refusal that proves the declarations were read and validated: only a valid
    // `originValid` remains unanswered. Every other refusal means the declarations themselves could not be read or accepted.
    const originRefused = authority.reason === "serving:deploy-origin-invalid";
    return decideUnoReadiness({
      declarationsReadable: originRefused,
      originValid: false,
      eligibleHome: false,
    });
  }
  const eligibleHome =
    authority.mode === "qualified" ? await proveQualifiedEntryHome(authority) : await proveLegacyHome(authority);
  return decideUnoReadiness({ declarationsReadable: true, originValid: true, eligibleHome });
}



/** The outcome of one media locator request: real bytes with their true MIME type, or nothing. */
export type UnoServingMediaOutcome =
  | { readonly status: "resolved"; readonly bytes: Uint8Array; readonly mime: string }
  | { readonly status: "not-found"; readonly reason: UnoServingRefusal };

/** One integer occurrence segment of a locator. */
const OCCURRENCE_SEGMENT = /^(?:0|[1-9][0-9]{0,3})$/u;

/** One lowercase public path segment of a Page address. */
const PATH_SEGMENT = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

/**
 * Serve the bytes behind one media locator.
 *
 * The last segment is the occurrence index and everything before it is the Page's own public address inside its Site, so the
 * route can never be given a storage path: it re-derives the address, re-runs the full publication and media preflight for
 * the Site that owns the request authority, and only then reads the one occurrence that address declares.
 */
export async function readUnoServingMedia(segments: unknown, hostInput?: unknown): Promise<UnoServingMediaOutcome> {
  if (!Array.isArray(segments) || segments.length < 2 || segments.length > 6) {
    return { status: "not-found", reason: "serving:input-invalid" };
  }
  const parts: string[] = [];
  for (const part of segments) {
    if (typeof part !== "string" || part.length === 0 || part.length > 64 || !PATH_SEGMENT.test(part)) {
      return { status: "not-found", reason: "serving:input-invalid" };
    }
    parts.push(part);
  }

  const last = parts[parts.length - 1];
  if (last === undefined || !OCCURRENCE_SEGMENT.test(last)) {
    return { status: "not-found", reason: "serving:input-invalid" };
  }
  const host = readHost(hostInput);
  if (host === null) return { status: "not-found", reason: "serving:input-invalid" };

  const occurrence = Number(last);
  // Everything before the occurrence is the Page's public address — the address a visitor requests, with its Site prefix if it has one.
  const address = `/${parts.slice(0, -1).join("/")}`;

  const authority = readAuthority();
  if (authority.mode === "refused") return { status: "not-found", reason: authority.reason };

  const served =
    authority.mode === "qualified"
      ? await planUnoServingPage({ host, pathname: address })
      : await planUnoServingPage(address);
  if (served.status !== "served" || served.assets === undefined) {
    return { status: "not-found", reason: "serving:publication-refused" };
  }

  const declared = readUnoPageAssetOccurrence(served.assets, occurrence);
  if (declared === undefined) return { status: "not-found", reason: "serving:media-unavailable" };

  const decision = readUnoOwnedAssetRef(declared.ref, declared.purpose);
  if (!decision.ok) return { status: "not-found", reason: "serving:media-unavailable" };

  const read = readUnoOwnedMedia({
    repoRoot: authority.root,
    owner: ownerOf(served.page),
    decision: decision.decision,
    full: true,
  });
  if (!read.accepted) return { status: "not-found", reason: "serving:media-unavailable" };

  return { status: "resolved", bytes: read.bytes, mime: read.mime };
}


/**
 * Resolve an explicit short-locale alias to a real published public destination.
 *
 * The mapping comes from the **stored** declaration — never a guess, a header or a preference — and for a version-2
 * declaration it applies only to the Site that owns the request authority *and* owns the mapped locale. The destination must
 * itself be an accepted published plan for that Site's reserved Home with `public` visibility; anything else resolves to
 * nothing at all, so the caller answers 404 rather than redirecting somewhere unproven.
 */
export async function resolveUnoServingAlias(localeKey: unknown, hostInput?: unknown): Promise<UnoServingAliasOutcome> {
  if (typeof localeKey !== "string" || localeKey.length === 0 || localeKey.length > 64) {
    return { status: "none", reason: "serving:input-invalid" };
  }
  const host = readHost(hostInput);
  if (host === null) return { status: "none", reason: "serving:input-invalid" };

  const authority = readAuthority();
  if (authority.mode === "refused") return { status: "none", reason: authority.reason };

  if (authority.mode === "qualified") {
    for (const binding of bindingsForHost(authority, host)) {
      const stored = resolveUnoCommittedLocales({
        manifest: authority.manifest,
        selection: authority.selection,
        site: { facetId: binding.facetId, siteId: binding.siteId },
      });
      if (!stored.accepted) continue;
      const targetTag = stored.localePolicy.languagePreferences[localeKey];
      if (targetTag === undefined) continue;

      let targetKey: string;
      try {
        targetKey = localePathKey(targetTag);
      } catch {
        continue;
      }

      const target = await planUnoServingPage({ host, pathname: requestPathOf(binding, `/${targetKey}`) });
      if (target.status !== "served") continue;
      if (target.page.identity.pageId !== HOME_CONTENT_SLUG || !target.page.delivery.public) continue;
      return { status: "redirect", location: target.page.delivery.canonicalUrl };
    }
    return { status: "none", reason: "serving:publication-refused" };
  }

  const stored = resolveUnoCommittedLocales({ manifest: authority.manifest, selection: authority.selection });
  if (!stored.accepted) return { status: "none", reason: "serving:authority-unavailable" };

  const targetTag = stored.localePolicy.languagePreferences[localeKey];
  if (targetTag === undefined) return { status: "none", reason: "serving:publication-refused" };

  let targetKey: string;
  try {
    targetKey = localePathKey(targetTag);
  } catch {
    return { status: "none", reason: "serving:publication-refused" };
  }

  const target = await planUnoServingPage(`/${targetKey}`);
  if (target.status !== "served") return { status: "none", reason: target.reason };
  if (target.page.identity.pageId !== HOME_CONTENT_SLUG || !target.page.delivery.public) {
    return { status: "none", reason: "serving:publication-refused" };
  }
  return { status: "redirect", location: target.page.delivery.canonicalUrl };
}

/**
 * One published discovery entry, decorated with the Site and locale policy that produced it (`F5`).
 *
 * The public entry already carries the Page and locale identifiers; decorating it here keeps the *authority* beside the address, so a surface that
 * must answer "which representations does this Page have, and which is the Site's declared default" reads one entry instead of re-deriving the Site.
 * The decoration is added by the planner that planned the entry, never by a caller.
 */
export interface UnoServingDiscoveryEntry extends UnoPublicDiscoveryEntry {
  readonly site: { readonly facetId: string; readonly siteId: string };
  readonly defaultLocale: string;
  /** The Site's declared short-locale mapping, used only to interpret a key — never to invent a locale. */
  readonly languagePreferences: Readonly<Record<string, string>>;
}

/** Decorate one Site's entries with the authority that produced them. */
function decorateEntries(
  entries: readonly UnoPublicDiscoveryEntry[],
  site: { readonly facetId: string; readonly siteId: string },
  policy: {
    readonly defaultLocale: string;
    readonly languagePreferences: Readonly<Record<string, string>>;
  },
): readonly UnoServingDiscoveryEntry[] {
  return Object.freeze(
    entries.map((entry) =>
      Object.freeze({
        ...entry,
        site: Object.freeze({ facetId: site.facetId, siteId: site.siteId }),
        defaultLocale: policy.defaultLocale,
        languagePreferences: policy.languagePreferences,
      }),
    ),
  );
}

/** The host-scoped discovery plan: entries already planned per Site, so no entry can span two Sites. */
export interface UnoServingDiscoveryPlan {
  readonly entries: readonly UnoServingDiscoveryEntry[];
  readonly sitemapUrls: readonly string[];
  /** The one selected Site of a legacy declaration; a qualified plan has no single Site to name. */
  readonly site?: { readonly entityId: string; readonly facetId: string; readonly siteId: string };
  /** The default locale of that one Site, when the plan belongs to a single Site. */
  readonly defaultLocale?: string;
}

/** The discovery outcome used by `robots.txt`, `sitemap.xml` and each Page's metadata. */
export type UnoServingDiscoveryOutcome =
  | { readonly status: "planned"; readonly plan: UnoServingDiscoveryPlan }
  | { readonly status: "unavailable"; readonly reason: UnoServingRefusal };


/**
 * One Site's accepted public discovery plan, or `null` when that Site contributes no public Page.
 *
 * Each Site is planned from its own decisions and its own locale authority, so a same-Page `hreflang`, `x-default` or
 * automatic link can never span two Sites even when their public URLs are combined for the same request authority.
 */
/**
 * Collect the accepted plans of one Site, in candidate order.
 *
 * Shared by the discovery planner and the navigation planner so both derive from **one** eligibility path: the same confined
 * read, the same committed authority, the same accepted decision, and the same identity check against the candidate.
 */
/**
 * One planned Page per source content, not per request.
 *
 * Discovery reads and validates every candidate Page of the authority — nine Sites, 149 Pages, ≈1.8 s — and a Page render reads its own
 * navigation and metadata from that plan, so the cost was paid on every view. The work is a pure function of the declaration snapshot,
 * the request authority, the Page's address **and the bytes of its source**.
 *
 * The bytes are therefore read on **every** request, and only the *digest* of what was read is the cache key. A source that is edited,
 * removed, malformed, restored, or republished as the other kind changes its digest or stops parsing, so the answer changes with it — no
 * assumption that a source is immutable, and no manifest change required. What is cached is an **accepted** plan and nothing else: a source that
 * cannot be read, or that the planner refuses, is never stored, so a Page that is fixed is served on the next request and a refusal is always
 * recomputed from the bytes of that request. Entries live for one declaration snapshot: `readAuthority()` returns a new authority object whenever
 * the snapshot changes, and the weak key makes the old entries collectable with it.
 */
const sourcePlanMemo = new WeakMap<ServingAuthority, Map<string, UnoPublishedPageAccepted>>();
const SOURCE_PLAN_ENTRIES_MAX = 4_096;

async function planCandidateSource(input: {
  readonly authority: QualifiedAuthority;
  readonly site: { readonly facetId: string; readonly siteId: string };
  readonly host: string;
  readonly pathname: string;
}): Promise<UnoPublishedPageAccepted | null> {
  const { authority, site, host, pathname } = input;
  const loaded = await loadUnoCandidateSource({
    repoRoot: authority.root,
    host,
    pathname,
    manifest: authority.manifest,
    selection: authority.selection,
  });
  if (!loaded.accepted) return null;

  const digest = createHash("sha256").update(`${loaded.kind}\u0000${loaded.text}`).digest("hex");
  const key = `${host}\u0000${site.facetId}/${site.siteId}\u0000${pathname}\u0000${digest}`;
  const byKey = sourcePlanMemo.get(authority) ?? new Map<string, UnoPublishedPageAccepted>();
  const memoised = byKey.get(key);
  if (memoised !== undefined) return memoised;

  const planned = planUnoPublishedPage({
    manifest: authority.manifest,
    selection: authority.selection,
    site: { facetId: site.facetId, siteId: site.siteId },
    host,
    pathname,
    loadedSource: { accepted: true, candidate: loaded.candidate, kind: loaded.kind, text: loaded.text },
  });
  if (!planned.accepted) return null;

  // Bounded: a long-lived process that watches many edits must not accumulate every version it has ever seen.
  if (byKey.size >= SOURCE_PLAN_ENTRIES_MAX) byKey.clear();
  byKey.set(key, planned);
  sourcePlanMemo.set(authority, byKey);
  return planned;
}

async function collectSiteDecisions(
  authority: QualifiedAuthority,
  binding: UnoSiteAddressBinding,
  host: string,
  candidates: readonly UnoSiteRouteCandidate[],
): Promise<UnoPublishedPageAccepted[]> {
  const decisions: UnoPublishedPageAccepted[] = [];
  for (const candidate of candidates) {
    const pathname = requestPathOf(binding, candidate.pathname);
    const planned = await planCandidateSource({
      authority,
      site: { facetId: binding.facetId, siteId: binding.siteId },
      host,
      pathname,
    });
    if (planned === null) continue;
    if (!sameQualifiedPage(planned, candidate)) continue;
    if (planned.document.kind === "json" && planned.document.pageDocument === undefined) continue;
    decisions.push(planned);
  }
  // Order is the declaration's: navigation and the sitemap are read from this list.
  return decisions;
}

async function planOneSiteDiscovery(
  authority: QualifiedAuthority,
  binding: UnoSiteAddressBinding,
  host: string,
  candidates: readonly UnoSiteRouteCandidate[],
): Promise<UnoServingDiscoveryPlan | null> {
  const stored = resolveUnoCommittedLocales({
    manifest: authority.manifest,
    selection: authority.selection,
    site: { facetId: binding.facetId, siteId: binding.siteId },
  });
  if (!stored.accepted) return null;

  const decisions = await collectSiteDecisions(authority, binding, host, candidates);
  if (decisions.length === 0) return null;

  const plan = planUnoPublicDiscovery({
    decisions,
    locales: {
      supportedLocales: [...stored.localePolicy.supportedLocales],
      defaultLocale: stored.localePolicy.defaultLocale,
    },
  });
  if (!plan.accepted) return null;
  return Object.freeze({
    entries: decorateEntries(plan.entries, { facetId: binding.facetId, siteId: binding.siteId }, stored.localePolicy),
    sitemapUrls: Object.freeze([...plan.sitemapUrls]) as readonly string[],
  });
}

/**
 * Plan the public discovery surface for one request authority.
 *
 * Legacy: the one selected Site, exactly as before. Version 2: only the Sites bound to the request authority contribute,
 * each planned from its own candidates and locales before the authority-scoped public URLs are combined.
 */
export async function planUnoServingDiscovery(hostInput?: unknown): Promise<UnoServingDiscoveryOutcome> {
  const host = readHost(hostInput);
  if (host === null) return { status: "unavailable", reason: "serving:input-invalid" };

  const authority = readAuthority();
  if (authority.mode === "refused") return { status: "unavailable", reason: authority.reason };

  if (authority.mode === "qualified") {
    const bindings = bindingsForHost(authority, host);
    if (bindings.length === 0) return { status: "unavailable", reason: "serving:discovery-unavailable" };

    const index = buildUnoSiteRouteIndex(authority.manifest, authority.selection);
    if (!index.accepted) return { status: "unavailable", reason: "serving:authority-unavailable" };

    const entries: UnoServingDiscoveryEntry[] = [];
    const sitemapUrls: string[] = [];
    for (const binding of bindings) {
      const candidates = index.candidates.filter(
        (candidate) => candidate.facetId === binding.facetId && candidate.siteId === binding.siteId,
      );
      const plan = await planOneSiteDiscovery(authority, binding, host, candidates);
      if (plan === null) continue;
      entries.push(...plan.entries);
      sitemapUrls.push(...plan.sitemapUrls);
    }
    if (entries.length === 0 || sitemapUrls.length === 0) {
      return { status: "unavailable", reason: "serving:discovery-unavailable" };
    }
    // One authority may answer for several Sites, and then there is no single Site or default locale to name. When exactly
    // one Site answers this authority the plan carries the same two fields a legacy declaration's plan carries, so every
    // surface above it (robots, sitemap, a Page's own metadata) reads one plan shape rather than two.
    const only = bindings.length === 1 ? bindings[0] : undefined;
    const first = only === undefined ? undefined : entries[0];
    let singleSite: { readonly entityId: string; readonly facetId: string; readonly siteId: string } | undefined;
    if (only !== undefined) {
      const stored = resolveUnoCommittedLocales({
        manifest: authority.manifest,
        selection: authority.selection,
        site: { facetId: only.facetId, siteId: only.siteId },
      });
      if (stored.accepted) singleSite = Object.freeze({ ...stored.site });
    }
    return {
      status: "planned",
      plan: Object.freeze({
        entries: Object.freeze(entries) as readonly UnoServingDiscoveryEntry[],
        sitemapUrls: Object.freeze(sitemapUrls) as readonly string[],
        ...(singleSite === undefined ? {} : { site: singleSite }),
        ...(first === undefined ? {} : { defaultLocale: first.defaultLocale }),
      }),
    };
  }

  const stored = resolveUnoCommittedLocales({ manifest: authority.manifest, selection: authority.selection });
  if (!stored.accepted) return { status: "unavailable", reason: "serving:authority-unavailable" };

  const index = buildUnoCandidateRouteIndex(authority.manifest, authority.selection);
  if (!index.accepted) return { status: "unavailable", reason: "serving:authority-unavailable" };

  const decisions: UnoPublishedPageAccepted[] = [];
  for (const candidate of index.candidates) {
    const loaded = await loadUnoCandidateSource({ repoRoot: authority.root, pathname: candidate.pathname });
    if (!loaded.accepted) continue;
    const planned = planUnoPublishedPage({
      manifest: authority.manifest,
      selection: authority.selection,
      base: { canonical: authority.canonical, aliases: [...authority.aliases] },
      pathname: candidate.pathname,
      loadedSource: { accepted: true, candidate: loaded.candidate, kind: loaded.kind, text: loaded.text },
    });
    if (!planned.accepted) continue;
    if (planned.document.kind === "json" && planned.document.pageDocument === undefined) continue;
    decisions.push(planned);
  }
  if (decisions.length === 0) return { status: "unavailable", reason: "serving:discovery-unavailable" };

  const plan = planUnoPublicDiscovery({
    decisions,
    locales: {
      supportedLocales: [...stored.localePolicy.supportedLocales],
      defaultLocale: stored.localePolicy.defaultLocale,
    },
  });
  if (!plan.accepted) return { status: "unavailable", reason: "serving:discovery-unavailable" };
  return {
    status: "planned",
    plan: Object.freeze({
      entries: decorateEntries(
        plan.entries,
        { facetId: plan.site.facetId, siteId: plan.site.siteId },
        stored.localePolicy,
      ),
      sitemapUrls: Object.freeze([...plan.sitemapUrls]) as readonly string[],
      site: plan.site,
      defaultLocale: plan.defaultLocale,
    }),
  };
}


/** What a requested locale path key resolved to against the stored Site authority. */
export type UnoServingLocaleOutcome =
  | { readonly status: "supported"; readonly tag: string }
  | { readonly status: "alias"; readonly tag: string }
  | { readonly status: "unknown" };

/** Match one path key against one accepted locale policy; both branches stay closed. */
function matchLocale(
  policy: {
    readonly supportedLocales: readonly string[];
    readonly languagePreferences: Readonly<Record<string, string>>;
  },
  pathKey: string,
): UnoServingLocaleOutcome {
  for (const tag of policy.supportedLocales) {
    let key: string;
    try {
      key = localePathKey(tag);
    } catch {
      return { status: "unknown" };
    }
    if (key === pathKey) return { status: "supported", tag };
  }
  const aliasTarget = policy.languagePreferences[pathKey];
  if (aliasTarget === undefined) return { status: "unknown" };
  if (!policy.supportedLocales.includes(aliasTarget)) return { status: "unknown" };
  return { status: "alias", tag: aliasTarget };
}

/**
 * Resolve a requested locale path key against the **committed** locale authority of one Site.
 *
 * The key must be one of the lowercase full path keys the Site authors, or an explicit short alias the declaration itself
 * stores. A version-2 declaration is resolved per Site, so the request authority is required there: without it there is no
 * Site context and the answer is `unknown`, never a guess borrowed from another Site's locales.
 */
export function resolveUnoServingLocaleTag(pathKey: unknown, hostInput?: unknown): UnoServingLocaleOutcome {
  if (typeof pathKey !== "string") return { status: "unknown" };
  if (pathKey.length === 0 || pathKey.length > 64) return { status: "unknown" };
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(pathKey)) return { status: "unknown" };

  const host = readHost(hostInput);
  if (host === null) return { status: "unknown" };

  const authority = readAuthority();
  if (authority.mode === "refused") return { status: "unknown" };

  if (authority.mode === "qualified") {
    for (const binding of bindingsForHost(authority, host)) {
      const stored = resolveUnoCommittedLocales({
        manifest: authority.manifest,
        selection: authority.selection,
        site: { facetId: binding.facetId, siteId: binding.siteId },
      });
      if (!stored.accepted) continue;
      const outcome = matchLocale(stored.localePolicy, pathKey);
      if (outcome.status !== "unknown") return outcome;
    }
    return { status: "unknown" };
  }

  const stored = resolveUnoCommittedLocales({ manifest: authority.manifest, selection: authority.selection });
  if (!stored.accepted) return { status: "unknown" };
  return matchLocale(stored.localePolicy, pathKey);
}

/** One localized address this deployment may render, in route-parameter form. */
export interface UnoServingAddress {
  readonly locale: string;
  readonly segments: readonly string[];
}

/**
 * Enumerate the addresses a **legacy** declaration may render.
 *
 * A version-2 declaration is not enumerated: its addresses are chosen per request from the binding that owns the authority
 * and prefix, so no authority-free list could be mistaken for one.
 */
export async function listUnoServingAddresses(hostInput?: unknown): Promise<readonly UnoServingAddress[]> {
  const authority = readAuthority();
  if (authority.mode === "refused") return [];

  if (authority.mode === "qualified") {
    // A version-2 declaration is enumerated **per request authority**: only the Sites bound to the authority asked about
    // are listed, and each entry carries its own prefix segments so two Sites on one origin can never produce the same
    // address. Without an authority nothing is claimed, because the declaration alone does not say which host is asked.
    const host = readHost(hostInput);
    if (host === null || host.length === 0) return [];
    const bindings = bindingsForHost(authority, host);
    if (bindings.length === 0) return [];

    const index = buildUnoSiteRouteIndex(authority.manifest, authority.selection);
    if (!index.accepted) return [];

    const addresses: UnoServingAddress[] = [];
    const seen = new Set<string>();
    // The pairing is the declared one: the locale key, then the segments below it. A prefix is the first of those segments,
    // so two Sites on one origin never produce the same tuple.
    const remember = (locale: string, segments: readonly string[]): void => {
      const key = `${locale}\u0000${segments.join("/")}`;
      if (seen.has(key)) return;
      seen.add(key);
      addresses.push(Object.freeze({ locale, segments: Object.freeze([...segments]) }));
    };
    const prefixSegments = (binding: UnoSiteAddressBinding): readonly string[] =>
      binding.pathPrefix === "" ? [] : binding.pathPrefix.replace(/^\//u, "").split("/");

    for (const binding of bindings) {
      for (const candidate of index.candidates) {
        if (candidate.facetId !== binding.facetId || candidate.siteId !== binding.siteId) continue;
        const pathname = requestPathOf(binding, candidate.pathname);
        const loaded = await loadUnoCandidateSource({
      repoRoot: authority.root,
      host,
      pathname,
      manifest: authority.manifest,
      selection: authority.selection,
    });
        if (!loaded.accepted) continue;
        const planned = planUnoPublishedPage({
          manifest: authority.manifest,
          selection: authority.selection,
          site: { facetId: binding.facetId, siteId: binding.siteId },
          host,
          pathname,
          loadedSource: { accepted: true, candidate: loaded.candidate, kind: loaded.kind, text: loaded.text },
        });
        if (!planned.accepted) continue;
        if (!sameQualifiedPage(planned, candidate)) continue;
        if (planned.document.kind === "json" && planned.document.pageDocument === undefined) continue;
        const route = planned.identity.routePath === "" ? [] : planned.identity.routePath.split("/");
        remember(planned.identity.localePathKey, [...prefixSegments(binding), ...route]);
      }
      const stored = resolveUnoCommittedLocales({
        manifest: authority.manifest,
        selection: authority.selection,
        site: { facetId: binding.facetId, siteId: binding.siteId },
      });
      if (!stored.accepted) continue;
      for (const key of Object.keys(stored.localePolicy.languagePreferences).sort()) {
        const alias = await resolveUnoServingAlias(key, host);
        // A short alias is only a real address when it resolves inside **this** binding's own declared prefix.
        const own = `${binding.origin}${binding.pathPrefix}/`;
        if (alias.status === "redirect" && alias.location.startsWith(own)) {
          remember(key, [...prefixSegments(binding)]);
        }
      }
    }
    return Object.freeze(addresses.sort((left, right) => {
      const a = `${left.locale}\u0000${left.segments.join("/")}`;
      const b = `${right.locale}\u0000${right.segments.join("/")}`;
      return a < b ? -1 : a > b ? 1 : 0;
    }));
  }

  const index = buildUnoCandidateRouteIndex(authority.manifest, authority.selection);
  if (!index.accepted) return [];

  const addresses: UnoServingAddress[] = [];
  const seen = new Set<string>();
  const remember = (locale: string, segments: readonly string[]): void => {
    const key = `${locale}\u0000${segments.join("/")}`;
    if (seen.has(key)) return;
    seen.add(key);
    addresses.push(Object.freeze({ locale, segments: Object.freeze([...segments]) }));
  };

  for (const candidate of index.candidates) {
    const loaded = await loadUnoCandidateSource({ repoRoot: authority.root, pathname: candidate.pathname });
    if (!loaded.accepted) continue;
    const planned = planUnoPublishedPage({
      manifest: authority.manifest,
      selection: authority.selection,
      base: { canonical: authority.canonical, aliases: [...authority.aliases] },
      pathname: candidate.pathname,
      loadedSource: { accepted: true, candidate: loaded.candidate, kind: loaded.kind, text: loaded.text },
    });
    if (!planned.accepted) continue;
    if (planned.document.kind === "json" && planned.document.pageDocument === undefined) continue;

    const segments = planned.identity.routePath === "" ? [] : planned.identity.routePath.split("/");
    remember(planned.identity.localePathKey, segments);
  }

  const stored = resolveUnoCommittedLocales({ manifest: authority.manifest, selection: authority.selection });
  if (stored.accepted) {
    for (const key of Object.keys(stored.localePolicy.languagePreferences).sort()) {
      const alias = await resolveUnoServingAlias(key);
      if (alias.status === "redirect") remember(key, []);
    }
  }

  return Object.freeze(
    addresses.sort((left, right) => {
      const a = `${left.locale}\u0000${left.segments.join("/")}`;
      const b = `${right.locale}\u0000${right.segments.join("/")}`;
      return a < b ? -1 : a > b ? 1 : 0;
    }),
  );
}


/** Escape the five XML metacharacters so a declared URL cannot alter the document structure. */
function escapeXml(value: string): string {
  return value
    .replace(/&/gu, "&amp;")
    .replace(/</gu, "&lt;")
    .replace(/>/gu, "&gt;")
    .replace(/"/gu, "&quot;")
    .replace(/'/gu, "&apos;");
}

/**
 * The absolute sitemap address of the request authority's own Site, or `null` when no authority exists.
 *
 * It is always the accepted binding's declared `origin + pathPrefix` — never a request-derived origin — so this advertises
 * exactly the Site it belongs to and a sibling Site's address can never be published here.
 */
export function readUnoServingSitemapUrl(hostInput?: unknown): string | null {
  const host = readHost(hostInput);
  if (host === null) return null;

  const authority = readAuthority();
  if (authority.mode === "refused") return null;

  if (authority.mode === "qualified") {
    const [binding] = bindingsForHost(authority, host);
    if (binding === undefined) return null;
    return `${binding.origin}${binding.pathPrefix}/sitemap.xml`;
  }
  return `${authority.canonical}/sitemap.xml`;
}

/**
 * Render `robots.txt` for one request authority, or `null` when the discovery gate does not hold.
 *
 * No `Disallow` rule names an unlisted Page: an unlisted Page is protected by its own `noindex,nofollow` response, not by a
 * rule that would advertise its address. The single `Sitemap` line is the request authority's own Site address.
 */
export async function renderUnoServingRobots(hostInput?: unknown): Promise<string | null> {
  const host = readHost(hostInput);
  if (host === null) return null;

  const discovery = await planUnoServingDiscovery(host);
  if (discovery.status !== "planned") return null;
  const sitemapUrl = readUnoServingSitemapUrl(host);
  if (sitemapUrl === null) return null;
  return ["User-agent: *", "Allow: /", `Sitemap: ${sitemapUrl}`, ""].join("\n");
}

/**
 * Render `sitemap.xml` for one request authority, or `null` when the discovery gate does not hold.
 *
 * Every `<loc>` and alternate is a URL its own Site's accepted plan produced, so an unlisted Page, an alias, a refused
 * source, an unpublished Page or a sibling Site can never appear, and every emitted value is XML-escaped.
 */
export async function renderUnoServingSitemap(hostInput?: unknown): Promise<string | null> {
  const host = readHost(hostInput);
  if (host === null) return null;

  const discovery = await planUnoServingDiscovery(host);
  if (discovery.status !== "planned") return null;

  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ];
  for (const entry of discovery.plan.entries) {
    lines.push("  <url>");
    lines.push(`    <loc>${escapeXml(entry.canonicalUrl)}</loc>`);
    for (const alternate of entry.alternates) {
      const href = escapeXml(alternate.href);
      const tag = escapeXml(alternate.localeTag);
      lines.push(`    <xhtml:link rel="alternate" hreflang="${tag}" href="${href}"/>`);
    }
    lines.push(`    <xhtml:link rel="alternate" hreflang="${escapeXml(entry.localeTag)}" href="${escapeXml(entry.canonicalUrl)}"/>`);
    if (entry.xDefault !== undefined) {
      lines.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(entry.xDefault)}"/>`);
    }
    lines.push("  </url>");
  }
  lines.push("</urlset>", "");

  const document = lines.join("\n");
  if (document.length > 512 * 1024) return null;
  return document;
}

/**
 * The committed presentation configuration (`U04`, navigation).
 *
 * Absent is normal and is **not** an error: a project with no `deployment/site.config.json` simply has no shell navigation.
 * A file that exists but cannot be read, exceeds the declared bound or fails validation refuses the presentation only — the
 * Page is still served, because presentation can never become publication authority.
 */
export type UnoServingPresentation =
  | { readonly status: "absent" }
  | { readonly status: "invalid"; readonly reason: UnoPresentationRefusal }
  | { readonly status: "accepted"; readonly config: UnoPresentationConfig };

/** Read and validate the fixed presentation file. Never throws, never falls back to another Site's entry. */
function readPresentation(root: string): UnoServingPresentation {
  try {
    if (readUnoDeclarationValue(root, "presentation", UNO_SOURCE_LIMITS.configBytes) === null) return { status: "absent" };
  } catch {
    return { status: "absent" };
  }
  const parsed = readUnoDeclarationValue(root, "presentation", UNO_SOURCE_LIMITS.configBytes);
  if (parsed === null) return { status: "invalid", reason: "presentation:not-object" };
  const validated = validateUnoPresentationConfig(parsed);
  return validated.accepted
    ? { status: "accepted", config: validated.config }
    : { status: "invalid", reason: validated.reason };
}

/**
 * The committed presentation configuration, read once by any composition-root reader that needs it (`F3`).
 *
 * Navigation and Site metadata are two answers to two different questions, but they must be two answers about **one** file. Sharing the read
 * is what stops a Site's title from coming out of a different document than the Site's navigation.
 */
export function readUnoServingPresentationConfig(): UnoServingPresentation {
  try {
    const authority = readAuthority();
    if (authority.mode === "refused") return { status: "absent" };
    return readPresentation(authority.root);
  } catch {
    return { status: "absent" };
  }
}

/** The identifiers one navigation request names: the current Site and Page, by value and never by position. */
export interface UnoServingNavigationRequest {
  readonly host: string;
  readonly site: UnoPresentationSiteKey;
  readonly localeTag: string;
  readonly pageId: string;
  readonly pathname: string;
}

/**
 * The contact facts one served Page needs (`U05`, strengthened): the public destination the Connect module
 * authorised, the form reference the Page itself declares, whether the Site authors a governed contact fact, and
 * which transport an operator selected.
 *
 * Every value is server-derived. `publicContactHref` comes from the authored property ancestry through Connect;
 * `formRef` is the validated section id of the one contact module the Page declares; `siteEnabled` is true only
 * when the authored ancestry declares a contact fact; and `transport` is the operator's selection, never authored
 * copy. A visitor can influence none of them.
 */
export interface UnoServingContactFacts {
  /** The served Page's own route path. The form posts this, never a section-derived guess. */
  readonly routePath: string;
  /**
   * Declaration id -> destination, resolved through the generic application-link boundary. The renderer only ever reads
   * this table: it has no knowledge of any application key, and an unresolved declaration is simply absent.
   */
  readonly applicationLinks: ReadonlyMap<string, string>;
  readonly publicContactStatus: "available" | "absent" | "unavailable";
  /**
   * Closed, value-free diagnostics about the public contact projection (`C1`).
   *
   * They exist so an ambiguous or unusable contact configuration is *named* to an author or operator instead of silently
   * publishing nothing. Each entry carries a closed code and, at most, the channel names it concerns: no address, no number,
   * no fact id and no owner ever appears here, and no administration surface is implied.
   */
  readonly publicContactDiagnostics: readonly UnoPublicContactDiagnostic[];
  readonly formRef: string | null;
  /** The field selection the Page declares, in the approved order, so the form renders exactly what it accepts. */
  readonly formFields: readonly UnoContactField[];
  /** True only when an operator explicitly enabled a form for THIS Site. A contact fact never enables one. */
  readonly formEnabled: boolean;
  /** True only when that declaration names THIS Page as the form's placement. */
  readonly placement: "authorized" | "unauthorized" | "undeclared";
  /**
   * The renderer's single question: would the shared policy accept a submission from this Page right now?
   *
   * It is the same chain the enquiry use case evaluates, so a form is never presented as operational on a Page that could
   * not accept the submission it offers.
   */
  readonly formAuthorized: boolean;
  readonly transport: "offline" | "provider" | "none";
}

/** One closed public-contact diagnostic. Codes and channel names only; never a value, an id or an owner. */
export type UnoPublicContactDiagnostic =
  | { readonly code: "contact-facts-none" }
  | { readonly code: "contact-facts-withdrawn" }
  | { readonly code: "contact-facts-unusable" }
  | { readonly code: "contact-facts-unexposed" }
  | { readonly code: "contact-facts-refused" }
  | { readonly code: "contact-facts-ambiguous"; readonly channels: readonly ("email" | "telephone")[] };

/** The one stable form reference a Page declares, or `null` when it declares none or more than one. */
export function readUnoContactFormRef(sections: unknown): string | null {
  return readUnoContactFormDeclaration(sections).formRef;
}

/** The form declaration of one validated document: its stable reference and the fields it offers (`C2`). */
export interface UnoServingContactFormDeclaration {
  /** `null` when the Page declares no contact module, or more than one. */
  readonly formRef: string | null;
  /** The field selection, in the approved order; empty when the module declared no form of its own. */
  readonly fields: readonly UnoContactField[];
}

/**
 * Read the one contact form a Page declares, with the exact field selection it authored.
 *
 * Both values come from the Page's own validated document, so the form a visitor was shown, the submission the endpoint
 * accepts and the message it composes are three views of one declaration rather than three agreements by convention.
 */
export function readUnoContactFormDeclaration(sections: unknown): UnoServingContactFormDeclaration {
  const fallback: UnoServingContactFormDeclaration = Object.freeze({ formRef: null, fields: Object.freeze([]) });
  if (!Array.isArray(sections)) return fallback;
  const forms: UnoServingContactFormDeclaration[] = [];
  const collect = (node: unknown): void => {
    if (typeof node !== "object" || node === null) return;
    const record = node as { readonly module?: unknown; readonly id?: unknown; readonly props?: unknown; readonly children?: unknown };
    if (record.module === UNO_CONTACT_CAPABILITY_ID && typeof record.id === "string") {
      const props = record.props as { readonly fields?: readonly UnoContactField[] } | undefined;
      const fields: readonly UnoContactField[] = Array.isArray(props?.fields) ? props.fields : [];
      // A contact module that selects no field is an acknowledged surface, not a form: it renders the honest notice and the
      // endpoint treats the Page as declaring no form, so nothing can be submitted through it.
      if (fields.length > 0) forms.push(Object.freeze({ formRef: record.id, fields: Object.freeze([...fields]) }));
    }
    if (Array.isArray(record.children)) {
      for (const child of record.children) collect(child);
    }
  };
  for (const section of sections) collect(section);
  // Two contact modules on one Page have no unambiguous identity, so the form stays unavailable rather than guessing which
  // one a submission meant. Its field selection is then irrelevant.
  return forms.length === 1 ? (forms[0] ?? fallback) : fallback;
}

/** Resolve the U05 contact facts for one served Page. Never throws; any failure means "nothing published, no form". */
export function readUnoServingContactFacts(input: {
  readonly entityId: string;
  readonly facetId: string;
  readonly siteId: string;
  readonly host: string;
  readonly canonicalUrl: string;
  readonly publicPage: boolean;
  readonly routePath: string;
  /** The served Page's own id, the only placement an explicit form declaration may authorise. */
  readonly pageId: string;
  /** The localized representation being served: the fact branch is qualified down to it, so another locale differs. */
  readonly localeTag: string;
  readonly sections: unknown;
  /** The served document's own application-link declarations, if it made any. */
  readonly links?: Readonly<Record<string, { readonly key: string; readonly fact?: string; readonly place?: string }>>;
}): UnoServingContactFacts {
  const selection = selectUnoMailTransport();
  // A capability label, derived from the exact adapter: only the non-transmitting demonstration renders as one.
  const transport: "offline" | "provider" | "none" =
    selection.status === "selected" ? (selection.transmits ? "provider" : "offline") : "none";

  let publicContactStatus: UnoServingContactFacts["publicContactStatus"] = "absent";
  let publicContactDiagnostics: readonly UnoPublicContactDiagnostic[] = Object.freeze([
    Object.freeze({ code: "contact-facts-none" as const }),
  ]);
  // `C1`: enablement is evaluated by the same pure policy the enquiry use case uses, so the form is shown exactly when a
  // submission would be accepted. A public or private contact fact never enables a form.
  const formDeclaration = readUnoContactFormDeclaration(input.sections);
  const formRef = formDeclaration.formRef;
  const declaration = { declared: formRef !== null, formRef };
  const enablement = evaluateUnoContactEnablement({
    declaration,
    operator: readUnoContactFormEnablement(),
    facetId: input.facetId,
    siteId: input.siteId,
    pageId: input.pageId,
    transport,
    // The renderer asks the same question the submission does, so an unusable private policy hides the form rather than
    // promising a transaction the endpoint would refuse.
    delivery: readUnoContactPolicy().ok ? "configured" : "invalid",
    // `R2`: and so does the contract question — an adapter that cannot carry the fields this Page's own form declares must never
    // be shown as a working form. Both paths read the same table out of `uno-mail-contract.ts`.
    contract: readUnoContactContractCompatibility({
      adapter: selection.status === "selected" ? selection.adapter : null,
      fields: formDeclaration.fields,
    }),
  });
  const formEnabled = enablement.site === "enabled";
  const placement = enablement.placement;
  const formAuthorized =
    authorizeUnoContactRender({
      publication: {
        served: true,
        public: input.publicPage,
        entityId: input.entityId,
        facetId: input.facetId,
        siteId: input.siteId,
        pageId: input.pageId,
        routePath: input.routePath,
        localeTag: input.localeTag,
        publicationState: "published",
      },
      declaration,
      enablement,
    }).kind === "allowed";

  let applicationLinks: ReadonlyMap<string, string> = new Map<string, string>();
  // `F1`: the action facts of this Site, kept so the report can say what was offered and why it was not.
  let actionFacts: UnoActionFacts | null = null;
  try {
    const authority = readAuthority();
    if (authority.mode !== "refused") {
      const inspection = inspectUnoPublicContact({
        manifest: authority.manifest,
        facetId: input.facetId,
        siteId: input.siteId,
        pageId: input.pageId,
        localeTag: input.localeTag,
        host: input.host,
        canonicalUrl: input.canonicalUrl,
        publicationPublic: input.publicPage,
      });
      const projection = inspection.projection;
      publicContactStatus = projection.kind;
      publicContactDiagnostics = inspection.diagnostics;
      // `F1`: the Site's own action and place declaration. Read once per render, from the same deployment directory the other
      // authorised configuration uses, and scoped to this Site — the facts of another Site are not in the value the resolvers
      // receive, so no action can point outside the branch being served.
      const actions = readUnoActionFacts({ facetId: input.facetId, siteId: input.siteId });
      actionFacts = actions;
      // Generic resolution: the document's declarations are resolved through the composed resolvers. The renderer never
      // learns an application key, and the Connect module never learns a declaration id.
      applicationLinks = resolveUnoApplicationLinks(
        input.links,
        createUnoApplicationLinkResolvers({
          publicContact: projection,
          // `F1`: the action resolvers are built here, where application policy may be imported, and assembled there.
          actions: createUnoActionResolvers({
            site: actions.site,
            locale: input.localeTag,
            directions: actions.directions,
            booking: actions.bookingProvider,
          }),
        }),
      );
    }
  } catch {
    publicContactStatus = "unavailable";
    publicContactDiagnostics = Object.freeze([Object.freeze({ code: "contact-facts-refused" as const })]);
    applicationLinks = new Map<string, string>();
    actionFacts = null;
  }

  return Object.freeze({
    routePath: input.routePath,
    publicContactStatus,
    publicContactDiagnostics,
    actions: actionFacts,
    applicationLinks,
    formRef,
    formFields: formDeclaration.fields,
    formEnabled,
    placement,
    formAuthorized,
    transport,
  });
}

/**
 * Whether one posted collection may be forwarded (`F6.14`).
 *
 * The collector is a *server* endpoint, so it cannot trust the event it receives: an event names a Path, and the only Path this product records is
 * a Page it actually publishes, for a Site that actually opted in. This resolves the same serving decision the Page made and the same presentation
 * facts the beacon was rendered from, so a collector can never measure an address that is not published, or a Site that did not ask to be measured.
 */
export type UnoAnalyticsCollection =
  | { readonly status: "accepted"; readonly site: UnoPresentationSiteKey; readonly path: string }
  | { readonly status: "refused"; readonly reason: "analytics:publication-unproven" | "analytics:not-enabled" };

export async function resolveUnoAnalyticsCollection(
  request: unknown,
  pathname: unknown,
): Promise<UnoAnalyticsCollection> {
  let decision: UnoServingDecision;
  try {
    decision = await resolveUnoServingRequest(request, pathname);
  } catch {
    return Object.freeze({ status: "refused" as const, reason: "analytics:publication-unproven" as const });
  }
  if (decision.kind !== "page") {
    return Object.freeze({ status: "refused" as const, reason: "analytics:publication-unproven" as const });
  }
  // The Site and the Path both come from the accepted publication plan, never from the posted event.
  const site = { facetId: decision.page.identity.facetId, siteId: decision.page.identity.siteId };
  const path = decision.page.identity.pathname;
  const served = readUnoServingPresentationFacts(site, path);
  if (served.analyticsPath === null) {
    return Object.freeze({ status: "refused" as const, reason: "analytics:not-enabled" as const });
  }
  return Object.freeze({ status: "accepted" as const, site, path });
}

/**
 * The presentation facts one Page needs beyond navigation (`U05`).
 *
 * One read of the committed presentation file answers both authored questions, so navigation and analytics can never disagree
 * about which Site is being served. The contact transport is deliberately **not** read from the presentation file: it is a
 * server secret from the environment, so it cannot be enabled by authored copy and cannot appear in a repository.
 */
export interface UnoServingPresentationFacts {
  /** The exact Page path an opt-in beacon may report, or `null` when analytics are off — which is the shipped state. */
  readonly analyticsPath: string | null;
  /** True only when a validated, allowlisted webhook configuration exists, so the form exists only when it can really send. */
  readonly contactDelivery: boolean;
}

/** Resolve the U05 presentation facts for one served Page. Never throws; any failure means "off". */
export function readUnoServingPresentationFacts(
  site: UnoPresentationSiteKey,
  pathname: string,
): UnoServingPresentationFacts {
  let analyticsPath: string | null = null;
  try {
    // The root comes from the committed authority, so this module still reads the working directory in exactly one place.
    const authority = readAuthority();
    if (authority.mode !== "refused") {
      const presentation = readPresentation(authority.root);
      if (presentation.status === "accepted") {
        const declared = selectUnoPresentationSite(presentation.config, site);
        // Both halves must be present: the Site declares the opt-in, and the operator configured the destination.
        if (declared?.analytics?.enabled === true && resolveUnoAnalyticsForward().status === "enabled") {
          analyticsPath = pathname;
        }
      }
    }
  } catch {
    analyticsPath = null;
  }
  return { analyticsPath, contactDelivery: resolveUnoContactWebhookConfig().status === "configured" };
}


/**
 * The request one Site-switch plan is made for: the authority asked, the Site and Page being read, and that Page's own site-local route.
 *
 * `routePath` is the publication's own spelling (`""` for the reserved Home Page), so the planner can ask every other Site the same question
 * without deriving a path of its own.
 */
export interface UnoServingSiteSwitchRequest {
  readonly host: string;
  readonly site: UnoPresentationSiteKey;
  readonly localeTag: string;
  readonly routePath: string;
}

/** The closed reasons a Site switcher is absent. Every literal is an ordinary outcome, never a refusal of the Page. */
export type UnoServingSiteSwitchAbsence =
  | UnoSiteSwitchAbsence
  | "site-switch:not-configured"
  | "site-switch:authority-unavailable";

/** The Site-switch outcome the shell consumes. */
export type UnoServingSiteSwitchOutcome =
  | { readonly status: "planned"; readonly plan: UnoSiteSwitchPlan }
  | { readonly status: "absent"; readonly reason: UnoServingSiteSwitchAbsence };

/** The reserved Home Page's route path, exactly as the route index spells it. */
const HOME_ROUTE_PATH = "";

/**
 * Where one sibling Site should be offered: the Page being read, when the caller has one, or its Home when the caller is a directory that has
 * no Page of its own.
 */
type UnoSiteDestinationIntent =
  | { readonly localeTag: string; readonly routePath: string }
  | null;

/**
 * Prove one declared Site's destination: the same Page in the same locale when that Site publishes it, else its Home in its own declared
 * default locale. A `null` intent asks for the Home only, which is what the project introduction needs.
 *
 * Both attempts are ordinary publications, proved by the same confined read and the same planner every other surface uses. A route that
 * resolves to no candidate, or to more than one representation, is not a single destination and is skipped rather than chosen between.
 */
async function proveSiteDestination(input: {
  readonly authority: QualifiedAuthority;
  readonly binding: UnoSiteAddressBinding;
  readonly candidates: readonly UnoSiteRouteCandidate[];
  readonly host: string;
  readonly intent: UnoSiteDestinationIntent;
}): Promise<string | null> {
  const { authority, binding, candidates, host, intent } = input;
  const stored = resolveUnoCommittedLocales({
    manifest: authority.manifest,
    selection: authority.selection,
    site: { facetId: binding.facetId, siteId: binding.siteId },
  });
  if (!stored.accepted) return null;

  const own = candidates.filter(
    (candidate) => candidate.facetId === binding.facetId && candidate.siteId === binding.siteId,
  );
  const attempts: readonly { readonly localeTag: string; readonly routePath: string }[] = [
    ...(intent !== null && stored.localePolicy.supportedLocales.includes(intent.localeTag)
      ? [{ localeTag: intent.localeTag, routePath: intent.routePath }]
      : []),
    { localeTag: stored.localePolicy.defaultLocale, routePath: HOME_ROUTE_PATH },
  ];

  for (const attempt of attempts) {
    const matches = own.filter(
      (candidate) => candidate.localeTag === attempt.localeTag && candidate.routePath === attempt.routePath,
    );
    if (matches.length !== 1) continue;
    const candidate = matches[0];
    if (candidate === undefined) continue;
    const pathname = requestPathOf(binding, candidate.pathname);
    const planned = await planCandidateSource({
      authority,
      site: { facetId: binding.facetId, siteId: binding.siteId },
      host,
      pathname,
    });
    if (planned === null) continue;
    if (!sameQualifiedPage(planned, candidate)) continue;
    // A destination offered to a visitor must be one this build actually publishes and is willing to advertise.
    if (!planned.delivery.public || planned.document.visibility !== "public") continue;
    return planned.delivery.canonicalUrl;
  }
  return null;
}

/**
 * Prove every declared Site of this Installation, in the presentation file's own order.
 *
 * One collector, so the switcher and the project introduction cannot disagree about which websites exist or where they lead: the only thing
 * that differs between them is the destination intent. A Site that is declared but not bound to this Installation's address authority
 * contributes nothing, and neither does one whose destination cannot be proven — the caller offers what is really there.
 */
async function collectProvenSites(intent: UnoSiteDestinationIntent): Promise<
  | {
      readonly status: "planned";
      readonly candidates: readonly UnoSiteSwitchCandidate[];
      /** The authored context facets, carried so the introduction's directory can apply its opt-in projection without a second file read. */
      readonly facets: readonly UnoSiteDirectoryGrouping[];
    }
  | { readonly status: "absent"; readonly reason: UnoServingSiteSwitchAbsence }
> {
  const authority = readAuthority();
  if (authority.mode === "refused") return { status: "absent", reason: "site-switch:authority-unavailable" };
  // A declaration that names one Site has nothing to switch between; the introduction still reaches it by its own address.
  if (authority.mode === "legacy") return { status: "absent", reason: "site-switch:single-site" };

  const presentation = readPresentation(authority.root);
  if (presentation.status !== "accepted") return { status: "absent", reason: "site-switch:not-configured" };

  const index = buildUnoSiteRouteIndex(authority.manifest, authority.selection);
  if (!index.accepted) return { status: "absent", reason: "site-switch:authority-unavailable" };

  const candidates: UnoSiteSwitchCandidate[] = [];
  for (const declared of presentation.config.sites) {
    const binding = authority.bindings.find(
      (candidate) => candidate.facetId === declared.site.facetId && candidate.siteId === declared.site.siteId,
    );
    if (binding === undefined) continue;
    // The authored display label: a Site's own title, else the brand name it publishes. Never its id.
    const label = declared.seo?.title ?? declared.brand?.name ?? null;
    if (label === null) continue;
    const targetHost = hostOfOrigin(binding.origin);
    if (targetHost === null) continue;
    const href = await proveSiteDestination({
      authority,
      binding,
      candidates: index.candidates,
      host: targetHost,
      intent,
    });
    if (href === null) continue;
    candidates.push(
      Object.freeze({
        site: Object.freeze({ facetId: declared.site.facetId, siteId: declared.site.siteId }),
        label,
        href,
      }),
    );
  }
  const grouping: UnoSiteDirectoryGrouping[] = (presentation.config.context?.facets ?? []).map((facet) =>
    Object.freeze({
      facetId: facet.facetId,
      defaultSiteId: facet.defaultSiteId,
      directoryUseDefaultSite: facet.directoryUseDefaultSite,
    }),
  );
  return { status: "planned", candidates: Object.freeze(candidates), facets: Object.freeze(grouping) };
}

/**
 * One authored Facet's directory projection (`OWNER-LIVE-03` §5), as the introduction's planner needs it.
 *
 * It carries the declared representative and the opt-in flag and nothing else: no Page, no route and no destination. The proven candidate list
 * remains the only source of addresses.
 */
export interface UnoSiteDirectoryGrouping {
  readonly facetId: string;
  readonly defaultSiteId: string | null;
  readonly directoryUseDefaultSite: boolean;
}

/**
 * Apply the authored directory grouping to the proven candidates, preserving their order.
 *
 * THE RULE. A Facet that opted in (`directoryUseDefaultSite: true`) contributes only its declared representative — the one proven Home of its
 * `defaultSiteId` — so six regional Sites of one business appear once, at the representative's own proven address. A representative that could not
 * be proven contributes nothing at all: the flag names the Site that must answer, and substituting another Site's Home would advertise a website
 * the operator did not choose. Every Facet without the flag keeps exactly the one-entry-per-proven-Site behaviour it had, in the same order.
 */
export function groupUnoSiteDirectoryEntries(
  entries: readonly UnoSiteSwitchCandidate[],
  facets: readonly UnoSiteDirectoryGrouping[],
): readonly UnoSiteSwitchCandidate[] {
  const representatives = new Map<string, string>();
  for (const facet of facets) {
    if (facet.directoryUseDefaultSite && facet.defaultSiteId !== null) representatives.set(facet.facetId, facet.defaultSiteId);
  }
  if (representatives.size === 0) return entries;
  return Object.freeze(
    entries.filter((entry) => {
      const representative = representatives.get(entry.site.facetId);
      return representative === undefined || entry.site.siteId === representative;
    }),
  );
}

/**
 * Plan the Site switcher for one served Page: the same Page route in the same locale where a sibling publishes it, else that sibling's Home.
 *
 * The declared Sites are read in the presentation file's own order, so the control is stable across Pages and releases. One Site is not a
 * choice, so it yields `single-site` and no control at all.
 */
export async function planUnoServingSiteSwitch(
  request: UnoServingSiteSwitchRequest,
): Promise<UnoServingSiteSwitchOutcome> {
  const host = readHost(request.host);
  if (host === null) return { status: "absent", reason: "site-switch:not-configured" };
  if (typeof request.localeTag !== "string" || typeof request.routePath !== "string") {
    return { status: "absent", reason: "site-switch:not-configured" };
  }

  const collected = await collectProvenSites({ localeTag: request.localeTag, routePath: request.routePath });
  if (collected.status === "absent") return collected;

  const planned = planUnoSiteSwitch({ current: request.site, candidates: collected.candidates });
  return planned.status === "planned" ? { status: "planned", plan: planned.plan } : { status: "absent", reason: planned.reason };
}

/** The directory the project introduction offers: one proven Home per declared Site, or nothing at all. */
export type UnoServingSiteDirectoryOutcome =
  | { readonly status: "planned"; readonly entries: readonly UnoSiteSwitchCandidate[] }
  | { readonly status: "absent"; readonly reason: UnoServingSiteSwitchAbsence };

/**
 * Plan the directory of published websites, for the page that introduces the Installation rather than any one Site.
 *
 * There is no Page to mirror and no current Site to mark, so each entry is that Site's **Home in its own declared default locale** — the same
 * proven destination the switcher falls back to. No request header is read: each candidate is addressed from the origin its own binding
 * declares, which is why this can be composed without a request at all.
 */
export async function planUnoServingSiteDirectory(): Promise<UnoServingSiteDirectoryOutcome> {
  const collected = await collectProvenSites(null);
  if (collected.status === "absent") return collected;
  // `OWNER-LIVE-03` §5: the opt-in projection is applied here and only here — after every destination was proven, over the authored facets.
  const entries = groupUnoSiteDirectoryEntries(collected.candidates, collected.facets);
  return entries.length === 0
    ? { status: "absent", reason: "site-switch:no-eligible-site" }
    : { status: "planned", entries };
}

/**
 * Plan the shell navigation for one served Page.
 *
 * The Site is resolved from the committed authority (never from the request alone), its accepted Pages are collected through
 * the same eligibility path discovery uses, and the pure planner turns them plus the validated presentation into entries.
 * Every failure — refused authority, unbound Site, malformed presentation — is an **absence** of navigation, never a throw and
 * never a partial list.
 */
export async function planUnoServingNavigation(
  request: UnoServingNavigationRequest,
): Promise<UnoSiteNavigationOutcome> {
  const host = readHost(request.host);
  if (host === null) return { status: "absent", reason: "navigation:not-configured" };
  const site = request.site;
  if (!/^[a-z0-9][a-z0-9._-]{0,63}$/u.test(site.facetId) || !/^[a-z0-9][a-z0-9._-]{0,63}$/u.test(site.siteId)) {
    return { status: "absent", reason: "navigation:not-configured" };
  }
  if (typeof request.pageId !== "string" || typeof request.pathname !== "string" || !request.pathname.startsWith("/")) {
    return { status: "absent", reason: "navigation:not-configured" };
  }

  const authority = readAuthority();
  if (authority.mode === "refused") return { status: "absent", reason: "navigation:authority-unavailable" };

  const presentation = readPresentation(authority.root);
  if (presentation.status === "invalid") {
    return { status: "absent", reason: "navigation:configuration-invalid" };
  }
  if (presentation.status === "absent") return { status: "absent", reason: "navigation:not-configured" };

  const isSitePage = (candidate: { readonly facetId: string; readonly siteId: string }): boolean =>
    candidate.facetId === site.facetId && candidate.siteId === site.siteId;

  let pages: UnoPublishedPageAccepted[] = [];
  /** The Site's own declared prefix on this authority, so its links carry the address it is actually reached at. */
  let sitePrefix = "";
  if (authority.mode === "qualified") {
    const index = buildUnoSiteRouteIndex(authority.manifest, authority.selection);
    if (!index.accepted) return { status: "absent", reason: "navigation:authority-unavailable" };
    const candidates = index.candidates.filter(isSitePage);
    if (candidates.length === 0) return { status: "absent", reason: "navigation:site-undeclared" };
    // The Site must be bound to this very authority, so a sibling Site's Pages can never be enumerated into this shell.
    const binding = bindingsForHost(authority, host).find(
      (candidate) => candidate.facetId === site.facetId && candidate.siteId === site.siteId,
    );
    if (binding === undefined) return { status: "absent", reason: "navigation:site-undeclared" };
    sitePrefix = binding.pathPrefix;
    pages = await collectSiteDecisions(authority, binding, host, candidates);
  } else {
    const index = buildUnoCandidateRouteIndex(authority.manifest, authority.selection);
    if (!index.accepted) return { status: "absent", reason: "navigation:authority-unavailable" };
    const candidates = index.candidates.filter(isSitePage);
    if (candidates.length === 0) return { status: "absent", reason: "navigation:site-undeclared" };
    // The legacy one-Site form: candidates already carry request pathnames, exactly as `planUnoServingPage` reads them.
    for (const candidate of candidates) {
      const loaded = await loadUnoCandidateSource({ repoRoot: authority.root, pathname: candidate.pathname });
      if (!loaded.accepted) continue;
      const planned = planUnoPublishedPage({
        manifest: authority.manifest,
        selection: authority.selection,
        base: { canonical: authority.canonical, aliases: [...authority.aliases] },
        pathname: candidate.pathname,
        loadedSource: { accepted: true, candidate: loaded.candidate, kind: loaded.kind, text: loaded.text },
      });
      if (!planned.accepted) continue;
      if (planned.identity.pathname !== candidate.pathname) continue;
      if (planned.document.kind === "json" && planned.document.pageDocument === undefined) continue;
      pages.push(planned);
    }
  }

  return planUnoSiteNavigation({
    site: { facetId: site.facetId, siteId: site.siteId },
    localeTag: request.localeTag,
    currentPageId: request.pageId,
    currentPathname: request.pathname,
    pages,
    presentation: presentation.config,
    sitePrefix,
  });
}

/** One planned selector row and the authored notice, exactly as the shell must render them (`WO-STD-008`). */
export interface UnoServingContextPlan {
  readonly selectors: readonly UnoContextSelectorPlan[];
  /** The authored notice for this Site in this locale, or `null` when the Site authored none. */
  readonly notice: string | null;
}

/** The context outcome: a planned row, or an absence that renders no row at all. */
export type UnoServingContextOutcome =
  | { readonly status: "planned"; readonly plan: UnoServingContextPlan }
  | {
      readonly status: "absent";
      readonly reason: UnoContextChoicesAbsence | "serving:authority-unavailable" | "serving:input-invalid";
    };

/** One authored label, resolved for the served locale: this locale's authoring first, then the target Site's own declared default. */
function readUnoContextLabel(
  labels: Readonly<Record<string, string>>,
  localeTag: string,
  defaultLocale: string,
): string | null {
  const exact = Object.hasOwn(labels, localeTag) ? labels[localeTag] : undefined;
  if (typeof exact === "string" && exact.length > 0) return exact;
  const fallback = Object.hasOwn(labels, defaultLocale) ? labels[defaultLocale] : undefined;
  return typeof fallback === "string" && fallback.length > 0 ? fallback : null;
}

/**
 * Plan the four Facet → Site → Page → Language selectors and the authored notice for one served Page (`WO-STD-008`).
 *
 * Every destination is proved by the same qualified pipeline the Site switcher already uses (`collectSiteDecisions`, `proveSiteDestination`), so an
 * option exists only for a Page this build publishes on this authority, reached through that Site's own binding. A Site authored in the inventory
 * but bound to another origin contributes nothing, because a form action must stay on the authority the visitor is already reading.
 *
 * `absent` is the compatibility answer: an installation that authored no `context` inventory, or one that is not a version-2 address map, renders
 * no row and no notice — exactly the shell it rendered before this contract existed.
 */
export async function planUnoServingContext(request: {
  readonly host: string;
  readonly site: UnoPresentationSiteKey;
  readonly localeTag: string;
  readonly pageId: string;
}): Promise<UnoServingContextOutcome> {
  const host = readHost(request.host);
  if (host === null) return { status: "absent", reason: "serving:input-invalid" };

  const authority = readAuthority();
  if (authority.mode === "refused") return { status: "absent", reason: "serving:authority-unavailable" };
  // The selector row chooses between the Sites of an address map, so a single-Site declaration has nothing for it to offer.
  if (authority.mode === "legacy") return { status: "absent", reason: "context:not-configured" };

  const presentation = readPresentation(authority.root);
  if (presentation.status !== "accepted") return { status: "absent", reason: "context:not-configured" };
  const inventory = presentation.config.context;
  if (inventory === null) return { status: "absent", reason: "context:not-configured" };

  const index = buildUnoSiteRouteIndex(authority.manifest, authority.selection);
  if (!index.accepted) return { status: "absent", reason: "serving:authority-unavailable" };

  const bindings = bindingsForHost(authority, host);
  const currentBinding = bindings.find(
    (candidate) => candidate.facetId === request.site.facetId && candidate.siteId === request.site.siteId,
  );
  if (currentBinding === undefined) return { status: "absent", reason: "context:not-configured" };

  const currentLocales = resolveUnoCommittedLocales({
    manifest: authority.manifest,
    selection: authority.selection,
    site: { facetId: request.site.facetId, siteId: request.site.siteId },
  });
  if (!currentLocales.accepted) return { status: "absent", reason: "serving:authority-unavailable" };
  const currentDefaultLocale = currentLocales.localePolicy.defaultLocale;

  const sitePresentation = selectUnoPresentationSite(presentation.config, request.site);
  const siteContext = sitePresentation?.context ?? null;
  const groups = siteContext?.pageGroups ?? Object.freeze({} as Record<string, string>);

  /** The target Site's declared locale for this request: the current locale when it publishes it, else its own declared default. */
  const targetLocaleOf = (policy: { readonly supportedLocales: readonly string[]; readonly defaultLocale: string }): string =>
    policy.supportedLocales.includes(request.localeTag) ? request.localeTag : policy.defaultLocale;

  /**
   * Prove one authored Site's landing path: the Page carrying the same authored group when there is one, else that Site's Home.
   *
   * Both attempts are ordinary publications proved by the same confined read every other surface uses, and the answer is the Page's own canonical
   * path — never a route assembled here.
   */
  const proveLanding = async (
    binding: UnoSiteAddressBinding,
    targetLocale: string,
    counterpartRoute: string | null,
  ): Promise<string | null> => {
    const targetHost = hostOfOrigin(binding.origin);
    if (targetHost === null) return null;
    const href = await proveSiteDestination({
      authority,
      binding,
      candidates: index.candidates,
      host: targetHost,
      intent: { localeTag: targetLocale, routePath: counterpartRoute ?? HOME_ROUTE_PATH },
    });
    return href === null ? null : unoPreferenceReturnPath(href);
  };

  const facets: UnoContextFacetCandidate[] = [];
  for (const facet of inventory.facets) {
    const facetLabel = readUnoContextLabel(facet.labels, request.localeTag, currentDefaultLocale);
    if (facetLabel === null) continue;
    const sites: UnoContextSiteCandidate[] = [];
    for (const declared of facet.sites) {
      const binding = bindings.find(
        (candidate) => candidate.facetId === facet.facetId && candidate.siteId === declared.siteId,
      );
      if (binding === undefined) continue;
      const stored = resolveUnoCommittedLocales({
        manifest: authority.manifest,
        selection: authority.selection,
        site: { facetId: facet.facetId, siteId: declared.siteId },
      });
      if (!stored.accepted) continue;
      const targetLocale = targetLocaleOf(stored.localePolicy);
      const label = readUnoContextLabel(declared.labels, request.localeTag, stored.localePolicy.defaultLocale);
      if (label === null) continue;
      const targetGroups =
        selectUnoPresentationSite(presentation.config, { facetId: facet.facetId, siteId: declared.siteId })?.context
          ?.pageGroups ?? Object.freeze({} as Record<string, string>);
      const counterpartPageId = resolveUnoContextGroupTarget({
        currentPageId: request.pageId,
        groups,
        targetGroups,
      });
      const counterpartRoute =
        counterpartPageId === null
          ? null
          : index.candidates.find(
              (candidate) =>
                candidate.facetId === facet.facetId &&
                candidate.siteId === declared.siteId &&
                candidate.pageId === counterpartPageId &&
                candidate.localeTag === targetLocale,
            )?.routePath ?? null;
      const href = await proveLanding(binding, targetLocale, counterpartRoute);
      if (href === null) continue;
      sites.push(Object.freeze({ facetId: facet.facetId, siteId: declared.siteId, label, href }));
    }
    if (sites.length === 0) continue;
    facets.push(
      Object.freeze({
        facetId: facet.facetId,
        label: facetLabel,
        defaultSiteId: facet.defaultSiteId,
        sites: Object.freeze(sites),
      }),
    );
  }

  // The Pages this Site publishes in the locale being read: the Page selector's own eligible set, in the Site's own published order — then
  // reordered below by the declaration-derived grouping and naming rules of `OWNER-LIVE-05` AC4/AC5.
  const ownCandidates = index.candidates.filter(
    (candidate) => candidate.facetId === request.site.facetId && candidate.siteId === request.site.siteId,
  );
  const decisions = await collectSiteDecisions(authority, currentBinding, host, ownCandidates);
  const eligiblePages: { readonly pageId: string; readonly title: string; readonly href: string }[] = [];
  for (const decision of decisions) {
    if (decision.identity.localeTag !== request.localeTag) continue;
    const title = decision.document.title;
    if (typeof title !== "string" || title.length === 0) continue;
    const href = unoPreferenceReturnPath(decision.delivery.canonicalUrl);
    if (href === null) continue;
    eligiblePages.push(Object.freeze({ pageId: decision.identity.pageId, title, href }));
  }
  const pageById = new Map(eligiblePages.map((page) => [page.pageId, page]));

  // `OWNER-LIVE-05` AC4: the concise Page name comes from the Site's already-loaded, validated presentation — the same authored overrides
  // its navigation bar/rail and collapsed tooltips use — and only then from the Page's own heading. Precedence is the order below; every
  // step is an explicit locale key on a declaration this request already read, so nothing is parsed from an id, a slug or a route, and no
  // file, decision or navigation plan is read again.
  const navigationItems = sitePresentation?.navigation?.items ?? [];
  const footerNavigationItems = sitePresentation?.shell.footer?.navigation?.items ?? [];
  const footerLegalItems = sitePresentation?.shell.footer?.legal?.items ?? [];
  const overrideOf = (
    items: readonly { readonly pageId: string; readonly labels: Readonly<Record<string, string>> }[],
    pageId: string,
  ): string | null => {
    const item = items.find((candidate) => candidate.pageId === pageId);
    if (item === undefined) return null;
    const label = Object.hasOwn(item.labels, request.localeTag) ? item.labels[request.localeTag] : undefined;
    return typeof label === "string" && label.length > 0 ? label : null;
  };
  const pageLabelOf = (page: { readonly pageId: string; readonly title: string }): string =>
    overrideOf(navigationItems, page.pageId) ??
    overrideOf(footerNavigationItems, page.pageId) ??
    overrideOf(footerLegalItems, page.pageId) ??
    page.title;

  // `OWNER-LIVE-05` AC5: the group is declaration-derived, never guessed. A Page the Site names in its primary navigation stays a content
  // destination even if it were also listed as legal; a Page the footer legal set names (and the primary navigation does not) is legal; every
  // other eligible Page is content. Distinct from the authored `context.pageGroups`, which answers a different question (cross-Site
  // counterparts) and is untouched.
  const primaryNavigationPageIds = new Set(navigationItems.map((item) => item.pageId));
  const legalPageIds = new Set(footerLegalItems.map((item) => item.pageId));
  const groupOf = new Map<string, "content" | "legal">();
  for (const item of navigationItems) {
    if (pageById.has(item.pageId) && !groupOf.has(item.pageId)) groupOf.set(item.pageId, "content");
  }
  for (const item of footerNavigationItems) {
    if (pageById.has(item.pageId) && !groupOf.has(item.pageId)) groupOf.set(item.pageId, "content");
  }
  for (const item of footerLegalItems) {
    if (pageById.has(item.pageId) && !groupOf.has(item.pageId) && !primaryNavigationPageIds.has(item.pageId)) {
      groupOf.set(item.pageId, "legal");
    }
  }
  for (const page of eligiblePages) {
    if (!groupOf.has(page.pageId) && !legalPageIds.has(page.pageId)) groupOf.set(page.pageId, "content");
  }

  // Content leads: primary navigation order, then the remaining footer navigation order, then every other non-legal Page in published order.
  // Legal follows in its authored footer order, so `content` always precedes `legal` and each group keeps its own authored order.
  const pages: UnoContextPageCandidate[] = [];
  const emittedPageIds = new Set<string>();
  const pushPage = (pageId: string): void => {
    if (emittedPageIds.has(pageId)) return;
    const page = pageById.get(pageId);
    if (page === undefined) return;
    emittedPageIds.add(pageId);
    pages.push(
      Object.freeze({
        pageId: page.pageId,
        label: pageLabelOf(page),
        href: page.href,
        group: groupOf.get(pageId) ?? "content",
      }),
    );
  };
  for (const item of navigationItems) pushPage(item.pageId);
  for (const item of footerNavigationItems) pushPage(item.pageId);
  for (const page of eligiblePages) {
    if (!legalPageIds.has(page.pageId)) pushPage(page.pageId);
  }
  for (const item of footerLegalItems) pushPage(item.pageId);

  // The languages this Site declares for this Page. One locale is a stated value, never a dropdown; each href is the same Page in that locale,
  // proved like every other destination, and each name is that language's own endonym from its own dictionary.
  const currentRoute =
    ownCandidates.find(
      (candidate) => candidate.pageId === request.pageId && candidate.localeTag === request.localeTag,
    )?.routePath ?? null;
  const offeredLanguages: { readonly localeTag: string; readonly href: string; readonly name: string }[] = [];
  for (const localeTag of currentLocales.localePolicy.supportedLocales) {
    const href = await proveLanding(currentBinding, localeTag, currentRoute);
    if (href === null) continue;
    const copy = readUnoServingDictionary({
      facetId: request.site.facetId,
      siteId: request.site.siteId,
      localeTag,
      defaultLocale: currentDefaultLocale,
    });
    // `OWNER-LIVE-06` AC2: an authored `language.name` is shown verbatim, and only an **exact** dictionary (or the reference
    // set answering for its own locale) authors one. A locale answered by a borrowed default or by the reference set is not
    // that edition, so it takes the platform's endonym for the language rather than another edition's variant name — a Page
    // in `en-GB` answered in English must never read "English (International)".
    const authored =
      copy.ok &&
      (copy.source === "exact" ||
        (copy.source === "reference" && localeTag.toLowerCase() === UNO_DICTIONARY_REFERENCE_LOCALE))
        ? copy.dictionary["language.name"]
        : "";
    const name = authored.length > 0 ? authored : unoLanguageEndonym(localeTag);
    offeredLanguages.push({ localeTag, href, name });
  }
  // One shared resolver decides the visible words for the whole offered set: a unique authored name is untouched, and only
  // locales whose names would collide are qualified (with their own region, localized) so no two choices read the same.
  const languageLabels = resolveUnoLanguageLabels(
    offeredLanguages.map(({ localeTag, name }) => ({ localeTag, name })),
  );
  const languages: UnoContextLanguageCandidate[] = offeredLanguages.map(({ localeTag, href, name }) =>
    Object.freeze({ localeTag, label: languageLabels.get(localeTag) ?? name, href }),
  );

  const planned = planUnoContextChoices({
    facets: Object.freeze(facets),
    current: {
      facetId: request.site.facetId,
      siteId: request.site.siteId,
      pageId: request.pageId,
      localeTag: request.localeTag,
    },
    pages: Object.freeze(pages),
    languages: Object.freeze(languages),
    visibility: {
      site: siteContext?.selectors ?? null,
      page: siteContext?.pages[request.pageId]?.selectors ?? null,
    },
  });
  if (planned.status !== "planned") return { status: "absent", reason: planned.reason };

  // The notice is authored demonstration content for the one locale this Site renders: no fallback wording, no other language standing in, and
  // no notice at all when the Site authored none.
  const authoredNotice = siteContext?.notice ?? null;
  const notice =
    authoredNotice !== null && Object.hasOwn(authoredNotice, request.localeTag)
      ? authoredNotice[request.localeTag] ?? null
      : null;
  return { status: "planned", plan: Object.freeze({ selectors: planned.selectors, notice }) };
}

