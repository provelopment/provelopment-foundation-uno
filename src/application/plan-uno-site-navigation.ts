/**
 * Foundation Uno — the Site navigation planner (`U04`, navigation).
 *
 * WHAT THIS IS. One pure use case that turns the accepted published Pages of **one** Site plus that Site's validated
 * presentation entry into exactly what the shell may render: an optional accessible navigation name, an optional branding
 * name and home destination, and an ordered list of `{pageId, href, label, current}` entries.
 *
 * THE ELIGIBILITY GATE. Navigation is derived, never declared into existence. An entry exists only when the referenced Page
 * id resolves to an **accepted** plan of this Site, in this locale, whose delivery is public and whose document is public —
 * the same predicate the discovery surface already applies. An unlisted Page, an unpublished Page, a Page of another Site or
 * another locale, an unknown id, a refusal or a missing representation therefore produces **no entry at all**: it is neither
 * linked nor disclosed by its absence, and it never becomes a refusal of the Page being served.
 *
 * DESTINATIONS. Every `href` is the served pathname the routing authority already decided for that Page
 * (`identity.pathname`), so navigation cannot invent an address, a base path, a locale prefix or a redirect. Labels are that
 * Page's own authored title in this locale, unless the presentation file authors an override for exactly this locale tag.
 *
 * WHAT IT IS NOT. No file, environment, clock, network, adapter, React or Next.js import; no publication, redirect, listing or
 * translation. Absent or silent presentation is a normal outcome: the shell renders no navigation.
 */
import {
  selectUnoPresentationSite,
  type UnoPresentationConfig,
  type UnoPresentationSiteKey,
} from "../core/efs/uno-presentation";
import type { UnoNavigationIcon } from "../core/efs/uno-navigation-icon";
import type {
  UnoBarPosition,
  UnoBrandAsset,
  UnoBranding,
  UnoBusiness,
  UnoFooterNavigation,
  UnoLayout,
  UnoNavigationMode,
  UnoNavigationToggleArtwork,
  UnoReturnLink,
  UnoTheme,
} from "../core/efs/uno-presentation-shell";
import type { UnoPublishedPageAccepted } from "./plan-uno-published-page";

/** Declared bounds: a wider label or href refuses rather than being truncated. */
export const UNO_SITE_NAVIGATION_LIMITS = Object.freeze({
  entries: 24,
  hrefBytes: 384,
  labelLength: 96,
});

/** Why a Site has no navigation. Each literal is an ordinary presentation outcome, never a refusal of a Page. */
export type UnoSiteNavigationAbsence =
  | "navigation:not-configured"
  | "navigation:site-undeclared"
  | "navigation:no-navigation"
  | "navigation:no-eligible-entry"
  /** A present but malformed presentation file: navigation is removed, publication is untouched. */
  | "navigation:configuration-invalid"
  /** The committed authority itself refused, so no Page of this Site can be enumerated. */
  | "navigation:authority-unavailable";

/** One rendered navigation entry. */
export interface UnoSiteNavigationEntry {
  readonly pageId: string;
  readonly href: string;
  readonly label: string;
  readonly current: boolean;
  /**
   * `UX-02`: the graphical destination the Site declared for this entry, or `null` when it declared none. It is copied from the
   * validated presentation and never derived from the label, the Page id or the route.
   */
  readonly icon: UnoNavigationIcon | null;
  /**
   * `WO-STD-008a`: the validated local navigation-artwork reference the Site declared for this entry, or `null` when it declared none.
   * Copied from the validated presentation like `icon`; resolution to a servable `src` happens in the composition root, which owns the
   * confined reader. It changes no destination and never replaces the built-in token vocabulary or the neutral fallback.
   */
  readonly artwork?: UnoBrandAsset | null;
}

/** The optional Site branding the header may display. `href` is present only when the home Page is itself eligible. */
export interface UnoSiteNavigationBrand {
  readonly name: string;
  readonly href: string | null;
}

/** One planned footer link set: resolved links only, so a footer can never show a destination the Site does not publish. */
export interface UnoSiteFooterLinkSet {
  readonly ariaLabel?: string;
  readonly links: readonly UnoSiteNavigationEntry[];
}

/** The planned footer. Each set is `null` when the Site authored none, or when every item it named was ineligible. */
export interface UnoSiteFooterPlan {
  readonly navigation: UnoSiteFooterLinkSet | null;
  readonly legal: UnoSiteFooterLinkSet | null;
  readonly contact: boolean;
}

/** The planned shell navigation and composition. */
export interface UnoSiteNavigationPlan {
  readonly ariaLabel?: string;
  readonly brand: UnoSiteNavigationBrand | null;
  readonly entries: readonly UnoSiteNavigationEntry[];
  /**
   * `F5`: the declared composition. `null` means the Site authored nothing and the shell uses its own documented presentation (a bar, a reading column,
   * the visitor's own colour scheme), which is a presentation default and never a claim about the Site.
   */
  readonly mode: UnoNavigationMode | null;
  readonly layout: UnoLayout | null;
  readonly theme: UnoTheme | null;
  /** Whether the Site lets the visitor choose between the two compositions (`UX-05`). `false` keeps the authored one fixed. */
  readonly navigationChooser: boolean;
  /** The independent primary action, or `null` when undeclared, ineligible, or already one of the navigation entries. */
  readonly action: UnoSiteNavigationEntry | null;
  readonly footer: UnoSiteFooterPlan | null;
  readonly business: UnoBusiness | null;
  /** The declared branding assets. Resolution to a servable `src` happens in the composition root, which owns the confined reader. */
  readonly branding: UnoBranding | null;
  /** `M1`: the optional authored return path, already validated. `null` means this Site published none. */
  readonly returnLink: UnoReturnLink | null;
  /**
   * `WO-STD-008a`: the authored placement of the `bar` composition's one persistent landmark, or `null` when the Site authored none (the
   * document default, `bottom`, applies). A `sidebar` Site ignores it; returning to `bar` restores the authored placement.
   */
  readonly barPosition: UnoBarPosition | null;
  /**
   * `WO-STD-008a`: the authored open/close artwork pair for the navigation's own disclosure control, or `null` when the Site authored
   * none (the shell keeps its drawn chevron). Resolution to servable `src` values happens in the composition root.
   */
  readonly toggleArtwork: UnoNavigationToggleArtwork | null;
}

/** The tagged outcome. */
export type UnoSiteNavigationOutcome =
  | { readonly status: "planned"; readonly plan: UnoSiteNavigationPlan }
  | { readonly status: "absent"; readonly reason: UnoSiteNavigationAbsence };


/** A Page may be shown in navigation only when both the served delivery and the authored document are public. */
function isEligible(page: UnoPublishedPageAccepted, site: UnoPresentationSiteKey, localeTag: string): boolean {
  return page.identity.facetId === site.facetId
    && page.identity.siteId === site.siteId
    && page.identity.localeTag === localeTag
    && page.delivery.public === true
    && page.delivery.unlisted === false
    && page.document.visibility === "public"
    && page.identity.pathname.startsWith("/")
    && page.identity.pathname.length > 1
    && page.identity.pathname.length <= UNO_SITE_NAVIGATION_LIMITS.hrefBytes;
}

/** The authored label: an explicit override for exactly this locale, else the Page's own authored title. */
function labelOf(page: UnoPublishedPageAccepted, overrides: Readonly<Record<string, string>>): string | null {
  const override = Object.hasOwn(overrides, page.identity.localeTag) ? overrides[page.identity.localeTag] : undefined;
  const label = override ?? page.document.title;
  if (typeof label !== "string") return null;
  if (label.length === 0 || label.length > UNO_SITE_NAVIGATION_LIMITS.labelLength) return null;
  return label;
}

/**
 * Plan the shell navigation for one request.
 *
 * Ordering is the presentation file's order, and nothing is appended: a Page the file does not name is simply not in the
 * navigation, which is a presentation decision and never a publication one.
 */
export function planUnoSiteNavigation(input: UnoSiteNavigationInput): UnoSiteNavigationOutcome {
  if (input.presentation === null) return { status: "absent", reason: "navigation:not-configured" };

  const declared = selectUnoPresentationSite(input.presentation, input.site);
  if (declared === null) return { status: "absent", reason: "navigation:site-undeclared" };
  if (declared.navigation === null) return { status: "absent", reason: "navigation:no-navigation" };

  const eligible = input.pages.filter((page) => isEligible(page, input.site, input.localeTag));
  // `identity.pathname` is spelled inside its Site. A Site bound to a prefix is reached only through that prefix, so the href
  // is the Site's own request path: the prefix the address contract declared, never one this planner invents.
  const hrefOf = (pathname: string): string => `${input.sitePrefix ?? ""}${pathname}`;
  const byPageId = new Map<string, UnoPublishedPageAccepted>();
  for (const page of eligible) {
    // Two accepted plans for one Page id in one locale cannot both be served; the first in canonical order wins.
    if (!byPageId.has(page.identity.pageId)) byPageId.set(page.identity.pageId, page);
  }

  const entries: UnoSiteNavigationEntry[] = [];
  for (const item of declared.navigation.items) {
    if (entries.length >= UNO_SITE_NAVIGATION_LIMITS.entries) break;
    const page = byPageId.get(item.pageId);
    if (page === undefined) continue;
    const label = labelOf(page, item.labels);
    if (label === null) continue;
    entries.push(Object.freeze({
      pageId: page.identity.pageId,
      href: hrefOf(page.identity.pathname),
      label,
      current: page.identity.pageId === input.currentPageId && page.identity.pathname === input.currentPathname,
      icon: item.icon,
      artwork: item.artwork,
    }));
  }
  if (entries.length === 0) return { status: "absent", reason: "navigation:no-eligible-entry" };

  /** Resolve one authored Page reference against the eligible Pages of this Site and locale, or nothing. */
  const linkOf = (pageId: string, labels: Readonly<Record<string, string>>): UnoSiteNavigationEntry | null => {
    const page = byPageId.get(pageId);
    if (page === undefined) return null;
    const label = labelOf(page, labels);
    if (label === null) return null;
    return Object.freeze({
      pageId: page.identity.pageId,
      href: hrefOf(page.identity.pathname),
      label,
      current: page.identity.pageId === input.currentPageId && page.identity.pathname === input.currentPathname,
      // `UX-02`: a footer link and the header's primary action are not rail destinations, so neither carries a declared icon —
      // and for the same reason neither carries a declared navigation-artwork reference (`WO-STD-008a`).
      icon: null,
      artwork: null,
    });
  };

  const footerSetOf = (declared: UnoFooterNavigation | null): UnoSiteFooterLinkSet | null => {
    if (declared === null) return null;
    const links: UnoSiteNavigationEntry[] = [];
    const seen = new Set<string>();
    for (const item of declared.items) {
      if (links.length >= UNO_SITE_NAVIGATION_LIMITS.entries) break;
      const link = linkOf(item.pageId, item.labels);
      if (link === null || seen.has(link.pageId)) continue;
      seen.add(link.pageId);
      links.push(link);
    }
    if (links.length === 0) return null;
    return Object.freeze({
      ...(declared.ariaLabel === undefined ? {} : { ariaLabel: declared.ariaLabel }),
      links: Object.freeze(links),
    });
  };

  // `F5`: the primary action is **independently positioned**, not a second navigation entry — an operator who wants the Page they consider primary to
  // be reachable from the header as well as from the navigation says so, and the two controls are distinguishable by role and by name. Suppressing it
  // whenever the navigation happened to contain the same destination silently overruled that decision, and left a Site with no action at all in the
  // ordinary case where its primary destination is also its first navigation item.
  const actionPageId = declared.shell.primaryActionPageId;
  const action = actionPageId === null ? null : linkOf(actionPageId, Object.freeze({}));

  const footerDeclaration = declared.shell.footer;
  const footer =
    footerDeclaration === null
      ? null
      : Object.freeze({
          navigation: footerSetOf(footerDeclaration.navigation),
          legal: footerSetOf(footerDeclaration.legal),
          contact: footerDeclaration.contact,
        });
  const footerIsEmpty =
    footer === null || (footer.navigation === null && footer.legal === null && footer.contact === false);

  const brandName = declared.brand?.name ?? null;
  const homePageId = declared.brand?.homePageId ?? null;
  const homeEntry = homePageId === null ? undefined : entries.find((entry) => entry.pageId === homePageId);
  const brand = brandName === null
    ? null
    : Object.freeze({ name: brandName, href: homeEntry === undefined ? null : homeEntry.href });

  return {
    status: "planned",
    plan: Object.freeze({
      // `F4`: an authored label wins; an absent one leaves the name to the caller, which knows the served locale's dictionary.
      ...(declared.navigation.ariaLabel === undefined ? {} : { ariaLabel: declared.navigation.ariaLabel }),
      brand,
      entries: Object.freeze(entries),
      mode: declared.shell.navigationMode,
      layout: declared.shell.layout,
      theme: declared.shell.theme,
      navigationChooser: declared.shell.navigationChooser,
      action,
      footer: footerIsEmpty ? null : footer,
      business: declared.shell.business,
      branding: declared.shell.branding,
      returnLink: declared.shell.returnLink,
      barPosition: declared.shell.barPosition,
      toggleArtwork: declared.navigation.artwork,
    }),
  };
}

/** The input: the current Site and locale, the current Page, that Site's accepted Pages, and the validated presentation. */
export interface UnoSiteNavigationInput {
  readonly site: UnoPresentationSiteKey;
  readonly localeTag: string;
  readonly currentPageId: string;
  readonly currentPathname: string;
  readonly pages: readonly UnoPublishedPageAccepted[];
  readonly presentation: UnoPresentationConfig | null;
  /**
   * The Site's own declared path prefix, so a prefixed Site's links are reachable through the address it is bound to.
   *
   * Absent means the root prefix, which is the neutral installation's own spelling. It is never invented here: the serving
   * layer supplies the prefix from the validated binding the request arrived on.
   */
  readonly sitePrefix?: string;
}
