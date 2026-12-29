/**
 * Foundation Uno — the presentation shell: header, body column and footer (`F5`).
 *
 * WHAT THIS IS. Inert server components. They render the composition one Site declared — the brand, the navigation in the authored mode, the language and
 * colour-scheme controls, the independent primary action, the footer's link sets, the governed contact facts and the business information the owner stated
 * — and they render nothing they were not given.
 *
 * WHAT IT IS NOT. It holds no publication authority: every link it draws was resolved from an **accepted public Page** of this Site in this locale by the
 * planner, so an unpublished, unlisted or foreign Page is simply absent. It reads no file, no environment and no clock, and it contains no client
 * boundary: the header and footer are part of the document, and the only script in the product stays the interaction island.
 *
 * PRESENTATION, NOT SUBSTITUTION. The navigation mode is a data attribute, not a different architecture per width: a `sidebar` stays a vertical list at
 * every viewport and only its placement adapts, and a `bar` stays a horizontal row that wraps.
 *
 * PREFERENCES ARE SUBMITTED, NEVER CRAWLED. The language, scheme and width controls are `<form method="post">` submissions, because a preference is
 * state: a link a prefetcher or a crawler could follow must never record one. They need no script and carry no storage of their own.
 *
 * FALLBACKS ARE SILENT AND HONEST. A branding asset the reader could not find renders the wordmark instead of a broken image; a Site with no footer
 * renders no footer landmark; business information exists only as authored.
 */
import Image from "next/image";
import type { ReactNode } from "react";

import type {
  UnoSiteFooterPlan,
  UnoSiteNavigationBrand,
  UnoSiteNavigationEntry,
} from "../application/plan-uno-site-navigation";
import type { UnoSiteLanguageEntry } from "../application/plan-uno-language-options";
import type { UnoContextOption, UnoContextOrderedSelectorKey, UnoContextSelectorPlan } from "../application/plan-uno-context-choices";
import type { UnoNavigationIcon } from "../core/efs/uno-navigation-icon";
import type {
  UnoBarPosition,
  UnoBusiness,
  UnoLayout,
  UnoMenuLocation,
  UnoShellContactFact,
  UnoShellLocation,
  UnoTheme,
} from "../core/efs/uno-presentation-shell";
import type { UnoDictionary } from "../core/i18n/uno-dictionary";
import { UnoLanguageSelector } from "./uno-language-selector";

/** One resolved branding slot: a servable `src`, or `null` when the declared file was not there. */
export interface UnoSiteBrandMark {
  readonly src: string;
}

/**
 * The footer's brand slot (`F6`).
 *
 * `declared` is the Site's own statement that it wants a mark here; `mark` is that mark once the confined reader proved the file exists. A
 * declared slot whose file is missing renders the Site's name as a wordmark — the same honest fallback the header uses — and a slot the Site
 * never declared renders nothing at all, so an installation without footer artwork does not grow a second copy of its name.
 */
export interface UnoSiteFooterBrand {
  readonly declared: boolean;
  readonly mark: UnoSiteBrandMark | null;
  readonly name: string | null;
}

/** The colour scheme the document is currently presenting. */
export type UnoSiteThemeValue = "light" | "dark" | "auto";

/** What the header was given, all of it already planned and already resolved. */
export interface UnoSiteHeaderProps {
  readonly action: UnoSiteNavigationEntry | null;
  readonly brand: UnoSiteNavigationBrand | null;
  readonly brandMark: UnoSiteBrandMark | null;
  readonly choiceHrefOf: (localeTag: string) => string;
  readonly copy: UnoDictionary;
  readonly currentLocaleTag: string;
  readonly languages: readonly UnoSiteLanguageEntry[];
  readonly mode: "bar" | "sidebar" | null;
  readonly preferredLocaleTag: string | null;
  /** `M1`: the optional authored return path to the installation's own introduction, or `null` when the Site published none. */
  readonly returnLink: { readonly href: string; readonly label: string } | null;
  /**
   * `WO-STD-008`: the four proved context selectors — Facet, Site, Page and Language — in that order, or `null` when this installation authored
   * no context inventory. The row sits in the controls region and before every other control, because it chooses the whole context rather than a
   * destination inside it, and it precedes the navigation landmark that follows the header.
   */
  readonly context: readonly UnoContextSelectorPlan[] | null;
  readonly theme: UnoTheme | null;
}

/** The brand: a link when the home Page is eligible, a paragraph when it is not, and never an empty anchor. */
function Brand({ brand, mark }: { readonly brand: UnoSiteNavigationBrand; readonly mark: UnoSiteBrandMark | null }) {
  const content = (
    <>
      {/* An authored, confined asset. It is decorative *because* the name beside it is the label, so the mark never becomes an unnamed image. */}
      {mark === null ? null : (
        // The same pipeline the demonstration page uses for its mark: a fixed intrinsic size, nothing optimised at request time, no remote loader.
        <Image alt="" aria-hidden="true" className="uno-brand__mark" height={30} src={mark.src} unoptimized width={30} />
      )}
      <span className="uno-brand__name">{brand.name}</span>
    </>
  );
  return brand.href === null ? (
    <p className="uno-brand">{content}</p>
  ) : (
    <a className="uno-brand" href={brand.href}>
      {content}
    </a>
  );
}

/**
 * The Display chooser (`OWNER-LIVE-03` §4, relocated to the footer by `OWNER-LIVE-05` AC3): one native `<select>` over Light, Dark and System.
 *
 * WHY A SELECT AND NOT THREE BUTTONS. The Owner requirement is a native chooser, and the platform already has one bounded mechanism for a
 * native choice that must be submitted: the form whose `<select>` commits on a **changed** value through the one delegated listener the shell
 * installs (`UNO_CONTEXT_COMMIT_ON_CHANGE`). The three options are the same vocabulary the buttons offered, the form posts to the same route,
 * and a no-script client still gets an explicit submit control inside `<noscript>`.
 *
 * WHAT THE SERVER DECIDES. `value` is the effective choice for this document, so the closed control states what is actually being presented —
 * a saved Light or Dark choice, or System. The route re-validates the value and refuses it on a Site that fixed its scheme.
 */
function ThemeControl({
  action,
  copy,
  value,
}: {
  readonly action: string;
  readonly copy: UnoDictionary;
  readonly value: UnoSiteThemeValue;
}) {
  const options: readonly { readonly value: UnoSiteThemeValue; readonly label: string }[] = [
    { value: "light", label: copy["theme.light"] },
    { value: "dark", label: copy["theme.dark"] },
    { value: "auto", label: copy["theme.auto"] },
  ];
  return (
    <nav aria-label={copy["theme.label"]} className="uno-theme">
      <form action={action} className="uno-theme__form" method="post" rel="nofollow">
        <label className="uno-theme__label" htmlFor="uno-theme-choice">
          {copy["theme.label"]}
        </label>
        <div className="uno-theme__control">
          {/* The served choice is the commit baseline: opening and dismissing the list, or re-choosing what is already shown, submits nothing. */}
          <select
            className="uno-theme__select"
            data-uno-commit-on-change=""
            data-uno-committed-value={value}
            defaultValue={value}
            id="uno-theme-choice"
            name="target"
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <noscript>
            <button aria-label={copy["theme.label"]} className="uno-theme__go" type="submit">
              <ChoiceGlyph />
            </button>
          </noscript>
        </div>
      </form>
    </nav>
  );
}

/** The one drawn affordance the choosers' no-script submit controls share. Decorative: the control's own label names it. */
function ChoiceGlyph() {
  return (
    <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
      <path d="M6 9.5 12 15.5 18 9.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} />
    </svg>
  );
}

/**
 * The Layout chooser (`OWNER-LIVE-05` AC1): one native `<select>` over Narrow and Wide.
 *
 * WHY A SELECT AND NOT TWO BUTTONS. The Owner requirement is one visibly labelled dropdown, and the platform already has one bounded mechanism
 * for a native choice that must be submitted: a form whose `<select>` commits on a **changed** value through the one delegated listener the shell
 * installs (`UNO_CONTEXT_COMMIT_ON_CHANGE`). The two options are the same two reading widths the buttons offered, the form posts to the one
 * address that records a width, and a no-script client still gets an explicit submit control inside `<noscript>`.
 *
 * WHAT THE SERVER DECIDES. `value` is the effective width for this document, so the closed control states what is actually being painted — the
 * Site's authored width, or the visitor's saved choice. A Site that declared no width renders no control at all.
 */
function LayoutControl({
  action,
  copy,
  value,
}: {
  readonly action: string;
  readonly copy: UnoDictionary;
  readonly value: UnoLayout;
}) {
  const options: readonly { readonly value: UnoLayout; readonly label: string }[] = [
    { value: "narrow", label: copy["layout.narrow"] },
    { value: "wide", label: copy["layout.wide"] },
  ];
  return (
    <nav aria-label={copy["layout.label"]} className="uno-layout">
      <form action={action} className="uno-layout__form" method="post" rel="nofollow">
        <label className="uno-layout__label" htmlFor="uno-layout-choice">
          {copy["layout.label"]}
        </label>
        <div className="uno-layout__control">
          {/* The served width is the commit baseline: opening and dismissing the list, or re-choosing what is already shown, submits nothing. */}
          <select
            className="uno-layout__select"
            data-uno-commit-on-change=""
            data-uno-committed-value={value}
            defaultValue={value}
            id="uno-layout-choice"
            name="target"
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <noscript>
            <button aria-label={copy["layout.label"]} className="uno-layout__go" type="submit">
              <ChoiceGlyph />
            </button>
          </noscript>
        </div>
      </form>
    </nav>
  );
}

/**
 * The menu-location chooser (`OWNER-LIVE-03` §3, relocated to the footer by `OWNER-LIVE-05` AC2): Sidebar, Menu Bar Top, Menu Bar Bottom.
 *
 * ONE CONTROL, THREE PRESENTATIONS. The value names where the one navigation landmark sits — not a second navigation list — and the route that
 * records it validates the value against the same closed vocabulary the server renders. The authored labels are optional dictionary keys with the
 * original composition words as their fallback, so an older catalogue still renders a truthful control instead of an unnamed one.
 */
function MenuControl({
  action,
  copy,
  value,
}: {
  readonly action: string;
  readonly copy: UnoDictionary;
  readonly value: UnoMenuLocation;
}) {
  // THREE DISTINCT LABELS, ALWAYS (`O4`). The authored option names are optional keys, so a catalogue written before them must still render a
  // chooser whose options can be told apart: the composition word plus a direction marker is unambiguous in any language the catalogue is written in,
  // and it never repeats the same visible word for two different placements.
  const options: readonly { readonly value: UnoMenuLocation; readonly label: string }[] = [
    { value: "sidebar", label: copy["nav.menu.sidebar"] ?? copy["nav.composition.sidebar"] },
    { value: "bar-top", label: copy["nav.menu.top"] ?? `${copy["nav.composition.bar"]} \u2191` },
    { value: "bar-bottom", label: copy["nav.menu.bottom"] ?? `${copy["nav.composition.bar"]} \u2193` },
  ];
  return (
    <nav aria-label={copy["nav.composition.label"]} className="uno-menu">
      <form action={action} className="uno-menu__form" method="post" rel="nofollow">
        <label className="uno-menu__label" htmlFor="uno-menu-location">
          {copy["nav.composition.label"]}
        </label>
        <div className="uno-menu__control">
          <select
            className="uno-menu__select"
            data-uno-commit-on-change=""
            data-uno-committed-value={value}
            defaultValue={value}
            id="uno-menu-location"
            name="target"
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <noscript>
            <button aria-label={copy["nav.composition.label"]} className="uno-menu__go" type="submit">
              <ChoiceGlyph />
            </button>
          </noscript>
        </div>
      </form>
    </nav>
  );
}

/**
 * The one commit-on-change script, rendered once by the component that owns every dropdown on the document.
 *
 * WHY HERE AND NOT PER CONTROL. `UNO_CONTEXT_COMMIT_ON_CHANGE` installs one delegated listener per document; emitting its text once keeps the
 * delivered HTML honest about that — and keeps the proof "exactly one script" true for the whole header rather than one row of it.
 */
export function UnoCommitOnChange({ active }: { readonly active: boolean }) {
  return active ? <script dangerouslySetInnerHTML={{ __html: UNO_CONTEXT_COMMIT_ON_CHANGE }} /> : null;
}

/**
 * One navigation landmark for the `bar` composition, directly below the header.
 *
 * WHY IT IS NOT IN THE HEADER. A bar placed in the header shares its row with the identity, so the width a long authored name needs decides how the
 * brand wraps — and adding or removing the navigation then moves the identity and everything under it. This landmark is therefore its own region at
 * every width: the header keeps one stable identity line in both compositions, and the Page below never shifts because the visitor tried the other
 * navigation.
 *
 * EXPANDED AND COLLAPSED (`OWNER-LIVE-03` §2). Expanded shows each destination's confined mark beside its localized, authored label. Collapsed keeps
 * the same landmarks, links and order — and the same `aria-current` — but shows the mark alone; every link keeps its authored label as its
 * accessible name, so nothing is announced as a glyph. The state is a **native disclosure** (`<details open>`): one labelled, stateful toggle that
 * works with scripting unavailable, keeps its state while the viewport is resized inside the same document, stores nothing, and adds no second
 * focusable list. The list remains rendered when collapsed — the stylesheet hides the labels, not the destinations.
 */
export function UnoSiteNavigation({
  ariaLabel,
  artworkOf,
  copy,
  entries,
  variant,
}: {
  readonly ariaLabel?: string;
  /** `WO-STD-008a`: the confined mark a destination authored, or `null` for the built-in glyph. Presentation only. */
  readonly artworkOf?: (entry: UnoSiteNavigationEntry) => UnoSiteBrandMark | null;
  readonly copy: UnoDictionary;
  readonly entries: readonly UnoSiteNavigationEntry[];
  readonly variant: "bar";
}) {
  // The toggle's own words. A catalogue that predates the optional key still names it with the rail's word rather than an empty control.
  const toggleLabel = copy["nav.menu.label"] ?? copy["nav.rail.label"];
  return (
    <nav aria-label={ariaLabel ?? copy["nav.primary"]} className="uno-nav" data-variant={variant}>
      <details className="uno-nav__disclosure" open>
        <summary className="uno-nav__toggle">
          <svg aria-hidden="true" className="uno-nav__toggle-glyph" fill="none" focusable="false" viewBox="0 0 24 24">
            <path d="M6 9.5 12 15.5 18 9.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} />
          </svg>
          <span className="uno-visually-hidden">{toggleLabel}</span>
        </summary>
        <ul className="uno-nav__list">
          {entries.map((entry) => {
            const mark = artworkOf === undefined ? null : artworkOf(entry);
            return (
              <li key={entry.pageId}>
                {/* `S1`/§2: the authored label is the accessible name in both states, so the collapsed mark never becomes an unnamed link. */}
                <a aria-current={entry.current ? "page" : undefined} aria-label={entry.label} href={entry.href}>
                  <span aria-hidden="true" className="uno-nav__mark">
                    {mark === null ? (
                      <UnoNavigationGlyph name={entry.icon} />
                    ) : (
                      <Image alt="" aria-hidden="true" className="uno-nav__icon" height={20} src={mark.src} unoptimized width={20} />
                    )}
                  </span>
                  <span className="uno-nav__label">{entry.label}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </details>
    </nav>
  );
}

/**
 * The compact destination glyphs: one deliberate drawing per declared icon, plus a neutral one (`UX-02`).
 *
 * WHY A DRAWING AT ALL. The rail is the only navigation a reader has below the small band, so a compact destination has to be
 * recognisable without its label. The product therefore draws the glyphs itself — a closed set of static, stroke-only paths —
 * and a Site names one of them per destination. There is no icon library, no remote icon service, no name guessed from a Page
 * id, a route or a label, and no abbreviation: an abbreviation is a name the Site did not author.
 *
 * WHY THEY ARE ALL THE SAME KIND OF THING. Every glyph is 24-unit geometry drawn in `currentColor`, so it inherits the link's
 * own colour in both colour schemes and in both rail states, and it is decorative — the link's `aria-label` is the authored
 * name, so nothing here is ever announced as an acronym.
 *
 * THE NEUTRAL FALLBACK. A Site that names no icon still gets a destination a reader can see: a ring with a centred dot. It is
 * a graphical mark on purpose — falling back to letters would put the invented abbreviation back into the compact rail.
 */
const NEUTRAL_GLYPH = (
  <>
    <circle cx="12" cy="12" r="4.6" />
    <circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none" />
  </>
);

const NAVIGATION_GLYPHS: Readonly<Record<UnoNavigationIcon, ReactNode>> = Object.freeze({
  home: <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />,
  about: (
    <>
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
    </>
  ),
  components: (
    <>
      <rect height="6.5" rx="1.2" width="6.5" x="4" y="4" />
      <rect height="6.5" rx="1.2" width="6.5" x="13.5" y="4" />
      <rect height="6.5" rx="1.2" width="6.5" x="4" y="13.5" />
      <rect height="6.5" rx="1.2" width="6.5" x="13.5" y="13.5" />
    </>
  ),
  contact: (
    <>
      <rect height="13" rx="1.6" width="17" x="3.5" y="5.5" />
      <path d="m4.8 7.2 7.2 5.6 7.2-5.6" />
    </>
  ),
  documents: (
    <>
      <path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20V4a.5.5 0 0 1 .5-.5z" />
      <path d="M14 3.5V8h4" />
      <path d="M9 12.5h6M9 16h6" />
    </>
  ),
});

/** One destination glyph, or the neutral fallback when the Site named none. Decorative by construction. */
export function UnoNavigationGlyph({ name }: { readonly name: UnoNavigationIcon | null }) {
  return (
    <svg
      aria-hidden="true"
      className="uno-nav__icon"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.7}
      viewBox="0 0 24 24"
    >
      {name === null ? NEUTRAL_GLYPH : NAVIGATION_GLYPHS[name]}
    </svg>
  );
}

/**
 * `WO-STD-008a`: one resolved rail-disclosure artwork pair — the servable mark for the closed state (`open`, the control that offers to
 * open the rail) and for the open state (`close`, the control that offers to close it). Either slot is `null` when the Site declared none
 * or when its declared file could not be proved, in which case the shell draws its own chevron instead.
 */
export interface UnoSiteNavigationToggleArtwork {
  readonly open: UnoSiteBrandMark | null;
  readonly close: UnoSiteBrandMark | null;
}

/**
 * One destination's mark (`WO-STD-008a`): the Site's own proved local artwork when it declared one, otherwise the built-in drawing and its
 * neutral fallback. Either way it is decorative — the link's own accessible name is the authored label, never the picture — so the mark is
 * never announced, and an absent or unproved artwork file degrades to the drawing this product already owned rather than to a broken image.
 */
function UnoSiteNavigationMark({
  mark,
  name,
}: {
  readonly mark: UnoSiteBrandMark | null;
  readonly name: UnoNavigationIcon | null;
}) {
  if (mark === null) return <UnoNavigationGlyph name={name} />;
  // The same confined, unoptimised image pipeline the brand mark uses: a fixed intrinsic size, no request-time optimisation, no remote loader.
  return (
    <Image alt="" aria-hidden="true" className="uno-nav__icon" height={20} src={mark.src} unoptimized width={20} />
  );
}

/**
 * The navigation rail: one persistent landmark, compact by default, expandable, with a transient labelled panel below the small band.
 *
 * THE RAIL IS PERMANENT. A `sidebar` Site keeps a rail at every width — never a disclosure that replaces it — so the destinations are always somewhere a visitor
 * can reach without first finding a control. At small widths it is a compact strip beside the Page whose labelled panel opens *over* the Page without narrowing
 * it; at tablet and desktop widths it is in flow, and collapsing it gives the reading column its space back.
 *
 * TWO CONTROLS, NEVER BOTH. Below the small band the panel is a native `<details>`: it needs no script, it exposes its own name and expanded state, and because it
 * is document state and nothing is written, following a destination out of it closes it with no route-derived reopening. At and above the band the persistent
 * preference governs, submitted by the one form at the foot of the rail, so a destination the visitor picks leaves the rail as they left it.
 *
 * WHAT IT NEVER DOES. It resolves nothing: every link came from the planner, over accepted public Pages of this Site in this locale.
 */
export function UnoSiteRail({
  ariaLabel,
  artworkOf,
  copy,
  entries,
  railHrefOf,
  state,
  toggleArtwork,
}: {
  readonly ariaLabel?: string;
  /**
   * `WO-STD-008a`: resolves one destination's declared navigation-artwork reference to a servable mark, or `null` when the Site named
   * none (or the file was not proved). Absent means every destination keeps the built-in drawing, which is the compatibility case.
   */
  readonly artworkOf?: (entry: UnoSiteNavigationEntry) => UnoSiteBrandMark | null;
  readonly copy: UnoDictionary;
  readonly entries: readonly UnoSiteNavigationEntry[];
  /** The one address that records the next rail presentation, or `null` when this Site offers no rail at all. */
  readonly railHrefOf: ((state: "compact" | "expanded") => string) | null;
  readonly state: "compact" | "expanded";
  /** `WO-STD-008a`: the Site's own open/close artwork for the rail's disclosure control, or `null`/absent to keep the drawn chevron. */
  readonly toggleArtwork?: UnoSiteNavigationToggleArtwork | null;
}) {
  const current = entries.find((entry) => entry.current) ?? entries[0];
  const currentIcon = current === undefined ? null : current.icon;
  const markOf = (entry: UnoSiteNavigationEntry): UnoSiteBrandMark | null => artworkOf?.(entry) ?? null;
  const toggleOpen = toggleArtwork?.open ?? null;
  const toggleClose = toggleArtwork?.close ?? null;
  // Closed (compact) offers to open the rail; open (expanded) offers to close it — the same state vocabulary the donor's control used.
  const toggleMark = state === "expanded" ? toggleClose : toggleOpen;
  const showsToggleStates = toggleOpen !== null || toggleClose !== null;
  return (
    <nav aria-label={ariaLabel ?? copy["nav.primary"]} className="uno-rail" data-state={state}>
      {/* `S2`: the rail is one continuous surface for the whole Page — header to footer — and this inner region is the part that stays in
          reach while it is scrolled. The surface and the reachable region are separate elements because a full-height surface cannot also
          be sticky; the stylesheet owns both facts. */}
      <div className="uno-rail__inner">
        {/* Below the small band: a transient labelled panel. Native disclosure, so it is operable by keyboard, announces its own expanded state, and closes
            when the document it belongs to is replaced — no storage, no script, no reopening from a route. */}
        <details className="uno-rail__disclosure">
          <summary className="uno-rail__summary">
            <span aria-hidden="true" className="uno-rail__summary-mark">
              {showsToggleStates ? (
                <>
                  {/* `WO-STD-008a`: the disclosure's own state artwork. The panel's open state is document state (`<details open>`), so the
                      stylesheet selects which of the two authored marks is shown — the closed state offers to open, the open state to close. */}
                  <span className="uno-rail__toggle-state uno-rail__toggle-state--closed">
                    {toggleOpen === null ? (
                      <UnoNavigationGlyph name={currentIcon} />
                    ) : (
                      <Image alt="" aria-hidden="true" className="uno-nav__icon" height={20} src={toggleOpen.src} unoptimized width={20} />
                    )}
                  </span>
                  <span className="uno-rail__toggle-state uno-rail__toggle-state--open">
                    {toggleClose === null ? (
                      <UnoNavigationGlyph name={currentIcon} />
                    ) : (
                      <Image alt="" aria-hidden="true" className="uno-nav__icon" height={20} src={toggleClose.src} unoptimized width={20} />
                    )}
                  </span>
                </>
              ) : (
                <UnoNavigationGlyph name={currentIcon} />
              )}
            </span>
            <span className="uno-rail__summary-text">{copy["nav.rail.label"]}</span>
          </summary>
          <ul className="uno-rail__panel">
            {entries.map((entry) => (
              <li key={entry.pageId}>
                {/* The same destinations as the rail below it: one resolved list, presented twice, and only ever one of them focusable.
                    `S1`: the panel is an *expanded* presentation, so it shows the icon AND the full authored label. */}
                <a aria-current={entry.current ? "page" : undefined} aria-label={entry.label} href={entry.href}>
                  <span aria-hidden="true" className="uno-nav__mark">
                    <UnoSiteNavigationMark mark={markOf(entry)} name={entry.icon} />
                  </span>
                  <span className="uno-rail__panel-label">{entry.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </details>
        {/* The rail itself. The label is always in the document: compact hides it visually, never from assistive technology. */}
        <ul className="uno-rail__list" id="uno-rail-list">
          {entries.map((entry) => (
            <li key={entry.pageId}>
              {/* `S1`: compact shows the declared glyph only, expanded shows the same glyph beside the full authored label. The authored
                  label is the accessible name in both states, so nothing is ever announced as an abbreviation. */}
              <a aria-current={entry.current ? "page" : undefined} aria-label={entry.label} href={entry.href}>
                <span aria-hidden="true" className="uno-nav__mark">
                  <UnoSiteNavigationMark mark={markOf(entry)} name={entry.icon} />
                </span>
                <span className="uno-nav__label">{entry.label}</span>
              </a>
            </li>
          ))}
        </ul>
        {railHrefOf === null ? null : (
          <form action={railHrefOf(state === "expanded" ? "compact" : "expanded")} className="uno-rail__toggle" method="post" rel="nofollow">
            <button aria-controls="uno-rail-list" aria-expanded={state === "expanded"} className="uno-rail__toggle-button" type="submit">
              {/* `S1`: a drawn chevron rather than a text guillemet, so the closed rail carries no visible text at all.
                  `WO-STD-008a`: when the Site authored its own open/close artwork the control shows that mark for its state instead —
                  the closed state offers to open, the open state to close — and the drawn chevron remains the fallback. */}
              {toggleMark === null ? (
                <svg aria-hidden="true" className="uno-rail__toggle-glyph" fill="none" focusable="false" viewBox="0 0 24 24">
                  <path
                    d={state === "expanded" ? "M15 5.5 8.5 12l6.5 6.5" : "M9 5.5 15.5 12 9 18.5"}
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                  />
                </svg>
              ) : (
                <Image alt="" aria-hidden="true" className="uno-rail__toggle-glyph" height={16} src={toggleMark.src} unoptimized width={16} />
              )}
              <span className="uno-rail__toggle-text">{copy["nav.rail.label"]}</span>
            </button>
          </form>
        )}
      </div>
    </nav>
  );
}

/**
 * The frame: the shell column that carries the Site's declarations and hands them to the stylesheet.
 *
 * `data-nav` is the composition the **Site** authored; `data-nav-switch` says whether this Site lets a visitor choose another one. The visitor's own choice
 * arrives on `<html>` (`data-nav-choice`), so a Page's markup is identical for every visitor and the stylesheet alone decides which composition is on screen —
 * exactly as it already decides between a narrow and a wide reading column. The content width stays a separate declaration: `narrow` and `wide` are reading
 * widths, and a Site may pair either of them with either composition.
 */
export function UnoSiteFrame({
  barPosition,
  children,
  layout,
  mode,
  modeChooser,
}: {
  /**
   * `WO-STD-008a`: where the `bar` composition places its one persistent landmark. `null` (or absent) is the compatibility case and
   * states the document default — `bottom`. A `sidebar` Site ignores the value; the stylesheet only reads it for `data-nav="bar"`.
   */
  readonly barPosition?: UnoBarPosition | null;
  readonly children: ReactNode;
  readonly layout: UnoLayout | null;
  readonly mode: "bar" | "sidebar" | null;
  readonly modeChooser: boolean;
}) {
  return (
    <div
      className="uno-frame"
      data-bar={barPosition ?? "bottom"}
      data-layout={layout ?? "narrow"}
      data-nav={mode ?? "bar"}
      data-nav-switch={modeChooser ? "on" : undefined}
    >
      {children}
    </div>
  );
}

/**
 * The dictionary's word for one selector (`WO-STD-008` §7.3).
 *
 * The four keys are optional, so an installation that has not authored them still renders. `context.site` falls back to the existing generic
 * `site.label`, and `context.language` to `language.label`; the Facet and Page selectors fall back to the authored value they are already showing,
 * which is authored content rather than an invented English word.
 */
function contextLabelOf(copy: UnoDictionary, key: UnoContextOrderedSelectorKey, current: string): string {
  if (key === "facet") return copy["context.facet"] ?? current;
  if (key === "site") return copy["context.site"] ?? copy["site.label"] ?? current;
  if (key === "page") return copy["context.page"] ?? current;
  return copy["context.language"] ?? copy["language.label"];
}

/**
 * The commit-on-change contract, as one inline script.
 *
 * WHY SCRIPT AT ALL. A `<select>` has no per-option destination a browser can follow: the chosen option is a form field and the form has one fixed
 * action, so something has to submit it. The interaction is that choosing an option *is* the submission — no adjacent control and no second
 * confirmation — and the platform offers no declarative way to submit a form when a field changes. This is therefore the smallest amount of script
 * that makes a native select commit its own choice: one delegated `change` listener, installed once per document, acting only on the selects that
 * carry `data-uno-commit-on-change`.
 *
 * WHAT IT DELIBERATELY IS NOT. It is not a client component and adds no hydration boundary: the shell stays server-rendered HTML and the browser
 * executes this text as the document is parsed. It holds no state, reads no cookie, stores nothing, starts no request of its own — the submission is
 * the form's own POST to the one address that already resolves a context choice — and it never reads or rewrites the value the visitor chose. The
 * destination is still the one `/uno-context` proves.
 *
 * WHY A CHANGED VALUE ONLY. `data-uno-committed-value` is rendered by the server as the value the visitor arrived with, so opening a list and
 * dismissing it, or re-choosing the option already shown, submits nothing: only a value that differs from the served one is committed.
 *
 * WHY `requestSubmit()` AND NOT `submit()`. `requestSubmit()` runs the platform's own submission algorithm — constraint validation and the submit
 * events — exactly as a submit control would, so the form behaves identically whether that control is rendered (scripting unavailable) or not
 * (scripting available). `submit()` is the fallback for a browser that predates it.
 */
export const UNO_CONTEXT_COMMIT_ON_CHANGE = `(function () {
  var root = document.documentElement;
  if (!root || root.hasAttribute("data-uno-commit-on-change-installed")) return;
  root.setAttribute("data-uno-commit-on-change-installed", "");
  document.addEventListener("change", function (event) {
    var control = event.target;
    if (!control || control.tagName !== "SELECT") return;
    if (!control.hasAttribute("data-uno-commit-on-change")) return;
    var form = control.form;
    if (!form) return;
    if (control.value === control.getAttribute("data-uno-committed-value")) return;
    if (typeof form.requestSubmit === "function") form.requestSubmit();
    else form.submit();
  }, true);
})();`;

/**
 * The four selectors: Facet → Site → Page → Language, in that order, and nothing they were not given.
 *
 * WHY A `<form>` AND A SUBMISSION. A `<select>` has no per-option destination a browser can follow by itself: a form submits to one fixed action and
 * the chosen option arrives as a field. The action is therefore the one address that resolves a context choice, and the form — never a client
 * boundary — carries the choice. Choosing an option commits that form immediately (`UNO_CONTEXT_COMMIT_ON_CHANGE`), so the row needs no adjacent
 * submission button, and a choice still writes nothing a prefetch or a crawler could trigger: a `GET` on the action answers `405`.
 *
 * WHY THE SUBMIT CONTROL IS A `<noscript>` FALLBACK. With scripting unavailable nothing can commit on a change, so the same form renders its submit
 * control inside a `<noscript>` element. With scripting available that element is never rendered, so the choice itself is the activation and no
 * redundant control is offered.
 *
 * WHY A ONE-ITEM LIST IS NOT A DROPDOWN. A select with a single option asks a visitor to open a list to learn what is already true. One eligible
 * choice is therefore stated as text, which also keeps it out of the tab order. A selector with no eligible choice is rendered by no element at
 * all — never an empty, disabled or visually clipped control.
 *
 * VISIBILITY IS AUTHORED. `selector.visible` was decided by the presentation file (Page override → Site default → visible), so a hidden selector
 * is omitted from the document entirely and cannot be revealed by a style, a width or a preference.
 */
export function UnoSiteContext({
  copy,
  selectors,
}: {
  readonly copy: UnoDictionary;
  readonly selectors: readonly UnoContextSelectorPlan[];
}) {
  const visible = selectors.filter((selector) => selector.visible);
  if (visible.length === 0) return null;
  return (
    <div className="uno-context">
      {visible.map((selector) => {
        const label = contextLabelOf(copy, selector.key, selector.currentLabel);
        const id = `uno-context-${selector.key}`;
        // `OWNER-LIVE-03` §1: the Facet, Site and Page captions are **visually** hidden and remain the control's programmatic name; the selected
        // value stays visible. Language keeps its visible caption wherever it is offered, because it is the one selector whose value (an endonym)
        // does not state what it is.
        const hiddenCaption = selector.key !== "language";
        const labelClass = hiddenCaption ? "uno-context__label uno-visually-hidden" : "uno-context__label";
        // `OWNER-LIVE-05` AC5: a Page selector that carries both declaration-derived groups is separated with native `<optgroup>` elements
        // (WCAG Technique H85), Content first. A selector with one group keeps a flat option list, so no empty group is ever rendered.
        const contentOptions = selector.options.filter((option) => option.group !== "legal");
        const legalOptions = selector.options.filter((option) => option.group === "legal");
        const grouped = selector.key === "page" && contentOptions.length > 0 && legalOptions.length > 0;
        const optionOf = (option: UnoContextOption) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        );
        return (
          <div className="uno-context__field" key={selector.key}>
            {selector.kind === "select" ? (
              <form action="/uno-context" className="uno-context__form" method="post">
                <label className={labelClass} htmlFor={id}>
                  {label}
                </label>
                {/* Every option is a proved destination: an unqualified or rejected target never reaches this list. The current choice is the
                    one the served Page actually is, never a stored preference. */}
                <div className="uno-context__control">
                  <select
                    className="uno-context__select"
                    data-uno-commit-on-change=""
                    data-uno-committed-value={selector.currentValue}
                    defaultValue={selector.currentValue}
                    id={id}
                    name="target"
                  >
                    {grouped ? (
                      <>
                        <optgroup label={copy["context.page.content"] ?? copy["nav.primary"]}>
                          {contentOptions.map(optionOf)}
                        </optgroup>
                        <optgroup label={copy["context.page.legal"] ?? copy["footer.legal"]}>
                          {legalOptions.map(optionOf)}
                        </optgroup>
                      </>
                    ) : (
                      selector.options.map(optionOf)
                    )}
                  </select>
                  {/* The one submit control, and only where nothing can commit on a change: a no-script client still activates the choice
                      explicitly, and a scripted client never renders this element at all, so no redundant button is offered beside the
                      selector. `requestSubmit()` gives the same activation here — the control and the change path submit the same form. */}
                  <noscript>
                    <button aria-label={label} className="uno-context__go" type="submit">
                      <svg aria-hidden="true" fill="none" focusable="false" viewBox="0 0 24 24">
                        <path
                          d="M6 9.5 12 15.5 18 9.5"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.8}
                        />
                      </svg>
                    </button>
                  </noscript>
                </div>
              </form>
            ) : (
              <p className="uno-context__value">
                <span className={labelClass}>{label}</span>{" "}
                <span className="uno-context__current">{selector.currentLabel}</span>
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * The authored demonstration notice (`WO-STD-008` §7.6): one plain paragraph, in the reading column, above the Page's first heading.
 *
 * It is authored content reached through an optional presentation slot — not a template feature, not dismissible, not stored, not conditional on a
 * locale guess and unaffected by selector visibility. A Site that authored none renders nothing at all, not an empty wrapper: this component is
 * only ever reached when the Site's own context carried a notice for the locale being served.
 */
export function UnoSiteNotice({ text }: { readonly text: string }) {
  return (
    <p className="uno-notice" role="note">
      {text}
    </p>
  );
}

/** The header landmark: the identity, the optional return path and the controls. The navigation never shares this row. */
export function UnoSiteHeader({
  action,
  brand,
  brandMark,
  choiceHrefOf,
  copy,
  currentLocaleTag,
  languages,
  mode,
  preferredLocaleTag,
  returnLink,
  context,
  theme,
}: UnoSiteHeaderProps) {
  return (
    <header className="uno-header" data-nav={mode ?? "bar"} data-theme={theme ?? undefined}>
      <div className="uno-shell uno-header__row">
        {/* ── THE IDENTITY REGION ────────────────────────────────────────────────────────────────────────────────────────────
            ONE region, ONE owner, at every width and in both compositions: the mark, the authored name and the authored return path. It is
            laid out as its own flex line rather than sharing a wrapping row with the navigation, so switching composition cannot rewrap it,
            resize it or move the reading region below it. */}
        <div className="uno-header__identity">
          {brand === null ? null : <Brand brand={brand} mark={brandMark} />}
          {/* `M1`: the authored return path. It sits beside the brand — outside every navigation landmark — so it is present in
              both compositions, at every width, in the mobile panel state and with scripting unavailable. It is a plain
              document link: it writes no preference, changes no address and is not part of the navigation plan. */}
          {returnLink === null ? null : (
            <a className="uno-header__return" href={returnLink.href}>
              {returnLink.label}
            </a>
          )}
        </div>
        {/* ── THE CONTROLS REGION ────────────────────────────────────────────────────────────────────────────────────────────
            Every control that chooses the *context or presentation* a Page is read in: the independent primary action, the other websites
            of this Entity, the composition, the colour scheme and the language. None of them is a destination of the current Site's
            navigation, so none of them belongs in a navigation landmark. */}
        <div className="uno-header__controls">
          {/* `WO-STD-008`: Facet → Site → Page → Language, first in the region and first in the reading order, because these four choose the
              whole context the Page below belongs to. The row renders nothing at all when this installation authored no context. */}
          {context === null ? null : <UnoSiteContext copy={copy} selectors={context} />}
          {action === null ? null : (
            <a className="uno-header__action" href={action.href}>
              {action.label}
            </a>
          )}
          <UnoLanguageSelector
            choiceHrefOf={choiceHrefOf}
            copy={copy}
            currentLocaleTag={currentLocaleTag}
            entries={languages}
            preferredLocaleTag={preferredLocaleTag}
          />
        </div>
      </div>
    </header>
  );
}

/** The document body column: the one authored width a Site may choose, and the one `<main>` the document renders. */
export function UnoSiteMain({ children, layout }: { readonly children: ReactNode; readonly layout: UnoLayout | null }) {
  return (
    <main className={layout === "wide" ? "uno-shell uno-wide" : "uno-shell uno-narrow"} id="main" tabIndex={-1}>
      {children}
    </main>
  );
}

/** One footer link set: a named navigation landmark, or nothing when the Site authored none. */
function FooterLinks({
  fallbackLabel,
  set,
}: {
  readonly fallbackLabel: string;
  readonly set: { readonly ariaLabel?: string; readonly links: readonly UnoSiteNavigationEntry[] };
}) {
  return (
    <nav aria-label={set.ariaLabel ?? fallbackLabel} className="uno-footer__nav">
      <ul>
        {set.links.map((link) => (
          <li key={link.pageId}>
            <a href={link.href}>{link.label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** One human-readable time in the Site's own zone, or the authored `HH:MM` when this runtime cannot use the zone. */
function timeIn(localeTag: string, timeZone: string, time: string): string {
  const [hours, minutes] = time.split(":");
  const reference = new Date(Date.UTC(2024, 0, 1, Number(hours ?? 0), Number(minutes ?? 0)));
  try {
    return new Intl.DateTimeFormat(localeTag, { hour: "2-digit", minute: "2-digit", timeZone, timeZoneName: "short" }).format(
      reference,
    );
  } catch {
    return time;
  }
}

/** One authored calendar date in the Site's own zone, or the authored `YYYY-MM-DD` when this runtime cannot use the zone. */
function dateIn(localeTag: string, timeZone: string, date: string): string {
  const reference = new Date(`${date}T12:00:00Z`);
  if (Number.isNaN(reference.getTime())) return date;
  try {
    return new Intl.DateTimeFormat(localeTag, { dateStyle: "long", timeZone }).format(reference);
  } catch {
    return date;
  }
}

/** Whole weekday names in the served locale, from the runtime's own CLDR data rather than invented or hand-translated. */
function weekdayNames(localeTag: string): readonly string[] {
  const formatter = new Intl.DateTimeFormat(localeTag, { weekday: "long", timeZone: "UTC" });
  // 2024-01-01 was a Monday, so index 0 is Monday and index 6 is Sunday — the order the contract numbers days in.
  const monday = Date.UTC(2024, 0, 1, 12);
  return Object.freeze(Array.from({ length: 7 }, (_unused, index) => formatter.format(new Date(monday + index * 86_400_000))));
}

/** The business information an owner stated: classification, hours with their zone, exceptional days and social identities. */
function BusinessPanel({
  business,
  copy,
  localeTag,
  locations,
}: {
  readonly business: UnoBusiness;
  readonly copy: UnoDictionary;
  readonly localeTag: string;
  readonly locations: readonly UnoShellLocation[];
}) {
  const weekdays = weekdayNames(localeTag);
  const zone = business.timeZone ?? "UTC";
  return (
    <section aria-labelledby="uno-business-heading" className="uno-business">
      <h2 className="uno-business__heading" id="uno-business-heading">
        {copy["business.heading"]}
      </h2>
      {/* The classification is the schema.org type an owner chose, shown as authored: it is a name, not a translation. */}
      {business.classification === null ? null : (
        <p className="uno-business__classification">{business.classification}</p>
      )}
      {business.hours.length === 0 ? null : (
        <>
          <h3 className="uno-business__label">{copy["business.hours"]}</h3>
          <dl className="uno-business__hours">
            {business.hours.map((row) => (
              <div key={`${row.days.join("-")}-${row.opens}`}>
                <dt>{row.days.map((day) => weekdays[day] ?? String(day)).join(", ")}</dt>
                <dd>{`${timeIn(localeTag, zone, row.opens)} – ${timeIn(localeTag, zone, row.closes)}`}</dd>
              </div>
            ))}
          </dl>
          <p className="uno-business__zone">
            {copy["business.timeZone"]}: <time>{business.timeZone}</time>
          </p>
        </>
      )}
      {business.exceptional.length === 0 ? null : (
        <>
          <h3 className="uno-business__label">{copy["business.exceptional"]}</h3>
          <ul className="uno-business__exceptions">
            {business.exceptional.map((entry) => (
              <li key={entry.date}>
                <time dateTime={entry.date}>{dateIn(localeTag, zone, entry.date)}</time>
                {": "}
                {entry.closed
                  ? copy["business.closed"]
                  : `${timeIn(localeTag, zone, entry.opens ?? "00:00")} – ${timeIn(localeTag, zone, entry.closes ?? "00:00")}`}
                {entry.note === null ? null : ` (${entry.note})`}
              </li>
            ))}
          </ul>
        </>
      )}
      {locations.length === 0 ? null : (
        <>
          <h3 className="uno-business__label">{copy["business.locations"]}</h3>
          <ul className="uno-business__locations">
            {locations.map((location) => (
              <li key={location.id}>
                {/* The address as the owner wrote it for this locale: one line per authored field, and no line for a field nobody stated. */}
                <address>
                  {location.lines.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </address>
                {location.directions === null ? null : (
                  // The provider's destination: external, and neither vouched for nor vouching for this document.
                  <a href={location.directions} rel="noopener noreferrer nofollow" target="_blank">
                    {copy["business.directions"]}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {business.social.length === 0 ? null : (
        <>
          <h3 className="uno-business__label">{copy["business.social"]}</h3>
          <ul className="uno-business__social">
            {business.social.map((identity) => (
              <li key={identity.network}>
                {/* An identity the owner published. `rel` states that this document neither vouches for nor is vouched for by the destination. */}
                <a href={identity.href} rel="noopener noreferrer nofollow" target="_blank">
                  {identity.network}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** The panel's shape when a Site published a location but stated no business information: every field empty, nothing invented. */
const EMPTY_BUSINESS: UnoBusiness = Object.freeze({
  classification: null,
  timeZone: null,
  hours: Object.freeze([]),
  exceptional: Object.freeze([]),
  social: Object.freeze([]),
  // The empty shape is not a grant: it is only ever rendered where a location already earned the panel.
  expose: Object.freeze(["panel"] as const),
});

/**
 * The footer landmark, or nothing at all.
 *
 * A Site with no footer content and no business information renders **no** footer: an empty landmark is one more thing to tab past. A footer whose every
 * item was ineligible likewise disappears rather than leaving a heading with nothing under it.
 */
export function UnoSiteFooter({
  brand,
  business,
  contact,
  copy,
  footer,
  layoutChooser,
  localeTag,
  locations,
  menuChooser,
  themeChooser,
}: {
  readonly brand: UnoSiteFooterBrand | null;
  readonly business: UnoBusiness | null;
  readonly contact: readonly UnoShellContactFact[];
  readonly copy: UnoDictionary;
  readonly footer: UnoSiteFooterPlan | null;
  /**
   * `OWNER-LIVE-05` AC1: the one Layout chooser, or `null` where the Site declared no width (and therefore offers no control). `value` is the
   * effective width this document is painting, so the server-rendered selection is the truth a visitor sees.
   */
  readonly layoutChooser: { readonly action: string; readonly value: UnoLayout } | null;
  /**
   * `OWNER-LIVE-05` AC2/AC3: the relocated Navigation-style and Colour-scheme choosers, each `null` where the Site fixed that presentation.
   * They live beside the Layout chooser so every visitor display preference is one coherent group.
   */
  readonly menuChooser: { readonly action: string; readonly value: UnoMenuLocation } | null;
  readonly themeChooser: { readonly action: string; readonly value: UnoSiteThemeValue } | null;
  /** The public locations the publication authorized for this Page. Rendered by the business panel, never on their own. */
  readonly locations: readonly UnoShellLocation[];
  readonly localeTag: string;
}) {
  const hasFacts = contact.length > 0;
  // `F6`: the business section is a declaration with surface grants like any other, so the panel shows it only where the owner granted `panel`.
  // Locations are granted separately, by the place contract, and are unaffected. An omitted `expose` means `["panel"]`, which is the shipped shape.
  const panelBusiness = business !== null && business.expose.includes("panel") ? business : null;
  const showsBrand = brand !== null && brand.declared;
  const showsBrandFallback = showsBrand && brand.mark === null && brand.name !== null;
  // `OWNER-LIVE-05` AC3: a preference chooser is footer content. A Site with no authored footer link set may still offer one, and losing the
  // whole landmark would silently remove every display control — so the guards below count all three choosers, not only the links.
  const showsPreferences = layoutChooser !== null || menuChooser !== null || themeChooser !== null;
  if (footer === null && business === null && !showsBrand && locations.length === 0 && !showsPreferences) return null;
  const navigation = footer?.navigation ?? null;
  const legal = footer?.legal ?? null;
  const showsFacts = footer?.contact === true && hasFacts;
  if (
    navigation === null &&
    legal === null &&
    !showsFacts &&
    business === null &&
    locations.length === 0 &&
    !showsPreferences &&
    !showsBrand
  ) {
    return null;
  }

  return (
    <footer className="uno-footer">
      <div className="uno-shell uno-footer__row">
        {brand !== null && showsBrand ? (
          // A decorative mark: the header already names the Site, and a second announcement of the same name is noise to a screen reader.
          <p className="uno-brand uno-footer__brand">
            {brand.mark === null ? null : (
              <Image alt="" aria-hidden="true" className="uno-brand__mark" height={30} src={brand.mark.src} unoptimized width={30} />
            )}
            {showsBrandFallback ? <span className="uno-brand__name">{brand.name}</span> : null}
          </p>
        ) : null}
        {navigation === null ? null : <FooterLinks fallbackLabel={copy["footer.nav"]} set={navigation} />}
        {legal === null ? null : <FooterLinks fallbackLabel={copy["footer.legal"]} set={legal} />}
        {showsFacts ? (
          <section aria-label={copy["footer.contact"]} className="uno-footer__contact">
            <ul>
              {contact.map((fact) => (
                <li key={fact.href}>
                  <a href={fact.href}>
                    {fact.label}: {fact.text}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {showsPreferences ? (
          // `OWNER-LIVE-05` AC1–AC3: one coherent group of visitor display preferences — Layout, Navigation style and Colour scheme — each a
          // visibly labelled native control. They sit beside the footer's other authored facts rather than the header's identity and context row.
          <div className="uno-footer__preferences">
            {layoutChooser === null ? null : (
              <LayoutControl action={layoutChooser.action} copy={copy} value={layoutChooser.value} />
            )}
            {menuChooser === null ? null : <MenuControl action={menuChooser.action} copy={copy} value={menuChooser.value} />}
            {themeChooser === null ? null : (
              <ThemeControl action={themeChooser.action} copy={copy} value={themeChooser.value} />
            )}
          </div>
        ) : null}
        {panelBusiness === null && locations.length === 0 ? null : (
          <BusinessPanel
            business={panelBusiness ?? EMPTY_BUSINESS}
            copy={copy}
            localeTag={localeTag}
            locations={locations}
          />
        )}
      </div>
    </footer>
  );
}
