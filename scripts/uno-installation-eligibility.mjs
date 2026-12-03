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
import { realpathSync, statSync, readFileSync } from "node:fs";
import { join, relative, sep, isAbsolute } from "node:path";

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
