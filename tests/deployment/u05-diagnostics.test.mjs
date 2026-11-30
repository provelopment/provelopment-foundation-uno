/**
 * Foundation Uno — the operator diagnostics report's own contract (`C4`).
 *
 * WHAT THIS IS. A hermetic test of `scripts/report-u05-contact-diagnostics.mjs`: it runs the report with a synthetic
 * environment that contains a recipient, a sender, a token and a destination URL, and fails if any of those values — or any
 * value-shaped string at all — appears in the output. It also fails if the report stops naming the closed vocabularies it exists
 * to publish, or if it grows a network path.
 *
 * WHY IT EXISTS. A diagnostics command is only safe if it cannot leak, and only useful if it still lists what an operator needs.
 * Both properties are asserted here rather than trusted to review.
 */
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const SCRIPT = "scripts/report-u05-contact-diagnostics.mjs";

/** A synthetic installation whose every sensitive value is distinctive enough to search for. */
const SECRETS = Object.freeze({
  UNO_CONTACT_FORM_ENABLED: "1",
  UNO_CONTACT_FORM_SITE: "foundation/main",
  UNO_CONTACT_FORM_PAGE: "home",
  UNO_CONTACT_TRANSPORT: "offline",
  UNO_CONTACT_RECIPIENT: "inbox@diagnostic-secret.invalid",
  UNO_CONTACT_SENDER: "website@diagnostic-secret.invalid",
  UNO_CONTACT_SENDER_DOMAINS: "diagnostic-secret.invalid",
  UNO_CONTACT_WEBHOOK_URL: "https://hooks.diagnostic-secret.invalid/deliver",
  UNO_CONTACT_WEBHOOK_HOSTS: "hooks.diagnostic-secret.invalid",
  UNO_CONTACT_WEBHOOK_TOKEN: "token-diagnostic-secret",
  UNO_CONTACT_RESEND_KEY: "re-diagnostic-secret",
  UNO_MAX_IN_FLIGHT: "24",
});

/** Run the report with the synthetic installation, and answer exactly what it printed. */
async function report(args = []) {
  const { stdout } = await run(process.execPath, ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", SCRIPT, ...args], {
    cwd: ROOT,
    env: { ...process.env, ...SECRETS },
  });
  return stdout;
}

test("the report names the closed answer vocabulary, so an operator can read what the endpoint can say", async () => {
  const output = await report(["--vocabulary"]);
  for (const status of [
    "accepted",
    "accepted-not-sent",
    "invalid",
    "too-large",
    "off",
    "unauthorized",
    "unavailable",
    "refused",
    "ambiguous",
    "at-capacity",
    "too-many-requests",
    "unsupported-media-type",
    "request-timeout",
    "request-aborted",
    "method-not-allowed",
  ]) {
    assert.ok(output.includes(status), `the report must name the closed answer ${status}`);
  }
  // The declared bounds are part of the diagnosis, and are printed as numbers rather than prose.
  assert.match(output, /per caller per 60000 ms/u);
  assert.match(output, /8192 bytes/u);
  // `--vocabulary` is the vocabulary alone: none of the state section`s own lines may appear.
  assert.ok(!output.includes("a form would be presented"), "--vocabulary must not print the installation state");
  assert.ok(!output.includes("forwarded headers"), "--vocabulary must not print the installation state");
});

test("the report states this installation without naming a single sensitive value", async () => {
  const output = await report(["--state"]);
  // Everything that identifies a peer, a destination or a credential is forbidden. The Site and Page identifiers are not:
  // they are the names an operator needs in order to see that the wrong Page is enabled.
  const forbidden = [
    SECRETS.UNO_CONTACT_RECIPIENT,
    SECRETS.UNO_CONTACT_SENDER,
    SECRETS.UNO_CONTACT_SENDER_DOMAINS,
    SECRETS.UNO_CONTACT_WEBHOOK_URL,
    SECRETS.UNO_CONTACT_WEBHOOK_HOSTS,
    SECRETS.UNO_CONTACT_WEBHOOK_TOKEN,
    SECRETS.UNO_CONTACT_RESEND_KEY,
  ];
  for (const value of forbidden) {
    assert.ok(!output.includes(value), `the report must never print ${value}`);
  }
  // And the identifiers that *are* the diagnosis must be there.
  assert.ok(output.includes("foundation/main"), "the report must name the Site the form is enabled for");
  assert.ok(output.includes("on home"), "the report must name the Page the form is enabled for");
  // Not merely the configured values: no address-shaped or token-shaped text at all.
  assert.ok(!/@[A-Za-z0-9.-]+\.invalid/u.test(output), "the report must print no address");
  assert.ok(!/token-diagnostic/u.test(output), "the report must print no token");
  assert.ok(!/https?:\/\//u.test(output), "the report must print no URL");
  // And it must answer the question an operator actually has.
  assert.match(output, /a form would be presented: (yes|no)/u);
  assert.match(output, /forwarded headers {2}(trusted|untrusted)/u);
});

test("the report opens no socket and starts nothing", async () => {
  const source = readFileSync(new URL(`../../${SCRIPT}`, import.meta.url), "utf8");
  for (const forbidden of ["fetch(", "createServer", "node:http", "node:net", "node:https", "process.exitCode"]) {
    assert.ok(!source.includes(forbidden), `the report must not use ${forbidden}`);
  }
  // Its TypeScript resolver is an operator-script convenience, never part of the application graph.
  const loader = readFileSync(new URL("../../scripts/uno-typescript-resolve.mjs", import.meta.url), "utf8");
  assert.ok(!loader.includes("node:module"), "the resolver must not register itself");
  assert.ok(!loader.includes("registerHooks("), "the resolver must not register itself");
});
