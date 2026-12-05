/**
 * Foundation Uno — the whole-tree architecture graph's own contract (`A1.2`).
 *
 * WHAT THIS PROVES. `scripts/uno-architecture-graph.mjs` is only worth its PASS if it refuses the shapes it claims to refuse. Each case below
 * hands the scanner a small synthetic source map that contains exactly one violation and asserts the rule that catches it — so the gate cannot
 * become a scanner that always answers PASS. The last case runs the scanner over the real tree, which is the claim the gate makes in CI.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { scanGraph, readSources, layerOf, specifiersOf, stripComments } from "../../scripts/uno-architecture-graph.mjs";

/** The rules one synthetic tree produces. */
function rulesFor(sources) {
  return scanGraph(sources).findings.map((finding) => finding.rule).sort();
}

test("a kernel module may not reach an adapter", () => {
  assert.deepEqual(
    rulesFor({
      "src/core/thing.ts": 'import { read } from "../adapters/io/reader";',
      "src/adapters/io/reader.ts": "export const read = 1;",
    }),
    ["layer-direction"],
  );
});

test("a kernel module may not reach a builtin or the framework", () => {
  assert.deepEqual(rulesFor({ "src/core/thing.ts": 'import { readFileSync } from "node:fs";' }), ["pure-layer-node-builtin"]);
  assert.deepEqual(rulesFor({ "src/core/thing.ts": 'import { headers } from "next/headers";' }), ["framework-outside-its-layers"]);
});

test("a use case may not reach the app, an adapter or a builtin", () => {
  assert.deepEqual(
    rulesFor({
      "src/application/use.ts": 'import { page } from "../app/page";',
      "src/app/page.ts": "export const page = 1;",
    }),
    ["layer-direction"],
  );
  assert.deepEqual(rulesFor({ "src/application/use.ts": 'import { join } from "node:path";' }), ["pure-layer-node-builtin"]);
});

test("the incorporated pure module may not reach outward, and nothing but use cases may reach it", () => {
  assert.deepEqual(
    rulesFor({
      "src/connect/mod.ts": 'import { thing } from "../adapters/x";',
      "src/adapters/x.ts": "export const thing = 1;",
    }),
    ["layer-direction"],
  );
  // The kernel is innermost: it may not depend on the incorporated module either.
  assert.deepEqual(
    rulesFor({
      "src/core/kernel.ts": 'import { identifier } from "../connect/identifier";',
      "src/connect/identifier.ts": "export const identifier = 1;",
    }),
    ["layer-direction"],
  );
});

test("a cycle is refused, including one closed through a barrel", () => {
  assert.deepEqual(
    rulesFor({
      "src/core/a.ts": 'import { b } from "./b";',
      "src/core/b.ts": 'import { a } from "./a";',
    }),
    ["import-cycle"],
  );
  assert.deepEqual(
    rulesFor({
      "src/application/a.ts": 'import { b } from "./index";',
      "src/application/index.ts": 'export * from "./b";',
      "src/application/b.ts": 'import { a } from "./a";',
    }),
    ["import-cycle"],
  );
});

test("a client module may not reach the server", () => {
  // A client module is a component, and a component may see neither an adapter nor a builtin. Both rules fire on the direct case, which is the
  // honest result: the direction rule refuses the edge and the client rule names why it is worse than an ordinary direction mistake.
  assert.deepEqual(
    rulesFor({
      "src/components/island.tsx": '"use client";\nimport { read } from "../adapters/io/reader";',
      "src/adapters/io/reader.ts": "export const read = 1;",
    }),
    ["client-reaches-server", "layer-direction"],
  );
  assert.deepEqual(
    rulesFor({ "src/components/island.tsx": '"use client";\nimport { randomUUID } from "node:crypto";' }),
    ["client-reaches-server"],
  );
});

test("an inward-owned port sees only the inner layers", () => {
  assert.deepEqual(
    rulesFor({
      "src/core/ports/port.ts": 'import type { X } from "../../adapters/thing";',
      "src/adapters/thing.ts": "export type X = 1;",
    }),
    ["layer-direction", "port-not-inward"],
  );
});

test("a broken relative specifier is reported rather than dropped", () => {
  assert.deepEqual(rulesFor({ "src/core/thing.ts": 'import { gone } from "./not-here";' }), ["import-unresolved"]);
});

test("a stylesheet is a build input, not a module edge", () => {
  assert.deepEqual(rulesFor({ "src/app/(demo)/layout.tsx": 'import "./globals.css";' }), []);
});

test("the framework edge is allowed exactly where a framework may speak", () => {
  // The root responder and the app tree may; a configuration module may not.
  assert.deepEqual(
    rulesFor({
      "src/proxy.ts": 'import { NextResponse } from "next/server";\nimport { x } from "./config/x";',
      "src/config/x.ts": "export const x = 1;",
    }),
    [],
  );
  assert.deepEqual(rulesFor({ "src/config/x.ts": 'import { NextResponse } from "next/server";' }), [
    "framework-outside-its-layers",
  ]);
  assert.deepEqual(rulesFor({ "src/components/ui.tsx": 'import Image from "next/image";' }), []);
});

test("comments and prose are never read as imports", () => {
  const source = '/**\n * Example: `import { x } from "next/server";` and from "nowhere".\n */\nexport const y = 1;\n';
  assert.deepEqual(specifiersOf(source), []);
  assert.equal(stripComments(source).includes("next/server"), false);
});

test("a client module may not reach a server terminal through a permitted intermediate", () => {
  // `app` may import `app`, so no direction rule fires: only the closure can see the builtin.
  assert.deepEqual(
    rulesFor({
      "src/app/helper.ts": 'import { readFileSync } from "node:fs";\nexport const helper = readFileSync;\n',
      "src/app/client.tsx": '"use client";\nimport { helper } from "./helper";\nexport const c = helper;\n',
    }),
    ["client-reaches-server"],
  );
  // The bare spelling is the same module.
  assert.deepEqual(
    rulesFor({
      "src/components/helper.ts": 'import { join } from "path";\nexport const helper = join;\n',
      "src/components/client.tsx": '"use client";\nimport { helper } from "./helper";\nexport const c = helper;\n',
    }),
    ["client-reaches-server"],
  );
  // A recognised server-only package, reached through a second permitted hop.
  assert.deepEqual(
    rulesFor({
      "src/components/middle.ts": 'import { cookies } from "next/headers";\nexport const middle = cookies;\n',
      "src/app/helper.ts": 'import { middle } from "../components/middle";\nexport const helper = middle;\n',
      "src/app/client.tsx": '"use client";\nimport { helper } from "./helper";\nexport const c = helper;\n',
    }),
    ["client-reaches-server"],
  );
});

test("a browser-safe intermediate keeps a client clean", () => {
  assert.deepEqual(
    rulesFor({
      "src/components/helper.tsx": 'import Image from "next/image";\nexport const helper = Image;\n',
      "src/components/client.tsx": '"use client";\nimport { helper } from "./helper";\nexport const c = helper;\n',
    }),
    [],
  );
});

test("the layers of the real tree are the ones this gate measures", () => {
  assert.equal(layerOf("src/core/x.ts"), "core");
  assert.equal(layerOf("src/connect/identifier.ts"), "connect");
  assert.equal(layerOf("src/application/x.ts"), "application");
  assert.equal(layerOf("src/adapters/x.ts"), "adapters");
  assert.equal(layerOf("src/composition/x.ts"), "composition");
  assert.equal(layerOf("src/config/x.ts"), "config");
  assert.equal(layerOf("src/components/x.tsx"), "components");
  assert.equal(layerOf("src/app/(site)/[...segments]/page.tsx"), "app");
  assert.equal(layerOf("src/proxy.ts"), "root");
});

test("the authored tree contains no violation at all", () => {
  const sources = readSources(process.cwd());
  assert.ok(Object.keys(sources).length > 150, "the scanner must scan the authored tree, not a sample");
  assert.deepEqual(scanGraph(sources).findings, []);
});

// `R-A2 residual`. The two scanners used to split the problem between them: one understood a multiline import but resolved no
// alias, the other resolved the alias but stopped reading at the first line break. Each test below is that combination, so a
// future regression in either half fails here rather than in the wild.
test("a multiline import is read, not truncated at its first line break", () => {
  assert.deepEqual(specifiersOf('import {\n  read,\n} from "../../adapters/io/reader";\n'), ["../../adapters/io/reader"]);
  assert.deepEqual(
    rulesFor({
      "src/core/thing.ts": 'import {\n  read,\n} from "../adapters/io/reader";\nexport const thing = read;\n',
      "src/adapters/io/reader.ts": "export const read = 1;",
    }),
    ["layer-direction"],
  );
});

test("an aliased import is resolved to the file it names", () => {
  assert.deepEqual(
    rulesFor({
      "src/core/thing.ts": 'import { read } from "@/adapters/io/reader";\nexport const thing = read;\n',
      "src/adapters/io/reader.ts": "export const read = 1;",
    }),
    ["layer-direction"],
  );
});

test("a multiline aliased import from the core is refused — the combination that escaped both scanners", () => {
  assert.deepEqual(
    rulesFor({
      "src/core/thing.ts": 'import {\n  read,\n} from "@/adapters/io/reader";\nexport const thing = read;\n',
      "src/adapters/io/reader.ts": "export const read = 1;",
    }),
    ["layer-direction"],
  );
});

test("a bare builtin is the same module as its prefixed spelling", () => {
  assert.deepEqual(rulesFor({ "src/core/thing.ts": 'import { readFileSync } from "fs";' }), ["pure-layer-node-builtin"]);
  assert.deepEqual(specifiersOf('import { readFileSync } from "node:fs/promises";'), ["node:fs/promises"]);
});

// `A-01`. The scanner previously carried its own list of bare builtin names, so the runtime's actual vocabulary — a
// deprecated builtin, the prefixed-only entries and every valid subpath — could be reached from a pure layer and be
// reported clean. These cases name the four kinds of omission, one assertion each.
test("the runtime's authoritative builtin classification is what the scanner uses", () => {
  assert.deepEqual(rulesFor({ "src/core/thing.ts": 'import { create } from "domain";' }), ["pure-layer-node-builtin"]);
  assert.deepEqual(rulesFor({ "src/core/thing.ts": 'import { test } from "node:test";' }), ["pure-layer-node-builtin"]);
  assert.deepEqual(rulesFor({ "src/core/thing.ts": 'import { strict } from "assert/strict";' }), [
    "pure-layer-node-builtin",
  ]);
  assert.deepEqual(rulesFor({ "src/core/thing.ts": 'import { pathToFileURL } from "node:url";' }), [
    "pure-layer-node-builtin",
  ]);
});

test("a builtin-shaped package name is not a builtin", () => {
  // `test` and `test/reporters` are packages, not builtins: only the prefixed `node:test` is one. A dependency named
  // like a builtin must not be refused, and `next/image` stays browser-safe.
  assert.deepEqual(rulesFor({ "src/core/thing.ts": 'import x from "test/reporters";' }), []);
  assert.deepEqual(rulesFor({ "src/core/thing.ts": 'import x from "test";' }), []);
  assert.deepEqual(rulesFor({ "src/core/thing.ts": 'import Image from "next/image";' }), [
    "framework-outside-its-layers",
  ]);
});

test("a prefixed-only builtin is found through a permitted intermediate", () => {
  assert.deepEqual(
    rulesFor({
      "src/components/hop-reporter.ts": 'import { spec } from "node:test/reporters";\nexport const rep = spec;\n',
      "src/app/client.tsx": '"use client";\nimport { rep } from "../components/hop-reporter";\nexport const c = rep;\n',
    }),
    ["client-reaches-server"],
  );
});

test("a client module reaching an adapter through one intermediate module is still a leak", () => {
  // The intermediate is a legal one: `app` may import an adapter, `app` may import `app`, so no direction rule fires. The
  // only finding possible is the transitive client/server leak, which is exactly what this case isolates.
  assert.deepEqual(
    rulesFor({
      "src/app/helper.ts": 'import { read } from "../adapters/io/reader";\nexport const helper = read;\n',
      "src/adapters/io/reader.ts": "export const read = 1;",
      "src/app/client.tsx": '"use client";\nimport { helper } from "./helper";\nexport const c = helper;\n',
    }),
    ["client-reaches-server"],
  );
});

