/**
 * Foundation Uno — the documented caps of the JSON Page contract.
 *
 * WHY THIS LEAF EXISTS. A capability implementation owns its own property validation, and several of those rules are
 * *bounds*: how many cards, how many code points, how many milestones. Those bounds are the document's, not the
 * capability's, so they are declared once here and both the reader and every capability import the same frozen object.
 * Importing them from the reader would be a cycle; restating them in a capability would be a second contract.
 *
 * Every value is a limit that **refuses**, never a truncation.
 */

/**
 * The documented caps of this contract. Every one is a limit that **refuses**, never a truncation.
 *
 * `titleCodePoints` and `descriptionCodePoints` restate the bounds the accepted Page-header projector already
 * enforces, so a JSON Page can never pass one projection and fail the other.
 */
export const UNO_PAGE_DOCUMENT_LIMITS = Object.freeze({
  sourceBytes: 64 * 1024,
  sections: 32,
  nodes: 128,
  depth: 4,
  layoutChildren: 8,
  textCodePoints: 4000,
  titleCodePoints: 160,
  descriptionCodePoints: 320,
  actionItems: 8,
  labelCodePoints: 160,
  heroActions: 3,
  statItems: 6,
  testimonialItems: 6,
  statValueCodePoints: 48,
  statDetailCodePoints: 320,
  pricingItems: 6,
  priceAmountCodePoints: 64,
  priceUnitCodePoints: 64,
  pricingDescriptionCodePoints: 320,
  timelineItems: 12,
  timelineTitleCodePoints: 160,
  timelineDescriptionCodePoints: 320,
  timelineDateLabelCodePoints: 120,
  /** `layout.layers` and `design.motion` accept 2–4 and 1–4 children respectively. */
  layerChildren: 4,
  motionChildren: 4,
  /** `interaction.tabs`, `interaction.accordion` and `interaction.modal` child bounds. */
  tabChildren: 6,
  accordionChildren: 8,
  /**
   * `UNO-WO-118 / R01`: the donor's own 24-item `faq` ceiling. It is **not** an accordion bound — the ordinary 1–8 group
   * bound above stays exactly as it was, and an authored FAQ beyond eight entries is composed as consecutive ordinary groups.
   */
  faqItems: 24,
  /** `media.gallery` and `media.carousel` item bounds. */
  galleryItems: 12,
  carouselItems: 8,
  /**
   * `UNO-WO-121 / R01`: the donor Gallery's own 1–24 item ceiling, adopted **only** by the closed opt-in list representation
   * of `media.gallery`. The ordinary native gallery keeps its `galleryItems` (12) bound and its 2-item floor exactly, and an
   * ordinary `media.carousel` keeps its 2–8 bound.
   */
  galleryListItems: 24,
  /**
   * `UNO-WO-122 / R03`: the donor Cards family's own bounds, adopted **only** by the native, closed opt-in text-only cards
   * representation of `layout.grid`. The donor allows 1–24 cards, a 160-code-point title, a 120-code-point meta line and a
   * 4,000-code-point Markdown body and lede. The ordinary `layout.grid` keeps its 1–8 child bound, and no other module's bound
   * moves.
   */
  cardItems: 24,
  cardTitleCodePoints: 160,
  cardMetaCodePoints: 120,
  cardTextCodePoints: 4000,
  mediaAltCodePoints: 320,
  mediaCaptionCodePoints: 320,
  /**
   * `UNO-WO-120 / R01`: the donor's own Markdown caption bound for `media.image`. The **native plain caption keeps its
   * `mediaCaptionCodePoints` (320) bound untouched** — only a caption explicitly declared as Markdown is read at this
   * donor limit, so adopting the donor's 4,000 admits no wider contract anywhere else.
   *
   * `UNO-WO-120 / R02`: every donor-supported caption is representable through 4,000 code points, including **unformatted**
   * text, because the adapter declares any caption above the native bound through this same accepted Markdown-capable form
   * rather than padding it, wrapping it or formatting it to fit. The unflagged bound, and every unrelated caption limit,
   * stay exactly where they were.
   */
  mediaCaptionMarkdownCodePoints: 4000,
  watermarkTextCodePoints: 160,
  contactDescriptionCodePoints: 400,
  sectionIdLength: 48,
  jsonDepth: 16,
  jsonNodes: 2048,
});
