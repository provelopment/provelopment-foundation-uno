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
import Image from "next/image";

import type { UnoPageMedia } from "../core/assets/uno-owned-media";
import type {
  UnoLayoutGridCardsPropsShape,
  UnoLayoutGridFeaturesPropsShape,
  UnoLayoutGridPropsShape,
} from "../core/modules/builtin/layout-grid";
import type { UnoLayoutStackPropsShape } from "../core/modules/builtin/layout-stack";
import type { UnoVerificationNoticeProps } from "../core/modules/builtin/verification-notice";
import type { UnoModuleRenderer } from "./uno-module-host";
import { HEADING_TAGS, mediaOf, parseFamilyMarkdown, type UnoSectionContact } from "./uno-page-markup";
import { UnoFamilyMarkdown } from "./uno-family-markdown";

/**
 * The server facts a Page binding may consult.
 *
 * It is the same three projections the renderer already holds, passed explicitly so a binding never imports a
 * configuration module or resolves anything itself.
 */
export interface UnoPageBindingContext {
  readonly media: UnoPageMedia | undefined;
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

/** The synthetic verification capability's rendering: one inert paragraph, no script, no link, no client island. */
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
 * The bindings of this build, keyed by the capability id each descriptor carries.
 *
 * A binding is reached only for an id the live registry admits, so a key here is a rendering implementation waiting for
 * its registration - never a way to render something the composition did not enable.
 */
export const pageModuleBindings: Readonly<Record<string, UnoModuleRenderer>> = Object.freeze({
  "layout.stack": stackBinding,
  "layout.grid": gridBinding,
  "extension.notice": noticeBinding,
});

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
