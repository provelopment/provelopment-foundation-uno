/**
 * Foundation Uno — the address a preference form submits to (`F5`, corrected by `RR5-04`).
 *
 * WHY THIS IS A MODULE. The theme and width routes re-resolve the publication decision for a **return path** before they record a choice, so
 * the form's action must carry the Page's own served pathname. The renderer used the Page's *route* path instead, which is empty for a Site's
 * Home: the action became `/uno-theme/<value>`, the route resolved `/` — the demonstration, not this Site's Home — and refused it with the
 * approved 404. The control was rendered and inoperable, and no gate noticed because the gate posted to the correct address by hand.
 *
 * WHAT IT DOES NOT DO. It does not validate the value or the path. The route owns that decision, and a value this build does not recognise must
 * be refused *there*, by the same code that refuses every other unprovable address.
 */
export function unoPreferenceHref(
  prefix: "uno-theme" | "uno-layout" | "uno-rail" | "uno-nav",
  value: string,
  servedPathname: string,
): string {
  const path = servedPathname.startsWith("/") ? servedPathname : `/${servedPathname}`;
  return `/${prefix}/${value}${path}`;
}
