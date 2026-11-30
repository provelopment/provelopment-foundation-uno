/**
 * `C1`: the contact enquiry use case.
 *
 * These tests drive the use case through its ports only — no Next.js, no request, no environment, no transport adapter. What
 * they prove is the decision: which claims are authority, which are refused, what identity a message carries, whether the
 * private policy is honoured, and that a refused enquiry never reaches the delivery port at all.
 */
import { describe, expect, it } from "vitest";

import { submitUnoContactEnquiry, type UnoEnquiryResult } from "../../src/application/submit-uno-contact-enquiry";
import type {
  UnoEnquiryDeliveryPort,
  UnoEnquiryEnablement,
  UnoEnquiryPorts,
  UnoEnquiryServedPage,
} from "../../src/core/ports/uno-enquiry-ports";
import type { UnoMailMessage, UnoMailOutcome } from "../../src/core/ports/uno-mail-transport";

const HOST = "example.test";
const ROUTE = "/en-001/contact";

/** The Page the publication authority proves for the happy path. */
const PAGE: UnoEnquiryServedPage = Object.freeze({
  entityId: "e_7a3knkx60eacyhca7a0cr1k6e1",
  facetId: "foundation",
  siteId: "main",
  pageId: "contact",
  localeTag: "en-001",
  routePath: ROUTE,
  canonicalUrl: `https://${HOST}${ROUTE}`,
  public: true,
  formRef: "contact-form",
});

/** A usable private delivery policy: one recipient, one authorized sender, visitor Reply-To. */
const POLICY = Object.freeze({
  ok: true as const,
  policy: Object.freeze({
    recipients: Object.freeze(["inbox@example.test"]),
    sender: "website@example.test",
    replyTo: "visitor" as const,
  }),
});

/** The operator's declaration that enables this Site and places the form on this Page. */
const OPERATOR = Object.freeze({ declared: true, site: "foundation/main", page: "contact" });

/** The valid submission a form would send. */
const FIELDS = Object.freeze({
  name: "Ada Lovelace",
  email: "ada@example.test",
  message: "A question about the starter.",
  page: ROUTE,
  formRef: "contact-form",
  siteId: "main",
});

/** Everything one port set needs, with each part replaceable per case. */
interface Harness {
  readonly result: UnoEnquiryResult;
  readonly sent: readonly UnoMailMessage[];
  readonly transports: readonly ("offline" | "provider")[];
  readonly asked: readonly { readonly host: string; readonly pathname: string }[];
}

/** Run the use case with fakes, recording every call it makes outwards. */
async function run(options: {
  readonly payload?: unknown;
  readonly page?: UnoEnquiryServedPage | null;
  readonly form?: UnoEnquiryEnablement["form"];
  readonly transport?: UnoEnquiryEnablement["transport"];
  readonly policy?: UnoEnquiryEnablement["policy"];
  readonly outcome?: UnoMailOutcome;
  readonly throws?: boolean;
} = {}): Promise<Harness> {
  const sent: UnoMailMessage[] = [];
  const transports: ("offline" | "provider")[] = [];
  const asked: { host: string; pathname: string }[] = [];

  const enablement: UnoEnquiryEnablement = Object.freeze({
    policy: options.policy ?? POLICY,
    form: options.form ?? OPERATOR,
    transport: options.transport ?? Object.freeze({ kind: "selected" as const, transport: "provider" as const }),
  });

  const delivery: UnoEnquiryDeliveryPort = {
    async send(input) {
      sent.push(input.message);
      transports.push(input.transport);
      if (options.throws === true) throw new Error("transport exploded");
      return options.outcome ?? { kind: "accepted", providerRef: "ref-1" };
    },
  };

  const ports: UnoEnquiryPorts = {
    publication: {
      async resolve(input) {
        asked.push({ host: input.host, pathname: input.pathname });
        const page = options.page === undefined ? PAGE : options.page;
        return page === null ? { status: "refused" } : { status: "served", page };
      },
    },
    enablement: { read: () => enablement },
    delivery,
  };

  const result = await submitUnoContactEnquiry(
    { host: HOST, payload: options.payload === undefined ? { ...FIELDS } : options.payload },
    ports,
  );
  return { result, sent, transports, asked };
}

describe("the authorised enquiry transaction", () => {
  it("accepts one submission, binds the server's identity and sends exactly once", async () => {
    const harness = await run();
    expect(harness.result).toEqual({ kind: "accepted" });
    expect(harness.sent).toHaveLength(1);
    expect(harness.transports).toEqual(["provider"]);

    const message = harness.sent[0];
    expect(message?.to).toEqual(["inbox@example.test"]);
    expect(message?.from).toBe("website@example.test");
    // The visitor's own address is used only as Reply-To, and only because the policy said `visitor`.
    expect(message?.replyTo).toBe("ada@example.test");
    expect(message?.subject).toBe(`contact — ${ROUTE}`);
    expect(message?.text).toContain("Name: Ada Lovelace");
    expect(message?.text).toContain(`Page: ${ROUTE}`);
    expect(message?.text).toContain("Locale: en-001");
    expect(message?.idempotencyKey).toMatch(/^uno-[0-9a-f]{8}$/u);
  });

  it("reports the offline demonstration honestly, and still sends nothing itself", async () => {
    const harness = await run({ outcome: { kind: "offline-accepted" } });
    expect(harness.result).toEqual({ kind: "not-sent" });
    expect(harness.sent).toHaveLength(1);
  });

  it("honours a policy that forbids a Reply-To", async () => {
    const harness = await run({
      policy: Object.freeze({
        ok: true as const,
        policy: Object.freeze({
          recipients: Object.freeze(["inbox@example.test"]),
          sender: "website@example.test",
          replyTo: "none" as const,
        }),
      }),
    });
    expect(harness.result).toEqual({ kind: "accepted" });
    expect(harness.sent[0]).not.toHaveProperty("replyTo");
  });

  it("asks the publication authority only for the claimed host and pathname", async () => {
    const harness = await run();
    expect(harness.asked).toEqual([{ host: HOST, pathname: ROUTE }]);
  });

  it("reports every transport outcome as itself and never retries", async () => {
    const refused = await run({ outcome: { kind: "refused", reason: "mail:provider-rejected" } });
    expect(refused.result).toEqual({ kind: "refused", reason: "mail:provider-rejected" });
    expect(refused.sent).toHaveLength(1);

    const unavailable = await run({ outcome: { kind: "unavailable", reason: "mail:not-configured" } });
    expect(unavailable.result).toEqual({ kind: "unavailable", reason: "mail:not-configured" });

    const ambiguous = await run({ outcome: { kind: "ambiguous", reason: "mail:timeout" } });
    expect(ambiguous.result).toEqual({ kind: "ambiguous", reason: "mail:timeout" });

    const threw = await run({ throws: true });
    expect(threw.result).toEqual({ kind: "ambiguous", reason: "mail:transport-error" });
    expect(threw.sent).toHaveLength(1);
  });
});

describe("claims are never authority", () => {
  it("refuses a payload that is not an object", async () => {
    for (const payload of [null, "text", 42, [], true]) {
      expect((await run({ payload })).result).toEqual({ kind: "invalid", reason: "contact:not-an-object" });
    }
  });

  it("refuses a missing or malformed Page claim before the authority is asked", async () => {
    for (const page of [undefined, "", "en-001", "/en-001?x=1", "/".padEnd(200, "a")]) {
      const harness = await run({ payload: { ...FIELDS, page } });
      expect(harness.result, String(page)).toEqual({ kind: "unauthorized", reason: "contact:page-mismatch" });
      expect(harness.asked, String(page)).toHaveLength(0);
    }
  });

  it("refuses a Page the authority does not serve", async () => {
    const harness = await run({ page: null });
    expect(harness.result).toEqual({ kind: "unauthorized", reason: "contact:publication-unproven" });
    expect(harness.sent).toHaveLength(0);
  });

  it("refuses a form claim that is not the form this Page declared", async () => {
    for (const formRef of [undefined, "", "another-form", "contact-form "]) {
      const harness = await run({ payload: { ...FIELDS, formRef } });
      expect(harness.result, String(formRef)).toEqual({ kind: "unauthorized", reason: "contact:form-mismatch" });
      expect(harness.sent).toHaveLength(0);
    }
  });

  it("refuses a Page claim that is not the Page the authority proved", async () => {
    // `/en-001/about` resolves to the same Page here, which is exactly the disagreement the claim check exists for.
    const harness = await run({ payload: { ...FIELDS, page: "/en-001/about" } });
    expect(harness.result).toEqual({ kind: "unauthorized", reason: "contact:page-mismatch" });
    expect(harness.sent).toHaveLength(0);
  });

  it("refuses a Site claim that disagrees with the served Page, and ignores one that agrees", async () => {
    const foreign = await run({ payload: { ...FIELDS, siteId: "other" } });
    expect(foreign.result).toEqual({ kind: "unauthorized", reason: "contact:publication-unproven" });
    expect(foreign.sent).toHaveLength(0);

    const agreeing = await run({ payload: { ...FIELDS, siteId: "main" } });
    expect(agreeing.result).toEqual({ kind: "accepted" });
  });

  it("ignores a claim that is not even a bounded slug", async () => {
    const harness = await run({ payload: { ...FIELDS, siteId: "MAIN;DROP" } });
    // A malformed Site claim is not a claim at all, so the served Site stands and the enquiry proceeds.
    expect(harness.result).toEqual({ kind: "accepted" });
  });
});

describe("enablement, placement and transport are the operator's", () => {
  it("reports a form no operator enabled as off, and never sends", async () => {
    const harness = await run({ form: Object.freeze({ declared: false, site: null, page: null }) });
    expect(harness.result).toEqual({ kind: "off", reason: "contact:site-disabled" });
    expect(harness.sent).toHaveLength(0);
  });

  it("reports a Page that declares no form as undeclared", async () => {
    const harness = await run({ page: Object.freeze({ ...PAGE, formRef: null }), payload: FIELDS });
    expect(harness.result).toEqual({ kind: "off", reason: "contact:form-undeclared" });
    expect(harness.sent).toHaveLength(0);
  });

  it("reports a declaration for another Site as disabled, so isolation is by Site and not by name", async () => {
    const harness = await run({ form: Object.freeze({ declared: true, site: "foundation/other", page: "contact" }) });
    expect(harness.result).toEqual({ kind: "off", reason: "contact:site-disabled" });
    expect(harness.sent).toHaveLength(0);
  });

  it("refuses a form whose placement was withdrawn from this Page", async () => {
    const harness = await run({ form: Object.freeze({ declared: true, site: "foundation/main", page: "home" }) });
    expect(harness.result).toEqual({ kind: "unauthorized", reason: "contact:form-placement" });
    expect(harness.sent).toHaveLength(0);
  });

  it("tells an operator the exact reason no transport exists", async () => {
    const absent = await run({ transport: Object.freeze({ kind: "absent" as const }) });
    expect(absent.result).toEqual({ kind: "unavailable", reason: "mail:not-configured" });
    expect(absent.sent).toHaveLength(0);

    for (const reason of [
      "mail:configuration-invalid",
      "mail:unauthorized-sender",
      "mail:unauthorized-recipient",
      "mail:not-configured",
    ] as const) {
      const invalid = await run({ transport: Object.freeze({ kind: "invalid" as const, reason }) });
      expect(invalid.result, reason).toEqual({ kind: "unavailable", reason });
      expect(invalid.sent, reason).toHaveLength(0);
    }
  });

  it("refuses a private policy that is unusable, before anything is sent", async () => {
    const harness = await run({
      policy: Object.freeze({ ok: false as const, reason: "contact:policy-unauthorized-recipient" as const }),
    });
    expect(harness.result).toEqual({ kind: "unavailable", reason: "contact:policy-unauthorized-recipient" });
    expect(harness.sent).toHaveLength(0);
  });
});

describe("the field contract still owns shape", () => {
  it("refuses an unknown field, a filled honeypot and a missing field", async () => {
    expect((await run({ payload: { ...FIELDS, admin: true } })).result).toEqual({
      kind: "invalid",
      reason: "contact:unknown-field",
    });
    expect((await run({ payload: { ...FIELDS, website: "https://spam.example" } })).result).toEqual({
      kind: "invalid",
      reason: "contact:honeypot-filled",
    });
    expect((await run({ payload: { ...FIELDS, message: "" } })).result).toEqual({
      kind: "invalid",
      reason: "contact:empty",
    });
  });

  it("never reaches the delivery port when the fields are refused", async () => {
    const harness = await run({ payload: { ...FIELDS, email: "ada" } });
    expect(harness.result).toEqual({ kind: "invalid", reason: "contact:email-invalid" });
    expect(harness.sent).toHaveLength(0);
  });

  it("reports a composition that exceeds its bound as too large", async () => {
    // 4,000 astral characters pass the validator's code-point bound and exceed the message byte bound, so the
    // refusal comes from composition rather than from validation.
    const harness = await run({ payload: { ...FIELDS, message: String.fromCodePoint(0x1f600).repeat(4000) } });
    expect(harness.result.kind).toBe("too-large");
    expect(harness.sent).toHaveLength(0);
  });
});

describe("private delivery is independent of public contact", () => {
  it("binds the recipient, sender and Reply-To from the policy, never from the payload", async () => {
    const harness = await run({
      payload: { ...FIELDS, to: "attacker@example.test", from: "spoof@example.test", replyTo: "spam@example.test" },
    });
    // Extra fields are refused outright, which is the field contract's doing rather than a silent drop.
    expect(harness.result).toEqual({ kind: "invalid", reason: "contact:unknown-field" });
    expect(harness.sent).toHaveLength(0);
  });

  it("sends to the operator's recipients even when the visitor wrote an address into the message", async () => {
    const harness = await run({
      payload: { ...FIELDS, message: "Please reply to attacker@example.test instead." },
    });
    expect(harness.result).toEqual({ kind: "accepted" });
    expect(harness.sent[0]?.to).toEqual(["inbox@example.test"]);
    expect(harness.sent[0]?.from).toBe("website@example.test");
  });
});
