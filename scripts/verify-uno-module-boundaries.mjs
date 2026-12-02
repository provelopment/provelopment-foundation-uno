#!/usr/bin/env node
/**
 * Foundation Uno — resolved dependency-boundary gate (`U02`, strengthened).
 *
 * WHAT THIS PROVES. Every authored module's imports are RESOLVED to a real file and mapped to its architectural
 * layer, so the check runs on edges rather than on the text of a specifier. It covers static imports, type-only
 * imports, `export … from` re-exports, side-effect imports and dynamic `import()`.
 *
 * WHAT IT REFUSES. An inward layer reaching outward, a framework or Node import inside the framework-free core, a
 * client module importing a server-only adapter or a config module, an unresolved specifier, and any import cycle.
 *
 * HOW IT IS PROVEN SENSITIVE. `--self-test` copies nothing from the repository: it builds a temporary tree with one
 * violation of each kind and fails unless every one is reported. A gate that cannot fail is not a gate.
 */
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { isNodeBuiltinSpecifier, isServerOnlyPackageSpecifier } from "./uno-server-only-specifiers.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** The layer of one authored file, by directory. */
const LAYERS = [
  ["src/core/", "core"],
  ["src/connect/", "connect"],
  ["src/application/", "application"],
  ["src/adapters/", "adapters"],
  ["src/config/", "config"],
  ["src/composition/", "composition"],
  ["src/components/", "components"],
  ["src/app/", "app"],
];

/** The layers each layer may import. Everything points inward; the app is the driving edge. */
const ALLOWED = {
  core: ["core"],
  connect: ["connect"],
  application: ["core", "connect", "application"],
  adapters: ["core", "connect", "application", "adapters"],
  config: ["core", "connect", "application", "adapters", "config", "composition"],
  composition: ["core", "connect", "composition"],
  components: ["core", "connect", "application", "components"],
  app: ["core", "connect", "application", "adapters", "config", "composition", "components", "app"],
};

/** Bare specifiers the framework-free core must never use. */
const CORE_FORBIDDEN = [/^react$/u, /^react-dom/u, /^next(\/|$)/u, /^@vercel\//u, /^node(:|$)/u];

/** The layer of one repository-relative path, or `null` when the file is outside every layer. */
function layerOf(path) {
  for (const [prefix, layer] of LAYERS) if (path.startsWith(prefix)) return layer;
  return null;
}

/** Every authored source file, repository-relative with forward slashes. */
function sourceFiles(root) {
  const files = [];
  const walk = (directory) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const full = join(directory, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx|mts)$/u.test(entry.name)) files.push(full);
    }
  };
  for (const layer of LAYERS) {
    const directory = join(root, layer[0]);
    try {
      if (statSync(directory).isDirectory()) walk(directory);
    } catch {
      // A layer that does not exist in this tree contributes nothing.
    }
  }
  return files;
}

/**
 * Node's own modules, whichever spelling carries them.
 *
 * A builtin can be written `node:fs` **or** plain `fs`, and the two are the same module. Recognising only the prefixed
 * form let a framework-free-core file reach the filesystem with `import { readFileSync } from "fs"` and be classified as
 * a harmless bare specifier — the hole `R-A2` closes. The *set* of builtins, however, belongs to the runtime: a
 * hand-maintained list of bare names omitted the prefixed-only entries (`node:test`, `node:sqlite`), the deprecated ones
 * (`domain`) and every valid subpath classification (`assert/strict`, `node:test/reporters`), so this scanner now asks
 * the same shared classifier the architecture graph asks (`A-01`). One authority, two scanners, no drift.
 */
const isNodeBuiltin = isNodeBuiltinSpecifier;

/** Every specifier one file references, whichever syntax family carried it. */
function specifiersOf(rawSource) {
  // Comments are stripped before scanning. A commented-out import is not an edge, and a block comment spanning lines must
  // not swallow the real import after it. Only whole-line `//` comments are removed, so a URL inside a string
  // (`https://…`) is never mistaken for the start of one (`R-A2`).
  const source = rawSource
    .replace(/\/\*[\s\S]*?\*\//gu, "")
    .replace(/^[ \t]*\/\/.*$/gmu, "");
  const found = [];
  const patterns = [
    /\bimport\s+(?:type\s+)?[^'"`;]*?\bfrom\s*['"]([^'"]+)['"]/gu,
    /\bexport\s+(?:type\s+)?[^'"`;]*?\bfrom\s*['"]([^'"]+)['"]/gu,
    /\bimport\s*['"]([^'"]+)['"]/gu,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/gu,
    /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/gu,
  ];
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) found.push(match[1]);
  }
  return [...new Set(found)];
}

/** Resolve one specifier to a repository-relative file, `null` for a bare specifier, `"unresolved"` when nothing exists. */
function resolveSpecifier(fromFile, specifier, root) {
  // `@/*` is the tree's only alias and maps to `src/*`. Without this an aliased import is a bare specifier: it resolves to
  // nothing, contributes no edge, and is therefore invisible to every layer and client/server rule — the alias half of the
  // combination that escaped both scanners (`R-A2 residual`).
  const aliased = specifier.startsWith("@/");
  if (!specifier.startsWith(".") && !aliased) return null;
  const base = aliased ? resolve(root, "src", specifier.slice(2)) : resolve(dirname(fromFile), specifier);
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.mts`,
    join(base, "index.ts"),
    join(base, "index.tsx"),
  ];
  for (const candidate of candidates) {
    try {
      if (statSync(candidate).isFile()) return relative(root, candidate).split(sep).join("/");
    } catch {
      // Try the next candidate.
    }
  }
  return "unresolved";
}

/** The full analysis of one tree: how many files, how many resolved edges, and every violation. */
function analyze(root) {
  const violations = [];
  const edges = new Map();
  /** Per file: the specifiers that are a *server terminal* — a Node builtin or a recognised server-only package. */
  const serverSpecifiers = new Map();
  const files = sourceFiles(root).map((file) => relative(root, file).split(sep).join("/"));

  for (const path of files) {
    const layer = layerOf(path);
    if (layer === null) continue;
    const source = readFileSync(join(root, path), "utf8");
    const client = /^\s*['"]use client['"]/mu.test(source);
    const targets = [];
    const serverOnly = [];

    for (const specifier of specifiersOf(source)) {
      const serverTerminal = isNodeBuiltin(specifier) || isServerOnlyPackageSpecifier(specifier);
      if (serverTerminal) serverOnly.push(specifier);
      if (layer === "core" && (isNodeBuiltin(specifier) || CORE_FORBIDDEN.some((pattern) => pattern.test(specifier)))) {
        violations.push({ path, kind: "core-framework", detail: specifier });
      }
      // A client module's own server terminal. A bare package specifier resolves to no file, so this is the only place
      // the direct form of it can be seen at all.
      if (client && serverTerminal) {
        violations.push({ path, kind: "client-server", detail: specifier });
      }
      const target = resolveSpecifier(join(root, path), specifier, root);
      // A directory import resolves under TypeScript but NOT under the Node ESM loader the gates use, so the same source
      // can work in a build and crash a verification runner. File-level specifiers are required everywhere.
      if (
        target !== null &&
        target !== "unresolved" &&
        /(^|\/)index\.(ts|tsx|mts)$/u.test(target) &&
        !/\/index(\.(ts|tsx|mts))?$/u.test(specifier)
      ) {
        violations.push({ path, kind: "directory-import", detail: `${specifier} -> ${target}` });
      }
      if (target === "unresolved") {
        violations.push({ path, kind: "unresolved", detail: specifier });
        continue;
      }
      if (target === null) continue;
      targets.push(target);
      const targetLayer = layerOf(target);
      if (targetLayer === null) continue;
      if (!ALLOWED[layer].includes(targetLayer)) {
        violations.push({ path, kind: "layer", detail: `${layer} -> ${targetLayer} (${target})` });
      }
      if (client && (targetLayer === "adapters" || targetLayer === "config" || targetLayer === "composition")) {
        violations.push({ path, kind: "client-server", detail: target });
      }
    }
    edges.set(path, targets);
    serverSpecifiers.set(path, serverOnly);
  }

  // Client/server separation is transitive, and the *terminal* is what matters. A client may import an intermediate that
  // is architecturally permitted — a sibling component, another `app` module — and that intermediate may reach the server.
  // The earlier pass only looked at the layer of the reached file, so a Node builtin or a server-only package imported by
  // a permitted intermediate was invisible (`A-01 residual`). Both terminals are now read from the intermediate's own
  // specifiers, and a server layer still counts when it is reached rather than imported directly.
  for (const [path, targets] of edges) {
    if (!/^\s*['"]use client['"]/mu.test(readFileSync(join(root, path), "utf8"))) continue;
    const reached = new Set();
    const queue = [...targets];
    while (queue.length > 0) {
      const current = queue.pop();
      if (reached.has(current)) continue;
      reached.add(current);
      for (const next of edges.get(current) ?? []) queue.push(next);
    }
    for (const target of reached) {
      const targetLayer = layerOf(target);
      const isServerLayer = targetLayer === "adapters" || targetLayer === "config" || targetLayer === "composition";
      if (isServerLayer && !targets.includes(target)) {
        violations.push({ path, kind: "client-server", detail: `${target} (transitive)` });
      }
      for (const specifier of serverSpecifiers.get(target) ?? []) {
        violations.push({ path, kind: "client-server", detail: `${target} -> ${specifier} (transitive)` });
      }
    }
  }

  // Cycles: one depth-first walk over the resolved edges.
  const state = new Map();
  const stack = [];
  const visit = (node) => {
    if (state.get(node) === "done") return;
    if (state.get(node) === "open") {
      const start = stack.indexOf(node);
      violations.push({ path: node, kind: "cycle", detail: [...stack.slice(start), node].join(" -> ") });
      return;
    }
    state.set(node, "open");
    stack.push(node);
    for (const next of edges.get(node) ?? []) visit(next);
    stack.pop();
    state.set(node, "done");
  };
  for (const node of edges.keys()) visit(node);

  const edgeCount = [...edges.values()].reduce((total, list) => total + list.length, 0);
  return { files: files.length, edges: edgeCount, violations };
}

/** Build a temporary tree with one violation of each kind and prove every kind is reported. */
function selfTest() {
  const root = mkdtempSync(join(tmpdir(), "uno-boundaries-"));
  try {
    const write = (path, content) => {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), content, "utf8");
    };
    write("src/core/ports/probe.ts", 'import { readFileSync } from "node:fs";\nexport const probe = readFileSync;\n');
    write("src/core/ports/missing.ts", 'import { nope } from "./nope";\nexport const n = nope;\n');
    write("src/core/modules/probe.ts", 'import { x } from "../../adapters/mail/probe";\nexport const y = x;\n');
    write("src/adapters/mail/probe.ts", 'import { z } from "../../components/probe";\nexport const x = z;\n');
    write("src/components/probe.tsx", 'import { w } from "../config/probe";\nexport const z = w;\n');
    write("src/config/probe.ts", 'import { y } from "../core/modules/probe";\nexport const w = y;\n');
    write("src/app/probe.ts", '"use client";\nimport { x } from "../adapters/mail/probe";\nexport const c = x;\n');
    write("src/connect/index.ts", "export const connectProbe = 1;\n");
    write("src/core/ports/directory.ts", 'import { connectProbe } from "../../connect";\nexport const d = connectProbe;\n');
    // `R-A2`: the bare spelling is the same module as the prefixed one, so it must be refused in the core too.
    write("src/core/ports/bare-builtin.ts", 'import { readFileSync } from "fs";\nexport const bare = readFileSync;\n');
    // `R-A2`: a forbidden edge must not hide behind a line break.
    write(
      "src/core/modules/multiline.ts",
      'import {\n  x,\n} from "../../adapters/mail/probe";\nexport const m = x;\n',
    );
    // `R-A2` negative control: a commented-out import is not an edge and must stay silent.
    write("src/core/ports/commented.ts", '// import { nope } from "./nope";\nexport const c = 1;\n');
    // `R-A2 residual`: the exact combination that escaped both scanners — the alias spelling across a line break.
    write(
      "src/core/modules/aliased.ts",
      'import {\n  x,\n} from "@/adapters/mail/probe";\nexport const al = x;\n',
    );
    // `A-01 residual`: the terminals a permitted intermediate can hide. Each hop below is a component or an `app`
    // module — a legal import for its importer — so no direction rule fires and only the closure can see the leak.
    write("src/components/hop-node.ts", 'import { readFileSync } from "node:fs";\nexport const hopNode = readFileSync;\n');
    write(
      "src/app/transitive-node.ts",
      '"use client";\nimport { hopNode } from "../components/hop-node";\nexport const tn = hopNode;\n',
    );
    write("src/components/hop-bare.ts", 'import { join } from "path";\nexport const hopBare = join;\n');
    write(
      "src/app/transitive-bare.ts",
      '"use client";\nimport { hopBare } from "../components/hop-bare";\nexport const tb = hopBare;\n',
    );
    write("src/components/hop-server-only.ts", 'import "server-only";\nexport const hopServerOnly = 1;\n');
    write(
      "src/app/transitive-server-only.ts",
      '"use client";\nimport { hopServerOnly } from "../components/hop-server-only";\nexport const ts = hopServerOnly;\n',
    );
    // Positive control: a browser-safe intermediate, reached the same way, must stay silent.
    write("src/components/hop-safe.ts", 'import Image from "next/image";\nexport const hopSafe = Image;\n');
    write(
      "src/app/safe-client.ts",
      '"use client";\nimport { hopSafe } from "../components/hop-safe";\nexport const sc = hopSafe;\n',
    );
    // `A-01`: the runtime, not a hand-written list, decides what is a builtin. Each probe below was invisible to the
    // previous bare-name inventory: `domain` (deprecated but still builtin), `node:test` (prefixed-only), and the valid
    // subpath spellings `assert/strict` and `node:test/reporters`. A pure layer must refuse all four.
    write("src/core/ports/domain-builtin.ts", 'import { create } from "domain";\nexport const dom = create;\n');
    write("src/core/ports/test-builtin.ts", 'import { test } from "node:test";\nexport const t = test;\n');
    write("src/core/ports/subpath-builtin.ts", 'import { strict } from "assert/strict";\nexport const s = strict;\n');
    write(
      "src/components/hop-test-reporter.ts",
      'import { spec } from "node:test/reporters";\nexport const rep = spec;\n',
    );
    write(
      "src/app/transitive-test-reporter.ts",
      '"use client";\nimport { rep } from "../components/hop-test-reporter";\nexport const tr = rep;\n',
    );
    // Negative controls: a near miss stays an ordinary browser-safe package, so recognising builtins does not start
    // refusing legitimate client dependencies. `test` unprefixed and `test/reporters` are not builtins in Node.
    write("src/components/hop-near-miss.ts", 'import x from "test/reporters";\nexport const near = x;\n');
    write(
      "src/app/safe-near-miss.ts",
      '"use client";\nimport { near } from "../components/hop-near-miss";\nexport const sn = near;\n',
    );
    write("src/components/hop.ts", 'import { z } from "../config/probe";\nexport const hop = z;\n');
    write("src/app/transitive.ts", '"use client";\nimport { hop } from "../components/hop";\nexport const t = hop;\n');

    const { violations } = analyze(root);
    const kinds = new Set(violations.map((violation) => violation.kind));
    const expected = ["core-framework", "layer", "unresolved", "client-server", "cycle", "directory-import"];
    const missing = expected.filter((kind) => !kinds.has(kind));
    if (missing.length > 0) {
      console.error(`boundary self-test: the scanner missed ${missing.join(", ")}`);
      return 1;
    }
    // Each spelling probe is only meaningful if it produced its own violation; a pass here would otherwise mean the new
    // syntax was silently skipped rather than correctly classified.
    const bareBuiltin = violations.some(
      (violation) => violation.path === "src/core/ports/bare-builtin.ts" && violation.kind === "core-framework",
    );
    const multiline = violations.some(
      (violation) => violation.path === "src/core/modules/multiline.ts" && violation.kind === "layer",
    );
    const commented = violations.some((violation) => violation.path === "src/core/ports/commented.ts");
    const aliased = violations.some(
      (violation) => violation.path === "src/core/modules/aliased.ts" && violation.kind === "layer",
    );
    const transitive = violations.some(
      (violation) =>
        violation.path === "src/app/transitive.ts" &&
        violation.kind === "client-server" &&
        String(violation.detail).includes("transitive"),
    );
    // The three terminals a permitted intermediate can hide, each asserted individually so a scanner that stopped reading
    // one of them fails here rather than passing a smaller check.
    const transitiveNode = violations.some(
      (violation) =>
        violation.path === "src/app/transitive-node.ts" &&
        violation.kind === "client-server" &&
        String(violation.detail).includes("hop-node") &&
        String(violation.detail).includes("node:fs"),
    );
    const transitiveBare = violations.some(
      (violation) =>
        violation.path === "src/app/transitive-bare.ts" &&
        violation.kind === "client-server" &&
        String(violation.detail).includes("path"),
    );
    const transitiveServerOnly = violations.some(
      (violation) =>
        violation.path === "src/app/transitive-server-only.ts" &&
        violation.kind === "client-server" &&
        String(violation.detail).includes("server-only"),
    );
    // A browser-safe intermediate reached in exactly the same way must produce no finding at all.
    const safeClient = violations.some((violation) => violation.path === "src/app/safe-client.ts");
    // `A-01`: the four spellings a hand-maintained bare-name list missed, each asserted on its own file so a classifier
    // that regressed to a partial inventory fails here rather than passing a smaller check.
    const domainBuiltin = violations.some(
      (violation) => violation.path === "src/core/ports/domain-builtin.ts" && violation.kind === "core-framework",
    );
    const testBuiltin = violations.some(
      (violation) => violation.path === "src/core/ports/test-builtin.ts" && violation.kind === "core-framework",
    );
    const subpathBuiltin = violations.some(
      (violation) => violation.path === "src/core/ports/subpath-builtin.ts" && violation.kind === "core-framework",
    );
    const transitiveTestReporter = violations.some(
      (violation) =>
        violation.path === "src/app/transitive-test-reporter.ts" &&
        violation.kind === "client-server" &&
        String(violation.detail).includes("node:test/reporters"),
    );
    // The negative control: a package whose name merely resembles a builtin subpath stays browser-safe.
    const nearMiss = violations.some((violation) => violation.path === "src/app/safe-near-miss.ts");
    if (
      !bareBuiltin ||
      !multiline ||
      commented ||
      !aliased ||
      !transitive ||
      !transitiveNode ||
      !transitiveBare ||
      !transitiveServerOnly ||
      safeClient ||
      !domainBuiltin ||
      !testBuiltin ||
      !subpathBuiltin ||
      !transitiveTestReporter ||
      nearMiss
    ) {
      console.error(
        `boundary self-test: bare-builtin=${bareBuiltin} multiline=${multiline} commented-out-edge=${commented} ` +
          `aliased-multiline=${aliased} transitive-client-server=${transitive} transitive-node=${transitiveNode} ` +
          `transitive-bare-builtin=${transitiveBare} transitive-server-only=${transitiveServerOnly} safe-client=${safeClient} ` +
          `domain=${domainBuiltin} node-test=${testBuiltin} assert-strict=${subpathBuiltin} ` +
          `transitive-test-reporters=${transitiveTestReporter} safe-near-miss=${nearMiss}`,
      );
      return 1;
    }
    console.log(
      `boundary self-test: ${violations.length} injected violations across ${expected.length} kinds were reported; bare, deprecated, prefixed-only and subpath builtins were classified, the three server terminals were found through a permitted intermediate, a commented-out import was not, a browser-safe intermediate and a builtin-shaped package both stayed silent`,
    );
    return 0;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

if (process.argv.includes("--self-test")) {
  process.exitCode = selfTest();
} else {

  const { files, edges, violations } = analyze(ROOT);
  if (violations.length > 0) {
    console.error(`boundary check failed: ${violations.length} violation(s)`);
    for (const violation of violations.slice(0, 20)) {
      console.error(`  ${violation.kind}: ${violation.path} -> ${violation.detail}`);
    }
    process.exitCode = 1;
  } else {
    console.log(`boundary check: ${files} files, ${edges} resolved edges, 0 violations`);
  }
}

