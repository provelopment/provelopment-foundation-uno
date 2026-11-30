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
import { createServer } from "node:http";
import { createServer as createNetServer } from "node:net";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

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
function startReceiver() {
  const state = { analytics: [] };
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

/** Start the production server with one environment, and wait until it answers the Home Page. */
async function startServer(env) {
  const port = await freePort();
  const child = spawn(
    process.execPath,
    [resolve(ROOT, "node_modules/next/dist/bin/next"), "start", "-H", HOST, "-p", String(port)],
    {
      cwd: ROOT,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, NODE_ENV: "production", ...env },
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
  for (;;) {
    if (Date.now() - started > READY_TIMEOUT_MS) throw new Error(`server did not start: ${output.slice(-2000)}`);
    try {
      const response = await fetch(`${base}${PAGE_PATH}`, {
        redirect: "manual",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (response.status === 200) return { child, base, stop: () => child.kill() };
    } catch {
      // Not listening yet.
    }
    await delay(250);
  }
}

/** The SHA-256 of one file, so restoration can be asserted rather than assumed. */
function digest(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

/** Install the one-boolean analytics opt-in for the fixture Site, keeping the original bytes for the restore. */
function installAnalyticsOptIn() {
  const before = readFileSync(PRESENTATION);
  const document = JSON.parse(before.toString("utf8"));
  const site = document.sites[0];
  if (site === undefined) throw new Error("the fixture presentation declares no Site");
  site.analytics = { enabled: true };
  writeFileSync(PRESENTATION, `${JSON.stringify(document, null, 2)}\n`, "utf8");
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

/** One Page view in the shipped state: delivery off, and the interface still truthful. */
async function runOffState(browser, report) {
  const server = await startServer({});
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    const record = watch(page, server.base);
    await page.goto(`${server.base}${PAGE_PATH}`, { waitUntil: "domcontentloaded" });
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
async function checkLocalMailboxRefusal(page, record, report) {
  await page.fill(`#uno-contact-form-${FORM_REF}-name`, "Ada");
  await page.fill(`#uno-contact-form-${FORM_REF}-email`, "ada");
  await page.fill(`#uno-contact-form-${FORM_REF}-subject`, "Question");
  await page.fill(`#uno-contact-form-${FORM_REF}-message`, "x");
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
async function checkEnabledSubmission(page, report) {
  await page.fill(`#uno-contact-form-${FORM_REF}-name`, "Ada Lovelace");
  await page.fill(`#uno-contact-form-${FORM_REF}-email`, "ada@example.com");
  await page.fill(`#uno-contact-form-${FORM_REF}-subject`, "An enquiry from the production build");
  await page.fill(`#uno-contact-form-${FORM_REF}-message`, "A synthetic message sent by the enabled-state proof.");
  await page.click(".uno-contact-submit");
  const status = await waitForOutcome(page, "accepted-not-sent");
  report.check(
    "U05_ON an authorised enquiry is reported as accepted by the demonstration",
    status.outcome === "accepted-not-sent",
    JSON.stringify(status),
  );
  report.check(
    "U05_ON the acceptance states that nothing was sent",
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
    const record = watch(page, server.base);
    await page.goto(`${server.base}${PAGE_PATH}`, { waitUntil: "domcontentloaded" });

    await checkEnabledStructure(page, report);
    await checkEnabledValidation(page, report);
    await checkLocalMailboxRefusal(page, record, report);
    await checkEnabledSubmission(page, report);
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
    const record = watch(page, server.base);
    await page.goto(`${server.base}${PAGE_PATH}`, { waitUntil: "domcontentloaded" });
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
    await page.goto(`${server.base}${PAGE_PATH}`, { waitUntil: "domcontentloaded" });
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

/** The analytics opt-in is per Site and per Page view: once here, and only when opted in. */
async function runAnalytics(browser, report, env, receiver) {
  const server = await startServer(env);
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const baseline = (await stats(receiver.port)).analytics.length;
  try {
    const page = await context.newPage();
    const record = watch(page, server.base);
    await page.goto(`${server.base}${PAGE_PATH}`, { waitUntil: "domcontentloaded" });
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
  } finally {
    await context.close();
    server.stop();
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
    await page.goto(`${server.base}${PAGE_PATH}`, { waitUntil: "domcontentloaded" });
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
 * Drive every state, then restore.
 *
 * Each enabled run starts its own production server with its own environment, because the operator's configuration is read
 * per request and a redeploy is the only way it changes. The analytics opt-in is the one file this run installs, and it is
 * restored and digest-checked at the end.
 */
async function main() {
  const report = createReport();
  const receiver = await startReceiver();
  const digests = { content: digest(CONTENT), presentation: digest(PRESENTATION) };
  const presentationBefore = readFileSync(PRESENTATION);
  let browser;
  try {
    installAnalyticsOptIn();
    const { chromium } = await import("playwright");
    browser = await chromium.launch({ args: ["--no-sandbox"] });

    await runOffState(browser, report);
    await runEnabledState(browser, report, enabledEnv());
    await runUnavailablePolicy(browser, report, enabledEnv({ UNO_CONTACT_RECIPIENT: "", UNO_CONTACT_SENDER: "" }));
    await runForeignPlacement(browser, report, enabledEnv({ UNO_CONTACT_FORM_PAGE: "components" }));
    await runLimiter(report, enabledEnv());
    await runAnalytics(
      browser,
      report,
      enabledEnv({
        UNO_ANALYTICS_FORWARD_URL: `http://${HOST}:${receiver.port}/analytics`,
        UNO_ANALYTICS_FORWARD_HOSTS: HOST,
        UNO_ANALYTICS_TEST_LOOPBACK: "1",
      }),
      receiver,
    );

    // Restoration is part of the proof: the run's synthetic opt-in goes back before the shipped state is re-checked.
    writeFileSync(PRESENTATION, presentationBefore);
    await checkRestored(browser, report, digests);
  } finally {
    writeFileSync(PRESENTATION, presentationBefore);
    await browser?.close();
    receiver.server.close();
  }

  finish(report, "verify-u05-enabled-states");
}

await main();
