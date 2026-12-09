/**
 * Foundation Uno — the real-Page proof of maps, directions and external booking (`F1`).
 *
 * WHAT THIS IS. One gate that drives the *served* Page through a real production build and a real browser, and proves the four states an
 * operator can be in: a coordinate destination, an encoded address destination, an operator's external booking destination, and the
 * inert presentation that every disabled, invalid, unauthorised or absent capability produces.
 *
 * HOW IT IS DRIVEN. The Page is rendered by the Next server this repository builds; its action configuration
 * (`deployment/actions.config.json`) is read per request, so one build serves every variant. Each variant is installed, requested and
 * restored inside an unconditional `finally`, and the restoration is proved by digest.
 *
 * WHAT IT NEVER DOES. It opens no socket to any provider, loads no provider script, requests no geolocation, follows no destination and
 * sends no message. It reads the rendered HTML and drives the keyboard; that is all.
 */
import { registerHooks } from "node:module";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { createServer } from "node:net";
import { join, resolve } from "node:path";

import { startAuthorityEdge } from "./support/authority-edge.mjs";
import { resolve as resolveTypeScript } from "./uno-typescript-resolve.mjs";

registerHooks({ resolve: resolveTypeScript });

const ROOT = resolve(import.meta.dirname, "..");
const HOST = "127.0.0.1";
const PAGE_PATH = "/en-001";
const ACTIONS = join(ROOT, "deployment", "actions.config.json");
const READY_TIMEOUT_MS = 90_000;
const REQUEST_TIMEOUT_MS = 30_000;

/**
 * The authority the committed declaration binds, and the origin it names.
 *
 * The gate must arrive the way a visitor does. Under the approved version-2 topology the serving boundary resolves a Site from the
 * authority a request arrived on, so a request addressed to the loopback socket is not this product's traffic and is refused before it
 * renders anything — which is why this gate used to report "server did not start" for a server that had started perfectly well.
 */
const AUTHORITY = new URL(
  JSON.parse(readFileSync(join(ROOT, "deployment", "uno.config.json"), "utf8")).sites[0].origin,
).host;

/**
 * The same authority-aware request in the shape the call sites already use: a `Response`-like object, so a gate written against `fetch`
 * keeps reading `.status` and `.text()` instead of being rewritten around a different contract.
 */
async function asFetch(url) {
  const response = await asAuthority(url);
  return { status: response.status, text: async () => response.text };
}

/** One loopback request that arrives as the declared authority. */
function asAuthority(url) {
  const target = new URL(url);
  return new Promise((done, fail) => {
    const call = httpRequest(
      {
        host: HOST,
        port: target.port,
        path: `${target.pathname}${target.search}`,
        method: "GET",
        headers: { host: AUTHORITY, "x-forwarded-host": AUTHORITY, "x-forwarded-proto": "https" },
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
    call.end();
  });
}

const report = { passed: 0, failed: 0, lines: [] };
function check(label, condition, detail = "") {
  if (condition) {
    report.passed += 1;
    report.lines.push(`  ok   ${label}`);
    return;
  }
  report.failed += 1;
  report.lines.push(`  FAIL ${label}${detail === "" ? "" : ` — ${detail}`}`);
}

const digest = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

/** A loopback port the OS grants us, so two runs never collide. */
function freePort() {
  return new Promise((done, fail) => {
    const probe = createServer();
    probe.once("error", fail);
    probe.listen(0, HOST, () => {
      const address = probe.address();
      const port = typeof address === "object" && address !== null ? address.port : 0;
      probe.close(() => done(port));
    });
  });
}

/** Start the production server and wait until the Home Page answers. */
async function startServer(port) {
  const child = spawn(process.execPath, [join(ROOT, "node_modules/next/dist/bin/next"), "start", "-H", HOST, "-p", String(port)], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NODE_ENV: "production", UNO_TRUST_FORWARDED_HEADERS: "1" },
    windowsHide: true,
  });
  let output = "";
  child.stdout.on("data", (chunk) => (output += String(chunk)));
  child.stderr.on("data", (chunk) => (output += String(chunk)));
  const started = Date.now();
  for (;;) {
    if (Date.now() - started > READY_TIMEOUT_MS) throw new Error(`server did not start: ${output.slice(-2000)}`);
    try {
      const response = await asFetch(`http://${HOST}:${port}${PAGE_PATH}`, {
        redirect: "manual",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (response.status >= 200 && response.status < 500) {
        await response.text();
        return { base: `http://${HOST}:${port}`, stop: () => child.kill() };
      }
    } catch {
      // Not listening yet.
    }
    await new Promise((done) => setTimeout(done, 250));
  }
}

/** The two action anchors of one rendered Page, matched by their authored labels. */
function actionAnchors(html) {
  const anchors = [];
  for (const [, href, label] of html.matchAll(/<a[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/gu)) {
    // The attribute is HTML-escaped in the response; a destination comparison has to see the URL the browser will follow.
    anchors.push({ href: href.replaceAll("&amp;", "&"), label: label.trim() });
  }
  return anchors;
}

/** Install one action configuration, run the assertions, and always restore the committed file. */
async function withActionsConfig(variant, run) {
  const before = digest(ACTIONS);
  const committed = readFileSync(ACTIONS);
  try {
    writeFileSync(ACTIONS, `${JSON.stringify(variant, null, 2)}\n`, "utf8");
    return await run();
  } finally {
    writeFileSync(ACTIONS, committed);
    check("F1_RESTORE the committed action configuration is byte-identical afterwards", digest(ACTIONS) === before, digest(ACTIONS));
  }
}

const committed = JSON.parse(readFileSync(ACTIONS, "utf8"));
const site0 = committed.sites[0];
const studio = site0.places[0];

/** The committed shape with one Site block replaced. */
const variantWith = (block) => ({ ...committed, sites: [{ ...site0, ...block }] });


/**
 * Drive the browser: every action the Page offers must be a plain, keyboard-reachable anchor that opens the destination elsewhere without
 * leaking the referring Page to it, and walking the tab order must reach it.
 */
async function checkKeyboard(page, expectLinks) {
  const anchors = await page.$$eval("a", (nodes) =>
    nodes.map((node) => ({
      href: node.getAttribute("href") ?? "",
      label: (node.textContent ?? "").trim(),
      target: node.getAttribute("target") ?? "",
      rel: node.getAttribute("rel") ?? "",
      tabIndex: node.tabIndex,
    })),
  );
  const actions = anchors.filter((anchor) => anchor.label === "Get directions" || anchor.label === "Book a time");
  check("F1_BROWSER the Page offers exactly the expected number of action links", actions.length === expectLinks, `${actions.length}`);

  for (const action of actions) {
    check(`F1_BROWSER "${action.label}" is a real anchor with an https destination`, action.href.startsWith("https://"), action.href);
    check(`F1_BROWSER "${action.label}" is reachable by keyboard`, action.tabIndex >= 0, String(action.tabIndex));
    check(
      `F1_BROWSER "${action.label}" opens away from this Page without a referrer`,
      action.target === "_blank" && action.rel.includes("noreferrer") && action.rel.includes("noopener"),
      `${action.target} ${action.rel}`,
    );
  }

  if (actions.length > 0) {
    // Keyboard operation, driven for real: focus the document, then walk the tab order until an action is focused.
    await page.evaluate(() => {
      document.body.setAttribute("tabindex", "-1");
      document.body.focus();
    });
    let focused = "";
    for (let step = 0; step < 40 && focused === ""; step += 1) {
      await page.keyboard.press("Tab");
      focused = await page.evaluate(() => {
        const label = (document.activeElement?.textContent ?? "").trim();
        return label === "Get directions" || label === "Book a time" ? label : "";
      });
    }
    check("F1_BROWSER an action is reachable with the Tab key alone", focused !== "", focused);
    check(
      "F1_BROWSER the focused action is visibly distinguished by the stylesheet",
      await page.evaluate(() => {
        const active = document.activeElement;
        if (active === null) return false;
        const style = getComputedStyle(active);
        return style.outlineStyle !== "none" || style.boxShadow !== "none" || style.textDecorationLine !== "none";
      }),
    );
  }
}

/**
 * Assert one variant's rendering: exactly the actions it still authorises are links, the others are inert text, and no destination the
 * Page did not authorise appears anywhere in the document.
 */
async function checkActions(base, label, expected) {
  const response = await asFetch(`${base}${PAGE_PATH}`, { redirect: "manual", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  const html = await response.text();
  const anchors = actionAnchors(html);
  const has = (name) => anchors.some((anchor) => anchor.label === name);
  check(`F1_STATE ${label}: the Page still serves`, response.status === 200, String(response.status));
  check(
    `F1_STATE ${label}: the directions action is ${expected.directions ? "a link" : "inert text"}`,
    has("Get directions") === expected.directions,
    JSON.stringify(anchors.map((anchor) => anchor.label)),
  );
  check(
    `F1_STATE ${label}: the booking action is ${expected.booking ? "a link" : "inert text"}`,
    has("Book a time") === expected.booking,
    JSON.stringify(anchors.map((anchor) => anchor.label)),
  );
  // The authored label survives even when the capability cannot answer: the Page never silently deletes what its author wrote.
  check(`F1_STATE ${label}: the authored labels remain as text`, html.includes("Get directions") && html.includes("Book a time"));
  check(
    `F1_STATE ${label}: the document contains a maps destination only when directions are offered`,
    html.includes("google.com/maps") === expected.directions,
  );
  check(
    `F1_STATE ${label}: the document contains the booking destination only when booking is offered`,
    html.includes("booking.example.com") === expected.booking,
  );
}


async function main() {
  if (!existsSync(join(ROOT, ".next"))) {
    process.stderr.write("verify-f1-action-links: FAILED - .next is missing; run `pnpm build` first.\n");
    return 1;
  }
  const port = await freePort();
  const server = await startServer(port);
  // The browser reaches the product the way a visitor does: the declared authority, over TLS, at this fixture edge.
  const edge = await startAuthorityEdge({ authority: AUTHORITY, resolveTarget: () => port });
  let browser = null;
  try {
    // 1. The committed configuration: a coordinate destination and an operator's booking destination, on the real Page.
    const response = await asFetch(`${server.base}${PAGE_PATH}`, {
      redirect: "manual",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const html = await response.text();
    const anchors = actionAnchors(html);
    const directions = anchors.find((anchor) => anchor.label === "Get directions");
    const booking = anchors.find((anchor) => anchor.label === "Book a time");
    check("F1_PAGE the committed Page serves", response.status === 200, String(response.status));
    check(
      "F1_PAGE a coordinate destination is rendered from the authorised place",
      directions?.href === "https://www.google.com/maps?q=47.3742,8.5387",
      directions?.href,
    );
    check(
      "F1_PAGE the operator's booking destination is rendered unchanged",
      booking?.href === "https://booking.example.com/foundation-uno",
      booking?.href,
    );
    check(
      "F1_PAGE no provider script, iframe or map embed is loaded",
      !/<script[^>]+(google|maps)/iu.test(html) && !/<iframe/iu.test(html) && !/maps\.googleapis/iu.test(html),
    );
    check(
      "F1_PAGE the Page requests no geolocation and stores no coordinate in the document",
      !/geolocation/iu.test(html) && !/data-lat/iu.test(html),
    );

    // 2. The address destination, in its international representation, through the same real Page.
    await withActionsConfig(variantWith({ places: [{ ...studio, geo: undefined }] }), async () => {
      const addressHtml = await (await asFetch(`${server.base}${PAGE_PATH}`)).text();
      const addressAction = actionAnchors(addressHtml).find((anchor) => anchor.label === "Get directions");
      check(
        "F1_ADDRESS a place without a coordinate renders an encoded address search",
        addressAction?.href.startsWith("https://www.google.com/maps/search/?api=1&query=") === true,
        addressAction?.href,
      );
      const query = addressAction === undefined ? null : new URL(addressAction.href).searchParams.get("query");
      check(
        "F1_ADDRESS the search prefers the international representation when the mode asks for it",
        query === "Sample Street 1, Example City, Example Region, 0000, Switzerland",
        query,
      );
    });

    // 3. Deliberate disablement and invalid configuration are two different states, and both are inert.
    await withActionsConfig(variantWith({ maps: { provider: "none" }, booking: { provider: "none" } }), async () => {
      await checkActions(server.base, "provider disabled", { directions: false, booking: false });
    });
    await withActionsConfig(variantWith({ booking: { provider: "external-url", url: "javascript:alert(1)" } }), async () => {
      await checkActions(server.base, "booking destination refused", { directions: true, booking: false });
    });
    await withActionsConfig(variantWith({ places: [{ ...studio, exposure: "internal", expose: [] }] }), async () => {
      await checkActions(server.base, "place withdrawn from publication", { directions: false, booking: true });
    });
    await withActionsConfig(variantWith({ places: [{ ...studio, expose: ["publicLocation"] }] }), async () => {
      await checkActions(server.base, "directions surface withheld", { directions: false, booking: true });
    });
    await withActionsConfig({ ...committed, sites: [] }, async () => {
      await checkActions(server.base, "no declaration for this Site", { directions: false, booking: false });
    });

    // 4. Keyboard operation, on the committed configuration, through a real browser.
    const { chromium } = await import("playwright");
    browser = await chromium.launch({ headless: true, args: [`--host-resolver-rules=MAP ${AUTHORITY} ${HOST}:${edge.port}`, "--ignore-certificate-errors"] });
    const page = await browser.newPage();
    await page.goto(`https://${AUTHORITY}${PAGE_PATH}`, { waitUntil: "load" });
    await checkKeyboard(page, 2);
  } finally {
    if (browser !== null) await browser.close().catch(() => undefined);
    await edge.close().catch(() => undefined);
    server.stop();
  }

  process.stdout.write(`\n${report.lines.join("\n")}\n`);
  process.stdout.write(`\nverify-f1-action-links: ${report.passed} passed, ${report.failed} failed\n`);
  return report.failed === 0 ? 0 : 1;
}

process.exitCode = await main();
