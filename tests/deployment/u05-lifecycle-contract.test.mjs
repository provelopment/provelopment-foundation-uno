/**
 * Foundation Uno — the U05 lifecycle gates' own contract (`C4`).
 *
 * WHAT THIS IS. A hermetic, dependency-free test of the two production gates that prove the contact lifecycle — the enabled-state
 * runner and the request-integrity runner — and of the hosted pipeline that must execute them. It builds nothing, starts nothing and
 * opens no socket: it reads the runners, the workflow and the manifest as text and fails when a proof is removed, weakened, made
 * conditional or replaced by something weaker.
 *
 * WHY IT EXISTS. A gate that is not executed is a document, and a gate whose strongest assertion has been deleted still exits zero.
 * Every requirement below is a string the runner must still contain, so deleting the check deletes the proof and fails here.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

const STATES = read("scripts/verify-u05-enabled-states.mjs");
const INTEGRITY = read("scripts/verify-u05-request-integrity.mjs");
const WORKFLOW = read(".github/workflows/verify-u01.yml");
const PACKAGE = read("package.json");

/** Assert that `source` still contains every named proof. */
function contains(source, file, needles) {
  const missing = needles.filter((needle) => !source.includes(needle));
  assert.deepEqual(missing, [], `${file} no longer contains: ${missing.join(", ")}`);
}

test("both lifecycle gates are executed by the hosted pipeline, unconditionally", () => {
  const lines = WORKFLOW.split("\n");
  for (const script of ["pnpm test:contact", "pnpm test:contact:states"]) {
    const index = lines.findIndex((line) => line.includes(`run: ${script}`));
    assert.notEqual(index, -1, `the workflow must run ${script}`);
    // A plain step: a name, a run, and nothing that could skip it or forgive it.
    const block = lines.slice(Math.max(0, index - 4), index + 4).join("\n");
    assert.ok(!/\bif:/u.test(block), `${script} must not be conditional`);
    assert.ok(!/continue-on-error/u.test(block), `${script} must not tolerate failure`);
  }

  // Both hosts, because "cross-platform" is a claim a matrix has to make.
  for (const host of ["ubuntu-24.04", "windows-2025"]) {
    assert.ok(WORKFLOW.includes(host), `the matrix must include ${host}`);
  }

  // The browser-driven gate needs the repository-local browser the workflow installs.
  const statesIndex = lines.findIndex((line) => line.includes("run: pnpm test:contact:states"));
  const statesBlock = lines.slice(statesIndex, statesIndex + 5).join("\n");
  assert.ok(statesBlock.includes("PLAYWRIGHT_BROWSERS_PATH"), "the enabled-state gate must use the pinned browser");
});

test("the package exposes both gates, the contract tests and the operator report", () => {
  contains(PACKAGE, "package.json", [
    '"test:contact"',
    '"test:contact:states"',
    '"report:contact"',
    "scripts/verify-u05-request-integrity.mjs",
    "scripts/verify-u05-enabled-states.mjs",
    "scripts/report-u05-contact-diagnostics.mjs",
  ]);
});

test("the enabled-state gate still proves the whole lifecycle, through the real build and Chromium", () => {
  contains(STATES, "verify-u05-enabled-states.mjs", [
    // The real production output, in a real browser.
    'import("playwright")',
    "chromium.launch",
    "next/dist/bin/next",
    // Delivery off, and truthful about it.
    "Delivery is switched off",
    // The authorized operational form: four labelled fields, in the approved order.
    ".uno-contact-form",
    '["Name", "Email", "Subject", "Message"]',
    "uno-contact-form-${FORM_REF}-subject",
    // Accessibility: summary, focus, links, per-field errors.
    '.uno-contact-summary[role="alert"]',
    'aria-invalid="true"',
    "aria-describedby",
    // Offline acceptance without transmission.
    "accepted-not-sent",
    "did not send a message",
    // Invalid submissions and unauthorized claims.
    "contact:email-invalid",
    "contact:control-character",
    "contact:unknown-field",
    "contact:form-mismatch",
    "contact:claim-malformed",
    "contact:form-undeclared",
    // Revoked or disabled placement, for a Page and for a Site.
    "U05_PLACEMENT",
    "contact:form-placement",
    "U05_REVOKED",
    "contact:site-disabled",
    // Unavailable delivery configuration.
    "U05_POLICY",
    "contact:policy-",
    // A known refusal and an ambiguous outcome, through deterministic transports.
    "U05_TRANSPORT",
    "mail:provider-rejected",
    "mail:timeout",
    'outcome === "ambiguous"',
    'outcome === "refused"',
    // Attempt identity, end to end: two attempts, two version-4 identifiers.
    "[89ab][0-9a-f]{3}",
    // Request deadlines, abuse limits and concurrency protection.
    "U05_DEADLINE",
    "at-capacity",
    "U05_LIMITER",
    // Private delivery independence and privacy.
    "never appear in client output",
    "UNO_CONTACT_WEBHOOK_TEST_LOOPBACK",
    // Restoration, asserted by digest rather than assumed.
    "presentationBefore",
    "digest(PRESENTATION) === digests.presentation",
    "U05_RESTORE",
  ]);
});


test("the enabled-state gate transmits nothing and restores every byte it touches", () => {
  // The only transport it configures is the non-transmitting demonstration, plus the documented loopback seam.
  assert.ok(!/UNO_CONTACT_TRANSPORT:\s*"resend"/u.test(STATES), "the gate must never select the provider transport");
  assert.ok(!/UNO_CONTACT_RESEND_/u.test(STATES), "the gate must never configure a provider credential");
  assert.ok(!/api\.resend\.com/u.test(STATES), "the gate must never name a provider endpoint");
  // The one file it installs is captured before the write and written back on the success path and in `finally`.
  const restores = STATES.split("\n").filter((line) => line.includes("writeFileSync(PRESENTATION, presentationBefore)"));
  assert.ok(restores.length >= 2, "the presentation must be restored from its captured bytes, twice");
  // The committed Page content is never rewritten — only digested.
  assert.ok(!/writeFileSync\(CONTENT/u.test(STATES), "the gate must never write the committed Page content");
  // Both gates fail the process rather than reporting quietly.
  assert.ok(STATES.includes("process.exitCode = 1"), "the enabled-state gate must fail the process");
  assert.ok(INTEGRITY.includes("process.exitCode = 1"), "the request-integrity gate must fail the process");
});


test("the request-integrity gate still proves integrity, bounds and abuse protection", () => {
  contains(INTEGRITY, "verify-u05-request-integrity.mjs", [
    // The exact media type, never a prefix match.
    "application/jsonp",
    "application/json-patch+json",
    "application/ld+json",
    "charset=latin1",
    "unsupported-media-type",
    // Origin, compared on scheme, host and port.
    "contact:origin-refused",
    "C4_ORIGIN",
    // Forwarded-header trust, both ways.
    "UNO_TRUST_FORWARDED_HEADERS",
    "C3_TRUST",
    "C4_TRUST",
    "x-forwarded-host",
    "x-forwarded-proto",
    // Caller canonicalisation.
    "C4_ADDRESS",
    "2001:0db8:0000:0000:0000:0000:0000:0007",
    "::ffff:192.0.2.9",
    // Bounded input, declared and streamed.
    "C3_BOUND",
    "too-large",
    "content-length",
    "contact:not-an-object",
    // Interrupted bodies and the concurrency ceiling.
    "C3_SLOW",
    "C3_CONCURRENCY",
    "at-capacity",
    "retry-after",
    // Independent attempt identities.
    "C3_IDENTITY",
    // The non-transmitting demonstration transport, and no provider.
    'UNO_CONTACT_TRANSPORT: "offline"',
  ]);
  assert.ok(!/api\.resend\.com/u.test(INTEGRITY), "the gate must never name a provider endpoint");
  assert.ok(!/UNO_CONTACT_RESEND_/u.test(INTEGRITY), "the gate must never configure a provider credential");
});

test("every browser-driven gate is pinned to the repository-local browser", () => {
  // A gate that launches Chromium without the installation the workflow made earlier fails only on a clean runner, which is
  // exactly the failure that reaches production unnoticed. The pin is part of the proof, so it is asserted here.
  const lines = WORKFLOW.split("\n");
  for (const script of ["pnpm test:extension", "pnpm test:contact:states", "node scripts/verify-u03-published-http.mjs"]) {
    const index = lines.findIndex((line) => line.includes(`run: ${script}`));
    assert.notEqual(index, -1, `the workflow must run ${script}`);
    const block = lines.slice(index, index + 6).join("\n");
    assert.ok(block.includes("PLAYWRIGHT_BROWSERS_PATH"), `${script} must be pinned to the installed browser`);
  }
});
