/**
 * Foundation Uno — the `content.actions` capability implementation.
 *
 * One bounded, stand-alone action list: a same-document fragment, a classified static outbound destination, or an
 * application reference. The list is read by the document's own action reader, so every fragment is registered as a
 * section target, every application reference is recorded for the document's resolution, and every destination is
 * classified by the unchanged safe-destination rule — this module restates none of it.
 */

import type {
  UnoModuleContentAction,
  UnoModuleContract,
  UnoModulePropsReading,
  UnoModuleReadContext,
} from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";

/** `content.actions` props: one bounded list of same-document anchors, static links and application references. */
export interface UnoContentActionsProps {
  readonly items: readonly UnoModuleContentAction[];
}

/** The capability's contract: one action list and no children. */
export const CONTENT_ACTIONS_CAPABILITY = Object.freeze({
  id: "content.actions" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "none" as const }),
  readProps: (input: unknown, context: UnoModuleReadContext): UnoModulePropsReading<UnoContentActionsProps> => {
    try {
      const { authored } = context;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      if (!authored.hasExactlyKeys(props, ["items"], [])) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const items = authored.readContentActions(props["items"]);
      return { ok: true, props: Object.freeze({ items: Object.freeze([...items]) }) };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoContentActionsProps>);
