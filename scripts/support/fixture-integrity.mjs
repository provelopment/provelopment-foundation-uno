/**
 * Fixture integrity: does a gate leave the shared tree exactly as it found it?
 *
 * The recurring leaked `de-ch` fixture files invalidated shared-tree evidence, so "the fixtures restore themselves" is proved rather than asserted.
 * This prints one digest per committed file under `deployment/` plus the exact set of paths, so two runs can be compared byte for byte — and it
 * separates *tracked* state (what the candidate declares) from *untracked* residue (what a fixture left behind).
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..", "..");
const DEPLOYMENT = join(ROOT, "deployment");

/** Every file under `deployment/`, relative and digested. */
function inventory() {
  const files = {};
  const walk = (directory) => {
    for (const entry of readdirSync(directory).sort()) {
      const path = join(directory, entry);
      if (statSync(path).isDirectory()) walk(path);
      else files[relative(ROOT, path).split("\\").join("/")] = createHash("sha256").update(readFileSync(path)).digest("hex");
    }
  };
  walk(DEPLOYMENT);
  return files;
}

const [, , mode, out] = process.argv;
const files = inventory();
if (mode === "before") {
  writeFileSync(String(out), `${JSON.stringify(files, null, 2)}\n`, "utf8");
  console.log(JSON.stringify({ label: "fixture-integrity baseline", files: Object.keys(files).length, written: String(out) }));
} else {
  const before = JSON.parse(readFileSync(String(out), "utf8"));
  const added = Object.keys(files).filter((path) => before[path] === undefined);
  const removed = Object.keys(before).filter((path) => files[path] === undefined);
  const changed = Object.keys(files).filter((path) => before[path] !== undefined && before[path] !== files[path]);
  console.log(
    JSON.stringify({
      label: "fixture-integrity verdict",
      identical: added.length === 0 && removed.length === 0 && changed.length === 0,
      files: Object.keys(files).length,
      added,
      removed,
      changed,
    }),
  );
  if (added.length > 0 || removed.length > 0 || changed.length > 0) process.exitCode = 1;
}
