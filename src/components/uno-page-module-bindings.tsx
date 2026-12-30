/**
 * Foundation Uno — the renderer bindings of the Page's registered capabilities.
 *
 * WHAT THIS IS. The React half of each registered capability, keyed by the id its descriptor carries. A binding receives
 * exactly two things: the props the document walker already validated, and the rendered children the walker already
 * ordered. It draws one node and never recurses, never validates and never decides whether the node belongs on the Page.
 *
 * WHY IT IS SEPARATE FROM THE RENDERER. `uno-page-sections.tsx` dispatches; this file draws. An added capability binds
 * here and is dispatched there without either file learning what the other's capability *means*, and the generic
 * renderer keeps no per-capability branch for anything the registry owns.
 *
 * WHAT THIS IS NOT. No routing, no publication, no media resolution and no client code: media arrives as an already
 * resolved server projection, and the only client island remains the single interaction island.
 */

import type { UnoPageMedia } from "../core/assets/uno-owned-media";
import type {
  UnoLayoutGridCardsPropsShape,
  UnoLayoutGridFeaturesPropsShape,
  UnoLayoutGridPropsShape,
} from "../core/modules/builtin/layout-grid";
import type { UnoContentActionsProps } from "../core/modules/builtin/content-actions";
import type { UnoDesignMotionProps } from "../core/modules/builtin/design-motion";
import type { UnoDesignWatermarkProps } from "../core/modules/builtin/design-watermark";
import type { UnoInteractionAccordionProps } from "../core/modules/builtin/interaction-accordion";
import type { UnoContactField, UnoInteractionContactProps } from "../core/modules/builtin/interaction-contact";
import type { UnoInteractionModalProps } from "../core/modules/builtin/interaction-modal";
import type { UnoInteractionTabsProps } from "../core/modules/builtin/interaction-tabs";
import type { UnoMediaCarouselProps } from "../core/modules/builtin/media-carousel";
import type { UnoMediaGalleryProps } from "../core/modules/builtin/media-gallery";
import type { UnoMediaImageProps } from "../core/modules/builtin/media-image";
import type { UnoMediaVideoAlternative } from "../core/modules/builtin/media-video";
import type { UnoContentHeadingProps } from "../core/modules/builtin/content-heading";
import type { UnoContentHeroProps } from "../core/modules/builtin/content-hero";
import type { UnoContentPricingProps } from "../core/modules/builtin/content-pricing";
import type { UnoContentProseBody, UnoContentProseProps } from "../core/modules/builtin/content-prose";
import type { UnoContentStatsProps } from "../core/modules/builtin/content-stats";
import type { UnoContentTestimonialsProps } from "../core/modules/builtin/content-testimonials";
import type { UnoContentTimelineProps } from "../core/modules/builtin/content-timeline";
import type { UnoLayoutBentoProps } from "../core/modules/builtin/layout-bento";
import type { UnoLayoutLayersProps } from "../core/modules/builtin/layout-layers";
import type { UnoLayoutStackPropsShape } from "../core/modules/builtin/layout-stack";
import type { UnoVerificationNoticeProps } from "../core/modules/builtin/verification-notice";
import type { UnoModuleRenderer } from "./uno-module-host";
import {
  HEADING_TAGS,
  hasAuthoredMarkdown,
  mediaOf,
  parseAuthoredMarkdown,
  parseFamilyMarkdown,
  type UnoSectionContact,
} from "./uno-page-markup";
import { isUnoExternalVideoProps, readUnoFamilyMarkdown } from "../core/page-document";
import type { UnoResolvedImage } from "../core/assets/uno-owned-media";
import Image from "next/image";
import { readUnoVideoEmbed } from "../core/video/uno-video-embeds";
import {
  UnoCarouselIsland,
  UnoContactForm,
  UnoExternalVideoIsland,
  UnoModalIsland,
  UnoTabsIsland,
} from "./uno-interaction-island";
import { UnoFamilyMarkdown } from "./uno-family-markdown";
import {
  formatUnoDictionaryTemplate,
  formatUnoDictionaryText,
  UNO_DICTIONARY_REFERENCE,
  type UnoDictionary,
} from "../core/i18n/uno-dictionary";

/**
 * The server facts a Page binding may consult.
 *
 * It is the same three projections the renderer already holds, passed explicitly so a binding never imports a
 * configuration module or resolves anything itself.
 */
export interface UnoPageBindingContext {
  readonly media: UnoPageMedia | undefined;
  /** `F4`: the interface copy of the locale this Page is published in, resolved once by the server. */
  readonly copy: UnoDictionary;
  readonly routeHrefs?: ReadonlyMap<string, string>;
  readonly contact?: UnoSectionContact;
}

/** One authored heading level as its own heading element, with the donor's item level beneath it. */
function itemHeadingLevel(level: 2 | 3 | 4 | 5 | 6 | undefined): 2 | 3 | 4 | 5 | 6 {
  return (level === undefined ? 2 : Math.min(level + 1, 6)) as 2 | 3 | 4 | 5 | 6;
}

/**
 * `layout.stack`: one wrapper in authored child order, carrying only the presentation the author declared.
 *
 * An absent `gap` keeps the donor's `normal` rhythm, and an absent `position`/`surface` emits no attribute at all. The
 * children are emitted exactly as the walker ordered them, with no wrapper of this binding's own.
 */
const stackBinding: UnoModuleRenderer = ({ props, section }) => {
  const { gap, position, surface } = props as UnoLayoutStackPropsShape;
  if (section === undefined) return null;
  return (
    <div
      className="uno-json-stack"
      data-uno-gap={gap ?? "normal"}
      data-uno-position={position}
      data-uno-surface={surface}
      id={section.id}
    >
      {section.children.map((child) => child.content)}
    </div>
  );
};

/**
 * `content.heading`: the authored level's own heading element, and nothing else.
 *
 * The level was claimed in the Page outline by the document walker, so the rank a visitor receives is the rank the
 * document proved.
 */
const headingBinding: UnoModuleRenderer = ({ props, section }) => {
  const { text, level } = props as UnoContentHeadingProps;
  const Tag = HEADING_TAGS[level];
  return (
    <Tag className="uno-json-heading" id={section?.id}>
      {text}
    </Tag>
  );
};

/**
 * `content.actions`: one native list. A fragment keeps its exact anchor, an outbound entry is an ordinary inert link, a declared
 * application reference resolves only through the generic table, and a site-local route resolves only through the publication
 * plan's own route table — an unresolved reference or route stays inert text rather than becoming a guessed address.
 */
const actionsBinding: UnoModuleRenderer = ({ props, section, context }) => {
  const { align, items, surface } = props as UnoContentActionsProps;
  const binding = context as UnoPageBindingContext | undefined;
  const applicationLinks = binding?.contact?.applicationLinks;
  return (
    <ul
      className="uno-json-actions"
      data-uno-align={align}
      data-uno-surface={surface}
      id={section?.id}
    >
      {items.map((item, index) => {
        const applicationHref = "linkId" in item ? (applicationLinks?.get(item.linkId) ?? undefined) : undefined;
        const routeHref =
          "routeTarget" in item ? binding?.routeHrefs?.get(`${section?.id}:${index}`) : undefined;
        const key = "targetId" in item
          ? item.targetId
          : "linkId" in item
            ? item.linkId
            : "routeTarget" in item
              ? item.routeTarget
              : item.href;
        const variant = item.variant === undefined ? undefined : { "data-uno-variant": item.variant };
        return (
          <li className="uno-json-action-item" key={`${key}:${index}`}>
            {"targetId" in item ? (
              <a className="uno-json-action" href={`#${item.targetId}`} {...variant}>
                {item.label}
              </a>
            ) : "linkId" in item ? (
              applicationHref === undefined ? (
                <span className="uno-json-action-application-label">{item.label}</span>
              ) : (
                <a
                  className="uno-json-action"
                  href={applicationHref}
                  {...variant}
                  {...(/^https:/iu.test(applicationHref)
                    ? { rel: "noopener noreferrer", referrerPolicy: "no-referrer" as const, target: "_blank" }
                    : {})}
                >
                  {item.label}
                </a>
              )
            ) : "routeTarget" in item ? (
              routeHref === undefined ? (
                // A route the publication authority did not prove for this Site is not a destination: the label stays text.
                <span className="uno-json-action-route-label">{item.label}</span>
              ) : (
                <a className="uno-json-action" href={routeHref} {...variant}>
                  {item.label}
                </a>
              )
            ) : (
              <a
                className="uno-json-action"
                href={item.href}
                {...variant}
                {...(/^https:/iu.test(item.href)
                  ? { rel: "noopener noreferrer", referrerPolicy: "no-referrer" as const }
                  : {})}
              >
                {item.label}
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
};

/** `content.hero`: one opening band, drawn in the donor's authored order — eyebrow, lede, actions, support. */
const heroBinding: UnoModuleRenderer = ({ props, section }) => {
  const { eyebrow, lede, support, align, surface, actions, markdown } = props as UnoContentHeroProps;
  const ledeBlocks = markdown === true ? parseFamilyMarkdown(lede) : null;
  const supportBlocks = markdown === true ? parseFamilyMarkdown(support) : null;
  return (
    <section
      className="uno-json-hero"
      data-uno-align={align ?? "start"}
      data-uno-surface={surface ?? "plain"}
      id={section?.id}
    >
      {eyebrow === undefined ? null : <p className="uno-json-eyebrow">{eyebrow}</p>}
      {lede === undefined ? null : ledeBlocks === null ? (
        <p className="uno-json-hero-lede">{lede}</p>
      ) : (
        <div className="uno-json-hero-lede">
          <UnoFamilyMarkdown blocks={ledeBlocks} />
        </div>
      )}
      {actions === undefined ? null : (
        <ul className="uno-json-actions uno-json-hero-actions">
          {actions.map((item, index) => {
            // A same-document fragment keeps its `#<section-id>` anchor; the donor's static outbound form is one ordinary
            // safe anchor with the same `rel` the list and prose links already carry.
            const outbound = "href" in item;
            return (
              <li className="uno-json-action-item" key={index}>
                <a
                  className="uno-json-action"
                  href={outbound ? item.href : `#${item.targetId}`}
                  rel={outbound ? "noreferrer noopener" : undefined}
                  data-uno-variant={item.variant}
                >
                  {item.label}
                </a>
              </li>
            );
          })}
        </ul>
      )}
      {support === undefined ? null : supportBlocks === null ? (
        <p className="uno-json-hero-support">{support}</p>
      ) : (
        <div className="uno-json-hero-support">
          <UnoFamilyMarkdown blocks={supportBlocks} />
        </div>
      )}
    </section>
  );
};

/**
 * `layout.layers`: every layer is a real, ordered child in authored DOM order.
 *
 * `overlap` changes stacking, never order, and the stylesheet raises whichever layer currently holds focus, so a covered
 * control is never unreachable by keyboard.
 */
const layersBinding: UnoModuleRenderer = ({ props, section }) => {
  const { mode, align } = props as UnoLayoutLayersProps;
  if (section === undefined) return null;
  return (
    <div className="uno-json-layers" data-uno-align={align ?? "start"} data-uno-mode={mode} id={section.id}>
      {section.children.map((child) => (
        <div className="uno-json-layer" data-uno-layer-id={child.id} key={child.id}>
          {child.content}
        </div>
      ))}
    </div>
  );
};

/** `content.stats`: one native definition list, with the authored heading naming the section when it exists. */
const statsBinding: UnoModuleRenderer = ({ props, section }) => {
  const { items, heading, level, surface, markdown } = props as UnoContentStatsProps;
  const Tag = level === undefined ? null : HEADING_TAGS[level];
  const headingId = `${section?.id}-title`;
  return (
    <section
      className="uno-json-stats"
      data-uno-surface={surface ?? "plain"}
      aria-labelledby={Tag === null ? undefined : headingId}
      id={section?.id}
    >
      {Tag === null || heading === undefined ? null : (
        <Tag className="uno-json-stats-heading" id={headingId}>
          {heading}
        </Tag>
      )}
      <dl className="uno-json-stats-list">
        {items.map((item, index) => {
          const detailBlocks = markdown === true ? parseFamilyMarkdown(item.detail) : null;
          return (
            <div className="uno-json-stat" key={`${item.label}:${index}`}>
              <dt className="uno-json-stat-label">{item.label}</dt>
              <dd className="uno-json-stat-value">
                {item.value}
                {item.detail === undefined ? null : detailBlocks === null ? (
                  <span className="uno-json-stat-detail">{item.detail}</span>
                ) : (
                  <div className="uno-json-stat-detail">
                    <UnoFamilyMarkdown blocks={detailBlocks} />
                  </div>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
};

/** `content.testimonials`: one figure per quotation, with its attribution and role in the caption. */
const testimonialsBinding: UnoModuleRenderer = ({ props, section }) => {
  const { items, align, surface, markdown } = props as UnoContentTestimonialsProps;
  return (
    <section
      className="uno-json-testimonials"
      data-uno-align={align ?? "start"}
      data-uno-surface={surface ?? "plain"}
      id={section?.id}
    >
      {items.map((item, index) => {
        const quoteBlocks = markdown === true ? parseFamilyMarkdown(item.quote) : null;
        return (
          <figure className="uno-json-testimonial" key={`${item.quote}:${index}`}>
            <blockquote className="uno-json-testimonial-quote">
              {quoteBlocks === null ? item.quote : <UnoFamilyMarkdown blocks={quoteBlocks} />}
            </blockquote>
            {item.attribution === undefined && item.role === undefined ? null : (
              <figcaption className="uno-json-testimonial-caption">
                {item.attribution === undefined ? null : (
                  <span className="uno-json-testimonial-attribution">{item.attribution}</span>
                )}
                {item.role === undefined ? null : (
                  <span className="uno-json-testimonial-role">{item.role}</span>
                )}
              </figcaption>
            )}
          </figure>
        );
      })}
    </section>
  );
};

const bentoBinding: UnoModuleRenderer = ({ props, section }) => {
  const { columns, itemSemantics, tiles } = props as UnoLayoutBentoProps;
  if (section === undefined) return null;
  const semantics = itemSemantics ?? "plain";
  return (
    <div className="uno-json-bento" data-uno-columns={columns} data-uno-item-semantics={semantics} id={section.id}>
      {section.children.map((child, index) => {
        const span = tiles[index]?.span ?? "standard";
        if (semantics === "article") {
          return (
            <article className="uno-json-tile" data-uno-tile-id={child.id} data-uno-tile-span={span} key={child.id}>
              {child.content}
            </article>
          );
        }
        return (
          <div className="uno-json-tile" data-uno-tile-id={child.id} data-uno-tile-span={span} key={child.id}>
            {child.content}
          </div>
        );
      })}
    </div>
  );
};

const noticeBinding: UnoModuleRenderer = ({ props, section }) => {
  const { text, tone } = props as UnoVerificationNoticeProps;
  return (
    <p className="uno-extension-notice" data-uno-tone={tone} id={section?.id}>
      {text}
    </p>
  );
};

/**
 * `layout.grid` in its native text-only **cards** representation: one list of bordered cards in authored order, beneath
 * only the authored heading and lede and inside the authored surface.
 *
 * Nothing is manufactured: an absent field emits no element, and the server-resolved image projection is indexed by card
 * position, so an image can never shift onto a neighbouring card.
 */
const cardsBinding: UnoModuleRenderer = ({ props, section, context }) => {
  const { cards, columns, heading, level, lede, ledeMarkdown, surface } = props as UnoLayoutGridCardsPropsShape;
  if (section === undefined) return null;
  const Tag = level === undefined ? null : HEADING_TAGS[level];
  const ItemTag = HEADING_TAGS[itemHeadingLevel(level)];
  const ledeParsed = ledeMarkdown === true ? parseFamilyMarkdown(lede) : null;
  const images = mediaOf((context as UnoPageBindingContext | undefined)?.media, section.id).items;
  return (
    <div className="uno-json-cards-section" data-uno-surface={surface} id={section.id}>
      {Tag === null || heading === undefined ? null : (
        <Tag className="uno-json-heading" id={`${section.id}-heading`}>
          {heading}
        </Tag>
      )}
      {lede === undefined ? null : ledeParsed !== null ? (
        <section className="uno-json-prose" id={`${section.id}-lede`}>
          <UnoFamilyMarkdown blocks={ledeParsed} className="uno-json-cards-lede" />
        </section>
      ) : (
        <p className="uno-json-prose" id={`${section.id}-lede`}>
          {lede}
        </p>
      )}
      <ul className="uno-json-cards" data-uno-columns={columns} id={`${section.id}-list`} role="list">
        {cards.map((card, index) => {
          const bodyParsed = card.bodyMarkdown === true ? parseFamilyMarkdown(card.body) : null;
          const image = images?.[index];
          return (
            <li className="uno-json-card" key={`${card.title}:${index}`}>
              {image === undefined ? null : (
                <Image
                  alt={card.alt ?? ""}
                  className="uno-json-card-image"
                  height={image.height}
                  src={image.src}
                  unoptimized
                  width={image.width}
                />
              )}
              {card.meta === undefined ? null : <p className="uno-json-card-meta">{card.meta}</p>}
              <ItemTag className="uno-json-heading">{card.title}</ItemTag>
              {card.body === undefined ? null : bodyParsed !== null ? (
                <UnoFamilyMarkdown blocks={bodyParsed} className="uno-json-card-body" />
              ) : (
                <p className="uno-json-card-body">{card.body}</p>
              )}
              {card.action === undefined ? null : (
                // The card's own single action is one ordinary anchor to an already-classified static destination —
                // never a button, never a fragment, never an inline handler.
                <a
                  className="uno-json-card-action"
                  data-uno-variant={card.action.variant ?? "primary"}
                  href={card.action.href}
                  rel="noreferrer noopener"
                >
                  {card.action.label}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

/**
 * `layout.grid` — the ordinary native grid: one list or one cell row, in authored child order.
 *
 * `list` is a genuine native list (one `<ul>` root, one direct `<li>` per authored child); `article` wraps each child in
 * its own semantic `<article>`; `plain` keeps a neutral cell. Nothing is reordered: DOM order is the reading and keyboard
 * order.
 */
const plainGridBinding: UnoModuleRenderer = ({ props, section }) => {
  const { columns, itemSemantics, ratio } = props as UnoLayoutGridPropsShape;
  if (section === undefined) return null;
  const semantics = itemSemantics ?? "plain";
  if (semantics === "list") {
    return (
      <ul
        className="uno-json-grid"
        data-uno-columns={columns}
        data-uno-item-semantics="list"
        data-uno-ratio={ratio}
        id={section.id}
        role="list"
      >
        {section.children.map((child) => (
          <li className="uno-json-cell" data-uno-cell-id={child.id} key={child.id}>
            {child.content}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div
      className="uno-json-grid"
      data-uno-columns={columns}
      data-uno-item-semantics={semantics}
      data-uno-ratio={ratio}
      id={section.id}
    >
      {section.children.map((child) =>
        semantics === "article" ? (
          <article className="uno-json-card" data-uno-card-id={child.id} key={child.id}>
            {child.content}
          </article>
        ) : (
          <div className="uno-json-cell" data-uno-cell-id={child.id} key={child.id}>
            {child.content}
          </div>
        ),
      )}
    </div>
  );
};


/// One capability, three authored shapes: the shape is decided structurally from the validated props the walker produced.
const gridBinding: UnoModuleRenderer = (input) => {
  const props = input.props;
  if (typeof props !== "object" || props === null) return null;
  if (Object.prototype.hasOwnProperty.call(props, "cards")) return cardsBinding(input);
  if (Object.prototype.hasOwnProperty.call(props, "features")) return featuresBinding(input);
  return plainGridBinding(input);
};


/**
 * `layout.grid` in its native **features** representation: icon-led, border-free units in one list.
 *
 * The icon is decorative by contract, so it carries the exactly empty alternative and is hidden from assistive
 * technology; the title states the unit and its heading level follows the authored section outline.
 */
const featuresBinding: UnoModuleRenderer = ({ props, section, context }) => {
  const { features, columns, heading, level, lede, ledeMarkdown, surface } =
    props as UnoLayoutGridFeaturesPropsShape;
  if (section === undefined) return null;
  const Tag = level === undefined ? null : HEADING_TAGS[level];
  const ItemTag = HEADING_TAGS[itemHeadingLevel(level)];
  const ledeParsed = ledeMarkdown === true ? parseFamilyMarkdown(lede) : null;
  const images = mediaOf((context as UnoPageBindingContext | undefined)?.media, section.id).items;
  return (
    <div className="uno-json-features-section" data-uno-surface={surface} id={section.id}>
      {Tag === null || heading === undefined ? null : (
        <Tag className="uno-json-heading" id={`${section.id}-heading`}>
          {heading}
        </Tag>
      )}
      {lede === undefined ? null : ledeParsed === null ? (
        <p className="uno-json-features-lede">{lede}</p>
      ) : (
        <UnoFamilyMarkdown blocks={ledeParsed} className="uno-json-features-lede" />
      )}
      <ul className="uno-json-features" data-uno-columns={columns} id={`${section.id}-list`} role="list">
        {features.map((feature, index) => {
          const bodyParsed = feature.bodyMarkdown === true ? parseFamilyMarkdown(feature.body) : null;
          const icon = images?.[index];
          return (
            <li className="uno-json-feature" key={`${feature.title}:${index}`}>
              {icon === undefined ? null : (
                <Image
                  alt=""
                  aria-hidden="true"
                  className="uno-json-feature-icon"
                  height={icon.height}
                  src={icon.src}
                  unoptimized
                  width={icon.width}
                />
              )}
              <ItemTag className="uno-json-feature-title">{feature.title}</ItemTag>
              {feature.body === undefined ? null : bodyParsed !== null ? (
                <UnoFamilyMarkdown blocks={bodyParsed} className="uno-json-feature-body" />
              ) : (
                <p className="uno-json-feature-body">{feature.body}</p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

/** `content.pricing`: one price list; the amount is printed exactly as authored, and only one entry may be featured. */
const pricingBinding: UnoModuleRenderer = ({ props, section }) => {
  const { items, heading, level, surface } = props as UnoContentPricingProps;
  const Tag = level === undefined ? null : HEADING_TAGS[level];
  const headingId = `${section?.id}-title`;
  return (
    <section
      className="uno-json-pricing"
      data-uno-surface={surface ?? "plain"}
      aria-labelledby={Tag === null ? undefined : headingId}
      id={section?.id}
    >
      {Tag === null || heading === undefined ? null : (
        <Tag className="uno-json-pricing-heading" id={headingId}>
          {heading}
        </Tag>
      )}
      <ul className="uno-json-price-list">
        {items.map((item, index) => (
          <li
            className="uno-json-price"
            data-uno-featured={item.featured === true ? "true" : undefined}
            key={`${item.label}:${index}`}
          >
            <p className="uno-json-price-label">{item.label}</p>
            {/* The amount is authored text, printed exactly as written: no currency, total or offer is derived. */}
            <p className="uno-json-price-amount">
              <span className="uno-json-price-value">{item.amount}</span>
              {item.unit === undefined ? null : <span className="uno-json-price-unit">{item.unit}</span>}
            </p>
            {item.description === undefined ? null : (
              <p className="uno-json-price-description">{item.description}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};

/** `content.timeline`: one ordered milestone list, with the authored marker and an optional level-3 title. */
const timelineBinding: UnoModuleRenderer = ({ props, section }) => {
  const { items, heading, level, surface, itemHeadingLevel, markdown } = props as UnoContentTimelineProps;
  const Tag = level === undefined ? null : HEADING_TAGS[level];
  // Only an explicitly authored literal `3` turns the milestone title into a heading.
  const TitleTag = itemHeadingLevel === 3 ? "h3" : "p";
  const headingId = `${section?.id}-title`;
  return (
    <section
      className="uno-json-timeline"
      data-uno-surface={surface ?? "plain"}
      aria-labelledby={Tag === null ? undefined : headingId}
      id={section?.id}
    >
      {Tag === null || heading === undefined ? null : (
        <Tag className="uno-json-timeline-heading" id={headingId}>
          {heading}
        </Tag>
      )}
      <ol className="uno-json-timeline-list">
        {items.map((item, index) => {
          const descriptionBlocks = markdown === true ? parseFamilyMarkdown(item.description) : null;
          return (
            <li
              className="uno-json-timeline-item"
              // Only an explicitly authored `current` milestone is announced as the current step.
              aria-current={item.status === "current" ? "step" : undefined}
              data-uno-status={item.status}
              key={`${item.title}:${index}`}
            >
              {/* Decorative marker: it repeats nothing, and the ordered list already narrates position. */}
              <span aria-hidden="true" className="uno-json-timeline-marker" />
              {item.dateLabel === undefined ? null : (
                <span className="uno-json-timeline-date">{item.dateLabel}</span>
              )}
              <TitleTag className="uno-json-timeline-title">{item.title}</TitleTag>
              {item.description === undefined ? null : descriptionBlocks === null ? (
                <p className="uno-json-timeline-description">{item.description}</p>
              ) : (
                <div className="uno-json-timeline-description">
                  <UnoFamilyMarkdown blocks={descriptionBlocks} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
};

/**
 * True when a prose body carries any donor-rich field, or authors Markdown the platform reads without the declared flag
 * (`OWNER-LIVE-06`); otherwise the original plain-text element is kept byte-exact.
 */
function isRichProseBody(body: UnoContentProseBody): boolean {
  if (body.heading !== undefined || body.lede !== undefined || body.markdown === true) return true;
  return hasAuthoredMarkdown(body.text);
}

/**
 * Render one rich prose/callout body in authored order: heading, lede, then body.
 *
 * A Markdown field is rendered from the accepted AST; a plain field stays one escaped paragraph. A field that does not
 * parse yields nothing rather than a partial or best-effort render, so a visitor never receives half a sentence. `OWNER-LIVE-06`:
 * an undeclared field that authors Markdown is read the same way a declared one is, so an author who forgets the flag publishes
 * formatted prose rather than raw asterisks.
 */
function ProseBodyContent({ body }: { readonly body: UnoContentProseBody }) {
  const lede = body.lede;
  const ledeParsed = parseAuthoredMarkdown(lede, body.markdown === true);
  const textParsed = parseAuthoredMarkdown(body.text, body.markdown === true);
  return (
    <>
      {body.heading === undefined ? null : <h2 className="uno-json-prose-heading">{body.heading}</h2>}
      {lede === undefined ? null : ledeParsed !== null ? (
        <UnoFamilyMarkdown blocks={ledeParsed} className="uno-json-prose-lede" />
      ) : (
        <p className="uno-json-prose-lede">{lede}</p>
      )}
      {textParsed !== null ? (
        <UnoFamilyMarkdown blocks={textParsed} className="uno-json-prose-text" />
      ) : (
        <p className="uno-json-prose-text">{body.text}</p>
      )}
    </>
  );
}

/** The closed optional presentation attributes, emitted only when the authored field is present. */
function prosePresentation(body: UnoContentProseBody): Record<string, string> {
  return {
    ...(body.align === undefined ? {} : { "data-uno-align": body.align }),
    ...(body.surface === undefined ? {} : { "data-uno-surface": body.surface }),
  };
}

/**
 * `content.prose`: the original inert plain text, or one of the four closed presentation variants.
 *
 * Each variant keeps its own committed markup exactly: a divider is one rule, a table is one native table in the same
 * scroll wrapper, a list is one native list, and a callout frames the same body in the accent. A field the reader already
 * refused can never reach here, so nothing is rendered partially.
 */
const proseBinding: UnoModuleRenderer = ({ props, section, context }) => {
  const prose = props as UnoContentProseProps;
  const binding = context as UnoPageBindingContext | undefined;
  if (prose.variant === "divider") return <hr className="uno-json-divider" id={section?.id} />;
  if (prose.variant === "table") {
    const captionParsed = prose.markdown === true ? parseFamilyMarkdown(prose.caption) : null;
    const table = (
      <table className="uno-json-table">
        {prose.caption === undefined ? null : captionParsed === null ? (
          <caption>{prose.caption}</caption>
        ) : (
          <caption>
            <UnoFamilyMarkdown blocks={captionParsed} className="uno-json-table-caption" />
          </caption>
        )}
        <thead>
          <tr>
            {prose.columns.map((column, columnIndex) => (
              <th key={columnIndex} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {prose.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
    // An authored lede or surface frames the same native table; with neither, the exact scroll wrapper is kept.
    if (prose.lede === undefined && prose.surface === undefined && prose.markdown !== true) {
      return (
        <div className="uno-json-table-scroll" id={section?.id} tabIndex={0}>
          {table}
        </div>
      );
    }
    const ledeParsed = prose.markdown === true ? parseFamilyMarkdown(prose.lede) : null;
    return (
      <section className="uno-json-table-section" id={section?.id} data-uno-surface={prose.surface}>
        {ledeParsed === null ? null : <UnoFamilyMarkdown blocks={ledeParsed} className="uno-json-table-lede" />}
        <div className="uno-json-table-scroll" tabIndex={0}>
          {table}
        </div>
      </section>
    );
  }
  if (prose.variant === "list") {
    const ListTag = prose.ordered === true ? "ol" : "ul";
    const list = (
      <ListTag className="uno-json-list">
        {prose.items.map((item, itemIndex) => {
          const detailParsed = prose.markdown === true ? parseFamilyMarkdown(item.detail) : null;
          // A proven-classifier `href` becomes one ordinary anchor; a declared but inactive application `linkId` renders
          // as inert label text — never an anchor, key, URL or request.
          const href = "href" in item ? item.href : undefined;
          const routeHref =
            "routeTarget" in item ? binding?.routeHrefs?.get(`${section?.id}:${itemIndex}`) : undefined;
          const applicationHref =
            "linkId" in item ? (binding?.contact?.applicationLinks.get(item.linkId) ?? undefined) : undefined;
          const resolvedHref = href ?? routeHref ?? applicationHref;
          const inert =
            ("linkId" in item && applicationHref === undefined) ||
            ("routeTarget" in item && routeHref === undefined);
          return (
            <li key={itemIndex}>
              {resolvedHref === undefined ? (
                <span className={inert ? "uno-json-list-application-label" : undefined}>{item.label}</span>
              ) : (
                <a
                  className="uno-json-list-link"
                  href={resolvedHref}
                  rel="noreferrer noopener"
                  {...(applicationHref !== undefined && /^https:/iu.test(applicationHref)
                    ? { target: "_blank", referrerPolicy: "no-referrer" as const }
                    : {})}
                >
                  {item.label}
                </a>
              )}
              {item.detail === undefined ? null : detailParsed === null ? (
                <p>{item.detail}</p>
              ) : (
                <UnoFamilyMarkdown blocks={detailParsed} className="uno-json-list-detail" />
              )}
            </li>
          );
        })}
      </ListTag>
    );
    if (prose.lede === undefined && prose.surface === undefined && prose.markdown !== true) {
      return (
        <ListTag className="uno-json-list" id={section?.id}>
          {list.props.children}
        </ListTag>
      );
    }
    const ledeParsed = prose.markdown === true ? parseFamilyMarkdown(prose.lede) : null;
    return (
      <section className="uno-json-list-section" id={section?.id} data-uno-surface={prose.surface}>
        {ledeParsed === null ? null : <UnoFamilyMarkdown blocks={ledeParsed} className="uno-json-list-lede" />}
        {list}
      </section>
    );
  }
  if (prose.variant === "callout") {
    // The donor's heading and lede sit inside the accent; when nothing rich is authored the original notice is kept.
    return (
      <section
        className="uno-json-callout"
        data-uno-tone={prose.tone ?? "note"}
        id={section?.id}
        {...prosePresentation(prose)}
      >
        {isRichProseBody(prose) ? <ProseBodyContent body={prose} /> : <p>{prose.text}</p>}
      </section>
    );
  }
  if (isRichProseBody(prose)) {
    return (
      <section className="uno-json-prose" id={section?.id} {...prosePresentation(prose)}>
        <ProseBodyContent body={prose} />
      </section>
    );
  }
  return (
    <p className="uno-json-prose" id={section?.id}>
      {prose.text}
    </p>
  );
};

/**
 * One resolved figure: a real owned image with its authored alternative and optional caption.
 *
 * A caption the document declared as Markdown is drawn from the same accepted AST the rest of the family uses, inside the
 * same owning `figcaption`; a plain caption stays one escaped string. A caption that no longer parses renders no caption
 * text rather than half a sentence.
 */
function MediaFigure({
  id,
  image,
  alt,
  caption,
  markdown,
}: {
  readonly id: string;
  readonly image: UnoResolvedImage;
  readonly alt: string;
  readonly caption: string | undefined;
  readonly markdown?: true;
}) {
  const parsed = markdown === true && caption !== undefined ? readUnoFamilyMarkdown(caption) : null;
  return (
    <figure className="uno-json-media" id={id}>
      <Image
        alt={alt}
        className="uno-json-media-image"
        height={image.height}
        src={image.src}
        unoptimized
        width={image.width}
      />
      {caption === undefined ? null : (
        <figcaption className="uno-json-media-caption">
          {parsed !== null && parsed.ok ? (
            <UnoFamilyMarkdown blocks={parsed.blocks} className="uno-json-media-caption-body" />
          ) : parsed === null ? (
            caption
          ) : null}
        </figcaption>
      )}
    </figure>
  );
}

/** One gallery or carousel item, rendered without an `id` so an item never duplicates a section anchor. */
function MediaItemFigure({
  image,
  alt,
  caption,
  markdown,
}: {
  readonly image: UnoResolvedImage;
  readonly alt: string;
  readonly caption: string | undefined;
  readonly markdown?: boolean;
}) {
  const parsed = markdown === true ? parseFamilyMarkdown(caption) : null;
  return (
    <figure className="uno-json-media-item">
      <Image
        alt={alt}
        className="uno-json-media-image"
        height={image.height}
        src={image.src}
        unoptimized
        width={image.width}
      />
      {caption === undefined ? null : parsed !== null ? (
        <figcaption className="uno-json-media-caption">
          <UnoFamilyMarkdown blocks={parsed} className="uno-json-media-caption-body" />
        </figcaption>
      ) : (
        <figcaption className="uno-json-media-caption">{caption}</figcaption>
      )}
    </figure>
  );
}

/**
 * `media.image`: one owned figure.
 *
 * Serving already refused the Page when a declared asset was unreadable, so an unresolved image here means the document
 * changed after acceptance; rendering nothing is the honest outcome.
 */
const imageBinding: UnoModuleRenderer = ({ props, section, context }) => {
  const { alt, caption, markdown } = props as UnoMediaImageProps;
  const binding = context as UnoPageBindingContext | undefined;
  if (section === undefined) return null;
  const resolved = mediaOf(binding?.media, section.id).image;
  if (resolved === undefined) return null;
  return <MediaFigure alt={alt} caption={caption} id={section.id} image={resolved} markdown={markdown} />;
};

/**
 * `media.gallery`: the ordinary native grid, or the opt-in ordered list beneath its authored heading and lede.
 *
 * The list is one `<ul>` whose every direct `<li>` owns exactly one figure carrying that item's own image and caption —
 * no control, no invented heading, no invented text and no duplicated anchor.
 */
const galleryBinding: UnoModuleRenderer = ({ props, section, context }) => {
  const gallery = props as UnoMediaGalleryProps;
  const binding = context as UnoPageBindingContext | undefined;
  if (section === undefined) return null;
  const resolved = mediaOf(binding?.media, section.id).items;
  if (resolved === undefined || resolved.length !== gallery.items.length) return null;
  if ("list" in gallery && gallery.list === true) {
    const { heading, level, lede, ledeMarkdown, surface, columns } = gallery;
    const Tag = level === undefined ? null : HEADING_TAGS[level];
    const ledeParsed = ledeMarkdown === true ? parseFamilyMarkdown(lede) : null;
    return (
      <div className="uno-json-gallery-section" data-uno-surface={surface} id={section.id}>
        {Tag === null || heading === undefined ? null : (
          <Tag className="uno-json-heading" id={`${section.id}-heading`}>
            {heading}
          </Tag>
        )}
        {lede === undefined ? null : ledeParsed !== null ? (
          <section className="uno-json-prose" id={`${section.id}-lede`}>
            <UnoFamilyMarkdown blocks={ledeParsed} className="uno-json-gallery-lede" />
          </section>
        ) : (
          <p className="uno-json-prose" id={`${section.id}-lede`}>
            {lede}
          </p>
        )}
        <ul className="uno-json-gallery-list" data-uno-columns={columns} id={`${section.id}-list`} role="list">
          {gallery.items.map((item, index) => {
            const image = resolved[index];
            if (image === undefined) return null;
            return (
              <li className="uno-json-gallery-entry" key={`${item.alt}:${index}`}>
                <MediaItemFigure
                  alt={item.alt}
                  caption={item.caption}
                  image={image}
                  markdown={item.markdown === true}
                />
              </li>
            );
          })}
        </ul>
      </div>
    );
  }
  return (
    <div className="uno-json-gallery" data-uno-columns={gallery.columns} id={section.id}>
      {gallery.items.map((item, index) => {
        const image = resolved[index];
        if (image === undefined) return null;
        return (
          <MediaItemFigure alt={item.alt} caption={item.caption} image={image} key={`${item.alt}:${index}`} />
        );
      })}
    </div>
  );
};

/**
 * `media.video`: the owned native player, or the consent-gated external embed.
 *
 * Native mode never publishes without its required caption track, and its `<track>` is the only cue source. External mode
 * constructs its destination only through the pure provider policy; a refusal there means the document changed after
 * acceptance, so nothing is rendered rather than an unvalidated frame.
 */
const videoBinding: UnoModuleRenderer = ({ props, section, context }) => {
  const video = props as UnoMediaVideoAlternative;
  const binding = context as UnoPageBindingContext | undefined;
  const copy = binding?.copy ?? UNO_DICTIONARY_REFERENCE;
  if (section === undefined) return null;
  if (isUnoExternalVideoProps(video)) {
    const embed = readUnoVideoEmbed({
      provider: video.provider,
      videoId: video.videoId,
      ...(video.privacyHash === undefined ? {} : { vimeoHash: video.privacyHash }),
    });
    if (!embed.ok) return null;
    return (
      <figure className="uno-json-media uno-json-video-external" id={section.id}>
        <UnoExternalVideoIsland
          copy={{
            activate: formatUnoDictionaryText(copy, "video.activate", { provider: embed.projection.providerLabel }),
            openOn: formatUnoDictionaryText(copy, "video.openOn", { provider: embed.projection.providerLabel }),
            unload: copy["video.unload"],
            restricted: formatUnoDictionaryText(copy, "video.restricted", { provider: embed.projection.providerLabel }),
            consent: formatUnoDictionaryText(copy, "video.consent", { provider: embed.projection.providerLabel }),
          }}
          description={video.description}
          embedUrl={embed.projection.embedUrl}
          externalFallbackUrl={embed.projection.externalFallbackUrl}
          id={section.id}
          provider={embed.projection.provider}
          providerLabel={embed.projection.providerLabel}
          title={video.title}
        />
      </figure>
    );
  }
  const resolved = mediaOf(binding?.media, section.id);
  if (resolved.video === undefined || resolved.captions === undefined) return null;
  return (
    <figure className="uno-json-media uno-json-video" id={section.id}>
      <video
        aria-label={video.title}
        className="uno-json-video-player"
        controls
        playsInline
        poster={resolved.poster?.src}
        preload="metadata"
      >
        <source src={resolved.video.src} type={resolved.video.type} />
        {/* A required, owned caption track: the video is never published without one. */}
        {/* The track states its own language, authored rather than assumed: `srclang` is what tells a screen reader which
            language the cues are in, and a constant was a claim the cues may not support. */}
        <track
          default
          kind="captions"
          label={video.captionsLabel ?? "Captions"}
          src={resolved.captions.src}
          srcLang={video.captionsLang}
        />
      </video>
      {video.description === undefined ? null : (
        <figcaption className="uno-json-media-caption">{video.description}</figcaption>
      )}
    </figure>
  );
};

/**
 * `media.carousel`: every slide server-rendered, and the island only chooses which one is on stage.
 *
 * The island never sees a URL: each slide arrives as rendered markup, so the client boundary carries no asset address, no
 * ownership decision and no provider policy.
 */
const carouselBinding: UnoModuleRenderer = ({ props, section, context }) => {
  const carousel = props as UnoMediaCarouselProps;
  const binding = context as UnoPageBindingContext | undefined;
  if (section === undefined) return null;
  const resolved = mediaOf(binding?.media, section.id).items;
  if (resolved === undefined || resolved.length !== carousel.items.length) return null;
  const figures = carousel.items.map((item, index) => {
    const image = resolved[index];
    if (image === undefined) return null;
    return (
      <MediaItemFigure alt={item.alt} caption={item.caption} image={image} key={`${item.alt}:${index}`} />
    );
  });
  const copy = binding?.copy ?? UNO_DICTIONARY_REFERENCE;
  // `F6.13`: every announcement is formatted here, on the server, by the product's one formatting rule. The island receives finished
  // sentences and indexes them, so no number is ever formatted in a browser and a translation cannot be reformatted against its will.
  const positions = carousel.items.map((_item, index) =>
    formatUnoDictionaryTemplate(copy["carousel.position"], { index: index + 1, count: carousel.items.length }),
  );
  return (
    <UnoCarouselIsland
      count={carousel.items.length}
      id={section.id}
      items={figures}
      label={carousel.label}
      nextLabel={copy["carousel.next"]}
      positions={positions}
      previousLabel={copy["carousel.previous"]}
      roleDescription={copy["carousel.role"]}
    />
  );
};

/**
 * `design.watermark`: inert decorative text behind the content it never replaces.
 *
 * Decorative by contract: hidden from assistive technology, inert to pointer and focus, and carrying only the two closed
 * presentation intents the author declared, so no position, layer or style string can be authored through it.
 */
const watermarkBinding: UnoModuleRenderer = ({ props, section }) => {
  const { text, align, strength } = props as UnoDesignWatermarkProps;
  if (section === undefined) return null;
  return (
    <div className="uno-json-watermark-wrap" id={section.id}>
      <p
        aria-hidden="true"
        className="uno-json-watermark"
        data-uno-align={align ?? "center"}
        data-uno-strength={strength ?? "subtle"}
      >
        {text}
      </p>
    </div>
  );
};

/**
 * `design.motion`: one closed effect wrapping its children in authored order.
 *
 * The wrapped content is always rendered in its final, readable state; the effect is a stylesheet transition that
 * `prefers-reduced-motion: reduce` removes entirely, so nothing is ever hidden behind an animation and no script — no
 * client boundary — is involved.
 */
const motionBinding: UnoModuleRenderer = ({ props, section }) => {
  const { effect, speed } = props as UnoDesignMotionProps;
  if (section === undefined) return null;
  return (
    <div className="uno-json-motion" data-uno-effect={effect} data-uno-speed={speed ?? "normal"} id={section.id}>
      {section.children.map((child) => child.content)}
    </div>
  );
};

/**
 * `interaction.tabs`: the tab list, its panels and nothing else.
 *
 * The panels arrive already rendered, in authored order, one per entry the reader proved names that same child; the island
 * receives markup and labels only, so it cannot invent a panel, reorder one or read an authored value it was not given.
 */
const tabsBinding: UnoModuleRenderer = ({ props, section }) => {
  const { label, tabs } = props as UnoInteractionTabsProps;
  if (section === undefined) return null;
  const panels = section.children.map((child) => child.content);
  return <UnoTabsIsland id={section.id} label={label} panels={panels} tabs={tabs} />;
};

/**
 * `interaction.accordion`: native `<details>`/`<summary>`, one disclosure per proven entry.
 *
 * Keyboard behaviour, expanded state and the disclosure roles are the platform's, and each disclosure opens independently.
 * `UNO-WO-080 / R01`: only an explicitly authored literal `3` wraps the label in one level-3 heading inside its own
 * `<summary>`; an accordion authored before that switch keeps its plain summary text byte-identically. `UNO-WO-118 / R01`:
 * the closed section surface is carried by the group wrapper, and an accordion without one keeps exactly its previous
 * attributes.
 */
const accordionBinding: UnoModuleRenderer = ({ props, section }) => {
  const { items, summaryHeadingLevel, surface } = props as UnoInteractionAccordionProps;
  if (section === undefined) return null;
  return (
    <div
      className="uno-json-accordion"
      {...(surface === undefined ? {} : { "data-uno-surface": surface })}
      id={section.id}
    >
      {section.children.map((child, index) => (
        <details className="uno-json-disclosure" key={child.id}>
          <summary className="uno-json-disclosure-summary">
            {summaryHeadingLevel === 3 ? <h3>{items[index]?.label}</h3> : items[index]?.label}
          </summary>
          <div className="uno-json-disclosure-body">{child.content}</div>
        </details>
      ))}
    </div>
  );
};

/**
 * `interaction.modal`: one trigger, one dialog, one proven content child.
 *
 * The island is a real `<dialog>` opened with `showModal()`, so the platform supplies the top layer, focus containment,
 * `Escape` and background inertness; the dialog's accessible name is its own authored title, never the content's heading.
 */
const modalBinding: UnoModuleRenderer = ({ props, section }) => {
  const { triggerLabel, title, closeLabel } = props as UnoInteractionModalProps;
  if (section === undefined) return null;
  return (
    <UnoModalIsland closeLabel={closeLabel} id={section.id} title={title} triggerLabel={triggerLabel}>
      {section.children.map((child) => child.content)}
    </UnoModalIsland>
  );
};

/** The dictionary key of each closed contact field's label. Fixed Uno chrome, never authored copy. */
const CONTACT_FIELD_KEYS = Object.freeze({
  name: "contact.labelName",
  email: "contact.labelEmail",
  subject: "contact.labelSubject",
  message: "contact.labelMessage",
} as const);

/**
 * `interaction.contact`: the authored surface, and whichever of its two honest states the server proved.
 *
 * `U05`: the live form exists only when the SERVER proves all four facts — a public Page of a Site that authors a contact
 * fact, a form the Page itself declares, and a transport an operator selected. The island receives the served route path
 * and the declared form reference, so it never posts a section-derived guess. With any fact missing, the inert notice is
 * rendered instead and "not sent" stays structural: read-only controls, a disabled submit and copy from the proven locale.
 *
 * Delivery itself is not here. Authorization, rate limiting, provider restriction and transport belong to the submission
 * endpoint and its policy modules; a binding that could reach them could also claim an outcome it never observed.
 */
const contactBinding: UnoModuleRenderer = ({ props, section, context }) => {
  const { heading, description, fields, submitLabel } = props as UnoInteractionContactProps;
  if (section === undefined) return null;
  const contact = (context as UnoPageBindingContext | undefined)?.contact;
  const headingId = `${section.id}-title`;
  const deliveryNoticeId = `${section.id}-delivery`;
  const selected: readonly UnoContactField[] = fields ?? [];
  const copy = (context as UnoPageBindingContext | undefined)?.copy ?? UNO_DICTIONARY_REFERENCE;
  const liveFormRef = contact?.formRef ?? null;
  const livePath = contact?.routePath ?? "";
  const liveSiteId = contact?.siteId ?? "";
  const live =
    selected.length > 0 &&
    liveFormRef !== null &&
    liveFormRef === section.id &&
    livePath !== "" &&
    // One question, answered by the shared policy: a form is shown exactly when a submission would be accepted here.
    contact?.formAuthorized === true;
  return (
    <section aria-labelledby={heading === undefined ? undefined : headingId} className="uno-json-contact" id={section.id}>
      {heading === undefined ? null : (
        <p className="uno-json-contact-heading" id={headingId}>
          {heading}
        </p>
      )}
      {description === undefined ? null : <p className="uno-json-contact-description">{description}</p>}
      {live ? (
        <UnoContactForm
          copy={copy}
          fields={contact?.formFields ?? selected}
          formRef={liveFormRef}
          // `OWNER-LIVE-07`: one Contact Page per Site shares this Section id, so a client navigation between two of them would
          // otherwise keep the first Page's typed values and delivery announcement. The key is what makes each served Page its
          // own mount, exactly as a change of route should.
          key={`${liveSiteId}:${livePath}:${liveFormRef}`}
          page={livePath}
          siteId={liveSiteId}
          submitLabel={submitLabel ?? copy["contact.submit"]}
        />
      ) : (
        <p className="uno-json-contact-status" id={selected.length > 0 ? deliveryNoticeId : undefined}>
          {copy["contact.statusOff"]}
        </p>
      )}
      {live ? null : (
        <>
          {selected.length === 0 ? null : (
            <div className="uno-json-contact-fields">
              {selected.map((field) => (
                <div className="uno-json-contact-field" key={field}>
                  <label className="uno-json-contact-label" htmlFor={`${section.id}-${field}`}>
                    {copy[CONTACT_FIELD_KEYS[field]]}
                  </label>
                  {field === "message" ? (
                    <textarea className="uno-json-contact-input" id={`${section.id}-${field}`} readOnly rows={4} />
                  ) : (
                    <input
                      className="uno-json-contact-input"
                      id={`${section.id}-${field}`}
                      readOnly
                      type={field === "email" ? "email" : "text"}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
          {submitLabel === undefined ? null : (
            <button
              aria-describedby={deliveryNoticeId}
              aria-disabled
              className="uno-json-contact-submit"
              disabled
              type="button"
            >
              {submitLabel}
            </button>
          )}
        </>
      )}
    </section>
  );
};

/**
 * The bindings of this build, keyed by the capability id each descriptor carries.
 *
 * A binding is reached only for an id the live registry admits, so a key here is a rendering implementation waiting for
 * its registration - never a way to render something the composition did not enable.
 */
export const pageModuleBindings: Readonly<Record<string, UnoModuleRenderer>> = Object.freeze({
  "layout.stack": stackBinding,
  "layout.grid": gridBinding,
  "layout.bento": bentoBinding,
  "layout.layers": layersBinding,
  "content.heading": headingBinding,
  "content.prose": proseBinding,
  "content.actions": actionsBinding,
  "content.hero": heroBinding,
  "content.stats": statsBinding,
  "content.testimonials": testimonialsBinding,
  "content.pricing": pricingBinding,
  "content.timeline": timelineBinding,
  "media.image": imageBinding,
  "media.video": videoBinding,
  "media.gallery": galleryBinding,
  "media.carousel": carouselBinding,
  "design.watermark": watermarkBinding,
  "design.motion": motionBinding,
  "interaction.tabs": tabsBinding,
  "interaction.accordion": accordionBinding,
  "interaction.modal": modalBinding,
  "interaction.contact": contactBinding,
  "extension.notice": noticeBinding,
});
