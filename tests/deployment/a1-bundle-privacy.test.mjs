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
  discoverConfigurationReaders,
  loadPrivateConfiguration,
  operatorDestinations,
  privateAddresses,
  privateAuthoritiesFromEnvironment,
  privateAuthorityNames,
  privateAuthorityNamesByReader,
  reconcilePrivateAuthorities,
  redact,
  scanBundles,
} from "../../scripts/verify-bundle-privacy.mjs";

/** The one classification authority, loaded the way the gate loads it. */
const ENTRIES = await loadPrivateConfiguration();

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
  const { addresses } = privateAuthoritiesFromEnvironment(
    { UNO_CONTACT_RECIPIENT: list },
    ["UNO_CONTACT_RECIPIENT"],
    ENTRIES,
  );
  assert.deepEqual(addresses, ["first-recipient@example.invalid", "second-recipient@example.invalid"]);
  assert.ok(!addresses.includes(list), "the unsplit list must never be a needle");
  // A bundle that carries only the second entry is a leak, which a whole-string comparison could not see.
  assert.deepEqual(rulesFor("var to = \"second-recipient@example.invalid\";", addresses), ["private-address"]);
});

test("an arbitrary configured webhook token is found by exact comparison", () => {
  const token = "synthetic-webhook-token-0001";
  const { secrets } = privateAuthoritiesFromEnvironment({ UNO_CONTACT_WEBHOOK_TOKEN: token }, [
    "UNO_CONTACT_WEBHOOK_TOKEN",
  ], ENTRIES);
  assert.deepEqual(secrets, [token]);
  const { file, dir } = bundle(`var t = "${token}";`);
  try {
    const findings = scanBundles([file], [], [], secrets);
    assert.deepEqual(findings.map((finding) => finding.rule), ["configured-secret"]);
    // The diagnostic must not quote the token it found, and must not offer a fingerprint that confirms a guess.
    assert.ok(!JSON.stringify(findings).includes(token), "a finding must never print the value it detected");
    assert.equal(redact(token), `[redacted: ${token.length} chars]`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("an exact configured Resend credential is found, and a short scalar is not mistaken for one", () => {
  const key = "synthetic-resend-key-0000000001";
  const { secrets } = privateAuthoritiesFromEnvironment(
    { RESEND_API_KEY: key, UNO_CONTACT_WEBHOOK_TIMEOUT_MS: "5000", UNO_CONTACT_FORM_PAGE: "home" },
    ["RESEND_API_KEY", "UNO_CONTACT_WEBHOOK_TIMEOUT_MS", "UNO_CONTACT_FORM_PAGE"],
    ENTRIES,
  );
  assert.deepEqual(secrets, [key]);
  assert.deepEqual(rulesFor(`var k = "${key}";`, [], [], secrets), ["configured-secret"]);
});

test("short, numeric, comma-bearing and name-shaped private values are all needles", () => {
  const ingest = (env) => privateAuthoritiesFromEnvironment(env, Object.keys(env), ENTRIES);

  // A six-character token: below the old twelve-character shape threshold, and a credential all the same.
  assert.deepEqual(ingest({ UNO_CONTACT_WEBHOOK_TOKEN: "tk0007" }).secrets, ["tk0007"]);
  assert.deepEqual(rulesFor('var t = "tk0007";', [], [], ["tk0007"]), ["configured-secret"]);

  // A numeric token: the old rule also demanded a non-digit.
  assert.deepEqual(ingest({ UNO_CONTACT_WEBHOOK_TOKEN: "918273645" }).secrets, ["918273645"]);

  // A credential containing commas is one value — the fragments are not the credential.
  const commaCredential = "opaque,token,with,commas";
  const comma = ingest({ UNO_CONTACT_WEBHOOK_TOKEN: commaCredential });
  assert.deepEqual(comma.secrets, [commaCredential]);
  assert.ok(!comma.secrets.includes("token"));
  assert.deepEqual(rulesFor(`var t = "${commaCredential}";`, [], [], comma.secrets), ["configured-secret"]);
  assert.deepEqual(rulesFor('var t = "token";', [], [], comma.secrets), []);

  // A name-shaped private sender is private even though it is not a mailbox.
  const nameShaped = ingest({ UNO_CONTACT_SENDER: "Studio Name" });
  assert.deepEqual(nameShaped.secrets, ["Studio Name"]);
  assert.deepEqual(rulesFor('var f = "Studio Name";', [], [], nameShaped.secrets), ["configured-secret"]);

  // A destination containing a comma stays whole: a prefix alone is not the destination.
  const destination = "https://hooks.example.invalid/a,b";
  const withDestination = ingest({ UNO_CONTACT_WEBHOOK_URL: destination });
  assert.deepEqual(withDestination.destinations, [destination]);
  assert.deepEqual(
    rulesFor('fetch("https://hooks.example.invalid/a");', withDestination.addresses, withDestination.destinations),
    [],
  );
});

test("control values are never needles, even when they look like tokens", () => {
  const { secrets, destinations, unclassified } = privateAuthoritiesFromEnvironment(
    {
      UNO_CONTACT_REPLY_TO: "visitor-policy-name",
      UNO_CONTACT_WEBHOOK_TIMEOUT_MS: "5000",
      UNO_CONTACT_FORM_PAGE: "home",
      UNO_CONTACT_FORM_ENABLED: "1",
    },
    ["UNO_CONTACT_REPLY_TO", "UNO_CONTACT_WEBHOOK_TIMEOUT_MS", "UNO_CONTACT_FORM_PAGE", "UNO_CONTACT_FORM_ENABLED"],
    ENTRIES,
  );
  assert.deepEqual(secrets, []);
  assert.deepEqual(destinations, []);
  assert.deepEqual(unclassified, []);
  assert.deepEqual(rulesFor('var a = "visitor-policy-name", b = "5000", c = "home", d = "1";'), []);
});

test("a present but unclassified private name fails closed", () => {
  const { unclassified } = privateAuthoritiesFromEnvironment(
    { UNO_CONTACT_NEW_SECRET: "value" },
    ["UNO_CONTACT_NEW_SECRET"],
    ENTRIES,
  );
  assert.deepEqual(unclassified, ["UNO_CONTACT_NEW_SECRET"]);
});

test("the classification table is enforced against the readers in both directions", () => {
  const byReader = privateAuthorityNamesByReader(process.cwd());
  assert.ok(byReader !== null);
  assert.deepEqual(reconcilePrivateAuthorities(byReader, ENTRIES), { ok: true, unclassified: [], unreferenced: [] });

  // A reader name the table does not classify.
  const unclassified = reconcilePrivateAuthorities(
    new Map([["src/adapters/mail/uno-contact-delivery-environment.ts", ["UNO_CONTACT_RECIPIENT", "UNO_EXTRA_SECRET"]]]),
    ENTRIES,
  );
  assert.equal(unclassified.ok, false);
  assert.deepEqual(unclassified.unclassified, [
    { reader: "src/adapters/mail/uno-contact-delivery-environment.ts", name: "UNO_EXTRA_SECRET" },
  ]);

  // An entry no scanned reader reads.
  const unread = reconcilePrivateAuthorities(new Map([["src/adapters/analytics/uno-analytics-forward.ts", []]]), ENTRIES);
  assert.equal(unread.ok, false);
  assert.equal(unread.unreferenced.length, ENTRIES.length);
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

// `IC2.1`: the reader inventory is discovered, so a reader nobody listed is still classified. These are the two authorities
// the hand-written list never named.
test("the applicable readers are discovered from the tree rather than listed", () => {
  const byReader = discoverConfigurationReaders(process.cwd());
  assert.ok(byReader !== null);
  assert.ok(byReader.get("src/adapters/mail/uno-mail-transport-selection.ts").includes("UNO_CONTACT_TRANSPORT"));
  assert.ok(byReader.get("src/core/contact/uno-contact-protection.ts").includes("UNO_CONTACT_ABUSE_PROTECTION"));
  // The table itself is not a reader, and prose about a retired variable is not a read.
  assert.equal(byReader.has("src/core/contact/uno-private-configuration.ts"), false);
});

// `IC2.2` / `IC2.3`: the bare provider name is refused with nothing configured, and an environment-name-shaped credential
// is still redacted.
test("the bare provider name is refused and a name-shaped credential stays redacted", () => {
  const { file, dir } = bundle('var n = "RESEND_API_KEY";');
  try {
    assert.deepEqual(
      scanBundles([file], [], [], [], ENTRIES.map((entry) => entry.name)).map((finding) => finding.rule),
      ["uno-env-name"],
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const shaped = "UNO_ROTATE_ME_2026";
  const { secrets } = privateAuthoritiesFromEnvironment({ UNO_CONTACT_WEBHOOK_TOKEN: shaped }, [
    "UNO_CONTACT_WEBHOOK_TOKEN",
  ], ENTRIES);
  const { file: chunk, dir: chunkDir } = bundle(`var t = "${shaped}";`);
  try {
    const findings = scanBundles([chunk], [], [], secrets, ENTRIES.map((entry) => entry.name));
    assert.deepEqual(findings.map((finding) => finding.rule).sort(), ["configured-secret", "uno-env-name"]);
    assert.ok(!JSON.stringify(findings).includes(shaped), "the value must never be quoted by either rule");
  } finally {
    rmSync(chunkDir, { recursive: true, force: true });
  }
});

// `IC2.1`: absence of an optional entry in the OFF state is legitimate; absence of a name its own selector requires is not.
test("a missing required authority is distinguishable from a legitimate optional absence", () => {
  const names = ENTRIES.map((entry) => entry.name);
  const off = privateAuthoritiesFromEnvironment({}, names, ENTRIES);
  assert.equal(off.required.length, 0);
  assert.equal(off.absent.length, ENTRIES.length);
  const resend = privateAuthoritiesFromEnvironment({ UNO_CONTACT_TRANSPORT: "resend" }, names, ENTRIES);
  assert.deepEqual(resend.required.map((entry) => entry.name), ["RESEND_API_KEY"]);
  const webhook = privateAuthoritiesFromEnvironment({ UNO_CONTACT_TRANSPORT: "webhook" }, names, ENTRIES);
  assert.ok(webhook.required.some((entry) => entry.name === "UNO_CONTACT_WEBHOOK_URL"));
});

