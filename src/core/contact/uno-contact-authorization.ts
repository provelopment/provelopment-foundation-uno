/**
 * Foundation Uno — the shared contact authorization policy (`U05`, reconciled by `C1`).
 *
 * WHAT THIS IS. ONE ordered decision over server-proved facts, used by the renderer and by the submission use case. A
 * form may be shown exactly when a submission would be eligible, so render and submit cannot disagree: the eligibility
 * chain below exists once, and both entry points evaluate it.
 *
 * THE AUTHORITY IS THE SERVER'S. A submission carries a claimed Page path, form reference and Site, and none of the three
 * is trusted. The submission re-establishes the Page through the same publication authority that served it, reads the form
 * reference from that Page's own validated document, and refuses a claim that differs. A client cannot post to a disabled
 * Site, a Page it never received, another Site's or another locale's form, or a path it invented.
 *
 * WHAT A DECISION CARRIES. An allowed submission is bound to a **complete** identity — Entity, Facet, Site, Page,
 * representation, publication and form reference — every field of which came from the server. The message composer and the
 * delivery policy read that identity and nothing from the request.
 *
 * WHAT IT IS NOT. It is not a transport, a limiter, a validator of field content, or an identity system. It reads no
 * request, no clock, no environment and no filesystem; the caller supplies every fact and keeps every side effect.
 */

/** Why a form or a submission is not allowed. Closed, and safe to answer with. */
export type UnoContactRefusalReason =
  | "contact:publication-unproven"
  | "contact:form-undeclared"
  | "contact:form-mismatch"
  | "contact:page-mismatch"
  | "contact:site-disabled"
  | "contact:form-disabled"
  | "contact:form-placement"
  | "contact:transport-unavailable"
  | "contact:delivery-unconfigured"
  | "contact:contract-incompatible"
  | "contact:claim-malformed";

/** The closed vocabulary as data, so a caller can enumerate it without copying literals. */
export const UNO_CONTACT_REFUSAL_REASONS: readonly UnoContactRefusalReason[] = Object.freeze([
  "contact:publication-unproven",
  "contact:form-undeclared",
  "contact:form-mismatch",
  "contact:page-mismatch",
  "contact:site-disabled",
  "contact:form-disabled",
  "contact:form-placement",
  "contact:transport-unavailable",
  "contact:delivery-unconfigured",
  "contact:contract-incompatible",
  "contact:claim-malformed",
] as const);

/** The public outcome of a refusal: `off` is a deliberate configuration, `unavailable` an operator problem. */
export type UnoContactRefusalOutcome = "off" | "unavailable" | "unauthorized";

/**
 * The complete publication identity the server established for the request it served. Never from the client.
 *
 * Entity, Facet, Site, Page, representation and publication state are all present because an enquiry is authorised for one
 * exact branch: a sibling Site, another locale of the same Page, or a withdrawn publication is a different address, not a
 * variant of this one.
 */
export interface UnoContactPublicationFacts {
  /** True only when the Page itself was planned and served for this request. */
  readonly served: boolean;
  /** True only when that Page's delivery decision is public. */
  readonly public: boolean;
  readonly entityId: string;
  readonly facetId: string;
  readonly siteId: string;
  readonly pageId: string;
  /** The Page's own route path, as the planner proved it. */
  readonly routePath: string;
  /** The localized representation being served. */
  readonly localeTag: string;
  /** The publication state the planner accepted. A served Page is always `published`. */
  readonly publicationState: "published";
}

/** The form declaration read from the served Page's validated document. */
export interface UnoContactFormDeclaration {
  /** True only when the served Page declared exactly one contact form. */
  readonly declared: boolean;
  /** The stable form reference authored for that Page, or `null` when none was declared. */
  readonly formRef: string | null;
}

/** The authored enablement of the Site and the form, plus the transport an operator configured. */
export interface UnoContactEnablement {
  readonly site: "enabled" | "disabled" | "undeclared";
  readonly form: "enabled" | "disabled" | "undeclared";
  /**
   * Placement authorisation: the explicit declaration must name this Page as the one whose form may submit. An enabled
   * form that is not placed here is not a form this Page may offer, and it is not one it may accept a submission from.
   */
  readonly placement: "authorized" | "unauthorized" | "undeclared";
  /** `none` means no transport is configured, so the honest answer is `unavailable`, never a fake success. */
  readonly transport: "offline" | "provider" | "none";
  /**
   * Whether the validated private delivery policy is usable.
   *
   * `invalid` covers absent, malformed and unauthorised configuration alike: a form whose recipients, sender or Reply-To
   * cannot be established has nowhere to send, so it is not a form this Page may present as operational.
   */
  readonly delivery: "configured" | "invalid";
  /**
   * Whether the selected adapter can carry the contract this Page declares (`R2`).
   *
   * `incompatible` means the form offers a field the selected adapter's outbound contract cannot express: the submission
   * would be authorised and then refused at the last moment, so it must not be presented as operational at all.
   */
  readonly contract: "compatible" | "incompatible";
}

/** The identity one authorised submission is bound to. Every field came from the server. */
export interface UnoContactFormIdentity {
  readonly entityId: string;
  readonly facetId: string;
  readonly siteId: string;
  readonly pageId: string;
  readonly formRef: string;
  readonly routePath: string;
  readonly localeTag: string;
  readonly publicationState: "published";
  readonly transport: "offline" | "provider";
}

/** The decision: allowed with a bound identity, or refused with a closed outcome and reason. */
export type UnoContactAuthorization =
  | { readonly kind: "allowed"; readonly identity: UnoContactFormIdentity }
  | { readonly kind: "refused"; readonly outcome: UnoContactRefusalOutcome; readonly reason: UnoContactRefusalReason };

/** Build one refusal. */
function refuse(outcome: UnoContactRefusalOutcome, reason: UnoContactRefusalReason): UnoContactAuthorization {
  return Object.freeze({ kind: "refused", outcome, reason });
}

/** The identity one allowed decision binds, built from server facts only. */
function allowed(input: {
  readonly publication: UnoContactPublicationFacts;
  readonly declaration: UnoContactFormDeclaration;
  readonly enablement: UnoContactEnablement;
}): UnoContactAuthorization {
  const formRef = input.declaration.formRef;
  const transport = input.enablement.transport;
  if (formRef === null) return refuse("off", "contact:form-undeclared");
  if (transport === "none") return refuse("unavailable", "contact:transport-unavailable");
  return Object.freeze({
    kind: "allowed",
    identity: Object.freeze({
      entityId: input.publication.entityId,
      facetId: input.publication.facetId,
      siteId: input.publication.siteId,
      pageId: input.publication.pageId,
      formRef,
      routePath: input.publication.routePath,
      localeTag: input.publication.localeTag,
      publicationState: input.publication.publicationState,
      transport,
    }),
  });
}

/**
 * The one eligibility chain. Both entry points evaluate exactly this, in this order.
 *
 * The order is deliberate: prove the publication, then the declaration, then the authored enablement, then the transport.
 * A refusal names the first failed step only, so the answer can never be used to probe a later one.
 */
function evaluateEligibility(input: {
  readonly publication: UnoContactPublicationFacts;
  readonly declaration: UnoContactFormDeclaration;
  readonly enablement: UnoContactEnablement;
}): UnoContactAuthorization {
  if (input.publication.served !== true) return refuse("unauthorized", "contact:publication-unproven");
  // A Page that is served but not public cannot accept an enquiry, and a form that must not accept one must not be shown.
  if (input.publication.public !== true) return refuse("unauthorized", "contact:publication-unproven");
  if (input.declaration.declared !== true) return refuse("off", "contact:form-undeclared");
  if (input.enablement.site !== "enabled") return refuse("off", "contact:site-disabled");
  if (input.enablement.form !== "enabled") return refuse("off", "contact:form-disabled");
  // A form that is not placed on this Page is not a configuration that is merely off: a submission to it is an
  // authority failure, exactly as it was before the chains were unified.
  if (input.enablement.placement !== "authorized") return refuse("unauthorized", "contact:form-placement");
  if (input.enablement.transport === "none") return refuse("unavailable", "contact:transport-unavailable");
  // A transport with no usable private policy has nowhere to deliver: presenting the form would promise a transaction that
  // cannot complete. This is the one condition `C2` reconciles between the renderer and the submission.
  if (input.enablement.delivery !== "configured") return refuse("unavailable", "contact:delivery-unconfigured");
  // `R2`: an adapter that cannot carry the declared contract has nowhere to put the enquiry. The check is last because it
  // is only meaningful once an adapter and a policy exist, and it is the same answer the renderer asks.
  if (input.enablement.contract !== "compatible") return refuse("unavailable", "contact:contract-incompatible");
  return allowed(input);
}

/**
 * Decide whether the contact surface may be presented as operational.
 *
 * This is the renderer's question and it is the same chain the submission evaluates: a Page that is unproven, not public,
 * declares no form, sits on an undeclared or disabled Site, is not the Page the operator placed the form on, or has no
 * transport shows the honest notice instead of a live form. "Delivery is off" therefore stays a structural fact rather
 * than a client assumption.
 */
export function authorizeUnoContactRender(input: {
  readonly publication: UnoContactPublicationFacts;
  readonly declaration: UnoContactFormDeclaration;
  readonly enablement: UnoContactEnablement;
}): UnoContactAuthorization {
  return evaluateEligibility(input);
}

/**
 * Decide whether one submission may be attempted.
 *
 * The three client claims are compared with the proved identity first — a claim can only disagree with the server and be
 * refused, never widen what the server established — and the shared eligibility chain then runs unchanged.
 */
export function authorizeUnoContactSubmission(input: {
  readonly publication: UnoContactPublicationFacts;
  readonly declaration: UnoContactFormDeclaration;
  readonly enablement: UnoContactEnablement;
  readonly submission: {
    readonly formRef: string | null;
    readonly page: string | null;
    readonly siteId: string | null;
  };
}): UnoContactAuthorization {
  const { publication, declaration, enablement, submission } = input;
  if (publication.served !== true || publication.public !== true) {
    return refuse("unauthorized", "contact:publication-unproven");
  }
  if (declaration.declared !== true) return refuse("off", "contact:form-undeclared");
  if (submission.formRef === null || submission.formRef !== declaration.formRef) {
    return refuse("unauthorized", "contact:form-mismatch");
  }
  if (submission.page === null || submission.page !== publication.routePath) {
    return refuse("unauthorized", "contact:page-mismatch");
  }
  // The Site is never taken from the submission; when a client names one it must agree with the served Page.
  if (submission.siteId !== null && submission.siteId !== publication.siteId) {
    return refuse("unauthorized", "contact:publication-unproven");
  }
  return evaluateEligibility({ publication, declaration, enablement });
}
