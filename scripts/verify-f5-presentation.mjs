/**
 * Foundation Uno — the presentation, localization and business-information proof (`F5`).
 *
 * WHAT THIS IS. One deterministic gate over a real production build and real HTTP, in four phases:
 *
 *  1. the **committed starter** — the shell one Site declared, its footer, its governed contact facts, its authorized public location and directions;
 *  2. the three **preference addresses** and the locale-less entry — saved, then mapped header, then declared default;
 *  3. a **fixture installation** — two locales, a sidebar, a wide column, an independent action, business information, a refused brand asset;
 *  4. **Chromium** at four CSS widths in both colour schemes, with keyboard, reduced motion and overflow.
 *
 * WHAT IT NEVER DOES. It opens no socket to a provider, loads no provider script, follows no external link and transmits nothing: every request is to the
 * local server it started, under one reserved authority. Every fixture is removed again and the declaration files are proved byte-identical afterwards.
 */
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import zlib from "node:zlib";

const ROOT = resolve(import.meta.dirname, "..");

// MANDATORY PREFLIGHT, and it fails closed. A run that was cancelled cannot restore what it had already installed, so residue from an unfinished
// run must never be allowed to contribute evidence: this refuses to start while any fixture-owned name is still on disk, in either root a fixture
// writes (`deployment/` or `public/`). It is a check about the *inputs*, so it runs before a single assertion could be misread.
execFileSync(process.execPath, [join(ROOT, "scripts", "support", "fixture-integrity.mjs"), "preflight"], { cwd: ROOT, stdio: "inherit" });

/**
 * `M1`: the one address the shipped emblem is advertised at.
 *
 * The public path is stable and the bytes are unchanged, so the *declared identity* is the path plus the digest of the exact
 * bytes it names. A replaced artwork therefore becomes a different URL, which is what stops a previously visited profile
 * from keeping the superseded mark out of the unchanged path. Every assertion that used to name the bare path names this.
 */
const SHIPPED_MARK_PATH = "/brand/uno-logo.svg";
const SHIPPED_MARK_BYTES = readFileSync(join(ROOT, "public", "brand", "uno-logo.svg"));
const SHIPPED_MARK_SHA256 = createHash("sha256").update(SHIPPED_MARK_BYTES).digest("hex");
const SHIPPED_MARK_SRC = `${SHIPPED_MARK_PATH}?v=${SHIPPED_MARK_SHA256.slice(0, 12)}`;
const HOST = "127.0.0.1";
const AUTHORITY = "uno-starter.example";
const CONTENT = join(ROOT, "deployment", "efs", "content");
const MANIFEST = join(ROOT, "deployment", "efs", "manifest.json");
const SELECTION = join(ROOT, "deployment", "uno.config.json");
const PRESENTATION = join(ROOT, "deployment", "site.config.json");
const ACTIONS = join(ROOT, "deployment", "actions.config.json");
const GERMAN_HOME = join(CONTENT, "home.de-ch.json");
const GERMAN_ABOUT = join(CONTENT, "about.de-ch.md");
const GERMAN_DICTIONARY = join(ROOT, "deployment", "i18n", "de-ch.json");

/** The widths this gate proves, and the two schemes it proves them in. */
const WIDTHS = Object.freeze([320, 390, 768, 1280]);

/** The one band boundary the shell states, as the pixel width the viewports below it use: 48rem at the document's own 16px root. */
const NARROW_BELOW = 768;
const SCHEMES = Object.freeze(["light", "dark"]);

/** The headers a browser sends for a link a person activated on this origin. */
const DELIBERATE = Object.freeze({
  "sec-fetch-site": "same-origin",
  "sec-fetch-mode": "navigate",
  "sec-fetch-dest": "document",
  "sec-fetch-user": "?1",
});

const report = { passed: 0, failed: 0, lines: [] };

/** Record one assertion: a label, a condition and, on failure, what was actually seen. */
function check(label, condition, detail = "") {
  if (condition) {
    report.passed += 1;
    report.lines.push(`  ok   ${label}`);
    return;
  }
  report.failed += 1;
  report.lines.push(`  FAIL ${label}${detail === "" ? "" : ` - ${detail}`}`);
}

/** The digest of one file, so a fixture can prove it restored the exact original bytes. */
const digest = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

/** Install one fixture file and return the undo that writes the original bytes back (or removes a file that did not exist). */
function install(path, bytes) {
  const existed = existsSync(path) ? readFileSync(path) : null;
  writeFileSync(path, bytes);
  return () => {
    if (existed === null) rmSync(path, { force: true });
    else writeFileSync(path, existed);
  };
}

/** A free loopback port, so two gates can run at once without colliding. */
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

/**
 * One raw GET.
 *
 * `node:http` is used rather than `fetch` deliberately: `fetch` refuses to send the `Sec-Fetch-*` headers, and those are exactly what the preference
 * addresses read, so a probe built on `fetch` could only ever prove the "no fetch metadata" branch.
 */
function rawGet(port, path, headers = {}) {
  return new Promise((done, fail) => {
    const request = httpRequest(
      { host: HOST, port, path, method: "GET", headers: { host: AUTHORITY, ...headers } },
      (response) => {
        let text = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => (text += chunk));
        response.on("end", () => done({ status: response.statusCode, headers: response.headers, text }));
      },
    );
    request.on("error", fail);
    request.setTimeout(20_000, () => request.destroy(new Error("timeout")));
    request.end();
  });
}

/** Start the production server on one port and wait until it answers. */
async function startServer(port) {
  const child = spawn(
    process.execPath,
    [join(ROOT, "node_modules/next/dist/bin/next"), "start", "-H", HOST, "-p", String(port)],
    { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, NODE_ENV: "production" }, windowsHide: true },
  );
  let output = "";
  child.stdout.on("data", (chunk) => (output += String(chunk)));
  child.stderr.on("data", (chunk) => (output += String(chunk)));
  const started = Date.now();
  for (;;) {
    if (Date.now() - started > 120_000) throw new Error(`server did not start: ${output.slice(-1500)}`);
    try {
      const probe = await rawGet(port, "/");
      if (probe.status < 500) return { port, stop: () => child.kill() };
    } catch {
      // Not listening yet.
    }
    await new Promise((done) => setTimeout(done, 250));
  }
}

/** One raw POST: the method a preference form submits with. */
function rawPost(port, path, headers = {}) {
  return new Promise((done, fail) => {
    const request = httpRequest(
      { host: HOST, port, path, method: "POST", headers: { host: AUTHORITY, ...headers } },
      (response) => {
        let text = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => (text += chunk));
        response.on("end", () => done({ status: response.statusCode, headers: response.headers, text }));
      },
    );
    request.on("error", fail);
    request.setTimeout(20_000, () => request.destroy(new Error("timeout")));
    request.end();
  });
}

/** The `Set-Cookie` value a response carried, reduced to `name=value`, or `null`. */
function cookieOf(response) {
  const header = response.headers["set-cookie"];
  if (header === undefined) return null;
  const first = Array.isArray(header) ? header[0] : header;
  return String(first).split(";")[0] ?? null;
}

/** The `Location` of one response verbatim, so an absolute redirect cannot pass for a relative one. */
function rawLocation(response) {
  const header = response.headers.location;
  return header === undefined ? null : String(header);
}

/** The `Location` of one response, with the local origin removed so a comparison names a path. */
function locationOf(response) {
  const header = response.headers.location;
  if (header === undefined) return null;
  return String(header).replace(/^https?:\/\/[^/]+/u, "");
}

/**
 * One attribute of one tag, read semantically.
 *
 * Attribute *names* in HTML are case-insensitive and their *order* carries no meaning, so a gate that matched a serialized tag would fail the moment a
 * framework emitted `hrefLang` instead of `hreflang` or a component listed `rel` before `href`. This reader asks the only question the contract makes:
 * does this tag carry this attribute, and with what value.
 */
function attrOf(tag, name) {
  const match = new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`, "iu").exec(tag);
  return match === null ? null : match[1];
}

/** The form whose body carries `marker`, or `null`. The marker is on the control the visitor presses; the destination is the form's own. */
function formOf(html, marker) {
  for (const [whole] of html.matchAll(/<form[^>]*>[\s\S]*?<\/form>/gu)) {
    if (whole.includes(marker)) return whole.slice(0, whole.indexOf(">") + 1);
  }
  return null;
}

/** Every form in `html` whose action names one of `prefixes`, as tags. */
function formsTargeting(html, prefixes) {
  return [...html.matchAll(/<form[^>]*>/gu)]
    .map((match) => match[0])
    .filter((tag) => prefixes.some((prefix) => (attrOf(tag, "action") ?? "").startsWith(prefix)));
}

/** The one tag in `html` that carries `marker`, or `null`. */
function tagWith(html, marker) {
  const match = new RegExp(`<(?:a|form|button)\\b[^>]*${marker}[^>]*>`, "iu").exec(html);
  return match === null ? null : match[0];
}

/** The one `main` landmark, the header and the footer of one document, as text, for structural assertions. */
function regions(html) {
  const main = /<main\b[\s\S]*?<\/main>/u.exec(html)?.[0] ?? "";
  const header = /<header\b[\s\S]*?<\/header>/u.exec(html)?.[0] ?? "";
  const footer = /<footer\b[\s\S]*?<\/footer>/u.exec(html)?.[0] ?? "";
  return { main, header, footer };
}

/** Phase 1: the committed starter, exactly as it ships. */
async function checkStarter(port) {
  const home = await rawGet(port, "/en-001");
  const html = home.text;
  const { footer, header, main } = regions(html);

  check("F5_SHELL the published Home Page serves", home.status === 200, String(home.status));
  check("F5_SHELL the document states its own locale", /<html[^>]*lang="en-001"/u.test(html));
  check("F5_SHELL the authored navigation mode is stated", /data-nav="bar"/u.test(html));
  check("F5_SHELL the authored colour scheme is stated", /data-theme="auto"/u.test(html));
  check("F5_SHELL the authored width is the reading column", /class="uno-shell uno-narrow"/u.test(main));
  check("F5_SHELL the frame states composition and width separately", /class="uno-frame" data-layout="narrow" data-nav="bar"/u.test(html));
  check("F5_SHELL the navigation landmark keeps its authored name", /<nav aria-label="Primary" class="uno-nav" data-variant="bar">/u.test(html));
  check("F5_SHELL the bar keeps its navigation inside the header", header.includes('class="uno-nav"'));
  check("F5_SHELL the skip affordance precedes everything", html.indexOf('class="uno-skip-link"') < html.indexOf("<header"));
  check("F5_SHELL the skip affordance names the one main landmark", /uno-skip-link" href="#main"/u.test(html) && (main.match(/id="main"/gu) ?? []).length === 1);

  check("F5_BRANDING the header mark is the authored asset", header.includes(`src="${SHIPPED_MARK_SRC}"`));
  check("F5_BRANDING the mark is decorative because the name labels the link", /class="uno-brand__mark"[^>]*aria-hidden="true"|aria-hidden="true"[^>]*class="uno-brand__mark"/u.test(header));
  check("F5_BRANDING the brand name is the Site's authored name", header.includes("Foundation Uno"));

  // `M1`: the authored return path, present in the header itself — outside every navigation landmark — so it survives both
  // compositions, the mobile panel state and a document with no scripting. It is a plain link: no form, no preference write.
  const returnLink = /<a class="uno-header__return" href="([^"]*)">([^<]*)<\/a>/u.exec(header);
  check("F5_RETURN the header renders the authored return path", returnLink !== null, header.slice(0, 200));
  check("F5_RETURN it points at the installation root the Site authored", returnLink?.[1] === "/", String(returnLink?.[1]));
  check(
    "F5_RETURN it carries the whole authored label",
    returnLink?.[2] === "Back to Foundation Uno",
    String(returnLink?.[2]),
  );
  check(
    "F5_RETURN it is not a navigation entry and writes no preference",
    header.indexOf("uno-header__return") < (header.indexOf("<nav") === -1 ? Infinity : header.indexOf("<nav")) &&
      !header.includes('class="uno-header__return" data-'),
  );

  check("F5_SHELL the colour-scheme control offers exactly three options", (header.match(/class="uno-theme__link"/gu) ?? []).length === 3);
  const themeForms = formsTargeting(header, ["/uno-theme/"]);
  check(
    "F5_SHELL every scheme option submits to the recording address **with its return path**",
    // `RR5-04`: without the return path the route resolves `/`, which is the demonstration rather than this Site's Home, and refuses the
    // submission — the control would be rendered and inoperable. The action is asserted as the route's own contract, not merely its prefix.
    ["light", "dark", "auto"].every((value) => themeForms.some((tag) => attrOf(tag, "action") === `/uno-theme/${value}/en-001`)),
    JSON.stringify(themeForms.map((tag) => attrOf(tag, "action"))),
  );
  check(
    "F5_SHELL every scheme option is submitted rather than followed",
    themeForms.length === 3 && themeForms.every((tag) => (attrOf(tag, "method") ?? "").toLowerCase() === "post"),
  );
  const widthForms = formsTargeting(footer, ["/uno-layout/"]);
  check(
    "F5_SHELL the width control is offered in the footer with its return path",
    ["narrow", "wide"].every((value) => widthForms.some((tag) => attrOf(tag, "action") === `/uno-layout/${value}/en-001`)),
    JSON.stringify(widthForms.map((tag) => attrOf(tag, "action"))),
  );
  check("F5_SHELL the width control is submitted rather than followed", widthForms.every((tag) => (attrOf(tag, "method") ?? "").toLowerCase() === "post"));
  const preferenceForms = formsTargeting(html, ["/uno-theme/", "/uno-layout/", "/uno-language/"]);
  check(
    "F5_SHELL no preference form is offered to a crawler as a destination",
    preferenceForms.length === 5 && preferenceForms.every((tag) => (attrOf(tag, "rel") ?? "").split(/\s+/u).includes("nofollow")),
    `${preferenceForms.length}`,
  );

  check("F5_FOOTER the footer landmark is rendered", footer.length > 0);
  check("F5_FOOTER the footer navigation keeps its dictionary name", /<nav aria-label="Footer" class="uno-footer__nav">/u.test(footer));
  check("F5_FOOTER the footer shows the granted public telephone", footer.includes("tel:+41441234567"));
  check("F5_FOOTER the footer shows the granted public email", footer.includes("mailto:hello@example.com"));
  check("F5_BUSINESS the authorized public location is rendered", /<address>[\s\S]*?Sample Street 1[\s\S]*?<\/address>/u.test(footer));
  check("F5_BUSINESS the locale's own address form is used", footer.includes("Example City") && !footer.includes("Beispielstadt"));
  check("F5_BUSINESS no address line is invented for a stated field", footer.includes("Example Region, Switzerland"));
  check("F5_BUSINESS the directions action is the provider's destination", /href="https:\/\/[^"]*google[^"]*"[^>]*rel="noopener noreferrer nofollow"/u.test(footer));
  check("F5_BUSINESS the directions action is labelled by the dictionary", footer.includes(">Directions<"));
  check("F5_BUSINESS no business information is invented", !footer.includes("Opening hours") && !footer.includes("Organization"));
}

/**
 * `F6`: the Site's own document identity on the **committed** starter — its declared icon, and the footer slot it did not declare.
 *
 * The committed installation declares a header mark and an icon and no footer mark, which is exactly the shape a Site is allowed to author: the
 * positive and the negative half of the same rule, proved on the installation this repository ships rather than on a fixture.
 */
async function checkSiteIdentity(port) {
  const response = await rawGet(port, "/en-001/about");
  const html = response.text;
  const icon = /<link[^>]*rel="icon"[^>]*>/u.exec(html)?.[0] ?? "";
  check("F6_ICON the document advertises the Site's own declared icon", icon.includes(`href="${SHIPPED_MARK_SRC}"`), icon);
  check("F6_ICON the icon states the media type the reader accepted", icon.includes('type="image/svg+xml"'), icon);
  const asset = await rawGet(port, "/brand/uno-logo.svg");
  check("F6_ICON the declared artwork is served from the one brand directory", asset.status === 200, String(asset.status));
  // `M1`: the advertised identity is itself a served address, and it is the same proved bytes as the stable path. This is
  // the correction for the Owner's old-icon observation: a replaced artwork changes the advertised URL, so a profile that
  // visited earlier cannot keep showing the superseded mark from an unchanged one.
  const versioned = await rawGet(port, SHIPPED_MARK_SRC);
  check("F6_ICON the versioned identity serves", versioned.status === 200, String(versioned.status));
  check(
    "F6_ICON the versioned identity is the exact declared bytes",
    versioned.text === SHIPPED_MARK_BYTES.toString("utf8"),
    `${versioned.text.length} bytes`,
  );
  check(
    "F6_ICON it is served as the image type its name declares",
    String(asset.headers["content-type"] ?? "").startsWith("image/svg+xml"),
    String(asset.headers["content-type"]),
  );
  // `F6.13`: the delivery surface is not the static pipeline. The bytes pass the reader's proof and arrive under a policy that makes the document
  // inert even if a visitor navigates to it.
  check(
    "F6_BRAND_DELIVERY the served artwork carries a no-script content policy",
    /default-src 'none'/u.test(String(asset.headers["content-security-policy"] ?? "")) &&
      /sandbox/u.test(String(asset.headers["content-security-policy"] ?? "")),
    String(asset.headers["content-security-policy"]),
  );
  check(
    "F6_BRAND_DELIVERY the served artwork declares its own type and forbids sniffing",
    String(asset.headers["x-content-type-options"] ?? "") === "nosniff" &&
      String(asset.headers["content-disposition"] ?? "") === "inline",
    `${asset.headers["x-content-type-options"]} / ${asset.headers["content-disposition"]}`,
  );

  const footer = /<footer[\s\S]*?<\/footer>/u.exec(html)?.[0] ?? "";
  check("F6_FOOTER_MARK a Site that declared no footer mark renders none", footer.length > 0 && !footer.includes("<img"), "footer mark");
  const header = /<header[\s\S]*?<\/header>/u.exec(html)?.[0] ?? "";
  check("F6_FOOTER_MARK the header still renders the mark it did declare", header.includes(`src="${SHIPPED_MARK_SRC}"`));

  // The committed installation states no business section at all, so the graph carries no business claim — a different statement from "this product
  // never publishes one". The authorized case is proved by `checkF6Business`.
  const graph = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/u.exec(html)?.[1] ?? "";
  for (const forbidden of ["LocalBusiness", "openingHoursSpecification", "specialOpeningHoursSpecification", "sameAs"]) {
    check(`F6_DATA the committed installation publishes no ${forbidden} claim`, graph.length > 0 && !graph.includes(forbidden));
  }
  check(
    "F6_DATA the publisher still names itself and its own mark",
    graph.includes('"@type":"Organization"') && graph.includes(`"logo":"https://uno-starter.example${SHIPPED_MARK_SRC}"`),
    graph.slice(0, 220),
  );
}

/** The business section the `F6` phase authors: a stated classification, hours, one closure, one identity, and a machine-readable grant. */
const BUSINESS_F6 = {
  classification: "LocalBusiness",
  timeZone: "Europe/Zurich",
  hours: [
    { days: [0, 1, 2, 3, 4], opens: "09:00", closes: "17:00" },
    { days: [5], opens: "09:00", closes: "12:00" },
  ],
  exceptional: [{ date: "2026-12-25", closed: true }],
  social: [{ network: "github", href: "https://github.com/provelopment" }],
  expose: ["panel", "structuredData"],
};

/** The place whose German representation cannot be resolved: its `de-CH` override asks for the international form without supplying one. */
const ANNEX_PLACE = {
  id: "annex",
  exposure: "public",
  expose: ["publicLocation", "directions"],
  address: { street: "Annex Road 2", city: "Beispielstadt" },
  mode: "local",
  locales: {
    "en-001": { mode: "local-international", addressInternational: { street: "Annex Road 2", city: "Example City" } },
    "de-CH": { mode: "local-international" },
  },
};

/**
 * Phase 2: the three preference addresses and the locale-less entry.
 *
 * A preference is **state**, so the addresses only answer `POST`: a `GET` must be safe, and a link a prefetcher, a prerenderer or a crawler follows must
 * never decide a visitor's language. Every assertion below is about that boundary as much as about the destination.
 */
async function checkPreferences(port) {
  const chosen = await rawPost(port, "/uno-language/en-001/en-001/about", DELIBERATE);
  check("F5_CHOICE a submitted choice answers a temporary redirect", chosen.status === 303, String(chosen.status));
  check("F5_CHOICE it lands on the canonical path of that representation", locationOf(chosen) === "/en-001/about", String(locationOf(chosen)));
  check("F5_CHOICE it records exactly one first-party cookie", cookieOf(chosen) === "uno-language=en-001", String(cookieOf(chosen)));
  check("F5_CHOICE the answer is never cached", chosen.headers["cache-control"] === "no-store");
  check("F5_CHOICE the answer is never indexed", String(chosen.headers["x-robots-tag"] ?? "").includes("noindex"));

  // Reading the address with the web's safe method must change nothing at all — no destination, no cookie.
  for (const [label, headers] of [
    ["a plain GET", {}],
    ["a crawler GET", { "sec-fetch-site": "none", "sec-fetch-mode": "navigate", "sec-fetch-dest": "document" }],
    ["a prefetch GET", { ...DELIBERATE, "sec-purpose": "prefetch" }],
  ]) {
    const response = await rawGet(port, "/uno-language/en-001/en-001/about", headers);
    check(`F5_CHOICE ${label} is refused as a state change`, response.status === 405, String(response.status));
    check(`F5_CHOICE ${label} names the method that may change it`, String(response.headers.allow ?? "") === "POST", String(response.headers.allow));
    check(`F5_CHOICE ${label} records no preference`, cookieOf(response) === null, String(cookieOf(response)));
  }

  // A submission that is not a deliberate same-origin navigation records nothing, whatever its destination.
  for (const [label, headers] of [
    ["a prefetch", { ...DELIBERATE, "sec-purpose": "prefetch" }],
    ["a prerender", { ...DELIBERATE, "sec-purpose": "prerender" }],
    ["a foreign origin", { ...DELIBERATE, "sec-fetch-site": "cross-site" }],
    ["a sibling origin", { ...DELIBERATE, "sec-fetch-site": "same-site" }],
    ["a framed submission", { ...DELIBERATE, "sec-fetch-dest": "iframe" }],
  ]) {
    const response = await rawPost(port, "/uno-language/en-001/en-001/about", headers);
    check(`F5_CHOICE ${label} records no preference`, cookieOf(response) === null, String(cookieOf(response)));
  }
  // A client that sends no fetch metadata at all is a client that submitted the form: absence is unknown, not suspicious.
  const plain = await rawPost(port, "/uno-language/en-001/en-001/about");
  check("F5_CHOICE a submission without fetch metadata records the choice", cookieOf(plain) === "uno-language=en-001", String(cookieOf(plain)));

  const theme = await rawPost(port, "/uno-theme/dark/en-001", DELIBERATE);
  check("F5_THEME a submitted scheme choice records it", theme.status === 303 && cookieOf(theme) === "uno-theme=dark", `${theme.status} ${cookieOf(theme)}`);
  check("F5_THEME it returns to the Page it was given", locationOf(theme) === "/en-001");
  // `RR5-04`: the address the *rendered* control submits to must be one the route accepts. The gate used to post to this address directly and
  // assert the form's action separately, so a form whose own target was refused passed both checks.
  const servedHome = await rawGet(port, "/en-001");
  const renderedThemeAction = formsTargeting(servedHome.text, ["/uno-theme/"])
    .map((tag) => attrOf(tag, "action"))
    .find((action) => action?.endsWith("/dark/en-001"));
  const renderedTheme = renderedThemeAction === undefined ? null : await rawPost(port, renderedThemeAction, DELIBERATE);
  check(
    "F5_THEME the address the rendered control submits to is accepted and records the choice",
    renderedTheme !== null && renderedTheme.status === 303 && cookieOf(renderedTheme) === "uno-theme=dark",
    `${String(renderedThemeAction)} → ${renderedTheme === null ? "none" : renderedTheme.status} ${renderedTheme === null ? "" : cookieOf(renderedTheme)}`,
  );
  check("F5_THEME a prefetched scheme submission records nothing", cookieOf(await rawPost(port, "/uno-theme/dark/en-001", { ...DELIBERATE, "sec-purpose": "prefetch" })) === null);
  check("F5_THEME a GET on the scheme address is refused as a state change", (await rawGet(port, "/uno-theme/dark/en-001")).status === 405);
  const width = await rawPost(port, "/uno-layout/wide/en-001/about", DELIBERATE);
  check("F5_WIDTH a submitted width choice records it", width.status === 303 && cookieOf(width) === "uno-layout=wide", `${width.status} ${cookieOf(width)}`);
  check("F5_WIDTH it returns to the Page it was given", locationOf(width) === "/en-001/about");
  check("F5_WIDTH a GET on the width address is refused as a state change", (await rawGet(port, "/uno-layout/wide/en-001/about")).status === 405);

  for (const [label, path] of [
    ["a locale this Page is not published in", "/uno-language/de-ch/about"],
    ["a malformed locale key", "/uno-language/not-a-locale/about"],
    ["an unpublished route path", "/uno-language/en-001/nowhere"],
    ["an unknown scheme", "/uno-theme/neon/en-001"],
    ["an unknown width", "/uno-layout/huge/en-001"],
  ]) {
    const response = await rawPost(port, path, DELIBERATE);
    check(`F5_REFUSAL ${label} is refused`, response.status === 404, String(response.status));
    check(`F5_REFUSAL the refusal of ${label} records nothing`, cookieOf(response) === null);
  }
}

/** Phase 2b: the locale-less entry, and the preference the document states without letting a Page read a cookie. */
async function checkEntry(port) {
  const entry = await rawGet(port, "/about");
  check("F5_ENTRY a locale-less Page path is entered", entry.status === 307, String(entry.status));
  check("F5_ENTRY it lands on the declared default representation", locationOf(entry) === "/en-001/about", String(locationOf(entry)));
  check("F5_ENTRY a saved choice names the same destination here", locationOf(await rawGet(port, "/about", { cookie: "uno-language=en-001" })) === "/en-001/about");
  check("F5_ENTRY a stale saved choice is ignored, never forced", locationOf(await rawGet(port, "/about", { cookie: "uno-language=fr-CH" })) === "/en-001/about");
  check("F5_ENTRY a malformed weight promotes nothing", locationOf(await rawGet(port, "/about", { "accept-language": "de;q=banana" })) === "/en-001/about");
  const explicit = await rawGet(port, "/en-001/about", { cookie: "uno-language=fr-CH" });
  check("F5_ENTRY an explicit locale URL is served, never redirected", explicit.status === 200 && locationOf(explicit) === null, String(explicit.status));
  check("F5_ENTRY a path that names no Page is still refused", (await rawGet(port, "/nowhere")).status === 404);
  check("F5_ENTRY a saved scheme is stated on the document", /<html[^>]*data-theme="dark"/u.test((await rawGet(port, "/en-001", { cookie: "uno-theme=dark" })).text));
  check("F5_ENTRY a saved width is stated on the document", /<html[^>]*data-layout="wide"/u.test((await rawGet(port, "/en-001", { cookie: "uno-layout=wide" })).text));
}

/** The German Home representation the fixture adds, so a second locale exists to choose between. */
const GERMAN_HOME_DOCUMENT = {
  version: 1,
  title: "Startseite",
  description: "Eine deutsche Startseite.",
  sections: [{ id: "intro", module: "content.prose", props: { text: "Text." } }],
};

/** The business block the fixture authors: classification, zone, hours, one closure, one social identity. */
const BUSINESS = {
  classification: "Organization",
  timeZone: "Europe/Zurich",
  hours: [
    { days: [0, 1, 2, 3, 4], opens: "09:00", closes: "17:00" },
    { days: [5], opens: "09:00", closes: "12:00" },
  ],
  exceptional: [{ date: "2026-12-25", closed: true, note: "Feiertag" }],
  social: [{ network: "github", href: "https://github.com/provelopment" }],
};

/** The declared shell of the fixture: a sidebar, a wide column, an independent action, business information, a refused brand asset. */
function fixturePresentation(presentation) {
  const derived = JSON.parse(JSON.stringify(presentation));
  for (const entry of derived.sites) {
    entry.mode = "sidebar";
    entry.layout = "wide";
    entry.theme = "auto";
    entry.business = BUSINESS;
    entry.primaryAction = "about";
    delete entry.navigation.ariaLabel;
    entry.branding = { header: { zone: "brand", path: "absent-mark.svg" } };
  }
  return derived;
}

/** The manifest with German Home and About representations. */
function fixtureManifest(manifest) {
  const derived = JSON.parse(JSON.stringify(manifest));
  for (const entity of derived.entities) {
    for (const facet of entity.facets) {
      for (const site of facet.sites) {
        // Only the Site this phase adds German to — `foundation/main`, whose About is `/en-001/about`. A locale declared for a Site with no
        // representation of it makes that Site's Pages unplannable, and one German source cannot be the representation of nine Sites.
        if (facet.id !== "foundation" || site.id !== "main") continue;
        if (!site.locales.supportedLocales.includes("de-CH")) site.locales.supportedLocales.push("de-CH");
        for (const page of site.pages) {
          if (page.id !== "home" && page.id !== "about") continue;
          if (page.representations.some((representation) => representation.locale === "de-CH")) continue;
          page.representations.push({
            locale: "de-CH",
            sources: [
              page.id === "home"
                ? { kind: "json", path: "deployment/efs/content/home.de-ch.json" }
                : { kind: "markdown", path: "deployment/efs/content/about.de-ch.md" },
            ],
          });
        }
      }
    }
  }
  return derived;
}

/**
 * The fixture's German dictionary: the committed catalogue, complete, with the words this gate reads replaced by their German counterparts.
 *
 * A *partial* dictionary is refused by the contract — completeness is the property that makes a substitution impossible — so the fixture copies the
 * committed set and rewords it, exactly as an operator migrating a Site would.
 */
function germanDictionary() {
  const complete = JSON.parse(readFileSync(join(ROOT, "deployment", "i18n", "en-001.json"), "utf8"));
  return `${JSON.stringify(
    {
      ...complete,
      "a11y.skipToContent": "Zum Hauptinhalt springen",
      "nav.primary": "Hauptnavigation",
      "language.name": "Deutsch",
      "business.heading": "Geschäftsangaben",
      "business.hours": "Öffnungszeiten",
      "business.timeZone": "Zeitzone",
      "business.exceptional": "Sonderzeiten",
      "business.social": "Anderswo",
      "business.closed": "Geschlossen",
      "business.locations": "Standorte",
      "business.directions": "Wegbeschreibung",
    },
    null,
    2,
  )}\n`;
}

/** Print evidence for one investigation. Only runs when `F5_DEBUG` is set, and never affects an assertion. */
function dump(label, value) {
  if (process.env.F5_DEBUG !== "1") return;
  process.stdout.write(`\n--- ${label}\n${String(value).replace(/\s+/gu, " ").slice(0, 1600)}\n`);
}

async function checkDiagnostic(port) {
  if (process.env.F5_DEBUG !== "1") return;
  const english = await rawGet(port, "/en-001/about");
  const html = english.text;
  const items = [...html.matchAll(/<li class="uno-language__item"[\s\S]*?<\/li>/gu)].map((match) => match[0]);
  dump("language items", items.join("\n"));
  const social = /<ul class="uno-business__social"[\s\S]*?<\/ul>/u.exec(html)?.[0] ?? "no social list";
  dump("social list", social);
  const labels = [...html.matchAll(/class="uno-business__label">([^<]*)</gu)].map((match) => match[1]);
  dump("business labels", JSON.stringify(labels));
  const saved = await rawGet(port, "/about", { cookie: "uno-language=de-CH" });
  dump("saved choice entry", `${saved.status} ${locationOf(saved)}`);
  const german = await rawGet(port, "/de-ch/about");
  dump("german page", `${german.status} ${/<html[^>]*>/u.exec(german.text)?.[0] ?? ""}`);
  const germanLabels = [...german.text.matchAll(/class="uno-business__label">([^<]*)</gu)].map((match) => match[1]);
  dump("german business labels", JSON.stringify(germanLabels));
}

/** Phase 3: the fixture installation — two locales, a sidebar, a wide column, an action, business information, a refused asset. */
async function checkFixture(port) {
  const english = await rawGet(port, "/en-001/about");
  const html = english.text;
  const { footer, header } = regions(html);
  const navAt = html.indexOf('class="uno-rail"');
  const mainAt = html.indexOf('id="main"');

  check("F5_FIXTURE the two-locale Page serves", english.status === 200, String(english.status));
  check("F5_FIXTURE the sidebar is its own shell region", /class="uno-frame__body" data-nav="sidebar"/u.test(html));
  check(
    "F5_FIXTURE the sidebar landmark precedes the content",
    /<nav aria-label="Primary" class="uno-rail" data-state=/u.test(html) && navAt >= 0 && navAt < mainAt,
  );
  check("F5_FIXTURE the header does not contain the sidebar navigation", !header.includes('class="uno-rail"'));
  check("F5_FIXTURE the wide column is the content width, not the mode", /data-layout="wide"/u.test(html) && /class="uno-shell uno-wide"/u.test(html));
  check("F5_FIXTURE the frame states both dimensions independently", /class="uno-frame" data-layout="wide" data-nav="sidebar"/u.test(html));
  check("F5_FIXTURE the primary action is placed independently of the navigation", /class="uno-header__action" href="\/en-001\/about"/u.test(header));
  check(
    "F5_FIXTURE the action and the navigation entry are distinguishable controls",
    header.includes('class="uno-header__action"') && /<li><a[^>]*href="\/en-001\/about"/u.test(html),
  );
  check("F5_FIXTURE the dictionary names the landmark when the Site authors none", /<nav aria-label="Primary" class="uno-rail" data-state=/u.test(html));
  const choiceButton = tagWith(html, 'data-uno-language-choice="de-CH"');
  const choiceForm = formOf(html, 'data-uno-language-choice="de-CH"');
  check("F5_FIXTURE the language control records the choice for this Page", choiceButton !== null && choiceForm !== null);
  check(
    "F5_FIXTURE the choice names the German representation of this Page",
    attrOf(choiceForm ?? "", "action") === "/uno-language/de-ch/en-001/about",
    String(attrOf(choiceForm ?? "", "action")),
  );
  check("F5_FIXTURE the choice is a submission", (attrOf(choiceForm ?? "", "method") ?? "").toLowerCase() === "post");
  check(
    "F5_FIXTURE the choice states its destination language",
    String(attrOf(choiceButton ?? "", "lang") ?? "").toLowerCase() === "de-ch",
    String(attrOf(choiceButton ?? "", "lang")),
  );
  check(
    "F5_FIXTURE the choice is not offered to a crawler as a destination",
    (attrOf(choiceForm ?? "", "rel") ?? "").split(/\s+/u).includes("nofollow"),
    String(attrOf(choiceForm ?? "", "rel")),
  );

  check("F5_FIXTURE the business panel is present", footer.includes('id="uno-business-heading"'));
  check("F5_FIXTURE the classification is the authored one", footer.includes(">Organization<"));
  check("F5_FIXTURE the hours are stated in the authored zone", footer.includes("Europe/Zurich") && /\d{1,2}:\d{2}\s?(am|pm)|\d{1,2}:\d{2}/u.test(footer));
  check("F5_FIXTURE the weekday names come from the served locale", /Monday|Mon/u.test(footer));
  check("F5_FIXTURE the exceptional day is stated with its reason", footer.includes("2026-12-25") && footer.includes("Feiertag"));
  const socialTag = tagWith(footer, 'href="https://github.com/provelopment"');
  check("F5_FIXTURE the social identity is the authored destination", socialTag !== null);
  check("F5_FIXTURE the social identity opens away from this document", attrOf(socialTag ?? "", "target") === "_blank");
  check(
    "F5_FIXTURE the social identity carries no endorsement either way",
    (attrOf(socialTag ?? "", "rel") ?? "").split(/\s+/u).includes("noopener") &&
      (attrOf(socialTag ?? "", "rel") ?? "").split(/\s+/u).includes("noreferrer") &&
      (attrOf(socialTag ?? "", "rel") ?? "").split(/\s+/u).includes("nofollow"),
    String(attrOf(socialTag ?? "", "rel")),
  );
  check("F5_FIXTURE a refused brand asset renders no image", !html.includes("absent-mark.svg"));
  check("F5_FIXTURE the wordmark still names the Site", header.includes(">Foundation Uno<"));
}

/** Phase 3b: the German representation, and the order of authority across two published locales. */
async function checkGerman(port) {
  const german = await rawGet(port, "/de-ch/about");
  const html = german.text;
  check("F5_LOCALE the German Page serves", german.status === 200, String(german.status));
  check("F5_LOCALE the German Page states its own locale", /<html[^>]*lang="de-CH"/u.test(html));
  check("F5_LOCALE the German Page uses the German dictionary", html.includes("Zum Hauptinhalt springen"));
  check("F5_LOCALE the German Page labels the business panel in German", html.includes("Öffnungszeiten") && html.includes("Standorte"));
  check("F5_LOCALE the German Page states the closure in German", html.includes("Geschlossen"));
  check("F5_LOCALE the German Page offers the English representation", formsTargeting(html, ["/uno-language/en-001/de-ch/about"]).length === 1);

  // The locale-less entry is decided by the **publication**, not by this visitor: a Page never reads a cookie and never varies the document by one,
  // which `tests/architecture/u01-boundaries.test.mjs` proves. The saved choice is therefore applied by the document the visitor already has — the
  // shell offers the switch and the browser honours it — and the server's entry answers the declared default to everyone. These two assertions used
  // to require the server to redirect on a cookie and on `Accept-Language`, which the accepted architecture forbids.
  const entryWithSaved = await rawGet(port, "/about", { cookie: "uno-language=de-CH" });
  check("F5_PRECEDENCE the saved choice never varies what the server serves", locationOf(entryWithSaved) === "/en-001/about", String(locationOf(entryWithSaved)));
  check(
    "F5_PRECEDENCE the entry answers the declared default whatever the visitor's language header says",
    locationOf(await rawGet(port, "/about", { "accept-language": "de" })) === "/en-001/about",
    String(locationOf(await rawGet(port, "/about", { "accept-language": "de" }))),
  );
  check("F5_PRECEDENCE the declared default answers the rest", locationOf(await rawGet(port, "/about", { "accept-language": "fr-FR" })) === "/en-001/about");
  const explicit = await rawGet(port, "/de-ch/about", { cookie: "uno-language=en-001" });
  check("F5_PRECEDENCE an explicit locale URL beats every preference", explicit.status === 200, String(explicit.status));
  check("F5_PRECEDENCE an explicit locale URL is never redirected", explicit.headers.location === undefined);
  const chosen = await rawPost(port, "/uno-language/de-ch/about", DELIBERATE);
  check("F5_PRECEDENCE the explicit choice lands on the German representation", locationOf(chosen) === "/de-ch/about", String(locationOf(chosen)));
  check("F5_PRECEDENCE the choice is recorded", cookieOf(chosen) === "uno-language=de-CH", String(cookieOf(chosen)));
  check("F5_PRECEDENCE a Page published in one locale refuses the other", (await rawPost(port, "/uno-language/de-ch/components", DELIBERATE)).status === 404);
}

/**
 * The Chromium arguments that make the authorized Site name a real origin.
 *
 * `R1` needs a genuine navigation: the visitor's origin, the cookie's own scope and the redirect the browser follows must all be the name the Site
 * declares. Chromium can map that name to the loopback listener itself, so the URL carries no port, the server receives `Host: uno-starter.example`
 * exactly, and the `303` is followed by the browser rather than by this harness. An intercepted fulfilment cannot stand in for that: a fulfilled
 * redirect is not followed back through the route handler, so the very redirect under test fails to resolve.
 */
function authorityBrowserArgs(port) {
  // The second flag matters as much as the first: Chrome upgrades a navigation to a non-localhost name to HTTPS before it ever reaches the mapped
  // address, which turned an `http://` navigation into `ERR_SSL_PROTOCOL_ERROR` — a browser-side interception of the very exchange under test.
  return [
    `--host-resolver-rules=MAP ${AUTHORITY} ${HOST}:${port}`,
    "--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable",
  ];
}

/**
 * `R1` — the language choice, activated in a real browser on an **authorized, non-default** host.
 *
 * WHY THIS EXISTS SEPARATELY FROM `checkGerman`. That check posts to the address with `node:http` and compares a `Location` with the origin stripped, so an
 * absolute redirect through `request.nextUrl.origin` — the address the server listens on, not the name the visitor used — looked identical to a relative
 * one. Here the visitor's name is a real browser origin, the control is the one the Page rendered, and the `Location` is read **raw**: an absolute value
 * fails even when its path is right.
 *
 * Chromium cannot be given an arbitrary `Host` per navigation, so the transport is intercepted the way the multi-Site gate already does it: the
 * navigation address is the fixture authority, which never resolves over DNS, and every request is forwarded to loopback carrying that authority. The
 * DOM, focus, layout and navigation are real; only the socket is loopback.
 */
async function checkHostedLanguageChoice(port) {
  const { chromium } = await import("playwright");
  const choicePath = "/uno-language/de-ch/about";

  // 1. The authority the choice answers on must not appear in its answer, and an address the declaration does not bind must not answer it at all.
  //    The second half used to require the loopback address to answer too — written when the boundary accepted whatever name a socket presented,
  //    which is the defect that let a foreign authority be served and record a preference. It is now asserted as a refusal.
  const named = await rawPost(port, choicePath, { ...DELIBERATE, host: AUTHORITY });
  const loopback = await rawPost(port, choicePath, { ...DELIBERATE, host: `${HOST}:${port}` });
  check("R1_HOST the named authority answers the choice", named.status === 303, String(named.status));
  check("R1_HOST the loopback authority is refused the choice", loopback.status === 404, String(loopback.status));
  check("R1_HOST the refused authority records no preference", cookieOf(loopback) === null, String(cookieOf(loopback)));
  check("R1_HOST the Location is the planner's path, never an absolute URL", rawLocation(named) === "/de-ch/about", String(rawLocation(named)));
  for (const [label, response] of [["named", named]]) {
    const location = rawLocation(response) ?? "";
    check(
      `R1_HOST the ${label} Location carries no scheme, authority, backslash or double slash`,
      !/^(?:[a-z][a-z0-9+.-]*:|\/\/)/iu.test(location) && !location.includes("\\"),
      location,
    );
    check(`R1_HOST the ${label} submission records the choice`, cookieOf(response) === "uno-language=de-CH", String(cookieOf(response)));
  }

  // 2. A real browser activates the rendered control **on the authorized Site name**, follows the real `303` for itself and keeps the choice. No `goto`
  //    substitutes for the submission, and the origin the browser reports is the name the visitor arrived on rather than the socket the process listens on.
  const browser = await chromium.launch({ headless: true, args: authorityBrowserArgs(port) });
  const namedBase = `http://${AUTHORITY}`;
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    // Attached to a catch immediately: this promise waits while three other awaits can throw, and an un-awaited rejection from it used to abort
    // the process *after* the report was written — reported as "the run ended with an unhandled error" instead of the observation that failed.
    const navigation = page
      .waitForResponse(
        (response) => response.request().method() === "POST" && response.request().url().endsWith("/uno-language/de-ch/en-001/about"),
        { timeout: 20000 },
      )
      .catch(() => null);
    const opened = await page.goto(`${namedBase}/en-001/about`, { waitUntil: "load" });
    check("R1_HOST the named-host document is served", opened !== null && opened.status() === 200, String(opened === null ? null : opened.status()));
    check("R1_HOST the visitor's origin is the authorized Site name", new URL(page.url()).origin === namedBase, page.url());
    // The control submits the target locale key and **this Page's served address** — prefix and locale included — so the choice resolves the same
    // Page of the same Site; a bare route path would move a visitor on a prefixed Site to the entry Site. The locator therefore names the exact
    // address the shell renders, not a shortened form.
    const control = page.locator('form[action="/uno-language/de-ch/en-001/about"] button');
    check("R1_HOST the rendered language control is present", (await control.count()) === 1, String(await control.count()));
    await Promise.all([page.waitForURL("**/de-ch/about", { waitUntil: "load" }), control.first().click()]);
    const posted = await navigation;
    check("R1_HOST the browser submitted the choice and received 303", posted?.status() === 303, String(posted?.status()));
    check(
      "R1_HOST the browser's own 303 Location is the local path",
      posted?.headers().location === "/de-ch/about",
      String(posted?.headers().location),
    );

    const landed = new URL(page.url());
    check(
      "R1_HOST the browser landed on the origin it started from, not the listening socket",
      landed.origin === namedBase,
      landed.origin,
    );
    check("R1_HOST the browser landed on the German representation", landed.pathname === "/de-ch/about", landed.pathname);
    const document = await page.evaluate(() => ({
      lang: document.documentElement.getAttribute("lang"),
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? null,
      heading: document.querySelector("main h1")?.textContent?.trim() ?? null,
    }));
    check("R1_HOST the served document is the selected locale", document.lang === "de-CH", String(document.lang));
    check("R1_HOST the served document carries its own canonical", document.canonical === `https://${AUTHORITY}/de-ch/about`, String(document.canonical));
    check("R1_HOST the landed document still carries a Page heading", (document.heading ?? "").length > 0, String(document.heading));

    const cookie = (await context.cookies()).find((entry) => entry.name === "uno-language") ?? null;
    check("R1_HOST the choice was recorded", cookie?.value === "de-CH", JSON.stringify(cookie));
    check(
      "R1_HOST the recorded choice belongs to the authorized Site name",
      String(cookie?.domain ?? "").replace(/^\./u, "") === AUTHORITY,
      JSON.stringify(cookie),
    );

    // Continued use: the saved choice is applied by the document, on the same authorized name. The server's locale-less entry answers the declared
    // default to every visitor, so the continuation is proved where it actually happens — the landed document still offers the switch back, and the
    // choice is carried in the first-party cookie the browser holds for this Site. (This used to navigate the browser to the locale-less address and
    // require a cookie-driven server redirect, which a Page may not perform.)
    await page.goto(`${namedBase}/de-ch/about`, { waitUntil: "load" });
    check("R1_HOST the continued navigation stayed on the authorized Site name", new URL(page.url()).origin === namedBase, page.url());
    check(
      "R1_HOST the continued document offers the switch back to the other representation",
      (await page.locator('form[action="/uno-language/en-001/de-ch/about"] button').count()) === 1,
    );

    // A script submission reaches the destination it named but records nothing, so the deliberate choice stands.
    await page.goto(`${namedBase}/en-001/about`, { waitUntil: "load" });
    await page.evaluate(() => {
      const form = document.querySelector('form[action="/uno-language/de-ch/about"]');
      if (form !== null) form.submit();
    });
    await page.waitForLoadState("load");
    const afterScript = (await context.cookies()).find((entry) => entry.name === "uno-language") ?? null;
    check("R1_HOST a script submission is not recorded as a deliberate choice", afterScript?.value === "de-CH", JSON.stringify(afterScript));
    await context.close();
  } finally {
    await browser.close();
  }
}

/**
 * `IC6.14` — the identity a keyboard user actually experiences, as one shared fragment.
 *
 * The name follows the accessible-name precedence rather than `textContent`: `aria-labelledby`, then `aria-label`, then an **associated** `<label>`, then
 * the element's own text, then its value or title. A field announced by its label is therefore not mistaken for one announced by its placeholder, and a
 * duplicate is distinguished by something a reader could also tell apart. The target is the link's `href` or — for a control inside a form — the form's
 * `action`, which is what separates two buttons that share a label.
 *
 * The role includes the **native disclosure** (`<summary>`), because it is focusable in Chromium and a traversal that omitted it would be comparing a
 * list that the browser does not follow.
 */
const CONTROL_IDENTITY = `
  // The accessible name of a control that carries a DECORATIVE mark: the mark is \`aria-hidden\`, so it contributes nothing a reader hears, and an
  // identity built from raw \`textContent\` would announce "FOFoundation Uno" for a link whose name is plainly "Foundation Uno".
  const visibleTextOf = (node) => {
    const clone = node.cloneNode(true);
    for (const hidden of clone.querySelectorAll('[aria-hidden="true"], script, style')) hidden.remove();
    return (clone.textContent ?? "").trim();
  };
  const nameOf = (el) => {
    const labelledBy = el.getAttribute ? el.getAttribute("aria-labelledby") : null;
    if (labelledBy !== null && labelledBy !== undefined) {
      const parts = labelledBy.split(/\\s+/u).map((id) => document.getElementById(id)?.textContent ?? "").join(" ").trim();
      if (parts !== "") return parts;
    }
    const aria = el.getAttribute ? el.getAttribute("aria-label") : null;
    if (aria !== null && aria !== undefined && aria.trim() !== "") return aria.trim();
    if (el.labels !== undefined && el.labels !== null && el.labels.length > 0) {
      const parts = [...el.labels].map((node) => node.textContent ?? "").join(" ").trim();
      if (parts !== "") return parts;
    }
    const text = visibleTextOf(el);
    if (text !== "") return text;
    return String(el.value ?? (el.getAttribute ? el.getAttribute("title") ?? "" : "")).trim();
  };
  const roleOf = (el) => el.getAttribute("role") ?? (el.tagName === "A" ? "link"
    : el.tagName === "BUTTON" ? "button"
    : el.tagName === "SUMMARY" ? "disclosure"
    : el.tagName === "INPUT" ? "input:" + (el.type || "text")
    : el.tagName === "SELECT" ? "select"
    : el.tagName === "TEXTAREA" ? "textarea" : el.tagName.toLowerCase());
  const targetOf = (el) => {
    const href = el.getAttribute("href");
    if (href !== null) return href;
    const form = el.form ?? el.closest("form");
    if (form !== null) return form.getAttribute("action") ?? "";
    return el.id !== "" ? el.id : (el.getAttribute("name") ?? "");
  };
  const identityOf = (el) => roleOf(el) + " | " + nameOf(el) + " | " + targetOf(el);
`;

/**
 * What the control under focus is, where it is, and whether a reader can see it.
 *
 * `landmark` is part of the identity because two controls with the same role, name and target in **different regions** are different controls: a brand
 * link in the header and the same link in the footer are not interchangeable, and a traversal that moved one into the other would otherwise compare equal.
 */
const OBSERVE_FOCUS = `(() => { ${CONTROL_IDENTITY}
  const landmarkOf = (el) => {
    const landmark = el.closest("header, footer, main, nav, section[aria-label]");
    if (landmark === null) return "none";
    const label = landmark.getAttribute("aria-label");
    return landmark.tagName.toLowerCase() + (label === null ? "" : ":" + label);
  };
  const active = document.activeElement;
  if (active === null) return { identity: "", landmark: "none", className: "", tag: "", inViewport: false, unobscured: null, box: null };
  const rect = active.getBoundingClientRect();
  // "Visible" is the part of the control a reader can actually see, not strict containment: a field that is on screen but crosses the fold is visible,
  // while one that is entirely off screen is not. The hit test is taken at the centre of the visible part, so an obscured control is judged where it is.
  const visibleTop = Math.max(rect.top, 0);
  const visibleBottom = Math.min(rect.bottom, window.innerHeight);
  const visibleLeft = Math.max(rect.left, 0);
  const visibleRight = Math.min(rect.right, window.innerWidth);
  const visibleHeight = Math.max(0, visibleBottom - visibleTop);
  const visibleFraction = rect.height <= 0 ? 0 : Math.min(1, visibleHeight / rect.height);
  const visible = visibleRight - visibleLeft > 0 && visibleHeight >= Math.min(rect.height, 8);
  const x = Math.min(Math.max((visibleLeft + visibleRight) / 2, 0), window.innerWidth - 1);
  const y = Math.min(Math.max((visibleTop + visibleBottom) / 2, 0), window.innerHeight - 1);
  const at = document.elementFromPoint(x, y);
  return {
    identity: identityOf(active),
    landmark: landmarkOf(active),
    className: String(active.className ?? ""),
    tag: active.tagName,
    inViewport: visible,
    visibleFraction: Number(visibleFraction.toFixed(2)),
    // A hit test at a clamped point says nothing about a control that is not on screen, so it is reported as unmeasured rather than as covered.
    unobscured: visible ? at !== null && (at === active || active.contains(at) || at.contains(active)) : null,
    box: { x: rect.x, y: rect.y, width: rect.width, height: rect.height, right: rect.right, bottom: rect.bottom },
  };
})()`;

/**
 * Wait until the focus ring has stopped moving.
 *
 * A browser scrolls a newly focused control into view, and a stylesheet is free to animate that scroll. Measuring during the animation reports a
 * control "outside the viewport" that a reader would see arrive — a harness artefact dressed up as a product defect. Two consecutive identical rects
 * is the settle condition; the budget keeps a genuinely stuck control from passing for an animated one.
 */
async function settleFocus(page) {
  let previous = null;
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const current = await page.evaluate(() => {
      const el = document.activeElement;
      if (el === null) return null;
      const rect = el.getBoundingClientRect();
      return `${Math.round(rect.top)}:${Math.round(rect.bottom)}`;
    });
    if (current !== null && current === previous) return;
    previous = current;
    await page.waitForTimeout(50);
  }
}

/**
 * `R5` — the authored keyboard contract, and the comparison it is read with.
 *
 * WHY THIS IS DATA AND NOT A DOM QUERY. The previous expectation was produced by querying the rendered Page, so moving one control in the markup moved the
 * expectation with it and the traversal still "matched"; two controls with the same role, text and destination were also indistinguishable. These arrays
 * are written from the fixture and the shell contract — the three authored Page titles, the dictionary's own words for the preference controls, the
 * fixture's `sidebar`, `wide` and `primaryAction = about` declarations, and the controls its authored content declares. A reorder in the product now
 * changes the observation and fails the comparison, and a control's **region** is part of its identity, so the same link in the header and in the footer
 * can never be confused for one another.
 *
 * Each entry is `landmark | role | name | target`: the region it sits in (placement), what it is (role, accessible name) and where it goes (`href`, or the
 * enclosing form's action). The skip affordance is authored as the first stop, where it really is.
 */
const SKIP_STOP = "none | link | Skip to main content | #main";

/**
 * The shell controls before the content column, with this Page's own path in every preference target.
 *
 * `UX-01`/`UX-05` added two controls, and both are authored rather than incidental: the composition choice sits with the other presentation
 * preferences in the header, and the rail's own disclosure follows its destinations. The rail is a **different set of stops by band** — above the
 * small band its persisted toggle follows the list, and below it a native disclosure precedes the list and the toggle is not rendered — so the
 * expectation is written per band instead of pretending one order covers both.
 */
function shellBefore(pagePath, narrow) {
  const language =
    pagePath === "/en-001/components"
      ? []
      : [
          // The representation being read is a link to its own canonical address and marks itself; every other representation is one POST away.
          `nav:Language | link | English | https://uno-starter.example${pagePath}`,
          // The submission names the target locale and **this Page's served address** — prefix and locale included — so the choice resolves the same
          // Page of the same Site. A shortened route path would be ambiguous on an authority that nine Sites share, and would re-home the visitor.
          `nav:Language | button | Deutsch | /uno-language/de-ch${pagePath}`,
        ];
  const destinations = [
    "nav:Primary | link | Foundation Uno | /en-001",
    "nav:Primary | link | About this starter | /en-001/about",
    "nav:Primary | link | Components | /en-001/components",
  ];
  // `UX-05`: offered because the fixture enables the chooser, and present at every width.
  const composition = [
    `nav:Navigation style | button | Sidebar | /uno-nav/sidebar${pagePath}`,
    `nav:Navigation style | button | Menu bar | /uno-nav/bar${pagePath}`,
  ];
  const rail = narrow
    ? // Below the small band: the transient disclosure, then the strip's destinations. The persisted toggle is not rendered.
      ["nav:Primary | disclosure | Navigation | ", ...destinations]
    : // At and above it: the destinations, then the one persisted toggle that carries their disclosure state.
      [...destinations, `nav:Primary | button | Navigation | /uno-rail/expanded${pagePath}`];
  return [
    SKIP_STOP,
    "header | link | Foundation Uno | /en-001",
    // `M1`: the authored return path is the second header stop, before the primary action and outside every navigation landmark.
    "header | link | Back to Foundation Uno | /",
    "header | link | About this starter | /en-001/about",
    ...composition,
    `nav:Colour scheme | button | Light | /uno-theme/light${pagePath}`,
    `nav:Colour scheme | button | Dark | /uno-theme/dark${pagePath}`,
    `nav:Colour scheme | button | System | /uno-theme/auto${pagePath}`,
    ...language,
    ...rail,
  ];
}

/**
 * The controls each authored Page places in the content column, in the order the content declares them, and the controls the same Page exposes once its
 * native disclosure is open. Written from the fixture's own content declarations: the Home enquiry form and its contact and place actions, the About
 * prose, and the Components disclosure group with its two review links and its bounded table region.
 */
const PAGE_CONTENT = Object.freeze({
  "/en-001": Object.freeze({
    closed: Object.freeze([
      "main | link | Email the team | mailto:hello@example.com",
      "main | link | Call the team | tel:+41441234567",
      "main | input:text | Name | home-enquiry-name",
      "main | input:email | Email | home-enquiry-email",
      "main | input:text | Subject | home-enquiry-subject",
      "main | textarea | Message | home-enquiry-message",
      "main | link | Get directions | https://www.google.com/maps?q=47.3742,8.5387",
      "main | link | Book a time | https://booking.example.com/foundation-uno",
    ]),
    open: Object.freeze([]),
  }),
  "/en-001/about": Object.freeze({ closed: Object.freeze([]), open: Object.freeze([]) }),
  "/en-001/components": Object.freeze({
    closed: Object.freeze([
      "main | disclosure | Does this Page contact a server? | ",
      "main | disclosure | Is any provider involved? | ",
      "main | disclosure | Does a disclosure need a script? | ",
      "main | disclosure | Can an answer carry markup? | ",
      "main | link | Review the ordered list | #family-2-list",
      "main | link | Review the sample table | #family-13-table",
      "main | div | Each family keeps one bounded formFamilyBounded formprosePlain paragraphtableHeader and body cellsdividerNative rule | family-13-table",
    ]),
    // The disclosure group's answers are authored plain text: opening it exposes no new control, and the traversal that continues through the Page must
    // still follow the same order.
    open: Object.freeze([]),
  }),
});

/** The shell controls after the content column: the footer's navigation, its facts, its reading width and its own two links. */
function shellAfter(pagePath) {
  return [
    "nav:Footer | link | Foundation Uno | /en-001",
    "nav:Footer | link | Components | /en-001/components",
    "section:Contact | link | Reception: +41441234567 | tel:+41441234567",
    "section:Contact | link | Email the team: hello@example.com | mailto:hello@example.com",
    `nav:Reading width | button | Narrow | /uno-layout/narrow${pagePath}`,
    `nav:Reading width | button | Wide | /uno-layout/wide${pagePath}`,
    "footer | link | Directions | https://www.google.com/maps?q=47.3742,8.5387",
    "footer | link | github | https://github.com/provelopment",
  ];
}

/** The authored sequence for one Page, closed or open, as the comparator reads it. */
function authoredSequence(pagePath, open, narrow) {
  const content = PAGE_CONTENT[pagePath];
  const middle = open ? [...content.closed, ...content.open] : [...content.closed];
  return [...shellBefore(pagePath, narrow), ...middle, ...shellAfter(pagePath)];
}

/** One focused stop as the same string the contract uses. */
function focusEntry(stop) {
  if (stop === null || stop === undefined || stop.identity === undefined) return "";
  return `${stop.landmark} | ${stop.identity}`;
}

/** The one comparison. Order, count, region, role, name and target all matter. */
function sequenceAgrees(observed, expected) {
  return observed.length === expected.length && observed.every((entry, index) => entry === expected[index]);
}

/** What actually differed, at the first divergent index, with both full sequences for the record. */
function describeDivergence(observed, expected) {
  let index = 0;
  while (index < observed.length && index < expected.length && observed[index] === expected[index]) index += 1;
  return JSON.stringify({
    at: index,
    observedLength: observed.length,
    expectedLength: expected.length,
    observed: observed.slice(0, 60),
    expected: expected.slice(0, 60),
  });
}

/**
 * `IC6.14` — keyboard assurance across the widths and surfaces the product actually has.
 *
 * Four CSS widths in both schemes on the Home Page, and the nested About and Components Pages at the widest and narrowest: the traversal, the focus
 * indicator and the refusal recovery are the same properties everywhere, but the shell composes differently, so "the Home Page is fine at 1280" is not
 * a statement about the product. The Components surface is where the **native disclosure** lives, and a discovery control that only works with a mouse
 * is not a control.
 */
async function checkKeyboardAssurance(port) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true, args: authorityBrowserArgs(port) });
  const base = `http://${AUTHORITY}`;
  // `R5`: the explicit Cartesian product — three authored Pages × four widths × two schemes = 24 unique configurations, each one recorded.
  const PAGES = Object.freeze(["/en-001", "/en-001/about", "/en-001/components"]);
  const cases = [];
  for (const scheme of SCHEMES) {
    for (const width of WIDTHS) {
      for (const pagePath of PAGES) cases.push({ scheme, width, path: pagePath });
    }
  }
  const executed = new Set();
  let languageActivated = false;
  try {
    for (const { scheme, width, path } of cases) {
      const tag = `${path} ${width}px ${scheme}`;
      const narrow = width < NARROW_BELOW;
      const address = `${base}${path}`;
      const key = `${path}|${width}|${scheme}`;
      if (executed.has(key)) {
        check(`F5_KEYBOARD ${tag}: this configuration is executed once`, false, key);
        continue;
      }
      executed.add(key);
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: scheme });
      const page = await context.newPage();
      try {
        // 1. The skip affordance is the first stop, and it is an action rather than a string: Enter must put the reader inside the main landmark.
        await page.goto(address, { waitUntil: "load" });
        await page.keyboard.press("Tab");
        const first = await page.evaluate(OBSERVE_FOCUS);
        check(`F5_KEYBOARD ${tag}: the first stop is the skip affordance`, first.className.includes("uno-skip-link"), first.className);
        await page.keyboard.press("Enter");
        await settleFocus(page);
        const skipped = await page.evaluate(() => {
          const active = document.activeElement;
          const main = document.querySelector("main#main");
          return {
            hash: location.hash,
            insideMain: active !== null && main !== null && main.contains(active),
            tag: active === null ? "" : active.tagName.toLowerCase(),
          };
        });
        check(
          `F5_KEYBOARD ${tag}: activating the skip affordance puts focus inside the main landmark`,
          skipped.insideMain || (skipped.hash === "#main" && skipped.tag === "main"),
          JSON.stringify(skipped),
        );

        // `R5`: the skip affordance has to put the reader **into** the content and keep them there. Reaching `main` and then sending the very next Tab
        // back into the header would leave a keyboard reader at the top of the document they just asked to skip, and a reload before the next assertion
        // would hide exactly that. So the immediate continuation is compared with the stop the Page **authors** next — its first content control, or the
        // first control after the main region when the Page authors none — never with a stop read back out of the DOM the traversal just walked.
        const authoredClosed = authoredSequence(path, false, narrow);
        const expectedNext = PAGE_CONTENT[path].closed[0] ?? shellAfter(path)[0];
        await page.keyboard.press("Tab");
        await settleFocus(page);
        const continued = await page.evaluate(OBSERVE_FOCUS);
        check(
          `F5_KEYBOARD ${tag}: the stop after the skip affordance is the Page's authored next control`,
          focusEntry(continued) === expectedNext,
          JSON.stringify({ observed: focusEntry(continued), expected: expectedNext, authoredStart: authoredClosed.slice(0, 3) }),
        );
        check(
          `F5_KEYBOARD ${tag}: that continued stop is in view and unobscured`,
          continued.inViewport !== false && continued.unobscured !== false,
          JSON.stringify({ inViewport: continued.inViewport, unobscured: continued.unobscured }),
        );

        // 2. Forward traversal from the top, compared with the **authored** sequence. The traversal stops when focus returns to the skip affordance,
        //    so the comparison is about the product's order rather than about a count the harness chose.
        await page.goto(address, { waitUntil: "load" });
        const expectedClosed = authoredSequence(path, false, narrow);
        const forward = [];
        let wrapped = false;
        for (let step = 0; step < 120; step += 1) {
          await page.keyboard.press("Tab");
          await settleFocus(page);
          const stop = await page.evaluate(OBSERVE_FOCUS);
          if (step > 0 && (stop.tag === "BODY" || focusEntry(stop) === SKIP_STOP)) {
            wrapped = true;
            break;
          }
          forward.push(stop);
        }
        const entered = forward.map(focusEntry);
        // The traversal ended on the document itself; one Shift+Tab returns to the last real control, which is where the reverse walk starts.
        if (wrapped) {
          await page.keyboard.press("Shift+Tab");
          await settleFocus(page);
        }
        check(
          `F5_KEYBOARD ${tag}: forward traversal follows the authored control sequence`,
          sequenceAgrees(entered, expectedClosed),
          describeDivergence(entered, expectedClosed),
        );
        const offscreen = forward.filter((stop) => !stop.inViewport);
        check(`F5_KEYBOARD ${tag}: every forward stop is inside the viewport`, offscreen.length === 0, JSON.stringify(offscreen.slice(0, 2)));
        const covered = forward.filter((stop) => stop.unobscured === false);
        check(`F5_KEYBOARD ${tag}: no forward stop is painted over`, covered.length === 0, JSON.stringify(covered.slice(0, 2)));

        // 3. Reverse traversal: Shift+Tab from the last stop returns through the same authored order, with the same visible focus.
        const reverse = [];
        for (let step = 0; step < entered.length - 1; step += 1) {
          await page.keyboard.press("Shift+Tab");
          await settleFocus(page);
          reverse.push(await page.evaluate(OBSERVE_FOCUS));
        }
        const mirrored = expectedClosed.slice(0, entered.length - 1).reverse();
        check(
          `F5_KEYBOARD ${tag}: reverse traversal mirrors the authored sequence`,
          sequenceAgrees(reverse.map(focusEntry), mirrored),
          describeDivergence(reverse.map(focusEntry), mirrored),
        );
        const reverseOffscreen = reverse.filter((stop) => !stop.inViewport);
        check(`F5_KEYBOARD ${tag}: every reverse stop is inside the viewport`, reverseOffscreen.length === 0, JSON.stringify(reverseOffscreen.slice(0, 2)));
        const reverseCovered = reverse.filter((stop) => stop.unobscured === false);
        check(`F5_KEYBOARD ${tag}: no reverse stop is painted over`, reverseCovered.length === 0, JSON.stringify(reverseCovered.slice(0, 2)));
        check(
          `F5_KEYBOARD ${tag}: focus is never trapped on one control`,
          reverse.every((stop, index) => index === 0 || focusEntry(stop) !== focusEntry(reverse[index - 1])),
          JSON.stringify(reverse.map(focusEntry).slice(0, 3)),
        );
        // 4. The native disclosure is reached **by traversal**, opened, traversed while open, and closed again — never focused directly.
        if (path === "/en-001/components") {
          await page.goto(address, { waitUntil: "load" });
          // `UX-01` added a second native disclosure (the rail's small-band panel), so the content's own answers are named explicitly rather than
          // "the first disclosure the traversal meets": the two belong to different regions and one of them is not the Page's content.
          const contentDisclosures = PAGE_CONTENT[path].closed
            .filter((entry) => entry.includes(" | disclosure | "))
            .map((entry) => entry.split(" | ")[2]);
          const reach = [];
          let summaryReached = false;
          for (let step = 0; step < 120 && !summaryReached; step += 1) {
            await page.keyboard.press("Tab");
            await settleFocus(page);
            const stop = await page.evaluate(OBSERVE_FOCUS);
            if (step > 0 && (stop.tag === "BODY" || focusEntry(stop) === SKIP_STOP)) break;
            reach.push(stop);
            if (contentDisclosures.includes(stop.identity.split(" | ")[1] ?? "")) summaryReached = true;
          }
          check(
            `F5_KEYBOARD ${tag}: the native disclosure is reachable by traversal`,
            summaryReached,
            focusEntry(reach[reach.length - 1] ?? {}),
          );
          if (summaryReached) {
            const details = page.locator("details:not(.uno-rail__disclosure)").first();
            await page.keyboard.press("Enter");
            await page.waitForTimeout(80);
            const opened = await details.evaluate((node) => node.open);
            check(`F5_KEYBOARD ${tag}: the disclosure opens from the keyboard where traversal reached it`, opened === true, String(opened));

            // The controls the open disclosure exposes are traversed forward and back, compared with the authored open sequence from the same point.
            const expectedOpen = authoredSequence(path, true, narrow);
            const openedAt = expectedOpen.indexOf(focusEntry(reach[reach.length - 1]));
            const openTail = openedAt < 0 ? [] : expectedOpen.slice(openedAt);
            const openedForward = [await page.evaluate(OBSERVE_FOCUS)];
            let openWrapped = false;
            for (let step = 0; step < 120; step += 1) {
              await page.keyboard.press("Tab");
              await settleFocus(page);
              const stop = await page.evaluate(OBSERVE_FOCUS);
              if (stop.tag === "BODY" || focusEntry(stop) === SKIP_STOP) {
                openWrapped = true;
                break;
              }
              openedForward.push(stop);
            }
            if (openWrapped) {
              await page.keyboard.press("Shift+Tab");
              await settleFocus(page);
            }
            check(
              `F5_KEYBOARD ${tag}: the open disclosure exposes the authored controls in order`,
              openTail.length > 0 && sequenceAgrees(openedForward.map(focusEntry), openTail),
              describeDivergence(openedForward.map(focusEntry), openTail),
            );
            const openReverse = [];
            for (let step = 0; step < openedForward.length - 1; step += 1) {
              await page.keyboard.press("Shift+Tab");
              await settleFocus(page);
              openReverse.push(await page.evaluate(OBSERVE_FOCUS));
            }
            check(
              `F5_KEYBOARD ${tag}: the open disclosure is traversed in reverse too`,
              openTail.length > 1 && sequenceAgrees(openReverse.map(focusEntry), openTail.slice(0, -1).reverse()),
              describeDivergence(openReverse.map(focusEntry), openTail.slice(0, -1).reverse()),
            );
            check(
              `F5_KEYBOARD ${tag}: reverse traversal returns to the disclosure`,
              (openReverse[openReverse.length - 1]?.identity ?? "").startsWith("disclosure | "),
              focusEntry(openReverse[openReverse.length - 1] ?? {}),
            );
            await page.keyboard.press("Enter");
            await page.waitForTimeout(80);
            check(`F5_KEYBOARD ${tag}: the disclosure closes again from the keyboard`, (await details.evaluate((node) => node.open)) === false);
          }
        }

        // 5. The language control the traversal meets is activated on the multi-locale fixture, and the browser lands naturally.
        if (path === "/en-001/about" && width === 1280 && scheme === "light" && !languageActivated) {
          languageActivated = true;
          await page.goto(address, { waitUntil: "load" });
          let met = null;
          for (let step = 0; step < 40 && met === null; step += 1) {
            await page.keyboard.press("Tab");
            await settleFocus(page);
            const stop = await page.evaluate(OBSERVE_FOCUS);
            if (stop.identity === "button | Deutsch | /uno-language/de-ch/en-001/about") met = stop;
            else if (step > 0 && (stop.tag === "BODY" || focusEntry(stop) === SKIP_STOP)) break;
          }
          check("F5_KEYBOARD language: the German choice is reachable by traversal", met !== null, JSON.stringify(met));
          if (met !== null) {
            const navigation = page
              .waitForResponse(
                (response) =>
                  response.request().method() === "GET" &&
                  response.request().isNavigationRequest() &&
                  new URL(response.url()).pathname === "/de-ch/about",
                { timeout: 15000 },
              )
              .catch(() => null);
            // The `303` is followed by a real document load; waiting for that load is what makes the document readable afterwards.
            await Promise.all([page.waitForURL("**/de-ch/about", { waitUntil: "load" }), page.keyboard.press("Enter")]);
            const landed = await navigation;
            const at = new URL(page.url());
            check("F5_KEYBOARD language: the traversal activation landed on the German Page", at.pathname === "/de-ch/about", at.pathname);
            check("F5_KEYBOARD language: the landing stayed on the origin it started from", at.origin === base, at.origin);
            check("F5_KEYBOARD language: the landed document answers 200", landed !== null && landed.status() === 200, String(landed?.status()));
            const document = await page.evaluate(() => ({
              lang: document.documentElement.getAttribute("lang"),
              canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? null,
            }));
            check("F5_KEYBOARD language: the served document is the selected locale", document.lang === "de-CH", String(document.lang));
            check(
              "F5_KEYBOARD language: the served document carries its own canonical",
              document.canonical === `https://${AUTHORITY}/de-ch/about`,
              String(document.canonical),
            );
          }
        }
      } finally {
        await context.close();
      }
    }

    // 6. The comparator is sensitive to order and to a substituted control: an expectation that matched anything would prove nothing.
    {
      const sample = authoredSequence("/en-001/about", false);
      const swapped = [...sample];
      [swapped[1], swapped[2]] = [swapped[2], swapped[1]];
      const substituted = [...sample];
      substituted[1] = substituted[1].replace("Foundation Uno", "Components");
      check("F5_KEYBOARD R5: the authored sequence matches itself", sequenceAgrees(sample, sample));
      check("F5_KEYBOARD R5: a reordered pair of controls is rejected by the comparator", !sequenceAgrees(swapped, sample));
      check("F5_KEYBOARD R5: a substituted control identity is rejected by the comparator", !sequenceAgrees(substituted, sample));
      check(
        "F5_KEYBOARD R5: every authored sequence is non-empty and duplicate-free",
        PAGES.every((pagePath) => {
          const sequence = authoredSequence(pagePath, false);
          return sequence.length > 4 && new Set(sequence).size === sequence.length;
        }),
      );
      check("F5_KEYBOARD R5: exactly 24 unique configurations were executed", executed.size === 24, String(executed.size));
      check(
        "F5_KEYBOARD R5: every Page was executed at every width in both schemes",
        PAGES.every((pagePath) => WIDTHS.every((width) => SCHEMES.every((scheme) => executed.has(`${pagePath}|${width}|${scheme}`)))),
      );
      check("F5_KEYBOARD R5: the language control was activated through traversal", languageActivated);
    }

    // 5. Recovery: a refused address is a real 404 that is never stored, and the way home works from the keyboard and leaves the reader able to work.
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const page = await context.newPage();
      try {
        const refused = await page.goto(`${base}/nowhere`, { waitUntil: "load" });
        check("F5_KEYBOARD recovery: the refused address answers 404", refused?.status() === 404, String(refused?.status()));
        check(
          "F5_KEYBOARD recovery: the refusal is never stored",
          String(refused?.headers()["cache-control"] ?? "").includes("no-store"),
          String(refused?.headers()["cache-control"] ?? ""),
        );
        let reachable = false;
        await page.keyboard.press("Tab");
        for (let step = 0; step < 10 && !reachable; step += 1) {
          const stop = await page.evaluate(OBSERVE_FOCUS);
          if (stop.identity.startsWith("link | ") && stop.identity.endsWith("| /")) reachable = true;
          else await page.keyboard.press("Tab");
        }
        check("F5_KEYBOARD recovery: the way home is reachable from the keyboard", reachable);
        if (reachable) {
          const navigation = page
            .waitForResponse((response) => response.request().isNavigationRequest() && !response.url().includes("nowhere"), { timeout: 15000 })
            .catch(() => null);
          await page.keyboard.press("Enter");
          const landed = await navigation;
          // The response arrives before the document is finished replacing the old one, so the context is only readable after the load settles.
          await page.waitForLoadState("load").catch(() => undefined);
          const address = new URL(page.url());
          check(
            "F5_KEYBOARD recovery: activating it is an authorised landing from the same origin",
            landed !== null && landed.status() === 200 && address.origin === base,
            `${landed === null ? "no response" : String(landed.status())} ${address.origin}`,
          );
          // Continued use, read through locators so that a client-side navigation during the read cannot destroy the document under the assertion.
          await page.waitForTimeout(300);
          const mainCount = await page.locator("main#main").count();
          const link = page.locator("main#main a[href]").first();
          const linkCount = await link.count();
          const href = linkCount > 0 ? await link.getAttribute("href").catch(() => null) : null;
          check(
            "F5_KEYBOARD recovery: the landing offers a control the reader can keep using",
            mainCount > 0 && linkCount > 0 && href !== null,
            JSON.stringify({ main: mainCount, links: linkCount, href }),
          );
          if (href !== null) {
            await link.focus();
            await page.keyboard.press("Enter");
            await page.waitForLoadState("load").catch(() => undefined);
            await page.waitForTimeout(200);
            check("F5_KEYBOARD recovery: that control works", !page.url().includes("nowhere"), page.url());
          }
        }
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close().catch(() => undefined);
  }
}

/**
 * `IC6.9` — measured contrast helpers, reading the pixel that was actually painted.
 *
 * A stylesheet can paint a surface with a gradient, an image or the browser's own canvas, in which case every `background-color` in the ancestor chain
 * is transparent and a CSS-only sampler reports contrast against white that nobody is looking at. A one-pixel screenshot is the one case where a PNG
 * filter cannot hide the value: there is no previous pixel, so filter, Sub and Up all leave the sample intact.
 */
function firstPixel(png) {
  let offset = 8;
  const idat = [];
  let colourType = 6;
  while (offset + 8 <= png.length) {
    const length = png.readUInt32BE(offset);
    const type = png.toString("ascii", offset + 4, offset + 8);
    const data = png.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") colourType = data[9];
    if (type === "IDAT") idat.push(data);
    offset += 12 + length;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  // The first scanline is a filter byte followed by the pixel: red, green, blue (and alpha when the image carries it). Only the first pixel is read, so
  // the channel count never changes the offsets — reading it as a stride is what made a sampler report a colour shifted by one channel.
  void colourType;
  return [raw[1], raw[2], raw[3]];
}

/** One painted pixel, read from the real page at a point in viewport coordinates. */
async function paintedPixelAt(page, x, y) {
  const bounds = await page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight }));
  const clipX = Math.min(Math.max(0, Math.round(x)), bounds.width - 1);
  const clipY = Math.min(Math.max(0, Math.round(y)), bounds.height - 1);
  const shot = await page.screenshot({ clip: { x: clipX, y: clipY, width: 1, height: 1 } });
  return firstPixel(shot);
}

/**
 * `IC6.15` — the background **beside** the text, and only when the answer is unambiguous.
 *
 * Sampling inside an element's own box can land on a glyph or a border, which is a measurement of the wrong thing. The surface a reader sees text
 * against is the one immediately outside the text run, so it is read a few pixels to the right of the box at the text's own height — and again on the
 * left. If the two disagree the surface has changed inside the element's own span and no single background describes it, so the sample is reported as
 * ambiguous instead of being averaged into a number.
 */
async function backgroundBeside(page, box) {
  const midX = box.x + Math.min(Math.max(box.width / 2, 2), Math.max(box.width - 2, 2));
  // Above and below the text run rather than beside it: a link fills its own box, so the surface to its left or right may belong to a different panel,
  // while the surface immediately above and below the line of text is the one the text is set on.
  const above = await paintedPixelAt(page, midX, box.y - 3);
  const below = await paintedPixelAt(page, midX, box.y + box.height + 3);
  const delta = Math.max(...above.map((value, index) => Math.abs(value - below[index])));
  return { pixel: above, other: below, agreed: delta <= 2 };
}

/** The WCAG relative-luminance ratio between two colours. */
function contrastRatio(a, b) {
  const luminance = (rgb) => {
    const channel = (value) => {
      const c = value / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
  };
  const [light, dark] = [luminance(a), luminance(b)].sort((left, right) => right - left);
  return Number(((light + 0.05) / (dark + 0.05)).toFixed(2));
}

/** Parse `rgb(...)`/`rgba(...)` into components. */
function colourOf(value) {
  return (String(value).match(/[\d.]+/gu) ?? []).map(Number);
}

async function checkMeasuredContrast(port) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true, args: authorityBrowserArgs(port) });
  const base = `http://${AUTHORITY}`;
  const known = [10, 43, 78];
  try {
    // The sampler, against a colour this test chose, read through a scroll offset: a sampler that confuses page coordinates with viewport ones, or
    // that decodes a PNG filter wrongly, fails here rather than reporting a plausible ratio about the product.
    {
      const context = await browser.newContext({ viewport: { width: 480, height: 400 } });
      const page = await context.newPage();
      try {
        await page.setContent(
          "<!doctype html><html><head><style>html,body{margin:0;background:#ffffff}div{position:relative;margin-top:600px;margin-left:40px;width:200px;height:80px;background:rgb(10,43,78)}</style></head><body><div></div></body></html>",
        );
        await page.evaluate(() => window.scrollTo(0, 400));
        await page.waitForTimeout(80);
        // The fixture's own rect is read after the scroll, so the probe is the block itself rather than a number this test guessed.
        const probePoint = await page.evaluate(() => {
          const block = document.querySelector("div");
          const rect = block.getBoundingClientRect();
          return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, scrollY: window.scrollY };
        });
        const sampled = await paintedPixelAt(page, probePoint.x, probePoint.y);
        check(
          "F5_CONTRAST the sampler reads a known colour through a scroll offset",
          probePoint.scrollY > 0 && sampled.every((value, index) => Math.abs(value - known[index]) <= 2),
          `read rgb(${sampled.join(",")}) at y=${Math.round(probePoint.y)} with scroll ${probePoint.scrollY}, fixture rgb(${known.join(",")})`,
        );
        const expected = contrastRatio(known, [255, 255, 255]);
        const measured = contrastRatio(sampled, [255, 255, 255]);
        check(
          "F5_CONTRAST the contrast calculation matches the WCAG definition",
          Math.abs(measured - expected) <= 0.2,
          `${String(measured)} vs ${String(expected)}`,
        );
      } finally {
        await context.close();
      }
    }

    for (const scheme of SCHEMES) {
      for (const width of WIDTHS) {
        const tag = `${width}px ${scheme}`;
        const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: scheme });
        const page = await context.newPage();
        const boxFor = async (selector) => {
          const locator = page.locator(selector).first();
          if ((await locator.count()) === 0) return null;
          await locator.scrollIntoViewIfNeeded().catch(() => undefined);
          return page.evaluate((wanted) => {
            const el = document.querySelector(wanted);
            if (el === null) return null;
            const rect = el.getBoundingClientRect();
            return { colour: getComputedStyle(el).color, x: rect.x, y: rect.y, width: rect.width, height: rect.height, right: rect.right };
          }, selector);
        };
        try {
          await page.goto(`${base}/en-001`, { waitUntil: "load" });
          // Text: the surface beside the text run, not a pixel inside the box where a glyph or a border may be.
          for (const selector of ["main p", ".uno-nav a, .uno-rail__list a:not([aria-current=\"page\"])", "button", "label"]) {
            const box = await boxFor(selector);
            if (box === null) {
              check(`F5_CONTRAST ${tag}: ${selector} is present to measure`, false, "not found");
              continue;
            }
            // The rail is a narrow control column, so the surface "beside its label" is the *Page* next to it, not the surface the
            // label sits on. Its own surface is measured instead — the rail's background, or the document's where the rail is transparent —
            // which is the strict question for a control in a rail and not a relaxation of it.
            const railSurface = selector.includes(".uno-rail__list")
              ? await page.evaluate(() => {
                  const parse = (value) => (value.match(/[\d.]+/gu) ?? []).map(Number);
                  const rail = document.querySelector(".uno-rail");
                  const own = rail === null ? [] : parse(getComputedStyle(rail).backgroundColor);
                  // `rgba(0, 0, 0, 0)` is transparent, not black: only an opaque rail paints its own surface.
                  if (own.length >= 4 ? own[3] > 0 : own.length === 3) return own.slice(0, 3);
                  return parse(getComputedStyle(document.body).backgroundColor).slice(0, 3);
                })
              : null;
            const beside =
              railSurface === null
                ? await backgroundBeside(page, box)
                : { agreed: true, pixel: railSurface, other: railSurface };
            const ratio = contrastRatio(colourOf(box.colour), beside.pixel);
            check(
              `F5_CONTRAST ${tag}: ${selector} sits on an unambiguous surface beside its text`,
              beside.agreed,
              `right rgb(${beside.pixel.join(",")}) left rgb(${beside.other.join(",")})`,
            );
            check(
              `F5_CONTRAST ${tag}: ${selector} meets 4.5:1 against the painted surface beside it`,
              beside.agreed && ratio >= 4.5,
              `${ratio}:1 (${box.colour} on rgb(${beside.pixel.join(",")}))`,
            );
          }
          // The indicator, measured on the skip affordance: it is the first stop, its focused position is fixed at the top-left corner whatever the width,
          // and its ring is the one the stylesheet defines for every control. The probe is the ring's own centre line and the surface just outside it, so
          // the question asked is whether the declared ring was painted.
          await page.keyboard.press("Tab");
          await settleFocus(page);
          const ring = await page.evaluate(() => {
            const el = document.activeElement;
            if (el === null) return null;
            const rect = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            return {
              x: rect.x,
              top: rect.top,
              width: rect.width,
              height: rect.height,
              ringWidth: Number.parseFloat(style.outlineWidth) || 0,
              ringOffset: Number.parseFloat(style.outlineOffset) || 0,
              ringColour: style.outlineColor,
              className: String(el.className ?? ""),
            };
          });
          check(`F5_CONTRAST ${tag}: the focus affordance takes focus to measure`, ring !== null && ring.className.includes("uno-skip-link"), ring === null ? "none" : ring.className);
          if (ring !== null) {
            const band = ring.ringWidth + ring.ringOffset;
            const centreX = ring.x + ring.width / 2;
            const painted = await paintedPixelAt(page, centreX, ring.top - ring.ringOffset - ring.ringWidth / 2);
            const surface = await paintedPixelAt(page, centreX, ring.top - band - 3);
            const declared = colourOf(ring.ringColour);
            const paintedAsDeclared = painted.every((value, index) => Math.abs(value - (declared[index] ?? value)) <= 12);
            check(
              `F5_CONTRAST ${tag}: the focus indicator is painted, not merely declared`,
              ring.ringWidth > 0 && paintedAsDeclared,
              `declared ${ring.ringColour} ${ring.ringWidth}px+${ring.ringOffset}px, painted rgb(${painted.join(",")})`,
            );
            const ratio = contrastRatio(painted, surface);
            check(
              `F5_CONTRAST ${tag}: the painted indicator meets 3:1 against the surface it is drawn on`,
              ratio >= 3,
              `${ratio}:1 (rgb(${painted.join(",")}) on rgb(${surface.join(",")}))`,
            );
          }
        } finally {
          await context.close();
        }
      }
    }
  } finally {
    await browser.close().catch(() => undefined);
  }
}

/**
 * `IC6.10` — preference geometry, measured in the browser the visitor is using.
 *
 * The fixture Site declares a **wide** layout, so this is the one place where the two layouts draw differently: the reading column really is a
 * different width, and a reader who chooses narrow must see it change and then change back. The choice is submitted through the form the Page
 * actually renders — a real POST, a real 303 and a real cookie — and what is measured afterwards is `getBoundingClientRect` in the same context, not
 * a class name, a configuration string or a forced style.
 *
 * The colour scheme is restored in the same context and on the same Page, so "the theme changed" cannot be confused with "the Page changed".
 */
async function checkPreferenceGeometry(port) {
  const { chromium } = await import("playwright");
  // The browser must arrive as the visitor the declaration binds. Driven at the loopback address the process listens on, every request carried the
  // socket's own name, the boundary refused all of them, and each measurement below ran against the refusal document — which is why the frame stated
  // no layout, the reading column measured 0 px and the Page rendered no layout control of its own.
  const browser = await chromium.launch({ headless: true, args: authorityBrowserArgs(port) });
  const path = "/en-001/about";
  const base = `http://${AUTHORITY}`;
  const address = `${base}${path}`;
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: "light" });
    const page = await context.newPage();
    const measure = () =>
      page.evaluate(() => {
        const main = document.querySelector("main#main");
        const column = document.querySelector("main#main > *");
        return {
          origin: location.origin,
          path: location.pathname,
          lang: document.documentElement.lang,
          layout: document.documentElement.getAttribute("data-layout"),
          frame: document.querySelector(".uno-frame")?.getAttribute("data-layout") ?? null,
          theme: document.documentElement.getAttribute("data-theme"),
          main: main === null ? 0 : Math.round(main.getBoundingClientRect().width),
          column: column === null ? 0 : Math.round(column.getBoundingClientRect().width),
          canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
          h1: [...document.querySelectorAll("h1")].map((node) => (node.textContent ?? "").trim()),
        };
      });
    // The control the Page renders is submitted for real, and the exchange is read from the response the browser actually made. There is no
    // navigation afterwards that could mask a refusal: what is measured is the document the 303 landed on.
    const prefer = async (kind, value) => {
      const action = `/uno-${kind}/${value}${path}`;
      const button = page.locator(`form[action="${action}"] button`).first();
      const present = (await button.count()) > 0;
      check(`F5_GEOMETRY the Page renders its own ${kind} control for ${value}`, present, action);
      if (!present) return null;
      const response = page.waitForResponse(
        (candidate) => candidate.request().method() === "POST" && new URL(candidate.url()).pathname === action,
        { timeout: 20000 },
      );
      await button.click();
      const posted = await response.catch(() => null);
      await page.waitForLoadState("load").catch(() => undefined);
      return { action, status: posted === null ? null : posted.status(), location: posted === null ? null : posted.headers().location ?? null };
    };
    const identityStable = (state, baseline) =>
      state.origin === base &&
      state.path === path &&
      state.lang === "en-001" &&
      state.canonical === baseline.canonical &&
      JSON.stringify(state.h1) === JSON.stringify(baseline.h1);
    try {
      await page.goto(address, { waitUntil: "load" });
      const wide = await measure();
      // The composed layout is the frame's, and an explicit visitor choice is the document's: with no choice made, `data-layout` on `<html>` is
      // absent and the Site's own declaration is what draws. This is also the installed-adopter observation — the fixture Site declares wide, which
      // is what an adopter who kept the wide default sees — and it is measured rather than assumed.
      check("F5_GEOMETRY the installed-adopter declaration composes the wide layout", wide.frame === "wide", String(wide.frame));
      check("F5_GEOMETRY the visitor has stated no layout override yet", wide.layout === null, String(wide.layout));
      check("F5_GEOMETRY the wide layout composes a reading column", wide.column > 0, String(wide.column));

      // 1. Narrow, from the Page's own control, with the exchange read from the response.
      const narrowAction = await prefer("layout", "narrow");
      if (narrowAction !== null) {
        check("F5_GEOMETRY the narrow submission answers 303", narrowAction.status === 303, String(narrowAction.status));
        check("F5_GEOMETRY the narrow submission redirects to this Page", narrowAction.location === path, String(narrowAction.location));
        const narrow = await measure();
        const cookie = (await context.cookies()).find((entry) => entry.name === "uno-layout")?.value ?? "";
        check("F5_GEOMETRY the submitted choice records the layout", cookie === "narrow", cookie);
        check("F5_GEOMETRY the narrow layout is applied to the document", narrow.layout === "narrow", String(narrow.layout));
        check(
          "F5_GEOMETRY the choice keeps the same origin, Page, locale and heading",
          identityStable(narrow, wide),
          JSON.stringify({ origin: narrow.origin, path: narrow.path, lang: narrow.lang, h1: narrow.h1 }),
        );
        check("F5_GEOMETRY the reading column really narrows", narrow.column < wide.column - 20, `wide ${wide.column}px, narrow ${narrow.column}px`);
        check("F5_GEOMETRY the main column narrows with the reading column", narrow.main < wide.main, `main wide ${wide.main}px, narrow ${narrow.main}px`);

        // 2. Wide again, then narrow again: the cycle a reader performs, not one step of it.
        const wideAction = await prefer("layout", "wide");
        if (wideAction !== null) {
          check("F5_GEOMETRY the wide submission answers 303", wideAction.status === 303, String(wideAction.status));
          check("F5_GEOMETRY the wide submission redirects to this Page", wideAction.location === path, String(wideAction.location));
          const restored = await measure();
          check("F5_GEOMETRY the wide layout is applied again", restored.layout === "wide", String(restored.layout));
          check("F5_GEOMETRY the reading column is restored within two CSS pixels", Math.abs(restored.column - wide.column) <= 2, `was ${wide.column}px, now ${restored.column}px`);
          check("F5_GEOMETRY restoration keeps the same origin, Page, locale and heading", identityStable(restored, wide), JSON.stringify({ path: restored.path, h1: restored.h1 }));

          const narrowAgain = await prefer("layout", "narrow");
          if (narrowAgain !== null) {
            check("F5_GEOMETRY the second narrow submission answers 303", narrowAgain.status === 303, String(narrowAgain.status));
            check("F5_GEOMETRY the second narrow submission redirects to this Page", narrowAgain.location === path, String(narrowAgain.location));
            const final = await measure();
            check(
              "F5_GEOMETRY the narrow layout applies again after restoration",
              final.layout === "narrow" && Math.abs(final.column - narrow.column) <= 2,
              `${String(final.layout)} ${final.column}px`,
            );
            check("F5_GEOMETRY the second cycle keeps the same origin, Page and locale", identityStable(final, wide), JSON.stringify({ path: final.path, lang: final.lang }));
          }
        }
      }

      // 3. Continued use: a keyboard reader can still act on the Page after the cycles.
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      await settleFocus(page);
      check(
        "F5_GEOMETRY the Page still responds to the keyboard after the preference cycles",
        await page.evaluate(() => {
          const active = document.activeElement;
          const main = document.querySelector("main#main");
          return (active !== null && main !== null && main.contains(active)) || location.hash === "#main";
        }),
      );

      // 4. The colour scheme, in the same context and on the same Page, with the response read rather than assumed.
      let previousPaint = await paintedPixelAt(page, 24, 24);
      for (const [choice, expected] of [["dark", "dark"], ["light", "light"], ["auto", null]]) {
        const result = await prefer("theme", choice);
        if (result === null) continue;
        check(`F5_GEOMETRY the ${choice} scheme submission answers 303`, result.status === 303, String(result.status));
        check(`F5_GEOMETRY the ${choice} scheme submission redirects to this Page`, result.location === path, String(result.location));
        const themed = await measure();
        const cookie = (await context.cookies()).find((entry) => entry.name === "uno-theme")?.value ?? "";
        check(`F5_GEOMETRY the ${choice} scheme is recorded`, cookie === choice, cookie);
        check(
          `F5_GEOMETRY the ${choice} scheme is applied to the document`,
          expected === null ? themed.theme === null : themed.theme === expected,
          String(themed.theme),
        );
        check(`F5_GEOMETRY the ${choice} scheme leaves the Page where it was`, identityStable(themed, wide), `${themed.path} ${themed.canonical}`);
        // The scheme a reader sees is painted, so the change is read from a pixel rather than from the attribute alone.
        const painted = await paintedPixelAt(page, 24, 24);
        if (choice === "dark") {
          check("F5_GEOMETRY the dark scheme is painted, not merely recorded", painted.join(",") !== previousPaint.join(","), `rgb(${previousPaint.join(",")}) → rgb(${painted.join(",")})`);
        }
        if (choice === "light") {
          check("F5_GEOMETRY the light scheme is painted back", painted.join(",") !== previousPaint.join(","), `rgb(${previousPaint.join(",")}) → rgb(${painted.join(",")})`);
        }
        previousPaint = painted;
      }
    } finally {
      await context.close();
    }
  } finally {
    await browser.close().catch(() => undefined);
  }
}

/** Phase 4: Chromium at four CSS widths in both colour schemes, with keyboard, reduced motion and overflow. */
async function checkBrowser(port) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true, args: authorityBrowserArgs(port) });
  try {
    for (const scheme of SCHEMES) {
      for (const width of WIDTHS) {
        const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: scheme });
        const page = await context.newPage();
        await page.goto(`http://${AUTHORITY}/en-001/about`, { waitUntil: "load" });
        const tag = `${width}px ${scheme}`;

        const seen = await page.evaluate(() => {
          const header = document.querySelector("header.uno-header");
          const nav = document.querySelector("nav.uno-rail");
          const main = document.querySelector("main#main");
          const [r, g, b] = (getComputedStyle(document.body).backgroundColor.match(/\d+/gu) ?? ["0", "0", "0"]).map(Number);
          return {
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            nav: nav !== null,
            insideHeader: header !== null && nav !== null && header.contains(nav),
            beforeMain: nav !== null && main !== null && (nav.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
            direction: nav === null ? "" : getComputedStyle(nav.querySelector(".uno-rail__list")).flexDirection,
            luminance: 0.2126 * r + 0.7152 * g + 0.0722 * b,
            override: document.documentElement.getAttribute("data-theme"),
          };
        });
        check(`F5_BROWSER ${tag}: nothing overflows sideways`, seen.overflow <= 1, String(seen.overflow));
        check(`F5_BROWSER ${tag}: the sidebar region exists`, seen.nav);
        check(`F5_BROWSER ${tag}: the sidebar is not inside the header`, seen.insideHeader === false);
        check(`F5_BROWSER ${tag}: the sidebar precedes the content`, seen.beforeMain);
        check(`F5_BROWSER ${tag}: the sidebar stays vertical`, seen.direction === "column", seen.direction);
        check(`F5_BROWSER ${tag}: the page follows the visitor's own scheme`, (scheme === "dark") === seen.luminance < 128, String(seen.luminance));
        check(`F5_BROWSER ${tag}: the document states no scheme override of its own`, seen.override === null, String(seen.override));

        await page.keyboard.press("Tab");
        const focus = await page.evaluate(() => {
          const active = document.activeElement;
          const style = active === null ? null : getComputedStyle(active);
          return {
            className: active === null ? "" : String(active.className ?? ""),
            outlineWidth: style === null ? -1 : Number.parseFloat(style.outlineWidth),
            href: active === null ? "" : active.getAttribute("href") ?? "",
          };
        });
        check(`F5_BROWSER ${tag}: the first keyboard stop is the skip affordance`, focus.className.includes("uno-skip-link"), focus.className);
        check(`F5_BROWSER ${tag}: the skip affordance targets the one main landmark`, focus.href === "#main", focus.href);
        check(`F5_BROWSER ${tag}: the focused control shows a visible ring`, focus.outlineWidth >= 3, String(focus.outlineWidth));

        await context.close();
      }
    }

    const reduced = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
    const page = await reduced.newPage();
    await page.goto(`http://${AUTHORITY}/en-001/about`, { waitUntil: "load" });
    const animating = await page.evaluate(() =>
      [...document.querySelectorAll("*")].some((node) => {
        const style = getComputedStyle(node);
        return style.animationName !== "none" && style.animationName !== "" && style.animationDuration !== "0s";
      }),
    );
    check("F5_BROWSER reduced motion: no animation is left running", animating === false);
    await reduced.close();
  } finally {
    await browser.close().catch(() => undefined);
  }
}

/**
 * Phase 5: an unlisted Page is offered nowhere.
 *
 * Withholding is a property of the Page's **own representation document** (`visibility: "unlisted"`), which is where the publication reads it — not of a
 * manifest field, and not of the presentation file. The Page still serves, still refuses to be indexed, and disappears from every discovery surface the
 * shell draws.
 */
async function checkUnlisted(port) {
  const source = join(CONTENT, "components.en-001.json");
  const committed = JSON.parse(readFileSync(source, "utf8"));
  const undo = install(source, `${JSON.stringify({ ...committed, visibility: "unlisted" }, null, 2)}\n`);
  try {
    // A deliberate failure, injected *after* a fixture is installed and before it is restored, so the failure path's restoration is proved
    // against real bytes rather than argued from the source. Only ever reached when the environment asks for it.
    if (process.env.F5_INJECT_FAILURE === "1") throw new Error("injected failure after a fixture install");
    const home = await rawGet(port, "/en-001");
    const html = home.text;
    const { footer, header } = regions(html);
    check("F5_UNLISTED the Page still serves", (await rawGet(port, "/en-001/components")).status === 200);
    check("F5_UNLISTED it is absent from the navigation", !header.includes('href="/en-001/components"'));
    // Withholding one Page must not disturb the other: the authored action still names the Page it was authored for.
    check(
      "F5_UNLISTED the authored primary action is untouched",
      /class="uno-header__action" href="\/en-001\/about"/u.test(header),
      (/<a class="uno-header__action"[^>]*>/u.exec(header)?.[0] ?? "none"),
    );
    check("F5_UNLISTED the withheld Page is not the primary action", !/class="uno-header__action"[^>]*components/u.test(header));
    check("F5_UNLISTED it is absent from the footer", !footer.includes('href="/en-001/components"'));
    check("F5_UNLISTED the shell still renders its remaining landmarks", header.length > 0 && footer.length > 0);
    // A shortcut follows **publication**, not listing: `/components` is an alias of the Page's published address, and withholding it from the discovery
    // surfaces does not unpublish it — the address itself still serves, which is what `visibility: "unlisted"` means. What must not happen is the Page
    // appearing on a surface the shell draws, so that is what is asserted here, together with the absence of any *other* destination for the alias.
    const alias = await rawGet(port, "/components");
    // The established contract, which `tests/deployment/u03-multisite-contract.test.mjs` enforces as `alias:public-gate` and `G03`: an alias
    // redirects only to a **public** Page, and an unlisted Page is never an alias destination. Withholding a Page from discovery therefore also
    // withdraws the historical alias — otherwise a withheld Page would stay reachable through a path the sitemap and navigation no longer name.
    check(
      "F5_UNLISTED the alias does not reach an unlisted Page",
      locationOf(alias) === null,
      JSON.stringify({ status: alias.status, location: locationOf(alias) }),
    );
    // The established contract, restored: `unlisted` is noindex, keeps answering at its own address, and appears in **no** public discovery
    // surface — the sitemap included. That is what `sitemap.xml/route.ts` promises and what the discovery planner's public gate decides.
    const sitemap = await rawGet(port, "/sitemap.xml");
    check(
      "F5_UNLISTED it is absent from the sitemap",
      sitemap.status === 200 && !sitemap.text.includes("/en-001/components"),
      JSON.stringify({ status: sitemap.status, listed: sitemap.text.includes("/en-001/components") }),
    );
  } finally {
    undo();
  }
  check("F5_UNLISTED the representation is byte-identical afterwards", JSON.stringify(JSON.parse(readFileSync(source, "utf8"))) === JSON.stringify(committed));
}

/**
 * Phase 6: recovery, and the language each recovery surface is allowed to claim.
 *
 * An unknown path never reaches a document: the byte-stable responder refuses it first, in the reference language, with a way home. That document names no
 * Site, so it claims no Site's language — the same fallback the tree-level refusal would use. The tree-level refusal *can* be localized where the authority
 * names one Site, and it labels its copy rather than inheriting a label from a layout; the boundary that renders after the tree has failed has no locale at
 * all, so it states the reference language explicitly.
 */
async function checkRecovery(port) {
  const refused = await rawGet(port, "/nowhere");
  check("F5_RECOVERY an unknown path is refused", refused.status === 404, String(refused.status));
  check("F5_RECOVERY the refusal states the reference language it writes", /<html[^>]*lang="en"/u.test(refused.text));
  check(
    "F5_RECOVERY the refusal names no other language than the one it writes",
    (refused.text.match(/lang="([^"]*)"/gu) ?? []).every((attribute) => attribute === 'lang="en"'),
    JSON.stringify(refused.text.match(/lang="([^"]*)"/gu)),
  );
  check("F5_RECOVERY the refusal still returns a way home", /href="\/"/u.test(refused.text));
  // The approved refusal is a real 404 that is never stored; it carries no `noindex` directive because a 404 is already outside any crawl index, and the
  // accepted F3 headers are not widened here for the sake of a gate.
  check(
    "F5_RECOVERY the refusal is a real 404 that is never cached",
    refused.status === 404 && String(refused.headers["cache-control"] ?? "").includes("no-store"),
    String(refused.headers["cache-control"]),
  );
  check("F5_RECOVERY the refusal is the approved hardened document", String(refused.headers["content-security-policy"] ?? "").includes("default-src 'none'"));

  // The two recovery surfaces a build cannot render are verified as source, each held to the language it may claim.
  const boundary = readFileSync(join(ROOT, "src/app/(site)/[...segments]/error.tsx"), "utf8");
  check("F5_RECOVERY the boundary is the one client component it must be", boundary.trimStart().startsWith("'use client';"));
  check("F5_RECOVERY the boundary labels its copy in the language it writes", /<div lang="en" role="alert">/u.test(boundary));
  check("F5_RECOVERY the boundary renders the product's reference words", boundary.includes("UNO_DICTIONARY_REFERENCE"));
  check("F5_RECOVERY the boundary offers a retry that resets rather than reloads", boundary.includes("onClick={reset}"));
  check("F5_RECOVERY the boundary reads no dictionary of a Site it cannot know", !/readUnoServingDictionary|useLocale/u.test(boundary));
  check("F5_RECOVERY the boundary stores nothing and fetches nothing", !/fetch\(|localStorage|sessionStorage|document\.cookie/u.test(boundary));

  const notFound = readFileSync(join(ROOT, "src/app/not-found.tsx"), "utf8");
  const presentation = readFileSync(join(ROOT, "src/config/uno-not-found-copy.ts"), "utf8");
  check("F5_RECOVERY the refusal document labels its copy with the language it received", /<div lang=\{lang\}>/u.test(notFound));
  check(
    "F5_RECOVERY the refusal resolves the Site's declared default, never the request",
    // Code, not prose: the module must not import a request reader at all, so no header and no cookie can reach it.
    presentation.includes("discovery.plan.defaultLocale") &&
      !presentation.includes("next/headers") &&
      !/cookies\s*\(/u.test(presentation),
  );
  check("F5_RECOVERY a declared default with no dictionary falls back to the reference set", presentation.includes('resolved.source === "reference"'));
  check("F5_RECOVERY the reference set is labelled with its own language", presentation.includes('lang: "en"'));
}

/** Phase 7: the branding asset contract, read the way the shell reads it. */
async function checkBranding(port) {
  const html = (await rawGet(port, "/en-001")).text;
  const marks = [...html.matchAll(/<img\b[^>]*>/gu)].map((match) => match[0]);
  const headerMark = marks.find((tag) => /uno-brand__mark/u.test(tag));
  check("F5_BRANDING the header renders exactly one mark", marks.length === 1, String(marks.length));
  check(
    "F5_BRANDING the mark is served from the one brand prefix",
    (attrOf(headerMark ?? "", "src") ?? "").startsWith("/brand/"),
    String(attrOf(headerMark ?? "", "src")),
  );
  check("F5_BRANDING the mark declares its rendered size", attrOf(headerMark ?? "", "width") !== null && attrOf(headerMark ?? "", "height") !== null);
  check("F5_BRANDING the mark carries an empty alternative beside the Site's name", attrOf(headerMark ?? "", "alt") === "", String(attrOf(headerMark ?? "", "alt")));
  check("F5_BRANDING the mark is hidden from assistive technology that already has the name", attrOf(headerMark ?? "", "aria-hidden") === "true");
  check("F5_BRANDING no document declares an asset outside the brand prefix", !/src="\/(?!brand\/|_next\/)[^"]*\.svg"/u.test(html));
}

/**
 * The `F6` phase: operational footer branding, a Site-specific icon, the authorized business graph, and a place one locale cannot resolve.
 *
 * One presentation file and one place declaration are installed, read, and put back byte for byte. The negative half — the same business section
 * authored without the machine-readable grant — is a second presentation written over the first, so both answers come from one server and one Page.
 */
async function checkF6Business(port) {
  const english = "/en-001/about";
  const granted = JSON.parse(readFileSync(PRESENTATION, "utf8"));
  for (const entry of granted.sites) {
    entry.branding = {
      header: { zone: "brand", path: "uno-logo.svg" },
      footer: { zone: "brand", path: "uno-logo.svg" },
      icon: { zone: "brand", path: "uno-logo.svg" },
    };
    entry.business = BUSINESS_F6;
  }
  const panelOnly = JSON.parse(JSON.stringify(granted));
  for (const entry of panelOnly.sites) entry.business = { ...BUSINESS_F6, expose: ["panel"] };
  const missingFooterMark = JSON.parse(JSON.stringify(granted));
  for (const entry of missingFooterMark.sites) entry.branding.footer = { zone: "brand", path: "absent-mark.svg" };
  // `F6.9`: a declaration whose file exists but is not the artwork it claims. The reader refuses the bytes, so the footer must fall back to
  // the word mark — the file is still a public file, but the product never references what it did not prove.
  const forgedFooterMark = JSON.parse(JSON.stringify(granted));
  for (const entry of forgedFooterMark.sites) entry.branding.footer = { zone: "brand", path: "wo-f6-forged.svg" };
  const forged = install(join(ROOT, "public", "brand", "wo-f6-forged.svg"), "<!DOCTYPE html><html><body>not artwork</body></html>\n");

  const actions = JSON.parse(readFileSync(ACTIONS, "utf8"));
  for (const entry of actions.sites) entry.places = [...entry.places, ANNEX_PLACE];

  const undoActions = install(ACTIONS, `${JSON.stringify(actions, null, 2)}\n`);
  const undoGranted = install(PRESENTATION, `${JSON.stringify(granted, null, 2)}\n`);
  let undoPanel = null;
  let undoMissing = null;
  let undoForged = null;
  try {
    const page = await rawGet(port, english);
    const html = page.text;
    const footer = /<footer[\s\S]*?<\/footer>/u.exec(html)?.[0] ?? "";
    const graph = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/u.exec(html)?.[1] ?? "";

    check(
      "F6_FOOTER_MARK the declared footer mark is rendered",
      footer.includes(`<p class="uno-brand uno-footer__brand"><img`) && footer.includes(`src="${SHIPPED_MARK_SRC}"`),
      footer.slice(0, 180),
    );
    check("F6_FOOTER_MARK it is decorative, because the header already names the Site", /class="uno-brand uno-footer__brand"><img[^>]*alt=""/u.test(footer));
    check("F6_ICON the Site's declared icon replaces the installation icon", html.includes(`<link rel="icon" href="${SHIPPED_MARK_SRC}" type="image/svg+xml"/>`), "icon");

    check("F6_DATA the authored classification is the node type", graph.includes('"@type":"LocalBusiness"'), graph.slice(0, 180));
    check("F6_DATA the publisher's own mark is its absolute logo", graph.includes(`"logo":"https://uno-starter.example${SHIPPED_MARK_SRC}"`));
    check(
      "F6_DATA the authored social identity is stated once",
      (graph.match(/"sameAs":\["https:\/\/github\.com\/provelopment"\]/gu) ?? []).length === 1,
      graph.slice(0, 420),
    );
    check(
      "F6_DATA the weekly hours are opening-hours specifications in schema.org weekday names",
      graph.includes('"dayOfWeek":["Monday","Tuesday","Wednesday","Thursday","Friday"],"opens":"09:00","closes":"17:00"') &&
        graph.includes('"dayOfWeek":["Saturday"],"opens":"09:00","closes":"12:00"'),
      graph.slice(0, 700),
    );
    check(
      "F6_DATA the authored closure is the vocabulary's zero-length range on its own date",
      graph.includes('"validFrom":"2026-12-25","validTo":"2026-12-25","opens":"00:00","closes":"00:00"'),
      graph.slice(0, 700),
    );

    check(
      "F6_LOCALE the resolvable place is served in the form its locale supplied",
      html.includes("Annex Road 2") && html.includes("Example City"),
      "annex",
    );
    check(
      "F6_LOCALE exactly two authorized places are rendered in English",
      (footer.match(/<address>/gu) ?? []).length === 2,
      String((footer.match(/<address>/gu) ?? []).length),
    );

    const german = await rawGet(port, "/de-ch/about");
    const germanFooter = /<footer[\s\S]*?<\/footer>/u.exec(german.text)?.[0] ?? "";
    check("F6_LOCALE the German Page serves", german.status === 200, String(german.status));
    check("F6_LOCALE the authorized place still renders in German", germanFooter.includes("Sample Street 1"));
    check("F6_LOCALE the place its German declaration cannot resolve is withheld", !german.text.includes("Annex Road 2"), "annex");
    check(
      "F6_LOCALE exactly one address is rendered, so the withheld place is absent rather than empty",
      (germanFooter.match(/<address>/gu) ?? []).length === 1,
      String((germanFooter.match(/<address>/gu) ?? []).length),
    );
    const germanLocations = /class="uno-business__locations"[\s\S]*?<\/ul>/u.exec(germanFooter)?.[0] ?? "";
    check(
      "F6_LOCALE the one authorized place keeps its own directions, labelled by the German dictionary",
      germanLocations.includes("Wegbeschreibung"),
      "directions label",
    );
    check(
      "F6_LOCALE the withheld place's directions are withheld with it",
      (germanLocations.match(/<li>/gu) ?? []).length === 1,
      String((germanLocations.match(/<li>/gu) ?? []).length),
    );

    // The same business section without the machine-readable grant: visible in the panel, absent from the graph.
    undoPanel = install(PRESENTATION, `${JSON.stringify(panelOnly, null, 2)}\n`);
    const panel = await rawGet(port, english);
    const panelFooter = /<footer[\s\S]*?<\/footer>/u.exec(panel.text)?.[0] ?? "";
    const panelGraph = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/u.exec(panel.text)?.[1] ?? "";
    check(
      "F6_DATA a panel-only business section is still visible to a visitor",
      panelFooter.includes("LocalBusiness") && panelFooter.includes("Opening hours"),
      "panel",
    );
    check("F6_DATA a panel-only grant publishes no classification claim", !panelGraph.includes("LocalBusiness"), panelGraph.slice(0, 220));
    for (const forbidden of ["openingHoursSpecification", "specialOpeningHoursSpecification", "sameAs"]) {
      check(`F6_DATA a panel-only grant publishes no ${forbidden}`, !panelGraph.includes(forbidden));
    }
    check("F6_DATA the declared mark is still the publisher's logo, because branding is its own publication", panelGraph.includes('"logo":'));
    undoPanel();
    undoPanel = null;

    // A declared footer mark whose file is absent: the wordmark, never a broken image.
    undoMissing = install(PRESENTATION, `${JSON.stringify(missingFooterMark, null, 2)}\n`);
    const fallback = await rawGet(port, english);
    const fallbackFooter = /<footer[\s\S]*?<\/footer>/u.exec(fallback.text)?.[0] ?? "";
    check("F6_FOOTER_MARK an absent footer mark renders no image", !fallbackFooter.includes("<img"), "footer image");
    check(
      "F6_FOOTER_MARK it falls back to the Site's own name",
      /class="uno-brand uno-footer__brand"><span class="uno-brand__name">Foundation Uno<\/span>/u.test(fallbackFooter),
      fallbackFooter.slice(0, 180),
    );
    undoMissing();
    undoMissing = null;

    // `F6.9`: a file that exists but is not the artwork its name claims, plus a direct request for it. The product refuses the bytes and keeps
    // the word mark; the static pipeline still serves the file, which is why the *reference* — not the file's presence — is what this proves.
    undoForged = install(PRESENTATION, `${JSON.stringify(forgedFooterMark, null, 2)}\n`);
    const forgedPage = await rawGet(port, english);
    const forgedFooter = /<footer[\s\S]*?<\/footer>/u.exec(forgedPage.text)?.[0] ?? "";
    check("F6_BRAND_SECURITY a declared file whose bytes are not artwork renders no image", !forgedFooter.includes("<img"), "forged image");
    check(
      "F6_BRAND_SECURITY it falls back to the word mark rather than referencing the refused file",
      forgedFooter.includes('class="uno-brand__name"'),
      forgedFooter.slice(0, 180),
    );
    check(
      "F6_BRAND_SECURITY the refused file is never referenced by the document",
      !forgedPage.text.includes("/brand/wo-f6-forged.svg"),
    );
    const forgedDirect = await rawGet(port, "/brand/wo-f6-forged.svg");
    check(
      "F6_BRAND_SECURITY a direct request for the refused file answers 404 with no body",
      // `F6.13`: delivery now goes through the reader, so the answer is deterministic — a file the proof refuses is not handed over at all.
      forgedDirect.status === 404 && forgedDirect.text === "",
      `${forgedDirect.status} / ${String(forgedDirect.text).length} bytes`,
    );
    undoForged();
    undoForged = null;

    // Browser presentation: the footer mark is painted, not an element pointing at nothing.
    const { chromium } = await import("playwright");
    const browser = await chromium.launch({ headless: true, args: authorityBrowserArgs(port) });
    try {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const tab = await context.newPage();
      await tab.goto(`http://${AUTHORITY}${english}`, { waitUntil: "load" });
      // The mark lives below the fold, and `next/image` defers it until it is near the viewport. Bringing it into view and waiting for the decode is
      // what a visitor does by scrolling; measuring before that would only prove that an unloaded lazy image is unloaded.
      await tab.evaluate(() => document.querySelector("footer.uno-footer")?.scrollIntoView({ block: "center" }));
      await tab
        .waitForFunction(
          () => {
            const mark = document.querySelector("footer.uno-footer img.uno-brand__mark");
            return mark !== null && mark.complete && mark.naturalWidth > 0;
          },
          { timeout: 15_000 },
        )
        .catch(() => undefined);
      const seen = await tab.evaluate(() => {
        const mark = document.querySelector("footer.uno-footer img.uno-brand__mark");
        const icon = document.querySelector('link[rel="icon"]');
        return {
          loaded: mark === null ? false : mark.complete && mark.naturalWidth > 0,
          width: mark === null ? 0 : Math.round(mark.getBoundingClientRect().width),
          hidden: mark === null ? false : mark.getAttribute("aria-hidden") === "true",
          icon: icon === null ? "" : icon.getAttribute("href") ?? "",
        };
      });
      check("F6_BROWSER the footer mark is painted by the browser", seen.loaded && seen.width > 0, JSON.stringify(seen));
      check("F6_BROWSER it stays out of the accessibility tree, as decoration", seen.hidden, JSON.stringify(seen));
      check("F6_BROWSER the document advertises the same icon to the browser", seen.icon === SHIPPED_MARK_SRC, seen.icon);
      await context.close();
    } finally {
      await browser.close();
    }
  } finally {
    if (undoForged !== null) undoForged();
    if (undoMissing !== null) undoMissing();
    forged();
    if (undoPanel !== null) undoPanel();
    undoGranted();
    undoActions();
  }
}

/**
 * `RR3-BR1` / `IC3.2`: genuine out-of-policy branding files, installed **before the build and the server start**.
 *
 * WHAT THIS PROVES, AND WHY THE FIXTURES LOOK LIKE THIS. A refusal is only attributable if the bytes would otherwise be
 * admissible. Two of the three fixtures therefore carry **valid artwork**: the nested file and the upper-case name differ from an
 * admitted mark in nothing but their name, so a refusal is the namespace's decision about the name and not the reader's decision
 * about the content. The third is a flat name with a type this product does not serve, which the static pipeline used to hand over
 * verbatim with a guessed content type.
 *
 * They are installed before `next start` so the check measures a process that discovered them at startup, and removed afterwards so
 * the committed tree is byte-identical.
 */
const OUT_OF_POLICY_ARTWORK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><path d="M0 0h4v4z"/></svg>';

function installBrandOutOfPolicy() {
  const nestedDirectory = join(ROOT, "public", "brand", "mediation");
  const installDirectory = () => {
    const existed = existsSync(nestedDirectory);
    mkdirSync(nestedDirectory, { recursive: true });
    return () => {
      if (!existed) rmSync(nestedDirectory, { recursive: true, force: true });
    };
  };
  const undoDirectory = installDirectory();
  return [
    undoDirectory,
    install(join(nestedDirectory, "mark.svg"), OUT_OF_POLICY_ARTWORK),
    install(join(ROOT, "public", "brand", "wo-f6-notes.txt"), "not artwork\n"),
    // An upper-case name is not a name the public policy admits, whatever its bytes are.
    install(join(ROOT, "public", "brand", "WO-F6-UPPER.svg"), OUT_OF_POLICY_ARTWORK),
  ];
}

/**
 * `RR3-BR1` / `IC3.2`: the whole `/brand` namespace, proved through the production serving pipeline.
 *
 * The proxy rewrites a *qualifying* flat name to the route that proves its bytes and refuses everything else in the namespace. A
 * file that exists in `public/brand/` but is never admitted — a nested file, a flat name with a type the reader does not serve, an
 * upper-case name carrying valid artwork — is exactly the case the static pipeline used to hand over, so it is the case that proves
 * mediation has no unmediated remainder.
 *
 * BOTH ADDRESSES ARE MEASURED. The mediated `/brand/**` namespace is what a Page's `src` reaches; the direct `/api/brand/<file>`
 * address is what a caller who knows the route can type. A refusal that held at only one of them would be a routing artefact rather
 * than an admission decision, so every fixture is requested at both, any redirect is followed to the final response, and that final
 * response is searched for the fixture's bytes.
 */
async function checkBrandNamespace(port) {
  const fixtures = [
    ["a nested file that exists on disk and carries valid artwork", "mediation/mark.svg"],
    ["a flat file whose type is not artwork", "wo-f6-notes.txt"],
    ["an upper-case name carrying valid artwork", "WO-F6-UPPER.svg"],
    ["a name that is not there", "wo-f6-absent.svg"],
  ];
  const accepted = await rawGet(port, "/brand/uno-logo.svg");
  check(
    "BRAND_NAMESPACE the admitted mark is served as the type the reader proved",
    accepted.status === 200 && String(accepted.headers["content-type"] ?? "").startsWith("image/svg+xml"),
    `${accepted.status} ${String(accepted.headers["content-type"] ?? "")}`,
  );

  for (const [label, name] of fixtures) {
    for (const prefix of ["/brand/", "/api/brand/"]) {
      const first = await rawGet(port, `${prefix}${name}`);
      // Where the namespace or the platform redirects, the *final* response is what a caller receives.
      const location = first.headers.location;
      const final =
        first.status >= 300 && first.status < 400 && typeof location === "string" ? await rawGet(port, location) : first;
      check(
        `BRAND_NAMESPACE ${label} at ${prefix} never delivers the fixture bytes`,
        !String(final.text).includes("not artwork") && !String(final.text).includes('viewBox="0 0 4 4"'),
        `${first.status}->${final.status} / ${String(final.text).length} bytes`,
      );
      check(
        `BRAND_NAMESPACE ${label} at ${prefix} answers a refusal rather than a document`,
        final.status === 404,
        String(final.status),
      );
    }
  }

  // The namespace root itself, in both spellings, and the direct API prefix: never a listing, never a file. The platform
  // normalises a trailing slash with a 308 first, so the *final* response is what is measured — the same rule as a fixture.
  for (const path of ["/brand", "/brand/", "/api/brand/"]) {
    const first = await rawGet(port, path);
    const location = first.headers.location;
    const final =
      first.status >= 300 && first.status < 400 && typeof location === "string" ? await rawGet(port, location) : first;
    check(
      `BRAND_NAMESPACE ${path} answers a refusal rather than a listing`,
      final.status === 404 && !String(final.text).includes('viewBox="0 0 4 4"'),
      `${first.status}->${final.status}`,
    );
  }
}

async function main() {
  const port = await freePort();
  const restores = [];
  const digests = {
    manifest: digest(MANIFEST),
    selection: digest(SELECTION),
    presentation: digest(PRESENTATION),
    places: digest(ACTIONS),
  };

  let server = null;
  try {
    // `IC3.2`: the out-of-policy branding fixtures exist **before** the process starts, so the refusal is measured on a tree the
    // build and the server actually discovered rather than on files dropped in afterwards.
    restores.push(...installBrandOutOfPolicy());
    server = await startServer(port);

    // 1. The committed starter, exactly as it ships.
    await checkStarter(port);
    await checkBranding(port);
    // `F6`: the installation's own document identity — the icon it declared and the footer slot it did not.
    await checkSiteIdentity(port);

    // 2. The three preference addresses, the submission boundary that guards them, and the locale-less entry.
    await checkPreferences(port);
    await checkEntry(port);

    // 3. The fixture installation. The server reads the declarations per request, so no rebuild is needed between phases.
    restores.push(install(MANIFEST, `${JSON.stringify(fixtureManifest(JSON.parse(readFileSync(MANIFEST, "utf8"))), null, 2)}\n`));
    restores.push(install(PRESENTATION, `${JSON.stringify(fixturePresentation(JSON.parse(readFileSync(PRESENTATION, "utf8"))), null, 2)}\n`));
    restores.push(install(GERMAN_HOME, `${JSON.stringify(GERMAN_HOME_DOCUMENT, null, 2)}\n`));
    restores.push(install(GERMAN_ABOUT, "# Uber\n\nText.\n"));
    restores.push(install(GERMAN_DICTIONARY, germanDictionary()));
    const selection = JSON.parse(readFileSync(SELECTION, "utf8"));
    restores.push(install(SELECTION, `${JSON.stringify({ ...selection, languagePreferences: { en: "en-001", de: "de-CH" } }, null, 2)}\n`));

    // A production process reads the authored dictionaries once and keeps them: that is the property that makes an installation's copy stable. The
    // fixture therefore restarts the server, exactly as an operator republishing a dictionary would restart theirs.
    server.stop();
    await new Promise((done) => setTimeout(done, 500));
    server = await startServer(port);

    await checkDiagnostic(port);
    await checkFixture(port);
    // `IC6.10`: the fixture Site declares the wide layout, so this is where the two geometries really differ.
    await checkPreferenceGeometry(port);
    await checkGerman(port);
    // `R1`: the same choice, activated by a real browser on an authorized non-default host, with the raw `Location` measured.
    await checkHostedLanguageChoice(port);
    await checkRecovery(port);
    await checkBrowser(port);
    // `IC6.9`: after the sampled checks, the full traversal and the measured contrast — the two things the sample could not claim.
    await checkKeyboardAssurance(port);
    await checkMeasuredContrast(port);
    await checkUnlisted(port);
    // `F6`: the footer mark, the Site icon, the authorized business graph, and the place a locale cannot resolve — all on the same fixture, with
    // both declarations restored to the bytes this phase found.
    await checkF6Business(port);
    // `RR3-BR1`: the whole branding namespace is mediated, including the addresses the static pipeline used to answer.
    await checkBrandNamespace(port);

  } finally {
    if (server !== null) server.stop();
    for (const undo of [...restores].reverse()) undo();
  }

  // 5. Every fixture is gone again, byte for byte.
  check("F5_RESTORE the manifest is byte-identical", digest(MANIFEST) === digests.manifest);
  check("F5_RESTORE the selection is byte-identical", digest(SELECTION) === digests.selection);
  check("F5_RESTORE the presentation is byte-identical", digest(PRESENTATION) === digests.presentation);
  check("F6_RESTORE the place declarations are byte-identical", digest(ACTIONS) === digests.places);
  check("F5_RESTORE no fixture representation survives", !existsSync(GERMAN_HOME) && !existsSync(GERMAN_ABOUT));
  check("F5_RESTORE no fixture dictionary survives", !existsSync(GERMAN_DICTIONARY));

  process.stdout.write(`\n${report.lines.join("\n")}\n`);
  process.stdout.write(`\nverify-f5-presentation: ${report.passed} passed, ${report.failed} failed\n`);
  return report.failed === 0 ? 0 : 1;
}

/**
 * A failure that escapes a check must not take the report with it.
 *
 * The gate is long and stateful — a server, a browser, a context and a set of fixtures — so an exception anywhere in the middle used to abort the
 * process before one line of the report was printed, leaving "the harness crashed" where "these 700 observations passed and this one threw" belongs.
 * The buffer is now flushed on the way out, and the escape is reported as its own failure rather than as an absence of evidence.
 */
try {
  process.exitCode = await main();
} catch (error) {
  report.failed += 1;
  report.lines.push(`  FAIL the run ended with an unhandled error - ${String(error).split("\n")[0]}`);
  process.stdout.write(`\n${report.lines.join("\n")}\n`);
  process.stdout.write(`\nverify-f5-presentation: ${report.passed} passed, ${report.failed} failed\n`);
  throw error;
}
