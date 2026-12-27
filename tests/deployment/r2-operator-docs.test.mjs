/**
 * Foundation Uno — the operator documentation and configuration example (`R2`).
 *
 * WHAT THIS IS. A hermetic test of the three artefacts an operator actually reads: the private-delivery runbook
 * (`docs/operations/connect-mail.md`), the configuration example (`deployment/uno.env.example`) and the hosted pipeline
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
const GUIDE = read("docs/operations/connect-mail.md");
const HOSTING = read("docs/operations/hosting.md");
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
  assert.ok(OPERATIONS.includes("docs/operations/connect-mail.md"));
  assert.ok(OPERATIONS.includes("UNO_CONTACT_ABUSE_PROTECTION"));
  assert.ok(WORKFLOW.includes("pnpm test:providers"), "the provider gate must run in the hosted pipeline");
  assert.ok(PACKAGE.includes("tests/deployment/r2-operator-docs.test.mjs"), "this test must be part of the verification chain");
});

test("the portable hosting runbook covers generic Node, Railway Server mode, optional Vercel fallback and host exit", () => {
  const headings = HOSTING.split("\n").filter((line) => line.startsWith("## "));
  for (const topic of [
    "Portability baseline and pinned toolchain",
    "Generic Node.js host runbook",
    "Railway Website — Server mode profile",
    "Optional Vercel fallback compatibility profile",
    "Complete hosting variable and build/runtime inventory",
    "Operator exit and rollback without source edits",
  ]) {
    assert.ok(headings.some((heading) => heading.includes(topic)), `the hosting runbook lost the ${topic} section`);
  }

  // Exact toolchain, startup binding, readiness isolation, hosting markers and build/runtime variable inventory.
  for (const needle of [
    "Node.js `26.x`",
    "pnpm@11.6.0",
    "Next.js `16.4.6`",
    "pnpm install --frozen-lockfile --ignore-scripts",
    "pnpm build",
    "pnpm start -H 0.0.0.0",
    "PORT",
    "/api/uno-ready",
    "/api/uno-health",
    "healthcheck.railway.app",
    "UNO_CANONICAL_ORIGIN",
    "UNO_HOSTED",
    "UNO_TRUST_FORWARDED_HEADERS",
    "UNO_VERIFICATION_EXTENSIONS",
    "UNO_VERIFICATION_DISABLED",
    "UNO_DEMO_ANALYTICS",
    "VERCEL_PROJECT_PRODUCTION_URL",
    "deployment/uno.deploy.json",
    "docs/operations/connect-mail.md",
    "deployment/uno.env.example",
    "install-release.mjs rollback",
    "scripts/verify-u07-function-inputs.mjs",
  ]) {
    assert.ok(HOSTING.includes(needle), `the hosting runbook lost ${needle}`);
  }

  // Critical invariants: Server mode only, Vercel controls non-equivalence on Railway, zero local runtime writes,
  // no shared caching on first cutover, host exit without source edits, and explicit non-activation boundary.
  assert.match(HOSTING, /Server mode/u);
  assert.match(HOSTING, /no static export/iu);
  assert.match(HOSTING, /functions\.includeFiles.*not.*Railway controls/iu);
  assert.match(HOSTING, /zero local runtime writes/iu);
  assert.match(HOSTING, /out of shared caches/iu);
  assert.match(HOSTING, /zero edits to `src\/\*\*`/u);
  assert.match(HOSTING, /authorises \*\*no\*\* Railway activation/u);
  assert.match(HOSTING, /Neither endpoint is uptime monitoring/iu);

  // Zero credential-shaped strings, private host/user paths or non-example addresses.
  assert.ok(!/re_[A-Za-z0-9]{4}/u.test(HOSTING), "the hosting runbook contains something shaped like an API key");
  assert.ok(!/[A-Za-z]:\\Users\\/u.test(HOSTING), "the hosting runbook contains a private Windows user path");
  assert.ok(!/\/home\/[a-z0-9_-]+\//iu.test(HOSTING), "the hosting runbook contains a private Linux home path");
  for (const [, host] of HOSTING.matchAll(/@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/gu)) {
    assert.ok(/example\.(com|org|net|test)$/u.test(String(host)), `the hosting runbook contains non-example host ${host}`);
  }
});

test("OPERATIONS.md links the portable hosting runbook and reconciles hosting packaging boundaries", () => {
  assert.ok(OPERATIONS.includes("docs/operations/hosting.md"), "OPERATIONS.md must link docs/operations/hosting.md");
  assert.ok(OPERATIONS.includes("pnpm start -H 0.0.0.0"), "OPERATIONS.md must state the explicit 0.0.0.0 start command");
  assert.ok(OPERATIONS.includes("/api/uno-ready"), "OPERATIONS.md must include /api/uno-ready in hosting packaging");
  assert.ok(OPERATIONS.includes(".vercelignore"), "OPERATIONS.md must clarify .vercelignore scope");
  assert.match(OPERATIONS, /optional fallback compatibility profile/iu, "OPERATIONS.md §10 must frame Vercel as optional fallback");
});

test("the hosting runbook states both forwarded-header postures truthfully", () => {
  // `UNO-HOST-01B` `C8` (`r4`). The OFF contract is proved against two different postures, so the runbook must name each refusal an
  // operator can actually meet. A runbook that promises `409` everywhere sends an operator to "repair" a healthy `403` by widening a
  // security boundary, which is the failure this assertion exists to prevent.
  for (const refusal of ["contact:origin-refused", "contact:publication-unproven", "contact:site-disabled"]) {
    assert.ok(HOSTING.includes(refusal), `the hosting runbook lost the ${refusal} refusal`);
  }

  // Each posture carries its own exact answer, not a summary of the other's.
  assert.ok(
    HOSTING.includes('`403` `{"status":"unauthorized","reason":"contact:origin-refused"}`'),
    "the distrust posture must answer 403 contact:origin-refused on a same-origin claim",
  );
  assert.ok(
    HOSTING.includes('`403` `{"status":"unauthorized","reason":"contact:publication-unproven"}`'),
    "the distrust posture must answer 403 contact:publication-unproven without an Origin",
  );
  assert.ok(
    HOSTING.includes('`409` `{"status":"off","reason":"contact:site-disabled"}`'),
    "the proven-ingress posture must answer 409 contact:site-disabled",
  );
  assert.ok(
    HOSTING.includes("`403` with an `Origin`; `503` without one"),
    "the distrust posture must state the analytics 403/503 pair",
  );
  assert.match(HOSTING, /\*\*Default distrust\*\*/u, "the runbook must name the distrust default posture");
  assert.match(HOSTING, /\*\*Proven ingress trust\*\*/u, "the runbook must name the proven-ingress posture");

  // The body-read distinction (`r4` `O8.2`): the two untrusted contact refusals differ in whether a body is read at all.
  assert.match(HOSTING, /refused before any body is read/u, "the runbook must state that an Origin-carrying refusal precedes the body");
  assert.match(HOSTING, /read within the bounded body limit/u, "the runbook must state the bounded read of an absent-Origin request");

  // The absolute rule: no table row, verification step or sentence may imply `409` without naming the condition it depends on.
  for (const line of HOSTING.split("\n")) {
    if (!line.includes("409")) continue;
    assert.match(
      line,
      /ingress|UNO_TRUST_FORWARDED_HEADERS/u,
      `the hosting runbook implies 409 without naming the proven-ingress condition: ${line}`,
    );
  }

  // And the operator is told what a `403` means, so a healthy default is never "fixed" by widening trust or enabling delivery.
  assert.match(HOSTING, /Never set trust merely to obtain `409`/u);
  assert.match(HOSTING, /both widen a security boundary/u);
});
