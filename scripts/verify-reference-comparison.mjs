/**
 * Foundation Uno — the comparative measurement against the approved Foundation benchmark (`UX-E`).
 *
 * WHAT THIS IS. One script that measures **the same properties, on the same widths, in the same browser** for two independently running servers: the approved
 * benchmark `fa599973a88ff77f6a8e012f3266c3c139b52c17` and this product. It asserts nothing about the benchmark — a benchmark is not a candidate — and it does
 * not compare designs byte-for-byte: it compares the *properties a reader experiences*, so a difference that matters is visible and a difference that is merely
 * decorative is not mistaken for one.
 *
 * WHAT IT MEASURES. Document overflow at each width (the WCAG 1.4.10 case), then the same measurements under two *different* enlargements that are often
 * confused: **CSS `zoom`**, which multiplies the element's layout box and therefore re-lays out the page, and **browser zoom**, a scale factor on the visual
 * viewport that must not re-lay out anything at all. Getting these two backwards is how a report ends up claiming a reflow result it never measured.
 *
 * HOW IT IS RUN. It starts nothing: it is given two servers that are already serving. That keeps the benchmark entirely outside this repository's control — the
 * reference is bootstrapped in a disposable copy and is never written to.
 *
 *   node scripts/verify-reference-comparison.mjs --reference http://127.0.0.1:3231 --reference-host foundation-template.provelopment.com \
 *     --reference-path /ww/en/home --uno http://127.0.0.1:3200/ --uno-path /en-001
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import { chromium } from "playwright";

const OUT = resolve(import.meta.dirname, "../.temp/ux-evidence/reference");

/** The widths compared: the smallest window, the reference's own small band, both sides of this product's 48rem band, and a wide desktop. */
const WIDTHS = [320, 390, 768, 1024, 1280, 2560];

/** Parsed `--flag value` pairs. */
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
  if (typeof input[required] !== "string") throw new Error(`missing --${required}`);
}

/**
 * One measurement, as source text so it can be handed to `evaluate` with no closure over anything in this module.
 *
 * `overflow` is what a reader experiences. `smallestTarget` is the interactive surface, because a target a reader cannot hit is a deficiency whatever the layout
 * says. `fixedSurfaces` names what can paint over content, which is where a navigation shell usually goes wrong at a small width.
 */
const MEASURE = `() => {
  const root = document.documentElement;
  const visible = (el) => el !== null && el.getClientRects().length > 0;
  const navs = [...document.querySelectorAll("nav, aside, [role='navigation']")].filter(visible);
  const controls = [...document.querySelectorAll("a[href], button, summary, input, select, textarea")].filter(visible);
  const boxes = controls
    .map((el) => {
      const r = el.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height) };
    })
    .filter((box) => box.w > 0 && box.h > 0);
  const fixedSurfaces = [...document.querySelectorAll("body *")]
    .filter(visible)
    .filter((el) => {
      const position = getComputedStyle(el).position;
      return position === "fixed" || position === "sticky";
    })
    .map((el) => el.tagName.toLowerCase() + "." + String(el.className).slice(0, 24));
  return {
    overflow: root.scrollWidth - root.clientWidth,
    clientWidth: root.clientWidth,
    viewportWidth: window.innerWidth,
    navCount: navs.length,
    navNames: navs.map((el) => el.tagName.toLowerCase() + "[" + (el.getAttribute("aria-label") ?? "") + "]"),
    controlCount: boxes.length,
    smallestTarget: boxes.length === 0 ? null : boxes.reduce((min, box) => Math.min(min, box.h), 96),
    underTwentyFour: boxes.filter((box) => box.h < 24).length,
    fixedSurfaces: [...new Set(fixedSurfaces)].slice(0, 8),
    disclosureCount: [...document.querySelectorAll("details")].filter(visible).length,
  };
}`;


/** The same measurement, invoked: a string handed to `evaluate` is parsed as an expression, so the call has to be in the source. */
const RUN = `(${MEASURE})()`;

/** One server, measured at every width, plus the two enlargements kept apart. */
async function measure(browser, label, base, host, path) {
  const cells = [];
  for (const width of WIDTHS) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    // Each product is asked by the name its own deployment declares. Chromium refuses to override `Host`, so the name has to be real to the browser rather
    // than a request header — the launch above resolves it to the loopback server.
    if (host !== undefined && new URL(base).hostname !== host) throw new Error(`ask ${label} by its own name: ${host}`);
    const response = await page.goto(new URL(path, base).href, { waitUntil: "load", timeout: 60_000 });
    const status = response === null ? null : response.status();
    const seen = await page.evaluate(RUN);
    cells.push({ label, width, mode: "layout", status, ...seen });
    await page.screenshot({ path: resolve(OUT, `${label}-${width}.png`) });

    if (width === 320) {
      // (1) CSS `zoom`: the element's layout box is multiplied, so the page re-lays out inside the same viewport.
      await page.evaluate(() => {
        document.documentElement.style.zoom = "2";
      });
      await page.waitForTimeout(120);
      cells.push({ label, width, mode: "css-zoom-200", status, ...(await page.evaluate(RUN)) });
      await page.evaluate(() => {
        document.documentElement.style.zoom = "";
      });

      // (2) Browser zoom: a scale factor on the visual viewport. It must not re-lay out anything, so the layout width has to be *unchanged* — which is the
      // measurement that tells the two enlargements apart instead of naming one as the other.
      const cdp = await context.newCDPSession(page);
      await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
      await page.waitForTimeout(120);
      const zoomed = await page.evaluate(RUN);
      cells.push({
        label,
        width,
        mode: "browser-zoom-200",
        status,
        visualScale: await page.evaluate(() => window.visualViewport?.scale ?? null),
        layoutUnchanged: zoomed.clientWidth === seen.clientWidth,
        ...zoomed,
      });
      await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 });
    }
    await context.close();
  }
  return cells;
}

mkdirSync(OUT, { recursive: true });
// The comparison asks each product by the name its deployment declares: Chromium refuses to override `Host`, so both names are resolved to the loopback
// server the two processes are listening on.
const unoHost = new URL(input.uno).hostname;
const browser = await chromium.launch({
  args: [`--host-resolver-rules=MAP ${input["reference-host"]} 127.0.0.1,MAP ${unoHost} 127.0.0.1`],
});
const reference = await measure(browser, "reference", input.reference, input["reference-host"], input["reference-path"]);
const uno = await measure(browser, "uno", input.uno, undefined, input["uno-path"]);
await browser.close();

/** The comparison, property by property, at the widths and modes both products were measured at. */
const lines = [];
const pairs = [];
for (const referenceCell of reference) {
  const unoCell = uno.find((cell) => cell.width === referenceCell.width && cell.mode === referenceCell.mode);
  if (unoCell === undefined) continue;
  pairs.push({ mode: referenceCell.mode, width: referenceCell.width, reference: referenceCell, uno: unoCell });
  lines.push(
    `${String(referenceCell.width).padStart(4)}px ${referenceCell.mode.padEnd(16)} ` +
      `overflow ref=${String(referenceCell.overflow).padStart(4)} uno=${String(unoCell.overflow).padStart(4)}  ` +
      `navs=${referenceCell.navCount}/${unoCell.navCount}  targets=${referenceCell.controlCount}/${unoCell.controlCount}  ` +
      `smallest=${String(referenceCell.smallestTarget)}/${String(unoCell.smallestTarget)}  ` +
      `fixed=${referenceCell.fixedSurfaces.length}/${unoCell.fixedSurfaces.length}  ` +
      `layoutKept=${String(referenceCell.layoutUnchanged)}/${String(unoCell.layoutUnchanged)}`,
  );
}

writeFileSync(
  resolve(OUT, "reference-comparison.json"),
  JSON.stringify(
    {
      benchmark: "fa599973a88ff77f6a8e012f3266c3c139b52c17",
      measuredAt: new Date().toISOString(),
      reference: { base: input.reference, host: input["reference-host"], path: input["reference-path"] },
      uno: { base: input.uno, path: input["uno-path"] },
      pairs,
    },
    null,
    2,
  ),
  "utf8",
);
writeFileSync(resolve(OUT, "reference-comparison.txt"), ["reference comparison", ...lines, ""].join("\n"), "utf8");
console.log("reference comparison");
console.log(lines.join("\n"));
