/**
 * Foundation Uno — the `content.stats` capability implementation.
 *
 * One to six factual figures, each an authored value, the label that names it and optional detail, plus an optional
 * section heading. Numbers are authored text: nothing here parses, computes or derives one.
 *
 * `markdown` is the adapter's own switch for the item details, exactly as it is for the donor family.
 */

import type { UnoModuleContract, UnoModulePropsReading, UnoModuleReadContext } from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";
import type { UnoSectionSurface } from "../props-primitives";

/** One factual statistic: a value, the label that names it, and optional bounded detail. */
export interface UnoStatItem {
  readonly value: string;
  readonly label: string;
  readonly detail?: string;
}

/** `content.stats` props: 1–6 authored figures and an optional section heading. */
export interface UnoContentStatsProps {
  readonly items: readonly UnoStatItem[];
  readonly heading?: string;
  readonly level?: 2 | 3 | 4 | 5 | 6;
  readonly surface?: UnoSectionSurface;
  readonly markdown?: true;
}

/** 1–6 factual statistics, each exactly `{value, label, detail?}`. */
function readStatItems(
  value: unknown,
  markdown: boolean,
  context: UnoModuleReadContext,
): UnoStatItem[] {
  const { authored } = context;
  const limits = authored.limits;
  if (!Array.isArray(value)) throw new UnoModuleRefusalSignal("document:invalid-props");
  if (value.length < 1 || value.length > limits.statItems) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  const items: UnoStatItem[] = [];
  for (let index = 0; index < value.length; index += 1) {
    if (!(index in value)) throw new UnoModuleRefusalSignal("document:invalid-props");
    const item = authored.readPlainData(value[index]);
    if (item === null) throw new UnoModuleRefusalSignal("document:invalid-props");
    if (!authored.hasExactlyKeys(item, ["value", "label"], ["detail"])) {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    const statValue = authored.readText(item["value"], limits.statValueCodePoints, false);
    const label = authored.readText(item["label"], limits.labelCodePoints, false);
    const detail =
      item["detail"] === undefined
        ? undefined
        : markdown
          ? authored.readFamilyMarkdown(item["detail"], limits.statDetailCodePoints, false)
          : authored.optionalMarkdownCapableText(item["detail"], limits.statDetailCodePoints, false);
    items.push(detail === undefined ? { value: statValue, label } : { value: statValue, label, detail });
  }
  return items;
}

/** The capability's contract: one figure list, an optional heading and no children. */
export const CONTENT_STATS_CAPABILITY = Object.freeze({
  id: "content.stats" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "none" as const }),
  readProps: (input: unknown, context: UnoModuleReadContext): UnoModulePropsReading<UnoContentStatsProps> => {
    try {
      const { authored } = context;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      if (!authored.hasExactlyKeys(props, ["items"], ["heading", "level", "surface", "markdown"])) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const markdown = authored.readMarkdownFlag(props["markdown"]);
      const items = readStatItems(props["items"], markdown === true, context);
      const surface = authored.readSurface(props["surface"]);
      // Items first, then surface, then heading: a stats item refusal always outranks a heading-level refusal.
      const { heading, level } = authored.readHeading(props);
      return {
        ok: true,
        props: Object.freeze({
          items: Object.freeze(items),
          ...(heading === undefined ? {} : { heading }),
          ...(level === undefined ? {} : { level }),
          ...(surface === undefined ? {} : { surface }),
          ...(markdown === undefined ? {} : { markdown }),
        }),
      };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoContentStatsProps>);
