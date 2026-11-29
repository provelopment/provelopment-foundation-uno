/**
 * Foundation Uno — the `media.image` capability implementation.
 *
 * One owned raster, an authored alternative and an optional caption. The asset is read by the document's own owned-asset
 * reader, so zone containment, purpose separation and the declaration the serving boundary serves are all proved there;
 * this module adds only what is image-specific: the decorative/meaningful alternative contract and the two caption forms.
 *
 * The native input boundary is unchanged: both `asset` and `alt` are required keys. The donor's source shape may omit `alt`
 * beside `decorative: true`, but the adapter normalizes that to `alt: ""` before this reader sees it — so adopting the donor
 * capability never widened what a native document may say.
 */

import type { UnoOwnedAssetRef } from "../../assets/uno-owned-media";
import type { UnoModuleContract, UnoModulePropsReading, UnoModuleReadContext } from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";

/**
 * `media.image` props: one owned raster, an authored alt (empty only when decorative) and an optional caption.
 *
 * `markdown` is only ever the literal `true`, and selects the donor's 4,000-point caption form instead of the native plain
 * caption's 320 — the two forms are disjoint, so no native caption bound is loosened.
 */
export interface UnoMediaImageProps {
  readonly asset: UnoOwnedAssetRef;
  readonly alt: string;
  readonly decorative?: boolean;
  readonly caption?: string;
  readonly markdown?: true;
}

/** The capability's contract: a required asset and alternative, two disjoint caption forms, and no children. */
export const MEDIA_IMAGE_CAPABILITY = Object.freeze({
  id: "media.image" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "none" as const }),
  readProps: (input: unknown, context: UnoModuleReadContext): UnoModulePropsReading<UnoMediaImageProps> => {
    try {
      const { authored } = context;
      const limits = authored.limits;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      if (!authored.hasExactlyKeys(props, ["asset", "alt"], ["decorative", "caption", "markdown"])) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const rawDecorative = props["decorative"];
      if (rawDecorative !== undefined && typeof rawDecorative !== "boolean") {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const decorative = rawDecorative === true;
      const asset = authored.readOwnedAsset(props["asset"], "image");
      // A decorative image is announced as nothing, so its `alt` must be exactly empty; a meaningful one must say something.
      const alt = authored.readText(props["alt"], limits.mediaAltCodePoints, false, decorative);
      if (decorative && alt.length !== 0) throw new UnoModuleRefusalSignal("document:invalid-props");
      // Both caption forms share the one well-formedness decision, so no lone surrogate can reach a visitor as a literal
      // replacement character through the unflagged form while the flagged one refuses it.
      const markdown = authored.readMarkdownFlag(props["markdown"]);
      if (markdown === true && props["caption"] === undefined) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const caption =
        markdown === true
          ? authored.readFamilyMarkdown(props["caption"], limits.mediaCaptionMarkdownCodePoints)
          : authored.optionalMarkdownCapableText(props["caption"], limits.mediaCaptionCodePoints, true);
      return {
        ok: true,
        props: Object.freeze({
          asset,
          alt,
          ...(rawDecorative === undefined ? {} : { decorative }),
          ...(caption === undefined ? {} : { caption }),
          ...(markdown === undefined ? {} : { markdown }),
        }),
      };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoMediaImageProps>);
