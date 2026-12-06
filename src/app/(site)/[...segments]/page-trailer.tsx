/**
 * Foundation Uno — the document-level facts a served Page contributes but does not contain (`F3`, `U05`).
 *
 * WHY THIS IS NOT IN THE PAGE'S `<main>`. The structured-data graph and the analytics beacon are statements *about* the Page, not part of it: neither is body
 * copy, and the landmark that carries the Page's own heading, description and sections should carry those and nothing else. When the shell moved to the edge
 * and became the document's composer, the Page's trailing nodes were handed to it as children and so landed inside `<main>` — a defect of the document rather
 * than of the reader that noticed it, and one that any `<script>` in the middle of a module region would show.
 *
 * The shell therefore renders this trailer after `</main>` and before the footer, from the same accepted Page it composed the navigation for. Nothing here can
 * consult a saved preference: what a visitor stored changes where a landmark sits, never what the Page states about itself.
 */
import type { ReactNode } from 'react';

import type { UnoPublishedPageAccepted } from '../../../application/plan-uno-published-page';
import type { UnoPageMedia } from '../../../core/assets/uno-owned-media';
import { UnoAnalyticsBeacon } from '../../../components/uno-interaction-island';
import { buildUnoStructuredData, serializeUnoJsonLd } from '../../../core/seo/uno-structured-data';
import { readUnoServingSeoFacts } from '../../../config/uno-seo-facts';
import { readUnoServingPresentationFacts } from '../../../config/uno-serving';

/**
 * `F3`: the Page's structured-data graph, built from the same facts the Page itself rendered, and the `U05` analytics beacon — which exists only when an
 * operator authored an enabled declaration, so a default installation emits no beacon, no request and no storage at all. The serializer escapes `<`, `>` and
 * `&`, so the payload cannot terminate the element it lives in.
 */
export function renderPageTrailer(page: UnoPublishedPageAccepted, media: UnoPageMedia | undefined): ReactNode {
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
  const facts = readUnoServingPresentationFacts(
    { facetId: page.identity.facetId, siteId: page.identity.siteId },
    page.identity.pathname,
  );

  return (
    <>
      {structured === null ? null : (
        <script
          dangerouslySetInnerHTML={{ __html: structured }}
          type="application/ld+json"
        />
      )}
      {facts.analyticsPath === null ? null : <UnoAnalyticsBeacon path={facts.analyticsPath} />}
    </>
  );
}
