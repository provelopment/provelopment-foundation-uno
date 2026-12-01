/**
 * Foundation Uno — the client-bundle privacy gate's own contract (`A1.3`).
 *
 * WHAT THIS PROVES. The gate is only worth its PASS if it refuses a leaked value. Each case writes a synthetic bundle that carries exactly one kind
 * of leak and asserts the rule that catches it; a clean bundle must pass. The real bundle is then measured by the gate itself in CI, on a real
 * production build.
 */
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
  operatorDestinations,
  privateAddresses,
  privateAuthoritiesFromEnvironment,
  privateAuthorityNames,
  scanBundles,
} from "../../scripts/verify-bundle-privacy.mjs";

/** One synthetic bundle file, written to a temporary directory. */
function bundle(contents) {
  const dir = mkdtempSync(join(tmpdir(), "uno-bundle-"));
  const file = join(dir, "chunk.js");
  writeFileSync(file, contents);
  return { file, dir };
}

/** The rules one bundle produces. */
function rulesFor(contents, addresses = [], destinations = [], secrets = []) {
  const { file, dir } = bundle(contents);
  try {
    return scanBundles([file], addresses, destinations, secrets).map((finding) => finding.rule);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("an environment name in a client bundle is refused", () => {
  assert.deepEqual(rulesFor('const url = process.env.UNO_CONTACT_WEBHOOK_URL;'), ["uno-env-name"]);
});

test("a credential in a client bundle is refused", () => {
  assert.deepEqual(rulesFor('const h = { authorization: "Bearer abcdef1234567890" };'), ["credential"]);
  assert.deepEqual(rulesFor('const key = "re_abcdefghijklmnop1234";'), ["provider-key"]);
});

test("a declared private address is refused, and is read from configuration rather than hard-coded", () => {
  const addresses = privateAddresses({ envelope: { to: ["studio@example.test"], from: "site@example.test" } });
  assert.deepEqual(addresses.sort(), ["site@example.test", "studio@example.test"]);
  assert.deepEqual(rulesFor('const to = "studio@example.test";', addresses), ["private-address"]);
});

test("an operator destination is refused, and the public canonical base is not a destination", () => {
  const config = {
    base: { canonical: "https://uno.example", aliases: ["https://www.uno.example"] },
    analytics: { endpoint: "https://collect.example.test/e" },
  };
  const destinations = operatorDestinations(config);
  assert.deepEqual(destinations, ["https://collect.example.test/e"]);
  assert.deepEqual(rulesFor('fetch("https://collect.example.test/e");', [], destinations), ["operator-destination"]);
  // The public origin itself is public by design and is never a finding.
  assert.deepEqual(rulesFor('const c = "https://uno.example";', [], destinations), []);
});

test("a clean bundle passes", () => {
  assert.deepEqual(rulesFor('export const label = "Contact";'), []);
});

// `R-A2 residual`: detection through the actual environment-authority ingestion path. Every value below is a deterministic
// synthetic — `.invalid` mailboxes, a fixed fake token and a fixed fake provider key — so nothing private is read or written.
test("a comma-separated recipient list is split, and the second entry alone is detected", () => {
  const list = "first-recipient@example.invalid,second-recipient@example.invalid";
  const { addresses } = privateAuthoritiesFromEnvironment({ UNO_CONTACT_RECIPIENT: list }, ["UNO_CONTACT_RECIPIENT"]);
  assert.deepEqual(addresses, ["first-recipient@example.invalid", "second-recipient@example.invalid"]);
  assert.ok(!addresses.includes(list), "the unsplit list must never be a needle");
  // A bundle that carries only the second entry is a leak, which a whole-string comparison could not see.
  assert.deepEqual(rulesFor("var to = \"second-recipient@example.invalid\";", addresses), ["private-address"]);
});

test("an arbitrary configured webhook token is found by exact comparison", () => {
  const token = "synthetic-webhook-token-0001";
  const { secrets } = privateAuthoritiesFromEnvironment({ UNO_CONTACT_WEBHOOK_TOKEN: token }, [
    "UNO_CONTACT_WEBHOOK_TOKEN",
  ]);
  assert.deepEqual(secrets, [token]);
  const { file, dir } = bundle(`var t = "${token}";`);
  try {
    const findings = scanBundles([file], [], [], secrets);
    assert.deepEqual(findings.map((finding) => finding.rule), ["configured-secret"]);
    // The diagnostic must not quote the token it found.
    assert.ok(!JSON.stringify(findings).includes(token), "a finding must never print the value it detected");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("an exact configured Resend credential is found, and a short scalar is not mistaken for one", () => {
  const key = "synthetic-resend-key-0000000001";
  const { secrets } = privateAuthoritiesFromEnvironment(
    { RESEND_API_KEY: key, UNO_CONTACT_WEBHOOK_TIMEOUT_MS: "5000", UNO_CONTACT_FORM_PAGE: "home" },
    ["RESEND_API_KEY", "UNO_CONTACT_WEBHOOK_TIMEOUT_MS", "UNO_CONTACT_FORM_PAGE"],
  );
  assert.deepEqual(secrets, [key]);
  assert.deepEqual(rulesFor(`var k = "${key}";`, [], [], secrets), ["configured-secret"]);
});

test("the authority names are read from the modules that read them, and an unreadable reader fails closed", () => {
  const names = privateAuthorityNames(process.cwd());
  assert.ok(Array.isArray(names) && names.length > 0);
  for (const name of ["UNO_CONTACT_RECIPIENT", "UNO_CONTACT_WEBHOOK_TOKEN", "RESEND_API_KEY"]) {
    assert.ok(names.includes(name), `${name} must come from the reader that reads it`);
  }
  // Nothing to read means the gate cannot know what to look for, so it refuses rather than passing over an empty list.
  assert.equal(privateAuthorityNames(join(tmpdir(), "uno-absent-root-0000")), null);
});

