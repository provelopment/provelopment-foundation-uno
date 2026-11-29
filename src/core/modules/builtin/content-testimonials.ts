/**
 * Foundation Uno — the `content.testimonials` capability implementation.
 *
 * One to six authored quotations, each with optional attribution and role. Nothing is fabricated: an absent attribution
 * stays absent rather than becoming an anonymous placeholder, and only one entry may declare `current`-style emphasis —
 * here, no emphasis exists at all, because a quotation is evidence and never a priority.
 *
 * `markdown` is the adapter's own switch for the quotation body: a declared node must parse by the document's shared
 * family-Markdown reader, so no accepted Page can fall back to printing raw syntax.
 */

import type { UnoModuleContract, UnoModulePropsReading, UnoModuleReadContext } from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";
import type { UnoSectionAlign, UnoSectionSurface } from "../props-primitives";

/** One authored quotation with optional attribution and role. */
export interface UnoTestimonialItem {
  readonly quote: string;
  readonly attribution?: string;
  readonly role?: string;
}

/** `content.testimonials` props: 1–6 bounded authored quotations. */
export interface UnoContentTestimonialsProps {
  readonly items: readonly UnoTestimonialItem[];
  readonly align?: UnoSectionAlign;
  readonly surface?: UnoSectionSurface;
  readonly markdown?: true;
}

/** 1–6 bounded authored quotations, each exactly `{quote, attribution?, role?}`. */
function readTestimonialItems(
  value: unknown,
  markdown: boolean,
  context: UnoModuleReadContext,
): UnoTestimonialItem[] {
  const { authored } = context;
  const limits = authored.limits;
  if (!Array.isArray(value)) throw new UnoModuleRefusalSignal("document:invalid-props");
  if (value.length < 1 || value.length > limits.testimonialItems) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  const items: UnoTestimonialItem[] = [];
  for (let index = 0; index < value.length; index += 1) {
    if (!(index in value)) throw new UnoModuleRefusalSignal("document:invalid-props");
    const item = authored.readPlainData(value[index]);
    if (item === null) throw new UnoModuleRefusalSignal("document:invalid-props");
    if (!authored.hasExactlyKeys(item, ["quote"], ["attribution", "role"])) {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    // The quotation keeps the multi-line policy it has always had; declaring Markdown adds the parse requirement only.
    const quote = markdown
      ? authored.readFamilyMarkdown(item["quote"], limits.textCodePoints)
      : authored.readMarkdownCapableText(item["quote"], limits.textCodePoints, true);
    const attribution = authored.optionalText(item["attribution"], limits.labelCodePoints, false);
    const role = authored.optionalText(item["role"], limits.labelCodePoints, false);
    items.push({
      quote,
      ...(attribution === undefined ? {} : { attribution }),
      ...(role === undefined ? {} : { role }),
    });
  }
  return items;
}

/** The capability's contract: one quotation list and no children. */
export const CONTENT_TESTIMONIALS_CAPABILITY = Object.freeze({
  id: "content.testimonials" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "none" as const }),
  readProps: (
    input: unknown,
    context: UnoModuleReadContext,
  ): UnoModulePropsReading<UnoContentTestimonialsProps> => {
    try {
      const { authored } = context;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      if (!authored.hasExactlyKeys(props, ["items"], ["align", "surface", "markdown"])) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const markdown = authored.readMarkdownFlag(props["markdown"]);
      const items = readTestimonialItems(props["items"], markdown === true, context);
      const align = authored.readAlign(props["align"]);
      const surface = authored.readSurface(props["surface"]);
      return {
        ok: true,
        props: Object.freeze({
          items: Object.freeze(items),
          ...(align === undefined ? {} : { align }),
          ...(surface === undefined ? {} : { surface }),
          ...(markdown === undefined ? {} : { markdown }),
        }),
      };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoContentTestimonialsProps>);
