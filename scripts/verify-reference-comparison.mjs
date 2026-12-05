/**
 * Foundation Uno - the comparative measurement against the approved Foundation benchmark.
 *
 * WHAT THIS IS. One script that measures the same properties, in the same browser, on two independently running servers: the approved benchmark
 * fa599973a88ff77f6a8e012f3266c3c139b52c17 and this product at the commit that is actually running. It asserts nothing about the benchmark - a benchmark is
 * not a candidate - and it does not compare designs byte for byte: it compares the properties a reader experiences.
 *
 * EQUIVALENT CONFIGURATIONS. Both products offer the same two compositions, and each is driven the way that product offers it: the benchmark through its own
 * layout select (its data-ui-shell-layout attribute), this product through its own POST /uno-nav/... control. Each is measured with its navigation expanded
 * and collapsed, at a desktop width and at a phone width.
 *
 * TARGET SIZE, HONESTLY. A control that is visually hidden until it takes focus (an sr-only skip link) is 1x1 while unfocused and full size when focused.
 * Measuring it as a 1px target would be a category error, so those are excluded from the target measurement and measured separately while focused, which is the
 * state in which a reader meets them.
 *
 * Run: node scripts/verify-reference-comparison.mjs --reference http://foundation-template.provelopment.com:3231/ --reference-host
 * foundation-template.provelopment.com --reference-path /ww/en/home --uno http://127.0.0.1:3211/ --uno-path /en-001
 */
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import { chromium } from "playwright";

const OUT = resolve(import.meta.dirname, "../.temp/ux-evidence/reference");
const BENCHMARK = "fa599973a88ff77f6a8e012f3266c3c139b52c17";

function args() {
  const parsed = {};
  const argv = process.argv.slice(2);
  for (let index = 0; index < argv.length; index += 2) {
    const key = argv[index]?.replace(/^--/u, "");
    if (key !== undefined) parsed[key] = argv[index + 1];
  }
  return parsed;
}

const input = args();
for (const required of ["reference", "reference-host", "reference-path", "uno", "uno-path"]) {
  if (typeof input[required] !== "string") throw new Error("missing --" + required);
}
const unoIdentity = input["uno-identity"] ?? execSync("git rev-parse HEAD", { encoding: "utf8" }).trim();
// A commit id cannot be known before the commit that carries this artefact exists, so the evidence records the identity that does not move: a digest of the
// sources whose behaviour it measured. Any later change to those files changes the digest, and a documentation-only commit does not.
const sourcesDigest = createHash("sha256")
  .update(execSync("git ls-tree -r HEAD -- src deployment package.json pnpm-lock.yaml", { encoding: "utf8" }))
  .digest("hex");
/**
 * One measurement, as source text so it can be handed to `evaluate` with no closure over this module.
 *
 * pageWidth is the width the Page content actually gets, which is what a navigation shell most easily steals. anchoredAfterScroll asks whether the navigation
 * is still on screen once the document has been scrolled: a shell that scrolls away takes every destination with it.
 */
const MEASURE = `() => {
  const root = document.documentElement;
  const visible = (el) => el !== null && el !== undefined && el.getClientRects().length > 0;
  const navs = [...document.querySelectorAll("nav, aside, [role='navigation']")].filter(visible);
  const main = document.querySelector("main");
  const controls = [...document.querySelectorAll("a[href], button, summary, input, select, textarea")].filter(visible);
  const hiddenUntilFocused = controls.filter((el) => /\\bsr-only\\b|uno-skip-link/u.test(String(el.className)));
  const aimed = controls.filter((el) => !hiddenUntilFocused.includes(el));
  const heights = aimed.map((el) => Math.round(el.getBoundingClientRect().height)).filter((h) => h > 0);
  const toggles = [...document.querySelectorAll("[aria-expanded]")].filter(visible);
  const panels = [...document.querySelectorAll("details, [role='dialog'], [aria-modal='true']")].filter(visible);
  const anchored = toggles.length === 0 ? null : toggles.some((el) => {
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= window.innerHeight + 1;
  });
  // A composition with no disclosure still owes the reader navigation during scrolling, so the question falls back to the navigation landmark itself
  // rather than becoming unmeasured in exactly half the configurations.
  const navOnScreen = navs.some((el) => {
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  });
  // WCAG 2.5.8 has exceptions. Whether they apply is a fact about the measured controls, not an opinion: an inline link inside a sentence is exempt by the
  // criterion itself, and an undersized target that is far enough from every other one is exempt by the spacing exception. Both are recorded, with the
  // distance that decides the second.
  const small = aimed
    .map((el) => ({ el, r: el.getBoundingClientRect() }))
    .filter((entry) => entry.r.height > 0 && entry.r.height < 24)
    .map((entry) => ({
      x: entry.r.x + entry.r.width / 2,
      y: entry.r.y + entry.r.height / 2,
      h: Math.round(entry.r.height),
      w: Math.round(entry.r.width),
      inline: getComputedStyle(entry.el).display === "inline",
    }));
  let minGap = null;
  for (let first = 0; first < small.length; first += 1) {
    for (let second = first + 1; second < small.length; second += 1) {
      const distance = Math.hypot(small[first].x - small[second].x, small[first].y - small[second].y);
      minGap = minGap === null ? distance : Math.min(minGap, distance);
    }
  }
  return {
    overflow: root.scrollWidth - root.clientWidth,
    undersizedTargets: small.map((entry) => entry.h + "x" + entry.w + (entry.inline ? " inline" : "")),
    minCentreGap: minGap === null ? null : Math.round(minGap),
    layoutWidth: root.clientWidth,
    documentHeight: root.scrollHeight,
    visualScale: window.visualViewport === null ? null : window.visualViewport.scale,
    composition: root.getAttribute("data-ui-shell-layout") ?? root.getAttribute("data-layout"),
    pageWidth: main === null ? null : Math.round(main.getBoundingClientRect().width),
    navCount: navs.length,
    navPosition: navs.map((el) => getComputedStyle(el).position),
    controlCount: aimed.length,
    smallestTarget: heights.length === 0 ? null : heights.reduce((min, h) => Math.min(min, h), 96),
    underTwentyFour: heights.filter((h) => h < 24).length,
    hiddenUntilFocused: hiddenUntilFocused.length,
    disclosureCount: panels.length,
    expandedState: toggles.length === 0 ? null : toggles.map((el) => el.getAttribute("aria-expanded")),
    anchoredAfterScroll: anchored ?? navOnScreen,
  };
}`;

/** The same measurement invoked: a string handed to evaluate is parsed as an expression, so the call has to be in the source. */
const RUN = `(${MEASURE})()`;

/** The hidden-until-focused control measured in the state a reader meets it in: focused, which is when it becomes visible and aimable. */
const FOCUSED_SKIP = `() => {
  const skip = [...document.querySelectorAll("a[href]")].find((el) => /\\bsr-only\\b|uno-skip-link/u.test(String(el.className)) || /skip/iu.test(el.textContent || ""));
  if (skip === undefined || skip === null) return null;
  skip.focus();
  const r = skip.getBoundingClientRect();
  return { height: Math.round(r.height), width: Math.round(r.width), focused: document.activeElement === skip };
}`;
/** How each product is driven, using only what that product itself offers. */
const PRODUCTS = {
  reference: {
    base: input.reference,
    host: input["reference-host"],
    path: input["reference-path"],
    /** The benchmark exposes its composition as a select whose options are its two layout values. */
    async setComposition(page, composition) {
      await page.locator("select:has(option[value=\"menu-bar\"])").selectOption(composition === "bar" ? "menu-bar" : "sidebar");
      await page.waitForTimeout(220);
    },
    toggleSelector: "[aria-expanded]",
  },
  uno: {
    base: input.uno,
    host: new URL(input.uno).hostname,
    path: input["uno-path"],
    /** This product records the composition by submitting its own preference form. */
    async setComposition(page, composition) {
      await page.click("form[action^=\"/uno-nav/" + composition + "\"] button");
      await page.waitForLoadState("load");
    },
    toggleSelector: "[aria-expanded], details summary",
  },
};

/** The first visible element matching a selector list, so each product own markup decides which one it is. */
async function firstVisible(page, selector) {
  const candidates = page.locator(selector);
  const count = await candidates.count();
  for (let index = 0; index < count; index += 1) {
    const candidate = candidates.nth(index);
    if (await candidate.isVisible()) return candidate;
  }
  return null;
}
/** One product, in one composition, measured through every state that matters. */
async function measureProduct(browser, name, composition, width) {
  const product = PRODUCTS[name];
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  const cells = [];
  const record = async (state, extra) => {
    const seen = await page.evaluate(RUN);
    cells.push({ product: name, requested: composition, width, state, ...seen, ...extra });
    return seen;
  };

  await page.goto(new URL(product.path, product.base).href, { waitUntil: "load", timeout: 60000 });
  await product.setComposition(page, composition);
  const composed = await record("composed");
  await page.screenshot({ path: resolve(OUT, name + "-" + composition + "-" + width + "-composed.png") });

  const toggle = await firstVisible(page, product.toggleSelector);
  if (toggle !== null) {
    await toggle.click();
    await page.waitForTimeout(220);
    const opened = await record("panel-open");
    await page.screenshot({ path: resolve(OUT, name + "-" + composition + "-" + width + "-open.png") });
    await toggle.click();
    await page.waitForTimeout(220);
    await record("panel-closed", { wasOpen: opened.expandedState });

    await toggle.click();
    await page.waitForTimeout(220);
    const beforeReload = await page.evaluate(RUN);
    await page.reload({ waitUntil: "load" });
    await page.waitForTimeout(280);
    const afterReload = await page.evaluate(RUN);
    cells.push({
      product: name,
      requested: composition,
      width,
      state: "reload-persistence",
      kept: JSON.stringify(beforeReload.expandedState) === JSON.stringify(afterReload.expandedState),
      before: beforeReload.expandedState,
      after: afterReload.expandedState,
    });
  }

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(280);
  await record("scrolled");
  await page.screenshot({ path: resolve(OUT, name + "-" + composition + "-" + width + "-scrolled.png") });

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.setViewportSize({ width: 390, height: 900 });
  await page.waitForTimeout(280);
  await record("resized-small");
  await page.setViewportSize({ width, height: 900 });
  await page.waitForTimeout(280);
  await record("resized-back");

  const skip = await page.evaluate(FOCUSED_SKIP);
  cells.push({ product: name, requested: composition, width, state: "skip-link-focused", skip });

  // Reading mode. This product offers a visitor a width preference, so its wide geometry is measured as a visitor reaches it. The benchmark resolves content
  // width from the Site's own declaration at build time (`raw.content.width`) and exposes no such control, so its geometry is recorded as declared rather than
  // imitated: inventing a control for it would be measuring this script, not the product.
  const widen = name === "uno" ? await firstVisible(page, 'footer form.uno-layout__form[action^="/uno-layout/wide"] button') : null;
  if (widen !== null) {
    await widen.click();
    await page.waitForLoadState("load");
    await record("reading-wide");
    await page.screenshot({ path: resolve(OUT, `${name}-${composition}-${width}-wide.png`) });
  }

  await context.close();
  return { cells, composed };
}
/** The enlargements, kept apart by mechanism, on both products. Each screenshot is taken while its state is applied: a picture of the reset state evidences nothing. */
async function measureEnlargement(browser, name, zoom) {
  const product = PRODUCTS[name];
  const layoutWidth = Math.round(1280 / zoom);
  const context = await browser.newContext({ viewport: { width: layoutWidth, height: 900 }, deviceScaleFactor: zoom });
  const page = await context.newPage();
  await page.goto(new URL(product.path, product.base).href, { waitUntil: "load" });
  const seen = await page.evaluate(RUN);
  await page.screenshot({ path: resolve(OUT, name + "-reflow-" + zoom * 100 + ".png") });
  const out = [{ product: name, mode: "equivalent reflow " + zoom * 100 + "%", layoutWidth, ...seen }];

  if (zoom === 1) {
    await page.evaluate(() => {
      document.documentElement.style.zoom = "2";
    });
    await page.waitForTimeout(160);
    out.push({ product: name, mode: "css element zoom 200%", layoutWidth, ...(await page.evaluate(RUN)) });
    await page.screenshot({ path: resolve(OUT, name + "-css-zoom-200.png") });
    await page.evaluate(() => {
      document.documentElement.style.zoom = "";
    });

    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
    await page.waitForTimeout(160);
    out.push({ product: name, mode: "visual viewport scale 200%", layoutWidth, ...(await page.evaluate(RUN)) });
    await page.screenshot({ path: resolve(OUT, name + "-visual-scale-200.png") });
    await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 });
  }
  await context.close();
  return out;
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  args: ["--host-resolver-rules=MAP " + PRODUCTS.reference.host + " 127.0.0.1,MAP " + PRODUCTS.uno.host + " 127.0.0.1"],
});

const cells = [];
for (const name of ["reference", "uno"]) {
  for (const composition of ["bar", "sidebar"]) {
    for (const width of [1280, 390]) {
      cells.push(...(await measureProduct(browser, name, composition, width)).cells);
    }
  }
  for (const zoom of [1, 2, 4]) cells.push(...(await measureEnlargement(browser, name, zoom)));
}
await browser.close();
/** The comparison, assembled from cells both products produced in the same state. */
const key = (cell) => (cell.state ?? cell.mode) + "|" + (cell.requested ?? "-") + "|" + (cell.width ?? "-");
const lines = [];
const pairs = [];
for (const stateKey of [...new Set(cells.map(key))]) {
  const reference = cells.find((cell) => cell.product === "reference" && key(cell) === stateKey);
  const uno = cells.find((cell) => cell.product === "uno" && key(cell) === stateKey);
  if (reference === undefined || uno === undefined) continue;
  const [state, composition, width] = stateKey.split("|");
  pairs.push({ state, composition, width, reference, uno });
  const pair = (field) => String(reference[field] ?? "-") + "/" + String(uno[field] ?? "-");
  lines.push(
    state.padEnd(19) + " " + composition.padEnd(8) + " " + String(width).padStart(5) + "  " +
      "overflow " + pair("overflow").padStart(7) +
      "  page " + pair("pageWidth").padStart(11) +
      "  targets " + pair("smallestTarget").padStart(7) +
      "  under24 " + pair("underTwentyFour").padStart(5) +
      "  anchored " + pair("anchoredAfterScroll") +
      "  kept " + pair("kept") +
      "  undersized " + pair("undersizedTargets") +
      "  gap " + pair("minCentreGap"),
  );
}

writeFileSync(
  resolve(OUT, "reference-comparison.json"),
  JSON.stringify(
    {
      benchmark: {
        identity: BENCHMARK,
        source: input.reference,
        host: input["reference-host"],
        path: input["reference-path"],
        readingWidth: "declared per Site at build time (raw.content.width); the benchmark exposes no visitor control for it",
      },
      candidate: { identity: unoIdentity, sourcesDigest, source: input.uno, path: input["uno-path"] },
      measuredAt: new Date().toISOString(),
      cells,
      pairs,
    },
    null,
    2,
  ),
  "utf8",
);
writeFileSync(
  resolve(OUT, "reference-comparison.txt"),
  ["reference comparison", "benchmark " + BENCHMARK, "candidate " + unoIdentity, "", ...lines, ""].join("\n"),
  "utf8",
);
console.log("reference comparison");
console.log("benchmark " + BENCHMARK);
console.log("candidate " + unoIdentity);
console.log(lines.join("\n"));

// Retention. The measurements and screenshots are copied into a versioned directory that the workflow uploads as an artifact, so the comparison stays
// inspectable after this workspace scratch is removed rather than only until it is.
if (typeof input.retain === "string" && input.retain.length > 0) {
  const target = resolve(import.meta.dirname, "..", input.retain);
  mkdirSync(target, { recursive: true });
  let retained = 0;
  for (const entry of readdirSync(OUT)) {
    copyFileSync(resolve(OUT, entry), resolve(target, entry));
    retained += 1;
  }
  console.log("retained " + retained + " files to " + input.retain);
}
