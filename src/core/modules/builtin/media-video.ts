/**
 * Foundation Uno — the `media.video` capability implementation.
 *
 * One module id, two strict alternatives that never mix:
 *
 * - **native** — an owned video, a **required** owned caption track, an authored accessible name and an optional owned
 *   poster. Video, caption track and poster are three strictly distinguished purposes, so a `.vtt` can never become the
 *   video, and the video is never published without captions.
 * - **external** — a consent-gated provider embed. It is not an owned asset, is never served from `/uno-media/...`, owns no
 *   zone and grants no publication authority. Its destination is constructed only by the pure provider policy, which this
 *   module consults rather than reimplements.
 *
 * `source` selects external mode; native mode is the absence of the key. A mixed form is not repaired: it fails the key set
 * of whichever branch it lands in.
 */

import type { UnoOwnedAssetRef } from "../../assets/uno-owned-media";
import { isUnoVideoProvider, readUnoVideoEmbed, type UnoVideoProvider } from "../../video/uno-video-embeds";
import type { UnoModuleContract, UnoModulePropsReading, UnoModuleReadContext } from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";

/**
 * The closed shape of a caption-track language tag (`F2`).
 *
 * A language subtag of two or three letters, then zero or more subtags of two to eight alphanumerics. Narrower than BCP-47 on
 * purpose: a grandfathered or private-use tag would need its own researched contract, and a tag this build cannot describe is one
 * it should refuse rather than pass to a player.
 */
const CAPTIONS_LANG = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u;

/** `media.video` props: one owned video, its **required** owned caption track and an authored accessible name. */
export interface UnoMediaVideoProps {
  readonly asset: UnoOwnedAssetRef;
  readonly captions: UnoOwnedAssetRef;
  readonly title: string;
  /**
   * `F2`: the caption track's own language, as a BCP-47 tag, **required**.
   *
   * A `<track>` without a truthful `srclang` tells a screen reader that cues are in a language they may not be in — the previous
   * constant `en` did exactly that on every Page in every locale. Caption language is a property of the cues, not of the interface,
   * so the author states it and the renderer cannot guess it.
   */
  readonly captionsLang: string;
  /** The caption track's own label, for the player's track menu. Optional: the renderer has one neutral default. */
  readonly captionsLabel?: string;
  readonly poster?: UnoOwnedAssetRef;
  readonly description?: string;
}

/** `media.video` props, external mode — the consent-gated provider alternative of the same module id. */
export interface UnoExternalVideoProps {
  readonly source: "external";
  readonly provider: UnoVideoProvider;
  readonly videoId: string;
  readonly title: string;
  readonly privacyHash?: string;
  readonly description?: string;
}

/** The closed `media.video` alternative set: an owned native player, or a consent-gated external embed. */
export type UnoMediaVideoAlternative = UnoMediaVideoProps | UnoExternalVideoProps;

/**
 * Narrow a validated `media.video` alternative to external mode.
 *
 * External mode is identified by the presence of the own `source` key, which native mode never carries and which the
 * validator accepts only as the literal `"external"`. Callers therefore narrow on structure, never on a value they would
 * have to trust.
 */
/**
 * Narrow a validated `media.video` alternative to external mode.
 *
 * External mode is identified by the presence of the own `source` key, which native mode never carries and which the
 * validator accepts only as the literal `"external"`. Callers therefore narrow on structure, never on a value they would
 * have to trust.
 */
export function isUnoExternalVideoProps(props: UnoMediaVideoAlternative): props is UnoExternalVideoProps {
  return Object.prototype.hasOwnProperty.call(props, "source");
}

/** Read the external alternative: the provider's own identifier, proved by the pure embed policy. */
function readExternal(
  props: Readonly<Record<string, unknown>>,
  context: UnoModuleReadContext,
): UnoExternalVideoProps {
  const { authored } = context;
  const limits = authored.limits;
  if (!authored.hasExactlyKeys(props, ["source", "provider", "videoId", "title"], ["privacyHash", "description"])) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  if (props["source"] !== "external") throw new UnoModuleRefusalSignal("document:invalid-props");
  const provider = props["provider"];
  if (!isUnoVideoProvider(provider)) throw new UnoModuleRefusalSignal("document:invalid-props");
  const videoId = props["videoId"];
  if (typeof videoId !== "string") throw new UnoModuleRefusalSignal("document:invalid-props");
  const rawPrivacyHash = props["privacyHash"];
  if (rawPrivacyHash !== undefined && typeof rawPrivacyHash !== "string") {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  // The pure policy is the only place a provider destination is constructed. `privacyHash` is the authored name; the
  // policy's `vimeoHash` is the same value under its own vocabulary.
  const embed = readUnoVideoEmbed({
    provider,
    videoId,
    ...(rawPrivacyHash === undefined ? {} : { vimeoHash: rawPrivacyHash }),
  });
  if (!embed.ok) throw new UnoModuleRefusalSignal("document:invalid-props");
  const title = authored.readText(props["title"], limits.labelCodePoints, false);
  const description = authored.optionalText(props["description"], limits.textCodePoints, true);
  return {
    source: "external",
    provider,
    videoId,
    title,
    ...(rawPrivacyHash === undefined ? {} : { privacyHash: rawPrivacyHash }),
    ...(description === undefined ? {} : { description }),
  };
}

/** Read the native alternative: three strictly distinguished owned purposes and an authored accessible name. */
function readNative(
  props: Readonly<Record<string, unknown>>,
  context: UnoModuleReadContext,
): UnoMediaVideoProps {
  const { authored } = context;
  const limits = authored.limits;
  if (
    !authored.hasExactlyKeys(
      props,
      ["asset", "captions", "title", "captionsLang"],
      ["captionsLabel", "poster", "description"],
    )
  ) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  const asset = authored.readOwnedAsset(props["asset"], "video");
  const captions = authored.readOwnedAsset(props["captions"], "captions");
  const title = authored.readText(props["title"], limits.labelCodePoints, false);
  // The caption language is a closed BCP-47 shape, not free text: a tag that is not one would be silently ignored by the player and
  // would misdescribe the cues to a screen reader.
  const captionsLang = props["captionsLang"];
  if (typeof captionsLang !== "string" || !CAPTIONS_LANG.test(captionsLang)) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  const captionsLabel = authored.optionalText(props["captionsLabel"], limits.labelCodePoints, false);
  const poster = props["poster"] === undefined ? undefined : authored.readOwnedAsset(props["poster"], "poster");
  const description = authored.optionalText(props["description"], limits.textCodePoints, true);
  return {
    asset,
    captions,
    title,
    captionsLang,
    ...(captionsLabel === undefined ? {} : { captionsLabel }),
    ...(poster === undefined ? {} : { poster }),
    ...(description === undefined ? {} : { description }),
  };
}

/** The capability's contract: one of two disjoint video alternatives, and no children. */
export const MEDIA_VIDEO_CAPABILITY = Object.freeze({
  id: "media.video" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "none" as const }),
  readProps: (
    input: unknown,
    context: UnoModuleReadContext,
  ): UnoModulePropsReading<UnoMediaVideoAlternative> => {
    try {
      const { authored } = context;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      const alternative = Object.prototype.hasOwnProperty.call(props, "source")
        ? readExternal(props, context)
        : readNative(props, context);
      return { ok: true, props: Object.freeze(alternative) };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoMediaVideoAlternative>);

