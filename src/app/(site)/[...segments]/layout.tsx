/**
 * Foundation Uno — the published-Site document (`UNO-WO-030 / R01`, `UNO-WO-095 / R01`).
 *
 * The single `<html>` document of the site tree, one authority-aware catch-all. A version-2 declaration can bind several Sites on one authority under
 * disjoint prefixes and several Sites may author the same locale, so the locale can no longer be a build-time dynamic segment: the whole path arrives
 * here and the composition decides which Site owns it.
 *
 * THIS LAYOUT NEVER THROWS A 404. A catch-all matches unknown paths, so an unknown address must still produce a document; the refusal is raised by the
 * Page below and, for a refused address, answered before rendering by `src/proxy.ts`.
 *
 * TRUTHFUL `lang`. For a served Page the attribute is that Page's **authored full** locale tag (`de-de` renders `de-DE`). For a refusal or an alias
 * redirect the neutral `en` of the error document is used — never presented as a published locale — because a refused address has no authored language
 * to claim.
 *
 * ONE PREFERENCE, ONE NARROW USE (`F5`). A locale-less address such as `/about` names a Page but no locale. This layout resolves the visitor's
 * preference — a validated saved choice, then a mapped `Accept-Language`, then the Site's declared default — among the representations **the publication
 * already produced for that same Page**, and answers one temporary redirect to the chosen one. It cannot choose a locale for an address that names one,
 * cannot offer a Page the plan does not contain, and cannot redirect to another Site. That is why the cookie is read here, at the shell, and not in the
 * Page: what a Page renders still cannot vary by a cookie.
 *
 * THIN EDGE. This is the one place that reads the raw request authority, and it passes it here as an untrusted argument.
 */
import type { ReactNode } from 'react';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';

import { planUnoServingLanguageEntry } from '../../../config/uno-language-entry';
import { resolveUnoServingRequest, type UnoServingDecision } from '../../../config/uno-serving';
import { resolveUnoLanguagePreference } from '../../../core/i18n/uno-language-preference';
import { UNO_LAYOUT_COOKIE, UNO_THEME_COOKIE, unoResolveLayout, unoResolveTheme } from '../../../core/efs/uno-presentation-shell';
import { readSiteNavigationPlan, renderSiteShell } from './site-shell';

/** The `lang` attribute value: the authored tag itself, or the neutral `en` a refusal already names. */
function logicalLang(tag: string): string {
  return tag.length === 0 ? 'en' : tag;
}
import '../../globals.css';

/** Every request is placed by its own authority and path, so nothing is prerendered. */
export const dynamic = 'force-dynamic';

/** The one route parameter this document reads. */
interface SiteRouteParams {
  readonly segments?: readonly string[];
}

/** The primitive request key: one authority string and one absolute pathname. */
export interface SiteRequest {
  readonly host: string;
  readonly pathname: string;
}

/** Read the request as two primitives, joined exactly once so every phase keys on the same pair. */
export async function readSiteRequest(params: Promise<SiteRouteParams>): Promise<SiteRequest> {
  const resolved = await params;
  const parts = resolved.segments ?? [];
  const host = (await headers()).get('host') ?? '';
  return Object.freeze({ host, pathname: parts.length === 0 ? '/' : `/${parts.join('/')}` });
}

/**
 * One request decision, memoised for the duration of one request by its two primitive keys.
 *
 * `cache` is request-scoped, so this is not a global authority cache: two requests with the same keys each get their own evaluation, and a changed
 * authority can never reuse another authority's answer.
 */
export const resolveSiteRequest = cache(
  async (host: string, pathname: string): Promise<UnoServingDecision> => resolveUnoServingRequest({ host, pathname }),
);

/**
 * The locale-less entry of this request, or `null` when the address names a locale or no Page at all.
 *
 * A path that already resolved to a Page, an alias redirect or a refusal is never an entry: only an address the resolver refused *and* the plan
 * recognises as a route path of exactly one Site can be entered.
 */
async function readEntry(request: SiteRequest, decision: UnoServingDecision) {
  if (decision.kind !== 'refused') return null;
  const routePath = request.pathname.replace(/^\/+|\/+$/gu, '');
  if (routePath.length === 0) return null;
  const entry = await planUnoServingLanguageEntry(request.host, routePath);
  return entry.status === 'planned' ? entry.entry : null;
}

/** Render the document; never throw a 404 here. */
export default async function SiteLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<SiteRouteParams>;
}) {
  const request = await readSiteRequest(params);
  const decision = await resolveSiteRequest(request.host, request.pathname);
  const entry = await readEntry(request, decision);

  if (entry !== null) {
    // The same resolver the shell marks destinations with, over the representations of this one Page: a saved choice, then the mapped header, then the
    // declared default. An empty `defaultLocale` means "no declared default among these destinations", which the resolver answers with `none` rather
    // than a guess.
    const preference = resolveUnoLanguagePreference({
      offered: entry.destinations.map((destination) => ({
        localeTag: destination.localeTag,
        href: destination.path,
      })),
      declared: entry.languagePreferences,
      defaultLocale: entry.defaultLocale ?? '',
      // The serialized header, not a bare value: the resolver parses one cookie out of a header (`readUnoLanguageCookie`), so handing it a value
      // meant no saved choice was ever recognised and every locale-less address fell through to the declared default.
      cookie: (await headers()).get('cookie') ?? null,
      acceptLanguage: (await headers()).get('accept-language') ?? null,
    });
    if (preference.status !== 'none') {
      const destination = entry.destinations.find((candidate) => candidate.localeTag === preference.localeTag);
      if (destination !== undefined) redirect(destination.path);
    }
    // No preference names anything this Page publishes: the address stays locale-less and the Page below refuses it, exactly as before.
  }

  const lang = decision.kind === 'page' ? decision.page.identity.localeTag : 'en';

  // `OWNER-LIVE-03` §4: the document's scheme. A Site that authored a fixed `light`/`dark` publishes no control and always wins, whatever cookie the
  // browser arrives with; an `auto` Site applies a saved Light/Dark choice and states `auto` as System — the absence of an override — so the stylesheet's
  // own `prefers-color-scheme` rule answers the visitor's operating system and keeps answering it when that setting changes in this same document.
  // The navigation plan is the request-scoped evaluation the shell also reads, so this adds no second plan (LIVE-01's parity guard).
  const navigation =
    decision.kind === 'page'
      ? await readSiteNavigationPlan(
          request.host,
          decision.page.identity.facetId,
          decision.page.identity.siteId,
          decision.page.identity.localeTag,
          decision.page.identity.pageId,
          decision.page.identity.pathname,
        )
      : null;
  const authoredTheme = navigation === null || navigation.status !== 'planned' ? null : navigation.plan.theme;
  const storedTheme = (await cookies()).get(UNO_THEME_COOKIE)?.value;
  const theme = unoResolveTheme(authoredTheme, storedTheme).document;
  // `OWNER-LIVE-05` AC1: the visitor's reading width, resolved by the one pure function the shell and the route also read. An absent or
  // unrecognised value is no override, the Site's own declaration applies, and a Site that authored no width never gains one.
  const storedLayout = (await cookies()).get(UNO_LAYOUT_COOKIE)?.value;
  const layout = unoResolveLayout(
    navigation === null || navigation.status !== 'planned' ? null : navigation.plan.layout,
    storedLayout,
  );

  // The shell — header, navigation rail or bar, content column and footer — is composed here, at the edge, because it is the thing that reads a saved
  // preference (`UX-01`/`UX-05`). The Page below it renders the same document for every visitor; a composition or a rail state can never reach it.
  const shell =
    decision.kind === 'page'
      ? await renderSiteShell({ children, host: request.host, media: decision.media, page: decision.page })
      : null;

  return (
    <html data-layout={layout.document ?? undefined} data-theme={theme ?? undefined} lang={logicalLang(lang)}>
      <body>{shell ?? children}</body>
    </html>
  );
}

