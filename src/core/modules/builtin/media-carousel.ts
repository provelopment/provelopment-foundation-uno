/**
 * Foundation Uno — the `media.carousel` capability implementation.
 *
 * Two to eight owned images behind one authored group label. The items are read by the document's own media-item reader — the
 * same one `media.gallery` uses — so each slide owns its asset and its own non-empty alternative, and no slide can inherit a
 * neighbour's description.
 *
 * The module is *data*: it validates and composes the slides, and it declares no children. Which slide is on stage is a
 * client concern the renderer delegates to the carousel island; nothing here decides, rotates or pre-selects one.
 */

import type {
  UnoModuleContract,
  UnoModuleMediaItem as UnoModuleMediaItemShape,
  UnoModulePropsReading,
  UnoModuleReadContext,
} from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";

/** `media.carousel` props: 2–8 owned images behind one authored group label. */
export interface UnoMediaCarouselProps {
  readonly label: string;
  readonly items: readonly UnoModuleMediaItemShape[];
}

/** The capability's contract: one label, one bounded slide list, and no children. */
export const MEDIA_CAROUSEL_CAPABILITY = Object.freeze({
  id: "media.carousel" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "none" as const }),
  readProps: (input: unknown, context: UnoModuleReadContext): UnoModulePropsReading<UnoMediaCarouselProps> => {
    try {
      const { authored } = context;
      const limits = authored.limits;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      if (!authored.hasExactlyKeys(props, ["label", "items"], [])) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const label = authored.readText(props["label"], limits.labelCodePoints, false);
      const items = authored.readMediaItems(props["items"], 2, limits.carouselItems);
      return {
        ok: true,
        props: Object.freeze({ label, items: Object.freeze([...items]) }),
      };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoMediaCarouselProps>);
