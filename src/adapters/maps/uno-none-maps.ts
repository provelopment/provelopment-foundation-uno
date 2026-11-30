/**
 * Foundation Uno — the explicit "no maps" provider (`F1`).
 *
 * WHAT THIS IS. The disabled state, as an adapter rather than as a branch. A Site that declares `maps.provider: "none"`, or that
 * declares no maps block at all, is answered by this provider, so the enabled path and the disabled path run through exactly the same
 * port and the renderer needs no knowledge of which it received.
 *
 * WHY IT IS NOT AN ERROR. Disabling maps is a legitimate, deliberate state — and the state every installation starts in. Returning an
 * absence keeps the Page serving normally with inert text where the action would have been, which is the behaviour an owner expects
 * when they turn a capability off.
 */
import type { UnoDirectionsAction, UnoDirectionsProvider } from "../../core/ports/uno-directions-provider";

/** The provider name the disabled adapter reports. It is never rendered. */
export const UNO_NO_MAPS_PROVIDER = "none" as const;

/** Create the always-absent provider. */
export function createUnoNoMapsDirections(): UnoDirectionsProvider {
  return Object.freeze({
    name: UNO_NO_MAPS_PROVIDER,
    directionFor(): UnoDirectionsAction {
      return { kind: "none", reason: "directions:provider-disabled" };
    },
  });
}
