/**
 * Foundation Uno — the `layout.bento` capability implementation.
 *
 * A bento is an *asymmetric* composition: two to eight children, each named by exactly one positional tile, at least one
 * of which spans more than the standard cell. The child budget is declared here; the tiles can only be judged against the
 * children the walker has already read, so this capability is the first to use the contract's compose step — it sees
 * validated child ids and nothing else, and can never reorder, add or remove a child.
 */

import { UNO_PAGE_DOCUMENT_LIMITS } from "../document-limits";
import type {
  UnoModuleComposedChild,
  UnoModuleContract,
  UnoModulePropsReading,
  UnoModuleReadContext,
} from "../module-contract";
import { UNO_MODULE_CONTRACT_VERSION, UnoModuleRefusalSignal } from "../module-contract";
import { UNO_SECTION_ID_PATTERN, type UnoGridItemSemantics } from "../props-primitives";

/**
 * The four closed bento tile spans. A span is a *named* sizing intent — `standard` 1×1, `wide` two columns,
 * `tall` two rows, `feature` two columns and two rows — never an authored pixel width, grid line or CSS string.
 */
export type UnoBentoTileSpan = "standard" | "wide" | "tall" | "feature";

/** One bento tile: the exact child it sizes and the one closed span applied to that child. */
export interface UnoBentoTile {
  readonly sectionId: string;
  readonly span: UnoBentoTileSpan;
}

/** `layout.bento` props: the closed column count, an optional item semantic and one tile per child. */
export interface UnoLayoutBentoProps {
  readonly columns: 2 | 3 | 4;
  readonly itemSemantics?: UnoGridItemSemantics;
  readonly tiles: readonly UnoBentoTile[];
}

/** One positional tile list: each tile's own shape, a well-formed id, and at least one asymmetric span. */
function readTiles(value: unknown): UnoBentoTile[] {
  if (!Array.isArray(value)) throw new UnoModuleRefusalSignal("document:invalid-props");
  if (value.length < 1 || value.length > UNO_PAGE_DOCUMENT_LIMITS.layoutChildren) {
    throw new UnoModuleRefusalSignal("document:invalid-props");
  }
  const tiles: UnoBentoTile[] = [];
  const claimed = new Set<string>();
  let hasAsymmetricSpan = false;
  for (let index = 0; index < value.length; index += 1) {
    if (!(index in value)) throw new UnoModuleRefusalSignal("document:invalid-props");
    const raw = value[index];
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    const tile = raw as Readonly<Record<string, unknown>>;
    const keys = Object.keys(tile);
    if (keys.length !== 2 || !keys.includes("sectionId") || !keys.includes("span")) {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    const sectionId = tile["sectionId"];
    if (typeof sectionId !== "string" || !UNO_SECTION_ID_PATTERN.test(sectionId)) {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    if (claimed.has(sectionId)) throw new UnoModuleRefusalSignal("document:invalid-props");
    claimed.add(sectionId);
    const span = tile["span"];
    if (span !== "standard" && span !== "wide" && span !== "tall" && span !== "feature") {
      throw new UnoModuleRefusalSignal("document:invalid-props");
    }
    if (span !== "standard") hasAsymmetricSpan = true;
    tiles.push({ sectionId, span });
  }
  // A "bento" whose every tile is the standard cell is really an even grid, so it is refused rather than mislabelled.
  if (!hasAsymmetricSpan) throw new UnoModuleRefusalSignal("document:invalid-props");
  return tiles;
}

/**
 * The capability's contract.
 *
 * The tile *shape* is read here; the tile *membership* is proved by `compose`, because only the walker knows which
 * children were actually read. A tile may size its own sibling and nothing else.
 */
export const LAYOUT_BENTO_CAPABILITY = Object.freeze({
  id: "layout.bento" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "required" as const, min: 2, max: UNO_PAGE_DOCUMENT_LIMITS.layoutChildren }),
  readProps: (input: unknown, context: UnoModuleReadContext): UnoModulePropsReading<UnoLayoutBentoProps> => {
    try {
      const { authored } = context;
      if (typeof input !== "object" || input === null || Array.isArray(input)) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const props = authored.readPlainData(input);
      if (props === null) throw new UnoModuleRefusalSignal("document:invalid-props");
      if (!authored.hasExactlyKeys(props, ["columns", "tiles"], ["itemSemantics"])) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const columns = props["columns"];
      if (columns !== 2 && columns !== 3 && columns !== 4) {
        throw new UnoModuleRefusalSignal("document:invalid-props");
      }
      const itemSemantics = authored.readGridItemSemantics(props["itemSemantics"]);
      // `list` is grid-only: a bento is a set of sized cells, never a native list.
      if (itemSemantics === "list") throw new UnoModuleRefusalSignal("document:invalid-props");
      // The authored tile list is carried here and judged by `compose`, which is the only point that knows the children.
      // The carrier is a frozen array of the authored entries, never a rendering input: `compose` always runs for this
      // capability, so no unjudged tile can reach a node.
      const rawTiles = props["tiles"];
      if (!Array.isArray(rawTiles)) throw new UnoModuleRefusalSignal("document:invalid-props");
      return {
        ok: true,
        props: {
          columns,
          ...(itemSemantics === undefined ? {} : { itemSemantics }),
          tiles: rawTiles as unknown as readonly UnoBentoTile[],
        },
      };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
  compose: (
    props: UnoLayoutBentoProps,
    children: readonly UnoModuleComposedChild[],
  ): UnoModulePropsReading<UnoLayoutBentoProps> => {
    try {
      const tiles = readTiles(props.tiles);
      // Exactly one tile per child, in child order, naming that same child: a bento cannot introduce, omit or repeat one.
      if (tiles.length !== children.length) return { ok: false, reason: "document:invalid-props" };
      for (let index = 0; index < children.length; index += 1) {
        if (tiles[index]?.sectionId !== children[index]?.id) {
          return { ok: false, reason: "document:invalid-props" };
        }
      }
      return { ok: true, props: Object.freeze({ ...props, tiles: Object.freeze(tiles) }) };
    } catch (error) {
      if (error instanceof UnoModuleRefusalSignal) return { ok: false, reason: error.reason };
      throw error;
    }
  },
} satisfies UnoModuleContract<UnoLayoutBentoProps>);
