/**
 * Foundation Uno — the `content.timeline` capability implementation.
 *
 * One to twelve ordered authored milestones, each a title and optional date label, description and declared status, plus
 * an optional section heading. Order is the author's own and is never sorted, and at most one milestone may be `current`:
 * two simultaneous "current" milestones would be a contradictory statement about the programme the Page describes.
 *
 * `itemHeadingLevel` is the donor's presentation switch: only the literal `3`, only when authored, and an absent value
 * keeps the original paragraph title.
 */

import type { UnoModuleContract, UnoModulePropsReading, UnoModuleReadContext } from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";
import type { UnoSectionSurface } from "../props-primitives";

/** The three closed author-declared milestone states. Uno never infers, schedules or advances one of them. */
export type UnoTimelineStatus = "complete" | "current" | "upcoming";

/** One authored milestone: a required title and optional bounded date label, description and declared status. */
export interface UnoTimelineItem {
  readonly title: string;
  readonly description?: string;
  readonly dateLabel?: string;
  readonly status?: UnoTimelineStatus;
}

/** `content.timeline` props: 1–12 ordered authored milestones and an optional section heading. */
export interface UnoContentTimelineProps {
  readonly items: readonly UnoTimelineItem[];
  readonly heading?: string;
  readonly level?: 2 | 3 | 4 | 5 | 6;
  readonly surface?: UnoSectionSurface;
  readonly itemHeadingLevel?: 3;
  readonly markdown?: true;
}

/** The three closed milestone statuses, read as one literal so a misspelling can never reach the renderer. */
function readStatus(value: unknown): UnoTimelineStatus | undefined {
  if (value === undefined) return undefined;
  if (value === "complete" || value === "current" || value === "upcoming") return value;
  throw new UnoModuleRefusalSignal("document:invalid-props");
}

/** `itemHeadingLevel` is decided by the own key, so an authored `null`, `2`, `"3"` or `false` is refused. */
function readItemHeadingLevel(props: Readonly<Record<string, unknown>>): 3 | undefined {
  if (!Object.prototype.hasOwnProperty.call(props, "itemHeadingLevel")) return undefined;
  if (props["itemHeadingLevel"] !== 3) throw new UnoModuleRefusalSignal("document:invalid-props");
  return 3;
}

/** One authored ordered milestone list, each entry exactly `{title, description?, dateLabel?, status?}`. */
function readTimelineItems(
  value: unknown,
  markdown: boolean,
  context: UnoModuleReadContext,
): UnoTimelineItem[] {
  const { authored } = context;
  const limits = authored.limits;
  if (!Array.isArray(value)) throw new UnoModuleRefusalSignal("document:invalid-props");
  if (value.length < 1 || value.length > limits.timelineItems) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  const items: UnoTimelineItem[] = [];
  let currentCount = 0;
  for (let index = 0; index < value.length; index += 1) {
    if (!(index in value)) throw new UnoModuleRefusalSignal("document:invalid-props");
    const item = authored.readPlainData(value[index]);
    if (item === null) throw new UnoModuleRefusalSignal("document:invalid-props");
    if (!authored.hasExactlyKeys(item, ["title"], ["description", "dateLabel", "status"])) {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    const title = authored.readText(item["title"], limits.timelineTitleCodePoints, false);
    const itemDescription =
      item["description"] === undefined
        ? undefined
        : markdown
          ? authored.readFamilyMarkdown(item["description"], limits.timelineDescriptionCodePoints, false)
          : authored.optionalMarkdownCapableText(item["description"], limits.timelineDescriptionCodePoints, false);
    const dateLabel = authored.optionalText(item["dateLabel"], limits.timelineDateLabelCodePoints, false);
    const status = readStatus(item["status"]);
    if (status === "current") {
      currentCount += 1;
      if (currentCount > 1) throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    items.push({
      title,
      ...(itemDescription === undefined ? {} : { description: itemDescription }),
      ...(dateLabel === undefined ? {} : { dateLabel }),
      ...(status === undefined ? {} : { status }),
    });
  }
  return items;
}

/** The capability's contract: one milestone list, an optional heading and no children. */
export const CONTENT_TIMELINE_CAPABILITY = Object.freeze({
  id: "content.timeline" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "none" as const }),
  readProps: (input: unknown, context: UnoModuleReadContext): UnoModulePropsReading<UnoContentTimelineProps> => {
    try {
      const { authored } = context;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      if (
        !authored.hasExactlyKeys(props, ["items"], ["heading", "level", "surface", "itemHeadingLevel", "markdown"])
      ) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const markdown = authored.readMarkdownFlag(props["markdown"]);
      const items = readTimelineItems(props["items"], markdown === true, context);
      const surface = authored.readSurface(props["surface"]);
      const { heading, level } = authored.readHeading(props);
      const itemHeadingLevel = readItemHeadingLevel(props);
      return {
        ok: true,
        props: Object.freeze({
          items: Object.freeze(items),
          ...(heading === undefined ? {} : { heading }),
          ...(level === undefined ? {} : { level }),
          ...(surface === undefined ? {} : { surface }),
          ...(itemHeadingLevel === undefined ? {} : { itemHeadingLevel }),
          ...(markdown === undefined ? {} : { markdown }),
        }),
      };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoContentTimelineProps>);
