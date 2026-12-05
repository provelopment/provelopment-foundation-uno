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




/** The keys an expected-identity record may state (`RR4-04`), and every one it must state. */
const EXPECTED_KEYS = Object.freeze(["format", "name", "version", "identity", "commit", "payload", "metadata", "files"]);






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
export const SUPPORT_SOURCE = "scripts/uno-installation-eligibility.mjs";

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
  // `Task 1A`: the support module's identity comes from the **verified manifest entry**, not from hashing the file at install time. Verification
  // has already proved every entry matches its recorded digest, so this value is anchored to the distributed inventory. Recomputing it later
  // would trust whatever bytes happened to be on disk when support was established — which is precisely the substitution this must refuse.
  const supportDigest = entries.find(([path]) => path === SUPPORT_SOURCE)?.[1];
  if (typeof supportDigest !== "string" || !DIGEST.test(supportDigest)) {
    return { ok: false, reason: "install:support-identity-missing", detail: SUPPORT_SOURCE };
  }
  return { ok: true, digest, metadataDigest, identity: facts.identity ?? null, facts, supportDigest };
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
export function writeCompletion(releasePath, facts, digest, metadataDigest, mode, preserved, generationId) {
  const record = {
    record: INSTALL_RECORD_VERSION,
    // `8.4`: the completion record must name **which physical generation this is**, not only which payload it came from. Two generations can be
    // prepared from the same payload — that is the whole point of the independent-generation model — so a record without this field cannot say
    // which one an installation record is pointing at. The allocator supplies it; it is never inferred from the payload or regenerated here.
    generationId,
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
 * Prove a prepared generation and publish it (`Task 1`).
 *
 * This is the one validate-and-publish boundary: inspection first, then launcher/support establishment, then the single atomic record replacement.
 * Ordering is the whole point — eligibility is decided **before** anything is published or any executable launcher state changes, so a refused
 * generation leaves the pointer, `start.mjs` and the installed support module exactly as they were.
 *
 * The expected identity is supplied by the caller from the verified release and the allocated generation. It is never derived from the completion
 * being inspected, which would compare a record with itself and always agree.
 */
export function activatePreparedGeneration({ root, releasePath, expectedIdentity, preserved, mode, previous, previousIdentity = null, expectedSupportDigest }) {
  const prepared = inspectCompletedGeneration({ installationRoot: root, generationPath: releasePath, expectedIdentity });
  if (!prepared.ok) return prepared;

  // `IC5.6`: a published record names its predecessor by path **and** identity together. That is checked before the launcher is replaced, so a
  // caller that cannot state the predecessor's identity gets a refusal rather than half of an activation: the launcher rewritten and the pointer
  // unchanged.
  if (previous !== null && previous !== undefined) {
    if (previousIdentity === null || previousIdentity === undefined) {
      return { ok: false, reason: "installation:previous-identity-required", detail: "previousIdentity" };
    }
    const projectedPrevious = projectGenerationIdentity(previousIdentity);
    if (!projectedPrevious.ok) {
      return {
        ok: false,
        reason: "installation:previous-identity-invalid",
        detail: projectedPrevious.detail ?? "previousIdentity",
      };
    }
  }

  // `1C`: an ordinary installation or upgrade must carry the digest the verified manifest supplied. A missing or malformed expectation is not a
  // reason to skip support establishment — skipping it would leave a launcher that was never anchored to anything, which is the same defect as
  // trusting the prepared bytes, arriving by omission instead.
  if (mode !== "rollback") {
    if (typeof expectedSupportDigest !== "string" || !DIGEST.test(expectedSupportDigest)) {
      return { ok: false, reason: "install:support-identity-missing", detail: SUPPORT_SOURCE };
    }
    const launcher = writeLauncher(root, prepared.path, expectedSupportDigest);
    if (!launcher.ok) return launcher;
  } else {
    // A rollback keeps the established launcher and support implementation. Publishing an active record over support that is missing, linked or no
    // longer agreeing with the digest the launcher trusts is not a rollback — it is a repoint onto infrastructure that will refuse to start.
    const retained = inspectRetainedSupport(root);
    if (!retained.ok) return retained;
  }

  const record = writeRecord(root, prepared.path, prepared.completion, preserved, mode, previous, previousIdentity);
  if (record.ok === false) return record;

  return { ok: true, path: prepared.path, completion: prepared.completion, record };
}

/**
 * Install the shared eligibility implementation at the fixed support location (`7.2`).
 *
 * The launcher must decide eligibility with the same code the installer and `status` use. Shipping a second copy as launcher text is what let them
 * disagree: the generated launcher checked for two marker files while everything else asked a detailed question about identity and runtime.
 *
 * Reuse rather than overwrite. An existing byte-identical module is left alone, because the active generation may be executing it right now; a
 * *different* implementation is refused rather than replaced, since swapping code under a running installation is not a repair.
 */
function establishSupport(root, releasePath, expectedSupportDigest) {
  const source = join(releasePath, SUPPORT_SOURCE);
  let sourceInfo;
  try {
    sourceInfo = lstatSync(source);
  } catch {
    return { ok: false, reason: "install:support-missing" };
  }
  if (sourceInfo.isSymbolicLink() || !sourceInfo.isFile()) return { ok: false, reason: "install:support-unconfined" };

  // The expected digest was carried from the verified manifest. The bytes are hashed only to prove they are the bytes that were verified — they are
  // never used to *define* the expectation, which would make the check agree with whatever was substituted.
  const bytes = readFileSync(source);
  const digest = createHash("sha256").update(bytes).digest("hex");
  if (digest !== expectedSupportDigest) {
    return { ok: false, reason: "install:support-identity-mismatch", detail: "eligibility-v1.mjs" };
  }

  const directory = join(root, "runtime-support");
  const target = join(directory, "eligibility-v1.mjs");

  if (existsSync(directory)) {
    const info = lstatSync(directory);
    if (info.isSymbolicLink() || !info.isDirectory()) return { ok: false, reason: "install:support-unconfined" };
  } else {
    mkdirSync(directory, { recursive: true });
  }

  if (existsSync(target)) {
    const info = lstatSync(target);
    if (info.isSymbolicLink() || !info.isFile()) return { ok: false, reason: "install:support-invalid" };
    const installed = createHash("sha256").update(readFileSync(target)).digest("hex");
    if (installed !== digest) return { ok: false, reason: "install:support-identity-mismatch" };
    return { ok: true, digest };
  }

  writeFileSync(target, bytes);
  return { ok: true, digest };
}


/**
 * Write the operator launcher.
 *
 * WHY A LAUNCHER AND NOT A LINK. The product refuses a **symlinked source root** on purpose: a confined read whose root is a link could be
 * repointed behind the product's back. An installation entered through a link therefore served nothing, which is how this design was found.
 * The installation is a real directory, the active release is a real directory inside it, and the launcher reads the record and starts the
 * server **in that directory**, so `process.cwd()` is always a physical path.
 */
export function writeLauncher(root, releasePath, expectedSupportDigest) {
  const support = establishSupport(root, releasePath, expectedSupportDigest);
  if (!support.ok) return support;

  writeFileSync(join(root, "start.mjs"), renderLauncher(support.digest), "utf8");
  return { ok: true, digest: support.digest };
}

/**
 * Render the launcher text for a given expected support digest. Pure — no filesystem access — so the same rendering that establishes a launcher can
 * also check a retained one without executing it and without inventing a second, diverging template.
 */
function renderLauncher(expectedSupportDigest) {
  return [
    "#!/usr/bin/env node",
    "/** Foundation Uno — the installation launcher. Starts the active release from its own physical directory. */",
    'import { lstatSync, readFileSync, realpathSync } from "node:fs";',
    'import { spawn } from "node:child_process";',
    'import { createHash } from "node:crypto";',
    'import { dirname, isAbsolute, join, relative, sep } from "node:path";',
    'import { fileURLToPath, pathToFileURL } from "node:url";',
    "",
    "// The support digest is embedded here, from the verified release bytes. It is deliberately not read from `installation.json`:",
    "// a digest the launcher fetches from the thing it is checking is not a check.",
    `const EXPECTED_SUPPORT_DIGEST = "${expectedSupportDigest}";`,
    "const root = dirname(fileURLToPath(import.meta.url));",
    "",
    "function refuse(reason, detail) {",
    "  console.error(JSON.stringify({ ok: false, reason, ...(detail === undefined ? {} : { detail }) }));",
    "  process.exitCode = 1;",
    "  return undefined;",
    "}",
    "",
    "/** Establish the fixed executable-support boundary before any support code is loaded. */",
    "function supportHref(expectedDigest) {",
    '  const directory = join(root, "runtime-support");',
    '  const file = join(directory, "eligibility-v1.mjs");',
    "  let directoryInfo;",
    '  try { directoryInfo = lstatSync(directory); } catch { return refuse("startup:support-missing", "runtime-support"); }',
    '  if (directoryInfo.isSymbolicLink() || !directoryInfo.isDirectory()) return refuse("startup:support-unconfined", "runtime-support");',
    "  let fileInfo;",
    '  try { fileInfo = lstatSync(file); } catch { return refuse("startup:support-missing", "eligibility-v1.mjs"); }',
    '  if (fileInfo.isSymbolicLink() || !fileInfo.isFile()) return refuse("startup:support-invalid", "eligibility-v1.mjs");',
    "  // The loaded file must physically live in the support directory, not merely be reachable through it.",
    "  const physicalDirectory = realpathSync(directory);",
    "  const physicalFile = realpathSync(file);",
    "  const inside = relative(physicalDirectory, physicalFile);",
    '  if (inside === "" || inside.startsWith("..") || isAbsolute(inside) || inside.includes(sep)) return refuse("startup:support-unconfined", "eligibility-v1.mjs");',
    '  const digest = createHash("sha256").update(readFileSync(physicalFile)).digest("hex");',
    '  if (digest !== expectedDigest) return refuse("startup:support-identity-mismatch", "eligibility-v1.mjs");',
    "  return pathToFileURL(physicalFile).href;",
    "}",
    "",
    "const href = supportHref(EXPECTED_SUPPORT_DIGEST);",
    "",
    "if (href !== undefined) {",
    "  const { inspectActiveInstallation } = await import(href);",
    "  const active = inspectActiveInstallation(root);",
    "  if (!active.ok) {",
    "    refuse(active.reason, active.detail);",
    "  } else {",
    "    // `active.path` is the generation the shared resolver validated. No other active path is resolved afterwards.",
    '    const executable = join(active.path, "node_modules", "next", "dist", "bin", "next");',
    '    const child = spawn(process.execPath, [executable, "start", ...process.argv.slice(2)], { cwd: active.path, stdio: "inherit", env: { ...process.env, NODE_ENV: "production" } });',
    '    child.on("exit", (code) => { process.exitCode = code ?? 0; });',
    "  }",
    "}",
    "",
  ].join("\n");
}

/**
 * Validate the retained launcher/support pair as it already stands (`1C`). The launcher is the retained local authority: it was written from the
 * verified distribution inventory, so agreement with it proves the installed bytes are the ones that authority trusts. A digest recomputed from the
 * rollback candidate's source would be a new authority manufactured at rollback time, which is the defect this refuses.
 *
 * This reads and compares only. It does not import, spawn or otherwise execute the support module to establish its own integrity.
 */
function inspectRetainedSupport(root) {
  const launcherPath = join(root, "start.mjs");
  let launcherInfo;
  try {
    launcherInfo = lstatSync(launcherPath);
  } catch {
    return { ok: false, reason: "install:launcher-missing" };
  }
  if (launcherInfo.isSymbolicLink() || !launcherInfo.isFile()) return { ok: false, reason: "install:launcher-unconfined" };

  const directory = join(root, "runtime-support");
  let directoryInfo;
  try {
    directoryInfo = lstatSync(directory);
  } catch {
    return { ok: false, reason: "install:support-missing" };
  }
  if (directoryInfo.isSymbolicLink() || !directoryInfo.isDirectory()) return { ok: false, reason: "install:support-unconfined" };

  const supportPath = join(directory, "eligibility-v1.mjs");
  let supportInfo;
  try {
    supportInfo = lstatSync(supportPath);
  } catch {
    return { ok: false, reason: "install:support-missing" };
  }
  if (supportInfo.isSymbolicLink() || !supportInfo.isFile()) return { ok: false, reason: "install:support-invalid" };

  // Exactly one embedded digest, taken from the established declaration rather than from any SHA-256-shaped string in the file.
  const launcherText = readFileSync(launcherPath, "utf8");
  const embedded = launcherText.match(/^const EXPECTED_SUPPORT_DIGEST = "([0-9a-f]{64})";$/gm);
  if (embedded === null || embedded.length !== 1) return { ok: false, reason: "install:launcher-identity-mismatch" };
  const expectedSupportDigest = embedded[0].slice(embedded[0].indexOf("\"") + 1, -2);
  if (!DIGEST.test(expectedSupportDigest)) return { ok: false, reason: "install:launcher-identity-mismatch" };

  // The retained launcher must be exactly what this template renders for that digest, so a rewritten launcher is not mistaken for a trusted one.
  if (launcherText !== renderLauncher(expectedSupportDigest)) return { ok: false, reason: "install:launcher-identity-mismatch" };

  const actual = createHash("sha256").update(readFileSync(supportPath)).digest("hex");
  if (actual !== expectedSupportDigest) {
    return { ok: false, reason: "install:support-identity-mismatch", detail: "eligibility-v1.mjs" };
  }

  return { ok: true, digest: expectedSupportDigest };
}

/**
 * The record that names the active release — written **atomically**.
 *
 * A single `writeFileSync` over the live record is not atomic: the launcher, a second operator or a gate can observe a half-written file. The
 * new record is written beside it and renamed into place, and a rename within one directory replaces the target on every supported platform,
 * so a reader sees either the old record or the new one and never something in between.
 */
export function writeRecord(root, active, identity, preserved, mode, previous, previousIdentity = null) {
  // `RR4-01`/`IC4.2`: the recorded command must be one an operator can actually run here, and it must answer the question this
  // object can answer. `verify` is a *payload* identity and needs `MANIFEST.sha256`, which an installation deliberately does not
  // carry; `status` is the *installed* identity and reads the record plus the completion record. Two identities, two commands.
  // `8.4`: an installation record that cannot state the generation it points at is not a record this installer can reason about. Projection
  // happens **before** any temporary file is written, so a refusal leaves the previous active record exactly as it was — there is nothing to
  // clean up and nothing that half-replaced what is serving.
  const projected = projectGenerationIdentity(identity);
  if (!projected.ok) return { ok: false, reason: projected.reason, ...(projected.detail === undefined ? {} : { detail: projected.detail }) };

  // `IC5.6`: the predecessor is recorded by path **and** identity. The identity is projected from the predecessor's own validated completion by the
  // caller, so it can be neither invented here nor inherited from the generation being published. A record that named a path without an identity
  // would let a rollback restore whatever now lives there; a record that named an identity without a path would promise a generation with nowhere
  // to find it. Neither shape is written, and `readValidatedInstallationRecord` refuses the second when it is read.
  let previousIdentityFields = null;
  if (previous !== null && previous !== undefined) {
    if (previousIdentity === null || previousIdentity === undefined) {
      // A predecessor without an identity is the pre-`IC5.6` shape. It is readable, but this writer does not produce it: the whole point of the new
      // record is that the promise can be checked.
      return { ok: false, reason: "installation:previous-identity-required", detail: "previousIdentity" };
    }
    const projectedPrevious = projectGenerationIdentity(previousIdentity);
    if (!projectedPrevious.ok) {
      return {
        ok: false,
        reason: "installation:previous-identity-invalid",
        detail: projectedPrevious.detail ?? "previousIdentity",
      };
    }
    previousIdentityFields = projectedPrevious.identity;
  }

  const release = relative(root, active).replaceAll("\\", "/");
  const record = {
    record: INSTALL_RECORD_VERSION,
    ...projected.identity,
    mode,
    active,
    previous: previous ?? null,
    previousIdentity: previousIdentityFields,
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
  // `5D`: one resolution boundary. `null` still means "nothing usable is serving", but the detailed result — absent record, malformed record,
  // ineligible generation, identity disagreement — is available to the operations that must tell those apart.
  const active = inspectActiveInstallation(root);
  return active.ok ? active.path : null;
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

// `8.2`: structural and runtime eligibility have one owner. The installer imports that implementation and re-exports it, so existing callers
// and the distribution gate keep importing `readCompletion` from here while there is only one body in the repository.
import {
  ADOPTER_PATHS,
  COMMIT,
  DIGEST,
  INSTALL_RECORD_VERSION,
  NAME,
  PREPARING_FILE,
  RELEASE_COMPLETION_FILE,
  VERSION,
  generationDirectoryName,
  inspectAbandonedPreparation,
  inspectActiveInstallation,
  inspectCompletedGeneration,
  inspectInstallTarget,
  projectGenerationIdentity,
  readCompletion,
} from "./uno-installation-eligibility.mjs";

export {
  ADOPTER_PATHS,
  readCompletion,
};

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
  // `5A`: one naming implementation. The allocator and the eligibility inspector must agree on what a generation directory is called, or the
  // inspector's naming check would be validating a convention that nothing writes.
  const directoryName = generationDirectoryName({
    name: verified.facts.name,
    version: verified.facts.version,
    digest: verified.digest,
    generationId,
  });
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
 * Whether an entry exists at this path — including a **dangling** link, which `existsSync` answers `false` for because it resolves the target.
 *
 * A collision check that used `existsSync` would therefore miss a broken junction standing exactly where a generation is about to be created, and
 * the subsequent `mkdir` would fail (or worse, follow it on a platform that allows that) after reclamation had already run.
 */
function pathPresent(path) {
  try {
    lstatSync(path);
    return true;
  } catch (error) {
    return error.code !== "ENOENT";
  }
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
  try {
    if (lstatSync(releasePath).isSymbolicLink()) return `install:prepared-path-link:${releasePath}`;
  } catch (error) {
    if (error.code !== "ENOENT") return `install:prepared-path-unreadable:${releasePath}`;
  }
  return linkOnChain(dirname(releasePath), "prepared-ancestor");
}

/**
 * The releases root, inspected before anything is created inside it.
 *
 * `lstat`, so a junction standing in for `releases/` is seen for what it is rather than resolved into a directory somewhere else. An installation
 * whose releases root is a link would make every generation path below it a claim about bytes that belong to another tree.
 */
function releasesRootIssue(releasesRoot) {
  try {
    const info = lstatSync(releasesRoot);
    if (info.isSymbolicLink()) return `install:releases-root-link:${releasesRoot}`;
    if (!info.isDirectory()) return `install:releases-root-invalid:${releasesRoot}`;
  } catch (error) {
    if (error.code !== "ENOENT") return `install:releases-root-unreadable:${releasesRoot}`;
  }
  return linkOnChain(dirname(releasesRoot), "releases-ancestor");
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
 * abandonment — so the rule is deliberately narrow, and everything not *exclusively proven* reclaimable is left exactly where it is:
 *
 *   · a real directory inside this installation's releases root, not reached through a link;
 *   · not the active generation (the prior installation must stay usable);
 *   · carrying a real, regular, confined checkpoint whose record, name, version, commit, digest, generation id, mode and start time are valid and
 *     whose identity is exactly this directory's name;
 *   · carrying **no** completion entry at all — decided by `lstat`, where only ENOENT is absence. A completion that is present but malformed, a
 *     completion that is a link, and a completion beside a checkpoint are states that need an operator, not a deletion.
 *
 * `8.2`/`IC5.6`: the abandonment rule is `inspectAbandonedPreparation` in the shared eligibility module, which is also what preparation uses to
 * decide whether an unrecorded target is fresh. One predicate, so the two cannot drift into "preparation accepts what reclamation deletes".
 *
 * The installation root is a parameter and the releases root is derived from it. The previous signature took a releases root and inferred the
 * installation from the candidate's own path, which made the candidate the authority on its own confinement.
 *
 * This runs under the supported exclusive-maintenance precondition: installation, upgrade, rollback and reclamation never operate concurrently
 * against one installation, and the operator ensures a previous interrupted installer and its owned subprocesses have stopped before retrying.
 * A marker is not proof of termination, which is why the gate demonstrates termination rather than inferring it.
 *
 * Exported so the focused suite can drive it against real directories instead of asserting its rules from the outside; the distribution gate
 * reaches it through `install` on an interrupted installation.
 */
export function reclaimInterruptedGenerations(installationRoot, activePath) {
  const root = resolve(installationRoot);
  // The installation root itself must be a real directory. A link here would make every path below it mean somewhere else.
  let rootInfo;
  try {
    rootInfo = lstatSync(root);
  } catch (error) {
    return error.code === "ENOENT"
      ? { ok: true, reclaimed: [] }
      : { ok: false, reason: `install:reclaim-root-unreadable:${root}` };
  }
  if (rootInfo.isSymbolicLink()) return { ok: false, reason: `install:reclaim-root-link:${root}` };
  if (!rootInfo.isDirectory()) return { ok: false, reason: `install:reclaim-root-invalid:${root}` };

  const releasesRoot = join(root, "releases");
  let releasesInfo;
  try {
    releasesInfo = lstatSync(releasesRoot);
  } catch (error) {
    // Nothing to reclaim: an installation with no releases root has no abandoned generation.
    if (error.code === "ENOENT") return { ok: true, reclaimed: [] };
    return { ok: false, reason: `install:reclaim-releases-unreadable:${releasesRoot}` };
  }
  if (releasesInfo.isSymbolicLink()) return { ok: false, reason: `install:reclaim-releases-link:${releasesRoot}` };
  if (!releasesInfo.isDirectory()) return { ok: false, reason: `install:reclaim-releases-invalid:${releasesRoot}` };

  let entries;
  try {
    entries = readdirSync(releasesRoot, { withFileTypes: true });
  } catch {
    return { ok: false, reason: `install:reclaim-releases-unreadable:${releasesRoot}` };
  }

  const reclaimable = [];
  for (const entry of entries) {
    const candidate = join(releasesRoot, entry.name);
    if (!isPhysicallyInside(candidate, releasesRoot)) return { ok: false, reason: `install:reclaim-unconfined:${candidate}` };
    const chain = linkOnChain(candidate, "reclaim-candidate");
    if (chain !== null) return { ok: false, reason: chain };
    if (entry.isSymbolicLink()) return { ok: false, reason: `install:reclaim-candidate-link:${candidate}` };
    // A plain file is not a generation. It is preserved: this function's authority is over abandoned generations, not over anything else an
    // operator left in the directory.
    if (!entry.isDirectory()) continue;
    if (activePath !== null && physicalPath(candidate) === physicalPath(activePath)) continue;
    const abandoned = inspectAbandonedPreparation({ installationRoot: root, generationPath: candidate });
    if (!abandoned.ok) continue;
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
  // `IC5.6`: the releases root is inspected before anything is created or removed inside it. A junction here, or a plain file where a directory
  // belongs, would make every generation path below it a claim about a tree that is not this installation.
  const releasesIssue = releasesRootIssue(releasesRoot);
  if (releasesIssue !== null) return { ok: false, reason: releasesIssue };
  // `IC5.5`: preparation authority is decided by what is physically present, not by a nullable pointer. `activeRelease` collapses "never
  // installed", "damaged record", "the active generation cannot start" and "it completed but the record is gone" into one `null`, and treating
  // that `null` as an empty target is how an install becomes a silent repair: the new record repoints the installation and the adopter's Pages
  // stay behind in a generation nothing will adopt from again. Only genuine absence may be prepared over, and it is named as such.
  const preparation = inspectInstallTarget(root);
  if (!preparation.ok) return preparation;
  const previous = preparation.previous;
  // `IC5.6`: the predecessor's identity is *projected from its own validated completion*, never invented from the incoming release and never
  // inferred from the path. Recording the identity beside the path is what lets a later rollback prove it is restoring the generation the operator
  // was promised, rather than whatever now happens to live at that path.
  const previousProjection = previous === null ? null : projectGenerationIdentity(preparation.completion);
  if (previousProjection !== null && !previousProjection.ok) return previousProjection;
  const previousIdentity = previousProjection === null ? null : previousProjection.identity;
  // `IC5.3`/`7.3`: an unchanged same-active operation is a genuine no-op.
  //
  // Not "the payload digest matches the one we already have" — that would call a same-release reactivation with *changed adopter state* a no-op and
  // silently leave the changed Page unbuilt. The generation is unchanged only when it was built from this payload, this commit, and its recorded
  // prepared state still equals what the adopter has now. Anything else must be prepared independently.
  //
  // This is also why a legitimate adopter edit does not make an installation unusable: eligibility (can this generation start?) and sameness (is
  // there anything to do?) are different questions, and only this one consults the adopter's current bytes.
  if (previous !== null) {
    // `IC5.6`: the completion this transaction already validated, not a second read of the same generation. Two readers of one file is how they
    // disagree — and the second one would derive the installation root from the candidate's own path.
    const completedBefore = preparation.completion;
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
        // `IC6.1`: an unchanged generation is only a successful no-op when the infrastructure that starts it is still the established one. A
        // missing, linked or rewritten launcher/support is not "nothing to do" — reporting success would hand the operator an installation that
        // cannot start. The retention policy itself is unchanged: an identical module is reused, a different one is refused, and neither is
        // rewritten here.
        const retained = inspectRetainedSupport(root);
        if (!retained.ok) return retained;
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
          // The record this transaction read, not a second parse of the same file: two readers of one file is how they disagree.
          record: preparation.record,
        };
      }
    }
  }

  // Otherwise this transaction owns a **new** physical generation. Two independently prepared installations of the same payload are normal: the
  // adopter's state differs, so the prepared installation differs, and the older one stays intact as a rollback candidate.
  //
  // `IC5.6` — ORDER. Every read-only precondition is established here, before the first `mkdir`, `rm`, copy or build:
  //   · the incoming release, its expected identity, metadata contract and toolchain declaration (`verifyRelease`, above);
  //   · the physical confinement of source and target (`confinementIssue`, above);
  //   · the preparation authority of the target (`inspectInstallTarget`, above);
  //   · this transaction's own generation path (allocation, collision, link on the path);
  //   · the pnpm that would actually run.
  // Previously allocation ran *after* reclamation, so an invalid toolchain or a prohibited path could still reach the point where another
  // installation's abandoned generation had already been deleted. A refusal must be a refusal: nothing created, nothing removed, nothing built.
  const generation = allocateGeneration(releasesRoot, verified, createId);
  const releasePath = generation.path;
  // `IC4.5`: the prepared generation is a mutation boundary. Checked before `rmSync`/`cpSync` act on it, and before the toolchain is asked to do
  // anything. The link check comes first: a junction standing where the generation belongs is a prohibited path, not a collision, and naming it as
  // the link it is tells an operator what to remove. `lstat`, not `exists`: a dangling link is exactly the case `existsSync` answers `false` for.
  const prepared = preparedIssue(releasePath);
  if (prepared !== null) return { ok: false, reason: prepared };
  if (pathPresent(releasePath)) return { ok: false, reason: `install:generation-exists:${releasePath}` };
  const pnpmIssue = actualPnpmIssue(verified.facts.toolchain.pnpm);
  if (pnpmIssue !== null) return { ok: false, reason: pnpmIssue };

  // --- The mutation sequence begins here -----------------------------------------------------------------------------------------------
  mkdirSync(releasesRoot, { recursive: true });
  // `2.5`: reclamation runs only after the incoming release, its expected identity, the metadata contract, the actual toolchain and the target
  // have all been validated — an invalid release must not acquire permission to delete installation content — and it never touches the active
  // generation or a completed candidate.
  const reclaimed = reclaimInterruptedGenerations(root, previous);
  if (!reclaimed.ok) return { ok: false, reason: reclaimed.reason };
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
    writeCompletion(releasePath, verified.facts, verified.digest, verified.metadataDigest, mode, preserved, generation.generationId);
    // The generation becomes eligible only now: the checkpoint is cleared after the completion record it guards is on disk.
    rmSync(join(releasePath, PREPARING_FILE), { force: true });
  }

  // Activation is last. `activatePreparedGeneration` decides eligibility before it publishes anything or touches executable launcher state.
  const activated = activatePreparedGeneration({
    root,
    releasePath,
    expectedIdentity: {
      generationId: generation.generationId,
      name: verified.facts.name,
      version: verified.facts.version,
      commit: verified.facts.commit,
      digest: verified.digest,
      metadataDigest: verified.metadataDigest,
    },
    preserved,
    mode,
    previous,
    previousIdentity,
    expectedSupportDigest: verified.supportDigest,
  });
  if (!activated.ok) return activated;
  const record = activated.record;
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
 * Point the installation at a **proved** predecessor.
 *
 * Eligibility is the completion record, not a build marker and not a directory name: a release is a candidate only when it can state its own
 * name, version, commit and digest. The restored record carries that release's identity, so a rollback restores the release that ran rather
 * than inheriting the identity of the one it replaces.
 *
 * `IC5.6` — THREE RULES, IN ORDER.
 *
 *   1. **A populated installation with no readable pointer is refused** (`rollback:record-absent-but-installed`). The old code treated an absent
 *      record as an empty installation and then restored the newest eligible candidate, which is a silent repair: nobody proved the installation
 *      was broken, and the operator's Pages are still in the generation the lost record used to name. Absence is a state to report, not to recover.
 *   2. **A recorded predecessor with a recorded identity is authoritative.** The path and the six identity fields are validated together: the
 *      generation at that path must still state that identity and still be eligible. A disagreement is refused (`rollback:predecessor-mismatch`)
 *      rather than reinterpreted — restoring a different generation and calling it the promised one is exactly the failure this record exists for.
 *   3. **Otherwise** — a record written before this contract (path without identity), or a fresh install with no predecessor — the deterministic
 *      rule applies: the newest independently eligible generation, generation id as the tie-break. That selection is a fallback, it is honest about
 *      which generation it restored, and it never claims to be a promise nobody recorded.
 */
export function rollbackRelease({ target }) {
  const root = resolve(target);
  const releasesRoot = join(root, "releases");
  // Read through `lstat` before anything else: a junction standing in for `releases/` would make every candidate path a claim about another tree.
  const releasesIssue = releasesRootIssue(releasesRoot);
  if (releasesIssue !== null) {
    return releasesIssue.startsWith("install:releases-root-") && releasesIssue.includes("ENOENT")
      ? { ok: false, reason: "rollback:nothing-to-restore" }
      : { ok: false, reason: releasesIssue };
  }

  // A damaged or pointer-less installation is not an empty one. Refusing here stops a rollback from becoming a silent repair of state nobody proved.
  const current = inspectActiveInstallation(root);
  if (!current.ok) {
    if (current.reason !== "installation:record-absent") return current;
    // No pointer. Whether that is "nothing installed" or "an installation that lost its record" is decided by what is physically present.
    const preparation = inspectInstallTarget(root);
    if (preparation.ok) return { ok: false, reason: "rollback:nothing-to-restore" };
    return { ok: false, reason: "rollback:record-absent-but-installed", detail: preparation.detail ?? preparation.reason };
  }
  const currentPath = current.path;
  const currentRecord = current.installationRecord;

  // `IC5.6`: the generation being replaced is recorded by path and identity in the record the rollback publishes.
  const replacedProjection = projectGenerationIdentity(current.completion);
  if (!replacedProjection.ok) return replacedProjection;

  const restore = (selected) => {
    const activated = activatePreparedGeneration({
      root,
      releasePath: selected.path,
      expectedIdentity: selected.completion,
      preserved: selected.completion.preserved ?? [],
      mode: "rollback",
      previous: currentPath,
      previousIdentity: replacedProjection.identity,
    });
    if (!activated.ok) return activated;
    return { ok: true, restored: selected.path, kept: currentPath, record: activated.record };
  };

  // 2. A promised predecessor is proved, not assumed.
  const promised = currentRecord.previous ?? null;
  const promisedIdentity = currentRecord.previousIdentity ?? null;
  if (promised !== null) {
    // `IC6.1`: a promise that names the generation already serving is not a predecessor. Repointing to it would publish a record whose rollback
    // target is itself — a broken record made permanent — and it would report a rollback that changed nothing as a restore. The comparison is
    // physical, so two spellings of one directory agree and the answer never depends on the string form a record happens to carry.
    if (physicalPath(promised) === physicalPath(currentPath)) {
      return { ok: false, reason: "rollback:predecessor-is-active", detail: promised };
    }
    const inspected = promisedIdentity === null
      // A pre-`IC5.6` record promises a path only. Honour it when it is independently eligible, and fall through to the deterministic rule when it
      // is not — never silently treat it as a different generation.
      ? inspectCompletedGeneration({ installationRoot: root, generationPath: promised })
      : inspectCompletedGeneration({ installationRoot: root, generationPath: promised, expectedIdentity: promisedIdentity });
    if (inspected.ok) return restore(inspected);
    if (promisedIdentity !== null) {
      return { ok: false, reason: "rollback:predecessor-mismatch", detail: inspected.detail ?? inspected.reason };
    }
  }

  // 3. Deterministic fallback over independently eligible generations.
  let entries;
  try {
    entries = readdirSync(releasesRoot, { withFileTypes: true });
  } catch {
    return { ok: false, reason: `install:releases-root-unreadable:${releasesRoot}` };
  }

  const candidates = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const path = join(releasesRoot, entry.name);
    if (resolve(path) === resolve(currentPath)) continue;
    // Every candidate is inspected with the installation root the caller knows, not one inferred from the candidate's own path.
    const inspected = inspectCompletedGeneration({ installationRoot: root, generationPath: path });
    if (inspected.ok) candidates.push(inspected);
  }

  // Deterministic: newest completion first, generation id as a stable tie-break. Never directory modification times, and never a rewritten
  // completion record — ordering that can be influenced by touching the filesystem is ordering an operator cannot reason about.
  candidates.sort((left, right) => {
    const time = Date.parse(right.completion.completedAt) - Date.parse(left.completion.completedAt);
    if (time !== 0) return time;
    const leftId = left.completion.generationId;
    const rightId = right.completion.generationId;
    return leftId < rightId ? -1 : leftId > rightId ? 1 : 0;
  });

  const selected = candidates[0];
  if (selected === undefined) return { ok: false, reason: "rollback:nothing-to-restore" };

  // Publication goes through the same boundary activation uses, and records the replaced generation by path and identity (`IC5.6`).
  return restore(selected);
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
  // `5D`: one resolution. The record used to be parsed here *and* again inside `activeRelease`, so two readers could disagree about the same file.
  const active = inspectActiveInstallation(resolve(root));
  if (!active.ok) {
    // The detailed reasons distinguish cases the nullable path collapsed, but the operator-facing strings are the ones `OPERATIONS.md` documents
    // and the distribution gate asserts, so they are preserved exactly.
    if (active.reason === "installation:record-absent" || active.reason === "installation:record-malformed") {
      return { ok: false, reason: "status:record-missing" };
    }
    if (active.reason === "installation:record-invalid" && active.detail === "active") return { ok: false, reason: "status:no-active" };
    if (active.reason === "generation:unconfined") return { ok: false, reason: "status:active-not-confined" };
    return { ok: false, reason: "status:active-incomplete" };
  }
  const record = active.installationRecord;
  const completion = active.completion;
  return {
    ok: true,
    name: record.name,
    version: record.version,
    commit: record.commit,
    digest: record.digest,
    mode: record.mode,
    active: record.active,
    previous: record.previous ?? null,
    completedAt: completion.completedAt,
    preserved: completion.preserved ?? [],
    // `IC5.1`: the installed status reports what the *prepared installation* contains, which is not the payload digest. An operator asking
    // "is this what I installed?" needs this, and cannot derive it from the distributed identity.
    zones: completion.zones ?? [],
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

