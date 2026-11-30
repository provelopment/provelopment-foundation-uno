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
  readUnoCallerIdentity,
  readUnoDeclaredLength,
  readUnoForwardedTrust,
  readUnoJsonMediaType,
  readUnoOrigin,
  readUnoRequestHost,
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

describe("the host is platform-provided only under proved trust", () => {
  it("prefers the forwarded host on the platform, and falls back to the request's own host", () => {
    expect(readUnoRequestHost({ urlHost: "10.0.0.7:3000", forwardedHost: "uno.example", trust: "platform" })).toBe(
      "uno.example",
    );
    expect(readUnoRequestHost({ urlHost: "uno.example", forwardedHost: null, trust: "platform" })).toBe("uno.example");
    // A forwarded value that is not a host at all is ignored rather than carried.
    expect(readUnoRequestHost({ urlHost: "uno.example", forwardedHost: "not a host/path", trust: "platform" })).toBe(
      "uno.example",
    );
    expect(readUnoRequestHost({ urlHost: "uno.example", forwardedHost: "x".repeat(300), trust: "platform" })).toBe(
      "uno.example",
    );
  });

  it("ignores a forged forwarded host entirely without proved trust", () => {
    expect(readUnoRequestHost({ urlHost: "uno.example", forwardedHost: "attacker.example", trust: "untrusted" })).toBe(
      "uno.example",
    );
    // The attacker cannot even influence the answer by malforming it.
    expect(readUnoRequestHost({ urlHost: "uno.example", forwardedHost: "../../etc/passwd", trust: "untrusted" })).toBe(
      "uno.example",
    );
  });

  it("answers an empty host when the request's own host is unusable", () => {
    expect(readUnoRequestHost({ urlHost: "", forwardedHost: null, trust: "untrusted" })).toBe("");
    expect(readUnoRequestHost({ urlHost: "-bad-", forwardedHost: null, trust: "untrusted" })).toBe("");
    expect(readUnoRequestHost({ urlHost: "a".repeat(300), forwardedHost: null, trust: "platform" })).toBe("");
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

describe("origin agreement", () => {
  it("admits an absent origin and the exact host, in any case", () => {
    expect(readUnoOrigin({ origin: null, host: "uno.example" })).toBe("absent");
    expect(readUnoOrigin({ origin: "https://uno.example", host: "uno.example" })).toBe("agrees");
    expect(readUnoOrigin({ origin: "http://UNO.example", host: "uno.example" })).toBe("agrees");
    expect(readUnoOrigin({ origin: "http://127.0.0.1:3000", host: "127.0.0.1:3000" })).toBe("agrees");
  });

  it("refuses a foreign host, a null origin, a non-HTTP scheme and an unparseable value", () => {
    for (const origin of [
      "https://attacker.example",
      "null",
      "file:///etc/passwd",
      "chrome-extension://abcdef",
      "not a url",
      "",
      "https://uno.example.evil.test",
      "https://uno.example:8443",
    ]) {
      expect(readUnoOrigin({ origin, host: "uno.example" }), origin).toBe("refused");
    }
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

