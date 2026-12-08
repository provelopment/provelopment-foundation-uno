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
import { request as httpRequest } from "node:http";
import { registerHooks } from "node:module";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import {
  armUnoFixtureInterruptionGuard,
  fixtureResidue,
  prepareUnoU03FixtureTransaction,
} from "./uno-u03-fixture-transaction.mjs";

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

/**
 * The control Page: approved modules only, declared by the *same* manifest, in the same Site, under the same route
 * prefix, and kept installed for every phase of the gate.
 *
 * It is what makes a refusal attributable. The earlier gate proved "not composed" only after the declarations had been
 * restored, so `/en-001/extension` was a 404 because the Page no longer existed — a missing Page, not a withdrawn
 * capability. With this Page served 200 in the same build, in the same manifest and under the same prefix, a refusal of
 * the capability Page can only be the capability's own admission decision.
 */
const CONTROL_TEXT = "Control Page with approved modules only";
const FIXTURE_CONTROL = Object.freeze({
  version: 1,
  title: "Extension control",
  description: "A Page declaring only approved modules, held constant while the capability is withdrawn.",
  sections: [{ id: "intro", module: "content.heading", props: { text: CONTROL_TEXT, level: 2 } }],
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
                  {
                    id: "extension-control",
                    route: ["extension-control"],
                    publication: "published",
                    representations: [
                      {
                        locale: "en-001",
                        sources: [{ kind: "json", path: `${CONTENT}/module-extension-control.en-001.json` }],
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
      {
        path: `${CONTENT}/module-extension-control.en-001.json`,
        bytes: Buffer.from(`${JSON.stringify(FIXTURE_CONTROL, null, 2)}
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

/**
 * The verification-composition settings a phase may set, and the rule that a phase gets **only** its own (`IC1.3`).
 *
 * WHAT WAS WRONG. Each phase was spawned with `{ ...process.env, NODE_ENV, ...environment }`, so a parent process that
 * happened to carry `UNO_VERIFICATION_EXTENSIONS` would silently compose the extension into the phase that is supposed to
 * prove an *uncomposed* build refuses it. The refusal check would then have been observing a composed artifact and
 * calling it a capability refusal. Phase isolation is therefore part of the proof: these two names are removed from the
 * inherited environment before a phase's own values are applied, so "not composed" means not composed by anything.
 */
const VERIFICATION_COMPOSITION_NAMES = Object.freeze(["UNO_VERIFICATION_EXTENSIONS", "UNO_VERIFICATION_DISABLED"]);

/** The environment one build or server phase receives: the parent's, minus every composition setting, plus its own. */
function phaseEnvironment(environment = {}, parent = process.env) {
  const inherited = { ...parent };
  for (const name of VERIFICATION_COMPOSITION_NAMES) delete inherited[name];
  return { ...inherited, NODE_ENV: "production", ...environment };
}

/** Run one child to completion, capturing its output. */
function runChild(args, timeout, environment = {}) {
  return new Promise((resolveChild) => {
    const child = spawn(process.execPath, args, {
      cwd: ROOT,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      env: phaseEnvironment(environment),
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
    env: phaseEnvironment(environment),
    windowsHide: true,
  });
  let output = "";
  child.stdout.on("data", (chunk) => (output += String(chunk)));
  child.stderr.on("data", (chunk) => (output += String(chunk)));
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null) break;
    try {
      await request(`${base}/en-001/extension`, declaredRequestHost());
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

/**
 * One loopback request, with the body and the two headers a refusal must not carry.
 *
 * WHY THIS DOES NOT USE `fetch`. A version-2 declaration binds an origin per Site, and the serving boundary refuses a request
 * whose `Host` no binding declares — correctly, because an undeclared authority is not one this installation answers for. The
 * `Host` header is exactly what a gate must therefore control, and `fetch` cannot set it: the WHATWG fetch standard makes `Host`
 * a forbidden header, so a request "with" `Host: uno-starter.example` still leaves as `127.0.0.1:<port>` and the gate observes a
 * genuine 404 for a Page that is published. `node:http` sends the header it is given, so the request this gate makes is the request
 * a visitor to that Host would make. This is a harness defect, not a product one: the fixture phases passed because a version-1
 * declaration binds no origins to check.
 */
function request(url, host = null) {
  const target = new URL(url);
  return new Promise((done, fail) => {
    const headers = { "user-agent": "uno-module-extension-gate/1.0" };
    if (host !== null) headers.host = host;
    const outgoing = httpRequest(
      {
        protocol: target.protocol,
        hostname: target.hostname,
        port: target.port,
        path: `${target.pathname}${target.search}`,
        method: "GET",
        headers,
        timeout: 15_000,
        agent: false,
      },
      (response) => {
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => (body += chunk));
        response.on("end", () =>
          done({
            status: response.statusCode ?? 0,
            body,
            // `null` rather than `undefined` for an absent header: the checks in this gate compare against `null`, which is what
            // the previous fetch-based request produced, and a shape change would turn a real refusal into a false failure.
            location: response.headers.location ?? null,
            contentType: response.headers["content-type"] ?? null,
            cacheControl: response.headers["cache-control"] ?? null,
          }),
        );
      },
    );
    outgoing.on("timeout", () => outgoing.destroy(new Error("timeout")));
    outgoing.on("error", fail);
    outgoing.end();
  });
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
 * The one authored Page and one control Page every phase requests.
 *
 * Held as data, and carried *by* each phase, so "the same authored Page at the same route across phases" (`IC1.3`) is a
 * property of the plan rather than a coincidence of three hand-written call sites that could drift apart.
 */
const PHASE_ROUTES = Object.freeze({
  page: "/en-001/extension",
  control: "/en-001/extension-control",
});

/**
 * The three verification artifacts this gate builds, in order.
 *
 * The composition is decided **at build time** — `next.config.ts` inlines it — so a running server has no switch that could
 * widen its vocabulary. Each phase therefore starts from a clean build of the same production entry point, and every phase
 * names the same authored Page and the same control Page.
 */
const COMPOSED_PHASES = Object.freeze([
  Object.freeze({
    label: "composed",
    routes: Object.freeze({ page: PHASE_ROUTES.page, control: PHASE_ROUTES.control }),
    build: Object.freeze({ UNO_VERIFICATION_EXTENSIONS: EXTENSION_ID }),
    served: true,
  }),
  Object.freeze({
    label: "composed and disabled",
    routes: Object.freeze({ page: PHASE_ROUTES.page, control: PHASE_ROUTES.control }),
    build: Object.freeze({
      UNO_VERIFICATION_EXTENSIONS: EXTENSION_ID,
      UNO_VERIFICATION_DISABLED: EXTENSION_ID,
    }),
    served: false,
  }),
  // `IC1.3`: the uncomposed phase is declared with the other two, so its refusal is measured against the same Page and the
  // same route as the composed state that served it.
  Object.freeze({
    label: "not composed",
    routes: Object.freeze({ page: PHASE_ROUTES.page, control: PHASE_ROUTES.control }),
    build: Object.freeze({}),
    served: false,
  }),
]);

/** True when every phase names the same authored Page and control Page, and exactly one phase serves it. */
function phasesShareOneRoute(phases) {
  return (
    phases.length >= 3 &&
    phases.every(
      (phase) => phase.routes.page === PHASE_ROUTES.page && phase.routes.control === PHASE_ROUTES.control,
    ) &&
    phases.filter((phase) => phase.served === true).length === 1 &&
    phases.filter((phase) => phase.served !== true).length >= 2
  );
}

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
  // The control Page first. Same manifest, same Site, same `/en-001/` prefix, same build: if it answers 200 the fixture's
  // routing and EFS are live, so whatever happens to the capability Page is the capability's own decision.
  const host = declaredRequestHost();
  const control = await request(`${server.base}${state.routes.control}`, host);
  check(
    `HTTP (${state.label}) the approved-module control Page is served`,
    control.status === 200 && control.body.includes(CONTROL_TEXT),
    `status ${control.status}`,
  );

  const page = await request(`${server.base}${state.routes.page}`, host);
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
  // `IC1.3`: the refusal must be the **intended governed refusal**, not merely "something other than 200". A 500 from a
  // broken composition, a 307 from a redirect, a page-shaped 404 from a missing route and the approved 404 document are four
  // different outcomes, and only the last one is the capability's own decision. The expected document comes from product
  // source, so this gate cannot drift from the copy the responder actually answers with.
  const { UNO_APPROVED_404_HTML, UNO_APPROVED_404_HEADERS } = await import("../src/config/uno-not-found-response.ts");
  check(
    `HTTP (${state.label}) the Page is refused with the approved 404 status`,
    page.status === 404,
    `status ${page.status}`,
  );
  check(
    `HTTP (${state.label}) the refusal is not an unrelated internal error`,
    page.status < 500,
    `status ${page.status}`,
  );
  check(
    `HTTP (${state.label}) the refusal is not an unrelated redirect`,
    !(page.status >= 300 && page.status < 400) && page.location === null,
    `status ${page.status} location ${page.location}`,
  );
  check(
    `HTTP (${state.label}) the refusal body is exactly the approved document`,
    page.body === UNO_APPROVED_404_HTML,
    `${page.body.length} chars vs ${UNO_APPROVED_404_HTML.length}`,
  );
  check(
    `HTTP (${state.label}) the refusal carries the approved headers`,
    page.contentType === UNO_APPROVED_404_HEADERS["content-type"] &&
      page.cacheControl === UNO_APPROVED_404_HEADERS["cache-control"],
    `content-type ${page.contentType} cache-control ${page.cacheControl}`,
  );
  check(
    `HTTP (${state.label}) no partial Page reaches the visitor`,
    !page.body.includes(EXTENSION_TEXT) &&
      !page.body.includes("uno-extension-notice") &&
      !page.body.includes("Module extension proof") &&
      !page.body.includes(CONTROL_TEXT),
  );
}

/**
 * The committed installation, after the fixture's declarations have been restored.
 *
 * This is *declaration restoration*, not the capability-removal proof — that one is carried above, with the Page and its
 * route held constant. Here the claim is the narrower one the state can actually support: the starter serves again and the
 * synthetic route is gone with the manifest that declared it.
 */
/**
 * A refusal reason as a check label a reader can act on.
 *
 * A refused transaction is not one finding among many: `fixture:pre-existing:<path>` means the tree already holds a generated
 * fixture source, so the previous run was interrupted or its residue was committed. Reporting that as "the transaction refuses"
 * made it read like an expected refusal, which is how it survived a green-looking summary.
 */
function fixtureRefusalLabel(reason) {
  if (reason.startsWith("fixture:pre-existing:")) {
    return `the deployment content root holds no leftover fixture source (${reason.slice("fixture:pre-existing:".length)})`;
  }
  return `the fixture transaction refuses (${reason})`;
}

/**
 * The `Host` the currently installed declaration answers for.
 *
 * Version 2 binds one origin per Site and refuses any other authority; version 1 names one canonical base. Both are read here
 * rather than hard-coded, so the gate follows whatever declaration is installed — the fixture's during a fixture phase, the
 * committed one afterwards — instead of assuming the address the process happens to listen on.
 */
function declaredRequestHost() {
  const selection = JSON.parse(readFileSync(resolve(ROOT, SELECTION), "utf8"));
  if (typeof selection?.base?.canonical === "string" && selection.base.canonical.length > 0) {
    return new URL(selection.base.canonical).host;
  }
  const entry = selection?.default ?? (Array.isArray(selection?.sites) ? selection.sites[0] : undefined);
  const binding = Array.isArray(selection?.sites)
    ? selection.sites.find(
        (candidate) => candidate?.facetId === entry?.facetId && candidate?.siteId === entry?.siteId,
      )
    : undefined;
  const origin = typeof binding?.origin === "string" ? binding.origin : "";
  if (origin.length === 0) throw new Error("the declaration names no origin for its entry Site");
  return new URL(origin).host;
}

/** The committed starter Home, at the authority the committed declaration declares. */
async function assertCommitted(server) {
  const host = declaredRequestHost();
  const home = await request(`${server.base}/en-001`, host);
  check("HTTP (committed) the committed starter Home Page is served", home.status === 200, `status ${home.status}`);
  const root = await request(`${server.base}/`, host);
  check("HTTP (committed) the committed entry root is served", root.status === 200, `status ${root.status}`);
  const fixture = await request(`${server.base}/en-001/extension`, host);
  check(
    "HTTP (committed) the fixture route is gone with the restored declarations",
    fixture.status === 404,
    `status ${fixture.status}`,
  );
  check("HTTP (committed) the withdrawn capability is never drawn", !fixture.body.includes(EXTENSION_TEXT));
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

/**
 * Run the gate body and its final checks, and derive the exit status from the **whole** record.
 *
 * The earlier version returned from inside `try`, so a failure recorded by the `finally` block — restoration, the clean-tree
 * check, the final build — was printed after an exit status had already been decided. A printed FAIL that cannot fail the
 * build is decoration. The status is now computed only after every final check has run.
 */
async function runWithFinalChecks(body, finalChecks) {
  let bodyCode = 0;
  try {
    bodyCode = await body();
  } finally {
    await finalChecks();
  }
  return bodyCode === 0 && failures.length === 0 ? 0 : 1;
}

/** The gate body: the in-process lifecycle, the fixture, the two composed phases and the uncomposed refusal. */
async function gateBody(nextBin, before) {
  // The fixture is validated in process first, so a refused fixture never reaches a build. The same catalog the build
  // composes is exercised through its whole lifecycle here: admission, rendering availability, disablement, re-enablement
  // and removal all answer through one lookup, so the HTTP phases below prove the same decision rather than a parallel one.
  const { composeUnoPageExtensions } = await import("../src/composition/uno-page-extensions.ts");
  const { readUnoPageDocument } = await import("../src/core/page-document.ts");
  const {
    disablePageExtension,
    enablePageExtension,
    pageCapabilityFor,
    unregisterPageExtension,
  } = await import("../src/core/modules/page-capabilities.ts");
  const { unoPageModulesAdmitted } = await import("../src/composition/uno-composition.ts");

  check(
    "the extension id is refused before any composition request",
    readUnoPageDocument(FIXTURE_DOCUMENT).accepted === false &&
      unoPageModulesAdmitted(FIXTURE_DOCUMENT.sections) === false,
  );
  composeUnoPageExtensions(EXTENSION_ID);
  check("the extension id is admitted once the composition requests it", pageCapabilityFor(EXTENSION_ID) !== undefined);
  check(
    "the composed capability passes live document admission",
    unoPageModulesAdmitted(FIXTURE_DOCUMENT.sections) === true,
  );
  const validated = readUnoPageDocument(FIXTURE_DOCUMENT);
  check(
    "the fixture Page validates with the extension composed",
    validated.accepted === true,
    validated.accepted ? "" : validated.reason,
  );

  // Disablement, re-enablement and removal, each observed through admission and the same lookup the renderer host consults.
  check(
    "disabling the capability withdraws it from lookup and admission",
    disablePageExtension(EXTENSION_ID) === true &&
      pageCapabilityFor(EXTENSION_ID) === undefined &&
      unoPageModulesAdmitted(FIXTURE_DOCUMENT.sections) === false,
  );
  const whileDisabled = readUnoPageDocument(FIXTURE_DOCUMENT);
  check(
    "the authored Page is refused while its capability is unavailable",
    whileDisabled.accepted === false,
    whileDisabled.accepted ? "" : String(whileDisabled.reason),
  );
  check(
    "re-enabling restores the same capability independently",
    enablePageExtension(EXTENSION_ID) === true &&
      pageCapabilityFor(EXTENSION_ID) !== undefined &&
      unoPageModulesAdmitted(FIXTURE_DOCUMENT.sections) === true,
  );
  check(
    "removing the registration withdraws it again",
    unregisterPageExtension(EXTENSION_ID) === true &&
      pageCapabilityFor(EXTENSION_ID) === undefined &&
      unoPageModulesAdmitted(FIXTURE_DOCUMENT.sections) === false,
  );
  // The pre-checks end in the composed state the builds below describe; each build is a separate process.
  composeUnoPageExtensions(EXTENSION_ID);
  check(
    "the composed catalog is restored for the build phases",
    pageCapabilityFor(EXTENSION_ID) !== undefined && unoPageModulesAdmitted(FIXTURE_DOCUMENT.sections) === true,
  );

  // `IC1.3`: the phases are one experiment repeated under three compositions. Every phase must name the same authored Page
  // and the same control Page, and exactly one of them may serve it — otherwise a "refusal" could be a different request.
  check(
    "every phase requests the same authored Page at the same route",
    phasesShareOneRoute(COMPOSED_PHASES) &&
      COMPOSED_PHASES.every((phase) => phase.routes.page === "/en-001/extension") &&
      COMPOSED_PHASES.every((phase) => phase.routes.control === "/en-001/extension-control"),
    JSON.stringify(COMPOSED_PHASES.map((phase) => [phase.label, phase.routes.page, phase.served])),
  );
  check(
    "the uncomposed phase composes nothing at all",
    Object.keys(COMPOSED_PHASES[COMPOSED_PHASES.length - 1].build).length === 0,
    JSON.stringify(COMPOSED_PHASES[COMPOSED_PHASES.length - 1].build),
  );

  let transaction = null;
  let disarmGuard = null;
  let server = null;
  try {
    transaction = await prepareUnoU03FixtureTransaction({
      root: ROOT,
      ...fixturePlan(captureDeclarations()),
      scratchRoot: resolve(ROOT, ".temp"),
    });
    if (transaction.status !== "armed") {
      for (const reason of transaction.reasons) check(fixtureRefusalLabel(reason), false, reason);
      return 1;
    }
    const installed = await transaction.install();
    if (!check("the fixture installs without a write failure", installed.ok === true, installed.cause ?? "")) return 1;
    // From this instant the fixture is installed. A `try/finally` covers a throw, but not an interruption — an operator's Ctrl-C or
    // the `SIGTERM` a CI job sends on cancellation would terminate the process with the fixture in place and its sources on disk,
    // which is how residue reaches a later commit. The guard restores and exits non-zero instead.
    disarmGuard = armUnoFixtureInterruptionGuard(transaction, {
      onSignal: (signal, restored) => {
        process.stderr.write(
          `verify-u04-module-extension: ${signal} — the fixture was ${restored?.ok === true ? "restored" : "NOT restored"}\n`,
        );
      },
    });

    for (const phase of COMPOSED_PHASES) {
      if (!(await buildArtifact(nextBin, phase.build))) return 1;
      server = await startServer(nextBin, {});
      await assertState(server, phase);
      await stopServer(server);
      server = null;
    }
    return 0;
  } finally {
    // The normal path disarms first, so an interruption during the final checks cannot race the explicit restore below.
    if (disarmGuard !== null) disarmGuard();
    await stopServer(server);
    if (transaction !== null && transaction.status === "armed") {
      const restored = await transaction.restore();
      check("the committed declarations are restored", restored.ok === true, (restored.reasons ?? []).join(" | "));
      if (restored.ok) await transaction.dispose();
    }
    const after = deploymentStatus();
    check("the committed deployment tree is clean after the gate", after === before, after.slice(0, 200));
    // Residue is checked by name as well as by `git status`, because an ignored leftover would not appear there.
    const residue = fixtureResidue(ROOT, fixturePlan(new Map()).fixtureSources.map((source) => source.path));
    check(
      "the gate leaves no generated fixture source behind",
      residue.length === 0,
      residue.join(", "),
    );
  }
}

/** The gate's final checks: the committed installation, rebuilt and observed after restoration. */
async function finalChecks(nextBin) {
  if (await buildArtifact(nextBin, {})) {
    const committed = await startServer(nextBin, {});
    await assertCommitted(committed);
    await stopServer(committed);
  }
  process.stdout.write(
    `\nverify-u04-module-extension: ${passes.length} passed, ${failures.length} failed\n` +
      failures.map((failure) => `  failed: ${failure}\n`).join(""),
  );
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
  // Named before anything runs: a leftover fixture source is the previous run's residue, and saying so here is what turns it into a
  // diagnosis instead of an unexplained refusal later.
  const residueBefore = fixtureResidue(ROOT, fixturePlan(new Map()).fixtureSources.map((source) => source.path));
  check(
    "the deployment content root holds no leftover fixture source before the gate",
    residueBefore.length === 0,
    residueBefore.join(", "),
  );

  return runWithFinalChecks(
    () => gateBody(nextBin, before),
    () => finalChecks(nextBin),
  );
}

/**
 * Prove that the exit status is derived from the whole record — including a check that runs in the final phase.
 *
 * No build, no browser and no fixture: the *wiring* is the claim, and the wiring is what was wrong. A body that succeeds
 * followed by a failing final check must exit 1; the same body followed by a sound final check must exit 0; and a failed
 * body must fail even when every final check passes.
 */
async function selfTest() {
  process.stdout.write(
    "verify-u04-module-extension self-test: the deliberate records below are the proof, not gate results\n",
  );
  const recorded = { passes: passes.length, failures: failures.length };
  const reset = () => {
    passes.length = recorded.passes;
    failures.length = recorded.failures;
  };

  reset();
  const failingFinal = await runWithFinalChecks(
    async () => 0,
    async () => check("deliberate broken final check", false, "self-test"),
  );
  reset();
  const soundFinal = await runWithFinalChecks(
    async () => 0,
    async () => check("deliberate sound final check", true),
  );
  reset();
  const failingBody = await runWithFinalChecks(
    async () => 1,
    async () => check("deliberate sound final check after a failed body", true),
  );
  reset();
  // A parent that already carries the composed vocabulary is the exact hazard: the uncomposed phase must be clean, and the
  // composed phase must still get what it asks for.
  const pollutedParent = {
    PATH: process.env.PATH,
    UNO_VERIFICATION_EXTENSIONS: EXTENSION_ID,
    UNO_VERIFICATION_DISABLED: EXTENSION_ID,
  };
  const uncomposed = phaseEnvironment({}, pollutedParent);
  const composed = phaseEnvironment({ UNO_VERIFICATION_EXTENSIONS: EXTENSION_ID }, pollutedParent);
  const isolation =
    uncomposed.UNO_VERIFICATION_EXTENSIONS === undefined &&
    uncomposed.UNO_VERIFICATION_DISABLED === undefined &&
    uncomposed.PATH === process.env.PATH &&
    composed.UNO_VERIFICATION_EXTENSIONS === EXTENSION_ID &&
    composed.UNO_VERIFICATION_DISABLED === undefined &&
    composed.PATH === process.env.PATH;
  check(
    "a phase receives only its own verification-composition settings",
    isolation,
    JSON.stringify({
      uncomposed: [uncomposed.UNO_VERIFICATION_EXTENSIONS, uncomposed.UNO_VERIFICATION_DISABLED],
      composed: [composed.UNO_VERIFICATION_EXTENSIONS, composed.UNO_VERIFICATION_DISABLED],
    }),
  );
  reset();
  process.stdout.write(
    `verify-u04-module-extension self-test: failing-final=${failingFinal} sound-final=${soundFinal} failing-body=${failingBody} phase-isolation=${isolation}\n`,
  );
  return failingFinal === 1 && soundFinal === 0 && failingBody === 1 && isolation ? 0 : 1;
}

/** The declaration digests the transaction pins, captured from reality rather than a constant. */
function captureDeclarations() {
  const digests = new Map();
  for (const path of [MANIFEST, SELECTION]) {
    digests.set(path, createHash("sha256").update(readFileSync(resolve(ROOT, path))).digest("hex"));
  }
  return digests;
}

const outcome = process.argv.includes("--self-test") ? await selfTest() : await main();
process.exitCode = outcome;
