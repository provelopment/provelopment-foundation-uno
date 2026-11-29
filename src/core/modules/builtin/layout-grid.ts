/**
 * Foundation Uno — the `layout.grid` capability implementation (registry inversion step 2).
 *
 * WHAT THIS IS. The grid's own property validation, living with the capability rather than inside the generic Page
 * reader. The reader keeps the cross-cutting invariants it must always own — identity, depth, child budget, section
 * uniqueness, the heading outline — and asks this module one question: "are these props a valid grid?".
 *
 * THREE SHAPES, ONE CAPABILITY. An ordinary grid has required columns, optional item semantics and a two-column ratio,
 * and typed children. A cards grid and a features grid are closed opt-in representations that own their content in
 * `props.cards` / `props.features` and therefore declare no children at all. The subtree rule is therefore a *plan*
 * resolved from the authored props, not a constant: this module says which key set the node must satisfy, and the walker
 * enforces it.
 *
 * WHERE THE RULES LIVE. Every authored-content rule — bounded text, Markdown, owned assets, static actions, the outline —
 * is the document's, and arrives through the read context. This module composes them; it does not restate them, so a card
 * title is bounded exactly once and a Markdown body is accepted exactly once.
 *
 * REFUSAL IS ONE CLOSED REASON. The document's readers refuse by throwing the shared signal; this module lets it escape,
 * and the walker turns it into the document refusal it already means.
 */

import type { UnoOwnedAssetRef, UnoOwnedMediaPurpose } from "../../assets/uno-owned-media";
import type {
  UnoModuleChildPolicy,
  UnoModuleContract,
  UnoModuleOutboundAction,
  UnoModulePropsReading,
  UnoModuleReadContext,
  UnoModuleRefusal,
} from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";
import type { UnoGridRatio, UnoSectionSurface } from "../props-primitives";

/** The four accepted column counts of an ordinary grid. */
export type UnoLayoutGridColumns = 1 | 2 | 3 | 4;

/** The three item semantics an ordinary grid may ask for; `list` is its own native list. */
export type UnoLayoutGridItemSemantics = "plain" | "article" | "list";

/** `layout.grid` props: required columns, an optional item semantic (including `list`) and a two-column ratio. */
export interface UnoLayoutGridPropsShape {
  readonly columns: UnoLayoutGridColumns;
  readonly itemSemantics?: UnoLayoutGridItemSemantics;
  readonly ratio?: UnoGridRatio;
}

/**
 * One card of the native, closed opt-in text-only cards grid.
 *
 * A card is the donor's own text unit: a required plain title, an optional plain meta line, an optional Markdown-capable
 * body, an optional **owned** image with its authored alternative and one optional static outbound action. Nothing is
 * manufactured: an absent field stays absent, including `decorative`, which is present only when the author declared it.
 */
export interface UnoLayoutCardShape {
  readonly title: string;
  readonly meta?: string;
  readonly body?: string;
  readonly bodyMarkdown?: true;
  readonly asset?: UnoOwnedAssetRef;
  readonly alt?: string;
  readonly decorative?: true;
  readonly action?: UnoModuleOutboundAction;
}

/** One icon-led unit of the native, closed opt-in features list: a title, an optional body and an optional owned icon. */
export interface UnoLayoutFeatureShape {
  readonly title: string;
  readonly body?: string;
  readonly bodyMarkdown?: true;
  readonly icon?: UnoOwnedAssetRef;
}

/** The two whole-section lists share one closed optional presentation envelope. */
export interface UnoLayoutGridListPresentation {
  readonly columns?: 2 | 3 | 4;
  readonly heading?: string;
  readonly level?: 2 | 3 | 4 | 5 | 6;
  readonly lede?: string;
  readonly ledeMarkdown?: true;
  readonly surface?: UnoSectionSurface;
}

/** `layout.grid` in its native text-only cards representation. */
export interface UnoLayoutGridCardsPropsShape extends UnoLayoutGridListPresentation {
  readonly cards: readonly UnoLayoutCardShape[];
}

/** `layout.grid` in its native features representation. */
export interface UnoLayoutGridFeaturesPropsShape extends UnoLayoutGridListPresentation {
  readonly features: readonly UnoLayoutFeatureShape[];
}

/** The validated props of any one of the grid's three shapes. */
export type UnoLayoutGridAlternativeShape =
  | UnoLayoutGridPropsShape
  | UnoLayoutGridCardsPropsShape
  | UnoLayoutGridFeaturesPropsShape;

/** Abort this read with one closed reason. The walker turns it into the document refusal it already means. */
function refuse(reason: UnoModuleRefusal = "document:invalid-props"): never {
  throw new UnoModuleRefusalSignal(reason);
}

/** The two representations that own their content and therefore declare no children. */
const OWNED_CONTENT_KEYS: readonly string[] = Object.freeze(["cards", "features"]);

/** The closed optional envelope of a whole-section list. */
const LIST_OPTIONAL_KEYS: readonly string[] = Object.freeze([
  "columns",
  "heading",
  "level",
  "lede",
  "ledeMarkdown",
  "surface",
]);

/** The card's closed key set. */
const CARD_REQUIRED_KEYS: readonly string[] = Object.freeze(["title"]);
const CARD_OPTIONAL_KEYS: readonly string[] = Object.freeze([
  "meta",
  "body",
  "bodyMarkdown",
  "asset",
  "alt",
  "decorative",
  "action",
]);

/** The feature's closed key set. */
const FEATURE_REQUIRED_KEYS: readonly string[] = Object.freeze(["title"]);
const FEATURE_OPTIONAL_KEYS: readonly string[] = Object.freeze(["body", "bodyMarkdown", "icon"]);

/** True when the authored props record owns its content through `cards` or `features`. Structural only. */
function ownsContent(rawProps: unknown): boolean {
  if (typeof rawProps !== "object" || rawProps === null || Array.isArray(rawProps)) return false;
  return OWNED_CONTENT_KEYS.some((key) => Object.prototype.hasOwnProperty.call(rawProps, key));
}

/**
 * The subtree plan.
 *
 * An owned-content grid is childless and must not declare children; every other grid is the child-bearing native shape
 * with the document's own 1–8 layout bound. An authored `children` beside `cards`/`features` is a crossed shape: the
 * walker refuses it as `document:invalid-section` because the node's required key set excludes it.
 */
function childrenFor(rawProps: unknown): UnoModuleChildPolicy {
  return ownsContent(rawProps) ? { kind: "none" } : { kind: "required" };
}

/** One bounded, ordered card list, read with the document's own text, Markdown, asset and action readers. */
function readCards(value: unknown, context: UnoModuleReadContext): UnoLayoutCardShape[] {
  const { authored } = context;
  const limits = authored.limits;
  if (!Array.isArray(value)) refuse();
  if (value.length < 1 || value.length > limits.cardItems) refuse();
  const cards: UnoLayoutCardShape[] = [];
  for (let index = 0; index < value.length; index += 1) {
    if (!(index in value)) refuse();
    const item = authored.readPlainData(value[index]);
    if (item === null) refuse();
    if (!authored.hasExactlyKeys(item, CARD_REQUIRED_KEYS, CARD_OPTIONAL_KEYS)) refuse();
    const title = authored.readMarkdownCapableText(item["title"], limits.cardTitleCodePoints, false);
    const meta =
      item["meta"] === undefined
        ? undefined
        : authored.readMarkdownCapableText(item["meta"], limits.cardMetaCodePoints, false);
    const bodyMarkdown = authored.readMarkdownFlag(item["bodyMarkdown"]);
    if (bodyMarkdown === true && item["body"] === undefined) refuse();
    const body =
      item["body"] === undefined
        ? undefined
        : bodyMarkdown === true
          ? authored.readFamilyMarkdown(item["body"], limits.cardTextCodePoints)
          : authored.optionalMarkdownCapableText(item["body"], limits.cardTextCodePoints, true);
    const rawDecorative = item["decorative"];
    if (rawDecorative !== undefined && typeof rawDecorative !== "boolean") refuse();
    const decorative = rawDecorative === true;
    const hasAsset = item["asset"] !== undefined;
    if (!hasAsset && (item["alt"] !== undefined || rawDecorative !== undefined)) refuse();
    const asset = hasAsset ? authored.readOwnedAsset(item["asset"], "image" as UnoOwnedMediaPurpose) : undefined;
    let alt: string | undefined;
    if (asset !== undefined) {
      if (item["alt"] === undefined) refuse();
      // The native alternative rule: an explicitly decorative image carries the exactly empty alternative, a described
      // one must still say something, and both are bounded by the same media cap.
      alt = authored.readText(item["alt"], limits.mediaAltCodePoints, false, decorative);
      if (decorative && alt.length !== 0) refuse();
      if (!decorative && alt.trim().length === 0) refuse();
    }
    const action = item["action"] === undefined ? undefined : authored.readOutboundAction(item["action"]);
    cards.push({
      title,
      ...(meta === undefined ? {} : { meta }),
      ...(body === undefined ? {} : { body }),
      ...(bodyMarkdown === undefined ? {} : { bodyMarkdown }),
      ...(asset === undefined || alt === undefined ? {} : { asset, alt }),
      ...(asset === undefined || rawDecorative === undefined ? {} : { decorative: true as const }),
      ...(action === undefined ? {} : { action }),
    });
  }
  return cards;
}

/** One bounded, ordered features list. The icon is decorative by contract, so it carries no alternative at all. */
function readFeatures(value: unknown, context: UnoModuleReadContext): UnoLayoutFeatureShape[] {
  const { authored } = context;
  const limits = authored.limits;
  if (!Array.isArray(value)) refuse();
  if (value.length < 1 || value.length > limits.cardItems) refuse();
  const features: UnoLayoutFeatureShape[] = [];
  for (let index = 0; index < value.length; index += 1) {
    if (!(index in value)) refuse();
    const item = authored.readPlainData(value[index]);
    if (item === null) refuse();
    if (!authored.hasExactlyKeys(item, FEATURE_REQUIRED_KEYS, FEATURE_OPTIONAL_KEYS)) refuse();
    const title = authored.readMarkdownCapableText(item["title"], limits.cardTitleCodePoints, false);
    const bodyMarkdown = authored.readMarkdownFlag(item["bodyMarkdown"]);
    if (bodyMarkdown === true && item["body"] === undefined) refuse();
    const body =
      item["body"] === undefined
        ? undefined
        : bodyMarkdown === true
          ? authored.readFamilyMarkdown(item["body"], limits.cardTextCodePoints)
          : authored.optionalMarkdownCapableText(item["body"], limits.cardTextCodePoints, true);
    const icon = item["icon"] === undefined ? undefined : authored.readOwnedAsset(item["icon"], "image");
    features.push({
      title,
      ...(body === undefined ? {} : { body }),
      ...(bodyMarkdown === undefined ? {} : { bodyMarkdown }),
      ...(icon === undefined ? {} : { icon }),
    });
  }
  return features;
}

/** The shared optional presentation envelope of a whole-section list, in authored order. */
function readListPresentation(
  props: Readonly<Record<string, unknown>>,
  context: UnoModuleReadContext,
): UnoLayoutGridListPresentation {
  const { authored } = context;
  const columns = authored.readGalleryColumns(props["columns"]);
  // The outline claim runs exactly where the legacy reader ran it: before the lede, surface and list are read.
  const { heading, level } = authored.readHeading(props);
  const ledeMarkdown = authored.readMarkdownFlag(props["ledeMarkdown"]);
  if (ledeMarkdown === true && props["lede"] === undefined) refuse();
  const lede =
    ledeMarkdown === true
      ? authored.readFamilyMarkdown(props["lede"], authored.limits.cardTextCodePoints)
      : authored.optionalMarkdownCapableText(props["lede"], authored.limits.cardTextCodePoints, true);
  const surface = authored.readSurface(props["surface"]);
  return {
    ...(columns === undefined ? {} : { columns }),
    ...(heading === undefined ? {} : { heading }),
    ...(level === undefined ? {} : { level }),
    ...(lede === undefined ? {} : { lede }),
    ...(ledeMarkdown === undefined ? {} : { ledeMarkdown }),
    ...(surface === undefined ? {} : { surface }),
  };
}

/** Read one authored grid: its cards representation, its features representation, or the ordinary native grid. */
export function readLayoutGridProps(
  input: unknown,
  context: UnoModuleReadContext,
): UnoLayoutGridAlternativeShape {
  const { authored } = context;
  if (typeof input !== "object" || input === null || Array.isArray(input)) refuse();
  const props = authored.readPlainData(input);
  if (props === null) refuse();

  if (props["features"] !== undefined) {
    if (!authored.hasExactlyKeys(props, ["features"], LIST_OPTIONAL_KEYS)) refuse();
    return {
      features: readFeatures(props["features"], context),
      ...readListPresentation(props, context),
    };
  }
  if (props["cards"] !== undefined) {
    if (!authored.hasExactlyKeys(props, ["cards"], LIST_OPTIONAL_KEYS)) refuse();
    return {
      cards: readCards(props["cards"], context),
      ...readListPresentation(props, context),
    };
  }
  if (!authored.hasExactlyKeys(props, ["columns"], ["itemSemantics", "ratio"])) refuse();
  const columns = props["columns"];
  if (columns !== 1 && columns !== 2 && columns !== 3 && columns !== 4) refuse();
  const itemSemantics = authored.readGridItemSemantics(props["itemSemantics"]);
  const ratio = authored.readGridRatio(columns, props["ratio"]);
  return {
    columns,
    ...(itemSemantics === undefined ? {} : { itemSemantics }),
    ...(ratio === undefined ? {} : { ratio }),
  };
}

/** The capability's registration descriptor: three shapes, one plan, one props reader. */
export const LAYOUT_GRID_CAPABILITY = Object.freeze({
  id: "layout.grid" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: childrenFor,
  exposesEmptyChildren: true,
  readProps: (
    input: unknown,
    context: UnoModuleReadContext,
  ): UnoModulePropsReading<UnoLayoutGridAlternativeShape> => {
    try {
      return { ok: true, props: readLayoutGridProps(input, context) };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoLayoutGridAlternativeShape>);
