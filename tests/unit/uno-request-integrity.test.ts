/**
 * `C3`: request integrity at the contact driving boundary.
 *
 * These tests drive the pure decision module only. What they prove is the four facts the endpoint must establish before it
 * reads a byte — media type, trust, host and caller — and, more importantly, what happens when a forwarded header is a lie.
 */
import { describe, expect, it } from "vitest";

import {
  UNO_REQUEST_INTEGRITY_LIMITS,
  UNO_SHARED_CALLER_KEY,
  canonicalizeUnoCallerAddress,
  readUnoCallerIdentity,
  readUnoDeclaredLength,
  readUnoForwardedTrust,
  readUnoJsonMediaType,
  readUnoOrigin,
  readUnoRequestOrigin,
} from "../../src/core/contact/uno-request-integrity";

describe("the media type is compared exactly, never by prefix", () => {
  it("accepts application/json with and without a UTF-8 charset", () => {
    for (const header of [
      "application/json",
      "APPLICATION/JSON",
      " application/json ",
      "application/json; charset=utf-8",
      "application/json;charset=UTF-8",
      'application/json; charset="utf-8"',
      "application/json; charset=utf8",
    ]) {
      expect(readUnoJsonMediaType(header), header).toEqual({ accepted: true });
    }
  });

  it("refuses every JSON-shaped type that is not application/json", () => {
    for (const header of [
      "application/jsonp",
      "application/json-patch+json",
      "application/ld+json",
      "text/json",
      "application/x-www-form-urlencoded",
      "multipart/form-data; boundary=x",
      "application/json; charset=latin1",
      "application/json; charset",
      "application/json; profile=whatever",
      "application/json; charset=utf-8; extra=1",
    ]) {
      expect(readUnoJsonMediaType(header), header).toEqual({ accepted: false, reason: "media-type-unsupported" });
    }
  });

  it("refuses an absent, empty or absurdly long header", () => {
    expect(readUnoJsonMediaType(null)).toEqual({ accepted: false, reason: "media-type-absent" });
    expect(readUnoJsonMediaType("")).toEqual({ accepted: false, reason: "media-type-absent" });
    expect(readUnoJsonMediaType("   ")).toEqual({ accepted: false, reason: "media-type-absent" });
    const long = `application/json; charset=${"x".repeat(UNO_REQUEST_INTEGRITY_LIMITS.mediaTypeChars)}`;
    expect(readUnoJsonMediaType(long)).toEqual({ accepted: false, reason: "media-type-unsupported" });
  });
});

describe("forwarded-header trust is derived from the deployment, never assumed", () => {
  it("trusts the platform flag, and the operator's explicit declaration, and nothing else", () => {
    expect(readUnoForwardedTrust({ VERCEL: "1" })).toEqual({ trust: "platform", reason: "platform" });
    expect(readUnoForwardedTrust({ UNO_TRUST_FORWARDED_HEADERS: "1" })).toEqual({
      trust: "platform",
      reason: "declared",
    });
    expect(readUnoForwardedTrust({})).toEqual({ trust: "untrusted", reason: "default" });
    // A value that is merely present is not a value that means yes.
    expect(readUnoForwardedTrust({ VERCEL: "0" }).trust).toBe("untrusted");
    expect(readUnoForwardedTrust({ UNO_TRUST_FORWARDED_HEADERS: "true" }).trust).toBe("untrusted");
    // The platform flag wins even when the operator switch is also set: it is the stronger evidence.
    expect(readUnoForwardedTrust({ VERCEL: "1", UNO_TRUST_FORWARDED_HEADERS: "1" }).reason).toBe("platform");
  });
});

describe("the request origin is platform-provided only under proved trust", () => {
  it("prefers the forwarded host and scheme on the platform, and falls back to the request's own origin", () => {
    expect(
      readUnoRequestOrigin({
        urlScheme: "http",
        urlHost: "10.0.0.7:3000",
        forwardedHost: "uno.example",
        forwardedProto: "https",
        trust: "platform",
      }),
    ).toEqual({ scheme: "https", host: "uno.example" });

    // No forwarded scheme: the request's own scheme is the only evidence, and the host still stands.
    expect(
      readUnoRequestOrigin({
        urlScheme: "http",
        urlHost: "10.0.0.7:3000",
        forwardedHost: "uno.example",
        forwardedProto: null,
        trust: "platform",
      }),
    ).toEqual({ scheme: "http", host: "uno.example" });

    // A forwarded value that is not a host or not a scheme is ignored rather than carried.
    const forged: readonly (readonly [string | null, string | null])[] = [
      ["not a host/path", "https"],
      ["x".repeat(300), "https"],
      ["uno.example", "ftp"],
      [null, "https"],
    ];
    for (const [forwardedHost, forwardedProto] of forged) {
      expect(
        readUnoRequestOrigin({
          urlScheme: "http",
          urlHost: "uno.example",
          forwardedHost,
          forwardedProto,
          trust: "platform",
        }),
      ).toEqual({ scheme: "http", host: "uno.example" });
    }
  });

  it("ignores a forged forwarded origin entirely without proved trust", () => {
    for (const forwardedHost of ["attacker.example", "../../etc/passwd", null]) {
      expect(
        readUnoRequestOrigin({
          urlScheme: "http",
          urlHost: "uno.example",
          forwardedHost,
          forwardedProto: "https",
          trust: "untrusted",
        }),
        String(forwardedHost),
      ).toEqual({ scheme: "http", host: "uno.example" });
    }
  });

  it("answers nothing when the request's own origin is unusable", () => {
    const unusable: readonly (readonly [string, string])[] = [
      ["http", ""],
      ["http", "-bad-"],
      ["http", "a".repeat(300)],
      ["ftp", "uno.example"],
      ["", "uno.example"],
    ];
    for (const [urlScheme, urlHost] of unusable) {
      expect(
        readUnoRequestOrigin({
          urlScheme,
          urlHost,
          forwardedHost: null,
          forwardedProto: null,
          trust: "untrusted",
        }),
        `${urlScheme}://${urlHost}`,
      ).toBeNull();
    }
  });
});

describe("the caller is only attributed when a trusted proxy said who it is", () => {
  it("reads the platform's own headers under proved trust", () => {
    expect(readUnoCallerIdentity({ forwardedFor: "198.51.100.7", realIp: null, trust: "platform" })).toEqual({
      key: "198.51.100.7",
      identified: true,
      source: "forwarded-for",
    });
    expect(readUnoCallerIdentity({ forwardedFor: "203.0.113.9, 10.0.0.1", realIp: null, trust: "platform" })).toEqual({
      key: "203.0.113.9",
      identified: true,
      source: "forwarded-for",
    });
    expect(readUnoCallerIdentity({ forwardedFor: null, realIp: "198.51.100.8", trust: "platform" })).toEqual({
      key: "198.51.100.8",
      identified: true,
      source: "real-ip",
    });
    // An IPv6 literal survives, and a bracketed one is unbracketed.
    expect(readUnoCallerIdentity({ forwardedFor: "[2001:db8::1]", realIp: null, trust: "platform" }).key).toBe(
      "2001:db8::1",
    );
  });

  it("refuses a forwarded value that is not an address literal", () => {
    for (const forwardedFor of ["not-an-ip", "999.1.1.1", "", "  ", "x".repeat(80)]) {
      expect(readUnoCallerIdentity({ forwardedFor, realIp: null, trust: "platform" }), forwardedFor).toEqual({
        key: UNO_SHARED_CALLER_KEY,
        identified: false,
        source: "shared",
      });
    }
    // A later entry that is an address is used only when the first is not.
    expect(readUnoCallerIdentity({ forwardedFor: "unknown, 198.51.100.9", realIp: null, trust: "platform" }).key).toBe(
      "198.51.100.9",
    );
  });

  it("reads no header at all without proved trust, so a rotating forged address buys nothing", () => {
    for (const forwardedFor of ["198.51.100.1", "198.51.100.2", null, "garbage"]) {
      expect(
        readUnoCallerIdentity({ forwardedFor, realIp: "198.51.100.3", trust: "untrusted" }),
        String(forwardedFor),
      ).toEqual({ key: UNO_SHARED_CALLER_KEY, identified: false, source: "shared" });
    }
  });
});

describe("origin agreement compares the whole origin, not only its hostname", () => {
  const request = { scheme: "https" as const, host: "uno.example" };

  it("admits an absent origin and the exact scheme, host and port", () => {
    expect(readUnoOrigin({ origin: null, request })).toBe("absent");
    expect(readUnoOrigin({ origin: "https://uno.example", request })).toBe("agrees");
    expect(readUnoOrigin({ origin: "https://UNO.example", request })).toBe("agrees");
    expect(readUnoOrigin({ origin: "http://127.0.0.1:3000", request: { scheme: "http", host: "127.0.0.1:3000" } })).toBe(
      "agrees",
    );
  });

  it("refuses a downgrade, another port, another host and everything unparseable", () => {
    for (const origin of [
      "https://attacker.example",
      "null",
      "file:///etc/passwd",
      "chrome-extension://abcdef",
      "not a url",
      "",
      "https://uno.example.evil.test",
      // The same hostname on another scheme and on another port is another origin.
      "http://uno.example",
      "https://uno.example:8443",
    ]) {
      expect(readUnoOrigin({ origin, request }), origin).toBe("refused");
    }
  });

  it("accepts the loopback origin a local proof actually runs on", () => {
    const local = { scheme: "http" as const, host: "127.0.0.1:4321" };
    expect(readUnoOrigin({ origin: "http://127.0.0.1:4321", request: local })).toBe("agrees");
    expect(readUnoOrigin({ origin: "http://127.0.0.1:4322", request: local })).toBe("refused");
    expect(readUnoOrigin({ origin: "https://127.0.0.1:4321", request: local })).toBe("refused");
  });
});

describe("the declared length is a hint, bounded and never authoritative", () => {
  it("reads a plain decimal and ignores everything else", () => {
    expect(readUnoDeclaredLength("0")).toBe(0);
    expect(readUnoDeclaredLength("8192")).toBe(8192);
    expect(readUnoDeclaredLength(" 42 ")).toBe(42);
    for (const header of [null, "", "-1", "1e3", "0x10", "12.5", "1234567890123456", "abc"]) {
      expect(readUnoDeclaredLength(header as string | null), String(header)).toBeNull();
    }
  });
});

describe("equivalent address spellings are one caller (`C4`)", () => {
  it("canonicalises every IPv6 form of one address to the same key", () => {
    const forms = [
      "2001:db8::1",
      "2001:DB8::1",
      "2001:0db8:0000:0000:0000:0000:0000:0001",
      "2001:db8:0:0:0:0:0:1",
      "[2001:db8::1]",
      "  2001:db8::1  ",
    ];
    const canonical = forms.map((form) => canonicalizeUnoCallerAddress(form));
    expect(canonical).toEqual(forms.map(() => "2001:db8::1"));
  });

  it("compresses only the longest run and keeps the rest literal", () => {
    expect(canonicalizeUnoCallerAddress("2001:0:0:1:0:0:0:1")).toBe("2001:0:0:1::1");
    expect(canonicalizeUnoCallerAddress("fe80:0:0:0:1:0:0:1")).toBe("fe80::1:0:0:1");
    expect(canonicalizeUnoCallerAddress("::1")).toBe("::1");
    expect(canonicalizeUnoCallerAddress("::")).toBe("::");
    // A single zero group is not compressed, because writing it out is shorter.
    expect(canonicalizeUnoCallerAddress("2001:db8:1:2:3:4:5:0")).toBe("2001:db8:1:2:3:4:5:0");
  });

  it("reads an IPv4-mapped address as the IPv4 address it names", () => {
    expect(canonicalizeUnoCallerAddress("::ffff:198.51.100.7")).toBe("198.51.100.7");
    expect(canonicalizeUnoCallerAddress("0:0:0:0:0:ffff:198.51.100.7")).toBe("198.51.100.7");
    expect(canonicalizeUnoCallerAddress("::ffff:c633:6407")).toBe("198.51.100.7");
  });

  it("refuses what is not an address literal this module can name", () => {
    for (const value of [
      "",
      "   ",
      "not-an-ip",
      "999.1.1.1",
      "198.51.100.007",
      "2001:db8::1%eth0",
      "2001::db8::1",
      "2001:db8:1:2:3:4:5",
      "2001:db8:1:2:3:4:5:6:7",
      "2001:db8:::1",
      "12345::1",
      "x".repeat(80),
      42,
      null,
      undefined,
    ]) {
      expect(canonicalizeUnoCallerAddress(value), String(value)).toBe("");
    }
  });

  it("gives one bucket to every spelling of one caller, and none to a respelling of another", () => {
    expect(readUnoCallerIdentity({ forwardedFor: "2001:DB8::1", realIp: null, trust: "platform" }).key).toBe(
      readUnoCallerIdentity({ forwardedFor: "2001:db8:0:0::1", realIp: null, trust: "platform" }).key,
    );
    expect(readUnoCallerIdentity({ forwardedFor: "2001:db8::1", realIp: null, trust: "platform" }).key).not.toBe(
      readUnoCallerIdentity({ forwardedFor: "2001:db8::2", realIp: null, trust: "platform" }).key,
    );
  });
});

describe("an Origin header is an origin and nothing else (`R1`)", () => {
  const request = { scheme: "https" as const, host: "uno.example" };

  it("refuses a URL that merely starts with this host", () => {
    for (const origin of [
      "https://uno.example/path",
      "https://uno.example/a/b?x=1",
      "https://uno.example?x=1",
      "https://uno.example#fragment",
      "https://user:pass@uno.example",
      "https://user@uno.example",
      "https://uno.example/",
    ]) {
      // A trailing slash is the one shape every browser may send, and it parses to the same origin.
      if (origin === "https://uno.example/") {
        expect(readUnoOrigin({ origin, request }), origin).toBe("agrees");
        continue;
      }
      expect(readUnoOrigin({ origin, request }), origin).toBe("refused");
    }
  });

  it("still admits the bare origin in any case, and a default port", () => {
    expect(readUnoOrigin({ origin: "https://uno.example", request })).toBe("agrees");
    expect(readUnoOrigin({ origin: "https://UNO.EXAMPLE", request })).toBe("agrees");
    expect(readUnoOrigin({ origin: "https://uno.example:443", request })).toBe("agrees");
  });
});
