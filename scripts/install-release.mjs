/**
 * Foundation Uno — the release installer, upgrader, verifier and rollback (`U06`, completed by CR4 and CR5).
 *
 * WHAT THIS IS. The one supported way to put a Foundation Uno release on a machine. It is **shipped inside the release**
 * (`scripts/install-release.mjs`), so an adopter needs neither the source checkout nor this repository: the directory they were handed
 * is enough to verify, install, start, upgrade and roll back.
 *
 * THE OPERATOR COMMANDS — the ones `OPERATIONS.md` documents and the distribution gate executes literally, from outside the checkout:
 *
 *   node scripts/install-release.mjs verify   <release dir>
 *   node scripts/install-release.mjs install  <release dir> <installation dir> [fresh|upgrade]
 *   node scripts/install-release.mjs upgrade  <release dir> <installation dir>
 *   node scripts/install-release.mjs rollback <installation dir>
 *
 * A RELEASE IS VERIFIED BEFORE ANYTHING IS WRITTEN. `MANIFEST.sha256` names every file and its digest; `RELEASE.json` records the
 * exact source commit, the name, the version, the toolchain the release expects and the aggregate digest. Every entry is checked —
 * present, a file, the right bytes — and the tree is checked the other way too: a file the manifest does not name is a refusal.
 * Manifest paths are confined to canonical relative paths, so no entry can name a parent, an absolute path or a Windows separator.
 *
 * WHAT "VERIFIED" DOES AND DOES NOT MEAN. The digest inside a release proves the release is **self-consistent** — the files are the
 * files it describes. It cannot authenticate the release, because whoever rewrote a file could rewrite the digest too. The trust anchor
 * is external: the release's `SHA256SUMS`/archive checksum, compared against a value the operator obtained from the publisher by another
 * channel. This file never claims otherwise.
 *
 * WHAT AN UPGRADE PRESERVES. Every supported adopter-owned authority — authored Pages and their media, the EFS manifest, the
 * presentation, the address map, the action/place declarations, the dictionaries and the branding artwork — is copied from the live
 * installation into the new release before it is built, so an upgrade replaces the product and never the adopter's work.
 *
 * WHEN AN ACTIVATION HAPPENS. Only after a release has been *prepared and completed*: dependencies installed, build succeeded, the
 * required runtime files present, and a `.uno-complete` record written with that release's own identity. The installation record that
 * names the active release is then replaced **atomically** (write, then rename). A build marker alone is never completion, a directory
 * left by an interrupted run is never adopted, and an interrupted or refused run leaves the previous release serving.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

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

/** The keys an expected-identity record may state (`RR4-04`), and every one it must state. */
const EXPECTED_KEYS = Object.freeze(["format", "name", "version", "identity", "commit", "payload", "metadata", "files"]);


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

const COMMIT = /^[0-9a-f]{40}$/u;
const DIGEST = /^[0-9a-f]{64}$/u;
const NAME = /^[a-z0-9][a-z0-9._-]{0,63}$/u;
const VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/u;

/**
 * True for one canonical, confined release path.
 *
 * The path must be relative, use forward slashes, carry no control character and have no `.`/`..` segment. Beyond that it is *not* restricted
 * to a conservative character set: real Next.js source paths contain route groups and dynamic segments — `src/app/(demo)/layout.tsx`,
 * `src/app/[locale]/page.tsx` — so a narrow allowlist would refuse the product's own tree while pretending to add safety.
 */
function isSafeManifestPath(path) {
  if (path.length === 0 || path.length > 512) return false;
  if (path.startsWith("/") || path.startsWith("\\")) return false;
  if (/[\\\u0000-\u001f\u007f]/u.test(path)) return false;
  return path.split("/").every((segment) => segment.length > 0 && segment !== "." && segment !== "..");
}

const hash = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

/** The aggregate digest of a manifest's entries, exactly as the packager computes it. */
export function hashList(entries) {
  return createHash("sha256")
    .update(entries.map(([path, digest]) => `${digest}  ${path}`).join("\n"))
    .digest("hex");
}

/** Read `MANIFEST.sha256` into confined, unique `[path, digest]` pairs, or refuse with the offending line. */
function readManifest(releaseDir) {
  const manifestPath = join(releaseDir, "MANIFEST.sha256");
  if (!existsSync(manifestPath)) return { ok: false, reason: "install:manifest-missing" };
  const entries = [];
  const seen = new Set();
  for (const line of readFileSync(manifestPath, "utf8").split("\n")) {
    if (line.trim().length === 0) continue;
    const match = /^([0-9a-f]{64}) {2}(.+)$/u.exec(line);
    if (match === null) return { ok: false, reason: "install:manifest-malformed" };
    const path = match[2];
    if (!isSafeManifestPath(path)) return { ok: false, reason: `install:manifest-path-unsafe:${path}` };
    if (seen.has(path)) return { ok: false, reason: `install:manifest-duplicate:${path}` };
    seen.add(path);
    entries.push([path, match[1]]);
  }
  if (entries.length === 0) return { ok: false, reason: "install:manifest-malformed" };
  return { ok: true, entries, listed: seen };
}

/**
 * Validate the release's recorded identity.
 *
 * Each field is required, and each refusal names the field: an exact commit, a name, a version, a supported toolchain, a file count that
 * agrees with the manifest, and an aggregate digest that agrees with the file digests. A release that cannot state these is not
 * identifiable, and an unidentifiable release is not installable.
 */
function factsIssue(facts, entryCount, digest) {
  if (facts === null || typeof facts !== "object" || Array.isArray(facts)) return "install:facts-malformed";
  if (facts.record !== INSTALL_RECORD_VERSION) return "install:facts-record-unsupported";
  // `IC4.2`: the payload says which kind of identity it carries, and an absent or unknown kind is not a candidate.
  if (facts.identity !== "candidate" && facts.identity !== "fixture") return "install:facts-identity-invalid";
  if (typeof facts.name !== "string" || !NAME.test(facts.name)) return "install:facts-name-invalid";
  if (typeof facts.version !== "string" || !VERSION.test(facts.version)) return "install:facts-version-invalid";
  if (typeof facts.commit !== "string" || !COMMIT.test(facts.commit)) return "install:facts-commit-invalid";
  const toolchain = facts.toolchain;
  if (
    toolchain === null ||
    typeof toolchain !== "object" ||
    typeof toolchain.node !== "string" ||
    typeof toolchain.pnpm !== "string"
  ) {
    return "install:facts-toolchain-missing";
  }
  if (facts.files !== entryCount) return "install:facts-file-count-mismatch";
  if (typeof facts.digest !== "string" || !DIGEST.test(facts.digest)) return "install:facts-digest-invalid";
  if (facts.digest !== digest) return "install:digest-mismatch";
  return null;
}

/**
 * The expected identity a publisher stated by another channel, parsed into a map, or a named refusal (`RR4-04`).
 *
 * Every line is `key value`; `#` starts a comment. A value that is missing, unknown or ill-formed is refused rather than ignored,
 * because silently skipping the one line that mattered is how an expected-identity check becomes decorative.
 */
function readExpected(path) {
  let text;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    return { ok: false, reason: "install:expect-missing" };
  }
  const values = new Map();
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (line === "" || line.startsWith("#")) continue;
    const [key, value, ...rest] = line.split(/\s+/u);
    if (key === undefined || value === undefined || rest.length > 0) return { ok: false, reason: "install:expect-malformed" };
    if (!EXPECTED_KEYS.includes(key)) return { ok: false, reason: `install:expect-unknown-key:${key}` };
    if (values.has(key)) return { ok: false, reason: `install:expect-duplicate-key:${key}` };
    values.set(key, value);
  }
  for (const key of EXPECTED_KEYS) {
    if (key !== "identity" && !values.has(key)) return { ok: false, reason: `install:expect-incomplete:${key}` };
  }
  if (values.get("format") !== "1") return { ok: false, reason: "install:expect-format-unsupported" };
  return { ok: true, values };
}

/**
 * Compare a verified payload against the expected identity, refusing with the **field** that disagreed.
 *
 * This is the only place a received release is compared with something it could not have written itself. It is an expected-value
 * comparison, not a signature: it proves the payload is the one the publisher described, and nothing about who that publisher is.
 */
function expectedIssue(expectation, facts, metadataDigest) {
  const pairs = [
    ["name", facts.name],
    ["version", facts.version],
    ["commit", facts.commit],
    ["payload", facts.digest],
    ["metadata", metadataDigest],
    ["files", String(facts.files)],
  ];
  for (const [key, actual] of pairs) {
    const expected = expectation.values.get(key);
    if (expected !== undefined && expected !== actual) return `install:expect-mismatch:${key}:expected=${expected}:actual=${actual}`;
  }
  return null;
}

/** The digest of the shipped `RELEASE.json` bytes, which is the metadata identity an operator compares. */
function metadataDigestOf(releaseDir) {
  const path = join(releaseDir, "RELEASE.json");
  if (!existsSync(path)) return null;
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

/**
 * The Node requirement forms this release contract actually understands, and the pnpm major line it supports.
 *
 * `IC4.3`: a field holding a string is not a requirement anyone checked. These are the only forms the installer can evaluate, so any
 * other declaration is refused as unsupported rather than silently treated as satisfied — the failure mode this replaces.
 */
const NODE_REQUIREMENT = /^(>=|\^|~)?(\d+)(?:\.(\d+|x|\*))?(?:\.(\d+|x|\*))?$/u;
const SUPPORTED_PNPM_MAJOR = 9;

/** Parse a supported Node requirement, or `null` when the form is not one this contract can evaluate. */
function parseNodeRequirement(range) {
  if (typeof range !== "string") return null;
  const match = NODE_REQUIREMENT.exec(range.trim());
  if (match === null) return null;
  const [, op = "", major, minor, patch] = match;
  const wild = (value) => value === undefined || value === "x" || value === "*";
  // `26.x.5` states a wildcard above a component and is not a form this contract evaluates.
  if (wild(minor) && !wild(patch)) return null;
  return {
    op,
    major: Number(major),
    minor: wild(minor) ? null : Number(minor),
    patch: wild(patch) ? null : Number(patch),
  };
}

/** True when a runtime version satisfies a parsed requirement. */
function satisfiesNode(requirement, runtime) {
  const compare = (left, right) =>
    left.major !== right.major ? left.major - right.major : left.minor !== right.minor ? left.minor - right.minor : left.patch - right.patch;
  const floor = { major: requirement.major, minor: requirement.minor ?? 0, patch: requirement.patch ?? 0 };
  switch (requirement.op) {
    case ">=":
      return compare(runtime, floor) >= 0;
    case "^":
      return runtime.major === requirement.major && compare(runtime, floor) >= 0;
    case "~":
      return runtime.major === requirement.major && runtime.minor === floor.minor && compare(runtime, floor) >= 0;
    default:
      if (requirement.minor === null) return runtime.major === requirement.major;
      if (requirement.patch === null) return runtime.major === requirement.major && runtime.minor === requirement.minor;
      return compare(runtime, floor) === 0;
  }
}

/** The running Node version, parsed. */
function runtimeNode() {
  const [major, minor, patch] = String(process.versions.node).split(".").map(Number);
  return { major, minor, patch, text: String(process.versions.node) };
}

/**
 * The declared toolchain, evaluated against this contract and the process that would do the work (`IC4.3`).
 *
 * Two questions are asked of each declaration, and they are different: is this a form the installer can evaluate, and is the evaluation
 * true here? A release that declares `>=99` is well-formed and unusable; a release that declares `latest` is unusable because nobody can
 * say. Both are refused, with the declaration quoted.
 */
function toolchainIssue(facts) {
  const requirement = parseNodeRequirement(facts.toolchain.node);
  if (requirement === null) return `install:toolchain-node-unsupported-range:${facts.toolchain.node}`;
  const runtime = runtimeNode();
  if (!satisfiesNode(requirement, runtime)) {
    return `install:toolchain-node-unsatisfied:required=${facts.toolchain.node}:actual=${runtime.text}`;
  }
  const pnpm = /^pnpm@(\d+)\.(\d+)\.(\d+)$/u.exec(facts.toolchain.pnpm);
  if (pnpm === null) return `install:toolchain-pnpm-unsupported:${facts.toolchain.pnpm}`;
  if (Number(pnpm[1]) < SUPPORTED_PNPM_MAJOR) return `install:toolchain-pnpm-unsupported:${facts.toolchain.pnpm}`;
  return null;
}

/**
 * The release metadata against the application it actually ships (`IC4.3`).
 *
 * `RELEASE.json` is a claim *about* `package.json`. Both travel in the same payload, so neither is authority over the other — but if they
 * disagree the payload does not describe one application, and an operator cannot tell which of the two the build would use. The
 * comparison is therefore made here, on the shipped bytes, with both values named in the refusal.
 */
function metadataContractIssue(releaseDir, facts, listed) {
  if (!listed.has("package.json")) return { reason: "install:metadata-package-not-in-manifest" };
  const path = join(releaseDir, "package.json");
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return { reason: "install:metadata-package-malformed" };
  }
  if (manifest === null || typeof manifest !== "object" || Array.isArray(manifest)) {
    return { reason: "install:metadata-package-malformed" };
  }
  if (manifest.name !== facts.name) return { reason: `install:metadata-name-mismatch:package=${manifest.name}:facts=${facts.name}` };
  if (manifest.version !== facts.version) {
    return { reason: `install:metadata-version-mismatch:package=${manifest.version}:facts=${facts.version}` };
  }
  const declaredNode = String(manifest.engines?.node ?? "");
  if (declaredNode !== facts.toolchain.node) {
    return { reason: `install:metadata-toolchain-node-mismatch:package=${declaredNode}:facts=${facts.toolchain.node}` };
  }
  const declaredPnpm = String(manifest.packageManager ?? "");
  if (declaredPnpm !== facts.toolchain.pnpm) {
    return { reason: `install:metadata-toolchain-pnpm-mismatch:package=${declaredPnpm}:facts=${facts.toolchain.pnpm}` };
  }
  return { ok: true, manifest };
}

/** Verify every file, the tree digest and the recorded facts, before anything is written. */
export function verifyRelease(releaseDir, options = {}) {
  const manifest = readManifest(releaseDir);
  if (!manifest.ok) return manifest;
  const { entries, listed } = manifest;
  const physicalRoot = physicalPath(releaseDir);
  const canonical = new Map();
  for (const [path, digest] of entries) {
    // `IC4.4`: portable names, one physical file per manifest entry, and no file reached through a link or outside the release.
    const segments = path.split("/");
    for (const segment of segments) {
      const segmentIssue = unsafeSegment(segment);
      if (segmentIssue !== null) return { ok: false, reason: `${segmentIssue}:${path}` };
    }
    if (path.startsWith("/") || path.includes("\\") || segments.includes("..")) {
      return { ok: false, reason: `install:manifest-path-not-relative:${path}` };
    }
    const alias = path.toLowerCase();
    if (canonical.has(alias)) return { ok: false, reason: `install:duplicate-canonical-path:${canonical.get(alias)}:${path}` };
    canonical.set(alias, path);

    const absolute = join(releaseDir, path);
    if (!existsSync(absolute) || !statSync(absolute).isFile()) return { ok: false, reason: `install:missing-file:${path}` };
    if (lstatSync(absolute).isSymbolicLink()) return { ok: false, reason: `install:release-file-link:${path}` };
    const physical = physicalPath(absolute);
    const relation = relative(physicalRoot.toLowerCase(), physical.toLowerCase());
    if (relation.startsWith("..") || isAbsolute(relation) || relation === "") {
      return { ok: false, reason: `install:release-file-escapes:${path}:${physical}` };
    }
    if (hash(absolute) !== digest) return { ok: false, reason: `install:file-mismatch:${path}` };
  }
  const unexpected = [];
  const walk = (path, prefix) => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const relativePath = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
      if (entry.isDirectory()) walk(join(path, entry.name), relativePath);
      else if (!listed.has(relativePath) && relativePath !== "MANIFEST.sha256" && relativePath !== "RELEASE.json") {
        unexpected.push(relativePath);
      }
    }
  };
  walk(releaseDir, "");
  if (unexpected.length > 0) return { ok: false, reason: `install:unexpected-file:${unexpected.sort()[0]}` };

  const digest = hashList(entries);
  const factsPath = join(releaseDir, "RELEASE.json");
  if (!existsSync(factsPath)) return { ok: false, reason: "install:facts-missing" };
  let facts;
  try {
    facts = JSON.parse(readFileSync(factsPath, "utf8"));
  } catch {
    return { ok: false, reason: "install:facts-malformed" };
  }
  const issue = factsIssue(facts, entries.length, digest);
  if (issue !== null) return { ok: false, reason: issue };
  // `IC4.3`: the metadata must describe the application that shipped beside it, and the toolchain must be one this contract can
  // evaluate and that the working process actually satisfies.
  const metadata = metadataContractIssue(releaseDir, facts, listed);
  if (metadata.ok !== true) return { ok: false, reason: metadata.reason };
  const toolchain = toolchainIssue(facts);
  if (toolchain !== null) return { ok: false, reason: toolchain };
  const metadataDigest = metadataDigestOf(releaseDir);
  if (options.expect !== undefined) {
    const expectation = readExpected(resolve(options.expect));
    if (!expectation.ok) return expectation;
    const mismatch = expectedIssue(expectation, facts, metadataDigest);
    if (mismatch !== null) return { ok: false, reason: mismatch };
  }
  return { ok: true, digest, metadataDigest, identity: facts.identity ?? null, facts };
}


/** Run one command in a directory, and return whether it succeeded with its last output lines. */
function run(command, args, cwd) {
  // `CI=1` makes pnpm non-interactive: without a TTY it refuses to purge or re-link a modules directory unattended.
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    shell: process.platform === "win32",
    env: { ...process.env, CI: "1" },
    // A bounded command can fail; it can never hang the installer or the gate that drives it.
    timeout: 900_000,
    killSignal: "SIGKILL",
  });
  return { ok: result.status === 0, output: `${result.stdout ?? ""}${result.stderr ?? ""}`.slice(-4000) };
}

/**
 * Write a release's completion record.
 *
 * This is the boundary the rest of the file trusts. It is written **last**, after the dependencies installed, the build succeeded and the
 * runtime files are present, and it carries the release's own identity. A directory with a `.next/BUILD_ID` and no completion record is an
 * interrupted preparation, not a release.
 */
function writeCompletion(releasePath, facts, digest, metadataDigest, mode, preserved) {
  const record = {
    record: INSTALL_RECORD_VERSION,
    name: facts.name,
    version: facts.version,
    commit: facts.commit,
    // `IC5.1`: two identities. `digest` is the **distributed payload** this generation was prepared from; `zones` is what the *prepared
    // installation* actually contains after the adopter's state was carried in. They are deliberately different, and a generation whose
    // zones do not match what was adopted is not the generation the operator was promised.
    digest,
    // `7A`: the metadata identity is carried separately from the payload digest. `RELEASE.json` bytes are not the payload, and a payload that
    // matches while the publisher's metadata does not is a different release. Absent metadata must not silently compare equal to anything.
    metadataDigest,
    toolchain: { node: facts.toolchain.node, pnpm: facts.toolchain.pnpm },
    mode,
    preserved,
    zones: zoneState(releasePath),
    completedAt: new Date().toISOString(),
  };
  writeFileSync(join(releasePath, RELEASE_COMPLETION_FILE), `${JSON.stringify(record, null, 2)}\n`, "utf8");
  return record;
}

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

/**
 * The content identity of one adopter-owned zone, or `null` when the zone is absent (`IC5.1`).
 *
 * `RR4-02`/`RR4-03`: the payload digest cannot stand in for this. A prepared installation contains adopter modifications, so its identity is
 * not the distributed release's identity — the two must be separable or "the adopter's work is preserved" cannot be stated, only hoped for.
 * The digest is over relative paths, kinds and contents (or link targets), so a deletion changes it: an overlay that silently restored an
 * obsolete starter file would produce a different digest and be caught.
 */
export function zoneDigest(zonePath) {
  if (!existsSync(zonePath)) return null;
  const entries = [];
  const walk = (dir, prefix) => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((left, right) => (left.name < right.name ? -1 : 1))) {
      const relativePath = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
      const absolute = join(dir, entry.name);
      if (entry.isSymbolicLink()) {
        entries.push(`${relativePath} link ${readlinkSync(absolute).replaceAll("\\", "/")}`);
        continue;
      }
      if (entry.isDirectory()) {
        entries.push(`${relativePath} dir`);
        walk(absolute, relativePath);
        continue;
      }
      entries.push(`${relativePath} file ${hash(absolute)}`);
    }
  };
  if (lstatSync(zonePath).isFile()) return createHash("sha256").update(`file ${hash(zonePath)}`).digest("hex");
  walk(zonePath, "");
  return createHash("sha256").update(entries.join("\n")).digest("hex");
}

/** The recorded identity of every adopter-owned zone, absent zones included as `null`. */
export function zoneState(root) {
  return ADOPTER_PATHS.map((path) => ({ path, digest: zoneDigest(join(root, path)) }));
}

/**
 * Carry the adopter's state into a prepared generation by **replacing** each zone, not by overlaying it (`RR4-02`/`RR4-03`).
 *
 * The old overlay copied each live zone on top of the payload's starter copy. That preserves modifications and additions, and it **cannot**
 * express a deletion: a file the adopter removed is absent from the live zone, so nothing is copied over it, and the starter file the
 * payload just laid down survives. The adopter's deliberate deletion is silently undone by the next upgrade.
 *
 * Replacement is the fix. For every zone the live installation has, the payload's copy is removed and the live one is copied in whole, so the
 * prepared generation contains exactly what the adopter had. For a zone the live installation does *not* have — a supported declaration the
 * adopter deliberately removed — the payload's copy is removed too and nothing is created. Starter content is for a **fresh** installation
 * only (`IC5.2`).
 */
function adoptInto(releasePath, liveDir, preserved) {
  for (const path of ADOPTER_PATHS) {
    const from = join(liveDir, path);
    const to = join(releasePath, path);
    // Never copy a path onto itself: a reactivation of the active release would otherwise read and write one directory at once.
    if (existsSync(to) && physicalPath(from) === physicalPath(to)) {
      preserved.push(path);
      continue;
    }
    rmSync(to, { recursive: true, force: true });
    if (!existsSync(from)) continue;
    mkdirSync(dirname(to), { recursive: true });
    cpSync(from, to, { recursive: true });
    preserved.push(path);
  }
}


/**
 * Write the operator launcher.
 *
 * WHY A LAUNCHER AND NOT A LINK. The product refuses a **symlinked source root** on purpose: a confined read whose root is a link could be
 * repointed behind the product's back. An installation entered through a link therefore served nothing, which is how this design was found.
 * The installation is a real directory, the active release is a real directory inside it, and the launcher reads the record and starts the
 * server **in that directory**, so `process.cwd()` is always a physical path.
 */
function writeLauncher(root) {
  const body = [
    "#!/usr/bin/env node",
    "/** Foundation Uno — the installation launcher. Starts the active release from its own physical directory. */",
    'import { existsSync, readFileSync } from "node:fs";',
    'import { spawn } from "node:child_process";',
    "import { dirname, join, resolve } from \"node:path\";",
    "",
    'import { fileURLToPath } from "node:url";',
    "const root = dirname(fileURLToPath(import.meta.url));",
    "const record = JSON.parse(readFileSync(join(root, \"installation.json\"), \"utf8\"));",
    "const active = resolve(record.active);",
    // `8.10`: startup now applies the same structural contract the installer and `status` use. A build directory alone is not startup eligibility:
    // a generation with no completion record — an interrupted or hand-copied directory — or one still carrying a preparation checkpoint is refused
    // before any child process exists, so the launcher cannot serve something the rest of the installation does not consider completed.
    "if (!existsSync(join(active, \".uno-complete\")) || existsSync(join(active, \".uno-preparing\"))) {",
    "  console.error(JSON.stringify({ ok: false, reason: \"start:generation-not-complete\" }));",
    "  process.exitCode = 1;",
    "} else {",
    "  const args = [join(active, \"node_modules/next/dist/bin/next\"), \"start\", ...process.argv.slice(2)];",
    "  const child = spawn(process.execPath, args, { cwd: active, stdio: \"inherit\", env: { ...process.env, NODE_ENV: \"production\" } });",
    "  child.on(\"exit\", (code) => { process.exitCode = code ?? 0; });",
    "}",
    "",
  ];
  writeFileSync(join(root, "start.mjs"), body.join("\n"), "utf8");
}

/**
 * The record that names the active release — written **atomically**.
 *
 * A single `writeFileSync` over the live record is not atomic: the launcher, a second operator or a gate can observe a half-written file. The
 * new record is written beside it and renamed into place, and a rename within one directory replaces the target on every supported platform,
 * so a reader sees either the old record or the new one and never something in between.
 */
function writeRecord(root, active, identity, preserved, mode, previous) {
  // `RR4-01`/`IC4.2`: the recorded command must be one an operator can actually run here, and it must answer the question this
  // object can answer. `verify` is a *payload* identity and needs `MANIFEST.sha256`, which an installation deliberately does not
  // carry; `status` is the *installed* identity and reads the record plus the completion record. Two identities, two commands.
  const release = relative(root, active).replaceAll("\\", "/");
  const record = {
    record: INSTALL_RECORD_VERSION,
    name: identity.name,
    version: identity.version,
    commit: identity.commit,
    digest: identity.digest,
    mode,
    active,
    previous: previous ?? null,
    preserved,
    activatedAt: new Date().toISOString(),
    start: "node start.mjs",
    status: `node ${release}/scripts/install-release.mjs status .`,
    verifyPayload: "node <release>/scripts/install-release.mjs verify <release>",
  };
  const target = join(root, "installation.json");
  const temporary = `${target}.${process.pid}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(record, null, 2)}\n`, "utf8");
  renameSync(temporary, target);
  return record;
}

/**
 * The active release of an installation, or `null` when nothing usable is installed.
 *
 * Both halves must agree: the record names a directory, and that directory carries a completion record with the same digest. A record that
 * points at an incomplete release is not an active release.
 */
export function activeRelease(root) {
  try {
    const record = JSON.parse(readFileSync(join(root, "installation.json"), "utf8"));
    if (typeof record.active !== "string" || record.active.length === 0) return null;
    const active = resolve(record.active);
    const completion = readCompletion(active);
    if (completion === null) return null;
    if (completion.digest !== record.digest) return null;
    return active;
  } catch {
    return null;
  }
}

/** True when `child` is `parent` itself or lives inside it, with a real path comparison rather than a string prefix. */
function isInside(child, parent) {
  const relation = relative(parent, child);
  return relation === "" || (!relation.startsWith("..") && !isAbsolute(relation));
}

/** True when a directory is a filesystem root, which is never an installation target. */
function isFilesystemRoot(path) {
  return resolve(path) === resolve(path, sep) || dirname(resolve(path)) === resolve(path);
}


/**
 * A path segment that cannot be created portably, or `null`.
 *
 * `IC4.4`: the payload is built on one platform and installed on another, so a name that is legal where it was made must still be legal
 * where it lands. Windows device names, trailing dots and spaces, separators and control characters are all refused here rather than
 * producing a tree that cannot be created — or worse, silently created under a different name than the manifest records.
 */
function unsafeSegment(name) {
  if (name === "" || name === "." || name === "..") return "install:path-segment-invalid";
  if (/[\u0000-\u001f<>:"|?*\\/]/u.test(name)) return "install:path-segment-illegal";
  if (/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/iu.test(name)) return "install:path-segment-reserved";
  if (/[. ]$/u.test(name)) return "install:path-segment-trailing";
  return null;
}

/**
 * The physical path a lexical path actually denotes.
 *
 * `IC4.4`: `resolve()` is string arithmetic; it cannot see a junction, a symlink, an 8.3 short name or a case alias, so two different
 * strings can be one directory on disk. This walks up to the deepest component that exists, asks the platform for its real path, and
 * re-attaches the part that does not exist yet — so a target that is about to be created still gets a physical identity today.
 */
function physicalPath(path) {
  let existing = resolve(path);
  const tail = [];
  for (;;) {
    try {
      const real = realpathSync.native(existing);
      return join(real, ...tail);
    } catch {
      const parent = dirname(existing);
      if (parent === existing) return resolve(path);
      tail.unshift(basename(existing));
      existing = parent;
    }
  }
}

/** Every ancestor of a path, nearest first, excluding the path itself. */
function ancestorsOf(path) {
  const chain = [];
  let current = dirname(resolve(path));
  for (;;) {
    chain.push(current);
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return chain;
}

/** True when `child` is physically inside `parent` (or is `parent`). */
function isPhysicallyInside(child, parent) {
  const relation = relative(physicalPath(parent).toLowerCase(), physicalPath(child).toLowerCase());
  return relation === "" || (!relation.startsWith("..") && !isAbsolute(relation));
}

/**
 * The first symbolic link or junction on the chain that leads to `path`, or `null`.
 *
 * `IC4.4`: a link is how a confined-looking path stops being confined. Every check that follows assumes the directory it names is the
 * directory it reaches, so the chain is verified once, before anything is created, copied or removed.
 */
function linkOnChain(path, label) {
  const candidates = [resolve(path), ...ancestorsOf(path)];
  for (const candidate of candidates) {
    let stat;
    try {
      stat = lstatSync(candidate);
    } catch {
      continue;
    }
    // A Windows junction is a reparse point and `lstat` reports it as a symbolic link, so one check covers both platforms.
    if (stat.isSymbolicLink()) return `install:${label}-link:${candidate}`;
  }
  return null;
}

import { randomUUID } from "node:crypto";

import { inspectRequiredRuntime } from "./uno-installation-eligibility.mjs";

/**
 * Allocate the physical directory for one prepared generation (`IC5.3`).
 *
 * TWO IDENTITIES, NOT ONE. The payload digest says *which distributed release* supplied these bytes. The generation identifier says *which
 * physical prepared installation* was built from it — and the same payload can legitimately produce several, because the adopter's state differs
 * each time. Naming the directory after the payload alone is what forced the previous implementation to reuse a directory in place, and reuse is
 * how a completed rollback candidate could be rewritten while the adopter's current work was being adopted into it.
 *
 * `createId` is an ordinary parameter so a test can pin the identifier and stand a prohibited link at the exact path preparation will use. It is
 * not reachable from the CLI and there is no environment override: production always allocates with `randomUUID`.
 */
export function allocateGeneration(releasesRoot, verified, createId = randomUUID) {
  const generationId = createId();
  const { name, version } = verified.facts;
  const directoryName = `${name}-${version}-${verified.digest.slice(0, 12)}-${generationId}`;
  const path = join(releasesRoot, directoryName);
  // Nothing is created here: the caller checks the path first. An existing destination is never deleted to resolve a collision — a collision
  // means the allocator handed out an identity that is already in use, which is a defect to refuse, not to clean up.
  return { generationId, path };
}

/**
 * The physical preconditions for installation, all evaluated before the first byte is written (`IC4.4`).
 *
 * Each refusal names the offending path. The design deliberately stops at confinement: it does not model a concurrent adversary swapping
 * directories between the check and the write, which is not the threat this installer faces and would not be solvable at this layer.
 */
function confinementIssue({ releaseDir, target }) {
  let sourceStat;
  try {
    sourceStat = lstatSync(releaseDir);
  } catch {
    return `install:release-missing:${releaseDir}`;
  }
  if (sourceStat.isSymbolicLink()) return `install:release-source-link:${releaseDir}`;
  if (!sourceStat.isDirectory()) return `install:release-source-not-directory:${releaseDir}`;
  const sourceChain = linkOnChain(dirname(releaseDir), "release-ancestor");
  if (sourceChain !== null) return sourceChain;

  if (isFilesystemRoot(target)) return `install:target-is-filesystem-root:${target}`;
  const targetChain = linkOnChain(dirname(target), "target-ancestor");
  if (targetChain !== null) return targetChain;
  if (existsSync(target) && lstatSync(target).isSymbolicLink()) return `install:target-link:${target}`;

  // One tree cannot contain the other: that would make the source a destination and the destination a source.
  if (isPhysicallyInside(target, releaseDir)) return `install:target-inside-release:${target}`;
  if (isPhysicallyInside(releaseDir, target)) return `install:release-inside-target:${target}`;
  return null;
}

/**
 * Whether the pnpm that would actually run satisfies the declared requirement (`IC4.5`).
 *
 * The declared string is checked by `toolchainIssue`, and a declaration is not an execution: an operator can have ten pnpm versions
 * available and the one on `PATH` decides what happens. This asks the binary itself, before anything is created, so "supported toolchain"
 * is a fact about the process rather than a fact about a field.
 */
function actualPnpmIssue(declared) {
  const result = spawnSync("pnpm", ["--version"], { encoding: "utf8", shell: process.platform === "win32" });
  if (result.status !== 0) return "install:toolchain-pnpm-unavailable";
  const actual = String(result.stdout ?? "").trim();
  const parsed = /^(\d+)\.(\d+)\.(\d+)/u.exec(actual);
  if (parsed === null) return `install:toolchain-pnpm-unrecognised:${actual}`;
  if (Number(parsed[1]) < SUPPORTED_PNPM_MAJOR) {
    return `install:toolchain-pnpm-unsatisfied:required=${declared}:actual=${actual}`;
  }
  return null;
}

/**
 * The prepared generation path, checked before it is created, removed or reused (`IC4.4`/`IC4.5`).
 *
 * `confinementIssue` covers the target and the release source. The generation directory lives one level below the target and is removed
 * and rebuilt, so it is a mutation boundary in its own right: a link there would make `rmSync` and `cpSync` act somewhere else. The
 * check is deliberately blind to what is *inside* the generation — package-manager runtime links are how a pnpm installation works, and
 * they are legitimate once the directory itself is confined.
 */
function preparedIssue(releasePath) {
  if (existsSync(releasePath) && lstatSync(releasePath).isSymbolicLink()) return `install:prepared-path-link:${releasePath}`;
  return linkOnChain(dirname(releasePath), "prepared-ancestor");
}

/**
 * Install or upgrade one release.
 *
 * The release is materialised at its own permanent, **physical** path and built there, so no package-manager link ever dangles and no served
 * decision ever sees a symlinked root. The record is the only thing that points at a release, and a rollback is a record change.
 *
 * A DIRECTORY IS NOT AN ADOPTION. An existing release directory is reused only when its completion record matches the release being
 * installed; anything else — a half-built tree left by an interrupted run, a directory with a build marker and no completion, a directory
 * prepared from different bytes — is removed and prepared again. That is why a build marker alone cannot stand in for success.
 */
/**
 * Reclaim generations abandoned by an interrupted preparation (`7.2`/`2.4`).
 *
 * A killed installer cannot clean up after itself, so one incomplete generation survives every interruption. Leaving them to accumulate is
 * untidy. Deleting every directory that carries a preparation marker is unsafe, because the marker identifies **transaction state**, not
 * abandonment — so the rule is deliberately narrow, and everything not proven reclaimable is left exactly where it is:
 *
 *   · inside this releases root, and not reached through a link;
 *   · not the active generation (the prior installation must stay usable);
 *   · carrying a checkpoint that agrees with its own directory identity;
 *   · carrying **no** completion record — a generation with both is a state that needs a decision, not a deletion.
 *
 * This runs under the supported exclusive-maintenance precondition: installation, upgrade, rollback and reclamation never operate concurrently
 * against one installation, and the operator ensures a previous interrupted installer and its owned subprocesses have stopped before retrying.
 * A marker is not proof of termination, which is why the gate demonstrates termination rather than inferring it.
 */
function reclaimInterruptedGenerations(releasesRoot, activePath) {
  let entries;
  try {
    entries = readdirSync(releasesRoot, { withFileTypes: true });
  } catch {
    // Nothing to reclaim: an installation with no releases root has no abandoned generation.
    return { ok: true, reclaimed: [] };
  }
  const reclaimable = [];
  for (const entry of entries) {
    const candidate = join(releasesRoot, entry.name);
    if (!isPhysicallyInside(candidate, releasesRoot)) return { ok: false, reason: `install:reclaim-unconfined:${candidate}` };
    const chain = linkOnChain(candidate, "reclaim-candidate");
    if (chain !== null) return { ok: false, reason: chain };
    if (!entry.isDirectory() || !entry.name.includes("-")) continue;
    if (activePath !== null && physicalPath(candidate) === physicalPath(activePath)) continue;
    const checkpointPath = join(candidate, PREPARING_FILE);
    if (!existsSync(checkpointPath)) continue;
    // A completion record means the generation finished. Both present is not an abandoned preparation.
    if (readCompletion(candidate) !== null) continue;
    let checkpoint;
    try {
      checkpoint = JSON.parse(readFileSync(checkpointPath, "utf8"));
    } catch {
      // An unreadable checkpoint cannot prove what the directory is, so nothing is deleted on its word.
      continue;
    }
    const prefix = `${checkpoint?.name}-${checkpoint?.version}-${String(checkpoint?.digest ?? "").slice(0, 12)}`;
    const agrees = checkpoint?.record === 1
      && typeof checkpoint?.generationId === "string"
      && checkpoint.generationId.length > 0
      && entry.name === `${prefix}-${checkpoint.generationId}`;
    if (!agrees) continue;
    reclaimable.push(candidate);
  }
  // The complete plan is established before the first deletion, so a refusal part-way through cannot leave half a reclamation behind.
  for (const path of reclaimable) rmSync(path, { recursive: true, force: true });
  return { ok: true, reclaimed: reclaimable };
}


export function installRelease({ releaseDir, target, mode = "fresh", expect, createId }) {
  // `IC4.2`/`IC4.3`: whenever an expected identity is supplied it is enforced *here*, before the first byte is written, so installation
  // cannot proceed on a payload the operator's expected values do not describe.
  const verified = verifyRelease(releaseDir, expect === undefined ? {} : { expect });
  if (!verified.ok) return { ok: false, reason: verified.reason };
  // `IC4.2`: a fixture payload is a development artefact built from uncommitted bytes, labelled with a commit it does not contain.
  // It is self-consistent and it is not the candidate, so it is never installed. Only a release packaged from the committed source is.
  if (verified.identity !== "candidate") {
    return { ok: false, reason: `install:release-not-a-candidate:${String(verified.identity)}` };
  }
  // `IC4.4`: the physical preconditions, before the first create, copy, remove or build.
  const confined = confinementIssue({ releaseDir, target });
  if (confined !== null) return { ok: false, reason: confined };

  const root = resolve(target);
  if (isFilesystemRoot(root)) return { ok: false, reason: "install:target-is-filesystem-root" };
  if (isInside(root, releaseDir) || isInside(releaseDir, root)) {
    return { ok: false, reason: "install:target-not-confined" };
  }

  const releasesRoot = join(root, "releases");
  const previous = activeRelease(root);
  // `IC5.3`/`7.3`: an unchanged same-active operation is a genuine no-op.
  //
  // Not "the payload digest matches the one we already have" — that would call a same-release reactivation with *changed adopter state* a no-op and
  // silently leave the changed Page unbuilt. The generation is unchanged only when it was built from this payload, this commit, and its recorded
  // prepared state still equals what the adopter has now. Anything else must be prepared independently.
  //
  // This is also why a legitimate adopter edit does not make an installation unusable: eligibility (can this generation start?) and sameness (is
  // there anything to do?) are different questions, and only this one consults the adopter's current bytes.
  if (previous !== null) {
    const completedBefore = readCompletion(previous);
    if (completedBefore !== null
      && completedBefore.digest === verified.digest
      && completedBefore.commit === verified.facts.commit
      && completedBefore.metadataDigest === verified.metadataDigest) {
      const current = new Map(zoneState(previous).map((zone) => [zone.path, zone.digest]));
      const recorded = completedBefore.zones ?? [];
      // Exact membership, not a length comparison: a record that repeats one zone and omits another has the right length and would otherwise pass.
      const supported = new Set(ADOPTER_PATHS);
      const seen = new Set();
      let unchanged = recorded.length === supported.size && current.size === supported.size;
      for (const zone of recorded) {
        if (!supported.has(zone.path) || seen.has(zone.path) || current.get(zone.path) !== zone.digest) {
          unchanged = false;
          break;
        }
        seen.add(zone.path);
      }
      if (unchanged && seen.size !== supported.size) unchanged = false;
      if (unchanged) {
        // Nothing is copied, built, rewritten or repointed. The active record is read for the answer, not replaced.
        return {
          ok: true,
          unchanged: true,
          digest: verified.digest,
          facts: verified.facts,
          releasePath: previous,
          previous: null,
          target: root,
          preserved: completedBefore.preserved ?? [],
          record: JSON.parse(readFileSync(join(root, "installation.json"), "utf8")),
        };
      }
    }
  }

  // Otherwise this transaction owns a **new** physical generation. Two independently prepared installations of the same payload are normal: the
  // adopter's state differs, so the prepared installation differs, and the older one stays intact as a rollback candidate.
  mkdirSync(releasesRoot, { recursive: true });
  // `2.5`: reclamation runs only after the incoming release, its expected identity, the metadata contract, the actual toolchain and the target
  // have all been validated — an invalid release must not acquire permission to delete installation content — and it never touches the active
  // generation or a completed candidate.
  const reclaimed = reclaimInterruptedGenerations(releasesRoot, previous);
  if (!reclaimed.ok) return { ok: false, reason: reclaimed.reason };
  const generation = allocateGeneration(releasesRoot, verified, createId);
  const releasePath = generation.path;
  if (existsSync(releasePath)) return { ok: false, reason: `install:generation-exists:${releasePath}` };
  // `IC4.5`: the prepared generation is a mutation boundary. Checked before `rmSync`/`cpSync` act on it, and before the toolchain is asked
  // to do anything — a refused preparation must leave every existing installation exactly as it was.
  const prepared = preparedIssue(releasePath);
  if (prepared !== null) return { ok: false, reason: prepared };
  const pnpmIssue = actualPnpmIssue(verified.facts.toolchain.pnpm);
  if (pnpmIssue !== null) return { ok: false, reason: pnpmIssue };
  mkdirSync(releasesRoot, { recursive: true });
  const preserved = [];

  // `7.4`: this generation was allocated for this transaction, so it cannot already hold a completed installation. The in-place reuse branch is
  // gone — it could adopt into a completed rollback candidate while rewriting that candidate's own completion record, which is the defect this
  // migration exists to remove. A same-active operation never reaches here; it returned above.
  {
    rmSync(releasePath, { recursive: true, force: true });
    mkdirSync(releasePath, { recursive: true });
    // `IC5.1`: the checkpoint goes down before the generation is mutated, so an interruption is distinguishable from "never started".
    // `7.2`/`2.3`: the checkpoint identifies the preparation that created this directory. A bare timestamp says only that *something* was
    // happening; an identity lets reclamation prove that the abandoned directory is the one this checkpoint describes, and refuse otherwise.
    const checkpoint = {
      record: 1,
      generationId: generation.generationId,
      name: verified.facts.name,
      version: verified.facts.version,
      commit: verified.facts.commit,
      digest: verified.digest,
      mode,
      startedAt: new Date().toISOString(),
    };
    writeFileSync(join(releasePath, PREPARING_FILE), `${JSON.stringify(checkpoint, null, 2)}\n`, "utf8");

    cpSync(releaseDir, releasePath, {
      recursive: true,
      filter: (source) => !source.endsWith("MANIFEST.sha256") && !source.endsWith("RELEASE.json"),
    });
    // Replacement, not overlay: a fresh installation keeps the payload's starter content, and any other installation contributes exactly
    // the zones it has — including the zones it deliberately does not have.
    if (previous !== null) adoptInto(releasePath, previous, preserved);

    // Dependencies come from the lockfile. The offline attempt is preferred and is what a machine with a populated store uses; a machine
    // without one falls back to the registry, and the record says which happened.
    let install = run("pnpm", ["install", "--offline", "--frozen-lockfile"], releasePath);
    let dependencyMode = "offline";
    if (!install.ok) {
      install = run("pnpm", ["install", "--frozen-lockfile"], releasePath);
      dependencyMode = "registry";
    }
    if (!install.ok) {
      rmSync(releasePath, { recursive: true, force: true });
      return { ok: false, reason: "install:dependency-install-failed", output: install.output };
    }
    writeFileSync(join(releasePath, ".uno-dependencies"), `${dependencyMode}\n`, "utf8");
    const build = run("pnpm", ["build"], releasePath);
    if (!build.ok) {
      rmSync(releasePath, { recursive: true, force: true });
      return { ok: false, reason: "install:build-failed", output: build.output };
    }
    for (const required of ["node_modules/next/package.json", ".next/BUILD_ID"]) {
      if (!existsSync(join(releasePath, required))) {
        rmSync(releasePath, { recursive: true, force: true });
        return { ok: false, reason: `install:build-incomplete:${required}` };
      }
    }
    // The release must be entered at a physical path: the product refuses a symlinked source root, so this is a product requirement.
    if (lstatSync(releasePath).isSymbolicLink()) {
      rmSync(releasePath, { recursive: true, force: true });
      return { ok: false, reason: "install:release-path-is-a-link" };
    }
    writeCompletion(releasePath, verified.facts, verified.digest, verified.metadataDigest, mode, preserved);
    // The generation becomes eligible only now: the checkpoint is cleared after the completion record it guards is on disk.
    rmSync(join(releasePath, PREPARING_FILE), { force: true });
  }

  // Activation is last, and it is one atomic record replacement. Everything above can fail without touching what is serving.
  writeLauncher(root);
  const completion = readCompletion(releasePath);
  if (completion === null) return { ok: false, reason: "install:completion-not-recorded" };
  const record = writeRecord(root, releasePath, completion, preserved, mode, previous);
  return {
    ok: true,
    digest: verified.digest,
    facts: verified.facts,
    releasePath,
    previous,
    target: root,
    preserved,
    record,
  };
}


/**
 * Point the installation at the most recent **other completed** release.
 *
 * Eligibility is the completion record, not a build marker and not a directory name: a release is a candidate only when it can state its own
 * name, version, commit and digest. The restored record carries that release's identity, so a rollback restores the release that ran rather
 * than inheriting the identity of the one it replaces.
 */
export function rollbackRelease({ target }) {
  const root = resolve(target);
  const releasesRoot = join(root, "releases");
  if (!existsSync(releasesRoot)) return { ok: false, reason: "rollback:nothing-to-restore" };
  const current = activeRelease(root);
  const candidates = readdirSync(releasesRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => ({ path: join(releasesRoot, entry.name), completion: readCompletion(join(releasesRoot, entry.name)) }))
    .filter((candidate) => candidate.completion !== null && candidate.path !== current)
    .sort((left, right) => (left.completion.completedAt < right.completion.completedAt ? 1 : -1));
  const previous = candidates[0];
  if (previous === undefined) return { ok: false, reason: "rollback:nothing-to-restore" };
  writeLauncher(root);
  const record = writeRecord(
    root,
    previous.path,
    previous.completion,
    previous.completion.preserved ?? [],
    "rollback",
    current,
  );
  return { ok: true, restored: previous.path, kept: current, record };
}

/**
 * The **installed** identity of one installation, or a named refusal (`IC4.2`).
 *
 * WHY THIS IS NOT `verify`. There are two identities, and conflating them is what made the recorded command impossible. `verify`
 * answers about a **distributed payload**: every file `MANIFEST.sha256` names is present with its recorded digest, and nothing else
 * is there. An **installed generation** is not that object — installation deliberately does not carry `MANIFEST.sha256`, and after a
 * build it contains `node_modules` and `.next`, which no payload manifest names. A record that told an operator to `verify` the
 * installed release was therefore documenting a command that could only ever answer `install:manifest-missing`.
 *
 * What an installed generation *does* have is a completion record naming its own version, commit and payload digest, reached through
 * the installation record. This answers from that pair, and it says plainly which of the two conditions failed.
 */
export function statusDirectory(root) {
  const directory = resolve(root);
  let record;
  try {
    record = JSON.parse(readFileSync(join(directory, "installation.json"), "utf8"));
  } catch {
    return { ok: false, reason: "status:record-missing" };
  }
  if (typeof record.active !== "string" || record.active.length === 0) return { ok: false, reason: "status:no-active" };
  if (!isInside(resolve(record.active), directory)) return { ok: false, reason: "status:active-not-confined" };
  if (activeRelease(directory) === null) return { ok: false, reason: "status:active-incomplete" };
  const completion = readCompletion(resolve(record.active));
  return {
    ok: true,
    name: record.name,
    version: record.version,
    commit: record.commit,
    digest: record.digest,
    mode: record.mode,
    active: record.active,
    previous: record.previous ?? null,
    completedAt: completion?.completedAt ?? null,
    preserved: completion?.preserved ?? [],
    // `IC5.1`: the installed status reports what the *prepared installation* contains, which is not the payload digest. An operator asking
    // "is this what I installed?" needs this, and cannot derive it from the distributed identity.
    zones: completion?.zones ?? [],
  };
}

/** The operator usage text, printed for an unknown or incomplete command. */
const USAGE = [
  "usage:",
  "  node <release>/scripts/install-release.mjs verify   <release dir>",
  "  node <release>/scripts/install-release.mjs install  <release dir> <installation dir> [fresh|upgrade]",
  "  node <release>/scripts/install-release.mjs upgrade  <release dir> <installation dir>",
  "  node <release>/scripts/install-release.mjs rollback <installation dir>",
  "  node <release>/scripts/install-release.mjs status   <installation dir>",
].join("\n");

/** Print one result as JSON and translate it into an exit status. */
function emit(result) {
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
  return result.ok;
}

/**
 * The operator command line.
 *
 * Every documented form is dispatched here and nowhere else, so what `OPERATIONS.md` tells an operator to type is exactly what runs. `verify`
 * prints the verified identity; `install`/`upgrade` print the activated release and what was preserved; `rollback` prints the restored identity.
 * An unknown command fails with the usage rather than guessing which operation was meant.
 */
function main(argv) {
  const [command, ...rest] = argv;
  switch (command) {
    case "verify": {
      // `verify <release dir> [--expect <expected identity file>]` — the flag is what turns a self-consistent payload into a
      // payload compared against a value the publisher stated by another channel.
      const expectAt = rest.indexOf("--expect");
      const expect = expectAt === -1 ? undefined : rest[expectAt + 1];
      const positional = rest.filter((_value, index) => expectAt === -1 || (index !== expectAt && index !== expectAt + 1));
      const [releaseDir] = positional;
      if (releaseDir === undefined || (expectAt !== -1 && expect === undefined)) return usage();
      return emit(verifyRelease(resolve(releaseDir), expect === undefined ? {} : { expect }));
    }
    case "install":
    case "upgrade": {
      // `[--expect <expected identity file>]` — when given, the expected identity is enforced during installation as well as during
      // `verify`, so the payload cannot be installed on a record that does not describe it.
      const expectAt = rest.indexOf("--expect");
      const expect = expectAt === -1 ? undefined : rest[expectAt + 1];
      const positional = rest.filter((_value, index) => expectAt === -1 || (index !== expectAt && index !== expectAt + 1));
      const [releaseDir, target, mode] = positional;
      if (releaseDir === undefined || target === undefined || (expectAt !== -1 && expect === undefined)) return usage();
      return emit(
        installRelease({
          releaseDir: resolve(releaseDir),
          target: resolve(target),
          mode: command === "upgrade" ? "upgrade" : (mode ?? "fresh"),
          ...(expect === undefined ? {} : { expect: resolve(expect) }),
        }),
      );
    }
    case "rollback":
    case "--rollback": {
      const [target] = rest;
      if (target === undefined) return usage();
      return emit(rollbackRelease({ target: resolve(target) }));
    }
    case "status": {
      const [target] = rest;
      if (target === undefined) return usage();
      return emit(statusDirectory(resolve(target)));
    }
    default:
      return usage();
  }
}

/** Print the usage text and fail. */
function usage() {
  console.error(USAGE);
  process.exitCode = 2;
  return false;
}

const SCRIPT = fileURLToPath(import.meta.url);

if (process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(SCRIPT)) main(process.argv.slice(2));

