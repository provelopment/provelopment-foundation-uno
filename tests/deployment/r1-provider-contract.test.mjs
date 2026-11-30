/**
 * Foundation Uno — the private delivery gates' own contract (`R1`).
 *
 * WHAT THIS IS. A hermetic, dependency-free test of `scripts/verify-r1-provider-contracts.mjs` and of the hosted pipeline that must
 * execute it. It builds nothing, starts nothing and opens no socket: it reads the gate, the workflow and the manifest as text and
 * fails when a proof is removed, weakened, made conditional, or when the gate grows a way to reach the network.
 *
 * WHY IT EXISTS. The provider gate is the only thing standing between an operator's misconfiguration and a real message, so its
 * assertions are part of the product: a gate whose strongest check has been deleted still exits zero.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const GATE = read("scripts/verify-r1-provider-contracts.mjs");
const WORKFLOW = read(".github/workflows/verify-u01.yml");
const PACKAGE = read("package.json");

/** Assert that `source` still contains every named proof. */
function contains(source, file, needles) {
  const missing = needles.filter((needle) => !source.includes(needle));
  assert.deepEqual(missing, [], `${file} no longer contains: ${missing.join(", ")}`);
}

test("the provider gate is executed by the hosted pipeline, unconditionally", () => {
  const lines = WORKFLOW.split("\n");
  const index = lines.findIndex((line) => line.includes("run: pnpm test:providers"));
  assert.notEqual(index, -1, "the workflow must run the provider contracts");
  const block = lines.slice(Math.max(0, index - 4), index + 4).join("\n");
  assert.ok(!/\bif:/u.test(block), "the provider gate must not be conditional");
  assert.ok(!/continue-on-error/u.test(block), "the provider gate must not tolerate failure");
  contains(PACKAGE, "package.json", ['"test:providers"', "scripts/verify-r1-provider-contracts.mjs"]);
});

test("the provider gate still proves selection, substitution, connection safety and the contracts", () => {
  contains(GATE, "verify-r1-provider-contracts.mjs", [
    // Selection, and the regression this migration removed.
    "R1_SELECT",
    "a configured but unselected webhook is inert rather than active",
    "an inert webhook cannot be bound by an attempt that names it",
    "an attempt bound to another adapter is refused, not substituted",
    "an unknown selector is refused rather than ignored",
    // Connection safety.
    "R1_CONNECT",
    "R1_CONNECT a ${label} answer is refused before any socket is opened",
    "a mixed public and private answer is refused as a whole",
    "a resolver that never answers is refused as a DNS timeout",
    "the socket resolver answers only with the address that was validated",
    // The Resend contract.
    "R1_RESEND",
    "the destination is the one fixed endpoint, and the method is POST",
    "the credential appears only in the authorization header",
    "the body is plain text with a server-controlled envelope",
    // The webhook contract.
    "R1_WEBHOOK",
    "the contract carries the attempt, the provenance and the enquiry in their own places",
    "no field is repurposed",
    "the token travels only in the authorization header",
    "the loopback seam is refused on a hosted deployment",
    // Secrets, and the single exchange.
    "R1_SECRET",
    "R1_CONNECT ${label} results in exactly one exchange",
  ]);
});

test("the provider gate cannot reach a network, a provider or a stored credential", () => {
  // No DNS client, no HTTP client built by the gate itself: the only request function is a recorder.
  for (const forbidden of [
    "node:http\"",
    "node:https\"",
    "node:dns",
    "fetch(",
    "https.request",
  ]) {
    assert.ok(!GATE.includes(forbidden), `the gate must not use ${forbidden}`);
  }
  // Its resolver is a fixed public address, and its request function is a double.
  assert.ok(GATE.includes("93.184.216.34"), "the gate must resolve names to a fixed public address");
  assert.ok(GATE.includes("function fakeRequest("), "the gate must answer with a recorder, never a socket");
  // And it fails the process rather than reporting quietly.
  assert.ok(GATE.includes("process.exitCode = 1"), "the gate must fail the process");
});
