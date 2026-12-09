/**
 * The media route's authority is the request's own authority (`UNO-WO-091`, installed media).
 *
 * `U06_SERVED` proved a real defect from both sides: a Page answered `200` while the three locators it had just emitted answered `404`, and the same
 * locators answered `200` once a trusted forwarded pair was supplied. The cause was that this route read its authority from `request.url` — the socket
 * — while the rest of the product reads the request's `host` header. Behind an edge those differ by design, and in a clean room the socket names
 * `127.0.0.1:<port>`, so every locator resolved against an authority the installation does not bind.
 *
 * This calls the real route against the committed deployment, so the authority, the occurrence lookup and the confined file read are all exercised.
 */
import { describe, expect, it } from "vitest";

import { GET, HEAD } from "../../src/app/uno-media/[...segments]/route";

const AUTHORITY = "uno-starter.example";
const PLATE = ["en-001", "components", "0"];

/** The route's params, as the router hands them over. */
const params = (segments: readonly string[]) => ({ params: Promise.resolve({ segments }) });

/** One request whose `host` header names the authority it arrived on, and whose URL names the socket — the real shape of a direct request. */
const request = (path: string, headers: Record<string, string> = { host: AUTHORITY }, method = "GET") =>
  new Request(`http://127.0.0.1:3000${path}`, { method, headers });

describe("the media route resolves the authority the request arrived on", () => {
  it("serves the declared plate when the request names the declared authority", async () => {
    const response = await GET(request("/uno-media/en-001/components/0"), params(PLATE));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(0);
  });

  it("answers HEAD from the same authorisation with no body and the authorised length", async () => {
    const response = await HEAD(request("/uno-media/en-001/components/0", { host: AUTHORITY }, "HEAD"), params(PLATE));
    expect(response.status).toBe(200);
    expect(Number(response.headers.get("content-length"))).toBeGreaterThan(0);
    expect((await response.arrayBuffer()).byteLength).toBe(0);
  });

  it("refuses an authority the installation does not bind", async () => {
    const response = await GET(request("/uno-media/en-001/components/0", { host: "wrong.example" }), params(PLATE));
    expect(response.status).toBe(404);
  });

  it("refuses a forged forwarded authority when no proxy is proved", async () => {
    const response = await GET(
      request("/uno-media/en-001/components/0", { host: "wrong.example", "x-forwarded-host": AUTHORITY, "x-forwarded-proto": "https" }),
      params(PLATE),
    );
    expect(response.status).toBe(404);
  });

  it("refuses an occurrence the Page does not declare, and a malformed locator", async () => {
    expect((await GET(request("/uno-media/en-001/components/9"), params(["en-001", "components", "9"]))).status).toBe(404);
    expect((await GET(request("/uno-media/en-001"), params(["en-001"]))).status).toBe(404);
    expect((await GET(request("/uno-media/en-001/components/zero"), params(["en-001", "components", "zero"]))).status).toBe(404);
  });
});
