/**
 * Foundation Uno — the SEO facts of one served Page (`F3`).
 *
 * WHAT THIS IS. The composition-root reader that turns one accepted Page into everything a metadata projection and a structured-data graph
 * need: the Site's authored title and per-locale description, the Page's social image, and the publisher facts an owner explicitly granted to
 * the structured-data surface.
 *
 * WHAT IT WILL NOT DO. It will not invent a name, an address, a number or a mailbox. An installation that authors no Site title has no
 * `Organization` node at all; a contact fact granted only to `publicContact` never reaches the graph; a second eligible fact on one channel
 * publishes nothing there rather than choosing one. Nothing here reads the private delivery policy: how a Site receives a message is not who
 * the Site is.
 *
 * WHY IT IS ITS OWN FILE. `uno-serving.ts` already decides routing, delivery and request placement; adding metadata authority to it would have
 * made one module the answer to two different questions. This module reads the same committed authorities and states one answer.
 *
 * ABSENT IS NORMAL. Every field is nullable, and `null` means "the owner authorized nothing here" — which the projections render as absence
 * rather than as a placeholder.
 */
import type { UnoPublishedPageAccepted } from "../application/plan-uno-published-page";
import type { UnoPostalAddress, UnoGeoCoordinates } from "../core/geo/uno-place";
import { resolveUnoPlaceForLocale } from "../core/geo/uno-place-resolution";
import type { UnoPageMedia } from "../core/assets/uno-owned-media";
import { inspectUnoSurfaceFacts } from "../core/efs/property-facts";
import type { UnoBusiness } from "../core/efs/uno-presentation-shell";
import {
  UNO_OPEN_GRAPH_IMAGE_SIZE,
  unoGeneratedCardAlt,
  unoGeneratedCardUrl,
  type UnoOpenGraphImage,
} from "../core/seo/uno-open-graph-image";
import type {
  UnoStructuredExceptionRow,
  UnoStructuredHoursRow,
  UnoStructuredOrganization,
} from "../core/seo/uno-structured-data";
import { selectUnoPresentationSite } from "../core/efs/uno-presentation";
import { selectUnoSiteDescription } from "../core/seo/uno-site-seo";
import { readUnoServingPresentationConfig } from "./uno-serving";
import { readUnoActionFacts } from "./uno-action-capabilities";
import { readUnoServingBrandMark, type UnoServingBrandMark } from "./uno-shell-facts";

/** The SEO facts of one served Page. */
export interface UnoServingSeoFacts {
  /** The Site title an operator authored, or the brand the header already displays, or `null`. */
  readonly siteTitle: string | null;
  /** The Site description authored for exactly this locale, or `null`. */
  readonly siteDescription: string | null;
  /** The social image: authored when the Page selected one, generated otherwise, `null` for a Page that is not public. */
  readonly image: UnoOpenGraphImage | null;
  /** The publisher, when a name exists and the owner granted facts to this surface. */
  readonly organization: UnoStructuredOrganization | null;
  /** The Site's own published root: the origin plus the Site's path prefix, from the canonical URL this Page was planned at. */
  readonly siteUrl: string;
  /**
   * The Site's own declared document icon (`F6`), or `null` when it declared none or the file is not there.
   *
   * A Site-level icon is a claim about *which document this is*, in the same way its title is, so it is read from the same presented Site entry.
   * `null` is not a failure: the document then keeps the installation's own file-convention icon rather than advertising a broken one.
   */
  readonly icon: UnoServingBrandMark | null;
}

/**
 * The Site root one Page was published under: its origin, plus any path prefix before the locale segment.
 *
 * The prefix is read from the **canonical** URL rather than from the request, because the canonical address is the one the plan proved.
 * Two Sites sharing one authority under two prefixes therefore keep two roots, and a legacy single-Site installation has none.
 */
function siteRootOf(canonicalUrl: string, localePathKey: string): string {
  const url = new URL(canonicalUrl);
  const marker = `/${localePathKey}`;
  const index = url.pathname.indexOf(marker);
  const prefix = index > 0 ? url.pathname.slice(0, index) : "";
  return `${url.origin}${prefix}`;
}

/**
 * The complete authorized telephone identity: the canonical E.164 number, with its extension when the owner declared one.
 *
 * RFC 3966 spells an extension `;ext=`, and that is the form a reader can dial. Dropping it would state a number that reaches the switchboard
 * but says nothing about the extension a visitor was told to ask for.
 */
function telephoneIdentity(fact: { readonly value: string; readonly extension?: string }): string {
  return fact.extension === undefined ? fact.value : `${fact.value};ext=${fact.extension}`;
}

/** The alternative text an authored `media.image` section supplies for its own asset. */
function authoredImageAlt(sections: unknown, sectionId: string): string | null {
  if (!Array.isArray(sections)) return null;
  for (const node of sections) {
    if (typeof node !== "object" || node === null) continue;
    const section = node as { readonly id?: unknown; readonly props?: unknown };
    if (section.id !== sectionId) continue;
    const props = section.props as { readonly alt?: unknown } | undefined;
    return typeof props?.alt === "string" && props.alt.length > 0 ? props.alt : null;
  }
  return null;
}

/** The single place of one Site that grants this surface, resolved for this locale, or `null` when there is not exactly one. */
function structuredPlace(
  site: { readonly facetId: string; readonly siteId: string },
  localeTag: string,
): { readonly address: UnoPostalAddress; readonly geo: UnoGeoCoordinates | null } | null {
  try {
    const facts = readUnoActionFacts(site);
    const places = facts.site?.places ?? [];
    const eligible = places.filter((place) => place.exposure === "public" && place.expose.includes("structuredData"));
    // Two eligible places are an authoring question, not something a generator may answer by picking the first.
    if (eligible.length !== 1) return null;
    const only = eligible[0];
    if (only === undefined) return null;
    const resolved = resolveUnoPlaceForLocale(only, localeTag);
    if (resolved === null) return null;
    // A machine-readable graph is read outside the language of any one page, so the international (Latin) form is used when the owner
    // supplied one and the resolved mode asks for it. Falling back to the local form is not a substitution: it is the only address the
    // owner published for a mode that never promised two.
    const address = resolved.mode === "local-international" ? (resolved.addressInternational ?? resolved.address) : resolved.address;
    return { address, geo: resolved.geo ?? null };
  } catch {
    return null;
  }
}

/**
 * The business facts a Site granted to the machine-readable surface (`F6`), or `null`.
 *
 * The grant is authored, not inferred: a business section that names only `panel` is visible copy and nothing more, because a crawler reads a
 * claim out of its page and republishes it where no visitor can correct it. `classification` becomes the node's type; hours and exceptional days
 * become opening-hours specifications; social identities become `sameAs`. Every value is the authored one — no zone is attached to a time it
 * could contradict, and no closure is stated for a day the owner did not declare.
 */
function grantedBusiness(business: UnoBusiness | null): {
  readonly type?: string;
  readonly sameAs?: readonly string[];
  readonly openingHours?: readonly UnoStructuredHoursRow[];
  readonly exceptionalHours?: readonly UnoStructuredExceptionRow[];
} {
  if (business === null || !business.expose.includes("structuredData")) return {};
  const sameAs = business.social.map((identity) => identity.href);
  const openingHours = business.hours.map((row) => ({
    days: row.days,
    opens: row.opens,
    closes: row.closes,
  }));
  const exceptionalHours = business.exceptional.map((row) => ({
    date: row.date,
    closed: row.closed,
    opens: row.opens,
    closes: row.closes,
  }));
  return {
    ...(business.classification === null ? {} : { type: business.classification }),
    ...(sameAs.length === 0 ? {} : { sameAs: Object.freeze(sameAs) }),
    ...(openingHours.length === 0 ? {} : { openingHours: Object.freeze(openingHours) }),
    ...(exceptionalHours.length === 0 ? {} : { exceptionalHours: Object.freeze(exceptionalHours) }),
  };
}

/**
 * Resolve the SEO facts of one served Page. Never throws.
 *
 * The image rule is deliberately narrow: a **public** Page advertises an image, an unlisted Page advertises none. An unlisted Page is published
 * but asked not to be indexed, and a second crawlable URL carrying its title would be exactly the index entry the owner withheld.
 */
export function readUnoServingSeoFacts(
  page: UnoPublishedPageAccepted,
  media: UnoPageMedia | undefined,
): UnoServingSeoFacts {
  let siteTitle: string | null = null;
  let siteDescription: string | null = null;
  let icon: UnoServingBrandMark | null = null;
  let logo: UnoServingBrandMark | null = null;
  let business: UnoBusiness | null = null;
  try {
    const presentation = readUnoServingPresentationConfig();
    if (presentation.status === "accepted") {
      const entry = selectUnoPresentationSite(presentation.config, {
        facetId: page.identity.facetId,
        siteId: page.identity.siteId,
      });
      siteTitle = entry?.seo?.title ?? entry?.brand?.name ?? null;
      siteDescription =
        entry?.seo === null || entry === null ? null : selectUnoSiteDescription(entry.seo, page.identity.localeTag);
      // `F6`: the Site's own artwork and business section, read from the one presented entry — so a sibling Site's icon, logo or classification can
      // never reach this Page.
      icon = readUnoServingBrandMark(entry?.shell.branding?.icon ?? null);
      logo = readUnoServingBrandMark(entry?.shell.branding?.header ?? null) ?? icon;
      business = entry?.shell.business ?? null;
    }
  } catch {
    siteTitle = null;
    siteDescription = null;
    icon = null;
    logo = null;
    business = null;
  }

  let image: UnoOpenGraphImage | null = null;
  if (page.delivery.public) {
    const selected = page.document.kind === "json" ? page.document.pageDocument?.openGraphImage : undefined;
    if (selected !== undefined) {
      const resolved = media?.get(selected)?.image;
      const alt = authoredImageAlt(page.document.pageDocument?.sections, selected);
      if (resolved !== undefined && alt !== null) {
        try {
          const origin = new URL(page.delivery.canonicalUrl).origin;
          image = Object.freeze({
            url: new URL(resolved.src, `${origin}/`).toString(),
            alt,
            width: resolved.width,
            height: resolved.height,
          });
        } catch {
          image = null;
        }
      }
    }
    // Only a Page that selected *nothing* falls back to the generated card. A Page that selected an image and whose selection could not be
    // resolved publishes no card rather than a different picture: substituting one would hide a real defect behind a plausible preview.
    if (image === null && selected === undefined && page.document.title.length > 0) {
      try {
        const canonicalPath = new URL(page.delivery.canonicalUrl).pathname;
        const alt = unoGeneratedCardAlt({
          pageTitle: page.document.title,
          siteTitle,
          localeTag: page.identity.localeTag,
        });
        image = Object.freeze({
          url: unoGeneratedCardUrl(page.delivery.canonicalUrl, canonicalPath),
          alt,
          width: UNO_OPEN_GRAPH_IMAGE_SIZE.width,
          height: UNO_OPEN_GRAPH_IMAGE_SIZE.height,
        });
      } catch {
        image = null;
      }
    }
  }

  // The Site root is needed by the publisher too: a logo is an absolute address under the same authority that published this Page.
  let siteUrl = new URL(page.delivery.canonicalUrl).origin;
  try {
    siteUrl = siteRootOf(page.delivery.canonicalUrl, page.identity.localePathKey);
  } catch {
    // A canonical URL the plan proved is absolute; if it somehow is not, the origin alone is still a truthful Site root.
  }

  let organization: UnoStructuredOrganization | null = null;
  if (siteTitle !== null) {
    let telephone: string | null = null;
    let email: string | null = null;
    const facts = page.facts;
    if (facts !== undefined && facts.kind === "resolved") {
      const phone = inspectUnoSurfaceFacts(facts.facts, "phone", "structuredData");
      if (phone.state === "one") telephone = telephoneIdentity(phone.fact);
      const mailbox = inspectUnoSurfaceFacts(facts.facts, "email", "structuredData");
      if (mailbox.state === "one") email = mailbox.fact.value;
    }
    const place = structuredPlace(
      { facetId: page.identity.facetId, siteId: page.identity.siteId },
      page.identity.localeTag,
    );
    // The mark the Site itself declares, resolved to an absolute address under this Site's own root. A declaration whose file is absent states
    // nothing: a logo URL that 404s is a broken claim about the publisher, not a missing picture.
    let logoUrl: string | undefined;
    if (logo !== null) {
      try {
        logoUrl = new URL(logo.src, `${siteUrl}/`).toString();
      } catch {
        logoUrl = undefined;
      }
    }
    // A name alone is a truthful statement of who publishes the Site; the facts are added only where they were granted.
    organization = Object.freeze({
      ...(logoUrl === undefined ? {} : { logo: logoUrl }),
      ...grantedBusiness(business),
      name: siteTitle,
      telephone,
      email,
      address: place?.address ?? null,
      geo: place?.geo ?? null,
    });
  }

  return Object.freeze({ siteTitle, siteDescription, image, organization, siteUrl, icon });
}

