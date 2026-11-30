/**
 * Foundation Uno — the directions port (`F1`).
 *
 * WHAT THIS IS. One provider-neutral question: *given a place this Site has already authorised and resolved, what destination takes a
 * visitor there?* The answer is a link or nothing, and nothing is a normal answer.
 *
 * WHY A PORT. A directions destination is a provider's decision — Google's path shape today, another provider's tomorrow — and the
 * capability must be replaceable without any other layer learning whose URL shape it is. The application and the renderer see this
 * result shape only: never a provider name in a branch, never a URL they assembled.
 *
 * WHY IT TAKES A RESOLVED PLACE. The port never resolves a locale, never reads a declaration and never decides exposure: by the time
 * a provider is asked, the caller holds the representation the visitor would read and has established that the owner exposed it. A
 * provider that took a raw declaration would become a second publication path.
 *
 * WHAT A PROVIDER MAY NOT DO. Perform I/O, read the environment, require a credential, add tracking parameters, or invent a
 * destination when it has neither a coordinate nor an address. A provider that needs a key would introduce its own configuration
 * behind its own adapter; this contract stays keyless by design, because a link outlives any credential.
 */
import type { UnoResolvedPlace } from "../geo/uno-place-resolution";

/** Why no directions action exists. Every literal names a decision, not a failure of the visitor. */
export type UnoDirectionsAbsence =
  | "directions:provider-disabled"
  | "directions:not-permitted"
  | "directions:no-destination"
  | "directions:destination-refused";

/** What the provider produced: one admissible destination, or a named absence. */
export type UnoDirectionsAction =
  | {
      readonly kind: "link";
      readonly href: string;
      /** The adapter that answered. Reported, never rendered. */
      readonly provider: string;
      /** Which fact the destination was built from, so an operator can tell a coordinate link from a search link. */
      readonly basis: "coordinates" | "address";
      /** True when the query used the Latin/international representation of the address. */
      readonly international: boolean;
    }
  | { readonly kind: "none"; readonly reason: UnoDirectionsAbsence };

/** One selectable directions provider. */
export interface UnoDirectionsProvider {
  readonly name: string;
  /** Answer for one authorised place, honouring the surface grant the caller already checked. */
  directionFor(place: UnoResolvedPlace): UnoDirectionsAction;
}
