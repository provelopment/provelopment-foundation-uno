/**
 * Foundation Uno — report the action and place configuration (`F1`).
 *
 * WHAT THIS IS. The operator's read-out for maps, directions and booking: which capability is configured, which is deliberately
 * disabled, which is invalid and why, and which places each Site may publish — for one Site, from the files the server reads.
 *
 * WHAT IT NEVER PRINTS. A recipient, a sender, a credential, a full destination or a coordinate. It names a capability's state, the
 * provider that would answer, the closed refusal reason when one applies, and each place's id with its exposure and surface grants.
 *
 * WHAT IT DOES NOT DO. It sends nothing, opens no socket and follows no URL: every value here is a local declaration that has already
 * been validated.
 */
// Node strips the types; these hooks teach its resolver the extensionless relative imports this repository uses.
import { registerHooks } from "node:module";

import { resolve as resolveTypeScript } from "./uno-typescript-resolve.mjs";

registerHooks({ resolve: resolveTypeScript });

const { readUnoActionFacts } = await import("../src/config/uno-action-capabilities.ts");
const { projectUnoPublicPlace } = await import("../src/core/geo/uno-place-resolution.ts");

const facetId = process.env.UNO_REPORT_FACET ?? "foundation";
const siteId = process.env.UNO_REPORT_SITE ?? "main";

const facts = readUnoActionFacts({ facetId, siteId });

function state(label, capability) {
  if (capability.kind === "configured") return `${label.padEnd(12)} configured (${capability.provider})`;
  if (capability.kind === "invalid") return `${label.padEnd(12)} invalid: ${capability.reason} — fix it; this is not the disabled state`;
  return `${label.padEnd(12)} disabled (the deliberate off state)`;
}

console.log(`Foundation Uno — action and place configuration for ${facetId}/${siteId}`);
if (facts.fileRefusal !== null) {
  console.log(`  the file was refused  ${facts.fileRefusal}`);
}
console.log(`  ${state("maps", facts.maps)}`);
console.log(`  ${state("booking", facts.booking)}`);
if (facts.site === null) {
  console.log("  no declaration        this Site has no action block, so nothing is offered");
} else {
  if (facts.site.refusedPlaces.length > 0) {
    for (const refused of facts.site.refusedPlaces) {
      console.log(`  place #${refused.index} refused     ${refused.reason}`);
    }
  }
  for (const place of facts.site.places) {
    const projection = projectUnoPublicPlace({ place, locale: process.env.UNO_REPORT_LOCALE ?? "en-001" });
    const published = projection.kind === "available" ? "published" : `not published (${projection.kind})`;
    console.log(
      `  place ${place.id.padEnd(14)} ${place.exposure}, grants [${place.expose.join(", ")}], ${published}`,
    );
  }
}
console.log("\n  nothing was sent and no destination was contacted.");
