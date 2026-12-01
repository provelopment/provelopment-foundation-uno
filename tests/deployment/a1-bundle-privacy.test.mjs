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

import { operatorDestinations, privateAddresses, scanBundles } from "../../scripts/verify-bundle-privacy.mjs";

/** One synthetic bundle file, written to a temporary directory. */
function bundle(contents) {
  const dir = mkdtempSync(join(tmpdir(), "uno-bundle-"));
  const file = join(dir, "chunk.js");
  writeFileSync(file, contents);
  return { file, dir };
}

/** The rules one bundle produces. */
function rulesFor(contents, addresses = [], destinations = []) {
  const { file, dir } = bundle(contents);
  try {
    return scanBundles([file], addresses, destinations).map((finding) => finding.rule);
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
