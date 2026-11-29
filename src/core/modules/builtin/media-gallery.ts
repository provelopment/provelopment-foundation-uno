/**
 * Foundation Uno — the `media.gallery` capability implementation.
 *
 * Two closed representations of one module id:
 *
 * - **ordinary** — the native grid: a required closed column count and 2–12 owned images, each with its own non-empty
 *   alternative and optional plain caption. Its absence of `list` keeps this shape, its acceptance and its markup exactly
 *   as they always were.
 * - **list** — the opt-in whole-section representation: 1–24 figures beneath an optional authored heading and Markdown lede
 *   inside a closed surface, with an optional column intent that otherwise stays absent so the stylesheet can apply the
 *   donor's own three/two/one default instead of an invented one.
 *
 * Every asset is read by the document's owned-asset reader and every heading claims its rank in the Page outline, so this
 * module restates neither asset ownership nor the outline rule.
 */

import type { UnoOwnedAssetRef } from "../../assets/uno-owned-media";
import type {
  UnoModuleContract,
  UnoModuleMediaItem as UnoModuleMediaItemShape,
  UnoModulePropsReading,
  UnoModuleReadContext,
} from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";
import type { UnoSectionSurface } from "../props-primitives";

/** `media.gallery` props in its **ordinary** native form: 2–12 owned images at one of three closed column intents. */
export interface UnoMediaGalleryGridProps {
  readonly columns: 2 | 3 | 4;
  readonly items: readonly UnoModuleMediaItemShape[];
}

/**
 * One item of the opt-in **list** Gallery.
 *
 * It carries the same alternative-text contract `media.image` publishes: `alt` is a **required** native key, the literal
 * `true` decorative flag needs it exactly empty, and a described figure needs it non-empty at the unchanged bound. A caption
 * is optional and never invented; `markdown` declares the donor's Markdown-capable form at the same bound `media.image` uses,
 * while an undeclared caption keeps the native 320 and its one shared well-formedness decision.
 */
export interface UnoMediaListItem {
  readonly asset: UnoOwnedAssetRef;
  readonly alt: string;
  readonly decorative?: boolean;
  readonly caption?: string;
  readonly markdown?: true;
}

/** `media.gallery` in its closed opt-in **list** representation. */
export interface UnoMediaGalleryListProps {
  readonly list: true;
  readonly items: readonly UnoMediaListItem[];
  readonly columns?: 2 | 3 | 4;
  readonly heading?: string;
  readonly level?: 2 | 3 | 4 | 5 | 6;
  readonly lede?: string;
  readonly ledeMarkdown?: true;
  readonly surface?: UnoSectionSurface;
}

/**
 * One bounded ordered item list for the opt-in list Gallery.
 *
 * Every item repeats the `media.image` alternative contract verbatim: `asset` and `alt` are both required keys, the literal
 * `true` decorative flag requires the alternative to be exactly empty, a described figure requires a non-empty one, and the
 * bound stays the document's own. A caption is optional and never invented.
 */
function readListItems(
  value: unknown,
  context: UnoModuleReadContext,
): UnoMediaListItem[] {
  const { authored } = context;
  const limits = authored.limits;
  if (!Array.isArray(value)) throw new UnoModuleRefusalSignal("document:invalid-props");
  if (value.length < 1 || value.length > limits.galleryListItems) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  const items: UnoMediaListItem[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const item = authored.readPlainData(authored.readArrayItem(value, index));
    if (item === null) throw new UnoModuleRefusalSignal("document:invalid-props");
    if (!authored.hasExactlyKeys(item, ["asset", "alt"], ["decorative", "caption", "markdown"])) {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    const rawDecorative = item["decorative"];
    if (rawDecorative !== undefined && typeof rawDecorative !== "boolean") {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    const decorative = rawDecorative === true;
    const asset = authored.readOwnedAsset(item["asset"], "image");
    const alt = authored.readText(item["alt"], limits.mediaAltCodePoints, false, decorative);
    if (decorative && alt.length !== 0) throw new UnoModuleRefusalSignal("document:invalid-props");
    const markdown = authored.readMarkdownFlag(item["markdown"]);
    let caption: string | undefined;
    if (markdown === true) {
      // A declared-Markdown caption with no caption at all is a crossed shape, exactly as `media.image` treats it.
      if (item["caption"] === undefined) throw new UnoModuleRefusalSignal("document:invalid-props");
      caption = authored.readFamilyMarkdown(item["caption"], limits.mediaCaptionMarkdownCodePoints);
    } else {
      caption = authored.optionalMarkdownCapableText(item["caption"], limits.mediaCaptionCodePoints, true);
    }
    items.push({
      asset,
      alt,
      ...(rawDecorative === undefined ? {} : { decorative: rawDecorative }),
      ...(caption === undefined ? {} : { caption }),
      ...(markdown === undefined ? {} : { markdown }),
    });
  }
  return items;
}

/** `media.gallery` props: the ordinary native grid, or the closed opt-in list representation. */
export type UnoMediaGalleryProps = UnoMediaGalleryGridProps | UnoMediaGalleryListProps;

/** The capability's contract: two closed gallery representations, and no children. */
export const MEDIA_GALLERY_CAPABILITY = Object.freeze({
  id: "media.gallery" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "none" as const }),
  readProps: (input: unknown, context: UnoModuleReadContext): UnoModulePropsReading<UnoMediaGalleryProps> => {
    try {
      const { authored } = context;
      const limits = authored.limits;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      // The opt-in list representation is a separate, explicit shape. Its absence keeps the ordinary native gallery.
      if (props["list"] === undefined) {
        if (!authored.hasExactlyKeys(props, ["columns", "items"], [])) {
          throw new UnoModuleRefusalSignal("document:invalid-props");
        }
        const columns = props["columns"];
        if (columns !== 2 && columns !== 3 && columns !== 4) {
          throw new UnoModuleRefusalSignal("document:invalid-props");
        }
        const items = authored.readMediaItems(props["items"], 2, limits.galleryItems);
        return { ok: true, props: Object.freeze({ columns, items: Object.freeze([...items]) }) };
      }
      if (props["list"] !== true) throw new UnoModuleRefusalSignal("document:invalid-props");
      return { ok: true, props: Object.freeze(readList(props, context)) };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoMediaGalleryProps>);

function readList(
  props: Readonly<Record<string, unknown>>,
  context: UnoModuleReadContext,
): UnoMediaGalleryListProps {
  const { authored } = context;
  const limits = authored.limits;
  if (
    !authored.hasExactlyKeys(
      props,
      ["list", "items"],
      ["columns", "heading", "level", "lede", "ledeMarkdown", "surface"],
    )
  ) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  const columns = authored.readGalleryColumns(props["columns"]);
  // An authored heading carries its closed level and obeys the Page outline, exactly as `content.heading` does.
  const { heading, level } = authored.readHeading(props);
  const ledeMarkdown = authored.readMarkdownFlag(props["ledeMarkdown"]);
  if (ledeMarkdown === true && props["lede"] === undefined) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  const lede =
    ledeMarkdown === true
      ? authored.readFamilyMarkdown(props["lede"], limits.textCodePoints)
      : authored.optionalMarkdownCapableText(props["lede"], limits.textCodePoints, false);
  const surface = authored.readSurface(props["surface"]);
  const items = readListItems(props["items"], context);
  return {
    list: true,
    items,
    ...(columns === undefined ? {} : { columns }),
    ...(heading === undefined ? {} : { heading }),
    ...(level === undefined ? {} : { level }),
    ...(lede === undefined ? {} : { lede }),
    ...(ledeMarkdown === undefined ? {} : { ledeMarkdown }),
    ...(surface === undefined ? {} : { surface }),
  };
}

