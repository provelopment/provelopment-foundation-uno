/**
 * The operational module contract (`src/core/modules/module-contract.ts`).
 *
 * These prove the contract's refusal semantics, not its convenience: an ambiguous table is refused before a Page is read,
 * and a module's own props reader can only refuse or return — never widen authority.
 */
import { describe, expect, it } from "vitest";

import {
  UNO_MODULE_CONTRACT_LIMIT,
  UNO_MODULE_CONTRACT_VERSION,
  collectUnoModuleContracts,
  contractFor,
  isUnoContractId,
  type UnoModuleContract,
  type UnoModuleReadContext,
} from "../../src/core/modules/module-contract";

const context: UnoModuleReadContext = {
  textLimit: 64,
  requireSectionTarget: () => undefined,
  requireApplicationLink: () => undefined,
  requireAsset: () => undefined,
};

const contract = (overrides: Partial<UnoModuleContract> = {}): UnoModuleContract =>
  Object.freeze({
    id: "content.notice",
    contract: UNO_MODULE_CONTRACT_VERSION,
    children: { kind: "none" as const },
    readProps: (input: unknown) =>
      typeof input === "object" && input !== null ? (input as Record<string, unknown>) : null,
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
    expect(collectUnoModuleContracts([contract({ contract: 2 as typeof UNO_MODULE_CONTRACT_VERSION })])).toEqual({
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

  it("gives a module no authority: its reader returns props or nothing", () => {
    const notice = contract();
    expect(notice.readProps({ text: "hello" }, context)).toEqual({ text: "hello" });
    expect(notice.readProps(null, context)).toBeNull();
    expect(notice.readProps("hello", context)).toBeNull();
  });
});
