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
