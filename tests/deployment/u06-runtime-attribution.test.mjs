/**
 * Foundation Uno — the reviewed runtime attribution (`R2`).
 *
 * WHAT THIS PROVES. The notice a release publishes may state only facts that were reviewed against the candidate, and a packaging run that cannot prove
 * them must refuse **without touching what was already there**. Two layers are exercised:
 *
 *  1. the decision itself, with every input supplied directly — the four agree; a missing or stale reviewed row; a locked version or lockfile digest that
 *     disagrees; an installed copy that is absent, misnamed, or carries a missing, blank or changed licence string;
 *  2. the real packager, with the installed copy substituted for the duration of one call and the previous output inventory compared byte for byte.
 *
 * WHAT IT DOES NOT DO. It opens no socket and holds no credential. The substitution is a disposable fixture: the link is moved aside, a plain directory
 * carrying the mutated `package.json` stands in, and the original bytes and link target are restored and verified in `finally`.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

import { packageRelease, verifyRuntimeAttribution } from "../../scripts/package-release.mjs";
import { REVIEWED_RUNTIME_ATTRIBUTION } from "../../scripts/uno-runtime-attribution.mjs";

const ROOT = resolve(import.meta.dirname, "..", "..");
const NAME = "provelopment-foundation-uno";
const VERSION = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version;

/** The four locked facts the committed candidate declares, as the packager derives them. */
const DECLARED = Object.keys(REVIEWED_RUNTIME_ATTRIBUTION).sort();
const versions = new Map(DECLARED.map((name) => [name, REVIEWED_RUNTIME_ATTRIBUTION[name].version]));
const integrities = new Map(DECLARED.map((name) => [`${name}@${REVIEWED_RUNTIME_ATTRIBUTION[name].version}`, REVIEWED_RUNTIME_ATTRIBUTION[name].integrity]));
const installedOf = (overrides = {}) => (name) => {
  const row = REVIEWED_RUNTIME_ATTRIBUTION[name];
  return { name, version: row.version, license: row.license, ...(overrides[name] ?? {}) };
};

/** One decision with the committed facts and only `overrides` changed. */
const decide = (overrides = {}) =>
  verifyRuntimeAttribution({
    declared: DECLARED,
    versions,
    integrities,
    reviewed: REVIEWED_RUNTIME_ATTRIBUTION,
    installedOf: installedOf(overrides.installed),
    ...overrides.top,
  });

test("R2 the reviewed facts of all four runtime packages are accepted, in manifest order", () => {
  const verified = decide();
  assert.equal(verified.ok, true);
  assert.deepEqual(
    verified.rows.map((row) => [row.name, row.version, row.license]),
    ["@vercel/analytics", "next", "react", "react-dom"].map((name) => [
      name,
      REVIEWED_RUNTIME_ATTRIBUTION[name].version,
      REVIEWED_RUNTIME_ATTRIBUTION[name].license,
    ]),
  );
});

test("R2 a dependency nobody reviewed is refused by name", () => {
  const verified = decide({ top: { declared: [...DECLARED, "left-pad"].sort() } });
  assert.equal(verified.ok, false);
  assert.match(verified.refusals.join("\n"), /left-pad \(no reviewed attribution\)/u);
});

test("R2 a reviewed row whose dependency left the manifest is refused as stale", () => {
  const verified = decide({ top: { declared: DECLARED.filter((name) => name !== "react-dom") } });
  assert.equal(verified.ok, false);
  assert.match(verified.refusals.join("\n"), /react-dom \(reviewed attribution is no longer a declared dependency\)/u);
});

test("R2 a locked version that disagrees with the reviewed version is refused", () => {
  const verified = decide({ top: { versions: new Map(versions).set("next", "16.4.7") } });
  assert.equal(verified.ok, false);
  assert.match(verified.refusals.join("\n"), /next \(reviewed 16\.4\.6, locked 16\.4\.7\)/u);
});

test("R2 a lockfile digest that disagrees with the reviewed attribution is refused", () => {
  const verified = decide({ top: { integrities: new Map(integrities).set("next@16.4.6", "sha512-AAAA") } });
  assert.equal(verified.ok, false);
  assert.match(verified.refusals.join("\n"), /next@16\.4\.6 \(lockfile integrity disagrees with the reviewed attribution\)/u);
});

test("R2 an installed copy that is absent, misnamed or at another version is refused", () => {
  for (const [label, installed] of [
    ["absent", null],
    ["misnamed", { name: "not-next", version: "16.4.6", license: "MIT" }],
    ["another version", { name: "next", version: "16.4.5", license: "MIT" }],
  ]) {
    const verified = decide({
      top: {
        installedOf: (name) =>
          name === "next" ? installed : { name, version: REVIEWED_RUNTIME_ATTRIBUTION[name].version, license: REVIEWED_RUNTIME_ATTRIBUTION[name].license },
      },
    });
    assert.equal(verified.ok, false, label);
    assert.match(verified.refusals.join("\n"), /next \(installed .* is not the locked release\)/u, label);
  }
});

test("R2 a missing, blank or changed licence string is refused, never published", () => {
  for (const [label, license] of [
    ["missing", undefined],
    ["blank", "   "],
    ["changed at the same version", "Apache-2.0"],
  ]) {
    const verified = decide({ installed: { next: { license } } });
    assert.equal(verified.ok, false, label);
    assert.match(verified.refusals.join("\n"), /next@16\.4\.6 \(installed licence .* is not the reviewed "MIT"\)/u, label);
  }
});


/** Every path and digest under one directory, so a refusal can be compared against the state it found. */
function inventory(root) {
  const entries = [];
  const walk = (absolute, prefix) => {
    for (const name of readdirSync(absolute, { withFileTypes: true }).sort((left, right) => (left.name < right.name ? -1 : 1))) {
      const path = join(absolute, name.name);
      const label = prefix === "" ? name.name : `${prefix}/${name.name}`;
      if (name.isDirectory()) {
        entries.push([label, "dir"]);
        walk(path, label);
      } else {
        entries.push([label, createHash("sha256").update(readFileSync(path)).digest("hex")]);
      }
    }
  };
  walk(root, "");
  return entries;
}

/**
 * Stand a plain directory carrying one mutated `package.json` where the installed package lives, and restore the link afterwards.
 *
 * WHY A SUBSTITUTION AND NOT AN EDIT. `node_modules/<name>` is a pnpm link into the shared store; writing through it would change the store for every
 * project on the host. Moving the link aside keeps the mutation inside this repository and inside this gate, and the restore is asserted rather than
 * assumed.
 */
function substituteInstalled(name, mutate) {
  const path = join(ROOT, "node_modules", name);
  const packagePath = join(path, "package.json");
  const originalBytes = readFileSync(packagePath);
  const linkTarget = lstatSync(path).isSymbolicLink() ? readlinkSync(path) : null;
  const parked = `${path}.u06-substituted`;
  rmSync(parked, { recursive: true, force: true });
  renameSync(path, parked);
  try {
    mkdirSync(path, { recursive: true });
    const document = JSON.parse(originalBytes.toString("utf8"));
    mutate(document);
    writeFileSync(packagePath, `${JSON.stringify(document, null, 2)}\n`, "utf8");
  } catch (error) {
    rmSync(path, { recursive: true, force: true });
    renameSync(parked, path);
    throw error;
  }
  return () => {
    rmSync(path, { recursive: true, force: true });
    renameSync(parked, path);
    assert.deepEqual(readFileSync(packagePath), originalBytes, `${name} package.json restored byte for byte`);
    if (linkTarget !== null) assert.equal(readlinkSync(path), linkTarget, `${name} link target restored`);
  };
}

/** A previous release, archive and published identity, so a refusal has something to preserve. */
function seedOutput(outputRoot) {
  const releaseDir = join(outputRoot, `${NAME}-${VERSION}`);
  mkdirSync(releaseDir, { recursive: true });
  writeFileSync(join(releaseDir, "PREVIOUS.txt"), "the previous release\n", "utf8");
  for (const name of [`${NAME}-${VERSION}.tar.gz`, "SHA256SUMS", "EXPECTED.sha256"]) {
    writeFileSync(join(outputRoot, name), `previous ${name}\n`, "utf8");
  }
  return inventory(outputRoot);
}

test("R2 the real packager publishes a reviewed row for every runtime package", () => {
  const outputRoot = mkdtempSync(join(tmpdir(), "uno-r2-positive-"));
  try {
    const packaged = packageRelease({ outputRoot, identity: "fixture" });
    const notice = readFileSync(join(packaged.releaseDir, "NOTICE.md"), "utf8");
    for (const name of DECLARED) {
      const row = REVIEWED_RUNTIME_ATTRIBUTION[name];
      assert.ok(notice.includes(`| \`${name}\` | \`${row.version}\` | ${row.license} |`), `${name} row`);
    }
    assert.ok(!/UNSPECIFIED|UNVERIFIED/u.test(notice), "the notice carries no placeholder attribution");
    const manifest = readFileSync(join(packaged.releaseDir, "MANIFEST.sha256"), "utf8");
    assert.ok(manifest.includes("  NOTICE.md"), "the notice is covered by the payload manifest");
    assert.equal(packaged.facts.files, manifest.trim().split("\n").length);
  } finally {
    rmSync(outputRoot, { recursive: true, force: true });
  }
});

test("R2 a same-version missing, blank or altered licence refuses before anything is removed", () => {
  for (const [label, mutate] of [
    ["missing", (document) => delete document.license],
    ["blank", (document) => (document.license = "   ")],
    ["altered", (document) => (document.license = "Apache-2.0")],
  ]) {
    const outputRoot = mkdtempSync(join(tmpdir(), "uno-r2-refusal-"));
    const restore = substituteInstalled("react-dom", mutate);
    try {
      const before = seedOutput(outputRoot);
      assert.throws(
        () => packageRelease({ outputRoot, identity: "fixture" }),
        /package-release: unverified runtime attribution: react-dom@19\.2\.9 \(installed licence .* is not the reviewed "MIT"\)/u,
        label,
      );
      assert.deepEqual(inventory(outputRoot), before, `${label}: the previous output is byte-identical`);
    } finally {
      restore();
      rmSync(outputRoot, { recursive: true, force: true });
    }
  }
});

test("R2 a substituted same-version package is refused when its own name is not the locked release", () => {
  const outputRoot = mkdtempSync(join(tmpdir(), "uno-r2-name-"));
  const restore = substituteInstalled("@vercel/analytics", (document) => (document.name = "not-analytics"));
  try {
    const before = seedOutput(outputRoot);
    assert.throws(
      () => packageRelease({ outputRoot, identity: "fixture" }),
      /@vercel\/analytics \(installed not-analytics@2\.0\.1 is not the locked release\)/u,
    );
    assert.deepEqual(inventory(outputRoot), before);
  } finally {
    restore();
    rmSync(outputRoot, { recursive: true, force: true });
  }
});

test("R2 the focused gate restores what it substituted", () => {
  for (const name of ["react-dom", "@vercel/analytics"]) {
    assert.equal(existsSync(join(ROOT, "node_modules", `${name}.u06-substituted`)), false, `${name}: no parked copy`);
    assert.ok(existsSync(join(ROOT, "node_modules", name, "package.json")), `${name}: installed again`);
  }
});
