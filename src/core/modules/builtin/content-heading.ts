/**
 * Foundation Uno — the `content.heading` capability implementation.
 *
 * One authored heading: bounded safe text and an explicit level that can never be the Page `h1`. The level is claimed in
 * the Page outline through the document's own context, so the incremental heading rule stays the walker's, and a
 * capability that authors a heading cannot skip a rank.
 */

import type { UnoModuleContract, UnoModulePropsReading, UnoModuleReadContext } from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";

/** `content.heading` props: text plus an explicit level that can never be the Page `h1`. */
export interface UnoContentHeadingProps {
  readonly text: string;
  readonly level: 2 | 3 | 4 | 5 | 6;
}

/** The capability's contract: one text field, one closed level, no children. */
export const CONTENT_HEADING_CAPABILITY = Object.freeze({
  id: "content.heading" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "none" as const }),
  readProps: (input: unknown, context: UnoModuleReadContext): UnoModulePropsReading<UnoContentHeadingProps> => {
    try {
      const { authored } = context;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      if (!authored.hasExactlyKeys(props, ["text", "level"], [])) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const text = authored.readText(props["text"], authored.limits.textCodePoints, false);
      const level = props["level"];
      if (level !== 2 && level !== 3 && level !== 4 && level !== 5 && level !== 6) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      // The outline claim is the document's: a heading that would skip a rank is refused there, not here.
      authored.claimHeadingLevel(level);
      return { ok: true, props: Object.freeze({ text, level }) };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoContentHeadingProps>);
