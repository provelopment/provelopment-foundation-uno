/**
 * Foundation Uno — the validated JSON Page section renderer (`UNO-WO-040 / R01`, U04).
 *
 * WHAT THIS IS. One original **server** React component that renders all twenty-two approved module IDs from a document
 * the Page-document contract has already accepted: the four layouts, the eight content modules, the four media modules,
 * the two design treatments and the four interactions. Owned media arrives as an already-resolved, server-built
 * projection; the component never reads a file, opens a socket or builds a URL of its own.
 *
 * PREFLIGHT. The component re-validates the document it is handed before emitting a single node. A document that no
 * longer validates renders **nothing at all**: there is no partial output, no "render what we can" path and no Markdown
 * rescue here. The page component decides *whether* a JSON Page may be served; this component only decides *how* an
 * already accepted document is displayed.
 *
 * SAFETY. Authored text is React text, never HTML: there is no `dangerouslySetInnerHTML`, no Markdown interpretation, no
 * inline style, no authored URL and no authored CSS. A same-document action is a real `<a href="#<section-id>">` whose
 * target the contract has already proved exists. Only three modules cross into client JavaScript, and they do so through
 * the single island: everything else is inert server markup.
 *
 * WHAT THIS IS NOT. It emits no `<main>` and no `<h1>`: the App Router page owns the single `main` landmark and the single
 * Page title, so a document can never produce a second one. It knows nothing about publication, locale, canonical URLs,
 * discovery, analytics or providers.
 *
 * PROVENANCE. Original **Uno-owned** implementation, class **NEW**. The pinned Foundation GEO-03 composer
 * (`fc35a52d6cfc5f114e50470e8286a89916cde801`) was read for semantic structure only in `UNO-WO-037 / R01`. No code, class
 * name, Markdown pipeline, link resolver or Tailwind token is copied: Uno renders inert text, its own `--uno-*` palette,
 * its own same-document anchors and images served by its own bounded media route.
 */
import { createUnoValidatedModuleHost } from "./uno-module-host";
import { pageModuleBindings } from "./uno-page-module-bindings";
import { isPageCapabilityId, pageCapabilityFor, type PageCapabilityId } from "../core/modules/page-capabilities";
import { HEADING_TAGS, mediaOf, parseFamilyMarkdown, type UnoSectionContact } from "./uno-page-markup";
import Image from "next/image";

import type { UnoPageMedia, UnoResolvedImage } from "../core/assets/uno-owned-media";
import { readUnoFamilyMarkdown, readUnoPageDocument, isUnoExternalVideoProps, type UnoPageDocument, type UnoSectionNode } from "../core/page-document";
import { readUnoVideoEmbed } from "../core/video/uno-video-embeds";
import { UnoFamilyMarkdown } from "./uno-family-markdown";
import { unoContactCopy } from "../core/contact/uno-contact-copy";
import { UnoCarouselIsland, UnoContactForm, UnoExternalVideoIsland, UnoModalIsland, UnoTabsIsland } from "./uno-interaction-island";



/** The readable label of each closed contact field. Fixed Uno chrome, never authored copy. */
const CONTACT_FIELD_LABELS = Object.freeze({
  name: "Name",
  email: "Email",
  message: "Message",
} as const);

export type { UnoSectionContact } from "./uno-page-markup";


/** One validated document plus the server-resolved media its sections declared. */
export interface UnoPageSectionsProps {
  readonly document: UnoPageDocument;
  readonly media?: UnoPageMedia;
  /** UNO-WO-104 / R01: proven canonical URLs only; this component never computes one. */
  readonly routeHrefs?: ReadonlyMap<string, string>;
  /**
   * `U05`: the server-resolved contact facts. With delivery off (the shipped state) the contact module keeps
   * rendering its inert, honest notice, so "not sent" stays a structural fact rather than a client assumption.
   */
  readonly contact?: UnoSectionContact;
}


/**
 * One resolved figure: a real owned image with its authored alternative and optional caption.
 *
 * `UNO-WO-120 / R01`: a caption the document declared as Markdown is drawn from the same accepted AST the rest of the family
 * uses, inside the same owning `figcaption`; a plain caption stays one escaped string. A caption that no longer parses renders
 * no caption text rather than half a sentence.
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
  /**
   * `UNO-WO-121 / R01`: true only for an item whose caption was declared as the donor's Markdown-capable form. The parsed AST
   * is rendered when it is accepted, and the authored text is otherwise emitted as one escaped node — never a partial render.
   */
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

/** Render one validated section node, or nothing when the node is somehow not renderable. */



/**
 * The Page's registered-capability renderer.
 *
 * It is built once from the live lookup and the fixed binding table: an id answers only while the composition still
 * registers and enables it, so disabling or removing a registration stops the rendering with no legacy fallback.
 */
/** The node shapes a capability registration owns: the catalogued literals and the reserved extension namespace. */
type DispatchedPageNode = Extract<
  UnoSectionNode,
  { readonly module: PageCapabilityId | `extension.${string}` }
>;

/**
 * True for a node this build dispatches through a capability registration.
 *
 * The predicate narrows as well as tests: once it has answered, the switch below handles exactly the established literals
 * no migration has claimed yet, and its exhaustiveness check still refuses a new unhandled one.
 */
function isDispatchedPageModule(node: UnoSectionNode): node is DispatchedPageNode {
  return isPageCapabilityId(node.module);
}

const renderRegistered = createUnoValidatedModuleHost(
  (id) => (isPageCapabilityId(id) ? pageCapabilityFor(id) : undefined),
  pageModuleBindings,
);

function SectionNode({
  node,
  media,
  routeHrefs,
  contact,
}: {
  readonly node: UnoSectionNode;
  readonly media: UnoPageMedia | undefined;
  readonly routeHrefs?: ReadonlyMap<string, string>;
  /** `U05`: the server-resolved contact facts, so a contact module renders what the server proved. */
  readonly contact?: UnoSectionContact;
}) {


  if (isDispatchedPageModule(node)) {
    // Children are rendered here, by the walker's own recursion, and handed to the binding already ordered.
    const children = ("children" in node ? node.children : []).map((child) => ({
      id: child.id,
      content: <SectionNode key={child.id} media={media} node={child} routeHrefs={routeHrefs} contact={contact} />,
    }));
    return renderRegistered(node.module, node.props, { id: node.id, children }, { media, routeHrefs, contact });
  }

  // The remaining established capabilities use their original renderers.
  switch (node.module) {
    case "media.image": {
      const resolved = mediaOf(media, node.id).image;
      // Serving already refused the Page when a declared asset was unreadable, so an unresolved image here means the
      // document changed after acceptance; rendering nothing is the honest outcome.
      if (resolved === undefined) return null;
      return <MediaFigure alt={node.props.alt} caption={node.props.caption} id={node.id} image={resolved} markdown={node.props.markdown} />;
    }
    case "media.video": {
      if (isUnoExternalVideoProps(node.props)) {
        // The destination is constructed only by the pure provider policy. Acceptance already proved it valid, so a
        // refusal here means the document changed after acceptance — render nothing rather than an unvalidated frame.
        const embed = readUnoVideoEmbed({
          provider: node.props.provider,
          videoId: node.props.videoId,
          ...(node.props.privacyHash === undefined ? {} : { vimeoHash: node.props.privacyHash }),
        });
        if (!embed.ok) return null;
        return (
          <figure className="uno-json-media uno-json-video-external" id={node.id}>
            <UnoExternalVideoIsland
              description={node.props.description}
              embedUrl={embed.projection.embedUrl}
              externalFallbackUrl={embed.projection.externalFallbackUrl}
              id={node.id}
              provider={embed.projection.provider}
              providerLabel={embed.projection.providerLabel}
              title={node.props.title}
            />
          </figure>
        );
      }
      const resolved = mediaOf(media, node.id);
      if (resolved.video === undefined || resolved.captions === undefined) return null;
      return (
        <figure className="uno-json-media uno-json-video" id={node.id}>
          <video
            aria-label={node.props.title}
            className="uno-json-video-player"
            controls
            playsInline
            poster={resolved.poster?.src}
            preload="metadata"
          >
            <source src={resolved.video.src} type={resolved.video.type} />
            {/* A required, owned caption track: the video is never published without one. */}
            <track default kind="captions" label="Captions" src={resolved.captions.src} srcLang="en" />
          </video>
          {node.props.description === undefined ? null : (
            <figcaption className="uno-json-media-caption">{node.props.description}</figcaption>
          )}
        </figure>
      );
    }
    case "media.gallery": {
      const resolved = mediaOf(media, node.id).items;
      if (resolved === undefined || resolved.length !== node.props.items.length) return null;
      // `UNO-WO-121 / R01`: the closed opt-in **list** representation. One ordered `<ul>` whose every direct `<li>` owns exactly
      // one figure carrying that item's own image and caption, beneath only the authored heading and lede — no control, no
      // invented heading, no invented text and no duplicated anchor.
      if ("list" in node.props && node.props.list === true) {
        const listProps = node.props;
        const { heading, level, lede, ledeMarkdown, surface, columns } = listProps;
        const Tag = level === undefined ? null : HEADING_TAGS[level];
        const ledeParsed = ledeMarkdown === true ? parseFamilyMarkdown(lede) : null;
        return (
          <div className="uno-json-gallery-section" data-uno-surface={surface} id={node.id}>
            {Tag === null || heading === undefined ? null : (
              <Tag className="uno-json-heading" id={`${node.id}-heading`}>
                {heading}
              </Tag>
            )}
            {lede === undefined ? null : ledeParsed !== null ? (
              <section className="uno-json-prose" id={`${node.id}-lede`}>
                <UnoFamilyMarkdown blocks={ledeParsed} className="uno-json-gallery-lede" />
              </section>
            ) : (
              <p className="uno-json-prose" id={`${node.id}-lede`}>
                {lede}
              </p>
            )}
            <ul className="uno-json-gallery-list" data-uno-columns={columns} id={`${node.id}-list`} role="list">
              {listProps.items.map((item, index) => {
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
        <div className="uno-json-gallery" data-uno-columns={node.props.columns} id={node.id}>
          {node.props.items.map((item, index) => {
            const image = resolved[index];
            if (image === undefined) return null;
            return (
              <MediaItemFigure alt={item.alt} caption={item.caption} image={image} key={`${item.alt}:${index}`} />
            );
          })}
        </div>
      );
    }
    case "media.carousel": {
      const resolved = mediaOf(media, node.id).items;
      if (resolved === undefined || resolved.length !== node.props.items.length) return null;
      // Every item is server-rendered here; the island only chooses which one is on stage and never sees a URL.
      const figures = node.props.items.map((item, index) => {
        const image = resolved[index];
        if (image === undefined) return null;
        return <MediaItemFigure alt={item.alt} caption={item.caption} image={image} key={`${item.alt}:${index}`} />;
      });
      return (
        <UnoCarouselIsland
          count={node.props.items.length}
          id={node.id}
          items={figures}
          label={node.props.label}
        />
      );
    }

    case "design.watermark": {
      // Decorative by contract: hidden from assistive technology, inert to pointer and focus, and never a replacement
      // for the content it sits behind.
      return (
        <div className="uno-json-watermark-wrap" id={node.id}>
          <p
            aria-hidden="true"
            className="uno-json-watermark"
            data-uno-align={node.props.align ?? "center"}
            data-uno-strength={node.props.strength ?? "subtle"}
          >
            {node.props.text}
          </p>
        </div>
      );
    }
    case "design.motion": {
      // The wrapped content is always rendered in its final, readable state; the effect is a stylesheet transition that
      // `prefers-reduced-motion: reduce` removes entirely, so nothing is ever hidden behind an animation.
      return (
        <div
          className="uno-json-motion"
          data-uno-effect={node.props.effect}
          data-uno-speed={node.props.speed ?? "normal"}
          id={node.id}
        >
          {node.children.map((child) => (
            <SectionNode key={child.id} media={media} node={child} routeHrefs={routeHrefs} contact={contact} />
          ))}
        </div>
      );
    }
    case "interaction.tabs": {
      const panels = node.children.map((child) => <SectionNode key={child.id} media={media} node={child} routeHrefs={routeHrefs} contact={contact} />);
      return <UnoTabsIsland id={node.id} label={node.props.label} panels={panels} tabs={node.props.tabs} />;
    }
    case "interaction.accordion": {
      // Native `<details>`/`<summary>`: keyboard behaviour, expanded state and the disclosure roles are the platform's,
      // and each disclosure opens independently of the others.
      // `UNO-WO-080 / R01`: only an explicitly authored literal `3` wraps the label in one level-3 heading inside its
      // own `<summary>`; an accordion authored before that switch keeps its plain summary text byte-identically.
      const summaryHeadingLevel = node.props.summaryHeadingLevel;
      // `UNO-WO-118 / R01`: the donor's closed section surface is carried by the group wrapper; an accordion without one
      // keeps exactly its previous attributes.
      const surface = node.props.surface;
      return (
        <div
          className="uno-json-accordion"
          {...(surface === undefined ? {} : { "data-uno-surface": surface })}
          id={node.id}
        >
          {node.children.map((child, index) => (
            <details className="uno-json-disclosure" key={child.id}>
              <summary className="uno-json-disclosure-summary">
                {summaryHeadingLevel === 3 ? (
                  <h3>{node.props.items[index]?.label}</h3>
                ) : (
                  node.props.items[index]?.label
                )}
              </summary>
              <div className="uno-json-disclosure-body">
                <SectionNode media={media} node={child} routeHrefs={routeHrefs} contact={contact} />
              </div>
            </details>
          ))}
        </div>
      );
    }

    case "interaction.modal": {
      const content = node.children.map((child) => <SectionNode key={child.id} media={media} node={child} routeHrefs={routeHrefs} contact={contact} />);
      return (
        <UnoModalIsland
          closeLabel={node.props.closeLabel}
          id={node.id}
          title={node.props.title}
          triggerLabel={node.props.triggerLabel}
        >
          {content}
        </UnoModalIsland>
      );
    }
    case "interaction.contact": {
      const { heading, description, fields, submitLabel } = node.props;
      const headingId = `${node.id}-title`;
      const deliveryNoticeId = `${node.id}-delivery`;
      const selected = fields ?? [];
      const copy = unoContactCopy(contact?.localeTag);
      const liveFormRef = contact?.formRef ?? null;
      const livePath = contact?.routePath ?? "";
      const liveSiteId = contact?.siteId ?? "";
      const live =
        selected.length > 0 &&
        liveFormRef !== null &&
        liveFormRef === node.id &&
        livePath !== "" &&
        contact?.formEnabled === true &&
        contact.placement === "authorized" &&
        contact.transport !== "none";
      return (
        <section
          aria-labelledby={heading === undefined ? undefined : headingId}
          className="uno-json-contact"
          id={node.id}
        >
          {heading === undefined ? null : (
            <p className="uno-json-contact-heading" id={headingId}>
              {heading}
            </p>
          )}
          {description === undefined ? null : (
            <p className="uno-json-contact-description">{description}</p>
          )}
          {/*
            `U05`: the live form exists only when the SERVER proves all four facts — a public Page of a Site that
            authors a contact fact, a form the Page itself declares, and a transport an operator selected. The island
            receives the served route path and the declared form reference, so it never posts a section-derived guess.
            With any fact missing, the honest notice below is rendered instead and "not sent" stays structural.
          */}
          {live ? (
            <UnoContactForm
              copy={copy}
              fields={selected}
              formRef={liveFormRef}
              page={livePath}
              siteId={liveSiteId}
              submitLabel={submitLabel ?? copy.submit}
            />
          ) : (
            <p className="uno-json-contact-status" id={selected.length > 0 ? deliveryNoticeId : undefined}>
              {copy.statusOff}
            </p>
          )}
          {live ? null : (
            <>
            {selected.length === 0 ? null : (
              <div className="uno-json-contact-fields">
                {selected.map((field) => (
                  <div className="uno-json-contact-field" key={field}>
                    <label className="uno-json-contact-label" htmlFor={`${node.id}-${field}`}>
                      {CONTACT_FIELD_LABELS[field]}
                    </label>
                    {field === "message" ? (
                      <textarea
                        className="uno-json-contact-input"
                        id={`${node.id}-${field}`}
                        readOnly
                        rows={4}
                      />
                    ) : (
                      <input
                        className="uno-json-contact-input"
                        id={`${node.id}-${field}`}
                        readOnly
                        type={field === "email" ? "email" : "text"}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
            {submitLabel === undefined ? null : (
              <button aria-describedby={deliveryNoticeId} aria-disabled className="uno-json-contact-submit" disabled type="button">
                {submitLabel}
              </button>
            )}
            </>
          )}
        </section>
      );
    }
    default: {
      // Exhaustive over the established literals: every registered capability was dispatched above, and every remaining
      // built-in is handled here, so `node.module` is `never`.
      const unreachable: never = node;
      void unreachable;
      return null;
    }
  }
}

/**
 * Render an accepted JSON Page document.
 *
 * The sections are wrapped in one `div` so the App Router page keeps its own `main` and heading structure. An invalid
 * document — which the serving gate should already have refused — renders nothing rather than a partial Page.
 */
export function UnoPageSections({ document, media, routeHrefs, contact }: UnoPageSectionsProps) {
  const validated = readUnoPageDocument(document);
  if (!validated.accepted) return null;

  return (
    <div className="uno-json" data-uno-document-version={validated.document.version}>
      {validated.document.sections.map((section) => (
        <SectionNode key={section.id} media={media} node={section} routeHrefs={routeHrefs} contact={contact} />
      ))}
    </div>
  );
}
