/**
 * Fixture integrity: does a gate leave the shared tree exactly as it found it?
 *
 * The recurring leaked `de-ch` fixture files invalidated shared-tree evidence, so "the fixtures restore themselves" is proved rather than asserted.
 * The inventory covers **every root a fixture writes** — `deployment/` and `public/` (the brand fixtures) — because a proof that watched only
 * `deployment/` would have missed a leaked `public/brand` plate.
 *
 * Three modes: `before` writes a baseline, `after` compares against it, and `preflight` refuses to start when residue from an interrupted run is
 * still on disk. The preflight is the fail-closed gate: an interrupted run cannot be made transactional, so it must not be allowed to contribute
 * evidence.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..", "..");
const ROOTS = ["deployment", "public"];

/** Names a fixture installs and never keeps: seeing one before a run means the previous run did not finish. */
const RESIDUE = Object.freeze([
  /\bde-ch\b/u,
  /wo-f6-/iu,
  /^adopter-/iu,
  /^wo078-adopter/iu,
  /^germany\/de-CH/u,
]);

/** Every file under the roots fixtures write, relative and digested. */
function inventory() {
  const files = {};
  const walk = (directory) => {
    for (const entry of readdirSync(directory).sort()) {
      const path = join(directory, entry);
      if (statSync(path).isDirectory()) walk(path);
      else files[relative(ROOT, path).split("\\").join("/")] = createHash("sha256").update(readFileSync(path)).digest("hex");
    }
  };
  for (const root of ROOTS) walk(join(ROOT, root));
  return files;
}

const [, , mode, out] = process.argv;
const files = inventory();
const paths = Object.keys(files);

if (mode === "preflight") {
  const residue = paths.filter((path) => RESIDUE.some((pattern) => pattern.test(path.replace(/^deployment\/|^public\//u, ""))));
  // NAME PATTERNS ARE NOT ENOUGH. A cancelled run can leave an *existing* declaration modified rather than leaving a new file, and a name scan cannot see
  // that. The preflight therefore also requires the working tree to be exactly the candidate's own for both roots: git reports a modified, deleted or
  // untracked path in either root, and any of those is residue that would silently change what the gate proves. Authored locales are not filtered —
  // they are committed, so they are part of the candidate and pass; only a *difference from the candidate* fails here.
  const status = spawnSync("git", ["status", "--porcelain", "--", "deployment", "public"], { cwd: ROOT, encoding: "utf8" });
  const altered = String(status.stdout ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const gitUsable = status.status === 0;
  console.log(
    JSON.stringify({
      label: "fixture-integrity preflight",
      files: paths.length,
      clean: residue.length === 0 && gitUsable && altered.length === 0,
      residue: residue.slice(0, 20),
      candidateExact: gitUsable ? altered.length === 0 : null,
      altered: altered.slice(0, 20),
    }),
  );
  if (residue.length > 0 || !gitUsable || altered.length > 0) process.exitCode = 1;
} else if (mode === "before") {
  writeFileSync(String(out), `${JSON.stringify(files, null, 2)}\n`, "utf8");
  console.log(JSON.stringify({ label: "fixture-integrity baseline", files: paths.length, written: String(out) }));
} else {
  const before = JSON.parse(readFileSync(String(out), "utf8"));
  const added = paths.filter((path) => before[path] === undefined);
  const removed = Object.keys(before).filter((path) => files[path] === undefined);
  const changed = paths.filter((path) => before[path] !== undefined && before[path] !== files[path]);
  console.log(
    JSON.stringify({
      label: "fixture-integrity verdict",
      identical: added.length === 0 && removed.length === 0 && changed.length === 0,
      files: paths.length,
      added,
      removed,
      changed,
    }),
  );
  if (added.length > 0 || removed.length > 0 || changed.length > 0) process.exitCode = 1;
}

