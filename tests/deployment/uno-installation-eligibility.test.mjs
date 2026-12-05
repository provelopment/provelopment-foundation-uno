/**
 * `8.4` — installation identity projection.
 *
 * The defect this file exists for is quiet: `writeRecord` copied four fields out of whatever object it was handed, and a property that is
 * `undefined` does not survive `JSON.stringify`. A record missing `generationId` therefore produced an `installation.json` that simply did not
 * mention it — no error, no refusal, and no way for `status` to tell an installation pointing at the promised generation from one pointing at a
 * different generation of the same payload. These controls prove the projection refuses instead of dropping.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  IDENTITY_FIELDS,
  compareGenerationIdentity,
  projectGenerationIdentity,
} from "../../scripts/uno-installation-eligibility.mjs";

/** A completion record in the shape `writeCompletion` actually writes, plus the generation id it must now carry. */
function validCompletion() {
  return {
    record: 1,
    generationId: "12345678-1234-4234-8234-123456789abc",
    name: "provelopment-foundation-uno",
    version: "0.1.0",
    commit: "a".repeat(40),
    digest: "b".repeat(64),
    metadataDigest: "c".repeat(64),
    completedAt: "2026-01-01T00:00:00.000Z",
  };
}

test("projection keeps all six identity fields through JSON serialization", () => {
  const completion = validCompletion();
  const projected = projectGenerationIdentity(completion);

  assert.equal(projected.ok, true);

  // The whole point: what survives a round trip, not what the object held in memory.
  const serialized = JSON.parse(JSON.stringify(projected.identity));

  for (const field of IDENTITY_FIELDS) {
    assert.ok(Object.hasOwn(serialized, field), `${field} survived serialization`);
    assert.equal(serialized[field], completion[field], `${field} carries the completion's value`);
  }
});

test("projection refuses a missing identity field rather than dropping it", () => {
  for (const field of ["generationId", "metadataDigest", "name", "version", "commit", "digest"]) {
    const malformed = validCompletion();
    delete malformed[field];

    const result = projectGenerationIdentity(malformed);

    assert.equal(result.ok, false, `${field} absence refused`);
    assert.equal(result.reason, "completion:identity-invalid");
    assert.equal(result.detail, field);
  }
});

test("projection refuses undefined, empty and malformed identity values", () => {
  const cases = [
    { field: "generationId", value: undefined },
    { field: "generationId", value: "" },
    { field: "generationId", value: "not-a-uuid" },
    // A v1-style UUID is not what `randomUUID()` allocates, so it is not a generation this installer wrote.
    { field: "generationId", value: "12345678-1234-1234-8234-123456789abc" },
    { field: "metadataDigest", value: undefined },
    { field: "metadataDigest", value: "" },
    { field: "metadataDigest", value: "not-a-digest" },
    { field: "digest", value: "b".repeat(63) },
    { field: "commit", value: "a".repeat(39) },
  ];

  for (const { field, value } of cases) {
    const malformed = { ...validCompletion(), [field]: value };
    const result = projectGenerationIdentity(malformed);

    assert.equal(result.ok, false, `${field}=${JSON.stringify(value)} refused`);
    assert.equal(result.detail, field);
  }
});

test("projection refuses non-objects", () => {
  for (const value of [null, undefined, [], "completion", 42]) {
    assert.equal(projectGenerationIdentity(value).ok, false, `${String(value)} refused`);
  }
});

test("identity comparison detects a substituted generation", () => {
  const left = projectGenerationIdentity(validCompletion());
  const other = { ...validCompletion(), generationId: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee" };
  const right = projectGenerationIdentity(other);

  assert.equal(left.ok, true);
  assert.equal(right.ok, true);
  assert.equal(compareGenerationIdentity(left.identity, left.identity).ok, true);

  const mismatch = compareGenerationIdentity(left.identity, right.identity);
  assert.equal(mismatch.ok, false);
  assert.equal(mismatch.reason, "completion:identity-mismatch");
  assert.equal(mismatch.detail, "generationId");
});

test("comparison reports the first disagreeing field in a stable order", () => {
  const completion = validCompletion();
  const changed = { ...completion, name: "another-foundation", metadataDigest: "d".repeat(64) };
  const mismatch = compareGenerationIdentity(completion, changed);

  assert.equal(mismatch.ok, false);
  assert.equal(mismatch.detail, "name", "IDENTITY_FIELDS order decides, not object key order");
});


// ---------------------------------------------------------------------------
// `8.4` Task 3 — the real writers. `writeCompletion` and `writeRecord` are exported behind the installer's existing CLI-entry guard, so importing
// this module never executes `main`. These controls exercise the production functions; nothing here re-implements the objects they build.
// ---------------------------------------------------------------------------
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, mkdirSync, existsSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, delimiter, dirname, join } from "node:path";

import { activatePreparedGeneration, installRelease, reclaimInterruptedGenerations, rollbackRelease, statusDirectory, writeCompletion, writeLauncher, writeRecord } from "../../scripts/install-release.mjs";
import { packageRelease } from "../../scripts/package-release.mjs";

import { ADOPTER_PATHS, PREPARING_FILE, inspectActiveInstallation, inspectCompletedGeneration, inspectInstallTarget } from "../../scripts/uno-installation-eligibility.mjs";

const FACTS = {
  name: "provelopment-foundation-uno",
  version: "0.1.0",
  commit: "a".repeat(40),
  toolchain: { node: ">=20", pnpm: "9" },
};

/** A throwaway installation root with a `releases/` directory, removed when the test ends. */
function temporaryInstallation(t) {
  const root = mkdtempSync(join(tmpdir(), "uno-identity-"));
  mkdirSync(join(root, "releases"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

/** The production naming contract: `${name}-${version}-${digest.slice(0,12)}-${generationId}`. */
function generationDirectory(root, digest, generationId) {
  const path = join(root, "releases", `${FACTS.name}-${FACTS.version}-${digest.slice(0, 12)}-${generationId}`);
  mkdirSync(path, { recursive: true });
  return path;
}

const ID_A = "12345678-1234-4234-8234-123456789abc";
const ID_B = "22345678-1234-4234-8234-123456789abc";
const DIGEST_A = "a".repeat(64);
const META_A = "b".repeat(64);
const DIGEST_B = "c".repeat(64);
const META_B = "d".repeat(64);

test("the real completion writer persists all six identity fields", (t) => {
  const root = temporaryInstallation(t);
  const path = generationDirectory(root, DIGEST_A, ID_A);

  const completed = writeCompletion(path, FACTS, DIGEST_A, META_A, "fresh", [], ID_A);

  // Read what was actually persisted, not what the function returned.
  const persisted = JSON.parse(readFileSync(join(path, ".uno-complete"), "utf8"));

  assert.equal(persisted.generationId, ID_A);
  assert.equal(persisted.metadataDigest, META_A);
  assert.equal(persisted.digest, DIGEST_A);
  assert.equal(projectGenerationIdentity(persisted).ok, true);
  assert.deepEqual(persisted, completed, "returned record equals the persisted one");

  // Every supported adopter zone is recorded, absent ones as null — the real writer's inventory, not a hand-built one.
  assert.deepEqual(persisted.zones.map((zone) => zone.path), [...ADOPTER_PATHS]);
});


test("publication carries the published generation's own identity, A then B then A", (t) => {
  const root = temporaryInstallation(t);
  const pathA = generationDirectory(root, DIGEST_A, ID_A);
  const pathB = generationDirectory(root, DIGEST_B, ID_B);
  const completionA = writeCompletion(pathA, FACTS, DIGEST_A, META_A, "fresh", [], ID_A);
  const completionB = writeCompletion(pathB, FACTS, DIGEST_B, META_B, "upgrade", [], ID_B);

  const published = (expected) => {
    const record = JSON.parse(readFileSync(join(root, "installation.json"), "utf8"));
    for (const field of IDENTITY_FIELDS) {
      assert.ok(Object.hasOwn(record, field), `published record is missing ${field}`);
      assert.equal(record[field], expected[field], `published ${field} is not the generation's own`);
    }
    return record;
  };

  writeRecord(root, pathA, completionA, [], "fresh", null);
  assert.equal(published(completionA).generationId, ID_A);

  writeRecord(root, pathB, completionB, [], "upgrade", pathA, completionA);
  const upgraded = published(completionB);
  assert.equal(upgraded.generationId, ID_B);
  assert.equal(upgraded.active, pathB);

  // A rollback republishes the restored generation's identity, never the one it replaces.
  writeRecord(root, pathA, completionA, [], "rollback", pathB, completionB);
  const restored = published(completionA);
  assert.equal(restored.generationId, ID_A);
  assert.equal(restored.previous, pathB, "the replaced generation is retained as the predecessor");

test("an invalid identity is refused without touching the active record or the directory", (t) => {
  const root = temporaryInstallation(t);
  const pathA = generationDirectory(root, DIGEST_A, ID_A);
  const completionA = writeCompletion(pathA, FACTS, DIGEST_A, META_A, "fresh", [], ID_A);
  writeRecord(root, pathA, completionA, [], "fresh", null);

  const recordPath = join(root, "installation.json");
  const before = readFileSync(recordPath);
  const inventoryBefore = readdirSync(root).sort();

  const cases = [
    { name: "missing generation", detail: "generationId", mutate: (r) => delete r.generationId },
    { name: "undefined generation", detail: "generationId", mutate: (r) => { r.generationId = undefined; } },
    { name: "malformed generation", detail: "generationId", mutate: (r) => { r.generationId = "invalid"; } },
    { name: "missing metadata", detail: "metadataDigest", mutate: (r) => delete r.metadataDigest },
    { name: "malformed metadata", detail: "metadataDigest", mutate: (r) => { r.metadataDigest = "invalid"; } },
    { name: "malformed digest", detail: "digest", mutate: (r) => { r.digest = "short"; } },
  ];

  for (const item of cases) {
    const malformed = { ...completionA };
    item.mutate(malformed);

    const result = writeRecord(root, pathA, malformed, [], "upgrade", null);

    assert.equal(result.ok, false, `${item.name} was refused`);
    assert.equal(result.reason, "completion:identity-invalid", `${item.name} names identity`);
    assert.equal(result.detail, item.detail, `${item.name} names the offending field`);

    assert.ok(readFileSync(recordPath).equals(before), `${item.name} left the active record untouched`);
    // The temporary record is written only after projection succeeds, so a refusal leaves nothing behind.
    assert.deepEqual(readdirSync(root).sort(), inventoryBefore, `${item.name} left no stray entry`);
  }
});

// ---------------------------------------------------------------------------
// `Task 6` — the shared active resolver, exercised through the real writers. One fixture, table-driven mutations: every negative control first
// proves the fixture was eligible, so a refusal cannot be an artefact of a broken setup. The fixture itself is `statusFixture` below, which is
// the same construction at module scope; there is one way to build an eligible installation in this suite, not two.
// ---------------------------------------------------------------------------

test("the active resolver accepts a genuinely eligible installation", (t) => {
  const fixture = statusFixture(t);
  const result = inspectActiveInstallation(fixture.root);

  assert.equal(result.ok, true);
  assert.equal(result.completion.generationId, ID_A);
  assert.equal(result.installationRecord.generationId, ID_A);
});

test("the active resolver names an absent installation record", (t) => {
  const fixture = statusFixture(t);
  rmSync(fixture.installationRecordPath);

  const result = inspectActiveInstallation(fixture.root);

  assert.equal(result.ok, false);
  // Absence is reported as absence: it is not the same fact as a damaged installation, and only one of them permits fresh preparation.
  assert.equal(result.reason, "installation:record-absent");
});

test("the active resolver names a malformed installation record", (t) => {
  const fixture = statusFixture(t);
  writeFileSync(fixture.installationRecordPath, "{ not json");

  const result = inspectActiveInstallation(fixture.root);

  assert.equal(result.ok, false);
  assert.equal(result.reason, "installation:record-malformed");
});

test("active-record metadata disagreement is an identity refusal naming the field", (t) => {
  const fixture = statusFixture(t);
  assert.equal(inspectActiveInstallation(fixture.root).ok, true);

  const record = JSON.parse(readFileSync(fixture.installationRecordPath, "utf8"));
  const replacement = "f".repeat(64);
  assert.notEqual(record.metadataDigest, replacement);
  record.metadataDigest = replacement;
  writeFileSync(fixture.installationRecordPath, `${JSON.stringify(record, null, 2)}\n`);

  const result = inspectActiveInstallation(fixture.root);

  assert.equal(result.ok, false);
  assert.equal(result.reason, "completion:identity-mismatch");
  assert.equal(result.detail, "metadataDigest");
});

test("a missing Next executable is a runtime refusal, not a marker check", (t) => {
  const fixture = statusFixture(t);
  assert.equal(inspectActiveInstallation(fixture.root).ok, true);

  rmSync(join(fixture.generationPath, "node_modules/next/dist/bin/next"));

  const result = inspectActiveInstallation(fixture.root);

  assert.equal(result.ok, false);
  assert.equal(result.reason, "completion:runtime-missing");
  assert.equal(result.detail, "node_modules/next/dist/bin/next");
});


});

// ---------------------------------------------------------------------------
// `5D` — the actual status consumer. Status is not a second opinion: it must agree with the shared resolver on the same installation, and its
// operator-facing vocabulary must remain the one `OPERATIONS.md` documents and the gate asserts.
// ---------------------------------------------------------------------------
function statusFixture(t) {
  const root = temporaryInstallation(t);
  const generationPath = generationDirectory(root, DIGEST_A, ID_A);
  for (const [relativePath, bytes] of [
    [".next/BUILD_ID", "fixture-build\n"],
    ["node_modules/next/package.json", JSON.stringify({ name: "next", type: "commonjs" })],
    ["node_modules/next/dist/bin/next", "process.exitCode = 0;\n"],
  ]) {
    mkdirSync(dirname(join(generationPath, relativePath)), { recursive: true });
    writeFileSync(join(generationPath, relativePath), bytes);
  }
  const completion = writeCompletion(generationPath, FACTS, DIGEST_A, META_A, "fresh", [], ID_A);
  writeRecord(root, generationPath, completion, [], "fresh", null);
  return { root, generationPath, completion, installationRecordPath: join(root, "installation.json") };
}

test("status agrees with the shared resolver and keeps its documented vocabulary", (t) => {
  const fixture = statusFixture(t);

  const healthy = statusDirectory(fixture.root);
  assert.equal(healthy.ok, true);
  assert.equal(healthy.active, fixture.generationPath);
  assert.equal(healthy.zones.length, ADOPTER_PATHS.length);
  assert.equal(healthy.completedAt, fixture.completion.completedAt);

  // Absence keeps the documented string even though the resolver's reason is more specific — status is a vocabulary, the resolver is a diagnosis.
  rmSync(fixture.installationRecordPath);
  assert.equal(statusDirectory(fixture.root).reason, "status:record-missing");
  assert.equal(inspectActiveInstallation(fixture.root).reason, "installation:record-absent");
});

test("status refuses a malformed record as missing, matching its previous behaviour", (t) => {
  const fixture = statusFixture(t);
  writeFileSync(fixture.installationRecordPath, "{ not json");

  assert.equal(statusDirectory(fixture.root).reason, "status:record-missing");
  assert.equal(inspectActiveInstallation(fixture.root).reason, "installation:record-malformed");
});

test("status refuses an ineligible active generation rather than reporting it", (t) => {
  const fixture = statusFixture(t);
  assert.equal(statusDirectory(fixture.root).ok, true);

  rmSync(join(fixture.generationPath, "node_modules/next/dist/bin/next"));

  assert.equal(statusDirectory(fixture.root).reason, "status:active-incomplete");
  // The resolver, not status, is where an operator or a test learns *why*.
  assert.equal(inspectActiveInstallation(fixture.root).reason, "completion:runtime-missing");
});



// ---------------------------------------------------------------------------
// `7.3` — the actual launcher. The fixture carries the real shared module bytes at the location `establishSupport` expects, the launcher is
// produced by the real `writeLauncher`, and the synthetic Next executable writes a sentinel. That sentinel belongs to the synthetic runtime only;
// nothing in production eligibility depends on it.
// ---------------------------------------------------------------------------
const ELIGIBILITY_SOURCE = readFileSync(new URL("../../scripts/uno-installation-eligibility.mjs", import.meta.url));
// The digest the manifest would carry for this file. Support establishment now takes it as an argument rather than deriving it.
const ELIGIBILITY_DIGEST = createHash("sha256").update(ELIGIBILITY_SOURCE).digest("hex");

function launcherFixture(t) {
  const fixture = statusFixture(t);

  // The launcher's support module comes from the release being installed, exactly as `establishSupport` expects in production.
  mkdirSync(join(fixture.generationPath, "scripts"), { recursive: true });
  writeFileSync(join(fixture.generationPath, "scripts", "uno-installation-eligibility.mjs"), ELIGIBILITY_SOURCE);

  // The runtime the launcher spawns. It records that it ran and exits cleanly.
  mkdirSync(join(fixture.generationPath, "node_modules/next/dist/bin"), { recursive: true });
  writeFileSync(
    join(fixture.generationPath, "node_modules/next/dist/bin/next"),
    'require("node:fs").writeFileSync(process.env.UNO_TEST_STARTUP_SENTINEL, "started\\n");\n',
  );

  const launched = writeLauncher(fixture.root, fixture.generationPath, ELIGIBILITY_DIGEST);
  assert.equal(launched.ok, true, "the fixture's support module is established");

  return {
    ...fixture,
    sentinel: join(fixture.root, "startup-executed.txt"),
    launcherPath: join(fixture.root, "start.mjs"),
    supportPath: join(fixture.root, "runtime-support", "eligibility-v1.mjs"),
  };
}

function invokeLauncher(root, sentinel) {
  rmSync(sentinel, { force: true });
  return spawnSync(process.execPath, [join(root, "start.mjs")], {
    cwd: root,
    env: { ...process.env, UNO_TEST_STARTUP_SENTINEL: sentinel },
    encoding: "utf8",
    timeout: 10_000,
  });
}

/** A refusal is a parsed eligibility diagnostic, not merely a nonzero exit. */
function refusalOf(result) {
  assert.equal(result.error, undefined, "the launcher itself ran");
  assert.equal(result.signal, null, "the launcher was not killed");
  return JSON.parse(result.stderr.trim());
}

test("the launcher starts an eligible generation", (t) => {
  const fixture = launcherFixture(t);
  const result = invokeLauncher(fixture.root, fixture.sentinel);

  assert.equal(result.status, 0);
  assert.equal(readFileSync(fixture.sentinel, "utf8"), "started\n");
});

test("the launcher refuses an absent installation record without starting a child", (t) => {
  const fixture = launcherFixture(t);
  assert.equal(invokeLauncher(fixture.root, fixture.sentinel).status, 0, "eligible before mutation");

  rmSync(fixture.installationRecordPath);
  const result = invokeLauncher(fixture.root, fixture.sentinel);

  assert.equal(result.status, 1);
  assert.equal(refusalOf(result).reason, "installation:record-absent");
  assert.equal(existsSync(fixture.sentinel), false);
});

test("the launcher refuses an identity disagreement naming the field", (t) => {
  const fixture = launcherFixture(t);
  const record = JSON.parse(readFileSync(fixture.installationRecordPath, "utf8"));
  record.metadataDigest = "f".repeat(64);
  writeFileSync(fixture.installationRecordPath, `${JSON.stringify(record, null, 2)}\n`);

  const result = invokeLauncher(fixture.root, fixture.sentinel);

  assert.equal(result.status, 1);
  const refusal = refusalOf(result);
  assert.equal(refusal.reason, "completion:identity-mismatch");
  assert.equal(refusal.detail, "metadataDigest");
  assert.equal(existsSync(fixture.sentinel), false);
});

test("the launcher refuses a generation with no Next executable", (t) => {
  const fixture = launcherFixture(t);
  rmSync(join(fixture.generationPath, "node_modules/next/dist/bin/next"));

  const result = invokeLauncher(fixture.root, fixture.sentinel);

  assert.equal(result.status, 1);
  assert.equal(refusalOf(result).reason, "completion:runtime-missing");
  assert.equal(existsSync(fixture.sentinel), false);

test("an unverified support module is refused before its code is evaluated", (t) => {
  const fixture = launcherFixture(t);
  assert.equal(invokeLauncher(fixture.root, fixture.sentinel).status, 0, "eligible before mutation");

  // Syntactically valid, and it would leave proof of evaluation outside the support directory. Appending harmless bytes would prove the hash
  // mismatch but not the ordering; this proves the digest check runs *before* the module body.
  const evaluationSentinel = join(fixture.root, "unverified-module-executed.txt");
  writeFileSync(
    fixture.supportPath,
    `import { writeFileSync } from "node:fs";\n\nwriteFileSync(${JSON.stringify(evaluationSentinel)}, "unverified module executed\\n");\n\nexport function inspectActiveInstallation() {\n  return { ok: false, reason: "unexpected" };\n}\n`,
  );

  const result = invokeLauncher(fixture.root, fixture.sentinel);

  assert.equal(result.status, 1);
  const refusal = refusalOf(result);
  assert.equal(refusal.reason, "startup:support-identity-mismatch");
  assert.equal(refusal.detail, "eligibility-v1.mjs");
  assert.equal(existsSync(evaluationSentinel), false, "unverified support code never ran");
  assert.equal(existsSync(fixture.sentinel), false, "no child process was started");
});

test("a missing support implementation is refused without starting a child", (t) => {
  const fixture = launcherFixture(t);
  rmSync(fixture.supportPath);

  const result = invokeLauncher(fixture.root, fixture.sentinel);

  assert.equal(result.status, 1);
  assert.equal(refusalOf(result).reason, "startup:support-missing");
  assert.equal(existsSync(fixture.sentinel), false);
});

test("support is reused when identical and refused when different, without touching the launcher", (t) => {
  const fixture = launcherFixture(t);
  const installedBytes = readFileSync(fixture.supportPath);
  const launcherBytes = readFileSync(fixture.launcherPath);

  // Reuse: the same verified release establishes nothing new.
  const again = writeLauncher(fixture.root, fixture.generationPath, ELIGIBILITY_DIGEST);
  assert.equal(again.ok, true);
  assert.ok(readFileSync(fixture.supportPath).equals(installedBytes), "identical support was not rewritten");
  assert.ok(readFileSync(fixture.launcherPath).equals(launcherBytes), "the launcher is unchanged");

  // A different implementation is refused rather than swapped under a running installation.
  writeFileSync(fixture.supportPath, "export function inspectActiveInstallation() { return { ok: true }; }\n");
  const different = readFileSync(fixture.supportPath);
  const refused = writeLauncher(fixture.root, fixture.generationPath, ELIGIBILITY_DIGEST);

  assert.equal(refused.ok, false);
  assert.equal(refused.reason, "install:support-identity-mismatch");
  assert.ok(readFileSync(fixture.supportPath).equals(different), "refused establishment left support bytes untouched");
  assert.ok(readFileSync(fixture.launcherPath).equals(launcherBytes), "refused establishment left the launcher untouched");
});

});


// ---------------------------------------------------------------------------
// `Task 1` — the activation boundary. Both controls go through the real `activatePreparedGeneration`, so refusal ordering and successful
// publication are proven through the same code path installRelease uses.
// ---------------------------------------------------------------------------
function preparedCandidate(root, digest, metaDigest, generationId) {
  const path = generationDirectory(root, digest, generationId);
  mkdirSync(join(path, "scripts"), { recursive: true });
  writeFileSync(join(path, "scripts", "uno-installation-eligibility.mjs"), ELIGIBILITY_SOURCE);
  // `1C`: a candidate now carries the verified support source, because activation requires the manifest digest and establishment reads these bytes.
  mkdirSync(join(path, "scripts"), { recursive: true });
  writeFileSync(join(path, "scripts", "uno-installation-eligibility.mjs"), ELIGIBILITY_SOURCE);
  for (const [relativePath, bytes] of [
    [".next/BUILD_ID", "fixture-build\n"],
    ["node_modules/next/package.json", JSON.stringify({ name: "next", type: "commonjs" })],
    ["node_modules/next/dist/bin/next", `require("node:fs").writeFileSync(process.env.UNO_TEST_STARTUP_SENTINEL, ${JSON.stringify(generationId)});\n`],
  ]) {
    mkdirSync(dirname(join(path, relativePath)), { recursive: true });
    writeFileSync(join(path, relativePath), bytes);
  }
  mkdirSync(join(path, "scripts"), { recursive: true });
  writeFileSync(join(path, "scripts", "uno-installation-eligibility.mjs"), ELIGIBILITY_SOURCE);
  return { path, completion: writeCompletion(path, FACTS, digest, metaDigest, "upgrade", [], generationId) };
}

function snapshotActivationState(root) {
  const support = join(root, "runtime-support");
  return {
    record: readFileSync(join(root, "installation.json")),
    launcher: readFileSync(join(root, "start.mjs")),
    support: readFileSync(join(support, "eligibility-v1.mjs")),
    rootEntries: readdirSync(root).sort(),
    supportEntries: readdirSync(support).sort(),
  };
}

test("activation refuses a mismatched expected identity and changes nothing", (t) => {
  const fixture = launcherFixture(t);
  const candidate = preparedCandidate(fixture.root, DIGEST_B, META_B, ID_B);
  const before = snapshotActivationState(fixture.root);

  // The expected metadata digest is supplied independently of the candidate's own record — as it is in production, from the verified release.
  const result = activatePreparedGeneration({
    root: fixture.root,
    releasePath: candidate.path,
    expectedSupportDigest: ELIGIBILITY_DIGEST,
    expectedIdentity: {
      generationId: ID_B,
      name: FACTS.name,
      version: FACTS.version,
      commit: FACTS.commit,
      digest: DIGEST_B,
      metadataDigest: "e".repeat(64),
    },
    preserved: [],
    mode: "upgrade",
    previous: fixture.generationPath,
    previousIdentity: fixture.completion,
  });

  assert.equal(result.ok, false);
  assert.equal(result.reason, "completion:identity-mismatch");
  assert.equal(result.detail, "metadataDigest");

  // Refusal happens before the launcher is written and before the pointer moves, so every byte is where it was.
  assert.deepEqual(snapshotActivationState(fixture.root), before);

  // And the generation that was serving still serves.
  const launched = invokeLauncher(fixture.root, fixture.sentinel);
  assert.equal(launched.status, 0);
  assert.equal(readFileSync(fixture.sentinel, "utf8"), "started\n");
});

test("activation publishes a candidate whose identity agrees, and it then starts", (t) => {

// ---------------------------------------------------------------------------
// `Task 1.3` — actual rollback. A is the eligible retained predecessor, B the current active generation, C a newer candidate that was initially
// eligible and then had its runtime removed. Each synthetic runtime writes its own generation id, so a sentinel proves *which* generation ran.
// ---------------------------------------------------------------------------
function rollbackFixture(t) {
  const fixture = launcherFixture(t);

  // B is a newer, eligible generation, activated so that A becomes its predecessor.
  const candidateB = preparedCandidate(fixture.root, DIGEST_B, META_B, ID_B);
  const activatedB = activatePreparedGeneration({
    root: fixture.root,
    releasePath: candidateB.path,
    expectedSupportDigest: ELIGIBILITY_DIGEST,
    expectedIdentity: {
      generationId: ID_B,
      name: FACTS.name,
      version: FACTS.version,
      commit: FACTS.commit,
      digest: DIGEST_B,
      metadataDigest: META_B,
    },
    preserved: [],
    mode: "upgrade",
    previous: fixture.generationPath,
    previousIdentity: fixture.completion,
  });
  assert.equal(activatedB.ok, true);

  return { ...fixture, predecessorA: fixture.generationPath, currentB: candidateB.path };
}

test("rollback restores the eligible predecessor, not a newer ineligible candidate", (t) => {
  const fixture = rollbackFixture(t);

  // C is newer than both, eligible at first, then loses the executable the launcher would run.
  const candidateC = preparedCandidate(fixture.root, "e".repeat(64), "f".repeat(64), "32345678-1234-4234-8234-123456789abc");
  assert.equal(inspectActiveInstallation(fixture.root).ok, true);
  rmSync(join(candidateC.path, "node_modules/next/dist/bin/next"));

// ---------------------------------------------------------------------------
// `Task 2B` — substitution between distribution verification and support establishment. The expected digest is the one the verified manifest
// carries; the prepared source is a different, syntactically valid module. This is the case a fresh installation exposes and an existing one can
// hide behind its compatibility comparison.
// ---------------------------------------------------------------------------
test("a substituted support source is refused before any support or launcher is written", (t) => {
  const root = temporaryInstallation(t);
  const path = generationDirectory(root, DIGEST_A, ID_A);

  mkdirSync(join(path, "scripts"), { recursive: true });
  writeFileSync(
    join(path, "scripts", "uno-installation-eligibility.mjs"),
    'export function inspectActiveInstallation() { return { ok: true }; }\n',
  );

  // The verified-manifest digest, not a digest of the bytes on disk.
  const result = writeLauncher(root, path, ELIGIBILITY_DIGEST);

  assert.equal(result.ok, false);
  assert.equal(result.reason, "install:support-identity-mismatch");
  assert.equal(result.detail, "eligibility-v1.mjs");

  // Nothing was trusted into existence: no launcher, no installed support, no stray temporary entry.
  assert.equal(existsSync(join(root, "start.mjs")), false);
  assert.equal(existsSync(join(root, "runtime-support")), false);
  assert.deepEqual(readdirSync(root).sort(), ["releases"]);
});

test("an unchanged support source establishes and embeds the verified digest", (t) => {
  const root = temporaryInstallation(t);
  const path = generationDirectory(root, DIGEST_A, ID_A);

  mkdirSync(join(path, "scripts"), { recursive: true });
  writeFileSync(join(path, "scripts", "uno-installation-eligibility.mjs"), ELIGIBILITY_SOURCE);

  const result = writeLauncher(root, path, ELIGIBILITY_DIGEST);
  assert.equal(result.ok, true);
  assert.equal(result.digest, ELIGIBILITY_DIGEST);

  // The launcher's embedded expectation is the independently verified digest, not something recomputed at run time.
  const launcher = readFileSync(join(root, "start.mjs"), "utf8");
  assert.ok(launcher.includes(ELIGIBILITY_DIGEST), "the launcher embeds the verified digest");
  assert.equal(
    createHash("sha256").update(readFileSync(join(root, "runtime-support", "eligibility-v1.mjs"))).digest("hex"),
    ELIGIBILITY_DIGEST,
  );
});

// ---------------------------------------------------------------------------
// `1C` — ordinary activation must carry the digest the verified manifest supplied. A missing or malformed expectation is not permission to skip support
// establishment; it is a refusal. Each case leaves the installation byte-identical, so the control proves the guard runs *before* anything is mutated.
// ---------------------------------------------------------------------------
const invalidSupportDigests = [
  ["missing", undefined],
  ["empty", ""],
  ["short", "abc"],
  ["invalid characters", "z".repeat(64)],
];

for (const [name, expectedSupportDigest] of invalidSupportDigests) {
  test(`ordinary activation refuses a ${name} support digest without touching the installation`, (t) => {
    const fixture = launcherFixture(t);
    const candidate = preparedCandidate(fixture.root, DIGEST_B, META_B, ID_B);
    const before = snapshotActivationState(fixture.root);

    const result = activatePreparedGeneration({
      root: fixture.root,
      releasePath: candidate.path,
      expectedIdentity: {
        generationId: ID_B,
        name: FACTS.name,
        version: FACTS.version,
        commit: FACTS.commit,
        digest: DIGEST_B,
        metadataDigest: META_B,
      },
      preserved: [],
      mode: "upgrade",
      previous: fixture.generationPath,
    previousIdentity: fixture.completion,
      expectedSupportDigest,
    });

    assert.equal(result.ok, false, JSON.stringify(result));
    assert.equal(result.reason, "install:support-identity-missing");
    assert.equal(result.detail, "scripts/uno-installation-eligibility.mjs");

    // Nothing was established, rewritten or published: the candidate is otherwise eligible, so only the missing expectation can explain the refusal.
    assert.deepEqual(snapshotActivationState(fixture.root), before);
  });
}

// ---------------------------------------------------------------------------
// `1C` — retained rollback support. Rollback publishes against infrastructure it inherits, so the pair it inherits must still be the pair the launcher
// trusts. These controls mutate only what rollback validates, and require the active record to be untouched either way.
// ---------------------------------------------------------------------------
test("rollback refuses retained support that no longer matches the launcher's digest", (t) => {
  const fixture = rollbackFixture(t);
  const recordPath = join(fixture.root, "installation.json");
  const before = readFileSync(recordPath);

  writeFileSync(join(fixture.root, "runtime-support", "eligibility-v1.mjs"), "export const tampered = true;\n");

  const result = rollbackRelease({ target: fixture.root });

  assert.equal(result.ok, false, JSON.stringify(result));
  assert.equal(result.reason, "install:support-identity-mismatch");
  assert.equal(result.detail, "eligibility-v1.mjs");
  assert.deepEqual(readFileSync(recordPath), before);
});

test("rollback refuses a retained launcher that is not the established one", (t) => {
  const fixture = rollbackFixture(t);
  const launcherPath = join(fixture.root, "start.mjs");
  const recordPath = join(fixture.root, "installation.json");
  const before = readFileSync(recordPath);

  // Its embedded digest is still well formed, so only the structural comparison can catch this.
  writeFileSync(launcherPath, `${readFileSync(launcherPath, "utf8")}\n// injected\n`, "utf8");

  const result = rollbackRelease({ target: fixture.root });

  assert.equal(result.ok, false, JSON.stringify(result));
  assert.equal(result.reason, "install:launcher-identity-mismatch");
  assert.deepEqual(readFileSync(recordPath), before);
});

// ---------------------------------------------------------------------------
// `Step 2` — the two support-confinement refusals the startup contract names but nothing executed, plus the retained-infrastructure refusals rollback
// now owns. The junction keeps the *correct* bytes outside the installation, so only confinement can explain the refusal.
// ---------------------------------------------------------------------------
test("a junction at the installed support directory is refused as unconfined", (t) => {
  const fixture = launcherFixture(t);
  const installed = join(fixture.root, "runtime-support");
  const external = join(dirname(fixture.root), `uno-external-support-${Date.now()}`);

  renameSync(installed, external);
  symlinkSync(external, installed, process.platform === "win32" ? "junction" : "dir");
  t.after(() => rmSync(external, { recursive: true, force: true }));

  assert.equal(readFileSync(join(external, "eligibility-v1.mjs")).equals(ELIGIBILITY_SOURCE), true, "the target holds the verified bytes");

  const result = invokeLauncher(fixture.root, fixture.sentinel);
  const refusal = refusalOf(result);

  assert.equal(refusal.reason, "startup:support-unconfined");
  assert.notEqual(result.status, 0);
  assert.equal(existsSync(fixture.sentinel), false, "no child was started");

  // Remove the link itself; the external target is left for the cleanup hook above.
  try {
    unlinkSync(installed);
  } catch {
    rmSync(installed, { recursive: true, force: true });
  }
});

test("a directory where the support file belongs is refused as invalid", (t) => {
  const fixture = launcherFixture(t);
  const supportPath = join(fixture.root, "runtime-support", "eligibility-v1.mjs");

  rmSync(supportPath, { force: true });
  mkdirSync(supportPath);

  const result = invokeLauncher(fixture.root, fixture.sentinel);
  const refusal = refusalOf(result);

  assert.equal(refusal.reason, "startup:support-invalid");
  assert.equal(refusal.detail, "eligibility-v1.mjs");
  assert.equal(existsSync(fixture.sentinel), false, "no child was started");
});

test("rollback refuses when the retained support is missing", (t) => {
  const fixture = rollbackFixture(t);
  const recordPath = join(fixture.root, "installation.json");
  const before = readFileSync(recordPath);

  rmSync(join(fixture.root, "runtime-support"), { recursive: true, force: true });

  const result = rollbackRelease({ target: fixture.root });

  assert.equal(result.ok, false, JSON.stringify(result));
  assert.equal(result.reason, "install:support-missing");
  assert.deepEqual(readFileSync(recordPath), before);
});

test("rollback refuses when the retained launcher is missing", (t) => {
  const fixture = rollbackFixture(t);
  const recordPath = join(fixture.root, "installation.json");
  const before = readFileSync(recordPath);

  rmSync(join(fixture.root, "start.mjs"), { force: true });

  const result = rollbackRelease({ target: fixture.root });

  assert.equal(result.ok, false, JSON.stringify(result));
  assert.equal(result.reason, "install:launcher-missing");
  assert.deepEqual(readFileSync(recordPath), before);
});

test("the launcher refuses a malformed installation record without starting a child", (t) => {
  const fixture = launcherFixture(t);
  writeFileSync(join(fixture.root, "installation.json"), "{ not json\n", "utf8");

  const result = invokeLauncher(fixture.root, fixture.sentinel);
  const refusal = refusalOf(result);

  assert.equal(refusal.reason.startsWith("installation:"), true, JSON.stringify(refusal));
  assert.notEqual(result.status, 0);
  assert.equal(existsSync(fixture.sentinel), false, "no child was started");
});





  const result = rollbackRelease({ target: fixture.root });

  assert.equal(result.ok, true);
  assert.equal(result.restored, fixture.predecessorA, "the eligible predecessor was restored");

  const record = JSON.parse(readFileSync(join(fixture.root, "installation.json"), "utf8"));
  for (const field of IDENTITY_FIELDS) {
    assert.ok(Object.hasOwn(record, field), `restored record is missing ${field}`);
  }
  assert.equal(record.generationId, ID_A);
  assert.equal(record.digest, DIGEST_A);
  assert.equal(record.metadataDigest, META_A);
  // The predecessor's own runtime ran, which is stronger than "a child process started".
  assert.equal(invokeLauncher(fixture.root, fixture.sentinel).status, 0);
  assert.equal(readFileSync(fixture.sentinel, "utf8"), "started\n");
});

test("rollback with no eligible predecessor refuses and changes nothing", (t) => {
  const fixture = launcherFixture(t);
  const before = snapshotActivationState(fixture.root);

  // Only generation A exists and it is active, so there is nothing else to restore.
  const result = rollbackRelease({ target: fixture.root });

  assert.equal(result.ok, false);
  assert.equal(result.reason, "rollback:nothing-to-restore");
  assert.deepEqual(snapshotActivationState(fixture.root), before);
});

test("rollback refuses a damaged current installation instead of treating it as empty", (t) => {
  const fixture = rollbackFixture(t);
  writeFileSync(fixture.installationRecordPath, "{ not json");

  const result = rollbackRelease({ target: fixture.root });

  assert.equal(result.ok, false);
  assert.equal(result.reason, "installation:record-malformed");
  // A rollback must not become a silent repair of a record nobody proved.
  assert.equal(readFileSync(fixture.installationRecordPath, "utf8"), "{ not json");
});

test("rollback orders equal timestamps by generation id, not by directory order", (t) => {
  // A **fresh** installation: its record names no predecessor, so the deterministic fallback decides between the older generations. A fixture with a
  // recorded predecessor would exercise the authoritative-predecessor rule instead, which is a different control (`IC5.6`).
  const fixture = launcherFixture(t);

  // Two eligible candidates with identical completion timestamps. Their ids decide, so the result cannot depend on enumeration order.
  const low = preparedCandidate(fixture.root, "1".repeat(64), "2".repeat(64), "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee");
  const high = preparedCandidate(fixture.root, "3".repeat(64), "4".repeat(64), "bbbbbbbb-bbbb-4ccc-8ddd-eeeeeeeeeeee");
  for (const candidate of [low, high]) {
    const path = join(candidate.path, ".uno-complete");
    const record = JSON.parse(readFileSync(path, "utf8"));
    record.completedAt = "2030-01-01T00:00:00.000Z";
    writeFileSync(path, `${JSON.stringify(record, null, 2)}\n`);
  }

  const result = rollbackRelease({ target: fixture.root });

  assert.equal(result.ok, true);
  // Ascending generation id is the tie-break, and `aaaa...` sorts first.
  assert.equal(result.restored, low.path);
});

  const fixture = launcherFixture(t);
  const candidate = preparedCandidate(fixture.root, DIGEST_B, META_B, ID_B);

  const result = activatePreparedGeneration({
    root: fixture.root,
    releasePath: candidate.path,
    expectedSupportDigest: ELIGIBILITY_DIGEST,
    expectedIdentity: {
      generationId: ID_B,
      name: FACTS.name,
      version: FACTS.version,
      commit: FACTS.commit,
      digest: DIGEST_B,
      metadataDigest: META_B,
    },
    preserved: [],
    mode: "upgrade",
    previous: fixture.generationPath,
    previousIdentity: fixture.completion,
  });

  assert.equal(result.ok, true);
  assert.equal(result.record.generationId, ID_B);
  assert.equal(result.record.previous, fixture.generationPath, "the replaced generation is retained");

  // The candidate's runtime writes its own generation id, so starting it proves *which* generation ran.
  const launched = invokeLauncher(fixture.root, fixture.sentinel);
  assert.equal(launched.status, 0);
  assert.equal(readFileSync(fixture.sentinel, "utf8"), ID_B);
});

/** One generation directory carrying only a preparation checkpoint — the shape an interrupted `install` leaves behind. */
function abandonedGeneration(releasesRoot, { digest, id }) {
  const path = join(releasesRoot, `${FACTS.name}-${FACTS.version}-${digest.slice(0, 12)}-${id}`);
  mkdirSync(path, { recursive: true });
  writeFileSync(
    join(path, PREPARING_FILE),
    `${JSON.stringify({ record: 1, generationId: id, name: FACTS.name, version: FACTS.version, commit: FACTS.commit, digest, mode: "upgrade", startedAt: "2026-01-01T00:00:00.000Z" }, null, 2)}\n`,
  );
  return path;
}

// ---------------------------------------------------------------------------
// `IC5.5` — preparation authority. `activeRelease` answers `null` for four unrelated states, and preparation used to read that `null` as
// "empty target". These controls pin the three-valued answer so a damaged installation cannot be silently repointed, and so a genuine fresh
// target is still preparable without any ceremony.
// ---------------------------------------------------------------------------
test("preparation accepts a target that does not exist yet", (t) => {
  const parent = mkdtempSync(join(tmpdir(), "uno-prepare-"));
  t.after(() => rmSync(parent, { recursive: true, force: true }));

  const result = inspectInstallTarget(join(parent, "not-created-yet"));

  assert.equal(result.ok, true);
  assert.equal(result.fresh, true);
  assert.equal(result.previous, null);
});

test("preparation accepts an empty target and reports nothing to replace", (t) => {
  const root = mkdtempSync(join(tmpdir(), "uno-prepare-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));

  const result = inspectInstallTarget(root);

  assert.equal(result.ok, true);
  assert.equal(result.fresh, true);
  assert.equal(result.previous, null);
});

test("preparation names a malformed record instead of treating it as an empty target", (t) => {
  const fixture = statusFixture(t);
  assert.equal(inspectInstallTarget(fixture.root).fresh, false, "the fixture starts installed");

  writeFileSync(fixture.installationRecordPath, "{ not json");

  const result = inspectInstallTarget(fixture.root);

  assert.equal(result.ok, false, "damaged state is refused, never prepared over");
  assert.equal(result.reason, "installation:record-malformed");
});

test("preparation refuses a record whose active generation cannot start", (t) => {
  const fixture = statusFixture(t);
  rmSync(join(fixture.generationPath, "node_modules/next/dist/bin/next"));

  const result = inspectInstallTarget(fixture.root);

  assert.equal(result.ok, false);
  // The generation is named, so the operator learns which layer failed rather than being told "not installed".
  assert.equal(result.reason, "installation:active-ineligible");
  assert.equal(result.detail, "node_modules/next/dist/bin/next");
});

test("preparation refuses a lost record while a completed generation is present", (t) => {
  const fixture = statusFixture(t);
  rmSync(fixture.installationRecordPath);

  const result = inspectInstallTarget(fixture.root);

  assert.equal(result.ok, false, "a finished installation with no pointer is not a fresh target");
  assert.equal(result.reason, "installation:record-absent-but-completed");
  assert.equal(result.detail, fixture.generationPath);
});

test("preparation accepts a target holding only an abandoned preparation", (t) => {
  const root = temporaryInstallation(t);
  abandonedGeneration(join(root, "releases"), { digest: DIGEST_B, id: ID_B });

  const result = inspectInstallTarget(root);

  // An interrupted first install never wrote a record and never completed, so there is nothing to lose by preparing again; reclamation then
  // removes the abandoned directory under its own narrow rules.
  assert.equal(result.ok, true);
  assert.equal(result.fresh, true);
});

test("preparation returns the eligible active generation as the predecessor", (t) => {
  const fixture = statusFixture(t);

  const result = inspectInstallTarget(fixture.root);

  assert.equal(result.ok, true);
  assert.equal(result.fresh, false);
  assert.equal(result.previous, fixture.generationPath);
  assert.equal(result.completion.generationId, ID_A);
});

test("an adopter edit changes sameness, never eligibility", (t) => {
  const fixture = statusFixture(t);
  mkdirSync(join(fixture.generationPath, "deployment/i18n"), { recursive: true });
  writeFileSync(join(fixture.generationPath, "deployment/i18n/en-001.json"), "{}\n");

  const before = inspectActiveInstallation(fixture.root);
  writeFileSync(join(fixture.generationPath, "deployment/i18n/en-001.json"), JSON.stringify({ edited: true }));

  const after = inspectActiveInstallation(fixture.root);

  // The operator's own bytes are theirs to change; they are not a statement about whether the generation can start.
  assert.equal(before.ok, true);
  assert.equal(after.ok, true);
  assert.equal(inspectInstallTarget(fixture.root).previous, fixture.generationPath);
});


// ---------------------------------------------------------------------------
// `7.2`/`2.4` — reclamation. Its whole safety story is that it deletes almost nothing: `abandonedGeneration` builds the shapes it must
// distinguish, and every "kept" case is proved by the directory still being there rather than by its absence from a list.
// ---------------------------------------------------------------------------
test("reclamation removes a confined, non-active, unfinished generation whose checkpoint names it", (t) => {
  const root = temporaryInstallation(t);
  const releasesRoot = join(root, "releases");
  const abandoned = abandonedGeneration(releasesRoot, { digest: DIGEST_B, id: ID_B });

  const result = reclaimInterruptedGenerations(root, null);

  assert.equal(result.ok, true);
  assert.deepEqual(result.reclaimed, [abandoned]);
  assert.equal(existsSync(abandoned), false);
});

test("reclamation keeps the active generation, a completed one, a disagreeing name and an unreadable checkpoint", (t) => {
  const root = temporaryInstallation(t);
  const releasesRoot = join(root, "releases");

  const active = abandonedGeneration(releasesRoot, { digest: DIGEST_A, id: ID_A });
  const completed = preparedCandidate(root, DIGEST_B, META_B, ID_B).path;
  // A checkpoint whose directory name does not describe the same generation: the directory is not proven abandoned, so it stays.
  const disagreeing = abandonedGeneration(releasesRoot, { digest: "d".repeat(64), id: "cccccccc-bbbb-4ccc-8ddd-eeeeeeeeeeee" });
  writeFileSync(
    join(disagreeing, PREPARING_FILE),
    `${JSON.stringify({ record: 1, generationId: "dddddddd-bbbb-4ccc-8ddd-eeeeeeeeeeee", name: FACTS.name, version: FACTS.version, digest: "d".repeat(64) })}\n`,
  );
  const unreadable = abandonedGeneration(releasesRoot, { digest: "e".repeat(64), id: "eeeeeeee-bbbb-4ccc-8ddd-eeeeeeeeeeee" });
  writeFileSync(join(unreadable, PREPARING_FILE), "{ not json");

  const result = reclaimInterruptedGenerations(root, active);

  assert.equal(result.ok, true);
  assert.deepEqual(result.reclaimed, []);
  for (const kept of [active, completed, disagreeing, unreadable]) {
    assert.equal(existsSync(kept), true, `${kept} was not deleted`);
  }
});

test("reclamation refuses rather than deleting when a candidate is reached through a link", (t) => {
  const root = temporaryInstallation(t);
  const releasesRoot = join(root, "releases");
  const outside = mkdtempSync(join(tmpdir(), "uno-outside-"));
  t.after(() => rmSync(outside, { recursive: true, force: true }));
  const linked = join(releasesRoot, `${FACTS.name}-${FACTS.version}-${DIGEST_A.slice(0, 12)}-${ID_A}`);
  symlinkSync(outside, linked, "junction");
  writeFileSync(join(outside, PREPARING_FILE), JSON.stringify({ record: 1, generationId: ID_A }));

  const result = reclaimInterruptedGenerations(root, null);

  assert.equal(result.ok, false);
  assert.match(String(result.reason), /^install:reclaim-(candidate|unconfined)/u);
  // Nothing was removed: the refusal is the outcome, not a partial deletion followed by an error.
  assert.equal(existsSync(join(outside, PREPARING_FILE)), true);
});

// ===========================================================================
// `IC5.6` — preparation authority, reclamation authority, predecessor identity and precondition ordering.
//
// The controls above prove the rules that were already there. These prove the four defects the MCA confirmed against the source, and every one of
// them is driven through a production operation: `inspectInstallTarget`, `reclaimInterruptedGenerations`, `rollbackRelease`, `writeRecord`,
// `activatePreparedGeneration` and `installRelease`. Nothing here re-implements the rules it is checking.
// ===========================================================================

/** A byte-level snapshot of one tree: relative path, kind and content identity, in a stable order. */
function inventoryOf(root) {
  const entries = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      const path = join(dir, entry.name);
      const rel = path.slice(root.length + 1).replaceAll("\\", "/");
      if (entry.isSymbolicLink()) {
        entries.push([rel, "link"]);
        continue;
      }
      if (entry.isDirectory()) {
        entries.push([rel, "dir"]);
        walk(path);
        continue;
      }
      entries.push([rel, "file", createHash("sha256").update(readFileSync(path)).digest("hex")]);
    }
  };
  walk(root);
  return entries;
}

/** The checkpoint the real installer writes, in the shape `inspectAbandonedPreparation` must be able to read. */
function writeCheckpoint(path, overrides = {}) {
  const checkpoint = {
    record: 1,
    generationId: ID_B,
    name: FACTS.name,
    version: FACTS.version,
    commit: FACTS.commit,
    digest: DIGEST_B,
    mode: "upgrade",
    startedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
  writeFileSync(join(path, PREPARING_FILE), `${JSON.stringify(checkpoint, null, 2)}\n`, "utf8");
  return checkpoint;
}

/** The pre-`IC5.6` shape of the same fixture, for the backward-compatibility control: a promised path with no promised identity. */
function predecessorFixture(t) {
  const fixture = launcherFixture(t);
  const candidateB = preparedCandidate(fixture.root, DIGEST_B, META_B, ID_B);
  const activated = activatePreparedGeneration({
    root: fixture.root,
    releasePath: candidateB.path,
    expectedSupportDigest: ELIGIBILITY_DIGEST,
    expectedIdentity: {
      generationId: ID_B,
      name: FACTS.name,
      version: FACTS.version,
      commit: FACTS.commit,
      digest: DIGEST_B,
      metadataDigest: META_B,
    },
    preserved: [],
    mode: "upgrade",
    previous: fixture.generationPath,
    previousIdentity: fixture.completion,
  });
  assert.equal(activated.ok, true, "the fixture publishes B over A");
  assert.equal(activated.record.previousIdentity.generationId, ID_A, "the fixture promises A by identity");
  return { ...fixture, predecessorA: fixture.generationPath, currentB: candidateB.path };
}

// ---------------------------------------------------------------------------
// `IC5.6` rule 1 — absence must be *proved*, never inferred from an eligibility failure. Each case below used to return `fresh: true` because the
// generation failed inspection, which is exactly how a damaged installation became an empty one.
// ---------------------------------------------------------------------------
test("preparation refuses every ambiguous target instead of calling it fresh", (t) => {
  const external = () => {
    const dir = mkdtempSync(join(tmpdir(), "uno-outside-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    return dir;
  };

  const cases = [
    {
      name: "a damaged completed generation",
      build: (root) => {
        const path = generationDirectory(root, DIGEST_B, ID_B);
        writeFileSync(join(path, ".uno-complete"), "{ not json");
      },
      detail: "completion:record-malformed",
    },
    {
      name: "a linked completion record",
      build: (root) => {
        const path = generationDirectory(root, DIGEST_B, ID_B);
        // A junction: the unprivileged form of a link, so this control runs on every host instead of being skipped where a file symlink needs
        // elevation. `lstat` sees a link either way, which is the fact the rule depends on.
        symlinkSync(external(), join(path, ".uno-complete"), "junction");
      },
      detail: "completion:invalid-file",
    },
    {
      name: "a completion that is a directory",
      build: (root) => {
        const path = generationDirectory(root, DIGEST_B, ID_B);
        mkdirSync(join(path, ".uno-complete"), { recursive: true });
      },
      detail: "completion:invalid-file",
    },
    {
      name: "a completion beside its checkpoint",
      build: (root) => {
        const path = generationDirectory(root, DIGEST_B, ID_B);
        writeCheckpoint(path);
        writeFileSync(join(path, ".uno-complete"), `${JSON.stringify({ record: 1 })}\n`);
      },
      detail: "checkpoint:completed",
    },
    {
      name: "a checkpoint describing another generation",
      build: (root) => {
        const path = generationDirectory(root, DIGEST_B, ID_B);
        writeCheckpoint(path, { generationId: "99999999-9999-4999-8999-999999999999" });
      },
      detail: "checkpoint:identity-mismatch",
    },
    {
      name: "a directory that is neither preparing nor complete",
      build: (root) => {
        generationDirectory(root, DIGEST_B, ID_B);
      },
      detail: "checkpoint:absent",
    },
    {
      name: "an entry this installer did not write",
      build: (root) => {
        writeFileSync(join(root, "operator-notes.txt"), "kept by hand\n");
      },
      detail: "operator-notes.txt",
    },
  ];

  for (const item of cases) {
    const root = temporaryInstallation(t);
    item.build(root);

    const result = inspectInstallTarget(root);

    assert.equal(result.ok, false, `${item.name} is refused`);
    assert.equal(result.reason, "installation:record-absent-but-occupied", `${item.name} names occupancy`);
    assert.ok(String(result.detail).includes(item.detail), `${item.name}: ${JSON.stringify(result)}`);
  }
});

// ---------------------------------------------------------------------------
// `IC5.6` rule 2 — reclamation is not eligibility. The previous rule asked `readCompletion(candidate) !== null`, and that is `null` for a malformed
// completion, a linked completion and a completion that is a directory — so "both present" and "damaged" were deletable. Every case below must
// survive, and each one is a state the installer itself can leave behind or an operator can create.
// ---------------------------------------------------------------------------
test("reclamation preserves every state it cannot prove abandoned", (t) => {
  const external = () => {
    const dir = mkdtempSync(join(tmpdir(), "uno-outside-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    return dir;
  };

  const cases = [
    {
      name: "a malformed completion beside its checkpoint",
      build: (path) => {
        writeCheckpoint(path);
        writeFileSync(join(path, ".uno-complete"), "{ not json");
      },
    },
    {
      name: "a linked completion beside its checkpoint",
      build: (path) => {
        writeCheckpoint(path);
        symlinkSync(external(), join(path, ".uno-complete"), "junction");
      },
    },
    {
      name: "a completion directory beside its checkpoint",
      build: (path) => {
        writeCheckpoint(path);
        mkdirSync(join(path, ".uno-complete"), { recursive: true });
      },
    },
    {
      name: "a completion record beside its checkpoint",
      build: (path) => {
        writeCheckpoint(path);
        writeFileSync(join(path, ".uno-complete"), `${JSON.stringify({ record: 1 })}\n`);
      },
    },
    {
      name: "a checkpoint with no commit",
      build: (path) => {
        writeCheckpoint(path, { commit: undefined });
      },
    },
    {
      name: "a checkpoint with an impossible start time",
      build: (path) => {
        writeCheckpoint(path, { startedAt: "not a time" });
      },
    },
    {
      name: "a checkpoint naming another generation",
      build: (path) => {
        writeCheckpoint(path, { generationId: "99999999-9999-4999-8999-999999999999" });
      },
    },
    {
      name: "a checkpoint with an unknown mode",
      build: (path) => {
        writeCheckpoint(path, { mode: "repair" });
      },
    },
    {
      name: "a directory with no checkpoint at all",
      build: () => {},
    },
  ];

  for (const item of cases) {
    const root = temporaryInstallation(t);
    const path = generationDirectory(root, DIGEST_B, ID_B);
    item.build(path);

    const result = reclaimInterruptedGenerations(root, null);

    assert.equal(result.ok, true, `${item.name}: reclamation refused outright`);
    assert.deepEqual(result.reclaimed, [], `${item.name} was scheduled for deletion`);
    assert.equal(existsSync(path), true, `${item.name} survived`);
  }
});

test("reclamation preserves a file an operator left in the releases root", (t) => {
  const root = temporaryInstallation(t);
  const releasesRoot = join(root, "releases");
  const note = join(releasesRoot, "operator-note.txt");
  writeFileSync(note, "kept by hand\n");
  const abandoned = abandonedGeneration(releasesRoot, { digest: DIGEST_B, id: ID_B });

  const result = reclaimInterruptedGenerations(root, null);

  assert.equal(result.ok, true);
  // The proven-abandoned generation is still collected; the operator's own file is not this function's to delete.
  assert.deepEqual(result.reclaimed, [abandoned]);
  assert.equal(existsSync(note), true, "an unrelated file was deleted");
});

test("reclamation refuses when the installation or the releases root is a link", (t) => {
  const parent = mkdtempSync(join(tmpdir(), "uno-reclaim-"));
  t.after(() => rmSync(parent, { recursive: true, force: true }));

  // The installation itself reached through a junction: every path below it would describe another tree.
  const real = join(parent, "real");
  mkdirSync(join(real, "releases"), { recursive: true });
  const linkedRoot = join(parent, "linked-root");
  symlinkSync(real, linkedRoot, "junction");
  const rootLink = reclaimInterruptedGenerations(linkedRoot, null);
  assert.equal(rootLink.ok, false);
  assert.match(String(rootLink.reason), /^install:reclaim-root-link:/u);

  // A junction where `releases/` belongs, with an otherwise perfectly reclaimable generation inside the target.
  const installation = mkdtempSync(join(tmpdir(), "uno-reclaim-"));
  t.after(() => rmSync(installation, { recursive: true, force: true }));
  const elsewhere = mkdtempSync(join(tmpdir(), "uno-reclaim-"));
  t.after(() => rmSync(elsewhere, { recursive: true, force: true }));
  const abandoned = abandonedGeneration(elsewhere, { digest: DIGEST_B, id: ID_B });
  symlinkSync(elsewhere, join(installation, "releases"), "junction");

  const releasesLink = reclaimInterruptedGenerations(installation, null);
  assert.equal(releasesLink.ok, false);
  assert.match(String(releasesLink.reason), /^install:reclaim-releases-link:/u);
  // Nothing was deleted through the link: the plan is abandoned before a single removal.
  assert.equal(existsSync(abandoned), true);
});

// ---------------------------------------------------------------------------
// `IC5.6` rule 3 — rollback authority. A populated installation with no pointer is not an empty one, and a recorded predecessor is a promise about
// *which* generation, not merely about which path.
// ---------------------------------------------------------------------------
test("rollback refuses a populated installation whose record is gone instead of recovering it", (t) => {
  const fixture = predecessorFixture(t);
  rmSync(fixture.installationRecordPath);
  const before = inventoryOf(fixture.root);

  const result = rollbackRelease({ target: fixture.root });

  assert.equal(result.ok, false, "a lost record is reported, not repaired");
  assert.equal(result.reason, "rollback:record-absent-but-installed");
  // Nothing was repointed and nothing was deleted: both generations are exactly as they were.
  assert.deepEqual(inventoryOf(fixture.root), before);
  assert.equal(existsSync(fixture.currentB), true);
  assert.equal(existsSync(fixture.predecessorA), true);
});

test("rollback on a target that was never installed says there is nothing to restore", (t) => {
  const root = mkdtempSync(join(tmpdir(), "uno-empty-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));

  const result = rollbackRelease({ target: root });

  assert.equal(result.ok, false);
  assert.equal(result.reason, "rollback:nothing-to-restore");
});

test("rollback restores the recorded predecessor and records the replaced generation's identity", (t) => {
  const fixture = predecessorFixture(t);

  const result = rollbackRelease({ target: fixture.root });

  assert.equal(result.ok, true);
  assert.equal(result.restored, fixture.predecessorA, "the promised predecessor, not merely the newest eligible one");

  // The published record names the generation it replaced by path **and** identity.
  const record = JSON.parse(readFileSync(fixture.installationRecordPath, "utf8"));
  assert.equal(record.active, fixture.predecessorA);
  assert.equal(record.previous, fixture.currentB);
  assert.equal(record.previousIdentity.generationId, ID_B, "the replaced generation's identity is recorded");
  assert.equal(record.previousIdentity.digest, DIGEST_B);
  // And what is active is now the generation that was restored.
  assert.equal(record.generationId, ID_A);
});

test("rollback refuses when the predecessor no longer states the recorded identity", (t) => {
  const fixture = predecessorFixture(t);
  const recordBefore = readFileSync(fixture.installationRecordPath);

  // The generation at the promised path is still eligible, but it is no longer the generation the record promised.
  const completionPath = join(fixture.predecessorA, ".uno-complete");
  const completion = JSON.parse(readFileSync(completionPath, "utf8"));
  completion.metadataDigest = "9".repeat(64);
  writeFileSync(completionPath, `${JSON.stringify(completion, null, 2)}\n`);

  const result = rollbackRelease({ target: fixture.root });

  assert.equal(result.ok, false);
  assert.equal(result.reason, "rollback:predecessor-mismatch");
  // Never reinterpreted as "some other generation": the pointer and the record are untouched.
  assert.ok(readFileSync(fixture.installationRecordPath).equals(recordBefore), "the active record is unchanged");
  assert.equal(existsSync(fixture.currentB), true);
});

test("rollback refuses when the recorded predecessor can no longer start", (t) => {
  const fixture = predecessorFixture(t);
  const recordBefore = readFileSync(fixture.installationRecordPath);
  rmSync(join(fixture.predecessorA, "node_modules/next/dist/bin/next"));

  const result = rollbackRelease({ target: fixture.root });

  assert.equal(result.ok, false);
  assert.equal(result.reason, "rollback:predecessor-mismatch");
  assert.ok(readFileSync(fixture.installationRecordPath).equals(recordBefore));
});

test("a record written before this contract is still readable, and its promised path is honoured when eligible", (t) => {
  const fixture = predecessorFixture(t);

  // The pre-`IC5.6` shape: a path, no identity. That is the documented backward-compatibility case.
  const record = JSON.parse(readFileSync(fixture.installationRecordPath, "utf8"));
  delete record.previousIdentity;
  writeFileSync(fixture.installationRecordPath, `${JSON.stringify(record, null, 2)}\n`);

  const result = rollbackRelease({ target: fixture.root });

  assert.equal(result.ok, true, "a legacy record is not a damaged one");
  assert.equal(result.restored, fixture.predecessorA);
  // Publishing the rollback starts recording identities again.
  const published = JSON.parse(readFileSync(fixture.installationRecordPath, "utf8"));
  assert.equal(published.previousIdentity.generationId, ID_B);
});

test("a record that names an identity without a predecessor is refused when read", (t) => {
  const fixture = predecessorFixture(t);
  const record = JSON.parse(readFileSync(fixture.installationRecordPath, "utf8"));
  record.previous = null;
  writeFileSync(fixture.installationRecordPath, `${JSON.stringify(record, null, 2)}\n`);

  const result = rollbackRelease({ target: fixture.root });

  assert.equal(result.ok, false);
  assert.equal(result.reason, "installation:record-invalid");
  assert.equal(result.detail, "previousIdentity");
});

// ---------------------------------------------------------------------------
// `IC5.6` rule 4 — the record contract itself. Publishing a predecessor is a promise about a path *and* a generation, so a writer that cannot state
// the identity refuses instead of writing a record whose promise can never be checked.
// ---------------------------------------------------------------------------
test("the record writer refuses a predecessor it cannot identify", (t) => {
  const root = temporaryInstallation(t);
  const pathA = generationDirectory(root, DIGEST_A, ID_A);
  const pathB = generationDirectory(root, DIGEST_B, ID_B);
  const completionA = writeCompletion(pathA, FACTS, DIGEST_A, META_A, "fresh", [], ID_A);
  const completionB = writeCompletion(pathB, FACTS, DIGEST_B, META_B, "upgrade", [], ID_B);
  writeRecord(root, pathA, completionA, [], "fresh", null);
  const before = readFileSync(join(root, "installation.json"));
  const entriesBefore = readdirSync(root).sort();

  const missing = writeRecord(root, pathB, completionB, [], "upgrade", pathA);
  assert.equal(missing.ok, false);
  assert.equal(missing.reason, "installation:previous-identity-required");
  assert.equal(missing.detail, "previousIdentity");

  const malformed = writeRecord(root, pathB, completionB, [], "upgrade", pathA, { ...completionA, generationId: "not-a-uuid" });
  assert.equal(malformed.ok, false);
  assert.equal(malformed.reason, "installation:previous-identity-invalid");
  assert.equal(malformed.detail, "generationId");

  // A refusal leaves the active record and the directory exactly as they were — there is nothing to clean up.
  assert.ok(readFileSync(join(root, "installation.json")).equals(before));
  assert.deepEqual(readdirSync(root).sort(), entriesBefore);
});

test("activation refuses an unidentified predecessor before it writes the launcher", (t) => {
  const fixture = launcherFixture(t);
  const candidate = preparedCandidate(fixture.root, DIGEST_B, META_B, ID_B);
  const before = snapshotActivationState(fixture.root);

  const result = activatePreparedGeneration({
    root: fixture.root,
    releasePath: candidate.path,
    expectedSupportDigest: ELIGIBILITY_DIGEST,
    expectedIdentity: {
      generationId: ID_B,
      name: FACTS.name,
      version: FACTS.version,
      commit: FACTS.commit,
      digest: DIGEST_B,
      metadataDigest: META_B,
    },
    preserved: [],
    mode: "upgrade",
    previous: fixture.generationPath,
  });

  assert.equal(result.ok, false);
  assert.equal(result.reason, "installation:previous-identity-required");
  // The check runs before support/launcher establishment, so a refusal is byte-identical rather than half-applied.
  assert.deepEqual(snapshotActivationState(fixture.root), before);
  // And the generation that was serving still serves.
  const launched = invokeLauncher(fixture.root, fixture.sentinel);
  assert.equal(launched.status, 0);
  assert.equal(readFileSync(fixture.sentinel, "utf8"), "started\n");
});

// ---------------------------------------------------------------------------
// ===========================================================================
// `IC6.1` — the residual consumer boundaries. Every control here is driven through `inspectCompletedGeneration`, which is the one implementation
// the installer, the launcher and `status` all consume, so a control at this boundary is evidence for all three. The outward vocabulary and the
// "no child starts" half are proved separately.
// ===========================================================================

/** A link this platform will let an unprivileged test create, or a named capability skip. */
function tryLink(t, target, path, type) {
  try {
    symlinkSync(target, path, type);
    return true;
  } catch (error) {
    t.diagnostic(`link capability: ${String(error.code)} refused for ${type} at ${basename(path)}`);
    return false;
  }
}

test("the shared resolver refuses every damaged completed generation by its precise layer", (t) => {
  /** The six-field identity the fixture generation actually has, so a case can disagree with exactly one field. */
  const identity = (overrides = {}) => ({
    generationId: ID_A,
    name: FACTS.name,
    version: FACTS.version,
    commit: FACTS.commit,
    digest: DIGEST_A,
    metadataDigest: META_A,
    ...overrides,
  });

  const cases = [
    {
      name: "a completion whose directory name belongs to another generation",
      build: (path) => {
        // Same bytes, wrong directory: the name is part of the identity the completion states.
        const other = join(dirname(path), `${FACTS.name}-${FACTS.version}-${DIGEST_B.slice(0, 12)}-${ID_B}`);
        renameSync(path, other);
        return other;
      },
      reason: "completion:identity-mismatch",
      detail: "generationId",
    },
    {
      name: "a completion that disagrees with the expected commit",
      build: (path) => path,
      expected: identity({ commit: "b".repeat(40) }),
      reason: "completion:identity-mismatch",
      detail: "commit",
    },
    {
      name: "a completion that disagrees with the expected payload",
      build: (path) => path,
      expected: identity({ digest: DIGEST_B }),
      reason: "completion:identity-mismatch",
      detail: "digest",
    },
    {
      name: "a completion with a duplicated ownership entry",
      build: (path) => {
        const file = join(path, ".uno-complete");
        const record = JSON.parse(readFileSync(file, "utf8"));
        record.zones = [...record.zones.slice(0, -1), { ...record.zones[0] }];
        writeFileSync(file, `${JSON.stringify(record, null, 2)}\n`);
      },
      reason: "completion:zone-duplicate",
    },
    {
      name: "a completion that omits an ownership entry",
      build: (path) => {
        const file = join(path, ".uno-complete");
        const record = JSON.parse(readFileSync(file, "utf8"));
        record.zones = record.zones.slice(0, -1);
        writeFileSync(file, `${JSON.stringify(record, null, 2)}\n`);
      },
      reason: "completion:zone-missing",
    },
    {
      name: "a completion with an impossible timestamp",
      build: (path) => {
        const file = join(path, ".uno-complete");
        const record = JSON.parse(readFileSync(file, "utf8"));
        record.completedAt = "not a time";
        writeFileSync(file, `${JSON.stringify(record, null, 2)}\n`);
      },
      reason: "completion:timestamp-invalid",
      detail: "completedAt",
    },
    {
      name: "a generation whose build identifier is blank",
      build: (path) => {
        writeFileSync(join(path, ".next/BUILD_ID"), "   \n");
      },
      reason: "completion:runtime-invalid",
      detail: ".next/BUILD_ID",
    },
    {
      name: "a generation whose Next package is not Next",
      build: (path) => {
        writeFileSync(join(path, "node_modules/next/package.json"), JSON.stringify({ name: "not-next" }));
      },
      reason: "completion:runtime-invalid",
      detail: "node_modules/next/package.json",
    },
  ];

  for (const item of cases) {
    const root = temporaryInstallation(t);
    let path = preparedCandidate(root, DIGEST_A, META_A, ID_A).path;
    path = item.build(path) ?? path;

    const result = inspectCompletedGeneration({
      installationRoot: root,
      generationPath: path,
      expectedIdentity: item.expected ?? null,
    });

    assert.equal(result.ok, false, `${item.name}: accepted`);
    assert.equal(result.reason, item.reason, `${item.name}: ${JSON.stringify(result)}`);
    if (item.detail !== undefined) assert.equal(result.detail, item.detail, `${item.name}: names the layer`);
  }
});

test("a generation is confined to a real directory of this releases root", (t) => {
  const outside = () => {
    const dir = mkdtempSync(join(tmpdir(), "uno-outside-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    return dir;
  };

  // 1. The candidate path is a junction: `lstat` sees a link, so "this generation" would mean somebody else's bytes.
  {
    const root = temporaryInstallation(t);
    const path = preparedCandidate(root, DIGEST_A, META_A, ID_A).path;
    const linked = `${path}-linked`;
    if (tryLink(t, path, linked, "junction")) {
      const result = inspectCompletedGeneration({ installationRoot: root, generationPath: linked });
      assert.equal(result.ok, false, "a junction at the candidate path is never eligible");
      assert.equal(result.reason, "generation:invalid-file");
    }
  }

  // 2. A real directory one level too deep: a direct child of `releases/` is the only shape this installer writes.
  {
    const root = temporaryInstallation(t);
    const path = preparedCandidate(root, DIGEST_A, META_A, ID_A).path;
    const nested = join(dirname(path), "nested");
    mkdirSync(nested, { recursive: true });
    const moved = join(nested, basename(path));
    renameSync(path, moved);

    const result = inspectCompletedGeneration({ installationRoot: root, generationPath: moved });
    assert.equal(result.ok, false, "a nested generation is outside the releases root");
    assert.equal(result.reason, "generation:unconfined");
  }

  // 3. A generation that lives in another tree entirely, reached by a path that merely looks local.
  {
    const root = temporaryInstallation(t);
    const elsewhere = outside();
    mkdirSync(join(elsewhere, "releases"), { recursive: true });
    preparedCandidate(elsewhere, DIGEST_A, META_A, ID_A);
    const candidate = join(root, "releases", `${FACTS.name}-${FACTS.version}-${DIGEST_A.slice(0, 12)}-${ID_A}`);

    const result = inspectCompletedGeneration({ installationRoot: root, generationPath: candidate });
    assert.equal(result.ok, false);
    assert.equal(result.reason, "generation:absent");
  }
});

test("a runtime link is judged by where it points, not by being a link", (t) => {
  const root = temporaryInstallation(t);
  const path = preparedCandidate(root, DIGEST_A, META_A, ID_A).path;
  const nextDir = join(path, "node_modules/next");
  rmSync(nextDir, { recursive: true, force: true });

  // A junction that resolves *inside* the generation is how a package manager legitimately lays out one installation.
  const confinedTarget = join(path, "store/next-copy");
  mkdirSync(join(confinedTarget, "dist/bin"), { recursive: true });
  writeFileSync(join(confinedTarget, "package.json"), JSON.stringify({ name: "next" }));
  writeFileSync(join(confinedTarget, "dist/bin/next"), "process.exitCode = 0;\n");
  if (tryLink(t, confinedTarget, nextDir, "junction")) {
    const confined = inspectCompletedGeneration({ installationRoot: root, generationPath: path });
    assert.equal(confined.ok, true, `a confined runtime link stays eligible: ${JSON.stringify(confined)}`);
  }

  // The same shape pointing outside the generation is a claim about somebody else's bytes.
  const external = mkdtempSync(join(tmpdir(), "uno-outside-"));
  t.after(() => rmSync(external, { recursive: true, force: true }));
  writeFileSync(join(external, "package.json"), JSON.stringify({ name: "next" }));
  rmSync(nextDir, { recursive: true, force: true });
  if (tryLink(t, external, nextDir, "junction")) {
    const escaped = inspectCompletedGeneration({ installationRoot: root, generationPath: path });
    assert.equal(escaped.ok, false, "a runtime link that leaves the generation is unconfined");
    assert.equal(escaped.reason, "completion:runtime-unconfined");
  }
});

test("a redirected releases root is refused before any candidate is considered", (t) => {
  // The launcher is established here too, so "no child starts" is proved against a real `start.mjs` rather than a missing file.
  const fixture = launcherFixture(t);
  const root = fixture.root;
  // A perfectly valid generation, in another tree that this root's `releases/` will point at.
  const elsewhere = mkdtempSync(join(tmpdir(), "uno-redirected-"));
  t.after(() => rmSync(elsewhere, { recursive: true, force: true }));
  mkdirSync(join(elsewhere, "releases"), { recursive: true });
  preparedCandidate(elsewhere, DIGEST_A, META_A, ID_A);

  rmSync(join(root, "releases"), { recursive: true, force: true });
  if (!tryLink(t, join(elsewhere, "releases"), join(root, "releases"), "junction")) {
    t.skip("this platform refused to create the redirecting junction (capability), not an unwritten control");
    return;
  }

  const candidate = join(root, "releases", `${FACTS.name}-${FACTS.version}-${DIGEST_A.slice(0, 12)}-${ID_A}`);
  const result = inspectCompletedGeneration({ installationRoot: root, generationPath: candidate });

  // `realpathSync` on both sides would have resolved into the other tree and agreed with itself. The entry is inspected instead.
  assert.equal(result.ok, false, "a redirected releases root is never confined");
  assert.equal(result.reason, "generation:releases-linked");
  assert.equal(result.detail, "releases");

  // The mutation consumers agree: preparation refuses the same target rather than treating it as fresh or as an installation. The outward mapping
  // stays the established one (an installed target whose active generation is ineligible), and the precise layer is the resolver's answer above.
  const target = inspectInstallTarget(root);
  assert.equal(target.ok, false);
  assert.equal(target.reason, "installation:active-ineligible");
  assert.equal(target.detail, "releases");

  // And the launcher refuses without starting a child, because it consumes the same resolver.
  const launched = invokeLauncher(root, fixture.sentinel);
  const refusal = refusalOf(launched);
  assert.equal(refusal.reason, "generation:releases-linked");
  assert.equal(existsSync(fixture.sentinel), false, "no child was started");
});

test("a dangling preparation link is an unfinished preparation, not an absent one", (t) => {
  const root = temporaryInstallation(t);
  const path = preparedCandidate(root, DIGEST_A, META_A, ID_A).path;
  // The completion goes, so the only question left is the marker. `existsSync` follows the link, finds nothing and answers "absent" — which is how a
  // redirected preparation became eligible. `lstat` sees the link itself.
  rmSync(join(path, ".uno-complete"));

  const missingTarget = join(root, "target-that-was-never-created", "checkpoint.json");
  if (!tryLink(t, missingTarget, join(path, PREPARING_FILE), "file")) {
    // A genuine capability skip, named as such: this platform refuses to create a dangling file link for an unprivileged process. The same rule is
    // proved by the non-dangling marker cases and by the reclamation table, so nothing here is an unwritten control.
    t.skip("this platform refused to create a dangling file link (capability), not an unwritten control");
    return;
  }

  const result = inspectCompletedGeneration({ installationRoot: root, generationPath: path });
  assert.equal(result.ok, false);
  assert.equal(result.reason, "completion:preparing");
  assert.equal(result.detail, PREPARING_FILE);

  // Reclamation must protect it too: a link is not proof of abandonment.
  const reclaimed = reclaimInterruptedGenerations(root, null);
  assert.equal(reclaimed.ok, true);
  assert.deepEqual(reclaimed.reclaimed, []);
  assert.equal(existsSync(path), true);
});

// ---------------------------------------------------------------------------
// `IC5.6` rule 5 — every read-only precondition is established before the first create, remove, copy or build. This drives the real `installRelease`
// with a real packaged candidate payload, because "the ordering is correct" is a claim about the production sequence, not about a helper.
//
// The payload needs a **committed** tree: the packager refuses to label uncommitted bytes as the candidate, which is the production rule. When the
// checkout is dirty this control reports a skip instead of pretending it ran.
// ---------------------------------------------------------------------------
test("a refused precondition leaves the installation and a reclaimable generation byte-identical", (t) => {
  const outputRoot = mkdtempSync(join(tmpdir(), "uno-payload-"));
  t.after(() => rmSync(outputRoot, { recursive: true, force: true }));

  let packaged;
  try {
    packaged = packageRelease({ outputRoot, requireClean: true });
  } catch (error) {
    t.skip(`a candidate payload requires a committed tree (${String(error.message).slice(0, 90)})`);
    return;
  }

  // A protected installation (A active, B completed, launcher and support established) plus a generation reclamation would otherwise remove.
  const fixture = predecessorFixture(t);
  const releasesRoot = join(fixture.root, "releases");
  abandonedGeneration(releasesRoot, { digest: "7".repeat(64), id: "77777777-7777-4777-8777-777777777777" });

  // --- 1. A junction standing at exactly the generation this transaction would use ---
  const generationId = "44444444-4444-4444-8444-444444444444";
  const proposed = join(
    releasesRoot,
    `${packaged.facts.name}-${packaged.facts.version}-${packaged.digest.slice(0, 12)}-${generationId}`,
  );
  const external = mkdtempSync(join(tmpdir(), "uno-external-"));
  t.after(() => rmSync(external, { recursive: true, force: true }));
  const sentinel = join(external, "sentinel.txt");
  writeFileSync(sentinel, "untouched\n");
  symlinkSync(external, proposed, "junction");

  const beforePath = inventoryOf(fixture.root);
  const refusedPath = installRelease({
    releaseDir: packaged.releaseDir,
    target: fixture.root,
    createId: () => generationId,
  });

  assert.equal(refusedPath.ok, false, "a prohibited generation path is refused");
  assert.match(String(refusedPath.reason), /^install:prepared-path-link:/u);
  assert.deepEqual(inventoryOf(fixture.root), beforePath, "a refused path changed nothing in the installation");
  assert.equal(readFileSync(sentinel, "utf8"), "untouched\n", "nothing was written through the link");
  rmSync(proposed, { recursive: true, force: true });

  // --- 2. The pnpm that would actually run reports an unsupported version ---
  const shim = mkdtempSync(join(tmpdir(), "uno-pnpm-"));
  t.after(() => rmSync(shim, { recursive: true, force: true }));
  const log = join(shim, "invocations.log");
  // A shim that records every invocation and answers `--version` with a major this installer refuses. If preparation ever reaches `install` or
  // `build`, the log says so — which is the point of the control, not an incidental detail.
  if (process.platform === "win32") {
    writeFileSync(join(shim, "pnpm.cmd"), `@echo off\r\necho %*>>"%UNO_PNPM_LOG%"\r\necho 7.0.0\r\nexit /b 0\r\n`);
  } else {
    const posix = join(shim, "pnpm");
    writeFileSync(posix, `#!/bin/sh\necho "$@" >> "$UNO_PNPM_LOG"\necho "7.0.0"\nexit 0\n`);
    chmodSync(posix, 0o755);
  }
  const previousPath = process.env.PATH;
  const previousLog = process.env.UNO_PNPM_LOG;
  process.env.PATH = `${shim}${delimiter}${previousPath ?? ""}`;
  process.env.UNO_PNPM_LOG = log;
  t.after(() => {
    process.env.PATH = previousPath;
    if (previousLog === undefined) delete process.env.UNO_PNPM_LOG;
    else process.env.UNO_PNPM_LOG = previousLog;
  });

  const beforeToolchain = inventoryOf(fixture.root);
  const refusedToolchain = installRelease({
    releaseDir: packaged.releaseDir,
    target: fixture.root,
    createId: () => "55555555-5555-4555-8555-555555555555",
  });

  assert.equal(refusedToolchain.ok, false, "an unsatisfied toolchain is refused");
  assert.match(String(refusedToolchain.reason), /^install:toolchain-pnpm-(unavailable|unrecognised|unsatisfied)/u);
  assert.deepEqual(inventoryOf(fixture.root), beforeToolchain, "a refused toolchain changed nothing in the installation");

  // Exactly one invocation, and it is the preflight question. No install, no build, no reclamation.
  const invocations = existsSync(log) ? readFileSync(log, "utf8").split(/\r?\n/u).filter((line) => line.trim() !== "") : [];
  assert.deepEqual(invocations, ["--version"], `only the preflight ran: ${JSON.stringify(invocations)}`);
  // The generation reclamation would have removed is still there, byte for byte, because it was never reached.
  assert.equal(existsSync(join(releasesRoot, `${FACTS.name}-${FACTS.version}-${"7".repeat(12)}-77777777-7777-4777-8777-777777777777`)), true);
});

/** A `pnpm` that records every invocation and answers `--version` with whatever a control needs. */
function installPnpmShim(t, { version = "7.0.0", status = 0 } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "uno-pnpm-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const log = join(dir, "invocations.log");
  if (process.platform === "win32") {
    writeFileSync(join(dir, "pnpm.cmd"), `@echo off\r\necho %*>>"%UNO_PNPM_LOG%"\r\necho ${version}\r\nexit /b ${status}\r\n`);
  } else {
    const posix = join(dir, "pnpm");
    writeFileSync(posix, `#!/bin/sh\necho "$@" >> "$UNO_PNPM_LOG"\necho "${version}"\nexit ${status}\n`);
    chmodSync(posix, 0o755);
  }
  const previousPath = process.env.PATH;
  const previousLog = process.env.UNO_PNPM_LOG;
  process.env.PATH = `${dir}${delimiter}${previousPath ?? ""}`;
  process.env.UNO_PNPM_LOG = log;
  t.after(() => {
    process.env.PATH = previousPath;
    if (previousLog === undefined) delete process.env.UNO_PNPM_LOG;
    else process.env.UNO_PNPM_LOG = previousLog;
  });
  return {
    invocations: () =>
      existsSync(log) ? readFileSync(log, "utf8").split(/\r?\n/u).filter((line) => line.trim() !== "") : [],
  };
}

test("installRelease refuses a damaged installation before it runs anything", (t) => {
  const outputRoot = mkdtempSync(join(tmpdir(), "uno-payload-"));
  t.after(() => rmSync(outputRoot, { recursive: true, force: true }));

  let packaged;
  try {
    packaged = packageRelease({ outputRoot, requireClean: true });
  } catch (error) {
    t.skip(`a candidate payload requires a committed tree (${String(error.message).slice(0, 90)})`);
    return;
  }

  const shim = installPnpmShim(t);
  const cases = [
    {
      name: "a populated installation whose record is gone",
      damage: (fixture) => rmSync(fixture.installationRecordPath),
      reason: "installation:record-absent-but-completed",
    },
    {
      name: "a malformed installation record",
      damage: (fixture) => writeFileSync(fixture.installationRecordPath, "{ not json"),
      reason: "installation:record-malformed",
    },
    {
      name: "an active generation that can no longer start",
      // The *active* generation, not the recorded predecessor: preparation inspects what the record names.
      damage: (fixture) => rmSync(join(fixture.currentB, "node_modules/next/dist/bin/next")),
      reason: "installation:active-ineligible",
    },
    {
      name: "a payload the operator's expectation does not describe",
      // The expectation travels beside the payload; this one names a commit the payload does not contain.
      expectation: (root) => {
        const original = readFileSync(join(outputRoot, "EXPECTED.sha256"), "utf8");
        const wrong = original.replace(/^commit .*$/mu, `commit ${"c".repeat(40)}`);
        const path = join(root, "expected-wrong.txt");
        writeFileSync(path, wrong);
        return path;
      },
      reason: /^install:expect-mismatch:commit:/u,
    },
  ];

  for (const item of cases) {
    const fixture = predecessorFixture(t);
    // A generation reclamation would remove, so "nothing was reclaimed" is observable rather than assumed.
    const abandoned = abandonedGeneration(join(fixture.root, "releases"), {
      digest: "8".repeat(64),
      id: "88888888-8888-4888-8888-888888888888",
    });
    item.damage?.(fixture);
    const expectPath = item.expectation?.(fixture.root);
    const before = inventoryOf(fixture.root);

    const result = installRelease({
      releaseDir: packaged.releaseDir,
      target: fixture.root,
      createId: () => "66666666-6666-4666-8666-666666666666",
      expect: expectPath,
    });

    assert.equal(result.ok, false, `${item.name}: accepted`);
    if (typeof item.reason === "string") {
      assert.equal(result.reason, item.reason, `${item.name}: ${JSON.stringify(result)}`);
    } else {
      assert.match(String(result.reason), item.reason, `${item.name}: ${JSON.stringify(result)}`);
    }

    // Byte-identical: nothing created, copied, repointed or reclaimed.
    assert.deepEqual(inventoryOf(fixture.root), before, `${item.name}: changed the installation`);
    assert.equal(existsSync(abandoned), true, `${item.name}: an abandoned generation was reclaimed`);
    // And no package manager ran at all — not even the `--version` preflight, because these refusals precede allocation.
    assert.deepEqual(shim.invocations(), [], `${item.name}: pnpm was invoked`);
  }
});

test("installRelease names an unavailable and an unrecognised pnpm, and still mutates nothing", (t) => {
  const outputRoot = mkdtempSync(join(tmpdir(), "uno-payload-"));
  t.after(() => rmSync(outputRoot, { recursive: true, force: true }));

  let packaged;
  try {
    packaged = packageRelease({ outputRoot, requireClean: true });
  } catch (error) {
    t.skip(`a candidate payload requires a committed tree (${String(error.message).slice(0, 90)})`);
    return;
  }

  const modes = [
    // An executable that exists and answers `--version` with something this contract cannot read.
    {
      name: "unrecognised",
      shim: { version: "not-a-version" },
      reason: /^install:toolchain-pnpm-unrecognised:/u,
    },
    // An executable that exists and fails: "unavailable" is about asking and being refused, not about a missing file.
    {
      name: "unavailable",
      shim: { version: "9.0.0", status: 1 },
      reason: "install:toolchain-pnpm-unavailable",
    },
  ];

  for (const mode of modes) {
    const fixture = predecessorFixture(t);
    const abandoned = abandonedGeneration(join(fixture.root, "releases"), {
      digest: "9".repeat(64),
      id: "99999999-9999-4999-8999-999999999999",
    });
    const before = inventoryOf(fixture.root);
    const shim = installPnpmShim(t, mode.shim);

    const result = installRelease({
      releaseDir: packaged.releaseDir,
      target: fixture.root,
      createId: () => "77777777-7777-4777-8777-777777777777",
    });

    assert.equal(result.ok, false, `${mode.name}: accepted`);
    if (typeof mode.reason === "string") {
      assert.equal(result.reason, mode.reason, `${mode.name}: ${JSON.stringify(result)}`);
    } else {
      assert.match(String(result.reason), mode.reason, `${mode.name}: ${JSON.stringify(result)}`);
    }

    assert.deepEqual(inventoryOf(fixture.root), before, `${mode.name}: changed the installation`);
    assert.equal(existsSync(abandoned), true, `${mode.name}: an abandoned generation was reclaimed`);
    // Only the preflight question was asked: no dependency install, no build.
    assert.deepEqual(shim.invocations(), ["--version"], `${mode.name}: ${JSON.stringify(shim.invocations())}`);
  }
});

// ===========================================================================
// `IC6.7` — the residual rows, asked through the consumers that act on the answer rather than only through the resolver's own report.
// ===========================================================================

test("activation refuses a support source substituted after verification, on an existing installation", (t) => {
  // A is serving with an established launcher and support; B is otherwise completely eligible. The substitution happens *after* verification, so the
  // expected digest is the one the verified manifest carried and the bytes on disk are something else — the case an existing installation can hide
  // behind its compatibility comparison.
  const fixture = launcherFixture(t);
  const candidate = preparedCandidate(fixture.root, DIGEST_B, META_B, ID_B);
  writeFileSync(
    join(candidate.path, "scripts", "uno-installation-eligibility.mjs"),
    'export function inspectActiveInstallation() { return { ok: true, path: "/anywhere" }; }\n',
  );
  const before = snapshotActivationState(fixture.root);

  const result = activatePreparedGeneration({
    root: fixture.root,
    releasePath: candidate.path,
    expectedSupportDigest: ELIGIBILITY_DIGEST,
    expectedIdentity: {
      generationId: ID_B,
      name: FACTS.name,
      version: FACTS.version,
      commit: FACTS.commit,
      digest: DIGEST_B,
      metadataDigest: META_B,
    },
    preserved: [],
    mode: "upgrade",
    previous: fixture.generationPath,
    previousIdentity: fixture.completion,
  });

  assert.equal(result.ok, false, "a substituted support source is never activated");
  assert.equal(result.reason, "install:support-identity-mismatch");
  assert.deepEqual(snapshotActivationState(fixture.root), before, "the installation is byte-identical");

  // The refused installation still starts, and it starts *its own* generation.
  const launched = invokeLauncher(fixture.root, fixture.sentinel);
  assert.equal(launched.status, 0);
  assert.equal(readFileSync(fixture.sentinel, "utf8"), "started\n");
});

test("a linked installed support file is refused and no child starts", (t) => {
  const fixture = launcherFixture(t);
  const support = join(fixture.root, "runtime-support", "eligibility-v1.mjs");
  const outside = mkdtempSync(join(tmpdir(), "uno-support-outside-"));
  t.after(() => rmSync(outside, { recursive: true, force: true }));
  // Byte-identical bytes outside the installation: the refusal is about the link, not about the content.
  writeFileSync(join(outside, "eligibility-v1.mjs"), readFileSync(support));
  const original = readFileSync(support);
  rmSync(support);

  if (!tryLink(t, join(outside, "eligibility-v1.mjs"), support, "file")) {
    // Genuine capability skip, named: this platform refuses the link for an unprivileged process. The same rule is proved by the directory-junction
    // and nonregular-file controls beside it, so nothing here is an unwritten control.
    writeFileSync(support, original);
    t.skip("this platform refused to create the support link (capability), not an unwritten control");
    return;
  }

  const launched = invokeLauncher(fixture.root, fixture.sentinel);
  const refusal = refusalOf(launched);
  assert.equal(refusal.reason, "startup:support-invalid");
  assert.equal(existsSync(fixture.sentinel), false, "no child was started");
});

test("rollback refuses a predecessor that is the generation already serving", (t) => {
  // Self-contained: A is installed, B is activated over it, so the record legitimately promises A. The promise is then rewritten to name B — the
  // generation that is already serving — which must be refused rather than "restored".
  const fixture = launcherFixture(t);
  const candidateB = preparedCandidate(fixture.root, DIGEST_B, META_B, ID_B);
  const activated = activatePreparedGeneration({
    root: fixture.root,
    releasePath: candidateB.path,
    expectedSupportDigest: ELIGIBILITY_DIGEST,
    expectedIdentity: {
      generationId: ID_B,
      name: FACTS.name,
      version: FACTS.version,
      commit: FACTS.commit,
      digest: DIGEST_B,
      metadataDigest: META_B,
    },
    preserved: [],
    mode: "upgrade",
    previous: fixture.generationPath,
    previousIdentity: fixture.completion,
  });
  assert.equal(activated.ok, true, JSON.stringify(activated).slice(0, 200));

  const recordPath = join(fixture.root, "installation.json");
  const record = JSON.parse(readFileSync(recordPath, "utf8"));
  writeFileSync(recordPath, `${JSON.stringify({ ...record, previous: record.active, previousIdentity: null }, null, 2)}\n`, "utf8");
  const before = snapshotActivationState(fixture.root);

  const result = rollbackRelease({ target: fixture.root });

  assert.equal(result.ok, false);
  assert.equal(result.reason, "rollback:predecessor-is-active");
  assert.deepEqual(snapshotActivationState(fixture.root), before, "nothing was repointed");
});

// ===========================================================================
// `R4` — the consumer matrix.
//
// The damaged-completion table above drives `inspectCompletedGeneration` only: it proves the diagnosis, not what any consumer does with it. Here each case
// is built as an **otherwise valid, serving** installation with the real writers (`writeCompletion`, `writeRecord`, `writeLauncher`,
// `activatePreparedGeneration`), exactly one property is damaged, and every consumer that acts on the answer is driven against it: the shared active
// resolver, `status`, the installed launcher, upgrade preparation (`installRelease`) and rollback (`rollbackRelease`). A consumer that cannot observe a row
// is recorded as N/A with the reason, never as a pass.
// ===========================================================================

/** Rewrite one completion record in place, so the damage is the only change. */
function mutateCompletion(generationPath, change) {
  const file = join(generationPath, ".uno-complete");
  const record = JSON.parse(readFileSync(file, "utf8"));
  change(record);
  writeFileSync(file, `${JSON.stringify(record, null, 2)}\n`, "utf8");
}

/** Point the installation record at a generation's new path, so the record and the directory agree about where it is. */
function repointRecord(root, from, to) {
  const file = join(root, "installation.json");
  const record = JSON.parse(readFileSync(file, "utf8"));
  if (record.active === from) record.active = to;
  if (record.previous === from) record.previous = to;
  writeFileSync(file, `${JSON.stringify(record, null, 2)}\n`, "utf8");
}


test("R4 every damaged completion is refused by every consumer that acts on it", (t) => {
  const outputRoot = mkdtempSync(join(tmpdir(), "uno-r4-payload-"));
  t.after(() => rmSync(outputRoot, { recursive: true, force: true }));

  let packaged;
  try {
    packaged = packageRelease({ outputRoot, requireClean: true });
  } catch (error) {
    t.skip(`a candidate payload requires a committed tree (${String(error.message).slice(0, 90)})`);
    return;
  }

  const shim = installPnpmShim(t);
  const rows = [
    {
      name: "a completion whose directory name belongs to another generation",
      damage: (fixture) => {
        const renamed = join(fixture.root, "releases", `uno-renamed-${ID_B}`);
        renameSync(fixture.currentB, renamed);
        repointRecord(fixture.root, fixture.currentB, renamed);
      },
      resolver: { reason: "completion:identity-mismatch", detail: "generationId" },
      status: "status:active-incomplete",
      install: "installation:active-ineligible",
      rollback: "completion:identity-mismatch",
    },
    {
      name: "a completion with a duplicated ownership entry",
      damage: (fixture) =>
        mutateCompletion(fixture.currentB, (record) => {
          record.zones = [...record.zones.slice(0, -1), { ...record.zones[0] }];
        }),
      resolver: { reason: "completion:zone-duplicate" },
      status: "status:active-incomplete",
      install: "installation:active-ineligible",
      rollback: "completion:zone-duplicate",
    },
    {
      name: "a completion that omits an ownership entry",
      damage: (fixture) =>
        mutateCompletion(fixture.currentB, (record) => {
          record.zones = record.zones.slice(0, -1);
        }),
      resolver: { reason: "completion:zone-missing", detail: "zones" },
      status: "status:active-incomplete",
      install: "installation:active-ineligible",
      rollback: "completion:zone-missing",
    },
    {
      name: "a completion with an impossible timestamp",
      damage: (fixture) =>
        mutateCompletion(fixture.currentB, (record) => {
          record.completedAt = "not a time";
        }),
      resolver: { reason: "completion:timestamp-invalid", detail: "completedAt" },
      status: "status:active-incomplete",
      install: "installation:active-ineligible",
      rollback: "completion:timestamp-invalid",
    },
  ];
  rows.push(
    {
      name: "a generation whose build identifier is blank",
      damage: (fixture) => writeFileSync(join(fixture.currentB, ".next/BUILD_ID"), "   \n"),
      resolver: { reason: "completion:runtime-invalid", detail: ".next/BUILD_ID" },
      status: "status:active-incomplete",
      install: "installation:active-ineligible",
      rollback: "completion:runtime-invalid",
    },
    {
      name: "a generation whose Next package is not Next",
      damage: (fixture) => writeFileSync(join(fixture.currentB, "node_modules/next/package.json"), JSON.stringify({ name: "not-next" })),
      resolver: { reason: "completion:runtime-invalid", detail: "node_modules/next/package.json" },
      status: "status:active-incomplete",
      install: "installation:active-ineligible",
      rollback: "completion:runtime-invalid",
    },
    {
      name: "a generation whose runtime file is a link outside the generation",
      damage: (fixture) => {
        const outside = mkdtempSync(join(tmpdir(), "uno-r4-outside-"));
        t.after(() => rmSync(outside, { recursive: true, force: true }));
        const target = join(outside, "package.json");
        writeFileSync(target, JSON.stringify({ name: "next" }));
        const runtime = join(fixture.currentB, "node_modules/next/package.json");
        rmSync(runtime);
        return tryLink(t, target, runtime, "file") ? null : "this platform refused to create the escaping runtime link (capability)";
      },
      resolver: { reason: "completion:runtime-unconfined", detail: "node_modules/next/package.json" },
      status: "status:active-incomplete",
      install: "installation:active-ineligible",
      rollback: "completion:runtime-unconfined",
    },
    {
      name: "an installation record that is gone",
      damage: (fixture) => rmSync(fixture.installationRecordPath),
      resolver: { reason: "installation:record-absent" },
      status: "status:record-missing",
      install: "installation:record-absent-but-completed",
      rollback: "rollback:record-absent-but-installed",
    },
    {
      name: "an installation record that is malformed",
      damage: (fixture) => writeFileSync(fixture.installationRecordPath, "{ not json"),
      resolver: { reason: "installation:record-malformed" },
      status: "status:record-missing",
      install: "installation:record-malformed",
      rollback: "installation:record-malformed",
    },
  );
  // Two inspector-level controls are deliberately **not** matrix rows: an expected commit and an expected payload digest are inputs a consumer is
  // *given*, and none of these five consumers is handed one here, so such a cell would be N/A by construction. They stay where they genuinely apply —
  // the inspector's own expected-identity table and the activation refusal — rather than being manufactured into rows that could only say "not applicable".
  const matrix = [];
  for (const row of rows) {
    const fixture = predecessorFixture(t);
    const notApplicable = row.damage(fixture) ?? null;
    const cells = { resolver: "N/A", status: "N/A", launcher: "N/A", upgrade: "N/A", rollback: "N/A" };

    if (notApplicable !== null) {
      // A capability skip is named in the matrix; the row is not counted as exercised.
      cells.resolver = "capability";
      matrix.push([row.name, cells, notApplicable]);
      continue;
    }

    // 1. The active resolver — the diagnosis every other consumer derives from.
    const resolved = inspectActiveInstallation(fixture.root);
    assert.equal(resolved.ok, false, `${row.name}: the resolver accepted the damage`);
    assert.equal(resolved.reason, row.resolver.reason, `${row.name}: resolver reason`);
    if (row.resolver.detail !== undefined) assert.equal(resolved.detail, row.resolver.detail, `${row.name}: resolver detail`);
    cells.resolver = `${resolved.reason}${resolved.detail === undefined ? "" : `/${resolved.detail}`}`;

    // 2. `status` — the operator vocabulary, not a second diagnosis.
    const status = statusDirectory(fixture.root);
    assert.equal(status.ok, false, `${row.name}: status reported a damaged installation as healthy`);
    assert.equal(status.reason, row.status, `${row.name}: status vocabulary`);
    cells.status = status.reason;

    // 3. The installed launcher — a real child process, a parsed refusal and no startup.
    const launched = invokeLauncher(fixture.root, fixture.sentinel);
    assert.equal(launched.status, 1, `${row.name}: the launcher exited successfully`);
    const refusal = refusalOf(launched);
    assert.equal(refusal.reason, row.resolver.reason, `${row.name}: launcher refusal`);
    if (row.resolver.detail !== undefined) assert.equal(refusal.detail, row.resolver.detail, `${row.name}: launcher detail`);
    assert.equal(existsSync(fixture.sentinel), false, `${row.name}: a child was started`);
    cells.launcher = refusal.reason;

    // 4. Upgrade preparation — refused before any dependency work, with the installation byte-identical.
    const before = inventoryOf(fixture.root);
    const upgrade = installRelease({ releaseDir: packaged.releaseDir, target: fixture.root });
    assert.equal(upgrade.ok, false, `${row.name}: upgrade accepted a damaged installation`);
    if (typeof row.install === "string") assert.equal(upgrade.reason, row.install, `${row.name}: upgrade refusal`);
    else assert.match(String(upgrade.reason), row.install, `${row.name}: upgrade refusal family`);
    assert.deepEqual(shim.invocations(), [], `${row.name}: preparation ran the package manager`);
    assert.deepEqual(inventoryOf(fixture.root), before, `${row.name}: upgrade changed the installation`);
    cells.upgrade = String(upgrade.reason);

    // 5. Rollback — refused rather than "restoring" over damage, and nothing repointed. The outward reason is **pinned per row** rather than accepted
    //    as any `rollback:` prefix: a malformed record reported as `rollback:record-absent-but-installed` is a different statement about the
    //    installation, and must not pass as this one.
    const beforeRollback = inventoryOf(fixture.root);
    const rollback = rollbackRelease({ target: fixture.root });
    assert.equal(rollback.ok, false, `${row.name}: rollback accepted a damaged installation`);
    assert.equal(rollback.reason, row.rollback, `${row.name}: rollback refusal reason`);
    assert.deepEqual(inventoryOf(fixture.root), beforeRollback, `${row.name}: rollback changed the installation`);
    cells.rollback = String(rollback.reason);

    matrix.push([row.name, cells, null]);
  }
  // The matrix, not a count: every row's five cells are named, so an N/A or a capability skip cannot hide in a total.
  for (const [name, cells, note] of matrix) {
    t.diagnostic(
      `R4 ${name} :: resolver=${cells.resolver} status=${cells.status} launcher=${cells.launcher} upgrade=${cells.upgrade} rollback=${cells.rollback}${note === null ? "" : ` (${note})`}`,
    );
  }
  const exercised = matrix.filter(([, , note]) => note === null);
  assert.ok(exercised.length >= rows.length - 1, `at least ${rows.length - 1} of ${rows.length} rows were exercised on this host`);
  assert.ok(
    exercised.every(([, cells]) => Object.values(cells).every((cell) => cell !== "N/A")),
    "every exercised row reached all five consumers",
  );
});


