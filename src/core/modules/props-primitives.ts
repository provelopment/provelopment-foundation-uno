/**
 * Foundation Uno — the shared, inward-owned property primitives.
 *
 * WHY THIS FILE EXISTS. A capability implementation must own its own property validation, but the reader that
 * dispatches to it (`src/core/page-document.ts`) also needs the same value domains. Importing those domains from the
 * reader into a module, and the module back into the reader, is a cycle. So the domains move here: a leaf with no
 * imports at all, which both the reader and every module may depend on. Nothing in this file knows about Pages,
 * modules, React, the filesystem or the network.
 *
 * REFUSAL IS DATA. Each reader answers one of three things: the value, `undefined` when the property is absent, or
 * `null` when the value is present and outside its closed domain. `null` is the refusal, and the caller decides what a
 * refusal means — the reader throws its own `document:invalid-props`, a module returns `null` from `readProps`. No
 * exception type crosses this boundary, which is why nothing here needs the reader's error classes.
 */

/** Where a section sits within its parent's flow. */
export type UnoSectionPosition = "start" | "end";

/** The closed surface treatments a section may ask for. */
export type UnoSectionSurface = "plain" | "muted" | "bordered";

/** A primitive's answer: the value, `undefined` when absent, `null` when present and refused. */
export type UnoPrimitiveRead<T> = T | undefined | null;

/** `start` or `end`, or absent. Anything else is refused. */
export function readOptionalSectionPosition(value: unknown): UnoPrimitiveRead<UnoSectionPosition> {
  if (value === undefined) return undefined;
  if (value === "start" || value === "end") return value;
  return null;
}

/** `plain`, `muted` or `bordered`, or absent. Anything else is refused. */
export function readOptionalSectionSurface(value: unknown): UnoPrimitiveRead<UnoSectionSurface> {
  if (value === undefined) return undefined;
  if (value === "plain" || value === "muted" || value === "bordered") return value;
  return null;
}

/** The closed vertical-rhythm domain a stack may ask for. */
export type UnoStackGap = "tight" | "normal" | "wide";

/** `tight`, `normal` or `wide`, or absent. Anything else is refused. */
export function readOptionalStackGap(value: unknown): UnoPrimitiveRead<UnoStackGap> {
  if (value === undefined) return undefined;
  if (value === "tight" || value === "normal" || value === "wide") return value;
  return null;
}

/** The closed item semantics every layout may ask for; `list` is grid-only and is read separately. */
export type UnoGridItemSemantics = "plain" | "article";

/** The grid-only third item semantic: one native list with one `<li>` per authored child, in source order. */
export type UnoGridListSemantics = "list";

/** The closed two-column ratio of a grid; accepted only when `columns` is exactly 2. */
export type UnoGridRatio = "equal" | "start-wide" | "end-wide";

/** The closed presentation variants of one static outbound action. */
export const UNO_HERO_ACTION_VARIANTS = ["primary", "secondary", "link"] as const;

/** One of the three closed action variants. */
export type UnoHeroActionVariant = (typeof UNO_HERO_ACTION_VARIANTS)[number];

/** `plain`/`article`, or absent. `list` is not accepted here because only a grid may ask for it. */
export function readOptionalGridSemantics(value: unknown): UnoPrimitiveRead<UnoGridItemSemantics> {
  if (value === undefined) return undefined;
  if (value === "plain" || value === "article") return value;
  return null;
}

/** `plain`/`article`/`list`, or absent. Anything else is refused. */
export function readOptionalGridItemSemantics(
  value: unknown,
): UnoPrimitiveRead<UnoGridItemSemantics | UnoGridListSemantics> {
  if (value === undefined) return undefined;
  if (value === "plain" || value === "article" || value === "list") return value;
  return null;
}

/** A two-column ratio, or absent; any declared ratio on one, three or four columns is refused rather than ignored. */
export function readOptionalGridRatio(
  columns: 1 | 2 | 3 | 4,
  value: unknown,
): UnoPrimitiveRead<UnoGridRatio> {
  if (value === undefined) return undefined;
  if (columns !== 2) return null;
  if (value === "equal" || value === "start-wide" || value === "end-wide") return value;
  return null;
}

/** The closed column intents a whole-section list (cards, features) may ask for, or absent. */
export function readOptionalGalleryColumns(value: unknown): UnoPrimitiveRead<2 | 3 | 4> {
  if (value === undefined) return undefined;
  if (value === 2 || value === 3 || value === 4) return value;
  return null;
}

/** One of the three closed action variants, or absent. */
export function readOptionalHeroActionVariant(value: unknown): UnoPrimitiveRead<UnoHeroActionVariant> {
  if (value === undefined) return undefined;
  if (typeof value !== "string") return null;
  return (UNO_HERO_ACTION_VARIANTS as readonly string[]).includes(value) ? (value as UnoHeroActionVariant) : null;
}

/** `markdown` is the literal `true` or absent; a declared `false` is a crossed shape and is refused. */
export function readOptionalMarkdownFlag(value: unknown): UnoPrimitiveRead<true> {
  if (value === undefined) return undefined;
  return value === true ? true : null;
}

/** The two closed section alignments. */
export type UnoSectionAlign = "start" | "center";

/** `start` or `center`, or absent. Anything else is refused. */
export function readOptionalSectionAlign(value: unknown): UnoPrimitiveRead<UnoSectionAlign> {
  if (value === undefined) return undefined;
  if (value === "start" || value === "center") return value;
  return null;
}

/** The one authored section identifier shape: a lowercase, hyphenated, bounded slug. */
export const UNO_SECTION_ID_PATTERN = /^[a-z][a-z0-9-]{0,47}$/u;

/** True when the value is a section identifier this contract can address. */
export function isSectionId(value: unknown): value is string {
  return typeof value === "string" && UNO_SECTION_ID_PATTERN.test(value);
}

/**
 * The one authored application-link identity: a bounded lowercase slug.
 *
 * It names a declaration inside the document; it is never a URL, a host, a scheme, a key or a resolver.
 */
export const UNO_APPLICATION_LINK_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

/** True when the value is an application-link identity this contract can resolve declaratively. */
export function isApplicationLinkId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 64 &&
    UNO_APPLICATION_LINK_ID_PATTERN.test(value)
  );
}

/**
 * The closed key-set rule every capability's props obey: no undeclared key, and every required key present.
 * A key present with an `undefined` value still counts as present, because authored JSON cannot express `undefined`
 * and a programme that does is asserting the key rather than omitting it.
 */
export function hasExactlyKeys(
  record: Readonly<Record<string, unknown>>,
  required: readonly string[],
  optional: readonly string[],
): boolean {
  for (const key of Object.keys(record)) {
    if (!required.includes(key) && !optional.includes(key)) return false;
  }
  for (const key of required) {
    if (!Object.prototype.hasOwnProperty.call(record, key)) return false;
  }
  return true;
}
