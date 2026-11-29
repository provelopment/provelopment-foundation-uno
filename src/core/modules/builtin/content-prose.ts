/**
 * Foundation Uno — the `content.prose` capability implementation.
 *
 * The original inert plain text, or exactly one of four closed presentation variants: `callout`, `list`, `table` and
 * `divider`. The legacy form is the **absence** of an own `variant` key, not a `variant: undefined` key, and every variant
 * requires exactly its own key set — so a table carrying `text`, a divider carrying content, or any extra `href`/`html`
 * prop refuses the whole Page rather than being dropped.
 *
 * WHERE THE RULES LIVE. Bounded text, Markdown, alignment, surface and application references come from the document's own
 * readers. Only what is genuinely prose's own is here: the variant union, the destination laundering refusal, and the
 * bounded table geometry.
 */

import { classifyAuthorDestination } from "../../safe-author-url";
import { isPageRoutePath } from "../../page-route-path";
import type {
  UnoModuleContract,
  UnoModulePropsReading,
  UnoModuleReadContext,
} from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";
import type { UnoSectionAlign, UnoSectionSurface } from "../props-primitives";

/** The three closed callout tones of a `content.prose` callout. */
export type UnoProseCalloutTone = "note" | "info" | "warning";

/** One bounded entry of a list variant: a label and optional detail, plus at most one closed destination form. */
export type UnoProseListItem =
  | { readonly label: string; readonly detail?: string }
  | { readonly label: string; readonly detail?: string; readonly href: string }
  | { readonly label: string; readonly detail?: string; readonly linkId: string }
  | { readonly label: string; readonly detail?: string; readonly routeTarget: string };

/** One bounded prose body: plain authored text, or — when `markdown` is `true` — accepted family Markdown. */
export interface UnoContentProseBody {
  readonly text: string;
  readonly heading?: string;
  readonly lede?: string;
  readonly align?: UnoSectionAlign;
  readonly surface?: UnoSectionSurface;
  readonly markdown?: true;
}

/** `content.prose` props: the original inert plain text, or exactly one of four closed presentation variants. */
export type UnoContentProseProps =
  | ({ readonly variant?: never } & UnoContentProseBody)
  | ({ readonly variant: "callout"; readonly tone?: UnoProseCalloutTone } & UnoContentProseBody)
  | {
      readonly variant: "list";
      readonly items: readonly UnoProseListItem[];
      readonly ordered?: boolean;
      readonly lede?: string;
      readonly surface?: UnoSectionSurface;
      readonly markdown?: true;
    }
  | {
      readonly variant: "table";
      readonly columns: readonly string[];
      readonly rows: readonly (readonly string[])[];
      readonly caption?: string;
      readonly lede?: string;
      readonly surface?: UnoSectionSurface;
      readonly markdown?: true;
    }
  | { readonly variant: "divider" };

/** The closed optional callout tone; absent stays absent so no authored field is ever manufactured. */
function readTone(value: unknown): UnoProseCalloutTone | undefined {
  if (value === undefined) return undefined;
  if (value === "note" || value === "info" || value === "warning") return value;
  throw new UnoModuleRefusalSignal("document:invalid-props");
}

/** The bounded ordered-list ceiling of the `list` variant, the donor's own. */
const PROSE_LIST_ITEMS = 12;

/** The bounded table geometry: at most six plain-text columns and twenty rows of exactly that width. */
const PROSE_TABLE_COLUMNS = 6;
const PROSE_TABLE_ROWS = 20;

/** Read the shared body fields of the legacy and `callout` shapes, preserving exact optional absence. */
function readProseBody(
  props: Readonly<Record<string, unknown>>,
  context: UnoModuleReadContext,
): UnoContentProseBody {
  const { authored } = context;
  const limits = authored.limits;
  const markdown = authored.readMarkdownFlag(props["markdown"]);
  const text =
    markdown === true
      ? authored.readFamilyMarkdown(props["text"], limits.textCodePoints)
      : authored.readMarkdownCapableText(props["text"], limits.textCodePoints, true);
  const heading = authored.optionalText(props["heading"], limits.labelCodePoints, false);
  // The plain lede keeps its single-line refusal; only a declared-Markdown lede may span lines, because it is parsed.
  const lede =
    props["lede"] === undefined
      ? undefined
      : markdown === true
        ? authored.readFamilyMarkdown(props["lede"], limits.textCodePoints)
        : authored.optionalMarkdownCapableText(props["lede"], limits.textCodePoints, false);
  const align = authored.readAlign(props["align"]);
  const surface = authored.readSurface(props["surface"]);
  return Object.freeze({
    text,
    ...(heading === undefined ? {} : { heading }),
    ...(lede === undefined ? {} : { lede }),
    ...(align === undefined ? {} : { align }),
    ...(surface === undefined ? {} : { surface }),
    ...(markdown === undefined ? {} : { markdown }),
  });
}

/**
 * The bounded `list` variant: 1–12 label/detail entries in authored order, with at most one closed destination form per
 * entry. A `href` is classified here; a `linkId` is recorded for the document's own resolution; a `routeTarget` stays a
 * purely lexical site-local intent that the serving boundary must prove separately or refuse.
 */
function readProseList(
  props: Readonly<Record<string, unknown>>,
  context: UnoModuleReadContext,
): UnoContentProseProps {
  const { authored } = context;
  const limits = authored.limits;
  if (!authored.hasExactlyKeys(props, ["variant", "items"], ["ordered", "lede", "surface", "markdown"])) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  const markdown = authored.readMarkdownFlag(props["markdown"]);
  const rawItems = props["items"];
  if (!Array.isArray(rawItems) || rawItems.length < 1 || rawItems.length > PROSE_LIST_ITEMS) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  const items: UnoProseListItem[] = [];
  for (let index = 0; index < rawItems.length; index += 1) {
    const entry = authored.readPlainData(authored.readArrayItem(rawItems, index));
    if (entry === null || !authored.hasExactlyKeys(entry, ["label"], ["detail", "href", "linkId", "routeTarget"])) {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    // Exactly one destination form, or none: two destinations on one item is a crossed shape and is refused.
    const destinations = ["href", "linkId", "routeTarget"].filter((name) =>
      Object.prototype.hasOwnProperty.call(entry, name),
    );
    if (destinations.length > 1) throw new UnoModuleRefusalSignal("document:invalid-props");
    const label = authored.readText(entry["label"], limits.labelCodePoints, false);
    const detail =
      entry["detail"] === undefined
        ? undefined
        : markdown === true
          ? authored.readFamilyMarkdown(entry["detail"], limits.statDetailCodePoints)
          : authored.optionalMarkdownCapableText(entry["detail"], limits.statDetailCodePoints, false);
    const base = detail === undefined ? { label } : { label, detail };
    if (Object.prototype.hasOwnProperty.call(entry, "href")) {
      items.push({ ...base, href: readListItemHref(entry["href"]) });
      continue;
    }
    if (Object.prototype.hasOwnProperty.call(entry, "linkId")) {
      items.push({ ...base, linkId: authored.readApplicationLinkId(entry["linkId"]) });
      continue;
    }
    if (Object.prototype.hasOwnProperty.call(entry, "routeTarget")) {
      const routeTarget = entry["routeTarget"];
      if (typeof routeTarget !== "string" || !isPageRoutePath(routeTarget)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      items.push({ ...base, routeTarget });
      continue;
    }
    items.push(base);
  }
  const ordered = props["ordered"];
  if (ordered !== undefined && typeof ordered !== "boolean") {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  const lede =
    props["lede"] === undefined
      ? undefined
      : markdown === true
        ? authored.readFamilyMarkdown(props["lede"], limits.textCodePoints)
        : authored.optionalMarkdownCapableText(props["lede"], limits.textCodePoints, false);
  const surface = authored.readSurface(props["surface"]);
  return Object.freeze({
    variant: "list",
    items: Object.freeze(items),
    ...(ordered === undefined ? {} : { ordered }),
    ...(lede === undefined ? {} : { lede }),
    ...(surface === undefined ? {} : { surface }),
    ...(markdown === undefined ? {} : { markdown }),
  });
}

/**
 * One authored list-item `href`, admitted only through the unchanged safe-destination classifier.
 *
 * The reserved `#link:` marker namespace is refused, including percent-encoded and numeric-character-reference
 * obfuscation, so a declared application link can never be laundered into a clickable fragment that merely looks local.
 */
function readListItemHref(value: unknown): string {
  if (typeof value !== "string") throw new UnoModuleRefusalSignal("document:invalid-props");
  const verdict = classifyAuthorDestination(value);
  if (!verdict.accepted) throw new UnoModuleRefusalSignal("document:unsafe-link");
  const probe = verdict.href
    .replace(/&#x([0-9a-f]{1,6});/giu, (_, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#([0-9]{1,7});/gu, (_, decimal: string) => String.fromCodePoint(Number.parseInt(decimal, 10)))
    .replace(/%([0-9a-f]{2})/giu, (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)))
    .toLowerCase();
  if (probe.includes("#link:")) throw new UnoModuleRefusalSignal("document:unsafe-link");
  return verdict.href;
}

/**
 * The bounded `table` variant: 1–6 plain-text column labels and 1–20 rows of exactly that width.
 *
 * A ragged, sparse, empty or non-array row refuses the document; nothing is sorted, padded or reinterpreted.
 */
function readProseTable(
  props: Readonly<Record<string, unknown>>,
  context: UnoModuleReadContext,
): UnoContentProseProps {
  const { authored } = context;
  const limits = authored.limits;
  if (!authored.hasExactlyKeys(props, ["variant", "columns", "rows"], ["caption", "lede", "surface", "markdown"])) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  const markdown = authored.readMarkdownFlag(props["markdown"]);
  const rawColumns = props["columns"];
  const rawRows = props["rows"];
  if (!Array.isArray(rawColumns) || rawColumns.length < 1 || rawColumns.length > PROSE_TABLE_COLUMNS) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  if (!Array.isArray(rawRows) || rawRows.length < 1 || rawRows.length > PROSE_TABLE_ROWS) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  const columns: string[] = [];
  for (let index = 0; index < rawColumns.length; index += 1) {
    columns.push(authored.readText(authored.readArrayItem(rawColumns, index), limits.labelCodePoints, false));
  }
  const rows: string[][] = [];
  for (let index = 0; index < rawRows.length; index += 1) {
    const rawRow = authored.readArrayItem(rawRows, index);
    if (!Array.isArray(rawRow) || rawRow.length !== columns.length) {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    const row: string[] = [];
    for (let column = 0; column < columns.length; column += 1) {
      row.push(authored.readText(authored.readArrayItem(rawRow, column), limits.statDetailCodePoints, false));
    }
    rows.push(row);
  }
  const caption =
    props["caption"] === undefined
      ? undefined
      : markdown === true
        ? authored.readFamilyMarkdown(props["caption"], limits.statDetailCodePoints)
        : authored.optionalMarkdownCapableText(props["caption"], limits.statDetailCodePoints, false);
  const lede =
    props["lede"] === undefined
      ? undefined
      : markdown === true
        ? authored.readFamilyMarkdown(props["lede"], limits.textCodePoints)
        : authored.optionalMarkdownCapableText(props["lede"], limits.textCodePoints, false);
  const surface = authored.readSurface(props["surface"]);
  return Object.freeze({
    variant: "table",
    columns: Object.freeze(columns),
    rows: Object.freeze(rows.map((row) => Object.freeze(row))),
    ...(caption === undefined ? {} : { caption }),
    ...(lede === undefined ? {} : { lede }),
    ...(surface === undefined ? {} : { surface }),
    ...(markdown === undefined ? {} : { markdown }),
  });
}

/** Read one authored prose: the legacy text form, or exactly one of the four closed presentation variants. */
export function readProseProps(input: unknown, context: UnoModuleReadContext): UnoContentProseProps {
  const { authored } = context;
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  const props = authored.readPlainData(input);
  if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");

  if (!Object.prototype.hasOwnProperty.call(props, "variant")) {
    if (!authored.hasExactlyKeys(props, ["text"], ["heading", "lede", "align", "surface", "markdown"])) {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    return readProseBody(props, context);
  }
  const variant = props["variant"];
  if (variant === "divider") {
    if (!authored.hasExactlyKeys(props, ["variant"], [])) throw new UnoModuleRefusalSignal("document:invalid-props");
    return Object.freeze({ variant: "divider" });
  }
  if (variant === "callout") {
    if (
      !authored.hasExactlyKeys(
        props,
        ["variant", "text"],
        ["tone", "heading", "lede", "align", "surface", "markdown"],
      )
    ) {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    const body = readProseBody(props, context);
    const tone = readTone(props["tone"]);
    return Object.freeze(
      tone === undefined ? { variant: "callout", ...body } : { variant: "callout", ...body, tone },
    );
  }
  if (variant === "list") return readProseList(props, context);
  if (variant === "table") return readProseTable(props, context);
  throw new UnoModuleRefusalSignal("document:invalid-props");
}

/** The capability's contract: one prose shape, no children, and the reader's own refusal vocabulary. */
export const CONTENT_PROSE_CAPABILITY = Object.freeze({
  id: "content.prose" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "none" as const }),
  readProps: (input: unknown, context: UnoModuleReadContext): UnoModulePropsReading<UnoContentProseProps> => {
    try {
      return { ok: true, props: readProseProps(input, context) };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoContentProseProps>);
