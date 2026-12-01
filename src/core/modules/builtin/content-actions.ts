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
import type { UnoSectionAlign, UnoSectionSurface } from "../props-primitives";

/**
 * `content.actions` props: one bounded list of destinations, and the section's own presentation.
 *
 * `F6.7` adds the closed optional `align`/`surface` pair the donor section authors. Both are presentation only: neither
 * reaches a destination, grants a capability or changes the list's meaning.
 */
export interface UnoContentActionsProps {
  readonly align?: UnoSectionAlign;
  readonly items: readonly UnoModuleContentAction[];
  readonly surface?: UnoSectionSurface;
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
      if (!authored.hasExactlyKeys(props, ["items"], ["align", "surface"])) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const align = authored.readAlign(props["align"]);
      const surface = authored.readSurface(props["surface"]);
      const items = authored.readContentActions(props["items"]);
      return {
        ok: true,
        props: Object.freeze({
          ...(align === undefined ? {} : { align }),
          items: Object.freeze([...items]),
          ...(surface === undefined ? {} : { surface }),
        }),
      };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoContentActionsProps>);
