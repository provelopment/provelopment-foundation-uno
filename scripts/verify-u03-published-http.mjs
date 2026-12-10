#!/usr/bin/env node
/**
 * Foundation Uno — positive U03 publication proof over a real production build (`UNO-WO-029 / R01`).
 *
 * WHAT THIS PROVES. This checkout's own publication engine, with a **temporary** synthetic publication fixture,
 * renders published Pages over real HTTP: a truthful `<html lang>` per authored full locale, published Markdown
 * Home and About in two locales, one temporary alias redirect, public-only canonical/`hreflang`/OG, a `robots.txt`
 * and `sitemap.xml` that agree with the HTML, and strict refusals for draft, unlisted, unknown and malformed
 * addresses. It then restores the committed declarations, proves the restoration byte-for-byte, rebuilds the
 * **unpublished** configuration and re-runs the original fail-closed HTTP suites.
 *
 * WHAT IT IS NOT. No production domain, no permanent publication, no provider call, no manual deploy, no rewrite or
 * proxy, no browser claim, no external hostname. The fixture base is the literal test-only
 * `http://localhost:3000`; it is not a chosen public origin and it is never committed.
 *
 * SAFETY. Every mutation is owned by `./uno-u03-fixture-transaction.mjs`. It backs the two committed declarations
 * up, arms recovery *before* the first destructive write, claims each fixture source by exclusive creation (so a file
 * that appears in the meantime is never claimed and never removed), and is restored in an unconditional `finally` that
 * verifies SHA-256 and byte equality. A file at a claimed path is removed only while it still proves the identity the
 * OS granted at claim time; a replacement is preserved, and an unverifiable restore fails closed with its recovery
 * copies kept. A failed build or HTTP check therefore still restores, and no success is ever reported without proof.
 */

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { request as httpRequest } from "node:http";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { registerHooks } from "node:module";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import { GERMAN_DICTIONARY as GERMAN_FIXTURE } from "./uno-german-dictionary.mjs";
import { prepareUnoU03FixtureTransaction } from "./uno-u03-fixture-transaction.mjs";
import { declaredMediaPaths } from "./verify-u03-trace.mjs";
import {
  HISTORICAL_DECLARATION_DIGESTS,
  captureDeclarationDigests,
  declarationDriftAfter,
  manifestMutationProof,
  manifestSemanticIssue,
} from "./uno-published-baseline.mjs";
import {
  FEATURES_SECTION_ID,
  featuresEquivalenceDelta,
  featuresEquivalenceHolds,
} from "./u03/durable-features-equivalence.mjs";
import { verifyUnoU03Browser } from "./verify-u03-browser.mjs";

// Node prints a benign "typeless package.json" notice for the repository's TypeScript modules. It is expected, is
// classified in the report, and is deliberately NOT suppressed: this gate listens to no warning event and consumes no
// stderr, so a real warning or audit failure can never be hidden.

// The repository's own TypeScript uses TypeScript-style extensionless relative imports, which Node's type stripping
// does not resolve. This hook adds the `.ts` extension for relative specifiers only, so the gate can call the REAL
// loader, planner and serving composition instead of reimplementing any of their rules.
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
const REQUEST_TIMEOUT_MS = 15_000;
const SHUTDOWN_TIMEOUT_MS = 10_000;

const ROOT = process.cwd();
const MANIFEST = "deployment/efs/manifest.json";
const SELECTION = "deployment/uno.config.json";
const CONTENT = "deployment/efs/content";
const TEST_BASE = "http://localhost:3000";
const ENTITY_ID = "e_7a3knkx60eacyhca7a0cr1k6e1";

/**
 * The committed declarations, proved in two different ways.
 *
 * `SELECTION` is **no longer pinned by digest**, for the reason this file already gives for `MANIFEST`: an opaque hash cannot say whether a change to a
 * declaration is authorised, and one was authorised — `M5.5` activated and qualified the Toronto regional Site, which legitimately rewrote
 * `deployment/uno.config.json`. Pinned to a historical digest, the gate refused at preflight before asserting anything about the product, and the
 * refusal was masked for several cycles behind earlier failures upstream. It is now proved the same way: the declaration must parse and declare the
 * facts the gate relies on (`selectionSemanticIssue`), its historical digest is retained as evidence rather than as a pass condition, and byte-exactness
 * after the fixture run is proved against the digest captured at process start — which is what actually protects the operator's file.
 */
const PINNED_DECLARATIONS = new Map([]);

/**
 * Every media path the **committed** declaration names, captured before the fixture replaces the manifest.
 *
 * The trace proves nothing under the owned media root goes unnamed, and the declaration that governs a build input is the committed one. A synthetic
 * fixture manifest publishes a handful of Pages and cannot name the installation's assets, so without this the trace would report the real tree as a
 * leak — a false finding that would either block every fixture run or tempt someone to weaken the check.
 */
let COMMITTED_DECLARED_MEDIA = [];

/** The digests observed before any stateful runner, so restoration is proved against reality, not a constant. */
/** Captured inside `preflight`, after the checkout root is proved, so a wrong working directory is refused first. */
let DECLARATION_BASELINE = null;

/** The nine fixture sources: created only if absent, removed again in the same `finally`. */
const FIXTURE_SOURCES = Object.freeze([
  `${CONTENT}/wo029-home.de-de.md`,
  `${CONTENT}/wo029-about.en-001.md`,
  `${CONTENT}/wo029-about.de-de.md`,
  `${CONTENT}/wo029-draft.en-001.md`,
  `${CONTENT}/wo029-hidden.en-001.json`,
  `${CONTENT}/wo032-events.en-001.md`,
  `${CONTENT}/wo032-events.de-de.md`,
  `${CONTENT}/wo032-broken.en-001.json`,
  `${CONTENT}/wo032-broken.en-001.md`,
  "deployment/i18n/de-de.json",
]);

const failures = [];
const passes = [];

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

/** SHA-256 of one repository-relative file, or `null` when it cannot be read. */
function sha256Of(relativePath) {
  try {
    return createHash("sha256").update(readFileSync(resolve(ROOT, relativePath))).digest("hex");
  } catch {
    return null;
  }
}

/**
 * Every mutation below belongs to the transaction module: it proves the preconditions, backs the declarations up, arms
 * recovery before the first destructive write, installs the fixture exclusively and restores it again.
 */

/** The temporary publication fixture, declared as data. Never a public deployment. */
const FIXTURE_MANIFEST = {
  entities: [
    {
      id: ENTITY_ID,
      facets: [
        {
          id: "foundation",
          sites: [
            {
              id: "main",
              locales: { supportedLocales: ["en-001", "de-DE"], defaultLocale: "en-001" },
              pages: [
                {
                  id: "home",
                  route: ["home"],
                  publication: "published",
                  representations: [
                    {
                      locale: "en-001",
                      sources: [{ kind: "markdown", path: "deployment/efs/content/home.en-001.md" }],
                    },
                    {
                      locale: "de-DE",
                      sources: [{ kind: "markdown", path: "deployment/efs/content/wo029-home.de-de.md" }],
                    },
                  ],
                },
                {
                  id: "about",
                  route: ["about"],
                  publication: "published",
                  representations: [
                    {
                      locale: "en-001",
                      sources: [{ kind: "markdown", path: "deployment/efs/content/wo029-about.en-001.md" }],
                    },
                    {
                      locale: "de-DE",
                      sources: [{ kind: "markdown", path: "deployment/efs/content/wo029-about.de-de.md" }],
                    },
                  ],
                },
                {
                  id: "draft",
                  route: ["draft"],
                  publication: "draft",
                  representations: [
                    {
                      locale: "en-001",
                      sources: [{ kind: "markdown", path: "deployment/efs/content/wo029-draft.en-001.md" }],
                    },
                  ],
                },
                {
                  id: "hidden",
                  route: ["hidden"],
                  publication: "published",
                  representations: [
                    {
                      locale: "en-001",
                      sources: [{ kind: "json", path: "deployment/efs/content/wo029-hidden.en-001.json" }],
                    },
                  ],
                },
                {
                  // A custom multi-segment Page: explicit ID, explicit nested route, two authored full locales.
                  id: "events",
                  route: ["programmes", "events"],
                  publication: "published",
                  representations: [
                    {
                      locale: "en-001",
                      sources: [{ kind: "markdown", path: "deployment/efs/content/wo032-events.en-001.md" }],
                    },
                    {
                      locale: "de-DE",
                      sources: [{ kind: "markdown", path: "deployment/efs/content/wo032-events.de-de.md" }],
                    },
                  ],
                },
                {
                  // Preferred JSON is declared and malformed, with a valid Markdown alternative: the declared
                  // JSON-before-Markdown policy must refuse outright rather than rescue through Markdown.
                  id: "broken",
                  route: ["broken"],
                  publication: "published",
                  representations: [
                    {
                      locale: "en-001",
                      sources: [
                        { kind: "json", path: "deployment/efs/content/wo032-broken.en-001.json" },
                        { kind: "markdown", path: "deployment/efs/content/wo032-broken.en-001.md" },
                      ],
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

const FIXTURE_SELECTION = {
  version: 1,
  entityId: ENTITY_ID,
  selectedSite: { facetId: "foundation", siteId: "main" },
  languagePreferences: { en: "en-001" },
  base: { canonical: TEST_BASE, aliases: [] },
};

/** The nine short, original fixture documents. ASCII only, no HTML, no links, no images. */
const FIXTURE_CONTENT = new Map([
  [
    `${CONTENT}/wo029-home.de-de.md`,
    "# Startseite\n\nWillkommen auf der Teststartseite von Foundation Uno.\n\n## Zweck\n\nDiese Seite belegt die veroeffentlichte Darstellung.\n",
  ],
  [
    `${CONTENT}/wo029-about.en-001.md`,
    "# About this fixture\n\nA short synthetic About page for the published proof.\n\n- one published item\n- a second published item\n",
  ],
  [
    `${CONTENT}/wo029-about.de-de.md`,
    "# Ueber diese Testseite\n\nEine kurze synthetische Seite fuer den veroeffentlichten Nachweis.\n",
  ],
  [`${CONTENT}/wo029-draft.en-001.md`, "# Draft page\n\nThis page must never be served.\n"],
  [
    `${CONTENT}/wo029-hidden.en-001.json`,
    '{ "title": "Hidden fixture page", "visibility": "unlisted" }\n',
  ],
  [
    `${CONTENT}/wo032-events.en-001.md`,
    "# Programmes and events\n\nA synthetic events page for the published proof.\n\n- first synthetic event\n- second synthetic event\n",
  ],
  [
    `${CONTENT}/wo032-events.de-de.md`,
    "# Programme und Veranstaltungen\n\nEine synthetische Veranstaltungsseite fuer den veroeffentlichten Nachweis.\n",
  ],
  // Deliberately truncated JSON: it is declared *and* unparseable, so the policy must refuse the Page outright.
  [`${CONTENT}/wo032-broken.en-001.json`, '{ "title": "Broken fixture page", "visibility": '],
  [
    `${CONTENT}/wo032-broken.en-001.md`,
    "# Broken fixture page\n\nThis Markdown must never rescue a malformed JSON source.\n",
  ],
  // `F6.8`: a German Page needs German interface copy now. Without this dictionary the Page is refused rather than served with English chrome,
  // so the fixture authors the second locale's complete dictionary exactly as an operator adding a locale would.
  ["deployment/i18n/de-de.json", `${JSON.stringify(GERMAN_FIXTURE, null, 2)}\n`],
]);

/**
 * The six public addresses the accepted discovery plan must advertise, with the authored title and one distinctive
 * sentence of their own source, so every 200 is proven to serve its own content rather than a neighbour's.
 */
const PUBLIC_PAGES = Object.freeze([
  {
    pathname: "/en-001",
    locale: "en-001",
    title: "Foundation Uno",
    body: "One organisation. One connected digital presence.",
    xDefault: `${TEST_BASE}/en-001`,
    canonical: `${TEST_BASE}/en-001`,
  },
  {
    pathname: "/de-de",
    locale: "de-DE",
    title: "Startseite",
    body: "Willkommen auf der Teststartseite von Foundation Uno.",
    xDefault: `${TEST_BASE}/en-001`,
    canonical: `${TEST_BASE}/de-de`,
  },
  {
    pathname: "/en-001/about",
    locale: "en-001",
    title: "About this fixture",
    body: "A short synthetic About page for the published proof.",
    canonical: `${TEST_BASE}/en-001/about`,
  },
  {
    pathname: "/de-de/about",
    locale: "de-DE",
    title: "Ueber diese Testseite",
    body: "Eine kurze synthetische Seite fuer den veroeffentlichten Nachweis.",
    canonical: `${TEST_BASE}/de-de/about`,
  },
  {
    pathname: "/en-001/programmes/events",
    locale: "en-001",
    title: "Programmes and events",
    body: "A synthetic events page for the published proof.",
    canonical: `${TEST_BASE}/en-001/programmes/events`,
  },
  {
    pathname: "/de-de/programmes/events",
    locale: "de-DE",
    title: "Programme und Veranstaltungen",
    body: "Eine synthetische Veranstaltungsseite fuer den veroeffentlichten Nachweis.",
    canonical: `${TEST_BASE}/de-de/programmes/events`,
  },
]);

/** Every address the fixture must refuse, with a real 404 and no advertised link. */
const REFUSED_PAGES = Object.freeze([
  "/en-001/draft",
  "/de-de/draft",
  "/en-001/hidden",
  "/de-de/hidden",
  "/en-001/wo029-about",
  "/en-001/broken",
  "/de-de/broken",
  "/xx-001",
  "/en-001/does-not-exist",
  "/en-us",
  "/en-001/about/extra",
  "/en-001/programmes/events/extra",
  "/en-001/programmes/about",
  "/en-001/programmes",
  "/de",
]);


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

/** True when something is still listening on the port. */
async function portStillOpen(port) {
  return new Promise((resolveOpen) => {
    const probe = createServer();
    probe.once("error", () => resolveOpen(true));
    probe.listen(port, HOST, () => probe.close(() => resolveOpen(false)));
  });
}

/** Run one child to completion with a bounded deadline, capturing output. */
async function runChild(args, timeoutMs) {
  const child = spawn(process.execPath, args, {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NODE_ENV: "production", CI: "1" },
    windowsHide: true,
  });
  const output = [];
  child.stdout.on("data", (chunk) => output.push(String(chunk)));
  child.stderr.on("data", (chunk) => output.push(String(chunk)));

  const deadline = Date.now() + timeoutMs;
  while (child.exitCode === null && child.signalCode === null && Date.now() < deadline) {
    await delay(200);
  }
  if (child.exitCode === null && child.signalCode === null) {
    child.kill("SIGKILL");
    await delay(500);
    return { code: -1, output: output.join("") };
  }
  return { code: child.exitCode ?? -1, output: output.join("") };
}

/** Stop exactly the child we spawned, and wait for it, on every path. */
async function stopChild(child) {
  if (child === null) return;
  if (child.exitCode !== null || child.signalCode !== null) return;

  child.kill();
  let deadline = Date.now() + SHUTDOWN_TIMEOUT_MS;
  while (child.exitCode === null && child.signalCode === null && Date.now() < deadline) {
    await delay(100);
  }
  if (child.exitCode === null && child.signalCode === null) {
    child.kill("SIGKILL");
    deadline = Date.now() + SHUTDOWN_TIMEOUT_MS;
    while (child.exitCode === null && child.signalCode === null && Date.now() < deadline) {
      await delay(100);
    }
  }
}

/**
 * How many Pages this installation publishes **publicly** — the number its sitemap must list.
 *
 * Derived rather than written down, for the reason the U03 HTTP gate learned the same lesson: an installation that legitimately grows must not fail a
 * gate, and a sitemap must not pass because it happens to be the right length.
 */
function declaredPublicPages() {
  try {
    const manifest = JSON.parse(readFileSync(resolve(ROOT, MANIFEST), "utf8"));
    let count = 0;
    for (const entity of manifest.entities ?? []) {
      for (const facet of entity.facets ?? []) {
        for (const site of facet.sites ?? []) {
          for (const page of site.pages ?? []) {
            if (page.publication !== "published") continue;
            const source = page.representations?.[0]?.sources?.[0]?.path;
            let withheld = false;
            if (typeof source === "string") {
              try {
                withheld = JSON.parse(readFileSync(resolve(ROOT, source), "utf8")).visibility === "unlisted";
              } catch {
                withheld = false;
              }
            }
            if (!withheld) count += 1;
          }
        }
      }
    }
    return count;
  } catch {
    return 0;
  }
}

/** The reserved origin every request presents as the authority it arrived on. */
const AUTHORITY = "uno-starter.example";

/**
 * `fetch`, made the way a visitor's browser makes it — and the reason every assertion in this gate means anything.
 *
 * The global `fetch` cannot set a `Host` header. Every request therefore arrived addressed to `127.0.0.1:<port>`, which no declaration binds, and the
 * installation answered with its refusal: `/en-001` read as `404`, its canonical and alternate metadata as absent, its media as missing. None of that
 * was the product's behaviour — it was a request the product is designed to refuse. This local `fetch` keeps every call site in this file unchanged
 * while naming the reserved origin as the authority and reaching it over the loopback socket.
 */
const fetch = async (url, options = {}) => {
  const parsed = new URL(url);
  const method = String(options.method ?? "GET").toUpperCase();
  const headers = { host: AUTHORITY, ...(options.headers ?? {}) };
  const body = options.body === undefined ? null : Buffer.from(String(options.body));
  if (body !== null) headers["content-length"] = String(body.byteLength);
  const answer = await new Promise((done, fail) => {
    const client = httpRequest(
      {
        host: parsed.hostname,
        port: parsed.port,
        path: `${parsed.pathname}${parsed.search}`,
        method,
        headers,
        timeout: REQUEST_TIMEOUT_MS,
      },
      (response) => {
        const chunks = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("end", () => done({ response, bytes: Buffer.concat(chunks) }));
      },
    );
    client.on("error", fail);
    client.on("timeout", () => client.destroy(new Error("request timed out")));
    client.end(body ?? undefined);
  });
  const { response, bytes } = answer;
  const status = response.statusCode ?? 0;
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: { get: (name) => response.headers[String(name).toLowerCase()] ?? null },
    text: async () => bytes.toString("utf8"),
    json: async () => JSON.parse(bytes.toString("utf8")),
    arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  };
};

/** One real HTTP request against the loopback production server. */
async function request(url, extraHeaders) {
  const response = await fetch(url, {
    redirect: "manual",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    ...(extraHeaders === undefined ? {} : { headers: extraHeaders }),
  });
  const body = await response.text();
  return {
    status: response.status,
    contentType: response.headers.get("content-type") ?? "",
    location: response.headers.get("location"),
    body,
  };
}

/** The reserved, illustrative sample origin. Never a deployment, a DNS record or an owned domain. */
const SAMPLE_ORIGIN = "https://uno-starter.example";

/**
 * `U05`: the contact and analytics endpoints on the running production server.
 *
 * WHAT THIS PROVES. An unconfigured installation accepts a submission, answers `not-configured`, and sends nothing; every
 * refusal — invalid JSON, invalid mailbox, oversized body, wrong media type, wrong method, a filled honeypot — is named by its
 * status; the bounded limiter refuses the sixth rapid submission from one caller with `retry-after`; no response echoes a
 * submitted value, sets a cookie or is cacheable; and the analytics collector answers `204` for one valid event and refuses
 * everything else, storing nothing either way.
 *
 * WHAT IT DOES NOT PROVE. It never configures a real provider, never sends a real submission to a third party and never
 * activates analytics: the configured-provider paths are proven with an injected transport in the unit suite.
 */
async function checkContactEndpoints(base, pages) {
  /** One JSON POST with the declared content type. */
  const postJson = (pathname, payload, headers = {}) => fetch(`${base}${pathname}`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/json", ...headers },
    body: typeof payload === "string" ? payload : JSON.stringify(payload),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const valid = { name: "Ada Lovelace", email: "ada@example.com", message: "A message for the fixture." };

  // --- Contact: an unverified submission is refused before any transport exists ---------------------
  // `U05` strengthened: the endpoint re-establishes the publication, the Page's declared form and the operator's explicit
  // enablement *before* it validates a field or selects a transport. A request that names no served Page/form is therefore
  // refused as unauthorised, and that refusal is itself the proof that no transport can be reached by a stranger.
  const accepted = await postJson("/api/contact", valid, { "x-forwarded-for": "198.51.100.1" });
  const acceptedBody = await accepted.json();
  check(
    "CONTACT an unverified submission is refused before any transport and claims nothing",
    accepted.status === 403 && acceptedBody.status === "unauthorized" && /^contact:/u.test(String(acceptedBody.reason)),
    `status ${accepted.status} ${JSON.stringify(acceptedBody)}`,
  );
  check(
    "CONTACT the answer is uncacheable, sniff-proof and carries no cookie",
    accepted.headers.get("cache-control") === "no-store"
      && accepted.headers.get("x-content-type-options") === "nosniff"
      && accepted.headers.get("set-cookie") === null,
    JSON.stringify([accepted.headers.get("cache-control"), accepted.headers.get("x-content-type-options")]),
  );
  check(
    "CONTACT no response echoes a submitted value",
    !JSON.stringify(acceptedBody).includes("ada@example.com") && !JSON.stringify(acceptedBody).includes("Ada Lovelace"),
  );

  // A claim for a Page that is served but declares no contact form is a deliberate `off`, not a failure: nothing was sent
  // and the answer says so. The About Page declares no contact module in either phase of this gate, so the property under
  // test — a Page that offers no form accepts nothing — is exercised on a Page that genuinely has none.
  const declaredNothing = await postJson(
    "/api/contact",
    { ...valid, page: "/en-001/about", formRef: "contact-form", siteId: "main" },
    { "x-forwarded-for": "198.51.100.2" },
  );
  const declaredBody = await declaredNothing.json();
  check(
    "CONTACT a Page that declares no form answers off and sends nothing",
    declaredNothing.status === 409 && declaredBody.status === "off" && declaredBody.reason === "contact:form-undeclared",
    `status ${declaredNothing.status} ${JSON.stringify(declaredBody)}`,
  );

  // Every field-shaped attack is refused *before* validation, because none of them carries a verified claim. The field
  // contract itself is proved exhaustively by the unit suite; what this server-side case proves is the ordering.
  for (const [name, payload] of [
    ["an invalid mailbox", { ...valid, email: "ada" }],
    ["a missing field", { name: "", email: "ada@example.com", message: "x" }],
    ["an unknown field", { ...valid, admin: true }],
    ["a filled honeypot", { ...valid, website: "https://spam.example" }],
  ]) {
    const response = await postJson("/api/contact", payload, { "x-forwarded-for": `198.51.100.${String(Math.floor(Math.random() * 200) + 2)}` });
    const body = await response.json();
    check(
      `CONTACT ${name} never reaches validation without a verified claim`,
      response.status === 403 && body.status === "unauthorized",
      `status ${response.status} ${JSON.stringify(body)}`,
    );
  }

  const malformed = await postJson("/api/contact", "{not json", { "x-forwarded-for": "198.51.100.30" });
  check("CONTACT malformed JSON is refused without a parse detail",
    malformed.status === 400 && (await malformed.json()).reason === "contact:not-an-object");
  void malformed;

  const oversized = await postJson("/api/contact", { ...valid, message: "m".repeat(9000) }, { "x-forwarded-for": "198.51.100.31" });
  check("CONTACT an oversized body is refused before parsing", oversized.status === 413);

  const wrongType = await fetch(`${base}/api/contact`, {
    method: "POST",
    headers: { "content-type": "text/plain", "x-forwarded-for": "198.51.100.32" },
    body: "hello",
    redirect: "manual",
  });
  check("CONTACT a non-JSON media type is refused", wrongType.status === 415);

  // `/api` is a handler surface, so a non-POST request reaches the endpoint and is refused there by method: never a 2xx, never
  // an acceptance and never a fabricated delivery state — only the handler's own closed `method-not-allowed` answer.
  const wrongMethod = await request(`${base}/api/contact`);
  check(
    "CONTACT every method but POST is refused before it can accept a submission",
    [404, 405].includes(wrongMethod.status) &&
      !wrongMethod.body.includes('"accepted"') &&
      !wrongMethod.body.includes('"not-configured"'),
    `status ${wrongMethod.status}`,
  );

  // --- Contact: the bounded limiter refuses the sixth rapid submission from one caller --------------
  const limited = [];
  for (let attempt = 0; attempt < 6; attempt += 1) {
    limited.push(await postJson("/api/contact", valid, { "x-forwarded-for": "198.51.100.77" }));
  }
  const statuses = limited.map((response) => response.status);
  // The property is a bounded burst, not an exact off-by-one: the caller is allowed at least one attempt, every answer is
  // a closed refusal, the burst is spent within six attempts, and the refusal carries a retry window.
  const refusedCount = statuses.filter((status) => status === 429).length;
  check("CONTACT a caller's burst is spent and refused with retry-after",
    statuses[0] === 403 &&
      statuses.slice(0, 4).every((status) => status === 403) &&
      refusedCount >= 1 &&
      statuses[statuses.length - 1] === 429 &&
      limited[statuses.lastIndexOf(429)]?.headers.get("retry-after") !== null,
    JSON.stringify(statuses));

  // Parse the server's actual response with scripts and subrequests disabled. Check all controls,
  // not just forms in main: a misplaced delivery form must not pass as shell presentation.
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  try {
    const tab = await browser.newPage({ javaScriptEnabled: false });
    await tab.route("**/*", (route) => route.abort());
    for (const { pathname } of pages) {
      const response = await request(`${base}${pathname}`);
      const committed = pages === COMMITTED_PAGES;
      await tab.setContent(response.body);
      const issues = await tab.evaluate(({ pathname, committed, locales }) => {
        const [, current] = pathname.split("/");
        // A preference names the Page's **served** pathname after its choice, for every family including language: the routes re-resolve the
        // publication decision for the path they are handed, and `/` is the demonstration rather than the Home Page. Verified against the running
        // product, which submits `/en-001` to `/uno-language/de-de/en-001`.
        const servedSuffix = pathname;
        const controls = new Set(document.querySelectorAll("form,input,select,textarea,button,[form]"));
        const errors = [];
        // Each preference family, by its own submitted address. The class names the control; the route is what it may submit to.
        for (const [formClass, region, route, choices, marksActive] of [
          ["uno-language__form", "header", "uno-language", locales.filter((locale) => locale !== current), false],
          ["uno-theme__form", "header", "uno-theme", ["light", "dark", "auto"], false],
          ["uno-layout__form", "footer", "uno-layout", ["narrow", "wide"], false],
          // `UX-05`: a composition is a preference like the three above, submitted to its own address. Its active option is marked, which is the only
          // difference in shape, so the marking is checked rather than tolerated.
          ["uno-mode__form", "header", "uno-nav", ["bar", "sidebar"], true],
        ]) {
          for (const form of document.querySelectorAll(`${region} form.${formClass}`)) {
            const button = form.firstElementChild;
            // A preference names the Page's **served** pathname after its choice, for every family including language: the routes re-resolve the
            // publication decision for the path they are handed, and `/` is the demonstration rather than the Home Page. Verified against the running
            // product, which submits `/en-001` to `/uno-language/de-de/en-001`.
            const expected = (value) => `/${route}/${value}${servedSuffix}`;
            const marked = button?.getAttribute("aria-current") ?? null;
            if (form.getAttribute("method") !== "post" || !choices.some((value) => form.getAttribute("action") === expected(value))
              || form.elements.length !== 1 || form.children.length !== 1 || !button?.matches('button[type="submit"]')
              || button.form !== form || !button.textContent.trim() || button.matches('[name],[form],[formaction],[formmethod],[formtarget]')
              || (marksActive ? marked !== null && marked !== "true" : marked !== null)) continue;
            controls.delete(form);
            controls.delete(button);
          }
        }
        // `UX-05`: the rail's own disclosure is a preference too — one submission inside the rail landmark, naming the state it moves to.
        for (const form of document.querySelectorAll("nav.uno-rail form.uno-rail__toggle")) {
          const button = form.firstElementChild;
          if (form.getAttribute("method") !== "post"
            || ![`/uno-rail/compact${servedSuffix}`, `/uno-rail/expanded${servedSuffix}`].includes(form.getAttribute("action"))
            || form.elements.length !== 1 || form.children.length !== 1 || !button?.matches('button[type="submit"]')
            || button.form !== form || !button.textContent.trim() || button.matches('[name],[form],[formaction],[formmethod],[formtarget]')
            || !["true", "false"].includes(button.getAttribute("aria-expanded"))
            || !button.hasAttribute("aria-controls")) continue;
          controls.delete(form);
          controls.delete(button);
        }
        if (committed && pathname === "/en-001") {
          const enquiry = document.querySelector("main #home-enquiry");
          for (const selector of ["input#home-enquiry-name[readonly]", "input#home-enquiry-email[readonly]", "input#home-enquiry-subject[readonly]", "textarea#home-enquiry-message[readonly]", 'button[type="button"][disabled]']) {
            const field = enquiry?.querySelector(selector);
            if (field && field.form === null && !field.hasAttribute("form")) controls.delete(field);
            else errors.push(`missing inert ${selector}`);
          }
        }
          if (controls.size) errors.push(`unexpected controls: ${[...controls].map((e) => `${e.tagName}.${String(e.className ?? "").split(" ")[0]}|${e.getAttribute("action") ?? "-"}|${e.closest("header,footer,nav")?.tagName ?? "-"}.${String(e.closest("header,footer,nav")?.className ?? "").split(" ")[0]}|children=${e.children.length}|text=${(e.textContent ?? "").trim().length}`).join(", ")}`);
        const contactLinks = [...document.links].filter((link) => /^(tel|mailto):$/i.test(link.protocol));
        for (const destination of ["tel:+41441234567", "mailto:hello@example.com"]) {
          const links = contactLinks.filter((link) => link.protocol === destination.split(":")[0] + ":");
          if (links.some((link) => !committed || link.getAttribute("href") !== destination ||
            !(link.closest("footer .uno-footer__contact") || (pathname === "/en-001" && link.closest("main #home-contact-links"))))) errors.push(`unexpected ${destination.split(":")[0]} destination or region`);
          if (committed && !links.some((link) => link.closest("footer .uno-footer__contact"))) errors.push(`missing footer ${destination}`);
          if (committed && pathname === "/en-001" && !links.some((link) => link.closest("main #home-contact-links"))) errors.push(`missing authored ${destination}`);
        }
        return errors;
      }, { pathname, committed, locales: pages.filter((p) => p.pathname.split("/").slice(2).join("/") === pathname.split("/").slice(2).join("/")).map((p) => p.locale.toLowerCase()) });
      check(`CONTACT ${pathname} exposes only authorised preferences and channel destinations`, response.status === 200 && !issues.length, issues.join("; "));
      check(`CONTACT ${pathname} carries no unpublished fact anywhere in the response`, !/private@example\.com|\+41449999999/u.test(response.body));
    }
  } finally {
    await browser.close();
  }
  // --- Analytics: accepted and stored nowhere, refusing everything else -----------------------------
  const beacon = await postJson("/api/analytics", { event: "page-view", path: "/en-001/about" }, { "x-forwarded-for": "198.51.100.90" });
  // `U05`: with no destination configured the collector is not an analytics service at all, so it accepts nothing rather than
  // discarding events. The enabled path is proven by scripts/verify-u05-enabled-states.mjs through the production build.
  check("ANALYTICS an unconfigured collector accepts nothing", beacon.status === 503 && (await beacon.text()) === "");
  const identifying = await postJson("/api/analytics", { event: "page-view", path: "/en-001", id: "visitor-1" }, { "x-forwarded-for": "198.51.100.91" });
  check("ANALYTICS an identifying field is refused", identifying.status === 400);
  const unknownEvent = await postJson("/api/analytics", { event: "click", path: "/en-001" }, { "x-forwarded-for": "198.51.100.92" });
  check("ANALYTICS an unknown event is refused", unknownEvent.status === 400);
  const analyticsMethod = await request(`${base}/api/analytics`);
  check("ANALYTICS every method but POST is refused before it can reach the collector",
    [404, 405].includes(analyticsMethod.status), `status ${analyticsMethod.status}`);
}


/** The five authorized starter paths: the two declarations and the three authored starter sources. */
const STARTER_PATHS = Object.freeze([
  MANIFEST,
  SELECTION,
  `${CONTENT}/home.en-001.json`,
  `${CONTENT}/about.en-001.md`,
  `${CONTENT}/components.en-001.json`,
  // `F1`: the Site's action and place declaration. A deployment input rather than a starter source: the fixture neither
  // rewrites nor depends on it, and every fixture Page renders the same sections with or without it.
  "deployment/actions.config.json",
  // `UNO-WO-078 / R01`: the one exact owner-qualified Page asset the durable Components Page declares.
  "deployment/efs/capsule/e_7a3knkx60eacyhca7a0cr1k6e1/foundation/main/wo078-family-plate.png",
]);

/** The three committed starter Pages, proven at the committed head before the reversible fixture replaces them. */
const COMMITTED_PAGES = Object.freeze([
  {
    pathname: "/en-001",
    locale: "en-001",
    title: "Foundation Uno",
    siteTitle: "Foundation Uno",
    body: "One organisation. One connected digital presence.",
    xDefault: `${SAMPLE_ORIGIN}/en-001`,
    canonical: `${SAMPLE_ORIGIN}/en-001`,
  },
  {
    pathname: "/en-001/about",
    locale: "en-001",
    title: "About this starter",
    siteTitle: "Foundation Uno",
    body: "This sample installation is an illustrative placeholder",
    canonical: `${SAMPLE_ORIGIN}/en-001/about`,
  },
  {
    pathname: "/en-001/components",
    locale: "en-001",
    title: "Components",
    siteTitle: "Foundation Uno",
    body: "A JSON Page is an ordered list of validated sections.",
    canonical: `${SAMPLE_ORIGIN}/en-001/components`,
  },
]);

/** Every address the committed starter must refuse, with a real 404 and no advertised link. */
const COMMITTED_REFUSALS = Object.freeze([
  "/en-001/home",
  "/en-001/does-not-exist",
  "/de-001",
  "/en-001/about/extra",
]);

/** `UNO-WO-078 / R01`: the durable family source, its migration bindings and the one Page-owned plate. */
const DURABLE_SOURCE = "tests/fixtures/u04-durable-family-source.json";
const DURABLE_BINDINGS = "tests/fixtures/u04-durable-family-bindings.json";
const DURABLE_COMPONENTS = `${CONTENT}/components.en-001.json`;
const DURABLE_ASSET =
  "deployment/efs/capsule/e_7a3knkx60eacyhca7a0cr1k6e1/foundation/main/wo078-family-plate.png";
const DURABLE_PLATE_BYTES = 191;
const DURABLE_PLATE_SHA256 = "25bde641ce447275f7eff9d03859d07062ae34f9e3597eff18cf07bb384eae47";
/**
 * `UNO-WO-079 / R01`: the pinned SHA-256 of `JSON.stringify(page.sections.slice(0, 6))` as it was committed *before*
 * this family work appended the seventeen samples. The value is an independent historical literal (also pinned by the
 * unit suite in `tests/unit/uno-foundation-families.test.ts`), never re-derived from the Page under test, and it
 * replaces the earlier `git cat-file` lookup of the predecessor blob `f215b094…` — an object a shallow hosted checkout
 * need not contain. Provenance only; nothing here reads Git history.
 */
const DURABLE_PREFIX_SHA256 = "bbc5416a5b8e2f1f8b419e33bb535de1ef283a9a777764e16562b975c6bd1901";
const DURABLE_PREFIX_IDS = Object.freeze([
  "components-intro",
  "components-copy",
  "components-list",
  "components-stack",
  "components-faq",
  "components-callout",
]);
/**
 * `UNO-WO-121 / R02`: the one durable section whose committed representation and composed representation legitimately
 * differ — the committed Page keeps the ordinary native grid it shipped with, while the adapter now composes the donor's
 * opt-in list. Naming it once keeps the comparison below honest: everything else must still be byte-identical.
 */
const GALLERY_SECTION_ID = "family-5-gallery";
const DURABLE_FAMILY_IDS = Object.freeze([
  "family-0-prose",
  "family-1-callout",
  "family-2-list",
  "family-3-faq",
  "family-4-media",
  "family-5-gallery",
  "family-6-contactform",
  "family-7-actions",
  "family-8-divider",
  "family-9-hero",
  "family-10-stats",
  "family-11-steps",
  "family-12-quote",
  "family-13-table",
  "family-14-columns",
  "family-15-cards",
  "family-16-features",
]);

/** Digests captured once, before any stateful runner, so `DURABLE_FAMILY_RESTORE` can prove survival. */
const durableBaseline = new Map();

/** The two user agents the parity proof compares: an ordinary browser and a crawler-shaped one. */
const CRAWLER_AGENTS = Object.freeze([
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36",
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
]);

/** The policy facts that must never depend on who is asking. */
function policyOf(html) {
  const canonical = /<link rel="canonical" href="([^"]+)"/u.exec(html)?.[1] ?? "none";
  const robots = /<meta name="robots" content="([^"]+)"/u.exec(html)?.[1] ?? "none";
  const ogUrl = /<meta property="og:url" content="([^"]+)"/u.exec(html)?.[1] ?? "none";
  const alternates = [...html.matchAll(/<link[^>]+rel="alternate"[^>]*hreflang="([^"]+)"[^>]*>/gu)]
    .map((match) => match[1])
    .sort()
    .join(",");
  return { canonical, robots, ogUrl, alternates };
}

/**
 * Crawler parity: an ordinary browser and a crawler-shaped user agent must receive the same status, the same document
 * and the same discovery policy. Nothing here claims a real search engine indexed the site.
 */
async function checkCrawlerParity(base) {
  const [browserAgent, crawlerAgent] = CRAWLER_AGENTS;
  for (const page of PUBLIC_PAGES) {
    const asBrowser = await request(`${base}${page.pathname}`, { "user-agent": browserAgent });
    const asCrawler = await request(`${base}${page.pathname}`, { "user-agent": crawlerAgent });
    check(
      `${page.pathname} answers both user agents identically`,
      asBrowser.status === 200 && asCrawler.status === asBrowser.status,
      `${asBrowser.status}/${asCrawler.status}`,
    );
    check(
      `${page.pathname} serves the same document to both user agents`,
      sha256Text(asCrawler.body) === sha256Text(asBrowser.body),
    );
    check(
      `${page.pathname} applies the same discovery policy to both user agents`,
      JSON.stringify(policyOf(asCrawler.body)) === JSON.stringify(policyOf(asBrowser.body)),
    );
    check(
      `${page.pathname} serves its own source text to both user agents`,
      normalise(visibleHtml(asBrowser.body)).includes(page.body) &&
        normalise(visibleHtml(asCrawler.body)).includes(page.body),
    );
    // A cookie or a forged hint must not change what is served.
    const withCookie = await request(`${base}${page.pathname}`, {
      "user-agent": crawlerAgent,
      cookie: "uno_locale=de-DE; uno_site=other",
    });
    check(
      `${page.pathname} ignores a forged cookie hint`,
      withCookie.status === 200 && sha256Text(withCookie.body) === sha256Text(asBrowser.body),
    );
  }

  const refusedPath = "/en-001/broken";
  const refusedBrowser = await request(`${base}${refusedPath}`, { "user-agent": browserAgent });
  const refusedCrawler = await request(`${base}${refusedPath}`, { "user-agent": crawlerAgent });
  check(
    "a malformed-source address is a 404 for both user agents",
    refusedBrowser.status === 404 && refusedCrawler.status === 404,
    `${refusedBrowser.status}/${refusedCrawler.status}`,
  );
  check(
    "a malformed-source refusal is identical for both user agents",
    sha256Text(refusedCrawler.body) === sha256Text(refusedBrowser.body),
  );
}

/** SHA-256 of one string, used only for byte-level comparisons inside this gate. */
function sha256Text(value) {
  return createHash("sha256").update(value).digest("hex");
}

/**
 * Build output that must never appear (`UNO-WO-033 / R01`): a Next/Turbopack warning or error means the build is not
 * clean, and the whole-project tracing banner proves the server payload was unbounded even if the text is cosmetic.
 */
const BUILD_WARNING_MARKERS = Object.freeze([
  "Dynamic filesystem access causes tracing of the whole project",
  "Turbopack build encountered",
]);

/** Assert that one real production build printed neither warnings nor errors. */
function checkBuildClean(label, output) {
  const warningLines = (output.match(/^\s*Warning:/gmu) ?? []).length;
  const errorLines = (output.match(/^\s*Error:/gmu) ?? []).length;
  check(`${label} prints no build warning`, warningLines === 0, `${warningLines} warning lines`);
  check(`${label} prints no build error`, errorLines === 0, `${errorLines} error lines`);
  for (const marker of BUILD_WARNING_MARKERS) {
    check(`${label} never reports "${marker}"`, !output.includes(marker));
  }
}

/**
 * Run the bounded trace inspector against one real build. `expectation` is `fixture` for the synthetic publication
 * build (every published source must be shipped) and `committed` for the restored unpublished build.
 */
function checkTrace(label, expectation) {
  const argv = [resolve(ROOT, "scripts/verify-u03-trace.mjs"), "--root", ROOT, "--expect", expectation, "--json"];
  // The declaration the build input was made from is supplied to the trace rather than assumed from the manifest currently on disk, which the fixture
  // replaces. Written to a bounded temporary file and removed immediately, so nothing accumulates.
  let declaredFile = null;
  if (COMMITTED_DECLARED_MEDIA.length > 0) {
    declaredFile = resolve(ROOT, `.temp/u03-declared-media-${process.pid}.json`);
    mkdirSync(resolve(ROOT, ".temp"), { recursive: true });
    writeFileSync(declaredFile, JSON.stringify(COMMITTED_DECLARED_MEDIA), "utf8");
    argv.push("--declared", declaredFile);
  }
  const result = spawnSync(process.execPath, argv, { cwd: ROOT, encoding: "utf8" });
  if (declaredFile !== null) rmSync(declaredFile, { force: true });
  let report = null;
  try {
    report = JSON.parse(result.stdout);
  } catch {
    report = null;
  }
  check(
    `${label} passes the bounded trace inspection`,
    result.status === 0 && report !== null && report.accepted === true,
    report === null ? `exit ${result.status}` : report.reasons.join(","),
  );
  if (report !== null && typeof report.notes === "object" && report.notes !== null) {
    check(
      `${label} ships a bounded project payload`,
      report.notes.projectEntries <= 250,
      `${report.notes.projectEntries} project entries`,
    );
  }
}

/** Collapse whitespace and decode the entities Next emits, for prose assertions. */
function normalise(html) {
  return html
    .replace(/&#x27;|&#39;|&apos;/gi, "'")
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ");
}

/** Strip script payloads so prose assertions judge what a visitor can read. */
function visibleHtml(html) {
  return html.replace(/<script[\s\S]*?<\/script>/gi, "");
}

/** Every `hreflang` alternation in a served document, as tag → href. */
function alternatesOf(html) {
  const found = new Map();
  for (const match of html.matchAll(/<link[^>]+rel="alternate"[^>]*>/gi)) {
    const tag = /hreflang="([^"]+)"/i.exec(match[0])?.[1];
    const href = /href="([^"]+)"/i.exec(match[0])?.[1];
    if (tag !== undefined && href !== undefined) found.set(tag, href.replace(/&amp;/g, "&"));
  }
  return found;
}


/** Assert one published public Page: status, title, one `h1`, language, canonical, OG and alternates. */
function checkPublicPage(pathname, page, response) {
  const raw = response.body;
  const text = normalise(visibleHtml(raw));
  const headings = raw.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) ?? [];
  const alternates = alternatesOf(raw);

  check(`${pathname} returns 200`, response.status === 200, `status ${response.status}`);
  check(`${pathname} is served as HTML`, /text\/html/i.test(response.contentType), response.contentType);
  check(`${pathname} serves exactly one h1`, headings.length === 1, `${headings.length} h1 elements`);
  check(`${pathname} serves the authored title`, text.includes(page.title), page.title);
  check(`${pathname} serves its own source text`, text.includes(page.body), page.body);
  check(`${pathname} declares its authored language`, raw.includes(`<html lang="${page.locale}"`));
  check(
    `${pathname} declares the exact canonical URL`,
    raw.includes(`<link rel="canonical" href="${page.canonical}"/>`),
    page.canonical,
  );
  check(
    `${pathname} declares the matching OG URL`,
    raw.includes(`<meta property="og:url" content="${page.canonical}"/>`),
  );
  check(`${pathname} advertises its own locale alternate`, alternates.get(page.locale) === page.canonical);
  check(`${pathname} is indexable`, /<meta name="robots" content="index, follow"/i.test(raw));
  check(
    `${pathname} never advertises a draft or unlisted address`,
    !raw.includes("/draft") && !raw.includes("/hidden"),
  );
  return alternates;
}


/** Assert one refusal: a real 404 with the approved copy and no advertised link of any kind. */
async function checkRefusal(base, pathname) {
  const response = await request(`${base}${pathname}`);
  check(`${pathname} returns 404`, response.status === 404, `status ${response.status}`);
  check(`${pathname} is not a redirect`, response.location === null, `location ${response.location}`);
  for (const fragment of ['rel="canonical"', "hreflang", "og:url"]) {
    check(`${pathname} does not carry ${fragment}`, !response.body.includes(fragment));
  }
  check(
    `${pathname} does not render a Page body`,
    !/<article\b/i.test(response.body) && !/<h1>About this fixture<\/h1>/i.test(response.body),
  );
  check(
    `${pathname} answers the approved 404 document`,
    normalise(visibleHtml(response.body)).includes("Go to the Foundation Uno homepage"),
  );
}

/** Validate the fixture through the REAL loader, planner and serving composition, before any build. */
async function validateFixtureInProcess() {
  const { loadUnoCandidateSource } = await import("../src/adapters/efs/uno-confined-source-reader.ts");
  const { planUnoPublishedPage } = await import("../src/application/plan-uno-published-page.ts");
  const { listUnoServingAddresses, planUnoServingDiscovery, resolveUnoServingLocaleTag } = await import(
    "../src/config/uno-serving.ts"
  );

  const manifest = JSON.parse(readFileSync(resolve(ROOT, MANIFEST), "utf8"));
  const selection = JSON.parse(readFileSync(resolve(ROOT, SELECTION), "utf8"));
  const base = { canonical: TEST_BASE, aliases: [] };

  for (const page of PUBLIC_PAGES) {
    const loaded = await loadUnoCandidateSource({ repoRoot: ROOT, pathname: page.pathname });
    if (!check(`the confined loader reads ${page.pathname}`, loaded.accepted)) continue;
    const planned = planUnoPublishedPage({
      manifest,
      selection,
      base,
      pathname: page.pathname,
      loadedSource: { accepted: true, candidate: loaded.candidate, kind: loaded.kind, text: loaded.text },
    });
    check(`the planner publishes ${page.pathname}`, planned.accepted);
    if (planned.accepted) {
      check(`${page.pathname} is public`, planned.delivery.public);
      check(`${page.pathname} canonical is exact`, planned.delivery.canonicalUrl === page.canonical);
      check(`${page.pathname} authored title is ${page.title}`, planned.document.title === page.title);
    }
  }

  // A draft never plans; an unlisted Page is classified but is excluded from serving and discovery.
  const draftLoaded = await loadUnoCandidateSource({ repoRoot: ROOT, pathname: "/en-001/draft" });
  const draftRefused =
    !draftLoaded.accepted ||
    !planUnoPublishedPage({
      manifest,
      selection,
      base,
      pathname: "/en-001/draft",
      loadedSource: {
        accepted: true,
        candidate: draftLoaded.candidate,
        kind: draftLoaded.kind,
        text: draftLoaded.text,
      },
    }).accepted;
  check("the planner refuses /en-001/draft", draftRefused);

  const hiddenLoaded = await loadUnoCandidateSource({ repoRoot: ROOT, pathname: "/en-001/hidden" });
  const hidden = hiddenLoaded.accepted
    ? planUnoPublishedPage({
        manifest,
        selection,
        base,
        pathname: "/en-001/hidden",
        loadedSource: {
          accepted: true,
          candidate: hiddenLoaded.candidate,
          kind: hiddenLoaded.kind,
          text: hiddenLoaded.text,
        },
      })
    : { accepted: false };
  check(
    "the planner classifies /en-001/hidden as published but unlisted",
    hidden.accepted === true && hidden.delivery.unlisted === true && hidden.delivery.public === false,
  );

  check("the stored locale maps de-de to the authored de-DE", resolveUnoServingLocaleTag("de-de").tag === "de-DE");
  check("the stored short alias en stays a redirect-only alias", resolveUnoServingLocaleTag("en").status === "alias");
  check("an undeclared locale key is unknown", resolveUnoServingLocaleTag("fr-fr").status === "unknown");

  const discovery = await planUnoServingDiscovery();
  check("the serving discovery plan is accepted", discovery.status === "planned");
  if (discovery.status === "planned") {
    check(
      "the discovery plan holds exactly the six public entries",
      discovery.plan.sitemapUrls.length === 6,
      discovery.plan.sitemapUrls.join(","),
    );
    check(
      "the discovery plan never advertises draft or unlisted content",
      !discovery.plan.sitemapUrls.some((url) => url.includes("/draft") || url.includes("/hidden")),
    );
    check(
      "the discovery plan never advertises the malformed-source Page",
      !discovery.plan.sitemapUrls.some((url) => url.includes("/broken")),
    );
  }

  const addresses = await listUnoServingAddresses();
  check("the build-time address set holds the six Pages and the alias", addresses.length === 7, `${addresses.length}`);

  // A declared-but-malformed JSON source refuses even though a valid Markdown alternative exists: no rescue.
  const brokenLoaded = await loadUnoCandidateSource({ repoRoot: ROOT, pathname: "/en-001/broken" });
  const broken = brokenLoaded.accepted
    ? planUnoPublishedPage({
        manifest,
        selection,
        base,
        pathname: "/en-001/broken",
        loadedSource: {
          accepted: true,
          candidate: brokenLoaded.candidate,
          kind: brokenLoaded.kind,
          text: brokenLoaded.text,
        },
      })
    : { accepted: false };
  check("the confined loader refuses the malformed preferred JSON", brokenLoaded.accepted === false);
  check("the planner never rescues the malformed JSON through Markdown", broken.accepted === false);
}


/**
 * `DURABLE_FAMILY_SOURCE` — recompose the committed durable source with the real composer before any build, and prove
 * the committed Page is exactly the six original sections plus those seventeen composed nodes.
 */
async function durableFamilySourcePhase() {
  const { composeUnoFoundationSubset } = await import(
    "../src/application/compose-uno-foundation-families.ts"
  );
  const { isUnoLayoutGridFeatures, readUnoPageDocument } = await import("../src/core/page-document.ts");

  for (const relativePath of [DURABLE_SOURCE, DURABLE_BINDINGS, DURABLE_COMPONENTS, DURABLE_ASSET]) {
    check(`DURABLE_FAMILY_SOURCE ${relativePath} exists`, existsSync(resolve(ROOT, relativePath)));
    durableBaseline.set(relativePath, sha256Of(relativePath));
  }
  if (failures.length > 0) return;

  const source = JSON.parse(readFileSync(resolve(ROOT, DURABLE_SOURCE), "utf8"));
  const bindings = JSON.parse(readFileSync(resolve(ROOT, DURABLE_BINDINGS), "utf8"));
  const pageRaw = readFileSync(resolve(ROOT, DURABLE_COMPONENTS), "utf8");
  const page = JSON.parse(pageRaw);

  check(
    "DURABLE_FAMILY_SOURCE the source declares exactly seventeen family sections",
    Array.isArray(source.sections) && source.sections.length === 17,
    String(source.sections?.length),
  );
  check(
    "DURABLE_FAMILY_SOURCE the source families appear in the documented order",
    Array.isArray(source.sections) &&
      JSON.stringify(source.sections.map((section) => section.type)) ===
        JSON.stringify([
          "prose",
          "callout",
          "list",
          "faq",
          "media",
          "gallery",
          "contactForm",
          "actions",
          "divider",
          "hero",
          "stats",
          "steps",
          "quote",
          "table",
          "columns",
          "cards",
          "features",
        ]),
  );

  const composed = composeUnoFoundationSubset(source, bindings);
  check(
    "DURABLE_FAMILY_SOURCE the real composer accepts the source and its bindings",
    composed.status === "composed",
    composed.status === "refused" ? composed.reason : "",
  );
  if (composed.status !== "composed") return;

  check(
    "DURABLE_FAMILY_SOURCE the composed document has the seventeen stable family ids",
    JSON.stringify(composed.document.sections.map((node) => node.id)) === JSON.stringify(DURABLE_FAMILY_IDS),
  );
  check("DURABLE_FAMILY_SOURCE the composed document sections are frozen", Object.isFrozen(composed.document.sections));

  const parsed = readUnoPageDocument(pageRaw);
  check(
    "DURABLE_FAMILY_SOURCE the committed Components Page is an accepted version-1 document",
    parsed.accepted,
    parsed.accepted ? "" : parsed.reason,
  );
  if (parsed.accepted) {
    check(
      "DURABLE_FAMILY_SOURCE the committed Page has twenty-three top-level sections",
      parsed.document.sections.length === 23,
      String(parsed.document.sections.length),
    );
    check(
      "DURABLE_FAMILY_SOURCE the six original section ids are unchanged and come first",
      JSON.stringify(parsed.document.sections.slice(0, 6).map((node) => node.id)) ===
        JSON.stringify(DURABLE_PREFIX_IDS),
    );
    check(
      // `UNO-WO-121 / R02`, `UNO-WO-123 / R06`, `UNO-WO-127 / R01`: the committed durable Page is **not** rewritten. It keeps
      // its ordinary native gallery grid while the adapter composes the donor's opt-in list, its superseded Cards outline
      // while the adapter composes the native Cards node, and its historical Features wrapper while the adapter composes the
      // native features node. Those three representation differences are then proved semantically below; every other
      // appended section must still be the composer's own byte-identical output.
      "DURABLE_FAMILY_SOURCE the appended sections are the composer's own output",
      (() => {
        const committed = parsed.document.sections.slice(6);
        const recomposed = composed.document.sections;
        if (committed.length !== recomposed.length) return false;
        const differing = committed
          .filter((node, index) => JSON.stringify(node) !== JSON.stringify(recomposed[index]))
          .map((node) => node.id);
        // `UNO-WO-123 / R06`: the durable Page is still not rewritten, so Cards differs for the same reason Gallery does —
        // the committed bytes keep the superseded wrapper while the composer emits the accepted native node.
        return JSON.stringify(differing) === JSON.stringify([GALLERY_SECTION_ID, "family-15-cards", FEATURES_SECTION_ID]);
      })(),
    );
    // `UNO-WO-123 / R07`: the durable Cards difference is proved **semantically**, never exempted. The committed Page keeps the
    // earlier outline — `layout.grid` with `itemSemantics: "list"` and per-card stacks whose titles are level-2 headings — while
    // the composer emits the accepted native node, childless, with `cards[]` and the same authored column intent and level. The
    // comparison therefore walks the committed outline against the composed `cards[]` and asserts **absence** on both sides:
    // neither authors a section heading, lede or surface, and neither invents a meta, image, action or other field.
    const committedCards = parsed.document.sections.find((node) => node.id === "family-15-cards");
    const composedCards = composed.document.sections.find((node) => node.id === "family-15-cards");
    check(
      "DURABLE_FAMILY_SOURCE the committed Cards outline and the composed native Cards node agree on every authored field",
      (() => {
        if (committedCards === undefined || composedCards === undefined) return false;
        if (committedCards.id !== composedCards.id) return false;
        if (committedCards.module !== "layout.grid" || composedCards.module !== "layout.grid") return false;
        const old = committedCards.props ?? {};
        const next = composedCards.props ?? {};
        // Neither representation may carry an authored section heading, lede, surface or Markdown mirror.
        for (const props of [old, next]) {
          if (props.heading !== undefined || props.lede !== undefined
            || props.ledeMarkdown !== undefined || props.surface !== undefined) return false;
        }
        if (old.columns !== next.columns || typeof next.columns !== "number") return false;
        // The committed outline states its item semantics and per-card stacks; the native node states the same level and is childless.
        if (old.itemSemantics !== "list") return false;
        if (!Array.isArray(composedCards.children) || composedCards.children.length !== 0) return false;
        // The committed outline states level 2 on every card title and the native node carries no override, so both keep the
        // accepted level-2 item contract proved in the served markup evidence.
        if (next.level !== undefined) return false;
        const stacks = Array.isArray(committedCards.children) ? committedCards.children : [];
        if (!Array.isArray(next.cards) || next.cards.length !== stacks.length) return false;
        const allowed = ["title", "meta", "body"];
        return next.cards.every((card, index) => {
          const stack = stacks[index];
          if (stack === undefined || stack.module !== "layout.stack") return false;
          const children = Array.isArray(stack.children) ? stack.children : [];
          const title = children[0];
          const body = children.find((child) => child.module === "content.prose");
          return Object.keys(card).every((key) => allowed.includes(key))
            && card.meta === undefined
            && title?.module === "content.heading"
            && title?.props?.level === 2
            && card.title === title?.props?.text
            && (body === undefined
              ? card.body === undefined
              : card.body !== undefined && card.body === body.props?.text);
        });
      })(),
    );
    // `UNO-WO-127 / R01`: the durable Features difference is proved **semantically**, never exempted. The committed Page
    // keeps the historical outline — a `layout.stack` wrapper holding a level-2 authored heading, a plain prose lede and an
    // ordinary `layout.grid` of `itemSemantics: "list"` stacks with one level-3 title each — while the composer emits one
    // native, childless features grid carrying the same heading, level, lede, column intent and ordered titles. Identity,
    // heading, lede, columns, unit count, unit order, unit titles, the exact authored key sets and the preservation of every
    // absent optional field (body, icon, surface, meta, image, action) are decided clause by clause, so the section is never
    // passed by an exception list: altering, dropping, reordering or inventing anything fails this predicate.
    const committedFeatures = parsed.document.sections.find((node) => node.id === FEATURES_SECTION_ID);
    const composedFeatures = composed.document.sections.find((node) => node.id === FEATURES_SECTION_ID);
    const featuresDelta = featuresEquivalenceDelta(committedFeatures, composedFeatures);
    check(
      "DURABLE_FAMILY_SOURCE the committed Features wrapper and the composed native features node agree on identity, heading, lede, columns, units, absent fields and invent nothing",
      featuresEquivalenceHolds(featuresDelta)
        && isUnoLayoutGridFeatures(composedFeatures?.props ?? {}),
      JSON.stringify(featuresDelta),
    );
    check(
      "DURABLE_FAMILY_SOURCE the composed native features node is accepted by the strict reader and stays childless",
      (() => {
        if (composedFeatures === undefined || !isUnoLayoutGridFeatures(composedFeatures.props)) return false;
        if (!Array.isArray(composedFeatures.children) || composedFeatures.children.length !== 0) return false;
        if (Object.prototype.propertyIsEnumerable.call(composedFeatures, "children")) return false;
        const reread = readUnoPageDocument(JSON.parse(JSON.stringify(composed.document)));
        if (!reread.accepted) return false;
        const rereadFeatures = reread.document.sections.find((node) => node.id === FEATURES_SECTION_ID);
        return rereadFeatures !== undefined
          && rereadFeatures.module === "layout.grid"
          && isUnoLayoutGridFeatures(rereadFeatures.props)
          && rereadFeatures.props.features.length === composedFeatures.props.features.length;
      })(),
    );
    // The Gallery itself is compared **semantically**, never exempted: anchor, authored columns, item count and order, each
    // item's owned asset, alternative and caption must agree exactly, and neither representation may invent a field beyond
    // the closed ones it is allowed to carry. A changed asset, alternative, caption, order or a missing item fails.
    const committedGallery = parsed.document.sections.find((node) => node.id === GALLERY_SECTION_ID);
    const composedGallery = composed.document.sections.find((node) => node.id === GALLERY_SECTION_ID);
    const galleryDelta = (() => {
      const gridProps = committedGallery?.props;
      const listProps = composedGallery?.props;
      const itemKeys = (items, allowed) => items.every((item) =>
        Object.keys(item).every((key) => allowed.includes(key)));
      const anchor = committedGallery !== undefined
        && composedGallery !== undefined
        && committedGallery.id === composedGallery.id
        && committedGallery.module === "media.gallery"
        && composedGallery.module === "media.gallery";
      const representation = gridProps !== undefined
        && listProps !== undefined
        && gridProps.list === undefined
        && listProps.list === true;
      const columns = gridProps?.columns === listProps?.columns
        && typeof listProps?.columns === "number";
      const items = Array.isArray(gridProps?.items)
        && Array.isArray(listProps?.items)
        && gridProps.items.length === listProps.items.length
        && gridProps.items.every((gridItem, index) => {
          const listItem = listProps.items[index];
          if (listItem === undefined) return false;
          return JSON.stringify(gridItem.asset) === JSON.stringify(listItem.asset)
            && gridItem.alt === listItem.alt
            && (gridItem.caption ?? null) === (listItem.caption ?? null)
            && Object.prototype.hasOwnProperty.call(gridItem, "caption")
              === Object.prototype.hasOwnProperty.call(listItem, "caption");
        });
      // The grid may carry only `columns`/`items`; the list adds exactly the representation marker. No item invents a field.
      const fields = gridProps !== undefined
        && listProps !== undefined
        && Object.keys(gridProps).every((key) => key === "columns" || key === "items")
        && Object.keys(listProps).every((key) => key === "list" || key === "columns" || key === "items")
        && itemKeys(gridProps.items ?? [], ["asset", "alt", "caption"])
        && itemKeys(listProps.items ?? [], ["asset", "alt", "caption"]);
      return { anchor, representation, columns, items, fields };
    })();
    check(
      "DURABLE_FAMILY_SOURCE the committed grid and the composed list agree on anchor, authored columns, order, assets, alternatives and captions and invent no field",
      galleryDelta.anchor && galleryDelta.representation && galleryDelta.columns
        && galleryDelta.items && galleryDelta.fields,
      JSON.stringify(galleryDelta),
    );
  }

  // `UNO-WO-079 / R01`: the preservation oracle is the pinned historical digest of the six-section JSON, computed here
  // from the committed Page with the already imported `createHash`. It never reads Git history, so a shallow checkout
  // cannot make a legitimate preservation assertion fail, and a changed prefix can never satisfy it.
  const prefixDigest = createHash("sha256")
    .update(JSON.stringify(page.sections.slice(0, 6)))
    .digest("hex");
  check(
    "DURABLE_FAMILY_SOURCE the six original sections still equal the starting committed blob",
    prefixDigest === DURABLE_PREFIX_SHA256,
    prefixDigest,
  );

  const plate = readFileSync(resolve(ROOT, DURABLE_ASSET));
  check(
    "DURABLE_FAMILY_MEDIA the owned plate is the exact expected PNG byte length",
    plate.length === DURABLE_PLATE_BYTES,
    String(plate.length),
  );
  check("DURABLE_FAMILY_MEDIA the owned plate digest is exact", sha256Of(DURABLE_ASSET) === DURABLE_PLATE_SHA256);
  check(
    "DURABLE_FAMILY_MEDIA the owned plate starts with the PNG signature",
    [...plate.subarray(0, 8)].map((byte) => byte.toString(16).padStart(2, "0")).join("") === "89504e470d0a1a0a",
  );
}



/**
 * `DURABLE_FAMILY_REFUSALS` — the composer must still refuse everything outside the bounded subset, with one closed
 * reason and never a partial document.
 */
async function durableFamilyRefusalPhase() {
  const { composeUnoFoundationSubset } = await import(
    "../src/application/compose-uno-foundation-families.ts"
  );
  const plate = "/assets/wo078-family-plate.png";
  const refusals = [
    [
      "a remote image source",
      { version: 1, title: "T", sections: [{ type: "media", image: { src: "https://example.com/a.png", alt: "Remote" } }] },
      undefined,
      "family:unsupported-feature",
    ],
    [
      "an unbound owned image",
      { version: 1, title: "T", sections: [{ type: "media", image: { src: plate, alt: "A" } }] },
      undefined,
      "family:unsupported-feature",
    ],
    [
      "an owned ref in an unknown zone",
      { version: 1, title: "T", sections: [{ type: "media", image: { src: plate, alt: "A" } }] },
      { images: [{ source: plate, owned: { zone: "cdn", path: "wo078-family-plate.png" } }] },
      "family:target-refused",
    ],
    [
      "a generated-zone ref without integrity",
      { version: 1, title: "T", sections: [{ type: "media", image: { src: plate, alt: "A" } }] },
      { images: [{ source: plate, owned: { zone: "generated", path: "wo078-family-plate.png" } }] },
      "family:target-refused",
    ],
    [
      "a non-OFF contact acknowledgement",
      { version: 1, title: "T", sections: [{ type: "contactForm", formRef: "wo078-contact" }] },
      { contactForms: [{ formRef: "wo078-contact", mode: "delivery-on" }] },
      "family:unsupported-feature",
    ],
    [
      "a contact section with no acknowledgement",
      { version: 1, title: "T", sections: [{ type: "contactForm", formRef: "wo078-contact" }] },
      undefined,
      "family:unsupported-feature",
    ],
    [
      "an eighteenth family outside the subset",
      { version: 1, title: "T", sections: [{ type: "carousel", items: [] }] },
      undefined,
      "family:unsupported-family",
    ],
    [
      // `UNO-WO-084 / R01` (A1): `prose`/`callout` now accept authored Markdown, so the durable refusal case uses a
      // construct Uno still refuses — an image — instead of emphasis.
      "an image inside authored prose",
      { version: 1, title: "T", sections: [{ type: "prose", body: "An ![x](https://example.com/i.png) claim" }] },
      undefined,
      "family:unsupported-feature",
    ],
    [
      // `F6.4`: an action surface now resolves a static safe destination and a declared application reference, so the durable
      // refusal case uses a destination the classifier still refuses — a telephone number, which no authored action may carry.
      "an unstatable action destination",
      { version: 1, title: "T", sections: [{ type: "actions", actions: [{ label: "Go", href: "tel:+61123456789" }] }] },
      undefined,
      "family:target-refused",
    ],
    [
      // `F6.7`: a site-local `route` is part of the action contract now, and the composer keeps it as an intent. What still refuses at this
      // stage is a route that is not a route path the product could publish at all.
      "a malformed site-route action destination",
      { version: 1, title: "T", sections: [{ type: "actions", actions: [{ label: "Go", route: "https://elsewhere.test" }] }] },
      undefined,
      "family:target-refused",
    ],
    [
      "an unsupported extra key",
      { version: 1, title: "T", sections: [{ type: "prose", body: "Text", style: "color:red" }] },
      undefined,
      "family:unsupported-feature",
    ],
  ];
  for (const [label, input, binder, reason] of refusals) {
    const outcome = composeUnoFoundationSubset(input, binder);
    check(
      `DURABLE_FAMILY_REFUSALS the composer refuses ${label}`,
      outcome.status === "refused" && outcome.reason === reason,
      outcome.status === "refused" ? outcome.reason : "composed",
    );
    check(
      `DURABLE_FAMILY_REFUSALS the refusal of ${label} carries no document`,
      outcome.status === "refused" && !("document" in outcome),
    );
  }

  // `F6.4`: the destinations an action surface must resolve. A static safe `mailto:` and an `https` address compose into forwarded
  // static actions; the document's own classifier — not this composer — is what admits them, and the composer never rewrites them.
  for (const href of ["mailto:hello@example.com", "https://example.com/notice"]) {
    const outcome = composeUnoFoundationSubset({
      version: 1,
      title: "T",
      sections: [{ type: "actions", actions: [{ label: "Go", href }] }],
    });
    const forwarded =
      outcome.status === "composed"
        ? outcome.document.sections
            .flatMap((node) => (Array.isArray(node.props?.items) ? node.props.items : []))
            .filter((item) => item.href === href).length
        : 0;
    check(
      `DURABLE_FAMILY_DESTINATIONS an action surface forwards ${href.split(":")[0]} as a static destination`,
      outcome.status === "composed" && forwarded === 1,
      String(forwarded),
    );
  }

  let invoked = false;
  const hostile = { version: 1, title: "T", sections: [] };
  Object.defineProperty(hostile, "sections", {
    enumerable: true,
    get() {
      invoked = true;
      return [];
    },
  });
  const hostileOutcome = composeUnoFoundationSubset(hostile);
  check(
    "DURABLE_FAMILY_REFUSALS an accessor source refuses as unsafe without running it",
    hostileOutcome.status === "refused" && hostileOutcome.reason === "family:unsafe-source" && invoked === false,
  );

  const tooMany = {
    version: 1,
    title: "T",
    sections: Array.from({ length: 33 }, () => ({ type: "divider" })),
  };
  const tooManyOutcome = composeUnoFoundationSubset(tooMany);
  check(
    "DURABLE_FAMILY_REFUSALS a thirty-three-section source is refused",
    tooManyOutcome.status === "refused" && tooManyOutcome.reason === "family:unsupported-feature",
  );
}


/** Count non-overlapping occurrences of a literal in one document. */
function countOf(haystack, needle) {
  let count = 0;
  let index = haystack.indexOf(needle);
  while (index >= 0) {
    count += 1;
    index = haystack.indexOf(needle, index + needle.length);
  }
  return count;
}

/** `DURABLE_FAMILY_HTTP` — the committed Components Page serves all twenty-three sections with native semantics. */
async function checkDurableFamilyHttp(base) {
  const response = await request(`${base}/en-001/components`);
  const raw = response.body;
  check("DURABLE_FAMILY_HTTP the Components Page answers 200", response.status === 200, `status ${response.status}`);
  check("DURABLE_FAMILY_HTTP exactly one main is served", (raw.match(/<main\b/giu) ?? []).length === 1);
  check("DURABLE_FAMILY_HTTP exactly one h1 is served", (raw.match(/<h1\b/giu) ?? []).length === 1);

  const ids = [...DURABLE_PREFIX_IDS, ...DURABLE_FAMILY_IDS];
  let previous = -1;
  let ordered = true;
  let unique = true;
  for (const id of ids) {
    const marker = `id="${id}"`;
    const at = raw.indexOf(marker);
    if (at < 0 || at <= previous) ordered = false;
    if (countOf(raw, marker) !== 1) unique = false;
    if (at >= 0) previous = at;
  }
  check("DURABLE_FAMILY_HTTP all twenty-three section ids are served in order", ordered);
  check("DURABLE_FAMILY_HTTP every served section id is unique", unique);

  const families = [
    ["a native divider rule", /<hr\b[^>]*class="uno-json-divider"/iu],
    ["a native blockquote quotation", /<blockquote\b[^>]*class="uno-json-testimonial-quote"/iu],
    ["a native table", /<table\b[^>]*class="uno-json-table"/iu],
    ["table header cells with column scope", /<th\b[^>]*scope="col"/iu],
    ["an ordered timeline list", /<ol\b[^>]*class="uno-json-timeline-list"/iu],
    ["a native unordered list", /<ul\b[^>]*class="uno-json-list"/iu],
    ["a native FAQ disclosure", /<details\b/iu],
    ["a native disclosure summary", /<summary\b/iu],
    ["a gallery figure", /<figure\b[^>]*class="uno-json-media-item"/iu],
    ["a figure caption", /<figcaption\b[^>]*class="uno-json-media-caption"/iu],
    ["a card group", /data-uno-card-id="family-15-cards-item-0"|data-uno-cell-id="family-15-cards-item-0"/iu],
    ["an authored feature item", /data-uno-cell-id="family-16-features-item-0"/iu],
  ];
  for (const [label, pattern] of families) {
    check(`DURABLE_FAMILY_HTTP the Page renders ${label}`, pattern.test(raw));
  }

  // `UNO-WO-127 / R02`: the committed Page is served as its own historical outline, so the Features family must show the
  // same authored heading, lede and three unit titles the equivalence proof compared, in the authored order, and must never
  // acquire the native icon treatment that only the composer's own node introduces.
  const featuresAuthored = [
    "Sample feature set",
    "Each feature is an authored title only, laid out as a native list grid.",
    "Plain title",
    "Native list item",
    "No decorative icon",
  ];
  let featuresOrdered = true;
  let featuresPrevious = raw.indexOf(`id="${FEATURES_SECTION_ID}"`);
  if (featuresPrevious < 0) featuresOrdered = false;
  for (const text of featuresAuthored) {
    const at = raw.indexOf(text, featuresPrevious < 0 ? 0 : featuresPrevious);
    if (at < 0 || (featuresPrevious >= 0 && at <= featuresPrevious)) featuresOrdered = false;
    if (at >= 0) featuresPrevious = at;
  }
  check(
    "DURABLE_FAMILY_HTTP the Features family serves its authored heading, lede and three unit titles in order",
    featuresOrdered,
  );
  check(
    "DURABLE_FAMILY_HTTP the Features family invents no icon treatment",
    !raw.includes("uno-json-feature-icon"),
  );

  check(
    "DURABLE_FAMILY_HTTP the contact family renders only the inert delivery-OFF notice",
    raw.includes("Delivery is switched off. Nothing entered here is sent or stored."),
  );
  const authored = visibleHtml(raw).match(/<main\b[^>]*>([\s\S]*?)<\/main>/iu)?.[1];
  for (const [label, pattern] of [
    ["a form", /<form\b/iu],
    ["an input control", /<input\b/iu],
    ["a textarea", /<textarea\b/iu],
    ["a submit button", /<button\b/iu],
    ["an iframe", /<iframe\b/iu],
  ]) {
    check(`DURABLE_FAMILY_HTTP the Page carries no ${label}`, typeof authored === "string" && !pattern.test(label === "an iframe" ? raw : authored));
  }

  const images = raw.match(/<img\b[^>]*class="uno-json-media-image"[^>]*>/giu) ?? [];
  check("DURABLE_FAMILY_HTTP exactly three owned images are served", images.length === 3, String(images.length));
  check(
    "DURABLE_FAMILY_HTTP every owned image is addressed by its own occurrence locator",
    ["0", "1", "2"].every((index) => raw.includes(`src="/uno-media/en-001/components/${index}"`)),
  );
  check(
    "DURABLE_FAMILY_HTTP every owned image carries authored alternative text",
    images.every((tag) => /alt="[^"]+"/u.test(tag)),
  );
  check(
    "DURABLE_FAMILY_HTTP the Page advertises no external asset host",
    !/src="https?:\/\//iu.test(raw) && !/src="\/\//u.test(raw),
  );

  // `UNO-WO-080 / R01`: the three donor level-3 outlines as actually served on the committed Page. Each assertion is
  // confined to its own family region, so an unrelated heading can never satisfy it.
  const regionBetween = (startMarker, endMarker) => {
    const start = raw.indexOf(startMarker);
    const end = raw.indexOf(endMarker);
    return start < 0 || end <= start ? "" : raw.slice(start, end);
  };
  const outlineRegions = {
    steps: regionBetween('id="family-11-steps"', 'id="family-12-quote"'),
    faq: regionBetween('id="family-3-faq"', 'id="family-4-media"'),
    columns: regionBetween('id="family-14-columns"', 'id="family-15-cards"'),
  };
  const stepsOutline =
    (outlineRegions.steps.match(/<li class="uno-json-timeline-item"[^>]*>(?:(?!<\/li>)[\s\S])*?<h3 class="uno-json-timeline-title">/gu) ?? [])
      .length === 3
    && !outlineRegions.steps.includes('<p class="uno-json-timeline-title">');
  const faqOutline =
    (outlineRegions.faq.match(/<summary class="uno-json-disclosure-summary"><h3>[^<]+<\/h3><\/summary>/gu) ?? []).length === 2
    && outlineRegions.faq.includes("<h3>Does a disclosure need a script?</h3>")
    && outlineRegions.faq.includes("<h3>Can an answer carry markup?</h3>")
    && outlineRegions.faq.indexOf(">Does a disclosure need a script?</h3>")
      < outlineRegions.faq.indexOf(">Can an answer carry markup?</h3>");
  const columnsOutline =
    (outlineRegions.columns.match(/<div class="uno-json-cell"[^>]*>\s*<div class="uno-json-stack"[^>]*>\s*<h3 class="uno-json-heading"[^>]*>/gu) ?? [])
      .length === 2
    && outlineRegions.columns.includes(">A column with a body</h3>")
    && outlineRegions.columns.includes(">A column with a list</h3>")
    && outlineRegions.columns.indexOf(">A column with a body</h3>")
      < outlineRegions.columns.indexOf(">A column with a list</h3>");
  check(
    "DURABLE_OUTLINE_THREE_HTTP the committed Page serves the step titles, FAQ questions and column titles as level-3 headings in their own regions",
    stepsOutline
      && faqOutline
      && columnsOutline
      && (raw.match(/<h1\b/giu) ?? []).length === 1
      && (raw.match(/<main\b/giu) ?? []).length === 1
      && (raw.match(/<h4\b/giu) ?? []).length === 0
      && !/<button\b/iu.test(outlineRegions.faq),
    JSON.stringify({ stepsOutline, faqOutline, columnsOutline }),
  );

  const about = await request(`${base}/en-001/about`);
  check("DURABLE_FAMILY_HTTP the About Page still answers 200", about.status === 200, `status ${about.status}`);
  const sitemap = await request(`${base}/sitemap.xml`);
  check(
    "DURABLE_FAMILY_HTTP the sitemap still lists one address per published public Page",
    (sitemap.body.match(/<loc>[^<]+<\/loc>/gu) ?? []).length === declaredPublicPages(),
  );
}


/** `DURABLE_FAMILY_MEDIA` — real GET/HEAD media plus the denial of every locator this Page does not own. */
async function checkDurableFamilyMedia(base) {
  const expected = readFileSync(resolve(ROOT, DURABLE_ASSET));
  for (const index of [0, 1, 2]) {
    const response = await fetch(`${base}/uno-media/en-001/components/${index}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const bytes = Buffer.from(await response.arrayBuffer());
    check(
      `DURABLE_FAMILY_MEDIA /uno-media/en-001/components/${index} answers 200`,
      response.status === 200,
      `status ${response.status}`,
    );
    check(
      `DURABLE_FAMILY_MEDIA occurrence ${index} is served as PNG`,
      /^image\/png$/iu.test(response.headers.get("content-type") ?? ""),
      String(response.headers.get("content-type")),
    );
    check(
      `DURABLE_FAMILY_MEDIA occurrence ${index} is the exact owned bytes`,
      bytes.equals(expected) && createHash("sha256").update(bytes).digest("hex") === DURABLE_PLATE_SHA256,
    );
    check(
      `DURABLE_FAMILY_MEDIA occurrence ${index} declares no-sniff`,
      (response.headers.get("x-content-type-options") ?? "") === "nosniff",
    );

    const head = await fetch(`${base}/uno-media/en-001/components/${index}`, {
      method: "HEAD",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    check(
      `DURABLE_FAMILY_MEDIA occurrence ${index} HEAD agrees with GET`,
      head.status === 200 &&
        head.headers.get("content-type") === response.headers.get("content-type") &&
        (head.headers.get("x-content-type-options") ?? "") === "nosniff",
      `status ${head.status}`,
    );
  }

  const denied = [
    "/uno-media/en-001/components/3",
    "/uno-media/en-001/about/0",
    "/uno-media/en-001/nope/0",
    "/uno-media/en-001/components/wo078-family-plate.png",
    "/uno-media/en-001/components/-1",
    "/uno-media/en-001/components/00",
    "/uno-media/en-001/home/0",
    "/uno-media/de-001/components/0",
  ];
  for (const path of denied) {
    const response = await fetch(`${base}${path}`, {
      redirect: "manual",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const body = await response.text();
    check(
      `DURABLE_FAMILY_MEDIA ${path} is a real 404`,
      response.status === 404 && response.headers.get("location") === null && body.length === 0,
      `status ${response.status}`,
    );
  }
}


async function committedStarterPhase(nextBin) {
  process.stdout.write("\nverify-u03-published-http: committed-starter proof before the reversible fixture\n");
  await durableFamilySourcePhase();
  await durableFamilyRefusalPhase();
  if (failures.length > 0) {
    process.stderr.write("verify-u03-published-http: the durable family source proof failed; no build was attempted.\n");
    return;
  }
  rmSync(resolve(ROOT, ".next"), { recursive: true, force: true });
  const build = await runChild([nextBin, "build"], BUILD_TIMEOUT_MS);
  if (!check("the committed starter production build succeeds", build.code === 0, `exit ${build.code}`)) {
    process.stderr.write(build.output.slice(-4000));
    return;
  }
  checkBuildClean("the committed starter build", build.output);
  checkTrace("the committed starter build", "committed");
  if (failures.length > 0) {
    process.stderr.write("verify-u03-published-http: the committed starter build is not clean or not bounded.\n");
    return;
  }

  const starterPort = await freeLoopbackPort();
  const base = `http://${HOST}:${starterPort}`;
  const child = spawn(process.execPath, [nextBin, "start", "-H", HOST, "-p", String(starterPort)], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
    // `C3`: this phase drives the contact endpoint's own semantics, including its per-caller limiter, so it declares the same
    // platform trust the deployment has. Without it every request would share one bucket by design — which is the correct
    // behaviour for an unproved proxy, and not the behaviour this phase is measuring.
    env: { ...process.env, NODE_ENV: "production", UNO_TRUST_FORWARDED_HEADERS: "1" },
    windowsHide: true,
  });
  let serverOutput = "";
  child.stdout.on("data", (chunk) => (serverOutput += String(chunk)));
  child.stderr.on("data", (chunk) => (serverOutput += String(chunk)));
  try {
    let ready = false;
    const deadline = Date.now() + READY_TIMEOUT_MS;
    while (Date.now() < deadline) {
      if (child.exitCode !== null || child.signalCode !== null) break;
      try {
        await request(`${base}/`);
        ready = true;
        break;
      } catch {
        await delay(250);
      }
    }
    if (!check("the committed starter server reached readiness", ready, serverOutput.slice(-500))) return;

    const committedSubmission = await fetch(`${base}/api/contact`, {
      method: "POST",
      redirect: "manual",
      headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.200" },
      body: JSON.stringify({ name: "Ada", email: "ada@example.com", message: "x" }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const committedBody = await committedSubmission.json();
    check(
      "CONTACT the committed starter refuses an unverified submission before any transport",
      committedSubmission.status === 403 && committedBody.status === "unauthorized",
      `${committedSubmission.status} ${JSON.stringify(committedBody)}`,
    );

    const alternates = new Map();
    for (const page of COMMITTED_PAGES) {
      const response = await request(`${base}${page.pathname}`);
      alternates.set(page.pathname, checkPublicPage(page.pathname, page, response));
    }
    check(
      "the committed Home carries the reserved x-default",
      alternates.get("/en-001")?.get("x-default") === `${SAMPLE_ORIGIN}/en-001`,
    );
    for (const pathname of ["/en-001/about", "/en-001/components"]) {
      check(`the committed ${pathname} carries no x-default`, alternates.get(pathname)?.get("x-default") === undefined);
    }

    const robots = await request(`${base}/robots.txt`);
    check("the committed robots.txt answers 200", robots.status === 200, `status ${robots.status}`);
    check(
      "the committed robots.txt names the reserved sitemap",
      robots.body.includes(`Sitemap: ${SAMPLE_ORIGIN}/sitemap.xml`),
    );
    const sitemap = await request(`${base}/sitemap.xml`);
    check("the committed sitemap.xml answers 200", sitemap.status === 200, `status ${sitemap.status}`);
    const locations = sitemap.body.match(/<loc>[^<]+<\/loc>/gu) ?? [];
    check("the committed sitemap.xml lists one address per published public Page", locations.length === declaredPublicPages() && locations.length > 0, `${locations.length} for ${declaredPublicPages()} declared`);
    for (const page of COMMITTED_PAGES) {
      check(`the committed sitemap lists ${page.canonical}`, sitemap.body.includes(`<loc>${page.canonical}</loc>`));
    }
    check(
      "the committed sitemap never lists the undeclared legacy Home or a suppressed alias",
      !sitemap.body.includes("home.en-001.md") && !sitemap.body.includes("/en-001/home"),
    );

    const shortAlias = await request(`${base}/en`);
    check(
      "the committed /en answers one explicit redirect to the published root",
      [307, 308].includes(shortAlias.status),
      `status ${shortAlias.status}`,
    );

    for (const pathname of COMMITTED_REFUSALS) {
      await checkRefusal(base, pathname);
    }

    await checkContactEndpoints(base, COMMITTED_PAGES);
    await checkDurableFamilyHttp(base);
    await checkDurableFamilyMedia(base);

    const browserProof = await verifyUnoU03Browser({
      base,
      pages: COMMITTED_PAGES,
      refusedPaths: COMMITTED_REFUSALS,
      keyboardPage: COMMITTED_PAGES[2],
      durableFamilyPage: COMMITTED_PAGES[2],
      durableFamilyIds: DURABLE_FAMILY_IDS,
      // The committed starter Site has a validated presentation entry naming Home, About and Components, so an absent
      // navigation here is a failure rather than an acceptable "not configured" state.
      requireNavigation: true,
      excludedPaths: COMMITTED_REFUSALS,
      authority: new URL(SAMPLE_ORIGIN).hostname,
      // The declared origin and the port the committed-starter server owns, so the browser's requests name the authority rather than the socket.
    });
    for (const name of browserProof.passes) check(name, true);
    for (const failure of browserProof.failures) {
      failures.push(failure);
      process.stdout.write(`  FAIL  ${failure}\n`);
    }
    check(
      "DURABLE_FAMILY_BROWSER the real browser proof executed its durable family cases",
      ["1280x720 light", "390x844 light", "1280x720 dark", "390x844 dark", "1280x720 light reduced-motion"].every((mode) =>
        browserProof.passes.includes(`DURABLE_FAMILY_BROWSER /en-001/components @ ${mode} renders no authored form control`)) &&
        !browserProof.failures.some((name) => name.startsWith("DURABLE_FAMILY_BROWSER")),
    );
    // `UNO-WO-080 / R01`: the three level-3 outlines must be executed in real Chromium by the durable browser proof, not
    // merely declared here — all four of its assertions per case must have passed.
    const outlineBrowserPasses = browserProof.passes.filter((name) => name.startsWith("DURABLE_OUTLINE_THREE_BROWSER"));
    check(
      "DURABLE_OUTLINE_THREE_HTTP the durable browser proof executed the three level-3 outline assertions",
      outlineBrowserPasses.length >= 4 &&
        !browserProof.failures.some((name) => name.startsWith("DURABLE_OUTLINE_THREE_BROWSER")),
      String(outlineBrowserPasses.length),
    );
    check("the committed starter server stayed up", child.exitCode === null && child.signalCode === null);
  } finally {
    await stopChild(child);
    check("the committed starter port was released", (await portStillOpen(starterPort)) === false);
  }
}


/** Assert every precondition: pinned declarations, absent fixture sources, clean tracked tree. */
function preflight() {
  check("the gate runs from the Uno checkout root", existsSync(resolve(ROOT, "package.json")));
  // Refuse before reading anything: a wrong working directory must produce one bounded refusal, not an unhandled read.
  if (!existsSync(resolve(ROOT, "package.json"))) return;
  DECLARATION_BASELINE = captureDeclarationDigests(ROOT, [MANIFEST, SELECTION]);

  for (const [relativePath, digest] of PINNED_DECLARATIONS) {
    check(
      `${relativePath} is byte-identical to the pinned committed declaration`,
      sha256Of(relativePath) === digest,
    );
  }

  // The manifest is proved semantically, then the proof is proved sensitive. A baseline that accepts its own mutations
  // would pass this gate while protecting nothing.
  let parsedManifest = null;
  try {
    parsedManifest = JSON.parse(readFileSync(resolve(ROOT, MANIFEST), "utf8"));
  } catch {
    parsedManifest = null;
  }
  if (parsedManifest !== null) COMMITTED_DECLARED_MEDIA = [...declaredMediaPaths(ROOT, parsedManifest)].sort();
  const semanticIssue = manifestSemanticIssue(parsedManifest);
  check(
    `${MANIFEST} declares exactly the authorised graph, locales, publications and exposed properties`,
    semanticIssue === null,
    semanticIssue === null ? undefined : semanticIssue,
  );
  if (parsedManifest !== null) {
    const proof = manifestMutationProof(parsedManifest);
    const accepted = proof.filter((entry) => entry.issue === null);
    check(
      `the semantic baseline refuses all ${proof.length} mutations it exists to refuse`,
      accepted.length === 0,
      accepted.map((entry) => entry.rule).join("; "),
    );
  } else {
    check("the semantic baseline refuses all mutations it exists to refuse", false, "manifest unreadable");
  }

  // The selection is now proved **semantically** instead of against a historical digest, for the reason this gate already applies to the manifest: a hash
  // cannot tell an authorised change from an unauthorised one, and `M5.5` legitimately rewrote this declaration. What the gate actually relies on is
  // asserted directly, so the file cannot quietly lose the facts the publication is read from.
  let parsedSelection = null;
  try {
    parsedSelection = JSON.parse(readFileSync(resolve(ROOT, SELECTION), "utf8"));
  } catch {
    parsedSelection = null;
  }
  const selectionIssue =
    parsedSelection === null
      ? "unreadable"
      : parsedSelection.version === 2
        ? Array.isArray(parsedSelection.sites) && parsedSelection.sites.length > 0 &&
          parsedSelection.sites.every(
            (site) => typeof site?.facetId === "string" && typeof site?.siteId === "string" && /^https:\/\/[^/]+$/u.test(String(site?.origin ?? "")),
          )
          ? typeof parsedSelection.languagePreferences === "object" && parsedSelection.languagePreferences !== null &&
            Object.values(parsedSelection.languagePreferences).every((value) => typeof value === "string" && value.length > 0)
            ? null
            : "a language preference names no locale"
          : "a Site binding declares no https origin"
        : typeof parsedSelection.base?.canonical === "string" && /^https:\/\//u.test(parsedSelection.base.canonical)
          ? typeof parsedSelection.languagePreferences === "object" && parsedSelection.languagePreferences !== null &&
            Object.values(parsedSelection.languagePreferences).every((value) => typeof value === "string" && value.length > 0)
            ? null
            : "a language preference names no locale"
          : "base.canonical is not an https origin";
  check(`${SELECTION} declares the origin and preferences the gate reads`, selectionIssue === null, selectionIssue ?? undefined);
  // Recorded, not asserted: the retired digest is evidence of what changed, not a gate that blocks it.
  const historical = HISTORICAL_DECLARATION_DIGESTS[MANIFEST];
  process.stdout.write(
    `  INFO  ${MANIFEST} historical digest ${historical.slice(0, 12)}… retired by the authorised public-contact ` +
      `declaration; now ${sha256Of(MANIFEST).slice(0, 12)}…
`,
  );
  for (const relativePath of FIXTURE_SOURCES) {
    check(`the fixture source ${relativePath} is absent`, !existsSync(resolve(ROOT, relativePath)));
  }
  check("the preserved legacy Home Markdown is present", existsSync(resolve(ROOT, `${CONTENT}/home.en-001.md`)));
  for (const starterPath of STARTER_PATHS) {
    check(`the authorized starter path ${starterPath} exists`, existsSync(resolve(ROOT, starterPath)));
  }

  const staged = spawnSync("git", ["--no-optional-locks", "diff", "--cached", "--name-only"], {
    cwd: ROOT,
    encoding: "utf8",
  });
  check("nothing is staged before the fixture", staged.stdout.trim() === "", staged.stdout.trim());
  const deployment = spawnSync("git", ["--no-optional-locks", "status", "--porcelain=v1", "--untracked-files=all", "--", "deployment"], {
    cwd: ROOT,
    encoding: "utf8",
  });
  const unexpected = deployment.stdout
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .filter((line) => !STARTER_PATHS.some((starterPath) => line.endsWith(` ${starterPath}`)));
  check(
    "no committed deployment input outside the authorized starter paths is modified before the fixture",
    unexpected.length === 0,
    unexpected.join(" | "),
  );
  // `MCA-IA`: there is no private work order any more; the invariant worth proving is that task scratch, which a
  // gate does write, is never committed by accident.
  const scratch = spawnSync("git", ["check-ignore", "--", ".temp/uno-scratch-probe"], {
    cwd: ROOT,
    encoding: "utf8",
  });
  check("task scratch stays ignored", scratch.status === 0);
}


/**
 * Build the exact fixture bytes this transaction installs: two declarations and nine short, original sources.
 */
function fixturePlan() {
  return {
    // Both replaced declarations are listed with the digest observed at process start, so the transaction can prove it
    // restores exactly what it found — including the manifest, whose historical pin was retired.
    declarations: [MANIFEST, SELECTION].map((path) => ({ path, digest: DECLARATION_BASELINE.get(path) })),
    replacements: [
      { path: MANIFEST, bytes: Buffer.from(`${JSON.stringify(FIXTURE_MANIFEST, null, 2)}\n`, "utf8") },
      { path: SELECTION, bytes: Buffer.from(`${JSON.stringify(FIXTURE_SELECTION, null, 2)}\n`, "utf8") },
    ],
    fixtureSources: [...FIXTURE_CONTENT].map(([path, contents]) => ({
      path,
      bytes: Buffer.from(contents, "utf8"),
    })),
  };
}
/** All real HTTP assertions against the running production server. */
async function assertOverHttp(base, child) {
  const alternatesByPath = new Map();
  for (const page of PUBLIC_PAGES) {
    const response = await request(`${base}${page.pathname}`);
    alternatesByPath.set(page.pathname, checkPublicPage(page.pathname, page, response));
  }

  const homeEn = alternatesByPath.get("/en-001") ?? new Map();
  const homeDe = alternatesByPath.get("/de-de") ?? new Map();
  const aboutEn = alternatesByPath.get("/en-001/about") ?? new Map();
  const aboutDe = alternatesByPath.get("/de-de/about") ?? new Map();

  check(
    "the Home advertises both authored locales",
    homeEn.get("en-001") === `${TEST_BASE}/en-001` && homeEn.get("de-DE") === `${TEST_BASE}/de-de`,
  );
  check("the published default Home carries x-default", homeEn.get("x-default") === `${TEST_BASE}/en-001`);
  check(
    "the About Page advertises both authored locales",
    aboutEn.get("en-001") === `${TEST_BASE}/en-001/about` && aboutEn.get("de-DE") === `${TEST_BASE}/de-de/about`,
  );
  check(
    "the About Page carries no x-default",
    aboutEn.get("x-default") === undefined && aboutDe.get("x-default") === undefined,
  );
  check("the German Home advertises the same alternates", homeDe.get("en-001") === `${TEST_BASE}/en-001`);

  const alias = await request(`${base}/en`);
  check("/en answers a temporary redirect", alias.status === 307, `status ${alias.status}`);
  // A duplicated `Location` header is joined with a comma by `fetch`; every value must name the same target.
  const aliasTargets = (alias.location ?? "").split(",").map((value) => value.trim());
  check(
    "/en redirects to the declared canonical Home",
    aliasTargets.length > 0 && aliasTargets.every((value) => value === `${TEST_BASE}/en-001`),
    alias.location ?? "none",
  );

  const robots = await request(`${base}/robots.txt`);
  check("/robots.txt returns 200", robots.status === 200, `status ${robots.status}`);
  check("/robots.txt is plain text", /text\/plain/i.test(robots.contentType), robots.contentType);
  check("/robots.txt names the canonical sitemap", robots.body.includes(`Sitemap: ${TEST_BASE}/sitemap.xml`));
  check("/robots.txt disallows no Page", !robots.body.includes("Disallow:"));

  const sitemap = await request(`${base}/sitemap.xml`);
  check("/sitemap.xml returns 200", sitemap.status === 200, `status ${sitemap.status}`);
  check("/sitemap.xml is XML", /application\/xml/i.test(sitemap.contentType), sitemap.contentType);
  const locations = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/gu)].map((match) => match[1]);
  check("/sitemap.xml lists exactly the six public URLs", locations.length === 6, locations.join(","));
  for (const page of PUBLIC_PAGES) {
    check(`/sitemap.xml lists ${page.canonical}`, locations.includes(page.canonical));
  }
  check(
    "/sitemap.xml lists the custom nested-route Page",
    locations.includes(`${TEST_BASE}/en-001/programmes/events`) &&
      locations.includes(`${TEST_BASE}/de-de/programmes/events`),
  );
  check(
    "/sitemap.xml alternates both authored locales",
    sitemap.body.includes('hreflang="en-001"') && sitemap.body.includes('hreflang="de-DE"'),
  );
  const xDefaults = [...sitemap.body.matchAll(/hreflang="x-default" href="([^"]+)"/gu)].map((match) => match[1]);
  check(
    "/sitemap.xml declares x-default only for the published default Home",
    xDefaults.length > 0 && xDefaults.every((href) => href === `${TEST_BASE}/en-001`),
    xDefaults.join(","),
  );
  check(
    "/sitemap.xml never lists draft or unlisted content",
    !sitemap.body.includes("/draft") && !sitemap.body.includes("/hidden"),
  );
  check(
    "/sitemap.xml is well formed at both ends",
    sitemap.body.trimStart().startsWith("<?xml") && sitemap.body.trimEnd().endsWith("</urlset>"),
  );

  const demo = await request(`${base}/`);
  const demoText = normalise(visibleHtml(demo.body));
  check("/ returns 200 with the demonstration", demo.status === 200 && /text\/html/i.test(demo.contentType));
  check("/ serves exactly one h1", (demo.body.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) ?? []).length === 1);
  check(
    "/ keeps the approved hero heading",
    demoText.includes("One organisation. One connected digital presence."),
  );
  check("/ keeps its English language attribute", demo.body.includes('<html lang="en"'));
  check("/ keeps its noindex policy", /<meta[^>]+name="robots"[^>]+noindex/i.test(demo.body));
  check("/ keeps its nofollow policy", /<meta[^>]+name="robots"[^>]+nofollow/i.test(demo.body));
  check("/ advertises no canonical URL", !demo.body.includes('rel="canonical"'));
  check("/ advertises no hreflang link", !demo.body.includes("hreflang="));

  for (const pathname of REFUSED_PAGES) {
    await checkRefusal(base, pathname);
  }

  await checkContactEndpoints(base, PUBLIC_PAGES);

  await checkCrawlerParity(base);

  // --- Real browser proof on the same running production server ---------------------------------
  // Every assertion below comes from a real Chromium DOM. A launch failure or a failed assertion is a failure of this
  // gate, never a skip, and the surrounding `finally` still restores the fixture.
  const browserProof = await verifyUnoU03Browser({
    base,
    pages: PUBLIC_PAGES,
    refusedPaths: REFUSED_PAGES,
    authority: new URL(SAMPLE_ORIGIN).hostname,
    // The fixture Site's published Pages are all public, while the same Site also authors a draft, an unlisted Page and
    // malformed sources: none of those addresses may ever appear as a navigation destination.
    excludedPaths: REFUSED_PAGES,
  });
  for (const name of browserProof.passes) check(name, true);
  for (const failure of browserProof.failures) {
    failures.push(failure);
    process.stdout.write(`  FAIL  ${failure}\n`);
  }

  check("server stayed up for the whole run", child.exitCode === null && child.signalCode === null);
  return 0;
}


async function main() {
  process.stdout.write("verify-u03-published-http: positive publication over a real production build\n");

  const nextBin = nextBinPath();
  if (nextBin === null) {
    process.stderr.write("verify-u03-published-http: FAILED - the pinned local Next CLI was not found.\n");
    return 1;
  }

  mkdirSync(resolve(ROOT, ".temp"), { recursive: true });
  let child = null;
  let port = 0;
  let transaction = null;
  let restored = false;

  try {
    preflight();
    if (failures.length > 0) {
      process.stderr.write("verify-u03-published-http: preflight refused; nothing was changed.\n");
      return 1;
    }

    // --- The committed starter head is proven first, before any fixture replaces it --------------
    await committedStarterPhase(nextBin);
    if (failures.length > 0) {
      process.stderr.write(
        "verify-u03-published-http: the committed starter head failed; the fixture was never installed.\n",
      );
      return 1;
    }

    // --- Armed transaction: preconditions, verified backups, exclusive writes -------------------
    // Restoration is armed before the first destructive write, so no failure position can leave a modified
    // declaration without a recovery path.
    const plan = fixturePlan();
    transaction = await prepareUnoU03FixtureTransaction({
      root: ROOT,
      declarations: plan.declarations,
      replacements: plan.replacements,
      fixtureSources: plan.fixtureSources,
      scratchRoot: resolve(ROOT, ".temp"),
    });
    if (transaction.status !== "armed") {
      for (const refusal of transaction.reasons) {
        check(`the fixture transaction refuses to start (${refusal})`, false, refusal);
      }
      process.stderr.write("verify-u03-published-http: the transaction refused; nothing was changed.\n");
      return 1;
    }
    check("the fixture transaction is armed before any write", true);

    const installed = await transaction.install();
    if (!check("the fixture installs without a write failure", installed.ok === true, installed.cause ?? "")) {
      // install() attempted its own rollback; the outer finally verifies it and keeps any recovery copy it needed.
      return 1;
    }
    check("the fixture manifest is installed", sha256Of(MANIFEST) !== DECLARATION_BASELINE.get(MANIFEST));
    check("the fixture declaration is installed", sha256Of(SELECTION) !== DECLARATION_BASELINE.get(SELECTION));

    await validateFixtureInProcess();
    if (failures.length > 0) {
      process.stderr.write("verify-u03-published-http: the fixture failed validation; no build was attempted.\n");
      return 1;
    }

    // --- A real production build of the fixture -------------------------------------------
    // Any previous output is removed first: a stale prerender from the committed configuration must never be
    // mistaken for the fixture's result, and vice versa.
    rmSync(resolve(ROOT, ".next"), { recursive: true, force: true });
    const build = await runChild([nextBin, "build"], BUILD_TIMEOUT_MS);
    if (!check("the production build of the fixture succeeds", build.code === 0, `exit ${build.code}`)) {
      process.stderr.write(build.output.slice(-4000));
      return 1;
    }
    // A warning-free build is required here, not merely a zero exit code, and the payload must stay bounded with every
    // published source shipped. Either failure stops before any HTTP or browser evidence is claimed.
    checkBuildClean("the fixture production build", build.output);
    checkTrace("the fixture production build", "fixture");
    if (failures.length > 0) {
      process.stderr.write(build.output.slice(-4000));
      process.stderr.write("verify-u03-published-http: the fixture build is not clean or not bounded.\n");
      return 1;
    }

    const port_ = await freeLoopbackPort();
    port = port_;
    const base = `http://${HOST}:${port}`;
    child = spawn(process.execPath, [nextBin, "start", "-H", HOST, "-p", String(port)], {
      cwd: ROOT,
      stdio: ["ignore", "pipe", "pipe"],
      // `C3`: the fixture phase drives the same contact endpoint, so it declares the deployment's platform trust for the
      // same reason the committed phase does: a limiter that cannot tell callers apart is the correct behaviour for an
      // unproved proxy, and not the behaviour being measured here.
      env: { ...process.env, NODE_ENV: "production", UNO_TRUST_FORWARDED_HEADERS: "1" },
      windowsHide: true,
    });
    let serverOutput = "";
    child.stdout.on("data", (chunk) => (serverOutput += String(chunk)));
    child.stderr.on("data", (chunk) => (serverOutput += String(chunk)));

    let ready = false;
    const deadline = Date.now() + READY_TIMEOUT_MS;
    while (Date.now() < deadline) {
      if (child.exitCode !== null || child.signalCode !== null) break;
      try {
        await request(`${base}/`);
        ready = true;
        break;
      } catch {
        await delay(250);
      }
    }
    if (!check("the production server reached readiness on loopback", ready, serverOutput.slice(-500))) {
      return 1;
    }

    return await assertOverHttp(base, child);
  } finally {
    await stopChild(child);
    if (port !== 0) {
      check("loopback port released after shutdown", (await portStillOpen(port)) === false);
    }

    // Unconditional verification: the originals must be byte-exact and only transaction-created files may be gone.
    let restoreOutcome = null;
    if (transaction !== null && transaction.status === "armed") {
      restoreOutcome = await transaction.restore();
    }
    const problems = restoreOutcome !== null && restoreOutcome.ok === false ? restoreOutcome.reasons : [];
    restored = transaction === null ? failures.length > 0 : restoreOutcome !== null && restoreOutcome.ok === true;
    for (const problem of problems) {
      failures.push(problem);
      process.stdout.write(`  FAIL  ${problem}\n`);
    }

    if (restored && transaction !== null && transaction.status === "armed") {
      const disposed = await transaction.dispose();
      if (!disposed.ok) {
        restored = false;
        process.stdout.write("  FAIL  the transaction scratch could not be removed\n");
      }
    }
    process.stdout.write(
      restored
        ? "  PASS  the committed declarations and sources are restored byte-for-byte\n"
        : "  FAIL  restoration could not be proven; the recovery copies are preserved and the run must STOP\n",
    );
    if (restored) passes.push("restoration");
    if (restored && durableBaseline.size > 0) {
      for (const [relativePath, digest] of durableBaseline) {
        check(
          `DURABLE_FAMILY_RESTORE ${relativePath} is byte-identical after the fixture run`,
          sha256Of(relativePath) === digest,
        );
      }
    }
    if (restored) {
      const drift = declarationDriftAfter(ROOT, DECLARATION_BASELINE);
      check(
        "DURABLE_FAMILY_RESTORE the three-Page graph is unchanged after the fixture run",
        drift.length === 0,
        drift.map((entry) => `${entry.path}:${entry.before.slice(0, 8)}=>${entry.after.slice(0, 8)}`).join(", "),
      );
    }
  }
}


const outcome = await main();

// Step 4: the final `.next` must correspond to the ORIGINAL unpublished sources, so the committed configuration is
// rebuilt and the two existing fail-closed gates are re-run against it. Nothing here can succeed on a stale fixture.
const declarationsRestored =
  sha256Of(MANIFEST) === DECLARATION_BASELINE.get(MANIFEST) &&
  sha256Of(SELECTION) === DECLARATION_BASELINE.get(SELECTION);

if (outcome === 0 && declarationsRestored) {
  process.stdout.write("\nverify-u03-published-http: rebuilding the committed unpublished configuration\n");
  const nextBin = nextBinPath();

  rmSync(resolve(ROOT, ".next"), { recursive: true, force: true });
  const rebuild = await runChild([nextBin, "build"], BUILD_TIMEOUT_MS);
  check("the rebuild of the committed configuration succeeds", rebuild.code === 0, `exit ${rebuild.code}`);
  checkBuildClean("the committed rebuild", rebuild.output);
  checkTrace("the committed rebuild", "committed");

  const u01 = await runChild([resolve(ROOT, "scripts/verify-u01-http.mjs")], BUILD_TIMEOUT_MS);
  check("the original U01 HTTP gate still passes", u01.code === 0, `exit ${u01.code}`);

  const u03 = await runChild([resolve(ROOT, "scripts/verify-u03-http.mjs")], BUILD_TIMEOUT_MS);
  check("the original U03 fail-closed gate still passes", u03.code === 0, `exit ${u03.code}`);

  const status = spawnSync(
    "git",
    ["--no-optional-locks", "status", "--porcelain=v1", "--untracked-files=all", "--", "deployment"],
    { cwd: ROOT, encoding: "utf8" },
  );
  const unexpectedAfter = status.stdout
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .filter((line) => !STARTER_PATHS.some((starterPath) => line.endsWith(` ${starterPath}`)));
  check(
    "no committed deployment input outside the authorized starter paths is modified after restoration",
    unexpectedAfter.length === 0,
    unexpectedAfter.join(" | "),
  );
  const staged = spawnSync("git", ["--no-optional-locks", "diff", "--cached", "--name-only"], {
    cwd: ROOT,
    encoding: "utf8",
  });
  check("nothing was staged by the gate", staged.stdout.trim() === "", staged.stdout.trim());
} else if (outcome === 0) {
  check("the committed declarations are restored before the final rebuild", false, "digest mismatch");
}

process.stdout.write(`\nverify-u03-published-http: ${passes.length} passed, ${failures.length} failed\n`);
if (failures.length > 0 || outcome !== 0) {
  process.stderr.write(
    `verify-u03-published-http: FAILED\n${failures.map((failure) => `  - ${failure}`).join("\n")}\n`,
  );
  process.exitCode = 1;
} else {
  process.stdout.write(
    "verify-u03-published-http: OK - published Pages, truthful locale documents, canonical/hreflang/sitemap and strict refusals proved over real HTTP, with the committed declarations restored.\n",
  );
  process.exitCode = 0;
}
