/**
 * Foundation Uno — when a preference may be recorded (`F5`).
 *
 * WHAT THIS IS. One pure predicate over the request headers a browser already sends, answering a single question: *is this a navigation the visitor
 * deliberately made, on this origin, right now?* Both preference addresses consult it, and a request that is not deliberate is still answered — with the
 * destination it names, without the record.
 *
 * WHY IT EXISTS. A first-party cookie that a link can set is also a cookie a **prefetcher**, a **prerenderer**, a **crawler** or a **foreign site** can set
 * by following that link. None of those is a visitor choosing a language, and a preference recorded on their behalf would be the product deciding a
 * visitor's language from a machine's behaviour. The signal is not an identifier and is not stored: `Sec-Purpose`/`Purpose` name a speculative fetch,
 * `Sec-Fetch-Dest` and `Sec-Fetch-Mode` say what the request is for, `Sec-Fetch-Site` says which origin it came from, and `Sec-Fetch-User` says whether a
 * person was involved.
 *
 * ABSENT MEANS UNKNOWN, NOT REFUSED. A browser that sends none of these headers (older Safari, a command-line client, a test harness) is not accused of
 * prefetching: the predicate answers `true` and records the choice. Only a header that is **present and says "not a deliberate same-origin navigation"**
 * withholds the record, so the rule can never turn a working browser into a broken preference control.
 */

/** Why a preference was or was not recorded. */
export type UnoPreferenceIntent = "deliberate" | "prefetch" | "not-navigation" | "cross-site" | "no-user-activation";

/** One header bag as the route reads it: never the whole request. */
export interface UnoPreferenceHeaders {
  readonly get: (name: string) => string | null;
}

/** Resolve whether one request may record a preference, and name the reason when it may not. */
export function readUnoPreferenceIntent(headers: UnoPreferenceHeaders): UnoPreferenceIntent {
  // A speculative fetch names its purpose. `prefetch` and `prerender` are the two a browser uses to warm a link the visitor merely hovered or glanced at.
  const purpose = `${headers.get("sec-purpose") ?? ""} ${headers.get("purpose") ?? ""}`.toLowerCase();
  if (purpose.includes("prefetch") || purpose.includes("prerender")) return "prefetch";

  // What the request is for: a preference belongs to a document navigation and to nothing else — not to an image, a font, a script or an RSC payload.
  const destination = headers.get("sec-fetch-dest");
  if (destination !== null && destination !== "document") return "not-navigation";
  const mode = headers.get("sec-fetch-mode");
  if (mode !== null && mode !== "navigate") return "not-navigation";

  // Which origin it came from: a link on another site may show our Page, but it may not pin this visitor's language on our origin.
  const site = headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin") return "cross-site";

  // Whether a person was involved. `?1` is the user-activation flag; a `?0` navigation is a redirect or a script, not a click.
  const user = headers.get("sec-fetch-user");
  if (user !== null && user !== "?1") return "no-user-activation";

  return "deliberate";
}
