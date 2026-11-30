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
  const single = { status: "declared", declaration: "single-instance", kind: "independent" } as const;
  const attested = { status: "declared", declaration: "platform", kind: "attested" } as const;
  const none = { status: "none", declaration: null, kind: null } as const;
  const invalid = { status: "invalid", declaration: null, kind: null } as const;
  const oneProcess = { multiInstance: false, markers: [] } as const;
  const manyProcesses = { multiInstance: true, markers: ["VERCEL"] } as const;

  it("refuses to transmit while the only protection is per-process", () => {
    expect(readUnoContactProtectionEligibility({ transmits: true, protection: none, platform: oneProcess })).toEqual({
      ok: false,
      reason: "mail:abuse-protection-unavailable",
    });
    expect(readUnoContactProtectionEligibility({ transmits: true, protection: invalid, platform: oneProcess }).ok).toBe(false);
  });

  it("accepts an independent single-instance declaration where the platform does not contradict it", () => {
    expect(readUnoContactProtectionEligibility({ transmits: true, protection: single, platform: oneProcess })).toEqual({ ok: true });
  });

  it("refuses a single-instance declaration on a platform that runs many instances", () => {
    // `F1`: the declaration is contradicted by evidence this build read, so it is not honoured as if it were true.
    expect(readUnoContactProtectionEligibility({ transmits: true, protection: single, platform: manyProcesses })).toEqual({
      ok: false,
      reason: "mail:protection-contradicted",
    });
  });

  it("accepts an operator attestation on a multi-instance platform, because that is what it attests to", () => {
    expect(readUnoContactProtectionEligibility({ transmits: true, protection: attested, platform: manyProcesses })).toEqual({
      ok: true,
    });
  });

  it("lets the demonstration run with nothing declared, because it transmits nothing", () => {
    for (const protection of [none, invalid, single, attested]) {
      expect(readUnoContactProtectionEligibility({ transmits: false, protection, platform: manyProcesses })).toEqual({ ok: true });
    }
  });
});
