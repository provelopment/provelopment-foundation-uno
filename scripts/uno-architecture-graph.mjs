/**
 * Foundation Uno — the whole-tree architecture graph (`A1.2`).
 *
 * WHY THIS EXISTS. `tests/architecture/u01-boundaries.test.mjs` proves a great deal about *named* files: the kernel set, the Node adapters, the
 * planners, the app edge. A curated list is exactly what it claims to be, but it cannot answer a question nobody thought to ask about a file added
 * last week. This gate answers the whole-tree questions instead, over every authored module under `src/**`:
 *
 *  1. **Direction.** An edge is legal only from a layer to the layers it may see, so `core` cannot reach an adapter, an adapter cannot reach the
 *     app, and the app is the only layer that may reach the app.
 *  2. **Purity of the inner layers.** `core`, `connect` and `application` import no `node:` builtin and no framework — measured, not assumed.
 *  3. **Cycles.** A resolved import cycle is refused, including one closed through a re-export or an index barrel.
 *  4. **Client/server separation.** A `"use client"` module may not reach `node:` or an adapter, transitively.
 *  5. **Ports.** `src/core/ports/**` is inward-owned: it may import only the framework-free inner layers.
 *  6. **The framework edge.** `next/*` and `react` appear only where a framework may: the app tree, the components, and the one root responder.
 *
 * WHAT IT IS NOT. It is not a second opinion about the curated rules — those stay where they are. It is the net underneath them, so a new file
 * inherits the architecture rather than needing to be added to a list. It reads only `src/**`, resolves only specifiers that name a file in this
 * repository, and never executes authored code.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { isServerOnlyPackageSpecifier } from "./uno-server-only-specifiers.mjs";

/** Every layer, and the layers each one may import. `pkg:` and `node:` specifiers are governed separately. */
export const UNO_ARCH_LAYERS = Object.freeze({
  // The kernel and the incorporated pure module: they may see themselves and nothing outward.
  core: Object.freeze(["core"]),
  connect: Object.freeze(["connect", "core"]),
  // Use cases compose the kernel and that pure module; they never reach an adapter or a route.
  application: Object.freeze(["core", "connect", "application"]),
  // Adapters implement inward-owned ports.
  adapters: Object.freeze(["core", "connect", "application", "adapters"]),
  // Composition roots wire adapters and use cases together.
  composition: Object.freeze(["core", "connect", "application", "adapters", "composition", "config"]),
  // Configuration is a composition surface too, and may read what it wires.
  config: Object.freeze(["core", "connect", "application", "adapters", "composition", "config"]),
  // React surfaces see the framework-free inner layers and each other.
  components: Object.freeze(["core", "connect", "application", "components"]),
  // The framework's own tree.
  app: Object.freeze(["core", "connect", "application", "adapters", "composition", "config", "components", "app"]),
  // The one root responder (`src/proxy.ts`) and any other root module: it makes the same serving decision the Page does, so it reads the
  // configuration surface and the inner layers — never an adapter, a component or a route.
  root: Object.freeze(["root", "config", "application", "core", "connect"]),
});

/** The layers that must stay free of Node builtins and of the framework. */
export const PURE_LAYERS = Object.freeze(["core", "connect", "application"]);

/** Modules only a framework-facing layer may import. */
const FRAMEWORK_SPECIFIERS = Object.freeze(["next", "react", "react-dom"]);

/**
 * Every Node builtin, by bare name.
 *
 * `node:fs` and `fs` are one module. Recognising only the prefixed spelling reported an unprefixed builtin as an ordinary
 * package, so a pure layer could reach the filesystem and still be told it was clean (`R-A2 residual`).
 */
const NODE_BUILTIN_NAMES = new Set([
  "assert", "async_hooks", "buffer", "child_process", "cluster", "console", "crypto", "dgram", "diagnostics_channel",
  "dns", "events", "fs", "http", "http2", "https", "inspector", "module", "net", "os", "path", "perf_hooks", "process",
  "punycode", "querystring", "readline", "repl", "stream", "string_decoder", "timers", "tls", "trace_events", "tty",
  "url", "util", "v8", "vm", "wasi", "worker_threads", "zlib",
]);

/** The one root file that may speak to the framework: the responder. */
const ROOT_FRAMEWORK_ENTRY = "src/proxy.ts";

/** Strip block and line comments, so prose that contains an import shape is never read as an import. */
export function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//gu, "").replace(/(^|[^:])\/\/[^\n]*/gu, "$1");
}

/** True when a module opens with the client directive, which is the boundary's own declaration of where it runs. */
function isClientModule(text) {
  return /^\s*["']use client["'];/u.test(text);
}

/** Every module specifier one file names, including re-exports, dynamic imports and `require`. */
export function specifiersOf(text) {
  const source = stripComments(text);
  const found = new Set();
  for (const match of source.matchAll(/(?:^|\n)\s*import\s+[^;]{0,400}?from\s*["']([^"']+)["']/gu)) found.add(match[1]);
  for (const match of source.matchAll(/(?:^|\n)\s*import\s*["']([^"']+)["']/gu)) found.add(match[1]);
  for (const match of source.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/gu)) found.add(match[1]);
  for (const match of source.matchAll(/\brequire\s*\(\s*["']([^"']+)["']\s*\)/gu)) found.add(match[1]);
  for (const match of source.matchAll(/\bexport\s+(?:\*|\{[^}]*\})\s*from\s*["']([^"']+)["']/gu)) found.add(match[1]);
  return [...found];
}

/**
 * Resolve one specifier against the scanned file set.
 *
 * An unresolved relative specifier is reported rather than ignored: a broken path is a module that would fail at build time, and a scanner that
 * silently dropped it would report a cleaner graph than the codebase has.
 */
export function resolveSpecifier(fromRel, spec, known) {
  if (spec.startsWith("node:")) return { kind: "node", target: spec };
  // The unprefixed spelling is the same module, so it is the same edge kind.
  if (NODE_BUILTIN_NAMES.has(spec.split("/")[0])) return { kind: "node", target: spec };
  if (!spec.startsWith(".") && !spec.startsWith("@/")) return { kind: "pkg", target: spec };
  const base = spec.startsWith("@/") ? resolve("src", spec.slice(2)) : resolve(dirname(fromRel), spec);
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}.d.ts`, join(base, "index.ts"), join(base, "index.tsx")]) {
    const rel = relative(".", candidate).split(sep).join("/");
    if (known.has(rel)) return { kind: "module", target: rel };
  }
  if (/\.(?:css|svg|png|jpe?g|webp|avif|woff2?)$/u.test(spec)) return { kind: "asset", target: spec };
  return { kind: "unresolved", target: spec };
}

/** Build the graph from a `{ path: content }` map. */
export function buildGraph(sources) {
  const known = new Set(Object.keys(sources));
  const graph = new Map();
  for (const [rel, text] of Object.entries(sources)) {
    graph.set(
      rel,
      specifiersOf(text).map((spec) => ({ spec, ...resolveSpecifier(rel, spec, known) })),
    );
  }
  return graph;
}

export function layerOf(rel) {
  if (rel === ROOT_FRAMEWORK_ENTRY) return "root";
  if (rel.startsWith("src/core/")) return "core";
  if (rel.startsWith("src/connect/")) return "connect";
  if (rel.startsWith("src/application/")) return "application";
  if (rel.startsWith("src/adapters/")) return "adapters";
  if (rel.startsWith("src/composition/")) return "composition";
  if (rel.startsWith("src/config/")) return "config";
  if (rel.startsWith("src/components/")) return "components";
  if (rel.startsWith("src/app/")) return "app";
  return "root";
}
/** Every finding the graph contains, as `{ rule, detail }`. */
export function scanGraph(sources) {
  const graph = buildGraph(sources);
  const findings = [];

  for (const [rel, edges] of graph) {
    const from = layerOf(rel);
    for (const edge of edges) {
      if (edge.kind === "unresolved") {
        findings.push({ rule: "import-unresolved", detail: `${rel} -> ${edge.spec}` });
        continue;
      }
      if (edge.kind === "asset") continue;
      if (edge.kind === "node") {
        if (PURE_LAYERS.includes(from)) findings.push({ rule: "pure-layer-node-builtin", detail: `${rel} -> ${edge.spec}` });
        continue;
      }
      if (edge.kind === "pkg") {
        const name = edge.spec.split("/")[0];
        const framework = FRAMEWORK_SPECIFIERS.includes(name) || edge.spec.startsWith("next/");
        if (!framework) continue;
        if (rel === ROOT_FRAMEWORK_ENTRY) continue;
        if (from !== "app" && from !== "components") {
          findings.push({ rule: "framework-outside-its-layers", detail: `${rel} -> ${edge.spec}` });
        }
        continue;
      }
      const to = layerOf(edge.target);
      if (!UNO_ARCH_LAYERS[from].includes(to)) {
        findings.push({ rule: "layer-direction", detail: `${rel} (${from}) -> ${edge.target} (${to})` });
      }
      // Inward-owned ports: the port surface itself sees only the framework-free inner layers.
      if (rel.startsWith("src/core/ports/") && !["core", "connect"].includes(to)) {
        findings.push({ rule: "port-not-inward", detail: `${rel} -> ${edge.target} (${to})` });
      }
    }
  }


  // Cycles, including one closed through a barrel.
  const state = new Map();
  const stack = [];
  const reported = new Set();
  function walk(rel) {
    state.set(rel, "grey");
    stack.push(rel);
    for (const edge of graph.get(rel) ?? []) {
      if (edge.kind !== "module") continue;
      const seen = state.get(edge.target);
      if (seen === "grey") {
        const cycle = [...stack.slice(stack.indexOf(edge.target)), edge.target].join(" -> ");
        if (!reported.has(cycle)) {
          reported.add(cycle);
          findings.push({ rule: "import-cycle", detail: cycle });
        }
      } else if (seen === undefined) {
        walk(edge.target);
      }
    }
    stack.pop();
    state.set(rel, "black");
  }
  for (const rel of graph.keys()) if (state.get(rel) === undefined) walk(rel);

  // Client/server separation: a `"use client"` module must not reach the server — neither directly nor through a module
  // it is allowed to import. The intermediate is often perfectly legal (`app` may import `app`, a component may import a
  // component), so a direction rule never fires and the leak is only visible in the closure. Three terminals count as
  // "the server": a Node builtin in either spelling, a recognised server-only package, and a server-only layer. Reporting
  // the terminal's *own* edge is what makes a permitted intermediate unable to hide it.
  const findingsByKey = new Set(findings.map((finding) => `${finding.rule}|${finding.detail}`));
  const report = (rule, detail) => {
    const key = `${rule}|${detail}`;
    if (findingsByKey.has(key)) return;
    findingsByKey.add(key);
    findings.push({ rule, detail });
  };
  const SERVER_LAYERS = new Set(["adapters", "config", "composition"]);
  for (const [rel, text] of Object.entries(sources)) {
    if (!isClientModule(text)) continue;
    const direct = graph.get(rel) ?? [];
    const directTargets = new Set(direct.filter((edge) => edge.kind === "module").map((edge) => edge.target));

    for (const edge of direct) {
      if (edge.kind === "node") report("client-reaches-server", `${rel} -> ${edge.spec}`);
      if (edge.kind === "pkg" && isServerOnlyPackageSpecifier(edge.spec)) {
        report("client-reaches-server", `${rel} -> ${edge.spec}`);
      }
      if (edge.kind === "module" && SERVER_LAYERS.has(layerOf(edge.target))) {
        report("client-reaches-server", `${rel} -> ${edge.target}`);
      }
    }

    // Every module the client reaches, however many legal hops away. The direct targets seed the set: each of them is
    // reached by definition, and the walk then adds what *they* reach.
    const reached = new Set(directTargets);
    const queue = [...directTargets];
    while (queue.length > 0) {
      const current = queue.pop();
      for (const edge of graph.get(current) ?? []) {
        if (edge.kind !== "module" || edge.target === rel || reached.has(edge.target)) continue;
        reached.add(edge.target);
        queue.push(edge.target);
      }
    }
    for (const target of reached) {
      for (const edge of graph.get(target) ?? []) {
        if (edge.kind === "node") report("client-reaches-server", `${rel} ~> ${target} -> ${edge.spec}`);
        if (edge.kind === "pkg" && isServerOnlyPackageSpecifier(edge.spec)) {
          report("client-reaches-server", `${rel} ~> ${target} -> ${edge.spec}`);
        }
      }
      if (!directTargets.has(target) && SERVER_LAYERS.has(layerOf(target))) {
        report("client-reaches-server", `${rel} ~> ${target}`);
      }
    }
  }

  return { findings, graph };
}

/** Read every authored module under `src/`, as `{ path: content }`. */
export function readSources(root) {
  const sources = {};
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(?:ts|tsx|mts|mjs)$/u.test(entry.name)) {
        sources[relative(root, full).split(sep).join("/")] = readFileSync(full, "utf8");
      }
    }
  };
  walk(join(root, "src"));
  return sources;
}

/** Run the gate as a program: the graph's size, then one line per finding, and a non-zero exit when there is any. */
function main() {
  const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
  const sources = readSources(root);
  const { findings, graph } = scanGraph(sources);
  const edges = [...graph.values()].reduce((sum, list) => sum + list.length, 0);
  const clients = Object.entries(sources).filter(([, text]) => /^\s*["']use client["'];/u.test(text)).length;
  console.log("Uno architecture graph");
  console.log(`  modules scanned: ${graph.size} · edges resolved: ${edges} · client modules: ${clients}`);
  if (findings.length === 0) {
    console.log("  result: PASS (no unresolved import, no direction violation, no cycle, no client/server leak)");
    return;
  }
  for (const finding of findings) console.log(`  FAIL ${finding.rule}: ${finding.detail}`);
  console.log(`  result: FAIL (${findings.length} finding${findings.length === 1 ? "" : "s"})`);
  process.exitCode = 1;
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();

