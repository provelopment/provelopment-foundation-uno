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
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { createServer } from "node:net";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const HOST = "127.0.0.1";
const AUTHORITY = "uno-starter.example";
const CONTENT = join(ROOT, "deployment", "efs", "content");
const MANIFEST = join(ROOT, "deployment", "efs", "manifest.json");
const SELECTION = join(ROOT, "deployment", "uno.config.json");
const PRESENTATION = join(ROOT, "deployment", "site.config.json");
const GERMAN_HOME = join(CONTENT, "home.de-ch.json");
const GERMAN_ABOUT = join(CONTENT, "about.de-ch.md");
const GERMAN_DICTIONARY = join(ROOT, "deployment", "i18n", "de-ch.json");

/** The widths this gate proves, and the two schemes it proves them in. */
const WIDTHS = Object.freeze([320, 390, 768, 1280]);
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

/** The `Set-Cookie` value a response carried, reduced to `name=value`, or `null`. */
function cookieOf(response) {
  const header = response.headers["set-cookie"];
  if (header === undefined) return null;
  const first = Array.isArray(header) ? header[0] : header;
  return String(first).split(";")[0] ?? null;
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

  check("F5_BRANDING the header mark is the authored asset", header.includes('src="/brand/uno-logo.svg"'));
  check("F5_BRANDING the mark is decorative because the name labels the link", /class="uno-brand__mark"[^>]*aria-hidden="true"|aria-hidden="true"[^>]*class="uno-brand__mark"/u.test(header));
  check("F5_BRANDING the brand name is the Site's authored name", header.includes("Foundation Uno"));

  check("F5_SHELL the colour-scheme control offers exactly three options", (header.match(/class="uno-theme__link"/gu) ?? []).length === 3);
  check("F5_SHELL every scheme option is the recording address", header.includes('href="/uno-theme/light"') && header.includes('href="/uno-theme/dark"') && header.includes('href="/uno-theme/auto"'));
  check("F5_SHELL the width control is offered in the footer", /class="uno-layout"[\s\S]*href="\/uno-layout\/wide"/u.test(footer));
  check("F5_SHELL the preference links are not offered to a crawler", (html.match(/href="\/uno-(theme|layout)\/[^"]+" rel="nofollow"/gu) ?? []).length === 5);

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

/** Phase 2: the three preference addresses and the locale-less entry. */
async function checkPreferences(port) {
  const chosen = await rawGet(port, "/uno-language/en-001/about", DELIBERATE);
  check("F5_CHOICE a deliberate choice answers a temporary redirect", chosen.status === 303, String(chosen.status));
  check("F5_CHOICE it lands on the canonical path of that representation", locationOf(chosen) === "/en-001/about", String(locationOf(chosen)));
  check("F5_CHOICE it records exactly one first-party cookie", cookieOf(chosen) === "uno-language=en-001", String(cookieOf(chosen)));
  check("F5_CHOICE the answer is never cached", chosen.headers["cache-control"] === "no-store");
  check("F5_CHOICE the answer is never indexed", String(chosen.headers["x-robots-tag"] ?? "").includes("noindex"));

  for (const [label, headers] of [
    ["a prefetch", { ...DELIBERATE, "sec-purpose": "prefetch" }],
    ["a prerender", { ...DELIBERATE, "sec-purpose": "prerender" }],
    ["a crawler", { "sec-fetch-site": "none", "sec-fetch-mode": "navigate", "sec-fetch-dest": "document" }],
    ["a foreign origin", { ...DELIBERATE, "sec-fetch-site": "cross-site" }],
    ["a script navigation", { ...DELIBERATE, "sec-fetch-user": "?0" }],
    ["an RSC payload", { ...DELIBERATE, "sec-fetch-mode": "cors", "sec-fetch-dest": "empty" }],
  ]) {
    const response = await rawGet(port, "/uno-language/en-001/about", headers);
    check(`F5_CHOICE ${label} still reaches the destination`, response.status === 303 && locationOf(response) === "/en-001/about", `${response.status} ${locationOf(response)}`);
    check(`F5_CHOICE ${label} records no preference`, cookieOf(response) === null, String(cookieOf(response)));
  }
  const plain = await rawGet(port, "/uno-language/en-001/about");
  check("F5_CHOICE a client without fetch metadata records the choice", cookieOf(plain) === "uno-language=en-001", String(cookieOf(plain)));

  const theme = await rawGet(port, "/uno-theme/dark/en-001", DELIBERATE);
  check("F5_THEME a deliberate scheme choice records it", theme.status === 303 && cookieOf(theme) === "uno-theme=dark", `${theme.status} ${cookieOf(theme)}`);
  check("F5_THEME it returns to the Page it was given", locationOf(theme) === "/en-001");
  check("F5_THEME a prefetched scheme choice records nothing", cookieOf(await rawGet(port, "/uno-theme/dark/en-001", { ...DELIBERATE, "sec-purpose": "prefetch" })) === null);
  const width = await rawGet(port, "/uno-layout/wide/en-001/about", DELIBERATE);
  check("F5_WIDTH a deliberate width choice records it", width.status === 303 && cookieOf(width) === "uno-layout=wide", `${width.status} ${cookieOf(width)}`);
  check("F5_WIDTH it returns to the Page it was given", locationOf(width) === "/en-001/about");

  for (const [label, path] of [
    ["a locale this Page is not published in", "/uno-language/de-ch/about"],
    ["a malformed locale key", "/uno-language/not-a-locale/about"],
    ["an unpublished route path", "/uno-language/en-001/nowhere"],
    ["an unknown scheme", "/uno-theme/neon/en-001"],
    ["an unknown width", "/uno-layout/huge/en-001"],
  ]) {
    const response = await rawGet(port, path, DELIBERATE);
    check(`F5_REFUSAL ${label} is refused`, response.status === 404, String(response.status));
    check(`F5_REFUSAL the refusal of ${label} records nothing`, cookieOf(response) === null);
  }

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
        if (!site.locales.supportedLocales.includes("de-CH")) site.locales.supportedLocales.push("de-CH");
        for (const page of site.pages) {
          if (page.id !== "home" && page.id !== "about") continue;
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
  const navAt = html.indexOf('data-variant="sidebar"');
  const mainAt = html.indexOf('id="main"');

  check("F5_FIXTURE the two-locale Page serves", english.status === 200, String(english.status));
  check("F5_FIXTURE the sidebar is its own shell region", /class="uno-frame__body" data-nav="sidebar"/u.test(html));
  check("F5_FIXTURE the sidebar landmark precedes the content", /<nav aria-label="Primary" class="uno-nav" data-variant="sidebar">/u.test(html) && navAt >= 0 && navAt < mainAt);
  check("F5_FIXTURE the header does not contain the sidebar navigation", !header.includes('data-variant="sidebar"'));
  check("F5_FIXTURE the wide column is the content width, not the mode", /data-layout="wide"/u.test(html) && /class="uno-shell uno-wide"/u.test(html));
  check("F5_FIXTURE the frame states both dimensions independently", /class="uno-frame" data-layout="wide" data-nav="sidebar"/u.test(html));
  check("F5_FIXTURE the primary action is placed independently of the navigation", /class="uno-header__action" href="\/en-001\/about"/u.test(header));
  check(
    "F5_FIXTURE the action and the navigation entry are distinguishable controls",
    header.includes('class="uno-header__action"') && /<li><a[^>]*href="\/en-001\/about"/u.test(html),
  );
  check("F5_FIXTURE the dictionary names the landmark when the Site authors none", /<nav aria-label="Primary" class="uno-nav" data-variant="sidebar">/u.test(html));
  const choiceTag = tagWith(html, 'data-uno-language-choice="de-CH"');
  check("F5_FIXTURE the language control records the choice for this Page", choiceTag !== null);
  check("F5_FIXTURE the choice names the German representation of this Page", (attrOf(choiceTag ?? "", "href") ?? attrOf(choiceTag ?? "", "action")) === "/uno-language/de-ch/about", String(choiceTag));
  check(
    "F5_FIXTURE the choice states its destination language",
    String(attrOf(choiceTag ?? "", "hreflang") ?? attrOf(choiceTag ?? "", "lang") ?? "").toLowerCase() === "de-ch",
    String(choiceTag),
  );
  check(
    "F5_FIXTURE the choice is not offered to a crawler as a destination",
    (attrOf(choiceTag ?? "", "rel") ?? "").split(/\s+/u).includes("nofollow"),
    String(attrOf(choiceTag ?? "", "rel")),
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
  check("F5_LOCALE the German Page offers the English representation", html.includes('href="/uno-language/en-001/about"'));

  check("F5_PRECEDENCE a saved choice wins", locationOf(await rawGet(port, "/about", { cookie: "uno-language=de-CH" })) === "/de-ch/about");
  check("F5_PRECEDENCE the declared short-locale key maps the header", locationOf(await rawGet(port, "/about", { "accept-language": "de" })) === "/de-ch/about");
  check("F5_PRECEDENCE the declared default answers the rest", locationOf(await rawGet(port, "/about", { "accept-language": "fr-FR" })) === "/en-001/about");
  const explicit = await rawGet(port, "/de-ch/about", { cookie: "uno-language=en-001" });
  check("F5_PRECEDENCE an explicit locale URL beats every preference", explicit.status === 200, String(explicit.status));
  check("F5_PRECEDENCE an explicit locale URL is never redirected", explicit.headers.location === undefined);
  const chosen = await rawGet(port, "/uno-language/de-ch/about", DELIBERATE);
  check("F5_PRECEDENCE the explicit choice lands on the German representation", locationOf(chosen) === "/de-ch/about", String(locationOf(chosen)));
  check("F5_PRECEDENCE the choice is recorded", cookieOf(chosen) === "uno-language=de-CH", String(cookieOf(chosen)));
  check("F5_PRECEDENCE a Page published in one locale refuses the other", (await rawGet(port, "/uno-language/de-ch/components", DELIBERATE)).status === 404);
}

/** Phase 4: Chromium at four CSS widths in both colour schemes, with keyboard, reduced motion and overflow. */
async function checkBrowser(port) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true });
  try {
    for (const scheme of SCHEMES) {
      for (const width of WIDTHS) {
        const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: scheme });
        const page = await context.newPage();
        await page.goto(`http://${HOST}:${port}/en-001/about`, { waitUntil: "load" });
        const tag = `${width}px ${scheme}`;

        const seen = await page.evaluate(() => {
          const header = document.querySelector("header.uno-header");
          const nav = document.querySelector('nav.uno-nav[data-variant="sidebar"]');
          const main = document.querySelector("main#main");
          const [r, g, b] = (getComputedStyle(document.body).backgroundColor.match(/\d+/gu) ?? ["0", "0", "0"]).map(Number);
          return {
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            nav: nav !== null,
            insideHeader: header !== null && nav !== null && header.contains(nav),
            beforeMain: nav !== null && main !== null && (nav.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
            direction: nav === null ? "" : getComputedStyle(nav.querySelector("ul")).flexDirection,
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
    await page.goto(`http://${HOST}:${port}/en-001/about`, { waitUntil: "load" });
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

/** Phase 5: an unlisted Page is offered nowhere. */
async function checkUnlisted(port) {
  const hidden = await rawGet(port, "/en-001");
  const html = hidden.text;
  const { footer, header } = regions(html);
  check("F5_UNLISTED the Page still serves", hidden.status === 200, String(hidden.status));
  check("F5_UNLISTED it is absent from the navigation", !header.includes('href="/en-001/about"'));
  check("F5_UNLISTED it is absent as the primary action", !header.includes('class="uno-header__action"'));
  check("F5_UNLISTED the footer keeps its remaining destinations", footer.includes('class="uno-footer"'));
  check("F5_UNLISTED the Page itself still answers while unlisted", (await rawGet(port, "/en-001/about")).status === 200);
}

async function main() {
  const port = await freePort();
  const restores = [];
  const digests = {
    manifest: digest(MANIFEST),
    selection: digest(SELECTION),
    presentation: digest(PRESENTATION),
  };

  let server = null;
  try {
    server = await startServer(port);

    // 1. The committed starter, exactly as it ships.
    await checkStarter(port);

    // 2. The three preference addresses and the locale-less entry.
    await checkPreferences(port);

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
    await checkGerman(port);
    await checkBrowser(port);

  } finally {
    if (server !== null) server.stop();
    for (const undo of [...restores].reverse()) undo();
  }

  // 5. Every fixture is gone again, byte for byte.
  check("F5_RESTORE the manifest is byte-identical", digest(MANIFEST) === digests.manifest);
  check("F5_RESTORE the selection is byte-identical", digest(SELECTION) === digests.selection);
  check("F5_RESTORE the presentation is byte-identical", digest(PRESENTATION) === digests.presentation);
  check("F5_RESTORE no fixture representation survives", !existsSync(GERMAN_HOME) && !existsSync(GERMAN_ABOUT));
  check("F5_RESTORE no fixture dictionary survives", !existsSync(GERMAN_DICTIONARY));

  process.stdout.write(`\n${report.lines.join("\n")}\n`);
  process.stdout.write(`\nverify-f5-presentation: ${report.passed} passed, ${report.failed} failed\n`);
  return report.failed === 0 ? 0 : 1;
}

process.exitCode = await main();
