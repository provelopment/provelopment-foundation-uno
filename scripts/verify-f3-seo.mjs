/**
 * Foundation Uno — the SEO proof over the real Page (`F3`).
 *
 * WHAT THIS IS. One deterministic gate that drives a real production build over real HTTP and checks what a search engine and a social
 * network would actually receive: the document title and description, the canonical URL, the locale alternates and `x-default`, the robots
 * intent, the OpenGraph and Twitter cards, the generated social image and its real pixel dimensions, an authored image served from the owned
 * media route, and the structured-data graph parsed as a crawler would parse it.
 *
 * NEGATIVE CASES ARE THE POINT. An unlisted Page must advertise no card at all; an unknown Page path, an unbound authority and a
 * non-image selection must be refused rather than answered with a Home fallback; a description authored for another locale must never
 * appear; and a hostile authored title must not be able to leave the `<script>` element that carries the graph.
 *
 * IT RESTORES EVERYTHING. Each fixture — a swapped content file, a swapped Site configuration — is written, exercised and put back
 * byte-for-byte in an unconditional `finally`, with a digest per file. Nothing here reaches a network: only the local server is contacted.
 */
import { registerHooks } from "node:module";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { createServer } from "node:net";
import { join, resolve } from "node:path";

import { resolve as resolveTypeScript } from "./uno-typescript-resolve.mjs";

registerHooks({ resolve: resolveTypeScript });

const ROOT = resolve(import.meta.dirname, "..");
const HOST = "127.0.0.1";
const CANONICAL_HOST = "uno-starter.example";
const HOME_EN = join(ROOT, "deployment", "efs", "content", "home.en-001.json");
const COMPONENTS_EN = join(ROOT, "deployment", "efs", "content", "components.en-001.json");
const SITE_CONFIG = join(ROOT, "deployment", "site.config.json");
const READY_TIMEOUT_MS = 90_000;
const REQUEST_TIMEOUT_MS = 30_000;

const report = { passed: 0, failed: 0, lines: [] };
function check(label, condition, detail = "") {
  if (condition) {
    report.passed += 1;
    report.lines.push(`  ok   ${label}`);
    return;
  }
  report.failed += 1;
  const line = `  FAIL ${label}${detail === "" ? "" : ` — ${detail}`}`;
  report.lines.push(line);
  // Streamed as it happens: this gate prints its report once, at the end, so a crash or a kill used to hide every failure it had already
  // found — which is exactly how the missing authored card looked like a crash rather than an assertion.
  process.stdout.write(`${line}\n`);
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

/** Read one repository file as text. */
const read = (path) => readFileSync(path, "utf8");

/** Write one fixture and remember how to put the original back. */
function install(path, bytes) {
  const original = readFileSync(path);
  writeFileSync(path, bytes);
  return () => writeFileSync(path, original);
}

/**
 * The logical value of one `<meta>` tag, by `name` or `property`.
 *
 * The five HTML entities a serializer emits are decoded, because the question is what the value *says*, not which bytes carry it. An
 * attribute is only "broken open" if the decoded value is not the authored text.
 */
function meta(html, attribute, key) {
  const pattern = new RegExp(`<meta ${attribute}="${key.replaceAll(".", "\\.")}" content="([^"]*)"`, "u");
  const raw = html.match(pattern)?.[1];
  if (raw === undefined) return null;
  return raw
    .replaceAll("&quot;", '"')
    .replaceAll("&#x27;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
}

/** Every JSON-LD graph on one document, parsed the way a crawler parses it. */
function jsonLdGraphs(html) {
  const graphs = [];
  for (const [, payload] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gu)) {
    graphs.push(JSON.parse(payload));
  }
  return graphs;
}

/** The width and height a PNG announces in its IHDR chunk, or `null` when the bytes are not a PNG. */
function pngSize(bytes) {
  if (bytes.length < 24) return null;
  if (bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") return null;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}


/** Fetch one path as the canonical authority serves it. */
/**
 * One request through the trusted fixture edge.
 *
 * `fetch` cannot set `Host` — the Fetch specification forbids it and the runtime drops it silently — so a fixture that only set that header
 * was really asking the loopback socket who it was, and the boundary answered 404 for every Page. This sends the authority the declaration
 * binds, exactly as the edge does: `Host` with the forwarded pair that names the scheme.
 */
function getAsCanonical(base, path, host = CANONICAL_HOST) {
  const target = new URL(`${base}${path}`);
  return new Promise((done, fail) => {
    const call = httpRequest(
      {
        host: "127.0.0.1",
        port: target.port,
        path: `${target.pathname}${target.search}`,
        method: "GET",
        headers: { host, "x-forwarded-host": host, "x-forwarded-proto": "https" },
        timeout: REQUEST_TIMEOUT_MS,
      },
      (response) => {
        const chunks = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("end", () => {
          const bytes = Buffer.concat(chunks);
          done({
            status: response.statusCode ?? 0,
            headers: { get: (name) => response.headers[String(name).toLowerCase()] ?? null },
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

async function main() {
  const homeDigest = digest(HOME_EN);
  const componentsDigest = digest(COMPONENTS_EN);
  const configDigest = digest(SITE_CONFIG);
  const port = await freePort();
  const server = await startServer(port);
  try {
    // ---- 1. The published Page, served on its own canonical authority.
    const page = await getAsCanonical(server.base, "/en-001");
    const html = await page.text();
    check("F3_PAGE the Page serves", page.status === 200, String(page.status));

    const title = html.match(/<title>([^<]*)<\/title>/u)?.[1] ?? null;
    check("F3_PAGE the title names the Page and the Site once", title === "Foundation Uno", String(title));
    check(
      "F3_PAGE the description is the Page's own",
      meta(html, "name", "description") === "A neutral sample of one Entity, one selected Site and three published Pages.",
      String(meta(html, "name", "description")),
    );
    const canonical = html.match(/<link rel="canonical" href="([^"]*)"/u)?.[1] ?? null;
    check("F3_PAGE the canonical is the planned one", canonical === "https://uno-starter.example/en-001", String(canonical));
    check(
      "F3_PAGE the Page is indexable on its own authority",
      meta(html, "name", "robots")?.startsWith("index") === true,
      String(meta(html, "name", "robots")),
    );
    const alternates = [...html.matchAll(/<link[^>]*rel="alternate"[^>]*>/giu)].map(([tag]) => tag);
    check(
      "F3_PAGE the alternate names this Page's locale",
      alternates.some((tag) => /hreflang="en-001"/iu.test(tag) && tag.includes("https://uno-starter.example/en-001")),
      alternates.join(" | "),
    );
    check(
      "F3_PAGE x-default is advertised with the alternates",
      alternates.some((tag) => /hreflang="x-default"/iu.test(tag)),
      alternates.join(" | "),
    );

    // ---- 2. The OpenGraph and Twitter cards state the same Page.
    check("F3_CARD og:type is a website card", meta(html, "property", "og:type") === "website");
    check("F3_CARD og:url is the canonical URL", meta(html, "property", "og:url") === canonical);
    check("F3_CARD og:title is the Page title", meta(html, "property", "og:title") === "Foundation Uno");
    check(
      "F3_CARD og:site_name is the Site title the header already displays",
      meta(html, "property", "og:site_name") === "Foundation Uno",
      String(meta(html, "property", "og:site_name")),
    );
    check("F3_CARD og:locale spells the authored tag", meta(html, "property", "og:locale") === "en_001");
    const ogImage = meta(html, "property", "og:image");
    check(
      "F3_CARD og:image is an absolute URL on this authority",
      ogImage === "https://uno-starter.example/og/en-001",
      String(ogImage),
    );
    check("F3_CARD og:image:width is declared", meta(html, "property", "og:image:width") === "1200");
    check("F3_CARD og:image:height is declared", meta(html, "property", "og:image:height") === "630");
    check(
      "F3_CARD the image alt text describes the card",
      // `F4`: the card names the Site once when the Site title *is* the Page title, so it never reads "X: X".
      meta(html, "property", "og:image:alt") === "Foundation Uno (en-001)",
      String(meta(html, "property", "og:image:alt")),
    );
    check(
      "F3_CARD twitter:card is a large card with an image",
      meta(html, "name", "twitter:card") === "summary_large_image",
      String(meta(html, "name", "twitter:card")),
    );
    check("F3_CARD twitter:image is the same card", meta(html, "name", "twitter:image") === ogImage);

    // ---- 3. The generated card is a real PNG of the size the metadata declares.
    const card = await getAsCanonical(server.base, "/og/en-001");
    const cardBytes = Buffer.from(await card.arrayBuffer());
    check("F3_IMAGE the generated card serves", card.status === 200, String(card.status));
    check(
      "F3_IMAGE the generated card is a PNG",
      card.headers.get("content-type") === "image/png",
      String(card.headers.get("content-type")),
    );
    check(
      "F3_IMAGE the generated card announces 1200 by 630",
      JSON.stringify(pngSize(cardBytes)) === '{"width":1200,"height":630}',
      JSON.stringify(pngSize(cardBytes)),
    );

    // ---- 4. The structured-data graph, parsed the way a crawler parses it.
    const graphs = jsonLdGraphs(html);
    check("F3_DATA the Page carries exactly one graph", graphs.length === 1, String(graphs.length));
    const graph = graphs[0];
    check("F3_DATA the graph declares the schema.org context", graph?.["@context"] === "https://schema.org");
    const nodes = Array.isArray(graph?.["@graph"]) ? graph["@graph"] : [];
    const byType = (type) => nodes.find((node) => node["@type"] === type);
    check("F3_DATA the graph states a WebSite", byType("WebSite") !== undefined);
    check("F3_DATA the graph states a WebPage", byType("WebPage") !== undefined);
    check("F3_DATA the graph states its publisher", byType("Organization") !== undefined);
    check(
      "F3_DATA the WebPage belongs to the WebSite",
      JSON.stringify(byType("WebPage")?.["isPartOf"]) === '{"@id":"https://uno-starter.example/#website"}',
      JSON.stringify(byType("WebPage")?.["isPartOf"]),
    );
    check(
      "F3_DATA the Organization is named from the Site title",
      byType("Organization")?.["name"] === "Foundation Uno",
      String(byType("Organization")?.["name"]),
    );
    check(
      "F3_DATA the telephone is the fact the owner granted to this surface",
      byType("Organization")?.["telephone"] === "+41441234567",
      String(byType("Organization")?.["telephone"]),
    );
    check(
      "F3_DATA the mailbox is the fact the owner granted to this surface",
      byType("Organization")?.["email"] === "hello@example.com",
      String(byType("Organization")?.["email"]),
    );
    check(
      "F3_DATA the address is the place's international form for this locale",
      JSON.stringify(byType("Organization")?.["address"]) ===
        JSON.stringify({
          "@type": "PostalAddress",
          streetAddress: "Sample Street 1",
          addressLocality: "Example City",
          addressRegion: "Example Region",
          postalCode: "0000",
          addressCountry: "Switzerland",
        }),
      JSON.stringify(byType("Organization")?.["address"]),
    );
    check(
      "F3_DATA the coordinates are the authored ones",
      JSON.stringify(byType("Organization")?.["geo"]) ===
        JSON.stringify({ "@type": "GeoCoordinates", latitude: 47.3742, longitude: 8.5387 }),
      JSON.stringify(byType("Organization")?.["geo"]),
    );
    // `F6`: this installation authored no business section, so its graph states no business claim. That is a statement about *this* declaration, not
    // a prohibition on the vocabulary: `verify-f5-presentation.mjs` proves the authorized case (`LocalBusiness`, opening hours, a closure, `sameAs`,
    // and the Site's own `logo`) from a declaration that granted `structuredData`, and proves that the same declaration without the grant publishes
    // none of it. The keys below are the ones an *unauthorized* graph must never carry, and `priceRange`/`aggregateRating` have no authoring path at all.
    check("F3_DATA the publisher is the generic Organization when no classification was authored", byType("Organization")?.["@type"] === "Organization", String(byType("Organization")?.["@type"]));
    for (const forbidden of [
      "LocalBusiness",
      "openingHoursSpecification",
      "specialOpeningHoursSpecification",
      "priceRange",
      "aggregateRating",
      "sameAs",
    ]) {
      check(`F3_DATA an unauthorized graph carries no ${forbidden}`, !html.includes(forbidden));
    }

    // ---- 5. Discovery stays consistent with the metadata.
    const sitemap = await (await getAsCanonical(server.base, "/sitemap.xml")).text();
    check(
      "F3_DISCOVERY the sitemap lists the canonical Page",
      sitemap.includes("<loc>https://uno-starter.example/en-001</loc>"),
    );
    check("F3_DISCOVERY no card URL appears in the sitemap", !sitemap.includes("/og/"));
    const robots = await (await getAsCanonical(server.base, "/robots.txt")).text();
    check("F3_DISCOVERY robots.txt advertises the sitemap", robots.includes("sitemap.xml"));
    check("F3_DISCOVERY robots.txt disallows no card", !robots.includes("/og"));

    // ---- 6. Refusals: no card for an address that is not a public Page, on this authority or any other.
    for (const [label, path] of [
      ["an unpublished path", "/og/en-001/nowhere"],
      ["the bare prefix", "/og"],
    ]) {
      const refused = await getAsCanonical(server.base, path);
      check(`F3_REFUSAL ${label} is not a card`, refused.status === 404, String(refused.status));
      check(`F3_REFUSAL ${label} is not an image`, refused.headers.get("content-type") !== "image/png");
    }
    // A card exists exactly when the Page it describes exists. Asserting a fixed status for an unusual authority would encode the
    // resolver's host policy here instead of reading it, so the two are compared.
    const [otherPage, otherCard] = await Promise.all([
      getAsCanonical(server.base, "/en-001", "unbound.example"),
      getAsCanonical(server.base, "/og/en-001", "unbound.example"),
    ]);
    check(
      "F3_REFUSAL an authority that serves no Page serves no card",
      (otherPage.status === 200) === (otherCard.status === 200),
      `page ${otherPage.status} / card ${otherCard.status}`,
    );
    check(
      "F3_REFUSAL the card never names another Site",
      otherCard.status !== 200 || !(await otherCard.text()).includes("unbound.example"),
    );

    // ---- 7. An authored image: the Page selects one of its own owned assets, and the card states its real dimensions.
    const commitHome = JSON.parse(read(HOME_EN));
    const plate = Buffer.from(readFileSync(join(ROOT, "deployment", "efs", "capsule", "e_7a3knkx60eacyhca7a0cr1k6e1", "foundation", "main", "wo078-family-plate.png")));
    const plateSize = pngSize(plate);
    const authoredHome = {
      ...commitHome,
      openGraphImage: "f3-plate",
      sections: [
        ...commitHome.sections,
        {
          id: "f3-plate",
          module: "media.image",
          props: { asset: { zone: "page", path: "wo078-family-plate.png" }, alt: "An authored preview plate." },
        },
      ],
    };
    const restoreHome = install(HOME_EN, `${JSON.stringify(authoredHome, null, 2)}\n`);
    try {
      const authored = await getAsCanonical(server.base, "/en-001");
      const authoredHtml = await authored.text();
      check("F3_AUTHORED the Page with a selected image serves", authored.status === 200, String(authored.status));
      const authoredImage = meta(authoredHtml, "property", "og:image");
      check(
        "F3_AUTHORED og:image is the Page's own owned asset, not a generated card",
        authoredImage !== null && authoredImage.startsWith("https://uno-starter.example/uno-media/en-001/"),
        String(authoredImage),
      );
      check(
        "F3_AUTHORED og:image:alt is the authored alternative text",
        meta(authoredHtml, "property", "og:image:alt") === "An authored preview plate.",
        String(meta(authoredHtml, "property", "og:image:alt")),
      );
      check(
        "F3_AUTHORED the declared width is the asset's real width",
        meta(authoredHtml, "property", "og:image:width") === String(plateSize?.width),
        `${meta(authoredHtml, "property", "og:image:width")} vs ${plateSize?.width}`,
      );
      check(
        "F3_AUTHORED the declared height is the asset's real height",
        meta(authoredHtml, "property", "og:image:height") === String(plateSize?.height),
        `${meta(authoredHtml, "property", "og:image:height")} vs ${plateSize?.height}`,
      );
      // A card that was not advertised is a finding, not a reason to throw: the two byte assertions below still report, and they report
      // truthfully — nothing was served, so nothing matched.
      const served =
        authoredImage === null
          ? { status: 0, arrayBuffer: async () => new ArrayBuffer(0) }
          : await getAsCanonical(server.base, authoredImage.replace("https://uno-starter.example", ""));
      const servedBytes = Buffer.from(await served.arrayBuffer());
      check("F3_AUTHORED the asset serves from the media route", served.status === 200, String(served.status));
      check(
        "F3_AUTHORED the served bytes are the authored file",
        servedBytes.equals(plate),
        `${servedBytes.length} vs ${plate.length}`,
      );
    } finally {
      restoreHome();
    }

    // ---- 8. A refusal: a selection that names a module which is not an image does not publish the Page at all.
    const badHome = { ...commitHome, openGraphImage: "nowhere" };
    const restoreBad = install(HOME_EN, `${JSON.stringify(badHome, null, 2)}\n`);
    try {
      const refused = await getAsCanonical(server.base, "/en-001");
      check("F3_REFUSAL a selection naming no section refuses the Page", refused.status === 404, String(refused.status));
    } finally {
      restoreBad();
    }

    // ---- 9. An unlisted Page: published, served, and deliberately without a card.
    const commitComponents = JSON.parse(read(COMPONENTS_EN));
    const restoreComponents = install(
      COMPONENTS_EN,
      `${JSON.stringify({ ...commitComponents, visibility: "unlisted" }, null, 2)}\n`,
    );
    try {
      const unlisted = await getAsCanonical(server.base, "/en-001/components");
      const unlistedHtml = await unlisted.text();
      check("F3_UNLISTED the Page still serves", unlisted.status === 200, String(unlisted.status));
      check(
        "F3_UNLISTED the Page is not indexed",
        meta(unlistedHtml, "name", "robots")?.includes("noindex") === true,
        String(meta(unlistedHtml, "name", "robots")),
      );
      check(
        "F3_UNLISTED no card image is advertised",
        meta(unlistedHtml, "property", "og:image") === null,
        String(meta(unlistedHtml, "property", "og:image")),
      );
      check(
        "F3_UNLISTED the Twitter card drops to a plain summary",
        meta(unlistedHtml, "name", "twitter:card") === "summary",
        String(meta(unlistedHtml, "name", "twitter:card")),
      );
      const unlistedCard = await getAsCanonical(server.base, "/og/en-001/components");
      check("F3_UNLISTED no generated card exists for it", unlistedCard.status === 404, String(unlistedCard.status));
    } finally {
      restoreComponents();
    }

    // ---- 10. Locale isolation: a description authored for another locale never appears on this one.
    const german = "Ein deutschsprachiger Beschrieb, der hier nicht erscheinen darf.";
    const config = JSON.parse(read(SITE_CONFIG));
    const withGerman = {
      ...config,
      sites: config.sites.map((site) => ({
        ...site,
        seo: { ...site.seo, descriptions: { ...site.seo.descriptions, "de-CH": german } },
      })),
    };
    const restoreConfig = install(SITE_CONFIG, `${JSON.stringify(withGerman, null, 2)}\n`);
    try {
      const served = await getAsCanonical(server.base, "/en-001");
      const servedHtml = await served.text();
      check("F3_LOCALE the Page with a foreign description serves", served.status === 200, String(served.status));
      check("F3_LOCALE the German description never appears", !servedHtml.includes(german));
      check(
        "F3_LOCALE the English description is the one used",
        meta(servedHtml, "name", "description") === "A neutral sample of one Entity, one selected Site and three published Pages.",
        String(meta(servedHtml, "name", "description")),
      );
    } finally {
      restoreConfig();
    }

    // ---- 11. Hostile authored values.
    //
    // The document contract refuses markup in authored metadata at the boundary, so the first thing to prove is that the *refusal* is the
    // behaviour rather than an escape that happened to work. The second is that a value the validator accepts — one carrying the characters
    // that matter inside an HTML attribute and inside JSON — still cannot leave its element.
    const restoreHostile = install(
      HOME_EN,
      `${JSON.stringify({ ...commitHome, title: "Home", description: "</script><script>alert(1)</script>" }, null, 2)}\n`,
    );
    try {
      const refused = await getAsCanonical(server.base, "/en-001");
      const refusedHtml = await refused.text();
      check("F3_HOSTILE a description carrying markup refuses the Page", refused.status === 404, String(refused.status));
      check("F3_HOSTILE the refusal carries no script", !refusedHtml.includes("<script>alert(1)"));
    } finally {
      restoreHostile();
    }

    const quoted = 'A "quoted" & annotated claim';
    const restoreQuoted = install(
      HOME_EN,
      `${JSON.stringify({ ...commitHome, title: "Home", description: quoted }, null, 2)}\n`,
    );
    try {
      const served = await getAsCanonical(server.base, "/en-001");
      const servedHtml = await served.text();
      check("F3_HOSTILE a description with quotes and ampersands serves", served.status === 200, String(served.status));
      check(
        "F3_HOSTILE the meta description is attribute-escaped and intact",
        meta(servedHtml, "name", "description") === quoted,
        String(meta(servedHtml, "name", "description")),
      );
      check("F3_HOSTILE the attribute is not broken open", !servedHtml.includes('content="A "quoted"'));
      const graphs = jsonLdGraphs(servedHtml);
      check("F3_HOSTILE the graph parses", graphs.length === 1, String(graphs.length));
      const webpage = graphs[0]?.["@graph"]?.find((node) => node["@type"] === "WebPage");
      check(
        "F3_HOSTILE the graph carries the authored text unchanged",
        webpage?.description === quoted,
        String(webpage?.description),
      );
    } finally {
      restoreQuoted();
    }

    // ---- 12. Every fixture is back, byte for byte.
    check("F3_RESTORE the Home document is byte-identical", digest(HOME_EN) === homeDigest, digest(HOME_EN));
    check("F3_RESTORE the components document is byte-identical", digest(COMPONENTS_EN) === componentsDigest);
    check("F3_RESTORE the Site configuration is byte-identical", digest(SITE_CONFIG) === configDigest);

  } finally {
    server.stop();
  }
  process.stdout.write(`\n${report.lines.join("\n")}\n`);
  process.stdout.write(`\nverify-f3-seo: ${report.passed} passed, ${report.failed} failed\n`);
  return report.failed === 0 ? 0 : 1;
}

process.exitCode = await main();
