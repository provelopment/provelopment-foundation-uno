/**
 * Foundation Uno — the authority-aware published-Page route (`UNO-WO-030 / R01`, `UNO-WO-095 / R01`).
 *
 * One catch-all segment below the document layout. It reuses that layout's single request-scoped decision — keyed by the
 * primitive authority and pathname — and is the **first App Router 404 boundary**: a refused address calls `notFound()` here,
 * a validated public alias is the only redirect, and everything else renders the accepted published Page.
 * `src/proxy.ts` answers most refused addresses earlier with the approved static 404; this route keeps the same refusal as
 * defense in depth, so a responder bypass can never turn a refusal into a page.
 *
 * SEO. A published **public** Page takes its canonical, its same-Page public locale alternates and its `x-default` from the
 * authority-scoped public discovery plan — the same plan that produces `robots.txt` and `sitemap.xml` for that authority.
 * Those entries were planned per Site, so an alternate can never point at a sibling Site. A published **unlisted** Page keeps
 * its own canonical and `noindex,nofollow` but advertises no alternate.
 *
 * METADATA NEVER THROWS. `generateMetadata` returns non-indexable metadata for a refused or redirecting address rather than
 * calling `notFound()`, because a throw during the metadata phase is what produced an error shell for a 404.
 */
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import type { ReactNode } from 'react';

import type { UnoPublishedPageAccepted } from '../../../application/plan-uno-published-page';
import type { UnoPageMedia } from '../../../core/assets/uno-owned-media';
import { UnoAnalyticsBeacon } from '../../../components/uno-interaction-island';
import { UnoPageSections } from '../../../components/uno-page-sections';
import { UnoSafeMarkdownPage, parseUnoSafeMarkdown } from '../../../components/uno-safe-markdown-page';
import { buildUnoPageMetadataView } from "../../../core/seo/uno-metadata";
import { buildUnoStructuredData, serializeUnoJsonLd } from "../../../core/seo/uno-structured-data";
import { readUnoServingSeoFacts } from "../../../config/uno-seo-facts";
import { unoPreferenceHref } from "../../../config/uno-preference-href";
import { readUnoServingDictionary } from "../../../config/uno-dictionaries";
import { planUnoLanguageOptions } from "../../../application/plan-uno-language-options";
import { resolveUnoLanguagePreference } from "../../../core/i18n/uno-language-preference";
import { UnoSiteFooter, UnoSiteFrame, UnoSiteHeader, UnoSiteMain, UnoSiteRail } from "../../../components/uno-site-shell";
import { UNO_NAVIGATION_COOKIE, UNO_RAIL_COOKIE } from "../../../core/efs/uno-presentation-shell";
import { readUnoServingBrandMark, readUnoServingContactLinks } from "../../../config/uno-shell-facts";
import { readUnoServingPublicLocations } from "../../../config/uno-public-locations";
import { cookies, headers } from "next/headers";
import {
  planUnoServingDiscovery,
  planUnoServingNavigation,
  readUnoServingContactFacts,
  readUnoServingPresentationFacts,
} from '../../../config/uno-serving';
import { readSiteRequest, resolveSiteRequest } from './layout';

/** Every request is decided from the committed authority on its own terms. */
export const dynamic = 'force-dynamic';

/**
 * `F4`: the discovery plan of this request, memoised for one request.
 *
 * The metadata and the language selector read the *same* plan, so the `hreflang` alternates a crawler sees and the links a visitor can follow are one
 * statement rather than two derivations that agree by luck. `cache` is request-scoped, so a second request never reuses this answer.
 */
const discoveryFor = cache(async (host: string) => planUnoServingDiscovery(host));

/** The one route parameter this segment reads: the whole path below the root. */
interface CatchAllRouteParams {
  readonly segments?: readonly string[];
}

/** The metadata shared by a refused address and a redirecting alias: never indexed, never thrown. */
const NON_INDEXABLE: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: false, nocache: true },
};

/**
 * The metadata of one accepted published Page, from the same authority-scoped plan that produces that Site's sitemap.
 *
 * `F3`: one projection decides the whole card. The Site's authored title and per-locale description come from the presented Site, the Page's
 * from its own document, and the alternates from the authority-scoped plan — so no two of them can disagree about which Site, which locale or
 * which origin is being served. A projection that cannot be built truthfully yields non-indexable metadata rather than a half-filled card.
 */
export async function generateMetadata({ params }: { params: Promise<CatchAllRouteParams> }): Promise<Metadata> {
  const request = await readSiteRequest(params);
  const decision = await resolveSiteRequest(request.host, request.pathname);
  if (decision.kind !== "page") return NON_INDEXABLE;

  const { page } = decision;
  const languages: Record<string, string> = {};

  if (page.delivery.public) {
    const discovery = await planUnoServingDiscovery(request.host);
    if (discovery.status !== "planned") return NON_INDEXABLE;

    const entry = discovery.plan.entries.find((candidate) => candidate.canonicalUrl === page.delivery.canonicalUrl);
    if (entry === undefined) return NON_INDEXABLE;

    languages[entry.localeTag] = entry.canonicalUrl;
    for (const alternate of entry.alternates) languages[alternate.localeTag] = alternate.href;
    if (entry.xDefault !== undefined) languages["x-default"] = entry.xDefault;
  }

  const seo = readUnoServingSeoFacts(page, decision.media);
  const view = buildUnoPageMetadataView({
    siteTitle: seo.siteTitle,
    pageTitle: page.document.title,
    pageDescription: page.document.description ?? null,
    siteDescription: seo.siteDescription,
    localeTag: page.identity.localeTag,
    canonicalUrl: page.delivery.canonicalUrl,
    indexable: page.delivery.indexable,
    languages,
    image: seo.image,
  });
  if (view === null) return NON_INDEXABLE;

  const metadata: Metadata = {
    title: view.title,
    alternates:
      Object.keys(view.languages).length === 0
        ? { canonical: view.canonicalUrl }
        : { canonical: view.canonicalUrl, languages: { ...view.languages } },
    robots: page.delivery.indexable ? { index: true, follow: true } : { index: false, follow: false, nocache: true },
    openGraph: {
      type: "website",
      url: view.openGraph.url,
      title: view.openGraph.title,
      ...(view.openGraph.description === null ? {} : { description: view.openGraph.description }),
      ...(view.openGraph.siteName === null ? {} : { siteName: view.openGraph.siteName }),
      locale: view.openGraph.ogLocale,
      ...(view.openGraph.alternateLocales.length === 0 ? {} : { alternateLocale: [...view.openGraph.alternateLocales] }),
      ...(view.openGraph.image === null
        ? {}
        : {
            images: [
              {
                url: view.openGraph.image.url,
                width: view.openGraph.image.width,
                height: view.openGraph.image.height,
                alt: view.openGraph.image.alt,
              },
            ],
          }),
    },
    twitter: {
      card: view.twitter.card,
      title: view.twitter.title,
      ...(view.twitter.description === null ? {} : { description: view.twitter.description }),
      ...(view.twitter.image === null ? {} : { images: [view.twitter.image] }),
    },
  };
  if (view.description !== null) metadata.description = view.description;
  // `F6`: the Site's own declared icon, once the confined reader proved the file is there and named its media type. A Site that declared none —
  // or declared one whose file is missing — keeps the installation's own file-convention icon, which is a true statement about this build rather
  // than a link to nothing.
  if (seo.icon !== null) metadata.icons = { icon: [{ url: seo.icon.src, type: seo.icon.type }] };
  return metadata;
}

/** Render one visible `h1`, the optional description and exactly one body: inert Markdown or the JSON Page. */
async function renderPage(
  host: string,
  page: UnoPublishedPageAccepted,
  media: UnoPageMedia | undefined,
  routeHrefs?: ReadonlyMap<string, string>,
): Promise<ReactNode> {
  // The shell navigation is derived, never declared: the Site's accepted public Pages in this Page's own locale, ordered by
  // the validated presentation configuration. An absent or malformed configuration simply renders no navigation.
  const navigation = await planUnoServingNavigation({
    host,
    site: { facetId: page.identity.facetId, siteId: page.identity.siteId },
    localeTag: page.identity.localeTag,
    pageId: page.identity.pageId,
    pathname: page.identity.pathname,
  });

  // `U05`: both facts are resolved once, from the committed presentation plus the server-only transport state. Analytics stay
  // off unless an operator authors the declaration; the contact form exists only when a validated webhook is configured.
  const facts = readUnoServingPresentationFacts(
    { facetId: page.identity.facetId, siteId: page.identity.siteId },
    page.identity.pathname,
  );

  // `F4`: the interface copy of this Page's own locale. The default locale is the *declared* one, and the result says which of the three answers
  // it gave, so a fallback is a fact this Page can be asked about rather than a silent substitution.
  const dictionary = readUnoServingDictionary({
    facetId: page.identity.facetId,
    siteId: page.identity.siteId,
    localeTag: page.identity.localeTag,
    defaultLocale: page.delivery.defaultLocale,
  });
  // A Page is *not* rendered in another language's words. When neither its own locale nor the Site's declared default has a dictionary, no
  // translation exists and English chrome on a German Page would be indistinguishable from an authored one, so the Page is refused like a document
  // that cannot be prepared — loudly, with the reason recorded, rather than served as a mistranslation.
  if (!dictionary.ok) notFound();
  const copy = dictionary.dictionary;

  // `F4`: the published locales of *this* Page, from the same plan the metadata alternates come from. An unlisted Page advertises no alternates and
  // so offers no language control; a locale with no dictionary of its own names itself by its tag rather than borrowing another language's name.
  const discovery = await discoveryFor(host);
  const entry =
    discovery.status === "planned"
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
      return own.ok && own.source === "exact" ? own.dictionary["language.name"] : null;
    },
  });

  // The visitor's preference is a *mark*, never a destination: it reorders nothing and redirects nothing.
  //
  // Only the request's own language header is read here, and deliberately not a cookie: the serving surface is proved to read no cookie
  // (`tests/architecture/u01-boundaries.test.mjs`), so what a Page serves can never depend on one. A choice the visitor saved in this browser is
  // applied by `uno-language-memory.tsx` after hydration, where it was made — the document itself is identical for every visitor.
  const requestHeaders = await headers();
  const preference = resolveUnoLanguagePreference({
    offered: languages,
    declared: page.delivery.languagePreferences,
    defaultLocale: page.delivery.defaultLocale,
    cookie: null,
    acceptLanguage: requestHeaders.get("accept-language") ?? null,
  });
  const preferredLocaleTag = preference.status === "none" ? null : preference.localeTag;

  // `F5`: the address a language link points at. It names this Page's route path and the target locale key, both of which the shell already holds;
  // the route resolves the pair against the publication again, so a hand-written address is refused exactly like an unpublished one.
  const routeSuffix = page.identity.routePath === "" ? "" : `/${page.identity.routePath}`;
  const languageChoiceHref = (localeTag: string) => `/uno-language/${localeTag.toLowerCase()}${routeSuffix}`;

  // `F5`: the address a width link points at. A Site that declares no width offers no width control, because there would be nothing to override.
  //
  // `RR5-04`: the return path must be an address the preference **route** can resolve back to this Page. Each of those routes re-resolves the
  // publication decision for the path it is given, and `/` is the demonstration rather than this Site's Home, so an empty route suffix made the
  // Home Page's controls submit to `/uno-theme/<value>` and be refused. `unoPreferenceHref` carries the served pathname instead, and its own
  // unit test holds the shape.
  const layoutHrefOf =
    navigation.status === 'planned' && navigation.plan.layout !== null
      ? (layout: 'narrow' | 'wide') => unoPreferenceHref('uno-layout', layout, page.identity.pathname)
      : null;

  let body: ReactNode;
  if (page.document.kind === 'json') {
    if (page.document.pageDocument === undefined) notFound();
    // `U05`: the contact facts come from the same served plan this Page was built from, so the form posts the real
    // route path and the Page's own form reference rather than a section-derived guess.
    const contact = readUnoServingContactFacts({
      entityId: page.identity.entityId,
      facetId: page.identity.facetId,
      siteId: page.identity.siteId,
      host,
      canonicalUrl: page.delivery.canonicalUrl,
      publicPage: page.delivery.public,
      routePath: page.identity.pathname,
      pageId: page.identity.pageId,
      localeTag: page.identity.localeTag,
      sections: page.document.pageDocument.sections,
      // The Page's own declarations: the generic resolver turns each application key into a destination, or nothing.
      ...(page.document.pageDocument.links === undefined ? {} : { links: page.document.pageDocument.links }),
    });
    body = (
      <UnoPageSections
        contact={{
          siteId: page.identity.siteId,
          applicationLinks: contact.applicationLinks,
          formRef: contact.formRef,
          formFields: contact.formFields,
          formEnabled: contact.formEnabled,
          formAuthorized: contact.formAuthorized,
          placement: contact.placement,
          transport: contact.transport,
          routePath: contact.routePath,
          localeTag: page.identity.localeTag,
        }}
        copy={copy}
        document={page.document.pageDocument}
        media={media}
        routeHrefs={routeHrefs}
      />
    );
  } else {
    const parsed = parseUnoSafeMarkdown(page.document.markdownBody);
    if (!parsed.ok) notFound();
    body = <UnoSafeMarkdownPage blocks={parsed.blocks} />;
  }

  // `F5`: the shell's own two reads. The brand mark is a confined file the reader proved exists — an absent one renders the wordmark instead of a broken
  // image; the contact links are only the facts an owner granted to `publicContact`, never the ones granted to structured data.
  const branding = navigation.status === 'planned' ? (navigation.plan.branding ?? null) : null;
  const brandMark = readUnoServingBrandMark(branding?.header ?? null);
  // `F6`: the footer's own slot. `declared` is the Site's statement, so an installation that authored only a header mark never grows a second
  // wordmark in the footer, while a declared-but-absent footer mark falls back to the name exactly as the header does.
  const footerMark = readUnoServingBrandMark(branding?.footer ?? null);
  const footerBrand =
    branding?.footer === null || branding?.footer === undefined
      ? null
      : {
          declared: true,
          mark: footerMark === null ? null : { src: footerMark.src },
          name: navigation.status === 'planned' ? (navigation.plan.brand?.name ?? null) : null,
        };
  const contactLinks = readUnoServingContactLinks(page, copy);
  // `F5`: and the authorized public locations. No address is declared here — it comes from the place contract with its own exposure and surface grants,
  // and its destination from the configured directions provider.
  const locations = readUnoServingPublicLocations(page);
  // A colour-scheme control exists only where the Site left the scheme to the visitor. A fixed scheme is stated by the document and needs no control.
  const themeHrefOf =
    navigation.status === 'planned' && navigation.plan.theme === 'auto'
      ? (value: 'light' | 'dark' | 'auto') => unoPreferenceHref('uno-theme', value, page.identity.pathname)
      : null;

  // `F3`: the SEO facts of this Page — Site title and per-locale description, the social image, and the publisher facts an owner granted to
  // the structured-data surface. Read once, from the same accepted Page the body renders.
  const seo = readUnoServingSeoFacts(page, media);
  const structuredData = buildUnoStructuredData({
    canonicalUrl: page.delivery.canonicalUrl,
    siteUrl: seo.siteUrl,
    pageTitle: page.document.title,
    pageDescription: page.document.description ?? null,
    localeTag: page.identity.localeTag,
    siteTitle: seo.siteTitle,
    organization: seo.organization,
  });
  const structured = structuredData.accepted ? serializeUnoJsonLd(structuredData.nodes) : null;

  // The content column, built once: the navigation mode changes where it sits, never what it is.
  const content = (
    <UnoSiteMain layout={navigation.status === 'planned' ? navigation.plan.layout : null}>
      <h1>{page.document.title}</h1>
      {page.document.description !== undefined ? <p>{page.document.description}</p> : null}
      {body}
    </UnoSiteMain>
  );
  // `UX-01`/`UX-03`/`UX-05`: the shell's own presentation, read at the document edge beside the scheme and the width. The Site's authored composition is the
  // default; a visitor's recorded choice replaces it only where the Site enabled the chooser, and the rail's state is likewise the visitor's own. Nothing here
  // reaches the Page's content, canonical, metadata or structured data: those are already built, from the accepted Page alone.
  const modeChooser = navigation.status === 'planned' && navigation.plan.navigationChooser;
  const storedMode = (await cookies()).get(UNO_NAVIGATION_COOKIE)?.value;
  const mode: 'bar' | 'sidebar' =
    modeChooser && (storedMode === 'bar' || storedMode === 'sidebar')
      ? storedMode
      : navigation.status === 'planned' && navigation.plan.mode !== null
        ? navigation.plan.mode
        : 'bar';
  const storedRail = (await cookies()).get(UNO_RAIL_COOKIE)?.value;
  const railState = storedRail === 'expanded' ? 'expanded' : 'compact';
  const railHrefOf = (state: 'compact' | 'expanded') => unoPreferenceHref('uno-rail', state, page.identity.pathname);
  const modeHrefOf = (choice: 'bar' | 'sidebar') => unoPreferenceHref('uno-nav', choice, page.identity.pathname);

  return (
    <>
      {/* `UNO-WO-129 / R01`: the published shell carries the same skip affordance as the demonstration page, so a keyboard
          visitor can bypass the navigation and the page body without meeting an authored control first. The `#main` target is
          the one `<main>` this document renders, and the visible-on-focus treatment comes from the one stylesheet. */}
      <a className="uno-skip-link" href="#main">
        {copy["a11y.skipToContent"]}
      </a>
      {/* `F5`/`UX-04`: the composed shell. The frame carries the active composition — the Site's own, unless a visitor recorded another where the Site
          allowed it — and the content column is the same at every width. */}
      <UnoSiteFrame
        layout={navigation.status === 'planned' ? navigation.plan.layout : null}
        mode={mode}
        modeChooser={modeChooser}
      >
        {navigation.status === 'planned' ? (
          <UnoSiteHeader
            action={navigation.plan.action}
            ariaLabel={navigation.plan.ariaLabel}
            brand={navigation.plan.brand}
            brandMark={brandMark}
            choiceHrefOf={languageChoiceHref}
            copy={copy}
            currentLocaleTag={page.identity.localeTag}
            currentTheme={null}
            entries={navigation.plan.entries}
            languages={languages}
            mode={mode}
            modeChooser={modeChooser}
            modeHrefOf={modeChooser ? modeHrefOf : null}
            preferredLocaleTag={preferredLocaleTag}
            theme={navigation.plan.theme}
            themeHrefOf={themeHrefOf}
          />
        ) : null}
        {navigation.status === 'planned' && mode === 'sidebar' ? (
          <div className="uno-frame__body" data-nav="sidebar">
            <UnoSiteRail
              ariaLabel={navigation.plan.ariaLabel}
              copy={copy}
              entries={navigation.plan.entries}
              railHrefOf={railHrefOf}
              state={railState}
            />
            {content}
          </div>
        ) : (
          content
        )}
        <UnoSiteFooter
          brand={footerBrand}
          business={navigation.status === 'planned' ? navigation.plan.business : null}
          contact={contactLinks}
          copy={copy}
          footer={navigation.status === 'planned' ? navigation.plan.footer : null}
          localeTag={page.identity.localeTag}
          layoutHrefOf={layoutHrefOf}
          layout={navigation.status === 'planned' ? navigation.plan.layout : null}
          locations={locations}
        />
      </UnoSiteFrame>
      {/* `F3`: the structured-data graph of this Page, when the accepted Page can describe itself truthfully. The serializer escapes `<`,
          `>` and `&`, so the payload cannot terminate the element it lives in; the graph names only facts an owner granted to this surface. */}
      {structured === null ? null : (
        <script
          dangerouslySetInnerHTML={{ __html: structured }}
          type="application/ld+json"
        />
      )}
      {/* `U05`: rendered only when an operator authored an enabled analytics declaration, so a default installation emits no
          beacon, no request and no storage at all. It carries no identifier and no cookie. */}
      {facts.analyticsPath === null ? null : <UnoAnalyticsBeacon path={facts.analyticsPath} />}
    </>
  );
}

/** The first App Router 404 boundary of the site document: refuse here, never in the root layout. */
export default async function SitePage({ params }: { params: Promise<CatchAllRouteParams> }) {
  const request = await readSiteRequest(params);
  const decision = await resolveSiteRequest(request.host, request.pathname);

  if (decision.kind === 'redirect') redirect(decision.location);
  if (decision.kind === 'refused') notFound();

  return renderPage(request.host, decision.page, decision.media, decision.routeHrefs);
}
