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
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { statusDirectory, writeCompletion, writeRecord } from "../../scripts/install-release.mjs";

import { ADOPTER_PATHS, inspectActiveInstallation } from "../../scripts/uno-installation-eligibility.mjs";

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

  writeRecord(root, pathB, completionB, [], "upgrade", pathA);
  const upgraded = published(completionB);
  assert.equal(upgraded.generationId, ID_B);
  assert.equal(upgraded.active, pathB);

  // A rollback republishes the restored generation's identity, never the one it replaces.
  writeRecord(root, pathA, completionA, [], "rollback", pathB);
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
// proves the fixture was eligible, so a refusal cannot be an artefact of a broken setup.
// ---------------------------------------------------------------------------
function writeFixtureFile(root, relativePath, bytes) {
  const path = join(root, relativePath);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, bytes);
  return path;
}

function createEligibleFixture(t) {
  const root = temporaryInstallation(t);
  const generationPath = generationDirectory(root, DIGEST_A, ID_A);
  writeFixtureFile(generationPath, ".next/BUILD_ID", "fixture-build\n");
  writeFixtureFile(generationPath, "node_modules/next/package.json", JSON.stringify({ name: "next", type: "commonjs" }));
  writeFixtureFile(generationPath, "node_modules/next/dist/bin/next", "process.exitCode = 0;\n");
  const completion = writeCompletion(generationPath, FACTS, DIGEST_A, META_A, "fresh", [], ID_A);
  writeRecord(root, generationPath, completion, [], "fresh", null);
  return { root, generationPath, completion, installationRecordPath: join(root, "installation.json") };
}

test("the active resolver accepts a genuinely eligible installation", (t) => {
  const fixture = createEligibleFixture(t);
  const result = inspectActiveInstallation(fixture.root);

  assert.equal(result.ok, true);
  assert.equal(result.completion.generationId, ID_A);
  assert.equal(result.installationRecord.generationId, ID_A);
});

test("the active resolver names an absent installation record", (t) => {
  const fixture = createEligibleFixture(t);
  rmSync(fixture.installationRecordPath);

  const result = inspectActiveInstallation(fixture.root);

  assert.equal(result.ok, false);
  // Absence is reported as absence: it is not the same fact as a damaged installation, and only one of them permits fresh preparation.
  assert.equal(result.reason, "installation:record-absent");
});

test("the active resolver names a malformed installation record", (t) => {
  const fixture = createEligibleFixture(t);
  writeFileSync(fixture.installationRecordPath, "{ not json");

  const result = inspectActiveInstallation(fixture.root);

  assert.equal(result.ok, false);
  assert.equal(result.reason, "installation:record-malformed");
});

test("active-record metadata disagreement is an identity refusal naming the field", (t) => {
  const fixture = createEligibleFixture(t);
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
  const fixture = createEligibleFixture(t);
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

