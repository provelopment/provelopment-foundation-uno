/**
 * Foundation Uno — the `interaction.modal` capability implementation.
 *
 * A dialog owns exactly one content node: zero would be an empty dialog and two would need a wrapper this order does not
 * authorise, so the bound is exact rather than merely bounded. All three of its strings are authored labels — a trigger,
 * a title and a close control — and none is derived from the content, so a dialog can never announce a child's heading as
 * its own name.
 *
 * Focus containment, `Escape`, the top layer and background inertness are the platform's `<dialog>` behaviour, reached
 * through the one client island; this module decides only what a dialog may *say*.
 */

import { UNO_PAGE_DOCUMENT_LIMITS } from "../document-limits";
import type { UnoModuleContract, UnoModulePropsReading, UnoModuleReadContext } from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";

/** `interaction.modal` props: three authored labels around exactly one content child. */
export interface UnoInteractionModalProps {
  readonly triggerLabel: string;
  readonly title: string;
  readonly closeLabel: string;
}

/** The capability's contract: three bounded labels and exactly one content child. */
export const INTERACTION_MODAL_CAPABILITY = Object.freeze({
  id: "interaction.modal" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "required" as const, min: 1, max: 1 }),
  readProps: (input: unknown, context: UnoModuleReadContext): UnoModulePropsReading<UnoInteractionModalProps> => {
    try {
      const { authored } = context;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      if (!authored.hasExactlyKeys(props, ["triggerLabel", "title", "closeLabel"], [])) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const limit = UNO_PAGE_DOCUMENT_LIMITS.labelCodePoints;
      return {
        ok: true,
        props: Object.freeze({
          triggerLabel: authored.readText(props["triggerLabel"], limit, false),
          title: authored.readText(props["title"], limit, false),
          closeLabel: authored.readText(props["closeLabel"], limit, false),
        }),
      };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoInteractionModalProps>);
