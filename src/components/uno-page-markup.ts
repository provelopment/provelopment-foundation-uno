/**
 * Foundation Uno — the server-render helpers shared by the Page renderer and its capability bindings.
 *
 * WHAT THIS IS. The three presentation primitives more than one server component needs: the intrinsic heading element for
 * an authored level, the parsed family-Markdown blocks of an authored field, and the resolved media of one section. They
 * live here — not in the renderer — so a capability binding can draw a grid or a stack without importing the renderer
 * that dispatches to it, which would be a cycle.
 *
 * WHAT THIS IS NOT. No routing, no publication, no document validation and no client code. Every value is already
 * accepted document output or an already-resolved server projection.
 */
import {
  hasUnoFamilyMarkdownSyntax,
  readUnoFamilyMarkdown,
  type UnoFamilyBlock,
} from "../core/page-document";
import type { UnoContactField } from "../core/modules/builtin/interaction-contact";
import type { UnoPageMedia, UnoSectionMedia } from "../core/assets/uno-owned-media";

/** The exact intrinsic heading element for each authored level; `h1` is deliberately absent. */
export const HEADING_TAGS = Object.freeze({
  2: "h2",
  3: "h3",
  4: "h4",
  5: "h5",
  6: "h6",
} as const);

/**
 * The server-resolved contact facts of the served Page.
 *
 * Structural, so a component depends on a shape rather than on the config module that produced it. Every value is a
 * server fact: the public destination Connector authorised, the form reference the Page declares, whether the Site
 * authors a contact fact, and which transport an operator selected.
 */
export interface UnoSectionContact {
  readonly siteId: string;
  /**
   * Declaration id -> destination, already resolved by the generic application-link boundary. A component holds no
   * application key and no knowledge of which capability answered; an unresolved id is simply absent.
   */
  readonly applicationLinks: ReadonlyMap<string, string>;
  readonly formRef: string | null;
  /** The field selection the Page declares, in the approved order; the live form renders exactly this list. */
  readonly formFields: readonly UnoContactField[];
  /** True only when an operator explicitly enabled a form for this Site. A contact fact never enables one. */
  readonly formEnabled: boolean;
  /** True only when that declaration names this Page as the form's placement. */
  readonly placement: "authorized" | "unauthorized" | "undeclared";
  /**
   * The one question the renderer asks: would the shared contact policy accept a submission from this Page right now?
   *
   * It is answered by the same eligibility chain the enquiry use case evaluates, so a form is never presented as
   * operational on a Page that could not accept the submission it offers.
   */
  readonly formAuthorized: boolean;
  readonly transport: "offline" | "provider" | "none";
  readonly routePath: string;
  readonly localeTag: string;
}

/** The resolved media of one section, or an empty record when the Page published none for it. */
export function mediaOf(media: UnoPageMedia | undefined, id: string): UnoSectionMedia {
  return media?.get(id) ?? {};
}

/**
 * One authored Markdown field, parsed only when the document carries the accepted Markdown form.
 *
 * A field the reader already refused can never reach here; `null` means "render the plain text instead".
 */
export function parseFamilyMarkdown(text: string | undefined): readonly UnoFamilyBlock[] | null {
  if (text === undefined) return null;
  const parsed = readUnoFamilyMarkdown(text);
  return parsed.ok ? parsed.blocks : null;
}

/**
 * One authored prose body, parsed whether the document declared Markdown or merely authored it (`OWNER-LIVE-06`).
 *
 * WHY THIS EXISTS. `"markdown": true` is an opt-in flag, and an author or a migration path that forgets it publishes raw
 * `**Berlin**` into a live paragraph. Reading the field is a decision the platform can make for itself: the same accepted
 * reader that already renders declared Markdown decides whether an undeclared field authors any, and a field it refuses —
 * or a single plain paragraph — returns `null`, so the committed plain element is kept byte for byte. `null` always means
 * "render the plain text", never "render part of it".
 */
export function parseAuthoredMarkdown(
  text: string | undefined,
  declared: boolean,
): readonly UnoFamilyBlock[] | null {
  if (text === undefined) return null;
  if (!declared && !hasUnoFamilyMarkdownSyntax(text)) return null;
  const parsed = readUnoFamilyMarkdown(text);
  return parsed.ok ? parsed.blocks : null;
}

/**
 * True when a field authors Markdown the platform will render even without the declared flag (`OWNER-LIVE-06`).
 *
 * The same shared decision `parseAuthoredMarkdown` makes, asked once, so a caller can choose the rich container without
 * parsing twice and without knowing how detection works.
 */
export function hasAuthoredMarkdown(text: string | undefined): boolean {
  return text !== undefined && hasUnoFamilyMarkdownSyntax(text);
}
