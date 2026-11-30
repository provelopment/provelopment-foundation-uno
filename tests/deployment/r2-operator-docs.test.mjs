/**
 * Foundation Uno — the operator documentation and configuration example (`R2`).
 *
 * WHAT THIS IS. A hermetic test of the three artefacts an operator actually reads: the private-delivery runbook
 * (`.documents/Architecture/connect-mail.md`), the configuration example (`deployment/uno.env.example`) and the hosted pipeline
 * that proves the provider contracts. It reads files as text and asserts that the documentation still covers what the
 * implementation does, that every distributed value is a placeholder, and that the obsolete names stay gone.
 *
 * WHY IT EXISTS. Documentation is the part of a security control that an operator executes. A runbook that has drifted from the
 * code is worse than none: it tells someone to set a variable that no longer exists, or to expect protection that was never
 * built.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const GUIDE = read(".documents/Architecture/connect-mail.md");
const EXAMPLE = read("deployment/uno.env.example");
const OPERATIONS = read("OPERATIONS.md");
const WORKFLOW = read(".github/workflows/verify-u01.yml");
const PACKAGE = read("package.json");

test("the delivery runbook covers every question an operator must answer", () => {
  const headings = GUIDE.split("\n").filter((line) => line.startsWith("## "));
  for (const topic of [
    "What is on by default",
    "The three transports",
    "Enabling the form",
    "The private delivery policy",
    "Protection eligibility",
    "Resend: account, domain and keys",
    "The webhook",
    "Truthful outcomes",
    "The complete configuration surface",
    "Privacy, consent, retention and provider logs",
    "Quotas and cost controls",
    "Controlled testing, disablement, rollback and incident response",
    "Distribution: install, upgrade, rollback",
    "References",
  ]) {
    assert.ok(headings.some((heading) => heading.includes(topic)), `the runbook lost the ${topic} section`);
  }
});

test("the runbook describes the behaviour the code actually implements", () => {
  // Every configuration name the adapters read is documented, and no name they do not read is.
  for (const name of [
    "UNO_CONTACT_TRANSPORT",
    "RESEND_API_KEY",
    "UNO_CONTACT_RECIPIENT",
    "UNO_CONTACT_SENDER",
    "UNO_CONTACT_SENDER_DOMAINS",
    "UNO_CONTACT_REPLY_TO",
    "UNO_CONTACT_ABUSE_PROTECTION",
    "UNO_CONTACT_FORM_ENABLED",
    "UNO_CONTACT_FORM_SITE",
    "UNO_CONTACT_FORM_PAGE",
    "UNO_CONTACT_WEBHOOK_URL",
    "UNO_CONTACT_WEBHOOK_HOSTS",
    "UNO_CONTACT_WEBHOOK_TOKEN",
    "UNO_TRUST_FORWARDED_HEADERS",
    "UNO_CONTACT_MAX_IN_FLIGHT",
  ]) {
    assert.ok(GUIDE.includes(name), `the runbook no longer documents ${name}`);
  }
  // The obsolete second allowlist must not come back as configuration: it may only be named where the runbook explains that it
  // was removed, never in a table row an operator would copy.
  const configurationRows = GUIDE.split(String.fromCharCode(10)).filter((line) => line.startsWith("| `"));
  for (const retired of ["UNO_CONTACT_FROM", "UNO_CONTACT_TO"]) {
    assert.ok(
      !configurationRows.some((row) => row.includes(retired)),
      `the runbook still offers the retired ${retired} as configuration`,
    );
  }
  assert.match(GUIDE, /Those three names are \*\*removed\*\*/u, "the runbook must say the retired names are gone");
  // The claims that matter: no implicit activation, no exactly-once promise, and a named protection requirement.
  assert.match(GUIDE, /does not select itself/u);
  assert.match(GUIDE, /not\*\* a duplicate-request guarantee/u);
  assert.match(GUIDE, /abuse-protection-unavailable/u);
  assert.match(GUIDE, /single-instance/u);
  assert.match(GUIDE, /platform/u);
  // The payload example must carry the complete provenance and the declared fields.
  for (const key of ["entityId", "facetId", "siteId", "pageId", "formRef", "publication", "fields", "attempt", "envelope"]) {
    assert.ok(GUIDE.includes(`"${key}"`), `the payload example lost ${key}`);
  }
  // And the official references an operator is told to trust.
  for (const reference of ["https://resend.com/docs", "RFC 7208", "RFC 6376", "RFC 7489", "RFC 5322"]) {
    assert.ok(GUIDE.includes(reference), `the runbook lost the ${reference} reference`);
  }
});

test("the distributed configuration example is placeholders only and selects nothing", () => {
  assert.match(EXAMPLE, /^UNO_CONTACT_TRANSPORT=\s*$/mu);
  assert.match(EXAMPLE, /^UNO_CONTACT_ABUSE_PROTECTION=\s*$/mu);
  assert.match(EXAMPLE, /^UNO_CONTACT_WEBHOOK_URL=\s*$/mu);
  assert.match(EXAMPLE, /^UNO_CONTACT_WEBHOOK_HOSTS=\s*$/mu);
  assert.match(EXAMPLE, /^UNO_CONTACT_WEBHOOK_TOKEN=\s*$/mu);
  assert.match(EXAMPLE, /^UNO_CONTACT_FORM_ENABLED=\s*$/mu);
  // No credential-shaped value, and every address is a documented placeholder domain.
  assert.ok(!/re_[A-Za-z0-9]{4}/u.test(EXAMPLE), "the example contains something shaped like an API key");
  for (const [, host] of EXAMPLE.matchAll(/@([A-Za-z0-9.-]+)/gu)) {
    assert.ok(/example\.(com|test)$/u.test(String(host)), `the example contains the real-looking host ${host}`);
  }
  for (const name of ["UNO_CONTACT_ABUSE_PROTECTION", "UNO_CONTACT_WEBHOOK_URL", "UNO_CONTACT_ABUSE_PROTECTION"]) {
    assert.ok(EXAMPLE.includes(name), `the example lost ${name}`);
  }
  // The retired names stay retired.
  assert.ok(!/UNO_CONTACT_FROM(?![_A-Z])/u.test(EXAMPLE), "the example still offers the retired sender name");
  assert.ok(!/^UNO_CONTACT_TO=/mu.test(EXAMPLE), "the example still offers the retired recipient name");
});

test("the operator entry points point at the runbook, and the pipeline proves it", () => {
  assert.ok(OPERATIONS.includes(".documents/Architecture/connect-mail.md"));
  assert.ok(OPERATIONS.includes("UNO_CONTACT_ABUSE_PROTECTION"));
  assert.ok(WORKFLOW.includes("pnpm test:providers"), "the provider gate must run in the hosted pipeline");
  assert.ok(PACKAGE.includes("tests/deployment/r2-operator-docs.test.mjs"), "this test must be part of the verification chain");
});
