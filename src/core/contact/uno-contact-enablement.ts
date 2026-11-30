/**
 * Foundation Uno — the contact form enablement policy (`C1`).
 *
 * WHAT THIS IS. One pure reading of the operator's explicit form declaration against the Page that was proved. It exists so
 * the renderer and the enquiry use case derive `site`, `form` and `placement` identically: an operator's declaration names
 * one `facetId/siteId` and one Page id, and this function says whether the Page at hand is that Site and that Page.
 *
 * WHY IT IS NOT IN AN ADAPTER. The adapter reads environment variables; deciding what they *mean* for a particular Page is
 * policy. Keeping the decision here is what makes "a form may be shown here" and "a submission may be accepted here" the
 * same statement, and it keeps the environment out of both.
 *
 * FAIL-CLOSED. No declaration, a declaration for another Site, or a declaration that names another Page yields
 * `undeclared` or `unauthorized` — never a permissive default. A form is never enabled by a public contact fact, by a
 * publication or by a transport.
 */
import type { UnoContactEnablement, UnoContactFormDeclaration } from "./uno-contact-authorization";
import type { UnoContactContractCompatibility } from "./uno-mail-contract";

/** The operator's explicit declaration, exactly as an adapter read it from the environment. */
export interface UnoContactOperatorDeclaration {
  /** True only when the operator enabled the form at all. */
  readonly declared: boolean;
  /** `facetId/siteId`, or `null` when the operator declared none. */
  readonly site: string | null;
  /** The Page id whose declared form may submit, or `null`. */
  readonly page: string | null;
}

/** The transport an operator configured for this installation. */
export type UnoContactTransportAvailability = "offline" | "provider" | "none";

/** Whether the operator's own validated private delivery policy is usable at all. */
export type UnoContactDeliveryAvailability = "configured" | "invalid";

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
  const siteEnabled = input.operator.declared && input.operator.site === `${input.facetId}/${input.siteId}`;
  const site: UnoContactEnablement["site"] = siteEnabled ? "enabled" : "undeclared";
  const form: UnoContactEnablement["form"] = input.declaration.declared ? "enabled" : "undeclared";
  const placement: UnoContactEnablement["placement"] = !siteEnabled
    ? "undeclared"
    : input.operator.page === input.pageId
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
