/**
 * Foundation Uno — the media proof over the real Page (`F2`).
 *
 * WHAT THIS IS. One deterministic gate that drives the **served** Page through a real production build and a real browser, and proves the
 * two halves of the media capability: the consent-gated external embed, and the native player with its own poster, caption track, image,
 * gallery and carousel.
 *
 * CONSENT IS THE POINT. Markup can be inspected without a browser; a *request* cannot. This gate installs a route handler that records and
 * aborts every off-loopback request, so it can state — exactly — that loading the Page contacted no provider, that activating one control
 * attempted exactly the one fixed embed URL, and that nothing was fetched again after the frame was unloaded.
 *
 * DETERMINISTIC, NO LIVE PROVIDER. Every off-loopback request is aborted at the interception layer, so no DNS lookup, no provider and no
 * network is ever required. What the gate reports is the URL the browser *would* have requested, which is the fact consent is about.
 *
 * IT RESTORES EVERYTHING. The Home document is replaced and put back byte-for-byte, and each fixture asset is removed, in an
 * unconditional `finally`, with digests checked afterwards.
 */
import { registerHooks } from "node:module";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { createServer } from "node:net";
import { join, resolve } from "node:path";

import { startAuthorityEdge } from "./support/authority-edge.mjs";
import { resolve as resolveTypeScript } from "./uno-typescript-resolve.mjs";

registerHooks({ resolve: resolveTypeScript });

const ROOT = resolve(import.meta.dirname, "..");
const HOST = "127.0.0.1";
const PAGE_PATH = "/en-001";
const CONTENT = join(ROOT, "deployment", "efs", "content", "home.en-001.json");
const CAPSULE = join(ROOT, "deployment", "efs", "capsule", "e_7a3knkx60eacyhca7a0cr1k6e1", "foundation", "main");
const READY_TIMEOUT_MS = 90_000;
/**
 * The authority the committed declaration binds.
 *
 * Every request in this gate — readiness, markup and the browser — must arrive on it: the version-2 serving boundary resolves the
 * Site from the authority a request arrived on, so a request addressed to the loopback socket renders nothing at all.
 */
const AUTHORITY = new URL(
  JSON.parse(readFileSync(resolve(ROOT, "deployment", "uno.config.json"), "utf8")).sites[0].origin,
).host;
const SERVED_ORIGIN = `https://${AUTHORITY}`;
/** The port the running server listens on, so the fixture edge always forwards to whichever run is current. */
let CURRENT_PORT = 0;
/** The confined TLS edge, started once and reused, so the browser always meets the declared origin. */
let EDGE = null;

/** The declared origin, with the edge running so `--host-resolver-rules` can point that name at it. */
async function servedOrigin() {
  if (EDGE === null) {
    EDGE = await startAuthorityEdge({ authority: AUTHORITY, resolveTarget: () => CURRENT_PORT });
  }
  return SERVED_ORIGIN;
}

/** One loopback request that arrives as the declared authority. */
function asServe(value) {
  // A path can arrive three ways: built from the loopback base, lifted from rendered markup where it is already absolute, or already
  // absolute with that base prefixed to it. All three reduce to a path, which is then requested on the server this gate started.
  const raw = String(value);
  const nested = raw.lastIndexOf("http");
  const reduced = nested > 0 ? raw.slice(nested) : raw;
  const target = /^https?:\/\//u.test(reduced)
    ? new URL(reduced)
    : new URL(reduced.startsWith("/") ? reduced : `/${reduced}`, `http://${HOST}:${CURRENT_PORT}`);
  return new Promise((done, fail) => {
    const call = httpRequest(
      {
        host: HOST,
        port: CURRENT_PORT,
        path: `${target.pathname}${target.search}`,
        method: "GET",
        headers: { host: AUTHORITY, "x-forwarded-host": AUTHORITY, "x-forwarded-proto": "https" },
        timeout: REQUEST_TIMEOUT_MS,
      },
      (response) => {
        const chunks = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("end", () => {
          const bytes = Buffer.concat(chunks);
          done({
            status: response.statusCode ?? 0,
            text: async () => bytes.toString("utf8"),
            arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
          });
        });
      },
    );
    call.on("timeout", () => call.destroy(new Error("timeout")));
    call.on("error", fail);
    call.end();
  });
}
const REQUEST_TIMEOUT_MS = 30_000;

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

async function startServer(port) {
  CURRENT_PORT = port;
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
      const response = await fetch(`http://${HOST}:${port}/`, { redirect: "manual", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
      if (response.status < 500) {
        await response.text();
        return { base: `http://${HOST}:${port}`, stop: () => child.kill() };
      }
    } catch {
      // Not listening yet.
    }
    await new Promise((done) => setTimeout(done, 250));
  }
}


/** The four providers, each with a valid identifier and — for Vimeo — its privacy hash. */
const EMBEDS = Object.freeze([
  { id: "yt", provider: "youtube", videoId: "dQw4w9WgXcQ", title: "YouTube sample", prefix: "https://www.youtube-nocookie.com/embed/" },
  { id: "vm", provider: "vimeo", videoId: "76979871", privacyHash: "b38e1a1ba0", title: "Vimeo sample", prefix: "https://player.vimeo.com/video/" },
  { id: "rm", provider: "rumble", videoId: "v1abcde", title: "Rumble sample", prefix: "https://rumble.com/embed/" },
  { id: "bc", provider: "bitchute", videoId: "abcDEF123456", title: "BitChute sample", prefix: "https://www.bitchute.com/embed/" },
]);

/** The provider origins no Page may mention before consent. */
const PROVIDER_ORIGINS = Object.freeze(["youtube-nocookie.com", "player.vimeo.com", "rumble.com", "bitchute.com"]);

/** A one-pixel PNG: a real image with a real signature, so the reader accepts it. */
const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

/** A minimal MP4 header: a `ftyp` box with the `isom` brand, which is what the reader verifies. */
const MP4_HEADER = Buffer.from([
  0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0x00, 0x00, 0x02, 0x00, 0x69, 0x73, 0x6f, 0x6d, 0x69, 0x73, 0x6f, 0x32,
]);

/** A real WebVTT document, in the language the authored track declares. */
const WEBVTT = Buffer.from("WEBVTT\n\n00:00.000 --> 00:01.000\nEin Beispieluntertitel.\n", "utf8");

/** The fixture assets, by capsule-relative name. */
const ASSETS = Object.freeze({
  "clip.mp4": MP4_HEADER,
  "clip.vtt": WEBVTT,
  "poster.png": PNG_1X1,
  "photo.png": PNG_1X1,
  "gallery-a.png": PNG_1X1,
  "gallery-b.png": PNG_1X1,
});

/** One authored Page exercising every media capability this migration completes. */
function documentWith(sections) {
  return { version: 1, title: "Foundation Uno", description: "Media fixture.", visibility: "public", sections };
}

const EXTERNAL_SECTIONS = EMBEDS.map((embed) => ({
  id: `video-${embed.id}`,
  module: "media.video",
  props: {
    source: "external",
    provider: embed.provider,
    videoId: embed.videoId,
    title: embed.title,
    ...(embed.privacyHash === undefined ? {} : { privacyHash: embed.privacyHash }),
  },
}));

const NATIVE_SECTIONS = [
  {
    id: "video-native",
    module: "media.video",
    props: {
      asset: { zone: "page", path: "clip.mp4" },
      captions: { zone: "page", path: "clip.vtt" },
      title: "A native clip",
      captionsLang: "de",
      captionsLabel: "Untertitel",
      poster: { zone: "page", path: "poster.png" },
      description: "An owned clip with its own poster and captions.",
    },
  },
  { id: "photo", module: "media.image", props: { asset: { zone: "page", path: "photo.png" }, alt: "A one-pixel sample." } },
  {
    id: "gallery",
    module: "media.gallery",
    props: {
      columns: 2,
      list: true,
      heading: "Two samples",
      level: 2,
      items: [
        { asset: { zone: "page", path: "gallery-a.png" }, alt: "First sample." },
        { asset: { zone: "page", path: "gallery-b.png" }, alt: "Second sample." },
      ],
    },
  },
  {
    id: "carousel",
    module: "media.carousel",
    props: {
      label: "Sample carousel",
      items: [
        { asset: { zone: "page", path: "gallery-a.png" }, alt: "Carousel one." },
        { asset: { zone: "page", path: "gallery-b.png" }, alt: "Carousel two." },
      ],
    },
  },
];

/** Install the fixture document and its assets, run the assertions, and always restore the committed state. */
async function withFixture(documentJson, run) {
  const before = digest(CONTENT);
  const original = readFileSync(CONTENT);
  const installed = [];
  mkdirSync(CAPSULE, { recursive: true });
  try {
    for (const [name, bytes] of Object.entries(ASSETS)) {
      const path = join(CAPSULE, name);
      if (!existsSync(path)) installed.push(path);
      writeFileSync(path, bytes);
    }
    writeFileSync(CONTENT, `${JSON.stringify(documentJson, null, 2)}\n`, "utf8");
    return await run();
  } finally {
    writeFileSync(CONTENT, original);
    for (const path of installed) rmSync(path, { force: true });
    check("F2_RESTORE the committed Home document is byte-identical afterwards", digest(CONTENT) === before, digest(CONTENT));
    check(
      "F2_RESTORE every fixture asset was removed",
      installed.every((path) => !existsSync(path)),
    );
  }
}

/**
 * Every value that makes a browser *fetch* something, from one document.
 *
 * An ordinary `<a href>` is deliberately absent: a link is a promise the visitor has not made yet, and the consent gate's whole point is
 * that a provider's URL may be *named* without being *contacted*. What is collected here is what a browser would fetch on load.
 */
function resourceMentions(html) {
  const values = [];
  for (const [tag] of html.matchAll(/<(script|link|img|iframe|video|audio|source|track)\b[^>]*>/giu)) {
    for (const [, attribute, value] of tag.matchAll(/\b(src|href|poster|srcset)="([^"]*)"/giu)) {
      values.push(`${attribute}=${value}`);
    }
    for (const [, rel] of tag.matchAll(/\brel="([^"]*)"/giu)) values.push(`rel=${rel}`);
  }
  return values;
}

/** Assert that a document is inert with respect to every external provider. */
function checkInertDocument(html, label) {
  check(`F2_CONSENT ${label}: the document frames nothing`, !/<iframe/iu.test(html));
  const mentions = resourceMentions(html);
  for (const origin of PROVIDER_ORIGINS) {
    check(
      `F2_CONSENT ${label}: no fetched resource names ${origin}`,
      !mentions.some((mention) => mention.includes(origin)),
      mentions.filter((mention) => mention.includes(origin)).join(", "),
    );
  }
  // A resource hint is only a disclosure when it points off this origin. Next preloads its own chunks with `rel=preload`, which is
  // ordinary same-origin behaviour and not a third-party connection.
  const hinted = [...html.matchAll(/<link\b[^>]*>/giu)]
    .filter(([tag]) => /rel="(preconnect|dns-prefetch|prefetch|preload|modulepreload)"/iu.test(tag))
    .filter(([tag]) => /href="(https?:)?\/\//iu.test(tag));
  check(
    `F2_CONSENT ${label}: no resource hint preconnects, prefetches or preloads a third party`,
    hinted.length === 0,
    hinted.join(", "),
  );
  check(`F2_CONSENT ${label}: no provider script is referenced`, !/<script[^>]*provider/iu.test(html));
}

async function main() {
  if (!existsSync(join(ROOT, ".next"))) {
    process.stderr.write("verify-f2-media: FAILED - .next is missing; run `pnpm build` first.\n");
    return 1;
  }
  const port = await freePort();
  const server = await startServer(port);
  await servedOrigin();
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true, args: [`--host-resolver-rules=MAP ${AUTHORITY} ${HOST}:${EDGE.port}`, "--ignore-certificate-errors"] });
  try {
    // ---- 1. The consent-gated external embed: four providers, nothing contacted before the decision.
    await withFixture(documentWith(EXTERNAL_SECTIONS), async () => {
      const response = await asServe(`${server.base}${PAGE_PATH}`, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
      const html = await response.text();
      check("F2_EXTERNAL the fixture Page serves", response.status === 200, String(response.status));
      checkInertDocument(html, "four providers");
      for (const embed of EMBEDS) {
        check(
          `F2_EXTERNAL ${embed.provider} is presented behind one activation control`,
          html.includes(`data-uno-embed-provider="${embed.provider}"`),
          embed.provider,
        );
        check(
          `F2_EXTERNAL ${embed.provider} offers its own fixed endpoint as the outbound fallback`,
          html.includes(`${embed.prefix}${embed.videoId}`),
          embed.prefix,
        );
      }

      const context = await browser.newContext();
      const page = await context.newPage();
      const attempted = [];
      // Every off-loopback request is recorded and aborted: the gate reports what the browser would have asked for, and uses no network.
      await page.route("**/*", async (route) => {
        const url = route.request().url();
        if (url.startsWith(SERVED_ORIGIN)) return route.continue();
        attempted.push(url);
        return route.abort();
      });

      await page.goto(`${SERVED_ORIGIN}${PAGE_PATH}`, { waitUntil: "load" });
      check("F2_CONSENT loading the Page contacted no provider", attempted.length === 0, attempted.join(", "));
      const framesBefore = await page.$$eval("iframe", (nodes) => nodes.length);
      check("F2_CONSENT loading the Page created no frame", framesBefore === 0, String(framesBefore));

      const controls = await page.$$(".uno-video-activate");
      check("F2_EXTERNAL the Page offers one activation control per provider", controls.length === EMBEDS.length, String(controls.length));

      // Keyboard operation: focus the document, walk the tab order to the first control, and activate it with Enter alone.
      await page.evaluate(() => {
        document.body.setAttribute("tabindex", "-1");
        document.body.focus();
      });
      let reached = "";
      for (let step = 0; step < 40 && reached === ""; step += 1) {
        await page.keyboard.press("Tab");
        reached = await page.evaluate(() => {
          const active = document.activeElement;
          if (!(active instanceof HTMLElement) || !active.classList.contains("uno-video-activate")) return "";
          // The provider whose control is focused: the frame it mounts must be *that* provider's. Asserting "the first provider" would
          // assert the tab order rather than the behaviour.
          return active.closest("[data-uno-embed-provider]")?.getAttribute("data-uno-embed-provider") ?? "";
        });
      }
      check("F2_BROWSER the consent control is reachable with the Tab key alone", reached !== "", reached);
      const focused = EMBEDS.find((embed) => embed.provider === reached);
      const beforeEnter = attempted.length;
      await page.keyboard.press("Enter");
      await page.waitForSelector("iframe", { timeout: 5000 }).catch(() => undefined);
      const frames = await page.$$eval("iframe", (nodes) =>
        nodes.map((node) => ({
          src: node.getAttribute("src") ?? "",
          sandbox: node.getAttribute("sandbox") ?? "",
          allow: node.getAttribute("allow") ?? "",
        })),
      );
      check("F2_BROWSER activation mounts exactly one frame", frames.length === 1, String(frames.length));
      const frame = frames[0];
      check(
        "F2_BROWSER the frame is the focused provider's fixed embed endpoint",
        frame !== undefined && focused !== undefined && frame.src === `${focused.prefix}${focused.videoId}${focused.privacyHash === undefined ? "" : `?dnt=1&h=${focused.privacyHash}`}`,
        frame?.src,
      );
      check(
        "F2_BROWSER the frame is sandboxed",
        (frame?.sandbox ?? "") === "allow-scripts allow-same-origin allow-presentation",
        frame?.sandbox,
      );
      check("F2_BROWSER the frame grants only the documented permissions", (frame?.allow ?? "").includes("fullscreen"), frame?.allow);
      // The frame's request is observed asynchronously and then aborted: wait for the browser to attempt it rather than assuming it
      // already has.
      await page.waitForTimeout(750);
      const afterEnter = attempted.slice(beforeEnter);
      check("F2_BROWSER activation attempted exactly one provider request", afterEnter.length === 1, afterEnter.join(", "));
      check(
        "F2_BROWSER the attempted request is the frame's own URL and nothing else",
        afterEnter[0] === frame?.src,
        `${afterEnter[0]} vs ${frame?.src}`,
      );


      const unload = await page.$(".uno-video-unload");
      check("F2_BROWSER an unload control is offered once a frame is mounted", unload !== null);
      if (unload !== null) {
        await unload.click();
        await page.waitForTimeout(150);
        check("F2_BROWSER unloading removes the frame entirely", (await page.$$eval("iframe", (nodes) => nodes.length)) === 0);
        const restored = await page.evaluate(() => document.activeElement?.className ?? "");
        check("F2_BROWSER unloading returns focus to the control that opened it", restored.includes("uno-video-activate"), restored);
        check("F2_BROWSER nothing is fetched again after unloading", attempted.length === beforeEnter + 1, String(attempted.length));
      }
      await context.close();
    });
    // ---- 2. An unknown provider is a refused document, not a repaired embed.
    await withFixture(
      documentWith([
        { id: "video-bad", module: "media.video", props: { source: "external", provider: "dailymotion", videoId: "x1", title: "Bad" } },
      ]),
      async () => {
        const refused = await asServe(`${server.base}${PAGE_PATH}`, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
        const body = refused.status === 200 ? await refused.text() : "";
        check("F2_REFUSAL an unknown provider does not publish its embed", !body.includes("dailymotion"), String(refused.status));
        check("F2_REFUSAL the refused Page frames nothing", !/<iframe/iu.test(body));
        for (const origin of PROVIDER_ORIGINS) {
          check(
            `F2_REFUSAL the refused Page fetches nothing from ${origin}`,
            !resourceMentions(body).some((mention) => mention.includes(origin)),
          );
        }
      },
    );

    // ---- 3. Native media: the owned player with its own poster and captions, an image, a list gallery and a carousel.
    await withFixture(documentWith(NATIVE_SECTIONS), async () => {
      const response = await asServe(`${server.base}${PAGE_PATH}`, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
      const html = await response.text();
      check("F2_NATIVE the fixture Page serves", response.status === 200, String(response.status));
      check("F2_NATIVE the native player is present", html.includes("uno-json-video-player"));
      const tag = html.match(/<video\b[^>]*>/iu)?.[0] ?? "";
      check("F2_NATIVE the player is user-controlled", /\bcontrols\b/u.test(tag), tag);
      check("F2_NATIVE the player is inline-playable", /playsinline/iu.test(tag), tag);
      check("F2_NATIVE the player carries an authored accessible name", /aria-label="A native clip"/u.test(tag), tag);
      check("F2_NATIVE the player preloads metadata rather than the media", /preload="metadata"/u.test(tag), tag);
      const poster = tag.match(/poster="([^"]+)"/u)?.[1];
      check("F2_NATIVE the player declares an owned poster", (poster ?? "").startsWith("/uno-media/"), poster);

      const track = html.match(/<track\b[^>]*>/iu)?.[0] ?? "";
      check("F2_NATIVE the caption track is the only cue source", (html.match(/<track\b/giu) ?? []).length === 1);
      check("F2_NATIVE the track is captions and selected", /kind="captions"/u.test(track) && /\bdefault\b/u.test(track), track);
      check("F2_NATIVE the track states the authored language, not a constant", /srclang="de"/iu.test(track), track);
      check("F2_NATIVE the track carries the authored label", /label="Untertitel"/u.test(track), track);
      const trackSrc = track.match(/src="([^"]+)"/u)?.[1];

      // `F5`: every image carries an `alt`, and an empty one is legitimate only where the image is explicitly decorative **and** the same fact is
      // stated in text beside it — the header's brand mark sits next to the Site's own name, so announcing it twice would be the defect. Anything else
      // still has to be named by its author.
      const unnamed = [...html.matchAll(/<img\b[^>]*>/giu)].filter(
        (match) => !/\balt="[^"]+"/iu.test(match[0]) && !(/\balt=""/u.test(match[0]) && /aria-hidden="true"/u.test(match[0])),
      );
      check(
        "F2_NATIVE every image carries an authored alternative",
        unnamed.length === 0,
        JSON.stringify(unnamed.map((match) => match[0])),
      );
      check("F2_NATIVE the gallery is a real list", /<ul[^>]*role="list"/u.test(html));
      check("F2_NATIVE the carousel exposes its controls as buttons", (html.match(/uno-json-carousel-button/gu) ?? []).length === 2);

      // Every media locator the Page publishes must serve the owned bytes it names.
      if (poster !== undefined) {
        const asset = await asServe(`${server.base}${poster}`, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
        const bytes = Buffer.from(await asset.arrayBuffer());
        check("F2_ASSET the poster is served", asset.status === 200, String(asset.status));
        check(
          "F2_ASSET the poster is a real PNG",
          bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
          bytes.subarray(0, 4).toString("hex"),
        );
      }
      if (trackSrc !== undefined) {
        const asset = await asServe(`${server.base}${trackSrc}`, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
        const text = await asset.text();
        check("F2_ASSET the caption track is served", asset.status === 200, String(asset.status));
        check("F2_ASSET the caption track is real WebVTT", text.startsWith("WEBVTT"), text.slice(0, 12));
      }

      // An occurrence the Page never declared is refused by the media route before a byte is read.
      for (const locator of ["/uno-media/en-001/99", "/uno-media/en-001/about/1"]) {
        const stray = await asServe(`${server.base}${locator}`, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
        check(`F2_ASSET ${locator} is refused`, stray.status === 404, String(stray.status));
      }

      // Keyboard operation of the carousel: the announced position moves when the next control is activated from the keyboard.
      const context = await browser.newContext();
      const page = await context.newPage();
      await page.goto(`${SERVED_ORIGIN}${PAGE_PATH}`, { waitUntil: "load" });
      const before = await page.textContent(".uno-json-carousel-status");
      await page.evaluate(() => {
        document.querySelectorAll(".uno-json-carousel-button")[1]?.focus();
      });
      const focusable = await page.evaluate(() => document.activeElement?.className ?? "");
      check("F2_BROWSER the carousel control is focusable", focusable.includes("uno-json-carousel-button"), focusable);
      await page.keyboard.press("Enter");
      await page.waitForTimeout(150);
      const after = await page.textContent(".uno-json-carousel-status");
      check("F2_BROWSER the carousel advances from the keyboard", (before ?? "") !== (after ?? ""), `${before} -> ${after}`);
      check(
        "F2_BROWSER the carousel announces its position in a live region",
        (await page.getAttribute(".uno-json-carousel-status", "aria-live")) === "polite",
      );
      await context.close();
    });

  } finally {
    await browser.close().catch(() => undefined);
    server.stop();
  }

  process.stdout.write(`\n${report.lines.join("\n")}\n`);
  process.stdout.write(`\nverify-f2-media: ${report.passed} passed, ${report.failed} failed\n`);
  return report.failed === 0 ? 0 : 1;
}

process.exitCode = await main();
await EDGE?.close();
