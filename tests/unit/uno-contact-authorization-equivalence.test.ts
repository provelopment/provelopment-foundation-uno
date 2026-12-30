/**
 * `C1`: render and submission authorization are one policy.
 *
 * The two entry points must agree on eligibility for every combination of the facts they are given, or a Page can present a
 * form it will refuse, or hide a form it would accept. This suite enumerates the whole grid rather than sampling it, and it
 * separately proves that a claim never widens eligibility: a mismatched claim is refused even when the Page is eligible.
 */
import { describe, expect, it } from "vitest";

import {
  authorizeUnoContactRender,
  authorizeUnoContactSubmission,
  type UnoContactEnablement,
  type UnoContactFormDeclaration,
  type UnoContactPublicationFacts,
} from "../../src/core/contact/uno-contact-authorization";

/** The complete proved identity one enquiry is authorised for. */
const publication = (overrides: Partial<UnoContactPublicationFacts> = {}): UnoContactPublicationFacts => ({
  served: true,
  public: true,
  entityId: "e_7a3knkx60eacyhca7a0cr1k6e1",
  facetId: "foundation",
  siteId: "main",
  pageId: "contact",
  routePath: "/en-001/contact",
  localeTag: "en-001",
  publicationState: "published",
  ...overrides,
});

const declaration = (overrides: Partial<UnoContactFormDeclaration> = {}): UnoContactFormDeclaration => ({
  declared: true,
  formRef: "contact-form",
  ...overrides,
});

const enablement = (overrides: Partial<UnoContactEnablement> = {}): UnoContactEnablement => ({
  site: "enabled",
  form: "enabled",
  placement: "authorized",
  transport: "provider",
  delivery: "configured",
  contract: "compatible",
  ...overrides,
});

describe("the shared eligibility grid", () => {
  it("allows render exactly when it allows a matching submission", () => {
    const booleans = [true, false] as const;
    const sites = ["enabled", "disabled", "undeclared"] as const;
    const forms = ["enabled", "disabled", "undeclared"] as const;
    const placements = ["authorized", "unauthorized", "undeclared"] as const;
    const transports = ["provider", "offline", "none"] as const;
    const deliveries = ["configured", "invalid"] as const;
    // `R2`: whether the selected adapter can carry the declared contract is now part of the same chain, so it is part of the
    // same grid: 1,296 combinations become 2,592 and the two entry points still agree in every one.
    const contracts = ["compatible", "incompatible"] as const;

    let cases = 0;
    for (const served of booleans) {
      for (const isPublic of booleans) {
        for (const declared of booleans) {
          for (const site of sites) {
            for (const form of forms) {
              for (const placement of placements) {
                for (const transport of transports) {
                  for (const delivery of deliveries) {
                    for (const contract of contracts) {
                    cases += 1;
                    const proved = publication({ served, public: isPublic });
                    const declaredForm = declaration({ declared, formRef: declared ? "contact-form" : null });
                    const authored = enablement({ site, form, placement, transport, delivery, contract });

                    const render = authorizeUnoContactRender({
                      publication: proved,
                      declaration: declaredForm,
                      enablement: authored,
                    });
                    const submit = authorizeUnoContactSubmission({
                      publication: proved,
                      declaration: declaredForm,
                      enablement: authored,
                      submission: {
                        formRef: declared ? "contact-form" : null,
                        page: proved.routePath,
                        siteId: proved.siteId,
                      },
                    });
                    const label = JSON.stringify({ served, isPublic, declared, site, form, placement, transport, delivery, contract });
                    expect(render.kind, label).toBe(submit.kind);
                    if (render.kind === "refused" && submit.kind === "refused") {
                      expect(render.reason, label).toBe(submit.reason);
                      expect(render.outcome, label).toBe(submit.outcome);
                    }
                  }
                  }
                }
              }
            }
          }
        }
      }
    }
    // 2 × 2 × 2 × 3 × 3 × 3 × 3 × 2 × 2: the grid is exhaustive rather than illustrative.
    expect(cases).toBe(2592);
  });

  it("never lets a claim widen eligibility", () => {
    const proved = publication();
    for (const submission of [
      { formRef: "another-form", page: proved.routePath, siteId: proved.siteId },
      { formRef: "contact-form", page: "/en-001", siteId: proved.siteId },
      { formRef: "contact-form", page: proved.routePath, siteId: "other" },
      { formRef: null, page: null, siteId: null },
    ]) {
      const decision = authorizeUnoContactSubmission({
        publication: proved,
        declaration: declaration(),
        enablement: enablement(),
        submission,
      });
      expect(decision.kind, JSON.stringify(submission)).toBe("refused");
    }
  });

  it("hides the form on a Page that is served but not public", () => {
    // The reconciliation `C1` adds: the renderer used to ignore the publication decision, so an unlisted Page could show a
    // form whose every submission would be refused. It now evaluates the same chain.
    const proved = publication({ public: false });
    const render = authorizeUnoContactRender({
      publication: proved,
      declaration: declaration(),
      enablement: enablement(),
    });
    expect(render).toMatchObject({ kind: "refused", outcome: "unauthorized", reason: "contact:publication-unproven" });
  });

  it("hides the form when the private delivery policy cannot deliver", () => {
    // `C2`: a transport with no usable policy has nowhere to send, so the form is not presented as operational.
    for (const delivery of ["invalid"] as const) {
      const proved = publication();
      const render = authorizeUnoContactRender({ publication: proved, declaration: declaration(), enablement: enablement({ delivery }) });
      const submit = authorizeUnoContactSubmission({
        publication: proved,
        declaration: declaration(),
        enablement: enablement({ delivery }),
        submission: { formRef: "contact-form", page: proved.routePath, siteId: proved.siteId },
      });
      expect(render).toMatchObject({ kind: "refused", outcome: "unavailable", reason: "contact:delivery-unconfigured" });
      expect(submit).toMatchObject({ kind: "refused", outcome: "unavailable", reason: "contact:delivery-unconfigured" });
    }
  });

  it("answers a missing transport as unavailable rather than as success", () => {
    const decision = authorizeUnoContactRender({
      publication: publication(),
      declaration: declaration(),
      enablement: enablement({ transport: "none" }),
    });
    expect(decision).toMatchObject({ kind: "refused", outcome: "unavailable", reason: "contact:transport-unavailable" });
  });
});

/**
 * `OWNER-LIVE-07`: the served address of a prefixed Site.
 *
 * A Site mounted under a path prefix is served at `/prefix/en-001/contact`, and its Page is proved at that address. Both entry
 * points compare a submission's claim with *that* value, so the Site-local spelling (`/en-001/contact`) is a mismatch. Before
 * the correction the renderer handed the form the Site-local spelling, which is why every prefixed Contact Page refused its
 * own submission — either as an unproven publication or, once the POST carried the prefix, as another Site's Page.
 */
describe("the served address of a prefixed Site", () => {
  const prefixed = publication({
    facetId: "facet-a",
    siteId: "site-one",
    routePath: "/prefix-1/en-001/contact",
  });

  it("allows render and submission at the address the Page is actually served from", () => {
    const render = authorizeUnoContactRender({ publication: prefixed, declaration: declaration(), enablement: enablement() });
    expect(render).toMatchObject({ kind: "allowed" });
    const submit = authorizeUnoContactSubmission({
      publication: prefixed,
      declaration: declaration(),
      enablement: enablement(),
      submission: { formRef: "contact-form", page: prefixed.routePath, siteId: prefixed.siteId },
    });
    expect(submit).toMatchObject({ kind: "allowed" });
    if (submit.kind !== "allowed") return;
    // The identity an allowed enquiry is bound to carries the addressed route, so the message an operator receives says which
    // Site's Page it came from.
    expect(submit.identity.routePath).toBe("/prefix-1/en-001/contact");
    expect(submit.identity.siteId).toBe("site-one");
  });

  it("refuses the Site-local spelling of the same Page", () => {
    const submit = authorizeUnoContactSubmission({
      publication: prefixed,
      declaration: declaration(),
      enablement: enablement(),
      submission: { formRef: "contact-form", page: "/en-001/contact", siteId: prefixed.siteId },
    });
    expect(submit).toMatchObject({ kind: "refused", outcome: "unauthorized", reason: "contact:page-mismatch" });
  });

  it("refuses a claim that names another Site beside this Page's address", () => {
    const submit = authorizeUnoContactSubmission({
      publication: prefixed,
      declaration: declaration(),
      enablement: enablement(),
      submission: { formRef: "contact-form", page: prefixed.routePath, siteId: "site-two" },
    });
    expect(submit).toMatchObject({ kind: "refused", outcome: "unauthorized", reason: "contact:publication-unproven" });
  });
});

