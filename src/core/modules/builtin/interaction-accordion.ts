/**
 * Foundation Uno — the `interaction.accordion` capability implementation.
 *
 * Each disclosure names exactly one child, in child order, and `compose` proves that membership because only the walker
 * knows which children were read. The disclosure behaviour itself is the platform's — native `<details>`/`<summary>` —
 * so this module decides only what an accordion may *say*: the entry labels, the optional level-3 summary heading, and
 * the closed section surface carried by the group wrapper.
 */

import { UNO_PAGE_DOCUMENT_LIMITS } from "../document-limits";
import type {
  UnoModuleComposedChild,
  UnoModuleContract,
  UnoModulePropsReading,
  UnoModuleReadContext,
} from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";
import { UNO_SECTION_ID_PATTERN, type UnoSectionSurface } from "../props-primitives";

/** One accordion entry: the disclosure child it names and the summary label. */
export interface UnoAccordionEntry {
  readonly sectionId: string;
  readonly label: string;
}

/** `interaction.accordion` props: 1–8 positional entries, an optional level-3 summary heading, one closed surface. */
export interface UnoInteractionAccordionProps {
  readonly items: readonly UnoAccordionEntry[];
  readonly summaryHeadingLevel?: 3;
  readonly surface?: UnoSectionSurface;
}

/** One positional entry list read for shape only; membership and order are `compose`'s proof. */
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

/**
 * One optional presentation switch that can only ever mean "render this summary as a `<h3>`".
 *
 * Absence is decided by the own key, not by the read value, so an authored `undefined`, `null`, `0`–`2`, `4`, `"3"`,
 * `false` or `NaN` is the same closed props refusal as any other malformed props record. Only the numeric literal `3` is
 * accepted, and a record without the key keeps its exact previous shape and serialization.
 */
function optionalLevelThree(props: Readonly<Record<string, unknown>>): 3 | undefined {
  if (!Object.prototype.hasOwnProperty.call(props, "summaryHeadingLevel")) return undefined;
  if (props["summaryHeadingLevel"] !== 3) throw new UnoModuleRefusalSignal("document:invalid-props");
  return 3;
}


/** The capability's contract: 1–8 entries, one per disclosure child, plus two optional closed presentation intents. */
export const INTERACTION_ACCORDION_CAPABILITY = Object.freeze({
  id: "interaction.accordion" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({
    kind: "required" as const,
    min: 1,
    max: UNO_PAGE_DOCUMENT_LIMITS.accordionChildren,
  }),
  readProps: (
    input: unknown,
    context: UnoModuleReadContext,
  ): UnoModulePropsReading<UnoInteractionAccordionProps> => {
    try {
      const { authored } = context;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      if (!authored.hasExactlyKeys(props, ["items"], ["summaryHeadingLevel", "surface"])) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const entries = readEntries(props["items"]);
      const items: UnoAccordionEntry[] = [];
      const claimed = new Set<string>();
      for (const entry of entries) {
        if (claimed.has(entry.sectionId)) throw new UnoModuleRefusalSignal("document:invalid-props");
        claimed.add(entry.sectionId);
        items.push({
          sectionId: entry.sectionId,
          label: authored.readText(entry.label, UNO_PAGE_DOCUMENT_LIMITS.labelCodePoints, false),
        });
      }
      const summaryHeadingLevel = optionalLevelThree(props);
      // `UNO-WO-118 / R01`: the donor's closed section surface, carried by the disclosure group itself.
      const surface = authored.readSurface(props["surface"]);
      return {
        ok: true,
        props: Object.freeze({
          items: Object.freeze(items),
          ...(summaryHeadingLevel === undefined ? {} : { summaryHeadingLevel }),
          ...(surface === undefined ? {} : { surface }),
        }),
      };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
  compose: (
    props: UnoInteractionAccordionProps,
    children: readonly UnoModuleComposedChild[],
  ): UnoModulePropsReading<UnoInteractionAccordionProps> => {
    try {
      const items = props.items;
      // Exactly one entry per disclosure, in disclosure order, naming that same disclosure.
      if (items.length !== children.length) return { ok: false, reason: "document:invalid-props" };
      for (let index = 0; index < children.length; index += 1) {
        if (items[index]?.sectionId !== children[index]?.id) return { ok: false, reason: "document:invalid-props" };
      }
      return { ok: true, props };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoInteractionAccordionProps>);
