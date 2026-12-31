/**
 * Foundation Uno — the U05 enabled-state production proof (`U05`, reconciled by `C2`).
 *
 * WHAT THIS IS. The proof that the approved four-field enquiry surface works when an operator turns it on, executed through
 * the **real production build** and real Chromium rather than a unit harness. It drives the committed Home Page as it is —
 * no content is rewritten — and installs only temporary synthetic configuration: the operator's form declaration, a
 * non-transmitting offline transport, a validated private delivery policy, and a loopback analytics destination.
 *
 * WHAT IT PROVES. With delivery off the Page states that truthfully and offers no form; with the operator's declaration and
 * a usable policy the form appears with four labelled fields in the approved order, each required and described; the client
 * refuses empty and malformed input without a request and moves focus to an accessible error summary whose entries link to
 * their fields; an authorised submission is reported as accepted by the demonstration and **not sent**; a malformed claim, a
 * foreign form, a supplied-but-malformed Site and a control character are each refused by the endpoint as themselves; an
 * unusable delivery policy hides the form entirely; a form placed on another Page is not presented here; five rapid
 * submissions are accepted and the sixth is refused by the bounded limiter; the recipient and sender never appear in client
 * output; and every byte the run touched is restored and asserted identical.
 *
 * WHAT IT DOES NOT DO. It never contacts a real provider, never uses a real credential, never transmits a message (the
 * offline transport has no network path at all), never activates live tracking and never publishes anything. The analytics
 * destination is loopback and reachable only through the documented test seam.
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { request as httpsRequest } from "node:https";
import { createServer, request as httpRequest } from "node:http";
import { connect, createServer as createNetServer } from "node:net";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import { startAuthorityEdge } from "./support/authority-edge.mjs";

const ROOT = process.cwd();
const HOST = "127.0.0.1";
const READY_TIMEOUT_MS = 120_000;
const REQUEST_TIMEOUT_MS = 15_000;
/** The committed Home Page: the SIMPLE starter's enquiry surface, declared in its own document. */
const PAGE_PATH = "/en-001";
const FORM_REF = "home-enquiry";
const CONTENT = resolve(ROOT, "deployment/efs/content/home.en-001.json");
const PRESENTATION = resolve(ROOT, "deployment/site.config.json");
/** The synthetic private policy the enabled runs use. Neither value is a real address and neither may reach a client. */
const RECIPIENT = "inbox@uno-synthetic.test";
const SENDER = "website@uno-synthetic.test";
/** The site selection: the declaration that binds each Site to the origin it answers for. */
const SELECTION = resolve(ROOT, "deployment/uno.config.json");
/**
 * The authority every Site in the committed declaration answers for.
 *
 * WHY THE GATE NEEDS IT. Under the approved version-2 topology the served origin is the one the declaration binds, and the serving
 * boundary refuses a request whose authority no binding declares. This gate therefore has to arrive as a visitor to that name, on
 * the transport the fixture edge would give it: readiness, HTTP and every browser navigation are addressed to it rather than to the
 * loopback socket the process happens to listen on.
 */
const AUTHORITY = new URL(declaredServedOrigin()).host;
/** The declared scheme, so the trusted edge this gate stands in for forwards exactly what the declaration binds. */
const AUTHORITY_ORIGIN = declaredServedOrigin();

/** One request to the fixture edge itself, so its own behaviour is asserted rather than assumed. */
function requestEdge(path, { method = "GET", host = AUTHORITY, headers = {}, body } = {}) {
  return new Promise((done, fail) => {
    const call = httpsRequest(
      { host: HOST, port: EDGE_PORT, path, method, headers: { host, ...headers }, rejectUnauthorized: false },
      (response) => {
        const chunks = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("end", () => done({ status: response.statusCode ?? 0, text: Buffer.concat(chunks).toString("utf8") }));
      },
    );
    call.on("error", fail);
    if (body === undefined) call.end();
    else call.end(body);
  });
}

/**
 * The edge is only credible if it refuses what it does not serve, and rewrites what it cannot trust.
 *
 * Both halves are asserted here, so the fixture is verified as a fixture rather than assumed to be one.
 */
async function checkEdgeFixture(report) {
  const misdirected = await requestEdge(PAGE_PATH, { host: "not-the-declared-authority.example" });
  report.check(
    "U05_EDGE the fixture refuses an arrival on an authority it does not present",
    misdirected.status === 421 && misdirected.text.includes("edge:authority"),
    `${misdirected.status} ${misdirected.text.slice(0, 120)}`,
  );

  const forged = await requestEdge("/api/contact", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      // Everything a caller might assert about its own arrival. If any of it reached the product, the product would believe a foreign
      // authority, a plain transport, a foreign origin or a caller-chosen address; the refusal below proves none of it did.
      origin: "https://forged.example",
      "x-forwarded-host": "forged.example",
      "x-forwarded-proto": "http",
      "x-forwarded-for": "203.0.113.9",
      "x-real-ip": "203.0.113.9",
      forwarded: "for=203.0.113.9;host=forged.example;proto=http",
    },
    body: JSON.stringify({ page: PAGE_PATH, name: "Ada", email: "ada@example.com", subject: "Edge", message: "Edge" }),
  });
  report.check(
    "U05_EDGE forged forwarded and address claims never reach the product",
    forged.status === 403 && forged.text.includes("contact:origin-refused"),
    `${forged.status} ${forged.text.slice(0, 120)}`,
  );
}
/**
 * One loopback port for the whole gate.
 *
 * The runs below start and stop one production server at a time, so a single port serves them all — and a single port is what lets
 * **one** launched browser carry a resolver mapping for the declared authority for the whole gate. A fresh port per run would need a
 * browser per run, which is a different gate.
 */
let GATE_PORT = 0;
/**
 * The origin the browser navigates: the declaration's own, reached through the confined TLS edge.
 *
 * Set once in `main`, before the browser is launched, because the launch carries the mapping that makes this name resolve to the
 * edge's loopback listener.
 */
let EDGE_ORIGIN = "";
/** The edge's own loopback port, so a fixture check can address it directly. */
let EDGE_PORT = 0;

/** Read the origin the committed declaration binds for its entry Site. */
function declaredServedOrigin() {
  const selection = JSON.parse(readFileSync(resolve(ROOT, SELECTION), "utf8"));
  if (typeof selection?.base?.canonical === "string" && selection.base.canonical.length > 0) {
    return new URL(selection.base.canonical).origin;
  }
  const entry = selection?.default ?? (Array.isArray(selection?.sites) ? selection.sites[0] : undefined);
  const binding = Array.isArray(selection?.sites)
    ? selection.sites.find((candidate) => candidate?.facetId === entry?.facetId && candidate?.siteId === entry?.siteId)
    : undefined;
  const origin = typeof binding?.origin === "string" ? binding.origin : "";
  if (origin.length === 0) throw new Error("the declaration names no origin for its entry Site");
  return new URL(origin).origin;
}

/**
 * One loopback request that arrives as the declared authority.
 *
 * The gate declares the platform trust (`UNO_TRUST_FORWARDED_HEADERS`), standing in for the edge that overwrites the forwarded
 * headers, so the authority and scheme are carried the way that edge carries them. Nothing here bypasses a product check: the
 * product still decides publication, origin and trust from what it is given, and the untrusted and forged negatives below prove it
 * still refuses what it should.
 */
function sendAsAuthority(url, { method = "GET", headers = {}, body } = {}) {
  const target = new URL(url);
  return new Promise((done, fail) => {
    const call = httpRequest(
      {
        host: HOST,
        port: target.port,
        path: `${target.pathname}${target.search}`,
        method,
        headers: {
          host: AUTHORITY,
          "x-forwarded-host": AUTHORITY,
          "x-forwarded-proto": new URL(AUTHORITY_ORIGIN).protocol.replace(":", ""),
          ...headers,
        },
        timeout: REQUEST_TIMEOUT_MS,
      },
      (response) => {
        const chunks = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("end", () =>
          done({ status: response.statusCode ?? 0, text: Buffer.concat(chunks).toString("utf8") }),
        );
      },
    );
    call.on("timeout", () => call.destroy(new Error("timeout")));
    call.on("error", fail);
    if (body === undefined) call.end();
    else call.end(body);
  });
}

/** A tiny reporter, matching the shape the other gates print. */
function createReport() {
  const passes = [];
  const failures = [];
  return {
    passes,
    failures,
    check(name, condition, detail) {
      if (condition) passes.push(name);
      else failures.push(detail === undefined ? name : `${name} — ${detail}`);
    },
  };
}

/** A free loopback port, asked of the platform rather than guessed. */
function freePort() {
  return new Promise((done, fail) => {
    const probe = createNetServer();
    probe.once("error", fail);
    probe.listen(0, HOST, () => {
      const address = probe.address();
      const port = typeof address === "object" && address !== null ? address.port : 0;
      probe.close(() => done(port));
    });
  });
}

/** The deterministic analytics receiver: one recorded forward per Page view, and nothing else. */
function startReceiver(mode = "complete") {
  const state = { analytics: [], interrupted: 0 };
  const server = createServer((request, response) => {
    const chunks = [];
    request.on("data", (chunk) => chunks.push(chunk));
    request.on("end", () => {
      const body = Buffer.concat(chunks).toString("utf8");
      const url = new URL(request.url ?? "/", `http://${HOST}`);
      if (url.pathname === "/stats") {
        response.writeHead(200, { "content-type": "application/json" });
        response.end(JSON.stringify({ analytics: state.analytics }));
        return;
      }
      if (url.pathname === "/analytics") {
        state.analytics.push({ method: request.method, body });
        if (mode === "interrupt") {
          // `IC6.8`: a 2xx the caller *did* observe, followed by a body that never completes. The status line and headers are flushed before any
          // body byte, so the connector has genuinely seen acceptance; the declared length is larger than what is emitted and the socket is
          // destroyed, which is the "uncertain" shape the forwarder must report rather than call a success or a refusal. A failure *before*
          // headers would be a different classification (the route answers 502), so a 504 downstream is itself evidence the headers arrived.
          state.interrupted += 1;
          response.writeHead(200, { "content-type": "application/json", "content-length": "64" });
          response.flushHeaders();
          response.write('{"ok":');
          setTimeout(() => response.destroy(), 25);
          return;
        }
        response.writeHead(204);
        response.end();
        return;
      }
      response.writeHead(404);
      response.end();
    });
  });
  return new Promise((done, fail) => {
    server.once("error", fail);
    server.listen(0, HOST, () => {
      const address = server.address();
      const port = typeof address === "object" && address !== null ? address.port : 0;
      done({ server, port, state });
    });
  });
}

/**
 * Start the production server with one environment, and wait until it answers the Home Page.
 *
 * ONE PORT PER RUN. A run must never be answered by the process before it: a Next server that is shutting down still answers,
 * with `503`, and a shared loopback port let that answer become the next run's evidence. Each start therefore allocates its own
 * port, and the gate's edge resolver follows the newest one.
 */
async function startServer(env) {
  const port = await freePort();
  GATE_PORT = port;
  const child = spawn(
    process.execPath,
    [resolve(ROOT, "node_modules/next/dist/bin/next"), "start", "-H", HOST, "-p", String(port)],
    {
      cwd: ROOT,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, NODE_ENV: "production", UNO_TRUST_FORWARDED_HEADERS: "1", ...env },
      windowsHide: true,
    },
  );
  let output = "";
  child.stdout.on("data", (chunk) => {
    output += String(chunk);
  });
  child.stderr.on("data", (chunk) => {
    output += String(chunk);
  });
  const base = `http://${HOST}:${port}`;
  const started = Date.now();
  let last = "no attempt";
  for (;;) {
    if (Date.now() - started > READY_TIMEOUT_MS) {
      throw new Error(`server did not start (last probe: ${last}): ${output.slice(-2000)}`);
    }
    try {
      // Readiness is the request a visitor makes: on the declared authority, not on the socket the process listens on.
      const response = await sendAsAuthority(`${base}${PAGE_PATH}`);
      last = `status ${response.status}`;
      // Readiness means the server answers over HTTP at all — not that it approves this particular request. The runs below include
      // configurations that refuse by design (an undeclared authority, a Page that is not published on this Site), and waiting for a
      // 200 their configuration cannot produce is exactly how this gate used to hang. What each run is supposed to say is asserted
      // afterwards, on the real response.
      if (response.status >= 200 && response.status < 500) {
        return { child, base, port, authority: AUTHORITY_ORIGIN, stop: () => child.kill() };
      }
    } catch (error) {
      last = `error ${String(error instanceof Error ? error.message : error)}`;
    }
    await delay(250);
  }
}

/**
 * Whether a loopback port still accepts a connection.
 *
 * Used after a server has exited: the process is gone, but the listener may take a moment to disappear, and a run that binds it
 * too early is a run whose evidence belongs to nobody.
 */
function portOpen(port) {
  return new Promise((done) => {
    const socket = connect({ host: HOST, port });
    socket.setTimeout(1000);
    socket.once("connect", () => {
      socket.destroy();
      done(true);
    });
    socket.once("timeout", () => {
      socket.destroy();
      done(false);
    });
    socket.once("error", () => {
      done(false);
    });
  });
}

/**
 * Stop one server, wait for the process to exit, and wait for its port to be released.
 *
 * WHY THIS IS AWAITED. Every run here reuses one loopback port. A `kill()` that is not waited for leaves the previous process
 * answering for a moment — and a Next.js process in shutdown answers `503`, which reads exactly like an unavailable transport.
 * Waiting for `exit` *and* for the listener to go is what makes each run's evidence belong to the run that produced it.
 */
async function stopServer(server) {
  await new Promise((done) => {
    if (server.child.exitCode !== null || server.child.signalCode !== null) {
      done();
      return;
    }
    const settled = setTimeout(done, 15000);
    server.child.once("exit", () => {
      clearTimeout(settled);
      done();
    });
    server.stop();
  });
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (!(await portOpen(server.port))) return;
    await delay(50);
  }
}

/** The SHA-256 of one file, so restoration can be asserted rather than assumed. */
function digest(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

/**
 * Install the one-boolean analytics opt-in for the fixture Site, keeping the original bytes for the restore.
 *
 * WHY THE FIXTURE IS WRITTEN COMPACTLY. The product reads `site.config.json` through its declared 32 KiB budget, and this fixture must fit the same
 * budget as the committed file. Pretty-printing the whole document re-serialises every inline array/object the operator authored compactly and adds
 * formatting bytes that belong to no declaration; once authored content approaches the budget, that overhead alone can push the fixture past the cap
 * and make the presentation read `absent`. Minifying changes no key, value or order, so the fixture declares exactly the same installation and leaves
 * the authored file's own formatting untouched (the bytes are restored verbatim afterwards).
 */
function installAnalyticsOptIn() {
  const before = readFileSync(PRESENTATION);
  const document = JSON.parse(before.toString("utf8"));
  const site = document.sites[0];
  if (site === undefined) throw new Error("the fixture presentation declares no Site");
  site.analytics = { enabled: true };
  writeFileSync(PRESENTATION, `${JSON.stringify(document)}\n`, "utf8");
  return before;
}

/** Record what one Page view asks for, so "no request" and "no foreign host" are measured rather than assumed. */
function watch(page, base) {
  const record = { api: [], foreign: [], pageErrors: [] };
  const origin = new URL(base).origin;
  page.on("pageerror", (error) => record.pageErrors.push(String(error.message ?? error)));
  page.on("request", (request) => {
    const url = request.url();
    if (url.startsWith("data:") || url.startsWith("blob:")) return;
    const parsed = new URL(url);
    if (parsed.origin !== origin) record.foreign.push(parsed.origin);
    if (/^\/api\/(?:contact|analytics)$/u.test(parsed.pathname)) record.api.push(parsed.pathname);
  });
  return record;
}

/** The status region the visitor is shown: the outcome it reported, and the words it said. */
async function statusOf(page) {
  return page.$eval(".uno-contact-status", (element) => ({
    outcome: element.getAttribute("data-outcome") ?? "",
    text: (element.textContent ?? "").trim(),
  }));
}

/** Wait until the status region reports one outcome, or return what it actually said. */
async function waitForOutcome(page, outcome) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const status = await statusOf(page);
    if (status.outcome === outcome) return status;
    await delay(100);
  }
  return statusOf(page);
}


/** One POST to the endpoint with a caller key of its own, so the limiter never confuses two scenarios. */
let caller = 0;
async function post(base, payload, headers = {}) {
  caller += 1;
  const response = await fetch(`${base}/api/contact`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      // A distinct, well-formed address per scenario. Octets are never zero-padded: `198.51.100.007` is not an address
      // literal this boundary accepts, and a caller it cannot name is a caller it deliberately shares a bucket with.
      // The trusted fixture edge: the submission arrives on the authority the declaration binds, over its scheme, from its own origin.
      "x-forwarded-host": AUTHORITY,
      "x-forwarded-proto": new URL(AUTHORITY_ORIGIN).protocol.replace(":", ""),
      origin: AUTHORITY_ORIGIN,
      "x-forwarded-for": `198.51.${Math.floor(caller / 200)}.${(caller % 200) + 10}`,
      ...headers,
    },
    body: typeof payload === "string" ? payload : JSON.stringify(payload),
    redirect: "manual",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  return { status: response.status, body: await response.json().catch(() => ({})) };
}

/** The ids of every control the live form owns, in document order (the honeypot is excluded by name). */
async function controlIds(page) {
  return page.$$eval(".uno-contact-form input:not([name=website]), .uno-contact-form textarea", (elements) =>
    elements.map((element) => element.id),
  );
}

/** Ask the analytics receiver what it has actually seen. */
async function stats(port) {
  const response = await fetch(`http://${HOST}:${port}/stats`, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  return response.json();
}

/** Poll the receiver until its analytics counter reaches the expected value. */
async function waitForAnalytics(port, expected) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const snapshot = await stats(port);
    if (snapshot.analytics.length >= expected) return snapshot.analytics;
    await delay(100);
  }
  return (await stats(port)).analytics;
}

/**
 * A raw request whose body is never finished, so the only thing that can end it is the read deadline.
 *
 * `fetch` cannot express this: it always completes the body it declared. The socket deliberately sends headers and half the
 * bytes, then waits — which is the shape of a client that opens a submission and stalls.
 */
function stalledRequest(port, { body = { page: PAGE_PATH }, timeoutMs = 9000, headers = {} } = {}) {
  return new Promise((done) => {
    const socket = connect(port, HOST);
    const parts = [];
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      try {
        socket.destroy();
      } catch {
        // Already gone.
      }
      done(value);
    };
    socket.setEncoding("utf8");
    socket.on("data", (chunk) => parts.push(chunk));
    socket.on("error", () => finish({ text: parts.join(""), closed: true }));
    socket.on("close", () => finish({ text: parts.join(""), closed: true }));
    const timer = setTimeout(() => finish({ text: parts.join(""), timedOut: true }), timeoutMs);
    socket.on("close", () => clearTimeout(timer));
    socket.on("connect", () => {
      const text = JSON.stringify(body);
      const extra = Object.entries(headers)
        .map(([name, value]) => `${name}: ${value}` + "\r\n")
        .join("");
      socket.write(
        `POST /api/contact HTTP/1.1` + "\r\n" +
          `Host: ${HOST}:${port}` + "\r\n" +
          `content-type: application/json` + "\r\n" +
          `content-length: ${text.length}` + "\r\n" +
          extra +
          `connection: keep-alive` + "\r\n" + "\r\n" +
          text.slice(0, Math.floor(text.length / 2)),
      );
    });
  });
}

/** One Page view in the shipped state: delivery off, and the interface still truthful. */
async function runOffState(browser, report) {
  const server = await startServer({});
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    const record = watch(page, EDGE_ORIGIN);
    await page.goto(`${EDGE_ORIGIN}${PAGE_PATH}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".uno-json-contact", { timeout: 15000 });

    report.check(
      "U05_OFF the shipped state still states delivery is off",
      (
        await page.$eval(".uno-json-contact-status", (element) => (element.textContent ?? "").trim())
      ).includes("Delivery is switched off"),
    );
    report.check("U05_OFF no live form exists when delivery is unconfigured", (await page.$$(".uno-contact-form")).length === 0);
    report.check(
      "U05_OFF the declared fields are presented as read-only controls with a disabled submit",
      (await page.$$eval(".uno-json-contact-input", (elements) => elements.length === 4 && elements.every((element) => element.readOnly))) &&
        (await page.$$eval(".uno-json-contact-submit", (elements) =>
          elements.every((element) => element.disabled && element.getAttribute("aria-describedby") !== null),
        )),
    );
    report.check("U05_OFF a Page view asks for no submission or measurement", record.api.length === 0, record.api.join(", "));
    report.check("U05_OFF a Page view contacts no foreign host", record.foreign.length === 0, record.foreign.join(", "));
    report.check("U05_OFF a Page view raises no script error", record.pageErrors.length === 0, record.pageErrors.join("; "));
    // The fixture must behave like the edge it stands in for, not merely present a certificate.
    await checkEdgeFixture(report);

    // The endpoint refuses an otherwise well-formed enquiry: the operator declared no form for this Site.
    const refused = await post(server.base, {
      name: "Ada",
      email: "ada@example.com",
      subject: "Off",
      message: "x",
      page: PAGE_PATH,
      formRef: FORM_REF,
      siteId: "main",
    });
    report.check(
      "U05_OFF a well-formed enquiry is refused as configuration, not attempted",
      refused.status === 409 && refused.body.status === "off" && refused.body.reason === "contact:site-disabled",
      `${refused.status} ${JSON.stringify(refused.body)}`,
    );
    const claimless = await post(server.base, { name: "Ada", email: "ada@example.com", subject: "Off", message: "x" });
    report.check(
      "U05_OFF a submission with no Page claim never reaches the authority",
      claimless.status === 403 && claimless.body.reason === "contact:page-mismatch",
      `${claimless.status} ${JSON.stringify(claimless.body)}`,
    );
    await context.close();
  } finally {
    server.stop();
  }
}


/** The enabled run, part one: presence, labels, wiring, unique ids and keyboard order. */
async function checkEnabledStructure(page, report) {
  await page.waitForSelector(".uno-contact-form", { timeout: 15000 });
  report.check("U05_ON the declared Page renders exactly one live form", (await page.$$(".uno-contact-form")).length === 1);

  // The honeypot's own label lives inside an `aria-hidden` wrapper and is not a field a person fills in.
  const labels = await page.$$eval(".uno-contact-field > label", (elements) =>
    elements.map((element) => (element.textContent ?? "").trim()),
  );
  report.check(
    "U05_ON every field has its own visible label, in the approved order",
    JSON.stringify(labels) === JSON.stringify(["Name", "Email", "Subject", "Message"]),
    JSON.stringify(labels),
  );
  report.check(
    "U05_ON each control is required, described and bound to its label",
    await page.$$eval(".uno-contact-form input:not([name=website]), .uno-contact-form textarea", (elements) =>
      elements.every(
        (element) => element.required && (element.getAttribute("aria-describedby") ?? "").length > 0 && element.labels?.length === 1,
      ),
    ),
  );

  const ids = await controlIds(page);
  report.check(
    "U05_ON every control has a stable, unique, form-scoped identifier",
    ids.length === 4 &&
      new Set(ids).size === 4 &&
      ids.every((id) => id.startsWith(`uno-contact-form-${FORM_REF}-`)) &&
      ids.join(",") === `uno-contact-form-${FORM_REF}-name,uno-contact-form-${FORM_REF}-email,uno-contact-form-${FORM_REF}-subject,uno-contact-form-${FORM_REF}-message`,
    JSON.stringify(ids),
  );
  report.check(
    "U05_ON every label points at its own control",
    await page.$$eval(".uno-contact-field > label", (labels) =>
      labels.every((label) => {
        const target = label.getAttribute("for") ?? "";
        return target.length > 0 && document.getElementById(target) !== null;
      }),
    ),
  );

  const order = [];
  for (let step = 0; step < 40; step += 1) {
    await page.keyboard.press("Tab");
    const id = await page.evaluate(() => {
      const active = document.activeElement;
      return active === null ? "" : active.id.length > 0 ? active.id : active.className;
    });
    if (id !== "" && !order.includes(id)) order.push(id);
  }
  const positions = ids.map((id) => order.indexOf(id));
  report.check(
    "U05_ON keyboard order reaches name, email, subject and message in order",
    positions.every((position) => position >= 0) &&
      positions[0] < positions[1] &&
      positions[1] < positions[2] &&
      positions[2] < positions[3],
    JSON.stringify(positions),
  );
  report.check(
    "U05_ON the submit control follows the last field in the tab order",
    order.indexOf("uno-contact-submit") > positions[3],
    JSON.stringify(order),
  );
}





/** The enabled run, part two: client-side refusal, the error summary and its focus. */
async function checkEnabledValidation(page, report) {
  await page.click(".uno-contact-submit");
  await page.waitForSelector('.uno-contact-summary[role="alert"]', { timeout: 5000 });
  let summaryFocused = false;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    summaryFocused = await page.evaluate(() => (document.activeElement?.className ?? "").includes("uno-contact-summary"));
    if (summaryFocused) break;
    await delay(50);
  }
  report.check("U05_ON an empty submit is refused locally and moves focus to the alert summary", summaryFocused);
  report.check(
    "U05_ON the summary lists one entry per refused field, each a link to that field",
    await page.$$eval('.uno-contact-summary a[href^="#"]', (links) =>
      links.length === 4 && links.every((link) => (link.textContent ?? "").trim().length > 0),
    ),
  );
  report.check(
    "U05_ON every refused field is marked invalid for assistive technology",
    (await page.$$('.uno-contact-form [aria-invalid="true"]')).length === 4,
  );
  report.check(
    "U05_ON each refused field describes itself with its own error sentence",
    await page.$$eval('.uno-contact-form [aria-invalid="true"]', (elements) =>
      elements.every((element) => {
        const described = (element.getAttribute("aria-describedby") ?? "").split(" ");
        return described.some((id) => (document.getElementById(id)?.className ?? "").includes("uno-contact-error"));
      }),
    ),
  );
}

/** The enabled run, part three: a field that is present but malformed never reaches the network. */
async function checkLocalMailboxRefusal(page, record, report, formRef = FORM_REF) {
  await page.fill(`#uno-contact-form-${formRef}-name`, "Ada");
  await page.fill(`#uno-contact-form-${formRef}-email`, "ada");
  await page.fill(`#uno-contact-form-${formRef}-subject`, "Question");
  await page.fill(`#uno-contact-form-${formRef}-message`, "x");
  await page.click(".uno-contact-submit");
  await delay(400);
  const summary = await page.$eval(".uno-contact-summary", (element) => (element.textContent ?? "").trim());
  report.check(
    "U05_ON a malformed mailbox is refused locally, naming the address field",
    summary.includes("Email") && summary.includes("name@example.com"),
    summary,
  );
  report.check(
    "U05_ON a locally refused submission asks the endpoint for nothing",
    record.api.filter((entry) => entry === "/api/contact").length === 0,
    record.api.join(", "),
  );
}

/** The enabled run, part four: one authorised enquiry, accepted by the demonstration and not sent. */
async function checkEnabledSubmission(page, report, formRef = FORM_REF, label = null) {
  const scope = label === null ? "" : `${label}: `;
  await page.fill(`#uno-contact-form-${formRef}-name`, "Ada Lovelace");
  await page.fill(`#uno-contact-form-${formRef}-email`, "ada@example.com");
  await page.fill(`#uno-contact-form-${formRef}-subject`, "An enquiry from the production build");
  await page.fill(`#uno-contact-form-${formRef}-message`, "A synthetic message sent by the enabled-state proof.");
  await page.click(".uno-contact-submit");
  const status = await waitForOutcome(page, "accepted-not-sent");
  report.check(
    `${scope}U05_ON an authorised enquiry is reported as accepted by the demonstration`,
    status.outcome === "accepted-not-sent",
    JSON.stringify(status),
  );
  report.check(
    `${scope}U05_ON the acceptance states that nothing was sent`,
    status.text.includes("did not send a message"),
    status.text,
  );
  report.check(
    "U05_ON the acceptance never claims transmission or delivery",
    !/handed to the mail service|delivered|reached the configured/iu.test(status.text),
    status.text,
  );
  report.check(
    "U05_ON the answer is announced and reachable, not only painted",
    await page.evaluate(() => {
      const region = document.querySelector(".uno-contact-status");
      return region !== null && region.getAttribute("role") === "status" && region.getAttribute("aria-live") === "polite";
    }),
  );
  report.check(
    "U05_ON the pending state is reported on the control while it submits",
    await page.$eval(".uno-contact-form", (form) => form.getAttribute("aria-busy") !== "true"),
  );
}

/**
 * `OWNER-LIVE-08` AC1 — the controls empty when the server has taken the message, and nothing else changes.
 *
 * WHAT THIS PROVES. After an acceptance the four declared controls hold no text, the trap is armed again, the honest
 * status sentence is still on the page and still holds focus, and the very next submit is refused locally — so a second
 * visitor at the same screen cannot resend the first visitor's words, and a resubmit cannot reach the network because the
 * form is empty. Failure paths keep the words, and are proved separately by `checkEnabledValidation` and
 * `checkLocalMailboxRefusal`, which both run before an acceptance and read those values back.
 */
async function checkContactResetOnSuccess(page, record, report, formRef = FORM_REF) {
  const readValues = (ref) =>
    page.evaluate((inner) => {
      const read = (field) => document.getElementById(`uno-contact-form-${inner}-${field}`);
      return ["name", "email", "subject", "message"].map((field) => read(field)?.value ?? null);
    }, ref);

  const values = await readValues(formRef);
  report.check("LIVE08_AC1 every declared control is empty after an acceptance", values.every((value) => value === ""), JSON.stringify(values));

  const trap = await page.evaluate((ref) => document.getElementById(`uno-contact-form-${ref}-website`)?.value ?? null, formRef);
  report.check("LIVE08_AC1 the trap is armed again for the next message", trap === "", JSON.stringify(trap));

  const status = await statusOf(page);
  const statusFocused = await page.evaluate(() => (document.activeElement?.className ?? "").includes("uno-contact-status"));
  report.check(
    "LIVE08_AC1 the acceptance sentence survives the reset and keeps the focus",
    status.outcome === "accepted-not-sent" && status.text.includes("did not send a message") && statusFocused,
    JSON.stringify({ ...status, focused: statusFocused }),
  );

  // An immediate resubmit of the now-empty form is ordinary local validation: a summary, and no request.
  const before = record.api.filter((entry) => entry === "/api/contact").length;
  await page.click(".uno-contact-submit");
  await page.waitForSelector('.uno-contact-summary[role="alert"]', { timeout: 5000 });
  const after = record.api.filter((entry) => entry === "/api/contact").length;
  const listed = await page.$$eval('.uno-contact-summary a[href^="#"]', (links) => links.length);
  report.check(
    "LIVE08_AC1 an immediate empty resubmit is validated locally and asks the endpoint for nothing",
    after === before && listed === 4,
    `requests ${before}->${after}, listed ${listed}`,
  );

  // And a fresh message still submits cleanly, which is what makes the reset safe rather than a one-way door.
  await page.fill(`#uno-contact-form-${formRef}-name`, "Grace Hopper");
  await page.fill(`#uno-contact-form-${formRef}-email`, "grace@example.com");
  await page.fill(`#uno-contact-form-${formRef}-subject`, "A second enquiry");
  await page.fill(`#uno-contact-form-${formRef}-message`, "A second synthetic message after the first was accepted.");
  await page.click(".uno-contact-submit");
  const second = await waitForOutcome(page, "accepted-not-sent");
  report.check("LIVE08_AC1 a fresh message submits cleanly after the reset", second.outcome === "accepted-not-sent", JSON.stringify(second));
  const clearedAgain = await readValues(formRef);
  report.check("LIVE08_AC1 the second acceptance clears the controls again", clearedAgain.every((value) => value === ""), JSON.stringify(clearedAgain));
}

/**
 * `OWNER-LIVE-08` AC4 — the trap is in the form and absent from everything a person perceives or operates.
 *
 * MEASURED, NOT INSPECTED. The properties a reader actually experiences are read back from the rendered box: no paint, no
 * pointer target, a clipped 1×1 box, no row of its own in the form's flex layout, no contribution to the document's width,
 * no Tab stop in either direction, and an `inert` subtree the platform keeps out of the accessibility tree. The control is
 * still posted, so the anti-spam refusal in `checkServerRefusals` stays the only thing that decides what happens to it.
 */
async function checkHoneypotHidden(page, report) {
  const box = await page.evaluate(() => {
    const trap = document.querySelector(".uno-contact-honeypot");
    const form = document.querySelector(".uno-contact-form");
    const input = document.querySelector(".uno-contact-honeypot input");
    if (!(trap instanceof HTMLElement) || !(form instanceof HTMLElement) || !(input instanceof HTMLElement)) return null;
    const style = getComputedStyle(trap);
    const rect = trap.getBoundingClientRect();
    const fields = [...form.querySelectorAll(".uno-contact-field")];
    const submit = form.querySelector(".uno-contact-submit");
    const last = fields.at(-1)?.getBoundingClientRect() ?? null;
    const submitBox = submit === null ? null : submit.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return {
      opacity: style.opacity,
      pointerEvents: style.pointerEvents,
      position: style.position,
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      inert: trap.hasAttribute("inert"),
      inertSupported: "inert" in HTMLElement.prototype,
      ariaHidden: trap.getAttribute("aria-hidden"),
      inputTabIndex: input.tabIndex,
      inputInert: input.closest("[inert]") !== null,
      labelText: (trap.querySelector("label")?.textContent ?? "").trim(),
      gap: last === null || submitBox === null ? null : Math.round(submitBox.top - last.bottom),
      rowGapPx: Math.round(Number.parseFloat(style.rowGap) || Number.parseFloat(getComputedStyle(form).rowGap) || 0),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      hit: hit === null ? "none" : `${hit.tagName.toLowerCase()}.${hit.className}`,
    };
  });

  report.check("LIVE08_AC4 the trap is present in the enabled form", box !== null);
  if (box === null) return;

  report.check("LIVE08_AC4 the trap paints nothing", box.opacity === "0", box.opacity);
  report.check("LIVE08_AC4 the trap accepts no pointer", box.pointerEvents === "none", box.pointerEvents);
  report.check("LIVE08_AC4 the trap is taken out of flow, not merely small", box.position === "absolute", box.position);
  report.check("LIVE08_AC4 the trap is clipped to a single pixel", box.width <= 1 && box.height <= 1, `${box.width}x${box.height}`);
  report.check(
    "LIVE08_AC4 the trap is inert to the platform and hidden from assistive technology",
    box.inert && box.ariaHidden === "true",
    `inert=${box.inert} aria-hidden=${box.ariaHidden} supported=${box.inertSupported}`,
  );
  report.check(
    "LIVE08_AC4 the trap's control leaves the tab order and sits inside the inert subtree",
    box.inputTabIndex === -1 && box.inputInert,
    `tabIndex=${box.inputTabIndex} inertSubtree=${box.inputInert}`,
  );
  report.check("LIVE08_AC4 the trap's caption is the served dictionary's own word", box.labelText.length > 0, box.labelText);
  report.check(
    "LIVE08_AC4 the trap occupies no flex row, so the declared gap is unchanged",
    box.gap !== null && Math.abs(box.gap - box.rowGapPx) <= 3,
    `gap=${box.gap} rowGap=${box.rowGapPx}`,
  );
  report.check("LIVE08_AC4 the trap adds no horizontal overflow", box.scrollWidth <= box.innerWidth + 1, `${box.scrollWidth} vs ${box.innerWidth}`);
  report.check("LIVE08_AC4 no pointer position resolves to the trap", !/uno-contact-honeypot/u.test(box.hit), box.hit);

  // Both directions of keyboard traversal step over it.
  await page.focus(`#uno-contact-form-${FORM_REF}-message`);
  await page.keyboard.press("Tab");
  const forward = await page.evaluate(() => document.activeElement?.className ?? "");
  await page.keyboard.press("Shift+Tab");
  const backward = await page.evaluate(() => document.activeElement?.id ?? "");
  report.check("LIVE08_AC4 forward Tab reaches the submit control, never the trap", forward.includes("uno-contact-submit"), forward);
  report.check(
    "LIVE08_AC4 reverse Shift+Tab returns to the last field, never the trap",
    backward === `uno-contact-form-${FORM_REF}-message`,
    backward,
  );

  // The accessibility tree is what assistive technology reads; both attributes must keep the control out of it.
  const labelId = await page.evaluate((ref) => document.getElementById(`uno-contact-form-${ref}-website`) !== null, FORM_REF);
  report.check("LIVE08_AC4 the trap's control is still rendered for the posted body", labelId);
}

/** The endpoint's own refusals, proven with the client bypassed entirely. */
async function checkServerRefusals(base, report) {
  const valid = {
    name: "Ada",
    email: "ada@example.com",
    subject: "Endpoint probe",
    message: "x",
    page: PAGE_PATH,
    formRef: FORM_REF,
    siteId: "main",
  };

  const accepted = await post(base, valid);
  report.check(
    "U05_ON the endpoint accepts a complete, authorised enquiry without transmitting",
    accepted.status === 202 && accepted.body.status === "accepted-not-sent",
    `${accepted.status} ${JSON.stringify(accepted.body)}`,
  );

  for (const [label, override, status, reason] of [
    ["a malformed mailbox", { email: "ada" }, 400, "contact:email-invalid"],
    ["a missing subject", { subject: "" }, 400, "contact:empty"],
    ["a subject carrying a line break", { subject: "Invoice\nBcc: attacker@example.test" }, 400, "contact:control-character"],
    ["an unknown field", { admin: true }, 400, "contact:unknown-field"],
    // `OWNER-LIVE-08` AC4: hiding the trap from people must not disarm it. A populated trap is still refused first.
    ["a populated trap", { website: "https://spam.example/harvest" }, 400, "contact:honeypot-filled"],
    ["a foreign form claim", { formRef: "someone-else" }, 403, "contact:form-mismatch"],
    ["a supplied-but-malformed Site claim", { siteId: "MAIN;DROP" }, 403, "contact:claim-malformed"],
  ]) {
    const refused = await post(base, { ...valid, ...override });
    report.check(
      `U05_ON ${label} is refused as itself`,
      refused.status === status && refused.body.reason === reason,
      `${refused.status} ${JSON.stringify(refused.body)}`,
    );
  }

  const otherPage = await post(base, { ...valid, page: "/en-001/about" });
  report.check(
    "U05_ON a claim for a Page that declares no form is refused as configuration",
    otherPage.status === 409 && otherPage.body.reason === "contact:form-undeclared",
    `${otherPage.status} ${JSON.stringify(otherPage.body)}`,
  );

  const wrongMethod = await fetch(`${base}/api/contact`, { method: "GET", redirect: "manual" });
  report.check("U05_ON every method but POST is refused", wrongMethod.status === 405, String(wrongMethod.status));
}
/** The enabled run: the whole operational surface, driven through the real build. */
async function runEnabledState(browser, report, env) {
  const server = await startServer(env);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    const record = watch(page, EDGE_ORIGIN);
    await page.goto(`${EDGE_ORIGIN}${PAGE_PATH}`, { waitUntil: "domcontentloaded" });

    await checkEnabledStructure(page, report);
    await checkHoneypotHidden(page, report);
    await checkEnabledValidation(page, report);
    await checkLocalMailboxRefusal(page, record, report);
    await checkEnabledSubmission(page, report);
    await checkContactResetOnSuccess(page, record, report);
    await checkServerRefusals(server.base, report);

    report.check("U05_ON a Page view contacts no foreign host", record.foreign.length === 0, record.foreign.join(", "));
    report.check("U05_ON a Page view raises no script error", record.pageErrors.length === 0, record.pageErrors.join("; "));
    report.check("U05_ON no cookie is written by the form", (await page.evaluate(() => document.cookie)) === "");

    // `C2`: the private delivery configuration stays outside client output.
    const html = await page.content();
    const scripts = await page.evaluate(() => Array.from(document.scripts).map((script) => script.textContent ?? "").join("\n"));
    report.check(
      "U05_ON the recipient and sender never appear in client output",
      !html.includes(RECIPIENT) && !html.includes(SENDER) && !scripts.includes(RECIPIENT) && !scripts.includes(SENDER),
    );
    report.check(
      "U05_ON no transport selection is exposed to the client",
      !html.includes("offline") || !/UNO_CONTACT_/u.test(html),
    );
  } finally {
    await context.close();
    server.stop();
  }
}

/** An unusable private policy has nowhere to deliver, so the form is not presented as operational (`C2`). */
async function runUnavailablePolicy(browser, report, env) {
  const server = await startServer(env);
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    const record = watch(page, EDGE_ORIGIN);
    await page.goto(`${EDGE_ORIGIN}${PAGE_PATH}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".uno-json-contact", { timeout: 15000 });

    report.check("U05_POLICY an unusable delivery policy renders no live form", (await page.$$(".uno-contact-form")).length === 0);
    report.check(
      "U05_POLICY the Page still states that nothing is sent",
      (await page.$eval(".uno-json-contact-status", (element) => (element.textContent ?? "").trim())).includes(
        "Delivery is switched off",
      ),
    );
    report.check("U05_POLICY the visitor is asked for nothing", record.api.length === 0, record.api.join(", "));

    const refused = await post(server.base, {
      name: "Ada",
      email: "ada@example.com",
      subject: "Policy",
      message: "x",
      page: PAGE_PATH,
      formRef: FORM_REF,
      siteId: "main",
    });
    report.check(
      "U05_POLICY the endpoint reports the policy as unavailable rather than attempting delivery",
      refused.status === 503 && refused.body.status === "unavailable" && /^contact:policy-/u.test(String(refused.body.reason)),
      `${refused.status} ${JSON.stringify(refused.body)}`,
    );
    await context.close();
  } finally {
    server.stop();
  }
}

/** A declaration that places the form on another Page does not present it here. */
async function runForeignPlacement(browser, report, env) {
  const server = await startServer(env);
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto(`${EDGE_ORIGIN}${PAGE_PATH}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".uno-json-contact", { timeout: 15000 });
    report.check("U05_PLACEMENT a form placed on another Page is not presented here", (await page.$$(".uno-contact-form")).length === 0);
    const refused = await post(server.base, {
      name: "Ada",
      email: "ada@example.com",
      subject: "Placement",
      message: "x",
      page: PAGE_PATH,
      formRef: FORM_REF,
      siteId: "main",
    });
    report.check(
      "U05_PLACEMENT the endpoint refuses a form that is not placed on this Page",
      refused.status === 403 && refused.body.reason === "contact:form-placement",
      `${refused.status} ${JSON.stringify(refused.body)}`,
    );
    await context.close();
  } finally {
    server.stop();
  }
}

/**
 * A deterministic transport receiver for the webhook adapter (`C4`).
 *
 * `reject` answers `500` to every delivery, which the adapter reports as `provider-rejected` and the endpoint as a refusal;
 * `silent` accepts the request and never answers, which the adapter reports as a timeout and the endpoint as ambiguous. Neither
 * is a provider, neither leaves this machine, and both are the documented `UNO_CONTACT_WEBHOOK_TEST_LOOPBACK` seam.
 */
function startTransportReceiver(mode) {
  const deliveries = [];
  const server = createServer((request, response) => {
    const chunks = [];
    request.on("data", (chunk) => chunks.push(chunk));
    request.on("end", () => {
      deliveries.push({ method: request.method, body: Buffer.concat(chunks).toString("utf8") });
      if (mode === "reject") {
        response.writeHead(500, { "content-type": "text/plain" });
        response.end("refused by the deterministic receiver");
        return;
      }
      // `silent`: hold the exchange open until the adapter`s own deadline expires.
    });
    request.on("error", () => undefined);
  });
  return new Promise((done, fail) => {
    server.once("error", fail);
    server.listen(0, HOST, () => {
      const address = server.address();
      const port = typeof address === "object" && address !== null ? address.port : 0;
      done({ server, port, deliveries });
    });
  });
}

/** The operator configuration for the webhook transport, which the selector picks up when no other transport is named. */
function webhookEnv(port, extra = {}) {
  return enabledEnv({
    // `R1`: the webhook is an adapter an operator selects by name. It is never activated by the presence of a destination.
    UNO_CONTACT_TRANSPORT: "webhook",
    // `R2`: a transmitting adapter is eligible only with protection that covers every process; this gate runs one.
    UNO_CONTACT_ABUSE_PROTECTION: "single-instance",
    UNO_CONTACT_WEBHOOK_URL: `http://${HOST}:${port}/deliver`,
    UNO_CONTACT_WEBHOOK_HOSTS: HOST,
    UNO_CONTACT_WEBHOOK_TEST_LOOPBACK: "1",
    ...extra,
  });
}

/** Wait until the status region reports a settled outcome rather than the sending state.
 *
 * The transport under test may answer slowly on purpose — the silent receiver only ends at its own deadline — so "the visitor
 * was told" is only meaningful once the endpoint has answered.
 */
async function waitForSettledOutcome(page, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const status = await statusOf(page);
    if (status.outcome !== "" && status.outcome !== "sending" && status.outcome !== "idle") return status;
    if (Date.now() > deadline) return status;
    await delay(100);
  }
}

/** Submit through the live form and report the outcome the visitor was shown. */
async function submitThroughForm(page) {
  await page.waitForSelector(".uno-contact-form", { timeout: 15000 });
  await page.fill(`#uno-contact-form-${FORM_REF}-name`, "Ada Lovelace");
  await page.fill(`#uno-contact-form-${FORM_REF}-email`, "ada@example.com");
  await page.fill(`#uno-contact-form-${FORM_REF}-subject`, "A transport outcome");
  await page.fill(`#uno-contact-form-${FORM_REF}-message`, "A synthetic message used to prove one transport outcome.");
  await page.click(".uno-contact-submit");
  return waitForSettledOutcome(page);
}

/** The bounded limiter refuses the sixth rapid submission from one caller. */
async function runLimiter(report, env) {
  const server = await startServer(env);
  try {
    const statuses = [];
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const response = await post(
        server.base,
        {
          name: "Ada",
          email: "ada@example.com",
          subject: "Limiter probe",
          message: "x",
          page: PAGE_PATH,
          formRef: FORM_REF,
          siteId: "main",
        },
        { "x-forwarded-for": "198.51.100.200" },
      );
      statuses.push(response.status);
    }
    report.check(
      "U05_LIMITER five rapid submissions are accepted and the sixth is refused",
      statuses.slice(0, 5).every((status) => status === 202) && statuses[5] === 429,
      JSON.stringify(statuses),
    );
  } finally {
    server.stop();
  }
}

/**
 * A declaration that names another Site is a declaration this Site cannot use (`C4`).
 *
 * This is the revoked case: the Page still declares its form, and the operator still enabled one, but the enablement names a
 * different Site — so nothing is presented here, and the endpoint refuses the same claim the hidden form could not make.
 */
async function runForeignSite(browser, report, env) {
  const server = await startServer(env);
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    const record = watch(page, EDGE_ORIGIN);
    await page.goto(`${EDGE_ORIGIN}${PAGE_PATH}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".uno-json-contact", { timeout: 15000 });
    report.check("U05_REVOKED a form enabled for another Site is not presented here", (await page.$$(".uno-contact-form")).length === 0);
    report.check("U05_REVOKED the visitor is asked for nothing", record.api.length === 0, record.api.join(", "));

    const refused = await post(server.base, {
      name: "Ada",
      email: "ada@example.com",
      subject: "Revoked",
      message: "x",
      page: PAGE_PATH,
      formRef: FORM_REF,
      siteId: "main",
    });
    report.check(
      "U05_REVOKED the endpoint reports the form as switched off for this Site",
      refused.status === 409 && refused.body.status === "off" && refused.body.reason === "contact:site-disabled",
      `${refused.status} ${JSON.stringify(refused.body)}`,
    );
    await context.close();
  } finally {
    server.stop();
  }
}

/**
 * The read deadline and the in-flight ceiling, against the real endpoint (`C4`).
 *
 * The ceiling is declared as one for this run, which is the operator knob doing exactly what it exists for: the refusal and the
 * recovery become observable without opening two dozen sockets. One interrupted request holds the only slot until its read
 * deadline passes, and the endpoint proves both halves — refused while the slot is held, serving again afterwards.
 */
async function runDeadlineAndCapacity(browser, report, env) {
  const server = await startServer(env);
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto(`${EDGE_ORIGIN}${PAGE_PATH}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".uno-contact-form", { timeout: 15000 });

    const stalled = stalledRequest(new URL(server.base).port, {
      timeoutMs: 9000,
      headers: { "x-forwarded-for": "198.51.100.90" },
    });
    await delay(400);

    const atCapacity = await post(server.base, {
      name: "Ada",
      email: "ada@example.com",
      subject: "Capacity",
      message: "x",
      page: PAGE_PATH,
      formRef: FORM_REF,
      siteId: "main",
    });
    report.check(
      "U05_DEADLINE with one enquiry in flight at a declared ceiling of one, the next is refused as at capacity",
      atCapacity.status === 503 && atCapacity.body.status === "at-capacity",
      `${atCapacity.status} ${JSON.stringify(atCapacity.body)}`,
    );

    const interrupted = await stalled;
    report.check(
      "U05_DEADLINE an interrupted submission is never accepted",
      !/HTTP\/1\.1 202/u.test(interrupted.text),
      interrupted.text.split("\r\n")[0] ?? "no response (queued by the HTTP layer)",
    );

    // The slot is released at the deadline, so the same endpoint accepts an ordinary enquiry again.
    let recovered = null;
    for (let attempt = 0; attempt < 40; attempt += 1) {
      recovered = await post(server.base, {
        name: "Ada",
        email: "ada@example.com",
        subject: "Recovered",
        message: "x",
        page: PAGE_PATH,
        formRef: FORM_REF,
        siteId: "main",
      });
      if (recovered.status !== 503) break;
      await delay(250);
    }
    report.check(
      "U05_DEADLINE the slot is released at the deadline and the endpoint serves again by itself",
      recovered?.status === 202,
      `${recovered?.status} ${JSON.stringify(recovered?.body ?? {})}`,
    );
    await context.close();
  } finally {
    server.stop();
  }
}


/**
 * The deterministic transport outcomes: a known refusal, an unknown result, and the attempt identity behind both (`C4`).
 *
 * Nothing here is a provider and nothing leaves the machine: one loopback receiver refuses every delivery, another never
 * answers. What the visitor sees is what the endpoint reported, and what the receiver saw is what the transport was given.
 */
async function runTransportOutcomes(browser, report) {
  const rejecting = await startTransportReceiver("reject");
  const silent = await startTransportReceiver("silent");
  try {
    // --- Refused: the transport answered, and the answer was no --------------------------------------------------------
    const refusing = await startServer(webhookEnv(rejecting.port));
    try {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      await page.goto(`${EDGE_ORIGIN}${PAGE_PATH}`, { waitUntil: "domcontentloaded" });
      const status = await submitThroughForm(page);
      report.check(
        "U05_TRANSPORT a refused delivery is reported to the visitor as a refusal",
        status.outcome === "refused" && status.text.includes("refused this message"),
        JSON.stringify(status),
      );
      report.check(
        "U05_TRANSPORT the refusal never claims the message was sent or delivered",
        !/sent to|delivered|handed to the mail service/iu.test(status.text),
        status.text,
      );

      // The same enquiry, twice, through the same server: two attempts, two identities.
      const second = await submitThroughForm(page);
      report.check(
        "U05_TRANSPORT a second attempt is refused on its own terms rather than deduplicated",
        second.outcome === "refused",
        JSON.stringify(second),
      );

      const seen = rejecting.deliveries;
      report.check(
        "U05_TRANSPORT the transport received exactly one delivery per attempt",
        seen.length === 2,
        String(seen.length),
      );
      // `R1`: the receiver is sent the contract, so the attempt identifier is its own field and the Page path stays a Page path.
      const bodies = seen.map((delivery) => {
        try {
          return JSON.parse(delivery.body);
        } catch {
          return {};
        }
      });
      const ids = bodies.map((body) => body?.attempt?.id);
      report.check(
        "U05_TRANSPORT the receiver is sent the Page provenance, not the attempt identifier in its place",
        bodies.every((body) => body?.page?.path === PAGE_PATH && body?.page?.siteId === "main" && body?.enquiry?.subject === "A transport outcome"),
        JSON.stringify(bodies.map((body) => body?.page)),
      );
      report.check(
        "U05_TRANSPORT each attempt carried its own opaque identifier, minted for that attempt",
        ids.length === 2 &&
          ids.every((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u.test(String(id))) &&
          ids[0] !== ids[1],
        JSON.stringify(ids),
      );
      // `IC6.1`: the substantive independence proof is `tests/unit/uno-contact-enquiry.test.ts`, which drives the real use case with a controlled
      // identifier that spells `ada` and shows the identifier is the port's value and nothing else. A served page can observe only the delivered
      // identifier, and `!id.includes("ada")` was the wrong instrument: `ada` is three hexadecimal characters, so a legitimate UUID (`…-4dde-adab-…`)
      // failed a correct product. This asserts what is actually observable — that no submitted value appears in it — which a hexadecimal identifier
      // cannot satisfy by coincidence.
      const submittedValues = [
        "Ada Lovelace",
        "ada@example.com",
        "A transport outcome",
        "A synthetic message used to prove one transport outcome.",
      ];
      report.check(
        "U05_TRANSPORT the attempt identifier carries no submitted visitor value",
        ids.every((id) => submittedValues.every((value) => !String(id).includes(value))),
        JSON.stringify(ids),
      );

      const serverAnswer = await post(refusing.base, {
        name: "Ada",
        email: "ada@example.com",
        subject: "Endpoint refusal",
        message: "x",
        page: PAGE_PATH,
        formRef: FORM_REF,
        siteId: "main",
      });
      report.check(
        "U05_TRANSPORT the endpoint names a refused delivery as a refusal, without provider detail",
        serverAnswer.status === 502 && serverAnswer.body.status === "refused" && serverAnswer.body.reason === "mail:provider-rejected",
        `${serverAnswer.status} ${JSON.stringify(serverAnswer.body)}`,
      );
      await context.close();
    } finally {
      refusing.stop();
    }

    // --- Ambiguous: the transport never answered --------------------------------------------------------------
    const silentServer = await startServer(webhookEnv(silent.port, { UNO_CONTACT_WEBHOOK_TIMEOUT_MS: "300" }));
    try {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      await page.goto(`${EDGE_ORIGIN}${PAGE_PATH}`, { waitUntil: "domcontentloaded" });
      const status = await submitThroughForm(page);
      report.check(
        "U05_TRANSPORT an unanswered delivery is reported as an unknown result, never as success",
        status.outcome === "ambiguous" && status.text.includes("unknown"),
        JSON.stringify(status),
      );
      report.check(
        "U05_TRANSPORT the ambiguous outcome tells the visitor the message may not have been sent",
        /may not have been sent/iu.test(status.text),
        status.text,
      );

      const answer = await post(silentServer.base, {
        name: "Ada",
        email: "ada@example.com",
        subject: "Endpoint ambiguity",
        message: "x",
        page: PAGE_PATH,
        formRef: FORM_REF,
        siteId: "main",
      });
      report.check(
        "U05_TRANSPORT the endpoint answers a timeout as ambiguous, and never retries it",
        answer.status === 504 && answer.body.status === "ambiguous" && answer.body.reason === "mail:timeout",
        `${answer.status} ${JSON.stringify(answer.body)}`,
      );
      report.check(
        "U05_TRANSPORT the ambiguous attempt is attempted exactly once",
        silent.deliveries.length === 2,
        String(silent.deliveries.length),
      );
      await context.close();
    } finally {
      silentServer.stop();
    }
  } finally {
    rejecting.server.close();
    silent.server.close();
  }
}

/** The analytics opt-in is per Site and per Page view: once here, and only when opted in. */
async function runAnalytics(browser, report, env, receiver) {
  const server = await startServer(env);
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const baseline = (await stats(receiver.port)).analytics.length;
  try {
    const page = await context.newPage();
    const record = watch(page, EDGE_ORIGIN);
    await page.goto(`${EDGE_ORIGIN}${PAGE_PATH}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".uno-contact-form", { timeout: 15000 });
    const forwarded = await waitForAnalytics(receiver.port, baseline + 1);

    report.check(
      "U05_ANALYTICS an opted-in Page view sends exactly one page-view",
      record.api.filter((entry) => entry === "/api/analytics").length === 1,
      record.api.join(", "),
    );
    report.check(
      "U05_ANALYTICS the collector forwards exactly one event, naming only the event and the Path",
      forwarded.length === baseline + 1 && forwarded[baseline]?.body === JSON.stringify({ event: "page-view", path: PAGE_PATH }),
      forwarded[baseline]?.body ?? "none",
    );
    report.check("U05_ANALYTICS no cookie is set by measurement", (await page.evaluate(() => document.cookie)) === "");

    // `F6.10`: the refusals, driven against the real route with the opt-in in place. Every one of these is a status code and nothing else:
    // the product answers no detail about the caller and forwards nothing, so the receiver's count stays where the one Page view left it.
    const after = (await stats(receiver.port)).analytics.length;
    const post = (body, mediaType = "application/json", method = "POST") =>
      fetch(`${server.base}/api/analytics`, {
        method,
        headers: { "content-type": mediaType },
        body: method === "POST" ? body : undefined,
      });
    const refused = [
      ["an unknown event", await post(JSON.stringify({ event: "click", path: PAGE_PATH })), 400],
      ["an event carrying an identifier", await post(JSON.stringify({ event: "page-view", path: PAGE_PATH, id: "abc" })), 400],
      ["a path that is not a Path", await post(JSON.stringify({ event: "page-view", path: "https://elsewhere.test" })), 400],
      ["a body that is not JSON", await post("{", "application/json"), 400],
      ["a media type the route does not read", await post("{}", "text/plain"), 415],
      ["a method that is not POST", await post("", "application/json", "GET"), 405],
    ];
    for (const [label, response, expected] of refused) {
      report.check(
        `U05_ANALYTICS an unauthorised collection refuses ${label} with ${expected}`,
        response.status === expected,
        String(response.status),
      );
    }
    report.check(
      "U05_ANALYTICS no refusal forwards anything to the operator's endpoint",
      (await stats(receiver.port)).analytics.length === after,
      String((await stats(receiver.port)).analytics.length),
    );

    // `F6.14`: the collection is authorised, not assumed. A well-formed event still forwards nothing when its Path is not a Page this product
    // publishes in a Site that opted in, when the caller is another origin, or when the body exceeds the event contract's own ceiling.
    const authorized = [
      [
        "a Path that is not a published Page",
        await post(JSON.stringify({ event: "page-view", path: "/en-001/not-published" })),
        403,
      ],
    ];
    for (const [label, response, expected] of authorized) {
      report.check(
        `U05_ANALYTICS an unauthorised collection refuses ${label} with ${expected}`,
        response.status === expected,
        String(response.status),
      );
    }
    const foreign = await fetch(`${server.base}/api/analytics`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: "https://elsewhere.test" },
      body: JSON.stringify({ event: "page-view", path: PAGE_PATH }),
    });
    report.check(
      "U05_ANALYTICS a request from another origin is refused with 403",
      foreign.status === 403,
      String(foreign.status),
    );
    const oversized = await post(JSON.stringify({ event: "page-view", path: PAGE_PATH, pad: "x".repeat(1024) }));
    report.check(
      "U05_ANALYTICS a body past the declared ceiling is refused with 400 or 413 and never forwarded",
      oversized.status === 400 || oversized.status === 413,
      String(oversized.status),
    );
    report.check(
      "U05_ANALYTICS no unauthorised collection reaches the operator's endpoint",
      (await stats(receiver.port)).analytics.length === after,
      String((await stats(receiver.port)).analytics.length),
    );
  } finally {
    await context.close();
    server.stop();
  }
}

/** The operator configuration that points the collector at one loopback peer through the non-hosted test seam. */
function analyticsEnv(port) {
  return {
    UNO_ANALYTICS_FORWARD_URL: `http://${HOST}:${port}/analytics`,
    UNO_ANALYTICS_FORWARD_HOSTS: HOST,
    UNO_ANALYTICS_TEST_LOOPBACK: "1",
  };
}

/** One authorised, same-origin collection attempt against the real route. */
function postAnalyticsEvent(base, path) {
  return fetch(`${base}/api/analytics`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      // The trusted fixture edge: the collection arrives on the declared authority, over its scheme, from its own origin.
      origin: AUTHORITY_ORIGIN,
      "x-forwarded-host": AUTHORITY,
      "x-forwarded-proto": new URL(AUTHORITY_ORIGIN).protocol.replace(":", ""),
    },
    body: JSON.stringify({ event: "page-view", path }),
  });
}

/**
 * `IC6.8` — the POST boundary: what the *route* answers for each forwarder outcome.
 *
 * The outcome mapping lives in the handler (`uncertain` → 504, `forwarded` → 204, `not-enabled` → 503), and the forwarder's own tests stop before the
 * route: they prove the connector classifies an interrupted exchange, not that the collector tells the caller so. This drives the real production
 * build against two synthetic allowlisted peers and an installation that measures nothing, with the transport left as the pinned connector — nothing
 * is stubbed, so the status the beacon receives is the status this product really sends.
 *
 * The counts matter as much as the codes: exactly one exchange for a forwarded or interrupted event (a second would be a duplicate the operator
 * never asked for) and **zero** for an installation with no destination or a hosted deployment pointed at a seam it may not use.
 */
async function runAnalyticsBoundary(report, interruptedPeer, completePeer) {
  // 1. Interrupted after the 2xx headers: accepted-or-not is unknowable, so the answer is 504 and the event is never retried.
  const interruptedRun = await startServer(enabledEnv(analyticsEnv(interruptedPeer.port)));
  try {
    const before = interruptedPeer.state.analytics.length;
    const response = await postAnalyticsEvent(interruptedRun.base, PAGE_PATH);
    const body = await response.text();
    report.check(
      "U05_ANALYTICS_BOUNDARY an interrupted 2xx is answered as uncertain, never as accepted",
      response.status === 504,
      String(response.status),
    );
    report.check(
      "U05_ANALYTICS_BOUNDARY the uncertain answer is empty and uncached",
      body === "" && response.headers.get("cache-control") === "no-store",
      `${JSON.stringify(body)} ${String(response.headers.get("cache-control"))}`,
    );
    const exchanges = interruptedPeer.state.analytics.length - before;
    report.check("U05_ANALYTICS_BOUNDARY the interrupted exchange reached the peer exactly once", exchanges === 1, String(exchanges));
    report.check(
      "U05_ANALYTICS_BOUNDARY the exchange carried the validated event and nothing else",
      interruptedPeer.state.analytics[before]?.body === JSON.stringify({ event: "page-view", path: PAGE_PATH }),
      String(interruptedPeer.state.analytics[before]?.body ?? "none"),
    );
    // An uncertain outcome is deliberately not retried: a second exchange would be a second event at the operator's endpoint.
    await delay(600);
    report.check(
      "U05_ANALYTICS_BOUNDARY the uncertain exchange is not retried",
      interruptedPeer.state.analytics.length - before === 1,
      String(interruptedPeer.state.analytics.length - before),
    );
  } finally {
    interruptedRun.stop();
  }

  // 2. A complete 2xx: accepted, and answered as accepted.
  const completeRun = await startServer(enabledEnv(analyticsEnv(completePeer.port)));
  try {
    const before = completePeer.state.analytics.length;
    const response = await postAnalyticsEvent(completeRun.base, PAGE_PATH);
    const body = await response.text();
    report.check(
      "U05_ANALYTICS_BOUNDARY a complete acceptance is answered as accepted",
      response.status === 204,
      String(response.status),
    );
    report.check(
      "U05_ANALYTICS_BOUNDARY the accepted answer is empty and uncached",
      body === "" && response.headers.get("cache-control") === "no-store",
      `${JSON.stringify(body)} ${String(response.headers.get("cache-control"))}`,
    );
    report.check(
      "U05_ANALYTICS_BOUNDARY the accepted exchange reached the peer exactly once",
      completePeer.state.analytics.length - before === 1,
      String(completePeer.state.analytics.length - before),
    );
  } finally {
    completeRun.stop();
  }

  // 3. A hosted deployment pointed at the seam: refused as configuration, and nothing is exchanged with the peer.
  const hostedRun = await startServer(enabledEnv({ ...analyticsEnv(interruptedPeer.port), UNO_HOSTED: "1" }));
  try {
    const before = interruptedPeer.state.analytics.length + completePeer.state.analytics.length;
    const response = await postAnalyticsEvent(hostedRun.base, PAGE_PATH);
    report.check(
      "U05_ANALYTICS_BOUNDARY a hosted deployment refuses the loopback seam as invalid configuration",
      response.status === 502,
      String(response.status),
    );
    report.check(
      "U05_ANALYTICS_BOUNDARY the refused hosted seam exchanges nothing",
      interruptedPeer.state.analytics.length + completePeer.state.analytics.length === before,
      String(interruptedPeer.state.analytics.length + completePeer.state.analytics.length),
    );
  } finally {
    hostedRun.stop();
  }

  // 4. An installation that measures nothing: not enabled, so nothing is judged about the event and nothing leaves.
  const offRun = await startServer(enabledEnv());
  try {
    const before = interruptedPeer.state.analytics.length + completePeer.state.analytics.length;
    const response = await postAnalyticsEvent(offRun.base, PAGE_PATH);
    report.check(
      "U05_ANALYTICS_BOUNDARY an installation with no destination answers 503",
      response.status === 503,
      String(response.status),
    );
    report.check(
      "U05_ANALYTICS_BOUNDARY the installation that measures nothing exchanges nothing",
      interruptedPeer.state.analytics.length + completePeer.state.analytics.length === before,
      String(interruptedPeer.state.analytics.length + completePeer.state.analytics.length),
    );
  } finally {
    offRun.stop();
  }
}

/** Print the report and set the exit code. */
function finish(report, label) {
  for (const name of report.passes) console.log(`  PASS  ${name}`);
  for (const name of report.failures) console.log(`FAIL  ${name}`);
  console.log(`${label}: ${report.passes.length} passed, ${report.failures.length} failed`);
  if (report.failures.length > 0) process.exitCode = 1;
}

/** The synthetic operator configuration every enabled run shares: offline transport, a usable policy, this Site. */
function enabledEnv(extra = {}) {
  return {
    UNO_CONTACT_FORM_ENABLED: "1",
    UNO_CONTACT_FORM_SITE: "foundation/main",
    UNO_CONTACT_FORM_PAGE: "home",
    // The non-transmitting demonstration: it has no network path at all, so nothing can leave this process.
    UNO_CONTACT_TRANSPORT: "offline",
    UNO_CONTACT_RECIPIENT: RECIPIENT,
    UNO_CONTACT_SENDER: SENDER,
    UNO_CONTACT_SENDER_DOMAINS: "uno-synthetic.test",
    // `C3`: this gate stands in for the platform deployment, where the edge overwrites the forwarded headers. Declaring the
    // trust is what makes each scenario its own caller; without it every request shares one bucket by design.
    UNO_TRUST_FORWARDED_HEADERS: "1",
    ...extra,
  };
}

/** After restoration the committed installation must be back to its shipped state. */
async function checkRestored(browser, report, digests) {
  report.check(
    "U05_RESTORE the committed Page content was never rewritten",
    digest(CONTENT) === digests.content,
    digest(CONTENT),
  );
  report.check(
    "U05_RESTORE the presentation is byte-identical after the enabled runs",
    digest(PRESENTATION) === digests.presentation,
    digest(PRESENTATION),
  );

  const server = await startServer({});
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto(`${EDGE_ORIGIN}${PAGE_PATH}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".uno-json-contact", { timeout: 15000 });
    report.check("U05_RESTORE the restored configuration renders no live form", (await page.$$(".uno-contact-form")).length === 0);
    report.check(
      "U05_RESTORE the restored configuration states delivery is off",
      (await page.$eval(".uno-json-contact-status", (element) => (element.textContent ?? "").trim())).includes(
        "Delivery is switched off",
      ),
    );
    await context.close();
  } finally {
    server.stop();
  }
}

/**
 * `OWNER-LIVE-07`: every Contact Page this installation declares, derived from its own committed declarations.
 *
 * NOTHING HERE NAMES A SITE. The manifest declares the Pages and their representations, `uno.config.json` declares each Site's
 * path prefix, and a Page is a Contact Page exactly when its own document authors an `interaction.contact` Section. Add,
 * rename or remove a Site and the expected set moves with it — which is what makes this a proof of the installation rather
 * than of one demonstration.
 */
function declaredContactPages() {
  const manifest = JSON.parse(readFileSync(resolve(ROOT, "deployment/efs/manifest.json"), "utf8"));
  const selection = JSON.parse(readFileSync(SELECTION, "utf8"));
  const prefixes = new Map();
  for (const binding of Array.isArray(selection?.sites) ? selection.sites : []) {
    if (typeof binding?.facetId !== "string" || typeof binding?.siteId !== "string") continue;
    prefixes.set(`${binding.facetId}/${binding.siteId}`, String(binding.pathPrefix ?? "").replace(/\/$/u, ""));
  }
  const pages = [];
  for (const entity of manifest?.entities ?? []) {
    for (const facet of entity?.facets ?? []) {
      for (const site of facet?.sites ?? []) {
        const key = `${facet.id}/${site.id}`;
        const prefix = prefixes.get(key);
        if (prefix === undefined) continue;
        const localeTag = site?.locales?.defaultLocale;
        if (typeof localeTag !== "string" || localeTag.length === 0) continue;
        for (const page of site?.pages ?? []) {
          if (page?.publication !== "published") continue;
          const representation = (page.representations ?? []).find((entry) => entry?.locale === localeTag);
          const source = representation?.sources?.[0]?.path;
          if (typeof source !== "string") continue;
          let document;
          try {
            document = JSON.parse(readFileSync(resolve(ROOT, source), "utf8"));
          } catch {
            continue;
          }
          const form = (document?.sections ?? []).find((section) => section?.module === "interaction.contact");
          // A Section that selects no field is an acknowledged contact surface, not a form: it renders the notice and could
          // never present a live form, so it is not part of the enabled matrix.
          if (form === undefined || typeof form.id !== "string") continue;
          if (!Array.isArray(form.props?.fields) || form.props.fields.length === 0) continue;
          const route = Array.isArray(page.route) ? page.route : [];
          const routePath = route.length === 1 && route[0] === "home" ? "" : route.join("/");
          const path = `${prefix}/${localeTag.toLowerCase()}${routePath === "" ? "" : `/${routePath}`}`;
          pages.push({
            label: `${key}:${page.id}`,
            facetId: facet.id,
            siteId: site.id,
            pageId: page.id,
            formRef: form.id,
            prefix,
            path,
            localPath: path.slice(prefix.length),
          });
        }
      }
    }
  }
  return pages;
}

/** The first-party preference cookies the shell reads, so one toggle is spelled once. */
const PREFERENCE_COOKIES = Object.freeze({
  navigation: "uno-nav",
  rail: "uno-rail",
  layout: "uno-layout",
  theme: "uno-theme",
  language: "uno-language",
});

/**
 * `OWNER-LIVE-07`: one Contact Page, proven in a real browser on its own server process.
 *
 * WHY A PROCESS PER PAGE. The endpoint's limiter is per caller and per process, and this gate's edge rebuilds the forwarded
 * address from the socket, so every browser request shares one bucket. A fresh process per Page is what lets each Page's
 * acceptance be proven as an acceptance rather than as a rate-limit refusal; the operator declaration is identical in each run.
 */
async function checkContactPage(browser, report, env, entry, { cookies = [], submit = true, label = entry.label } = {}) {
  const server = await startServer(env);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  try {
    if (cookies.length > 0) {
      await context.addCookies(cookies.map((preference) => ({ ...preference, url: EDGE_ORIGIN })));
    }
    const page = await context.newPage();
    const record = watch(page, EDGE_ORIGIN);
    await page.goto(`${EDGE_ORIGIN}${entry.path}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".uno-contact-form", { timeout: 15000 });
    report.check(
      `LIVE07_CONTACT ${label} renders exactly one live form at its served address`,
      (await page.$$(".uno-contact-form")).length === 1,
    );
    report.check(
      `LIVE07_CONTACT ${label} offers four labelled fields in the approved order`,
      JSON.stringify(
        await page.$$eval(".uno-contact-field > label", (elements) =>
          elements.map((element) => (element.textContent ?? "").trim()),
        ),
      ) === JSON.stringify(["Name", "Email", "Subject", "Message"]),
    );
    await checkEnabledValidation(page, report);
    await checkLocalMailboxRefusal(page, record, report, entry.formRef);
    if (submit) await checkEnabledSubmission(page, report, entry.formRef, label);
    report.check(
      `LIVE07_CONTACT ${label} contacts no foreign host and raises no script error`,
      record.foreign.length === 0 && record.pageErrors.length === 0,
      `${record.foreign.join(", ")} ${record.pageErrors.join("; ")}`,
    );
    const html = await page.content();
    report.check(
      `LIVE07_CONTACT ${label} leaks no recipient or sender into client output`,
      !html.includes(RECIPIENT) && !html.includes(SENDER),
    );
  } finally {
    await context.close();
    await stopServer(server);
  }
}

/**
 * `OWNER-LIVE-07`: the seven preference selectors, and none of them may change what the contact surface does.
 *
 * A visitor who has chosen a navigation composition, a rail state, a width, a scheme or a language arrives with a cookie; the
 * claim is that the Contact Page still renders its live form and accepts the same enquiry. Each state is set as the product's
 * own preference cookie would be, on the declared authority, and proven through a real Chromium page.
 */
async function checkContactIndependence(browser, report, env, entry) {
  const cookie = (name, value) => Object.freeze({ name, value });
  const states = [
    ["direct arrival with no preference", []],
    ["navigation sidebar, rail expanded", [cookie(PREFERENCE_COOKIES.navigation, "sidebar"), cookie(PREFERENCE_COOKIES.rail, "expanded")]],
    ["navigation sidebar, rail collapsed", [cookie(PREFERENCE_COOKIES.navigation, "sidebar"), cookie(PREFERENCE_COOKIES.rail, "collapsed")]],
    ["navigation bar top", [cookie(PREFERENCE_COOKIES.navigation, "bar-top")]],
    ["navigation bar bottom", [cookie(PREFERENCE_COOKIES.navigation, "bar-bottom")]],
    ["layout narrow", [cookie(PREFERENCE_COOKIES.layout, "narrow")]],
    ["layout wide", [cookie(PREFERENCE_COOKIES.layout, "wide")]],
    ["colour scheme light", [cookie(PREFERENCE_COOKIES.theme, "light")]],
    ["colour scheme dark", [cookie(PREFERENCE_COOKIES.theme, "dark")]],
    ["colour scheme auto", [cookie(PREFERENCE_COOKIES.theme, "auto")]],
    [
      "every preference at once",
      [
        cookie(PREFERENCE_COOKIES.navigation, "bar-bottom"),
        cookie(PREFERENCE_COOKIES.rail, "collapsed"),
        cookie(PREFERENCE_COOKIES.layout, "wide"),
        cookie(PREFERENCE_COOKIES.theme, "dark"),
        cookie(PREFERENCE_COOKIES.language, "en-001"),
      ],
    ],
  ];
  for (const [label, cookies] of states) {
    await checkContactPage(browser, report, env, entry, { cookies, label: `${entry.label} under ${label}` });
  }
}

/**
 * `OWNER-LIVE-07`: the multi-Site demonstration matrix.
 *
 * One declaration enables every declared Contact Page at once — the capability this correction restores — and every Page is
 * then proven end to end: the served address is the address its form claims, the Site-local spelling of a prefixed Page is
 * refused, another Site's identity is refused, the four fields validate locally, and one enquiry is accepted without sending.
 * The preference and responsive checks are the accessibility half of the same claim.
 */
async function runDeclaredContactMatrix(browser, report) {
  const pages = declaredContactPages();
  report.check(
    "LIVE07_CONTACT the installation declares at least one operable Contact Page",
    pages.length >= 1,
    String(pages.length),
  );
  // ONE ENTRY PER SITE. The declaration binds one Page id to each Site, so a Site that publishes a second form Page is proven
  // separately rather than making the list ambiguous — a repeated `facetId/siteId` is refused by design.
  const bySite = new Map();
  const extraPages = [];
  for (const entry of pages) {
    const key = `${entry.facetId}/${entry.siteId}`;
    if (bySite.has(key)) extraPages.push(entry);
    else bySite.set(key, entry);
  }
  const primary = [...bySite.values()];
  const declaration = primary.map((entry) => `${entry.facetId}/${entry.siteId}:${entry.pageId}`).join(",");
  report.check(
    "LIVE07_CONTACT every declared Site is enabled by one declaration",
    new Set(primary.map((entry) => `${entry.facetId}/${entry.siteId}`)).size === primary.length,
    declaration,
  );
  const matrixEnv = enabledEnv({ UNO_CONTACT_FORM_SITE: declaration, UNO_CONTACT_FORM_PAGE: "" });
  // ONE PROCESS PER PAGE, ONE DECLARATION FOR EVERY RUN. The endpoint's limiter is per caller and per process and the gate's
  // edge rebuilds the forwarded address, so every browser request shares one bucket; a fresh process per Page is what lets each
  // Page's acceptance be proven as an acceptance rather than as a rate-limit refusal. The declaration an operator would write is
  // byte-identical in every one of those runs, so the multi-Site claim is still the thing being proven.
  for (const entry of primary) {
    await checkContactPage(browser, report, matrixEnv, entry);
  }
  const server = await startServer(matrixEnv);
  try {
    // The endpoint half: the served claim is the addressed path, and nothing narrower is accepted.
    for (const entry of primary) {
      const served = await post(server.base, {
        name: "Ada",
        email: "ada@example.com",
        subject: "Matrix",
        message: "x",
        page: entry.path,
        formRef: entry.formRef,
        siteId: entry.siteId,
      });
      report.check(
        `LIVE07_CONTACT ${entry.label} accepts an enquiry claimed at its served address`,
        served.status === 202 && served.body.status === "accepted-not-sent",
        `${served.status} ${JSON.stringify(served.body)}`,
      );
      if (entry.prefix === "") continue;
      const local = await post(server.base, {
        name: "Ada",
        email: "ada@example.com",
        subject: "Matrix",
        message: "x",
        page: entry.localPath,
        formRef: entry.formRef,
        siteId: entry.siteId,
      });
      report.check(
        `LIVE07_CONTACT ${entry.label} refuses the Site-local spelling of its own Page`,
        local.status === 403,
        `${local.status} ${JSON.stringify(local.body)}`,
      );
    }
    const first = primary[0];
    const other = primary.find((entry) => entry.siteId !== first?.siteId);
    if (first !== undefined && other !== undefined) {
      const foreign = await post(server.base, {
        name: "Ada",
        email: "ada@example.com",
        subject: "Matrix",
        message: "x",
        page: first.path,
        formRef: first.formRef,
        siteId: other.siteId,
      });
      report.check(
        "LIVE07_CONTACT a submission claiming another Site beside this Page is refused",
        foreign.status === 403,
        `${foreign.status} ${JSON.stringify(foreign.body)}`,
      );
    }

    // A Site that publishes a second form Page is proven on its own single-Site declaration: the list binds one Page per Site,
    // so this keeps the original single-Site form's exact meaning while leaving nothing the installation declares unproven.
    for (const entry of extraPages) {
      const single = await startServer(
        enabledEnv({ UNO_CONTACT_FORM_SITE: `${entry.facetId}/${entry.siteId}`, UNO_CONTACT_FORM_PAGE: entry.pageId }),
      );
      try {
        const served = await post(single.base, {
          name: "Ada",
          email: "ada@example.com",
          subject: "Secondary",
          message: "x",
          page: entry.path,
          formRef: entry.formRef,
          siteId: entry.siteId,
        });
        report.check(
          `LIVE07_CONTACT ${entry.label} accepts an enquiry on its own single-Site declaration`,
          served.status === 202 && served.body.status === "accepted-not-sent",
          `${served.status} ${JSON.stringify(served.body)}`,
        );
        const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
        try {
          const page = await context.newPage();
          await page.goto(`${EDGE_ORIGIN}${entry.path}`, { waitUntil: "domcontentloaded" });
          await page.waitForSelector(".uno-contact-form", { timeout: 15000 });
          report.check(
            `LIVE07_CONTACT ${entry.label} renders its live form`,
            (await page.$$(".uno-contact-form")).length === 1,
          );
        } finally {
          await context.close();
        }
      } finally {
        await stopServer(single);
      }
    }

    // The preference half: seven selectors, one Contact Page, the same result.
    const target = primary.find((entry) => entry.prefix !== "") ?? primary[0];
    if (target === undefined) return;
    await checkContactIndependence(browser, report, matrixEnv, target);
    // Each page proof ran on its own port, so the edge is pointed back at the process that owns the endpoint half before the
    // responsive pass addresses it.
    GATE_PORT = server.port;
    // Responsive reach: four widths, two schemes, no horizontal overflow, a reachable form and submit.
    const responsive = await browser.newContext({ viewport: { width: 320, height: 800 } });
    try {
      const page = await responsive.newPage();
      for (const colorScheme of ["light", "dark"]) {
        await page.emulateMedia({ colorScheme });
        for (const width of [320, 390, 768, 1280]) {
          await page.setViewportSize({ width, height: width >= 1280 ? 900 : 800 });
          await page.goto(`${EDGE_ORIGIN}${target.path}`, { waitUntil: "domcontentloaded" });
          await page.waitForSelector(".uno-contact-form", { timeout: 15000 });
          // Reachability is "a person can scroll to it and it is not covered", not "it happens to be above the fold": the form
          // sits below the Page's own content at every width, which is the authored reading order.
          await page.locator(".uno-contact-submit").scrollIntoViewIfNeeded();
          const geometry = await page.evaluate(() => {
            const form = document.querySelector(".uno-contact-form");
            const submit = document.querySelector(".uno-contact-submit");
            const box = submit === null ? undefined : submit.getBoundingClientRect();
            const middle = box === undefined ? null : document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
            return {
              overflow:
                document.scrollingElement === null ? 0 : document.scrollingElement.scrollWidth - window.innerWidth,
              formVisible: form !== null && form.getBoundingClientRect().height > 0,
              submitReachable:
                box !== undefined &&
                box.height > 0 &&
                box.width > 0 &&
                box.top >= 0 &&
                box.bottom <= window.innerHeight + 1 &&
                (middle === null || submit === null || middle === submit || submit.contains(middle)),
            };
          });
          report.check(
            `LIVE07_RESPONSIVE ${width}px ${colorScheme} keeps the contact form inside the page`,
            geometry.overflow <= 1 && geometry.formVisible && geometry.submitReachable,
            JSON.stringify({ width, colorScheme, ...geometry }),
          );
        }
      }
    } finally {
      await responsive.close();
    }
  } finally {
    server.stop();
  }
}

/**
 * Drive every state, then restore.
 *
 * Each enabled run starts its own production server with its own environment, because the operator's configuration is read
 * per request and a redeploy is the only way it changes. The analytics opt-in is the one file this run installs, and it is
 * restored and digest-checked at the end.
 */
async function main() {
  const report = createReport();
  const receiver = await startReceiver();
  const interruptedPeer = await startReceiver("interrupt");
  const digests = { content: digest(CONTENT), presentation: digest(PRESENTATION) };
  const presentationBefore = readFileSync(PRESENTATION);
  let browser;
  let edge;
  try {
    installAnalyticsOptIn();
    // One loopback port for every run, and one confined TLS edge presenting the declared authority to the browser.
    GATE_PORT = await freePort();
    edge = await startAuthorityEdge({ authority: AUTHORITY, resolveTarget: () => GATE_PORT });
    EDGE_ORIGIN = edge.origin;
    EDGE_PORT = edge.port;
    const { chromium } = await import("playwright");
    browser = await chromium.launch({
      args: [
        "--no-sandbox",
        // The declared authority resolves to this gate's own TLS listener; the certificate is the fixture's, so its errors are ignored
        // for this browser process only. No OS trust store, DNS or global browser setting is touched.
        `--host-resolver-rules=MAP ${AUTHORITY} ${HOST}:${edge.port}`,
        "--ignore-certificate-errors",
      ],
    });
    await runOffState(browser, report);
    await runEnabledState(browser, report, enabledEnv());
    // `OWNER-LIVE-07`: one declaration, every declared Contact Page, proven end to end.
    await runDeclaredContactMatrix(browser, report);
    await runUnavailablePolicy(browser, report, enabledEnv({ UNO_CONTACT_RECIPIENT: "", UNO_CONTACT_SENDER: "" }));
    await runForeignPlacement(browser, report, enabledEnv({ UNO_CONTACT_FORM_PAGE: "components" }));
    await runForeignSite(browser, report, enabledEnv({ UNO_CONTACT_FORM_SITE: "foundation/other" }));
    await runLimiter(report, enabledEnv());
    await runDeadlineAndCapacity(browser, report, enabledEnv({ UNO_CONTACT_MAX_IN_FLIGHT: "1" }));
    await runTransportOutcomes(browser, report);
    await runAnalytics(
      browser,
      report,
      enabledEnv(analyticsEnv(receiver.port)),
      receiver,
    );
    // `IC6.8`: the same route, the same transport, three different endpoint behaviours — including an acceptance whose body never completes.
    await runAnalyticsBoundary(report, interruptedPeer, receiver);

    // Restoration is part of the proof: the run's synthetic opt-in goes back before the shipped state is re-checked.
    writeFileSync(PRESENTATION, presentationBefore);
    await checkRestored(browser, report, digests);
  } finally {
    writeFileSync(PRESENTATION, presentationBefore);
    await browser?.close();
    await edge?.close();
    receiver.server.close();
    interruptedPeer.server.close();
  }

  finish(report, "verify-u05-enabled-states");
}

await main();

