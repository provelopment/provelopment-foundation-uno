/**
 * Foundation Uno — the Facet → Site → Page → Language choice planner (`WO-STD-008` §7.3–§7.5).
 *
 * WHAT THIS IS. One pure use case that turns the **already-proven** destinations of one request into exactly what the shell may render: four
 * ordered selectors, each either a dropdown over two or more eligible choices, a single stated value, or nothing at all.
 *
 * THE BOUNDARY IS PROOF. Every candidate arrives already proved by the qualified serving pipeline — its Site bound to this authority, its Page
 * published there and its `href` a destination this build actually serves. This planner therefore *selects and orders*: it never resolves, never
 * builds a route and never invents a label. A candidate whose `href` is not one same-origin path is dropped rather than rendered, so an option
 * that exists at all always has somewhere real to go.
 *
 * WHY SINGLETON COLLAPSE. A dropdown with one item is not a choice: it asks a visitor to open a list to learn what is already true. One eligible
 * member is therefore stated as text, marked for assistive technology, and costs no focus stop. Zero eligible members omit the control entirely —
 * never an empty, disabled or visually hidden one.
 *
 * WHY VISIBILITY IS SEPARATE FROM ELIGIBILITY. Hiding a selector is an authoring decision about presentation; it cannot unpublish a Page, reset a
 * selection or suppress a descendant. So each of the four is independently hideable (page override → Site default → visible), an unset or
 * unrecognised value means visible, and hiding one never changes what another offers.
 *
 * WHAT IT IS NOT. No file, environment, clock, network, adapter, React or Next.js import, and no publication or translation: the caller supplies the
 * proved choices, the dictionary supplies the control names, and this module only decides order, selection and form.
 */
import {
  UNO_CONTEXT_ALL_VISIBLE,
  type UnoContextVisibility,
} from "../core/efs/uno-presentation-shell";

/** The four selectors, in the order a visitor meets them (`WO-STD-008` §7.3). */
export const UNO_CONTEXT_SELECTOR_ORDER = Object.freeze(["facet", "site", "page", "language"] as const);
export type UnoContextOrderedSelectorKey = (typeof UNO_CONTEXT_SELECTOR_ORDER)[number];

/** Why no selector row can be planned at all. Each literal is a presentation outcome, never a refusal of the Page. */
export type UnoContextChoicesAbsence = "context:not-configured" | "context:no-eligible-choice";

/** One eligible Site of one Facet, with "switch to this Site from the Page I am reading" already proved. */
export interface UnoContextSiteCandidate {
  readonly facetId: string;
  readonly siteId: string;
  readonly label: string;
  /** The proved destination path: the authored counterpart when the groups match, else this Site's authored Home. */
  readonly href: string;
}

/** One Facet of the visitor-facing selector, in authored order. */
export interface UnoContextFacetCandidate {
  readonly facetId: string;
  readonly label: string;
  /** The authored default Site of this Facet, or `null` when it states none. Never inferred from list position. */
  readonly defaultSiteId: string | null;
  /** This Facet's eligible Sites, in authored order. */
  readonly sites: readonly UnoContextSiteCandidate[];
}

/** One eligible Page of the selected Site, in the Site's own published order. */
export interface UnoContextPageCandidate {
  readonly pageId: string;
  readonly label: string;
  readonly href: string;
  /**
   * `OWNER-LIVE-05` AC5: the declaration-derived group this Page belongs to. `content` (the default, so an existing caller stays valid) is
   * the Site's own navigation and informational Pages; `legal` is the set the Site explicitly declared in its footer's legal link set.
   * It is presentation grouping only — it changes no destination, no eligibility and no order inside either group.
   */
  readonly group?: "content" | "legal";
}

/** One eligible language of the selected Site. */
export interface UnoContextLanguageCandidate {
  readonly localeTag: string;
  readonly label: string;
  readonly href: string;
}

/** Everything the planner is given: proved choices plus the authored visibility, and the request's own position. */
export interface UnoContextChoicesInput {
  readonly facets: readonly UnoContextFacetCandidate[];
  readonly current: {
    readonly facetId: string;
    readonly siteId: string;
    readonly pageId: string;
    readonly localeTag: string;
  };
  readonly pages: readonly UnoContextPageCandidate[];
  readonly languages: readonly UnoContextLanguageCandidate[];
  /** The Site's authored default visibility, and this Page's authored override, both already parsed leniently. */
  readonly visibility: {
    readonly site: UnoContextVisibility | null;
    readonly page: UnoContextVisibility | null;
  };
}

/** One rendered choice: the proved destination, the authored label, whether this is where the visitor already is, and its declared group. */
export interface UnoContextOption {
  /** The proved same-origin destination path, which is also the form's action suffix. Never empty. */
  readonly value: string;
  readonly label: string;
  readonly current: boolean;
  /** `OWNER-LIVE-05` AC5: the group this choice is presented under. Always present, defaulting to `content`. */
  readonly group: "content" | "legal";
}

/** One planned selector. `kind` is the form the shell must render, and `visible` is the authored decision applied. */
export interface UnoContextSelectorPlan {
  readonly key: UnoContextOrderedSelectorKey;
  readonly visible: boolean;
  /** `select` for two or more eligible members, `static` for exactly one. */
  readonly kind: "select" | "static";
  /** The label of the choice the visitor is currently reading, which is what a `static` selector states. */
  readonly currentLabel: string;
  readonly currentValue: string;
  readonly options: readonly UnoContextOption[];
}

/** The planned row, always in `facet → site → page → language` order. */
export type UnoContextChoicesOutcome =
  | {
      readonly status: "planned";
      readonly selectors: readonly [
        UnoContextSelectorPlan,
        UnoContextSelectorPlan,
        UnoContextSelectorPlan,
        UnoContextSelectorPlan,
      ];
    }
  | { readonly status: "absent"; readonly reason: UnoContextChoicesAbsence };

/** One same-origin destination path: exactly one leading `/`, no authority, no scheme, no escape, bounded. */
function isDestinationPath(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (value.length < 2 || value.length > 384) return false;
  if (!value.startsWith("/") || value.startsWith("//")) return false;
  if (value.includes("\\") || value.includes("?") || value.includes("#")) return false;
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    if (code <= 0x20 || code === 0x7f) return false;
  }
  return true;
}

/** One displayable option label: non-empty, trimmed and free of control characters. */
function isOptionLabel(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 96 &&
    value.trim() === value &&
    !/[\u0000-\u001f\u007f]/u.test(value)
  );
}

/**
 * The visibility one Page actually has: the Page's own setting first, then the Site's default, then visible.
 *
 * Both inputs are already-lenient objects, so an unrecognised value arrived as `true`. `null` means "authored none", which is visible.
 */
export function resolveUnoContextVisibility(
  site: UnoContextVisibility | null,
  page: UnoContextVisibility | null,
): UnoContextVisibility {
  const base = site ?? UNO_CONTEXT_ALL_VISIBLE;
  if (page === null) return base;
  return Object.freeze({
    facet: page.facet && base.facet,
    site: page.site && base.site,
    page: page.page && base.page,
    language: page.language && base.language,
  });
}

/**
 * The Page a Site change should land on, from the authored groups alone (`WO-STD-008` §7.4).
 *
 * A group is an authored name two Pages share across Sites. When the Page being read carries one and the target Site publishes a Page carrying
 * the same name, that Page is the counterpart. Otherwise — and deliberately for the legal Pages, which are left ungrouped — the answer is `null`
 * and the caller falls back to the target Site's authored Home. Nothing here looks at a slug, a title or an index.
 */
export function resolveUnoContextGroupTarget(input: {
  readonly currentPageId: string;
  readonly groups: Readonly<Record<string, string>>;
  readonly targetGroups: Readonly<Record<string, string>>;
}): string | null {
  const group = Object.hasOwn(input.groups, input.currentPageId) ? input.groups[input.currentPageId] : undefined;
  if (typeof group !== "string" || group.length === 0) return null;
  const matches = Object.entries(input.targetGroups)
    .filter(([, candidate]) => candidate === group)
    .map(([pageId]) => pageId)
    .sort();
  // Two Pages of one target Site in one group is an authoring ambiguity; neither may win silently, so the Home fallback is used.
  if (matches.length !== 1) return null;
  return matches[0] ?? null;
}

/** One selector's options: anything unproved is dropped, and two choices for one destination are one choice. */
function optionsOf(
  candidates: readonly {
    readonly label: unknown;
    readonly href: unknown;
    readonly current: boolean;
    readonly group?: "content" | "legal";
  }[],
): UnoContextOption[] {
  const options: UnoContextOption[] = [];
  const seen = new Set<string>();
  for (const candidate of candidates) {
    if (!isDestinationPath(candidate.href)) continue;
    if (!isOptionLabel(candidate.label)) continue;
    if (seen.has(candidate.href)) continue;
    seen.add(candidate.href);
    options.push(
      Object.freeze({
        value: candidate.href,
        label: candidate.label,
        current: candidate.current,
        // `OWNER-LIVE-05` AC5: an older caller supplies no group, which is exactly the `content` group.
        group: candidate.group === "legal" ? "legal" : "content",
      }),
    );
  }
  return options;
}

/**
 * One selector, formed from its eligible options and the authored visibility decision.
 *
 * `null` means there is nothing to offer: no eligible member at all. The caller then omits that control rather than rendering an empty, disabled
 * or clipped one, and never invents a target to fill it.
 */
function planSelector(
  key: UnoContextOrderedSelectorKey,
  visible: boolean,
  options: readonly UnoContextOption[],
): UnoContextSelectorPlan | null {
  if (options.length === 0) return null;
  // `OWNER-LIVE-05` AC5: `content` precedes `legal` and each group keeps its own order. The serving layer already supplies this order;
  // the stable partition makes the invariant hold for any caller rather than only for the one that remembered to sort.
  const ordered = [
    ...options.filter((option) => option.group !== "legal"),
    ...options.filter((option) => option.group === "legal"),
  ];
  const current = ordered.find((option) => option.current) ?? ordered[0];
  if (current === undefined) return null;
  return Object.freeze({
    key,
    visible,
    kind: ordered.length > 1 ? "select" : "static",
    currentLabel: current.label,
    currentValue: current.value,
    options: Object.freeze([...ordered]),
  });
}

/**
 * Plan the four selectors for one served Page.
 *
 * Order is the declaration's: Facets as the operator authored them, each Facet's Sites as that Facet authored them, Pages as the Site publishes
 * them, languages as the Site declares them. Nothing is appended, sorted or inferred, so the row a visitor sees cannot change because a Page was
 * added, and a change of Facet offers that Facet's Sites with its own authored default carrying each option's proved destination.
 */
export function planUnoContextChoices(input: UnoContextChoicesInput): UnoContextChoicesOutcome {
  if (input.facets.length === 0) return { status: "absent", reason: "context:not-configured" };
  const visibility = resolveUnoContextVisibility(input.visibility.site, input.visibility.page);

  const facetOptions = optionsOf(
    input.facets.map((facet) => ({
      label: facet.label,
      // A Facet's own destination is its authored default Site, else its first eligible Site. Both arrive already proved.
      href: (facet.defaultSiteId === null
        ? facet.sites[0]
        : facet.sites.find((site) => site.siteId === facet.defaultSiteId) ?? facet.sites[0]
      )?.href,
      current: facet.facetId === input.current.facetId,
    })),
  );

  // Only the current Facet's Sites may be offered, and the Facet is the one the request is actually reading.
  const selectedFacet = input.facets.find((facet) => facet.facetId === input.current.facetId) ?? input.facets[0];
  const siteOptions = optionsOf(
    (selectedFacet?.sites ?? []).map((site) => ({
      label: site.label,
      href: site.href,
      current: site.siteId === input.current.siteId,
    })),
  );

  const pageOptions = optionsOf(
    input.pages.map((page) => ({
      label: page.label,
      href: page.href,
      current: page.pageId === input.current.pageId,
      group: page.group,
    })),
  );

  const languageOptions = optionsOf(
    input.languages.map((language) => ({
      label: language.label,
      href: language.href,
      current: language.localeTag === input.current.localeTag,
    })),
  );

  const facet = planSelector("facet", visibility.facet, facetOptions);
  const site = planSelector("site", visibility.site, siteOptions);
  const page = planSelector("page", visibility.page, pageOptions);
  const language = planSelector("language", visibility.language, languageOptions);
  // A selector with no eligible member omits itself; it never renders an empty list or an invented destination for the visitor to submit.
  if (facet === null || site === null || page === null || language === null) {
    return { status: "absent", reason: "context:no-eligible-choice" };
  }
  return { status: "planned", selectors: Object.freeze([facet, site, page, language]) };
}


