/**
 * Foundation Uno — the enquiry-field vocabulary, owned inward (`R-A2`).
 *
 * WHY THIS FILE EXISTS. The four approved fields are a *contract*, not an implementation detail of one renderer. Three
 * inward layers need them: the application submission port, the mail-transport port and the `interaction.contact`
 * capability. Two of those are inward, so importing them from `modules/builtin/interaction-contact` made an inward-owned
 * port depend on a builtin implementation — an inversion a boundary gate should never have had to tolerate. The
 * vocabulary therefore lives here, in a framework-free core contract that both a port and an implementation may own, and
 * the capability re-exports it so no existing consumer changes meaning.
 *
 * The order is part of the contract rather than a preference: a declaration is a *subsequence* of this list, so the form
 * a Page presents and the submission the endpoint accepts always agree on which fields exist and where they appear.
 */
export const UNO_CONTACT_FIELDS = Object.freeze(["name", "email", "subject", "message"] as const);

/** One of the four approved enquiry fields. */
export type UnoContactField = (typeof UNO_CONTACT_FIELDS)[number];

/**
 * The complete approved contract, used where a selection is absent but the contract still applies (validation default).
 *
 * A *document* that names no fields declares no form: `props: {}` is the acknowledged, non-operational contact surface the
 * family samples rely on, and it renders the honest notice with no controls.
 */
export const UNO_CONTACT_DEFAULT_FIELDS: readonly UnoContactField[] = UNO_CONTACT_FIELDS;
