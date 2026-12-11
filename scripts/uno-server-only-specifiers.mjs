/**
 * Foundation Uno — the one definition of a *server-only import terminal*.
 *
 * WHAT THIS IS. The dependency scanners answer a client/server question: `verify-uno-module-boundaries.mjs` and the
 * per-capability scanners that compose it. They must agree on what "the server" means at the end of an import chain, or one
 * of them will keep reporting a clean bundle for a chain the other knows is a leak. This module is that one definition.
 *
 * THE THREE TERMINALS.
 *   1. A Node builtin, whichever spelling carried it (`node:fs`, `fs`, `node:fs/promises`).
 *   2. A package that exists only on the server. The list below is the recognised set, deliberately additive: a name is
 *      added here when the build starts using it, never inferred from a path fragment such as `/server`.
 *   3. A repository layer that only the server may reach (`adapters`, `config`, `composition`). Each scanner owns its
 *      own layer names, so that terminal stays with the scanner that knows them.
 *
 * WHAT IT IS NOT. It is not an allowlist of packages and it does not judge a browser-safe package: `next/image`,
 * `next/navigation`, `next/link` and `react` are deliberately absent, so a legitimate client dependency is never refused
 * for being recognised. Nothing here reads a file, resolves a specifier or executes code.
 */
import { isBuiltin } from "node:module";

export const SERVER_ONLY_PACKAGE_SPECIFIERS = Object.freeze([
  // Next's own server-only entry points.
  "server-only",
  "next/headers",
  "next/cache",
  "next/server",
  // A collector/forwarder entry point that is only valid in a server runtime.
  "@vercel/analytics/server",
]);

/**
 * True when a bare package specifier names a server-only package, including one of its subpaths
 * (`server-only/…`, `next/headers/…`). A near miss is not repaired: `next/header` is an ordinary package name here.
 */
export function isServerOnlyPackageSpecifier(specifier) {
  if (typeof specifier !== "string" || specifier.length === 0) return false;
  return SERVER_ONLY_PACKAGE_SPECIFIERS.some(
    (entry) => specifier === entry || specifier.startsWith(`${entry}/`),
  );
}

/**
 * True when a specifier names a Node builtin, in either spelling (`A-01`).
 *
 * THE AUTHORITY IS THE RUNTIME, NOT A COPY OF ITS LIST. Both scanners previously carried a hand-maintained set of bare
 * names. A set like that is only ever as complete as the person who typed it: `domain`, `node:test`, `node:sqlite` and a
 * dozen prefixed-only entries were missing, so a pure layer or a client module could reach the filesystem, the network or
 * the test runner and be reported clean. `node:module`'s `isBuiltin` answers the question for the runtime that is actually
 * scanning, including the prefixed-only entries (`node:test` is a builtin while bare `test` is not), deprecated builtins
 * (`domain`), and valid subpaths (`fs/promises`, `assert/strict`, `node:test/reporters`).
 *
 * A near miss stays a package: `next`, `test/reporters` unprefixed and `pathy` are not builtins, so a legitimate
 * browser-safe dependency is never misclassified as the server.
 */
export function isNodeBuiltinSpecifier(specifier) {
  if (typeof specifier !== "string" || specifier.length === 0) return false;
  return isBuiltin(specifier);
}
