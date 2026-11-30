/**
 * `R2`: the two policies that decide whether transmitting delivery is possible at all.
 *
 * WHAT THIS PROVES. Contract compatibility between a Page's declared field selection and the selected adapter, and the abuse
 * protection eligibility a transmitting adapter requires. Both are pure: no environment, no socket, no clock, no credential.
 */
import { describe, expect, it } from "vitest";

import {
  readUnoContactContractCompatibility,
  UNO_MAIL_ADAPTER_FIELDS,
  UNO_MAIL_CONTRACT_FIELDS,
} from "../../src/core/contact/uno-mail-contract";
import {
  readUnoContactProtectionEligibility,
  type UnoContactProtectionDeclaration,
} from "../../src/core/contact/uno-contact-protection";
import type { UnoContactField } from "../../src/core/modules/builtin/interaction-contact";

describe("an adapter's contract and a Page's declared selection", () => {
  it("carries the complete approved contract for every adapter, in the approved order", () => {
    expect([...UNO_MAIL_CONTRACT_FIELDS]).toEqual(["name", "email", "subject", "message"]);
    for (const adapter of ["offline", "resend", "webhook"] as const) {
      expect([...UNO_MAIL_ADAPTER_FIELDS[adapter]]).toEqual(["name", "email", "subject", "message"]);
      expect(readUnoContactContractCompatibility({ adapter, fields: UNO_MAIL_CONTRACT_FIELDS })).toBe("compatible");
    }
  });

  it("accepts every non-empty subsequence of the approved fields", () => {
    const subsets: readonly (readonly UnoContactField[])[] = [
      ["name"],
      ["email"],
      ["subject"],
      ["message"],
      ["name", "email"],
      ["subject", "message"],
      ["name", "message"],
    ];
    for (const adapter of ["offline", "resend", "webhook"] as const) {
      for (const fields of subsets) {
        expect(readUnoContactContractCompatibility({ adapter, fields }), `${adapter}:${fields.join("+")}`).toBe("compatible");
      }
    }
  });

  it("refuses an empty selection and an absent adapter rather than treating either as permissive", () => {
    expect(readUnoContactContractCompatibility({ adapter: "resend", fields: [] })).toBe("incompatible");
    expect(readUnoContactContractCompatibility({ adapter: null, fields: ["message"] })).toBe("incompatible");
  });
});

describe("the protection a transmitting adapter requires", () => {
  it("refuses to transmit while the only protection is per-process", () => {
    expect(readUnoContactProtectionEligibility({ transmits: true, protection: { status: "none", declaration: null } })).toEqual({
      ok: false,
      reason: "mail:abuse-protection-unavailable",
    });
    expect(readUnoContactProtectionEligibility({ transmits: true, protection: { status: "none", declaration: "none" } }).ok).toBe(false);
    expect(readUnoContactProtectionEligibility({ transmits: true, protection: { status: "invalid", declaration: null } }).ok).toBe(false);
  });

  it("accepts a declared single instance or a declared platform limit", () => {
    for (const declaration of ["single-instance", "platform"] as const satisfies readonly UnoContactProtectionDeclaration[]) {
      expect(
        readUnoContactProtectionEligibility({ transmits: true, protection: { status: "declared", declaration } }),
        declaration,
      ).toEqual({ ok: true });
    }
  });

  it("lets the demonstration run with nothing declared, because it transmits nothing", () => {
    expect(readUnoContactProtectionEligibility({ transmits: false, protection: { status: "none", declaration: null } })).toEqual({
      ok: true,
    });
    expect(readUnoContactProtectionEligibility({ transmits: false, protection: { status: "invalid", declaration: null } })).toEqual({
      ok: true,
    });
  });
});
