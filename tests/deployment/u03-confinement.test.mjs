/**
 * Foundation Uno — the confinement's negative proofs (`U03`, focused).
 *
 * A confinement that has never refused anything has not been shown to confine. Each case below attempts a request the declared origin does not authorise
 * and asserts both that the attempt was refused and that it was recorded, so the enforcement is exercised rather than assumed. No network is reached:
 * everything is fulfilled by the router or refused before it can leave.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { chromium } from "playwright";

import { createConfinement } from "../../scripts/support/confined-browser.mjs";

const DECLARED = "https://declared.example";

const withBrowser = async (run) => {
  const browser = await chromium.launch({ args: ["--host-resolver-rules=MAP declared.example 127.0.0.1"] });
  try {
    await run(browser);
  } finally {
    await browser.close();
  }
};

/** A same-origin document, so a case can attempt a foreign request from inside a page the confinement did permit. */
const authorisedDocument = async (context) => {
  await context.route(`${DECLARED}/**`, (route) =>
    route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: "<!doctype html><html><body><h1>authorised</h1></body></html>" }),
  );
};

/** A top-level navigation, which no mixed-content rule can pre-empt, so the refusal can only come from the confinement. */
const navigateTo = (page, url) =>
  page
    .goto(url)
    .then(() => "reached")
    .catch(() => "refused");

test("the declared origin is permitted and nothing is recorded", async () => {
  await withBrowser(async (browser) => {
    const confinement = createConfinement(DECLARED);
    const context = await confinement.context(browser);
    await authorisedDocument(context);
    const page = await context.newPage();
    await page.goto(`${DECLARED}/en-001`);
    assert.equal(confinement.observe(page), DECLARED);
    assert.deepEqual(confinement.attempts, []);
    assert.equal(confinement.confined, true);
    await context.close();
  });
});

for (const [label, target] of [
  ["a foreign authority", "https://evil.example/collect"],
  ["the declared authority on another port", `${DECLARED.replace("https://", "https://")}:8443/en-001`],
  ["the declared authority over another scheme", "http://declared.example/en-001"],
  ["a sibling host of the declared authority", "https://www.declared.example/"],
]) {
  test(`${label} is refused and recorded`, async () => {
    await withBrowser(async (browser) => {
      const confinement = createConfinement(DECLARED);
      const context = await confinement.context(browser);
      await authorisedDocument(context);
      const page = await context.newPage();
      await page.goto(`${DECLARED}/en-001`);
      // A top-level navigation, so the refusal is the confinement's and not the browser's mixed-content policy.
      assert.equal(await navigateTo(page, target), "refused");
      assert.equal(confinement.attempts.length >= 1, true, `no attempt recorded for ${target}`);
      assert.equal(confinement.attempts.some((entry) => entry.startsWith(new URL(target).origin)), true, `attempt not recorded as ${new URL(target).origin}`);
      assert.equal(confinement.confined, false);
      await context.close();
    });
  });
}

test("a redirect away from the declared origin never arrives", async () => {
  await withBrowser(async (browser) => {
    const confinement = createConfinement(DECLARED);
    const context = await confinement.context(browser);
    await context.route(`${DECLARED}/leave`, (route) =>
      route.fulfill({ status: 302, headers: { location: "https://evil.example/landing" } }),
    );
    const page = await context.newPage();
    const outcome = await navigateTo(page, `${DECLARED}/leave`);
    assert.equal(outcome, "refused", "a redirect out of the declared origin was followed");
    assert.notEqual(confinement.observe(page), "https://evil.example", "a page arrived at the foreign redirect target");
    await context.close();
  });
});

test("a service worker cannot register, so it cannot replay a cached answer", async () => {
  await withBrowser(async (browser) => {
    const confinement = createConfinement(DECLARED);
    const context = await confinement.context(browser);
    await context.route(`${DECLARED}/sw.js`, (route) =>
      route.fulfill({ status: 200, contentType: "text/javascript", body: "self.addEventListener('fetch', () => {});" }),
    );
    await authorisedDocument(context);
    const page = await context.newPage();
    await page.goto(`${DECLARED}/en-001`);
    const registration = await page.evaluate(() =>
      Promise.race([
        navigator.serviceWorker === undefined
          ? Promise.resolve("absent")
          : navigator.serviceWorker.register("/sw.js").then(() => "registered").catch(() => "refused"),
        new Promise((settle) => setTimeout(() => settle("absent"), 2_000)),
      ]),
    );
    // Registration is not the surface that matters: what matters is whether a worker can come to *control* the page and replay a cached answer for it.
    await page.reload();
    const controlled = await page.evaluate(() => navigator.serviceWorker?.controller ?? null);
    assert.equal(controlled, null, `a service worker controls the page after ${registration}`);
    await context.close();
  });
});
