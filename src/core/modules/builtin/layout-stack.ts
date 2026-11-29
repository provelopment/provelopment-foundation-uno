/**
 * Foundation Uno — the `layout.stack` capability implementation.
 *
 * WHAT THIS IS. The stack capability's own property validation, living with the capability rather than inside the
 * generic Page reader. The reader keeps the cross-cutting invariants it must always own — identity, depth, child
 * budget, section uniqueness — and asks this module one question: "are these props a valid stack?"
 *
 * WHY IT IMPORTS ONLY THE LEAF. `props-primitives` has no imports, so this module can own its domains without
 * importing the reader that calls it. That is the whole point of the extraction: the dependency runs
 * reader → capability → primitives, never back.
 *
 * REFUSAL IS `null`. The reader turns a `null` into `document:invalid-props`, so this module never constructs a
 * reader error and never decides what an invalid document means for the caller.
 */

import { UNO_MODULE_CONTRACT_VERSION, type UnoModuleContract, type UnoModulePropsReading } from "../module-contract";
import {
  hasExactlyKeys,
  readOptionalSectionPosition,
  readOptionalSectionSurface,
  readOptionalStackGap,
  type UnoSectionPosition,
  type UnoSectionSurface,
  type UnoStackGap,
} from "../props-primitives";

/** The accepted stack props, in the shape the reader's `UnoLayoutStackProps` already declares. */
export interface UnoLayoutStackPropsShape {
  readonly gap?: UnoStackGap;
  readonly surface?: UnoSectionSurface;
  readonly position?: UnoSectionPosition;
}

/**
 * Reads a stack's props from the raw authored record.
 *
 * The key set is closed: `gap`, `surface` and `position` are the only accepted keys and all three are optional, so an
 * empty props object is a valid stack. A present-but-unknown value is refused — including `null`, which authored JSON
 * can express and which must not be silently treated as absent.
 */
export function readLayoutStackProps(
  input: unknown,
): UnoLayoutStackPropsShape | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return null;
  const prototype = Object.getPrototypeOf(input);
  if (prototype !== null && prototype !== Object.prototype) return null;
  const raw: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const descriptor = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== "string" || !descriptor || !("value" in descriptor)) return null;
    raw[key] = descriptor.value;
  }
  if (!hasExactlyKeys(raw, [], ["gap", "surface", "position"])) return null;

  const gap = readOptionalStackGap(raw["gap"]);
  if (gap === null) return null;
  const surface = readOptionalSectionSurface(raw["surface"]);
  if (surface === null) return null;
  const position = readOptionalSectionPosition(raw["position"]);
  if (position === null) return null;

  const props: { gap?: UnoStackGap; surface?: UnoSectionSurface; position?: UnoSectionPosition } = {};
  if (gap !== undefined) props.gap = gap;
  if (surface !== undefined) props.surface = surface;
  if (position !== undefined) props.position = position;
  // Frozen before it leaves: an accepted document must not be revisable by a later holder.
  return Object.freeze(props);
}

/**
 * The capability's registration descriptor. `children` is declared rather than read here, because the walker owns the
 * child budget, depth and uniqueness rules; the module only says whether children are required, optional or forbidden.
 */
export const LAYOUT_STACK_CAPABILITY = Object.freeze({
  id: "layout.stack" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "required" as const }),
  readProps: (input: unknown): UnoModulePropsReading<UnoLayoutStackPropsShape> => {
    const props = readLayoutStackProps(input);
    return props === null ? { ok: false, reason: "document:invalid-props" } : { ok: true, props };
  },
} satisfies UnoModuleContract<UnoLayoutStackPropsShape>);
