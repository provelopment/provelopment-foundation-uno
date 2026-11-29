/**
 * Foundation Uno — the synthetic verification capability (`extension.notice`).
 *
 * WHAT THIS IS FOR. The proof that the module framework is genuinely extensible: a capability that is not one of the
 * approved twenty-two, implemented only through the module contract and a renderer binding, and admitted only when a
 * composition registers it. It exists to be registered, validated, composed, served, rendered, disabled and removed
 * through the real Page lifecycle — not to add a product capability.
 *
 * WHY THE RESERVED NAMESPACE. `extension.` can never collide with the approved vocabulary, so nothing here widens what a
 * Page may author in a production build. With no registration the id refuses exactly like any other unknown module, and
 * the permanent production vocabulary stays closed.
 */

import {
  UNO_MODULE_CONTRACT_VERSION,
  UnoModuleRefusalSignal,
  type UnoModuleContract,
  type UnoModulePropsReading,
  type UnoModuleReadContext,
} from "../module-contract";

/** The one tone a verification notice may ask for. */
export type UnoVerificationTone = "plain" | "accent";

/** The capability's props: one bounded plain line and one closed optional tone. */
export interface UnoVerificationNoticeProps {
  readonly text: string;
  readonly tone?: UnoVerificationTone;
}

/** The refusal every malformed notice earns. */
const INVALID = Object.freeze({ ok: false as const, reason: "document:invalid-props" as const });

/**
 * The capability's contract.
 *
 * The props reader is the whole of its behaviour: a closed key set, one bounded line read by the document's own text
 * reader, and one closed optional tone. It declares no children, records no reference and holds no authority.
 */
export const VERIFICATION_NOTICE_CAPABILITY = Object.freeze({
  id: "extension.notice" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "none" as const }),
  readProps: (
    input: unknown,
    context: UnoModuleReadContext,
  ): UnoModulePropsReading<UnoVerificationNoticeProps> => {
    const { authored } = context;
    if (typeof input !== "object" || input === null || Array.isArray(input)) return INVALID;
    const props = authored.readPlainData(input);
    if (props === null) return INVALID;
    if (!authored.hasExactlyKeys(props, ["text"], ["tone"])) return INVALID;
    const tone = props["tone"];
    if (tone !== undefined && tone !== "plain" && tone !== "accent") return INVALID;
    try {
      const text = authored.readText(props["text"], authored.limits.labelCodePoints, false);
      return {
        ok: true,
        props: Object.freeze(tone === undefined ? { text } : { text, tone }),
      };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoVerificationNoticeProps>);
