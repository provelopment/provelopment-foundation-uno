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
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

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


/** A refusal in the one shape every consumer understands: a closed reason and the field or file that caused it. */
function refuse(reason, detail = null) {
  return { ok: false, reason, detail };
}

/** The generation directory the allocator builds, so a validator cannot invent a second naming convention. */
export function generationDirectoryName(record) {
  return `${record.name}-${record.version}-${record.digest.slice(0, 12)}-${record.generationId}`;
}

/**
 * Inspect one completed generation and say **why** it is ineligible, not merely that it is.
 *
 * The root is supplied by the caller, deliberately: deriving an installation root from the candidate's own path would make the candidate the
 * authority on its own confinement. `readCompletion` is the compatibility wrapper for callers that only need a record or `null`.
 */
export function inspectCompletedGeneration({ installationRoot, generationPath, expectedIdentity = null }) {
  if (typeof installationRoot !== "string" || typeof generationPath !== "string") return refuse("completion:path-required");

  let root;
  let releasesRoot;
  try {
    root = realpathSync(installationRoot);
    releasesRoot = realpathSync(join(installationRoot, "releases"));
  } catch {
    return refuse("generation:releases-absent", "releases");
  }

  // The generation must be a real directory: a link or junction here would let "this generation" mean bytes that belong to something else.
  let info;
  try {
    info = lstatSync(generationPath);
  } catch (error) {
    return refuse(error.code === "ENOENT" ? "generation:absent" : "generation:unreadable", generationPath);
  }
  if (info.isSymbolicLink() || !info.isDirectory()) return refuse("generation:invalid-file", generationPath);

  let generationReal;
  try {
    generationReal = realpathSync(generationPath);
  } catch {
    return refuse("generation:unreadable", generationPath);
  }

  // A direct child of `releases/`, physically inside the installation — not a sibling, not a nested path, not a traversal.
  const insideReleases = relative(releasesRoot, generationReal);
  if (insideReleases === "" || insideReleases.startsWith("..") || isAbsolute(insideReleases) || insideReleases.includes(sep)) {
    return refuse("generation:unconfined", generationPath);
  }
  if (relative(root, generationReal).startsWith("..")) return refuse("generation:unconfined", generationPath);

  // An unfinished preparation says so, and it is never cleaned up here: inspection is read-only.
  if (existsSync(join(generationReal, PREPARING_FILE))) return refuse("completion:preparing", PREPARING_FILE);

  const completionPath = join(generationReal, RELEASE_COMPLETION_FILE);
  let completionInfo;
  try {
    completionInfo = lstatSync(completionPath);
  } catch (error) {
    return refuse(error.code === "ENOENT" ? "completion:absent" : "completion:unreadable", RELEASE_COMPLETION_FILE);
  }
  if (completionInfo.isSymbolicLink() || !completionInfo.isFile()) return refuse("completion:invalid-file", RELEASE_COMPLETION_FILE);

  let bytes;
  try {
    bytes = readFileSync(completionPath, "utf8");
  } catch {
    return refuse("completion:unreadable", RELEASE_COMPLETION_FILE);
  }

  let record;
  try {
    record = JSON.parse(bytes);
  } catch {
    return refuse("completion:record-malformed", RELEASE_COMPLETION_FILE);
  }
  if (record === null || typeof record !== "object" || Array.isArray(record)) return refuse("completion:record-invalid", RELEASE_COMPLETION_FILE);
  if (record.record !== INSTALL_RECORD_VERSION) return refuse("completion:record-invalid", "record");

  // `8.4`: projection validates all six identity fields — a completion that cannot name its own generation is ineligible, not tolerated.
  const projected = projectGenerationIdentity(record);
  if (!projected.ok) return projected;

  // A correctly formatted identity inside the wrong generation directory is still the wrong generation.
  if (basename(generationReal) !== generationDirectoryName(record)) return refuse("completion:identity-mismatch", "generationId");

  // `IC5.1`: the prepared-installation identity is part of eligibility.
  if (!Array.isArray(record.zones)) return refuse("completion:zones-invalid", "zones");
  const seenZones = new Set();
  for (const zone of record.zones) {
    if (zone === null || typeof zone !== "object") return refuse("completion:zones-invalid", "zones");
    if (!ADOPTER_PATHS.includes(zone.path)) return refuse("completion:zones-invalid", zone.path);
    if (zone.digest !== null && (typeof zone.digest !== "string" || !DIGEST.test(zone.digest))) return refuse("completion:zones-invalid", zone.path);
    // `8.3`: exact membership — no duplicates, no omissions.
    if (seenZones.has(zone.path)) return refuse("completion:zone-duplicate", zone.path);
    seenZones.add(zone.path);
  }
  if (seenZones.size !== ADOPTER_PATHS.length) return refuse("completion:zone-missing", "zones");

  // `8.3`: rollback orders candidates by completion, so a timestamp that is not a real instant is not a cosmetic defect.
  if (typeof record.completedAt !== "string" || Number.isNaN(Date.parse(record.completedAt))) return refuse("completion:timestamp-invalid", "completedAt");

  // `8.3`: a build marker is not startup eligibility; the launcher executes the Next binary.
  const runtime = inspectRequiredRuntime(generationReal);
  if (!runtime.ok) return runtime;

  // Agreement is meaningful only after both identities are structurally valid, which is why projection ran first.
  if (expectedIdentity !== null) {
    const expected = projectGenerationIdentity(expectedIdentity);
    if (!expected.ok) return expected;
    const agreement = compareGenerationIdentity(projected.identity, expected.identity);
    if (!agreement.ok) return agreement;
  }

  return { ok: true, path: generationReal, completion: record };
}

/**
 * Compatibility wrapper: the completion record, or `null` when the generation is not eligible.
 *
 * The installation root is derived here **only** because existing callers pass one path. New consumers call
 * `inspectCompletedGeneration` with the root they already know, so a candidate never becomes the authority on its own confinement.
 */
export function readCompletion(releasePath) {
  const generationPath = resolve(releasePath);
  const result = inspectCompletedGeneration({ installationRoot: dirname(dirname(generationPath)), generationPath });
  return result.ok ? result.completion : null;
}


/**
 * Read and validate `installation.json`, saying **which** kind of failure occurred.
 *
 * `null` from `activeRelease` cannot distinguish a fresh target from a damaged installation, and those two demand opposite responses: one may be
 * prepared fresh, the other must be refused. Read-only — it never repairs, deletes or recreates anything.
 */
export function readValidatedInstallationRecord(installationRoot) {
  if (typeof installationRoot !== "string" || installationRoot.length === 0) return refuse("installation:root-required");

  let root;
  try {
    root = realpathSync(installationRoot);
  } catch {
    return refuse("installation:root-absent", installationRoot);
  }

  const path = join(root, "installation.json");
  let info;
  try {
    info = lstatSync(path);
  } catch (error) {
    return refuse(error.code === "ENOENT" ? "installation:record-absent" : "installation:record-unreadable", "installation.json");
  }
  // A linked record would let the active pointer live outside the installation it claims to describe.
  if (info.isSymbolicLink() || !info.isFile()) return refuse("installation:record-invalid-file", "installation.json");

  let bytes;
  try {
    bytes = readFileSync(path, "utf8");
  } catch {
    return refuse("installation:record-unreadable", "installation.json");
  }

  let record;
  try {
    record = JSON.parse(bytes);
  } catch {
    return refuse("installation:record-malformed", "installation.json");
  }
  if (record === null || typeof record !== "object" || Array.isArray(record)) return refuse("installation:record-invalid", "record");
  if (record.record !== INSTALL_RECORD_VERSION) return refuse("installation:record-invalid", "record");

  // The record must carry the same six-field identity a completion does, validated the same way.
  const projected = projectGenerationIdentity(record);
  if (!projected.ok) return projected;

  if (typeof record.active !== "string" || record.active.length === 0 || !isAbsolute(record.active)) {
    return refuse("installation:record-invalid", "active");
  }

  // `previous` is the generation this one replaced: absent on a fresh install, otherwise an absolute path to a generation that existed.
  if (record.previous !== undefined && record.previous !== null) {
    if (typeof record.previous !== "string" || record.previous.length === 0 || !isAbsolute(record.previous)) {
      return refuse("installation:record-invalid", "previous");
    }
  }

  return { ok: true, record };
}

/**
 * May this target be prepared as a fresh installation, and what is it replacing?
 *
 * WHY THIS EXISTS. `activeRelease` answers `null` for four different situations, and preparation treated all four as "empty target": an
 * installation that was never installed, an installation whose record is damaged, an installation whose record names a generation that cannot
 * start, and an installation that finished but lost its record. Only the first is a fresh target. Preparing the others is a **silent repair** —
 * the new record would repoint the installation without the predecessor's adopter state, so the operator's Pages and dictionaries would be
 * discarded by a command that reported success.
 *
 * The answer is therefore three-valued, and it is derived from what is physically present rather than from the absence of a pointer:
 *
 *   · `fresh: true`  — nothing completed lives here. A never-installed target, an empty directory, or a target holding only generations that
 *                      an interrupted preparation abandoned (which reclamation may remove under its own narrow rules).
 *   · `fresh: false` — a validated record names an eligible active generation, which becomes the predecessor the upgrade adopts from.
 *   · refusal        — damaged state. It is named, not repaired: ineligibility is never deletion authority and never preparation authority.
 *
 * Read-only, like every other inspector in this file.
 */
export function inspectInstallTarget(installationRoot) {
  if (typeof installationRoot !== "string" || installationRoot.length === 0) return refuse("installation:root-required");

  let info;
  try {
    info = lstatSync(installationRoot);
  } catch (error) {
    // A target that does not exist yet is the ordinary fresh case: `install` creates it.
    return error.code === "ENOENT" ? { ok: true, fresh: true, previous: null } : refuse("installation:root-unreadable", installationRoot);
  }
  if (info.isSymbolicLink() || !info.isDirectory()) return refuse("installation:root-invalid", installationRoot);

  const installed = readValidatedInstallationRecord(installationRoot);
  if (installed.ok) {
    const active = inspectCompletedGeneration({
      installationRoot,
      generationPath: installed.record.active,
      expectedIdentity: installed.record,
    });
    // A record pointing at something that cannot start is damaged state. Installing over it would repoint the installation and leave the
    // operator's adopter content behind in a generation nothing will ever adopt from again.
    if (!active.ok) return refuse("installation:active-ineligible", active.detail ?? active.reason);
    return { ok: true, fresh: false, previous: active.path, record: installed.record, completion: active.completion };
  }

  // Every failure other than genuine absence is damage, and damage is refused rather than replaced.
  if (installed.reason !== "installation:record-absent") return installed;

  // Record absent. That is only a fresh target when nothing here has ever completed: a completed generation with no pointer is a lost
  // record, and the only honest answer is to tell the operator to restore it.
  let entries = [];
  try {
    entries = readdirSync(join(installationRoot, "releases"), { withFileTypes: true });
  } catch {
    // No releases root, or an unreadable one: there is nothing completed to contradict a fresh preparation.
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const candidate = inspectCompletedGeneration({
      installationRoot,
      generationPath: join(installationRoot, "releases", entry.name),
    });
    if (candidate.ok) return refuse("installation:record-absent-but-completed", candidate.path);
  }

  return { ok: true, fresh: true, previous: null };
}

/**
 * The authoritative answer to "what is serving?".
 *
 * Identity agreement is not repeated here: `inspectCompletedGeneration` already compares the completion against `expectedIdentity`, so this function
 * only sequences the two readers and carries the record forward.
 */
export function inspectActiveInstallation(installationRoot) {
  const installed = readValidatedInstallationRecord(installationRoot);
  if (!installed.ok) return installed;

  const candidate = inspectCompletedGeneration({
    installationRoot,
    generationPath: installed.record.active,
    expectedIdentity: installed.record,
  });
  if (!candidate.ok) return candidate;

  return { ...candidate, installationRecord: installed.record };
}
