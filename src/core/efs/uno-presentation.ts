/**
 * Foundation Uno — the installation-wide presentation, navigation and branding configuration (`U04`, navigation).
 *
 * WHAT THIS IS. One pure contract for `deployment/site.config.json`: a closed envelope that says **how** a Site's own
 * published Pages are presented — the order they appear in navigation, the accessible name of that navigation, optional
 * authored label overrides per locale, and an optional Site name. It is configuration, and it is not authority.
 *
 * WHAT IT IS NOT. It cannot publish, unpublish, list, unlist, redirect, translate, create a destination or bind a Site. A
 * reference to a Page that is not an accepted **public** Page of the current Site in the current locale produces no entry
 * at all; it is never rendered as a link and never refused as a Page. Nothing here reads a file, an environment, a clock or
 * the network, and no refusal widens at a call site.
 *
 * ABSENT IS NORMAL. A Site with no entry, or a project with no such file, is not an error: the shell simply renders no
 * navigation. Only a **present and malformed** file refuses, and that refusal still leaves every Page served.
 */
import {
  validateUnoAnalyticsDeclaration,
  type UnoAnalyticsVerdict,
} from "../analytics/uno-analytics";
import { readUnoSiteSeo, type UnoSiteSeo } from "../seo/uno-site-seo";
import { isUnoNavigationIcon, type UnoNavigationIcon } from "./uno-navigation-icon";
import {
  readUnoBarPosition,
  readUnoBrandAssetReference,
  readUnoBranding,
  readUnoBusiness,
  readUnoFooter,
  readUnoLayout,
  readUnoNavigationMode,
  readUnoNavigationChooser,
  readUnoNavigationToggleArtwork,
  readUnoPageReference,
  readUnoReturnLink,
  readUnoSiteContext,
  readUnoTheme,
  UNO_SHELL_REFUSALS,
  type UnoBrandAsset,
  type UnoNavigationToggleArtwork,
  type UnoShellDeclaration,
  type UnoSiteContextDeclaration,
} from "./uno-presentation-shell";

/** The one accepted version. A different version refuses rather than being read optimistically. */
export const UNO_PRESENTATION_CONFIG_VERSION = 1;

/**
 * Declared bounds.
 *
 * `F5` removed two ceilings that had no security meaning: the number of Sites one file may describe, and the number of authored locales one navigation
 * item may label. Neither bounded a resource — a Site entry is a few dozen bytes and a label map is bounded by the file itself — and both refused a
 * legitimate installation (a shared installation with many Sites, a Page published in many languages). What remains is what actually costs something:
 * how many entries one navigation may render, how long one authored string may be, and a **total** budget on authored label entries across the file, so
 * one enormous label map cannot become an unbounded parse.
 */
export const UNO_PRESENTATION_LIMITS = Object.freeze({
  items: 24,
  labelEntries: 4096,
  labelLength: 64,
  nameLength: 96,
  ariaLabelLength: 48,
});

/** The closed refusal vocabulary: one literal per failure family. */
export type UnoPresentationRefusal =
  | "presentation:not-object"
  | "presentation:unknown-key"
  | "presentation:version-invalid"
  | "presentation:too-many"
  | "presentation:site-invalid"
  | "presentation:duplicate-site"
  | "presentation:navigation-invalid"
  | "presentation:item-invalid"
  | "presentation:duplicate-item"
  | "presentation:label-invalid"
  | "presentation:text-invalid"
  /** `U05`: a present analytics declaration that the analytics contract refused. */
  | "presentation:analytics-invalid"
  /** `F3`: a present `seo` block that the Site-SEO contract refused. */
  | "presentation:seo-invalid"
  /** `F5`: a present shell declaration the shell contract refused. */
  | "presentation:shell-invalid"
  | "presentation:asset-invalid"
  | "presentation:footer-invalid"
  | "presentation:business-invalid";

/** The same vocabulary as frozen data, so a caller can assert membership without copying literals. */
export const UNO_PRESENTATION_REFUSAL_REASONS: readonly UnoPresentationRefusal[] = Object.freeze([
  "presentation:not-object",
  "presentation:unknown-key",
  "presentation:version-invalid",
  "presentation:too-many",
  "presentation:site-invalid",
  "presentation:duplicate-site",
  "presentation:navigation-invalid",
  "presentation:item-invalid",
  "presentation:duplicate-item",
  "presentation:label-invalid",
  "presentation:text-invalid",
  "presentation:seo-invalid",
  "presentation:shell-invalid",
  "presentation:asset-invalid",
  "presentation:footer-invalid",
  "presentation:business-invalid",
] as const);

/** One Site the presentation file speaks about: the same pair the manifest and the selection already use. */
export interface UnoPresentationSiteKey {
  readonly facetId: string;
  readonly siteId: string;
}

/** One navigation reference: a Page id of this Site, with optional authored labels keyed by authored locale tag. */
export interface UnoPresentationNavigationItem {
  readonly pageId: string;
  readonly labels: Readonly<Record<string, string>>;
  /**
   * `UX-02`: the graphical destination this item names, or `null` when the Site named none. It is presentation only — it
   * changes no destination — and it is drawn from the closed vocabulary in `uno-navigation-icon`, never from the label.
   */
  readonly icon: UnoNavigationIcon | null;
  /**
   * `WO-STD-008a`: a validated local navigation-artwork reference for this destination — a flat file name inside the one brand zone
   * (`public/brand/`) — or `null` when the Site named none. It is presentation only: it changes no destination and never replaces the
   * closed built-in token vocabulary (`icon`) or the neutral fallback. The reference is validated by the same confined reader as the
   * branding slots; arbitrary SVG markup, a remote URL or a name derived from the label or route can never be expressed here.
   */
  readonly artwork: UnoBrandAsset | null;
}

/** The navigation presentation of one Site. */
export interface UnoPresentationNavigation {
  /**
   * `F4`: the label is optional, and an absent one is not an English default: the served Page names its navigation with the dictionary of the
   * locale it is published in. An authored label stays authoritative — an operator who wants one fixed phrase for every locale can say so.
   */
  readonly ariaLabel?: string;
  readonly items: readonly UnoPresentationNavigationItem[];
  /**
   * `WO-STD-008a`: the optional authored pair of local artwork references for the navigation's own disclosure control (rail open/close).
   * `null` when the Site authored none, in which case the shell keeps its drawn chevron.
   */
  readonly artwork: UnoNavigationToggleArtwork | null;
}

/** The optional Site branding: an authored name, plus the Page id a display href may derive from. */
export interface UnoPresentationBrand {
  readonly name: string;
  readonly homePageId: string | null;
}

/** One authored Site inside a Facet: the Site id and the locale-keyed label a visitor reads (`WO-STD-008` §7.2). */
export interface UnoPresentationContextSite {
  readonly siteId: string;
  readonly labels: Readonly<Record<string, string>>;
}

/**
 * One authored Facet of the visitor-facing selector (`WO-STD-008` §7.2).
 *
 * The Facet's own order in the file is its order on screen, and each Facet offers the Sites it names in the order it names them. A Facet
 * states its labels per locale, and optionally the Site that is offered first for it; nothing is derived from an id, an index or a list
 * position.
 */
export interface UnoPresentationContextFacet {
  readonly facetId: string;
  readonly defaultSiteId: string | null;
  readonly labels: Readonly<Record<string, string>>;
  readonly sites: readonly UnoPresentationContextSite[];
  /**
   * `OWNER-LIVE-03` §5: whether the project introduction's website directory presents this Facet through its authored default Site only.
   *
   * OPT-IN AND FAIL-CLOSED. Absent means off, so every installation that wrote this inventory before the key existed keeps its ordinary
   * one-entry-per-proven-Site directory. `true` is only accepted when the Facet also names a `defaultSiteId` that is one of its own Sites;
   * the directory then shows that one proven Home, or nothing at all when it is not proven — never a guessed or substituted representative.
   * The flag is presentation metadata: it publishes nothing, links nothing and changes no route, canonical or visibility decision.
   */
  readonly directoryUseDefaultSite: boolean;
}

/**
 * The installation-wide selector inventory (`WO-STD-008` §7.2).
 *
 * It is authored data, never an inventory the product computes: the four Facets a visitor sees, their names, the Sites under each and the
 * authored default Site are all stated by the operator. A Facet or Site named here that the committed authority does not publish simply
 * contributes no option.
 */
export interface UnoPresentationContext {
  readonly facets: readonly UnoPresentationContextFacet[];
}

/** The validated presentation of exactly one Site. */
export interface UnoPresentationSite {
  readonly site: UnoPresentationSiteKey;
  readonly brand: UnoPresentationBrand | null;
  readonly navigation: UnoPresentationNavigation | null;
  /** `U05`: the resolved analytics verdict, or `null` when this Site declares none. Off is the default. */
  readonly analytics: UnoAnalyticsVerdict | null;
  /** `F3`: the Site title and per-locale descriptions an operator authored, or `null` when the Site authored none. */
  readonly seo: UnoSiteSeo | null;
  /**
   * `F5`: the shell composition this Site declared — navigation mode, layout, colour scheme, branding assets, footer and business information. Every
   * field is `null` when the Site authored none, so "absent" stays distinguishable from "authored as empty" all the way to the renderer.
   */
  readonly shell: UnoShellDeclaration;
  /**
   * `WO-STD-008`: this Site's own demonstration context — the authored notice, default and per-Page selector visibility, and the authored
   * counterpart groups. `null` when the Site authored none, which is the compatibility case: no notice, no selector row.
   */
  readonly context: UnoSiteContextDeclaration | null;
}

/** The validated whole file. */
export interface UnoPresentationConfig {
  readonly version: number;
  readonly sites: readonly UnoPresentationSite[];
  /**
   * `WO-STD-008`: the installation-wide selector inventory, or `null` when the file authors none. A file without it is a file written
   * before the four selectors existed, and every Page it describes is presented exactly as it was.
   */
  readonly context: UnoPresentationContext | null;
}

/** The tagged result: a validated configuration, or one closed reason and no partial record. */
export type UnoPresentationConfigResult =
  | { readonly accepted: true; readonly config: UnoPresentationConfig }
  | { readonly accepted: false; readonly reason: UnoPresentationRefusal };

/** A lowercase identifier token: no case games, no separators that could be read as a path. */
const ID = /^[a-z0-9][a-z0-9._-]{0,63}$/u;

/** A full locale tag in the shape the locales contract already accepts. */
const LOCALE = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u;

/** One plain object check that refuses arrays and `null`. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Exact own keys, so an envelope can never carry a field nobody validated. */
function hasExactly(value: Record<string, unknown>, allowed: readonly string[], required: readonly string[]): boolean {
  const keys = Object.keys(value);
  if (keys.some((key) => !allowed.includes(key))) return false;
  return required.every((key) => Object.hasOwn(value, key));
}

/**
 * One authored, displayable piece of text: no control characters, no surrounding blank, inside the declared limit.
 *
 * Exported because it is the *one* definition of plain display text in the core: the presentation contract and the
 * governed fact labels are different surfaces with the same rule, and a second copy would let them drift apart. Callers
 * pass their own limit, so each contract keeps its own bound.
 */
export function isUnoDisplayText(value: unknown, limit: number): value is string {
  return typeof value === "string"
    && value.length > 0
    && value.length <= limit
    && value.trim() === value
    && !/[\u0000-\u001f\u007f]/u.test(value);
}


/** Validate one `{facetId, siteId}` pair. */
function readSiteKey(value: unknown): UnoPresentationSiteKey | null {
  if (!isRecord(value)) return null;
  if (!hasExactly(value, ["facetId", "siteId"], ["facetId", "siteId"])) return null;
  const { facetId, siteId } = value;
  if (typeof facetId !== "string" || !ID.test(facetId)) return null;
  if (typeof siteId !== "string" || !ID.test(siteId)) return null;
  return Object.freeze({ facetId, siteId });
}

/** Whether one shell outcome is the closed refusal of its family rather than a valid value of the same type. */
function isUnoShellRefusal(value: unknown): value is string {
  return typeof value === "string" && (UNO_SHELL_REFUSALS as readonly string[]).includes(value);
}

/** Validate one navigation reference and its optional authored labels. */
function readItem(
  value: unknown,
  budget: { labels: number },
): UnoPresentationNavigationItem | UnoPresentationRefusal {
  if (!isRecord(value)) return "presentation:item-invalid";
  if (!hasExactly(value, ["page", "labels", "icon", "artwork"], ["page"])) return "presentation:item-invalid";
  const { page, labels, icon, artwork } = value;
  if (typeof page !== "string" || !ID.test(page)) return "presentation:item-invalid";
  // `UX-02`: the icon is a token from a closed vocabulary, never a path, a URL or a drawing supplied by the file. An unknown
  // token is a malformed item — silently ignoring it would render a fallback the operator did not ask for and could not see.
  let declaredIcon: UnoNavigationIcon | null = null;
  if (icon !== undefined) {
    if (!isUnoNavigationIcon(icon)) return "presentation:item-invalid";
    declaredIcon = icon;
  }
  // `WO-STD-008a`: a navigation artwork reference is a confined brand-zone file declaration — never markup, a URL or a route-derived
  // name. It is validated by the branding reader (or its flat-name shorthand), so a malformed or foreign-zone reference refuses the
  // item exactly as it refuses a malformed branding slot.
  let declaredArtwork: UnoBrandAsset | null = null;
  if (artwork !== undefined) {
    const read = readUnoBrandAssetReference(artwork);
    if (typeof read === "string") return "presentation:asset-invalid";
    declaredArtwork = read;
  }
  const overrides: Record<string, string> = {};
  if (labels !== undefined) {
    if (!isRecord(labels)) return "presentation:label-invalid";
    for (const [localeTag, label] of Object.entries(labels)) {
      if (!LOCALE.test(localeTag)) return "presentation:label-invalid";
      if (!isUnoDisplayText(label, UNO_PRESENTATION_LIMITS.labelLength)) return "presentation:label-invalid";
      overrides[localeTag] = label;
    }
    // `F5`: a **total** budget across the file, not a per-item ceiling on authored locales. One item may label as many languages as the Site
    // publishes; the file as a whole stays inside a bound the parser can afford.
    budget.labels += Object.keys(overrides).length;
    if (budget.labels > UNO_PRESENTATION_LIMITS.labelEntries) return "presentation:label-invalid";
  }
  return Object.freeze({
    pageId: page,
    labels: Object.freeze(overrides),
    icon: declaredIcon,
    artwork: declaredArtwork,
  });
}

/** Validate the navigation envelope of one Site. `null` (omitted) means: no navigation for this Site. */
function readNavigation(
  value: unknown,
  budget: { labels: number },
): UnoPresentationNavigation | UnoPresentationRefusal | null {
  if (!isRecord(value)) return "presentation:navigation-invalid";
  if (!hasExactly(value, ["ariaLabel", "items", "artwork"], ["items"])) return "presentation:navigation-invalid";
  let ariaLabel: string | undefined;
  if (value.ariaLabel !== undefined) {
    if (!isUnoDisplayText(value.ariaLabel, UNO_PRESENTATION_LIMITS.ariaLabelLength)) {
      return "presentation:navigation-invalid";
    }
    ariaLabel = value.ariaLabel;
  }
  // `WO-STD-008a`: the navigation's own disclosure artwork (rail open/close). Optional, so an absent pair keeps the drawn chevron;
  // a present but malformed pair refuses the navigation rather than silently drawing the fallback the operator did not ask for.
  const artwork = readUnoNavigationToggleArtwork(value.artwork);
  if (isUnoShellRefusal(artwork)) return "presentation:asset-invalid";
  if (!Array.isArray(value.items) || value.items.length === 0) return "presentation:navigation-invalid";
  if (value.items.length > UNO_PRESENTATION_LIMITS.items) return "presentation:navigation-invalid";
  const items: UnoPresentationNavigationItem[] = [];
  const seen = new Set<string>();
  for (const candidate of value.items) {
    const item = readItem(candidate, budget);
    if (typeof item === "string") return item;
    if (seen.has(item.pageId)) return "presentation:duplicate-item";
    seen.add(item.pageId);
    items.push(item);
  }
  return Object.freeze({
    ...(ariaLabel === undefined ? {} : { ariaLabel }),
    items: Object.freeze(items),
    artwork,
  });
}

/** Validate the optional branding envelope. `null` (omitted) means: display no Site name. */
function readBrand(value: unknown): UnoPresentationBrand | UnoPresentationRefusal | null {
  if (!isRecord(value)) return "presentation:text-invalid";
  if (!hasExactly(value, ["name", "homePage"], ["name"])) return "presentation:text-invalid";
  if (!isUnoDisplayText(value.name, UNO_PRESENTATION_LIMITS.nameLength)) return "presentation:text-invalid";
  let homePageId: string | null = null;
  if (value.homePage !== undefined) {
    if (typeof value.homePage !== "string" || !ID.test(value.homePage)) return "presentation:text-invalid";
    homePageId = value.homePage;
  }
  return Object.freeze({ name: value.name, homePageId });
}

/** Validate one Site entry: the Site key plus its optional branding and navigation. */
function readSite(value: unknown): UnoPresentationSite | UnoPresentationRefusal {
  if (!isRecord(value)) return "presentation:site-invalid";
  if (
    !hasExactly(
      value,
      [
        "site",
        "brand",
        "navigation",
        "analytics",
        "seo",
        "mode",
        "modeChooser",
        "primaryAction",
        "layout",
        "theme",
        "branding",
        "footer",
        "business",
        "returnLink",
        "context",
        "barPosition",
      ],
      ["site"],
    )
  ) {
    return "presentation:site-invalid";
  }
  const site = readSiteKey(value.site);
  if (site === null) return "presentation:site-invalid";

  let brand: UnoPresentationBrand | null = null;
  if (value.brand !== undefined) {
    const read = readBrand(value.brand);
    if (typeof read === "string") return read;
    brand = read;
  }

  // `F5`: one label budget per Site entry, shared by the header navigation and the footer's two link sets.
  const budget = { labels: 0 };
  let navigation: UnoPresentationNavigation | null = null;
  if (value.navigation !== undefined) {
    const read = readNavigation(value.navigation, budget);
    if (typeof read === "string") return read;
    navigation = read;
  }

  // `U05`: analytics are opt-in and off unless an operator authors them. A declaration that is present but refused fails the
  // whole presentation rather than being quietly treated as off, so a half-configured installation can never appear compliant.
  let analytics: UnoAnalyticsVerdict | null = null;
  if (value.analytics !== undefined) {
    const declared = validateUnoAnalyticsDeclaration(value.analytics);
    if (declared.enabled === false && declared.reason !== "analytics:disabled"
      && declared.reason !== "analytics:not-declared") {
      return "presentation:analytics-invalid";
    }
    analytics = declared;
  }

  // `F3`: the Site's own metadata declaration. Present but refused fails the whole presentation for the same reason a malformed
  // navigation does: a half-read Site would publish another Site's title or description under this Site's authority.
  let seo: UnoSiteSeo | null = null;
  if (value.seo !== undefined) {
    const declared = readUnoSiteSeo(value.seo);
    if (!declared.accepted) return "presentation:seo-invalid";
    seo = declared.seo;
  }

  // `F5`: the shell declarations. Each is optional and each refusal names its own family, so an operator is told which part of the file to fix.
  const mode = readUnoNavigationMode(value.mode);
  if (isUnoShellRefusal(mode)) return "presentation:shell-invalid";
  const primaryAction = readUnoPageReference(value.primaryAction);
  if (isUnoShellRefusal(primaryAction)) return "presentation:shell-invalid";
  const layout = readUnoLayout(value.layout);
  if (isUnoShellRefusal(layout)) return "presentation:shell-invalid";
  const theme = readUnoTheme(value.theme);
  if (isUnoShellRefusal(theme)) return "presentation:shell-invalid";
  // `UX-05`: the optional visitor composition choice. Absent keeps the authored composition fixed, so no existing declaration changes meaning.
  const navigationChooser = readUnoNavigationChooser(value.modeChooser);
  if (isUnoShellRefusal(navigationChooser)) return "presentation:shell-invalid";
  const branding = readUnoBranding(value.branding);
  if (isUnoShellRefusal(branding)) return "presentation:asset-invalid";
  const footer = readUnoFooter(value.footer);
  if (isUnoShellRefusal(footer)) return "presentation:footer-invalid";
  const business = readUnoBusiness(value.business);
  if (isUnoShellRefusal(business)) return "presentation:business-invalid";
  // `M1`: the optional return path is part of the same shell envelope, so a malformed declaration refuses the Site entry
  // rather than rendering a link nobody authored. Absent stays absent and changes no existing declaration.
  const returnLink = readUnoReturnLink(value.returnLink);
  if (isUnoShellRefusal(returnLink)) return "presentation:shell-invalid";
  // `WO-STD-008`: the Site's own demonstration context. Optional, so absent stays absent; present and malformed refuses this Site entry rather
  // than publishing half of another Site's selector policy.
  const context = readUnoSiteContext(value.context);
  if (isUnoShellRefusal(context)) return "presentation:shell-invalid";
  // `WO-STD-008a`: the authored placement of the `bar` composition's landmark. Optional, so absent stays absent and the document default
  // (`bottom`) applies; a present value that is not one of the two placements refuses this Site entry rather than silently defaulting.
  const barPosition = readUnoBarPosition(value.barPosition);
  if (isUnoShellRefusal(barPosition)) return "presentation:shell-invalid";

  const shell: UnoShellDeclaration = Object.freeze({
    navigationMode: mode,
    primaryActionPageId: primaryAction,
    layout,
    theme,
    branding,
    footer,
    business,
    navigationChooser,
    returnLink,
    barPosition,
  });

  return Object.freeze({ site, brand, navigation, analytics, seo, shell, context });
}

/** One label map: at least one entry, locale tags of the accepted shape, bounded authored display text. */
function readContextLabels(value: unknown): Readonly<Record<string, string>> | null {
  if (!isRecord(value)) return null;
  const entries = Object.entries(value);
  if (entries.length === 0) return null;
  const labels: Record<string, string> = {};
  for (const [localeTag, label] of entries) {
    if (!LOCALE.test(localeTag)) return null;
    if (!isUnoDisplayText(label, UNO_PRESENTATION_LIMITS.labelLength)) return null;
    labels[localeTag] = label;
  }
  return Object.freeze(labels);
}

/** One authored Facet: an id, its labels, its ordered Sites, and an optional authored default that must be one of them. */
function readContextFacet(value: unknown): UnoPresentationContextFacet | UnoPresentationRefusal {
  if (!isRecord(value)) return "presentation:shell-invalid";
  if (!hasExactly(value, ["facetId", "defaultSiteId", "labels", "sites", "directoryUseDefaultSite"], ["facetId", "labels", "sites"])) {
    return "presentation:shell-invalid";
  }
  if (typeof value.facetId !== "string" || !ID.test(value.facetId)) return "presentation:shell-invalid";
  const labels = readContextLabels(value.labels);
  if (labels === null) return "presentation:shell-invalid";
  if (!Array.isArray(value.sites) || value.sites.length === 0) return "presentation:shell-invalid";
  if (value.sites.length > UNO_PRESENTATION_LIMITS.items) return "presentation:shell-invalid";
  const sites: UnoPresentationContextSite[] = [];
  const seen = new Set<string>();
  for (const candidate of value.sites) {
    if (!isRecord(candidate)) return "presentation:shell-invalid";
    if (!hasExactly(candidate, ["siteId", "labels"], ["siteId", "labels"])) return "presentation:shell-invalid";
    if (typeof candidate.siteId !== "string" || !ID.test(candidate.siteId)) return "presentation:shell-invalid";
    // One Site twice inside one Facet is two labels for one website; neither may win silently.
    if (seen.has(candidate.siteId)) return "presentation:shell-invalid";
    seen.add(candidate.siteId);
    const siteLabels = readContextLabels(candidate.labels);
    if (siteLabels === null) return "presentation:shell-invalid";
    sites.push(Object.freeze({ siteId: candidate.siteId, labels: siteLabels }));
  }
  // A default that names no Site of its own Facet would offer a Site the Facet does not list, so it is refused rather than ignored.
  let defaultSiteId: string | null = null;
  if (value.defaultSiteId !== undefined) {
    if (typeof value.defaultSiteId !== "string" || !seen.has(value.defaultSiteId)) {
      return "presentation:shell-invalid";
    }
    defaultSiteId = value.defaultSiteId;
  }
  // `OWNER-LIVE-03` §5: the directory projection is opt-in, and a projection that names no representative is not a declaration the product can
  // honour — refusing it beats silently falling back to the unflagged directory the operator did not ask for.
  let directoryUseDefaultSite = false;
  if (value.directoryUseDefaultSite !== undefined) {
    if (typeof value.directoryUseDefaultSite !== "boolean") return "presentation:shell-invalid";
    if (value.directoryUseDefaultSite && defaultSiteId === null) return "presentation:shell-invalid";
    directoryUseDefaultSite = value.directoryUseDefaultSite;
  }
  return Object.freeze({
    facetId: value.facetId,
    defaultSiteId,
    labels,
    sites: Object.freeze(sites),
    directoryUseDefaultSite,
  });
}

/**
 * Validate the optional installation-wide `context` inventory.
 *
 * `undefined` returns `null`: a file written before the four selectors existed keeps presenting exactly as it did. A present but malformed
 * inventory refuses the whole file, because offering a Facet whose Sites nobody authored would be the product inventing the visitor's choices.
 */
export function readUnoPresentationContext(
  value: unknown,
): UnoPresentationContext | UnoPresentationRefusal | null {
  if (value === undefined) return null;
  if (!isRecord(value)) return "presentation:shell-invalid";
  if (!hasExactly(value, ["facets"], ["facets"])) return "presentation:shell-invalid";
  if (!Array.isArray(value.facets) || value.facets.length === 0) return "presentation:shell-invalid";
  if (value.facets.length > UNO_PRESENTATION_LIMITS.items) return "presentation:shell-invalid";
  const facets: UnoPresentationContextFacet[] = [];
  const seen = new Set<string>();
  for (const candidate of value.facets) {
    const facet = readContextFacet(candidate);
    if (typeof facet === "string") return facet;
    // One Facet once: the order is the authored order, so a repeat is an authoring mistake rather than something to merge.
    if (seen.has(facet.facetId)) return "presentation:shell-invalid";
    seen.add(facet.facetId);
    facets.push(facet);
  }
  return Object.freeze({ facets: Object.freeze(facets) });
}

/**
 * Validate one parsed presentation file.
 *
 * The whole file refuses on the first failure rather than dropping a Site: a half-read presentation could silently show one
 * Site's navigation under another Site's authority. Every accepted value is frozen, so a later caller cannot add an item.
 */
export function validateUnoPresentationConfig(value: unknown): UnoPresentationConfigResult {
  if (!isRecord(value)) return { accepted: false, reason: "presentation:not-object" };
  if (!hasExactly(value, ["version", "sites", "context"], ["version", "sites"])) {
    return { accepted: false, reason: "presentation:unknown-key" };
  }
  if (value.version !== UNO_PRESENTATION_CONFIG_VERSION) {
    return { accepted: false, reason: "presentation:version-invalid" };
  }
  // `F5`: no ceiling on how many Sites one file may describe. A Site entry is a bounded number of bounded strings, and the file itself is read through
  // one byte ceiling, so the parse is already bounded by the resource that actually costs something. Refusing the 65th Site of a shared installation
  // protected nothing and made a legitimate deployment impossible.
  if (!Array.isArray(value.sites)) return { accepted: false, reason: "presentation:site-invalid" };
  if (value.sites.length === 0) return { accepted: false, reason: "presentation:site-invalid" };

  const sites: UnoPresentationSite[] = [];
  const seen = new Set<string>();
  for (const candidate of value.sites) {
    const site = readSite(candidate);
    if (typeof site === "string") return { accepted: false, reason: site };
    const key = `${site.site.facetId}/${site.site.siteId}`;
    if (seen.has(key)) return { accepted: false, reason: "presentation:duplicate-site" };
    seen.add(key);
    sites.push(site);
  }

  // `WO-STD-008`: the installation-wide selector inventory. Optional, so a file that authors none keeps its ordinary presentation; present and
  // malformed refuses the whole file rather than dropping the inventory and silently showing no selectors.
  const context = readUnoPresentationContext(value.context);
  if (typeof context === "string") return { accepted: false, reason: "presentation:shell-invalid" };

  return {
    accepted: true,
    config: Object.freeze({ version: UNO_PRESENTATION_CONFIG_VERSION, sites: Object.freeze(sites), context }),
  };
}

/** The presentation entry of exactly one Site, matched by both identifiers, or `null` when the file is silent about it. */
export function selectUnoPresentationSite(
  config: UnoPresentationConfig,
  site: UnoPresentationSiteKey,
): UnoPresentationSite | null {
  return config.sites.find(
    (candidate) => candidate.site.facetId === site.facetId && candidate.site.siteId === site.siteId,
  ) ?? null;
}
