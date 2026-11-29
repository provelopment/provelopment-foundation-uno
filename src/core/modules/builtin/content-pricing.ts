/**
 * Foundation Uno — the `content.pricing` capability implementation.
 *
 * One to six explicitly authored prices, each a label, an inert amount and optional unit and description, plus an
 * optional section heading. `amount` is authored text: nothing here parses, converts, discounts, totals or formats it, so
 * no currency, tax, offer or saving can be invented.
 *
 * At most one entry may declare `featured: true`, because two highlighted offers would state two priorities at once.
 */

import type { UnoModuleContract, UnoModulePropsReading, UnoModuleReadContext } from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";
import type { UnoSectionSurface } from "../props-primitives";

/**
 * One authored price: the label that names what is offered, the amount exactly as written, and optional unit and
 * description.
 */
export interface UnoPricingItem {
  readonly label: string;
  readonly amount: string;
  readonly unit?: string;
  readonly description?: string;
  readonly featured?: boolean;
}

/** `content.pricing` props: 1–6 explicitly authored prices and an optional section heading. */
export interface UnoContentPricingProps {
  readonly items: readonly UnoPricingItem[];
  readonly heading?: string;
  readonly level?: 2 | 3 | 4 | 5 | 6;
  readonly surface?: UnoSectionSurface;
}

/** One authored price list, each entry exactly `{label, amount, unit?, description?, featured?}`. */
function readPricingItems(value: unknown, context: UnoModuleReadContext): UnoPricingItem[] {
  const { authored } = context;
  const limits = authored.limits;
  if (!Array.isArray(value)) throw new UnoModuleRefusalSignal("document:invalid-props");
  if (value.length < 1 || value.length > limits.pricingItems) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  const items: UnoPricingItem[] = [];
  let featuredCount = 0;
  for (let index = 0; index < value.length; index += 1) {
    if (!(index in value)) throw new UnoModuleRefusalSignal("document:invalid-props");
    const item = authored.readPlainData(value[index]);
    if (item === null) throw new UnoModuleRefusalSignal("document:invalid-props");
    if (!authored.hasExactlyKeys(item, ["label", "amount"], ["unit", "description", "featured"])) {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    const label = authored.readText(item["label"], limits.labelCodePoints, false);
    const amount = authored.readText(item["amount"], limits.priceAmountCodePoints, false);
    const unit = authored.optionalText(item["unit"], limits.priceUnitCodePoints, false);
    const itemDescription = authored.optionalText(item["description"], limits.pricingDescriptionCodePoints, false);
    const rawFeatured = item["featured"];
    if (rawFeatured !== undefined && typeof rawFeatured !== "boolean") {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    if (rawFeatured === true) {
      featuredCount += 1;
      if (featuredCount > 1) throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    items.push({
      label,
      amount,
      ...(unit === undefined ? {} : { unit }),
      ...(itemDescription === undefined ? {} : { description: itemDescription }),
      ...(rawFeatured === undefined ? {} : { featured: rawFeatured }),
    });
  }
  return items;
}

/** The capability's contract: one price list, an optional heading and no children. */
export const CONTENT_PRICING_CAPABILITY = Object.freeze({
  id: "content.pricing" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "none" as const }),
  readProps: (input: unknown, context: UnoModuleReadContext): UnoModulePropsReading<UnoContentPricingProps> => {
    try {
      const { authored } = context;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      if (!authored.hasExactlyKeys(props, ["items"], ["heading", "level", "surface"])) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const items = readPricingItems(props["items"], context);
      const surface = authored.readSurface(props["surface"]);
      const { heading, level } = authored.readHeading(props);
      return {
        ok: true,
        props: Object.freeze({
          items: Object.freeze(items),
          ...(heading === undefined ? {} : { heading }),
          ...(level === undefined ? {} : { level }),
          ...(surface === undefined ? {} : { surface }),
        }),
      };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoContentPricingProps>);
