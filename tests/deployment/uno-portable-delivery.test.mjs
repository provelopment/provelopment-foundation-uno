/**
 * Foundation Uno — portable generic Node / Railway Server delivery and restart proof (`UNO-HOST-01B`).
 *
 * WHAT THIS PROVES. Against the already-built `.next` output (`pnpm build`), this dependency-free suite drives four sequential
 * `pnpm start -H 0.0.0.0` server lifecycles on distinct ephemeral non-default injected `PORT`s with `UNO_HOSTED=1` and zero
 * `VERCEL*`/`RAILWAY_*` environment variables:
 *   1. DEFAULT-DISTRUST LIFECYCLE — the operator default (`UNO_TRUST_FORWARDED_HEADERS` unset). Delivery surface: `/api/uno-ready`
 *      answers `200 {"status":"ready"}` with `Host: healthcheck.railway.app` and zero internals; business Home refuses
 *      `healthcheck.railway.app` with `404`; `/api/uno-health` answers `200` on declared entry authority and `503` on probe/unknown
 *      hosts; entry Home, `/robots.txt` and `/sitemap.xml` answer `200` with the declared starter canonical (never inheriting
 *      `deployment/uno.deploy.json`); `/brand/uno-logo.svg` answers `200` with strict CSP and `nosniff`; encoded/nested brand probes
 *      and non-public repository paths answer `404`. OFF contract on a directly reachable instance: a same-origin JSON
 *      `POST /api/contact` is refused `403 {"status":"unauthorized","reason":"contact:origin-refused"}`, the same body with no `Origin`
 *      is refused `403 {"status":"unauthorized","reason":"contact:publication-unproven"}`, `POST /api/analytics` answers `403` with an
 *      `Origin` and `503` without one — fail-closed, zero transmission, never `2xx` and never `409`.
 *   2. CONTROLLED TRUSTED-INGRESS PROBE (`UNO_TRUST_FORWARDED_HEADERS=1` on a DISTINCT injected `PORT`). Models an instance behind a
 *      documented, proven ingress that overwrites the forwarded headers: `POST /api/contact` answers `409
 *      {"status":"off","reason":"contact:site-disabled"}` with and without a same-origin `Origin`, `POST /api/analytics` answers `503`
 *      quiet, and a foreign `Origin` is still refused `403 contact:origin-refused`. This posture is a PROBE only — valid solely behind
 *      proven ingress overwrite, never the operator default.
 *   3. Hosted origin override with trust unset (`UNO_CANONICAL_ORIGIN=https://portable-check.example`): the entry Home serves canonical
 *      `https://portable-check.example/en-001` on `Host: portable-check.example` while `uno-starter.example` and
 *      `uno.provelopment.com` are refused `404`.
 *   4. Fail-closed invalid origin with trust unset (`UNO_CANONICAL_ORIGIN=http://invalid-origin.example`): `/api/uno-ready` answers
 *      `503 {"status":"not-ready","reason":"readiness:origin-invalid"}`.
 *
 * Forwarded-header trust appears on lifecycle 2 only. `startPortableServer` refuses to inherit it from the ambient environment, and a
 * lifecycle that did not ask for it fails closed with `403` rather than answering `409`: widening the trusted posture is a security
 * regression (`UNO-HOST-01B` r4 Stop Condition 4.3), not a configuration preference.
 *
 * Across every stop/restart boundary, this suite verifies full OS process-tree teardown, clean port release, and zero files added,
 * removed or modified across `deployment/`, `public/` and `.next/`.
 *
 * DECLARATION-DERIVED. Entry host, Home path and `interaction.contact` `formRef` are derived from the committed declarations so this
 * identical test runs unchanged on both `main` and `template/neutral`.
 */
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { createServer } from "node:net";
import { join, relative, resolve } from "node:path";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";

const ROOT = resolve(import.meta.dirname, "../..");
const LOOPBACK = "127.0.0.1";
const READY_TIMEOUT_MS = 60_000;
const REQUEST_TIMEOUT_MS = 20_000;
const SHUTDOWN_TIMEOUT_MS = 15_000;

/** Derive entry host, Home route path and contact form reference generically from committed declarations. */
function deriveEntryContract() {
  const unoConfig = JSON.parse(readFileSync(join(ROOT, "deployment", "uno.config.json"), "utf8"));
  const manifest = JSON.parse(readFileSync(join(ROOT, "deployment", "efs", "manifest.json"), "utf8"));

  let siteRef;
  let entryOrigin;
  let pathPrefix = "";
  if (unoConfig.version === 2) {
    const target = unoConfig.default ?? unoConfig.sites[0];
    const binding =
      unoConfig.sites.find((s) => s.facetId === target.facetId && s.siteId === target.siteId) ?? unoConfig.sites[0];
    siteRef = { facetId: binding.facetId, siteId: binding.siteId };
    entryOrigin = binding.origin;
    pathPrefix = typeof binding.pathPrefix === "string" ? binding.pathPrefix.replace(/\/+$/u, "") : "";
  } else {
    siteRef = unoConfig.selectedSite;
    entryOrigin = unoConfig.base.canonical;
  }

  const entity = manifest.entities.find((e) => e.id === unoConfig.entityId);
  assert.ok(entity, "entry entity must exist in manifest.json");
  const facet = entity.facets.find((f) => f.id === siteRef.facetId);
  assert.ok(facet, "entry facet must exist in manifest.json");
  const site = facet.sites.find((s) => s.id === siteRef.siteId);
  assert.ok(site, "entry site must exist in manifest.json");

  const defaultLocale = site.locales.defaultLocale;
  const localeKey = defaultLocale.toLowerCase();
  const homePage = site.pages.find((p) => p.id === "home" || (Array.isArray(p.route) && p.route.join("/") === "home"));
  assert.ok(homePage, "entry site must declare a Home page");
  const representation = homePage.representations.find((r) => r.locale === defaultLocale);
  assert.ok(representation, `Home page must declare representation for ${defaultLocale}`);
  const jsonSource = representation.sources.find((s) => s.kind === "json");
  assert.ok(jsonSource, "Home page must declare a JSON source");

  const homeDoc = JSON.parse(readFileSync(join(ROOT, ...jsonSource.path.split("/")), "utf8"));
  const contactSection = (homeDoc.sections ?? []).find((section) => section.module === "interaction.contact");
  assert.ok(contactSection && typeof contactSection.id === "string", "Home page must declare an interaction.contact section");

  const entryHost = new URL(entryOrigin).host;
  const homePath = `${pathPrefix}/${localeKey}`;
  return Object.freeze({
    entryOrigin: entryOrigin.replace(/\/+$/u, ""),
    entryHost,
    homePath,
    defaultLocale,
    formRef: contactSection.id,
  });
}

/** Allocate an unused ephemeral non-default TCP port on 0.0.0.0. */
async function allocatePort(exclude = new Set()) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const port = await new Promise((resolvePort, rejectPort) => {
      const server = createServer();
      server.unref();
      server.once("error", rejectPort);
      server.listen(0, "0.0.0.0", () => {
        const address = server.address();
        const chosen = typeof address === "object" && address !== null ? address.port : 0;
        server.close((err) => (err ? rejectPort(err) : resolvePort(chosen)));
      });
    });
    if (port > 0 && port !== 3000 && !exclude.has(port)) return port;
  }
  throw new Error("unable to allocate an ephemeral non-default port");
}

/** Confirm a port on 0.0.0.0 is released by binding and immediately closing it. */
async function assertPortReleased(port) {
  const deadline = Date.now() + SHUTDOWN_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const free = await new Promise((resolveFree) => {
      const probe = createServer();
      probe.unref();
      probe.once("error", () => resolveFree(false));
      probe.listen(port, "0.0.0.0", () => {
        probe.close(() => resolveFree(true));
      });
    });
    if (free) return;
    await delay(150);
  }
  assert.fail(`port ${port} was not released within ${SHUTDOWN_TIMEOUT_MS}ms after server shutdown`);
}

/** Snapshot every file under `deployment/`, `public/` and `.next/` as sorted `[relativePath, sha256]` pairs. */
function snapshotDirectories(directories) {
  const entries = [];
  const walk = (dir) => {
    for (const item of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const fullPath = join(dir, item.name);
      if (item.isDirectory()) walk(fullPath);
      else if (item.isFile()) {
        const rel = relative(ROOT, fullPath).replaceAll("\\", "/");
        const digest = createHash("sha256").update(readFileSync(fullPath)).digest("hex");
        entries.push([rel, digest]);
      }
    }
  };
  for (const name of directories) {
    const full = join(ROOT, name);
    assert.ok(existsSync(full), `expected directory ${name} to exist before snapshot`);
    walk(full);
  }
  entries.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return entries;
}

/** Diff two snapshots for clear failure diagnostics. */
function assertSnapshotsEqual(before, after, phase) {
  const beforeMap = new Map(before);
  const afterMap = new Map(after);
  const added = [...afterMap.keys()].filter((k) => !beforeMap.has(k));
  const removed = [...beforeMap.keys()].filter((k) => !afterMap.has(k));
  const modified = [...beforeMap.entries()].filter(([k, v]) => afterMap.has(k) && afterMap.get(k) !== v).map(([k]) => k);
  assert.deepEqual(
    { added, removed, modified },
    { added: [], removed: [], modified: [] },
    `runtime mutated local files during ${phase}`,
  );
}

/** Perform one raw HTTP/1.1 request against 127.0.0.1:<port> with exact Host, Origin and un-normalised path control. */
function sendHttp({ port, path, method = "GET", headers = {}, body = null }) {
  return new Promise((resolveRes, rejectRes) => {
    const reqHeaders = { ...headers };
    let payload = null;
    if (body !== null) {
      payload = typeof body === "string" ? Buffer.from(body, "utf8") : body;
      reqHeaders["content-length"] = String(payload.byteLength);
    }
    const req = httpRequest(
      {
        host: LOOPBACK,
        port,
        path,
        method,
        headers: reqHeaders,
        timeout: REQUEST_TIMEOUT_MS,
      },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          resolveRes({
            status: res.statusCode ?? 0,
            headers: res.headers,
            text: Buffer.concat(chunks).toString("utf8"),
          });
        });
      },
    );
    req.on("timeout", () => req.destroy(new Error(`HTTP timeout for ${method} ${path}`)));
    req.on("error", rejectRes);
    if (payload !== null) req.write(payload);
    req.end();
  });
}

/** Build a clean process environment carrying zero VERCEL/RAILWAY/provider variables plus the explicit overrides. */
function cleanServerEnv(overrides) {
  const env = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (value === undefined) continue;
    if (/^(?:VERCEL|RAILWAY_|UNO_CANONICAL_ORIGIN$|UNO_HOSTED$|UNO_TRUST_FORWARDED_HEADERS$|UNO_CONTACT_|UNO_ANALYTICS_|RESEND_API_KEY$|PORT$)/u.test(key)) {
      continue;
    }
    env[key] = value;
  }
  return { ...env, ...overrides };
}

/** Terminate the entire server process tree cleanly on Windows or POSIX. */
async function stopProcessTree(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise((resolveExit) => {
    child.once("exit", () => resolveExit());
    child.once("close", () => resolveExit());
  });
  if (process.platform === "win32") {
    if (child.pid !== undefined) {
      spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    }
  } else {
    try {
      if (child.pid !== undefined) process.kill(-child.pid, "SIGTERM");
    } catch {
      try {
        child.kill("SIGTERM");
      } catch {
        // already exited
      }
    }
  }
  const raced = await Promise.race([
    exited.then(() => "exited"),
    delay(5_000).then(() => "timeout"),
  ]);
  if (raced === "timeout" && child.pid !== undefined) {
    if (process.platform === "win32") {
      spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {
        // already exited
      }
    }
    await Promise.race([exited, delay(5_000)]);
  }
}

/** Start `pnpm start -H 0.0.0.0` on an injected PORT and wait until `/api/uno-ready` responds with HTTP status. */
async function startPortableServer(port, extraEnv) {
  const env = cleanServerEnv({
    PORT: String(port),
    UNO_HOSTED: "1",
    ...extraEnv,
  });
  // Forwarded-header trust is never inherited: it is set on exactly the one probe lifecycle that asks for it (`r4` Stop Condition 4.3).
  if (extraEnv.UNO_TRUST_FORWARDED_HEADERS === undefined) {
    assert.equal(
      env.UNO_TRUST_FORWARDED_HEADERS,
      undefined,
      "forwarded-header trust must stay unset on every lifecycle that did not explicitly request the trusted-ingress probe",
    );
  }
  const logs = [];
  const child =
    process.platform === "win32"
      ? spawn(process.env.ComSpec ?? "cmd.exe", ["/d", "/s", "/c", "pnpm start -H 0.0.0.0"], {
          cwd: ROOT,
          env,
          stdio: ["ignore", "pipe", "pipe"],
          windowsHide: true,
        })
      : spawn("pnpm", ["start", "-H", "0.0.0.0"], {
          cwd: ROOT,
          env,
          stdio: ["ignore", "pipe", "pipe"],
          detached: true,
        });
  child.stdout?.on("data", (chunk) => logs.push(chunk.toString("utf8")));
  child.stderr?.on("data", (chunk) => logs.push(chunk.toString("utf8")));

  const deadline = Date.now() + READY_TIMEOUT_MS;
  try {
    while (Date.now() < deadline) {
      if (child.exitCode !== null) {
        throw new Error(`pnpm start exited prematurely with code ${child.exitCode}\n${logs.join("")}`);
      }
      try {
        const res = await sendHttp({
          port,
          path: "/api/uno-ready",
          headers: { host: "healthcheck.railway.app" },
        });
        if (res.status === 200 || res.status === 503) {
          return {
            child,
            logs,
            stop: async () => {
              await stopProcessTree(child);
              await assertPortReleased(port);
            },
          };
        }
      } catch {
        // server still starting
      }
      await delay(250);
    }
    throw new Error(`server did not answer /api/uno-ready within ${READY_TIMEOUT_MS}ms\n${logs.join("")}`);
  } catch (error) {
    await stopProcessTree(child);
    throw error;
  }
}

test("portable delivery lifecycle, OFF contract, restart with origin override, fail-closed refusal and zero local writes", async () => {
  assert.ok(existsSync(join(ROOT, ".next", "BUILD_ID")), "production build (.next/BUILD_ID) must exist — run `pnpm build` first");

  const contract = deriveEntryContract();
  const watchedDirs = ["deployment", "public", ".next"];
  const baselineSnapshot = snapshotDirectories(watchedDirs);
  const usedPorts = new Set();

  // Declaration-derived request fixtures, shared by the two OFF-contract lifecycles so both postures are driven by identical claims.
  const sameOriginHeaders = {
    host: contract.entryHost,
    origin: `http://${contract.entryHost}`,
    "content-type": "application/json",
  };
  const unprovenOriginHeaders = { host: contract.entryHost, "content-type": "application/json" };
  const enquiryBody = JSON.stringify({ page: contract.homePath, formRef: contract.formRef });
  const analyticsBody = JSON.stringify({ event: "page-view", path: contract.homePath });

  // --- Lifecycle 1 (`r4`): the OPERATOR DEFAULT — generic Node / Railway Server posture with forwarded-header trust UNSET
  // (`UNO_HOSTED=1`, no VERCEL*/RAILWAY_*, no UNO_CANONICAL_ORIGIN, no UNO_TRUST_FORWARDED_HEADERS). ---
  const port1 = await allocatePort(usedPorts);
  usedPorts.add(port1);
  const server1 = await startPortableServer(port1, {});
  try {
    // Readiness with Railway probe host: 200, strict headers, zero internal keys.
    const ready = await sendHttp({
      port: port1,
      path: "/api/uno-ready",
      headers: { host: "healthcheck.railway.app" },
    });
    assert.equal(ready.status, 200);
    assert.equal(ready.headers["cache-control"], "no-store");
    assert.equal(ready.headers["x-robots-tag"], "noindex, nofollow");
    assert.equal(ready.headers["x-content-type-options"], "nosniff");
    assert.deepEqual(JSON.parse(ready.text), { status: "ready" });
    for (const internal of ["origin", "host", "path", "port", "env", "deployment", "sha"]) {
      assert.equal(ready.text.includes(`"${internal}"`), false, `/api/uno-ready leaked internal key ${internal}`);
    }

    // Probe host must never reach business routes.
    const probeBusiness = await sendHttp({
      port: port1,
      path: contract.homePath,
      headers: { host: "healthcheck.railway.app" },
    });
    assert.equal(probeBusiness.status, 404);

    // Health check is host-qualified: 200 serving on declared entry authority, 503 refused on probe and unknown hosts.
    const healthDeclared = await sendHttp({
      port: port1,
      path: "/api/uno-health",
      headers: { host: contract.entryHost },
    });
    assert.equal(healthDeclared.status, 200);
    const healthDeclaredJson = JSON.parse(healthDeclared.text);
    assert.equal(healthDeclaredJson.status, "serving");
    assert.equal(healthDeclaredJson.canonical, `${contract.entryOrigin}${contract.homePath}`);

    for (const refusedHost of ["healthcheck.railway.app", "unknown-host.example"]) {
      const healthRefused = await sendHttp({
        port: port1,
        path: "/api/uno-health",
        headers: { host: refusedHost },
      });
      assert.equal(healthRefused.status, 503, `/api/uno-health must answer 503 for ${refusedHost}`);
      assert.equal(JSON.parse(healthRefused.text).status, "refused");
    }

    // Entry Home, robots.txt and sitemap.xml serve truthful declared starter canonical (never inheriting deployment/uno.deploy.json).
    const home = await sendHttp({
      port: port1,
      path: contract.homePath,
      headers: { host: contract.entryHost },
    });
    assert.equal(home.status, 200);
    assert.ok(
      home.text.includes(`<link rel="canonical" href="${contract.entryOrigin}${contract.homePath}"`),
      `expected declared canonical ${contract.entryOrigin}${contract.homePath} in Home HTML`,
    );
    assert.equal(home.text.includes("uno.provelopment.com"), false, "UNO_HOSTED=1 must not inherit deployment/uno.deploy.json");

    const robots = await sendHttp({
      port: port1,
      path: "/robots.txt",
      headers: { host: contract.entryHost },
    });
    assert.equal(robots.status, 200);
    assert.ok(robots.text.includes(`${contract.entryOrigin}/sitemap.xml`));

    const sitemap = await sendHttp({
      port: port1,
      path: "/sitemap.xml",
      headers: { host: contract.entryHost },
    });
    assert.equal(sitemap.status, 200);
    assert.ok(sitemap.text.includes(`${contract.entryOrigin}${contract.homePath}`));

    // Mediated brand delivery: 200 SVG with strict CSP and nosniff.
    const brandOk = await sendHttp({
      port: port1,
      path: "/brand/uno-logo.svg",
      headers: { host: contract.entryHost },
    });
    assert.equal(brandOk.status, 200);
    assert.match(String(brandOk.headers["content-type"]), /^image\/svg\+xml/u);
    assert.equal(
      brandOk.headers["content-security-policy"],
      "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
    );
    assert.equal(brandOk.headers["x-content-type-options"], "nosniff");

    // Brand refusal probes (encoded and nested — never raw `..` which HTTP clients normalise).
    for (const hostileBrandPath of ["/brand/..%2funo-logo.svg", "/brand/nested/uno-logo.svg"]) {
      const brandRefused = await sendHttp({
        port: port1,
        path: hostileBrandPath,
        headers: { host: contract.entryHost },
      });
      assert.equal(brandRefused.status, 404, `${hostileBrandPath} must answer 404`);
      assert.equal(brandRefused.headers["content-security-policy"], "default-src 'none'; sandbox");
      assert.equal(brandRefused.headers["x-content-type-options"], "nosniff");
    }

    // Non-public repository paths must answer 404.
    for (const nonPublicPath of [
      "/.docs/plan.md",
      "/.git/HEAD",
      "/deployment/uno.deploy.json",
      "/deployment/uno.env.example",
    ]) {
      const denied = await sendHttp({
        port: port1,
        path: nonPublicPath,
        headers: { host: contract.entryHost },
      });
      assert.equal(denied.status, 404, `non-public path ${nonPublicPath} must answer 404`);
    }

    // OFF contract on a DIRECTLY REACHABLE instance (`r4` Stop Condition 4.1). With trust unset this instance's request authority is
    // its bind address, so no posted claim can be attributed to a published Page: every refusal below happens before any provider
    // transmission, and `409 contact:site-disabled` is structurally unreachable here. Asserting `409` or a `2xx` would mean the
    // untrusted-proxy isolation proved by `C3_TRUST` had been weakened.
    const contactOriginRefused = await sendHttp({
      port: port1,
      path: "/api/contact",
      method: "POST",
      headers: sameOriginHeaders,
      body: enquiryBody,
    });
    assert.equal(
      contactOriginRefused.status,
      403,
      `unexpected POST /api/contact answer on an untrusted instance: ${contactOriginRefused.status} ${contactOriginRefused.text}`,
    );
    assert.deepEqual(JSON.parse(contactOriginRefused.text), {
      status: "unauthorized",
      reason: "contact:origin-refused",
    });

    const contactUnproven = await sendHttp({
      port: port1,
      path: "/api/contact",
      method: "POST",
      headers: unprovenOriginHeaders,
      body: enquiryBody,
    });
    assert.equal(
      contactUnproven.status,
      403,
      `unexpected POST /api/contact answer without Origin on an untrusted instance: ${contactUnproven.status} ${contactUnproven.text}`,
    );
    assert.deepEqual(JSON.parse(contactUnproven.text), {
      status: "unauthorized",
      reason: "contact:publication-unproven",
    });

    const analyticsRefusedOrigin = await sendHttp({
      port: port1,
      path: "/api/analytics",
      method: "POST",
      headers: sameOriginHeaders,
      body: analyticsBody,
    });
    assert.equal(
      analyticsRefusedOrigin.status,
      403,
      `unexpected POST /api/analytics answer on an untrusted instance: ${analyticsRefusedOrigin.status}`,
    );
    assert.equal(analyticsRefusedOrigin.text, "");

    const analyticsDisabled = await sendHttp({
      port: port1,
      path: "/api/analytics",
      method: "POST",
      headers: unprovenOriginHeaders,
      body: analyticsBody,
    });
    assert.equal(
      analyticsDisabled.status,
      503,
      `unexpected POST /api/analytics answer without Origin on an untrusted instance: ${analyticsDisabled.status}`,
    );
    assert.equal(analyticsDisabled.text, "");
  } finally {
    await server1.stop();
  }
  assertSnapshotsEqual(baselineSnapshot, snapshotDirectories(watchedDirs), "lifecycle 1 (default distrust)");

  // --- Lifecycle 2 (`r4`): CONTROLLED TRUSTED-INGRESS PROBE on a DISTINCT injected PORT. ---
  //
  // PROBE POSTURE — NOT AN OPERATOR DEFAULT. `UNO_TRUST_FORWARDED_HEADERS=1` is valid ONLY behind a documented, proven ingress that
  // overwrites `x-forwarded-host`, `x-forwarded-proto`, `x-forwarded-for` and `x-real-ip` on every request arriving at every instance.
  // This lifecycle models exactly that ingress, so the frozen OFF answers (`409 contact:site-disabled`, `503` analytics) are proved as a
  // contract instead of being asserted from a reading of the source. The operator default is lifecycle 1, where the same requests fail
  // closed with `403`; trust is set on this lifecycle alone (`Stop Condition 4.3`).
  const port2 = await allocatePort(usedPorts);
  usedPorts.add(port2);
  const server2 = await startPortableServer(port2, { UNO_TRUST_FORWARDED_HEADERS: "1" });
  try {
    const readyTrusted = await sendHttp({
      port: port2,
      path: "/api/uno-ready",
      headers: { host: "healthcheck.railway.app" },
    });
    assert.equal(readyTrusted.status, 200);
    assert.deepEqual(JSON.parse(readyTrusted.text), { status: "ready" });

    // Behind proven ingress the arrival authority is the forwarded host, so a declaration-derived claim reaches the publication and the
    // frozen OFF posture answers `409 contact:site-disabled` — with a same-origin `Origin`, and identically when no `Origin` is sent.
    const contactOffSameOrigin = await sendHttp({
      port: port2,
      path: "/api/contact",
      method: "POST",
      headers: sameOriginHeaders,
      body: enquiryBody,
    });
    assert.equal(
      contactOffSameOrigin.status,
      409,
      `unexpected POST /api/contact answer behind proven ingress: ${contactOffSameOrigin.status} ${contactOffSameOrigin.text}`,
    );
    assert.deepEqual(JSON.parse(contactOffSameOrigin.text), { status: "off", reason: "contact:site-disabled" });

    const contactOffNoOrigin = await sendHttp({
      port: port2,
      path: "/api/contact",
      method: "POST",
      headers: unprovenOriginHeaders,
      body: enquiryBody,
    });
    assert.equal(
      contactOffNoOrigin.status,
      409,
      `unexpected POST /api/contact answer without Origin behind proven ingress: ${contactOffNoOrigin.status} ${contactOffNoOrigin.text}`,
    );
    assert.deepEqual(JSON.parse(contactOffNoOrigin.text), { status: "off", reason: "contact:site-disabled" });

    const analyticsOffTrusted = await sendHttp({
      port: port2,
      path: "/api/analytics",
      method: "POST",
      headers: sameOriginHeaders,
      body: analyticsBody,
    });
    assert.equal(
      analyticsOffTrusted.status,
      503,
      `unexpected POST /api/analytics answer behind proven ingress: ${analyticsOffTrusted.status}`,
    );
    assert.equal(analyticsOffTrusted.text, "");

    // Trust does not disable the origin decision: a foreign `Origin` is still refused before the limiter, the body or any transmission.
    const contactForeignOrigin = await sendHttp({
      port: port2,
      path: "/api/contact",
      method: "POST",
      headers: { ...sameOriginHeaders, origin: "http://attacker.example" },
      body: enquiryBody,
    });
    assert.equal(
      contactForeignOrigin.status,
      403,
      `unexpected POST /api/contact answer for a foreign Origin behind proven ingress: ${contactForeignOrigin.status}`,
    );
    assert.deepEqual(JSON.parse(contactForeignOrigin.text), {
      status: "unauthorized",
      reason: "contact:origin-refused",
    });
  } finally {
    await server2.stop();
  }
  assertSnapshotsEqual(baselineSnapshot, snapshotDirectories(watchedDirs), "lifecycle 2 (controlled trusted-ingress probe)");

  // --- Lifecycle 3: clean restart on a distinct injected PORT with UNO_CANONICAL_ORIGIN override, forwarded-header trust UNSET ---
  const port3 = await allocatePort(usedPorts);
  usedPorts.add(port3);
  const overrideOrigin = "https://portable-check.example";
  const overrideHost = "portable-check.example";
  const server3 = await startPortableServer(port3, { UNO_CANONICAL_ORIGIN: overrideOrigin });
  try {
    const ready3 = await sendHttp({
      port: port3,
      path: "/api/uno-ready",
      headers: { host: "healthcheck.railway.app" },
    });
    assert.equal(ready3.status, 200);
    assert.deepEqual(JSON.parse(ready3.text), { status: "ready" });

    const overrideHome = await sendHttp({
      port: port3,
      path: contract.homePath,
      headers: { host: overrideHost },
    });
    assert.equal(overrideHome.status, 200);
    assert.ok(
      overrideHome.text.includes(`<link rel="canonical" href="${overrideOrigin}${contract.homePath}"/>`),
      `expected canonical link ${overrideOrigin}${contract.homePath} on restarted instance`,
    );

    for (const staleHost of [contract.entryHost, "uno.provelopment.com"]) {
      const refused = await sendHttp({
        port: port3,
        path: contract.homePath,
        headers: { host: staleHost },
      });
      assert.equal(refused.status, 404, `restarted instance must refuse ${staleHost} with 404`);
    }
  } finally {
    await server3.stop();
  }
  assertSnapshotsEqual(baselineSnapshot, snapshotDirectories(watchedDirs), "lifecycle 3 (UNO_CANONICAL_ORIGIN override)");

  // --- Lifecycle 4: fail-closed invalid UNO_CANONICAL_ORIGIN on a fresh injected PORT, forwarded-header trust UNSET ---
  const port4 = await allocatePort(usedPorts);
  usedPorts.add(port4);
  const server4 = await startPortableServer(port4, { UNO_CANONICAL_ORIGIN: "http://invalid-origin.example" });
  try {
    const readyInvalid = await sendHttp({
      port: port4,
      path: "/api/uno-ready",
      headers: { host: "healthcheck.railway.app" },
    });
    assert.equal(readyInvalid.status, 503);
    assert.deepEqual(JSON.parse(readyInvalid.text), {
      status: "not-ready",
      reason: "readiness:origin-invalid",
    });
  } finally {
    await server4.stop();
  }
  assertSnapshotsEqual(baselineSnapshot, snapshotDirectories(watchedDirs), "lifecycle 4 (invalid UNO_CANONICAL_ORIGIN)");
});
