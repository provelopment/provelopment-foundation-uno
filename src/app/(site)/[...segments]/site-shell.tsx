/**
 * Foundation Uno — the served document's shell, composed at the edge (`F5`, `UX-01`, `UX-05`).
 *
 * WHY THE SHELL IS NOT IN THE PAGE. A composition or a rail disclosure is a *saved preference*, and a saved preference is read from a cookie. The serving
 * surface is proved to read no cookie (`tests/architecture/u01-boundaries.test.mjs`), so what a Page renders can never depend on one — and that is not a
 * formality: it is what makes two visitors' documents the same document. The shell therefore lives one level up, beside the layout that already resolves the
 * colour scheme and the reading width from the same request, and it hands the Page nothing but its children.
 *
 * WHAT IT DOES NOT DECIDE. Every destination here came from the planner over accepted public Pages of this Site in this locale; every word came from the
 * served locale's own dictionary; every address came from the publication. The shell chooses where a landmark sits, never what it contains.
 */
import { cookies, headers } from 'next/headers';
import { cache, type ReactNode } from 'react';

import { planUnoLanguageOptions } from '../../../application/plan-uno-language-options';
import type { UnoSiteNavigationEntry } from '../../../application/plan-uno-site-navigation';
import type { UnoPublishedPageAccepted } from '../../../application/plan-uno-published-page';
import type { UnoPageMedia } from '../../../core/assets/uno-owned-media';
import {
  UnoCommitOnChange,
  UnoSiteFooter,
  UnoSiteFrame,
  UnoSiteHeader,
  UnoSiteMain,
  UnoSiteNavigation,
  UnoSiteNotice,
  UnoSiteRail,
  type UnoSiteBrandMark,
  type UnoSiteNavigationToggleArtwork,
} from '../../../components/uno-site-shell';
import { readUnoServingDictionary } from '../../../config/uno-dictionaries';
import { unoPreferenceHref, unoPreferenceReturnPath } from '../../../config/uno-preference-href';
import { readUnoServingPublicLocations } from '../../../config/uno-public-locations';
import {
  planUnoServingContext,
  planUnoServingNavigation,
} from '../../../config/uno-serving';
import { readUnoServingBrandMark, readUnoServingContactLinks } from '../../../config/uno-shell-facts';
import { UnoFocusVisibility } from '../../../components/uno-focus-visibility';
import { resolveUnoLanguagePreference } from '../../../core/i18n/uno-language-preference';
import {
  UNO_LAYOUT_COOKIE,
  UNO_NAVIGATION_COOKIE,
  UNO_RAIL_COOKIE,
  UNO_THEME_COOKIE,
  unoResolveLayout,
  unoResolveMenuLocation,
  unoResolveTheme,
  unoThemeChoiceOffered,
} from '../../../core/efs/uno-presentation-shell';
import { renderPageTrailer } from './page-trailer';
import { readSiteDiscovery } from './site-discovery';

/** What the edge resolved for this request, before any of it reaches the Page. */
export interface UnoSiteShellInput {
  readonly children: ReactNode;
  readonly host: string;
  readonly media: UnoPageMedia | undefined;
  readonly page: UnoPublishedPageAccepted;
}


/**
 * One navigation plan per request, keyed by primitives (`OWNER-LIVE-03`, preserving `OWNER-LIVE-01`).
 *
 * WHY A MODULE-LEVEL MEMO. Two consumers now need the same answer: the layout enforces a fixed authored colour scheme before it renders `<html>`, and
 * the shell composes the header and the landmark. `cache` is request-scoped, so this is not a process-wide authority cache — two requests each get
 * their own evaluation, and the key is every primitive the planner reads. Calling it twice inside one render (with the same position) executes the
 * planner once, which is exactly the warm-median guard LIVE-01 established.
 */
export const readSiteNavigationPlan = cache(
  async (host: string, facetId: string, siteId: string, localeTag: string, pageId: string, pathname: string) =>
    planUnoServingNavigation({ host, site: { facetId, siteId }, localeTag, pageId, pathname }),
);

/**
 * Compose the shell around one accepted Page.
 *
 * `null` means the shell cannot be composed truthfully — no dictionary for this Page's locale, or no navigation plan — and the caller refuses the address
 * exactly as it would refuse a document it cannot prepare. There is no partial shell: a header in one language over a Page in another is indistinguishable
 * from a mistranslation.
 */
export async function renderSiteShell(input: UnoSiteShellInput): Promise<ReactNode | null> {
  const { children, host, media, page } = input;

  // The navigation is derived, never declared: this Site's accepted public Pages in this Page's own locale, ordered by the validated presentation.
  // The layout shares this exact evaluation (same primitives) so a fixed authored scheme is enforced without a second plan.
  const navigation = await readSiteNavigationPlan(
    host,
    page.identity.facetId,
    page.identity.siteId,
    page.identity.localeTag,
    page.identity.pageId,
    page.identity.pathname,
  );
  if (navigation.status !== 'planned') return null;

  // `OWNER-LIVE-03` §3: the one saved menu-location choice, read here — at the shell, beside the scheme and the width, and never by the Page. The
  // authored composition and placement are the default; a recorded choice replaces them only where the Site enabled the chooser. A legacy `bar`
  // value is interpreted through this Site's own authored placement, and a Site that offers no chooser ignores anything already stored.
  const modeChooser = navigation.plan.navigationChooser;
  const storedMode = (await cookies()).get(UNO_NAVIGATION_COOKIE)?.value;
  const menuLocation = unoResolveMenuLocation(
    { mode: navigation.plan.mode, barPosition: navigation.plan.barPosition, navigationChooser: modeChooser },
    storedMode,
  );
  const mode: 'bar' | 'sidebar' = menuLocation === 'sidebar' ? 'sidebar' : 'bar';
  const barPosition: 'top' | 'bottom' | null =
    menuLocation === 'bar-top' ? 'top' : menuLocation === 'bar-bottom' ? 'bottom' : null;
  const storedRail = (await cookies()).get(UNO_RAIL_COOKIE)?.value;
  const railState: 'compact' | 'expanded' = storedRail === 'expanded' ? 'expanded' : 'compact';

  // `OWNER-LIVE-03` §4: the effective scheme and the choice its chooser states. A fixed authored scheme always wins; otherwise a saved Light/Dark choice
  // applies and `auto` means System, which is the absence of a document override and therefore reacts to the OS scheme in this same document.
  const storedTheme = (await cookies()).get(UNO_THEME_COOKIE)?.value;
  const resolvedTheme = unoResolveTheme(navigation.plan.theme, storedTheme);

  // `OWNER-LIVE-05` AC1: the visitor's reading width, from the same pure resolver the document layout reads. The control states the effective
  // width, and the dropdown exists only where the Site declared one — exactly where this route also accepts a choice.
  const storedLayout = (await cookies()).get(UNO_LAYOUT_COOKIE)?.value;
  const resolvedLayout = unoResolveLayout(navigation.plan.layout, storedLayout);

  // `F4`: the interface copy of this Page's own locale, with the Site's declared default as the fallback it may name.
  const dictionary = readUnoServingDictionary({
    facetId: page.identity.facetId,
    siteId: page.identity.siteId,
    localeTag: page.identity.localeTag,
    defaultLocale: page.delivery.defaultLocale,
  });
  if (!dictionary.ok) return null;
  const copy = dictionary.dictionary;

  // `F4`: the published locales of *this* Page. An unlisted Page advertises no alternates and therefore offers no language control.
  const discovery = await readSiteDiscovery(host);
  const entry =
    discovery.status === 'planned'
      ? discovery.plan.entries.find((candidate) => candidate.canonicalUrl === page.delivery.canonicalUrl)
      : undefined;
  const languages = planUnoLanguageOptions({
    currentLocaleTag: page.identity.localeTag,
    currentHref: page.delivery.canonicalUrl,
    alternates: entry?.alternates ?? [],
    endonymOf: (localeTag) => {
      const own = readUnoServingDictionary({
        facetId: page.identity.facetId,
        siteId: page.identity.siteId,
        localeTag,
        defaultLocale: page.delivery.defaultLocale,
      });
      return own.ok && own.source === 'exact' ? own.dictionary['language.name'] : null;
    },
  });

  // A preference is a *mark*, never a destination: it reorders nothing and redirects nothing. Only the request's own language header is read — never a
  // saved cookie — so the document every visitor receives is identical and a saved choice is applied in the browser where it was made.
  const requestHeaders = await headers();
  const preference = resolveUnoLanguagePreference({
    offered: languages,
    declared: page.delivery.languagePreferences,
    defaultLocale: page.delivery.defaultLocale,
    cookie: null,
    acceptLanguage: requestHeaders.get('accept-language') ?? null,
  });
  const preferredLocaleTag = preference.status === 'none' ? null : preference.localeTag;

  // `F5`: the addresses the shell's own controls submit to. Each names this Page's **served** path — prefix and locale included,
  // taken from the delivery's own canonical address — so the route that records a choice resolves the same Page of the same Site.
  // `identity.pathname` is spelled inside its Site, and submitting it moved a visitor on a prefixed Site to the entry Site.
  const servedPathname = unoPreferenceReturnPath(page.delivery.canonicalUrl) ?? page.identity.pathname;
  const languageChoiceHref = (localeTag: string) => `/uno-language/${localeTag.toLowerCase()}${servedPathname}`;
  // Both choosers submit to the one `choice` form of their existing route: the selected value arrives as the form field, so a single action serves
  // every option and the route validates the value on the same eligible served page.
  const themeChooser = unoThemeChoiceOffered(navigation.plan.theme)
    ? { action: unoPreferenceHref('uno-theme', 'choice', servedPathname), value: resolvedTheme.choice }
    : null;
  const menuChooser = modeChooser
    ? { action: unoPreferenceHref('uno-nav', 'choice', servedPathname), value: menuLocation }
    : null;
  // `OWNER-LIVE-05` AC1: one form serves both widths, so its action is the `choice` spelling and the selected option is the field. A Site that
  // declared no width offers no control and the route refuses a write there.
  const layoutChooser =
    navigation.plan.layout === null || resolvedLayout.choice === null
      ? null
      : { action: unoPreferenceHref('uno-layout', 'choice', servedPathname), value: resolvedLayout.choice };
  const railHrefOf = (value: 'compact' | 'expanded') => unoPreferenceHref('uno-rail', value, servedPathname);

  // `F5`/`F6`: the brand slots are confined files the reader proved exist; an absent one renders the wordmark instead of a broken image, and a footer the
  // Site never declared grows no second copy of the name.
  // `WO-STD-008a`: the navigation artwork is resolved through the same confined reader — a declared navigation-artwork reference reaches a
  // servable `src` only when that file is proved to exist inside `public/brand/` and its bytes are inert artwork. A reference that does not
  // prove falls back to the built-in drawing, never to a broken image.
  const artworkOf = (entry: UnoSiteNavigationEntry): UnoSiteBrandMark | null =>
    entry.artwork == null ? null : readUnoServingBrandMark(entry.artwork);
  const toggleArtwork: UnoSiteNavigationToggleArtwork | null =
    navigation.plan.toggleArtwork === null
      ? null
      : {
          open: readUnoServingBrandMark(navigation.plan.toggleArtwork.open),
          close: readUnoServingBrandMark(navigation.plan.toggleArtwork.close),
        };
  const branding = navigation.plan.branding ?? null;
  const brandMark = readUnoServingBrandMark(branding?.header ?? null);
  const footerMark = readUnoServingBrandMark(branding?.footer ?? null);
  const footerBrand =
    branding?.footer === null || branding?.footer === undefined
      ? null
      : {
          declared: true,
          mark: footerMark === null ? null : { src: footerMark.src },
          name: navigation.plan.brand?.name ?? null,
        };
  const contactLinks = readUnoServingContactLinks(page, copy);
  const locations = readUnoServingPublicLocations(page);

  // `WO-STD-008`: the four context selectors and the authored notice, every destination proved by the same publication gate this Page passed.
  // `absent` is the compatibility answer — an installation that authored no context renders no row and no notice, exactly as it did before.
  const context = await planUnoServingContext({
    host,
    site: { facetId: page.identity.facetId, siteId: page.identity.siteId },
    localeTag: page.identity.localeTag,
    pageId: page.identity.pageId,
  });
  const contextPlan = context.status === 'planned' ? context.plan : null;

  // `WO-STD-008` §7.6: the authored notice is the first thing in the reading column — below the selector row and above the Page's own first
  // heading or hero — so it is present on direct entry, after any resolved redirect and after a client-side history change, in both compositions
  // and at every width. A Site that authored none renders no notice and no wrapper.
  const content = (
    <UnoSiteMain layout={navigation.plan.layout}>
      {contextPlan?.notice === null || contextPlan?.notice === undefined ? null : (
        <UnoSiteNotice text={contextPlan.notice} />
      )}
      {children}
    </UnoSiteMain>
  );
  // `F3`/`U05`: the structured-data graph and the analytics beacon describe this Page without being part of it, so they are the one thing that belongs after
  // `</main>` and before the footer. The Page below cannot place them itself — it renders the children this shell wraps — and a `script` inside the landmark
  // would be content the Page never authored.
  const trailer = renderPageTrailer(page, media);
  // `OWNER-LIVE-05` AC3: exactly one commit-on-change listener per document. The shell owns every dropdown now — the context row in the header
  // and the three preference choosers in the footer — so this is the one place that can state, truthfully, whether the document needs it and emit
  // it once. `template/neutral` authors no context inventory yet still gets its one script from the footer choosers; a `main` document with both
  // regions gets one, not two.
  const hasSelect =
    (contextPlan?.selectors.some((selector) => selector.visible && selector.kind === "select") ?? false) ||
    layoutChooser !== null ||
    menuChooser !== null ||
    themeChooser !== null;
  return (
    <>
      {/* `UNO-WO-129 / R01`: the skip affordance precedes every landmark, so a keyboard visitor can bypass the navigation without meeting an authored
          control first. `#main` is the one `<main>` this document renders; the visible-on-focus treatment is the one stylesheet's. */}
      <a className="uno-skip-link" href="#main">
        {copy['a11y.skipToContent']}
      </a>
      {/* `UX-06`: the correction for a document that keeps a band across it — it acts only on a control that is genuinely clipped or covered, and leaves the
          native behaviour of every other reveal, fragment and restored scroll untouched. */}
      <UnoFocusVisibility />
      <UnoSiteFrame
        barPosition={barPosition}
        layout={navigation.plan.layout}
        mode={mode}
        modeChooser={modeChooser}
      >
      <UnoSiteHeader
        action={navigation.plan.action}
        brand={navigation.plan.brand}
        brandMark={brandMark}
        choiceHrefOf={languageChoiceHref}
        copy={copy}
        currentLocaleTag={page.identity.localeTag}
        languages={languages}
        mode={mode}
        preferredLocaleTag={preferredLocaleTag}
        returnLink={navigation.plan.returnLink}
        context={contextPlan === null ? null : contextPlan.selectors}
        theme={navigation.plan.theme}
      />
      {mode === 'sidebar' ? (
        <div className="uno-frame__body" data-nav="sidebar">
          <UnoSiteRail
            ariaLabel={navigation.plan.ariaLabel}
            artworkOf={artworkOf}
            copy={copy}
            entries={navigation.plan.entries}
            railHrefOf={railHrefOf}
            state={railState}
            toggleArtwork={toggleArtwork}
          />
          {content}
        </div>
      ) : (
        <>
          {/* `bar`: one navigation landmark, persistent at every width, outside the header and outside the reading column. It precedes the
              Page in the document so a keyboard visitor meets the destinations before the content, and it is placed by the stylesheet at the
              foot of the window in both bands. */}
          <UnoSiteNavigation
            ariaLabel={navigation.plan.ariaLabel}
            artworkOf={artworkOf}
            copy={copy}
            entries={navigation.plan.entries}
            variant="bar"
          />
          {content}
        </>
      )}
      {trailer}
      <UnoSiteFooter
        brand={footerBrand}
        business={navigation.plan.business}
        contact={contactLinks}
        copy={copy}
        footer={navigation.plan.footer}
        layoutChooser={layoutChooser}
        localeTag={page.identity.localeTag}
        locations={locations}
        menuChooser={menuChooser}
        themeChooser={themeChooser}
      />
      <UnoCommitOnChange active={hasSelect} />
    </UnoSiteFrame>
    </>
  );
}

