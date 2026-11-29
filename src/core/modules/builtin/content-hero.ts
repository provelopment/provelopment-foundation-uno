/**
 * Foundation Uno — the `content.hero` capability implementation.
 *
 * One opening band: an optional eyebrow, at least one authored body field, closed alignment and surface, and up to three
 * same-document or classified outbound actions. A hero is content, never a publication declaration, and it carries no
 * heading level at all — so it can neither invent an outline nor widen one.
 *
 * `markdown` is the adapter's own switch: when it is the literal `true` both body fields must parse through the
 * document's one family-Markdown reader, so an accepted hero can never fall back to printing raw syntax.
 */

import type {
  UnoModuleContract,
  UnoModuleHeroAction,
  UnoModulePropsReading,
  UnoModuleReadContext,
} from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";
import type { UnoSectionAlign, UnoSectionSurface } from "../props-primitives";

/** `content.hero` props: an optional eyebrow, at least one authored body field and optional actions. */
export interface UnoContentHeroProps {
  readonly eyebrow?: string;
  readonly lede?: string;
  readonly support?: string;
  readonly align?: UnoSectionAlign;
  readonly surface?: UnoSectionSurface;
  readonly actions?: readonly UnoModuleHeroAction[];
  readonly markdown?: true;
}

/** The capability's contract: a closed key set, at least one body field, and no children. */
export const CONTENT_HERO_CAPABILITY = Object.freeze({
  id: "content.hero" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "none" as const }),
  readProps: (input: unknown, context: UnoModuleReadContext): UnoModulePropsReading<UnoContentHeroProps> => {
    try {
      const { authored } = context;
      const limits = authored.limits;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      if (
        !authored.hasExactlyKeys(
          props,
          [],
          ["eyebrow", "lede", "support", "align", "surface", "actions", "markdown"],
        )
      ) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const eyebrow = authored.optionalText(props["eyebrow"], limits.labelCodePoints, false);
      const markdown = authored.readMarkdownFlag(props["markdown"]);
      // Both body fields are Markdown-capable, so their plain form is held to the same well-formedness decision and a
      // declared-Markdown field must also parse here.
      const body = (value: unknown): string | undefined =>
        value === undefined
          ? undefined
          : markdown === true
            ? authored.readFamilyMarkdown(value, limits.textCodePoints)
            : authored.optionalMarkdownCapableText(value, limits.textCodePoints, true);
      const lede = body(props["lede"]);
      const support = body(props["support"]);
      // A hero with no authored body would be an empty decorative band, so at least one body field is required.
      if (lede === undefined && support === undefined) throw new UnoModuleRefusalSignal("document:invalid-props");
      const align = authored.readAlign(props["align"]);
      const surface = authored.readSurface(props["surface"]);
      const actions =
        props["actions"] === undefined
          ? undefined
          : authored.readHeroActions(props["actions"], limits.heroActions);
      return {
        ok: true,
        props: Object.freeze({
          ...(eyebrow === undefined ? {} : { eyebrow }),
          ...(lede === undefined ? {} : { lede }),
          ...(support === undefined ? {} : { support }),
          ...(align === undefined ? {} : { align }),
          ...(surface === undefined ? {} : { surface }),
          ...(actions === undefined ? {} : { actions: Object.freeze([...actions]) }),
          ...(markdown === undefined ? {} : { markdown }),
        }),
      };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoContentHeroProps>);
