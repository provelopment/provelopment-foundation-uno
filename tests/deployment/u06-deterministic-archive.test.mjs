/**
 * Foundation Uno — the deterministic distribution archive (`D1`).
 *
 * WHAT THIS IS. A focused regression for the defect the r2 confirmation found: the archive was produced by whichever `tar` the host resolved,
 * the failure was discarded, `SHA256SUMS` therefore carried two lines on Windows and three on Linux, and even a successful host `tar` embedded
 * the gzip OS byte and its own zlib build, so the two hosts could never agree on the bytes. Every check below binds one part of that defect to
 * an observed byte, a decoded header or a real packaging.
 *
 * WHY IT IS HERMETIC AND WHERE ITS SCRATCH LIVES. The fixtures carry no repository, no network and no provider: the writer is exercised on
 * directories this test creates, and the checks that must use the real payload run the packager's own `packageRelease` in a child process whose
 * output roots are explicit directories under this file's scratch. That scratch is always
 * `<project>/.temp/u06-deterministic-archive-*` — inside the project, ignored by `.gitignore`, removed on every exit path including a failed
 * assertion — and the extraction root of `T7` stays short, because the longest member name adds its own length to the extraction path.
 *
 * `node:zlib` appears here only as a **reader**: nothing but `scripts/package-release.mjs` may contribute a byte to the archive, and `T3`/`T8`
 * assert exactly that.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { basename, delimiter, dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, test } from "node:test";

import { archiveBytes, writeArchive } from "../../scripts/package-release.mjs";

/** The project root, derived from this file rather than from the working directory. */
const PROJECT = fileURLToPath(new URL("../../", import.meta.url)).replace(/[\\/]$/u, "");
/** The only scratch this test may use: project-local `.temp`, as the authorising decision requires. */
const SCRATCH_PARENT = join(PROJECT, ".temp");
mkdirSync(SCRATCH_PARENT, { recursive: true });
const SCRATCH = mkdtempSync(join(SCRATCH_PARENT, "u06-deterministic-archive-"));
const PACKAGER = pathToFileURL(join(PROJECT, "scripts", "package-release.mjs")).href;
const WINDOWS = process.platform === "win32";
/**
 * The environment this file started with, captured before any test runs.
 *
 * The checks that call an external `tar` must not see another check's `PATH` stand-in (`T8`), and `T7` and `T8` are independent tests, so each one
 * names the environment it means instead of inheriting whatever a sibling happens to have left in place.
 */
const BASE_ENV = Object.freeze({ ...process.env });
/** The base `PATH`, read case-insensitively: this platform spells the variable `Path`. */
const BASE_PATH = (() => {
  for (const [key, value] of Object.entries(process.env)) if (/^path$/iu.test(key)) return value ?? "";
  return "";
})();

/** An environment carrying exactly one `PATH`, so a child cannot resolve a command through a duplicate variable. */
function environmentWith(path) {
  const env = {};
  for (const [key, value] of Object.entries(BASE_ENV)) if (!/^path$/iu.test(key)) env[key] = value;
  env.PATH = path;
  return env;
}

// The whole directory goes on every exit path, including a failed assertion.
after(() => rmSync(SCRATCH, { recursive: true, force: true }));

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

/** A fresh, empty directory inside this test's scratch. */
function scratchDir(name) {
  const path = join(SCRATCH, name);
  rmSync(path, { recursive: true, force: true });
  mkdirSync(path, { recursive: true });
  return path;
}

/** Write a fixture tree: `{ "<relative path>": string | Buffer }`. */
function writeTree(root, files) {
  for (const [path, contents] of Object.entries(files)) {
    const absolute = join(root, ...path.split("/"));
    mkdirSync(dirname(absolute), { recursive: true });
    writeFileSync(absolute, contents);
  }
}

/** Every file under one tree, as `/`-separated paths sorted by their UTF-8 bytes. */
function treePaths(root, base = "") {
  const found = [];
  for (const entry of readdirSync(base === "" ? root : join(root, ...base.split("/")), { withFileTypes: true })) {
    const path = base === "" ? entry.name : `${base}/${entry.name}`;
    if (entry.isDirectory()) found.push(...treePaths(root, path));
    else if (entry.isFile()) found.push(path);
    else throw new Error(`the fixture contains something other than a file or a directory: ${path}`);
  }
  return found.sort((left, right) => Buffer.compare(Buffer.from(left, "utf8"), Buffer.from(right, "utf8")));
}

/** `path -> SHA-256` for every file under one tree, which is how two extractions are compared. */
function treeDigests(root) {
  return new Map(treePaths(root).map((path) => [path, sha256(readFileSync(join(root, ...path.split("/"))))]));
}

/** One fixed-width `ustar` field, read as text. */
function field(block, offset, length) {
  return block.subarray(offset, offset + length).toString("latin1");
}

/** One octal `ustar` field, with its terminating NUL and padding removed. */
function octal(block, offset, length) {
  const digits = field(block, offset, length).split("\0")[0].trim();
  return digits === "" ? 0 : Number.parseInt(digits, 8);
}

/**
 * Decode a produced `.tar.gz` into its members, independently of the writer's own constants.
 *
 * The gzip header, every header field, the stored checksum and the end marker are read back and reported, so a test asserts on what a reader
 * would actually see rather than on what the writer intended.
 */
function parseArchive(bytes) {
  assert.equal(bytes[0], 0x1f, "the archive must start with the gzip magic");
  assert.equal(bytes[1], 0x8b, "the archive must start with the gzip magic");
  assert.deepEqual(
    [...bytes.subarray(0, 10)],
    [0x1f, 0x8b, 0x08, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xff],
    "the ten-byte gzip header must be the pinned one: no flags, epoch 0, unknown OS",
  );
  const tar = gunzipSync(bytes);
  assert.equal(tar.length % 512, 0, "the tar stream must be a whole number of 512-byte blocks");
  const entries = [];
  let offset = 0;
  while (offset < tar.length) {
    const block = tar.subarray(offset, offset + 512);
    if (block.every((byte) => byte === 0)) {
      assert.ok(tar.subarray(offset).every((byte) => byte === 0), "every byte after the end marker must be zero");
      return { tar, entries, trailers: tar.length - offset };
    }
    const name = field(block, 0, 100).split("\0")[0];
    const prefix = field(block, 345, 155).split("\0")[0];
    const size = octal(block, 124, 12);
    const checksumField = Buffer.from(block);
    checksumField.write("        ", 148, 8, "latin1");
    let recomputed = 0;
    for (const byte of checksumField) recomputed += byte;
    entries.push({
      name,
      prefix,
      path: prefix === "" ? name : `${prefix}/${name}`,
      mode: octal(block, 100, 8),
      uid: octal(block, 108, 8),
      gid: octal(block, 116, 8),
      size,
      mtime: octal(block, 136, 12),
      typeflag: String.fromCharCode(block[156]),
      linkname: field(block, 157, 100).split("\0")[0],
      magic: field(block, 257, 6),
      version: field(block, 263, 2),
      uname: field(block, 265, 32).split("\0")[0],
      gname: field(block, 297, 32).split("\0")[0],
      devmajor: octal(block, 329, 8),
      devminor: octal(block, 337, 8),
      checksum: octal(block, 148, 8),
      checksumRecomputed: recomputed,
      bytes: tar.subarray(offset + 512, offset + 512 + size),
    });
    offset += 512 + size + ((512 - (size % 512)) % 512);
  }
  throw new Error("the archive has no end-of-archive marker");
}

/** The three fixed lines `SHA256SUMS` carries, in their required order. */
function sumsLines(digest, metadataDigest, archiveDigest, archiveName) {
  return [`${digest}  RELEASE-DIGEST`, `${metadataDigest}  RELEASE-METADATA`, `${archiveDigest}  ${archiveName}`];
}

/**
 * The check this suite applies to `SHA256SUMS`, kept separate so a **negative control** can drive it with a damaged input (`C25`, `N2`):
 * the exact r2 symptom was a two-line file, and a check that only ever sees good input proves nothing about it.
 */
function sumsCoverArchive(lines, expected) {
  if (lines.length !== 3) return false;
  const wanted = sumsLines(expected.digest, expected.metadataDigest, expected.archiveDigest, expected.archiveName);
  return lines.every((line, index) => line === wanted[index]);
}

/** The fixture payload every hermetic check uses: a short tree with a nested directory and a non-text file. */
const FIXTURE = {
  LICENSE: "Apache-2.0\n",
  "package.json": "{\n  \"name\": \"fixture\",\n  \"version\": \"0.0.0\"\n}\n",
  "src/index.mjs": "export const value = 1;\n",
  "public/asset.bin": Buffer.from([0x00, 0x01, 0x02, 0xfe, 0xff]),
  "deployment/uno.config.json": "{\n  \"base\": {}\n}\n",
};

// `T1`: the archive is a function of content. Two trees with identical bytes but different timestamps — and a different mode where the host
// can express one — must produce one archive and one digest, because no header field is read from the filesystem.
test("T1 metadata independence: identical content, different timestamps, one archive", () => {
  const first = scratchDir("t1-first");
  const second = scratchDir("t1-second");
  writeTree(first, FIXTURE);
  writeTree(second, FIXTURE);
  utimesSync(join(second, "package.json"), new Date("2001-02-03T04:05:06Z"), new Date("2001-02-03T04:05:06Z"));
  utimesSync(join(second, "src", "index.mjs"), new Date("1999-12-31T23:59:59Z"), new Date("1999-12-31T23:59:59Z"));
  let modes = "not set";
  try {
    chmodSync(join(second, "public", "asset.bin"), 0o755);
    modes = "0755";
  } catch {
    modes = `${process.platform} cannot express a mode`;
  }
  const left = archiveBytes({ directory: first, prefix: "fixture" });
  const right = archiveBytes({ directory: second, prefix: "fixture" });
  assert.deepEqual(right, left, `the archive must not change with mtime or mode (${modes})`);
  assert.equal(sha256(right), sha256(left));
  assert.ok(left.length > 0);
});

// `T2`: nothing is invented and nothing is dropped. The member list is exactly the shipped tree under the release prefix, in sorted order,
// and every member's bytes are the file's bytes.
test("T2 round-trip content equality: the archive holds exactly the shipped members", () => {
  const root = scratchDir("t2");
  writeTree(root, FIXTURE);
  const parsed = parseArchive(archiveBytes({ directory: root, prefix: "fixture" }));
  const expected = treePaths(root);
  assert.deepEqual(
    parsed.entries.map((entry) => entry.path),
    expected.map((path) => `fixture/${path}`),
    "the member list must be the complete shipped inventory, sorted by the UTF-8 bytes of the path",
  );
  for (const [index, entry] of parsed.entries.entries()) {
    assert.equal(entry.size, entry.bytes.length, `${entry.path}: the header size must be the member length`);
    assert.deepEqual(
      entry.bytes,
      readFileSync(join(root, ...expected[index].split("/"))),
      `${entry.path}: the member bytes must equal the file bytes`,
    );
  }
  assert.equal(parsed.trailers, 1024, "the archive must end with 1024 zero bytes");
});

// `T3`: every header field is pinned to the value the distribution contract states, on this host and on any other, and the checksum a reader
// verifies recomputes to the value the header stores.
test("T3 portable, pinned headers", () => {
  const root = scratchDir("t3");
  writeTree(root, FIXTURE);
  const parsed = parseArchive(archiveBytes({ directory: root, prefix: "fixture" }));
  for (const entry of parsed.entries) {
    assert.equal(entry.mode, 0o644, `${entry.path}: mode must be 0644`);
    assert.equal(entry.uid, 0, `${entry.path}: uid must be 0`);
    assert.equal(entry.gid, 0, `${entry.path}: gid must be 0`);
    assert.equal(entry.uname, "", `${entry.path}: uname must be empty`);
    assert.equal(entry.gname, "", `${entry.path}: gname must be empty`);
    assert.equal(entry.mtime, 0, `${entry.path}: mtime must be epoch 0`);
    assert.equal(entry.typeflag, "0", `${entry.path}: typeflag must be an ordinary file`);
    assert.equal(entry.linkname, "", `${entry.path}: linkname must be empty`);
    assert.equal(entry.magic, "ustar\0", `${entry.path}: magic must be ustar`);
    assert.equal(entry.version, "00", `${entry.path}: version must be 00`);
    assert.equal(entry.devmajor, 0, `${entry.path}: devmajor must be 0`);
    assert.equal(entry.devminor, 0, `${entry.path}: devminor must be 0`);
    assert.equal(entry.checksum, entry.checksumRecomputed, `${entry.path}: the stored checksum must recompute`);
    assert.ok(!entry.path.includes("\\"), `${entry.path}: a member name may not carry a backslash`);
    assert.ok(!entry.path.startsWith("/"), `${entry.path}: a member name may not be absolute`);
    assert.ok(!entry.path.split("/").includes(".."), `${entry.path}: a member name may not escape the archive`);
    assert.ok(!entry.path.endsWith("/"), `${entry.path}: a member name may not end with a separator`);
  }
});

// `T4`: the `prefix` field is a real field, not decoration. A member longer than 100 bytes must round-trip complete — the truncation a naive
// split produces is exactly the corruption this check exists to catch (real members over 100 UTF-8 bytes need the field; `T6` measures those).
test("T4 long members round-trip complete through the ustar prefix field", () => {
  const root = scratchDir("t4");
  const deep = `${"a".repeat(40)}/${"b".repeat(40)}/${"c".repeat(20)}.txt`;
  writeTree(root, { [deep]: "the long member survives the split\n", "short.txt": "short\n" });
  const parsed = parseArchive(archiveBytes({ directory: root, prefix: "fixture" }));
  const long = parsed.entries.find((entry) => entry.path === `fixture/${deep}`);
  assert.ok(long !== undefined, "the long member must be present");
  assert.ok(long.prefix !== "", "the long member must use the prefix field");
  assert.ok(Buffer.byteLength(long.name, "utf8") <= 100 && Buffer.byteLength(long.prefix, "utf8") <= 155);
  assert.equal(long.prefix, `fixture/${"a".repeat(40)}/${"b".repeat(40)}`);
  assert.equal(long.bytes.toString("utf8"), "the long member survives the split\n");
});

// `T5`: fail-closed. A name ustar cannot represent throws, and the refusal leaves no archive behind and does not overwrite one that exists —
// the alternative, truncation, writes a header that silently names a different file.
test("T5 fail-closed: an unrepresentable member name throws and touches nothing", () => {
  const root = scratchDir("t5");
  // One separator only, and a remainder of 101 bytes: no split can satisfy `prefix <= 155` and `name <= 100`.
  const unrepresentable = `s/${"n".repeat(101)}.txt`;
  writeTree(root, { [unrepresentable]: "never packed\n" });

  const absent = join(SCRATCH, "t5-absent.tar.gz");
  rmSync(absent, { force: true });
  assert.throws(() => writeArchive({ directory: root, archivePath: absent, prefix: "fixture" }), /cannot be represented in ustar/u);
  assert.equal(existsSync(absent), false, "a refused archive must not leave a file behind");

  const existing = join(SCRATCH, "t5-existing.tar.gz");
  writeFileSync(existing, "an earlier archive the refusal must not overwrite");
  assert.throws(() => writeArchive({ directory: root, archivePath: existing, prefix: "fixture" }), /cannot be represented in ustar/u);
  assert.equal(readFileSync(existing, "utf8"), "an earlier archive the refusal must not overwrite");
});

/**
 * Two full packagings, in one child process, into two distinct output roots.
 *
 * `cwd` is the project root because the packager reads the committed payload through git; the roots are explicit and under this test's
 * scratch, so nothing lands in the repository's default `release/`. One child keeps `T6`, `T7`, `T9b` and `T10` on the same two observations
 * rather than four repeated 14 MB packagings, and the parent is not polluted by the packager's own module state.
 */
const CHILD = `
import { packageRelease } from ${JSON.stringify(PACKAGER)};
const roots = JSON.parse(process.env.U06_OUTPUT_ROOTS);
const results = roots.map((root) => {
  const result = packageRelease({ outputRoot: root, identity: "candidate" });
  return {
    outputRoot: root,
    releaseDir: result.releaseDir,
    archive: result.archive,
    digest: result.digest,
    metadataDigest: result.metadataDigest,
    files: result.files,
    facts: result.facts,
    hostDiagnostic: result.hostDiagnostic,
  };
});
console.log(JSON.stringify(results));
`;

/** Run the packager in a child process and return its raw streams. */
function runPackaging(roots, extraEnv = {}) {
  const child = spawnSync(process.execPath, ["--input-type=module", "-e", CHILD], {
    cwd: PROJECT,
    env: { ...environmentWith(extraEnv.PATH ?? BASE_PATH), ...extraEnv, U06_OUTPUT_ROOTS: JSON.stringify(roots) },
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
  return { status: child.status, stdout: String(child.stdout ?? ""), stderr: String(child.stderr ?? "") };
}

let observed = null;
/** The two packagings, read back into everything `T6`, `T7`, `T9` and `T10` need. */
function observation() {
  if (observed !== null) return observed;
  const roots = [scratchDir("packaging-a"), scratchDir("packaging-b")];
  const child = runPackaging(roots);
  assert.equal(child.status, 0, `packaging failed: ${child.stderr.slice(-4000)}`);
  const results = JSON.parse(child.stdout.trim().split("\n").pop());
  observed = results.map((result) => ({
    ...result,
    archiveBytes: readFileSync(result.archive),
    sums: readFileSync(join(result.outputRoot, "SHA256SUMS")),
    manifest: readFileSync(join(result.releaseDir, "MANIFEST.sha256")),
    release: readFileSync(join(result.releaseDir, "RELEASE.json")),
  }));
  return observed;
}

// `T6`: the real payload through the real packager. The archive exists, `SHA256SUMS` covers exactly three artefacts in the stated order, every
// digest is the digest of the thing it names, and every member is byte-equal to the release directory — including every member over 100 UTF-8
// bytes, a population derived from the release tree rather than pinned.
test("T6 the real payload: complete archive, three-line sums, byte-equal members", () => {
  const [first] = observation();
  assert.ok(first.archiveBytes.length > 0, "the archive must exist and be non-empty");
  const entries = first.manifest.toString("utf8").split("\n").filter((line) => line !== "");
  const payloadFiles = entries.length - 1; // the manifest lists the payload and NOTICE.md, not itself
  const expected = {
    digest: sha256(Buffer.from(entries.join("\n"), "utf8")),
    metadataDigest: sha256(first.release),
    archiveDigest: sha256(first.archiveBytes),
    archiveName: `foundation-uno-${first.facts.version}.tar.gz`,
  };
  assert.equal(first.digest, expected.digest, "RELEASE-DIGEST must be the digest of MANIFEST.sha256's entries");
  assert.equal(first.metadataDigest, expected.metadataDigest, "RELEASE-METADATA must be the digest of RELEASE.json");
  const lines = first.sums.toString("utf8").split("\n").filter((line) => line !== "");
  assert.equal(lines.length, 3, "SHA256SUMS must carry exactly three lines");
  assert.ok(
    sumsCoverArchive(lines, expected),
    `SHA256SUMS must be exactly\n${sumsLines(expected.digest, expected.metadataDigest, expected.archiveDigest, expected.archiveName).join("\n")}`,
  );
  const parsed = parseArchive(first.archiveBytes);
  const releaseTree = treeDigests(first.releaseDir);
  assert.equal(parsed.entries.length, releaseTree.size, "the archive must carry every file of the release directory");
  assert.equal(parsed.entries.length, payloadFiles + 3, "the archive is the payload, NOTICE.md, MANIFEST.sha256 and RELEASE.json");
  const prefix = `${basename(first.releaseDir)}/`;
  const expectedPrefixPaths = [...releaseTree.keys()].filter(
    (rel) => Buffer.byteLength(`${prefix}${rel}`, "utf8") > 100,
  );
  assert.ok(expectedPrefixPaths.length > 0, "the real payload must exercise the ustar prefix field");
  let needingPrefix = 0;
  for (const entry of parsed.entries) {
    assert.ok(entry.path.startsWith(prefix), `${entry.path}: every member must sit under the release directory name`);
    const relative = entry.path.slice(prefix.length);
    assert.equal(sha256(entry.bytes), releaseTree.get(relative), `${relative}: the member must equal the shipped file`);
    if (Buffer.byteLength(entry.path, "utf8") > 100) {
      assert.notEqual(entry.prefix, "", `${relative}: members over 100 UTF-8 bytes must use the ustar prefix field`);
      assert.ok(Buffer.byteLength(entry.prefix, "utf8") <= 155, `${relative}: ustar prefix must fit in 155 bytes`);
      assert.ok(Buffer.byteLength(entry.name, "utf8") <= 100, `${relative}: ustar name must fit in 100 bytes`);
    }
    if (entry.prefix !== "") needingPrefix += 1;
  }
  assert.equal(
    needingPrefix,
    expectedPrefixPaths.length,
    "every shipped member over 100 UTF-8 bytes must use the ustar prefix field without truncation",
  );
  assert.equal(first.files, payloadFiles + 1, "packageRelease must report the payload plus the notice");
});

// `T7`: the real-world extractability proof, on whichever host runs this suite. The system `tar` — a program the packager no longer uses — must
// extract the archive into a fresh directory whose file set and per-file digests equal the release directory's.
test("T7 the system tar extracts exactly the release directory", () => {
  const [first] = observation();
  const extracted = scratchDir("extract");
  const child = spawnSync("tar", ["-xzf", first.archive, "-C", extracted], { cwd: PROJECT, env: environmentWith(BASE_PATH), encoding: "utf8" });
  assert.equal(child.status, 0, `the system tar must extract the archive: ${String(child.stderr).slice(-2000)}`);
  const released = treeDigests(first.releaseDir);
  const unpacked = treeDigests(join(extracted, basename(first.releaseDir)));
  assert.deepEqual([...unpacked.keys()], [...released.keys()], "the extracted file set must be the release file set");
  for (const [path, digest] of released) {
    assert.equal(unpacked.get(path), digest, `${path}: the extracted file must be byte-identical to the shipped file`);
  }
});

// `T8`: no host archiver produces the archive. A stand-in `tar` is placed in front of the system one, proved reachable by a positive control,
// and then the packager is run with that same `PATH`: it must still succeed, must never trigger the stand-in, and its archive must carry the
// in-process writer's pinned container rather than a compressor's output.
test("T8 no host archiver: a stand-in tar is reachable and the packager never invokes it", () => {
  const shim = scratchDir("shim");
  const marker = join(SCRATCH, "shim-marker.txt");
  rmSync(marker, { force: true });
  let signature;
  if (WINDOWS) {
    // This platform searches `PATHEXT`, so the stand-in has to be a real executable; the host's own interpreter is one, and it fails loudly on
    // the flags the replaced step used.
    copyFileSync(process.execPath, join(shim, "tar.exe"));
    signature = "bad option";
  } else {
    writeFileSync(join(shim, "tar"), `#!/bin/sh\nprintf 'shim ran' > '${marker}'\nexit 3\n`, { mode: 0o755 });
    signature = "shim ran";
  }
  const env = environmentWith(`${shim}${delimiter}${BASE_PATH}`);

  // Positive control: `tar` on this `PATH` really is the stand-in — so a marker that never appears is evidence about the packager, not about a
  // stand-in that was never reached.
  const control = spawnSync("tar", ["--version"], { env, encoding: "utf8" });
  if (WINDOWS) {
    assert.equal(control.status, 0, `the stand-in must be executable: ${String(control.stderr)}`);
    const version = String(control.stdout).trim();
    assert.ok(version.startsWith("v"), `tar must resolve to the stand-in, not the host archiver: ${version}`);
    assert.ok(!version.includes("bsdtar") && !version.includes("GNU tar"), "the stand-in must replace the host archiver");
    const failure = spawnSync("tar", ["-czf", "unused.tar.gz"], { env, encoding: "utf8" });
    assert.notEqual(failure.status, 0, "the stand-in must fail on the flags the replaced step used");
    assert.ok(String(failure.stderr).includes(signature), "the stand-in must be the program that failed");
  } else {
    assert.equal(control.status, 3, "the stand-in must exit non-zero");
    assert.equal(readFileSync(marker, "utf8"), "shim ran", "the stand-in must have written its marker");
  }
  assert.equal(spawnSync("git", ["--version"], { env, encoding: "utf8" }).status, 0, "git must stay resolvable");
  rmSync(marker, { force: true });

  const roots = [scratchDir("shim-out")];
  const child = runPackaging(roots, env);
  assert.equal(child.status, 0, `packaging must not need a host archiver: ${child.stderr.slice(-4000)}`);
  assert.equal(existsSync(marker), false, "the stand-in must not have run");
  assert.ok(!child.stderr.includes(signature), "no packaging output may come from the stand-in");
  assert.ok(!child.stdout.includes(signature), "no packaging output may come from the stand-in");
  const bytes = readFileSync(join(roots[0], "foundation-uno-0.1.0.tar.gz"));
  parseArchive(bytes);
  // A stored block is `BTYPE 00`; any compressor writes `BTYPE 01` or `10`, so this byte cannot have come from a gzip implementation.
  assert.equal(bytes[10] & 0b110, 0, "the gzip body must begin with a stored DEFLATE block");
});

// `T9`: the negatives that bind a digest to content, plus the control the r2 symptom needed — the completeness check must reject a two-line
// `SHA256SUMS`, which is precisely what Windows produced and nothing noticed.
test("T9 negatives: content moves the digest, paths do not, and a missing archive line is rejected", () => {
  const before = scratchDir("t9-before");
  writeTree(before, FIXTURE);
  const baseline = archiveBytes({ directory: before, prefix: "fixture" });
  const changed = scratchDir("t9-changed");
  writeTree(changed, { ...FIXTURE, "src/index.mjs": "export const value = 2;\n" });
  const altered = archiveBytes({ directory: changed, prefix: "fixture" });
  const memberOf = (bytes) => parseArchive(bytes).entries.find((entry) => entry.path === "fixture/src/index.mjs");
  assert.notEqual(sha256(memberOf(altered).bytes), sha256(memberOf(baseline).bytes), "one changed byte must move the member digest");
  assert.notEqual(sha256(altered), sha256(baseline), "one changed byte must move the archive digest");

  // Only the timestamp changes: the archive may not move, which is the property the replaced `tar` step faked with `--mtime`.
  utimesSync(join(before, "src", "index.mjs"), new Date("2011-01-01T00:00:00Z"), new Date("2011-01-01T00:00:00Z"));
  assert.deepEqual(archiveBytes({ directory: before, prefix: "fixture" }), baseline, "a timestamp alone must not change the archive");

  const [first, second] = observation();
  const expected = {
    digest: first.digest,
    metadataDigest: first.metadataDigest,
    archiveDigest: sha256(first.archiveBytes),
    archiveName: `foundation-uno-${first.facts.version}.tar.gz`,
  };
  assert.deepEqual(second.archiveBytes, first.archiveBytes, "the archive must not depend on where it is written");
  assert.deepEqual(second.sums, first.sums, "SHA256SUMS must not depend on where the archive is written");
  const lines = first.sums.toString("utf8").split("\n").filter((line) => line !== "");
  assert.ok(sumsCoverArchive(lines, expected), "the check must accept the file the packager actually writes");
  assert.equal(sumsCoverArchive(lines.slice(0, 2), expected), false, "a SHA256SUMS without the archive line must be rejected");
  assert.equal(
    sumsCoverArchive([...lines.slice(0, 2), `${"0".repeat(64)}  ${expected.archiveName}`], expected),
    false,
    "a SHA256SUMS with an archive digest that does not cover the bytes must be rejected",
  );
  assert.equal(sumsCoverArchive([lines[1], lines[0], lines[2]], expected), false, "a SHA256SUMS in the wrong order must be rejected");
});

// `T10`: the local half of `C14`. Two full packagings, in distinct output roots, agree on the archive bytes, `SHA256SUMS`, `MANIFEST.sha256` and
// `RELEASE.json`; the cross-host half is measured by running this suite on both hosts and comparing the recorded digests.
test("T10 repeatability: two packagings agree on every artefact", () => {
  const [first, second] = observation();
  assert.deepEqual(second.archiveBytes, first.archiveBytes, "the archive bytes must repeat exactly");
  assert.deepEqual(second.sums, first.sums, "SHA256SUMS must repeat exactly");
  assert.deepEqual(second.manifest, first.manifest, "MANIFEST.sha256 must repeat exactly");
  assert.deepEqual(second.release, first.release, "RELEASE.json must repeat exactly");
  assert.equal(second.digest, first.digest);
  assert.equal(second.metadataDigest, first.metadataDigest);
  assert.equal(sha256(second.archiveBytes), sha256(first.archiveBytes));
});
