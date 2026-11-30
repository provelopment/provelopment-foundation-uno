/**
 * Foundation Uno — a TypeScript resolver for the operator scripts (`C4`).
 *
 * WHAT THIS IS. A Node module-resolution hook that lets a plain `.mjs` script import this repository's TypeScript modules.
 * Node strips the types itself; what it will not do is guess the extension of `./interaction-contact`, which is how this
 * codebase (and TypeScript itself, and every bundler in it) writes a relative import.
 *
 * WHAT IT IS NOT. Not a compiler, not a transpiler and not part of the product: it is loaded only by `node --import` from an
 * operator script, never by the application, the build or a route.
 */
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Try the extensions this repository uses, in the order TypeScript resolves them. */
const SUFFIXES = Object.freeze([".ts", ".tsx", "/index.ts"]);

// Synchronous, because the in-thread hook chain (`module.registerHooks`) calls it synchronously and treats a promise as
// an invalid result. It is equally valid for the asynchronous `register()` API, which awaits whatever it receives.
export function resolve(specifier, context, next) {
  try {
    return next(specifier, context);
  } catch (error) {
    const relative = specifier.startsWith("./") || specifier.startsWith("../");
    if (!relative || /\.[cm]?[jt]sx?$/u.test(specifier) || context.parentURL === undefined) throw error;
    for (const suffix of SUFFIXES) {
      const candidate = new URL(`${specifier}${suffix}`, context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return next(`${specifier}${suffix}`, context);
    }
    throw error;
  }
}
