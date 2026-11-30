/**
 * Foundation Uno — the `interaction.contact` capability implementation.
 *
 * The contact surface is the one capability whose *behaviour* depends on server facts it can never read for itself: whether
 * this Page is a published Page of a Site that declares a form, whether an operator enabled a transport, and what the
 * Page's proven locale is. This module therefore owns only the authored vocabulary — an optional heading, an optional
 * description, an optional closed field selection and an optional submit label — and the binding decides, from facts the
 * server proved, whether a live form or an honest "not sent" notice is rendered.
 *
 * Delivery orchestration, authorization, rate limiting, provider restriction and transport live behind the submission
 * endpoint and its policy modules. Nothing here can perform a request, build a destination or claim an outcome: a
 * document may describe a contact surface, and only the server can make one live.
 */

import { UNO_PAGE_DOCUMENT_LIMITS } from "../document-limits";
import type { UnoModuleContract, UnoModulePropsReading, UnoModuleReadContext } from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";

/** The capability id, so every consumer names it once. */
export const UNO_CONTACT_CAPABILITY_ID = "interaction.contact" as const;

/**
 * The approved enquiry contract: four closed fields, in the only order a form may present them (`C2`).
 *
 * The order is part of the contract rather than a preference: a declaration is a *subsequence* of this list, so the form a
 * Page presents and the submission the endpoint accepts always agree on which fields exist and where they appear.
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

/** `interaction.contact` props: an optional heading, description, field selection and submit label. */
export interface UnoInteractionContactProps {
  readonly heading?: string;
  readonly description?: string;
  readonly fields?: readonly UnoContactField[];
  readonly submitLabel?: string;
}

/** One optional authored text: absent stays absent, and a present value must be safe and non-empty. */
function optionalText(
  authored: UnoModuleReadContext["authored"],
  value: unknown,
  maxCodePoints: number,
  allowNewlines: boolean,
): string | undefined {
  if (value === undefined) return undefined;
  return authored.readText(value, maxCodePoints, allowNewlines);
}

/**
 * One bounded, duplicate-free field selection, in the approved order.
 *
 * Absent means "this module declares no form": the acknowledged contact surface that renders the honest notice and offers
 * no controls. A present selection is never "whatever the author typed first". A selection
 * that names an unapproved field, repeats one, or lists the approved ones out of order is refused at document validation, so
 * no form can present a field the endpoint would not accept in that position.
 */
function readFields(value: unknown): readonly UnoContactField[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length < 1 || value.length > UNO_CONTACT_FIELDS.length) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  const fields: UnoContactField[] = [];
  let cursor = -1;
  for (let index = 0; index < value.length; index += 1) {
    const field = value[index];
    const position = UNO_CONTACT_FIELDS.indexOf(field as UnoContactField);
    if (position <= cursor) throw new UnoModuleRefusalSignal("document:invalid-props");
    cursor = position;
    fields.push(field as UnoContactField);
  }
  return Object.freeze(fields);
}

/** The capability's contract: four optional authored values and no children. */
export const INTERACTION_CONTACT_CAPABILITY = Object.freeze({
  id: "interaction.contact" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "none" as const }),
  readProps: (
    input: unknown,
    context: UnoModuleReadContext,
  ): UnoModulePropsReading<UnoInteractionContactProps> => {
    try {
      const { authored } = context;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      if (!authored.hasExactlyKeys(props, [], ["heading", "description", "fields", "submitLabel"])) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const heading = optionalText(authored, props["heading"], UNO_PAGE_DOCUMENT_LIMITS.labelCodePoints, true);
      const description = optionalText(
        authored,
        props["description"],
        UNO_PAGE_DOCUMENT_LIMITS.contactDescriptionCodePoints,
        true,
      );
      const fields = readFields(props["fields"]);
      const submitLabel = optionalText(
        authored,
        props["submitLabel"],
        UNO_PAGE_DOCUMENT_LIMITS.labelCodePoints,
        false,
      );
      return {
        ok: true,
        props: Object.freeze({
          ...(heading === undefined ? {} : { heading }),
          ...(description === undefined ? {} : { description }),
          ...(fields === undefined ? {} : { fields }),
          ...(submitLabel === undefined ? {} : { submitLabel }),
        }),
      };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoInteractionContactProps>);
