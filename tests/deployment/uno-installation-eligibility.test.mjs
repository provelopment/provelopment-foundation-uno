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
