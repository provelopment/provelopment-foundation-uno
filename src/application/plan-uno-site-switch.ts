/**
 * Foundation Uno — the Site-switch planner (`R1`, presentation completion).
 *
 * WHAT THIS IS. One pure use case that turns the Sites this Installation could truthfully offer a visitor into exactly what the shell may
 * render: an ordered list of `{facetId, siteId, label, href, current}` options, or nothing at all.
 *
 * THE BOUNDARY IS THE INSTALLATION. Every candidate arrives already proven: its Site is declared in this Installation's address authority,
 * it has a public destination this build actually publishes, and its `href` is that Site's own canonical URL. This planner therefore *selects
 * and orders* — it never resolves, never guesses a route and never invents a label. A Site the authority does not bind, a Site whose Home is
 * draft or unlisted, and a Site that failed to plan are all simply absent, which is a presentation outcome and never a refusal of the Page
 * being served.
 *
 * WHY "CURRENT" MATTERS. A Site selector that does not say which Site the visitor is reading is a list of destinations, not a control. So the
 * current Site must be one of the options for a control to exist at all: if this Site's own destination could not be proven, offering its
 * siblings would move the visitor somewhere this document cannot tell them they already are.
 *
 * WHAT IT IS NOT. No file, environment, clock, network, adapter, React or Next.js import. It cannot publish, unpublish, list, redirect or
 * translate, and it carries no request authority: the caller supplies the already-resolved candidates.
 */
import type { UnoPresentationSiteKey } from "../core/efs/uno-presentation";

/** Declared bounds: a wider label or href is dropped rather than truncated, and the offered list is finite. */
export const UNO_SITE_SWITCH_LIMITS = Object.freeze({
  options: 64,
  labelLength: 96,
  hrefLength: 512,
});

/** Why a Site has no switcher. Each literal is an ordinary outcome, not a refusal of the Page. */
export type UnoSiteSwitchAbsence =
  /** One Site, or none proven: there is nothing to switch between, so no control is rendered. */
  | "site-switch:single-site"
  /** The Site being read has no proven destination, so the control could not mark the truth. */
  | "site-switch:current-unproven"
  /** Every candidate was malformed once more than one existed; nothing may be offered. */
  | "site-switch:no-eligible-site";

/** One Site this build could offer, as the composition root already proved it. */
export interface UnoSiteSwitchCandidate {
  readonly site: UnoPresentationSiteKey;
  /** The authored, displayed label — a Site's own title or brand name, never derived from its id. */
  readonly label: string;
  /** That Site's own canonical public URL, already proven to be served. */
  readonly href: string;
}

/** One rendered option. */
export interface UnoSiteSwitchOption extends UnoSiteSwitchCandidate {
  /** True for the Site this document belongs to. */
  readonly current: boolean;
}

/** The planned control. */
export interface UnoSiteSwitchPlan {
  readonly options: readonly UnoSiteSwitchOption[];
}

/** The tagged outcome. */
export type UnoSiteSwitchOutcome =
  | { readonly status: "planned"; readonly plan: UnoSiteSwitchPlan }
  | { readonly status: "absent"; readonly reason: UnoSiteSwitchAbsence };

/** One absolute HTTP(S) address, spelled by a validated authority, inside the declared bound. */
function isServableHref(value: string): boolean {
  if (value.length === 0 || value.length > UNO_SITE_SWITCH_LIMITS.hrefLength) return false;
  return /^https?:\/\/[^/?#\s]+(?:[/?#][^\s]*)?$/u.test(value);
}

/** One displayable label: a non-empty, trimmed, control-character-free string inside the declared bound. */
function isDisplayLabel(value: string): boolean {
  return value.length > 0
    && value.length <= UNO_SITE_SWITCH_LIMITS.labelLength
    && value.trim() === value
    && !/[\u0000-\u001f\u007f]/u.test(value);
}

/** Whether two keys name the same Site. */
function sameSite(left: UnoPresentationSiteKey, right: UnoPresentationSiteKey): boolean {
  return left.facetId === right.facetId && left.siteId === right.siteId;
}

/**
 * Plan the Site switcher for one served Page.
 *
 * Ordering is the caller's — the declaration's own authored order — and nothing is appended or sorted, so the list a visitor sees cannot
 * change because a Page was added. A duplicate Site keeps its first proven destination, and a candidate that is not a servable absolute
 * address with a truthful label is dropped rather than shown.
 */
export function planUnoSiteSwitch(input: {
  readonly current: UnoPresentationSiteKey;
  readonly candidates: readonly UnoSiteSwitchCandidate[];
}): UnoSiteSwitchOutcome {
  const options: UnoSiteSwitchOption[] = [];
  const seen = new Set<string>();
  for (const candidate of input.candidates) {
    if (options.length >= UNO_SITE_SWITCH_LIMITS.options) break;
    if (!isDisplayLabel(candidate.label)) continue;
    if (!isServableHref(candidate.href)) continue;
    if (typeof candidate.site?.facetId !== "string" || typeof candidate.site.siteId !== "string") continue;
    const key = `${candidate.site.facetId}/${candidate.site.siteId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    options.push(
      Object.freeze({
        site: Object.freeze({ facetId: candidate.site.facetId, siteId: candidate.site.siteId }),
        label: candidate.label,
        href: candidate.href,
        current: sameSite(candidate.site, input.current),
      }),
    );
  }

  if (options.length < 2) {
    return { status: "absent", reason: options.length === 1 ? "site-switch:single-site" : "site-switch:no-eligible-site" };
  }
  if (!options.some((option) => option.current)) {
    return { status: "absent", reason: "site-switch:current-unproven" };
  }
  return { status: "planned", plan: Object.freeze({ options: Object.freeze(options) }) };
}
