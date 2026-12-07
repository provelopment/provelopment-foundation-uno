/**
 * Foundation Uno — the optional authored return path (`M1`).
 *
 * WHAT THIS PROVES. One optional shell declaration: a labelled, root-relative document link to the installation's own
 * introduction. Absence keeps every existing declaration byte-for-byte unchanged; a present declaration is either the exact
 * `{href, label}` shape or a refusal of the whole Site entry; and no href form can be laundered into a cross-origin
 * navigation, a query, a fragment or a traversal.
 */
import { describe, expect, it } from "vitest";

import { readUnoReturnLink } from "../../src/core/efs/uno-presentation-shell";
import { validateUnoPresentationConfig } from "../../src/core/efs/uno-presentation";

const LABEL = "Back to Foundation Uno";

/** One presentation file with one Site, whose shell declaration is the argument. */
function presentation(returnLink: unknown): unknown {
  return {
    version: 1,
    sites: [
      {
        site: { facetId: "foundation", siteId: "main" },
        brand: { name: "Foundation Uno", homePage: "home" },
        returnLink,
      },
    ],
  };
}

describe("the optional return path", () => {
  it("stays absent when the Site authored none", () => {
    expect(readUnoReturnLink(undefined)).toBeNull();
    const accepted = validateUnoPresentationConfig(presentation(undefined));
    expect(accepted.accepted).toBe(true);
    if (!accepted.accepted) return;
    expect(accepted.config.sites[0]?.shell.returnLink).toBeNull();
  });

  it("accepts the installation root and a plain prefixed path", () => {
    expect(readUnoReturnLink({ href: "/", label: LABEL })).toEqual({ href: "/", label: LABEL });
    expect(readUnoReturnLink({ href: "/demo-1", label: LABEL })).toEqual({ href: "/demo-1", label: LABEL });
    const accepted = validateUnoPresentationConfig(presentation({ href: "/", label: LABEL }));
    expect(accepted.accepted).toBe(true);
    if (!accepted.accepted) return;
    expect(accepted.config.sites[0]?.shell.returnLink?.href).toBe("/");
  });

  it("refuses every href form that is not the admitted root-relative path", () => {
    for (const href of [
      "",
      "//example.org/x",
      "https://example.org",
      "http://example.org",
      "/a?b=1",
      "/a#frag",
      "/a\\b",
      "/a/%2e%2e/b",
      "/../x",
      "/a/../b",
      "/_private",
      "/UPPER",
      "/a b",
      "/a//b",
      "/a/b/c/d/e/f/g/h/i",
      `/${"a".repeat(200)}`,
    ]) {
      expect(readUnoReturnLink({ href, label: LABEL }), href).toBe("presentation:shell-invalid");
    }
  });

  it("refuses a malformed label, an extra key and a non-object", () => {
    expect(readUnoReturnLink({ href: "/", label: "   " })).toBe("presentation:shell-invalid");
    expect(readUnoReturnLink({ href: "/", label: "a\u0001b" })).toBe("presentation:shell-invalid");
    expect(readUnoReturnLink({ href: "/", label: "x".repeat(200) })).toBe("presentation:shell-invalid");
    expect(readUnoReturnLink({ href: "/", label: LABEL, extra: 1 })).toBe("presentation:shell-invalid");
    expect(readUnoReturnLink({ href: "/" })).toBe("presentation:shell-invalid");
    expect(readUnoReturnLink("/")).toBe("presentation:shell-invalid");
    expect(readUnoReturnLink(["/"])).toBe("presentation:shell-invalid");
  });

  it("refuses the whole Site entry when the declared return path is malformed", () => {
    const refused = validateUnoPresentationConfig(presentation({ href: "//example.org", label: LABEL }));
    expect(refused.accepted).toBe(false);
    if (refused.accepted) return;
    expect(refused.reason).toBe("presentation:shell-invalid");
  });
});
