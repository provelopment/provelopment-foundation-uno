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

/** The three closed contact fields, in the only order a form may present them. */
export type UnoContactField = "name" | "email" | "message";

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

/** One bounded, duplicate-free field list. Absent means "no fields", never "all fields". */
function readFields(value: unknown): readonly UnoContactField[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length < 1 || value.length > 3) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  const fields: UnoContactField[] = [];
  const seen = new Set<string>();
  for (let index = 0; index < value.length; index += 1) {
    const field = value[index];
    if (field !== "name" && field !== "email" && field !== "message") {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    if (seen.has(field)) throw new UnoModuleRefusalSignal("document:invalid-props");
    seen.add(field);
    fields.push(field);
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
