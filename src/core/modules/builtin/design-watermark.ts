/**
 * Foundation Uno — the `design.watermark` capability implementation.
 *
 * Inert decorative text: it carries no meaning, no target and no asset, so it never competes with the content it sits
 * behind. The module declares only what an author may say — the bounded text itself and two closed presentation intents —
 * and the renderer emits them as `data-*` attributes, never as a style, a position or a CSS string.
 *
 * `align` and `strength` stay absent when unauthored, so the stylesheet applies its own default rather than this module
 * inventing one; both are refused unless they are one of their closed literals.
 */

import type { UnoModuleContract, UnoModulePropsReading, UnoModuleReadContext } from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";

/** The three closed watermark alignments. */
export type UnoWatermarkAlign = "start" | "center" | "end";

/** The two closed watermark strengths. */
export type UnoWatermarkStrength = "subtle" | "regular";

/** `design.watermark` props: inert decorative text with closed placement and strength. */
export interface UnoDesignWatermarkProps {
  readonly text: string;
  readonly align?: UnoWatermarkAlign;
  readonly strength?: UnoWatermarkStrength;
}

/** One optional closed alignment; absence stays absent and any other value is refused. */
function optionalAlign(value: unknown): UnoWatermarkAlign | undefined {
  if (value === undefined) return undefined;
  if (value === "start" || value === "center" || value === "end") return value;
  throw new UnoModuleRefusalSignal("document:invalid-props");
}

/** One optional closed strength; absence stays absent and any other value is refused. */
function optionalStrength(value: unknown): UnoWatermarkStrength | undefined {
  if (value === undefined) return undefined;
  if (value === "subtle" || value === "regular") return value;
  throw new UnoModuleRefusalSignal("document:invalid-props");
}

/** The capability's contract: bounded decorative text and two closed presentation intents, and no children. */
export const DESIGN_WATERMARK_CAPABILITY = Object.freeze({
  id: "design.watermark" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "none" as const }),
  readProps: (input: unknown, context: UnoModuleReadContext): UnoModulePropsReading<UnoDesignWatermarkProps> => {
    try {
      const { authored } = context;
      const limits = authored.limits;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      if (!authored.hasExactlyKeys(props, ["text"], ["align", "strength"])) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const text = authored.readText(props["text"], limits.watermarkTextCodePoints, false);
      const align = optionalAlign(props["align"]);
      const strength = optionalStrength(props["strength"]);
      return {
        ok: true,
        props: Object.freeze({
          text,
          ...(align === undefined ? {} : { align }),
          ...(strength === undefined ? {} : { strength }),
        }),
      };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoDesignWatermarkProps>);
