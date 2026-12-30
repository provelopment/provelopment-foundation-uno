/**
 * Foundation Uno — the versioned JSON Page document (`UNO-WO-035 / R01`, U04).
 *
 * WHAT THIS IS. One pure, framework-free validator for the version-1 JSON Page document: a closed envelope
 * `{ version: 1, title, description?, visibility?, sections }` whose sections are typed module nodes drawn
 * from the immutable 22-ID capability registry. It answers exactly one question — "is this authored JSON a
 * well-formed Uno Page document?" — and returns either a deeply frozen, deterministic, serializable document
 * or **one** closed refusal literal.
 *
 * WHAT IT IS NOT. It is not a publisher, a router, a locale or Site selector, a canonical-base source, a host,
 * an analytics switch or a provider configuration. The document carries no `entity`, `facet`, `site`, `page`,
 * `locale`, `route`, `canonical`, `host`, `basePath`, `publication`, `robots`, `provider` or `secret` field,
 * and it cannot override any of them: anything outside the closed envelope is refused rather than ignored.
 * Publication remains the manifest Page's `publication: "published"` declaration; visibility is the selected
 * source's own `public`/`unlisted` intent; presentation is `deployment/site.config.json`.
 *
 * RENDERABILITY. This run implements exactly eleven module renderers: the five accepted layout/heading/prose/action
 * modules, `content.hero`, `content.stats`, `content.testimonials` (`UNO-WO-037 / R01`) and `layout.bento`,
 * `content.pricing`, `content.timeline` (`UNO-WO-038 / R01`). A `module` literal that is not one of the immutable
 * 22 IDs is `document:unknown-module`; one that *is* registered but has no renderer yet in this slice is
 * `document:renderer-unavailable`. Both refuse the entire Page, so no partially supported document can ever reach a
 * renderer or a discovery plan. The eleven remaining registered IDs stay unrenderable, and this tuple remains a
 * local availability discriminator — never a second registry.
 *
 * TRUST BOUNDARY. `input` is untrusted `unknown` (plain own data, or raw JSON text). It is classified before any
 * field is read, so a getter, a symbol key, an exotic prototype, a sparse array, a cyclic graph or a throwing
 * Proxy trap can neither run authored code nor escape as an exception. JSON text is parsed by a strict
 * recursive-descent reader below, because `JSON.parse` silently keeps the **last** of two duplicate keys — the
 * one class of hostile input this contract must still see. No refusal ever interpolates a caller value, a path,
 * a body, a title or a stack.
 *
 * PROVENANCE. Original **Uno-owned** implementation, class **NEW / COMPOSE**. The pinned read-only Foundation
 * GEO-03 commit `c05c55ea61b5347cf5032211dd0bf37f2cc5083c`
 * (`src/core/page-document.ts`, blob `a12d964c43626c6313a621bf628f5cc24b65d444`) was read for *semantics and
 * bounds only*; no code, schema text, fixture or asset is copied, and the family composition layer it implies
 * remains a later U04 obligation.
 */
import { readUnoOwnedAssetRef, type UnoOwnedAssetRef, type UnoOwnedMediaPurpose } from "./assets/uno-owned-media";
import { isCapabilityId } from "./modules/capability-registry";
import {
  UNO_APPLICATION_LINK_ID_PATTERN,
  UNO_HERO_ACTION_VARIANTS,
  UNO_SECTION_ID_PATTERN,
  isSectionId,
  readOptionalSectionAlign,
} from "./modules/props-primitives";
import type {
  UnoGridItemSemantics,
  UnoGridListSemantics,
  UnoGridRatio,
  UnoHeroActionVariant,
  UnoSectionAlign,
} from "./modules/props-primitives";
import { parseUnoFactId } from "./efs/property-facts";
import { isPageRoutePath } from "./page-route-path";
import { classifyAuthorDestination } from "./safe-author-url";

/** The only document version this build accepts. An unknown version refuses; it is never upgraded. */
export const UNO_PAGE_DOCUMENT_VERSION = 1;

import {
  isCataloguedPageId,
  isPageExtensionId,
  isRegisteredPageExtension,
  pageCapabilityFor,
  type PageCapability,
  type PageCapabilityLookup,
} from "./modules/page-capabilities";
import {
  UNO_MODULE_REFUSALS,
  resolveUnoModuleChildren,
  UnoModuleRefusalSignal,
  type UnoModuleAuthoredReaders,
  type UnoModuleContentAction,
  type UnoModuleHeroAction,
  type UnoModuleMediaItem,
  type UnoModulePropsReading,
  type UnoModuleReadContext,
  type UnoModuleRefusal,
} from "./modules/module-contract";
import type { UnoContentActionsProps } from "./modules/builtin/content-actions";
import type { UnoContentHeadingProps } from "./modules/builtin/content-heading";
import type { UnoContentHeroProps } from "./modules/builtin/content-hero";
import type { UnoContentPricingProps } from "./modules/builtin/content-pricing";
import type { UnoContentProseProps } from "./modules/builtin/content-prose";
import type { UnoDesignMotionProps } from "./modules/builtin/design-motion";
import type { UnoInteractionContactProps } from "./modules/builtin/interaction-contact";
import type { UnoInteractionAccordionProps } from "./modules/builtin/interaction-accordion";
import type { UnoInteractionModalProps } from "./modules/builtin/interaction-modal";
import type { UnoInteractionTabsProps } from "./modules/builtin/interaction-tabs";
import type { UnoDesignWatermarkProps } from "./modules/builtin/design-watermark";
import type { UnoMediaCarouselProps } from "./modules/builtin/media-carousel";
import type { UnoMediaGalleryProps } from "./modules/builtin/media-gallery";
import type { UnoMediaImageProps } from "./modules/builtin/media-image";
import type { UnoMediaVideoAlternative } from "./modules/builtin/media-video";
import type { UnoContentStatsProps } from "./modules/builtin/content-stats";
import type { UnoContentTestimonialsProps } from "./modules/builtin/content-testimonials";
import type { UnoContentTimelineProps } from "./modules/builtin/content-timeline";
import type { UnoLayoutBentoProps } from "./modules/builtin/layout-bento";
import type { UnoLayoutLayersProps } from "./modules/builtin/layout-layers";
import type {
  UnoLayoutCardShape,
  UnoLayoutFeatureShape,
  UnoLayoutGridCardsPropsShape,
  UnoLayoutGridFeaturesPropsShape,
  UnoLayoutGridPropsShape,
} from "./modules/builtin/layout-grid";

import { UNO_PAGE_DOCUMENT_LIMITS } from "./modules/document-limits";

/** The document's own caps, re-exported so existing callers keep one import site. */
export { UNO_PAGE_DOCUMENT_LIMITS };

/** The two declared visibility intents a selected JSON source may carry. Default is `public`. */
export type UnoPageVisibility = "public" | "unlisted";

/** The three closed stack gaps. */
export type UnoStackGap = "tight" | "normal" | "wide";

/**
 * `UNO-WO-120 / R01`: the donor's closed Media `position`. `start` puts the figure first and `end` puts the authored text
 * first; either way the two sit in one row of equal tracks at a wide viewport and keep that same order as one column on a
 * narrow one. The absence of a position is the ordinary vertical stack, never a third value.
 */
export type UnoSectionPosition = "start" | "end";
/** The two closed grid item semantics; `article` is a semantic wrapper, never a hidden module. */
export type { UnoGridItemSemantics } from "./modules/props-primitives";

/** `layout.stack` props: one closed optional gap, one closed optional surface and typed children. */
export interface UnoLayoutStackProps {
  readonly gap?: UnoStackGap;
  /**
   * `UNO-WO-119 / R01`: the adopted closed section surface, so a family that composes its heading, lede and body into one
   * stack can carry an authored surface **around the whole section** rather than only around its inner grid.
   */
  readonly surface?: UnoSectionSurface;
  /**
   * `UNO-WO-120 / R01`: the donor's closed `position` for the Media family. `start` places the figure before its authored
   * text and `end` after it, both laid out as two equal tracks at a wide viewport and as one column, in the same authored
   * order, at a narrow one. An absent position keeps the ordinary vertical stack, so every other family is untouched.
   */
  readonly position?: UnoSectionPosition;
}

/** The grid-only third item semantic: one native list with one `<li>` per authored child, in source order. */
export type { UnoGridListSemantics } from "./modules/props-primitives";

/** The closed two-column ratio of `layout.grid`; accepted only when `columns` is exactly 2. */
export type { UnoGridRatio } from "./modules/props-primitives";

/** `layout.grid` props: required columns, an optional item semantic (`list` is grid-only) and a two-column ratio. */
export type UnoLayoutGridProps = UnoLayoutGridPropsShape;

/**
 * One card of the native, closed opt-in **text-only** cards grid (`UNO-WO-122 / R03`).
 *
 * A card is the donor's own text unit: a required plain title, an optional plain meta line and an optional Markdown-capable
 * body. Nothing is manufactured — an absent field stays absent, and the renderer emits the authored fields in the donor's own
 * order (meta, title, body).
 *
 * The donor card also carries an image and one action. The image is adopted from `UNO-WO-124 / R01` as an owned reference, and
 * the action from `UNO-WO-124 / R07` as Hero's own static outbound anchor; every other action intent — a same-document
 * `targetId`, an application `linkId`, a route, a provider or an unsafe destination — is refused rather than resolved or
 * silently discarded.
 */
export type UnoLayoutCard = UnoLayoutCardShape;

/**
 * `layout.grid` in its native, closed opt-in **text-only** cards representation (`UNO-WO-122 / R03`).
 *
 * One native list of one to twenty-four bordered, padded cards beneath an optional authored heading and Markdown lede, inside
 * a whole-section closed surface, with an optional column intent that otherwise resolves to three columns at a wide viewport,
 * two at an intermediate one and one at a narrow one. The representation is opt-in through the presence of `cards`, so the
 * ordinary native grid keeps its exact previous props, children, markup and acceptance.
 *
 * A cards grid carries **no children**: its content is its own closed item shape, and the reader refuses a node that declares
 * both — including an explicitly empty `children` array, which is a crossed shape and never an ordinary grid.
 */
export type UnoLayoutGridCardsProps = UnoLayoutGridCardsPropsShape;

/** `layout.grid` props: the ordinary native grid, the cards representation, or the features representation. */
export type UnoLayoutGridAlternative =
  | UnoLayoutGridProps
  | UnoLayoutGridCardsProps
  | UnoLayoutGridFeaturesProps;

/**
 * `UNO-WO-125 / R02`: one item of the native, closed opt-in **features** list.
 *
 * The donor feature is an icon-led unit: a required plain title, an optional Markdown-capable body and an optional **decorative**
 * owned icon. The icon never carries the meaning on its own — the title states it — so the representation has no `alt` key at all
 * and the renderer emits the exactly empty alternative a decorative image requires. An external, provider or unowned icon is not
 * representable, and an icon library name is not an asset identity.
 */
export type UnoLayoutFeature = UnoLayoutFeatureShape;

/**
 * `layout.grid` in its native, closed opt-in **features** representation (`UNO-WO-125 / R02`).
 *
 * One native list of one to twenty-four icon-led feature units beneath an optional authored heading and Markdown lede, inside a
 * whole-section closed surface, with an optional column intent that otherwise resolves to three columns at a wide viewport, two at
 * an intermediate one and one at a narrow one. Opt-in through the presence of `features`, so the ordinary native grid **and** the
 * cards representation keep their exact previous props, children, markup and acceptance.
 *
 * A features grid carries **no children**: its content is its own closed item shape, and the reader refuses a node that declares
 * both — including an explicitly empty `children` array, which is a crossed shape and never an ordinary grid.
 */
export type UnoLayoutGridFeaturesProps = UnoLayoutGridFeaturesPropsShape;

/**
 * Narrow a validated `layout.grid` to its native features representation.
 *
 * Identified by the presence of the own `features` key, which neither the ordinary grid nor the cards representation ever carries,
 * so callers narrow on structure rather than on a value they would have to trust.
 */
export function isUnoLayoutGridFeatures(
  props: UnoLayoutGridAlternative,
): props is UnoLayoutGridFeaturesProps {
  return Object.prototype.hasOwnProperty.call(props, "features");
}

/**
 * Narrow a validated `layout.grid` to its native cards representation.
 *
 * Cards mode is identified by the presence of the own `cards` key, which the ordinary grid never carries and the validator
 * accepts only as a read card array. Callers therefore narrow on structure, never on a value they would have to trust.
 */
export function isUnoLayoutGridCards(props: UnoLayoutGridAlternative): props is UnoLayoutGridCardsProps {
  return Object.prototype.hasOwnProperty.call(props, "cards");
}

/** `content.heading` props, owned by the capability implementation. */
export type { UnoContentHeadingProps } from "./modules/builtin/content-heading";

/** The three closed callout tones, owned by the capability implementation. */
export type { UnoProseCalloutTone } from "./modules/builtin/content-prose";

/**
 * One document-local application-link declaration: an opaque key, and optionally the governed fact it means.
 *
 * A key names a capability; `fact` names *which* of the capability's facts this page wants when the capability has more
 * than one. It is a qualified governed fact id and nothing else — never a URL, never a resolver, never a value — so a
 * document can select between two published numbers without ever learning what either one is.
 */
export interface UnoApplicationLink {
  readonly reference: "applicationLink";
  readonly key: string;
    readonly fact?: string;
  /**
   * `F1`: the id of the authored *place* this reference means, when the capability reads one.
   *
   * A place is not a governed contact fact and has no qualified id, so it is selected by the id the Site authored for it,
   * under its own closed pattern. One declaration means one thing: naming both a fact and a place is refused rather than
   * resolved by preference.
   */
  readonly place?: string;
}

/** One bounded prose list entry, owned by the capability implementation. */
export type { UnoProseListItem } from "./modules/builtin/content-prose";

/** One bounded prose body, owned by the capability implementation. */
export type { UnoContentProseBody } from "./modules/builtin/content-prose";

/** `content.prose` props, owned by the capability implementation. */
export type { UnoContentProseProps } from "./modules/builtin/content-prose";


/** One same-document action: a label and the exact `#<section-id>` destination it names. */
export interface UnoActionItem {
  readonly label: string;
  readonly targetId: string;
}

/**
 * `UNO-WO-081 / R01`: one authored transport-free outbound action inside a stand-alone `content.actions` list.
 *
 * `href` is the original accepted string, classified by the unchanged `classifyAuthorDestination` and admitted only for
 * the exact `mailto` or `https` categories. It is never rewritten, resolved, prefetched, probed or followed by Uno: the
 * anchor is ordinary server markup that a Visitor may choose to activate. This is a bounded static-link capability, not
 * a contact transport, directions engine, booking integration or provider validation.
 */
export interface UnoOutboundActionItem {
  readonly label: string;
  readonly href: string;
}

/**
 * One authored application reference: an opaque key the document declares locally, never a URL and never a resolver.
 *
 * `UNO-WO-103 / R01` introduced this shape for prose list items; the stand-alone action list now shares it, so an
author can point an action at a governed destination without embedding one.
 */
export interface UnoApplicationActionItem {
  readonly label: string;
  readonly linkId: string;
}

/** One entry of a stand-alone `content.actions` list: a fragment, a static outbound link, or an application reference. */
export type UnoContentActionEntry = UnoModuleContentAction;

/**
 * `UNO-WO-112 / R01`: the three closed hero-action variants the donor authors, adopted as values.
 *
 * A variant is presentation only. It never changes a destination, adds a transport, or grants a capability.
 */
export { UNO_HERO_ACTION_VARIANTS } from "./modules/props-primitives";
export type { UnoHeroActionVariant } from "./modules/props-primitives";

/**
 * `UNO-WO-112 / R01`: one authored hero action.
 *
 * Either the unchanged same-document fragment (`targetId`, registered as an in-page anchor) or one static outbound link
 * admitted only through the unchanged safe-destination classifier, plus an optional closed variant. The two destination
 * forms are mutually exclusive: an entry that carried both, or neither, is a props refusal rather than a guess.
 */
/** One authored hero action, in the one shape the module contract publishes. */
export type UnoHeroActionItem = UnoModuleHeroAction;

/** `content.actions` props, owned by the capability implementation. */
export type { UnoContentActionsProps } from "./modules/builtin/content-actions";

/** The three closed section surfaces. Adopted as *values* from the audited Foundation schema (see the ledger). */
export type UnoSectionSurface = "plain" | "muted" | "bordered";

/** The two closed section alignments, owned by the shared property primitives. */
export type { UnoSectionAlign } from "./modules/props-primitives";

/** `content.hero` props, owned by the capability implementation. */
export type { UnoContentHeroProps } from "./modules/builtin/content-hero";

/** One factual statistic, owned by the capability implementation. */
export type { UnoStatItem } from "./modules/builtin/content-stats";

/** `content.stats` props, owned by the capability implementation. */
export type { UnoContentStatsProps } from "./modules/builtin/content-stats";

/** One authored quotation, owned by the capability implementation. */
export type { UnoTestimonialItem } from "./modules/builtin/content-testimonials";

/** `content.testimonials` props, owned by the capability implementation. */
export type { UnoContentTestimonialsProps } from "./modules/builtin/content-testimonials";

/** The four closed bento tile spans, owned by the capability implementation. */
export type { UnoBentoTileSpan } from "./modules/builtin/layout-bento";

/** One bento tile, owned by the capability implementation. */
export type { UnoBentoTile } from "./modules/builtin/layout-bento";

/**
 * `layout.bento` props, owned by the capability implementation.
 *
 * `tiles` is positional: it is the same length as `children` and its `sectionId` equals the id of the child at the same
 * index, so a tile can never size a section that is not its own sibling. At least one span is non-`standard`, which is
 * what distinguishes a genuine bento from `layout.grid`.
 */
export type { UnoLayoutBentoProps } from "./modules/builtin/layout-bento";

/** One authored price, owned by the capability implementation. */
export type { UnoPricingItem } from "./modules/builtin/content-pricing";

/** `content.pricing` props, owned by the capability implementation. */
export type { UnoContentPricingProps } from "./modules/builtin/content-pricing";

/** The three closed milestone states, owned by the capability implementation. */
export type { UnoTimelineStatus } from "./modules/builtin/content-timeline";

/** One authored milestone, owned by the capability implementation. */
export type { UnoTimelineItem } from "./modules/builtin/content-timeline";

/** `content.timeline` props, owned by the capability implementation. */
export type { UnoContentTimelineProps } from "./modules/builtin/content-timeline";

/** The two closed `layout.layers` modes, owned by the capability implementation. */
export type { UnoLayoutLayersMode as UnoLayerMode } from "./modules/builtin/layout-layers";

/** `layout.layers` props, owned by the capability implementation. The children supply the layers. */
export type { UnoLayoutLayersProps } from "./modules/builtin/layout-layers";

/** One authored media item, in the one shape the module contract publishes. */
export type UnoMediaItem = UnoModuleMediaItem;

/** `media.image` props, owned by the capability implementation. */
export type { UnoMediaImageProps } from "./modules/builtin/media-image";

/** `media.video` props (native), owned by the capability implementation. */
export type { UnoMediaVideoProps } from "./modules/builtin/media-video";

/** `media.video` props (external), owned by the capability implementation. */
export type { UnoExternalVideoProps } from "./modules/builtin/media-video";

/** The closed `media.video` alternative set, owned by the capability implementation. */
export type { UnoMediaVideoAlternative } from "./modules/builtin/media-video";

/** The structural narrowing of a validated video alternative, owned by the capability implementation. */
export { isUnoExternalVideoProps } from "./modules/builtin/media-video";

/** `media.gallery` props (ordinary native grid), owned by the capability implementation. */
export type { UnoMediaGalleryGridProps } from "./modules/builtin/media-gallery";

/** One item of the opt-in list Gallery, owned by the capability implementation. */
export type { UnoMediaListItem } from "./modules/builtin/media-gallery";

/** `media.gallery` props (opt-in list), owned by the capability implementation. */
export type { UnoMediaGalleryListProps } from "./modules/builtin/media-gallery";

/** `media.gallery` props, owned by the capability implementation. */
export type { UnoMediaGalleryProps } from "./modules/builtin/media-gallery";

/** `media.carousel` props, owned by the capability implementation. */
export type { UnoMediaCarouselProps } from "./modules/builtin/media-carousel";

/** The three closed watermark alignments, owned by the capability implementation. */
export type { UnoWatermarkAlign } from "./modules/builtin/design-watermark";

/** The two closed watermark strengths, owned by the capability implementation. */
export type { UnoWatermarkStrength } from "./modules/builtin/design-watermark";

/** `design.watermark` props, owned by the capability implementation. */
export type { UnoDesignWatermarkProps } from "./modules/builtin/design-watermark";

/** The three closed motion effects, owned by the capability implementation. */
export type { UnoMotionEffect } from "./modules/builtin/design-motion";

/** The two closed motion durations, owned by the capability implementation. */
export type { UnoMotionSpeed } from "./modules/builtin/design-motion";

/** `design.motion` props, owned by the capability implementation. */
export type { UnoDesignMotionProps } from "./modules/builtin/design-motion";

/** One tab entry, owned by the capability implementation. */
export type { UnoTabEntry } from "./modules/builtin/interaction-tabs";

/** `interaction.tabs` props, owned by the capability implementation. */
export type { UnoInteractionTabsProps } from "./modules/builtin/interaction-tabs";

/** One accordion entry, owned by the capability implementation. */
export type { UnoAccordionEntry } from "./modules/builtin/interaction-accordion";

/** `interaction.accordion` props, owned by the capability implementation. */
export type { UnoInteractionAccordionProps } from "./modules/builtin/interaction-accordion";

/** `interaction.modal` props, owned by the capability implementation. */
export type { UnoInteractionModalProps } from "./modules/builtin/interaction-modal";

/** The three closed contact fields, owned by the capability implementation. */
export type { UnoContactField } from "./modules/builtin/interaction-contact";

/** `interaction.contact` props, owned by the capability implementation. */
export type { UnoInteractionContactProps } from "./modules/builtin/interaction-contact";

/** One validated module node. Layouts own typed children; the eight content modules own none. */
export type UnoSectionNode =
  | {
      readonly id: string;
      readonly module: "layout.stack";
      readonly props: UnoLayoutStackProps;
      readonly children: readonly UnoSectionNode[];
    }
  | {
      readonly id: string;
      readonly module: "layout.grid";
      readonly props: UnoLayoutGridProps;
      readonly children: readonly UnoSectionNode[];
    }
  | {
      /**
       * `UNO-WO-122 / R03`: the native closed opt-in text-only cards grid. It owns its content in `props.cards` and therefore has
       * **no** `children` key at all — the validator never reads one for this shape and refuses a node that declares one, even
       * an explicitly empty array.
       */
      readonly id: string;
      readonly module: "layout.grid";
      readonly props: UnoLayoutGridCardsProps;
      /**
       * Always empty, and never authored: the reader refuses a document that declares `children` beside `cards`, and the
       * renderer returns before reading this list. It exists so the validated node stays compatible with the existing grid
       * contract, whose consumers read `children` directly.
       */
      readonly children: readonly [];
    }
  | {
      /**
       * `UNO-WO-125 / R02`: the native closed opt-in features grid. It owns its content in `props.features` and therefore has **no**
       * `children` key at all — the validator never reads one for this shape and refuses a node that declares one, even an explicitly
       * empty array.
       */
      readonly id: string;
      readonly module: "layout.grid";
      readonly props: UnoLayoutGridFeaturesProps;
      /** Always empty, and never authored, for the same reason the cards node carries it. */
      readonly children: readonly [];
    }
  | {
      /**
       * A capability an extension registration introduced, not one of the approved vocabulary. Its props were validated by
       * its own contract, so the reader keeps them opaque: nothing generic may read into a capability it does not own. The
       * reserved `extension.` namespace keeps this member disjoint from every built-in literal.
       */
      readonly id: string;
      readonly module: `extension.${string}`;
      /**
       * The capability's own validated props, deliberately opaque to this layer: `Record<string, never>` says the generic
       * document reader may address no member here, so nothing generic can read into a capability it does not own.
       */
      readonly props: Readonly<Record<string, never>>;
      readonly children: readonly UnoSectionNode[];
    }
  | {
      readonly id: string;
      readonly module: "layout.bento";
      readonly props: UnoLayoutBentoProps;
      readonly children: readonly UnoSectionNode[];
    }
  | { readonly id: string; readonly module: "content.heading"; readonly props: UnoContentHeadingProps }
  | { readonly id: string; readonly module: "content.prose"; readonly props: UnoContentProseProps }
  | { readonly id: string; readonly module: "content.actions"; readonly props: UnoContentActionsProps }
  | { readonly id: string; readonly module: "content.hero"; readonly props: UnoContentHeroProps }
  | { readonly id: string; readonly module: "content.stats"; readonly props: UnoContentStatsProps }
  | {
      readonly id: string;
      readonly module: "content.testimonials";
      readonly props: UnoContentTestimonialsProps;
    }
  | { readonly id: string; readonly module: "content.pricing"; readonly props: UnoContentPricingProps }
  | { readonly id: string; readonly module: "content.timeline"; readonly props: UnoContentTimelineProps }
  | {
      readonly id: string;
      readonly module: "layout.layers";
      readonly props: UnoLayoutLayersProps;
      readonly children: readonly UnoSectionNode[];
    }
  | { readonly id: string; readonly module: "media.image"; readonly props: UnoMediaImageProps }
  | { readonly id: string; readonly module: "media.video"; readonly props: UnoMediaVideoAlternative }
  | { readonly id: string; readonly module: "media.gallery"; readonly props: UnoMediaGalleryProps }
  | { readonly id: string; readonly module: "media.carousel"; readonly props: UnoMediaCarouselProps }
  | { readonly id: string; readonly module: "design.watermark"; readonly props: UnoDesignWatermarkProps }
  | {
      readonly id: string;
      readonly module: "design.motion";
      readonly props: UnoDesignMotionProps;
      readonly children: readonly UnoSectionNode[];
    }
  | {
      readonly id: string;
      readonly module: "interaction.tabs";
      readonly props: UnoInteractionTabsProps;
      readonly children: readonly UnoSectionNode[];
    }
  | {
      readonly id: string;
      readonly module: "interaction.accordion";
      readonly props: UnoInteractionAccordionProps;
      readonly children: readonly UnoSectionNode[];
    }
  | {
      readonly id: string;
      readonly module: "interaction.modal";
      readonly props: UnoInteractionModalProps;
      readonly children: readonly UnoSectionNode[];
    }
  | { readonly id: string; readonly module: "interaction.contact"; readonly props: UnoInteractionContactProps };

/** The accepted, deeply frozen version-1 Page document. */
export interface UnoPageDocument {
  readonly version: 1;
  readonly title: string;
  readonly description?: string;
  readonly visibility: UnoPageVisibility;
  readonly sections: readonly UnoSectionNode[];
  /** `UNO-WO-103 / R01`: closed document-local application-link declarations, inert without a resolver. */
  readonly links?: Readonly<Record<string, UnoApplicationLink>>;
  /**
   * `F3`: the section id of the `media.image` whose owned asset is this Page's social-preview image.
   *
   * A *selection*, never a destination: the image is an asset the Page already declares, already planned and already serves, so the choice
   * adds no new file, no new route and no new owner. Naming a section that is not a `media.image` of this same document refuses the Page,
   * because a card that points at something else is a claim about a picture the Page does not have.
   */
  readonly openGraphImage?: string;
}

/**
 * The closed refusal vocabulary of this contract.
 *
 * Every literal is a fixed string this module owns, so a refusal can never echo a caller value.
 */
export type UnoPageDocumentRefusal =
  | "document:input-not-plain"
  | "document:text-not-a-string"
  | "document:text-too-large"
  | "document:json-parse"
  | "document:json-duplicate-key"
  | "document:json-unsafe"
  | "document:not-an-object"
  | "document:unexpected-key"
  | "document:unsupported-version"
  | "document:invalid-title"
  | "document:invalid-description"
  | "document:invalid-visibility"
  | "document:invalid-sections"
  | "document:unknown-module"
  | "document:renderer-unavailable"
  | "document:invalid-section"
  | "document:invalid-section-id"
  | "document:duplicate-section-id"
  | "document:invalid-props"
  | "document:invalid-children"
  | "document:too-deep"
  | "document:too-many-nodes"
  | "document:too-many-sections"
  | "document:heading-order"
  | "document:unsafe-text"
  | "document:unsafe-link"
  | "document:unresolved-target"
  | "document:home-cannot-be-unlisted"
  | "document:cyclic"
  | "document:invalid-open-graph-image"
  | "document:unreadable";

/** The same vocabulary as frozen data, so a caller can assert membership without copying literals. */
export const UNO_PAGE_DOCUMENT_REFUSAL_REASONS: readonly UnoPageDocumentRefusal[] = Object.freeze([
  "document:input-not-plain",
  "document:text-not-a-string",
  "document:text-too-large",
  "document:json-parse",
  "document:json-duplicate-key",
  "document:json-unsafe",
  "document:not-an-object",
  "document:unexpected-key",
  "document:unsupported-version",
  "document:invalid-title",
  "document:invalid-description",
  "document:invalid-visibility",
  "document:invalid-sections",
  "document:unknown-module",
  "document:renderer-unavailable",
  "document:invalid-section",
  "document:invalid-section-id",
  "document:duplicate-section-id",
  "document:invalid-props",
  "document:invalid-children",
  "document:too-deep",
  "document:too-many-nodes",
  "document:too-many-sections",
  "document:heading-order",
  "document:unsafe-text",
  "document:unsafe-link",
  "document:unresolved-target",
  "document:home-cannot-be-unlisted",
  "document:cyclic",
  "document:invalid-open-graph-image",
  "document:unreadable",
] as const);

/** The accepted document, or one closed refusal. */
export type UnoPageDocumentResult =
  | { readonly accepted: true; readonly document: UnoPageDocument }
  | { readonly accepted: false; readonly reason: UnoPageDocumentRefusal };

/** The one own-data option this contract reads. Anything else refuses. */
export interface UnoPageDocumentOptions {
  /** True only for the reserved Home Page, whose visibility can never be `unlisted`. */
  readonly reservedHome?: boolean;
}

/** A plain own-data view of an untrusted object. */
type DataRecord = Readonly<Record<string, unknown>>;

/** Internal marker for structure that must not be read at all; never escapes this module. */
class HostileStructure extends Error {}

/** Internal marker for a refused traversal; carries only a closed literal. */
class RefusedDocument extends Error {
  readonly reason: UnoPageDocumentRefusal;
  constructor(reason: UnoPageDocumentRefusal) {
    super(reason);
    this.reason = reason;
  }
}

/** The exact top-level key set of the v1 envelope; the two optional keys are listed too. */
const DOCUMENT_REQUIRED_KEYS: readonly string[] = Object.freeze(["version", "title", "sections"]);

/** The two optional top-level keys of the v1 envelope. */
const DOCUMENT_OPTIONAL_KEYS: readonly string[] = Object.freeze([
  "description",
  "visibility",
  "links",
  "openGraphImage",
]);

/** `UNO-WO-103 / R01`: one declaration id — a lowercase hyphenated content slug, at most 64 code points. */
const APPLICATION_LINK_ID_PATTERN = UNO_APPLICATION_LINK_ID_PATTERN;

/**
 * `F1`: the closed shape of an authored *place* id.
 *
 * A place id is the author's own local name for a physical place inside one Site's declaration, so it is a lowercase slug and
 * nothing more: no path separator, no colon, no `#`, no whitespace. The place contract applies the same bound; this pattern is
 * what the *document* is allowed to name, and it is deliberately narrower than a fact id so the two selectors cannot be
 * confused for one another.
 */
const PLACE_ID_PATTERN = /^[a-z0-9][a-z0-9._-]{0,63}$/u;

/** One declared opaque application key: lowercase ASCII words separated by a single dot or hyphen, at most 96. */
const APPLICATION_LINK_KEY_PATTERN = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/u;

/** The three prototype-pollution keys a JSON object may never carry. */
const FORBIDDEN_KEYS: readonly string[] = Object.freeze(["__proto__", "constructor", "prototype"]);

/** A lowercase, hyphenated section identifier. */
const SECTION_ID = UNO_SECTION_ID_PATTERN;

/** One bounded refusal, used for every early exit. */
function refuseDocument(reason: UnoPageDocumentRefusal): UnoPageDocumentResult {
  return Object.freeze({ accepted: false, reason });
}

/**
 * Count Unicode code points — not UTF-16 code units and not grapheme clusters.
 *
 * A `for…of` iteration over a string yields one full code point per step, but the loop binding is unused here, so the
 * walk is written explicitly: an astral character occupies two code units and is counted once by skipping its low
 * surrogate, while a lone surrogate is counted once and never repaired. No array is allocated and no regular
 * expression is compiled, so a bounded 4000-code-point text costs one linear pass.
 */
function codePointLength(value: string): number {
  let count = 0;
  for (let index = 0; index < value.length; index += 1) {
    const point = value.codePointAt(index) ?? 0;
    count += 1;
    if (point > 0xffff) index += 1;
  }
  return count;
}

/**
 * `UNO-WO-116 / R01`: the one shared Unicode well-formedness decision.
 *
 * A JavaScript string is a UTF-16 code-unit sequence, so it can hold a lone high surrogate, a lone low surrogate, or a
 * reversed pair — sequences that no well-formed Unicode text can contain and that no UTF-8 encoder will accept. Such a
 * value cannot be represented faithfully, so every Markdown-capable authored field refuses it here instead of publishing a
 * replacement character, a mangled glyph or a silently dropped code unit. Valid astral pairs, combining sequences and any
 * mixture of scripts are all well-formed and stay accepted; nothing is replaced, trimmed or normalised.
 *
 * This is a decision, not a repair: the reader, the Markdown field reader and the family composer all consume this one
 * function, so there is a single definition of "well-formed" rather than a per-family patch.
 */
export function isWellFormedUnicodeText(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const unit = value.charCodeAt(index);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = value.charCodeAt(index + 1);
      // A high surrogate must be followed by a low surrogate: a lone high surrogate, or a reversed/interrupted pair, fails.
      if (!(next >= 0xdc00 && next <= 0xdfff)) return false;
      index += 1;
      continue;
    }
    // A low surrogate that was not consumed as the second half of a valid pair has no lead: it can never be well-formed.
    if (unit >= 0xdc00 && unit <= 0xdfff) return false;
  }
  return true;
}

/** The UTF-8 byte length of one string, so the source cap is a byte cap rather than a character guess. */
function utf8ByteLength(value: string): number {
  let bytes = 0;
  for (const character of value) {
    const point = character.codePointAt(0) ?? 0;
    if (point <= 0x7f) bytes += 1;
    else if (point <= 0x7ff) bytes += 2;
    else if (point <= 0xffff) bytes += 3;
    else bytes += 4;
  }
  return bytes;
}

/**
 * Read an untrusted value as a plain record of own enumerable **data** properties.
 *
 * A non-object (including `null` and an array) answers `null`; a non-plain prototype, any symbol key or any
 * accessor throws `HostileStructure`, so no getter is invoked while the input is being classified.
 */
function readPlainData(value: unknown): DataRecord | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) throw new HostileStructure();
  if (Object.getOwnPropertySymbols(value).length > 0) throw new HostileStructure();
  const copy = Object.create(null) as Record<string, unknown>;
  for (const key of Object.keys(value)) {
    if (FORBIDDEN_KEYS.includes(key)) throw new RefusedDocument("document:json-unsafe");
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (descriptor === undefined || !("value" in descriptor)) throw new HostileStructure();
    copy[key] = descriptor.value;
  }
  return copy;
}

/** Exactly the declared keys, no more and no fewer. */
function hasExactlyKeys(record: DataRecord, required: readonly string[], optional: readonly string[]): boolean {
  const own = Object.keys(record);
  for (const key of own) {
    if (!required.includes(key) && !optional.includes(key)) return false;
  }
  for (const key of required) {
    if (!Object.prototype.hasOwnProperty.call(record, key)) return false;
  }
  return true;
}

/** Deep-freeze a freshly built structure so no caller can later rewrite an accepted document. */
function deepFreeze<T>(value: T): T {
  if (typeof value !== "object" || value === null) return value;
  for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child);
  return Object.freeze(value);
}

/** The closed reasons a bounded authored text may be refused, per field family. */
type TextRefusal = "document:invalid-title" | "document:invalid-description" | "document:invalid-props" | "document:unsafe-text";

/** One bounded authored text, or the field-family refusal. Empty is refused only where required. */
function readBoundedText(
  value: unknown,
  maxCodePoints: number,
  refusal: TextRefusal,
  allowEmpty: boolean,
  allowNewlines: boolean,
): string {
  if (typeof value !== "string") throw new RefusedDocument(refusal);
  if (!allowEmpty && value.trim().length === 0) throw new RefusedDocument(refusal);
  if (codePointLength(value) > maxCodePoints) throw new RefusedDocument(refusal);
  for (const character of value) {
    const point = character.codePointAt(0) ?? 0;
    if (point === 0) throw new RefusedDocument("document:unsafe-text");
    if (point < 0x20 && point !== 0x09 && !(allowNewlines && (point === 0x0a || point === 0x0d))) {
      throw new RefusedDocument("document:unsafe-text");
    }
    if (point === 0x7f) throw new RefusedDocument("document:unsafe-text");
  }
  if (/<[a-zA-Z/!]/u.test(value)) throw new RefusedDocument("document:unsafe-text");
  if (/(?:javascript|vbscript|data)\s*:/iu.test(value)) throw new RefusedDocument("document:unsafe-text");
  return value;
}

/**
 * A strict JSON reader.
 *
 * `JSON.parse` is deliberately not used for authored text: it keeps the **last** duplicate key without telling
 * anyone, so `{"title":"A","title":"B"}` would silently become one document. This reader refuses duplicates,
 * refuses the three prototype-pollution keys, refuses unescaped control characters, caps depth and node count,
 * and never evaluates anything. Numbers are read with the exact JSON grammar and converted once.
 */
class StrictJsonReader {
  private readonly text: string;
  private index = 0;
  private nodes = 0;

  constructor(text: string) {
    this.text = text;
  }

  /** The whole text as one value, or a closed refusal. */
  read(): unknown {
    this.skipWhitespace();
    const value = this.readValue(0);
    this.skipWhitespace();
    if (this.index !== this.text.length) throw new RefusedDocument("document:json-parse");
    return value;
  }

  private skipWhitespace(): void {
    while (this.index < this.text.length) {
      const code = this.text.charCodeAt(this.index);
      if (code === 0x20 || code === 0x09 || code === 0x0a || code === 0x0d) this.index += 1;
      else return;
    }
  }

  private readValue(depth: number): unknown {
    if (depth > UNO_PAGE_DOCUMENT_LIMITS.jsonDepth) throw new RefusedDocument("document:json-parse");
    this.nodes += 1;
    if (this.nodes > UNO_PAGE_DOCUMENT_LIMITS.jsonNodes) throw new RefusedDocument("document:json-parse");
    const character = this.text.charAt(this.index);
    if (character === "") throw new RefusedDocument("document:json-parse");
    if (character === "{") return this.readObject(depth + 1);
    if (character === "[") return this.readArray(depth + 1);
    if (character === '"') return this.readString();
    if (character === "t") return this.readLiteral("true", true);
    if (character === "f") return this.readLiteral("false", false);
    if (character === "n") return this.readLiteral("null", null);
    if (character === "-" || (character >= "0" && character <= "9")) return this.readNumber();
    throw new RefusedDocument("document:json-parse");
  }

  private readObject(depth: number): Record<string, unknown> {
    this.index += 1;
    const record = Object.create(null) as Record<string, unknown>;
    const seen = new Set<string>();
    this.skipWhitespace();
    if (this.text.charAt(this.index) === "}") {
      this.index += 1;
      return record;
    }
    for (;;) {
      this.skipWhitespace();
      if (this.text.charAt(this.index) !== '"') throw new RefusedDocument("document:json-parse");
      const key = this.readString();
      if (FORBIDDEN_KEYS.includes(key)) throw new RefusedDocument("document:json-unsafe");
      if (seen.has(key)) throw new RefusedDocument("document:json-duplicate-key");
      seen.add(key);
      this.skipWhitespace();
      if (this.text.charAt(this.index) !== ":") throw new RefusedDocument("document:json-parse");
      this.index += 1;
      this.skipWhitespace();
      record[key] = this.readValue(depth);
      this.skipWhitespace();
      const next = this.text.charAt(this.index);
      if (next === ",") {
        this.index += 1;
        continue;
      }
      if (next === "}") {
        this.index += 1;
        return record;
      }
      throw new RefusedDocument("document:json-parse");
    }
  }

  private readArray(depth: number): unknown[] {
    this.index += 1;
    const entries: unknown[] = [];
    this.skipWhitespace();
    if (this.text.charAt(this.index) === "]") {
      this.index += 1;
      return entries;
    }
    for (;;) {
      this.skipWhitespace();
      entries.push(this.readValue(depth));
      this.skipWhitespace();
      const next = this.text.charAt(this.index);
      if (next === ",") {
        this.index += 1;
        continue;
      }
      if (next === "]") {
        this.index += 1;
        return entries;
      }
      throw new RefusedDocument("document:json-parse");
    }
  }

  private readString(): string {
    this.index += 1;
    let value = "";
    for (;;) {
      if (this.index >= this.text.length) throw new RefusedDocument("document:json-parse");
      const character = this.text.charAt(this.index);
      const code = this.text.charCodeAt(this.index);
      if (character === '"') {
        this.index += 1;
        return value;
      }
      if (character === "\\") {
        this.index += 1;
        const escape = this.text.charAt(this.index);
        this.index += 1;
        if (escape === '"') value += '"';
        else if (escape === "\\") value += "\\";
        else if (escape === "/") value += "/";
        else if (escape === "b") value += "\b";
        else if (escape === "f") value += "\f";
        else if (escape === "n") value += "\n";
        else if (escape === "r") value += "\r";
        else if (escape === "t") value += "\t";
        else if (escape === "u") {
          const hex = this.text.slice(this.index, this.index + 4);
          if (!/^[0-9a-fA-F]{4}$/u.test(hex)) throw new RefusedDocument("document:json-parse");
          value += String.fromCharCode(Number.parseInt(hex, 16));
          this.index += 4;
        } else {
          throw new RefusedDocument("document:json-parse");
        }
        continue;
      }
      if (code < 0x20) throw new RefusedDocument("document:json-parse");
      value += character;
      this.index += 1;
    }
  }

  private readLiteral(token: string, value: boolean | null): boolean | null {
    if (this.text.slice(this.index, this.index + token.length) !== token) {
      throw new RefusedDocument("document:json-parse");
    }
    this.index += token.length;
    return value;
  }

  private readNumber(): number {
    const match = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/u.exec(this.text.slice(this.index));
    if (match === null || match[0].length === 0) throw new RefusedDocument("document:json-parse");
    this.index += match[0].length;
    const value = Number(match[0]);
    if (!Number.isFinite(value)) throw new RefusedDocument("document:json-parse");
    return value;
  }
}

/** The one mutable traversal state of a single validation. */
interface WalkState {
  readonly lookup: PageCapabilityLookup;
  readonly ids: Set<string>;
  readonly targets: string[];
  /** `UNO-WO-103 / R01`: every `linkId` actually used, checked against the document's own declarations. */
  readonly linkIds: string[];
  nodes: number;
  lastHeadingLevel: number;
}

/** One bounded, non-sparse list of typed children. The bounds are the module's own, never a global guess. */
function readChildren(
  value: unknown,
  depth: number,
  state: WalkState,
  seen: WeakSet<object>,
  min: number = 1,
  max: number = UNO_PAGE_DOCUMENT_LIMITS.layoutChildren,
): UnoSectionNode[] {
  if (!Array.isArray(value)) throw new RefusedDocument("document:invalid-children");
  if (value.length < min || value.length > max) {
    throw new RefusedDocument("document:invalid-children");
  }
  const children: UnoSectionNode[] = [];
  for (let index = 0; index < value.length; index += 1) {
    // Sparse arrays are refused rather than read as `undefined`.
    if (!(index in value)) throw new RefusedDocument("document:invalid-children");
    children.push(readNode(value[index], depth, state, seen));
  }
  return children;
}

/**
 * One closed hero action list: bounded, plain, and exactly one destination per entry.
 *
 * `UNO-WO-112 / R01`: the entry is either the unchanged same-document fragment `{label,targetId}` — which still registers
 * its target for the existing anchor check — or one static outbound `{label,href}` admitted only through the unchanged
 * `classifyAuthorDestination` as exactly `mailto` or `https`. Both forms accept the closed optional `variant`. A mixed or
 * destination-less entry is a props refusal before any label is read, so a malformed entry can never be reinterpreted.
 */
function readActionItems(
  value: unknown,
  state: WalkState,
  max: number = UNO_PAGE_DOCUMENT_LIMITS.actionItems,
): UnoHeroActionItem[] {
  if (!Array.isArray(value)) throw new RefusedDocument("document:invalid-props");
  if (value.length < 1 || value.length > max) {
    throw new RefusedDocument("document:invalid-props");
  }
  const items: UnoHeroActionItem[] = [];
  for (let index = 0; index < value.length; index += 1) {
    if (!(index in value)) throw new RefusedDocument("document:invalid-props");
    const item = readPlainData(value[index]);
    if (item === null) throw new RefusedDocument("document:invalid-props");
    const isFragment = hasExactlyKeys(item, ["label", "targetId"], ["variant"]);
    const isOutbound = hasExactlyKeys(item, ["label", "href"], ["variant"]);
    // Exactly one destination shape, never both and never neither.
    if (isFragment === isOutbound) throw new RefusedDocument("document:invalid-props");
    const label = readBoundedText(
      item["label"],
      UNO_PAGE_DOCUMENT_LIMITS.labelCodePoints,
      "document:invalid-props",
      false,
      false,
    );
    const variant = optionalHeroActionVariant(item["variant"]);
    if (isFragment) {
      const targetId = item["targetId"];
      if (typeof targetId !== "string" || !SECTION_ID.test(targetId)) {
        throw new RefusedDocument("document:unsafe-link");
      }
      items.push({ label, targetId, ...(variant === undefined ? {} : { variant }) });
      state.targets.push(targetId);
      continue;
    }
    // A destination that is not even a string is a *shape* refusal; only a string can be an unsafe-link refusal.
    const href = item["href"];
    if (typeof href !== "string") throw new RefusedDocument("document:invalid-props");
    const verdict = classifyAuthorDestination(href);
    if (!verdict.accepted || (verdict.category !== "mailto" && verdict.category !== "https")) {
      throw new RefusedDocument("document:unsafe-link");
    }
    items.push({ label, href: verdict.href, ...(variant === undefined ? {} : { variant }) });
  }
  return items;
}

/**
 * `UNO-WO-124 / R07`: one card's optional single action, adopting Hero's own **static outbound** contract.
 *
 * The shape is exactly `{label, href}` with the closed optional `variant`, and the destination must be classified by the
 * unchanged `classifyAuthorDestination` as precisely `mailto` or `https` — so a `tel:`, provider, relative, `javascript:` or
 * otherwise unrepresentable destination is the same `unsafe-link` refusal Hero gives it. A card owns no section target and no
 * route projection, so the `targetId`, `linkId` and `routeTarget` intents are shape refusals here rather than being resolved.
 */
function readCardAction(value: unknown): UnoOutboundActionItem & { readonly variant?: UnoHeroActionVariant } {
  const item = readPlainData(value);
  if (item === null) throw new RefusedDocument("document:invalid-props");
  if (!hasExactlyKeys(item, ["label", "href"], ["variant"])) throw new RefusedDocument("document:invalid-props");
  const label = readBoundedText(
    item["label"],
    UNO_PAGE_DOCUMENT_LIMITS.labelCodePoints,
    "document:invalid-props",
    false,
    false,
  );
  const variant = optionalHeroActionVariant(item["variant"]);
  // A non-string destination is a *shape* refusal; only a string can be an unsafe-link refusal.
  const href = item["href"];
  if (typeof href !== "string") throw new RefusedDocument("document:invalid-props");
  const verdict = classifyAuthorDestination(href);
  if (!verdict.accepted || (verdict.category !== "mailto" && verdict.category !== "https")) {
    throw new RefusedDocument("document:unsafe-link");
  }
  return { label, href: verdict.href, ...(variant === undefined ? {} : { variant }) };
}
/** The closed optional hero-action variant, or a props refusal for any other value. */
function optionalHeroActionVariant(value: unknown): UnoHeroActionVariant | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !(UNO_HERO_ACTION_VARIANTS as readonly string[]).includes(value)) {
    throw new RefusedDocument("document:invalid-props");
  }
  return value as UnoHeroActionVariant;
}

/** The grid-only item semantics: the two shared ones plus `list`, which `layout.bento` never accepts. */
/**
 * `UNO-WO-081 / R01`, completed by `F6.7`: one closed stand-alone `content.actions` list that accepts a strictly disjoint union.
 *
 * Each entry is exactly `{label,targetId}` â€” the unchanged same-document fragment, which still registers its target for
 * the existing target verification â€” or exactly `{label,href}`, whose destination must be classified by the unchanged
 * `classifyAuthorDestination` as precisely `mailto` or `https`. A superset, a mixed pair, an empty entry, a wrong
 * category, an encoded scheme or any other classifier refusal refuses the **whole** Page: no entry is ever dropped, no
 * `targetId` ever falls through to `href`, and no outbound entry invents a `state.targets` fact.
 *
 * `F6.7` adds the two destination forms the donor authors beside those: `{label,linkId}`, an application reference this document
 * resolves itself, and `{label,routeTarget}`, a site-local route kept as an intent for the serving boundary to prove against the
 * same Site's published Pages. Every shape may also carry the donor's closed optional `variant`, which is presentation only.
 */
function readContentActions(value: unknown, state: WalkState): UnoContentActionEntry[] {
  if (!Array.isArray(value)) throw new RefusedDocument("document:invalid-props");
  if (value.length < 1 || value.length > UNO_PAGE_DOCUMENT_LIMITS.actionItems) {
    throw new RefusedDocument("document:invalid-props");
  }
  const items: UnoContentActionEntry[] = [];
  for (let index = 0; index < value.length; index += 1) {
    if (!(index in value)) throw new RefusedDocument("document:invalid-props");
    const item = readPlainData(value[index]);
    if (item === null) throw new RefusedDocument("document:invalid-props");
    const isFragment = hasExactlyKeys(item, ["label", "targetId"], ["variant"]);
    const isOutbound = hasExactlyKeys(item, ["label", "href"], ["variant"]);
    const isReference = hasExactlyKeys(item, ["label", "linkId"], ["variant"]);
    const isRoute = hasExactlyKeys(item, ["label", "routeTarget"], ["variant"]);
    // Exactly one shape, never two and never none: a mixed or superset entry is a props refusal before any label or
    // destination is read, so a malformed entry can never be reinterpreted as another form.
    if (Number(isFragment) + Number(isOutbound) + Number(isReference) + Number(isRoute) !== 1) {
      throw new RefusedDocument("document:invalid-props");
    }
    const label = readBoundedText(
      item["label"],
      UNO_PAGE_DOCUMENT_LIMITS.labelCodePoints,
      "document:invalid-props",
      false,
      false,
    );
    // Presentation only: a variant renames nothing and reaches no destination, so it is read once for every shape.
    const variant = optionalHeroActionVariant(item["variant"]);
    const shaped = <T extends Record<string, unknown>>(entry: T): T | (T & { variant: UnoHeroActionVariant }) =>
      variant === undefined ? entry : { ...entry, variant };
    if (isFragment) {
      const targetId = item["targetId"];
      if (typeof targetId !== "string" || !SECTION_ID.test(targetId)) {
        throw new RefusedDocument("document:unsafe-link");
      }
      items.push(shaped({ label, targetId }));
      state.targets.push(targetId);
      continue;
    }
    if (isReference) {
      const linkId = readListItemLinkId(item["linkId"]);
      state.linkIds.push(linkId);
      items.push(shaped({ label, linkId }));
      continue;
    }
    if (isRoute) {
      // A site-local route is a *shape* here and an intent at the serving boundary: this reader proves only that it is a
      // route path this product could publish, and registers nothing, because a route becomes a destination only when the
      // publication authority proves a Page of the same Site at it.
      const routeTarget = item["routeTarget"];
      if (typeof routeTarget !== "string" || !isPageRoutePath(routeTarget)) {
        throw new RefusedDocument("document:invalid-props");
      }
      items.push(shaped({ label, routeTarget }));
      continue;
    }
    // A destination that is not even a string is a *shape* refusal; only a string can be a link refusal. This keeps
    // "no destination at all" distinguishable from "a destination Uno refuses to emit".
    const href = item["href"];
    if (typeof href !== "string") throw new RefusedDocument("document:invalid-props");
    const verdict = classifyAuthorDestination(href);
    if (!verdict.accepted || (verdict.category !== "mailto" && verdict.category !== "https")) {
      throw new RefusedDocument("document:unsafe-link");
    }
    items.push(shaped({ label, href: verdict.href }));
  }
  return items;
}
function optionalGridItemSemantics(
  itemSemantics: unknown,
): UnoGridItemSemantics | UnoGridListSemantics | undefined {
  if (itemSemantics === undefined) return undefined;
  if (itemSemantics === "plain" || itemSemantics === "article" || itemSemantics === "list") return itemSemantics;
  throw new RefusedDocument("document:invalid-props");
}

/** A two-column ratio; any declared ratio on one, three or four columns is refused rather than ignored. */
function optionalGridRatio(columns: 1 | 2 | 3 | 4, ratio: unknown): UnoGridRatio | undefined {
  if (ratio === undefined) return undefined;
  if (columns !== 2) throw new RefusedDocument("document:invalid-props");
  if (ratio === "equal" || ratio === "start-wide" || ratio === "end-wide") return ratio;
  throw new RefusedDocument("document:invalid-props");
}

/**
 * One array index read as an own **data** property.
 *
 * A sparse index, a getter, or an inherited value is refused, so parsing never executes authored code.
 */
function ownArrayItem(array: readonly unknown[], index: number): unknown {
  const slot = Object.getOwnPropertyDescriptor(array, String(index));
  if (slot === undefined || !("value" in slot)) throw new RefusedDocument("document:invalid-props");
  return slot.value;
}



/**
 * `UNO-WO-116 / R01`: one **Markdown-capable** authored field in its plain form.
 *
 * Every Markdown-capable field is published either as the accepted Markdown AST or as inert plain text; the two forms are
 * one contract, so the plain form cannot be laxer than the Markdown form. A lone or reversed surrogate refuses the field
 * here — by the single shared decision — rather than reaching a visitor as a literal replacement character. Nothing about
 * the plain-text counting contract changes: a well-formed astral pair still counts once, and a plain field that is not
 * Markdown-capable keeps its previous acceptance exactly.
 */
function readMarkdownCapableText(value: unknown, maxCodePoints: number, allowNewlines: boolean): string {
  const text = readBoundedText(value, maxCodePoints, "document:invalid-props", false, allowNewlines);
  if (!isWellFormedUnicodeText(text)) throw new RefusedDocument("document:invalid-props");
  return text;
}

/** One optional Markdown-capable field: absent stays absent, a present value must be safe plain and well-formed text. */
function optionalMarkdownCapableText(
  value: unknown,
  maxCodePoints: number,
  allowNewlines: boolean,
): string | undefined {
  if (value === undefined) return undefined;
  return readMarkdownCapableText(value, maxCodePoints, allowNewlines);
}



/** `markdown` is the literal `true` or absent; a declared `false` is a crossed shape and is refused. */
function optionalProseMarkdown(value: unknown): true | undefined {
  if (value === undefined) return undefined;
  if (value === true) return true;
  throw new RefusedDocument("document:invalid-props");
}

/**
 * One Markdown field, validated by the shared bounded reader.
 *
 * The plain-text reader still runs first, so control characters, markup and encoded schemes are refused by the same rules
 * as every other authored field. A field the Markdown reader refuses (raw HTML, an image, an unsafe destination, an
 * unbalanced construct, ill-formed Unicode or a cap) refuses the document rather than yielding a partial render.
 *
 * `UNO-WO-116 / R02`: the caller passes the field's own newline policy, so a declared-Markdown field keeps exactly the
 * newline rules it had as text instead of borrowing the most permissive one.
 */
function requireFamilyMarkdown(value: unknown, codePointLimit: number, allowNewlines = true): string {
  const text = readBoundedText(value, codePointLimit, "document:invalid-props", false, allowNewlines);
  if (!readUnoFamilyMarkdown(text).ok) throw new RefusedDocument("document:invalid-props");
  return text;
}




/** One `linkId`: a bounded lowercase content slug, never a URL, key, host or scheme. */
function readListItemLinkId(value: unknown): string {
  if (typeof value !== "string") throw new RefusedDocument("document:invalid-props");
  if (value.length === 0 || value.length > 64) throw new RefusedDocument("document:invalid-props");
  if (!APPLICATION_LINK_ID_PATTERN.test(value)) throw new RefusedDocument("document:invalid-props");
  return value;
}

/**
 * `UNO-WO-103 / R01`: the document-local `links` record — at most 32 closed `applicationLink` declarations.
 *
 * A declaration carries only an opaque lowercase key; it can never name a Site, Facet, route, locale, publication state
 * or resolver. Duplicate ids are impossible in an own-data record, and any duplicate JSON member was already refused by
 * the strict reader before this function ran. A declaration nobody references is legal and simply never activates.
 */
function readDocumentLinks(value: unknown): Readonly<Record<string, UnoApplicationLink>> | undefined {
  if (value === undefined) return undefined;
  const record = readPlainData(value);
  if (record === null) throw new RefusedDocument("document:invalid-props");
  const ids = Object.keys(record);
  if (ids.length > 32) throw new RefusedDocument("document:invalid-props");
  const links: Record<string, UnoApplicationLink> = {};
  for (const id of ids) {
    if (id.length === 0 || id.length > 64 || !APPLICATION_LINK_ID_PATTERN.test(id)) {
      throw new RefusedDocument("document:invalid-props");
    }
    const entry = readPlainData(record[id]);
    if (entry === null || !hasExactlyKeys(entry, ["reference", "key"], ["fact", "place"])) {
      throw new RefusedDocument("document:invalid-props");
    }
    if (entry["reference"] !== "applicationLink") throw new RefusedDocument("document:invalid-props");
    const key = entry["key"];
    if (typeof key !== "string" || key.length === 0 || key.length > 96 || !APPLICATION_LINK_KEY_PATTERN.test(key)) {
      throw new RefusedDocument("document:invalid-props");
    }
    // A selection must be a well-formed qualified fact id. A typo is refused here rather than becoming an inert link the
    // author cannot explain, and nothing about the fact — not its value, not its owner — is read.
    const selection = entry["fact"];
    if (selection !== undefined && parseUnoFactId(selection) === null) {
      throw new RefusedDocument("document:invalid-props");
    }
    const place = entry["place"];
    if (place !== undefined && (typeof place !== "string" || !PLACE_ID_PATTERN.test(place))) {
      throw new RefusedDocument("document:invalid-props");
    }
    // A reference means one governed thing. Naming a fact and a place at once is a declaration nobody can satisfy.
    if (selection !== undefined && place !== undefined) {
      throw new RefusedDocument("document:invalid-props");
    }
    links[id] = Object.freeze({
      reference: "applicationLink" as const,
      key,
      ...(selection === undefined ? {} : { fact: selection as string }),
      ...(place === undefined ? {} : { place: place as string }),
    });
  }
  return Object.freeze(links);
}



/** The closed optional surface of the three new content modules. */
function optionalSurface(surface: unknown): UnoSectionSurface | undefined {
  if (surface === undefined) return undefined;
  if (surface === "plain" || surface === "muted" || surface === "bordered") return surface;
  throw new RefusedDocument("document:invalid-props");
}


/** The closed optional alignment of the three new content modules. */
function optionalAlign(align: unknown): UnoSectionAlign | undefined {
  const read = readOptionalSectionAlign(align);
  if (read === null) throw new RefusedDocument("document:invalid-props");
  return read;
}


/**
 * One optional authored text: absent stays absent, and a present value must be safe and non-empty.
 *
 * `undefined` is the ONLY way to be absent. An empty or whitespace-only string is an authored mistake that would
 * render an empty element, so it refuses instead of disappearing silently.
 */
function optionalBoundedText(
  value: unknown,
  maxCodePoints: number,
  allowNewlines: boolean,
): string | undefined {
  if (value === undefined) return undefined;
  return readBoundedText(value, maxCodePoints, "document:invalid-props", false, allowNewlines);
}







/**
 * One optional authored section heading and its closed level, obeying the incremental Page heading contract.
 *
 * `level` is required exactly when a heading is authored: a level with no heading would imply a heading this module
 * does not render, and a heading with no level would leave its rank to guesswork. A present heading must also obey
 * `lastHeadingLevel + 1`, exactly as `content.heading` does, so no module can skip a level in the outline.
 */
function readOptionalHeading(
  props: DataRecord,
  state: WalkState,
): { readonly heading: string | undefined; readonly level: 2 | 3 | 4 | 5 | 6 | undefined } {
  const heading = optionalBoundedText(props["heading"], UNO_PAGE_DOCUMENT_LIMITS.labelCodePoints, true);
  const rawLevel = props["level"];
  if (heading === undefined) {
    if (rawLevel !== undefined) throw new RefusedDocument("document:invalid-props");
    return { heading, level: undefined };
  }
  if (rawLevel !== 2 && rawLevel !== 3 && rawLevel !== 4 && rawLevel !== 5 && rawLevel !== 6) {
    throw new RefusedDocument("document:invalid-props");
  }
  if (rawLevel > state.lastHeadingLevel + 1) throw new RefusedDocument("document:heading-order");
  state.lastHeadingLevel = rawLevel;
  return { heading, level: rawLevel };
}

/** One authored owned-asset reference for one purpose, or a props refusal. */
function readOwnedAsset(value: unknown, purpose: UnoOwnedMediaPurpose): UnoOwnedAssetRef {
  const decision = readUnoOwnedAssetRef(value, purpose);
  if (!decision.ok) throw new RefusedDocument("document:invalid-props");
  return decision.decision.ref;
}


/** One optional media caption; an absent caption stays absent rather than becoming an empty string. */
function readOptionalCaption(value: unknown): string | undefined {
  return optionalBoundedText(value, UNO_PAGE_DOCUMENT_LIMITS.mediaCaptionCodePoints, true);
}

/**
 * One bounded ordered media item list for `media.gallery` and `media.carousel`.
 *
 * Every item carries its own owned asset and its own non-empty authored alternative, so no item can inherit, borrow or
 * silently reuse a neighbour's description. Captions are optional and never invented.
 */
function readMediaItems(value: unknown, min: number, max: number): UnoMediaItem[] {
  if (!Array.isArray(value)) throw new RefusedDocument("document:invalid-props");
  if (value.length < min || value.length > max) throw new RefusedDocument("document:invalid-props");
  const items: UnoMediaItem[] = [];
  for (let index = 0; index < value.length; index += 1) {
    if (!(index in value)) throw new RefusedDocument("document:invalid-props");
    const item = readPlainData(value[index]);
    if (item === null) throw new RefusedDocument("document:invalid-props");
    if (!hasExactlyKeys(item, ["asset", "alt"], ["caption"])) throw new RefusedDocument("document:invalid-props");
    const asset = readOwnedAsset(item["asset"], "image");
    const alt = readBoundedText(
      item["alt"],
      UNO_PAGE_DOCUMENT_LIMITS.mediaAltCodePoints,
      "document:invalid-props",
      false,
      false,
    );
    const caption = readOptionalCaption(item["caption"]);
    items.push({ asset, alt, ...(caption === undefined ? {} : { caption }) });
  }
  return items;
}

/**
 * One optional closed column intent for the opt-in list Gallery; absence keeps the donor's responsive default.
 *
 * `UNO-WO-121 / R01`: an authored intent must be one of the three closed literals, and an absent one is never coerced to
 * `3` — it stays absent so the renderer can apply the donor's own three/two/one default instead of an invented intent.
 */
function optionalGalleryColumns(value: unknown): 2 | 3 | 4 | undefined {
  if (value === undefined) return undefined;
  if (value === 2 || value === 3 || value === 4) return value;
  throw new RefusedDocument("document:invalid-props");
}









/**
 * Validate one section node, its closed props and — for the two layouts — its typed children.
 *
 * Order matters: the identifier is claimed first so a duplicate is reported as a duplicate rather than as
 * whatever else is wrong with the node, and the module literal is checked against the immutable registry
 * before `document:renderer-unavailable` can be claimed, so the two module refusals stay distinguishable.
 */




/** Re-throw one document refusal as the single signal a capability may raise, and leave anything else untouched. */
function asModuleRead<T>(read: () => T): T {
  try {
    return read();
  } catch (error) {
    if (error instanceof RefusedDocument) {
      const reason = error.reason;
      if ((UNO_MODULE_REFUSALS as readonly string[]).includes(reason)) {
        throw new UnoModuleRefusalSignal(reason as UnoModuleRefusal);
      }
    }
    throw error;
  }
}

/**
 * The document's authored-content readers, projected for capability use.
 *
 * One implementation, one set of refusal reasons, one definition of safe. A capability composes these instead of
 * importing the reader, so no rule is restated and no dependency points outward.
 */
function moduleAuthoredReaders(state: WalkState): UnoModuleAuthoredReaders {
  return {
    hasExactlyKeys,
    readPlainData,
    readArrayItem: ownArrayItem,
    readText: (value, maxCodePoints, allowNewlines, allowEmpty = false) =>
      asModuleRead(() =>
        readBoundedText(value, maxCodePoints, "document:invalid-props", allowEmpty, allowNewlines),
      ),
    readMarkdownCapableText: (value, maxCodePoints, allowNewlines) =>
      asModuleRead(() => readMarkdownCapableText(value, maxCodePoints, allowNewlines)),
    optionalMarkdownCapableText: (value, maxCodePoints, allowNewlines) =>
      asModuleRead(() => optionalMarkdownCapableText(value, maxCodePoints, allowNewlines)),
    readMarkdownFlag: (value) => asModuleRead(() => optionalProseMarkdown(value)),
    readFamilyMarkdown: (value, codePointLimit, allowNewlines = true) =>
      asModuleRead(() => requireFamilyMarkdown(value, codePointLimit, allowNewlines)),
    readOwnedAsset: (value, purpose) => asModuleRead(() => readOwnedAsset(value, purpose)),
    readMediaItems: (value, min, max) => asModuleRead(() => readMediaItems(value, min, max)),
    readOutboundAction: (value) => asModuleRead(() => readCardAction(value)),
    readHeading: (props) => asModuleRead(() => readOptionalHeading(props as DataRecord, state)),
    claimHeadingLevel: (level) =>
      asModuleRead(() => {
        if (level > state.lastHeadingLevel + 1) throw new RefusedDocument("document:heading-order");
        state.lastHeadingLevel = level;
      }),
    readSurface: (value) => asModuleRead(() => optionalSurface(value)),
    readGalleryColumns: (value) => asModuleRead(() => optionalGalleryColumns(value)),
    readGridItemSemantics: (value) => asModuleRead(() => optionalGridItemSemantics(value)),
    readGridRatio: (columns, value) => asModuleRead(() => optionalGridRatio(columns, value)),
    optionalText: (value, maxCodePoints, allowNewlines) =>
      asModuleRead(() => optionalBoundedText(value, maxCodePoints, allowNewlines)),
    readAlign: (value) => asModuleRead(() => optionalAlign(value)),
    readHeroActions: (value, max) => asModuleRead(() => readActionItems(value, state, max)),
    readContentActions: (value) => asModuleRead(() => readContentActions(value, state)),
    readApplicationLinkId: (value) =>
      asModuleRead(() => {
        const linkId = readListItemLinkId(value);
        // The reference is recorded here, so the document's own resolution still sees every declared link.
        state.linkIds.push(linkId);
        return linkId;
      }),
    isSectionId,
    // The document's own caps, read-only: a capability consults a bound, it never defines one.
    limits: UNO_PAGE_DOCUMENT_LIMITS,
  };
}

/** The context one capability receives: recording callbacks, the outline and the document's authored-content readers. */
function moduleReadContext(state: WalkState): UnoModuleReadContext {
  return Object.freeze({
    textLimit: UNO_PAGE_DOCUMENT_LIMITS.textCodePoints,
    requireSectionTarget: (target: string) => state.targets.push(target),
    requireApplicationLink: (link: string) => state.linkIds.push(link),
    // Owned-asset-bearing modules stay legacy until their reference collector is migrated.
    requireAsset: (asset: string) => {
      void asset;
      throw new RefusedDocument("document:invalid-props");
    },
    authored: moduleAuthoredReaders(state),
  });
}

/**
 * Validate one registered node's props.
 *
 * A capability refuses either by returning one closed reason or by letting the shared signal escape; both become the
 * document refusal the reason already means. Nothing else may escape.
 */
function readRegisteredProps(
  contract: PageCapability,
  props: DataRecord,
  state: WalkState,
): UnoModulePropsReading<unknown> {
  try {
    return contract.readProps(props, moduleReadContext(state));
  } catch (error) {
    if (error instanceof UnoModuleRefusalSignal) throw new RefusedDocument(error.reason);
    throw error;
  }
}

/**
 * Run one capability's subtree composition, when it declares one.
 *
 * This is the only point at which a capability sees its own children: their validated ids and nothing else, in authored
 * order. A refusal is the same closed reason any other read may return.
 */
function composeRegisteredProps(
  contract: PageCapability,
  props: unknown,
  children: readonly UnoSectionNode[],
): UnoModulePropsReading<unknown> {
  if (contract.compose === undefined) return { ok: true, props };
  try {
    return contract.compose(
      props,
      children.map((child) => ({ id: child.id })),
    );
  } catch (error) {
    if (error instanceof UnoModuleRefusalSignal) throw new RefusedDocument(error.reason);
    throw error;
  }
}

function readNode(value: unknown, depth: number, state: WalkState, seen: WeakSet<object>): UnoSectionNode {
  if (depth > UNO_PAGE_DOCUMENT_LIMITS.depth) throw new RefusedDocument("document:too-deep");
  if (typeof value === "object" && value !== null) {
    if (seen.has(value)) throw new RefusedDocument("document:cyclic");
    seen.add(value);
  }

  const record = readPlainData(value);
  if (record === null) throw new RefusedDocument("document:invalid-section");

  state.nodes += 1;
  if (state.nodes > UNO_PAGE_DOCUMENT_LIMITS.nodes) throw new RefusedDocument("document:too-many-nodes");

  const id = record["id"];
  if (typeof id !== "string" || !SECTION_ID.test(id)) throw new RefusedDocument("document:invalid-section-id");
  if (state.ids.has(id)) throw new RefusedDocument("document:duplicate-section-id");
  state.ids.add(id);

  const moduleName = record["module"];
  if (typeof moduleName !== "string" || moduleName.length === 0) {
    throw new RefusedDocument("document:invalid-section");
  }
  // An extension capability is known exactly while a composition has registered it. An `extension.*` id nobody
  // registered is as unknown as any other id the approved vocabulary does not carry.
  const ownedExtension = isPageExtensionId(moduleName) && isRegisteredPageExtension(moduleName);
  if (!isCapabilityId(moduleName) && !ownedExtension) throw new RefusedDocument("document:unknown-module");
  // Availability is the catalog's answer and nothing else: an approved id with no implementation in this build, or an
  // extension nobody registered, is refused rather than validated and then silently rendered as nothing.
  if (!isCataloguedPageId(moduleName) && !ownedExtension) {
    throw new RefusedDocument("document:renderer-unavailable");
  }

  // A catalogued capability is dispatched by its contract or not at all: removing or disabling its registration refuses
  // the Page rather than silently re-selecting the legacy branch the migration replaced.
  const catalogued = isCataloguedPageId(moduleName);
  const registered = catalogued || ownedExtension ? state.lookup(moduleName) : undefined;
  if ((catalogued || ownedExtension) && registered?.id !== moduleName) {
    throw new RefusedDocument("document:renderer-unavailable");
  }

  // The subtree rule is the capability's own: a static policy, or a plan resolved from the authored props. A childless
  // module is a leaf, and nothing in the reader decides that on a capability's behalf any more.
  const policy =
    registered === undefined
      ? ({ kind: "none" } as const)
      : resolveUnoModuleChildren(registered.children, record["props"]);
  const ownsChildren = policy.kind !== "none";
  const requiredKeys = ownsChildren ? ["id", "module", "props", "children"] : ["id", "module", "props"];
  if (!hasExactlyKeys(record, requiredKeys, [])) {
    throw new RefusedDocument(ownsChildren ? "document:invalid-children" : "document:invalid-section");
  }

  const props = readPlainData(record["props"]);
  if (props === null) throw new RefusedDocument("document:invalid-props");

  if (registered !== undefined) {
    const reading = readRegisteredProps(registered, props, state);
    if (!reading.ok) throw new RefusedDocument(reading.reason);
    if (policy.kind === "none") {
      const composed = composeRegisteredProps(registered, reading.props, []);
      if (!composed.ok) throw new RefusedDocument(composed.reason);
      // Authored childlessness: the empty list exists for consumers that read `children`, but it was never authored, so it
      // does not serialize and re-reading that output cannot be refused as a declared `children` key.
      const childless = { id, module: registered.id, props: composed.props };
      if (registered.exposesEmptyChildren === true) {
        Object.defineProperty(childless, "children", {
          value: Object.freeze([]),
          enumerable: false,
          writable: false,
        });
      }
      return childless as unknown as UnoSectionNode;
    }
    const children = readChildren(
      record["children"],
      depth + 1,
      state,
      seen,
      policy.min ?? 1,
      policy.max ?? UNO_PAGE_DOCUMENT_LIMITS.layoutChildren,
    );
    const composed = composeRegisteredProps(registered, reading.props, children);
    if (!composed.ok) throw new RefusedDocument(composed.reason);
    return { id, module: registered.id, props: composed.props, children } as unknown as UnoSectionNode;
  }

  // Unreachable: every capability either returned its composed node above or was already refused as unrenderable.
  // Refusing here keeps a future registry addition from silently validating nothing.
  throw new RefusedDocument("document:renderer-unavailable");
}

/** The trusted option record: absent, or one boolean `reservedHome`. Anything else refuses. */
function readOptions(value: unknown): { readonly reservedHome: boolean } {
  const record = readPlainData(value);
  if (record === null) throw new RefusedDocument("document:input-not-plain");
  if (!hasExactlyKeys(record, [], ["reservedHome"])) throw new RefusedDocument("document:input-not-plain");
  const reservedHome = record["reservedHome"];
  if (reservedHome === undefined) return { reservedHome: false };
  if (typeof reservedHome !== "boolean") throw new RefusedDocument("document:input-not-plain");
  return { reservedHome };
}

/**
 * Validate one version-1 JSON Page document from plain own data **or** raw JSON text.
 *
 * The envelope is closed: `version`, `title` and `sections` are required; `description` and `visibility` are
 * optional; nothing else may appear. The result is deeply frozen and safe to hand to a server component or to
 * serialize across the server/client boundary — it holds no function, class instance, accessor or opaque object.
 *
 * `reservedHome` is the caller's *already accepted* knowledge that this document belongs to the reserved Home
 * Page; it never comes from the document itself, so an authored `visibility` cannot borrow or escape the Home
 * rule. This function publishes nothing: it does not know a Site, a locale, a route or a URL.
 */
export function readUnoPageDocument(
  input: unknown,
  options: UnoPageDocumentOptions = {},
  lookup: PageCapabilityLookup = pageCapabilityFor,
): UnoPageDocumentResult {
  try {
    const settings = readOptions(options);

    let parsed: unknown;
    if (typeof input === "string") {
      if (utf8ByteLength(input) > UNO_PAGE_DOCUMENT_LIMITS.sourceBytes) {
        return refuseDocument("document:text-too-large");
      }
      parsed = new StrictJsonReader(input).read();
    } else {
      if (input === null || typeof input !== "object") return refuseDocument("document:not-an-object");
      parsed = input;
    }

    const record = readPlainData(parsed);
    if (record === null) return refuseDocument("document:not-an-object");

    for (const key of Object.keys(record)) {
      if (!DOCUMENT_REQUIRED_KEYS.includes(key) && !DOCUMENT_OPTIONAL_KEYS.includes(key)) {
        return refuseDocument("document:unexpected-key");
      }
    }
    if (!Object.prototype.hasOwnProperty.call(record, "version")) {
      return refuseDocument("document:unsupported-version");
    }
    if (record["version"] !== UNO_PAGE_DOCUMENT_VERSION) {
      return refuseDocument("document:unsupported-version");
    }
    if (!Object.prototype.hasOwnProperty.call(record, "title")) return refuseDocument("document:invalid-title");
    if (!Object.prototype.hasOwnProperty.call(record, "sections")) {
      return refuseDocument("document:invalid-sections");
    }

    const title = readBoundedText(
      record["title"],
      UNO_PAGE_DOCUMENT_LIMITS.titleCodePoints,
      "document:invalid-title",
      false,
      false,
    );

    let description: string | undefined;
    if (Object.prototype.hasOwnProperty.call(record, "description")) {
      description = readBoundedText(
        record["description"],
        UNO_PAGE_DOCUMENT_LIMITS.descriptionCodePoints,
        "document:invalid-description",
        true,
        true,
      );
    }

    let visibility: UnoPageVisibility = "public";
    if (Object.prototype.hasOwnProperty.call(record, "visibility")) {
      const declared = record["visibility"];
      if (declared !== "public" && declared !== "unlisted") {
        return refuseDocument("document:invalid-visibility");
      }
      visibility = declared;
    }
    if (visibility === "unlisted" && settings.reservedHome) {
      return refuseDocument("document:home-cannot-be-unlisted");
    }

    const rawSections = record["sections"];
    if (!Array.isArray(rawSections) || rawSections.length < 1) {
      return refuseDocument("document:invalid-sections");
    }
    if (rawSections.length > UNO_PAGE_DOCUMENT_LIMITS.sections) {
      return refuseDocument("document:too-many-sections");
    }

    const state: WalkState = {
      lookup,
      ids: new Set<string>(),
      linkIds: [],
      targets: [],
      nodes: 0,
      lastHeadingLevel: 1,
    };
    const seen = new WeakSet<object>();
    const sections: UnoSectionNode[] = [];
    for (let index = 0; index < rawSections.length; index += 1) {
      if (!(index in rawSections)) return refuseDocument("document:invalid-sections");
      sections.push(readNode(rawSections[index], 1, state, seen));
    }

    // A same-document action must name a section that actually exists in *this* document.
    for (const target of state.targets) {
      if (!state.ids.has(target)) return refuseDocument("document:unresolved-target");
    }

    // `UNO-WO-103 / R01`: every used `linkId` must name a declaration this same document carries. An undeclared
    // reference refuses the whole Page; an unused declaration is inert and is never activated by the document alone.
    const links = readDocumentLinks(record["links"]);
    for (const linkId of state.linkIds) {
      if (links === undefined || !Object.prototype.hasOwnProperty.call(links, linkId)) {
        return refuseDocument("document:unresolved-target");
      }
    }

    // `F3`: the social image is one of this Page's own `media.image` sections. Anything else — a missing id, an image module that
    // is not an image, an id belonging to another Page — refuses the document rather than quietly falling back to a generated card,
    // because a fallback would hide the author's mistake and publish a preview they did not choose.
    let openGraphImage: string | undefined;
    if (Object.prototype.hasOwnProperty.call(record, "openGraphImage")) {
      const declared = record["openGraphImage"];
      if (typeof declared !== "string" || !SECTION_ID.test(declared)) {
        return refuseDocument("document:invalid-open-graph-image");
      }
      const namesImage = sections.some((section) => section.id === declared && section.module === "media.image");
      if (!namesImage) return refuseDocument("document:invalid-open-graph-image");
      openGraphImage = declared;
    }

    const document: UnoPageDocument = {
      version: UNO_PAGE_DOCUMENT_VERSION,
      title,
      ...(description === undefined ? {} : { description }),
      visibility,
      sections,
      ...(links === undefined ? {} : { links }),
      ...(openGraphImage === undefined ? {} : { openGraphImage }),
    };

    return Object.freeze({ accepted: true as const, document: deepFreeze(document) });
  } catch (error) {
    if (error instanceof RefusedDocument) return refuseDocument(error.reason);
    if (error instanceof HostileStructure) return refuseDocument("document:input-not-plain");
    return refuseDocument("document:unreadable");
  }
}








/**
 * Foundation Uno — bounded, allowlisted Markdown for authored Foundation family fields (`UNO-WO-083 / R01`, Wave A, U04).
 *
 * WHAT THIS IS. One pure translation from an authored Markdown string into a small, closed, presentation-ready AST that a
 * React renderer can walk without ever interpreting authored text as markup. It exists because the donor families author
 * real Markdown — emphasis, code, lists and classified links — and the accepted Uno plain-text subset could not represent
 * that without flattening it.
 *
 * WHAT IT REFUSES, AND WHY BY NAME. Raw HTML, images, attribute-bearing markup, an unbalanced or malformed construct, a
 * document beyond the declared caps, ill-formed Unicode (a lone, reversed or interrupted surrogate pair, `UNO-WO-116 / R01`)
 * and any link destination that the unchanged `classifyAuthorDestination` does not admit as `mailto` or `https` are all
 * refused with one closed reason. A partial parse is never returned: the caller either renders the whole accepted AST or
 * refuses the whole field, so a half-read sentence cannot reach a visitor.
 *
 * WHAT IT IS NOT. No dependency, no `dangerouslySetInnerHTML`, no sanitiser regex over HTML (nothing is ever treated as
 * HTML), no I/O, no locale, no publication, no link resolution, no fetch and no publisher authority. A classified `href`
 * is *syntax only*: whether a Visitor may reach it is the caller's business, and this module neither proves ownership nor
 * reachability.
 */

/** Declared bounds. Limits, never defaults: exceeding one refuses the field instead of truncating it. */
export const UNO_FAMILY_MARKDOWN_LIMITS = Object.freeze({
  blocks: 256,
  blockChars: 4000,
  inlineNodes: 768,
  nesting: 2,
  linkLabelChars: 200,
  codeChars: 2000,
  listItems: 24,
});

/** One inline fragment: inert text, one approved emphasis, one code span, or one classified link. */
export type UnoFamilyInline =
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "strong"; readonly children: readonly UnoFamilyInline[] }
  | { readonly kind: "em"; readonly children: readonly UnoFamilyInline[] }
  | { readonly kind: "code"; readonly text: string }
  | {
      readonly kind: "link";
      readonly href: string;
      readonly category: "mailto" | "https";
      readonly children: readonly UnoFamilyInline[];
    };

/** One block: a paragraph, an in-field heading, a native list or a fenced code block. */
export type UnoFamilyBlock =
  | { readonly kind: "paragraph"; readonly children: readonly UnoFamilyInline[] }
  | { readonly kind: "heading"; readonly level: 2 | 3 | 4 | 5 | 6; readonly children: readonly UnoFamilyInline[] }
  | { readonly kind: "list"; readonly ordered: boolean; readonly items: readonly (readonly UnoFamilyInline[])[] }
  | { readonly kind: "code"; readonly language: string; readonly text: string };

/** The closed refusal vocabulary. Every failure a caller can receive is one of these literals. */
export type UnoFamilyMarkdownRefusal =
  | "markdown:not-a-string"
  | "markdown:empty"
  | "markdown:too-large"
  | "markdown:ill-formed-unicode"
  | "markdown:unsupported-html"
  | "markdown:unbalanced"
  | "markdown:malformed-link"
  | "markdown:unsafe-destination";

/** The whole field, or nothing at all. */
export type UnoFamilyMarkdownResult =
  | { readonly ok: true; readonly blocks: readonly UnoFamilyBlock[] }
  | { readonly ok: false; readonly reason: UnoFamilyMarkdownRefusal };

/** A tag-like `<` opener: the only angle-bracket form that could ever look like markup; a bare `<` is inert text. */
const MARKUP_OPENER_PATTERN = /<[a-zA-Z/!?]/u;

/** Count Unicode code points, so an astral character costs one unit like the donor's own bound does. */
function codePointCount(text: string): number {
  let count = 0;
  for (const character of text) {
    if (character.length > 0) count += 1;
  }
  return count;
}

/** A fence language this subset will label. An identifier-shaped hint only. */
const FENCE_LANGUAGE_PATTERN = /^[A-Za-z0-9+#._-]*$/u;

/** Controls other than newline and tab are refused: they can corrupt a terminal, a log or a header. */
const CONTROL_PATTERN = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/u;

/**
 * A backslash-escaped Markdown punctuation character (`OWNER-LIVE-06`).
 *
 * The only Markdown construct that leaves no inline structure behind: `\*\*Berlin\*\*` parses to one text run whose
 * characters differ from the source by the escapes alone. Detection therefore still recognises the field as Markdown, so
 * the reader — not the browser — decides that those asterisks are literal, and the backslash itself is never rendered.
 */
const FAMILY_MARKDOWN_ESCAPE_PATTERN = /\\[*_`[\]\\#+\-.!()]/u;

/** A heading line. A level-one heading is refused because the Page title is the single `h1`. */
const HEADING_PATTERN = /^(#{1,6})[ \t]+(.+)$/u;

/** A bullet or ordered list item. */
const BULLET_PATTERN = /^[-*+][ \t]+(.+)$/u;
const ORDERED_PATTERN = /^\d{1,9}[.)][ \t]+(.+)$/u;

function frozen<T extends object>(value: T): T {
  return Object.freeze(value);
}



/**
 * Find the closing delimiter of one emphasis run (`OWNER-LIVE-06`).
 *
 * WHY NOT `indexOf`. Two constructs make a delimiter literal rather than closing: a backslash escape (`\*`) and an inline
 * code span (`` `**` ``). Scanning naively for the next `*` closes the emphasis in the middle of either one, which both
 * corrupts the sentence and can hide an intentional escape. The scan below skips exactly those two constructs, so the
 * closing marker is the first one the author actually wrote as Markdown. An unterminated code span or an escape at the end
 * of the field refuses (`-1`), which is the same answer the inline parser itself gives.
 */
function findInlineClose(source: string, from: number, marker: string): number {
  let index = from;
  while (index < source.length) {
    const character = source[index] ?? "";
    if (character === "\\") {
      index += 2;
      continue;
    }
    if (character === "`") {
      const close = source.indexOf("`", index + 1);
      if (close === -1) return -1;
      index = close + 1;
      continue;
    }
    if (source.startsWith(marker, index)) return index;
    index += 1;
  }
  return -1;
}

/**
 * Parse one inline run. Returns `null` for every refusal so the block parser can fail the whole field.
 *
 * Precedence is deliberate and small: an escape is literal, a code span is literal, a link is classified, `**` is strong,
 * `*` is emphasis, and anything else is text. There is no HTML pass at all, so there is no sanitiser to bypass.
 */
function parseInline(
  source: string,
  depth: number,
  budget: { nodes: number },
): readonly UnoFamilyInline[] | null {
  if (depth > UNO_FAMILY_MARKDOWN_LIMITS.nesting) return null;
  const nodes: UnoFamilyInline[] = [];
  let text = "";
  let index = 0;

  const pushText = (): void => {
    if (text.length === 0) return;
    nodes.push(frozen({ kind: "text" as const, text }));
    budget.nodes += 1;
    text = "";
  };

  while (index < source.length) {
    const character = source[index] ?? "";

    if ((character === "!" && source[index + 1] === "[") || (character === "<" && MARKUP_OPENER_PATTERN.test(source.slice(index, index + 2)))) {
      return null; // raw HTML or an image: refused before anything is emitted
    }

    if (character === "\\") {
      const escaped = source[index + 1];
      if (escaped === undefined) return null;
      text += escaped;
      index += 2;
      continue;
    }

    if (character === "`") {
      const close = source.indexOf("`", index + 1);
      if (close === -1) return null;
      const code = source.slice(index + 1, close);
      if (code.length === 0 || code.length > UNO_FAMILY_MARKDOWN_LIMITS.codeChars) return null;
      if (code.includes("\n")) return null;
      pushText();
      nodes.push(frozen({ kind: "code" as const, text: code }));
      budget.nodes += 1;
      index = close + 1;
      continue;
    }

    if (character === "[") {
      if (source[index + 1] === "[") return null; // reference-style links are outside the subset
      const labelEnd = source.indexOf("](", index + 1);
      if (labelEnd === -1) return null;
      const close = source.indexOf(")", labelEnd + 2);
      if (close === -1) return null;
      const label = source.slice(index + 1, labelEnd);
      const destination = source.slice(labelEnd + 2, close);
      if (label.length === 0 || label.length > UNO_FAMILY_MARKDOWN_LIMITS.linkLabelChars) return null;
      if (label.includes("[") || label.includes("]")) return null;
      if (destination.includes("(") || destination.includes(")")) return null;
      const children = parseInline(label, depth + 1, budget);
      if (children === null) return null;
      const verdict = classifyAuthorDestination(destination);
      if (!verdict.accepted) return null;
      if (verdict.category !== "mailto" && verdict.category !== "https") return null;
      pushText();
      nodes.push(
        frozen({ kind: "link" as const, href: verdict.href, category: verdict.category, children }),
      );
      budget.nodes += 1;
      index = close + 1;
      continue;
    }

    if (character === "_") {
      // Donor Markdown emphasis: an underscore pair, but never inside a word (`some_name_here` stays literal text).
      const strong = source[index + 1] === "_";
      const marker = strong ? "__" : "_";
      const before = index === 0 ? "" : (source[index - 1] ?? "");
      const boundaryBefore = before === "" || !/[\p{L}\p{N}]/u.test(before);
      if (boundaryBefore) {
        const close = findInlineClose(source, index + marker.length, marker);
        if (close !== -1) {
          const inner = source.slice(index + marker.length, close);
          const after = source[close + marker.length] ?? "";
          const boundaryAfter = after === "" || !/[\p{L}\p{N}]/u.test(after);
          if (inner.length > 0 && boundaryAfter) {
            const children = parseInline(inner, depth + 1, budget);
            if (children !== null) {
              pushText();
              nodes.push(frozen({ kind: strong ? ("strong" as const) : ("em" as const), children }));
              budget.nodes += 1;
              index = close + marker.length;
              continue;
            }
            return null;
          }
        }
      }
      text += character;
      index += 1;
      continue;
    }

    if (character === "*") {
      const strong = source[index + 1] === "*";
      const marker = strong ? "**" : "*";
      const close = findInlineClose(source, index + marker.length, marker);
      if (close === -1) return null;
      const inner = source.slice(index + marker.length, close);
      if (inner.length === 0) return null;
      const children = parseInline(inner, depth + 1, budget);
      if (children === null) return null;
      pushText();
      nodes.push(frozen({ kind: strong ? ("strong" as const) : ("em" as const), children }));
      budget.nodes += 1;
      index = close + marker.length;
      continue;
    }

    text += character;
    index += 1;
    if (budget.nodes > UNO_FAMILY_MARKDOWN_LIMITS.inlineNodes) return null;
  }

  pushText();
  if (budget.nodes > UNO_FAMILY_MARKDOWN_LIMITS.inlineNodes) return null;
  return Object.freeze(nodes);
}
/**
 * Read one authored family Markdown field.
 *
 * The whole value is accepted or refused as a unit. Line endings are normalised first so one source parses identically on
 * every host, and a level-one heading is refused because the Page title is the only `h1`.
 */
export function readUnoFamilyMarkdown(source: unknown): UnoFamilyMarkdownResult {
  if (typeof source !== "string") return { ok: false, reason: "markdown:not-a-string" };
  if (source.length === 0) return { ok: false, reason: "markdown:empty" };
  // `UNO-WO-116 / R01`: a lone, reversed or interrupted surrogate pair is not text any renderer can represent, so the
  // whole field is refused before parsing — never replaced, trimmed, normalised or partially rendered.
  if (!isWellFormedUnicodeText(source)) return { ok: false, reason: "markdown:ill-formed-unicode" };
  if (codePointCount(source) > UNO_FAMILY_MARKDOWN_LIMITS.blockChars) return { ok: false, reason: "markdown:too-large" };
  const normalised = source.replace(/\r\n/gu, "\n").replace(/\r/gu, "\n");
  if (CONTROL_PATTERN.test(normalised)) return { ok: false, reason: "markdown:unsupported-html" };
  if (normalised.includes("![") || MARKUP_OPENER_PATTERN.test(normalised)) {
    return { ok: false, reason: "markdown:unsupported-html" };
  }

  const lines = normalised.split("\n");
  const blocks: UnoFamilyBlock[] = [];
  const budget = { nodes: 0 };
  let paragraph: string[] = [];
  let index = 0;

  const flushParagraph = (): boolean => {
    if (paragraph.length === 0) return true;
    const joined = paragraph.join(" ").trim();
    paragraph = [];
    if (joined.length === 0) return true;
    const children = parseInline(joined, 1, budget);
    if (children === null || children.length === 0) return false;
    blocks.push(frozen({ kind: "paragraph" as const, children }));
    return true;
  };

  while (index < lines.length) {
    const line = (lines[index] ?? "").trim();
    if (line.length === 0) {
      if (!flushParagraph()) return { ok: false, reason: "markdown:unbalanced" };
      index += 1;
      continue;
    }

    if (line.startsWith("```")) {
      if (!flushParagraph()) return { ok: false, reason: "markdown:unbalanced" };
      const language = line.slice(3).trim();
      if (language.length > 20 || !FENCE_LANGUAGE_PATTERN.test(language)) {
        return { ok: false, reason: "markdown:malformed-link" };
      }
      const code: string[] = [];
      let closed = false;
      index += 1;
      while (index < lines.length) {
        const inner = lines[index] ?? "";
        if (inner.trim().startsWith("```")) {
          closed = true;
          index += 1;
          break;
        }
        code.push(inner);
        index += 1;
      }
      if (!closed) return { ok: false, reason: "markdown:unbalanced" };
      const text = code.join("\n");
      if (codePointCount(text) > UNO_FAMILY_MARKDOWN_LIMITS.codeChars) return { ok: false, reason: "markdown:too-large" };
      blocks.push(frozen({ kind: "code" as const, language, text }));
      continue;
    }

    const heading = HEADING_PATTERN.exec(line);
    if (heading !== null) {
      if (!flushParagraph()) return { ok: false, reason: "markdown:unbalanced" };
      const level = (heading[1] ?? "").length;
      if (level < 2 || level > 6) return { ok: false, reason: "markdown:unbalanced" };
      const children = parseInline((heading[2] ?? "").trim(), 1, budget);
      if (children === null || children.length === 0) return { ok: false, reason: "markdown:unbalanced" };
      blocks.push(frozen({ kind: "heading" as const, level: level as 2 | 3 | 4 | 5 | 6, children }));
      index += 1;
      continue;
    }

    const bullet = BULLET_PATTERN.exec(line);
    const ordered = ORDERED_PATTERN.exec(line);
    if (bullet !== null || ordered !== null) {
      if (!flushParagraph()) return { ok: false, reason: "markdown:unbalanced" };
      const isOrdered = ordered !== null;
      const items: (readonly UnoFamilyInline[])[] = [];
      while (index < lines.length) {
        const candidate = (lines[index] ?? "").trim();
        const match = isOrdered ? ORDERED_PATTERN.exec(candidate) : BULLET_PATTERN.exec(candidate);
        if (match === null) break;
        const children = parseInline((match[1] ?? "").trim(), 1, budget);
        if (children === null || children.length === 0) return { ok: false, reason: "markdown:unbalanced" };
        items.push(children);
        index += 1;
        if (items.length > UNO_FAMILY_MARKDOWN_LIMITS.listItems) {
          return { ok: false, reason: "markdown:too-large" };
        }
      }
      blocks.push(frozen({ kind: "list" as const, ordered: isOrdered, items: Object.freeze(items) }));
      continue;
    }

    paragraph.push(line);
    index += 1;
  }

  if (!flushParagraph()) return { ok: false, reason: "markdown:unbalanced" };
  if (blocks.length === 0 || blocks.length > UNO_FAMILY_MARKDOWN_LIMITS.blocks) {
    return { ok: false, reason: "markdown:too-large" };
  }
  return { ok: true, blocks: Object.freeze(blocks) };
}

/**
 * True when an authored field the document did **not** declare as Markdown nonetheless authors Markdown (`OWNER-LIVE-06`).
 *
 * WHY PARSING IS THE DETECTOR. A separate regular expression would be a second grammar that can disagree with the renderer:
 * it can call ordinary prose Markdown, or call Markdown ordinary, and the visitor pays for the difference. Asking the accepted
 * reader is the only test that cannot disagree with what will be rendered, and it is already fail-closed — a field carrying
 * unbalanced emphasis, raw HTML, an image or an unsafe destination is *not* detected, so it keeps the inert plain-text path it
 * has always had instead of being refused or half-rendered.
 *
 * WHAT COUNTS. Structure the plain path cannot express: a heading, list or fenced block; more than one paragraph; any
 * strong/emphasis/code/link run; or an intentional backslash escape, whose backslash must not reach the visitor as text. A
 * single paragraph of plain prose — including a soft-wrapped one, which the reader joins the way HTML already collapses it —
 * is deliberately *not* Markdown, so every unflagged plain field keeps byte-identical markup.
 */
export function hasUnoFamilyMarkdownSyntax(source: string): boolean {
  if (typeof source !== "string" || source.length === 0) return false;
  const parsed = readUnoFamilyMarkdown(source);
  if (!parsed.ok) return false;
  if (parsed.blocks.length > 1) return true;
  const only = parsed.blocks[0];
  if (only === undefined) return false;
  if (only.kind !== "paragraph") return true;
  if (only.children.some((node) => node.kind !== "text")) return true;
  return FAMILY_MARKDOWN_ESCAPE_PATTERN.test(source);
}

/**
 * Parse one already-accepted inline run with the same bounded grammar the family reader uses (`OWNER-LIVE-06`).
 *
 * Provided for a caller that owns its own block structure — the `.md` Page renderer does — so the two renderers share one
 * inline grammar instead of drifting into two. Every refusal is the family reader's own refusal: `null` means "render this
 * as inert text", never "render part of it".
 */
export function readUnoFamilyMarkdownInline(source: string): readonly UnoFamilyInline[] | null {
  if (typeof source !== "string" || source.length === 0) return null;
  if (codePointCount(source) > UNO_FAMILY_MARKDOWN_LIMITS.blockChars) return null;
  if (!isWellFormedUnicodeText(source)) return null;
  if (CONTROL_PATTERN.test(source)) return null;
  if (source.includes("![") || MARKUP_OPENER_PATTERN.test(source)) return null;
  return parseInline(source, 1, { nodes: 0 });
}

