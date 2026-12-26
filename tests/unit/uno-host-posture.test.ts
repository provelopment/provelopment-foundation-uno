/**
 * Foundation Uno — hosted posture, independently of origin selection (`UNO-HOST-01A`, ADR-005 runtime items 3–4).
 *
 * WHAT THIS PROVES. The three runtime invariants this step re-verifies rather than changes:
 *
 *  - `T6`: `hosted` stays the **Vercel platform fact**. `UNO_HOSTED` is a safety marker, not an origin selector: it changes no origin and
 *    does not make the product think it is on the platform.
 *  - `T7`: forwarded-header trust is **off by default**, and the hosted marker does not enable it. Only the platform (`VERCEL=1`) or an
 *    operator's explicit, documented declaration (`UNO_TRUST_FORWARDED_HEADERS=1`) trusts them.
 *  - `T8`: both verification-only loopback seams are refused on a hosted instance, so a deployment cannot be pointed at a process on its
 *    own machine — and the same configuration is accepted locally, which is what makes the refusal a property of the marker rather than of
 *    the shape.
 *
 * WHY THE ENVIRONMENT IS SET HERE. These are deployment facts read from the environment; stating them is the only honest way to prove the
 * hosted branch without a hosting platform. Every name is restored afterwards.
 */
import { afterEach, describe, expect, it } from "vitest";

import { resolveUnoAnalyticsForward } from "../../src/adapters/analytics/uno-analytics-forward";
import { resolveUnoContactWebhookConfig } from "../../src/adapters/contact/uno-contact-webhook";
import { readUnoDeployEnvironment } from "../../src/adapters/deploy/uno-deploy-environment";
import { readUnoForwardedTrust } from "../../src/core/contact/uno-request-integrity";

/** Every name these cases state, restored verbatim after each one. */
const NAMES = [
  "VERCEL",
  "VERCEL_ENV",
  "UNO_HOSTED",
  "UNO_CANONICAL_ORIGIN",
  "UNO_TRUST_FORWARDED_HEADERS",
  "UNO_CONTACT_WEBHOOK_URL",
  "UNO_CONTACT_WEBHOOK_HOSTS",
  "UNO_CONTACT_WEBHOOK_TEST_LOOPBACK",
  "UNO_ANALYTICS_FORWARD_URL",
  "UNO_ANALYTICS_FORWARD_HOSTS",
  "UNO_ANALYTICS_TEST_LOOPBACK",
] as const;
const SAVED = new Map<string, string | undefined>(NAMES.map((name) => [name, process.env[name]]));

afterEach(() => {
  for (const name of NAMES) {
    const value = SAVED.get(name);
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

describe("hosted posture", () => {
  it("keeps hosted a platform fact, so `UNO_HOSTED` selects no origin (`T6`)", () => {
    expect(readUnoDeployEnvironment({ UNO_HOSTED: "1" }).hosted).toBe(false);
    expect(readUnoDeployEnvironment({ VERCEL: "1" }).hosted).toBe(true);
    expect(readUnoDeployEnvironment({ VERCEL_ENV: "production" }).hosted).toBe(true);
    // The operator statement is read *beside* `hosted`, never as it: the marker neither sets nor replaces an origin.
    const stated = readUnoDeployEnvironment({ UNO_HOSTED: "1", UNO_CANONICAL_ORIGIN: "https://www.example.org" });
    expect(stated.hosted).toBe(false);
    expect(stated.operator).toBe("https://www.example.org");
  });

  it("keeps forwarded-header trust off by default, and `UNO_HOSTED` does not enable it (`T7`)", () => {
    expect(readUnoForwardedTrust({})).toEqual({ trust: "untrusted", reason: "default" });
    expect(readUnoForwardedTrust({ UNO_HOSTED: "1" })).toEqual({ trust: "untrusted", reason: "default" });
    expect(readUnoForwardedTrust({ VERCEL: "1" })).toEqual({ trust: "platform", reason: "platform" });
    expect(readUnoForwardedTrust({ UNO_TRUST_FORWARDED_HEADERS: "1" })).toEqual({
      trust: "platform",
      reason: "declared",
    });
    // A near-miss value is not the switch: only the exact `1` an operator documents is.
    expect(readUnoForwardedTrust({ UNO_TRUST_FORWARDED_HEADERS: "true" })).toEqual({
      trust: "untrusted",
      reason: "default",
    });
  });

  it("refuses both loopback verification seams on a hosted instance (`T8`)", () => {
    process.env.UNO_CONTACT_WEBHOOK_URL = "http://127.0.0.1:4319/hook";
    process.env.UNO_CONTACT_WEBHOOK_HOSTS = "127.0.0.1";
    process.env.UNO_CONTACT_WEBHOOK_TEST_LOOPBACK = "1";
    process.env.UNO_ANALYTICS_FORWARD_URL = "http://127.0.0.1:4319/collect";
    process.env.UNO_ANALYTICS_FORWARD_HOSTS = "127.0.0.1";
    process.env.UNO_ANALYTICS_TEST_LOOPBACK = "1";
    delete process.env.VERCEL;

    // Locally the seam is what admits the shape, which is why the same configuration is accepted here.
    delete process.env.UNO_HOSTED;
    expect(resolveUnoContactWebhookConfig().status).toBe("configured");
    expect(resolveUnoAnalyticsForward().status).toBe("enabled");

    // Under the hosted marker both refuse it: a deployment cannot be pointed at a process on its own machine.
    process.env.UNO_HOSTED = "1";
    const contact = resolveUnoContactWebhookConfig();
    expect(contact.status).toBe("configuration-invalid");
    expect(contact.reason ?? "").toMatch(/^destination:/u);
    expect(resolveUnoAnalyticsForward()).toEqual({
      status: "configuration-invalid",
      reason: "analytics:loopback-refused-hosted",
    });
  });
});
