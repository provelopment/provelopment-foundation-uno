/**
 * Foundation Uno — the `interaction.tabs` capability implementation.
 *
 * A tab list is the first capability whose props are *positional against its children*: every entry names exactly one
 * panel, in panel order, and `compose` is the only place that can prove it, because only the walker knows which children
 * were actually read.
 *
 * The panel set is the child set: a tab cannot introduce a panel, omit one, repeat one or point at a section that is not
 * its own child. Labels are bounded authored text and are never derived from the child's content, so a tab label can
 * never silently borrow a heading.
 *
 * The interaction itself is a single client island reached only through the binding; this module decides what a tab list
 * *may say*, never how it behaves.
 */

import { UNO_PAGE_DOCUMENT_LIMITS } from "../document-limits";
import type {
  UnoModuleComposedChild,
  UnoModuleContract,
  UnoModulePropsReading,
  UnoModuleReadContext,
} from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";
import { UNO_SECTION_ID_PATTERN } from "../props-primitives";

/** One tab entry: the panel child it names and the label that names it. */
export interface UnoTabEntry {
  readonly sectionId: string;
  readonly label: string;
}

/** `interaction.tabs` props: 2–6 positional entries matching the children exactly. */
export interface UnoInteractionTabsProps {
  readonly label: string;
  readonly tabs: readonly UnoTabEntry[];
}

/**
 * One positional entry list, read for shape only: each entry is its own plain record with exactly an id and a label, the
 * id is well formed and claimed once, and the label is bounded authored text.
 *
 * Membership and order are not a shape question — `compose` proves them against the children the walker read.
 */
function readEntries(value: unknown): readonly { readonly sectionId: string; readonly label: unknown }[] {
  if (!Array.isArray(value)) throw new UnoModuleRefusalSignal("document:invalid-props");
  // The *count* is the children's, never the props': an entry list of the wrong length is refused by `compose` (the
  // names do not match) or by the walker's child budget (the child set is out of range), which are the two rules that
  // already own it. Reading a length bound here would refuse the same documents with a different reason.
  const entries: { readonly sectionId: string; readonly label: unknown }[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const entry = value[index];
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    const record = entry as Readonly<Record<string, unknown>>;
    const keys = Object.keys(record);
    if (keys.length !== 2 || !keys.includes("sectionId") || !keys.includes("label")) {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    const sectionId = record["sectionId"];
    if (typeof sectionId !== "string" || !UNO_SECTION_ID_PATTERN.test(sectionId)) {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    entries.push({ sectionId, label: record["label"] });
  }
  return entries;
}

/** The capability's contract: a group label and 2–6 entries, one per panel child, in panel order. */
export const INTERACTION_TABS_CAPABILITY = Object.freeze({
  id: "interaction.tabs" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({
    kind: "required" as const,
    min: 2,
    max: UNO_PAGE_DOCUMENT_LIMITS.tabChildren,
  }),
  readProps: (input: unknown, context: UnoModuleReadContext): UnoModulePropsReading<UnoInteractionTabsProps> => {
    try {
      const { authored } = context;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      if (!authored.hasExactlyKeys(props, ["label", "tabs"], [])) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const label = authored.readText(props["label"], UNO_PAGE_DOCUMENT_LIMITS.labelCodePoints, false);
      const entries = readEntries(props["tabs"]);
      const tabs: UnoTabEntry[] = [];
      const claimed = new Set<string>();
      for (const entry of entries) {
        if (claimed.has(entry.sectionId)) throw new UnoModuleRefusalSignal("document:invalid-props");
        claimed.add(entry.sectionId);
        tabs.push({
          sectionId: entry.sectionId,
          label: authored.readText(entry.label, UNO_PAGE_DOCUMENT_LIMITS.labelCodePoints, false),
        });
      }
      // The panel count is a property of the *children*, so it is refused by the policy and by `compose`, never guessed
      // here: an entry list that is short, long or misordered is a composition failure, not a props failure.
      return { ok: true, props: Object.freeze({ label, tabs: Object.freeze(tabs) }) };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
  compose: (
    props: UnoInteractionTabsProps,
    children: readonly UnoModuleComposedChild[],
  ): UnoModulePropsReading<UnoInteractionTabsProps> => {
    try {
      const tabs = props.tabs;
      // Exactly one tab per panel, in panel order, naming that same panel.
      if (tabs.length !== children.length) return { ok: false, reason: "document:invalid-props" };
      for (let index = 0; index < children.length; index += 1) {
        if (tabs[index]?.sectionId !== children[index]?.id) return { ok: false, reason: "document:invalid-props" };
      }
      return { ok: true, props };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoInteractionTabsProps>);
