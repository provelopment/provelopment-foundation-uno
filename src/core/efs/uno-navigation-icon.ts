/**
 * Foundation Uno — the closed, presentation-only vocabulary of destination icons (`UX-02`).
 *
 * WHAT THIS IS. A navigation item may name **one** icon from this list, and nothing else. The name is a token the renderer
 * already knows how to draw; it is never a path, a URL, an inline document or a name guessed from a Page id, a route or a
 * label. A Site that names none still gets a neutral graphical destination — the compact rail never falls back to letters
 * borrowed from a label, because an abbreviation is a name the Site did not author.
 *
 * WHY CLOSED. The rail is the only navigation a reader has below the small band, so what it draws has to be distinguishable
 * and it has to be *ours*: one deliberate geometry per token, the same drawing in both rail states and in the transient
 * panel. An open vocabulary would be an invented markup surface, a remote icon service or a drawing library — none of which
 * this product ships.
 *
 * WHAT IT IS NOT. It changes nothing about which destinations exist: eligibility is decided by the navigation planner from
 * accepted public Pages. An unknown token is a malformed item and refuses the presentation; an absent one is ordinary and
 * renders the neutral fallback.
 */

/** The graphical destinations this product draws. Adding one is a deliberate act here, never an inference from content. */
export const UNO_NAVIGATION_ICONS = Object.freeze([
  "home",
  "about",
  "components",
  "contact",
  "documents",
] as const);

/** One declared destination icon. */
export type UnoNavigationIcon = (typeof UNO_NAVIGATION_ICONS)[number];

/** Whether a value is one of the closed icon tokens. */
export function isUnoNavigationIcon(value: unknown): value is UnoNavigationIcon {
  return typeof value === "string" && (UNO_NAVIGATION_ICONS as readonly string[]).includes(value);
}

/**
 * Foundation Uno — the two states an authored navigation **toggle** artwork pair may name (`WO-STD-008a`).
 *
 * WHAT THIS IS. A Site may point its rail's disclosure control at its own local artwork instead of the drawn chevron: one file for the
 * closed state (the control offers to open the rail) and one for the open state (the control offers to close it). The two states are a
 * closed vocabulary for the same reason the icon tokens are: an operator names a state this product actually renders, never a free-form
 * word that would silently fall back to the drawing.
 *
 * WHAT IT IS NOT. These are not destination icons and never replace the closed `UNO_NAVIGATION_ICONS` vocabulary above. A reference is
 * a confined `public/brand/<file>` declaration validated by the shell contract — never SVG markup, a URL or a remote icon service.
 */
export const UNO_NAVIGATION_TOGGLE_STATES = Object.freeze(["open", "close"] as const);

/** One of the two disclosure states an authored toggle artwork pair may name. */
export type UnoNavigationToggleState = (typeof UNO_NAVIGATION_TOGGLE_STATES)[number];

/** Whether a value is one of the two toggle states. */
export function isUnoNavigationToggleState(value: unknown): value is UnoNavigationToggleState {
  return typeof value === "string" && (UNO_NAVIGATION_TOGGLE_STATES as readonly string[]).includes(value);
}
