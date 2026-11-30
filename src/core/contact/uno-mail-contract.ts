/**
 * Foundation Uno — which enquiry contracts an adapter can carry (`R2`).
 *
 * WHAT THIS IS. One pure table saying, for each delivery adapter, which of the Page's declared enquiry fields its outbound contract
 * can actually carry — and one function that turns an adapter and a declared selection into `compatible` or `incompatible`.
 *
 * WHY IT EXISTS. An adapter that cannot express what a form offered would accept an authorised submission and then refuse it, so the
 * visitor would be shown a form that could not work. The eligibility chain asks this question, which means the renderer and the
 * submission agree: a Page whose declared selection the selected adapter cannot carry presents the honest notice instead of a live
 * form, and the endpoint refuses the submission with the same reason.
 *
 * WHY IT IS A TABLE RATHER THAN A SWITCH. Every adapter today carries the complete four-field contract, so every entry is the same
 * list and the check is a tautology — deliberately. It is written as data so a future adapter with a narrower contract (a receiver
 * that only files a message body, say) must declare it here and is then refused a Page whose form asks for more, instead of
 * silently failing at the last moment.
 */
import type { UnoContactField } from "../modules/builtin/interaction-contact";
import type { UnoMailAdapter } from "../ports/uno-mail-transport";

/** The approved field order. One list, read from the module contract rather than restated. */
export const UNO_MAIL_CONTRACT_FIELDS: readonly UnoContactField[] = Object.freeze(["name", "email", "subject", "message"]);

/** The fields each adapter's outbound contract carries. A receiver is sent every declared field in its own key. */
export const UNO_MAIL_ADAPTER_FIELDS: Readonly<Record<UnoMailAdapter, readonly UnoContactField[]>> = Object.freeze({
  offline: UNO_MAIL_CONTRACT_FIELDS,
  resend: UNO_MAIL_CONTRACT_FIELDS,
  webhook: UNO_MAIL_CONTRACT_FIELDS,
});

/** Whether a Page's declared selection and the selected adapter's contract agree. */
export type UnoContactContractCompatibility = "compatible" | "incompatible";

/**
 * Read one compatibility decision.
 *
 * `incompatible` when there is no adapter at all, when the Page declares no field (a module that asks for nothing is an
 * acknowledged surface, not a form), or when any declared field is one the adapter does not carry. Every other case is
 * `compatible`: the adapter carries the whole approved contract.
 */
export function readUnoContactContractCompatibility(input: {
  readonly adapter: UnoMailAdapter | null;
  readonly fields: readonly UnoContactField[];
}): UnoContactContractCompatibility {
  if (input.adapter === null) return "incompatible";
  if (input.fields.length === 0) return "incompatible";
  const carried = UNO_MAIL_ADAPTER_FIELDS[input.adapter];
  return input.fields.every((field) => carried.includes(field)) ? "compatible" : "incompatible";
}
