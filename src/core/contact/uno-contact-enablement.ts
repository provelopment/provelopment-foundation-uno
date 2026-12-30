/**
 * Foundation Uno — the contact form enablement policy (`C1`, extended by `OWNER-LIVE-07`).
 *
 * WHAT THIS IS. One pure reading of the operator's explicit form declaration against the Page that was proved. It exists so
 * the renderer and the enquiry use case derive `site`, `form` and `placement` identically: an operator's declaration names one
 * or more `facetId/siteId` placements and the Page id each one may submit from, and this function says whether the Page at
 * hand is one of them.
 *
 * WHY IT IS NOT IN AN ADAPTER. The adapter reads environment variables; deciding what they *mean* for a particular Page is
 * policy. Keeping the decision here is what makes "a form may be shown here" and "a submission may be accepted here" the
 * same statement, and it keeps the environment out of both.
 *
 * ONE SITE OR SEVERAL. A demonstration business publishes one Contact Page per Site, and an operator demonstrates them at the
 * same time, so `UNO_CONTACT_FORM_SITE` is read as a **bounded declaration list**: one `facetId/siteId` entry (the original
 * single-Site form, unchanged), or up to `UNO_CONTACT_PLACEMENT_LIMIT` explicit entries, each optionally carrying its own
 * `:pageId`. No new environment name was introduced for this; the declaration an operator already wrote keeps its meaning.
 *
 * FAIL-CLOSED. No declaration, a declaration for another Site, or a declaration that names another Page yields
 * `undeclared` or `unauthorized` — never a permissive default. A list that is empty, padded, wildcarded, repeated, over its
 * bound or spelled with an inadmissible identifier closes the **whole** declaration: a half-read list would enable a Site the
 * operator did not write. A form is never enabled by a public contact fact, by a publication or by a transport.
 */
import { isContentSlug } from "../page-content";
import type { UnoContactEnablement, UnoContactFormDeclaration } from "./uno-contact-authorization";
import type { UnoContactContractCompatibility } from "./uno-mail-contract";

/** The operator's explicit declaration, exactly as an adapter read it from the environment. */
export interface UnoContactOperatorDeclaration {
  /** True only when the operator enabled the form at all. */
  readonly declared: boolean;
  /**
   * One `facetId/siteId`, or a comma-separated list of up to `UNO_CONTACT_PLACEMENT_LIMIT` of them — each optionally
   * `facetId/siteId:pageId` — or `null` when the operator declared none.
   */
  readonly site: string | null;
  /** The Page id whose declared form may submit, or `null`. */
  readonly page: string | null;
}

/** The bounded ceiling on one operator's placement declaration: a demonstration of every Site, not an open-ended list. */
export const UNO_CONTACT_PLACEMENT_LIMIT = 64;

/** The transport an operator configured for this installation. */
export type UnoContactTransportAvailability = "offline" | "provider" | "none";

/** Whether the operator's own validated private delivery policy is usable at all. */
export type UnoContactDeliveryAvailability = "configured" | "invalid";

/**
 * One Site's placement: the Page id the declaration bound to it, or `null` when it bound none.
 *
 * A Site whose entry named no Page — and whose shared `UNO_CONTACT_FORM_PAGE` is absent — stays **enabled** with no
 * placement, which is exactly the answer this policy gave before it accepted more than one Site.
 */
type UnoContactPlacements = ReadonlyMap<string, string | null>;

/** One parsed declaration: every placement it names, or one closed refusal that carries no partial map. */
type UnoContactPlacementParse =
  | { readonly ok: true; readonly placements: UnoContactPlacements }
  | { readonly ok: false };

/** The longest identifier a placement may name. A bound, never a default: an over-long id is refused, not truncated. */
const PLACEMENT_ID_LIMIT = 64;

/** True when `value` may name a Facet, Site or Page in a placement: one authored content slug, inside the bound. */
function isPlacementId(value: string | null | undefined): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= PLACEMENT_ID_LIMIT && isContentSlug(value);
}

/**
 * Parse the operator's declaration into the Sites it enables.
 *
 * The whole declaration is one unit: every entry is read before any is trusted, and one inadmissible entry discards all of
 * them. That is why this returns a map of placements rather than "the entries that looked fine".
 */
function parseUnoContactPlacements(operator: UnoContactOperatorDeclaration): UnoContactPlacementParse {
  if (operator.declared !== true) return { ok: false };
  const raw = operator.site;
  if (typeof raw !== "string" || raw.length === 0) return { ok: false };
  const entries = raw.split(",");
  if (entries.length === 0 || entries.length > UNO_CONTACT_PLACEMENT_LIMIT) return { ok: false };

  const placements = new Map<string, string | null>();
  for (const entry of entries) {
    const trimmed = entry.trim();
    // An empty or whitespace-only entry, or one that spells a wildcard, is not a declaration of a Site: the whole
    // declaration is refused rather than read as "everything", and a list cannot be padded into one either.
    if (trimmed.length === 0) return { ok: false };
    if (/\s/u.test(trimmed) || trimmed.includes("*")) return { ok: false };

    const separator = trimmed.indexOf(":");
    if (separator !== trimmed.lastIndexOf(":")) return { ok: false };
    const sitePart = separator === -1 ? trimmed : trimmed.slice(0, separator);
    const pagePart = separator === -1 ? undefined : trimmed.slice(separator + 1);
    const parts = sitePart.split("/");
    if (parts.length !== 2) return { ok: false };
    const [facetId, siteId] = parts;
    if (!isPlacementId(facetId) || !isPlacementId(siteId)) return { ok: false };

    // An explicit `:pageId` is validated like any other authored identifier. Without one the shared
    // `UNO_CONTACT_FORM_PAGE` applies; when that is absent too, the Site is enabled and no Page is placed.
    const page = pagePart === undefined ? operator.page : pagePart;
    if (page !== null && !isPlacementId(page)) return { ok: false };

    const site = `${facetId}/${siteId}`;
    // Two entries for one Site name two placements for it, and no reader could say which an operator meant.
    if (placements.has(site)) return { ok: false };
    placements.set(site, page);
  }
  return { ok: true, placements };
}

/**
 * Evaluate one Page's enablement.
 *
 * `site` answers whether the operator enabled the Site this Page belongs to; `form` answers whether the Page itself
 * declared its one form; `placement` answers whether the operator named this very Page as the form's placement; `delivery`
 * answers whether the private policy can actually deliver. The four are separate because they fail differently, and the
 * shared policy reports whichever failed first.
 */
export function evaluateUnoContactEnablement(input: {
  readonly declaration: UnoContactFormDeclaration;
  readonly operator: UnoContactOperatorDeclaration;
  readonly facetId: string;
  readonly siteId: string;
  readonly pageId: string;
  readonly transport: UnoContactTransportAvailability;
  readonly delivery: UnoContactDeliveryAvailability;
  readonly contract: UnoContactContractCompatibility;
}): UnoContactEnablement {
  const declaration = parseUnoContactPlacements(input.operator);
  const siteKey = `${input.facetId}/${input.siteId}`;
  const siteEnabled = declaration.ok && declaration.placements.has(siteKey);
  // A Site that is enabled but whose entry named another Page (or none) keeps the answer this policy gave for the
  // single-Site form: the Site is declared, and this Page is not the placement.
  const placedPage = declaration.ok ? declaration.placements.get(siteKey) : undefined;
  const site: UnoContactEnablement["site"] = siteEnabled ? "enabled" : "undeclared";
  const form: UnoContactEnablement["form"] = input.declaration.declared ? "enabled" : "undeclared";
  const placement: UnoContactEnablement["placement"] = !siteEnabled
    ? "undeclared"
    : placedPage === input.pageId
      ? "authorized"
      : "unauthorized";
  return Object.freeze({
    site,
    form,
    placement,
    transport: input.transport,
    delivery: input.delivery,
    contract: input.contract,
  });
}
