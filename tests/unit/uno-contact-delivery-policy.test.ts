/**
 * `U05`: the private delivery policy, explicit form enablement and placement.
 *
 * These are the rules that keep publication and delivery independent. A public contact fact is content; a form is an
 * operator decision; the recipient, sender and Reply-To are server configuration. None of the three implies another, and
 * this suite proves each boundary.
 */
import { describe, expect, it } from "vitest";

import {
  readUnoContactDeliveryPolicy,
  type UnoContactPolicyInput,
} from "../../src/core/contact/uno-contact-delivery-policy";
import {
  evaluateUnoContactEnablement,
  UNO_CONTACT_PLACEMENT_LIMIT,
  type UnoContactOperatorDeclaration,
} from "../../src/core/contact/uno-contact-enablement";
import { authorizeUnoContactRender, authorizeUnoContactSubmission } from "../../src/core/contact/uno-contact-authorization";

const policy = (overrides: Partial<UnoContactPolicyInput> = {}): UnoContactPolicyInput => ({
  recipients: "owner@example.test",
  sender: "noreply@mail.example.test",
  senderDomains: "mail.example.test",
  replyTo: null,
  ...overrides,
});

describe("the private delivery policy", () => {
  it("accepts a complete, authorised policy and defaults Reply-To to the visitor", () => {
    const result = readUnoContactDeliveryPolicy(policy());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.policy).toEqual({
      recipients: ["owner@example.test"],
      sender: "noreply@mail.example.test",
      replyTo: "visitor",
    });
  });

  it("honours an explicit refusal to carry a Reply-To", () => {
    const result = readUnoContactDeliveryPolicy(policy({ replyTo: "none" }));
    expect(result.ok && result.policy.replyTo).toBe("none");
  });

  it("refuses an absent, malformed, foreign or unbounded policy, naming the first failed step", () => {
    const cases: readonly [Partial<UnoContactPolicyInput>, string][] = [
      [{ recipients: null }, "contact:policy-not-configured"],
      [{ sender: null }, "contact:policy-not-configured"],
      [{ sender: "not-a-mailbox" }, "contact:policy-invalid"],
      [{ replyTo: "sometimes" }, "contact:policy-invalid"],
      [{ senderDomains: null }, "contact:policy-unauthorized-sender"],
      [{ senderDomains: "other.example" }, "contact:policy-unauthorized-sender"],
      [{ recipients: "" }, "contact:policy-unauthorized-recipient"],
      [{ recipients: "owner@example.test,second@example.test,third@example.test,fourth@example.test,fifth@example.test,sixth@example.test" }, "contact:policy-unauthorized-recipient"],
      [{ recipients: "not-a-mailbox" }, "contact:policy-unauthorized-recipient"],
    ];
    for (const [overrides, reason] of cases) {
      const result = readUnoContactDeliveryPolicy(policy(overrides));
      expect(result.ok, JSON.stringify(overrides)).toBe(false);
      if (result.ok) continue;
      expect(result.reason).toBe(reason);
    }
  });
});

describe("explicit form enablement and placement", () => {
  const publication = {
    served: true,
    public: true,
    entityId: "e_7a3knkx60eacyhca7a0cr1k6e1",
    facetId: "foundation",
    siteId: "main",
    pageId: "contact",
    routePath: "/en-001/contact",
    localeTag: "en-001",
    publicationState: "published" as const,
  };
  const declaration = { declared: true, formRef: "home-contact-form" };
  const submission = { formRef: "home-contact-form", page: "/en-001/contact", siteId: "main" };

  it("does not render or accept a form that no operator enabled, however the Site's facts read", () => {
    const disabled = { site: "undeclared" as const, form: "enabled" as const, placement: "undeclared" as const, transport: "provider" as const, delivery: "configured" as const, contract: "compatible" as const };
    expect(authorizeUnoContactRender({ publication, declaration, enablement: disabled })).toMatchObject({
      kind: "refused",
      reason: "contact:site-disabled",
    });
    expect(authorizeUnoContactSubmission({ publication, declaration, enablement: disabled, submission })).toMatchObject({
      kind: "refused",
      outcome: "off",
    });
  });

  it("refuses a form that is enabled but not placed on this Page", () => {
    const unplaced = { site: "enabled" as const, form: "enabled" as const, placement: "unauthorized" as const, transport: "provider" as const, delivery: "configured" as const, contract: "compatible" as const };
    expect(authorizeUnoContactRender({ publication, declaration, enablement: unplaced })).toMatchObject({
      kind: "refused",
      reason: "contact:form-placement",
    });
    const decision = authorizeUnoContactSubmission({ publication, declaration, enablement: unplaced, submission });
    expect(decision.kind).toBe("refused");
    if (decision.kind !== "refused") return;
    expect(decision.outcome).toBe("unauthorized");
    expect(decision.reason).toBe("contact:form-placement");
  });

  it("accepts only the fully declared, placed and transported case", () => {
    const enabled = { site: "enabled" as const, form: "enabled" as const, placement: "authorized" as const, transport: "provider" as const, delivery: "configured" as const, contract: "compatible" as const };
    expect(authorizeUnoContactRender({ publication, declaration, enablement: enabled }).kind).toBe("allowed");
    expect(authorizeUnoContactSubmission({ publication, declaration, enablement: enabled, submission }).kind).toBe("allowed");
  });
});

/**
 * `OWNER-LIVE-07`: the bounded multi-Site form declaration.
 *
 * An operator demonstrating several Sites writes one declaration, and every entry in it is either trustworthy or the whole
 * declaration is refused. These cases prove the single-Site form still means exactly what it meant, that an explicit
 * `facetId/siteId:pageId` places a form per Site, and that every malformed, padded, wildcarded, repeated or over-long list
 * closes rather than enabling a Site nobody wrote.
 */
describe("the bounded multi-Site form declaration", () => {
  const evaluate = (
    operator: UnoContactOperatorDeclaration,
    overrides: { readonly facetId?: string; readonly siteId?: string; readonly pageId?: string } = {},
  ) =>
    evaluateUnoContactEnablement({
      declaration: { declared: true, formRef: "contact-form" },
      operator,
      facetId: overrides.facetId ?? "facet-a",
      siteId: overrides.siteId ?? "site-one",
      pageId: overrides.pageId ?? "contact",
      transport: "offline",
      delivery: "configured",
      contract: "compatible",
    });

  const operator = (site: string | null, page: string | null = "contact"): UnoContactOperatorDeclaration => ({
    declared: true,
    site,
    page,
  });

  it("keeps the original single-Site declaration meaning exactly what it did", () => {
    const enabled = evaluate(operator("facet-a/site-one"));
    expect(enabled).toMatchObject({ site: "enabled", form: "enabled", placement: "authorized" });

    const other = evaluate(operator("facet-a/site-two"));
    expect(other).toMatchObject({ site: "undeclared", placement: "undeclared" });

    const wrongPage = evaluate(operator("facet-a/site-one", "about"));
    expect(wrongPage).toMatchObject({ site: "enabled", placement: "unauthorized" });

    // A Site that is declared but binds no Page at all keeps the answer it always gave: enabled, and not placed here.
    expect(evaluate(operator("facet-a/site-one", null))).toMatchObject({ site: "enabled", placement: "unauthorized" });
  });

  it("enables several Sites at once, and places each one it names", () => {
    const declaration = operator("facet-a/site-one:contact,facet-b/site-two:contact", null);
    expect(evaluate(declaration)).toMatchObject({ site: "enabled", placement: "authorized" });
    expect(evaluate(declaration, { facetId: "facet-b", siteId: "site-two" })).toMatchObject({
      site: "enabled",
      placement: "authorized",
    });
    // A Site the declaration does not name stays disabled, whatever shape the list has.
    expect(evaluate(declaration, { facetId: "facet-a", siteId: "site-two" })).toMatchObject({ site: "undeclared" });
  });

  it("mixes a shared Page with per-Site placements, and keeps an unnamed Page unplaced", () => {
    const declaration = operator("facet-a/site-one,facet-b/site-two:about", "contact");
    expect(evaluate(declaration)).toMatchObject({ site: "enabled", placement: "authorized" });
    // `facet-b/site-two` bound `about` explicitly, so its `contact` Page is not a placement even though the shared Page is.
    expect(evaluate(declaration, { facetId: "facet-b", siteId: "site-two", pageId: "contact" })).toMatchObject({
      site: "enabled",
      placement: "unauthorized",
    });
    expect(evaluate(declaration, { facetId: "facet-b", siteId: "site-two", pageId: "about" })).toMatchObject({
      placement: "authorized",
    });
  });

  it("refuses to place a form on another Site's Page of the same id", () => {
    const declaration = operator("facet-a/site-one,facet-b/site-two", "contact");
    expect(evaluate(declaration, { facetId: "facet-a", siteId: "site-one", pageId: "about" })).toMatchObject({
      site: "enabled",
      placement: "unauthorized",
    });
  });

  it("closes the whole declaration when any entry is not one it can read", () => {
    const malformed: readonly (string | null)[] = [
      "",
      "   ",
      "facet-a/site-one,",
      ",facet-a/site-one",
      "facet-a/site-one,,facet-b/site-two",
      "*",
      "facet-a/*",
      "*/*",
      "facet-a/site-one,facet-a/site-one",
      "facet-a",
      "facet-a/site-one/extra",
      "facet-a/site-one:",
      "facet-a/site-one:contact:extra",
      "facet-a / site-one",
      "Facet-A/site-one",
      "facet-a/site_one",
    ];
    for (const site of malformed) {
      expect(evaluate(operator(site)), JSON.stringify(site)).toMatchObject({
        site: "undeclared",
        placement: "undeclared",
      });
    }
    // An inadmissible shared Page id closes the declaration too: a list cannot rescue a Page no Site may be placed on.
    expect(evaluate(operator("facet-a/site-one", "Contact"))).toMatchObject({
      site: "undeclared",
      placement: "undeclared",
    });
  });

  it("refuses a declaration longer than its bound, and accepts one at the bound", () => {
    const entry = (index: number) => `facet-a/site-${index + 1}`;
    const atBound = Array.from({ length: UNO_CONTACT_PLACEMENT_LIMIT }, (_value, index) => entry(index)).join(",");
    const overBound = `${atBound},${entry(UNO_CONTACT_PLACEMENT_LIMIT)}`;
    expect(UNO_CONTACT_PLACEMENT_LIMIT).toBe(64);
    expect(evaluate(operator(atBound), { siteId: "site-1" }).site).toBe("enabled");
    expect(evaluate(operator(overBound))).toMatchObject({ site: "undeclared", placement: "undeclared" });
  });

  it("enables nothing at all when the operator declared no form", () => {
    expect(evaluate({ declared: false, site: "facet-a/site-one", page: "contact" })).toMatchObject({
      site: "undeclared",
      placement: "undeclared",
      form: "enabled",
    });
    expect(evaluate({ declared: true, site: null, page: "contact" })).toMatchObject({ site: "undeclared" });
  });
});

