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
  UnoEnquiryAttemptIdentityPort,
  UnoEnquiryDeliveryPort,
  UnoEnquiryEnablement,
  UnoEnquiryPorts,
  UnoEnquiryServedPage,
} from "../../src/core/ports/uno-enquiry-ports";
import type { UnoMailAdapter, UnoMailMessage, UnoMailOutcome } from "../../src/core/ports/uno-mail-transport";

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
  fields: Object.freeze(["name", "email", "subject", "message"] as const),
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
  subject: "A question about the starter",
  message: "A question about the starter.",
  page: ROUTE,
  formRef: "contact-form",
  siteId: "main",
});

/** Everything one port set needs, with each part replaceable per case. */
interface Harness {
  readonly result: UnoEnquiryResult;
  readonly sent: readonly UnoMailMessage[];
  readonly adapters: readonly UnoMailAdapter[];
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
  readonly attemptIds?: readonly string[];
  readonly attemptThrows?: boolean;
  /** Replace the whole port, for the control that proves the assertion is sensitive to a visitor-derived identifier. */
  readonly attemptIdentity?: UnoEnquiryAttemptIdentityPort;
} = {}): Promise<Harness> {
  const sent: UnoMailMessage[] = [];
  const adapters: UnoMailAdapter[] = [];
  const asked: { host: string; pathname: string }[] = [];

  const enablement: UnoEnquiryEnablement = Object.freeze({
    policy: options.policy ?? POLICY,
    form: options.form ?? OPERATOR,
    transport:
      options.transport ??
      Object.freeze({ kind: "selected" as const, transport: "provider" as const, adapter: "resend" as const }),
  });

  const delivery: UnoEnquiryDeliveryPort = {
    async send(input) {
      sent.push(input.message);
      adapters.push(input.adapter);
      if (options.throws === true) throw new Error("transport exploded");
      return options.outcome ?? { kind: "accepted", providerRef: "ref-1" };
    },
  };

  // The attempt identities are supplied, never derived: a fixture list makes each minted value assertable.
  const attemptIds = [...(options.attemptIds ?? ["11111111-2222-4333-8444-555555555555"])];
  let minted = 0;
  const attemptIdentity: UnoEnquiryAttemptIdentityPort = options.attemptIdentity ?? {
    next() {
      if (options.attemptThrows === true) throw new Error("no entropy");
      const value = attemptIds[minted] ?? `99999999-0000-4000-8000-${String(minted).padStart(12, "0")}`;
      minted += 1;
      return value;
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
    attemptIdentity,
  };

  const result = await submitUnoContactEnquiry(
    { host: HOST, payload: options.payload === undefined ? { ...FIELDS } : options.payload },
    ports,
  );
  return { result, sent, adapters, asked };
}

describe("the authorised enquiry transaction", () => {
  it("accepts one submission, binds the server's identity and sends exactly once", async () => {
    const harness = await run();
    expect(harness.result).toEqual({ kind: "accepted" });
    expect(harness.sent).toHaveLength(1);
    expect(harness.adapters).toEqual(["resend"]);

    const message = harness.sent[0];
    expect(message?.to).toEqual(["inbox@example.test"]);
    expect(message?.from).toBe("website@example.test");
    // The visitor's own address is used only as Reply-To, and only because the policy said `visitor`.
    expect(message?.replyTo).toBe("ada@example.test");
    // The mail subject is server-composed from the Site, the visitor's own subject and the proved Page.
    expect(message?.subject).toBe(`A question about the starter — ${ROUTE}`);
    expect(message?.text).toContain("Subject: A question about the starter");
    expect(message?.text).toContain("Name: Ada Lovelace");
    expect(message?.text).toContain(`Page: ${ROUTE}`);
    expect(message?.text).toContain("Locale: en-001");
    // `C3`: the identifier is the opaque one the port minted, carried verbatim onto the one attempt.
    expect(message?.idempotencyKey).toBe("11111111-2222-4333-8444-555555555555");
    // `IC6.1`: the property is independence from input, not the absence of a substring — `ada` is three hexadecimal characters, so a legitimate
    // identifier may spell it. What must hold is that none of the visitor's own values is carried in it.
    for (const value of [FIELDS.name, FIELDS.email, FIELDS.subject, FIELDS.message]) {
      expect(message?.idempotencyKey).not.toContain(value);
    }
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
    // Omitted and malformed are different answers (`C2`): the Page claim is required, so leaving it out is a mismatch,
    // while sending something unreadable is refused as a malformed claim rather than being read as absent.
    const omitted = await run({ payload: { ...FIELDS, page: undefined } });
    expect(omitted.result).toEqual({ kind: "unauthorized", reason: "contact:page-mismatch" });
    expect(omitted.asked).toHaveLength(0);
    for (const page of ["", "en-001", "/en-001?x=1", "/".padEnd(200, "a")]) {
      const harness = await run({ payload: { ...FIELDS, page } });
      expect(harness.result, String(page)).toEqual({ kind: "unauthorized", reason: "contact:claim-malformed" });
      expect(harness.asked, String(page)).toHaveLength(0);
    }
  });

  it("refuses a Page the authority does not serve", async () => {
    const harness = await run({ page: null });
    expect(harness.result).toEqual({ kind: "unauthorized", reason: "contact:publication-unproven" });
    expect(harness.sent).toHaveLength(0);
  });

  it("refuses a form claim that is not the form this Page declared", async () => {
    const omitted = await run({ payload: { ...FIELDS, formRef: undefined } });
    expect(omitted.result).toEqual({ kind: "unauthorized", reason: "contact:form-mismatch" });
    const wrong = await run({ payload: { ...FIELDS, formRef: "another-form" } });
    expect(wrong.result).toEqual({ kind: "unauthorized", reason: "contact:form-mismatch" });
    for (const formRef of ["", "contact-form ", "Contact-Form"]) {
      const harness = await run({ payload: { ...FIELDS, formRef } });
      expect(harness.result, String(formRef)).toEqual({ kind: "unauthorized", reason: "contact:claim-malformed" });
      expect(harness.sent, String(formRef)).toHaveLength(0);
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

  it("refuses an explicitly null claim as supplied-and-malformed, never as omitted (`C3`)", async () => {
    // `undefined` is absence; `null` is a claim the client chose to send, and one that says nothing. Reading it as absent
    // would let a client probe the endpoint with a value that is neither a value nor an omission.
    for (const claim of [null]) {
      for (const key of ["page", "formRef", "siteId"] as const) {
        const harness = await run({ payload: { ...FIELDS, [key]: claim } });
        expect(harness.result, key).toEqual({ kind: "unauthorized", reason: "contact:claim-malformed" });
        expect(harness.sent, key).toHaveLength(0);
        expect(harness.asked, key).toHaveLength(0);
      }
    }
  });

  it("cannot confuse a legitimate identifier with the internal refusal marker (`C3`)", async () => {
    // The claims are a tagged union, so the literal text "malformed" is just a value: it matches no claim shape, and is
    // answered as a mismatch rather than as the internal marker it happens to spell.
    const page = await run({ payload: { ...FIELDS, page: "/malformed" } });
    // A well-formed path that simply is not the served Page: refused as a mismatch, never as the marker it spells.
    expect(page.result).toEqual({ kind: "unauthorized", reason: "contact:page-mismatch" });
    expect(page.result).not.toMatchObject({ reason: "contact:claim-malformed" });
    const form = await run({ payload: { ...FIELDS, formRef: "malformed", siteId: "main" } });
    expect(form.result).toEqual({ kind: "unauthorized", reason: "contact:form-mismatch" });
    const site = await run({ payload: { ...FIELDS, siteId: "malformed" } });
    expect(site.result).toEqual({ kind: "unauthorized", reason: "contact:publication-unproven" });
  });

  it("refuses a Site claim that is supplied but malformed, rather than reading it as absent", async () => {
    // `C2`: an unreadable claim is not the same thing as an omitted one. The optional Site may be left out; it may not be
    // sent as garbage, because a claim that cannot be compared cannot be treated as agreement.
    for (const siteId of ["MAIN;DROP", "", 42, { id: "main" }, ["main"]]) {
      const harness = await run({ payload: { ...FIELDS, siteId } });
      expect(harness.result, JSON.stringify(siteId)).toEqual({ kind: "unauthorized", reason: "contact:claim-malformed" });
      expect(harness.sent, JSON.stringify(siteId)).toHaveLength(0);
    }
    // An omitted Site is still legitimate: it is optional, and the served identity supplies it.
    expect((await run({ payload: { ...FIELDS, siteId: undefined } })).result).toEqual({ kind: "accepted" });
  });

  it("refuses a Page or form claim that is supplied but malformed", async () => {
    expect((await run({ payload: { ...FIELDS, page: 42 } })).result).toEqual({
      kind: "unauthorized",
      reason: "contact:claim-malformed",
    });
    expect((await run({ payload: { ...FIELDS, formRef: ["contact-form"] } })).result).toEqual({
      kind: "unauthorized",
      reason: "contact:claim-malformed",
    });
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

describe("the four-field contract is the Page's own declaration", () => {
  it("requires a subject when the form asks for one", async () => {
    const withoutSubject: Record<string, unknown> = { ...FIELDS };
    delete withoutSubject["subject"];
    expect((await run({ payload: withoutSubject })).result).toEqual({ kind: "invalid", reason: "contact:missing-field" });
    expect((await run({ payload: { ...FIELDS, subject: "   " } })).result).toEqual({ kind: "invalid", reason: "contact:empty" });
  });

  it("refuses a subject carrying a line break, which is the only way a header could be split", async () => {
    const attempts = [
      ["Invoice", "Bcc: attacker@example.test"].join("\n"),
      ["Subject", "X-Evil: 1"].join("\r\n"),
    ];
    for (const subject of attempts) {
      expect((await run({ payload: { ...FIELDS, subject } })).result, JSON.stringify(subject)).toEqual({
        kind: "invalid",
        reason: "contact:control-character",
      });
    }
  });

  it("folds an interior tab instead of letting it reach the composed header", async () => {
    const harness = await run({ payload: { ...FIELDS, subject: ["Question", "about", "pricing"].join("\t") } });
    expect(harness.result).toEqual({ kind: "accepted" });
    const subject = harness.sent[0]?.subject ?? "";
    expect(subject).not.toContain("\t");
    expect(subject).toBe(`Question about pricing — ${ROUTE}`);
  });

  it("refuses a field the Page's form did not offer", async () => {
    const three = Object.freeze({ ...PAGE, fields: Object.freeze(["name", "email", "message"] as const) });
    expect((await run({ page: three })).result).toEqual({ kind: "invalid", reason: "contact:undeclared-field" });
    const withoutSubject: Record<string, unknown> = { ...FIELDS };
    delete withoutSubject["subject"];
    expect((await run({ page: three, payload: withoutSubject })).result).toEqual({ kind: "accepted" });
  });

  it("composes the message from exactly the fields the form declared", async () => {
    const three = Object.freeze({ ...PAGE, fields: Object.freeze(["name", "email", "message"] as const) });
    const withoutSubject: Record<string, unknown> = { ...FIELDS };
    delete withoutSubject["subject"];
    const harness = await run({ page: three, payload: withoutSubject });
    expect(harness.result).toEqual({ kind: "accepted" });
    const message = harness.sent[0];
    expect(message?.text).not.toContain("Subject:");
    expect(message?.subject).toBe(`contact — ${ROUTE}`);
  });
});

describe("one opaque attempt identity per authorised attempt (`C3`)", () => {
  it("gives two identical enquiries their own identity, so neither can look like a duplicate", async () => {
    // The same person, the same words, the same lengths: nothing about the submission may be the identity.
    const ids: readonly [string, string] = ["aaaaaaaa-1111-4111-8111-111111111111", "bbbbbbbb-2222-4222-8222-222222222222"];
    const first = await run({ attemptIds: [ids[0]] });
    const second = await run({ attemptIds: [ids[1]] });
    expect(first.result).toEqual({ kind: "accepted" });
    expect(second.result).toEqual({ kind: "accepted" });
    expect(first.sent[0]?.idempotencyKey).toBe(ids[0]);
    expect(second.sent[0]?.idempotencyKey).toBe(ids[1]);
    expect(first.sent[0]?.idempotencyKey).not.toBe(second.sent[0]?.idempotencyKey);
  });

  it("carries no submitted value", async () => {
    const id = "cccccccc-3333-4333-8333-333333333333";
    const harness = await run({ attemptIds: [id] });
    const key = harness.sent[0]?.idempotencyKey ?? "";
    expect(key).toBe(id);
    for (const value of ["ada@example.test", "Ada Lovelace", "A question about the starter", ROUTE, "main"]) {
      expect(key).not.toContain(value);
    }
  });

  it("refuses to attempt delivery when the identifier cannot be trusted", async () => {
    const unavailable = await run({ attemptThrows: true });
    expect(unavailable.result).toEqual({ kind: "unavailable", reason: "contact:attempt-unavailable" });
    expect(unavailable.sent).toHaveLength(0);

    const malformed = await run({ attemptIds: ["uno-1a2b3c4d"] });
    expect(malformed.result).toEqual({ kind: "unavailable", reason: "contact:attempt-invalid" });
    expect(malformed.sent).toHaveLength(0);
  });

  it("never mints an identity for an enquiry that was refused before delivery", async () => {
    // A generator that throws proves the question: if the port were asked, the answer would be `attempt-unavailable`.
    const refused = await run({ payload: { ...FIELDS, siteId: "other" }, attemptThrows: true });
    expect(refused.result).toEqual({ kind: "unauthorized", reason: "contact:publication-unproven" });
    expect(refused.sent).toHaveLength(0);
  });
});

/**
 * `IC6.1` — the attempt identifier is minted by the server and never derived from the visitor.
 *
 * This replaces a control that asserted `!id.includes("ada")`. An identifier is hexadecimal by construction, so `ada` is three characters it can
 * legitimately spell: the old assertion failed a correct product when a UUID happened to contain `adab`, which is a coincidence and not the defect.
 * The property that matters is independence from input, and it is proved here at the boundary where the identifier is actually minted.
 */
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;

/** Whether an identifier carries any submitted value verbatim — the property the served-page gate also asserts. */
function carriesSubmittedValue(id: string, payload: Record<string, unknown>): boolean {
  return Object.values(payload).some((value) => typeof value === "string" && value.length > 0 && id.includes(value));
}

describe("the attempt identifier is minted, never derived", () => {
  // A controlled identifier that spells `ada`: exactly the coincidence that made the previous assertion fail, and a value the port may return.
  const COINCIDENT = "0f9c1d2e-3a4b-4c5d-8e6f-0a1b2ada3c4d";

  it("carries the identifier the server minted, even when it spells the visitor's name", async () => {
    expect(UUID_V4.test(COINCIDENT)).toBe(true);
    expect(COINCIDENT).toContain("ada");

    const harness = await run({ attemptIds: [COINCIDENT] });

    expect(harness.sent).toHaveLength(1);
    expect(harness.sent[0]?.idempotencyKey).toBe(COINCIDENT);
    expect(carriesSubmittedValue(COINCIDENT, { ...FIELDS })).toBe(false);
  });

  it("is unchanged by every visitor field, for complete and varied submissions", async () => {
    const payloads: Record<string, unknown>[] = [
      { ...FIELDS },
      {
        ...FIELDS,
        name: "Grace Hopper",
        email: "grace@example.test",
        subject: "Another subject entirely",
        message: "A different message body, with punctuation.",
      },
      {
        ...FIELDS,
        name: "Ädá Lovelace",
        email: "unicode@example.test",
        subject: "Unicode subject",
        message: "Unicode body — ünïcode, emoji-free.",
      },
    ];

    for (const payload of payloads) {
      const harness = await run({ payload, attemptIds: [COINCIDENT] });
      expect(harness.result).toEqual({ kind: "accepted" });
      expect(harness.sent[0]?.idempotencyKey).toBe(COINCIDENT);
      expect(carriesSubmittedValue(COINCIDENT, payload)).toBe(false);
    }
  });

  it("is sensitive: an identifier that was the visitor's address would fail both assertions", async () => {
    // The port cannot see the visitor — that is the architectural answer — and the message composer refuses a non-UUID identifier, so a
    // visitor-derived identifier cannot be produced by this build at all. Both assertions are nevertheless proved non-vacuous against the exact
    // value such a defect would hand them.
    const derived = String(FIELDS.email);
    expect(UUID_V4.test(derived)).toBe(false);
    expect(carriesSubmittedValue(derived, { ...FIELDS })).toBe(true);

    // The second line of defence: a port that returned it produces no delivery at all, rather than one carrying the visitor's address.
    const harness = await run({ attemptIdentity: { next: () => derived } });
    expect(harness.result).toEqual({ kind: "unavailable", reason: "contact:attempt-invalid" });
    expect(harness.sent).toHaveLength(0);
  });
});


/**
 * `OWNER-LIVE-07`: one declaration, several Sites.
 *
 * The demonstration publishes a Contact Page on every Site and an operator enables them in one declaration. These cases prove
 * the use case enables a Site from that list, stamps the enquiry with that Site's own addressed route, and still refuses a
 * Site nobody named — and that the Site-local spelling of a prefixed Page is not the address a submission may claim.
 */
describe("a Site enabled by a multi-Site declaration", () => {
  const PREFIXED: UnoEnquiryServedPage = Object.freeze({
    ...PAGE,
    facetId: "facet-a",
    siteId: "site-one",
    routePath: "/prefix-1/en-001/contact",
    canonicalUrl: `https://${HOST}/prefix-1/en-001/contact`,
  });

  it("accepts the enquiry and stamps the Site's own addressed route", async () => {
    const harness = await run({
      page: PREFIXED,
      form: { declared: true, site: "facet-a/site-one:contact,facet-b/site-two:about", page: null },
      payload: { ...FIELDS, page: PREFIXED.routePath, siteId: PREFIXED.siteId },
    });
    expect(harness.result).toEqual({ kind: "accepted" });
    expect(harness.sent).toHaveLength(1);
    expect(harness.sent[0]?.text).toContain(`Page: ${PREFIXED.routePath}`);
    expect(harness.sent[0]?.subject).toContain(PREFIXED.routePath);
  });

  it("refuses a Site the declaration does not name", async () => {
    const harness = await run({
      page: PREFIXED,
      form: { declared: true, site: "facet-b/site-two:about", page: null },
      payload: { ...FIELDS, page: PREFIXED.routePath, siteId: PREFIXED.siteId },
    });
    expect(harness.result).toEqual({ kind: "off", reason: "contact:site-disabled" });
    expect(harness.sent).toHaveLength(0);
  });

  it("refuses the Site-local spelling of the same Page", async () => {
    const harness = await run({
      page: PREFIXED,
      form: { declared: true, site: "facet-a/site-one,facet-b/site-two", page: "contact" },
      payload: { ...FIELDS, page: "/en-001/contact", siteId: PREFIXED.siteId },
    });
    expect(harness.result).toEqual({ kind: "unauthorized", reason: "contact:page-mismatch" });
    expect(harness.sent).toHaveLength(0);
  });
});

