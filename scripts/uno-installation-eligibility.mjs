/**
 * Foundation Uno — completed-generation eligibility.
 *
 * WHY THIS IS A SEPARATE MODULE. Eligibility used to be an opinion held separately by the installer, the generated launcher, `status` and rollback
 * selection. Four implementations of one contract is four chances to disagree, and they did: the launcher spawned Next for a generation that carried
 * only a build marker. The intent is that this file owns the contract and everything else consumes it.
 *
 * It depends on Node built-ins alone. It must never import the installer, read the source checkout, or require Next or pnpm to *exist in order to
 * decide* — it inspects what is there and answers. It performs no mutation, so asking "is this eligible?" can never change the answer.
 */
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { join, relative, sep, isAbsolute } from "node:path";

/**
 * Resolve one required runtime file, allowing a legitimate link but not one that escapes.
 *
 * Package managers link aggressively — a pnpm store link for `node_modules/next` is normal and correct. What is not correct is a link whose target
 * leaves the generation, because then "this generation is complete" would be a claim about bytes that belong to something else. So the resolved path
 * is compared to the resolved generation root, and the link itself is never the answer: the target is.
 */
export function inspectRuntimeFile(root, name) {
  try {
    const actual = realpathSync(join(root, name));
    const rel = relative(realpathSync(root), actual);
    if (rel === "" || rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
      return { ok: false, reason: "completion:runtime-unconfined", detail: name };
    }
    const info = statSync(actual);
    if (!info.isFile() || info.size === 0) return { ok: false, reason: "completion:runtime-invalid", detail: name };
    return { ok: true, path: actual };
  } catch {
    return { ok: false, reason: "completion:runtime-missing", detail: name };
  }
}

/**
 * The runtime prerequisites the shipped launcher actually needs.
 *
 * The launcher executes `node_modules/next/dist/bin/next`, so `.next/BUILD_ID` alone proves nothing: a directory with a build id and no server
 * binary would be called complete and then fail at startup, which is the failure mode this check exists to prevent.
 */
export function inspectRequiredRuntime(root) {
  const required = ["node_modules/next/package.json", "node_modules/next/dist/bin/next", ".next/BUILD_ID"];
  for (const name of required) {
    const result = inspectRuntimeFile(root, name);
    if (!result.ok) return result;
    if (name === ".next/BUILD_ID" && !readFileSync(result.path, "utf8").trim()) {
      return { ok: false, reason: "completion:runtime-invalid", detail: name };
    }
    if (name === "node_modules/next/package.json") {
      try {
        if (JSON.parse(readFileSync(result.path, "utf8")).name !== "next") {
          return { ok: false, reason: "completion:runtime-invalid", detail: name };
        }
      } catch {
        return { ok: false, reason: "completion:runtime-invalid", detail: name };
      }
    }
  }
  return { ok: true };
}



/** The installation-record version this build writes and reads. */
export const INSTALL_RECORD_VERSION = 1;


/** The completion record a prepared release carries. Its presence, and nothing else, makes a release eligible. */
export const RELEASE_COMPLETION_FILE = ".uno-complete";


/**
 * The checkpoint a preparation writes before it mutates a generation (`IC5.1`).
 *
 * It distinguishes "this release was being prepared and stopped" from "this release was never prepared", which a missing completion record
 * cannot: both look like an absent file. Its presence makes the generation ineligible, so an interrupted run cannot be activated or rolled
 * back into by accident, and it is removed only after the completion record has been written.
 */
export const PREPARING_FILE = ".uno-preparing";

/**
 * Project the six identity fields out of a validated completion record, or refuse.
 *
 * WHY PROJECTION RATHER THAN A SPREAD. `writeRecord` used to be handed whatever object the caller had to hand, and it copied four fields out of it.
 * A property that is `undefined` does not survive `JSON.stringify` — it is silently dropped — so a missing `generationId` or `metadataDigest`
 * produced an `installation.json` that simply did not mention it, with no error anywhere. An installation record that cannot name the generation it
 * points at is the defect; a record that *looks* like it names it but does not is worse, because nothing downstream can tell the difference.
 *
 * Each field is validated, not merely copied, and matched against the same pattern the completion reader uses. The UUID form is the one
 * `randomUUID()` produces, which is what `allocateGeneration()` allocates.
 */
const GENERATION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;

/** The six fields that together identify one physical generation. */
export const IDENTITY_FIELDS = Object.freeze(["generationId", "name", "version", "commit", "digest", "metadataDigest"]);

export function projectGenerationIdentity(completion) {
  if (completion === null || typeof completion !== "object" || Array.isArray(completion)) {
    return { ok: false, reason: "completion:identity-invalid" };
  }

  const fields = [
    ["name", NAME],
    ["version", VERSION],
    ["commit", COMMIT],
    ["digest", DIGEST],
    ["metadataDigest", DIGEST],
    ["generationId", GENERATION_ID],
  ];

  const identity = {};

  for (const [field, pattern] of fields) {
    const value = completion[field];
    if (!Object.hasOwn(completion, field) || typeof value !== "string" || !pattern.test(value)) {
      return { ok: false, reason: "completion:identity-invalid", detail: field };
    }
    identity[field] = value;
  }

  return { ok: true, identity: Object.freeze(identity) };
}

/**
 * Compare two projected identities field by field.
 *
 * Structural validity is `projectGenerationIdentity`'s job; this only answers agreement. Two malformed strings that happen to match are not a
 * valid identity, which is why callers project first.
 */
export function compareGenerationIdentity(actual, expected) {
  for (const field of IDENTITY_FIELDS) {
    if (!Object.hasOwn(actual, field) || !Object.hasOwn(expected, field) || actual[field] !== expected[field]) {
      return { ok: false, reason: "completion:identity-mismatch", detail: field };
    }
  }

  return { ok: true };
}



/**
 * The adopter-owned authorities an upgrade carries forward.
 *
 * This is the complete supported inventory, not a sample: the authored Pages and their declared media, the adopter's own brand content,
 * the dictionaries, the EFS manifest, the address map, the presentation and the action/place declarations. A path is listed when it is
 * *adopter-authored*; generated output (`public/_uno-generated`, `.next`, `node_modules`) is never preserved, because it is the
 * product's to regenerate.
 */
export const ADOPTER_PATHS = Object.freeze([
  "deployment/efs/content",
  "deployment/efs/capsule",
  // Compatibility only (`IC5.2`): no reader opens this directory, and `OPERATIONS.md` used to send operators here by mistake. It is preserved
  // so that artwork already placed there is not thrown away by an upgrade. It is **not** a media zone and nothing serves it.
  "deployment/efs/assets",
  "deployment/efs/manifest.json",
  "deployment/content/assets",
  "deployment/i18n",
  "deployment/actions.config.json",
  "deployment/uno.config.json",
  "deployment/site.config.json",
  "public/brand",
  // `IC5.2`: a served `platform` media zone the reader declares (`uno-owned-media.ts`). It was absent from this list, so a platform asset the
  // operator installed was silently lost on upgrade — the same defect class as `RR4-02`, found by reconciling zones against readers.
  "public/platform",
]);


export const COMMIT = /^[0-9a-f]{40}$/u;

export const DIGEST = /^[0-9a-f]{64}$/u;

export const NAME = /^[a-z0-9][a-z0-9._-]{0,63}$/u;

export const VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/u;


/**
 * Read one release's completion record, or `null` when the release is not complete.
 *
 * Eligibility is deliberately strict: a parseable record of the supported version, a digest, an exact commit, a name, a version, and a real
 * build beside it. A build marker alone answers `null`, which is what keeps an interrupted preparation out of activation and out of rollback.
 */
export function readCompletion(releasePath) {
  try {
    const record = JSON.parse(readFileSync(join(releasePath, RELEASE_COMPLETION_FILE), "utf8"));
    if (record.record !== INSTALL_RECORD_VERSION) return null;
    // `8.4`: projection is the structural identity contract, and `generationId` is part of it. Two generations can be prepared from one payload,
    // so a completion that does not name its own generation cannot be matched against an installation record — it must be ineligible, not tolerated.
    if (!projectGenerationIdentity(record).ok) return null;
    if (typeof record.name !== "string" || !NAME.test(record.name)) return null;
    if (typeof record.version !== "string" || !VERSION.test(record.version)) return null;
    if (typeof record.commit !== "string" || !COMMIT.test(record.commit)) return null;
    if (typeof record.digest !== "string" || !DIGEST.test(record.digest)) return null;
    // `7A`: a completion record that cannot state its metadata identity is not a completed generation this installer can reason about, and a
    // missing field must never compare equal to a verified one by both being `undefined`.
    if (typeof record.metadataDigest !== "string" || !DIGEST.test(record.metadataDigest)) return null;
    // `IC5.1`: the prepared-installation identity is part of eligibility. A generation that cannot state what adopter state it contains is
    // not a completed installation, however healthy its build directory looks.
    if (!Array.isArray(record.zones)) return null;
    for (const zone of record.zones) {
      if (zone === null || typeof zone !== "object") return null;
      if (!ADOPTER_PATHS.includes(zone.path)) return null;
      if (zone.digest !== null && (typeof zone.digest !== "string" || !DIGEST.test(zone.digest))) return null;
    }
    // `8.3`: the inventory must be **exactly** the supported ownership contract — no duplicates, no omissions. The shape loop above accepts a
    // record that repeats one zone and drops another, which makes "the prepared state is recorded" true of a record that does not record it.
    const seenZones = new Set();
    for (const zone of record.zones) {
      if (seenZones.has(zone.path)) return null;
      seenZones.add(zone.path);
    }
    if (seenZones.size !== ADOPTER_PATHS.length) return null;
    // `8.3`: rollback orders candidates by completion, so a timestamp that is not a real instant is not a cosmetic defect.
    if (typeof record.completedAt !== "string" || Number.isNaN(Date.parse(record.completedAt))) return null;
    // An unfinished preparation says so, and a marker that survives means the run stopped mid-write.
    if (existsSync(join(releasePath, PREPARING_FILE))) return null;
    // `8.3`: a build marker is not startup eligibility. The launcher executes the Next binary, so the completion contract now requires the actual
    // runtime: the Next package identity, the executable the launcher runs, and a nonempty build identity. Each may resolve through a legitimate
    // package-manager link, but not through one that leaves the generation.
    if (!inspectRequiredRuntime(releasePath).ok) return null;
    return record;
  } catch {
    return null;
  }
}
