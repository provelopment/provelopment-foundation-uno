/**
 * Foundation Uno — the governed fact contract for owner-scoped contact facts (`P1`).
 *
 * WHAT THIS IS. A typed, immutable *fact* vocabulary for the two contact facts an owner may publish — telephone and
 * email — and one deterministic **additive** resolution over the same five ownership levels the property contract uses:
 * Entity → Facet → Site → Page → representation.
 *
 * WHY IT REPLACES SCALAR NEAREST-ANCESTOR RESOLUTION. `properties.ts` answers "which single authored string is
 * nearest?"; it can hold one phone per chain and it forgets every declaration it did not pick. A governed fact is a
 * *thing with an identity*: it is owned by exactly one owner, it survives resolution with that ownership intact, several
 * facts may be effective at once, a descendant may add more, and a descendant may suppress a specific inherited fact by
 * naming it. None of that is expressible in a scalar cascade, and the two mechanisms are **not** equivalent: an
 * ancestry that declares a phone at two levels yields one value under the scalar walk and two facts here. This module
 * never pretends otherwise, and `property-facts-compat.ts` is the only place the two meet.
 *
 * STABLE IDENTITY. A fact's id is `"<level>:<owner>#<ref>"` — for example `site:en-001#reception`. The id embeds the
 * *declaring* owner, so a lower level can never re-declare, hijack or silently overwrite an ancestor's fact: it can only
 * add its own facts or suppress the ancestor's by id. A `ref` is unique within one owner, which makes duplicates and
 * conflicts detectable without comparing authored prose.
 *
 * EXPOSURE IS TWO SEPARATE DECISIONS. Every fact **states** `exposure` (`internal` or `public`) — a fact that states none is
 * refused, not defaulted — and a public
 * fact may *additionally* name the closed surfaces it is granted to (`publicContact`, `structuredData`). Saying `public`
 * without naming a surface publishes nothing, so an owner cannot leak an address by forgetting a flag. The surfaces are
 * separate grants, not one permission: a number displayed on a contact Page is not therefore published in a machine-readable
 * graph, which `F3` added because being shown to a visitor and being harvested by a crawler are different disclosures. This module performs no selection:
 * `inspectUnoPublicFacts` reports `none`, exactly one, or several, and refuses to choose between several.
 *
 * PURITY. Framework-free and dependency-free beyond Uno's own core: no `fs`, `process`, environment, clock, network,
 * adapter, Next.js, React or Node built-in. Importing this module executes nothing.
 *
 * HOSTILE INPUT. Only own enumerable **data** properties are read; an accessor is refused without being invoked, symbol
 * properties and non-plain prototypes are refused, and a throwing Proxy trap becomes a bounded refusal because the whole
 * walk is guarded. Copies are built on null-prototype records so an authored `__proto__` key stays an inert data key.
 * Nothing is mutated, no authored value is echoed into a diagnostic, and every refusal is one of the closed literals in
 * `FACT_REFUSAL_REASONS`.
 *
 * WHAT IT IS NOT. Not an authoring surface, not a publication grant, not a projection, not a renderer and not a
 * delivery adapter. An accepted fact cannot make anything live: publication authority stays with the Site/publication
 * planner, and the Connect projection keeps its own rules.
 */
import { isContentSlug } from "../page-content";
import { isEntityId } from "./identity";
import { canonicalLocaleTag, localeTagIssue } from "./uno-locales";
import { isUnoDisplayText } from "./uno-presentation";
import { UNO_PROPERTY_LEVELS, type UnoPropertyLevel } from "./properties";

/** The two governed fact kinds. A third kind needs its own researched contract, exactly as a property key does. */
export const UNO_FACT_KINDS = Object.freeze(["phone", "email"] as const);
export type UnoFactKind = (typeof UNO_FACT_KINDS)[number];

/** The two exposure intents. There is no default: a fact that names neither is refused, so silence can never publish. */
export const UNO_FACT_EXPOSURES = Object.freeze(["internal", "public"] as const);
export type UnoFactExposure = (typeof UNO_FACT_EXPOSURES)[number];

/** The closed set of named surfaces a public fact may be granted to. One name; a misspelling publishes nothing. */
export const UNO_FACT_SURFACES = Object.freeze(["publicContact", "structuredData"] as const);
export type UnoFactSurface = (typeof UNO_FACT_SURFACES)[number];

/** The five ownership levels of one fact chain, in their one legal order. Re-exported, never redefined. */
export { UNO_PROPERTY_LEVELS as UNO_FACT_LEVELS };

/**
 * Declared bounds: limits, never defaults. Exceeding one is a refusal, not a truncation.
 *
 * `phones` is the approved ceiling of eight effective telephone facts; `emails` is this contract's own equal bound so a
 * fact set stays bounded in both kinds. The per-owner bounds bound the work one declaration can cause, and
 * `ancestryDepth` bounds the walk. `idLength` is the bound on a *qualified* fact id, which spells out every tier from the
 * Entity down, so it is generous by construction rather than by accident.
 */
export const UNO_FACT_LIMITS = Object.freeze({
  phones: 8,
  emails: 8,
  phonesPerOwner: 8,
  emailsPerOwner: 8,
  suppressionsPerOwner: 8,
  labelLength: 40,
  refLength: 32,
  idLength: 384,
  extensionDigits: 8,
  e164Digits: 15,
  emailLength: 254,
  ancestryDepth: 5,
  listCeiling: 64,
});

/** The closed refusal vocabulary. Every reason a caller can receive is one of these literals. */
export type UnoFactRefusal =
  | "fact:unreadable"
  | "fact:invalid-bag"
  | "fact:unknown-key"
  | "fact:invalid-declaration"
  | "fact:invalid-ref"
  | "fact:invalid-phone"
  | "fact:invalid-extension"
  | "fact:invalid-email"
  | "fact:invalid-label"
  | "fact:missing-exposure"
  | "fact:invalid-exposure"
  | "fact:unauthorized-exposure"
  | "fact:duplicate"
  | "fact:conflicting"
  | "fact:too-many-facts"
  | "fact:too-many-suppressions"
  | "fact:invalid-suppression"
  | "fact:unknown-suppression"
  | "fact:invalid-id"
  | "fact:invalid-ancestry";

/** The closed refusal vocabulary as data, for callers that must enumerate or document it. */
export const FACT_REFUSAL_REASONS: readonly UnoFactRefusal[] = Object.freeze([
  "fact:unreadable",
  "fact:invalid-bag",
  "fact:unknown-key",
  "fact:invalid-declaration",
  "fact:invalid-ref",
  "fact:invalid-phone",
  "fact:invalid-extension",
  "fact:invalid-email",
  "fact:invalid-label",
  "fact:missing-exposure",
  "fact:invalid-exposure",
  "fact:unauthorized-exposure",
  "fact:duplicate",
  "fact:conflicting",
  "fact:too-many-facts",
  "fact:too-many-suppressions",
  "fact:invalid-suppression",
  "fact:unknown-suppression",
  "fact:invalid-id",
  "fact:invalid-ancestry",
]);


/** One owner of a fact: the declaring level and that level's own authored identifier. */
export interface UnoFactOwner {
  readonly level: UnoPropertyLevel;
  readonly id: string;
}

/** One telephone fact as authored: canonical E.164, optional extension, optional label, exposure intent. */
export interface UnoPhoneFactDeclaration {
  readonly ref: string;
  readonly value: string;
  readonly extension?: string;
  readonly label?: string;
  readonly exposure: UnoFactExposure;
  readonly expose?: readonly UnoFactSurface[];
}

/** One email fact as authored. */
export interface UnoEmailFactDeclaration {
  readonly ref: string;
  readonly value: string;
  readonly label?: string;
  readonly exposure: UnoFactExposure;
  readonly expose?: readonly UnoFactSurface[];
}

/**
 * One owner's validated declaration set: the facts it adds, and the inherited facts it suppresses by id.
 *
 * `suppress` names **fact ids**, never refs: a bare ref would be ambiguous between levels, and an id carries the owner
 * it belongs to, so a suppression can only ever mean one fact.
 */
export interface UnoFactBag {
  readonly phones?: readonly UnoPhoneFactDeclaration[];
  readonly emails?: readonly UnoEmailFactDeclaration[];
  readonly suppress?: readonly string[];
}

/** One resolved fact: its stable identity, its declaring owner and its authored facts, unchanged by resolution. */
export interface UnoResolvedFact {
  readonly id: string;
  readonly kind: UnoFactKind;
  readonly ref: string;
  /** `declared` at the last level of the chain, `inherited` from an ancestor. Never merged, never rewritten. */
  readonly status: "declared" | "inherited";
  readonly value: string;
  readonly extension?: string;
  readonly label?: string;
  readonly exposure: UnoFactExposure;
  readonly expose?: readonly UnoFactSurface[];
  /**
   * The complete qualified branch that owns this fact: Entity, then every tier down to the one that declared it.
   *
   * This is the provenance a caller may rely on, because two branches may legitimately reuse the same Facet, Site, Page or
   * locale id. `owner` is `path[path.length - 1]` — the declaring tier — and exists so a reader does not have to index.
   */
  readonly path: readonly UnoFactOwner[];
  readonly owner: UnoFactOwner;
}

/** One suppression that took effect, with the qualified provenance of both sides. */
export interface UnoFactSuppression {
  readonly id: string;
  readonly suppressedPath: readonly UnoFactOwner[];
  readonly by: readonly UnoFactOwner[];
}

/** One resolved fact set. Order is deterministic: level order, then authored order within a level. */
export interface UnoResolvedFacts {
  readonly phones: readonly UnoResolvedFact[];
  readonly emails: readonly UnoResolvedFact[];
  readonly suppressed: readonly UnoFactSuppression[];
}

/** One authored chain link: its owner and, when authored, its facts. */
export interface UnoFactAncestryEntry {
  readonly level: UnoPropertyLevel;
  readonly id: string;
  readonly facts?: unknown;
}

/** A tagged result: one validated bag, or one closed reason and no partial bag. */
export type UnoFactBagResult =
  | { readonly accepted: true; readonly bag: UnoFactBag }
  | { readonly accepted: false; readonly reason: UnoFactRefusal };

/** A tagged result: one resolved fact set, or one closed reason and no partial set. */
export type UnoFactResolutionResult =
  | { readonly accepted: true; readonly resolved: UnoResolvedFacts }
  | { readonly accepted: false; readonly reason: UnoFactRefusal };

/** What one fact kind offers a public surface: nothing, exactly one, or several that must not be silently chosen. */
export type UnoPublicFactState =
  | { readonly state: "none" }
  | { readonly state: "one"; readonly fact: UnoResolvedFact }
  | { readonly state: "many"; readonly facts: readonly UnoResolvedFact[] };

/** A plain own-data view of an untrusted object. */
type DataRecord = Readonly<Record<string, unknown>>;

/** Internal marker for input that must not be read at all; never escapes this module. */
class HostileFactInput extends Error {}

/** One validated value, or one closed reason. */
type Step<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly reason: UnoFactRefusal };

/** The empty bag, used when a chain link authors no facts at all. */
const EMPTY_FACT_BAG: UnoFactBag = Object.freeze(Object.create(null) as UnoFactBag);

/** A `ref`: one lowercase token, unique within its owner, with no separator that could be read as a level or an id. */
export const UNO_FACT_REF_PATTERN = /^[a-z][a-z0-9-]{0,31}$/u;

/** The E.164 form this contract accepts: `+`, then 1–15 digits with a non-zero leading digit. Nothing else. */
const E164_PATTERN = /^\+[1-9][0-9]{0,14}$/u;

/** One extension: 1–8 digits, no separator and no leading `+`. */
const EXTENSION_PATTERN = /^[0-9]{1,8}$/u;

/**
 * One canonical mailbox: no display name, no `mailto:`, no whitespace, no surrounding blank.
 *
 * The grammar is the SMTP "dot-atom local part + DNS domain" shape, bounded by length, with at least one domain dot and
 * an alphabetic top label. It is deliberately narrower than the email RFCs: this contract describes an address an owner
 * intends to publish, not every address a mail transfer agent might accept.
 */
const EMAIL_PATTERN =
  /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,63}$/u;

/** True when `value` is already one canonical E.164 number. Nothing is normalised here. */
export function isUnoE164Phone(value: unknown): value is string {
  return typeof value === "string" && value.length <= UNO_FACT_LIMITS.e164Digits + 1 && E164_PATTERN.test(value);
}

/** True when `value` is one acceptable extension: 1–8 digits. */
export function isUnoFactExtension(value: unknown): value is string {
  return typeof value === "string" && EXTENSION_PATTERN.test(value);
}

/** True when `value` is one canonical mailbox inside the declared bound. */
export function isUnoFactEmail(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (value.length === 0 || value.length > UNO_FACT_LIMITS.emailLength) return false;
  if (!value.isWellFormed()) return false;
  const at = value.indexOf("@");
  if (at <= 0 || at !== value.lastIndexOf("@")) return false;
  if (at > 64) return false;
  return EMAIL_PATTERN.test(value);
}

/** The comparison key of one mailbox: the whole address, lowercased. Two keys that match are one mailbox. */
export function unoFactEmailKey(value: string): string {
  return value.toLowerCase();
}

/** True when `value` is one acceptable fact `ref`. */
export function isUnoFactRef(value: unknown): value is string {
  return typeof value === "string" && UNO_FACT_REF_PATTERN.test(value);
}

/**
 * Validate one owner identifier against its level's own contract.
 *
 * The identifier is *authored* identity, never a name, URL, host or locale guess: an Entity must be a canonical
 * EntityID, a Facet/Site/Page must be a content slug, and a representation must be a canonical full-region locale
 * spelling. The grammar already exists once in `properties.ts`; this module re-uses the same primitives rather than
 * restating them, so the ownership chain cannot drift into two vocabularies.
 */
function factOwnerIdIssue(level: UnoPropertyLevel, id: unknown): UnoFactRefusal | null {
  if (level === "entity") return isEntityId(id) ? null : "fact:invalid-id";
  if (level === "representation") {
    if (localeTagIssue(id) !== null) return "fact:invalid-id";
    try {
      return canonicalLocaleTag(id) === id ? null : "fact:invalid-id";
    } catch {
      return "fact:invalid-id";
    }
  }
  return isContentSlug(id) ? null : "fact:invalid-id";
}

/** One qualified branch: the Entity, then every tier down to the owner of the fact. */
export type UnoFactPath = readonly UnoFactOwner[];

/**
 * Whether `candidate` is a well-formed branch: contiguous from `entity`, each id admissible for its own tier.
 *
 * Branch identity matters because a Facet, Site, Page or locale id is only unique *inside its parent*. Two Sites named
 * `main` under two Facets are two different owners, so an identity that stopped at the Site would merge them.
 */
function factPathIssue(candidate: readonly UnoFactOwner[]): UnoFactRefusal | null {
  if (candidate.length === 0 || candidate.length > UNO_PROPERTY_LEVELS.length) return "fact:invalid-id";
  for (let index = 0; index < candidate.length; index += 1) {
    const owner = candidate[index];
    const expected = UNO_PROPERTY_LEVELS[index];
    if (owner === undefined || expected === undefined) return "fact:invalid-id";
    if (owner.level !== expected) return "fact:invalid-id";
    if (factOwnerIdIssue(expected, owner.id) !== null) return "fact:invalid-id";
  }
  return null;
}

/** True when `prefix` is the branch `full` cut at some depth: the same tiers, the same ids, in the same order. */
export function isUnoFactPathPrefix(prefix: readonly UnoFactOwner[], full: readonly UnoFactOwner[]): boolean {
  if (prefix.length === 0 || prefix.length > full.length) return false;
  for (let index = 0; index < prefix.length; index += 1) {
    const left = prefix[index];
    const right = full[index];
    if (left === undefined || right === undefined) return false;
    if (left.level !== right.level || left.id !== right.id) return false;
  }
  return true;
}

/**
 * The stable id of one fact: `"<level>:<owner>/…/<level>:<owner>#<ref>"`, or `null` when the parts are not admissible.
 *
 * The id spells out the **whole** branch from the Entity down to the declaring tier, because that is the only ownership
 * statement that is unique: a Page id is unique inside its Site, a Site id inside its Facet, and a Facet id inside the
 * single Entity. Anything shorter would let two branches collide, and a descendant could suppress a stranger's fact.
 *
 * The id is reconstructed from the authored declaration alone — no registry, no counter, no clock and no hash of a value
 * that may later be corrected — so the same declaration always has the same identity.
 */
export function unoFactId(path: UnoFactPath, ref: string): string | null {
  if (!isUnoFactRef(ref)) return null;
  if (factPathIssue(path) !== null) return null;
  const qualifier = path.map((owner) => `${owner.level}:${owner.id}`).join("/");
  const id = `${qualifier}#${ref}`;
  return id.length <= UNO_FACT_LIMITS.idLength ? id : null;
}

/** The parts of one fact id, or `null` when it is not a well-formed qualified id of an admissible branch. */
export function parseUnoFactId(value: unknown): { readonly path: UnoFactPath; readonly ref: string } | null {
  if (typeof value !== "string" || value.length > UNO_FACT_LIMITS.idLength) return null;
  const hash = value.indexOf("#");
  if (hash <= 0 || hash !== value.lastIndexOf("#")) return null;
  const ref = value.slice(hash + 1);
  if (!isUnoFactRef(ref)) return null;

  const path: UnoFactOwner[] = [];
  for (const segment of value.slice(0, hash).split("/")) {
    const colon = segment.indexOf(":");
    if (colon <= 0 || colon !== segment.lastIndexOf(":")) return null;
    const level = segment.slice(0, colon);
    if (!(UNO_PROPERTY_LEVELS as readonly string[]).includes(level)) return null;
    path.push(Object.freeze({ level: level as UnoPropertyLevel, id: segment.slice(colon + 1) }) as UnoFactOwner);
  }
  if (factPathIssue(path) !== null) return null;
  return { path: Object.freeze(path), ref };
}

/**
 * Read an untrusted value as a plain record of own enumerable data properties.
 *
 * A non-object (including `null` and an array) is reported as `null` so the caller can refuse it as a shape problem.
 * Hostile structure — a non-plain prototype, any symbol property, or any accessor — throws `HostileFactInput`, which the
 * public entry point turns into the bounded `fact:unreadable` refusal **without ever invoking a getter**. The copy is a
 * null-prototype record, so an own `__proto__` key stays an inert data key instead of reaching a prototype setter.
 */
function readOwnData(value: unknown): DataRecord | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) throw new HostileFactInput();
  if (Object.getOwnPropertySymbols(value).length > 0) throw new HostileFactInput();
  const copy = Object.create(null) as Record<string, unknown>;
  for (const key of Object.keys(value)) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (descriptor === undefined || !("value" in descriptor)) throw new HostileFactInput();
    copy[key] = descriptor.value;
  }
  return copy;
}

/**
 * Read one untrusted value as a dense array of own **data** items.
 *
 * A hole, an accessor, an inherited index or a symbol property throws `HostileFactInput`: a declared list is read the
 * same way a document list is read, so an authored getter can never run during validation.
 */
function readDataArray(value: unknown, max: number): readonly unknown[] | null {
  if (!Array.isArray(value)) return null;
  if (value.length > max) throw new HostileFactInput();
  if (Object.getOwnPropertySymbols(value).length > 0) throw new HostileFactInput();
  const items: unknown[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (descriptor === undefined || !("value" in descriptor)) throw new HostileFactInput();
    items.push(descriptor.value);
  }
  return items;
}

/** Deep-freeze a freshly built structure so no caller can later rewrite accepted metadata. */
function deepFreeze<T>(value: T): T {
  if (typeof value !== "object" || value === null) return value;
  for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child);
  return Object.freeze(value);
}

/** The bounded bag refusal. No partial bag, no echoed value. */
function refuseFactBag(reason: UnoFactRefusal): UnoFactBagResult {
  return Object.freeze({ accepted: false, reason });
}

/** The bounded resolution refusal. No partial set, no echoed value. */
function refuseFactResolution(reason: UnoFactRefusal): UnoFactResolutionResult {
  return Object.freeze({ accepted: false, reason });
}

/** True when `value` is one of the closed exposure tokens. */
function isFactExposure(value: unknown): value is UnoFactExposure {
  return typeof value === "string" && (UNO_FACT_EXPOSURES as readonly string[]).includes(value);
}

/** True when `value` is one of the closed surface tokens. */
function isFactSurface(value: unknown): value is UnoFactSurface {
  return typeof value === "string" && (UNO_FACT_SURFACES as readonly string[]).includes(value);
}

/** The `expose` grant of one declaration: absent, or a bounded, unique, known set of surfaces. */
function readFactExpose(raw: unknown): Step<readonly UnoFactSurface[] | undefined> {
  if (raw === undefined) return { ok: true, value: undefined };
  const items = readDataArray(raw, UNO_FACT_LIMITS.listCeiling);
  if (items === null || items.length === 0) return { ok: false, reason: "fact:invalid-exposure" };
  if (items.length > UNO_FACT_SURFACES.length) return { ok: false, reason: "fact:invalid-exposure" };
  const surfaces: UnoFactSurface[] = [];
  for (const token of items) {
    if (!isFactSurface(token)) return { ok: false, reason: "fact:invalid-exposure" };
    if (surfaces.includes(token)) return { ok: false, reason: "fact:invalid-exposure" };
    surfaces.push(token);
  }
  return { ok: true, value: Object.freeze(surfaces) };
}

/**
 * Validate one phone declaration: canonical E.164, an optional 1–8 digit extension, an optional bounded label, the
 * exposure intent and its surface grant. An unknown field is refused rather than ignored, so a misspelt `ext` cannot
 * silently drop an extension and a misspelt `public` cannot silently keep a fact internal.
 */
function readPhoneFact(raw: unknown): Step<UnoPhoneFactDeclaration> {
  const record = readOwnData(raw);
  if (record === null) return { ok: false, reason: "fact:invalid-declaration" };
  for (const field of Object.keys(record)) {
    if (!["ref", "value", "extension", "label", "exposure", "expose"].includes(field)) {
      return { ok: false, reason: "fact:invalid-declaration" };
    }
  }
  if (!Object.hasOwn(record, "ref") || !Object.hasOwn(record, "value")) {
    return { ok: false, reason: "fact:invalid-declaration" };
  }
  if (!isUnoFactRef(record.ref)) return { ok: false, reason: "fact:invalid-ref" };
  if (!isUnoE164Phone(record.value)) return { ok: false, reason: "fact:invalid-phone" };

  let extension: string | undefined;
  if (Object.hasOwn(record, "extension")) {
    if (!isUnoFactExtension(record.extension)) return { ok: false, reason: "fact:invalid-extension" };
    extension = record.extension;
  }

  let label: string | undefined;
  if (Object.hasOwn(record, "label")) {
    if (!isUnoDisplayText(record.label, UNO_FACT_LIMITS.labelLength)) {
      return { ok: false, reason: "fact:invalid-label" };
    }
    label = record.label;
  }

  // §5 requires an **explicit** `exposure` on every authored fact. Omission is refused, never defaulted: a default would
  // let one reader call silence "internal" while another reads it as "public", and a later default change would publish a
  // fact whose author stated no intent (`R-A1`).
  if (!Object.hasOwn(record, "exposure")) return { ok: false, reason: "fact:missing-exposure" };
  if (!isFactExposure(record.exposure)) return { ok: false, reason: "fact:invalid-exposure" };
  const exposure = record.exposure;

  const grant = readFactExpose(record.expose);
  if (!grant.ok) return grant;
  // A surface grant on an internal fact is refused, not ignored: publication intent expressed two contradictory ways is
  // an authoring error, and silently choosing either reading would be the failure this contract exists to prevent.
  if (grant.value !== undefined && exposure !== "public") {
    return { ok: false, reason: "fact:unauthorized-exposure" };
  }

  return {
    ok: true,
    value: Object.freeze({
      ref: record.ref,
      value: record.value,
      ...(extension === undefined ? {} : { extension }),
      ...(label === undefined ? {} : { label }),
      exposure,
      ...(grant.value === undefined ? {} : { expose: grant.value }),
    }),
  };
}

/**
 * Validate one email declaration. The identical rules apply, minus the extension field, which is refused rather than
 * ignored on an email so a phone-shaped declaration cannot be smuggled into the mailbox list.
 */
function readEmailFact(raw: unknown): Step<UnoEmailFactDeclaration> {
  const record = readOwnData(raw);
  if (record === null) return { ok: false, reason: "fact:invalid-declaration" };
  for (const field of Object.keys(record)) {
    if (!["ref", "value", "label", "exposure", "expose"].includes(field)) {
      return { ok: false, reason: "fact:invalid-declaration" };
    }
  }
  if (!Object.hasOwn(record, "ref") || !Object.hasOwn(record, "value")) {
    return { ok: false, reason: "fact:invalid-declaration" };
  }
  if (!isUnoFactRef(record.ref)) return { ok: false, reason: "fact:invalid-ref" };
  if (!isUnoFactEmail(record.value)) return { ok: false, reason: "fact:invalid-email" };

  let label: string | undefined;
  if (Object.hasOwn(record, "label")) {
    if (!isUnoDisplayText(record.label, UNO_FACT_LIMITS.labelLength)) {
      return { ok: false, reason: "fact:invalid-label" };
    }
    label = record.label;
  }

  // The identical §5 rule for a mailbox: explicit exposure, or a refusal (`R-A1`).
  if (!Object.hasOwn(record, "exposure")) return { ok: false, reason: "fact:missing-exposure" };
  if (!isFactExposure(record.exposure)) return { ok: false, reason: "fact:invalid-exposure" };
  const exposure = record.exposure;

  const grant = readFactExpose(record.expose);
  if (!grant.ok) return grant;
  if (grant.value !== undefined && exposure !== "public") {
    return { ok: false, reason: "fact:unauthorized-exposure" };
  }

  return {
    ok: true,
    value: Object.freeze({
      ref: record.ref,
      value: record.value,
      ...(label === undefined ? {} : { label }),
      exposure,
      ...(grant.value === undefined ? {} : { expose: grant.value }),
    }),
  };
}

/** The identity two declarations of one kind are compared by: canonical value, plus the extension for a phone. */
function factIdentity(kind: UnoFactKind, declaration: UnoPhoneFactDeclaration | UnoEmailFactDeclaration): string {
  if (kind === "phone") {
    const phone = declaration as UnoPhoneFactDeclaration;
    return `${phone.value}#${phone.extension ?? ""}`;
  }
  return unoFactEmailKey(declaration.value);
}

/**
 * Validate one owner's fact list: bounded, dense, unique by `ref` and unique by canonical identity.
 *
 * Two declarations that share a `ref` are a duplicate; two that share a canonical identity are a conflict, because no
 * reader could tell which one an author meant. Both are refused here, at the owner that authored them, rather than
 * discovered later as an ambiguous projection.
 */
function readFactList<T extends UnoPhoneFactDeclaration | UnoEmailFactDeclaration>(
  kind: UnoFactKind,
  raw: unknown,
  max: number,
  read: (value: unknown) => Step<T>,
): Step<readonly T[]> {
  const items = readDataArray(raw, UNO_FACT_LIMITS.listCeiling);
  if (items === null) return { ok: false, reason: "fact:invalid-bag" };
  if (items.length > max) return { ok: false, reason: "fact:too-many-facts" };

  const facts: T[] = [];
  const refs = new Set<string>();
  const identities = new Set<string>();
  for (const item of items) {
    const fact = read(item);
    if (!fact.ok) return fact;
    if (refs.has(fact.value.ref)) return { ok: false, reason: "fact:duplicate" };
    const identity = factIdentity(kind, fact.value);
    if (identities.has(identity)) return { ok: false, reason: "fact:conflicting" };
    refs.add(fact.value.ref);
    identities.add(identity);
    facts.push(fact.value);
  }
  return { ok: true, value: Object.freeze(facts) };
}

/** Validate one owner's suppression list: bounded, well-formed fact ids, each named once. */
function readFactSuppressions(raw: unknown): Step<readonly string[]> {
  const items = readDataArray(raw, UNO_FACT_LIMITS.listCeiling);
  if (items === null) return { ok: false, reason: "fact:invalid-suppression" };
  if (items.length > UNO_FACT_LIMITS.suppressionsPerOwner) {
    return { ok: false, reason: "fact:too-many-suppressions" };
  }
  const ids: string[] = [];
  for (const item of items) {
    if (parseUnoFactId(item) === null) return { ok: false, reason: "fact:invalid-suppression" };
    const id = item as string;
    if (ids.includes(id)) return { ok: false, reason: "fact:duplicate" };
    ids.push(id);
  }
  return { ok: true, value: Object.freeze(ids) };
}

/**
 * Validate one owner's fact bag.
 *
 * An absent bag is the caller's decision (`undefined` is refused here rather than read as empty), a present bag is a
 * plain object of at most three allowed keys, and every list carries its own bound. Nothing is coerced and no partial bag
 * is ever returned.
 */
export function readUnoFactBag(input: unknown): UnoFactBagResult {
  try {
    return analyzeFactBag(input);
  } catch {
    return refuseFactBag("fact:unreadable");
  }
}

/** The guarded bag walk. Every failure returns before any bag is produced. */
function analyzeFactBag(input: unknown): UnoFactBagResult {
  const record = readOwnData(input);
  if (record === null) return refuseFactBag("fact:invalid-bag");
  for (const key of Object.keys(record)) {
    if (key !== "phones" && key !== "emails" && key !== "suppress") return refuseFactBag("fact:unknown-key");
  }

  const bag = Object.create(null) as Record<string, unknown>;

  if (Object.hasOwn(record, "phones")) {
    const phones = readFactList("phone", record.phones, UNO_FACT_LIMITS.phonesPerOwner, readPhoneFact);
    if (!phones.ok) return refuseFactBag(phones.reason);
    bag.phones = phones.value;
  }
  if (Object.hasOwn(record, "emails")) {
    const emails = readFactList("email", record.emails, UNO_FACT_LIMITS.emailsPerOwner, readEmailFact);
    if (!emails.ok) return refuseFactBag(emails.reason);
    bag.emails = emails.value;
  }
  if (Object.hasOwn(record, "suppress")) {
    const suppress = readFactSuppressions(record.suppress);
    if (!suppress.ok) return refuseFactBag(suppress.reason);
    bag.suppress = suppress.value;
  }

  return Object.freeze({ accepted: true, bag: deepFreeze(bag) as UnoFactBag });
}

/**
 * Resolve the governed facts of one authored chain.
 *
 * The caller supplies a **contiguous** ancestry in the fixed order Entity → Facet → Site → Page → representation. The
 * walk never searches the manifest for a nearby identifier, never crosses a sibling Facet, Site, Page or representation
 * and never guesses a missing level. Per level, in order: the level's suppressions are applied to what it inherited, then
 * its own facts are added. A fact keeps its qualified id, its branch and its declaring owner forever — nothing is merged
 * and nothing is overwritten — and the accepted set is freshly owned, deterministic and deeply frozen.
 */
export function resolveUnoFactAncestry(ancestry: unknown): UnoFactResolutionResult {
  try {
    return analyzeFactAncestry(ancestry);
  } catch {
    return refuseFactResolution("fact:unreadable");
  }
}

/** The guarded ancestry walk. Every failure returns before any resolution is produced. */
function analyzeFactAncestry(input: unknown): UnoFactResolutionResult {
  // The depth bound is checked before the array is read, so an over-long ancestry is a shape refusal rather than a
  // hostile-input one: the caller wrote a chain that is too deep, not a value that cannot be read.
  if (Array.isArray(input) && input.length > UNO_FACT_LIMITS.ancestryDepth) {
    return refuseFactResolution("fact:invalid-ancestry");
  }
  const entries = readDataArray(input, UNO_FACT_LIMITS.ancestryDepth);
  if (entries === null || entries.length === 0) return refuseFactResolution("fact:invalid-ancestry");

  const owners: UnoFactOwner[] = [];
  const bags: UnoFactBag[] = [];

  for (let index = 0; index < entries.length; index += 1) {
    const expected = UNO_PROPERTY_LEVELS[index];
    if (expected === undefined) return refuseFactResolution("fact:invalid-ancestry");
    const record = readOwnData(entries[index]);
    if (record === null) return refuseFactResolution("fact:invalid-ancestry");
    for (const key of Object.keys(record)) {
      if (key !== "level" && key !== "id" && key !== "facts") return refuseFactResolution("fact:invalid-ancestry");
    }
    if (!Object.hasOwn(record, "level") || !Object.hasOwn(record, "id")) {
      return refuseFactResolution("fact:invalid-ancestry");
    }
    if (record.level !== expected) return refuseFactResolution("fact:invalid-ancestry");
    const idIssue = factOwnerIdIssue(expected, record.id);
    if (idIssue !== null) return refuseFactResolution(idIssue);

    let bag = EMPTY_FACT_BAG;
    if (Object.hasOwn(record, "facts")) {
      const validated = readUnoFactBag(record.facts);
      if (!validated.accepted) return refuseFactResolution(validated.reason);
      bag = validated.bag;
    }
    owners.push(Object.freeze({ level: expected, id: record.id as string }));
    bags.push(bag);
  }

  const lastOwner = owners[owners.length - 1];
  if (lastOwner === undefined) return refuseFactResolution("fact:invalid-ancestry");

  const effective = new Map<string, UnoResolvedFact>();
  const order: string[] = [];
  const suppressed: UnoFactSuppression[] = [];

  /** Add one declaration at its owner's branch. Returns a refusal, or `null` when it was added. */
  const addFact = (
    kind: UnoFactKind,
    path: UnoFactPath,
    declaration: UnoPhoneFactDeclaration | UnoEmailFactDeclaration,
  ): UnoFactRefusal | null => {
    const id = unoFactId(path, declaration.ref);
    if (id === null) return "fact:invalid-id";
    if (effective.has(id)) return "fact:duplicate";
    const extension = (declaration as UnoPhoneFactDeclaration).extension;
    const label = declaration.label;
    const owner = path[path.length - 1];
    if (owner === undefined) return "fact:invalid-id";
    const status: UnoResolvedFact["status"] =
      owner.level === lastOwner.level && owner.id === lastOwner.id ? "declared" : "inherited";
    effective.set(
      id,
      Object.freeze({
        id,
        kind,
        ref: declaration.ref,
        status,
        value: declaration.value,
        ...(extension === undefined ? {} : { extension }),
        ...(label === undefined ? {} : { label }),
        exposure: declaration.exposure,
        ...(declaration.expose === undefined ? {} : { expose: declaration.expose }),
        path,
        owner,
      }),
    );
    order.push(id);
    return null;
  };

  for (let index = 0; index < owners.length; index += 1) {
    const owner = owners[index];
    const bag = bags[index];
    if (owner === undefined || bag === undefined) return refuseFactResolution("fact:invalid-ancestry");
    // The branch that owns anything declared at this level: the Entity, every ancestor, and this tier.
    const path: UnoFactPath = Object.freeze(owners.slice(0, index + 1));

    for (const id of bag.suppress ?? []) {
      const target = parseUnoFactId(id);
      if (target === null) return refuseFactResolution("fact:invalid-suppression");
      // A suppression may only name a fact an **ancestor** declared, and only in this branch. The qualifier makes that
      // exact: a sibling branch's identically named Facet, Site, Page or locale is a different path and cannot be named,
      // and a level can never suppress its own declaration.
      if (target.path.length > index || !isUnoFactPathPrefix(target.path, path)) {
        return refuseFactResolution("fact:invalid-suppression");
      }
      const existing = effective.get(id);
      // An unknown id is refused rather than ignored: a suppression that silently did nothing would leave an inherited
      // fact published under the belief that it had been withdrawn.
      if (existing === undefined) return refuseFactResolution("fact:unknown-suppression");
      effective.delete(id);
      suppressed.push(Object.freeze({ id, suppressedPath: existing.path, by: path }));
    }

    for (const declaration of bag.phones ?? []) {
      const issue = addFact("phone", path, declaration);
      if (issue !== null) return refuseFactResolution(issue);
    }
    for (const declaration of bag.emails ?? []) {
      const issue = addFact("email", path, declaration);
      if (issue !== null) return refuseFactResolution(issue);
    }
  }

  const phones: UnoResolvedFact[] = [];
  const emails: UnoResolvedFact[] = [];
  // Effective uniqueness over the **whole** inherited set, not merely inside one authored list. Two facts that resolve
  // to the same canonical identity are one contact detail declared twice by different owners, and no reader could say
  // which one an author meant. The remedy is a suppression of the inherited fact, not a silent choice between them.
  const seenPhones = new Set<string>();
  const seenEmails = new Set<string>();
  for (const id of order) {
    const fact = effective.get(id);
    if (fact === undefined) continue;
    const seen = fact.kind === "phone" ? seenPhones : seenEmails;
    const identity = factIdentity(fact.kind, fact);
    if (seen.has(identity)) return refuseFactResolution("fact:conflicting");
    seen.add(identity);
    (fact.kind === "phone" ? phones : emails).push(fact);
  }
  if (phones.length > UNO_FACT_LIMITS.phones || emails.length > UNO_FACT_LIMITS.emails) {
    return refuseFactResolution("fact:too-many-facts");
  }

  return Object.freeze({
    accepted: true,
    resolved: deepFreeze(
      Object.freeze({
        phones: Object.freeze(phones),
        emails: Object.freeze(emails),
        suppressed: Object.freeze(suppressed),
      }),
    ),
  });
}

/**
 * Report what one kind offers one named surface, without ever choosing between several.
 *
 * This is the whole of this contract's "publication" behaviour: `one` names the single fact a caller may project, and
 * `many` tells the caller that two or more facts are public to that surface — which is an authoring question for a person, never
 * something a resolver may answer by picking the first, the nearest or the newest. A malformed input answers `none`,
 * because a projection that cannot read its facts must publish nothing.
 *
 * `F3`: the surface is an argument rather than a constant, because `publicContact` and `structuredData` are different grants with
 * identical resolution rules. Sharing the rule is what stops the two from drifting into two notions of "public".
 */
export function inspectUnoSurfaceFacts(
  resolved: UnoResolvedFacts,
  kind: UnoFactKind,
  surface: UnoFactSurface,
): UnoPublicFactState {
  try {
    const list = kind === "phone" ? resolved.phones : resolved.emails;
    const candidates = list.filter(
      (fact) => fact.exposure === "public" && fact.expose !== undefined && fact.expose.includes(surface),
    );
    if (candidates.length === 0) return Object.freeze({ state: "none" as const });
    if (candidates.length === 1) {
      const only = candidates[0];
      if (only === undefined) return Object.freeze({ state: "none" as const });
      return Object.freeze({ state: "one" as const, fact: only });
    }
    return Object.freeze({ state: "many" as const, facts: Object.freeze(candidates) });
  } catch {
    return Object.freeze({ state: "none" as const });
  }
}

/** The public-contact projection of one kind: the surface the Connect module has always been granted. */
export function inspectUnoPublicFacts(resolved: UnoResolvedFacts, kind: UnoFactKind): UnoPublicFactState {
  return inspectUnoSurfaceFacts(resolved, kind, "publicContact");
}

/**
 * The declared values of one resolved set, in resolution order, for a caller that needs the flat strings.
 *
 * This is a *declaration* projection: it authorises no rendering, no metadata and no public surface, and it keeps one
 * entry per fact, so two facts with the same value stay two entries rather than being merged.
 */
export function projectUnoFactValues(
  resolved: UnoResolvedFacts,
): Readonly<{ readonly phones: readonly string[]; readonly emails: readonly string[] }> {
  try {
    return Object.freeze({
      phones: Object.freeze(resolved.phones.map((fact) => fact.value)),
      emails: Object.freeze(resolved.emails.map((fact) => fact.value)),
    });
  } catch {
    return Object.freeze({ phones: Object.freeze([]), emails: Object.freeze([]) });
  }
}
