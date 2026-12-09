/**
 * Which authority a per-authority document should answer for (`UNO-WO-028 / R01`).
 *
 * `sitemap.xml` and `robots.txt` name exactly one authority, so a request that arrives through a proved platform proxy must be answered for the
 * authority the visitor asked for — the forwarded one — while an installation with no such proof must never let a caller choose its own authority
 * by writing a header. These are the three answers that rule has, and the malformed value it refuses rather than passing on.
 */
import { describe, expect, it } from "vitest";

import { readUnoForwardedAuthority } from "../../src/core/contact/uno-request-integrity";

describe("the authority a per-authority document answers for", () => {
  it("uses the forwarded authority when the proxy is proved", () => {
    expect(
      readUnoForwardedAuthority({ host: "internal-proxy:8080", forwardedHost: "uno-starter.example", trust: "platform" }),
    ).toBe("uno-starter.example");
  });

  it("keeps the forwarded port, because it is part of the authority", () => {
    expect(
      readUnoForwardedAuthority({ host: "internal-proxy", forwardedHost: "uno-starter.example:8443", trust: "platform" }),
    ).toBe("uno-starter.example:8443");
  });

  it("reads only the first entry of a forwarded chain", () => {
    expect(
      readUnoForwardedAuthority({
        host: "internal-proxy",
        forwardedHost: "uno-starter.example, other.example",
        trust: "platform",
      }),
    ).toBe("uno-starter.example");
  });

  it("ignores a forged forwarded authority when the proxy is not proved", () => {
    // The header is not consulted at all, so a caller cannot name an authority this installation does not answer on.
    expect(
      readUnoForwardedAuthority({ host: "uno-starter.example", forwardedHost: "attacker.example", trust: "untrusted" }),
    ).toBe("uno-starter.example");
  });

  it("refuses a forwarded value that is not host-shaped", () => {
    expect(
      readUnoForwardedAuthority({ host: "uno-starter.example", forwardedHost: "<script>alert(1)</script>", trust: "platform" }),
    ).toBe("uno-starter.example");
  });

  it("refuses an absent or unusable host rather than inventing one", () => {
    expect(readUnoForwardedAuthority({ host: null, forwardedHost: null, trust: "untrusted" })).toBeNull();
    expect(readUnoForwardedAuthority({ host: "   ", forwardedHost: null, trust: "untrusted" })).toBeNull();
    expect(readUnoForwardedAuthority({ host: "not a host", forwardedHost: null, trust: "platform" })).toBeNull();
  });
});
