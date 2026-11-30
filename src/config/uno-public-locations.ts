/**
 * Foundation Uno — the authorized public locations of one Site, for the shell (`F5`).
 *
 * WHAT THIS IS. The one reader the presentation shell uses to show **where a business is**. It reads the places an owner already declared through the
 * established contract (`src/core/geo/uno-place.ts`), keeps only those exposed `public` **and** granted to `publicLocation`, resolves each for the served
 * locale, formats the representation a visitor would read, and — only where the owner also granted `directions` — asks the configured directions provider
 * for one destination.
 *
 * WHAT IT IS NOT. It is not a second address authority. There is no address in `deployment/site.config.json`, no address in the business declaration, and
 * nothing here accepts one: the place declaration is the only place an address may be authored, and its exposure and surface grants are the only thing
 * that decides whether it appears. It invents no line: a missing `region`, `postalCode` or `country` is a missing line, not an empty one.
 *
 * PRIVATE STAYS PRIVATE. A place declared `internal`, or public but not granted `publicLocation`, contributes **nothing at all** — not a blank block, not
 * a name without an address. That is why the panel disappears rather than degrading.
 *
 * DIRECTIONS ARE A PROVIDER'S ANSWER. This module never assembles a URL: `resolveUnoDirectionsAction` asks the same provider the contact module asks, with
 * the same grant check, so a link here cannot exist where a link there would not. A disabled provider answers `none`, and the location renders without one.
 */
import type { UnoPublishedPageAccepted } from "../application/plan-uno-published-page";
import { resolveUnoDirectionsAction } from "../application/resolve-uno-actions";
import { readUnoActionFacts } from "./uno-action-capabilities";
import { resolveUnoPlaceForLocale } from "../core/geo/uno-place-resolution";
import type { UnoPostalAddress } from "../core/geo/uno-place";

/** One public location, as the shell renders it. */
export interface UnoServingLocation {
  /** The authored place id. Used as a render key, never as a destination. */
  readonly id: string;
  /** The address lines a visitor reads, in order, with no line invented for a field the owner did not state. */
  readonly lines: readonly string[];
  /** The provider's destination for this place, or `null` when the owner granted no `directions` or no provider is configured. */
  readonly directions: string | null;
}

/** One postal address as the lines a visitor reads. */
function addressLines(address: UnoPostalAddress): readonly string[] {
  const lines = [address.street];
  const locality = [address.postalCode, address.city].filter((part): part is string => part !== undefined).join(" ");
  if (locality.length > 0) lines.push(locality);
  const region = [address.region, address.country].filter((part): part is string => part !== undefined).join(", ");
  if (region.length > 0) lines.push(region);
  return Object.freeze(lines);
}

/**
 * Every public location of the Site that published this Page, in the order the owner declared them.
 *
 * The Page is the authority for *which Site and locale* is being served, so the same Page that is published in two locales shows the address each locale
 * authored an override for, and a Page that a different Site published never borrows this Site's places.
 */
export function readUnoServingPublicLocations(page: UnoPublishedPageAccepted): readonly UnoServingLocation[] {
  try {
    const facts = readUnoActionFacts({ facetId: page.identity.facetId, siteId: page.identity.siteId });
    const places = facts.site?.places ?? [];
    const locations: UnoServingLocation[] = [];
    for (const place of places) {
      // Two independent decisions, both explicit: the owner exposed the place, and the owner granted it to this surface.
      if (place.exposure !== "public") continue;
      if (!place.expose.includes("publicLocation")) continue;
      const resolved = resolveUnoPlaceForLocale(place, page.identity.localeTag);
      if (resolved === null) continue;
      // The mode the owner declared decides which form a visitor reads — the same rule the machine-readable graph follows. Falling back to the local
      // form is not a substitution when the mode never promised two.
      const address = resolved.mode === "local-international" ? (resolved.addressInternational ?? resolved.address) : resolved.address;

      // A directions link exists only where the grant exists and the provider answers; the place id is the selection, never a guess.
      let directions: string | null = null;
      if (place.expose.includes("directions")) {
        const action = resolveUnoDirectionsAction({
          site: facts.site,
          selection: place.id,
          locale: page.identity.localeTag,
          provider: facts.directions,
        });
        if (action.kind === "link") directions = action.href;
      }

      locations.push(Object.freeze({ id: place.id, lines: addressLines(address), directions }));
    }
    return Object.freeze(locations);
  } catch {
    // A projection that cannot read its places publishes nothing, rather than a partial address.
    return Object.freeze([]);
  }
}
