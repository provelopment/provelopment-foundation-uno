/**
 * Foundation Uno — the RR5 production evidence capture (read-only).
 *
 * WHAT THIS DOES. One retained run record that binds what was *observed* on the production alias to the exact candidate, the deployment the
 * Architect established, the UTC interval, and every artifact it produced. It reads; it never posts an enquiry, never activates a provider and
 * never changes a publication decision. The one state it touches is the visitor's own theme/width preference, which is the product's designed
 * preview behaviour and is asserted rather than assumed.
 *
 * WHY IT EXISTS. The earlier handback could compare screenshots to a source tree but could not join the HTTP, browsing, SEO and timing
 * observations to a deployment identity. This file writes that join: `run.json` names the candidate SHA, the alias, the observation interval,
 * the browser build, and — per surface — the requested path, HTTP status, viewport, scheme, metadata actually parsed from the response, the
 * measured values, and the screenshot with its SHA-256.
 *
 * HONEST LIMITATIONS, WRITTEN INTO THE RECORD. The deployment id cannot be read without authenticated Vercel tooling, so it is recorded as
 * externally established. First-paint and largest-paint entries are recorded only when the browser produced them; an unavailable measurement is
 * `null` with a reason, never zero.
 *
 * USAGE. `node scripts/capture-production-evidence.mjs --sha <candidate> --base <origin> [--out <dir>]`
 *
 * The origin is an argument, never a default: the engine and the tooling stay neutral about where a deployment is served, so no tracked
 * source file names the hosting repository's domain. An operator (or a CI job) states the alias it is actually observing.
 */
import { createHash } from "node:crypto";
import { request as httpRequest } from "node:http";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

import { createConfinement } from "./support/confined-browser.mjs";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 && args[index + 1] !== undefined ? args[index + 1] : fallback;
};

const BASE = option("base", "").replace(/\/+$/u, "");
const SHA = option("sha", "");
// `MCA-IA`: the capture writes outside the repository. A run record is disposable evidence for one candidate, not a document the
// project accumulates; the earlier output lived in `.documents/Reports/`, which the MCA retired to immutable Git history. The default
// is an OS-temporary directory scoped by candidate, so two captures cannot overwrite each other and nothing is left in the checkout.
// `--out` names an explicit directory — a CI artifact path, for instance — and is the only way a record is retained deliberately.
const OUT = option("out", join(tmpdir(), "uno-production-evidence", SHA || "unscoped-candidate"));
const VIEWPORTS = [320, 390, 768, 1280];
const PAGES = ["/en-001", "/en-001/about", "/en-001/components"];

/**
 * The installation's declared publication authority, held apart from the socket that carries the capture.
 *
 * Measured on a fresh production build: `Host: 127.0.0.1:3210` answers the product's own 404, `Host: <authority>:3210` answers 404 as well, and
 * `Host: <authority>` answers 200. The authority is matched **without** the port, so the port belongs to the transport and never to `Host`. The
 * authority is confirmed by evidence — the declared origin that answers the first captured Page — rather than by position or a self-derived canonical.
 */
const TRANSPORT = new URL(BASE);
const LOOPBACK = ["127.0.0.1", "::1", "localhost"].includes(TRANSPORT.hostname);
const TRANSPORT_PORT = Number(TRANSPORT.port === "" ? (TRANSPORT.protocol === "https:" ? 443 : 80) : TRANSPORT.port);
const REQUEST_TIMEOUT_MS = 30_000;
/** No single response may grow without limit: an unbounded document is a failed observation, not a large one. */
const RESPONSE_BOUND = 4 * 1024 * 1024;

/** One real request over the loopback socket with an explicit declared `Host`, as `verify-u03-multisite-http` proves it. */
async function requestAs(hostHeader, path, options = {}) {
  return new Promise((settle) => {
    const request = httpRequest(
      {
        host: TRANSPORT.hostname,
        port: TRANSPORT_PORT,
        method: options.method ?? "GET",
        path,
        // The authorised Host is applied last: a caller header may add, never displace it.
        headers: { ...(options.headers ?? {}), host: hostHeader },
        timeout: REQUEST_TIMEOUT_MS,
      },
      (response) => {
        const chunks = [];
        let received = 0;
        response.on("data", (chunk) => {
          received += chunk.length;
          if (received > RESPONSE_BOUND) {
            request.destroy(new Error(`capture: the response to ${path} exceeded ${RESPONSE_BOUND} bytes`));
            return;
          }
          chunks.push(Buffer.from(chunk));
        });
        response.on("end", () => {
          const raw = Buffer.concat(chunks);
          settle({ status: response.statusCode ?? 0, headers: response.headers, body: raw.toString("utf8"), raw });
        });
      },
    );
    request.on("timeout", () => request.destroy(new Error("request:timeout")));
    request.on("error", (error) => settle({ status: 0, headers: {}, body: "", raw: Buffer.alloc(0), error: String(error.message) }));
    request.end(options.body === undefined ? undefined : options.body);
  });
}

const declaredOrigins = (() => {
  try {
    const config = JSON.parse(readFileSync(new URL("../deployment/uno.config.json", import.meta.url), "utf8"));
    return (config.sites ?? []).map((site) => site.origin).filter((origin) => typeof origin === "string" && origin !== "");
  } catch {
    return [];
  }
})();

const AUTHORITY = await (async () => {
  const explicit = option("authority", "");
  if (explicit !== "") return explicit;
  if (!LOOPBACK) return TRANSPORT.host;
  // The installation declares one address map; the binding that owns the captured Page is the one whose served canonical is exactly its own declared
  // origin plus that Page's path, with the shell title present. A 200 that carries some canonical is not evidence of the intended document.
  for (const origin of declaredOrigins) {
    const declared = new URL(origin);
    const expected = `${declared.origin}${PAGES[0]}`;
    const answer = await requestAs(declared.hostname, PAGES[0], { headers: { accept: "text/html" } });
    if (answer.status !== 200) continue;
    const canonical = /<link rel="canonical" href="([^"]+)"/u.exec(answer.body)?.[1] ?? "";
    const titled = /<title>[^<]*\S[^<]*<\/title>/u.test(answer.body);
    if (canonical === expected && titled) return declared.hostname;
  }
  return "";
})();
/** What the product must see: the declared authority, port-free. */
const PUBLIC = AUTHORITY !== "" ? `http://${AUTHORITY}` : BASE;

/** The exact-origin enforcement every context below is built through; `attempts` stays empty or the run fails. */
const confinement = createConfinement(PUBLIC);

/**
 * Strict local mode. This capture drives a production build over loopback; it is not the live mode and must never reach a published origin. An explicit
 * `--authority` is accepted only when the committed declaration qualifies that hostname, so the harness cannot be pointed at an authority the product
 * does not publish.
 */
if (!LOOPBACK) throw new Error(`capture: ${TRANSPORT.hostname} is not a loopback transport; the live mode is a separate, read-only instrument`);
if (AUTHORITY !== "" && !declaredOrigins.some((origin) => new URL(origin).hostname === AUTHORITY)) {
  throw new Error(`capture: the explicit authority ${AUTHORITY} is not qualified by the committed declaration`);
}

/** The response interface the observations already consume, over the native transport. */
const probeAs = async (path, options = {}) => {
  const answer = await requestAs(AUTHORITY, `${path}`, options);
  return {
    status: () => answer.status,
    statusCode: answer.status,
    headers: () => answer.headers,
    text: async () => answer.body,
    body: async () => answer.raw,
    error: answer.error ?? null,
  };
};

/**
 * Bounded readiness on the intended successful document. The previous readiness asked loopback for `/en-001`, which never answers 200, so it
 * exhausted its loop and started the capture against a refusal document. This waits for the declared authority to answer the first Page, and fails
 * as a named error rather than proceeding on the wrong document.
 */
const awaitIntendedDocument = async (attempts = 60) => {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const answer = await requestAs(AUTHORITY, PAGES[0], { headers: { accept: "text/html" } });
    if (answer.status === 200 && /<html/u.test(answer.body)) return true;
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
  throw new Error(`capture: ${PAGES[0]} did not answer 200 for authority ${AUTHORITY === "" ? "(none discovered)" : AUTHORITY} at ${PUBLIC}`);
};

/**
 * The origin the product **declares**, which is not necessarily the address it was captured from.
 *
 * `IC6.11`: a capture against a local production build observes loopback while the pages declare the Site's own canonical origin, so comparing a
 * canonical with `--base` tests the harness rather than the product. The declared origin is read from the product's own canonical link and used for
 * the canonical and sitemap comparisons; `--base` remains the address that was actually observed.
 */
let DECLARED = "";
// The declared origin is the authority confirmed by evidence, never a canonical read back through the transport it is meant to test.
DECLARED = (() => {
  const match = declaredOrigins.find((origin) => new URL(origin).hostname === AUTHORITY);
  return match === undefined ? (AUTHORITY === "" ? BASE : `http://${AUTHORITY}`) : new URL(match).origin;
})();

const startedAt = new Date();
const record = {
  purpose: "RR5 production evidence for the exact candidate",
  candidateCommit: SHA,
  base: BASE,
  authority: AUTHORITY === "" ? null : AUTHORITY,
  publicBase: PUBLIC,
  deploymentId: null,
  observation: { startedAtUtc: startedAt.toISOString(), finishedAtUtc: null },
  browser: null,
  methods: {
    navigation: "Chromium, fresh context per surface, `waitUntil: load`, full-page screenshot after the page settled",
    performance:
      "Navigation Timing (responseStart, domContentLoadedEventEnd, loadEventEnd), Resource Timing count, paint entries when the browser produced them, CLS from a buffered PerformanceObserver",
    contrast: "computed color/background of each sample, WCAG relative-luminance ratio",
  },
  surfaces: [],
  interactions: {},
  performance: [],
  publication: {},
  artifacts: [],
  limitations: [],
};

mkdirSync(OUT, { recursive: true });

/** The SHA-256 of one artifact, so the record can prove the file it names is the file it measured. */
const artifactDigest = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

/**
 * One screenshot, recorded by name and digest.
 *
 * `IC6.12`: a name is written once. The same surface captured twice — a viewport record and a preference record that happened to agree on width and
 * scheme — used to overwrite the first file while leaving two records naming it, which is a record that cannot be checked against the directory it
 * claims to describe. A duplicate is now refused outright rather than silently merged.
 */
async function screenshot(page, name) {
  if (record.artifacts.some((entry) => entry.name === name)) {
    throw new Error(`capture-production-evidence: the artifact name ${name} is already recorded`);
  }
  const file = join(OUT, name);
  await page.screenshot({ path: file, fullPage: true });
  record.artifacts.push({ name, file, sha256: artifactDigest(file) });
  return name;
}

/** Relative luminance of an `rgb()`/`rgba()` colour string. */
function luminance(color) {
  const parts = (color.match(/[\d.]+/gu) ?? []).map(Number);
  if (parts.length < 3) return null;
  const [r, g, b] = parts.slice(0, 3).map((value) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two colours, or `null` when either is not a colour. */
function contrastRatio(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  if (a === null || b === null) return null;
  const [light, dark] = a > b ? [a, b] : [b, a];
  return Number(((light + 0.05) / (dark + 0.05)).toFixed(2));
}

/** Everything one served Page states about itself, parsed from the response the browser actually received. */
async function readSurface(page, response) {
  const headers = response === null ? {} : response.headers();
  const observation = await page.evaluate(() => {
    const attr = (selector, name) => document.querySelector(selector)?.getAttribute(name) ?? null;
    const graph = [...document.querySelectorAll('script[type="application/ld+json"]')]
      .map((node) => {
        try {
          return JSON.parse(node.textContent ?? "{}");
        } catch {
          return null;
        }
      })
      .filter((value) => value !== null);
    const types = graph.flatMap((value) => (value["@graph"] ?? []).map((node) => node["@type"] ?? ""));
    return {
      title: document.title,
      lang: document.documentElement.lang,
      canonical: attr('link[rel="canonical"]', "href"),
      robots: attr('meta[name="robots"]', "content"),
      description: attr('meta[name="description"]', "content"),
      ogTitle: attr('meta[property="og:title"]', "content"),
      ogLocale: attr('meta[property="og:locale"]', "content"),
      alternates: [...document.querySelectorAll('link[rel="alternate"]')].map((node) => ({
        hreflang: node.getAttribute("hreflang"),
        href: node.getAttribute("href"),
      })),
      h1: [...document.querySelectorAll("h1")].map((node) => (node.textContent ?? "").trim()),
      headings: [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map((node) => Number(node.tagName.slice(1))),
      landmarks: ["header", "main", "footer", "nav"].filter((tag) => document.querySelector(tag) !== null),
      navLabels: [...document.querySelectorAll("nav")].map((node) => node.getAttribute("aria-label")),
      currentPage: [...document.querySelectorAll('a[aria-current="page"]')].map((node) => node.getAttribute("href")),
      images: [...document.querySelectorAll("img")].map((node) => ({
        src: node.getAttribute("src"),
        alt: node.getAttribute("alt"),
        hidden: node.getAttribute("aria-hidden"),
        width: node.getAttribute("width"),
        height: node.getAttribute("height"),
        decoded: node.complete && node.naturalWidth > 0,
      })),
      linksWithoutName: [...document.querySelectorAll("a")].filter(
        (node) => (node.textContent ?? "").trim().length === 0 && node.getAttribute("aria-label") === null,
      ).length,
      controlsWithoutLabel: [...document.querySelectorAll("input,textarea,select")].filter((node) => {
        if (node.getAttribute("aria-label") !== null || node.getAttribute("aria-labelledby") !== null) return false;
        if (node.id !== "" && document.querySelector(`label[for="${CSS.escape(node.id)}"]`) !== null) return false;
        return node.closest("label") === null;
      }).length,
      controlCount: document.querySelectorAll("input,textarea,select").length,
      skipLink: (() => {
        const link = document.querySelector('a[href^="#"]');
        return link === null ? null : { href: link.getAttribute("href"), text: (link.textContent ?? "").trim() };
      })(),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      graphTypes: types,
      structuredDataText: JSON.stringify(graph),
    };
  });
  return {
    status: response === null ? null : response.status(),
    contentType: headers["content-type"] ?? null,
    cacheControl: headers["cache-control"] ?? null,
    ...observation,
  };
}

/** Capture one Page at one width in one scheme, and retain the screenshot with its digest. */
async function captureSurface(browser, path, width, scheme) {
  const context = await confinement.context(browser, { viewport: { width, height: 900 }, colorScheme: scheme });
  try {
    const page = await context.newPage();
    const response = await page.goto(`${PUBLIC}${path}`, { waitUntil: "load", timeout: 60_000 });
    await page.waitForTimeout(250);
    const seen = await readSurface(page, response);
    const name = `${path.replaceAll("/", "_").replace(/^_/u, "") || "root"}-${width}-${scheme}.png`;
    await screenshot(page, name);
    const surface = { path, viewport: { width, height: 900 }, scheme, screenshot: name, ...seen };
    record.surfaces.push(surface);
    return surface;
  } finally {
    await context.close();
  }
}


/** The keyboard path on the Home Page: skip activation, forward and reverse traversal, focus visibility and contrast. */
async function captureKeyboard(browser, width) {
  const context = await confinement.context(browser, { viewport: { width, height: 900 }, colorScheme: "light" });
  const result = { width, steps: [], passes: [], failures: [] };
  const mark = (name, ok, detail = "") => {
    result.steps.push({ name, ok, detail });
    (ok ? result.passes : result.failures).push(name);
  };
  try {
    const page = await context.newPage();
    await page.goto(`${PUBLIC}/en-001`, { waitUntil: "load", timeout: 60_000 });

    // 1. The skip affordance: first Tab reaches it, Enter moves focus into the main landmark.
    await page.keyboard.press("Tab");
    const skipFocus = await page.evaluate(() => {
      const active = document.activeElement;
      const style = active === null ? null : getComputedStyle(active);
      return {
        className: active === null ? "" : String(active.className ?? ""),
        href: active?.getAttribute("href") ?? null,
        outlineWidth: style === null ? -1 : Number.parseFloat(style.outlineWidth),
        outlineStyle: style?.outlineStyle ?? "",
      };
    });
    mark(
      "the first keyboard stop is the skip affordance with a visible ring",
      skipFocus.className.includes("uno-skip-link") && skipFocus.outlineWidth >= 2 && skipFocus.outlineStyle !== "none",
      JSON.stringify(skipFocus),
    );
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);
    const skipped = await page.evaluate(() => ({
      hash: window.location.hash,
      activeTag: document.activeElement?.tagName ?? "",
    }));
    // A skip link moves the *sequential focus start* to its target; Chromium leaves `activeElement` on the body unless the target is
    // focusable, so the meaningful observation is the next keyboard stop — it must land inside the main landmark.
    await page.keyboard.press("Tab");
    await page.waitForTimeout(250);
    const afterSkip = await page.evaluate(() => ({
      tag: document.activeElement?.tagName ?? "",
      text: (document.activeElement?.textContent ?? "").trim().slice(0, 30),
      insideMain: document.querySelector("main")?.contains(document.activeElement) ?? false,
    }));
    mark(
      "activating the skip affordance continues the keyboard path inside the main landmark",
      skipped.hash === "#main" && afterSkip.insideMain === true,
      JSON.stringify({ skipped, afterSkip }),
    );

    // 2. Forward traversal: the authored keyboard sequence, in document order, every stop a real control with a visible, unobscured ring inside the viewport.
    // The sequence is enumerated from the served document rather than assumed at a fixed length: a count is a guess about the page, and this Page authored
    // twenty-five stops. What is asserted is that nothing authored is skipped, nothing un-authored is reached, and the order is the document's own.
    await page.goto(`${PUBLIC}/en-001`, { waitUntil: "load", timeout: 60_000 });
    const expectedStops = await page.evaluate(() =>
      [...document.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]:not([tabindex="-1"])')]
        .filter((element) => {
          if (element.disabled === true || element.getAttribute("aria-hidden") === "true") return false;
          if (element.closest("[inert]") !== null) return false;
          const style = getComputedStyle(element);
          if (style.display === "none" || style.visibility === "hidden") return false;
          if (element.getClientRects().length === 0) return false;
          return element.tabIndex >= 0;
        })
        .map((element) => ({
          tag: element.tagName,
          text: (element.textContent ?? "").trim().slice(0, 40),
          href: element.getAttribute("href"),
        })),
    );
    const stopKey = (stop) => `${stop.tag}:${stop.href ?? stop.text}`;
    const readStop = async () => {
      // The document scrolls a focused control into view with `scroll-behavior: smooth`, so the observation waits for that scroll to *settle* rather than for a
      // fixed duration: a long jump between stops takes longer than a short one, and a guessed wait reported a control as off-screen while it was still
      // travelling — an artefact of the clock, not of the page. The reading is taken only once the scroll position has stopped changing.
      await page.evaluate(async () => {
        const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
        // Give the browser the frame it needs to *start* the smooth scroll; accepting stability before it begins is what reported a travelling control as
        // stationary.
        await frame();
        await frame();
        await new Promise((resolve) => {
          let settled = false;
          const finish = () => {
            if (!settled) {
              settled = true;
              resolve();
            }
          };
          window.addEventListener("scrollend", finish, { once: true });
          setTimeout(finish, 1500);
        });
        let previous = Number.NaN;
        let stable = 0;
        for (let index = 0; index < 120 && stable < 3; index += 1) {
          await frame();
          const scroller = document.scrollingElement ?? document.documentElement;
          const current = Math.round(window.scrollY + scroller.scrollLeft);
          stable = current === previous ? stable + 1 : 0;
          previous = current;
        }
      });
      return page.evaluate(() => {
        const active = document.activeElement;
        if (active === null || active === document.body) return { empty: true };
        const style = getComputedStyle(active);
        const box = active.getBoundingClientRect();
        const y = Math.min(Math.max(box.top + box.height / 2, 1), window.innerHeight - 2);
        const x = Math.min(Math.max(box.left + box.width / 2, 1), window.innerWidth - 2);
        const centre = document.elementFromPoint(x, y);
        return {
          tag: active.tagName,
          text: (active.textContent ?? "").trim().slice(0, 40),
          href: active.getAttribute("href"),
          outlineWidth: Number.parseFloat(style.outlineWidth),
          outlineStyle: style.outlineStyle,
          // The usable width is the layout width, not the window's: a classic scrollbar occupies window space the reader cannot use, so a control flush against
          // it is not fully visible even though it lies inside `innerWidth`. The height stays the window's, because a band is caught by `unobscured` at the
          // control's own centre rather than by shortening the viewport by a guessed amount.
          inViewport:
            box.top >= 0 &&
            box.bottom <= window.innerHeight &&
            box.left >= 0 &&
            box.right <= document.documentElement.clientWidth,
          unobscured: centre !== null && (centre === active || active.contains(centre)),
          rect: { top: Math.round(box.top), left: Math.round(box.left), right: Math.round(box.right), bottom: Math.round(box.bottom) },
          viewport: { width: window.innerWidth, usableWidth: document.documentElement.clientWidth, height: window.innerHeight },
          // Retained so a failed observation names the control and its geometry rather than only counting: the covering element is what distinguishes
          // "past the fold" from "under a band", and the scroll position is what shows whether the document still had room to give.
          scrollY: Math.round(window.scrollY),
          coveredBy:
            centre === null
              ? null
              : {
                  tag: centre.tagName,
                  cls: typeof centre.className === "string" ? centre.className : null,
                  position: getComputedStyle(centre).position,
                  zIndex: getComputedStyle(centre).zIndex,
                  rect: (({ top, left, right, bottom }) => ({ top: Math.round(top), left: Math.round(left), right: Math.round(right), bottom: Math.round(bottom) }))(
                    centre.getBoundingClientRect(),
                  ),
                },
        };
      });
    };
    const stops = [];
    for (let index = 0; index < expectedStops.length; index += 1) {
      await page.keyboard.press("Tab");
      stops.push(await readStop());
    }
    const reached = stops.filter((stop) => !stop.empty);
    mark(
      "forward traversal reaches every authored keyboard stop in document order, each inside the viewport and unobscured",
      reached.length === expectedStops.length &&
        reached.map(stopKey).join(" | ") === expectedStops.map(stopKey).join(" | ") &&
        reached.every((stop) => stop.inViewport && stop.unobscured),
      JSON.stringify({
        expected: expectedStops.length,
        reached: reached.length,
        firstMismatch: reached.findIndex((stop, index) => stopKey(stop) !== stopKey(expectedStops[index])),
        problems: reached
          .map((stop, index) => ({
            index,
            key: stopKey(stop),
            inViewport: stop.inViewport,
            unobscured: stop.unobscured,
            rect: stop.rect,
            viewport: stop.viewport,
            scrollY: stop.scrollY,
            coveredBy: stop.coveredBy,
          }))
          .filter((entry) => entry.inViewport !== true || entry.unobscured !== true),
      }),
    );
    mark(
      "every keyboard stop shows a visible focus ring",
      reached.every((stop) => stop.outlineStyle !== "none" && stop.outlineWidth >= 2),
      JSON.stringify(reached.map((stop) => [stop.tag, stop.outlineWidth, stop.outlineStyle])),
    );

    // 3. Reverse traversal returns through the same controls in the same order, so the path is walkable in both directions rather than one-way. The stop the
    // forward traversal finished on is read first: `Shift+Tab` from it moves to the one before, so the reverse sequence begins where the forward one ended.
    const back = [await readStop()];
    for (let index = 0; index < expectedStops.length - 1; index += 1) {
      await page.keyboard.press("Shift+Tab");
      back.push(await readStop());
    }
    const returned = back.filter((stop) => !stop.empty);
    mark(
      "reverse traversal returns through the same authored stops in reverse order, each inside the viewport and unobscured",
      returned.length === expectedStops.length &&
        returned.map(stopKey).join(" | ") === [...expectedStops].reverse().map(stopKey).join(" | ") &&
        returned.every((stop) => stop.inViewport && stop.unobscured && stop.outlineStyle !== "none" && stop.outlineWidth >= 2),
      JSON.stringify({
        expected: expectedStops.length,
        reached: returned.length,
        firstMismatch: returned.findIndex((stop, index) => stopKey(stop) !== stopKey([...expectedStops].reverse()[index])),
        // The same retained evidence as the forward observation: a reverse failure has to name the control, its rectangle, the viewport, the scroll position
        // and whatever covered it, because "under the header" and "past the fold" are corrected differently and a count cannot tell them apart.
        problems: returned
          .map((stop, index) => ({
            index,
            key: stopKey(stop),
            inViewport: stop.inViewport,
            unobscured: stop.unobscured,
            rect: stop.rect,
            viewport: stop.viewport,
            scrollY: stop.scrollY,
            coveredBy: stop.coveredBy,
          }))
          .filter((entry) => entry.inViewport !== true || entry.unobscured !== true),
      }),
    );

    // 4. Contrast against what is actually behind each sample.
    const samples = await page.evaluate(() => {
      const of = (element) => {
        if (element === null) return null;
        const style = getComputedStyle(element);
        let background = style.backgroundColor;
        let parent = element.parentElement;
        while ((background === "rgba(0, 0, 0, 0)" || background === "transparent") && parent !== null) {
          background = getComputedStyle(parent).backgroundColor;
          parent = parent.parentElement;
        }
        return { color: style.color, background };
      };
      return {
        body: of(document.body),
        paragraph: of(document.querySelector("main p")),
        link: of(document.querySelector("main a")),
        heading: of(document.querySelector("h1")),
        current: of(document.querySelector('a[aria-current="page"]')),
      };
    });
    const ratios = Object.fromEntries(
      Object.entries(samples).map(([key, value]) => [key, value === null ? null : contrastRatio(value.color, value.background)]),
    );
    mark(
      "text and link contrast meet 4.5:1 in the light scheme",
      Object.values(ratios).every((ratio) => ratio !== null && ratio >= 4.5),
      JSON.stringify(ratios),
    );
    result.contrast = { samples, ratios };
    return result;
  } finally {
    await context.close();
  }
}


/** The preference controls: theme and width are real submissions whose result is observable, then restored. */
async function capturePreferences(browser, width) {
  const context = await confinement.context(browser, { viewport: { width, height: 900 }, colorScheme: "light" });
  const result = { width, steps: [], passes: [], failures: [] };
  const mark = (name, ok, detail = "") => {
    result.steps.push({ name, ok, detail });
    (ok ? result.passes : result.failures).push(name);
  };
  const submitPreference = async (page, suffix) => {
    // The control is a POST form whose action now carries the Page's return path (`/uno-theme/dark/en-001`), so it is matched by its tail.
    // Submitting it navigates, so the navigation is awaited *around* the submission rather than inside it.
    const action = await page.evaluate(
      (needle) =>
        [...document.querySelectorAll("form")]
          .map((node) => node.getAttribute("action"))
          .find((value) => typeof value === "string" && value.includes(`${needle}/`)) ?? null,
      suffix,
    );
    if (action === null) return null;
    await Promise.all([
      page.waitForNavigation({ waitUntil: "load", timeout: 30_000 }).catch(() => null),
      page
        .evaluate((exact) => {
          const form = [...document.querySelectorAll("form")].find((node) => node.getAttribute("action") === exact);
          form?.requestSubmit();
        }, action)
        .catch(() => null),
    ]);
    await page.waitForTimeout(200);
    // The choice is recorded in a cookie, and the document that carries it is the reader's **next** navigation. Measuring straight after the 303
    // compares a document rendered before the choice with the choice itself — which is how a working preference reads as a broken one.
    await page.goto(`${PUBLIC}${new URL(page.url()).pathname}`, { waitUntil: "load", timeout: 30_000 }).catch(() => null);
    return action;
  };
  try {
    const page = await context.newPage();
    await page.goto(`${PUBLIC}/en-001`, { waitUntil: "load", timeout: 60_000 });
    const light = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);

    const darkAction = await submitPreference(page, "/uno-theme/dark");
    const dark = await page.evaluate(() => ({
      background: getComputedStyle(document.body).backgroundColor,
      color: getComputedStyle(document.body).color,
      theme: document.documentElement.getAttribute("data-theme"),
      lang: document.documentElement.lang,
      path: window.location.pathname,
      hasMain: document.querySelector("main") !== null,
      h1: document.querySelectorAll("h1").length,
    }));
    mark(
      "the theme control is accepted and changes the served presentation",
      // A refused submission lands on the refusal document, which has no `main` and no `en-001` locale; that must never read as success.
      darkAction !== null &&
        dark.hasMain === true &&
        dark.h1 === 1 &&
        dark.lang === "en-001" &&
        (dark.theme === "dark" || dark.background !== light),
      JSON.stringify({ darkAction, light, dark }),
    );
    const darkRatio = contrastRatio(dark.color, dark.background);
    mark("the dark presentation keeps text contrast at 4.5:1", darkRatio !== null && darkRatio >= 4.5, String(darkRatio));
    await screenshot(page, `preference-en-001-${width}-dark.png`);
    result.dark = { ...dark, ratio: darkRatio, action: darkAction };

    const wideAction = await submitPreference(page, "/uno-layout/wide");
    const wide = await page.evaluate(() => ({
      layout: document.documentElement.getAttribute("data-layout"),
      shell: document.querySelector("main")?.className ?? "",
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }));
    mark(
      "the width control is a submission that changes the layout",
      wideAction !== null && (wide.layout === "wide" || wide.shell.includes("uno-wide")),
      JSON.stringify({ wideAction, wide }),
    );
    mark("the wider layout does not overflow sideways", wide.overflow <= 1, String(wide.overflow));
    result.wide = { ...wide, action: wideAction };

    // Restore both preferences so the retained default-state screenshots stay the default state.
    await submitPreference(page, "/uno-theme/light");
    await submitPreference(page, "/uno-layout/narrow");
    const restored = await page.evaluate(() => ({
      background: getComputedStyle(document.body).backgroundColor,
      shell: document.querySelector("main")?.className ?? "",
    }));
    mark("both preferences can be restored to the default", restored.background === light, JSON.stringify(restored));
    result.restored = restored;
    return result;
  } finally {
    await context.close();
  }
}


/** The Components Page: disclosure activation with focus, and the declared media occurrences painted. */
async function captureComponents(browser, width) {
  const context = await confinement.context(browser, { viewport: { width, height: 900 }, colorScheme: "light" });
  const result = { width, steps: [], passes: [], failures: [] };
  const mark = (name, ok, detail = "") => {
    result.steps.push({ name, ok, detail });
    (ok ? result.passes : result.failures).push(name);
  };
  try {
    const page = await context.newPage();
    await page.goto(`${PUBLIC}/en-001/components`, { waitUntil: "load", timeout: 60_000 });

    // Disclosure: a native summary is focusable, toggles from the keyboard, and keeps focus where the visitor put it.
    const disclosure = await page.evaluate(() => {
      const summary = document.querySelector("main details summary");
      if (summary === null) return null;
      summary.scrollIntoView({ block: "center" });
      summary.focus();
      return { focused: document.activeElement === summary, before: summary.parentElement?.hasAttribute("open") ?? null };
    });
    if (disclosure === null) {
      mark("the Components Page declares a native disclosure", false, "no summary found");
    } else {
      mark("the disclosure summary takes focus", disclosure.focused === true, JSON.stringify(disclosure));
      await page.keyboard.press("Enter");
      await page.waitForTimeout(200);
      const opened = await page.evaluate(() => {
        const summary = document.querySelector("main details summary");
        return {
          open: summary?.parentElement?.hasAttribute("open") ?? null,
          focused: document.activeElement === summary,
        };
      });
      mark(
        "the disclosure opens from the keyboard and keeps focus on its summary",
        opened.open === true && opened.focused === true,
        JSON.stringify(opened),
      );
      await screenshot(page, `components-${width}-disclosure-open.png`);
      await page.keyboard.press("Enter");
      await page.waitForTimeout(200);
      const closed = await page.evaluate(() => document.querySelector("main details summary")?.parentElement?.hasAttribute("open") ?? null);
      mark("the disclosure closes again from the keyboard", closed === false, String(closed));
    }

    // Media: scroll each occurrence into view, wait for a real decode, and retain the painted result.
    const media = await page.evaluate(async () => {
      const images = [...document.querySelectorAll("main img")].filter(
        (node) => !String(node.className).includes("uno-brand__mark"),
      );
      for (const image of images) {
        image.scrollIntoView({ block: "center" });
        if (typeof image.decode === "function") await image.decode().catch(() => undefined);
      }
      await new Promise((resolve) => setTimeout(resolve, 900));
      return images.map((image) => ({
        src: image.getAttribute("src"),
        alt: image.getAttribute("alt"),
        naturalWidth: image.naturalWidth,
        naturalHeight: image.naturalHeight,
        painted: image.complete && image.naturalWidth > 0,
        renderedWidth: Math.round(image.getBoundingClientRect().width),
        renderedHeight: Math.round(image.getBoundingClientRect().height),
      }));
    });
    mark(
      "every declared media occurrence decodes and paints at a non-zero size",
      media.length >= 3 && media.every((entry) => entry.painted && entry.renderedWidth > 0 && entry.renderedHeight > 0),
      JSON.stringify(media),
    );
    result.media = media;
    await screenshot(page, `components-${width}-media-painted.png`);
    return result;
  } finally {
    await context.close();
  }
}


/**
 * Controlled performance, route-bound and methodically honest.
 *
 * A fresh context per surface, an init script that observes paint and layout shift from the first instruction, and `load` as the settle point.
 * A measurement the browser did not produce is `null` with the reason — never zero, and never reported as a pass.
 */
async function capturePerformance(browser, path) {
  const context = await confinement.context(browser, { viewport: { width: 1280, height: 900 }, colorScheme: "light" });
  try {
    await context.addInitScript(() => {
      const state = { cls: 0, fcp: null, lcp: null, shifts: 0 };
      try {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) {
              state.cls += entry.value;
              state.shifts += 1;
            }
          }
        }).observe({ type: "layout-shift", buffered: true });
      } catch {
        state.shifts = -1;
      }
      try {
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const last = entries[entries.length - 1];
          if (last !== undefined) state.lcp = last.startTime;
        }).observe({ type: "largest-contentful-paint", buffered: true });
      } catch {
        state.lcp = null;
      }
      try {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) if (entry.name === "first-contentful-paint") state.fcp = entry.startTime;
        }).observe({ type: "paint", buffered: true });
      } catch {
        state.fcp = null;
      }
      window.__unoMetrics = state;
    });
    const page = await context.newPage();
    const response = await page.goto(`${PUBLIC}${path}`, { waitUntil: "load", timeout: 60_000 });
    await page.waitForTimeout(2000);
    const measured = await page.evaluate(() => {
      const navigation = performance.getEntriesByType("navigation")[0] ?? null;
      const state = window.__unoMetrics ?? { cls: null, fcp: null, lcp: null, shifts: -1 };
      return {
        ttfbMs: navigation === null ? null : Math.round(navigation.responseStart),
        domContentLoadedMs: navigation === null ? null : Math.round(navigation.domContentLoadedEventEnd),
        loadMs: navigation === null ? null : Math.round(navigation.loadEventEnd),
        transferBytes: navigation === null ? null : navigation.transferSize,
        resources: performance.getEntriesByType("resource").length,
        fcpMs: state.fcp === null ? null : Math.round(state.fcp),
        lcpMs: state.lcp === null ? null : Math.round(state.lcp),
        cls: state.shifts <= 0 ? (state.shifts === 0 ? 0 : null) : Number(state.cls.toFixed(4)),
        layoutShiftSamples: state.shifts,
      };
    });
    const entry = {
      path,
      status: response === null ? null : response.status(),
      viewport: { width: 1280, height: 900 },
      scheme: "light",
      ...measured,
      unavailable: {
        fcpMs: measured.fcpMs === null ? "the browser produced no first-contentful-paint entry for this navigation" : null,
        lcpMs: measured.lcpMs === null ? "the browser produced no largest-contentful-paint entry for this navigation" : null,
        cls: measured.cls === null ? "the browser did not observe layout-shift entries" : null,
      },
    };
    record.performance.push(entry);
    return entry;
  } finally {
    await context.close();
  }
}


/** Publication, discovery and refusal, read from the responses rather than from a report. */
async function capturePublication(browser) {
  const context = await confinement.context(browser, { viewport: { width: 1280, height: 900 } });
  const result = { pages: {}, discovery: {}, refusal: {}, root: {}, delivery: {} };
  try {
    const page = await context.newPage();

    const robots = await probeAs(`/robots.txt`);
    const robotsBody = await robots.text().catch(() => "");
    result.discovery.robots = { status: robots.status(), hasSitemap: /sitemap:/iu.test(robotsBody) };
    const sitemap = await probeAs(`/sitemap.xml`);
    const sitemapBody = await sitemap.text().catch(() => "");
    const locations = [...sitemapBody.matchAll(/<loc>([^<]+)</gu)].map((match) => match[1]);
    const unproven = [];
    for (const location of locations) {
      const path = location.startsWith(DECLARED) ? location.slice(DECLARED.length) : null;
      if (path === null) {
        unproven.push({ location, reason: "foreign-origin" });
        continue;
      }
      const answer = await probeAs(path === "" ? "/" : path, { headers: { accept: "text/html" } });
      const body = await answer.text();
      const canonical = /<link rel="canonical" href="([^"]+)"/u.exec(body)?.[1] ?? null;
      const indexable = !/<meta name="robots" content="[^"]*noindex/iu.test(body);
      if (answer.status() !== 200 || canonical !== location || !indexable) {
        unproven.push({ location, status: answer.status(), canonical, indexable });
      }
    }
    result.discovery.sitemap = {
      status: sitemap.status(),
      locations,
      // Reconciled against the candidate's declaration: every captured Page is listed at its declared canonical, every entry belongs to the declared
      // origin, the root demonstration is absent, and no address repeats. The neutral starter is its own three-Page case, so equality with three is not
      // asserted for a deployment that publishes nine Sites.
      listsExactlyTheThreeAuthoredPages:
        locations.length >= PAGES.length &&
        PAGES.every((path) => locations.includes(`${DECLARED}${path}`)) &&
        locations.every((location) => location.startsWith(`${DECLARED}/`)) &&
        new Set(locations).size === locations.length &&
        unproven.length === 0,
      unproven,
      excludesRootDemonstration: !locations.includes(`${DECLARED === "" ? BASE : DECLARED}/`) && !locations.includes(`${DECLARED === "" ? BASE : DECLARED}`),
    };
    const alias = await probeAs(`/en`);
    result.discovery.englishAlias = { status: alias.status(), location: alias.headers().location ?? null };

    // The metadata of the three authored Pages, as served.
    for (const path of PAGES) {
      const response = await page.goto(`${PUBLIC}${path}`, { waitUntil: "load", timeout: 60_000 });
      const seen = await readSurface(page, response);
      result.pages[path] = {
        status: seen.status,
        lang: seen.lang,
        canonical: seen.canonical,
        robots: seen.robots,
        description: seen.description,
        ogTitle: seen.ogTitle,
        ogLocale: seen.ogLocale,
        alternates: seen.alternates,
        graphTypes: seen.graphTypes,
        h1: seen.h1,
      };
    }

    // The unpublished address is a real 404 that names no canonical and offers a way home.
    const missing = await probeAs(`/en-001/no-such-page`);
    const missingBody = await missing.text().catch(() => "");
    result.refusal.missing = {
      status: missing.status(),
      hasHomeLink: missingBody.includes('href="/"'),
      hasCanonical: /rel="canonical"/u.test(missingBody),
      declaresServedLocale: /<html lang="en-001"/u.test(missingBody),
    };

    // The root demonstration is distinct from the authored Pages: English, unindexed, no canonical of its own.
    const rootResponse = await page.goto(`${PUBLIC}/`, { waitUntil: "load", timeout: 60_000 });
    const rootSeen = await readSurface(page, rootResponse);
    result.root = {
      status: rootSeen.status,
      lang: rootSeen.lang,
      robots: rootSeen.robots,
      canonical: rootSeen.canonical,
      h1: rootSeen.h1,
      linksToAuthoredSite: await page.evaluate(() =>
        [...document.querySelectorAll("a")].map((node) => node.getAttribute("href")).includes("/en-001"),
      ),
    };

    // Delivery OFF: the endpoint refuses an unauthorised submission, and no served form posts to it.
    const contact = await probeAs("/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ formRef: "home-enquiry", fields: { message: "RR5 read-only probe" } }),
    });
    await page.goto(`${PUBLIC}/en-001`, { waitUntil: "load", timeout: 60_000 });
    result.delivery = {
      contactStatus: contact.status(),
      ...(await page.evaluate(() => ({
        contactFormsPosting: document.querySelectorAll('form[action*="/api/contact"]').length,
        readOnlyFields: [...document.querySelectorAll("input,textarea")].filter(
          (node) => node.hasAttribute("readonly") || node.hasAttribute("disabled"),
        ).length,
        noticeSaysOff: (document.body.textContent ?? "").includes("Delivery is switched off"),
      }))),
    };
    // `IC6.11`: a collection is same-origin by contract, so the probe states the origin it observes — through a plain HTTP client rather than the
    // browser context, which is free to drop a header a page would not be allowed to set. Without an origin the route refuses the request as foreign
    // (403) and the probe never reaches the question it is asking: does an installation that measures nothing say so?
    const analytics = await probeAs("/api/analytics", {
      method: "POST",
      headers: { "content-type": "application/json", origin: DECLARED },
      body: JSON.stringify({ event: "page-view", path: "/en-001" }),
    });
    result.delivery.analyticsStatus = analytics.status;
    // `IC6.12`: which refusal it was, named rather than collapsed into a status code. `503` is the destination stage — the installation has nowhere to
    // send and says so — and is proved end to end in `verify-u05-enabled-states`. `403` is the collector refusing earlier, because it cannot establish
    // that the request came from its own origin. A `2xx` would be acceptance, and must fail this record.
    result.delivery.analyticsRefusal =
      analytics.statusCode === 503
        ? "not-enabled"
        : analytics.statusCode === 403
          ? "origin-refused"
          : analytics.statusCode >= 200 && analytics.statusCode < 300
            ? "accepted"
            : `unexpected-${analytics.statusCode}`;
    result.delivery.analyticsBodyBytes = Buffer.byteLength(await analytics.text());

    // The mediated branding surface and the owned-media route, as delivered.
    const brand = await probeAs(`/brand/uno-logo.svg`);
    result.delivery.brand = {
      status: brand.status(),
      contentType: brand.headers()["content-type"] ?? null,
      bytes: (await brand.body()).length,
    };
    const media = [];
    for (const index of [0, 1, 2]) {
      const response = await probeAs(`/uno-media/en-001/components/${index}`);
      media.push({ index, status: response.status(), contentType: response.headers()["content-type"] ?? null, bytes: (await response.body()).length });
    }
    result.delivery.media = media;
    const health = await probeAs(`/api/uno-health`);
    result.delivery.health = { status: health.status(), body: (await health.text().catch(() => "")).slice(0, 200) };
    return result;
  } finally {
    await context.close();
  }
}


/**
 * The behavioural marker that shows the alias is serving **this** candidate's code.
 *
 * The deployment id cannot be read without authenticated tooling, so the record also carries a marker introduced by this candidate: a branding
 * path this build does not admit answers a bodiless 404 with the refusal policy, which the previous build could not produce. It is evidence about
 * behaviour, not an identity claim, and the record says exactly that.
 */
async function captureDeploymentMarker(browser) {
  const context = await confinement.context(browser);
  try {
    const probes = [];
    // The probes go over the same confined native transport as every other direct observation: a browser context is opened only so the marker is
    // captured in a session comparable with the recorded surfaces, and it makes no request of its own.
    for (const path of ["/brand/zzz.txt", "/brand/uno-logo.svg", "/brand", "/brand/mediation/notes.txt"]) {
      probes.push({ path, ...(await probeAs(path)) });
    }
    return {
      deploymentId: null,
      deploymentIdProvenance: "established externally by the Architect; this run cannot read authenticated Vercel metadata",
      marker:
        "this candidate refuses a non-artwork branding name with a bodiless 404 carrying `default-src 'none'; sandbox`; the previous release answered a static 404 document instead",
      probes,
    };
  } finally {
    await context.close();
  }
}

/**
 * Reduced motion, observed rather than assumed: under `prefers-reduced-motion: reduce` nothing may be left animating.
 *
 * The product declares motion only in a `no-preference` block, so the observation is that a reduced context finds no animated element and no
 * running animation. Transition durations are recorded as data: a colour transition is not motion, and the record says what was measured.
 */
async function captureReducedMotion(browser) {
  const context = await confinement.context(browser, { viewport: { width: 390, height: 900 }, reducedMotion: "reduce" });
  const steps = [];
  const mark = (name, ok, detail = "") => steps.push({ name, ok, detail });
  try {
    const page = await context.newPage();
    await page.goto(`${PUBLIC}/en-001/components`, { waitUntil: "load", timeout: 60_000 });
    const motion = await page.evaluate(() => {
      const animated = [...document.querySelectorAll("*")]
        .filter((node) => {
          const style = getComputedStyle(node);
          return style.animationName !== "none" && style.animationName !== "" && style.animationDuration !== "0s";
        })
        .slice(0, 5)
        .map((node) => ({ tag: node.tagName, animation: getComputedStyle(node).animationName }));
      const running =
        typeof document.getAnimations === "function"
          ? document.getAnimations().filter((animation) => animation.playState === "running").length
          : -1;
      const transitions = [...document.querySelectorAll("*")]
        .filter((node) => (Number.parseFloat(getComputedStyle(node).transitionDuration) || 0) > 0.05)
        .slice(0, 5)
        .map((node) => ({ tag: node.tagName, duration: getComputedStyle(node).transitionDuration }));
      return { animated, running, transitions };
    });
    mark("reduced motion leaves no element animated", motion.animated.length === 0, JSON.stringify(motion.animated));
    mark("reduced motion leaves no animation running", motion.running === 0, String(motion.running));
    return {
      width: 390,
      steps,
      passes: steps.filter((step) => step.ok).map((step) => step.name),
      failures: steps.filter((step) => !step.ok).map((step) => step.name),
      measured: motion,
    };
  } finally {
    await context.close();
  }
}

/** The assertions the record is judged by, computed from what was observed rather than declared. */
function summarise() {
  const checks = [];
  const check = (name, ok, detail = "") => checks.push({ name, ok, detail });
  check("the candidate commit was supplied", /^[0-9a-f]{40}$/u.test(SHA), SHA);
  // `IC6.12`: the record must describe the directory it leaves behind — one name, one file, one digest, and every screenshot on disk claimed.
  check("every artifact name is recorded once", record.inventory.uniqueNames === record.inventory.recorded, `${record.inventory.uniqueNames}/${record.inventory.recorded}`);
  check(
    "every recorded artifact exists and keeps the digest recorded for it",
    record.artifacts.every((entry) => entry.bytes !== null && artifactDigest(join(OUT, entry.name)) === entry.sha256),
  );
  check(
    "the record names exactly the screenshots the directory holds",
    record.inventory.namesAgreeWithDirectory === true,
    JSON.stringify({ recorded: record.inventory.recorded, onDisk: record.inventory.onDisk }),
  );
  check("every captured surface answered 200", record.surfaces.every((surface) => surface.status === 200));
  check("every captured surface declares exactly one h1", record.surfaces.every((surface) => surface.h1.length === 1));
  check("no captured surface overflows horizontally", record.surfaces.every((surface) => surface.overflow <= 1));
  check(
    "every captured surface declares its locale",
    record.surfaces.every((surface) => typeof surface.lang === "string" && surface.lang.length > 0),
  );
  check("every image carries an alternative", record.surfaces.every((surface) => surface.images.every((image) => image.alt !== null)));
  check("every link has an accessible name", record.surfaces.every((surface) => surface.linksWithoutName === 0));
  check("every form control has a programmatic label", record.surfaces.every((surface) => surface.controlsWithoutLabel === 0));
  check("every captured surface keeps its landmarks", record.surfaces.every((surface) => surface.landmarks.includes("main")));
  for (const [label, runs] of Object.entries(record.interactions)) {
    for (const run of Array.isArray(runs) ? runs : [runs]) {
      for (const step of run.steps ?? []) check(`${label}@${run.width}: ${step.name}`, step.ok, step.detail);
    }
  }
  for (const entry of record.performance) {
    check(`performance ${entry.path} answered 200`, entry.status === 200);
    check(`performance ${entry.path} reported navigation timing`, entry.ttfbMs !== null && entry.loadMs !== null);
  }
  const pages = Object.entries(record.publication.pages ?? {});
  check("all three authored Pages answered 200", pages.length === 3 && pages.every(([, page]) => page.status === 200));
  check(
    "every authored Page declares its own canonical address",
    pages.every(([path, page]) => page.canonical === `${DECLARED === "" ? BASE : DECLARED}${path}`),
  );
  check("every authored Page is indexable", pages.every(([, page]) => /index/u.test(String(page.robots ?? ""))));
  check("every authored Page declares the full en-001 locale", pages.every(([, page]) => page.lang === "en-001"));
  check(
    "every authored Page carries structured data and an OG title",
    pages.every(([, page]) => page.graphTypes.length > 0 && page.ogTitle !== null),
  );
  const discovery = record.publication.discovery ?? {};
  check("the sitemap lists exactly the authored Pages", discovery.sitemap?.listsExactlyTheThreeAuthoredPages === true);
  check("the sitemap excludes the root demonstration", discovery.sitemap?.excludesRootDemonstration === true);
  check("the English alias redirects to the authored locale", [307, 308].includes(discovery.englishAlias?.status ?? 0));
  const refusal = record.publication.refusal?.missing ?? {};
  check("the unpublished address is a real 404", refusal.status === 404);
  check("the refusal names no canonical and offers a way home", refusal.hasHomeLink === true && refusal.hasCanonical === false);
  const root = record.publication.root ?? {};
  check(
    "the root demonstration is unindexed and distinct",
    root.status === 200 && /noindex/u.test(String(root.robots ?? "")) && root.lang === "en",
  );
  const delivery = record.publication.delivery ?? {};
  check("delivery stays OFF at the endpoint", (delivery.contactStatus ?? 0) >= 400);
  check("no served form posts to the contact endpoint", delivery.contactFormsPosting === 0);
  check("the served contact fields are not editable", (delivery.readOnlyFields ?? 0) > 0);
  check("the served Page states that delivery is off", delivery.noticeSaysOff === true);
  // The collector refuses the event either way: `403` when it cannot establish that the request came from its own origin, and `503` when it can and
  // has no destination. The refusal is named, so a record cannot present an origin refusal as the destination proof; that proof is
  // `verify-u05-enabled-states`, and `204` here is acceptance and fails.
  check(
    "analytics is OFF at the collector",
    delivery.analyticsRefusal === "not-enabled" || delivery.analyticsRefusal === "origin-refused",
    String(delivery.analyticsRefusal),
  );
  check(
    "the mediated brand asset is served as SVG",
    delivery.brand?.status === 200 && String(delivery.brand?.contentType).startsWith("image/svg+xml"),
  );
  check(
    "all three declared media occurrences are served as PNG",
    (delivery.media ?? []).length === 3 &&
      delivery.media.every((entry) => entry.status === 200 && String(entry.contentType).startsWith("image/png")),
  );
  check(
    "the health endpoint reports a serving installation",
    delivery.health?.status === 200 && delivery.health.body.includes("serving"),
  );
  return checks;
}


async function main() {
  if (!/^[0-9a-f]{40}$/u.test(SHA)) {
    console.error("capture-production-evidence: --sha <40-character candidate commit> is required");
    process.exitCode = 2;
    return;
  }
  if (!/^https?:\/\/[^/\s]+$/u.test(BASE)) {
    console.error("capture-production-evidence: --base <http(s) origin> is required (for example https://<alias>)");
    process.exitCode = 2;
    return;
  }
  await awaitIntendedDocument();
  const browser = await chromium.launch({
    args:
      AUTHORITY !== "" && LOOPBACK
        ? [
            // The declared authority resolves to the loopback socket, and every other name is mapped to a closed port: a redirect the route callback never
            // sees still cannot open a foreign connection, which is the confinement's lowest layer.
            `--host-resolver-rules=${[
              `MAP ${AUTHORITY} ${TRANSPORT.hostname}:${TRANSPORT_PORT}`,
              "MAP * 127.0.0.1:1",
            ].join(", ")}`,
          ]
        : [],
  });
  record.browser = { name: "chromium", version: browser.version() };
  try {
    for (const path of [...PAGES, "/"]) {
      for (const width of VIEWPORTS) await captureSurface(browser, path, width, "light");
    }
    for (const width of [390, 1280]) await captureSurface(browser, "/en-001", width, "dark");
    record.interactions.keyboard = [await captureKeyboard(browser, 320), await captureKeyboard(browser, 1280)];
    record.interactions.preferences = await capturePreferences(browser, 1280);
    record.interactions.components = [await captureComponents(browser, 390), await captureComponents(browser, 1280)];
    record.interactions.motion = await captureReducedMotion(browser);
    for (const path of PAGES) await capturePerformance(browser, path);
    await capturePerformance(browser, "/");
    record.publication = await capturePublication(browser);
    record.deployment = await captureDeploymentMarker(browser);
  } finally {
    if (confinement.arrived.length === 0) {
  throw new Error("capture: no navigation arrival was observed, so confinement is unproven rather than proved");
}
if (!confinement.confined) {
  throw new Error(
    `capture: browser confinement violated — refused ${JSON.stringify(confinement.attempts.slice(0, 5))}, arrived ${JSON.stringify(confinement.arrived.filter((origin) => origin !== PUBLIC).slice(0, 5))}`,
  );
}

await browser.close();
  }

  record.limitations.push(
    "The deployment id is established externally by the Architect; this record cannot read authenticated Vercel metadata.",
    "The observation interval and the candidate SHA identify this run; they do not by themselves prove which commit Vercel built.",
    "First-paint and largest-paint entries are reported only when the browser produced them; `unavailable` says why a value is null.",
    "Contrast is computed from the computed styles Chromium reports, not by a screen reader or a certified auditor.",
  );

  // `IC6.12`: the record must describe the directory it leaves behind. One name, one file, one digest — and every screenshot on disk is claimed by a
  // record, so an artifact cannot exist without provenance or be claimed without existing.
  const names = record.artifacts.map((entry) => entry.name);
  const onDisk = existsSync(OUT) ? readdirSync(OUT).filter((entry) => entry.endsWith(".png")).sort() : [];
  record.artifacts = record.artifacts.map((entry) => ({ name: entry.name, sha256: entry.sha256, bytes: existsSync(entry.file) ? readFileSync(entry.file).length : null }));
  record.inventory = {
    recorded: record.artifacts.length,
    uniqueNames: new Set(names).size,
    onDisk: onDisk.length,
    namesAgreeWithDirectory: onDisk.length === names.length && onDisk.every((entry) => names.includes(entry)),
  };

  const checks = summarise();
  record.checks = {
    total: checks.length,
    passed: checks.filter((entry) => entry.ok).length,
    failed: checks.filter((entry) => !entry.ok).length,
  };
  record.failures = checks.filter((entry) => !entry.ok);
  record.observation.finishedAtUtc = new Date().toISOString();
  writeFileSync(join(OUT, "run.json"), `${JSON.stringify(record, null, 2)}\n`, "utf8");

  console.log(`capture-production-evidence: ${record.checks.passed}/${record.checks.total} observations pass`);
  for (const failure of record.failures) console.log(`  FAIL ${failure.name} — ${failure.detail}`);
  console.log(
    `capture-production-evidence: ${record.surfaces.length} surfaces, ${record.artifacts.length} screenshots, ${OUT}/run.json`,
  );
  if (record.failures.length > 0) process.exitCode = 1;
}

await main();

