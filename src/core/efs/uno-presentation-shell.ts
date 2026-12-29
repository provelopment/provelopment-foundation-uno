/**
 * Foundation Uno — the shell, branding, footer and business-information declarations (`F5`).
 *
 * WHAT THIS IS. The pure validators for the parts of `deployment/site.config.json` that describe **how one Site is presented**: the navigation's
 * composition, the document layout, the colour scheme, the branding assets, the footer and the business information an owner chose to publish.
 *
 * WHAT IT IS NOT. None of it is authority. A navigation item names a Page id, and the planner resolves it against the accepted public Pages of the Site
 * in the served locale; a Page that is not published there produces **no entry**, never a link and never a refusal. No value here can publish,
 * unpublish, unlist, redirect, translate or bind a Site, and nothing reads a file, a clock, an environment or the network.
 *
 * ABSENT IS NORMAL. Every key is optional and an omitted one composes nothing: no footer, no business panel, no logo — not an empty box and not a
 * fabricated fact. A **present and malformed** value refuses the whole presentation, because a half-read shell would show one Site's structure under
 * another Site's authority.
 *
 * NO INVENTED BUSINESS INFORMATION. Classification, hours, time zones, exceptional hours and social identities exist only when an operator authored
 * them. There is no default classification, no time zone guessed from a locale, no "open 9–5" and no social handle derived from a domain name: each of
 * those would be the product asserting something about a business it was never told.
 */

/** The supported navigation compositions. The mode is preserved at every viewport width; only its presentation adapts. */
export const UNO_NAVIGATION_MODES = Object.freeze(["bar", "sidebar"] as const);
export type UnoNavigationMode = (typeof UNO_NAVIGATION_MODES)[number];

/**
 * Where a `bar` composition places its one persistent navigation landmark (`WO-STD-008a`, ADR-004).
 *
 * `top` puts the landmark directly below the header; `bottom` keeps the reference's foot-of-window bar with its reserved clearance. An
 * omitted declaration means `bottom`, which is the compatibility default every declaration written before this key existed asked for. A
 * `sidebar` Site ignores the placement entirely: it renders the rail, and returning to `bar` restores whatever this Site authored.
 */
export const UNO_BAR_POSITIONS = Object.freeze(["top", "bottom"] as const);
export type UnoBarPosition = (typeof UNO_BAR_POSITIONS)[number];

/** Whether a value is one of the two bar placements. */
export function isUnoBarPosition(value: unknown): value is UnoBarPosition {
  return typeof value === "string" && (UNO_BAR_POSITIONS as readonly string[]).includes(value);
}

/**
 * Validate the optional authored `barPosition`.
 *
 * `undefined` is the compatibility case and returns `null`: the Site authored no placement, so the document default (`bottom`) applies.
 * A present value that is not one of the two placements refuses the Site entry rather than silently rendering the default.
 */
export function readUnoBarPosition(value: unknown): UnoBarPosition | null | UnoShellRefusal {
  if (value === undefined) return null;
  if (!isUnoBarPosition(value)) return "presentation:shell-invalid";
  return value;
}

/**
 * The three placements a visitor may choose (`OWNER-LIVE-03` §3).
 *
 * WHY THREE VALUES AND NOT TWO. A composition (`bar`/`sidebar`) answers *which landmark* a Site renders; a placement answers *where*. The
 * menu-location chooser chooses both at once — the sidebar, the menu bar below the header, and the menu bar at the foot of the window —
 * because those are the three presentations a visitor actually recognises. The stored cookie therefore carries a **presentation**, while
 * the authored declaration keeps its own two keys (`mode` and `barPosition`), so every existing declaration stays valid and every existing
 * saved value (`bar`, `sidebar`) keeps its meaning.
 */
export const UNO_MENU_LOCATIONS = Object.freeze(["sidebar", "bar-top", "bar-bottom"] as const);
export type UnoMenuLocation = (typeof UNO_MENU_LOCATIONS)[number];

/** Whether a value is one of the three menu locations. */
export function isUnoMenuLocation(value: unknown): value is UnoMenuLocation {
  return typeof value === "string" && (UNO_MENU_LOCATIONS as readonly string[]).includes(value);
}

/**
 * The placement a Site authored, as the presentation it means.
 *
 * A `sidebar` Site authored the rail. A `bar` Site authored a top or bottom menu bar, and an omitted `barPosition` keeps the historical
 * bottom default. Nothing is guessed beyond that default: the value is a statement of the two declaration keys the Site actually wrote.
 */
export function unoAuthoredMenuLocation(input: {
  readonly mode: UnoNavigationMode | null;
  readonly barPosition: UnoBarPosition | null;
}): UnoMenuLocation {
  if (input.mode === "sidebar") return "sidebar";
  return input.barPosition === "top" ? "bar-top" : "bar-bottom";
}

/**
 * The menu location this document presents (`OWNER-LIVE-03` §3): a saved choice the Site offered, otherwise **Top**.
 *
 * `stored` is the raw cookie value. Three rules, in order:
 *
 * 1. A Site that offers no chooser presents exactly what it authored, whatever a browser arrives with — a saved value can never take effect on a
 *    Site that never asked, and the route that records choices refuses there.
 * 2. On a Site that does offer the chooser, one of the three locations is honoured as saved.
 * 3. The legacy `bar` token is interpreted through the Site's **own** authored placement (and its existing `bottom` default), so a visitor who
 *    saved the old composition keeps the placement that Site actually authored rather than being collapsed onto one they did not choose; a
 *    legacy `sidebar` is one of the three current values and is honoured by rule 2.
 *
 * The fallback is **Top**, not the authored placement: a fresh visitor on a chooser-enabled Site meets the menu bar below the header, and an
 * absent, empty or unrecognised value can only ever reach that same safe state. Bottom remains reachable in one explicit choice, and every
 * declaration written before the chooser existed keeps its authored presentation through rule 1.
 */
export function unoResolveMenuLocation(
  plan: {
    readonly mode: UnoNavigationMode | null;
    readonly barPosition: UnoBarPosition | null;
    readonly navigationChooser: boolean;
  },
  stored: string | null | undefined,
): UnoMenuLocation {
  if (!plan.navigationChooser) return unoAuthoredMenuLocation(plan);
  if (isUnoMenuLocation(stored)) return stored;
  if (stored === "bar") return plan.barPosition === "top" ? "bar-top" : "bar-bottom";
  return "bar-top";
}

/** The document widths a Site may author. `narrow` is a reading column; `wide` is a full shell. */
export const UNO_LAYOUTS = Object.freeze(["narrow", "wide"] as const);
export type UnoLayout = (typeof UNO_LAYOUTS)[number];

/**
 * The reading-width preference's own name (`OWNER-LIVE-05`).
 *
 * Declared here — beside the vocabulary it holds — so the route that writes it and the layout, shell and footer that read it cannot
 * drift into two spellings. It is read only at the edge: `layout.tsx` decides the document attribute and the shell states the effective
 * choice; no Page ever reads it.
 */
export const UNO_LAYOUT_COOKIE = "uno-layout";

/**
 * The width this document presents, and the choice the footer control states (`OWNER-LIVE-05` AC1).
 *
 * TWO FACTS, ONE ANSWER. `document` is the visitor's override for the `<html>` element: a valid saved `narrow`/`wide` on a Site that
 * declared a width, and `null` when there is no override — an absent cookie, an unrecognised value, or a Site that authored no width
 * at all — so the Site's own declaration stays the document's default. `choice` is what the server-rendered control shows: the effective
 * width, or `null` where the Site offers no control, which is exactly when the footer omits the dropdown and the route refuses a write.
 */
export function unoResolveLayout(
  authored: UnoLayout | null,
  stored: string | null | undefined,
): { readonly document: UnoLayout | null; readonly choice: UnoLayout | null } {
  if (authored === null) return { document: null, choice: null };
  if (stored === "narrow" || stored === "wide") return { document: stored, choice: stored };
  return { document: null, choice: authored };
}

/**
 * The two presentations of the navigation rail (`UX-01`).
 *
 * `compact` is the canonical state: the rail is present at every width but shows only the destination mark, so the reading column keeps the space. `expanded`
 * shows the authored label beside the mark. This is a **presentation preference the visitor owns** — it is never a second navigation mode, never changes which
 * destinations exist, and never reaches a Page: the shell reads it, and the document's own markup is identical either way.
 */
export const UNO_RAIL_STATES = Object.freeze(["compact", "expanded"] as const);
export type UnoRailState = (typeof UNO_RAIL_STATES)[number];

/** Whether a value is one of the two rail presentations (never a free-form name). */
export function isUnoRailState(value: unknown): value is UnoRailState {
  return typeof value === "string" && (UNO_RAIL_STATES as readonly string[]).includes(value);
}

/** Whether a value is a navigation composition this product implements. */
export function isUnoNavigationMode(value: unknown): value is UnoNavigationMode {
  return typeof value === "string" && (UNO_NAVIGATION_MODES as readonly string[]).includes(value);
}

/**
 * The two first-party cookies the shell reads for presentation (`UX-01`, `UX-03`, `UX-05`).
 *
 * ONE NAME, ONE READER PER PREFERENCE. These are declared here — beside the vocabulary they hold — so the address that writes a cookie and the shell that reads
 * it cannot drift into two spellings. Neither is ever read by a Page's own content: the composition and the rail state are shell presentation, so a Page's
 * title, body, canonical, metadata and structured data are the same document for every visitor.
 */
export const UNO_RAIL_COOKIE = "uno-rail";

/** The composition preference's own name, beside the rail's for the same reason. */
export const UNO_NAVIGATION_COOKIE = "uno-nav";

/**
 * The colour-scheme preference's own name (`OWNER-LIVE-03` §4).
 *
 * Declared beside the other two so the route that writes it and the layout and shell that read it cannot drift into two spellings. It is read only at
 * the edge (`layout.tsx` decides the document attribute; the shell states the effective choice), never by a Page.
 */
export const UNO_THEME_COOKIE = "uno-theme";

/**
 * Whether this Site offers its visitor a composition at all (`UX-05`).
 *
 * THE ROUTE ASKS, the route does not assume. `POST /uno-nav/<mode>/<path>` exists to record a choice the Site offered; a Site that authored one composition
 * and no chooser offered nothing, so an address that recorded a choice there would be storing a preference the product will never honour — and, worse, one
 * that would silently take effect if the Site ever enabled the chooser later, on behalf of a visitor who never made it.
 */
export function unoCompositionChoiceOffered(plan: { readonly navigationChooser: boolean }): boolean {
  return plan.navigationChooser;
}

/**
 * Whether a rail can appear at all on this Site (`UX-01`).
 *
 * The rail's disclosure is the visitor's own, but it is only *meaningful* where a rail can exist: a Site that publishes the bar and no chooser shows no rail
 * at any width, so `POST /uno-rail/<state>/<path>` has nothing to record there and refuses instead of leaving a dormant cookie behind.
 */
export function unoRailChoiceOffered(plan: {
  readonly mode: 'bar' | 'sidebar' | null;
  readonly navigationChooser: boolean;
}): boolean {
  return plan.navigationChooser || plan.mode === 'sidebar';
}


/**
 * The optional visitor navigation-composition choice (`UX-05`).
 *
 * Absent means **disabled**, which is the compatibility case: an existing declaration keeps exactly the composition it authored, and nothing offers the visitor a
 * way to change it. `true` lets the visitor pick between the same `bar` and `sidebar` compositions the platform already renders; the authored `mode` stays the
 * default for a visitor who has expressed no choice. There is deliberately no third value and no "auto" mode: a composition is a decision, not a hint.
 */
export function readUnoNavigationChooser(value: unknown): boolean | UnoShellRefusal {
  if (value === undefined) return false;
  if (typeof value !== "boolean") return "presentation:shell-invalid";
  return value;
}

/** The colour schemes. `auto` follows the visitor's own preference and offers a control; a fixed scheme offers none. */
export const UNO_THEMES = Object.freeze(["light", "dark", "auto"] as const);
export type UnoTheme = (typeof UNO_THEMES)[number];

/** Whether a value is one of the three colour schemes. */
export function isUnoTheme(value: unknown): value is UnoTheme {
  return typeof value === "string" && (UNO_THEMES as readonly string[]).includes(value);
}

/**
 * Whether this Site offers the display chooser (`OWNER-LIVE-03` §4).
 *
 * Only an `auto` Site leaves the scheme to the visitor. A Site that authored `light` or `dark` is fixed: it publishes no control, records no
 * choice, and its document keeps the declared scheme whatever cookie a browser arrives with.
 */
export function unoThemeChoiceOffered(authored: UnoTheme | null): boolean {
  return authored === "auto";
}

/**
 * The scheme this document presents, and the choice the server-rendered control states.
 *
 * TWO FACTS, ONE ANSWER. `document` is what the `<html>` element declares: a fixed authored scheme always wins (a saved cookie cannot override an
 * author's decision), a saved `light`/`dark` wins on an `auto` Site, and `null` means "no override" so the stylesheet's own
 * `prefers-color-scheme` rule answers the visitor's operating system — and keeps answering it when that system setting changes while the
 * document is open. `choice` is what the control shows: the effective scheme, with `auto` naming the System option explicitly.
 */
export function unoResolveTheme(
  authored: UnoTheme | null,
  stored: string | null | undefined,
): { readonly document: "light" | "dark" | null; readonly choice: UnoTheme } {
  if (authored === "light" || authored === "dark") return { document: authored, choice: authored };
  // A Site that authored **no** scheme offers no control (`unoThemeChoiceOffered(null)` is false), so a value saved on some other Site can never
  // repaint it. It follows the operating system exactly as `auto` does: no document override and `auto` as the stated choice.
  if (authored !== "auto") return { document: null, choice: "auto" };
  if (stored === "light" || stored === "dark") return { document: stored, choice: stored };
  return { document: null, choice: "auto" };
}

/** The closed business classifications an owner may state. Nothing is inferred when none is authored. */
export const UNO_BUSINESS_CLASSIFICATIONS = Object.freeze(["Organization", "LocalBusiness", "OnlineBusiness"] as const);
export type UnoBusinessClassification = (typeof UNO_BUSINESS_CLASSIFICATIONS)[number];

/** The closed set of social networks a Site may name. A link to anything else is an unclassified destination and is refused. */
export const UNO_SOCIAL_NETWORKS = Object.freeze(["github", "linkedin", "mastodon", "instagram", "youtube"] as const);
export type UnoSocialNetwork = (typeof UNO_SOCIAL_NETWORKS)[number];

/**
 * The surfaces an authored business section may appear on (`F6`).
 *
 * `panel` is the visible footer block; `structuredData` is the machine-readable graph, which is harvested, mirrored and re-published by
 * machines a visitor never sees. They are separate grants for the same reason a place's are: a fact a visitor can read on the page is not
 * therefore a fact the owner authorized a crawler to quote. `panel` is the default because it is the surface the declaration visibly is;
 * a machine-readable claim always has to be asked for.
 */
export const UNO_BUSINESS_SURFACES = Object.freeze(["panel", "structuredData"] as const);
export type UnoBusinessSurface = (typeof UNO_BUSINESS_SURFACES)[number];

/**
 * The one branding zone a declaration may name (`F6`).
 *
 * A brand asset lives in exactly one owned directory, so the zone token is the ownership qualification rather than decoration: a
 * declaration that names another owner's zone is refused outright instead of being silently resolved from the one directory this
 * product serves. Nothing is inferred from the token — it is compared, never concatenated into a path.
 */
export const UNO_BRAND_ZONE = "brand";

/** One branding asset: an owned-media zone and a path inside it. Confinement and existence are proved when it is resolved. */
export interface UnoBrandAsset {
  readonly zone: string;
  readonly path: string;
}

/** The branding of one Site. Each slot is independent: a header logo without a footer logo is a complete declaration. */
export interface UnoBranding {
  readonly header: UnoBrandAsset | null;
  readonly footer: UnoBrandAsset | null;
  readonly icon: UnoBrandAsset | null;
}

/** One opening-hours declaration: whole days, and a local time range authored as `HH:MM` in the Site's declared zone. */
export interface UnoBusinessHours {
  readonly days: readonly number[];
  readonly opens: string;
  readonly closes: string;
}

/** One exceptional day: closed, or different hours, and optionally the reason an owner chose to state. */
export interface UnoBusinessException {
  readonly date: string;
  readonly closed: boolean;
  readonly opens: string | null;
  readonly closes: string | null;
  readonly note: string | null;
}

/** One social identity: a declared network and the address the owner published. */
export interface UnoSocialIdentity {
  readonly network: UnoSocialNetwork;
  readonly href: string;
}

/** The business information an owner stated. Every field is optional; none is derived. */
export interface UnoBusiness {
  readonly classification: UnoBusinessClassification | null;
  readonly timeZone: string | null;
  readonly hours: readonly UnoBusinessHours[];
  readonly exceptional: readonly UnoBusinessException[];
  readonly social: readonly UnoSocialIdentity[];
  /**
   * The surfaces this section was granted to (`F6`). Always present: an omitted `expose` means `["panel"]`, which is exactly what the
   * declaration visibly is. A machine-readable projection is only ever built from a declaration that names `structuredData`.
   */
  readonly expose: readonly UnoBusinessSurface[];
}

/** One footer link set, with an optional authored accessible name. */
export interface UnoFooterNavigation {
  readonly ariaLabel?: string;
  readonly items: readonly UnoFooterItem[];
}

/** One footer reference: a Page id, with optional authored labels keyed by authored locale tag. */
export interface UnoFooterItem {
  readonly pageId: string;
  readonly labels: Readonly<Record<string, string>>;
}

/** The footer of one Site: its own navigation, its legal-document links, and whether the governed contact facts are shown. */
export interface UnoFooter {
  readonly navigation: UnoFooterNavigation | null;
  readonly legal: UnoFooterNavigation | null;
  readonly contact: boolean;
}

/** The shell composition of one Site, as declared. Every value is the authored one; nothing is defaulted here. */
/**
 * One optional, authored return path (`M1`).
 *
 * WHAT IT IS. A labelled document link to an address **outside** this Site — the demonstration deployment's own project
 * introduction at `/`. It is a presentation statement, not a publication one: it creates no Page, no route, no navigation
 * entry and no destination eligibility, and it is never derived from a Page id, a label or the current address.
 *
 * WHY IT IS OPTIONAL. The link is meaningful only where an installation publishes a gateway beside its Sites (the Uno
 * demonstration deployment does). An adopter who authors nothing keeps exactly the shell it had, so this is never a
 * compulsory product feature and never an inferred one.
 *
 * WHY THE HREF IS A ROOT-RELATIVE PATH. The target is the installation root, which belongs to no Site and therefore has no
 * Site prefix to build from. Only a single leading `/` with plain path segments is admitted: no scheme, no authority
 * (`//host`), no backslash, no query, fragment, traversal, percent-encoding or whitespace, and no `_` segment, so the value
 * can never be laundered into a cross-origin navigation or a filesystem escape.
 */
export interface UnoReturnLink {
  readonly href: string;
  readonly label: string;
}

/** A return path is a root-relative path of at most eight lowercase content-slug segments, or exactly `/`. */
const UNO_RETURN_LINK_SEGMENT = /^[a-z0-9][a-z0-9-]{0,63}$/u;

/** The declared bytes ceiling for one authored return href. */
const UNO_RETURN_LINK_MAX_LENGTH = 160;

/**
 * Validate the optional return link.
 *
 * `null` (omitted) is the compatibility case: no link is rendered. A present but malformed declaration refuses the whole
 * Site entry, for the same reason a malformed navigation does — a half-read shell would show a link nobody authored.
 */
export function readUnoReturnLink(value: unknown): UnoReturnLink | null | UnoShellRefusal {
  if (value === undefined) return null;
  if (typeof value !== "object" || value === null || Array.isArray(value)) return "presentation:shell-invalid";
  const record = value as Readonly<Record<string, unknown>>;
  const keys = Object.keys(record);
  if (keys.length !== 2 || !keys.includes("href") || !keys.includes("label")) return "presentation:shell-invalid";
  const href = record["href"];
  const label = record["label"];
  if (typeof href !== "string" || href.length === 0 || href.length > UNO_RETURN_LINK_MAX_LENGTH) {
    return "presentation:shell-invalid";
  }
  if (!isUnoReturnHref(href)) return "presentation:shell-invalid";
  if (!isUnoReturnLabel(label)) return "presentation:shell-invalid";
  return Object.freeze({ href, label });
}

/** One authored link label: non-blank, bounded in code points, and free of control characters. */
function isUnoReturnLabel(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (value.trim().length === 0) return false;
  if (/[\u0000-\u001f\u007f]/u.test(value)) return false;
  return [...value].length <= UNO_SHELL_LIMITS.returnLinkLabel;
}

/** Whether one authored href is the admitted root-relative path form. */
function isUnoReturnHref(href: string): boolean {
  if (href === "/") return true;
  if (!href.startsWith("/") || href.startsWith("//")) return false;
  if (href.includes("\\") || href.includes("?") || href.includes("#") || href.includes("%")) return false;
  const segments = href.slice(1).split("/");
  if (segments.length > 8) return false;
  for (const segment of segments) {
    if (!UNO_RETURN_LINK_SEGMENT.test(segment)) return false;
    if (segment.startsWith("_")) return false;
  }
  return true;
}

export interface UnoShellDeclaration {
  readonly navigationMode: UnoNavigationMode | null;
  readonly primaryActionPageId: string | null;
  readonly layout: UnoLayout | null;
  readonly theme: UnoTheme | null;
  readonly branding: UnoBranding | null;
  readonly footer: UnoFooter | null;
  readonly business: UnoBusiness | null;
  /** The optional authored return path (`M1`). `null` means the Site published none. */
  readonly returnLink: UnoReturnLink | null;
  /**
   * Whether the visitor may choose between the two compositions (`UX-05`). `false` — the compatibility default — keeps the authored composition fixed, which is
   * what every declaration written before this field existed asked for.
   */
  readonly navigationChooser: boolean;
  /**
   * `WO-STD-008a`: where a `bar` composition places its one persistent landmark, or `null` when the Site authored no placement and the
   * document default (`bottom`) applies. A `sidebar` Site ignores it; returning to `bar` restores the authored placement.
   */
  readonly barPosition: UnoBarPosition | null;
}


/** Declared bounds for the shell declarations. Each refuses rather than truncating; none is a ceiling on Sites or on authored locales. */
export const UNO_SHELL_LIMITS = Object.freeze({
  businessHours: 21,
  businessExceptions: 32,
  socialIdentities: 12,
  footerItems: 16,
  /** A **total** budget on authored footer labels across the file, not a per-item locale ceiling. */
  footerLabelEntries: 1024,
  labelLength: 64,
  noteLength: 160,
  /** `M1`: the authored label of the optional return path. It is a whole sentence, so it is bounded more generously than a
   * navigation label — and still bounded, because it is drawn in the header at every width. */
  returnLinkLabel: 96,
});

/** A closed refusal for one shell declaration. The envelope turns it into its own `presentation:*` reason. */
export type UnoShellRefusal =
  | "presentation:shell-invalid"
  | "presentation:asset-invalid"
  | "presentation:business-invalid"
  | "presentation:footer-invalid"
  /** `WO-STD-008`: a present per-Site `context` block the context contract refused. */
  | "presentation:context-invalid";

/** The closed vocabulary as frozen data, so a caller can assert membership without copying literals. */
export const UNO_SHELL_REFUSALS: readonly UnoShellRefusal[] = Object.freeze([
  "presentation:shell-invalid",
  "presentation:asset-invalid",
  "presentation:business-invalid",
  "presentation:footer-invalid",
  "presentation:context-invalid",
]);

/** One plain object check that refuses arrays and `null`. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Exact own keys, so an envelope can never carry a field nobody validated. */
function hasExactly(value: Record<string, unknown>, allowed: readonly string[], required: readonly string[]): boolean {
  for (const key of Object.keys(value)) if (!allowed.includes(key)) return false;
  for (const key of required) if (!(key in value)) return false;
  return true;
}

/** One token of a closed set. */
function isOneOf<T extends string>(set: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (set as readonly string[]).includes(value);
}

/** Bounded display text: the same rule the presentation envelope uses for an authored name. */
function isText(value: unknown, limit: number): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= limit &&
    value.trim() === value &&
    !/[\u0000-\u001f\u007f]/u.test(value)
  );
}

/** A lowercase identifier token: the same shape the manifest and the presentation use for a Page id. */
const ID = /^[a-z0-9][a-z0-9._-]{0,63}$/u;

/** An owned-media zone name: one lowercase token, so a path can never escape its zone by naming one. */
const ZONE = /^[a-z0-9][a-z0-9._-]{0,31}$/u;

/** A relative asset path: no scheme, no leading slash, no parent traversal, no backslash. */
const ASSET_PATH = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,255}$/u;

/** A local time of day, `HH:MM`, 00:00–23:59. */
const TIME = /^([01][0-9]|2[0-3]):[0-5][0-9]$/u;

/** A calendar date, `YYYY-MM-DD`. */
const DATE = /^[0-9]{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12][0-9]|3[01])$/u;

/** An IANA time-zone name: at least one segment, and no space, path or control character. */
const TIME_ZONE = /^[A-Za-z][A-Za-z0-9_+-]{0,63}(?:\/[A-Za-z0-9_+-]{1,63}){0,3}$/u;

/** One navigation mode, or `null` when the Site authored none. */
export function readUnoNavigationMode(value: unknown): UnoNavigationMode | UnoShellRefusal | null {
  if (value === undefined) return null;
  return isOneOf(UNO_NAVIGATION_MODES, value) ? value : "presentation:shell-invalid";
}

/** One layout, or `null` when the Site authored none. */
export function readUnoLayout(value: unknown): UnoLayout | UnoShellRefusal | null {
  if (value === undefined) return null;
  return isOneOf(UNO_LAYOUTS, value) ? value : "presentation:shell-invalid";
}

/** One colour scheme, or `null` when the Site authored none. */
export function readUnoTheme(value: unknown): UnoTheme | UnoShellRefusal | null {
  if (value === undefined) return null;
  return isOneOf(UNO_THEMES, value) ? value : "presentation:shell-invalid";
}

/** One authored Page id, or `null`. */

/** One authored label map: bounded keys, bounded values, and a total budget the caller accumulates. */
function readLabels(value: unknown): Readonly<Record<string, string>> | UnoShellRefusal {
  if (!isRecord(value)) return "presentation:footer-invalid";
  const labels: Record<string, string> = {};
  for (const [key, label] of Object.entries(value)) {
    if (!/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u.test(key)) return "presentation:footer-invalid";
    if (!isText(label, UNO_SHELL_LIMITS.labelLength)) return "presentation:footer-invalid";
    labels[key] = label;
  }
  return Object.freeze(labels);
}

/** One footer link set: Page references only, duplicate-free, and inside the declared rendering budget. */
function readFooterNavigation(value: unknown, budget: { labels: number }): UnoFooterNavigation | UnoShellRefusal {
  if (!isRecord(value)) return "presentation:footer-invalid";
  if (!hasExactly(value, ["ariaLabel", "items"], ["items"])) return "presentation:footer-invalid";
  let ariaLabel: string | undefined;
  if (value.ariaLabel !== undefined) {
    if (!isText(value.ariaLabel, UNO_SHELL_LIMITS.labelLength)) return "presentation:footer-invalid";
    ariaLabel = value.ariaLabel;
  }
  if (!Array.isArray(value.items) || value.items.length === 0) return "presentation:footer-invalid";
  if (value.items.length > UNO_SHELL_LIMITS.footerItems) return "presentation:footer-invalid";
  const items: UnoFooterItem[] = [];
  const seen = new Set<string>();
  for (const candidate of value.items) {
    if (!isRecord(candidate)) return "presentation:footer-invalid";
    if (!hasExactly(candidate, ["page", "labels"], ["page"])) return "presentation:footer-invalid";
    if (typeof candidate.page !== "string" || !ID.test(candidate.page)) return "presentation:footer-invalid";
    if (seen.has(candidate.page)) return "presentation:footer-invalid";
    seen.add(candidate.page);
    const labels = candidate.labels === undefined ? Object.freeze({}) : readLabels(candidate.labels);
    if (typeof labels === "string") return "presentation:footer-invalid";
    budget.labels += Object.keys(labels).length;
    if (budget.labels > UNO_SHELL_LIMITS.footerLabelEntries) return "presentation:footer-invalid";
    items.push(Object.freeze({ pageId: candidate.page, labels }));
  }
  return Object.freeze({ ...(ariaLabel === undefined ? {} : { ariaLabel }), items: Object.freeze(items) });
}

/** The optional footer envelope. */
export function readUnoFooter(value: unknown): UnoFooter | UnoShellRefusal | null {
  if (value === undefined) return null;
  if (!isRecord(value)) return "presentation:footer-invalid";
  if (!hasExactly(value, ["navigation", "legal", "contact"], [])) return "presentation:footer-invalid";
  const budget = { labels: 0 };
  const navigation = value.navigation === undefined ? null : readFooterNavigation(value.navigation, budget);
  if (typeof navigation === "string") return "presentation:footer-invalid";
  const legal = value.legal === undefined ? null : readFooterNavigation(value.legal, budget);
  if (typeof legal === "string") return "presentation:footer-invalid";
  let contact = false;
  if (value.contact !== undefined) {
    if (typeof value.contact !== "boolean") return "presentation:footer-invalid";
    contact = value.contact;
  }
  // A footer that shows nothing is not a footer: an empty shell would only add a landmark to skip past.
  if (navigation === null && legal === null && !contact) return "presentation:footer-invalid";
  return Object.freeze({ navigation, legal, contact });
}

/** One opening-hours row: one or more distinct weekdays, and an ordered local range. */
function readHours(value: unknown): UnoBusinessHours | UnoShellRefusal {
  if (!isRecord(value)) return "presentation:business-invalid";
  if (!hasExactly(value, ["days", "opens", "closes"], ["days", "opens", "closes"])) return "presentation:business-invalid";
  if (!Array.isArray(value.days) || value.days.length === 0 || value.days.length > 7) return "presentation:business-invalid";
  const days: number[] = [];
  for (const day of value.days) {
    if (typeof day !== "number" || !Number.isInteger(day) || day < 0 || day > 6) return "presentation:business-invalid";
    if (days.includes(day)) return "presentation:business-invalid";
    days.push(day);
  }
  if (typeof value.opens !== "string" || !TIME.test(value.opens)) return "presentation:business-invalid";
  if (typeof value.closes !== "string" || !TIME.test(value.closes)) return "presentation:business-invalid";
  if (value.opens >= value.closes) return "presentation:business-invalid";
  return Object.freeze({
    days: Object.freeze([...days].sort((left, right) => left - right)),
    opens: value.opens,
    closes: value.closes,
  });
}

/** One exceptional day: closed, or a different range; never both, and never neither. */
function readException(value: unknown): UnoBusinessException | UnoShellRefusal {
  if (!isRecord(value)) return "presentation:business-invalid";
  if (!hasExactly(value, ["date", "closed", "opens", "closes", "note"], ["date"])) return "presentation:business-invalid";
  if (typeof value.date !== "string" || !DATE.test(value.date)) return "presentation:business-invalid";
  if (value.closed !== undefined && typeof value.closed !== "boolean") return "presentation:business-invalid";
  const closed = value.closed === true;
  const hasRange = value.opens !== undefined || value.closes !== undefined;
  if (closed && hasRange) return "presentation:business-invalid";
  let opens: string | null = null;
  let closes: string | null = null;
  if (hasRange) {
    if (typeof value.opens !== "string" || !TIME.test(value.opens)) return "presentation:business-invalid";
    if (typeof value.closes !== "string" || !TIME.test(value.closes)) return "presentation:business-invalid";
    if (value.opens >= value.closes) return "presentation:business-invalid";
    opens = value.opens;
    closes = value.closes;
  } else if (!closed) {
    // An exception that is neither closed nor a range states nothing; refusing beats rendering an empty row.
    return "presentation:business-invalid";
  }
  let note: string | null = null;
  if (value.note !== undefined) {
    if (!isText(value.note, UNO_SHELL_LIMITS.noteLength)) return "presentation:business-invalid";
    note = value.note;
  }
  return Object.freeze({ date: value.date, closed, opens, closes, note });
}

/** One social identity: a declared network and an absolute `https` address with no credentials and no fragment. */
function readSocial(value: unknown): UnoSocialIdentity | UnoShellRefusal {
  if (!isRecord(value)) return "presentation:business-invalid";
  if (!hasExactly(value, ["network", "href"], ["network", "href"])) return "presentation:business-invalid";
  if (!isOneOf(UNO_SOCIAL_NETWORKS, value.network)) return "presentation:business-invalid";
  if (typeof value.href !== "string" || value.href.length > 512) return "presentation:business-invalid";
  let url: URL;
  try {
    url = new URL(value.href);
  } catch {
    return "presentation:business-invalid";
  }
  if (url.protocol !== "https:" || url.username !== "" || url.password !== "" || url.hash !== "") {
    return "presentation:business-invalid";
  }
  return Object.freeze({ network: value.network, href: url.toString() });
}

/** The optional business envelope. Every field states something an owner was told; none is derived from another. */
export function readUnoBusiness(value: unknown): UnoBusiness | UnoShellRefusal | null {
  if (value === undefined) return null;
  if (!isRecord(value)) return "presentation:business-invalid";
  if (!hasExactly(value, ["classification", "timeZone", "hours", "exceptional", "social", "expose"], [])) {
    return "presentation:business-invalid";
  }

  // `F6`: the machine-readable grant is authored, never assumed. Omitted means the visible panel only.
  let expose: readonly UnoBusinessSurface[] = Object.freeze(["panel"] as const);
  if (value.expose !== undefined) {
    if (!Array.isArray(value.expose) || value.expose.length === 0) return "presentation:business-invalid";
    const granted: UnoBusinessSurface[] = [];
    for (const candidate of value.expose) {
      if (!isOneOf(UNO_BUSINESS_SURFACES, candidate)) return "presentation:business-invalid";
      // A surface named twice states nothing twice; it is a malformed claim rather than a repetition to collapse.
      if (granted.includes(candidate)) return "presentation:business-invalid";
      granted.push(candidate);
    }
    expose = Object.freeze(granted);
  }

  let classification: UnoBusinessClassification | null = null;
  if (value.classification !== undefined) {
    if (!isOneOf(UNO_BUSINESS_CLASSIFICATIONS, value.classification)) return "presentation:business-invalid";
    classification = value.classification;
  }

  let timeZone: string | null = null;
  if (value.timeZone !== undefined) {
    if (typeof value.timeZone !== "string" || !TIME_ZONE.test(value.timeZone)) return "presentation:business-invalid";
    timeZone = value.timeZone;
  }

  const hours: UnoBusinessHours[] = [];
  if (value.hours !== undefined) {
    if (!Array.isArray(value.hours) || value.hours.length === 0) return "presentation:business-invalid";
    if (value.hours.length > UNO_SHELL_LIMITS.businessHours) return "presentation:business-invalid";
    const covered = new Set<number>();
    for (const candidate of value.hours) {
      const row = readHours(candidate);
      if (typeof row === "string") return "presentation:business-invalid";
      // Two rows for one weekday are two claims about the same day; neither may win silently.
      for (const day of row.days) {
        if (covered.has(day)) return "presentation:business-invalid";
        covered.add(day);
      }
      hours.push(row);
    }
    // Hours without a zone would be presented in a time the owner never stated, so the pair is required together.
    if (timeZone === null) return "presentation:business-invalid";
  }

  const exceptional: UnoBusinessException[] = [];
  if (value.exceptional !== undefined) {
    if (!Array.isArray(value.exceptional) || value.exceptional.length === 0) return "presentation:business-invalid";
    if (value.exceptional.length > UNO_SHELL_LIMITS.businessExceptions) return "presentation:business-invalid";
    const dates = new Set<string>();
    for (const candidate of value.exceptional) {
      const entry = readException(candidate);
      if (typeof entry === "string") return "presentation:business-invalid";
      if (dates.has(entry.date)) return "presentation:business-invalid";
      dates.add(entry.date);
      exceptional.push(entry);
    }
    if (timeZone === null) return "presentation:business-invalid";
  }

  const social: UnoSocialIdentity[] = [];
  if (value.social !== undefined) {
    if (!Array.isArray(value.social) || value.social.length === 0) return "presentation:business-invalid";
    if (value.social.length > UNO_SHELL_LIMITS.socialIdentities) return "presentation:business-invalid";
    const networks = new Set<string>();
    for (const candidate of value.social) {
      const identity = readSocial(candidate);
      if (typeof identity === "string") return "presentation:business-invalid";
      if (networks.has(identity.network)) return "presentation:business-invalid";
      networks.add(identity.network);
      social.push(identity);
    }
  }

  if (
    classification === null &&
    timeZone === null &&
    hours.length === 0 &&
    exceptional.length === 0 &&
    social.length === 0
  ) {
    return "presentation:business-invalid";
  }

  return Object.freeze({
    classification,
    timeZone,
    hours: Object.freeze([...hours].sort((left, right) => (left.days[0] ?? 0) - (right.days[0] ?? 0))),
    exceptional: Object.freeze([...exceptional].sort((left, right) => left.date.localeCompare(right.date))),
    social: Object.freeze(social),
    expose,
  });
}


export function readUnoPageReference(value: unknown): string | UnoShellRefusal | null {
  if (value === undefined) return null;
  if (typeof value !== "string" || !ID.test(value)) return "presentation:shell-invalid";
  return value;
}

/**
 * One branding asset: a zone that names nothing but a token, and a path that cannot leave it.
 *
 * Exported so the navigation contract (`uno-presentation.ts`) validates an authored navigation-artwork reference with the *same* reader the
 * branding slots use — one confined asset policy, asked once, never a second opinion about what a brand-zone file reference is.
 */
export function readUnoBrandAsset(value: unknown): UnoBrandAsset | UnoShellRefusal {
  if (!isRecord(value)) return "presentation:asset-invalid";
  if (!hasExactly(value, ["zone", "path"], ["zone", "path"])) return "presentation:asset-invalid";
  const { zone, path } = value;
  if (typeof zone !== "string" || !ZONE.test(zone)) return "presentation:asset-invalid";
  // `F6`: the zone is the ownership qualification, not a label. A declaration naming another owner's zone is refused rather than
  // resolved out of the one directory branding is served from.
  if (zone !== UNO_BRAND_ZONE) return "presentation:asset-invalid";
  if (typeof path !== "string" || !ASSET_PATH.test(path)) return "presentation:asset-invalid";
  // `F6`: the brand zone is one flat directory, so a declared name is a file name in it. A nested name is refused here rather than being accepted
  // and then silently rendered as the wordmark, which would make an authoring mistake look like an installation that authored no artwork.
  if (path.includes("/") || path.includes("//") || path.includes("..") || path.includes("\\")) return "presentation:asset-invalid";
  return Object.freeze({ zone, path });
}

/** The optional branding envelope. */
export function readUnoBranding(value: unknown): UnoBranding | UnoShellRefusal | null {
  if (value === undefined) return null;
  if (!isRecord(value)) return "presentation:asset-invalid";
  if (!hasExactly(value, ["header", "footer", "icon"], [])) return "presentation:asset-invalid";
  const slots: { header: UnoBrandAsset | null; footer: UnoBrandAsset | null; icon: UnoBrandAsset | null } = {
    header: null,
    footer: null,
    icon: null,
  };
  for (const slot of ["header", "footer", "icon"] as const) {
    const declared = value[slot];
    if (declared === undefined) continue;
    const read = readUnoBrandAsset(declared);
    if (typeof read === "string") return read;
    slots[slot] = read;
  }
  return Object.freeze(slots);
}

/**
 * One **navigation artwork reference** (`WO-STD-008a`): either the shared confined-asset declaration (`{zone, path}`, exactly what a
 * branding slot is) or its flat file-name shorthand — a single file inside the one brand zone this product serves.
 *
 * WHY THE SHORTHAND. The zone is not a choice: `readUnoBrandAsset` admits exactly one (`UNO_BRAND_ZONE`), so a bare flat name names the
 * same declaration, normalised here to the same frozen `UnoBrandAsset`. Both spellings pass through the same confined reader at
 * resolution and neither can express markup, a URL, a nested path or another owner's zone — a bare name that the reader cannot prove is
 * simply not served, falling back to the drawn glyph. The shorthand exists because the committed presentation has a declared byte
 * budget (`UNO_SOURCE_LIMITS.configBytes`), and repeating the zone token on every demo destination is what would exceed it.
 */
export function readUnoBrandAssetReference(value: unknown): UnoBrandAsset | UnoShellRefusal {
  if (typeof value === "string") {
    // Flat, lower-case and bounded exactly like the reader's own file-name policy; `..`, slashes and an empty name are refused here.
    if (!/^[a-z0-9][a-z0-9._-]{0,63}$/u.test(value)) return "presentation:asset-invalid";
    if (value.includes("..")) return "presentation:asset-invalid";
    return Object.freeze({ zone: UNO_BRAND_ZONE, path: value });
  }
  return readUnoBrandAsset(value);
}

/**
 * One Site's authored navigation **toggle** artwork (`WO-STD-008a`).
 *
 * The rail's disclosure control offers to open the rail while it is closed and to close it while it is open, so its artwork is authored as
 * a pair: `open` is drawn in the closed state and `close` in the open state. Each slot is a navigation artwork reference validated by the
 * same reader as the branding slots — never SVG markup, a remote URL or a name derived from a label. A slot the Site omitted stays
 * `null` and the shell falls back to its own drawn chevron, exactly as it did before this declaration existed.
 */
export interface UnoNavigationToggleArtwork {
  readonly open: UnoBrandAsset | null;
  readonly close: UnoBrandAsset | null;
}

/**
 * Validate the optional authored navigation toggle artwork pair.
 *
 * `undefined` returns `null` (the compatibility case: no authored toggle artwork). A present but empty, malformed or unknown-key object
 * refuses the declaration, because an empty artwork object would look like a working declaration while rendering the fallback.
 */
export function readUnoNavigationToggleArtwork(value: unknown): UnoNavigationToggleArtwork | null | UnoShellRefusal {
  if (value === undefined) return null;
  if (!isRecord(value)) return "presentation:asset-invalid";
  if (!hasExactly(value, ["open", "close"], [])) return "presentation:asset-invalid";
  let open: UnoBrandAsset | null = null;
  if (value.open !== undefined) {
    const read = readUnoBrandAssetReference(value.open);
    if (typeof read === "string") return "presentation:asset-invalid";
    open = read;
  }
  let close: UnoBrandAsset | null = null;
  if (value.close !== undefined) {
    const read = readUnoBrandAssetReference(value.close);
    if (typeof read === "string") return "presentation:asset-invalid";
    close = read;
  }
  // An authored pair with neither state names nothing this product can draw; refuse it rather than pretending it declared artwork.
  if (open === null && close === null) return "presentation:asset-invalid";
  return Object.freeze({ open, close });
}

/** One governed public contact fact, already resolved to a safe `href` and labelled by its owner (`F5`). */
export interface UnoShellContactFact {
  readonly href: string;
  readonly label: string;
  readonly text: string;
}

/**
 * One authorized public location, as the shell renders it (`F5`).
 *
 * `lines` holds the address lines a visitor reads, in order, with no line invented for a field the owner did not state; `directions` is the configured
 * provider's destination, or `null` where the owner granted none. The shape lives here, in the presentation contract, because both the reader that produces
 * it and the shell that renders it must agree on it without either importing the other.
 */
export interface UnoShellLocation {
  /** The authored place id. Used as a render key, never as a destination. */
  readonly id: string;
  readonly lines: readonly string[];
  readonly directions: string | null;
}

/**
 * The four selectors an authored `context` block may show or hide (`WO-STD-008` §7.5).
 *
 * The vocabulary is closed because it names the DOM: a selector this product does not render cannot be hidden, and a misspelt key would
 * otherwise look like a working override while changing nothing.
 */
export const UNO_CONTEXT_SELECTOR_KEYS = Object.freeze(["facet", "site", "page", "language"] as const);
export type UnoContextSelectorKey = (typeof UNO_CONTEXT_SELECTOR_KEYS)[number];

/** The resolved visibility of the four selectors. `true` means visible. */
export interface UnoContextVisibility {
  readonly facet: boolean;
  readonly site: boolean;
  readonly page: boolean;
  readonly language: boolean;
}

/** Every selector visible: the compatibility answer, and the answer for anything unrecognised. */
export const UNO_CONTEXT_ALL_VISIBLE: UnoContextVisibility = Object.freeze({
  facet: true,
  site: true,
  page: true,
  language: true,
});

/**
 * Validate one authored visibility object.
 *
 * `WO-STD-008` §7.5 fixes the rule: **an unset or unrecognised value means visible.** Visibility is presentation only — it never publishes,
 * unpublishes, resets a selection or suppresses a descendant — so a partly wrong block must degrade to "show the control", never refuse the
 * Site and never hide a destination the visitor still needs. Only the literal `false` hides, and a non-object yields the all-visible default.
 */
export function readUnoContextVisibility(value: unknown): UnoContextVisibility {
  if (!isRecord(value)) return UNO_CONTEXT_ALL_VISIBLE;
  return Object.freeze({
    facet: value.facet !== false,
    site: value.site !== false,
    page: value.page !== false,
    language: value.language !== false,
  });
}

/** One per-Page override: the selectors this Page hides or shows. */
export interface UnoContextPageDeclaration {
  readonly selectors: UnoContextVisibility | null;
}

/**
 * The per-Site demonstration context (`WO-STD-008` §7.4–§7.6).
 *
 * Every field is optional and every one is authored presentation data: a `notice` keyed by locale, default selector visibility, per-Page
 * overrides and the authored counterpart groups. Nothing here can publish, bind, redirect or translate, and a Site that authors none of it
 * renders exactly the shell it rendered before — no notice, no empty wrapper, no selector row.
 */
export interface UnoSiteContextDeclaration {
  /** The authored demonstration notice, keyed by locale tag. Absent means this Site shows no notice at all. */
  readonly notice: Readonly<Record<string, string>> | null;
  /** The default visibility of the four selectors on this Site. `null` means the file stated none, which is all visible. */
  readonly selectors: UnoContextVisibility | null;
  /** Per-Page overrides, keyed by Page id. A Page named here but not published contributes nothing. */
  readonly pages: Readonly<Record<string, UnoContextPageDeclaration>>;
  /**
   * The authored counterpart groups, keyed by Page id (`WO-STD-008` §7.4). Two Pages in different Sites share a group when they carry the
   * same authored name; the product never derives a counterpart from a slug, a title or an index.
   */
  readonly pageGroups: Readonly<Record<string, string>>;
}



/** One authored locale-keyed text map: at least one entry, locale tags of the accepted shape, bounded display text. */
function readContextTextMap(value: unknown, limit: number): Readonly<Record<string, string>> | UnoShellRefusal {
  if (!isRecord(value)) return "presentation:context-invalid";
  const entries = Object.entries(value);
  if (entries.length === 0) return "presentation:context-invalid";
  const texts: Record<string, string> = {};
  for (const [localeTag, text] of entries) {
    if (!/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u.test(localeTag)) return "presentation:context-invalid";
    if (!isText(text, limit)) return "presentation:context-invalid";
    texts[localeTag] = text;
  }
  return Object.freeze(texts);
}

/** One per-Page override envelope: only `selectors`, whose value is read by the lenient visibility rule. */
function readContextPage(value: unknown): UnoContextPageDeclaration | UnoShellRefusal {
  if (!isRecord(value)) return "presentation:context-invalid";
  if (!hasExactly(value, ["selectors"], [])) return "presentation:context-invalid";
  if (value.selectors === undefined) return Object.freeze({ selectors: null });
  if (!isRecord(value.selectors)) return "presentation:context-invalid";
  return Object.freeze({ selectors: readUnoContextVisibility(value.selectors) });
}

/**
 * Validate the optional per-Site `context` block.
 *
 * `undefined` is the compatibility case and returns `null`: a Site that authored no context renders exactly as it did before this contract
 * existed. A present but malformed block refuses the Site entry, for the same reason a malformed footer does — a half-read context would show
 * one Site's notice under another Site's authority, or hide a control its author never hid.
 */
export function readUnoSiteContext(value: unknown): UnoSiteContextDeclaration | UnoShellRefusal | null {
  if (value === undefined) return null;
  if (!isRecord(value)) return "presentation:context-invalid";
  if (!hasExactly(value, ["notice", "selectors", "pages", "pageGroups"], [])) return "presentation:context-invalid";

  let notice: Readonly<Record<string, string>> | null = null;
  if (value.notice !== undefined) {
    const read = readContextTextMap(value.notice, UNO_SHELL_LIMITS.noteLength);
    if (typeof read === "string") return read;
    notice = read;
  }

  let selectors: UnoContextVisibility | null = null;
  if (value.selectors !== undefined) {
    if (!isRecord(value.selectors)) return "presentation:context-invalid";
    selectors = readUnoContextVisibility(value.selectors);
  }

  const pages: Record<string, UnoContextPageDeclaration> = {};
  if (value.pages !== undefined) {
    if (!isRecord(value.pages)) return "presentation:context-invalid";
    for (const [pageId, declaration] of Object.entries(value.pages)) {
      if (!ID.test(pageId)) return "presentation:context-invalid";
      const read = readContextPage(declaration);
      if (typeof read === "string") return read;
      pages[pageId] = read;
    }
  }

  const pageGroups: Record<string, string> = {};
  if (value.pageGroups !== undefined) {
    if (!isRecord(value.pageGroups)) return "presentation:context-invalid";
    for (const [pageId, group] of Object.entries(value.pageGroups)) {
      if (!ID.test(pageId)) return "presentation:context-invalid";
      if (!isText(group, UNO_SHELL_LIMITS.labelLength)) return "presentation:context-invalid";
      pageGroups[pageId] = group;
    }
  }

  return Object.freeze({
    notice,
    selectors,
    pages: Object.freeze(pages),
    pageGroups: Object.freeze(pageGroups),
  });
}
