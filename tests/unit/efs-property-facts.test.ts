/**
 * `P1`: the governed fact contract (`src/core/efs/property-facts.ts`) and its compatibility bridge.
 *
 * The suite is deliberately adversarial. It proves the positive contract — canonical E.164, bounded labels and
 * extensions, owner-scoped ids, additive inheritance, suppression by id, explicit exposure — and it proves every refusal
 * with the closed literal a caller would receive. It also proves the two claims the migration turns on: that the scalar
 * cascade and governed facts are **not** the same mechanism, and that everything authored under the scalar contract keeps
 * its observable meaning through adoption.
 */
import { describe, expect, it } from "vitest";

import { ENTITY_ID_PREFIX } from "../../src/core/efs/identity";
import {
  FACT_REFUSAL_REASONS,
  inspectUnoPublicFacts,
  isUnoE164Phone,
  isUnoFactEmail,
  isUnoFactExtension,
  isUnoFactRef,
  parseUnoFactId,
  projectUnoFactValues,
  readUnoFactBag,
  resolveUnoFactAncestry,
  unoFactEmailKey,
  unoFactId,
  type UnoFactRefusal,
} from "../../src/core/efs/property-facts";
import { adoptUnoScalarProperties, canonicaliseLegacyPhone } from "../../src/core/efs/property-facts-compat";
import { resolveUnoProperties, type UnoPropertyAncestryEntry } from "../../src/core/efs/properties";

/** A canonical EntityID-shaped value: the prefix plus 26 Crockford Base32 symbols. */
const ENTITY = `${ENTITY_ID_PREFIX}00000000000000000000000000`;

/** A site-shaped owner id: the content slug grammar. */
const SITE = "en-001";

/** The branch of a Fact/Site/Page chain, spelled once so every expectation is qualified identically. */
const ENTITY_BRANCH = `entity:${ENTITY}`;
const FACET_BRANCH = `${ENTITY_BRANCH}/facet:acme`;
const SITE_BRANCH = `${FACET_BRANCH}/site:${SITE}`;
const PAGE_BRANCH = `${SITE_BRANCH}/page:contact`;

/** The owner objects the same branch is built from. */
const ENTITY_PATH = [{ level: "entity", id: ENTITY }] as const;
const FACET_PATH = [...ENTITY_PATH, { level: "facet", id: "acme" }] as const;
const SITE_PATH = [...FACET_PATH, { level: "site", id: SITE }] as const;

/** One accepted phone declaration. */
const PHONE = { ref: "main", value: "+41441234567", exposure: "internal" } as const;

/** Assert a bag refusal with one closed literal, and prove the literal is in the closed vocabulary. */
function expectBagRefusal(input: unknown, reason: UnoFactRefusal): void {
  const result = readUnoFactBag(input);
  expect(result.accepted).toBe(false);
  if (result.accepted) return;
  expect(result.reason).toBe(reason);
  expect(FACT_REFUSAL_REASONS).toContain(result.reason);
}

/** Assert an ancestry refusal with one closed literal. */
function expectResolutionRefusal(input: unknown, reason: UnoFactRefusal): void {
  const result = resolveUnoFactAncestry(input);
  expect(result.accepted, result.accepted ? "accepted" : "").toBe(false);
  if (result.accepted) return;
  expect(result.reason).toBe(reason);
  expect(FACT_REFUSAL_REASONS).toContain(result.reason);
}

/** Resolve one ancestry that is expected to be accepted. */
function resolved(input: unknown) {
  const result = resolveUnoFactAncestry(input);
  expect(result.accepted, result.accepted ? "" : result.reason).toBe(true);
  if (!result.accepted) throw new Error(String(result.reason));
  return result.resolved;
}

describe("the fact canonicalisers", () => {
  it("accepts canonical E.164 numbers only, with a bounded leading digit", () => {
    for (const good of ["+1", "+41", "+41441234567", `+${"9".repeat(15)}`]) {
      expect(isUnoE164Phone(good), good).toBe(true);
    }
    for (const bad of [
      "",
      "41441234567",
      "+0412345678",
      "+41 44 123 45 67",
      "+41-44-123-45-67",
      "++41441234567",
      `+${"9".repeat(16)}`,
      "+41a41234567",
      " +41441234567",
      null,
      41,
    ]) {
      expect(isUnoE164Phone(bad), String(bad)).toBe(false);
    }
  });

  it("accepts an extension of one to eight digits and nothing else", () => {
    for (const good of ["1", "12", "12345678"]) expect(isUnoFactExtension(good), good).toBe(true);
    for (const bad of ["", "123456789", "+1", " 1", "1 ", "1a", 1, null]) {
      expect(isUnoFactExtension(bad), String(bad)).toBe(false);
    }
  });

  it("accepts one canonical mailbox and refuses everything else", () => {
    for (const good of ["a@b.co", "first.last+tag@sub.example.co.uk", "x_y-z@ex-ample.io"]) {
      expect(isUnoFactEmail(good), good).toBe(true);
    }
    for (const bad of [
      "",
      "a@b",
      "a@@b.co",
      "a b@c.co",
      " a@b.co",
      "a@b.co ",
      "a@b..co",
      ".a@b.co",
      "a.@b.co",
      "a@-b.co",
      "a@b.c",
      "mailto:a@b.co",
      "Name <a@b.co>",
      `${"a".repeat(65)}@b.co`,
      "a@b.co\u0000",
      null,
    ]) {
      expect(isUnoFactEmail(bad), String(bad)).toBe(false);
    }
    // Case is preserved but comparison is case-insensitive: two spellings of one mailbox are one mailbox.
    expect(unoFactEmailKey("A@B.co")).toBe("a@b.co");
  });

  it("bounds a ref to one lowercase token", () => {
    for (const good of ["main", "main-2", "a", `a${"b".repeat(31)}`]) expect(isUnoFactRef(good), good).toBe(true);
    for (const bad of ["", "Main", "-main", "main_2", "main.", `a${"b".repeat(32)}`, 1, null]) {
      expect(isUnoFactRef(bad), String(bad)).toBe(false);
    }
  });

  it("builds a stable, fully qualified id and parses it back at every depth", () => {
    const id = unoFactId(SITE_PATH, "reception");
    expect(id).toBe(`${SITE_BRANCH}#reception`);
    expect(parseUnoFactId(id)).toEqual({ path: SITE_PATH.map((owner) => ({ ...owner })), ref: "reception" });

    // Every depth qualifies with the branch above it, and the same ref at a deeper tier is a different fact.
    for (const [path, expected] of [
      [ENTITY_PATH, `${ENTITY_BRANCH}#main`],
      [FACET_PATH, `${FACET_BRANCH}#main`],
      [SITE_PATH, `${SITE_BRANCH}#main`],
      [
        [...SITE_PATH, { level: "page", id: "about" }],
        `${SITE_BRANCH}/page:about#main`,
      ],
      [
        [...SITE_PATH, { level: "page", id: "about" }, { level: "representation", id: "en-001" }],
        `${SITE_BRANCH}/page:about/representation:en-001#main`,
      ],
    ] as const) {
      const levelId = unoFactId(path, "main");
      expect(levelId, expected).toBe(expected);
      expect(parseUnoFactId(levelId)?.path).toEqual(path.map((owner) => ({ ...owner })));
    }

    // An inadmissible branch or ref yields no id at all rather than a repaired one.
    expect(unoFactId([{ level: "entity", id: ENTITY }, { level: "site", id: SITE }], "main")).toBeNull();
    expect(unoFactId([{ level: "site", id: "Not A Slug" }], "main")).toBeNull();
    expect(unoFactId(SITE_PATH, "Main")).toBeNull();
    expect(unoFactId([], "main")).toBeNull();
  });

  it("refuses to treat two branches with the same child ids as one owner", () => {
    // `main` is a legal Site id under both Facets, so only the qualified branch can tell these facts apart.
    const first = unoFactId(
      [{ level: "entity", id: ENTITY }, { level: "facet", id: "one" }, { level: "site", id: "main" }],
      "reception",
    );
    const second = unoFactId(
      [{ level: "entity", id: ENTITY }, { level: "facet", id: "two" }, { level: "site", id: "main" }],
      "reception",
    );
    expect(first).toBe(`${ENTITY_BRANCH}/facet:one/site:main#reception`);
    expect(second).toBe(`${ENTITY_BRANCH}/facet:two/site:main#reception`);
    expect(first).not.toBe(second);
  });

  it("refuses a malformed fact id instead of guessing its parts", () => {
    for (const bad of [
      "",
      "site",
      "site#main",
      "site:en-001",
      "nope:en-001#main",
      "site:en-001#",
      "site:en-001#main#other",
      "site:#main",
      "site:en-001#Main",
      `site:${"a".repeat(200)}#main`,
      // A branch must start at the Entity and be contiguous: a Facet without its Entity, a Site before its Facet and a
      // repeated tier are all malformed rather than silently repaired.
      "facet:acme/site:en-001#main",
      `entity:${ENTITY}/site:en-001#main`,
      `entity:${ENTITY}/facet:acme/facet:acme#main`,
      `entity:${ENTITY}/facet:NotASlug#main`,
      `entity:${ENTITY}//facet:acme#main`,
      12,
      null,
    ]) {
      expect(parseUnoFactId(bad), String(bad)).toBeNull();
    }
  });
});

describe("the fact bag", () => {
  it("accepts an empty bag, and one full bag at each declared bound", () => {
    expect(readUnoFactBag({})).toEqual({ accepted: true, bag: {} });
    // The accepted bag is frozen all the way down, so no caller can widen an accepted declaration afterwards.
    const accepted = readUnoFactBag({ phones: [PHONE] });
    expect(accepted.accepted).toBe(true);
    if (!accepted.accepted) return;
    expect(Object.isFrozen(accepted.bag)).toBe(true);
    expect(Object.isFrozen(accepted.bag.phones)).toBe(true);
    expect(Object.isFrozen(accepted.bag.phones?.[0])).toBe(true);

    const full = {
      phones: Array.from({ length: 8 }, (_unused, index) => ({
        ref: `line-${index}`,
        value: `+4144123456${index}`,
        extension: `${index}`,
        label: `Line ${index}`,
        exposure: "public" as const,
        expose: ["publicContact" as const],
      })),
      emails: Array.from({ length: 8 }, (_unused, index) => ({
        ref: `box-${index}`,
        value: `box${index}@example.com`,
        exposure: "internal" as const,
      })),
      suppress: [`entity:${ENTITY}#main`],
    };
    expect(readUnoFactBag(full).accepted).toBe(true);
  });

  it("keeps the exposure decision and the surface grant separate", () => {
    // Exposure is stated, not defaulted: `PHONE` says `internal`, so it publishes nothing anywhere.
    const internal = readUnoFactBag({ phones: [PHONE] });
    expect(internal.accepted).toBe(true);
    if (!internal.accepted) return;
    expect(internal.bag.phones?.[0]?.exposure).toBe("internal");
    expect(internal.bag.phones?.[0]?.expose).toBeUndefined();
    // Public without a named surface is public *and* published nowhere.
    const publicOnly = readUnoFactBag({ phones: [{ ...PHONE, exposure: "public" }] });
    expect(publicOnly.accepted).toBe(true);
    if (!publicOnly.accepted) return;
    expect(publicOnly.bag.phones?.[0]?.exposure).toBe("public");
    expect(publicOnly.bag.phones?.[0]?.expose).toBeUndefined();
    // Public with the named surface is the one shape that can reach a public contact surface.
    const granted = readUnoFactBag({ phones: [{ ...PHONE, exposure: "public", expose: ["publicContact"] }] });
    expect(granted.accepted).toBe(true);
    if (!granted.accepted) return;
    expect(granted.bag.phones?.[0]?.expose).toEqual(["publicContact"]);
  });

  // §5/`R-A1`: exposure is authored, never inferred. A fact naming neither intent is refused, so no reader can call
  // silence `internal` while another calls it `public`, and no future default change can publish a fact written without
  // one. Both intents stay accepted, so the refusal is about *stating* one, not about which one.
  it("refuses a fact that states no exposure instead of defaulting one", () => {
    expectBagRefusal({ phones: [{ ref: "main", value: "+41441234567" }] }, "fact:missing-exposure");
    expectBagRefusal({ emails: [{ ref: "box", value: "box@example.com" }] }, "fact:missing-exposure");
    expect(readUnoFactBag({ phones: [PHONE] }).accepted).toBe(true);
    expect(readUnoFactBag({ phones: [{ ...PHONE, exposure: "public" }] }).accepted).toBe(true);
  });

  it("accepts two numbers that differ only by extension", () => {
    const result = readUnoFactBag({
      phones: [
        { ref: "switch", value: "+41441234567", exposure: "internal" },
        { ref: "desk", value: "+41441234567", extension: "123", exposure: "internal" },
      ],
    });
    expect(result.accepted).toBe(true);
  });

  it("refuses a bag that is not a plain object of own data", () => {
    expectBagRefusal(undefined, "fact:invalid-bag");
    expectBagRefusal(null, "fact:invalid-bag");
    expectBagRefusal([], "fact:invalid-bag");
    expectBagRefusal("phones", "fact:invalid-bag");
    expectBagRefusal(new Date(), "fact:unreadable");
    expectBagRefusal({ phones: [{ ...PHONE }], extra: 1 }, "fact:unknown-key");
    expectBagRefusal({ contacts: [] }, "fact:unknown-key");
  });

  it("refuses a declared list that is not a dense array of data", () => {
    expectBagRefusal({ phones: PHONE }, "fact:invalid-bag");
    expectBagRefusal({ phones: "one" }, "fact:invalid-bag");
    // A hole is refused rather than read as an absent declaration.
    const sparse: unknown[] = [];
    sparse[1] = PHONE;
    expectBagRefusal({ phones: sparse }, "fact:unreadable");
    // An accessor is refused without ever being invoked.
    let read = false;
    const accessor = [PHONE];
    Object.defineProperty(accessor, "0", {
      enumerable: true,
      get() {
        read = true;
        return PHONE;
      },
    });
    expectBagRefusal({ phones: accessor }, "fact:unreadable");
    expect(read).toBe(false);
  });

  it("refuses more declarations than one owner may declare", () => {
    const tooMany = Array.from({ length: 9 }, (_unused, index) => ({
      ref: `line-${index}`,
      value: `+4144123456${index}`,
      exposure: "internal" as const,
    }));
    expectBagRefusal({ phones: tooMany }, "fact:too-many-facts");
    const nineEmails = Array.from({ length: 9 }, (_unused, index) => ({
      ref: `box-${index}`,
      value: `box${index}@example.com`,
      exposure: "internal" as const,
    }));
    expectBagRefusal({ emails: nineEmails }, "fact:too-many-facts");
  });

  it("refuses a declaration with a missing, extra or misplaced field", () => {
    expectBagRefusal({ phones: [{ value: "+41441234567" }] }, "fact:invalid-declaration");
    expectBagRefusal({ phones: [{ ref: "main" }] }, "fact:invalid-declaration");
    expectBagRefusal({ phones: [{ ...PHONE, ext: "12" }] }, "fact:invalid-declaration");
    // An email is not a phone: an extension has no meaning there, so it is refused rather than ignored.
    expectBagRefusal({ emails: [{ ref: "box", value: "a@b.co", extension: "12" }] }, "fact:invalid-declaration");
    expectBagRefusal({ phones: [null] }, "fact:invalid-declaration");
  });

  it("refuses an invalid ref, phone, extension, email or label", () => {
    expectBagRefusal({ phones: [{ ...PHONE, ref: "Main" }] }, "fact:invalid-ref");
    expectBagRefusal({ phones: [{ ...PHONE, value: "+41 44 123 45 67" }] }, "fact:invalid-phone");
    expectBagRefusal({ phones: [{ ...PHONE, extension: "123456789" }] }, "fact:invalid-extension");
    expectBagRefusal({ emails: [{ ref: "box", value: "a@b" }] }, "fact:invalid-email");
    for (const label of ["", " padded", "padded ", "x".repeat(41), "line\nbreak", "\u0007bell"]) {
      expectBagRefusal({ phones: [{ ...PHONE, label }] }, "fact:invalid-label");
    }
  });

  it("refuses an exposure token outside the closed lists, and a grant without a public fact", () => {
    expectBagRefusal({ phones: [{ ...PHONE, exposure: "Public" }] }, "fact:invalid-exposure");
    expectBagRefusal({ phones: [{ ...PHONE, exposure: "public", expose: [] }] }, "fact:invalid-exposure");
    expectBagRefusal({ phones: [{ ...PHONE, exposure: "public", expose: ["contact"] }] }, "fact:invalid-exposure");
    expectBagRefusal(
      { phones: [{ ...PHONE, exposure: "public", expose: ["publicContact", "publicContact"] }] },
      "fact:invalid-exposure",
    );
    // The one shape that must never be accepted: a grant on a fact that is not public.
    expectBagRefusal({ phones: [{ ...PHONE, expose: ["publicContact"] }] }, "fact:unauthorized-exposure");
    expectBagRefusal(
      { phones: [{ ...PHONE, exposure: "internal", expose: ["publicContact"] }] },
      "fact:unauthorized-exposure",
    );
  });

  it("refuses a duplicate ref, a conflicting duplicate fact and a malformed suppression", () => {
    expectBagRefusal({ phones: [PHONE, { ...PHONE, value: "+41449999999" }] }, "fact:duplicate");
    expectBagRefusal({ phones: [PHONE, { ref: "other", value: PHONE.value, exposure: "internal" }] }, "fact:conflicting");
    expectBagRefusal(
      { emails: [{ ref: "a", value: "Box@Example.com", exposure: "internal" }, { ref: "b", value: "box@example.com", exposure: "internal" }] },
      "fact:conflicting",
    );
    expectBagRefusal({ suppress: [`entity:${ENTITY}#main`, `entity:${ENTITY}#main`] }, "fact:duplicate");
    for (const bad of ["main", "en-001", "site:en-001", "", 12]) {
      expectBagRefusal({ suppress: [bad] }, "fact:invalid-suppression");
    }
    expectBagRefusal({ suppress: "site:en-001#main" }, "fact:invalid-suppression");
    const nineSuppressions = Array.from({ length: 9 }, (_unused, index) => `entity:${ENTITY}#line-${index}`);
    expectBagRefusal({ suppress: nineSuppressions }, "fact:too-many-suppressions");
  });
});

describe("additive fact resolution", () => {
  it("inherits an ancestor fact with its declaring owner intact", () => {
    const facts = resolved([
      { level: "entity", id: ENTITY, facts: { phones: [PHONE] } },
      { level: "facet", id: "acme" },
      { level: "site", id: SITE },
    ]);
    expect(facts.phones).toHaveLength(1);
    const fact = facts.phones[0];
    expect(fact?.id).toBe(`entity:${ENTITY}#main`);
    expect(fact?.status).toBe("inherited");
    expect(fact?.owner).toEqual({ level: "entity", id: ENTITY });
    expect(facts.emails).toHaveLength(0);
    expect(facts.suppressed).toHaveLength(0);
  });

  it("adds a local fact beside an inherited one, in level order", () => {
    const facts = resolved([
      { level: "entity", id: ENTITY, facts: { phones: [PHONE] } },
      { level: "facet", id: "acme" },
      { level: "site", id: SITE, facts: { phones: [{ ref: "reception", value: "+41449999999", exposure: "internal" }] } },
    ]);
    expect(facts.phones.map((fact) => fact.id)).toEqual([
      `entity:${ENTITY}#main`,
      `${SITE_BRANCH}#reception`,
    ]);
    expect(facts.phones.map((fact) => fact.status)).toEqual(["inherited", "declared"]);
    // Nothing is merged: two facts stay two facts, each with its own owner.
    expect(facts.phones.map((fact) => fact.value)).toEqual([PHONE.value, "+41449999999"]);
  });

  it("suppresses exactly one inherited fact by id, and keeps the rest", () => {
    const facts = resolved([
      {
        level: "entity",
        id: ENTITY,
        facts: { phones: [{ ref: "switch", value: "+41441111111", exposure: "internal" }, { ref: "main", value: PHONE.value, exposure: "internal" }] },
      },
      { level: "facet", id: "acme" },
      { level: "site", id: SITE, facts: { suppress: [`entity:${ENTITY}#switch`] } },
    ]);
    expect(facts.phones.map((fact) => fact.id)).toEqual([`entity:${ENTITY}#main`]);
    expect(facts.suppressed).toEqual([
      {
        id: `${ENTITY_BRANCH}#switch`,
        suppressedPath: [{ level: "entity", id: ENTITY }],
        by: [
          { level: "entity", id: ENTITY },
          { level: "facet", id: "acme" },
          { level: "site", id: SITE },
        ],
      },
    ]);
  });

  it("suppresses an inherited fact and replaces it with a local one", () => {
    const facts = resolved([
      {
        level: "entity",
        id: ENTITY,
        facts: {
          phones: [{ ref: "main", value: PHONE.value, exposure: "public", expose: ["publicContact"] }],
        },
      },
      { level: "facet", id: "acme" },
      {
        level: "site",
        id: SITE,
        facts: {
          suppress: [`entity:${ENTITY}#main`],
          phones: [{ ref: "main", value: "+41449999999", exposure: "public", expose: ["publicContact"] }],
        },
      },
    ]);
    expect(facts.phones.map((fact) => fact.id)).toEqual([`${SITE_BRANCH}#main`]);
    expect(facts.phones[0]?.status).toBe("declared");
    expect(inspectUnoPublicFacts(facts, "phone").state).toBe("one");
  });

  it("resolves all five levels and keeps the page and representation facts distinct", () => {
    const facts = resolved([
      { level: "entity", id: ENTITY, facts: { emails: [{ ref: "main", value: "a@example.com", exposure: "internal" }] } },
      { level: "facet", id: "acme", facts: { emails: [{ ref: "main", value: "b@example.com", exposure: "internal" }] } },
      { level: "site", id: SITE, facts: { emails: [{ ref: "main", value: "c@example.com", exposure: "internal" }] } },
      { level: "page", id: "contact", facts: { emails: [{ ref: "main", value: "d@example.com", exposure: "internal" }] } },
      { level: "representation", id: "en-001", facts: { emails: [{ ref: "main", value: "e@example.com", exposure: "internal" }] } },
    ]);
    expect(facts.emails.map((fact) => fact.id)).toEqual([
      `entity:${ENTITY}#main`,
      `${FACET_BRANCH}#main`,
      `${SITE_BRANCH}#main`,
      `${PAGE_BRANCH}#main`,
      `${PAGE_BRANCH}/representation:en-001#main`,
    ]);
    expect(facts.emails.map((fact) => fact.status)).toEqual([
      "inherited",
      "inherited",
      "inherited",
      "inherited",
      "declared",
    ]);
  });

  it("refuses a suppression that reaches its own level, a descendant or nothing", () => {
    // A level cannot suppress the fact it declares itself.
    expectResolutionRefusal(
      [
        { level: "entity", id: ENTITY },
        { level: "facet", id: "acme" },
        { level: "site", id: SITE, facts: { suppress: [`${SITE_BRANCH}#main`], phones: [PHONE] } },
      ],
      "fact:invalid-suppression",
    );
    // Nor can it name a fact from a level at or below its own: a descendant does not exist yet, so the reference is
    // structurally invalid rather than merely unknown.
    expectResolutionRefusal(
      [{ level: "entity", id: ENTITY, facts: { suppress: [`${SITE_BRANCH}#main`] } }],
      "fact:invalid-suppression",
    );
    // A suppression of a fact nobody declared is refused: silently doing nothing would leave it published.
    expectResolutionRefusal(
      [
        { level: "entity", id: ENTITY, facts: { phones: [PHONE] } },
        { level: "facet", id: "acme" },
        { level: "site", id: SITE, facts: { suppress: [`entity:${ENTITY}#absent`] } },
      ],
      "fact:unknown-suppression",
    );
  });

  it("refuses an ancestry that is empty, out of order, over-deep or malformed", () => {
    expectResolutionRefusal([], "fact:invalid-ancestry");
    expectResolutionRefusal(undefined, "fact:invalid-ancestry");
    expectResolutionRefusal("entity", "fact:invalid-ancestry");
    expectResolutionRefusal([{ level: "site", id: SITE }], "fact:invalid-ancestry");
    // A chain that skips a level is not a path: the levels are positional, exactly as the scalar contract requires.
    expectResolutionRefusal(
      [
        { level: "entity", id: ENTITY },
        { level: "site", id: SITE },
      ],
      "fact:invalid-ancestry",
    );
    expectResolutionRefusal(
      [
        { level: "entity", id: ENTITY },
        { level: "entity", id: ENTITY },
      ],
      "fact:invalid-ancestry",
    );
    expectResolutionRefusal(
      [
        { level: "entity", id: ENTITY },
        { level: "facet", id: "acme" },
        { level: "site", id: SITE },
        { level: "page", id: "p" },
        { level: "representation", id: "en-001" },
        { level: "representation", id: "en-001" },
      ],
      "fact:invalid-ancestry",
    );
    expectResolutionRefusal([{ level: "entity", id: "not-an-entity" }], "fact:invalid-id");
    expectResolutionRefusal([{ level: "entity", id: ENTITY, extra: 1 }], "fact:invalid-ancestry");
    expectResolutionRefusal([{ level: "entity", id: ENTITY, properties: {} }], "fact:invalid-ancestry");
    expectResolutionRefusal(
      [
        { level: "entity", id: ENTITY },
        { level: "facet", id: "acme" },
        { level: "site", id: SITE },
        { level: "page", id: "contact" },
        { level: "representation", id: "EN-001" },
      ],
      "fact:invalid-id",
    );
  });

  it("propagates a nested bag refusal", () => {
    expectResolutionRefusal(
      [
        { level: "entity", id: ENTITY },
        { level: "facet", id: "acme" },
        { level: "site", id: SITE, facts: { phones: [{ ref: "main", value: "4144" }] } },
      ],
      "fact:invalid-phone",
    );
  });

  it("bounds the effective phone set to eight", () => {
    const eight = Array.from({ length: 8 }, (_unused, index) => ({
      ref: `line-${index}`,
      value: `+4144123456${index}`,
      exposure: "internal" as const,
    }));
    expect(resolved([{ level: "entity", id: ENTITY, facts: { phones: eight } }]).phones).toHaveLength(8);
    // Eight inherited plus one local is nine effective facts, which the contract refuses.
    expectResolutionRefusal(
      [
        { level: "entity", id: ENTITY, facts: { phones: eight } },
        { level: "facet", id: "acme" },
        { level: "site", id: SITE, facts: { phones: [{ ref: "extra", value: "+41440000000", exposure: "internal" }] } },
      ],
      "fact:too-many-facts",
    );
    // Suppressing one inherited fact makes room again: the bound is on the effective set, not on who declared what.
    expect(
      resolved([
        { level: "entity", id: ENTITY, facts: { phones: eight } },
        { level: "facet", id: "acme" },
        {
          level: "site",
          id: SITE,
          facts: {
            suppress: [`entity:${ENTITY}#line-0`],
            phones: [{ ref: "extra", value: "+41440000000", exposure: "internal" }],
          },
        },
      ]).phones,
    ).toHaveLength(8);
  });

  it("is deterministic and deeply frozen", () => {
    const ancestry = [
      { level: "entity", id: ENTITY, facts: { phones: [PHONE] } },
      { level: "facet", id: "acme" },
      { level: "site", id: SITE, facts: { emails: [{ ref: "main", value: "a@example.com", exposure: "internal" }] } },
    ];
    const first = resolved(ancestry);
    const second = resolved(ancestry);
    expect(JSON.stringify(first)).toBe(JSON.stringify(second));
    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.isFrozen(first.phones)).toBe(true);
    expect(Object.isFrozen(first.phones[0])).toBe(true);
    expect(Object.isFrozen(first.phones[0]?.owner)).toBe(true);
    // Resolving twice never hands back caller data: the declaration object is not the result.
    expect(first.phones[0]).not.toBe(PHONE);
  });
});

describe("public fact inspection", () => {
  it("reports none when nothing is public, and ignores a public fact with no surface grant", () => {
    const facts = resolved([
      { level: "entity", id: ENTITY, facts: { phones: [{ ...PHONE, exposure: "public" }] } },
    ]);
    expect(inspectUnoPublicFacts(facts, "phone")).toEqual({ state: "none" });
    expect(inspectUnoPublicFacts(facts, "email")).toEqual({ state: "none" });
  });

  it("reports exactly one public fact, and never picks between two", () => {
    const single = resolved([
      { level: "entity", id: ENTITY, facts: { phones: [{ ...PHONE, exposure: "public", expose: ["publicContact"] }] } },
    ]);
    const one = inspectUnoPublicFacts(single, "phone");
    expect(one.state).toBe("one");
    if (one.state !== "one") return;
    expect(one.fact.id).toBe(`entity:${ENTITY}#main`);

    // Two public phones are two public phones: the inspector reports them and refuses to choose.
    const many = resolved([
      {
        level: "entity",
        id: ENTITY,
        facts: { phones: [{ ...PHONE, exposure: "public", expose: ["publicContact"] }] },
      },
      {
        level: "facet",
        id: "acme",
        facts: {
          phones: [{ ref: "second", value: "+41449999999", exposure: "public", expose: ["publicContact"] }],
        },
      },
    ]);
    const ambiguous = inspectUnoPublicFacts(many, "phone");
    expect(ambiguous.state).toBe("many");
    if (ambiguous.state !== "many") return;
    expect(ambiguous.facts.map((fact) => fact.id)).toEqual([`entity:${ENTITY}#main`, `${FACET_BRANCH}#second`]);
  });

  it("answers none for a malformed set rather than throwing", () => {
    expect(inspectUnoPublicFacts(null as never, "phone")).toEqual({ state: "none" });
    expect(inspectUnoPublicFacts({} as never, "email")).toEqual({ state: "none" });
  });
});

describe("the value projection", () => {
  it("keeps one entry per fact, in resolution order", () => {
    const facts = resolved([
      { level: "entity", id: ENTITY, facts: { phones: [PHONE] } },
      {
        level: "facet",
        id: "acme",
        facts: {
          phones: [{ ref: "second", value: "+41449999999", exposure: "internal" }],
          emails: [{ ref: "main", value: "a@example.com", exposure: "internal" }],
        },
      },
    ]);
    // Two facts stay two entries, in resolution order: the projection never merges them.
    expect(projectUnoFactValues(facts)).toEqual({
      phones: [PHONE.value, "+41449999999"],
      emails: ["a@example.com"],
    });
    expect(Object.isFrozen(projectUnoFactValues(facts))).toBe(true);
  });

  it("answers empty lists for a malformed set", () => {
    expect(projectUnoFactValues(undefined as never)).toEqual({ phones: [], emails: [] });
  });
});

describe("scalar compatibility", () => {
  /** One contiguous scalar chain, so an adoption test states only what it authors. */
  function scalarChain(entityProperties?: unknown, siteProperties?: unknown) {
    const entries: UnoPropertyAncestryEntry[] = [
      { level: "entity", id: ENTITY, ...(entityProperties === undefined ? {} : { properties: entityProperties }) },
      { level: "facet", id: "acme" },
      { level: "site", id: SITE, ...(siteProperties === undefined ? {} : { properties: siteProperties }) },
    ];
    const result = resolveUnoProperties(entries);
    expect(result.accepted, result.accepted ? "" : result.reason).toBe(true);
    if (!result.accepted) throw new Error(result.reason);
    return result.resolved;
  }

  it("normalises a legacy display number and nothing else", () => {
    for (const good of ["+41441234567", "+41 44 123 45 67", "+41.44.123.45.67", "+41(44)123-45-67"]) {
      expect(canonicaliseLegacyPhone(good), good).toBe("+41441234567");
    }
    for (const bad of [
      "044 123 45 67",
      "+41 44 123 45 67 ext 12",
      "tel:+41441234567",
      "++41441234567",
      "+41 44 123 45 67a",
      `+${"9".repeat(20)}`,
      "",
      null,
    ]) {
      expect(canonicaliseLegacyPhone(bad), String(bad)).toBeNull();
    }
  });

  it("adopts the scalar resolution with its origin, exposure and canonical value", () => {
    const resolution = scalarChain(undefined, {
      "contact.phone": { value: "+41 44 123 45 67", public: true, expose: ["publicContact"] },
      "contact.email": { value: "hello@example.com", public: true, expose: ["publicContact"] },
      "brand.name": { value: "Foundation Uno" },
    });
    const adoption = adoptUnoScalarProperties(resolution, SITE_PATH);
    expect(adoption.accepted).toBe(true);
    if (!adoption.accepted) return;

    expect(adoption.resolved.phones).toEqual([
      {
        id: `${SITE_BRANCH}#contact-phone`,
        kind: "phone",
        ref: "contact-phone",
        status: "declared",
        value: "+41441234567",
        exposure: "public",
        expose: ["publicContact"],
        path: [
          { level: "entity", id: ENTITY },
          { level: "facet", id: "acme" },
          { level: "site", id: SITE },
        ],
        owner: { level: "site", id: SITE },
      },
    ]);
    expect(adoption.resolved.emails.map((fact) => fact.id)).toEqual([`${SITE_BRANCH}#contact-email`]);
    expect(adoption.adopted.map((note) => note.propertyKey)).toEqual(["contact.phone", "contact.email"]);
    expect(adoption.unadopted).toEqual([]);
    // The scalar keys with no governed kind are simply outside this bridge's scope, so the fact set stays exact.
    expect(inspectUnoPublicFacts(adoption.resolved, "phone").state).toBe("one");
  });

  it("keeps a public fact without a surface grant out of every public surface", () => {
    const adoption = adoptUnoScalarProperties(
      scalarChain(undefined, { "contact.phone": { value: "+41441234567", public: true } }),
      SITE_PATH,
    );
    expect(adoption.accepted).toBe(true);
    if (!adoption.accepted) return;
    expect(adoption.resolved.phones[0]?.exposure).toBe("public");
    expect(adoption.resolved.phones[0]?.expose).toBeUndefined();
    expect(inspectUnoPublicFacts(adoption.resolved, "phone")).toEqual({ state: "none" });
  });

  it("adopts an inherited scalar with the declaring owner, and keeps an internal fact internal", () => {
    const adoption = adoptUnoScalarProperties(
      scalarChain({ "contact.phone": { value: "+41441111111" } }, { "contact.email": { value: "a@example.com" } }),
      SITE_PATH,
    );
    expect(adoption.accepted).toBe(true);
    if (!adoption.accepted) return;
    expect(adoption.resolved.phones[0]?.status).toBe("inherited");
    expect(adoption.resolved.phones[0]?.owner).toEqual({ level: "entity", id: ENTITY });
    expect(adoption.resolved.phones[0]?.exposure).toBe("internal");
    expect(adoption.resolved.emails[0]?.status).toBe("declared");
  });

  it("adopts nothing from a suppressed or absent scalar fact", () => {
    const adoption = adoptUnoScalarProperties(
      scalarChain({ "contact.phone": { value: "+41441111111" } }, { "contact.phone": { value: null } }),
      SITE_PATH,
    );
    expect(adoption.accepted).toBe(true);
    if (!adoption.accepted) return;
    expect(adoption.resolved.phones).toEqual([]);
    expect(adoption.adopted).toEqual([]);
  });

  it("reports a scalar value it cannot restate instead of inventing one", () => {
    const adoption = adoptUnoScalarProperties(
      scalarChain(undefined, {
        "contact.phone": { value: "044 123 45 67" },
        "contact.email": { value: "not-an-address" },
      }),
      SITE_PATH,
    );
    expect(adoption.accepted).toBe(true);
    if (!adoption.accepted) return;
    expect(adoption.resolved.phones).toEqual([]);
    expect(adoption.resolved.emails).toEqual([]);
    expect(adoption.unadopted).toEqual([
      { propertyKey: "contact.phone", reason: "fact:invalid-phone" },
      { propertyKey: "contact.email", reason: "fact:invalid-email" },
    ]);
  });

  it("refuses a value that is not a scalar resolution", () => {
    expect(adoptUnoScalarProperties(null as never, SITE_PATH)).toEqual({ accepted: false, reason: "fact:invalid-bag" });
    expect(adoptUnoScalarProperties({} as never, SITE_PATH)).toEqual({ accepted: false, reason: "fact:invalid-bag" });
  });

  it("is not equivalent to additive resolution, and says so by resolving differently", () => {
    const entityPublic = { value: "+41441111111", public: true, expose: ["publicContact"] as const };
    const sitePublic = { value: "+41442222222", public: true, expose: ["publicContact"] as const };

    // The scalar cascade answers with the nearest declaration only: one phone, the Site's.
    const scalar = scalarChain({ "contact.phone": entityPublic }, { "contact.phone": sitePublic });
    const adopted = adoptUnoScalarProperties(scalar, SITE_PATH);
    expect(adopted.accepted).toBe(true);
    if (!adopted.accepted) return;
    expect(adopted.resolved.phones.map((fact) => fact.id)).toEqual([`${SITE_BRANCH}#contact-phone`]);
    expect(inspectUnoPublicFacts(adopted.resolved, "phone").state).toBe("one");

    // The governed contract, given the same two declarations as facts, keeps both: additive, not nearest-wins.
    const governed = resolved([
      {
        level: "entity",
        id: ENTITY,
        facts: { phones: [{ ...PHONE, value: "+41441111111", exposure: "public", expose: ["publicContact"] }] },
      },
      { level: "facet", id: "acme" },
      {
        level: "site",
        id: SITE,
        facts: { phones: [{ ref: "main", value: "+41442222222", exposure: "public", expose: ["publicContact"] }] },
      },
    ]);
    expect(governed.phones.map((fact) => fact.id)).toEqual([`entity:${ENTITY}#main`, `${SITE_BRANCH}#main`]);
    expect(inspectUnoPublicFacts(governed, "phone").state).toBe("many");

    // The two mechanisms therefore disagree on the same authored data, which is exactly why adoption restates a
    // *result* rather than converting declarations: the migration may not silently change what an installation publishes.
    expect(adopted.resolved.phones).toHaveLength(1);
    expect(governed.phones).toHaveLength(2);
  });
});
