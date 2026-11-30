/**
 * Foundation Uno — the contact endpoint's safe operator report (`C4`).
 *
 * WHAT THIS IS. One offline command an operator runs to see, without a request and without a secret, what the contact endpoint
 * can answer, what its declared bounds are, and how this particular installation is configured. It prints the closed
 * vocabularies and the configuration *state* — never a recipient, a sender, a token, a URL or a caller address, because none of
 * those is needed to answer "why is my form not appearing".
 *
 * WHAT IT IS NOT. Not a health check, not a probe, not a deployment: it opens no socket, sends nothing, reads no request, and
 * writes nothing. Running it against the same environment the server runs with is the whole point.
 *
 * USAGE.
 *   node scripts/report-u05-contact-diagnostics.mjs              # the vocabulary and this installation's state
 *   node scripts/report-u05-contact-diagnostics.mjs --vocabulary # only the closed vocabularies
 *   node scripts/report-u05-contact-diagnostics.mjs --state      # only this installation's state
 */
// Node strips the types; these hooks teach its resolver the extensionless relative imports this repository uses.
import { registerHooks } from "node:module";

import { resolve as resolveTypeScript } from "./uno-typescript-resolve.mjs";

registerHooks({ resolve: resolveTypeScript });

const { UNO_CONTACT_ANSWERS } = await import("../src/core/contact/uno-contact-answers.ts");
const { UNO_CONTACT_CONCURRENCY_LIMITS, UNO_CONTACT_MAX_IN_FLIGHT_ENV, readUnoContactConcurrencyCeiling } = await import(
  "../src/core/contact/uno-contact-concurrency.ts",
);
const { UNO_CONTACT_RATE_LIMITS } = await import("../src/core/contact/uno-contact-rate-limit.ts");
const { UNO_CONTACT_REFUSAL_REASONS } = await import("../src/core/contact/uno-contact-submission.ts");
const { UNO_REQUEST_BODY_LIMITS } = await import("../src/core/contact/uno-request-body.ts");
const { UNO_REQUEST_INTEGRITY_LIMITS, readUnoForwardedTrust } = await import(
  "../src/core/contact/uno-request-integrity.ts",
);
const { readUnoContactPolicy, readUnoContactFormEnablement } = await import(
  "../src/adapters/mail/uno-contact-delivery-environment.ts",
);
const { selectUnoMailTransport } = await import("../src/adapters/mail/uno-mail-transport-selection.ts");
const { readUnoContactPlatformFacts, readUnoContactProtection } = await import("../src/core/contact/uno-contact-protection.ts");

const args = new Set(process.argv.slice(2));
const vocabularyOnly = args.has("--vocabulary");
const stateOnly = args.has("--state");

/** Print one titled list. */
function list(title, entries) {
  console.log(`\n${title}`);
  for (const entry of entries) console.log(`  ${entry}`);
}

/** The closed vocabularies: every answer, every refusal, every declared bound. */
function vocabulary() {
  console.log("contact endpoint — closed answer vocabulary");
  for (const answer of UNO_CONTACT_ANSWERS) {
    console.log(`  ${answer.status.padEnd(24)} ${String(answer.http).padEnd(4)} ${answer.means}`);
  }

  list("submission refusals (the field contract)", UNO_CONTACT_REFUSAL_REASONS);

  list("declared bounds", [
    `rate      ${UNO_CONTACT_RATE_LIMITS.burst} submissions per caller per ${UNO_CONTACT_RATE_LIMITS.windowMs} ms, ${UNO_CONTACT_RATE_LIMITS.keys} buckets`,
    `in flight ${UNO_CONTACT_CONCURRENCY_LIMITS.inFlight} per process (operator may set 1..${UNO_CONTACT_CONCURRENCY_LIMITS.maxInFlight} with ${UNO_CONTACT_MAX_IN_FLIGHT_ENV})`,
    `body      ${UNO_REQUEST_BODY_LIMITS.bytes} bytes, ${UNO_REQUEST_BODY_LIMITS.readTimeoutMs} ms to arrive, ${UNO_REQUEST_BODY_LIMITS.cleanupMs} ms to clean up`,
    `request   media type under ${UNO_REQUEST_INTEGRITY_LIMITS.mediaTypeChars} chars, host under ${UNO_REQUEST_INTEGRITY_LIMITS.hostChars}, caller under ${UNO_REQUEST_INTEGRITY_LIMITS.callerChars}, ${UNO_REQUEST_INTEGRITY_LIMITS.forwardedEntries} forwarded entries considered`,
  ]);
}

/**
 * This installation's state, as the endpoint would see it.
 *
 * A form appears only when all four are true: the operator enabled one, its Site and Page match this one, a transport is
 * selected, and the private policy is usable. Printing the four answers separately is what turns "no form" into a diagnosis.
 */
function state() {
  const trust = readUnoForwardedTrust(process.env);
  const form = readUnoContactFormEnablement();
  const transport = selectUnoMailTransport();
  const policy = readUnoContactPolicy();

  console.log("\nthis installation");
  console.log(
    `  forwarded headers  ${trust.trust === "platform" ? `trusted (${trust.reason})` : "untrusted (default): every caller shares one bucket"}`,
  );
  console.log(
    `  form declaration   ${form.declared ? `enabled for ${form.site ?? "(no Site)"} on ${form.page ?? "(no Page)"}` : "absent"}`,
  );
  console.log(
    `  transport          ${
      transport.status === "selected"
        ? `${transport.adapter} (${transport.transmits ? "transmits" : "non-transmitting"})`
        : transport.status === "invalid"
          ? `requested but unusable: ${transport.reason}`
          : "none selected"
    }`,
  );
  console.log(`  delivery policy    ${policy.ok ? "usable (recipient, sender and Reply-To are not printed)" : `unusable: ${policy.reason}`}`);
  console.log(`  in-flight ceiling  ${readUnoContactConcurrencyCeiling(process.env)}`);
  // `R2`: a transmitting adapter needs protection that covers every process, and the report says which one is claimed.
  const protection = readUnoContactProtection();
  const platform = readUnoContactPlatformFacts();
  console.log(
    `  abuse protection   ${
      protection.status === "declared"
        ? protection.kind === "attested"
          ? "platform (attested by the operator; Uno cannot verify it)"
          : "single-instance: the process-local limiter is verified present; that this is the only process is the operator's declaration"
        : protection.status === "invalid"
          ? "declared but unrecognised: use single-instance or platform"
          : "none declared — a per-process limiter only, so nothing may transmit"
    }`,
  );
  // `F1`: the platform evidence a single-instance declaration has to survive, named but never valued.
  if (platform.multiInstance) {
    console.log(
      `  platform evidence   multi-instance (${platform.markers.join(", ")}): a single-instance declaration is contradicted here`,
    );
  } else {
    console.log("  platform evidence   no multi-instance marker set");
  }
  if (transport.inert.length > 0) {
    console.log(`  configured, unused ${transport.inert.join(", ")} — selected only by UNO_CONTACT_TRANSPORT`);
  }

  const ready = form.declared && transport.status === "selected" && policy.ok;
  console.log(`\n  a form would be presented: ${ready ? "yes" : "no"}`);
  if (!ready) {
    console.log("  the endpoint would answer `off` or `unavailable`; nothing would be attempted and nothing would be sent.");
  }
}

if (!stateOnly) vocabulary();
if (!vocabularyOnly) state();
