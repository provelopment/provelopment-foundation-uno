/**
 * Foundation Uno — the `layout.layers` capability implementation.
 *
 * Two to four authored layers, presented either as a stack or as overlapping layers. The mode and alignment are the
 * module's own closed domains; the child budget is declared here and enforced by the walker, so the capability never
 * reads a subtree itself.
 */

import type { UnoModuleContract, UnoModulePropsReading, UnoModuleReadContext } from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";
import { UNO_PAGE_DOCUMENT_LIMITS } from "../document-limits";
import type { UnoSectionAlign } from "../props-primitives";

/** The two closed layer presentations: a vertical stack, or layers that overlap the same area. */
export type UnoLayoutLayersMode = "stack" | "overlap";

/** `layout.layers` props: the required presentation mode and an optional alignment. */
export interface UnoLayoutLayersProps {
  readonly mode: UnoLayoutLayersMode;
  readonly align?: UnoSectionAlign;
}

/** The capability's contract: a closed mode, a closed alignment and a declared 2–4 layer budget. */
export const LAYOUT_LAYERS_CAPABILITY = Object.freeze({
  id: "layout.layers" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "required" as const, min: 2, max: UNO_PAGE_DOCUMENT_LIMITS.layerChildren }),
  readProps: (input: unknown, context: UnoModuleReadContext): UnoModulePropsReading<UnoLayoutLayersProps> => {
    try {
      const { authored } = context;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      if (!authored.hasExactlyKeys(props, ["mode"], ["align"])) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const mode = props["mode"];
      if (mode !== "stack" && mode !== "overlap") throw new UnoModuleRefusalSignal("document:invalid-props");
      const align = authored.readAlign(props["align"]);
      return {
        ok: true,
        props: Object.freeze(align === undefined ? { mode } : { mode, align }),
      };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoLayoutLayersProps>);
