/**
 * Foundation Uno — the compatibility bridge from scalar properties to governed facts (`P1`).
 *
 * WHAT THIS IS. One function that reads a **scalar property resolution** — the output of `resolveUnoProperties` — and
 * states what the governed fact contract can say about it. It exists so that everything authored under the scalar
 * contract keeps its exact observable meaning while the governed contract takes over the job the scalar one could not
 * do: identity, multiplicity, additive inheritance, suppression by name and explicit public/internal exposure.
 *
 * IT ADOPTS A RESULT, NEVER A PILE OF DECLARATIONS. The scalar cascade has already decided which declaration is
 * nearest, and that decision is the behaviour installations rely on. Adopting each authored bag separately would turn
 * every declaration into an effective fact and change what is published; adopting the *resolution* keeps the answer
 * identical and only restates it in fact form. The two mechanisms are therefore not interchangeable, and this module
 * says so rather than hiding it: an ancestry that declares one phone at the Entity and another at the Site yields one
 * adopted fact (the nearest) and would yield two governed facts if both were authored as facts.
 *
 * WHAT IT ADOPTS. `contact.phone` and `contact.email`, the two facts the governed contract governs. Each becomes one
 * fact whose id is the **fully qualified** branch the scalar cascade chose — `entity:<e>/facet:<f>/site:<s>#contact-phone`
 * — because a Facet, Site, Page or locale id alone is only unique inside its parent. The caller supplies the branch it
 * resolved, so qualification survives, and a later governed ancestry can suppress exactly that fact by name.
 *
 * WHAT IT DOES NOT ADOPT. `brand.name` and `contact.name` have no governed kind — they are labels, not contact facts, and
 * inventing a fact kind for them would be a vocabulary change this increment has not approved. This bridge therefore
 * reads exactly the two keys in `UNO_FACT_ADOPTED_PROPERTIES`; a caller that needs to know what the governed model does
 * not yet carry compares a resolution's keys with that frozen record, and `unadopted` reports the governed keys whose
 * value could not be restated (a number without a canonical form, an address that is not a mailbox).
 *
 * NORMALISATION, ONCE, AND ONLY HERE. A governed declaration must be canonical E.164; a scalar `contact.phone` was never
 * required to be, and existing valid authors may have written `+41 44 123 45 67`. This bridge normalises a `+`-prefixed
 * display number by removing its separators and then applies the same strict E.164 check. Nothing else is repaired: a
 * number without a leading `+` is refused, because inferring a country code would invent a fact the author never wrote.
 *
 * PURITY. Framework-free and dependency-free beyond Uno's own core; importing it executes nothing.
 */
import {
  isUnoE164Phone,
  isUnoFactEmail,
  unoFactId,
  type UnoFactExposure,
  type UnoFactPath,
  type UnoFactRefusal,
  type UnoFactSurface,
  type UnoResolvedFact,
  type UnoResolvedFacts,
} from "./property-facts";
import { UNO_PROPERTY_LEVELS, type UnoPropertyKey, type UnoPropertyOrigin, type UnoResolvedProperties } from "./properties";

/** The scalar keys this bridge can restate as governed facts, with the stable `ref` each one adopts. */
export const UNO_FACT_ADOPTED_PROPERTIES = Object.freeze({
  "contact.phone": "contact-phone",
  "contact.email": "contact-email",
} as const);

/** One scalar property the bridge read and turned into a fact. */
export interface UnoFactAdoptionNote {
  readonly propertyKey: UnoPropertyKey;
  readonly factId: string;
  readonly origin: UnoPropertyOrigin;
}

/** One scalar property the governed contract cannot carry, and the closed reason why. */
export interface UnoFactUnadoptedNote {
  readonly propertyKey: UnoPropertyKey;
  readonly reason: UnoFactRefusal;
}

/** The bridge's answer: the facts the scalar resolution implies, plus a full account of what was read. */
export type UnoFactAdoptionResult =
  | {
      readonly accepted: true;
      readonly resolved: UnoResolvedFacts;
      readonly adopted: readonly UnoFactAdoptionNote[];
      readonly unadopted: readonly UnoFactUnadoptedNote[];
    }
  | { readonly accepted: false; readonly reason: UnoFactRefusal };

/** The display separators a legacy authored number may carry. No letters, no `ext`, no slash and no `#`. */
const LEGACY_DISPLAY_SEPARATORS = /[ ()\u00a0.-]/gu;

/**
 * Normalise one legacy authored number into canonical E.164, or `null`.
 *
 * Only a `+`-prefixed number is considered at all: the leading `+` is the author's own statement that the number is in
 * international form, so removing display separators cannot change which number they meant. Anything else — a national
 * number, a number with letters, an `ext` suffix, a second `+` — is refused instead of repaired.
 */
export function canonicaliseLegacyPhone(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (value.length === 0 || value.length > 32) return null;
  if (!value.startsWith("+")) return null;
  if (/[^+0-9 ()\u00a0.-]/u.test(value)) return null;
  if (value.indexOf("+", 1) !== -1) return null;
  const compact = value.replace(LEGACY_DISPLAY_SEPARATORS, "");
  return isUnoE164Phone(compact) ? compact : null;
}

/** The exposure one scalar declaration carries, restated as the governed pair. */
function exposureOf(declaration: {
  readonly public: boolean;
  readonly expose?: readonly UnoFactSurface[];
}): { readonly exposure: UnoFactExposure; readonly expose?: readonly UnoFactSurface[] } {
  if (!declaration.public) return { exposure: "internal" };
  // `public` is necessary but never sufficient: the grant is the *named surface*, exactly as in the scalar contract.
  if (declaration.expose === undefined) return { exposure: "public" };
  return { exposure: "public", expose: declaration.expose };
}

/**
 * Adopt one scalar property resolution into governed facts.
 *
 * The result is a `UnoResolvedFacts` value the governed contract's own helpers accept, so a caller can inspect public
 * facts, count them and name them by id without touching the scalar cascade. Nothing is selected here and nothing is
 * published: `inspectUnoPublicFacts` remains the only place that reports what a public surface could see, and it still
 * refuses to choose between several.
 */
export function adoptUnoScalarProperties(
  resolved: UnoResolvedProperties,
  branch: UnoFactPath,
): UnoFactAdoptionResult {
  try {
    return analyzeAdoption(resolved, branch);
  } catch {
    return Object.freeze({ accepted: false, reason: "fact:unreadable" as const });
  }
}

/** The guarded adoption. Every failure returns before any fact set is produced. */
function analyzeAdoption(resolved: UnoResolvedProperties, branch: UnoFactPath): UnoFactAdoptionResult {
  const properties = resolved?.properties;
  if (typeof properties !== "object" || properties === null) {
    return Object.freeze({ accepted: false, reason: "fact:invalid-bag" as const });
  }

  const phones: UnoResolvedFact[] = [];
  const emails: UnoResolvedFact[] = [];
  const adopted: UnoFactAdoptionNote[] = [];
  const unadopted: UnoFactUnadoptedNote[] = [];
  const keys = ["contact.phone", "contact.email"] as const;

  for (const propertyKey of keys) {
    const declaration = properties[propertyKey];
    if (declaration === undefined) continue;
    // A suppression or an absent value carries no fact: the scalar cascade already removed it, and re-admitting it here
    // would resurrect exactly what the author withdrew.
    if (declaration.status === "suppressed" || declaration.value === null) continue;

    const isPhone = propertyKey === "contact.phone";
    const value = isPhone ? canonicaliseLegacyPhone(declaration.value) : declaration.value;
    const valid = isPhone ? value !== null : isUnoFactEmail(value);
    if (!valid || value === null) {
      unadopted.push(
        Object.freeze({
          propertyKey,
          reason: isPhone ? ("fact:invalid-phone" as const) : ("fact:invalid-email" as const),
        }),
      );
      continue;
    }

    const ref = UNO_FACT_ADOPTED_PROPERTIES[propertyKey];
    // The declaring tier must be the tier the scalar cascade named, at the depth the caller's branch reaches: a declared
    // origin that is not on this branch would produce an id for somebody else's fact.
    const depth = UNO_PROPERTY_LEVELS.indexOf(declaration.origin.level) + 1;
    const owner = depth > 0 ? branch[depth - 1] : undefined;
    if (owner === undefined || owner.id !== declaration.origin.id) {
      unadopted.push(Object.freeze({ propertyKey, reason: "fact:invalid-id" as const }));
      continue;
    }
    const path: UnoFactPath = Object.freeze(branch.slice(0, depth));
    const id = unoFactId(path, ref);
    if (id === null) {
      unadopted.push(Object.freeze({ propertyKey, reason: "fact:invalid-id" as const }));
      continue;
    }

    const exposure = exposureOf(declaration);
    const fact: UnoResolvedFact = Object.freeze({
      id,
      kind: isPhone ? ("phone" as const) : ("email" as const),
      ref,
      // The scalar cascade's own verdict is preserved verbatim: recomputing it here would need a last-level context this
      // function deliberately does not have, and inventing one would change what the installation publishes.
      status: declaration.status === "declared" ? ("declared" as const) : ("inherited" as const),
      value,
      exposure: exposure.exposure,
      ...(exposure.expose === undefined ? {} : { expose: exposure.expose }),
      path,
      owner,
    });
    (isPhone ? phones : emails).push(fact);
    adopted.push(
      Object.freeze({ propertyKey, factId: id, origin: Object.freeze({ level: owner.level, id: owner.id }) }),
    );
  }

  return Object.freeze({
    accepted: true,
    resolved: Object.freeze({
      phones: Object.freeze(phones),
      emails: Object.freeze(emails),
      suppressed: Object.freeze([]),
    }),
    adopted: Object.freeze(adopted),
    unadopted: Object.freeze(unadopted),
  });
}
