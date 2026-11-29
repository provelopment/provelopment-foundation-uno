/**
 * Foundation Uno — the module-extension gate (`U02`, registry inversion step 2).
 *
 * WHAT THIS PROVES. That a capability which is *not* one of the approved twenty-two can be registered by a composition,
 * authored as published JSON, validated by the real Page reader, admitted by the real serving path and rendered by the
 * real production build — and that it stops being served the moment it is disabled or no longer composed. The proof runs
 * over real HTTP and a real Chromium DOM, on the same routing, manifest and EFS authority the product already uses.
 *
 * WHAT IT DOES NOT DO. No provider, no network beyond loopback, no deployment, no permanent capability: the fixture
 * declares `extension.notice`, a reserved-namespace verification id, and the committed declarations are pinned and
 * restored byte for byte. The composition is a **build** input, so with no verification request the artifact composes
 * exactly the approved 22 and a running server has no switch that could widen that.
 *
 * THE THREE STATES, in order.
 *   1. composed          → the Page is served and the capability is drawn;
 *   2. composed+disabled → the Page is refused, and nothing is drawn;
 *   3. not composed      → the Page is refused, exactly as any unknown module is.
 *
 * FAIL-CLOSED. A refused fixture, an unclean build, a missing browser, a failed assertion or an unproven restoration is
 * a failure of this gate — never a skip and never a silent pass.
 */
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { registerHooks } from "node:module";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import { prepareUnoU03FixtureTransaction } from "./uno-u03-fixture-transaction.mjs";

// The repository's TypeScript uses extensionless relative imports; this hook resolves `.ts` for relative specifiers only,
// so this gate calls the REAL validator, planner and serving composition.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith(".") && !/\.[a-z]+$/iu.test(specifier)) {
      try {
        return nextResolve(`${specifier}.ts`, context);
      } catch {
        return nextResolve(specifier, context);
      }
    }
    return nextResolve(specifier, context);
  },
});

const HOST = "127.0.0.1";
const READY_TIMEOUT_MS = 120_000;
const BUILD_TIMEOUT_MS = 600_000;
const SHUTDOWN_TIMEOUT_MS = 10_000;
const ROOT = process.cwd();
const MANIFEST = "deployment/efs/manifest.json";
const SELECTION = "deployment/uno.config.json";
const CONTENT = "deployment/efs/content";
const TEST_BASE = "http://localhost:3000";
const ENTITY_ID = "e_7a3knkx60eacyhca7a0cr1k6e1";
const EXTENSION_ID = "extension.notice";
const EXTENSION_TEXT = "Composed verification capability";

const failures = [];
const passes = [];

/** Record one assertion. A failure is always printed; a pass never hides a failure. */
function check(name, condition, detail) {
  if (condition) {
    passes.push(name);
    process.stdout.write(`  PASS  ${name}\n`);
    return true;
  }
  const line = detail ? `${name} (${detail})` : name;
  failures.push(line);
  process.stdout.write(`  FAIL  ${line}\n`);
  return false;
}

/** The pinned local Next CLI entry point. */
function nextBinPath() {
  for (const candidate of [
    resolve(ROOT, "node_modules/next/dist/bin/next"),
    resolve(ROOT, "node_modules/next/dist/bin/next.js"),
  ]) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

/** The fixture Page: a heading, an ordinary grid, a cards grid and the verification capability. */
const FIXTURE_DOCUMENT = Object.freeze({
  version: 1,
  title: "Module extension proof",
  description: "One synthetic Page that declares a capability outside the approved twenty-two.",
  sections: [
    { id: "intro", module: "content.heading", props: { text: "Module extension proof", level: 2 } },
    {
      id: "grid",
      module: "layout.grid",
      props: { columns: 2, itemSemantics: "article" },
      children: [
        {
          id: "cell",
          module: "layout.stack",
          props: { gap: "tight" },
          children: [{ id: "cell-body", module: "content.prose", props: { text: "Authored grid cell." } }],
        },
        { id: "cell-two", module: "content.prose", props: { text: "Second authored cell." } },
      ],
    },
    {
      id: "cards",
      module: "layout.grid",
      props: { cards: [{ title: "Owned card", body: "Cards content stays its own." }], columns: 2 },
    },
    { id: "notice", module: EXTENSION_ID, props: { text: EXTENSION_TEXT, tone: "accent" } },
  ],
});

/** The fixture Home Page every Site must declare, kept deliberately plain. */
const FIXTURE_HOME = Object.freeze({
  version: 1,
  title: "Extension fixture",
  description: "The Home Page the publication inputs require.",
  sections: [{ id: "intro", module: "content.heading", props: { text: "Extension fixture", level: 2 } }],
});

/** The fixture manifest: one Entity, one selected Site, one published synthetic Page. */
function fixtureManifest() {
  return {
    entities: [
      {
        id: ENTITY_ID,
        facets: [
          {
            id: "foundation",
            sites: [
              {
                id: "main",
                locales: { supportedLocales: ["en-001"], defaultLocale: "en-001" },
                pages: [
                  {
                    id: "home",
                    route: ["home"],
                    publication: "published",
                    representations: [
                      {
                        locale: "en-001",
                        sources: [{ kind: "json", path: `${CONTENT}/module-extension-home.en-001.json` }],
                      },
                    ],
                  },
                  {
                    id: "extension",
                    route: ["extension"],
                    publication: "published",
                    representations: [
                      {
                        locale: "en-001",
                        sources: [{ kind: "json", path: `${CONTENT}/module-extension.en-001.json` }],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
}

/** The fixture selection: a test-only canonical base and the selected Site. */
function fixtureSelection() {
  return {
    version: 1,
    entityId: ENTITY_ID,
    selectedSite: { facetId: "foundation", siteId: "main" },
    languagePreferences: { en: "en-001" },
    base: { canonical: TEST_BASE, aliases: [] },
  };
}

/** The fixture plan the transaction installs, and the sources it creates exclusively. */
function fixturePlan(baseline) {
  return {
    declarations: [MANIFEST, SELECTION].map((path) => ({ path, digest: baseline.get(path) })),
    replacements: [
      { path: MANIFEST, bytes: Buffer.from(`${JSON.stringify(fixtureManifest(), null, 2)}\n`, "utf8") },
      { path: SELECTION, bytes: Buffer.from(`${JSON.stringify(fixtureSelection(), null, 2)}\n`, "utf8") },
    ],
    fixtureSources: [
      {
        path: `${CONTENT}/module-extension-home.en-001.json`,
        bytes: Buffer.from(`${JSON.stringify(FIXTURE_HOME, null, 2)}
`, "utf8"),
      },
      {
        path: `${CONTENT}/module-extension.en-001.json`,
        bytes: Buffer.from(`${JSON.stringify(FIXTURE_DOCUMENT, null, 2)}
`, "utf8"),
      },
    ],
  };
}

/** An ephemeral loopback port, chosen and released by the OS. */
async function freeLoopbackPort() {
  return new Promise((resolvePort, rejectPort) => {
    const probe = createServer();
    probe.once("error", rejectPort);
    probe.listen(0, HOST, () => {
      const address = probe.address();
      const port = typeof address === "object" && address !== null ? address.port : 0;
      probe.close(() => resolvePort(port));
    });
  });
}

/** Run one child to completion, capturing its output. */
function runChild(args, timeout, environment = {}) {
  return new Promise((resolveChild) => {
    const child = spawn(process.execPath, args, {
      cwd: ROOT,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      env: { ...process.env, NODE_ENV: "production", ...environment },
    });
    let output = "";
    child.stdout.on("data", (chunk) => (output += String(chunk)));
    child.stderr.on("data", (chunk) => (output += String(chunk)));
    const timer = setTimeout(() => {
      child.kill();
      resolveChild({ code: -1, output });
    }, timeout);
    child.on("close", (code) => {
      clearTimeout(timer);
      resolveChild({ code: code ?? -1, output });
    });
  });
}

/** Start one production server with the given extension environment, and wait for loopback readiness. */
async function startServer(nextBin, environment) {
  const port = await freeLoopbackPort();
  const base = `http://${HOST}:${port}`;
  const child = spawn(process.execPath, [nextBin, "start", "-H", HOST, "-p", String(port)], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NODE_ENV: "production", ...environment },
    windowsHide: true,
  });
  let output = "";
  child.stdout.on("data", (chunk) => (output += String(chunk)));
  child.stderr.on("data", (chunk) => (output += String(chunk)));
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null) break;
    try {
      await request(`${base}/en-001/extension`);
      break;
    } catch {
      await delay(250);
    }
  }
  return { child, base, output: () => output };
}

/** Stop one server and wait for it to exit. */
async function stopServer(server) {
  if (server === null) return;
  if (server.child.exitCode === null && server.child.signalCode === null) {
    server.child.kill();
    const deadline = Date.now() + SHUTDOWN_TIMEOUT_MS;
    while (Date.now() < deadline && server.child.exitCode === null && server.child.signalCode === null) {
      await delay(100);
    }
  }
}

/** One loopback request, with the body. */
async function request(url) {
  const response = await fetch(url, {
    redirect: "manual",
    signal: AbortSignal.timeout(15_000),
    headers: { "user-agent": "uno-module-extension-gate/1.0" },
  });
  return { status: response.status, body: await response.text() };
}

/** The committed `deployment` tree must be untouched before and after this gate. */
function deploymentStatus() {
  const result = spawnSync(
    "git",
    ["--no-optional-locks", "status", "--porcelain=v1", "--untracked-files=all", "--", "deployment"],
    { cwd: ROOT, encoding: "utf8" },
  );
  return (result.stdout ?? "").trim();
}

/**
 * The two verification artifacts this gate builds, in order.
 *
 * The composition is decided **at build time** — `next.config.ts` inlines it — so a running server has no switch that could
 * widen its vocabulary. Each phase therefore starts from a clean build of the same production entry point.
 */
const COMPOSED_PHASES = Object.freeze([
  Object.freeze({
    label: "composed",
    build: Object.freeze({ UNO_VERIFICATION_EXTENSIONS: EXTENSION_ID }),
    served: true,
  }),
  Object.freeze({
    label: "composed and disabled",
    build: Object.freeze({
      UNO_VERIFICATION_EXTENSIONS: EXTENSION_ID,
      UNO_VERIFICATION_DISABLED: EXTENSION_ID,
    }),
    served: false,
  }),
]);

/** Build one artifact of the verification composition, and refuse a dirty build. */
async function buildArtifact(nextBin, environment) {
  rmSync(resolve(ROOT, ".next"), { recursive: true, force: true });
  const build = await runChild([nextBin, "build"], BUILD_TIMEOUT_MS, environment);
  if (!check("the production build succeeds", build.code === 0, `exit ${build.code}`)) {
    process.stderr.write(build.output.slice(-4000));
    return false;
  }
  return check(
    "the production build prints no build error",
    !/Failed to compile|Build error occurred/u.test(build.output),
    build.output.slice(-2000),
  );
}

/** Assert one composition state over HTTP, and in Chromium when it is served. */
async function assertState(server, state) {
  const page = await request(`${server.base}/en-001/extension`);
  if (state.served) {
    check(`HTTP (${state.label}) the Page is served`, page.status === 200, `status ${page.status}`);
    check(
      `HTTP (${state.label}) the served markup draws the capability`,
      page.body.includes("uno-extension-notice") && page.body.includes(EXTENSION_TEXT),
    );
    check(
      `HTTP (${state.label}) the served markup keeps the migrated grids`,
      page.body.includes('data-uno-columns="2"') && page.body.includes("uno-json-card"),
    );
    await assertInBrowser(server.base);
    return;
  }
  check(
    `HTTP (${state.label}) the Page is refused rather than served without its capability`,
    page.status !== 200,
    `status ${page.status}`,
  );
  check(
    `HTTP (${state.label}) no partial Page reaches the visitor`,
    !page.body.includes(EXTENSION_TEXT) && !page.body.includes("uno-extension-notice"),
  );
}

/** Prove the rendered Page in a real Chromium DOM: the capability is drawn, and only it. */
async function assertInBrowser(base) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const consoleErrors = [];
    const pageErrors = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    page.on("pageerror", (error) => pageErrors.push(String(error)));
    const response = await page.goto(`${base}/en-001/extension`, { waitUntil: "domcontentloaded", timeout: 30_000 });
    check("BROWSER the fixture Page responds 200", response !== null && response.status() === 200);

    const dom = await page.evaluate((expected) => {
      const notice = document.querySelector("#notice");
      const grid = document.querySelector("#grid");
      return {
        text: notice?.textContent ?? null,
        tag: notice?.tagName ?? null,
        tone: notice?.getAttribute("data-uno-tone") ?? null,
        className: notice?.getAttribute("class") ?? null,
        expected,
        columns: grid?.getAttribute("data-uno-columns") ?? null,
        semantics: grid?.getAttribute("data-uno-item-semantics") ?? null,
        articles: grid?.querySelectorAll("article").length ?? -1,
        cards: document.querySelectorAll("#cards .uno-json-card").length,
        mains: document.querySelectorAll("main").length,
        h1s: document.querySelectorAll("h1").length,
      };
    }, EXTENSION_TEXT);

    check(
      "BROWSER the extension capability is drawn as its own inert element",
      dom.tag === "P" && dom.className === "uno-extension-notice" && dom.tone === "accent" && dom.text === dom.expected,
      JSON.stringify({ tag: dom.tag, tone: dom.tone, text: dom.text }),
    );
    check(
      "BROWSER the migrated grid keeps its authored presentation beside the capability",
      dom.columns === "2" && dom.semantics === "article" && dom.articles === 2 && dom.cards === 1,
      JSON.stringify({ columns: dom.columns, semantics: dom.semantics, articles: dom.articles, cards: dom.cards }),
    );
    check("BROWSER the Page keeps one main and one h1", dom.mains === 1 && dom.h1s === 1, JSON.stringify(dom));
    check("BROWSER the Page logs no console error", consoleErrors.length === 0, consoleErrors.slice(0, 2).join(" | "));
    check("BROWSER the Page throws no uncaught error", pageErrors.length === 0, pageErrors.slice(0, 2).join(" | "));
  } finally {
    await browser.close();
  }
}

/** The gate itself. */
async function main() {
  process.stdout.write("verify-u04-module-extension: a capability outside the approved 22 over the real Page path\n");
  const nextBin = nextBinPath();
  if (nextBin === null) {
    process.stderr.write("verify-u04-module-extension: FAILED - the pinned local Next CLI was not found.\n");
    return 1;
  }
  if (!existsSync(resolve(ROOT, "package.json"))) {
    process.stderr.write("verify-u04-module-extension: FAILED - run this gate from the Uno checkout root.\n");
    return 1;
  }

  mkdirSync(resolve(ROOT, ".temp"), { recursive: true });
  const before = deploymentStatus();
  check("the committed deployment tree is clean before the gate", before === "", before.slice(0, 200));

  // The fixture is validated in process first, so a refused fixture never reaches a build.
  const { composeUnoPageExtensions } = await import("../src/composition/uno-page-extensions.ts");
  const { readUnoPageDocument } = await import("../src/core/page-document.ts");
  const { pageCapabilityFor } = await import("../src/core/modules/page-capabilities.ts");
  check(
    "the extension id is refused before any composition request",
    readUnoPageDocument(FIXTURE_DOCUMENT).accepted === false,
  );
  composeUnoPageExtensions(EXTENSION_ID);
  check("the extension id is admitted once the composition requests it", pageCapabilityFor(EXTENSION_ID) !== undefined);
  const validated = readUnoPageDocument(FIXTURE_DOCUMENT);
  check(
    "the fixture Page validates with the extension composed",
    validated.accepted === true,
    validated.accepted ? "" : validated.reason,
  );

  let transaction = null;
  let server = null;
  try {
    transaction = await prepareUnoU03FixtureTransaction({
      root: ROOT,
      ...fixturePlan(captureDeclarations()),
      scratchRoot: resolve(ROOT, ".temp"),
    });
    if (transaction.status !== "armed") {
      for (const reason of transaction.reasons) check(`the fixture transaction refuses (${reason})`, false, reason);
      return 1;
    }
    const installed = await transaction.install();
    if (!check("the fixture installs without a write failure", installed.ok === true, installed.cause ?? "")) return 1;

    for (const phase of COMPOSED_PHASES) {
      if (!(await buildArtifact(nextBin, phase.build))) return 1;
      server = await startServer(nextBin, {});
      await assertState(server, phase);
      await stopServer(server);
      server = null;
    }
    return failures.length === 0 ? 0 : 1;
  } finally {
    await stopServer(server);
    if (transaction !== null && transaction.status === "armed") {
      const restored = await transaction.restore();
      check("the committed declarations are restored", restored.ok === true, (restored.reasons ?? []).join(" | "));
      if (restored.ok) await transaction.dispose();
    }
    const after = deploymentStatus();
    check("the committed deployment tree is clean after the gate", after === before, after.slice(0, 200));
    // The committed declarations and the committed composition are rebuilt, then proved to refuse the capability.
    if (await buildArtifact(nextBin, {})) {
      const committed = await startServer(nextBin, {});
      await assertState(committed, { label: "not composed", served: false });
      await stopServer(committed);
    }
    process.stdout.write(
      `\nverify-u04-module-extension: ${passes.length} passed, ${failures.length} failed\n` +
        failures.map((failure) => `  failed: ${failure}\n`).join(""),
    );
  }
}

/** The declaration digests the transaction pins, captured from reality rather than a constant. */
function captureDeclarations() {
  const digests = new Map();
  for (const path of [MANIFEST, SELECTION]) {
    digests.set(path, createHash("sha256").update(readFileSync(resolve(ROOT, path))).digest("hex"));
  }
  return digests;
}

const outcome = await main();
process.exitCode = outcome;
