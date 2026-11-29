/**
 * Foundation Uno — the `design.motion` capability implementation.
 *
 * One closed presentation effect wrapping one to four validated children. The effect is a *stylesheet* transition, never a
 * script: the wrapped content is always rendered in its final, readable state, so nothing is ever hidden behind an animation
 * and the visitor's `prefers-reduced-motion: reduce` preference removes the transition entirely.
 *
 * The child budget is declared here and enforced by the walker, which owns depth, uniqueness and the authored key set; this
 * module composes the children in their authored order and never reorders, adds or removes one.
 */

import { UNO_PAGE_DOCUMENT_LIMITS } from "../document-limits";
import type { UnoModuleContract, UnoModulePropsReading, UnoModuleReadContext } from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";

/** The three closed motion effects; `none` is a real authored choice, never the absence of a value. */
export type UnoMotionEffect = "fade" | "rise" | "none";

/** The two closed motion durations. */
export type UnoMotionSpeed = "short" | "normal";

/** `design.motion` props: one closed effect wrapping 1–4 validated children. */
export interface UnoDesignMotionProps {
  readonly effect: UnoMotionEffect;
  readonly speed?: UnoMotionSpeed;
}

/** The one required effect; an unauthored effect is a refusal, never an invented `fade`. */
function readEffect(value: unknown): UnoMotionEffect {
  if (value === "fade" || value === "rise" || value === "none") return value;
  throw new UnoModuleRefusalSignal("document:invalid-props");
}

/** One optional closed duration; absence stays absent so the stylesheet keeps its own normal speed. */
function optionalSpeed(value: unknown): UnoMotionSpeed | undefined {
  if (value === undefined) return undefined;
  if (value === "short" || value === "normal") return value;
  throw new UnoModuleRefusalSignal("document:invalid-props");
}

/** The capability's contract: one required effect, an optional closed duration, and 1–4 required children. */
export const DESIGN_MOTION_CAPABILITY = Object.freeze({
  id: "design.motion" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({
    kind: "required" as const,
    min: 1,
    max: UNO_PAGE_DOCUMENT_LIMITS.motionChildren,
  }),
  readProps: (input: unknown, context: UnoModuleReadContext): UnoModulePropsReading<UnoDesignMotionProps> => {
    try {
      const { authored } = context;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      if (!authored.hasExactlyKeys(props, ["effect"], ["speed"])) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const effect = readEffect(props["effect"]);
      const speed = optionalSpeed(props["speed"]);
      return {
        ok: true,
        props: Object.freeze(speed === undefined ? { effect } : { effect, speed }),
      };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoDesignMotionProps>);
