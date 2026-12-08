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
/**
 * The same-origin path a preference control returns to, from the Page's own canonical URL, or `null`.
 *
 * WHY THIS EXISTS. A preference POST re-resolves the Page it came from and answers `303` back to it. The Page's
 * `identity.pathname` is spelled **inside** its Site (`/en-001/about`), which on a version-2 authority is the entry Site's
 * address, not the address the visitor was on: a visitor choosing a colour scheme on `/demo-2/en-001/about` was sent to
 * `/en-001/about`, another Site's Page, and the control appeared to lose their Page. The canonical URL carries the Site's own
 * prefix, so its path is the Page's real address.
 *
 * WHAT IT REFUSES. A `Location` is read by a browser as an **address**, so a value like `//other.example/x` (protocol-relative)
 * or a backslash form is another origin in disguise. Only a pathname that begins with exactly one `/` and carries no backslash
 * and no control character is returned; anything else is `null` and the caller refuses.
 */
export function unoPreferenceReturnPath(canonicalUrl: string): string | null {
  try {
    const url = new URL(canonicalUrl);
    const path = url.pathname.length === 0 ? "/" : url.pathname;
    if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return null;
    for (const character of path) {
      const code = character.codePointAt(0) ?? 0;
      if (code <= 0x1f || code === 0x7f) return null;
    }
    return path;
  } catch {
    return null;
  }
}

export function unoPreferenceHref(
  prefix: "uno-theme" | "uno-layout" | "uno-rail" | "uno-nav",
  value: string,
  servedPathname: string,
): string {
  const path = servedPathname.startsWith("/") ? servedPathname : `/${servedPathname}`;
  return `/${prefix}/${value}${path}`;
}
