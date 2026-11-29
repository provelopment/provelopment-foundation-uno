/**
 * The operational module contract (`src/core/modules/module-contract.ts`).
 *
 * These prove the contract's refusal semantics, not its convenience: an ambiguous table is refused before a Page is read,
 * and a module's own props reader can only refuse or return — never widen authority.
 */
import { describe, expect, it } from "vitest";

import { UNO_PAGE_DOCUMENT_LIMITS } from "../../src/core/modules/document-limits";

import {
  UNO_MODULE_CONTRACT_LIMIT,
  UNO_MODULE_CONTRACT_VERSION,
  collectUnoModuleContracts,
  contractFor,
  isUnoContractId,
  resolveUnoModuleChildren,
  type UnoModuleContract,
  type UnoModuleReadContext,
} from "../../src/core/modules/module-contract";

/** The narrowest context: no recordable reference, no authored reader, and the document's caps as numbers only. */
const context: UnoModuleReadContext = {
  textLimit: 64,
  requireSectionTarget: () => undefined,
  requireApplicationLink: () => undefined,
  requireAsset: () => undefined,
  authored: {
    hasExactlyKeys: () => false,
    readPlainData: () => null,
    readArrayItem: () => {
      throw new Error("no authored readers in this exercise");
    },
    readText: () => {
      throw new Error("no authored readers in this exercise");
    },
    readMarkdownCapableText: () => {
      throw new Error("no authored readers in this exercise");
    },
    optionalMarkdownCapableText: () => {
      throw new Error("no authored readers in this exercise");
    },
    readMarkdownFlag: () => {
      throw new Error("no authored readers in this exercise");
    },
    readFamilyMarkdown: () => {
      throw new Error("no authored readers in this exercise");
    },
    readMediaItems: () => {
      throw new Error("no authored readers in this exercise");
    },
    readOwnedAsset: () => {
      throw new Error("no authored readers in this exercise");
    },
    readOutboundAction: () => {
      throw new Error("no authored readers in this exercise");
    },
    claimHeadingLevel: () => {
      throw new Error("no authored readers in this exercise");
    },
    readHeading: () => {
      throw new Error("no authored readers in this exercise");
    },
    readSurface: () => {
      throw new Error("no authored readers in this exercise");
    },
    readGalleryColumns: () => {
      throw new Error("no authored readers in this exercise");
    },
    readGridItemSemantics: () => {
      throw new Error("no authored readers in this exercise");
    },
    readGridRatio: () => {
      throw new Error("no authored readers in this exercise");
    },
    optionalText: () => {
      throw new Error("no authored readers in this exercise");
    },
    readAlign: () => {
      throw new Error("no authored readers in this exercise");
    },
    readHeroActions: () => {
      throw new Error("no authored readers in this exercise");
    },
    readContentActions: () => {
      throw new Error("no authored readers in this exercise");
    },
    readApplicationLinkId: () => {
      throw new Error("no authored readers in this exercise");
    },
    isSectionId: (value: unknown): value is string => typeof value === "string",
    limits: UNO_PAGE_DOCUMENT_LIMITS,
  },
};

const contract = (overrides: Partial<UnoModuleContract> = {}): UnoModuleContract =>
  Object.freeze({
    id: "content.notice",
    contract: UNO_MODULE_CONTRACT_VERSION,
    children: { kind: "none" as const },
    readProps: (input: unknown) =>
      typeof input === "object" && input !== null
        ? { ok: true as const, props: input as Record<string, unknown> }
        : { ok: false as const, reason: "document:invalid-props" as const },
    ...overrides,
  });

describe("the module contract", () => {
  it("accepts dotted capability ids and nothing else", () => {
    expect(isUnoContractId("content.notice")).toBe(true);
    expect(isUnoContractId("layout.stack")).toBe(true);
    for (const id of ["notice", "Content.Notice", "../etc/passwd", "content.", ".notice", "", "a".repeat(70)]) {
      expect(isUnoContractId(id), id).toBe(false);
    }
  });

  it("collects a consistent table", () => {
    const result = collectUnoModuleContracts([contract(), contract({ id: "content.note" })]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(contractFor(result.value, "content.notice")?.id).toBe("content.notice");
    expect(contractFor(result.value, "content.absent")).toBeNull();
  });

  it("refuses an invalid id, an incompatible version, a duplicate and a missing dependency", () => {
    expect(collectUnoModuleContracts([contract({ id: "notice" })])).toEqual({ ok: false, reason: "contract:invalid-id" });
    expect(collectUnoModuleContracts([contract({ contract: 3 as unknown as typeof UNO_MODULE_CONTRACT_VERSION })])).toEqual({
      ok: false,
      reason: "contract:incompatible-version",
    });
    expect(collectUnoModuleContracts([contract(), contract()])).toEqual({ ok: false, reason: "contract:duplicate" });
    expect(collectUnoModuleContracts([contract({ requires: ["content.absent"] })])).toEqual({
      ok: false,
      reason: "contract:missing-dependency",
    });
  });

  it("refuses a dependency cycle, an unfrozen descriptor and an unbounded table", () => {
    expect(
      collectUnoModuleContracts([
        contract({ id: "content.a", requires: ["content.b"] }),
        contract({ id: "content.b", requires: ["content.a"] }),
      ]),
    ).toEqual({ ok: false, reason: "contract:dependency-cycle" });

    const mutable = { ...contract() };
    expect(collectUnoModuleContracts([mutable])).toEqual({ ok: false, reason: "contract:not-frozen" });

    const many = Array.from({ length: UNO_MODULE_CONTRACT_LIMIT + 1 }, (_unused, index) =>
      contract({ id: `content.m${index}` }),
    );
    expect(collectUnoModuleContracts(many)).toEqual({ ok: false, reason: "contract:too-many" });
  });

  it("gives a module no authority: its reader answers with props or one closed refusal", () => {
    const notice = contract();
    expect(notice.readProps({ text: "hello" }, context)).toEqual({ ok: true, props: { text: "hello" } });
    // A refusal is one literal of the closed vocabulary, never a caller value and never an empty props object.
    expect(notice.readProps(null, context)).toEqual({ ok: false, reason: "document:invalid-props" });
    expect(notice.readProps("hello", context)).toEqual({ ok: false, reason: "document:invalid-props" });
  });

  it("resolves a static child policy and a plan, and normalises an unusable bound", () => {
    // A static policy answers the same way for every authored value.
    expect(resolveUnoModuleChildren({ kind: "required" }, { anything: true })).toEqual({ kind: "required" });
    // A plan decides from the authored props: content that owns itself declares no children.
    const plan = (raw: unknown) =>
      typeof raw === "object" && raw !== null && "card" in raw
        ? ({ kind: "none" } as const)
        : ({ kind: "required" } as const);
    expect(resolveUnoModuleChildren(plan, { card: 1 })).toEqual({ kind: "none" });
    expect(resolveUnoModuleChildren(plan, {})).toEqual({ kind: "required" });
    // A capability cannot widen a subtree with a bound the walker cannot read.
    expect(resolveUnoModuleChildren({ kind: "required", min: 4, max: 2 }, {})).toEqual({ kind: "required" });
    expect(resolveUnoModuleChildren({ kind: "optional", min: 0, max: 3 }, {})).toEqual({
      kind: "optional",
      min: 0,
      max: 3,
    });
  });
});
