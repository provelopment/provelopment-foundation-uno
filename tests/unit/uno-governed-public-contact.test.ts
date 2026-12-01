/**
 * `P3`: governed public contact through the whole lifecycle.
 *
 * These suites prove the completed migration rather than the pieces: a real authored manifest is validated, its facts are
 * resolved along the qualified branch, Connect decides what may be published, and the generic application-link mechanism
 * turns a selection into a literal destination. Everything runs on the real contracts — no projection is faked and no
 * destination is written by hand.
 */
import { describe, expect, it } from "vitest";

import { inspectUnoPublicContact, projectUnoPublicContact } from "../../src/application/project-uno-public-contact";
import { resolveUnoPageFacts } from "../../src/application/resolve-uno-page-facts";
import { createUnoApplicationLinkResolvers, UNO_APPLICATION_KEYS } from "../../src/composition/uno-application-links";
import { primaryPublicContactHref } from "../../src/connect";
import {
  isAdmissibleApplicationHref,
  resolveUnoApplicationLinks,
  type UnoApplicationLinkDeclarations,
} from "../../src/core/links/uno-application-link";
import { readUnoPageDocument } from "../../src/core/page-document";
import { validateUnoManifestGraph } from "../../src/core/efs/manifest-graph";

const ENTITY = "e_7a3knkx60eacyhca7a0cr1k6e1";
const SITE = "main";
const REF = "https://example.test/en-001";

/** One authored Page with a Markdown source, so the graph accepts it. */
function page(id: string, extra: Record<string, unknown> = {}) {
  return {
    id,
    route: id === "home" ? ["home"] : [id],
    publication: "published",
    representations: [
      {
        locale: "en-001",
        sources: [{ kind: "markdown", path: `deployment/efs/content/${id}.en-001.md` }],
        ...(extra["representation"] as Record<string, unknown> | undefined),
      },
    ],
    ...(extra["page"] as Record<string, unknown> | undefined),
  };
}

/** One Site holding one Page, with whatever facts the case declares. */
function siteOf(site: Record<string, unknown> = {}, pages: unknown[] = [page("home")]) {
  return {
    id: SITE,
    locales: { supportedLocales: ["en-001"], defaultLocale: "en-001" },
    pages,
    ...site,
  };
}

/** One whole manifest: one Entity, one Facet, one Site. */
function manifestOf(options: {
  readonly entity?: Record<string, unknown>;
  readonly facet?: Record<string, unknown>;
  readonly site?: Record<string, unknown>;
  readonly pages?: unknown[];
}): Record<string, unknown> {
  return {
    entities: [
      {
        id: ENTITY,
        facets: [
          { id: "foundation", sites: [siteOf(options.site ?? {}, options.pages ?? [page("home")])], ...(options.facet ?? {}) },
        ],
        ...(options.entity ?? {}),
      },
    ],
  };
}

/** A public telephone fact, published on `publicContact`. */
const PUBLIC_PHONE = (ref: string, value: string, extra: Record<string, unknown> = {}) => ({
  ref,
  value,
  exposure: "public",
  expose: ["publicContact"],
  ...extra,
});

/** A public mailbox fact, published on `publicContact`. */
const PUBLIC_EMAIL = (ref: string, value: string, extra: Record<string, unknown> = {}) => ({
  ref,
  value,
  exposure: "public",
  expose: ["publicContact"],
  ...extra,
});

/** Project one manifest for one Page and locale. */
function project(
  manifest: unknown,
  overrides: Partial<{ pageId: string; localeTag: string; publicationPublic: boolean }> = {},
) {
  return projectUnoPublicContact({
    manifest,
    facetId: "foundation",
    siteId: SITE,
    pageId: overrides.pageId ?? "home",
    localeTag: overrides.localeTag ?? "en-001",
    host: "example.test",
    canonicalUrl: REF,
    publicationPublic: overrides.publicationPublic ?? true,
  });
}

/** The projection input for one manifest and Page, so the inspection can be asserted directly. */
function projectionInput(manifest: unknown) {
  return {
    manifest,
    facetId: "foundation",
    siteId: SITE,
    pageId: "home",
    localeTag: "en-001",
    host: "example.test",
    canonicalUrl: REF,
    publicationPublic: true,
  };
}

/** Resolve declarations through the resolvers this build composes. */
function links(manifest: unknown, declarations: UnoApplicationLinkDeclarations) {
  return resolveUnoApplicationLinks(declarations, createUnoApplicationLinkResolvers({ publicContact: project(manifest) }));
}

describe("five-level governed public contact", () => {
  it("projects facts inherited from all five ownership levels, each with its own identity", () => {
    const manifest = manifestOf({
      entity: { facts: { phones: [PUBLIC_PHONE("switchboard", "+41441111111")], emails: [PUBLIC_EMAIL("hello", "hello@example.com")] } },
      facet: { facts: { phones: [PUBLIC_PHONE("reception", "+41442222222")] } },
      site: { facts: { phones: [PUBLIC_PHONE("desk", "+41443333333")] } },
      pages: [
        page("home", {
          page: { facts: { emails: [PUBLIC_EMAIL("home", "home@example.com")] } },
          representation: { facts: { phones: [PUBLIC_PHONE("local", "+41444444444", { extension: "12" })] } },
        }),
      ],
    });

    const projection = project(manifest);
    expect(projection.kind).toBe("available");
    if (projection.kind !== "available") return;

    // Entity → Facet → Site → representation for the phone, Entity → Page for the mailbox: additive, in level order.
    expect(projection.methods.map((method) => method.href)).toEqual([
      "tel:+41441111111",
      "tel:+41442222222",
      "tel:+41443333333",
      "tel:+41444444444;ext=12",
      "mailto:hello@example.com",
      "mailto:home@example.com",
    ]);
    expect(projection.methods.map((method) => method.origin?.level)).toEqual([
      "entity",
      "facet",
      "site",
      "representation",
      "entity",
      "page",
    ]);
    // The extension reached the destination as the registered parameter, and stayed a separate field.
    expect(projection.methods[3]?.extension).toBe("12");
    expect(projection.methods[3]?.factId).toBe(
      `entity:${ENTITY}/facet:foundation/site:main/page:home/representation:en-001#local`,
    );
    // Both channels hold several eligible facts, so neither has a single destination.
    expect(projection.ambiguous).toEqual(["email", "telephone"]);
    expect(primaryPublicContactHref(projection, "telephone")).toBeNull();
    expect(primaryPublicContactHref(projection, "email")).toBeNull();
  });

  it("keeps a suppressed fact out and still publishes the rest", () => {
    const manifest = manifestOf({
      entity: { facts: { phones: [PUBLIC_PHONE("switchboard", "+41441111111")] } },
      site: { facts: { suppress: [`entity:${ENTITY}#switchboard`], phones: [PUBLIC_PHONE("desk", "+41443333333")] } },
    });
    const projection = project(manifest);
    expect(projection.kind).toBe("available");
    if (projection.kind !== "available") return;
    expect(projection.methods.map((method) => method.href)).toEqual(["tel:+41443333333"]);
    expect(projection.ambiguous).toEqual([]);
    expect(primaryPublicContactHref(projection, "telephone")).toBe("tel:+41443333333");
  });

  it("publishes nothing when every fact is withdrawn, and says so internally", () => {
    const manifest = manifestOf({
      entity: { facts: { phones: [PUBLIC_PHONE("switchboard", "+41441111111")], emails: [PUBLIC_EMAIL("hello", "hello@example.com")] } },
      site: {
        facts: { suppress: [`entity:${ENTITY}#switchboard`, `entity:${ENTITY}#hello`] },
      },
    });
    expect(project(manifest)).toEqual({ kind: "absent", reason: "not-declared" });

    // Internally the state is not "absent": the branch authored facts and withdrew them, and the provenance survives.
    const validated = validateUnoManifestGraph(manifest);
    expect(validated.accepted).toBe(true);
    if (!validated.accepted) return;
    const resolved = resolveUnoPageFacts({
      graph: validated.graph,
      identity: { entityId: ENTITY, facetId: "foundation", siteId: SITE, pageId: "home", localeTag: "en-001" },
    });
    expect(resolved.kind).toBe("withdrawn");
    if (resolved.kind !== "withdrawn") return;
    const withdrawn = resolved.withdrawals.filter((entry) => entry.source === "governed");
    expect(withdrawn).toHaveLength(2);
    expect(withdrawn.map((entry) => (entry.source === "governed" ? entry.factId : "")).sort()).toEqual(
      [`entity:${ENTITY}#hello`, `entity:${ENTITY}#switchboard`].sort(),
    );
  });

  it("publishes only what is public and granted, never an internal fact", () => {
    const secret = "+41449999999";
    const manifest = manifestOf({
      entity: {
        facts: {
          phones: [PUBLIC_PHONE("reception", "+41441111111"), { ref: "internal", value: secret, exposure: "internal" }],
          emails: [PUBLIC_EMAIL("hello", "hello@example.com"), { ref: "hidden", value: "private@example.com", exposure: "internal" }],
        },
      },
    });
    const projection = project(manifest);
    expect(projection.kind).toBe("available");
    if (projection.kind !== "available") return;
    expect(projection.methods.map((method) => method.href)).toEqual(["tel:+41441111111", "mailto:hello@example.com"]);

    // Nothing internal reaches any surface the renderer can see, in any spelling.
    const rendered = JSON.stringify(projection);


    expect(rendered).not.toContain(secret);
    expect(rendered).not.toContain("private@example.com");
    // And the table the renderer is handed carries only the two authorised destinations.
    const table = links(manifest, {
      email: { key: UNO_APPLICATION_KEYS.publicContactEmail },
      telephone: { key: UNO_APPLICATION_KEYS.publicContactTelephone },
    });
    expect([...table.values()]).toEqual(["mailto:hello@example.com", "tel:+41441111111"]);
    expect([...table.values()].some((href) => href.includes(secret))).toBe(false);
  });
});

describe("explicit selection by qualified fact identity", () => {
  const twoMailboxes = manifestOf({
    entity: { facts: { emails: [PUBLIC_EMAIL("hello", "hello@example.com")] } },
    pages: [page("home", { page: { facts: { emails: [PUBLIC_EMAIL("home", "home@example.com")] } } })],
  });

  it("answers nothing without a selection when a channel holds several eligible facts", () => {
    const projection = project(twoMailboxes);
    expect(projection.kind).toBe("available");
    if (projection.kind !== "available") return;
    expect(projection.ambiguous).toEqual(["email"]);
    expect(primaryPublicContactHref(projection, "email")).toBeNull();

    // No selection: the declaration is inert, exactly as if the capability did not exist.
    const table = links(twoMailboxes, { email: { key: UNO_APPLICATION_KEYS.publicContactEmail } });
    expect(table.size).toBe(0);
  });

  it("selects exactly the fact a declaration names", () => {
    for (const [fact, href] of [
      [`entity:${ENTITY}#hello`, "mailto:hello@example.com"],
      // The Page's own fact is qualified all the way down: the same ref at another tier is another fact.
      [`entity:${ENTITY}/facet:foundation/site:main/page:home#home`, "mailto:home@example.com"],
    ] as const) {
      const table = links(twoMailboxes, { email: { key: UNO_APPLICATION_KEYS.publicContactEmail, fact } });
      expect(table.get("email"), fact).toBe(href);
    }
  });

  it("answers nothing for a selection the projection does not hold", () => {
    for (const fact of [
      `entity:${ENTITY}#absent`,
      `entity:${ENTITY}/facet:foundation/site:main#hello`,
      `entity:${ENTITY}/facet:elsewhere/site:main#hello`,
    ]) {
      const table = links(twoMailboxes, { email: { key: UNO_APPLICATION_KEYS.publicContactEmail, fact } });
      expect(table.size, fact).toBe(0);
    }
  });

  it("resolves both channels together when each holds one fact", () => {
    const manifest = manifestOf({
      entity: {
        facts: {
          phones: [PUBLIC_PHONE("reception", "+41441111111", { extension: "7" })],
          emails: [PUBLIC_EMAIL("hello", "hello@example.com")],
        },
      },
    });
    const table = links(manifest, {
      email: { key: UNO_APPLICATION_KEYS.publicContactEmail },
      call: { key: UNO_APPLICATION_KEYS.publicContactTelephone },
      absent: { key: "public-contact-fax" },
    });
    expect(table.get("email")).toBe("mailto:hello@example.com");
    expect(table.get("call")).toBe("tel:+41441111111;ext=7");
    expect(table.has("absent")).toBe(false);
  });
});

describe("refusals on the public contact surface", () => {
  it("refuses a canonical number that is not a publishable destination", () => {
    // `+1` is valid E.164 syntax and an unusable telephone destination, so Connect reports the declaration as malformed
    // rather than publishing a one-digit number.
    const manifest = manifestOf({ entity: { facts: { phones: [PUBLIC_PHONE("short", "+1")] } } });
    expect(project(manifest)).toEqual({ kind: "unavailable", reason: "malformed" });
    expect(links(manifest, { call: { key: UNO_APPLICATION_KEYS.publicContactTelephone } }).size).toBe(0);
  });

  it("refuses a manifest the graph cannot accept", () => {
    const manifest = manifestOf({
      entity: {
        facts: { phones: [{ ref: "bad", value: "044 123 45 67", exposure: "public", expose: ["publicContact"] }] },
      },
    });
    expect(project(manifest)).toEqual({ kind: "unavailable", reason: "malformed" });
  });

  it("refuses an extension on a mailbox", () => {
    const onEmail = manifestOf({
      entity: { facts: { emails: [PUBLIC_EMAIL("hello", "hello@example.com", { extension: "12" })] } },
    });
    expect(project(onEmail)).toEqual({ kind: "unavailable", reason: "malformed" });
  });

  it("refuses a non-public publication and keeps the destination inert", () => {
    const manifest = manifestOf({ entity: { facts: { emails: [PUBLIC_EMAIL("hello", "hello@example.com")] } } });
    const projection = project(manifest, { publicationPublic: false });
    expect(projection).toEqual({ kind: "unavailable", reason: "unauthorized" });
    expect(
      resolveUnoApplicationLinks(
        { email: { key: UNO_APPLICATION_KEYS.publicContactEmail } },
        createUnoApplicationLinkResolvers({ publicContact: projection }),
      ).size,
    ).toBe(0);
  });

  it("accepts only the closed telephone destination shape at the link boundary", () => {
    for (const href of ["tel:+41441111111", "tel:+41441111111;ext=7"]) {
      expect(isAdmissibleApplicationHref(href), href).toBe(true);
    }
    for (const href of ["tel:+41 44 111 11 11", "tel:+41441111111;ext=7;x=1", "tel:+41441111111,2"]) {
      expect(isAdmissibleApplicationHref(href), href).toBe(false);
    }
  });
});

describe("Site and locale isolation", () => {
  /** Two Sites under one Facet, each with its own Page and its own public fact. */
  const twoSites = {
    entities: [
      {
        id: ENTITY,
        facts: { emails: [PUBLIC_EMAIL("hello", "hello@example.com")] },
        facets: [
          {
            id: "foundation",
            sites: [
              siteOf({ facts: { phones: [PUBLIC_PHONE("desk", "+41441111111")] } }),
              {
                id: "second",
                locales: { supportedLocales: ["en-001", "de-000"], defaultLocale: "en-001" },
                facts: { phones: [PUBLIC_PHONE("desk", "+41442222222")] },
                pages: [
                  {
                    id: "home",
                    route: ["home"],
                    publication: "published",
                    representations: [
                      {
                        locale: "en-001",
                        sources: [{ kind: "markdown", path: "deployment/efs/content/second-home.en-001.md" }],
                      },
                      {
                        locale: "de-000",
                        sources: [{ kind: "markdown", path: "deployment/efs/content/second-home.de-000.md" }],
                        facts: { emails: [PUBLIC_EMAIL("hallo", "hallo@example.com")] },
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };

  /** Project one Site and locale of the two-Site graph. */
  const projectSite = (siteId: string, localeTag: string) =>
    projectUnoPublicContact({
      manifest: twoSites,
      facetId: "foundation",
      siteId,
      pageId: "home",
      localeTag,
      host: "example.test",
      canonicalUrl: REF,
      publicationPublic: true,
    });

  it("never lets one Site's fact answer for another Site", () => {
    const first = projectSite("main", "en-001");
    const second = projectSite("second", "en-001");
    expect(first.kind).toBe("available");
    expect(second.kind).toBe("available");
    if (first.kind !== "available" || second.kind !== "available") return;
    expect(first.methods.map((method) => method.href)).toContain("tel:+41441111111");
    expect(first.methods.map((method) => method.href)).not.toContain("tel:+41442222222");
    expect(second.methods.map((method) => method.href)).toContain("tel:+41442222222");
    expect(second.methods.map((method) => method.href)).not.toContain("tel:+41441111111");
  });

  it("never lets one locale's fact answer for another locale of the same Page", () => {
    const english = projectSite("second", "en-001");
    const german = projectSite("second", "de-000");
    expect(english.kind).toBe("available");
    expect(german.kind).toBe("available");
    if (english.kind !== "available" || german.kind !== "available") return;
    expect(english.methods.map((method) => method.href)).not.toContain("mailto:hallo@example.com");
    expect(german.methods.map((method) => method.href)).toContain("mailto:hallo@example.com");
    // The inherited Site fact still reaches the German branch: that is inheritance, not leakage.
    expect(german.methods.map((method) => method.href)).toContain("tel:+41442222222");
  });
});

describe("the document's fact selection", () => {
  /** One minimal JSON Page document envelope. */
  const envelope = (links: unknown) => ({
    version: 1,
    title: "Contact",
    sections: [{ id: "a", module: "content.heading", props: { text: "Contact", level: 2 } }],
    links,
  });

  it("accepts a well-formed qualified selection and refuses a malformed one", () => {
    const accepted = readUnoPageDocument(
      JSON.stringify(
        envelope({
          email: { reference: "applicationLink", key: "public-contact-email", fact: `entity:${ENTITY}#hello` },
        }),
      ),
    );
    expect(accepted.accepted, accepted.accepted ? "" : accepted.reason).toBe(true);
    if (!accepted.accepted) return;
    expect(accepted.document.links?.["email"]?.fact).toBe(`entity:${ENTITY}#hello`);

    for (const fact of ["hello", "entity:#hello", "site:main#hello", `entity:${ENTITY}#Hello`, 12]) {
      const refused = readUnoPageDocument(
        JSON.stringify(envelope({ email: { reference: "applicationLink", key: "public-contact-email", fact } })),
      );
      expect(refused.accepted, JSON.stringify(fact)).toBe(false);
    }
  });

  it("keeps a declaration without a selection exactly as it was", () => {
    const accepted = readUnoPageDocument(
      JSON.stringify(envelope({ email: { reference: "applicationLink", key: "public-contact-email" } })),
    );
    expect(accepted.accepted).toBe(true);
    if (!accepted.accepted) return;
    expect(accepted.document.links?.["email"]).toEqual({
      reference: "applicationLink",
      key: "public-contact-email",
    });
  });
});

describe("the composed serving facts", () => {
  it("resolves both channels from the committed authority and keeps the form independent of them", async () => {
    // This is the composed seam the route uses: the committed manifest on disk, the same resolvers, the same table.
    const { readUnoServingContactFacts } = await import("../../src/config/uno-serving");
    const facts = readUnoServingContactFacts({
      entityId: "e_7a3knkx60eacyhca7a0cr1k6e1",
      facetId: "foundation",
      siteId: "main",
      host: "uno.provelopment.com",
      canonicalUrl: "https://uno.provelopment.com/en-001",
      publicPage: true,
      routePath: "/en-001",
      pageId: "home",
      localeTag: "en-001",
      sections: [],
      links: {
        email: { key: "public-contact-email" },
        call: { key: "public-contact-telephone" },
      },
    });

    expect(facts.publicContactStatus).toBe("available");
    expect(facts.applicationLinks.get("email")).toBe("mailto:hello@example.com");
    expect(facts.applicationLinks.get("call")).toBe("tel:+41441234567");
    // The public facts enable no form and no transport: that stays an explicit operator declaration, and the shared
    // policy is what the renderer asks.
    expect(facts.formEnabled).toBe(false);
    expect(facts.formAuthorized).toBe(false);
    // The committed starter publishes one fact per channel, so nothing about its public contact is ambiguous.
    expect(facts.publicContactDiagnostics).toEqual([]);
    expect(facts.placement).toBe("undeclared");
    expect(facts.formRef).toBeNull();
  });

  it("answers no application link for a page or locale the authority does not serve", async () => {
    const { readUnoServingContactFacts } = await import("../../src/config/uno-serving");
    const facts = readUnoServingContactFacts({
      entityId: "e_7a3knkx60eacyhca7a0cr1k6e1",
      facetId: "foundation",
      siteId: "main",
      host: "uno.provelopment.com",
      canonicalUrl: "https://uno.provelopment.com/en-001/contact",
      publicPage: true,
      routePath: "/en-001/contact",
      pageId: "contact",
      localeTag: "en-001",
      sections: [],
      links: { email: { key: "public-contact-email" } },
    });
    // The Page does not exist in the committed graph, so the branch publishes nothing and the link stays inert.
    expect(facts.applicationLinks.size).toBe(0);
  });
});

describe("residual governed fact diagnostics", () => {
  /** A scalar phone that the governed contract cannot restate: a national number with no canonical form. */
  const NATIONAL = { value: "044 123 45 67", public: true, expose: ["publicContact"] };
  /** A scalar mailbox the contract can restate. */
  const MAILBOX = { value: "hello@example.com", public: true, expose: ["publicContact"] };

  it("keeps the unadopted diagnostics of a branch with no effective fact left", () => {
    const manifest = manifestOf({ entity: { properties: { "contact.phone": NATIONAL } } });
    expect(project(manifest)).toEqual({ kind: "absent", reason: "not-declared" });
    expect(inspectUnoPublicContact({ ...projectionInput(manifest) }).diagnostics).toEqual([
      { code: "contact-facts-unusable" },
    ]);

    // The internal resolution names the value and the closed reason, and distinguishes this from an empty branch.
    const validated = validateUnoManifestGraph(manifest);
    expect(validated.accepted).toBe(true);
    if (!validated.accepted) return;
    const resolved = resolveUnoPageFacts({
      graph: validated.graph,
      identity: { entityId: ENTITY, facetId: "foundation", siteId: SITE, pageId: "home", localeTag: "en-001" },
    });
    expect(resolved.kind).toBe("unusable");
    if (resolved.kind !== "unusable") return;
    expect(resolved.source).toBe("scalar");
    expect(resolved.unadopted).toEqual([{ propertyKey: "contact.phone", reason: "fact:invalid-phone" }]);
    expect(resolved.withdrawals).toEqual([]);
  });

  it("keeps a withdrawal diagnostic even when another fact remains effective", () => {
    const manifest = manifestOf({
      entity: { properties: { "contact.phone": MAILBOX, "contact.email": MAILBOX } },
      // The Site withdraws the phone by name; the mailbox survives.
      site: { properties: { "contact.phone": { value: null, public: false } } },
    });
    const projection = project(manifest);
    expect(projection.kind).toBe("available");
    if (projection.kind !== "available") return;
    expect(projection.methods.map((method) => method.channel)).toEqual(["email"]);

    const validated = validateUnoManifestGraph(manifest);
    if (!validated.accepted) return;
    const resolved = resolveUnoPageFacts({
      graph: validated.graph,
      identity: { entityId: ENTITY, facetId: "foundation", siteId: SITE, pageId: "home", localeTag: "en-001" },
    });
    expect(resolved.kind).toBe("resolved");
    if (resolved.kind !== "resolved") return;
    expect(resolved.withdrawals).toEqual([{ source: "scalar", propertyKey: "contact.phone", by: { level: "site", id: SITE } }]);
    expect(resolved.unadopted).toEqual([]);
  });

  it("names an ambiguous channel without naming a value", () => {
    const manifest = manifestOf({
      entity: { facts: { emails: [PUBLIC_EMAIL("hello", "hello@example.com")] } },
      pages: [page("home", { page: { facts: { emails: [PUBLIC_EMAIL("home", "home@example.com")] } } })],
    });
    const inspection = inspectUnoPublicContact(projectionInput(manifest));
    expect(inspection.projection.kind).toBe("available");
    expect(inspection.diagnostics).toEqual([{ code: "contact-facts-ambiguous", channels: ["email"] }]);
    // Nothing in the diagnostic can carry a value: it is a code and a channel name.
    const rendered = JSON.stringify(inspection.diagnostics);
    for (const secret of ["hello@example.com", "home@example.com", ENTITY, "#hello"]) {
      expect(rendered).not.toContain(secret);
    }
  });

  it("distinguishes an unexposed fact from no fact at all", () => {
    const unexposed = manifestOf({ entity: { facts: { emails: [{ ref: "hello", value: "hello@example.com", exposure: "public" }] } } });
    expect(inspectUnoPublicContact(projectionInput(unexposed)).diagnostics).toEqual([
      { code: "contact-facts-unexposed" },
    ]);
    const none = manifestOf({});
    expect(inspectUnoPublicContact(projectionInput(none)).diagnostics).toEqual([{ code: "contact-facts-none" }]);
    const withdrawn = manifestOf({
      entity: { facts: { emails: [PUBLIC_EMAIL("hello", "hello@example.com")] } },
      site: { facts: { suppress: [`entity:${ENTITY}#hello`] } },
    });
    expect(inspectUnoPublicContact(projectionInput(withdrawn)).diagnostics).toEqual([
      { code: "contact-facts-withdrawn" },
    ]);
  });
});
