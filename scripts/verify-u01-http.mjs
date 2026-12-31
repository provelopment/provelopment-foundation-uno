#!/usr/bin/env node
/**
 * Foundation Uno — real production HTTP proof for the English demonstration homepage.
 *
 * Node built-ins only. It requires an already-built `.next` (run `pnpm build` first), starts the
 * EXISTING unchanged Next server through the pinned local Next CLI with `node` and no shell, on
 * `127.0.0.1` and an ephemeral loopback port, waits for readiness within a bounded deadline, makes
 * real `fetch` requests against the production output, and always terminates the exact child
 * process — including on failure paths.
 *
 * The assertions describe what a visitor receives, not what a source file contains: content type,
 * the single `h1`, the title and description actually served, the explanatory sections, the source
 * link, in-page anchor integrity, the preserved `noindex, nofollow` policy, the absence of
 * fabricated metadata and analytics, and the declared 404 refusals. The committed neutral starter now owns
 * `/en-001`, the `/en` short-alias redirect and the two discovery documents, so those are asserted as explicit
 * positives instead of refusals. Each check is separately counted, and a negative check fails if the page regresses
 * to the old placeholder or starts implying an unlisted Site.
 *
 * Deliberate non-goals: no CDP/browser dependency, no screenshot claim, no provider call, no
 * non-loopback request, no write outside the repository, and no claim about later real EFS routing
 * or a live deployment. This proves the GitHub-built production output only.
 */

import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { createServer as createHttpServer, request as nodeRequest } from "node:http";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const HOST = "127.0.0.1";
/**
 * The authority this build declares, and therefore the `Host` a local request must carry.
 *
 * A version-2 declaration is an **address map**: a request is placed by its authority and its path, so a request that
 * connects to loopback while claiming no configured authority is correctly refused. The gate therefore sends the declared
 * authority — exactly what the deployed host sends — and never invents a second routing rule for tests.
 */
const AUTHORITY = "uno-starter.example";
const READY_TIMEOUT_MS = 60_000;
const SHUTDOWN_TIMEOUT_MS = 10_000;
const REQUEST_TIMEOUT_MS = 30_000;

const SOURCE_URL = "https://github.com/provelopment/provelopment-foundation-uno";
const EXPECTED_TITLE = "Foundation Uno | One organisation. One connected digital presence.";
const EXPECTED_DESCRIPTION =
  "Foundation Uno by Provelopment gives organisations clear ownership, structured content, reliable publishing and intentionally authored regional editions. Explore the live single-page example.";
const EYEBROW = "A Provelopment initiative · Open source · Next.js + TypeScript";
const HERO_HEADING = "One organisation. One connected digital presence.";
const HERO_LEAD =
  "Foundation Uno brings an organisation's websites, information and regional editions into one coherent publishing foundation.";
const HERO_NOTE = "This is the non-indexable introduction to Foundation Uno.";
const APPROACH_HEADING = "A clear structure. Less duplication. Better decisions.";
const APPROACH_INTRO = "Every part of the web presence belongs to one accountable organisation.";
const EXAMPLES_HEADING = "What this means in practice";
const EXAMPLES_INTRO = "Foundation Uno is designed for organisations that want clear communication,";
const EXAMPLE_LABELS = Object.freeze([
  "Example: a community organisation",
  "Example: a service provider with regional audiences",
]);
const SOURCE_HEADING = "Built in the open. Designed for long-term ownership.";
const SOURCE_INTRO = "Foundation Uno is a Provelopment open-source initiative.";
const SOURCE_LINK_TEXT = "View Foundation Uno on GitHub";
const LICENCE_NOTE = "The source is available under the Apache-2.0 licence.";
const FOOTER_COPY =
  "© 2026 Provelopment. Foundation Uno is an open-source website foundation and a";
const LEVEL_HEADINGS = Object.freeze([
  "One Entity",
  "Purposeful Facets",
  "Deliberate Sites",
  "Reliable Pages",
  "Thoughtful regional editions",
]);
const EXAMPLE_BULLETS = Object.freeze([
  "Members find the right service faster through clear organisation.",
  "Editors maintain one accountable source for each page.",
  "The organisation keeps a consistent identity across its programmes.",
  "Visitors receive relevant wording and guidance by region.",
  "Editors control each edition instead of relying on automatic guesses.",
  "Teams review changes with predictable, testable publishing rules.",
]);
const OBSOLETE_PHRASES = Object.freeze([
  "A1",
  "P05",
  "technical placeholder",
  "not deployed",
  "no live deployment",
  "no manifest",
  "only the smallest pure primitives",
  "not a finished website",
  "no publication",
]);
const RETIRED_DISCLOSURE = "English demonstration — full authored Site publication is not yet enabled.";
const LOGO_SRC = "/uno-logo.svg";
const ICON_SRC = "/icon.svg";
const LOGO_BYTES = 8189;
const LOGO_SHA256 = "968da2e5d9124f1b4a3dec7a2db1181676efab3ab7eec48a986005c682c46a4d";

/**
 * Canonical LF form. The committed vector is stored with LF and the pinned digest covers those
 * bytes; a Windows checkout may deliver CRLF for the same content.
 */
const canonicalSvg = (text) => text.replace(/\r\n/g, "\n");
/**
 * Addresses that must stay genuine 404s for this gate. The committed starter owns `/en-001`, the `/en` short-alias
 * redirect, `/robots.txt` and `/sitemap.xml`; those are asserted as explicit positives below rather than refusals.
 */
const REFUSED_PATHS = Object.freeze([
  "/about-nowhere",
  "/does-not-exist-9f3",
]);

const failures = [];
const passes = [];

function check(name, condition, detail) {
  if (condition) {
    passes.push(name);
    process.stdout.write(`  PASS  ${name}\n`);
    return true;
  }
  const line = detail ? `${name} (${detail})` : name;
  failures.push(line);
  process.stdout.write(`  FAIL  ${line}\n`);
  return false;
}

/**
 * Normalise the served document for text assertions: entity references and typographic
 * apostrophes become plain characters, and whitespace is collapsed. Structure is asserted against
 * the raw HTML; only prose comparisons use this view.
 */
function normalise(html) {
  return html
    .replace(/&#x27;|&#39;|&apos;/gi, "'")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&amp;/gi, "&")
    .replace(/&mdash;/gi, "—")
    .replace(/&rsquo;/gi, "'")
    .replace(/\s+/g, " ");
}

/**
 * Strip script payloads so a copy assertion judges what a visitor can read, not the RSC data
 * that duplicates the same strings inside the document.
 */
function visibleHtml(html) {
  return html.replace(/<script[\s\S]*?<\/script>/gi, "");
}

function textOf(fragment) {
  return normalise(fragment.replace(/<[^>]+>/g, " ")).trim();
}

/**
 * `OWNER-LIVE-06` AC1 — what a visitor actually reads, with code and preformatted text removed.
 *
 * WHY CODE IS REMOVED. Markdown delimiters are *content* inside a code span or a fenced block: `` `**Berlin**` `` is supposed to show its
 * asterisks. The defect this gate now watches for is the opposite — a delimiter that reached the prose because the reader was never asked —
 * so the assertion strips exactly the two elements where a literal delimiter is correct, and then looks for one.
 */
function proseHtml(html) {
  return visibleHtml(html)
    .replace(/<pre[\s\S]*?<\/pre>/gi, " ")
    .replace(/<code[\s\S]*?<\/code>/gi, " ");
}

/** A parenthesised technical locale tag: what a visible language label must never contain (`OWNER-LIVE-06` AC2). */
const TECHNICAL_LOCALE_TAG = /\([a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*\)/u;

/**
 * Every visible label of the language field, from either of the two shapes the shell renders.
 *
 * A multi-choice selector is a `<select id="uno-context-language">`; a one-choice Site states its value as text in the last
 * `.uno-context__current` (the shell renders Facet → Site → Page → Language, so the language is last). Nothing here assumes a Site or a locale:
 * it reads the markup the build actually produced.
 */
function languageFieldLabels(html) {
  const select = /<select[^>]*id="uno-context-language"[^>]*>([\s\S]*?)<\/select>/u.exec(html);
  if (select !== null) {
    return [...(select[1] ?? "").matchAll(/<option[^>]*>([\s\S]*?)<\/option>/gu)].map((match) => textOf(match[1] ?? ""));
  }
  const stated = [...html.matchAll(/<span class="uno-context__current">([\s\S]*?)<\/span>/gu)];
  const last = stated[stated.length - 1];
  return last === undefined ? [] : [textOf(last[1] ?? "")];
}

/**
 * The authored `language.name` of one committed dictionary, or `null` when the locale has none.
 *
 * Derived from `deployment/i18n/<locale>.json`, which is the same file the serving boundary reads. A lineage that publishes a locale without a
 * dictionary has nothing to compare and contributes no assertion, rather than an invented expectation.
 */
function committedLanguageName(localeTag) {
  try {
    const dictionary = JSON.parse(readFileSync(`deployment/i18n/${String(localeTag).toLowerCase()}.json`, "utf8"));
    return typeof dictionary["language.name"] === "string" ? dictionary["language.name"] : null;
  } catch {
    return null;
  }
}

/** The pinned local Next CLI entry point. */
function nextBinPath() {
  for (const candidate of [
    resolve("node_modules/next/dist/bin/next"),
    resolve("node_modules/next/dist/bin/next.js"),
  ]) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

/** An ephemeral loopback port, chosen and released by the OS. */
async function freeLoopbackPort() {
  return new Promise((resolvePort, rejectPort) => {
    const probe = createServer();
    probe.once("error", rejectPort);
    probe.listen(0, HOST, () => {
      const address = probe.address();
      const port = typeof address === "object" && address !== null ? address.port : 0;
      probe.close(() => resolvePort(port));
    });
  });
}

/** True when something is still listening on the port. */
async function portStillOpen(port) {
  return new Promise((resolveOpen) => {
    const probe = createServer();
    probe.once("error", () => resolveOpen(true));
    probe.listen(port, HOST, () => probe.close(() => resolveOpen(false)));
  });
}

/** Stop exactly the child we spawned, and wait for it, on every path. */
async function stopChild(child) {
  if (child === null) return;
  if (child.exitCode !== null || child.signalCode !== null) return;

  // No shell was involved, so this is the Next server process itself.
  child.kill();
  const deadline = Date.now() + SHUTDOWN_TIMEOUT_MS;
  while (child.exitCode === null && child.signalCode === null && Date.now() < deadline) {
    await delay(100);
  }
  if (child.exitCode === null && child.signalCode === null) {
    child.kill("SIGKILL");
    const hardDeadline = Date.now() + SHUTDOWN_TIMEOUT_MS;
    while (child.exitCode === null && child.signalCode === null && Date.now() < hardDeadline) {
      await delay(100);
    }
  }
}

async function fetchText(url) {
  const response = await request(url);
  const body = response.body;
  return { status: response.status, contentType: response.headers.get("content-type") ?? "", body };
}

/**
 * One request that carries the declared authority, or the same request the deployed host would send.
 *
 * `node:http` is used rather than `fetch` because the `Host` header is what places a version-2 request, and it must be the
 * declared authority rather than the loopback address this process happens to listen on.
 */
function request(url, { method = "GET", headers: extraHeaders = null } = {}) {
  const target = new URL(url);
  return new Promise((done) => {
    const outgoing = httpRequest(
      {
        host: HOST,
        port: target.port,
        path: `${target.pathname}${target.search}`,
        method,
        headers: extraHeaders === null ? { host: AUTHORITY } : { host: AUTHORITY, ...extraHeaders },
        // One socket per request: a timed-out or destroyed request must never poison a pooled connection for the rest of the run.
        agent: false,
      },
      (response) => {
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => (body += chunk));
        response.on("end", () => {
          const headers = new Map(Object.entries(response.headers).map(([key, value]) => [key, Array.isArray(value) ? value.join(", ") : String(value ?? "")]));
          done({
            status: response.statusCode ?? 0,
            headers: { get: (name) => headers.get(name.toLowerCase()) ?? null },
            body,
          });
        });
      },
    );
    // A timeout or transport error is a **result**, not a crash: it is reported as a failed check with its reason, so one slow
    // address cannot hide the verdict on every other address in the run.
    outgoing.on("error", (error) => {
      done({
        status: 0,
        headers: { get: () => null },
        body: "",
        reason: error.message,
      });
    });
    outgoing.setTimeout(REQUEST_TIMEOUT_MS, () => outgoing.destroy(new Error("timeout")));
    outgoing.end();
  });
}

/**
 * Every canonical Home address this installation's own declarations publish, derived from the same committed files the rest of
 * this gate already reads: the address bindings (`uno.config.json`), the presentation order (`site.config.json`) and each Site's
 * stored default locale in the manifest.
 *
 * NOTHING HERE NAMES A SITE OR COUNTS THEM. A legacy v1 authority declares no bindings and contributes an empty set; a Site that
 * is declared but unbound, that carries no usable origin, or that publishes no Home in its default locale contributes nothing —
 * the same rule `planUnoServingSiteDirectory()` applies when it decides which websites the introduction may advertise. Adding,
 * renaming or removing a Site therefore moves the expected set with it, and the gate keeps refusing any absolute link the
 * installation did not declare.
 */
function declaredSiteHomes({ manifest, siteAddresses, presentation }) {
  const bindings = Array.isArray(siteAddresses?.sites) ? siteAddresses.sites : [];
  const declared = Array.isArray(presentation?.sites) ? presentation.sites : [];
  const sites = (manifest?.entities ?? []).flatMap((entity) =>
    (entity?.facets ?? []).flatMap((facet) =>
      (facet?.sites ?? []).map((site) => ({ facetId: facet.id, siteId: site.id, site })),
    ),
  );

  const homes = [];
  for (const entry of declared) {
    const facetId = entry?.site?.facetId;
    const siteId = entry?.site?.siteId;
    if (typeof facetId !== "string" || typeof siteId !== "string") continue;

    const binding = bindings.find((candidate) => candidate?.facetId === facetId && candidate?.siteId === siteId);
    if (binding === undefined || typeof binding.origin !== "string") continue;

    let origin;
    try {
      origin = new URL(binding.origin);
    } catch {
      continue;
    }
    // A destination is an address, not a query: anything carrying a search or a fragment is not a Home a visitor can be sent to.
    if (!/^https?:$/u.test(origin.protocol) || origin.search !== "" || origin.hash !== "") continue;

    const site = sites.find((candidate) => candidate.facetId === facetId && candidate.siteId === siteId)?.site;
    const defaultLocale = site?.locales?.defaultLocale;
    if (typeof defaultLocale !== "string" || defaultLocale.length === 0) continue;
    const publishesHome = (site?.pages ?? []).some(
      (page) =>
        Array.isArray(page?.route) && page.route.length === 1 && page.route[0] === "home" && page.publication === "published",
    );
    if (!publishesHome) continue;

    const prefix = String(binding.pathPrefix ?? "").replace(/\/$/u, "");
    homes.push({
      facetId,
      siteId,
      url: `${origin.origin}${origin.pathname.replace(/\/$/u, "")}${prefix}/${defaultLocale.toLowerCase()}`,
    });
  }
  return homes;
}

/** Every declared Home, as the set the introduction's URL confinement accepts. */
function declaredSiteHomeUrls(context) {
  return new Set(declaredSiteHomes(context).map((home) => home.url));
}

/**
 * The Homes the Website Directory actually renders (`OWNER-LIVE-03` §5).
 *
 * DERIVED, NOT COUNTED. The full declared set is the confinement set; the rendered set is that set after the authored grouping declaration: a Facet
 * that opted into `directoryUseDefaultSite` contributes only its declared representative's Home (and nothing at all when that representative is
 * not proven), while every other Facet keeps one entry per proven Site. The expectation therefore moves with the declaration instead of restating
 * a demonstration's inventory.
 */
function declaredDirectoryHomeUrls(context) {
  const homes = declaredSiteHomes(context);
  const facets = Array.isArray(context.presentation?.context?.facets) ? context.presentation.context.facets : [];
  const representatives = new Map();
  for (const facet of facets) {
    if (facet?.directoryUseDefaultSite === true && typeof facet.defaultSiteId === "string") {
      representatives.set(facet.facetId, facet.defaultSiteId);
    }
  }
  if (representatives.size === 0) return new Set(homes.map((home) => home.url));
  return new Set(
    homes
      .filter((home) => {
        const representative = representatives.get(home.facetId);
        return representative === undefined || home.siteId === representative;
      })
      .map((home) => home.url),
  );
}

/**
 * The Site and Page the preference-control proof targets, derived from the same committed declarations everything else here reads.
 *
 * WHY THIS IS DERIVED. A preference control only exists where a Site declares the whole set — `theme: "auto"`, the mode chooser and a
 * layout — and the redirect property that regressed is only observable on a Site whose address carries a path prefix: it was a
 * *prefixed* Site that answered with a Site-local redirect and dropped a visitor into the entry Site's Page. Naming one Site here would
 * make this gate describe one demonstration instead of the installation, and would break the moment that Site is renamed, re-prefixed
 * or removed. So the target is chosen from the declarations: the first bound Site, in the presentation's own order, that declares every
 * control and publishes a Page — preferring a prefixed Site, because a prefix is the thing that can be got wrong.
 *
 * WHAT IT NEVER DOES. It names no Site, spells no prefix and invents no locale: every value comes from `manifest`, `uno.config.json` and
 * `site.config.json`. A legacy version-1 authority declares no bindings at all, and the single-Site shape such an installation serves —
 * its default locale's `about` Page — is the only target available to it.
 */
function selectPreferenceControlTarget({ manifest, siteAddresses, presentation }) {
  // The legacy one-Site form declares no bindings, so there is no Site to choose between and no prefix to get wrong.
  const singleSite = { controlSite: "default", controlPage: "/en-001/about", controlLocale: "en-001" };
  const bindings = Array.isArray(siteAddresses?.sites) ? siteAddresses.sites : [];
  if (bindings.length === 0) return singleSite;

  const declared = Array.isArray(presentation?.sites) ? presentation.sites : [];
  const sites = (manifest?.entities ?? []).flatMap((entity) =>
    (entity?.facets ?? []).flatMap((facet) =>
      (facet?.sites ?? []).map((site) => ({ facetId: facet.id, siteId: site.id, site })),
    ),
  );

  const candidates = [];
  /** `OWNER-LIVE-05` AC5: the first Site that declares a legal set, for the grouped Page-selector proof. */
  const groupingCandidates = [];
  for (const entry of declared) {
    const facetId = entry?.site?.facetId;
    const siteId = entry?.site?.siteId;
    if (typeof facetId !== "string" || typeof siteId !== "string") continue;
    // Every control must be live on this Site, or the proof would assert a control the visitor cannot see.
    if (entry.theme !== "auto" || entry.modeChooser !== true) continue;
    if (entry.layout === null || entry.layout === undefined) continue;

    const binding = bindings.find((candidate) => candidate?.facetId === facetId && candidate?.siteId === siteId);
    if (binding === undefined) continue;

    const site = sites.find((candidate) => candidate.facetId === facetId && candidate.siteId === siteId)?.site;
    const locale = site?.locales?.defaultLocale;
    if (typeof locale !== "string" || locale.length === 0) continue;

    // A Page, not a promise of one: only a published route can receive the POST and answer it with a same-Page redirect.
    const isHome = (page) => page.route.length === 1 && page.route[0] === "home";
    const published = (site?.pages ?? []).filter(
      (page) => page?.publication === "published" && Array.isArray(page?.route) && page.route.length > 0,
    );
    const page =
      published.find((candidate) => candidate.route.length === 1 && candidate.route[0] === "about")
      ?? published.find((candidate) => !isHome(candidate))
      ?? published.find(isHome);
    if (page === undefined) continue;

    candidates.push({
      controlSite: `${facetId}/${siteId}`,
      // A declared prefix is spelled slash-delimited; the address it contributes is not.
      prefix: String(binding.pathPrefix ?? "").replace(/\/$/u, ""),
      locale: locale.toLowerCase(),
      routePath: isHome(page) ? "" : page.route.join("/"),
    });
    if ((entry?.footer?.legal?.items ?? []).length > 0) {
      groupingCandidates.push({
        groupingSite: `${facetId}/${siteId}`,
        prefix: String(binding.pathPrefix ?? "").replace(/\/$/u, ""),
        locale: locale.toLowerCase(),
        routePath: isHome(page) ? "" : page.route.join("/"),
      });
    }
  }

  const target = candidates.find((candidate) => candidate.prefix !== "") ?? candidates[0];
  const grouping = groupingCandidates[0];
  // A Home Page is the Site root itself: `${prefix}/${locale}`, with no `/home` segment to invent.
  const pageOf = (candidate) =>
    candidate.routePath === "" ? `${candidate.prefix}/${candidate.locale}` : `${candidate.prefix}/${candidate.locale}/${candidate.routePath}`;
  return {
    controlSite: target?.controlSite ?? singleSite.controlSite,
    controlPage: target === undefined ? singleSite.controlPage : pageOf(target),
    controlLocale: target?.locale ?? singleSite.controlLocale,
    groupingSite: grouping?.groupingSite ?? null,
    groupingPage: grouping === undefined ? null : pageOf(grouping),
  };
}

/**
 * `OWNER-LIVE-03` §3–§4 — the saved-preference matrix, over real HTTP.
 *
 * WHAT THIS PROVES. Every declared Site that offers a control is asked for its own Home with one cookie at a time, and the answer must be the document
 * that Site's declaration and the saved value together describe: **Menu Bar Top** for a fresh visitor, each of the three locations on request, an
 * unrecognised value back at Top, and the legacy `bar` token through the Site's own authored placement. The display matrix does the same for Light,
 * Dark, System and an unrecognised value, then asks for all four preferences at once to prove they stay independent.
 *
 * WHY EVERY VALUE COMES FROM THE DECLARATIONS. The Sites, prefixes, locales, authored placements and offered controls are read from the same committed
 * files the rest of this gate trusts, so adding, renaming or re-prefixing a Site moves the matrix with it. Nothing is assumed to be chooser-disabled: a
 * Site that does not offer a control is simply not asked, which is the declaration's own statement that the product must ignore any saved value there.
 */
async function checkPreferenceMatrix({ base, manifest, siteAddresses, presentation }) {
  const bindings = Array.isArray(siteAddresses?.sites) ? siteAddresses.sites : [];
  const declared = Array.isArray(presentation?.sites) ? presentation.sites : [];
  const sites = (manifest?.entities ?? []).flatMap((entity) =>
    (entity?.facets ?? []).flatMap((facet) => (facet?.sites ?? []).map((site) => ({ facetId: facet.id, siteId: site.id, site }))),
  );

  /** The value a server-rendered control states, read from that control's own tag. */
  const committed = (html, id) => {
    const tag = html.match(new RegExp(`<select[^>]*id="${id}"[^>]*>`, "u"));
    return tag === null ? null : ((tag[0].match(/data-uno-committed-value="([^"]*)"/u) ?? [])[1] ?? null);
  };
  /** One attribute of the document element, or `null` when it is absent. */
  const documentAttribute = (html, name) =>
    (html.match(new RegExp(`<html[^>]*\\s${name}="([^"]*)"`, "u")) ?? [])[1] ?? null;
  /** Where the one bar landmark sits, as the server rendered it. */
  const barPlacement = (html) => (html.match(/class="uno-frame"[^>]*data-bar="([^"]*)"/u) ?? [])[1] ?? null;
  /** Whether the served document presents the rail composition instead of the bar. */
  const presentsRail = (html) => /class="uno-frame"[^>]*data-nav="sidebar"/u.test(html);

  let controls = 0;
  for (const entry of declared) {
    const facetId = entry?.site?.facetId;
    const siteId = entry?.site?.siteId;
    if (typeof facetId !== "string" || typeof siteId !== "string") continue;
    const binding = bindings.find((candidate) => candidate?.facetId === facetId && candidate?.siteId === siteId);
    const site = sites.find((candidate) => candidate.facetId === facetId && candidate.siteId === siteId)?.site;
    const locale = site?.locales?.defaultLocale;
    if (binding === undefined || typeof locale !== "string") continue;

    const prefix = String(binding.pathPrefix ?? "").replace(/\/$/u, "");
    const home = `${prefix}/${locale.toLowerCase()}`;
    const label = `${facetId}/${siteId}`;
    const read = (cookie) => request(`${base}${home}`, cookie === null ? {} : { headers: { cookie } });

    const fresh = await read(null);
    if (!check(`${label}: ${home} serves its Home for the preference matrix`, fresh.status === 200, `status ${fresh.status}`)) {
      continue;
    }
    // `OWNER-LIVE-05` AC1–AC3: the three preference controls are footer controls. Each Site that offers one renders it inside the footer landmark
    // and never inside the header, which keeps the header for identity, context and language.
    const footerLandmark = fresh.body.match(/<footer class="uno-footer"[\s\S]*?<\/footer>/u)?.[0] ?? "";
    const headerLandmark = fresh.body.match(/<header class="uno-header"[\s\S]*?<\/header>/u)?.[0] ?? "";
    const offeredControls = ["uno-layout-choice", "uno-menu-location", "uno-theme-choice"].filter((id) =>
      fresh.body.includes(`id="${id}"`),
    );
    check(
      `${label}: every preference control it offers is a footer control`,
      offeredControls.length > 0 &&
        offeredControls.every(
          (id) => footerLandmark.includes(`id="${id}"`) && !headerLandmark.includes(`id="${id}"`),
        ),
      `${offeredControls.join(",")}`,
    );
    // `OWNER-LIVE-05` AC3 (`O5`): one listener per document, counted by content — a served document also carries the focus island and Next runtime.
    const commitScript = 'if (!root || root.hasAttribute("data-uno-commit-on-change-installed")) return;';
    check(
      `${label}: exactly one commit-on-change script is emitted`,
      fresh.body.split(commitScript).length - 1 === 1,
      `${fresh.body.split(commitScript).length - 1}`,
    );
    if (entry.modeChooser === true) {
      controls += 1;
      check(
        `${label}: a fresh visitor is served Menu Bar Top`,
        committed(fresh.body, "uno-menu-location") === "bar-top" && barPlacement(fresh.body) === "top",
        `${committed(fresh.body, "uno-menu-location")}/${barPlacement(fresh.body)}`,
      );
      for (const value of ["bar-top", "bar-bottom", "sidebar"]) {
        const response = await read(`uno-nav=${value}`);
        const honoured = value === "sidebar"
          ? committed(response.body, "uno-menu-location") === "sidebar" && presentsRail(response.body)
          : committed(response.body, "uno-menu-location") === value &&
            barPlacement(response.body) === (value === "bar-top" ? "top" : "bottom");
        check(`${label}: a saved ${value} is honoured on the next request`, response.status === 200 && honoured, `status ${response.status}`);
      }
      const invalid = await read("uno-nav=nonsense");
      check(
        `${label}: an unrecognised saved location falls back to Menu Bar Top`,
        committed(invalid.body, "uno-menu-location") === "bar-top" && barPlacement(invalid.body) === "top",
        `${committed(invalid.body, "uno-menu-location")}/${barPlacement(invalid.body)}`,
      );
      // The legacy token is the Site's own placement, never one this visitor did not choose. An omitted `barPosition` keeps its historical
      // `bottom` default, which is why the expectation follows the declaration instead of a fixed value.
      const legacy = await read("uno-nav=bar");
      const expectedLegacy = entry.barPosition === "top" ? "bar-top" : "bar-bottom";
      check(
        `${label}: legacy uno-nav=bar keeps this Site's authored placement (${expectedLegacy})`,
        committed(legacy.body, "uno-menu-location") === expectedLegacy,
        String(committed(legacy.body, "uno-menu-location")),
      );
    }

    if (entry.theme === "auto") {
      controls += 1;
      const dark = await read("uno-theme=dark");
      check(
        `${label}: a saved Dark is applied and stated`,
        documentAttribute(dark.body, "data-theme") === "dark" && committed(dark.body, "uno-theme-choice") === "dark",
        `${documentAttribute(dark.body, "data-theme")}/${committed(dark.body, "uno-theme-choice")}`,
      );
      const light = await read("uno-theme=light");
      check(
        `${label}: a saved Light is applied and stated`,
        documentAttribute(light.body, "data-theme") === "light" && committed(light.body, "uno-theme-choice") === "light",
        `${documentAttribute(light.body, "data-theme")}/${committed(light.body, "uno-theme-choice")}`,
      );
      const system = await read("uno-theme=auto");
      check(
        `${label}: System is stored without a document override`,
        documentAttribute(system.body, "data-theme") === null && committed(system.body, "uno-theme-choice") === "auto",
        String(documentAttribute(system.body, "data-theme")),
      );
      const unrecognised = await read("uno-theme=bogus");
      check(
        `${label}: an unrecognised saved scheme falls back to System`,
        documentAttribute(unrecognised.body, "data-theme") === null && committed(unrecognised.body, "uno-theme-choice") === "auto",
        String(documentAttribute(unrecognised.body, "data-theme")),
      );
    }

    if (entry.layout === "narrow" || entry.layout === "wide") {
      controls += 1;
      // `OWNER-LIVE-05` AC1: a fresh visitor is served the Site's own width; the control states it and no document override is present.
      check(
        `${label}: the served Layout states this Site's authored width`,
        committed(fresh.body, "uno-layout-choice") === entry.layout && documentAttribute(fresh.body, "data-layout") === null,
        `${committed(fresh.body, "uno-layout-choice")}/${documentAttribute(fresh.body, "data-layout")}`,
      );
      for (const value of ["narrow", "wide"]) {
        const response = await read(`uno-layout=${value}`);
        check(
          `${label}: a saved ${value} width is applied and stated`,
          response.status === 200 &&
            documentAttribute(response.body, "data-layout") === value &&
            committed(response.body, "uno-layout-choice") === value,
          `${documentAttribute(response.body, "data-layout")}/${committed(response.body, "uno-layout-choice")}`,
        );
      }
      const unrecognisedLayout = await read("uno-layout=bogus");
      check(
        `${label}: an unrecognised saved width falls back to the authored one`,
        documentAttribute(unrecognisedLayout.body, "data-layout") === null &&
          committed(unrecognisedLayout.body, "uno-layout-choice") === entry.layout,
        `${documentAttribute(unrecognisedLayout.body, "data-layout")}/${committed(unrecognisedLayout.body, "uno-layout-choice")}`,
      );
    }

    if (entry.modeChooser === true || entry.theme === "auto") {
      // Four preferences at once: each still applies, so no control's value leaks into another's.
      const combined = await read("uno-nav=sidebar; uno-theme=dark; uno-rail=expanded; uno-layout=wide");
      check(
        `${label}: menu, display, rail and width stay independent`,
        presentsRail(combined.body) &&
          documentAttribute(combined.body, "data-theme") === "dark" &&
          documentAttribute(combined.body, "data-layout") === "wide" &&
          /class="uno-rail"[^>]*data-state="expanded"/u.test(combined.body),
        `${documentAttribute(combined.body, "data-theme")}/${documentAttribute(combined.body, "data-layout")}`,
      );
    }
  }
  check("the committed declaration offers at least one preference control to prove", controls > 0, String(controls));
}

/**
 * `OWNER-LIVE-05` AC4/AC5 — the Page selector: 100 % retention, concise authored names and declaration-derived Content/Legal grouping.
 *
 * WHY IT IS DERIVED. The eligible Page set is the Site's own published Pages at its own prefix and declared locale, the concise name is the
 * authored navigation label that Site already renders in its bar/rail, and the legal group is exactly the footer legal set minus anything the
 * primary navigation already places. Every expectation is read from the committed declarations, so a renamed Site, a new Page or a re-authored
 * label moves the proof with it. No Site, Page, locale or business word is named here.
 */
async function checkPageSelectorGrouping({ base, manifest, siteAddresses, presentation }) {
  const bindings = Array.isArray(siteAddresses?.sites) ? siteAddresses.sites : [];
  const declared = Array.isArray(presentation?.sites) ? presentation.sites : [];
  const inventory = Array.isArray(presentation?.context?.facets) ? presentation.context.facets : null;
  const sites = (manifest?.entities ?? []).flatMap((entity) =>
    (entity?.facets ?? []).flatMap((facet) =>
      (facet?.sites ?? []).map((site) => ({ facetId: facet.id, siteId: site.id, site })),
    ),
  );
  const optionsOf = (selectBody) =>
    [...selectBody.matchAll(/<option\b[^>]*value="([^"]*)"[^>]*>([^<]*)<\/option>/gu)].map((match) => ({
      value: match[1] ?? "",
      label: (match[2] ?? "").trim(),
    }));

  for (const entry of declared) {
    const facetId = entry?.site?.facetId;
    const siteId = entry?.site?.siteId;
    if (typeof facetId !== "string" || typeof siteId !== "string") continue;
    const binding = bindings.find((candidate) => candidate?.facetId === facetId && candidate?.siteId === siteId);
    const site = sites.find((candidate) => candidate.facetId === facetId && candidate.siteId === siteId)?.site;
    const locale = site?.locales?.defaultLocale;
    if (binding === undefined || typeof locale !== "string") continue;
    const published = (site?.pages ?? []).filter((page) => page?.publication === "published" && Array.isArray(page?.route));
    if (published.length < 2) continue;

    const prefix = String(binding.pathPrefix ?? "").replace(/\/$/u, "");
    const localeTag = locale.toLowerCase();
    const hrefOfPage = (page) =>
      page.route.length === 1 && page.route[0] === "home"
        ? `${prefix}/${localeTag}`
        : `${prefix}/${localeTag}/${page.route.join("/")}`;
    const pageById = new Map(published.map((page) => [page.id, page]));
    const home = `${prefix}/${localeTag}`;
    const response = await request(`${base}${home}`);
    if (!check(`${facetId}/${siteId}: ${home} serves its Home for the Page selector`, response.status === 200, `status ${response.status}`)) {
      continue;
    }
    const selectBody = response.body.match(/<select\b[^>]*id="uno-context-page"[^>]*>([\s\S]*?)<\/select>/u)?.[1] ?? null;
    if (inventory === null) {
      check(`${facetId}/${siteId}: an installation with no context inventory renders no Page selector`, selectBody === null);
      continue;
    }
    if (!check(`${facetId}/${siteId}: the Page selector is rendered`, selectBody !== null)) continue;

    const options = optionsOf(selectBody);
    const expectedValues = [...new Set(published.map(hrefOfPage))].sort();
    check(
      `${facetId}/${siteId}: the Page selector retains every eligible Page exactly once`,
      JSON.stringify(options.map((option) => option.value).sort()) === JSON.stringify(expectedValues),
      `${options.length} of ${expectedValues.length}`,
    );
    check(
      `${facetId}/${siteId}: every Page option has a non-empty label and no destination repeats`,
      options.every((option) => option.label.length > 0) && new Set(options.map((option) => option.value)).size === options.length,
    );

    // `AC4`: the concise name is the authored navigation label for this locale, not the Page's verbose heading.
    for (const item of entry?.navigation?.items ?? []) {
      const label = item?.labels?.[locale];
      const page = pageById.get(item?.page);
      if (typeof label !== "string" || label.length === 0 || page === undefined) continue;
      const option = options.find((candidate) => candidate.value === hrefOfPage(page));
      check(
        `${facetId}/${siteId}: the Page option for ${item.page} uses its authored navigation label`,
        option !== undefined && option.label === label,
        option === undefined ? "no option" : option.label,
      );
    }
    // `AC5`: the legal group is the authored footer legal set, minus any Page the primary navigation already places; Content leads.
    const primaryIds = new Set((entry?.navigation?.items ?? []).map((item) => item?.page));
    const legalHrefs = (entry?.footer?.legal?.items ?? [])
      .map((item) => item?.page)
      .filter((pageId) => typeof pageId === "string" && !primaryIds.has(pageId))
      .map((pageId) => pageById.get(pageId))
      .filter((page) => page !== undefined)
      .map(hrefOfPage);
    const groupBodies = [...selectBody.matchAll(/<optgroup\b[^>]*label="([^"]*)"[^>]*>([\s\S]*?)<\/optgroup>/gu)];
    if (legalHrefs.length === 0) {
      check(`${facetId}/${siteId}: a single-group Site renders a flat option list with no empty group`, groupBodies.length === 0, `${groupBodies.length}`);
      continue;
    }
    check(`${facetId}/${siteId}: the Page selector separates Content and Legal with two native groups`, groupBodies.length === 2, `${groupBodies.length}`);
    if (groupBodies.length !== 2) continue;
    const [contentGroup, legalGroup] = groupBodies;
    check(
      `${facetId}/${siteId}: every group is visibly named`,
      (contentGroup?.[1] ?? "").trim().length > 0 && (legalGroup?.[1] ?? "").trim().length > 0,
      `${contentGroup?.[1] ?? ""}/${legalGroup?.[1] ?? ""}`,
    );
    check(
      `${facetId}/${siteId}: the Legal group holds exactly the authored legal Pages in authored order`,
      JSON.stringify(optionsOf(legalGroup?.[2] ?? "").map((option) => option.value)) === JSON.stringify(legalHrefs),
      JSON.stringify(optionsOf(legalGroup?.[2] ?? "").map((option) => option.value)),
    );
    const contentValues = optionsOf(contentGroup?.[2] ?? "").map((option) => option.value);
    check(
      `${facetId}/${siteId}: Content leads and holds every other eligible Page`,
      JSON.stringify(contentValues) ===
        JSON.stringify(options.filter((option) => !legalHrefs.includes(option.value)).map((option) => option.value)),
      `${contentValues.length} content`,
    );
  }
}

/** Assert the visitor-facing content of the served homepage. */
function checkHomePage(home, declaredHomes, directoryHomes) {
  const raw = home.body;
  const text = normalise(visibleHtml(raw));
  const headings = raw.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) ?? [];
  const title = raw.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const description =
    raw.match(/<meta[^>]+name="description"[^>]+content="([^"]*)"/i)?.[1] ?? "";

  check("/ returns 200", home.status === 200, `status ${home.status}`);
  check("/ is served as HTML", /text\/html/i.test(home.contentType), home.contentType);
  check('document declares lang="en"', /<html[^>]+lang="en"/i.test(raw));

  check("/ carries exactly one h1", headings.length === 1, `found ${headings.length}`);
  const heroTitle = textOf(headings[0] ?? "");
  check("the h1 is the approved headline", heroTitle === HERO_HEADING, heroTitle);
  check("the served title is the approved metadata title", title === EXPECTED_TITLE, title);
  check(
    "the served meta description is the approved description",
    description === EXPECTED_DESCRIPTION,
    description,
  );
  check("the eyebrow is the approved copy", text.includes(EYEBROW));
  check("the hero lead is the approved copy", text.includes(HERO_LEAD));
  check("the hero lead is stated in the present tense", /brings an organisation/i.test(text) && !/will bring/i.test(text));
  check("the primary call to action is the approved copy", text.includes("Explore the open-source project"));
  check("the secondary call to action is the approved copy", text.includes("Explore the open-source project"));
  check("the primary call to action opens the published Site", text.includes('href="/en-001"'));
  check("the hero note states this is the live single-page introduction", text.includes(HERO_NOTE));

  check("the approach heading is the approved copy", text.includes(APPROACH_HEADING));
  check("the approach intro is the approved copy", text.includes(APPROACH_INTRO));
  for (const heading of LEVEL_HEADINGS) {
    check("the " + heading + " feature is described", text.includes(heading), heading);
  }
  check(
    "all five feature-benefit descriptions are stated in the present tense",
    ["owns the entire foundation", "have distinct places", "serves a defined purpose",
      "are drawn from explicitly authored content sources", "are written and maintained deliberately"]
      .every((phrase) => text.includes(phrase)),
  );
  check(
    "each described layer connects a capability to a benefit",
    ["without competing owners", "without\\s+losing the connection", "visitor only ever sees the Site",
      "not published for an address is refused", "never one guessed from a device or location"]
      .every((pattern) => new RegExp(pattern).test(text)),
  );

  check("the examples heading is the approved copy", text.includes(EXAMPLES_HEADING));
  check("the examples intro is the approved copy", text.includes(EXAMPLES_INTRO));
  for (const label of EXAMPLE_LABELS) {
    check("the illustrative example \"" + label + "\" is present", text.includes(label), label);
  }
  check("both scenario cards are explicitly labelled as examples", (text.match(/Example:/g) ?? []).length === 2);
  for (const bullet of EXAMPLE_BULLETS) {
    check("an example bullet is the approved copy", text.includes(bullet), bullet.slice(0, 40));
  }
  check(
    "the page states the scenarios are illustrations, not customers",
    /illustrations of the intended product experience, not\s+descriptions of existing customers/i.test(text),
  );

  check("the source heading is the approved copy", text.includes(SOURCE_HEADING));
  check("the source intro is the approved copy", text.includes(SOURCE_INTRO));
  check("the source link text is the approved copy", text.includes(SOURCE_LINK_TEXT));
  check("the licence note is the approved copy", text.includes(LICENCE_NOTE));
  check("the footer is the approved copy", text.includes(FOOTER_COPY));

  for (const phrase of OBSOLETE_PHRASES) {
    check('no obsolete or false phrase "' + phrase + '" is visible', !text.includes(phrase));
  }
  check("the retired disclosure sentence is gone", !text.includes(RETIRED_DISCLOSURE));
  check(
    "the page does not claim the EFS content runtime is live",
    !/content engine (?:is|are) (?:live|serving)|EFS (?:publication|runtime) is live|locale routes are live|authored Site is published/i.test(
    text,
    ),
  );
  check(
    "no fabricated testimonial, client or measured result is claimed",
    !/testimonial|case study|our client|customers include|\d+%\s+(?:faster|more|increase)/i.test(text),
  );

  check(
    "the brand mark keeps the approved attributes",
    /<img[^>]+alt="Foundation Uno"[^>]*width="30"[^>]*height="30"[^>]*src="\/uno-logo\.svg"/.test(raw),
    "img attributes",
  );
  check(
    "the brand mark is served without an image optimizer rewrite",
    !/_next\/image/.test(raw) && !/srcSet=/.test(raw),
  );
  check(
    "the favicon is served from the App Router icon route",
    /<link[^>]+rel="icon"[^>]+href="\/icon\.svg/.test(raw) && /type="image\/svg\+xml"/.test(raw),
  );

  check(
    "the source link points at the one public Uno repository",
    raw.includes('href="' + SOURCE_URL + '"'),
  );
  check(
    "exactly two approved GitHub source anchors are present",
    (raw.match(new RegExp('href="' + SOURCE_URL + '"', "g")) ?? []).length === 2,
  );
  // `R1`: the introduction now renders a Website Directory beside the two repository anchors, so an absolute link here is one of
  // exactly two things — an approved anchor, or a Site Home this installation itself declares. Both sides of that comparison are
  // derived (the anchors from the constant above, the destinations from the committed declarations), so the assertion moves with
  // the installation instead of counting it. Any other address is still a failure, never a tolerated extra.
  const absoluteLinks = [...raw.matchAll(/href="(https?:\/\/[^"]*)"/gu)].map((match) => match[1]);
  const siteHomeLinks = absoluteLinks.filter((href) => href !== SOURCE_URL);
  const unexpected = siteHomeLinks.filter((href) => !declaredHomes.has(href));
  check(
    "every other absolute link is a Site Home this installation declares",
    unexpected.length === 0,
    unexpected.length === 0
      ? `${siteHomeLinks.length} declared Site Home link(s)`
      : `unexpected: ${unexpected.slice(0, 3).join(", ")}`,
  );
  const uniqueSiteHomeLinks = new Set(siteHomeLinks);
  const missingSiteHomeLinks = [...directoryHomes].filter((href) => !uniqueSiteHomeLinks.has(href));
  // `OWNER-LIVE-03` §5: the exact-once assertion is over the **projected** subset — the committed grouping declaration decides which Facet shows one
  // representative Home instead of one entry per Site — while URL confinement above still uses every declared Home.
  check(
    "the Website Directory lists each projected Site Home exactly once",
    uniqueSiteHomeLinks.size === siteHomeLinks.length &&
      missingSiteHomeLinks.length === 0 &&
      siteHomeLinks.length === directoryHomes.size,
    `rendered=${siteHomeLinks.length} unique=${uniqueSiteHomeLinks.size} projected=${directoryHomes.size} missing=${missingSiteHomeLinks.length}`,
  );

  const anchors = [...raw.matchAll(/<a\b[^>]*href="#([^"]+)"/g)].map((match) => match[1]);
  const ids = new Set([...raw.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
  const brokenAnchors = anchors.filter((anchor) => !ids.has(anchor));
  check(
    "every in-page anchor resolves to a present id",
    anchors.length >= 4 && brokenAnchors.length === 0,
    `anchors=${anchors.length} broken=${brokenAnchors.join(",")}`,
  );

  check("robots directive is noindex", /<meta[^>]+name="robots"[^>]+noindex/i.test(raw));
  check("robots directive is nofollow", /<meta[^>]+name="robots"[^>]+nofollow/i.test(raw));

  for (const forbidden of [
    'rel="canonical"',
    "hreflang",
    "sitemap",
    "googletagmanager",
    "modules/connect",
    "plausible.io",
    "posthog",
    "matomo",
    "google-analytics.com",
    "doubleclick",
  ]) {
    check(`served HTML does not advertise "${forbidden}"`, !text.toLowerCase().includes(forbidden));
  }

  // The ONE approved analytics integration (UNO-WO-014 / R01). Next renders the provider script
  // only when the deployment runs on Vercel, so a loopback production server legitimately shows
  // no script at all: the assertion is exact in both cases rather than tuned to one host.
  const insightsReferences = (raw.match(/\/_vercel\/insights\/script\.js/g) ?? []).length;
  check(
    "the approved analytics script is referenced at most once",
    insightsReferences <= 1,
    `${insightsReferences} references`,
  );
  const vercelRoutes = [...new Set(raw.match(/\/_vercel\/[a-z0-9-]+/gi) ?? [])];
  check(
    "only the approved provider route is referenced",
    vercelRoutes.every((route) => route === "/_vercel/insights"),
    vercelRoutes.join(",") || "none",
  );
  check(
    "no analytics or advertising provider host is referenced",
    !/(?:https?:)?\/\/(?:[a-z0-9-]+\.)*(?:google-analytics|googletagmanager|doubleclick|plausible|posthog|matomo|segment)\./i.test(
      raw,
    ),
  );

  check(
    "no external stylesheet, script, font or image is referenced",
    !/(?:src|srcSet)="https?:\/\//i.test(raw) &&
      !/<link\b[^>]*href="https?:\/\//i.test(raw) &&
      !/@import/i.test(raw),
  );
  check(
    "the served page is substantial enough to inform a visitor",
    text.length >= 1500,
    `${text.length} characters`,
  );
}

/**
 * `OWNER-LIVE-04` AC1 — the collapsed destination tooltip, in real Chromium over the same production build.
 *
 * WHAT IT PROVES. Each collapsed navigation state — the compact rail above the band, the narrow strip below it and the closed menu bar at
 * either placement — shows its authored label on pointer hover and keyboard focus, unclipped inside the window, with no document overflow,
 * in Light and Dark, and hides it again on pointer leave, on blur, on `Escape` (without moving focus) or when the bar or rail is expanded.
 * Every expectation is read from the rendered document: the tooltip text must be the destination's own `aria-label`, so no string, Page or
 * Site is named here, and a native `title` (which would not open on focus and would double the styled box) fails the proof outright.
 */
async function checkBrowserTooltips({ nextPort, controlPage }) {
  const chromium = await loadChromium();
  if (chromium === null) {
    check("the pinned Playwright Chromium is available for the tooltip proof", false, "playwright/chromium could not be loaded");
    return;
  }
  const { server: proxyServer, port: proxyPort } = await startAuthorityProxy(nextPort);
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    const url = `http://${HOST}:${proxyPort}${controlPage}`;
    const settle = (target) => target.waitForFunction(() => document.documentElement.hasAttribute("data-uno-commit-on-change-installed"));

    /** One destination's caption as the stylesheet presents it, with the geometry, hit test, palette and focus facts each claim needs. */
    const tip = (selector, index = 0) =>
      page.evaluate(([navSelector, position]) => {
        const navigation = document.querySelector(navSelector);
        const links = navigation === null ? [] : [...navigation.querySelectorAll(".uno-nav__list a, .uno-rail__list a")];
        const link = links[position] ?? null;
        const label = link?.querySelector(".uno-nav__label") ?? null;
        if (navigation === null || link === null || label === null) return null;
        const box = label.getBoundingClientRect();
        const linkBox = link.getBoundingClientRect();
        const style = getComputedStyle(label);
        const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        const channels = (value) => (value.match(/\d+(?:\.\d+)?/gu) ?? []).slice(0, 3).map(Number);
        const luminance = (value) => {
          const linear = (channel) => {
            const unit = channel / 255;
            return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
          };
          const [r, g, b] = channels(value);
          return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
        };
        const ratio = (foreground, background) => {
          const [high, low] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
          return (high + 0.05) / (low + 0.05);
        };
        return {
          text: (label.textContent ?? "").trim(),
          name: link.getAttribute("aria-label"),
          current: link.getAttribute("aria-current"),
          shown: style.display !== "none" && box.width > 0 && box.height > 0,
          position: style.position,
          contrast: ratio(style.color, style.backgroundColor),
          box: { left: box.left, top: box.top, right: box.right, bottom: box.bottom },
          link: { left: linkBox.left, top: linkBox.top, right: linkBox.right, bottom: linkBox.bottom },
          inside: box.left >= -1 && box.top >= -1 && box.right <= window.innerWidth + 1 && box.bottom <= window.innerHeight + 1,
          unclipped: hit !== null && (hit === label || link.contains(hit)),
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          focused: document.activeElement === link,
          titles: navigation.querySelectorAll("[title]").length,
        };
      }, [selector, index]);

    const shown = (state) => state !== null && state.shown;
    const sound = (state) =>
      state !== null && state.shown && state.inside && state.unclipped && state.overflow <= 1 && state.text === state.name &&
      state.text.length > 0 && state.contrast >= 4.5 && state.titles === 0;

    const barSelector = 'nav[data-variant="bar"]';
    const bar = page.locator(barSelector);
    const barLink = bar.locator(".uno-nav__list a").first();
    const railSelector = "nav.uno-rail";
    const collapseBar = async () => {
      await page.locator("summary.uno-nav__toggle").click();
      await page.waitForTimeout(120);
    };
    const hoverBar = async (index = 0) => {
      await bar.locator(".uno-nav__list a").nth(index).hover();
      await page.waitForTimeout(60);
      return tip(barSelector, index);
    };

    await page.goto(url, { waitUntil: "load" });
    await settle(page);
    check("the tooltip proof reaches a Site that offers the menu-location chooser", (await page.locator("#uno-menu-location").count()) === 1);
    await collapseBar();
    check("the bar is collapsed for the tooltip proof", (await page.locator("details.uno-nav__disclosure:not([open])").count()) === 1);
    check("a collapsed destination shows no caption until it is reached", !shown(await tip(barSelector)));

    const topHover = await hoverBar();
    check("hover shows a collapsed top-bar destination's localized label, unclipped and legible", sound(topHover), JSON.stringify(topHover));
    check("the top bar's tooltip opens below its destination, not over it", topHover !== null && topHover.box.top >= topHover.link.bottom - 1);
    await page.mouse.move((topHover.box.left + topHover.box.right) / 2, (topHover.box.top + topHover.box.bottom) / 2);
    check("the tooltip survives the pointer travelling onto it", sound(await tip(barSelector)));
    await page.mouse.move(640, 200);
    check("the tooltip closes when the pointer leaves", !shown(await tip(barSelector)));

    await barLink.focus();
    const focusedBar = await tip(barSelector);
    check("keyboard focus shows the same tooltip", sound(focusedBar) && focusedBar.focused);
    await page.keyboard.press("Escape");
    const escapedBar = await tip(barSelector);
    check("Escape dismisses the tooltip without moving focus", escapedBar !== null && !escapedBar.shown && escapedBar.focused);
    await page.locator(`${barSelector} .uno-nav__list a`).nth(1).focus();
    const nextBar = await tip(barSelector, 1);
    check("focusing another destination hides the first tooltip and shows its own", !shown(await tip(barSelector)) && sound(nextBar) && nextBar.focused);

    // An expanded bar keeps its captions in place: the same node, in flow, never a floating copy.
    await page.locator("summary.uno-nav__toggle").click();
    const expandedBar = await tip(barSelector);
    check("an expanded bar renders its captions in place, with no floating tooltip", shown(expandedBar) && expandedBar.position === "static");

    // The collapsed top bar across the required widths, including the short window where a popout has least room.
    await collapseBar();
    for (const viewport of [
      { width: 320, height: 640 },
      { width: 390, height: 640 },
      { width: 768, height: 720 },
      { width: 1280, height: 400 },
      { width: 1280, height: 720 },
    ]) {
      await page.setViewportSize(viewport);
      await page.waitForTimeout(90);
      const state = await hoverBar();
      check(
        `the collapsed top-bar tooltip stays inside the window at ${viewport.width}×${viewport.height}`,
        sound(state),
        JSON.stringify(state),
      );
    }

    // The same bar, sticky-pinned at the start of the window after the Page has scrolled under it.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(150);
    const pinnedTop = await page.evaluate(() => document.querySelector('nav[data-variant="bar"]')?.getBoundingClientRect().top ?? null);
    check("the top bar is pinned while the Page scrolls under it", typeof pinnedTop === "number" && Math.abs(pinnedTop) <= 1, String(pinnedTop));
    const pinnedTip = await hoverBar();
    check("the pinned bar's tooltip still opens below the bar and inside the window", sound(pinnedTip), JSON.stringify(pinnedTip));

    // Light and Dark: the same tokens, both legible.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.emulateMedia({ colorScheme: "light" });
    const lightTip = await hoverBar();
    check("the tooltip is legible in Light", sound(lightTip) && lightTip.contrast >= 4.5, `${lightTip?.contrast}`);
    await page.emulateMedia({ colorScheme: "dark" });
    const darkTip = await hoverBar();
    check("the tooltip is legible in Dark", sound(darkTip) && darkTip.contrast >= 4.5, `${darkTip?.contrast}`);
    await page.emulateMedia({ colorScheme: "no-preference" });

    // The other placement and the rail, chosen through the Site's own control as the preference matrix already proves it.
    const chooser = page.locator("#uno-menu-location");
    await Promise.all([page.waitForNavigation(), chooser.selectOption("bar-bottom")]);
    await settle(page);
    check("the bottom bar placement is served for the remaining tooltip proofs", (await page.locator('.uno-frame[data-bar="bottom"]').count()) === 1);
    await collapseBar();
    const bottomTip = await hoverBar();
    check("hover shows a collapsed bottom-bar destination's localized label, unclipped and legible", sound(bottomTip), JSON.stringify(bottomTip));
    check("the bottom bar's tooltip opens above its destination, not over it", bottomTip !== null && bottomTip.box.bottom <= bottomTip.link.top + 1);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.waitForTimeout(90);
    const bottomNarrow = await hoverBar();
    check("the bottom-bar tooltip stays inside a 320 px window", sound(bottomNarrow), JSON.stringify(bottomNarrow));

    await page.setViewportSize({ width: 1280, height: 720 });
    await Promise.all([page.waitForNavigation(), chooser.selectOption("sidebar")]);
    await settle(page);
    const railLink = page.locator(`${railSelector} .uno-rail__list a`).first();
    check("the rail composition is served", (await page.locator(railSelector).count()) === 1);
    await railLink.hover();
    await page.waitForTimeout(60);
    const railTip = await tip(railSelector);
    check("hover shows a compact-rail destination's localized label, unclipped and legible", sound(railTip), JSON.stringify(railTip));
    check("the compact rail's tooltip opens at the inline-end of its destination", railTip !== null && railTip.box.left >= railTip.link.right - 1);
    await railLink.focus();
    const railFocused = await tip(railSelector);
    check("keyboard focus shows the rail tooltip too", sound(railFocused) && railFocused.focused);
    await page.keyboard.press("Escape");
    const railEscaped = await tip(railSelector);
    check("Escape dismisses the rail tooltip without moving focus", railEscaped !== null && !railEscaped.shown && railEscaped.focused);
    await page.evaluate(() => document.activeElement?.blur());

    // An expanded rail renders the same labels in flow.
    await Promise.all([page.waitForNavigation(), page.locator(".uno-rail__toggle-button").click()]);
    const expandedRail = await tip(railSelector);
    check("an expanded rail renders its captions in place, with no floating tooltip", shown(expandedRail) && expandedRail.position === "static");

    // The narrow strip below the band, and the labelled panel that replaces it.
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 640 });
      await page.waitForTimeout(120);
      await page.locator(`${railSelector} .uno-rail__list a`).first().hover();
      await page.waitForTimeout(60);
      const strip = await tip(railSelector);
      check(`the narrow strip's tooltip stays inside a ${width} px window`, sound(strip), JSON.stringify(strip));
    }
    await page.locator("summary.uno-rail__summary").click();
    await page.waitForTimeout(120);
    const panel = await page.evaluate(() => {
      const list = document.querySelector("nav.uno-rail .uno-rail__list");
      const labels = [...document.querySelectorAll("nav.uno-rail .uno-rail__panel-label")];
      return {
        listHidden: list === null || getComputedStyle(list).display === "none",
        panelLabels: labels.length > 0 && labels.every((element) => element.getBoundingClientRect().height > 0),
      };
    });
    check("the open rail panel replaces the strip and shows its labels in place", panel.listHidden && panel.panelLabels, JSON.stringify(panel));

    await context.close();
  } finally {
    await browser.close();
    proxyServer.close();
  }
}

/** The repository-local headless Chromium the workflow installs (`verify-u01.yml`), never a shared user cache. */
const BROWSERS_PATH = ".temp/uno-u03-browsers";

/**
 * Load the pinned Playwright Chromium, resolving the repository-local browser installation first.
 *
 * WHY THIS IS RESOLVED HERE. The workflow exports `PLAYWRIGHT_BROWSERS_PATH` for the contact lifecycle step only, so this gate must point the dynamic
 * import at the same ignored directory before Playwright reads it. A missing browser is a reported failure, never a silent skip.
 */
async function loadChromium() {
  if (!process.env.PLAYWRIGHT_BROWSERS_PATH && existsSync(BROWSERS_PATH)) {
    process.env.PLAYWRIGHT_BROWSERS_PATH = BROWSERS_PATH;
  }
  const playwright = await import("playwright").catch(() => null);
  return playwright === null ? null : playwright.chromium;
}

/** Whole-box equality within one pixel, so sub-pixel layout noise cannot fail a geometry claim. */
function sameBox(left, right) {
  if (left === null || right === null) return left === right;
  return Math.abs(left.x - right.x) <= 1 && Math.abs(left.y - right.y) <= 1 &&
    Math.abs(left.width - right.width) <= 1 && Math.abs(left.height - right.height) <= 1;
}

/**
 * A loopback proxy that sends the declared authority as the `Host` header.
 *
 * WHY A BROWSER NEEDS ONE. A browser always sends `host: <name>:<port>`, and this product compares the request authority **exactly** against a
 * configured origin — a different port deliberately matches no binding. The HTTP checks already state `host: uno-starter.example` explicitly; a
 * browser cannot be told to drop the port, so this proxy does it for the whole session: the document is placed by the same authority the deployed
 * host sends, without a test-only routing rule inside the product.
 */
function startAuthorityProxy(targetPort) {
  const server = createHttpServer((incoming, outgoing) => {
    const upstream = nodeRequest(
      {
        host: HOST,
        port: targetPort,
        method: incoming.method,
        path: incoming.url,
        headers: { ...incoming.headers, host: AUTHORITY },
      },
      (reply) => {
        outgoing.writeHead(reply.statusCode ?? 502, reply.headers);
        reply.pipe(outgoing);
      },
    );
    upstream.on("error", () => {
      if (!outgoing.headersSent) outgoing.writeHead(502);
      outgoing.end();
    });
    incoming.pipe(upstream);
  });
  return new Promise((resolve) => {
    server.listen(0, HOST, () => resolve({ server, port: server.address().port }));
  });
}

/**
 * Real Chromium interaction proof for the menu-location chooser, the bar disclosure, the display chooser and the context selectors
 * (`OWNER-LIVE-03` §1–§4), over the same production build the HTTP checks serve.
 *
 * WHAT IT DOES NOT DO. It names no Site, no Page and no locale of its own: the target Page comes from `selectPreferenceControlTarget`, which reads the
 * committed declarations, and every branch that depends on authored content (context selectors, a chooser) is entered only when that content is
 * actually rendered. It writes nothing durable: each context is closed, and the choices it records live only in that ephemeral profile.
 */
async function checkBrowserControls({ nextPort, controlPage, groupingPage, languageLabel = null }) {
  const chromium = await loadChromium();
  if (chromium === null) {
    check("the pinned Playwright Chromium is available", false, "playwright/chromium could not be loaded");
    return;
  }

  const { server: proxyServer, port: proxyPort } = await startAuthorityProxy(nextPort);
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    let page = await context.newPage();
    const posts = [];
    const watch = (target) => target.on("request", (request) => {
      if (request.method() === "POST") posts.push(request.url());
    });
    watch(page);
    // The commit-on-change delegate installs itself as the document is parsed; wait for that observable fact before driving a select, so a fast
    // navigation cannot race the listener.
    const settle = (target) => target.waitForFunction(() => document.documentElement.hasAttribute("data-uno-commit-on-change-installed"));
    const url = `http://${HOST}:${proxyPort}${controlPage}`;
    await page.goto(url, { waitUntil: "load" });
    await settle(page);

    // `OWNER-LIVE-05` AC1–AC3: the three display preferences are footer controls with visible labels, and the header no longer carries them.
    const placement = await page.evaluate(() => {
      const footer = document.querySelector("footer.uno-footer");
      const header = document.querySelector("header.uno-header");
      return ["uno-layout-choice", "uno-menu-location", "uno-theme-choice"].map((id) => {
        const control = document.getElementById(id);
        const label = document.querySelector(`label[for="${id}"]`);
        return {
          id,
          exists: control !== null,
          footer: control !== null && footer !== null && footer.contains(control),
          header: control !== null && header !== null && header.contains(control),
          labelled: label !== null && (label.textContent ?? "").trim().length > 0 && label.getBoundingClientRect().height > 0,
        };
      });
    });
    check(
      "every offered display preference is a visibly labelled footer control, absent from the header",
      placement.every((entry) => entry.exists && entry.footer && !entry.header && entry.labelled),
      JSON.stringify(placement),
    );
    // `OWNER-LIVE-05` AC3 (`O5`): count the listener by its own text, once per document.
    check(
      "the document carries exactly one commit-on-change listener",
      (await page.evaluate(
        () => (document.documentElement.innerHTML.match(/data-uno-commit-on-change-installed"\)\) return;/gu) ?? []).length,
      )) === 1,
    );
    // `OWNER-LIVE-05` AC5: the control Site declares no legal set, so its Page dropdown is flat and carries no empty group.
    check(
      "a Site with one Page group renders its options flat, with no empty group",
      (await page.locator("#uno-context-page optgroup").count()) === 0,
    );

    // `F1`/`F5`: a fresh profile meets a chooser-enabled Site at **Menu Bar Top**, and a fresh display choice is System — the server's own truth,
    // asserted before any choice is submitted.
    const freshMenu = page.locator("#uno-menu-location");
    const freshTheme = page.locator("#uno-theme-choice");
    check(
      "a fresh visitor is served the Menu Bar Top default",
      (await freshMenu.count()) === 1 && (await freshMenu.inputValue()) === "bar-top" &&
        (await page.locator('.uno-frame[data-bar="top"]').count()) === 1,
      `${(await freshMenu.count()) === 1 ? await freshMenu.inputValue() : "no control"}`,
    );
    check(
      "a fresh visitor's display choice is System, with no fixed document override",
      (await freshTheme.count()) === 1 && (await freshTheme.inputValue()) === "auto" &&
        (await page.evaluate(() => document.documentElement.getAttribute("data-theme"))) === null,
      `${(await freshTheme.count()) === 1 ? await freshTheme.inputValue() : "no control"}`,
    );

    const bar = page.locator('nav[data-variant="bar"]');
    const rail = page.locator("nav.uno-rail");
    check(
      "the served page carries one primary navigation landmark",
      (await bar.count()) + (await rail.count()) === 1,
      `bar=${await bar.count()} rail=${await rail.count()}`,
    );

    // `OWNER-LIVE-03` §3: the menu-location chooser is a native select whose value is the location this document presents.
    const menu = page.locator("#uno-menu-location");
    const hasMenu = (await menu.count()) === 1;
    check("a chooser-enabled Site offers the menu-location control", hasMenu);
    if (hasMenu) {
      // A fresh profile is already served Menu Bar Top, so re-choosing it must commit nothing and change nothing. The one-POST contract for a
      // changed value is proved below with Menu Bar Bottom, where the choice genuinely differs from the served one.
      const navChoicePosts = () => posts.filter((candidate) => candidate.includes("/uno-nav/choice")).length;
      const served = navChoicePosts();
      await menu.selectOption("bar-top");
      await page.waitForTimeout(250);
      check("re-choosing the served Menu Bar Top submits nothing", navChoicePosts() === served, `${navChoicePosts() - served}`);
      check(
        "the served location stays Menu Bar Top",
        (await page.locator("#uno-menu-location").inputValue()) === "bar-top" &&
          (await page.locator('.uno-frame[data-bar="top"]').count()) === 1,
      );
    }

    // The landmark sits directly below the header in the document, never inside it.
    check(
      "the menu bar is the header's next sibling, not part of it",
      await page.evaluate(() => {
        const navigation = document.querySelector('nav[data-variant="bar"]');
        const header = document.querySelector("header.uno-header");
        return navigation !== null && header !== null && navigation.previousElementSibling === header &&
          !header.contains(navigation);
      }),
    );

    const labels = page.locator('nav[data-variant="bar"] .uno-nav__label');
    const links = page.locator('nav[data-variant="bar"] .uno-nav__list a');
    check(
      "the bar starts expanded with localized labels and confined marks",
      (await labels.count()) > 0 && (await labels.first().isVisible()) &&
        (await links.first().locator("svg, img").count()) >= 1,
    );
    const shape = () =>
      links.evaluateAll((elements) =>
        elements.map((element) => ({
          href: element.getAttribute("href"),
          name: element.getAttribute("aria-label"),
          current: element.getAttribute("aria-current"),
        })),
      );
    const expanded = await shape();
    check(
      "every bar destination keeps its authored accessible name",
      expanded.length > 0 && expanded.every((entry) => typeof entry.name === "string" && entry.name.length > 0),
    );

    // `OWNER-LIVE-03` §2: collapse, by pointer, with the identity and the links unchanged.
    const identity = page.locator(".uno-header__identity").first();
    const identityBefore = await identity.boundingBox();
    await page.locator("summary.uno-nav__toggle").click();
    await page.waitForTimeout(120);
    check("the labelled toggle collapses the bar", (await page.locator("details.uno-nav__disclosure:not([open])").count()) === 1);
    check(
      "collapsed links stay visible, keep their names, and hide only the labels",
      (await links.first().isVisible()) && (await labels.first().isHidden()) && (await links.first().locator("svg, img").count()) >= 1,
    );
    check("collapse changes no destination, order or current Page", JSON.stringify(await shape()) === JSON.stringify(expanded));
    check("collapse does not move the header identity", sameBox(identityBefore, await identity.boundingBox()));

    // `OWNER-LIVE-03` §2: the disclosure is document state, not a viewport state — it must survive resize in both directions and scrolling.
    await page.setViewportSize({ width: 320, height: 640 });
    await page.waitForTimeout(120);
    check(
      "the collapsed bar stays collapsed when the viewport narrows",
      (await page.locator("details.uno-nav__disclosure:not([open])").count()) === 1 && (await links.first().isVisible()),
    );
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForTimeout(120);
    check(
      "the same collapsed bar stays collapsed when the viewport widens again",
      (await page.locator("details.uno-nav__disclosure:not([open])").count()) === 1,
    );
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(150);
    const pinnedCollapsed = await page.evaluate(() => {
      const navigation = document.querySelector('nav[data-variant="bar"]');
      return navigation === null
        ? null
        : { open: navigation.querySelector("details")?.hasAttribute("open") ?? null, top: navigation.getBoundingClientRect().top };
    });
    check(
      "the collapsed bar stays collapsed and pinned once scrolled past its threshold",
      pinnedCollapsed !== null && pinnedCollapsed.open === false && Math.abs(pinnedCollapsed.top) <= 1,
      JSON.stringify(pinnedCollapsed),
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(120);

    // Keyboard: the native disclosure is stateful and operable from the summary itself.
    await page.locator("summary.uno-nav__toggle").focus();
    await page.keyboard.press("Space");
    check("the toggle is keyboard operable", (await page.locator("details.uno-nav__disclosure[open]").count()) === 1);

    // Responsive reach: no horizontal document overflow, a focused control inside the window, and a reachable footer.
    for (const viewport of [
      { width: 320, height: 640 },
      { width: 390, height: 640 },
      { width: 1280, height: 400 },
      { width: 768, height: 720 },
      { width: 1280, height: 720 },
    ]) {
      await page.setViewportSize(viewport);
      await page.waitForTimeout(90);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      check(`no horizontal document overflow at ${viewport.width}×${viewport.height}`, overflow <= 1, `${overflow}px`);
      // `OWNER-LIVE-06` AC2: the longer human label is what the header must actually state and fit. The check reads the rendered control — the
      // selected option of the language `<select>`, or the stated single choice — and requires it to be visible and to be exactly the authored name.
      if (languageLabel !== null) {
        const stated = await page.evaluate(() => {
          const select = document.querySelector("#uno-context-language");
          if (select !== null) {
            const option = select.selectedOptions[0] ?? null;
            const box = select.getBoundingClientRect();
            return { text: (option?.textContent ?? "").trim(), visible: box.width > 0 && box.height > 0 };
          }
          const statedValues = document.querySelectorAll(".uno-context__current");
          const last = statedValues[statedValues.length - 1] ?? null;
          if (last === null) return null;
          const box = last.getBoundingClientRect();
          return { text: (last.textContent ?? "").trim(), visible: box.width > 0 && box.height > 0 };
        });
        if (stated !== null) {
          check(
            `the header states ${JSON.stringify(languageLabel)} at ${viewport.width}px`,
            stated.visible && stated.text === languageLabel,
            JSON.stringify(stated),
          );
        }
      }
      await links.first().focus();
      const box = await links.first().boundingBox();
      check(
        `a focused bar destination is unobscured at ${viewport.width}px`,
        box !== null && box.y >= -1 && box.y + box.height <= viewport.height + 1,
      );
    }
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.locator("footer").last().scrollIntoViewIfNeeded();
    check("the footer is reachable in the bar composition", await page.locator("footer").last().isVisible());

    // Pinned geometry and bottom clearance, for whichever placement is live.
    if (await bar.count() === 1) {
      const geometry = await page.evaluate(() => {
        const navigation = document.querySelector('nav[data-variant="bar"]');
        return navigation === null ? null : {
          position: getComputedStyle(navigation).position,
          scrollable: document.documentElement.scrollHeight > window.innerHeight + 200,
        };
      });
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(120);
      if (geometry?.position === "sticky") {
        const pinned = await page.evaluate(() => {
          const navigation = document.querySelector('nav[data-variant="bar"]');
          return navigation === null ? null : {
            top: navigation.getBoundingClientRect().top,
            headerTop: document.querySelector("header.uno-header")?.getBoundingClientRect().top ?? 0,
          };
        });
        check(
          "the top bar holds the start of the window once scrolled past its pin threshold",
          pinned !== null && Math.abs(pinned.top) <= 1,
          pinned === null ? "no bar" : `top=${pinned.top}`,
        );
        check(
          "the header scrolls independently of the pinned bar",
          geometry.scrollable === false || (pinned !== null && pinned.headerTop < 0),
          pinned === null ? "no bar" : `header=${pinned.headerTop}`,
        );
      } else {
        const clearance = await page.evaluate(() => {
          const navigation = document.querySelector('nav[data-variant="bar"]');
          const footer = document.querySelector("footer");
          if (navigation === null || footer === null) return null;
          return {
            navTop: navigation.getBoundingClientRect().top,
            footerBottom: footer.getBoundingClientRect().bottom,
            position: getComputedStyle(navigation).position,
          };
        });
        check(
          "the bottom bar keeps its reserved clearance above the footer",
          clearance !== null && clearance.position === "fixed" && clearance.footerBottom <= clearance.navTop + 1,
          clearance === null ? "no bar" : `footer=${clearance.footerBottom} nav=${clearance.navTop}`,
        );
      }
    }

    // The three locations, one chosen by keyboard, and the unchanged/dismissal contract (`OWNER-LIVE-03` §3).
    if (hasMenu) {
      // A fresh document for the transition sequence: the responsive and geometry checks above deliberately scrolled and toggled this one, and a
      // preference proof must not depend on that residual state.
      page = await context.newPage();
      watch(page);
      await page.goto(url, { waitUntil: "load" });
      await settle(page);
      const navPosts = () => posts.filter((candidate) => candidate.includes("/uno-nav/choice")).length;
      const before = navPosts();
      await Promise.all([page.waitForNavigation(), page.locator("#uno-menu-location").selectOption("bar-bottom")]);
      check("a changed location submits exactly one POST", navPosts() === before + 1, `${navPosts() - before}`);
      check(
        "Menu Bar Bottom places the same landmark at the foot of the window",
        (await page.locator("#uno-menu-location").inputValue()) === "bar-bottom" &&
          (await page.locator('.uno-frame[data-bar="bottom"]').count()) === 1,
      );
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(150);
      const bottomGeometry = await page.evaluate(() => {
        const navigation = document.querySelector('nav[data-variant="bar"]');
        const footer = document.querySelector("footer");
        const frame = document.querySelector(".uno-frame");
        if (navigation === null || footer === null || frame === null) return null;
        return {
          position: getComputedStyle(navigation).position,
          reserved: Number.parseFloat(getComputedStyle(frame).paddingBottom),
          navTop: navigation.getBoundingClientRect().top,
          footerBottom: footer.getBoundingClientRect().bottom,
          footerReached: footer.getBoundingClientRect().bottom <= window.innerHeight + 1,
        };
      });
      check(
        "switching to Menu Bar Bottom keeps the bar fixed with its reserve and leaves the footer reachable",
        bottomGeometry !== null && bottomGeometry.position === "fixed" && bottomGeometry.reserved > 0 &&
          bottomGeometry.footerBottom <= bottomGeometry.navTop + 1 && bottomGeometry.footerReached,
        JSON.stringify(bottomGeometry),
      );
      await page.reload({ waitUntil: "load" });
      await settle(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      check(
        "the chosen Menu Bar Bottom survives a reload",
        (await page.locator("#uno-menu-location").inputValue()) === "bar-bottom" &&
          (await page.locator('.uno-frame[data-bar="bottom"]').count()) === 1,
      );
      const settled = navPosts();
      await page.locator("#uno-menu-location").selectOption("bar-bottom");
      await page.waitForTimeout(250);
      check("re-choosing the served location submits nothing", navPosts() === settled);
      await page.locator("#uno-menu-location").focus();
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
      check("dismissing the chooser submits nothing", navPosts() === settled);
      // Keyboard selection: from the last option, one ArrowUp is Menu Bar Top; another is Sidebar.
      await Promise.all([page.waitForNavigation(), page.locator("#uno-menu-location").press("ArrowUp")]);
      check("a keyboard change is committed once", navPosts() === settled + 1, `${navPosts() - settled}`);
      await Promise.all([page.waitForNavigation(), page.locator("#uno-menu-location").press("ArrowUp")]);
      check(
        "Sidebar renders the rail instead of the bar, with no second focusable list",
        (await page.locator("nav.uno-rail").count()) === 1 && (await page.locator('nav[data-variant="bar"]').count()) === 0 &&
          (await page.locator("nav.uno-rail ul li a").count()) > 0,
      );
      await page.reload({ waitUntil: "load" });
      check("the chosen Sidebar survives a reload", (await page.locator("nav.uno-rail").count()) === 1);
      // `UX-01`/§3: the rail's own presentation is independent of the menu location and of the display choice.
      const railState = () => page.locator("nav.uno-rail").getAttribute("data-state");
      check("the rail starts in its canonical compact state", (await railState()) === "compact");
      await Promise.all([page.waitForNavigation(), page.locator(".uno-rail__toggle-button").click()]);
      check(
        "the rail expands on its own control and shows its labels",
        (await railState()) === "expanded" && (await page.locator("nav.uno-rail .uno-nav__label").first().isVisible()),
      );
      await page.setViewportSize({ width: 320, height: 640 });
      await page.waitForTimeout(150);
      const overlay = await page.evaluate(() => {
        const rail = document.querySelector("nav.uno-rail");
        const summary = rail?.querySelector("summary.uno-rail__summary") ?? null;
        return rail === null
          ? null
          : {
              overflow: document.documentElement.scrollWidth - window.innerWidth,
              summaryVisible: summary !== null && summary.getBoundingClientRect().height > 0,
            };
      });
      check(
        "the narrow band presents the rail's own disclosure with no horizontal overflow",
        overlay !== null && overlay.overflow <= 1 && overlay.summaryVisible,
        JSON.stringify(overlay),
      );
      await page.locator("summary.uno-rail__summary").click();
      await page.waitForTimeout(120);
      check(
        "the narrow rail's panel opens over the Page with its destinations reachable",
        (await page.locator(".uno-rail__panel a").first().isVisible()),
      );
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.waitForTimeout(120);
    }

    // `OWNER-LIVE-03` §4: the display chooser states and applies the effective scheme.
    await page.goto(url, { waitUntil: "load" });
    await settle(page);
    const theme = page.locator("#uno-theme-choice");
    const hasTheme = (await theme.count()) === 1;
    check("an auto-theme Site offers the Display chooser", hasTheme);
    if (hasTheme) {
      const themePosts = () => posts.filter((candidate) => candidate.includes("/uno-theme/choice")).length;
      // The light palette the stylesheet itself produces, captured with no saved choice at all.
      await page.emulateMedia({ colorScheme: "light" });
      const systemLight = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      const beforeTheme = themePosts();
      await Promise.all([page.waitForNavigation(), theme.selectOption("dark")]);
      check("a changed display choice submits exactly one POST", themePosts() === beforeTheme + 1, `${themePosts() - beforeTheme}`);
      const dark = await page.evaluate(() => ({
        attribute: document.documentElement.getAttribute("data-theme"),
        background: getComputedStyle(document.body).backgroundColor,
        selected: document.querySelector("#uno-theme-choice")?.value ?? null,
      }));
      check("Dark is applied and stated by the server-rendered control", dark.attribute === "dark" && dark.selected === "dark", JSON.stringify(dark));
      // A saved choice survives a reload: the server states it again rather than the profile starting over.
      await page.reload({ waitUntil: "load" });
      await settle(page);
      check(
        "the chosen Dark survives a reload",
        (await page.locator("#uno-theme-choice").inputValue()) === "dark" &&
          (await page.evaluate(() => document.documentElement.getAttribute("data-theme"))) === "dark",
      );
      await page.emulateMedia({ colorScheme: "light" });
      const fixed = await page.evaluate(() => ({
        attribute: document.documentElement.getAttribute("data-theme"),
        background: getComputedStyle(document.body).backgroundColor,
      }));
      check("a fixed choice overrides an operating-system change", fixed.attribute === "dark" && fixed.background === dark.background, JSON.stringify(fixed));
      // Light is equally fixed: chosen under a dark operating system it must stay Light.
      await Promise.all([page.waitForNavigation(), page.locator("#uno-theme-choice").selectOption("light")]);
      await page.emulateMedia({ colorScheme: "dark" });
      await page.waitForTimeout(80);
      const lightFixed = await page.evaluate(() => ({
        attribute: document.documentElement.getAttribute("data-theme"),
        background: getComputedStyle(document.body).backgroundColor,
        selected: document.querySelector("#uno-theme-choice")?.value ?? null,
      }));
      check(
        "Light is a fixed choice and wins over a dark operating system",
        lightFixed.attribute === "light" && lightFixed.selected === "light" && lightFixed.background === systemLight,
        JSON.stringify(lightFixed),
      );
      await Promise.all([page.waitForNavigation(), page.locator("#uno-theme-choice").selectOption("auto")]);
      const system = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
      check("System is stored without a fixed document override", system === null, String(system));
      // The round trip in one open document: light → dark → light, with the palette returning to exactly where it started.
      await page.emulateMedia({ colorScheme: "light" });
      const lightPalette = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      await page.emulateMedia({ colorScheme: "dark" });
      await page.waitForTimeout(80);
      const darkPalette = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      await page.emulateMedia({ colorScheme: "light" });
      await page.waitForTimeout(80);
      const roundTrip = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      check(
        "System follows the operating system light → dark → light in the same open document",
        lightPalette !== darkPalette && roundTrip === lightPalette &&
          (await page.locator("#uno-theme-choice").inputValue()) === "auto",
        `${lightPalette} / ${darkPalette} / ${roundTrip}`,
      );
      await page.reload({ waitUntil: "load" });
      check(
        "the chosen System survives a reload with no document override",
        (await page.locator("#uno-theme-choice").inputValue()) === "auto" &&
          (await page.evaluate(() => document.documentElement.getAttribute("data-theme"))) === null,
      );
      await page.emulateMedia({ colorScheme: "no-preference" });
    }

    // `OWNER-LIVE-05` AC1: the footer Layout dropdown applies the chosen width, persists it, leaves nav/theme/identity alone, and commits only a
    // changed value. The keyboard path is the same native control, so it is exercised from the option the pointer left the document on.
    await page.goto(url, { waitUntil: "load" });
    await settle(page);
    const layout = page.locator("#uno-layout-choice");
    const hasLayout = (await layout.count()) === 1;
    check("a Site that declares a width offers the Layout dropdown", hasLayout);
    if (hasLayout) {
      const layoutPosts = () => posts.filter((candidate) => candidate.includes("/uno-layout/choice")).length;
      const servedLayout = await layout.inputValue();
      const otherLayout = servedLayout === "narrow" ? "wide" : "narrow";
      const columnWidth = () => page.evaluate(() => document.querySelector("main#main")?.getBoundingClientRect().width ?? 0);
      const identityOf = () =>
        page.evaluate(() => ({
          path: location.pathname,
          lang: document.documentElement.lang,
          canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
          h1: [...document.querySelectorAll("h1")].map((node) => (node.textContent ?? "").trim()),
        }));
      const beforeWidth = await columnWidth();
      const beforeIdentity = await identityOf();
      const beforePreferences = await page.evaluate(() => ({
        menu: document.querySelector("#uno-menu-location")?.value ?? null,
        theme: document.querySelector("#uno-theme-choice")?.value ?? null,
      }));
      const served = layoutPosts();
      await layout.selectOption(servedLayout);
      await page.waitForTimeout(250);
      check("re-choosing the served Layout submits nothing", layoutPosts() === served, `${layoutPosts() - served}`);
      await layout.focus();
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
      check("dismissing the Layout dropdown submits nothing", layoutPosts() === served, `${layoutPosts() - served}`);

      const beforeChange = layoutPosts();
      await Promise.all([page.waitForNavigation(), layout.selectOption(otherLayout)]);
      const changed = await page.evaluate(() => ({
        layout: document.documentElement.getAttribute("data-layout"),
        selected: document.querySelector("#uno-layout-choice")?.value ?? null,
        menu: document.querySelector("#uno-menu-location")?.value ?? null,
        theme: document.querySelector("#uno-theme-choice")?.value ?? null,
      }));
      const changedWidth = await columnWidth();
      check("a changed Layout submits exactly one POST", layoutPosts() === beforeChange + 1, `${layoutPosts() - beforeChange}`);
      check(
        "the chosen width is applied to the document and stated by the control",
        changed.layout === otherLayout && changed.selected === otherLayout,
        JSON.stringify(changed),
      );
      check("the chosen width really changes the reading column", Math.abs(changedWidth - beforeWidth) > 20, `${beforeWidth}px → ${changedWidth}px`);
      check(
        "changing the width leaves navigation style, colour scheme and Page identity intact",
        changed.menu === beforePreferences.menu &&
          changed.theme === beforePreferences.theme &&
          JSON.stringify(await identityOf()) === JSON.stringify(beforeIdentity),
        JSON.stringify(changed),
      );
      await page.reload({ waitUntil: "load" });
      await settle(page);
      check(
        "the chosen width survives a reload",
        (await page.locator("#uno-layout-choice").inputValue()) === otherLayout &&
          (await page.evaluate(() => document.documentElement.getAttribute("data-layout"))) === otherLayout,
      );
      const beforeKeyboard = layoutPosts();
      await Promise.all([
        page.waitForNavigation(),
        page.locator("#uno-layout-choice").press(otherLayout === "wide" ? "ArrowUp" : "ArrowDown"),
      ]);
      check("a keyboard change is committed once and restores the authored width", layoutPosts() === beforeKeyboard + 1);
      check(
        "the keyboard-chosen width is stated and painted",
        (await page.locator("#uno-layout-choice").inputValue()) === servedLayout &&
          (await page.evaluate(() => document.documentElement.getAttribute("data-layout"))) === servedLayout,
      );
    }

    // `OWNER-LIVE-03` §1 and the preserved context contract, where the installation authored the inventory.
    await page.goto(url, { waitUntil: "load" });
    const contextSelect = page.locator("#uno-context-site");
    if ((await contextSelect.count()) === 1) {
      check(
        "Facet, Site and Page captions are visually hidden while Language stays labelled",
        (await page.locator(".uno-context__label.uno-visually-hidden").count()) >= 1 &&
          (await page.locator(".uno-context__label:not(.uno-visually-hidden)").first().isVisible()),
      );
      // Each caption is still a real label with text — the control's programmatic name — not an empty or generic one.
      const captions = await page
        .locator(".uno-context__label")
        .evaluateAll((elements) => elements.map((element) => (element.textContent ?? "").trim()));
      check(
        "every context caption keeps a non-empty programmatic name",
        captions.length >= 1 && captions.every((caption) => caption.length > 0),
        JSON.stringify(captions),
      );
      const values = await contextSelect.locator("option").evaluateAll((options) => options.map((option) => option.value));
      const current = await contextSelect.inputValue();
      const other = values.find((value) => value !== current);
      if (other !== undefined) {
        const contextPosts = () => posts.filter((candidate) => candidate.includes("/uno-context")).length;
        const beforeContext = contextPosts();
        await Promise.all([page.waitForNavigation(), contextSelect.selectOption(other)]);
        check("a changed context selector submits exactly one POST", contextPosts() === beforeContext + 1, `${contextPosts() - beforeContext}`);
        const afterContext = contextPosts();
        await page.locator("#uno-context-site").selectOption(await page.locator("#uno-context-site").inputValue());
        await page.waitForTimeout(250);
        check("re-choosing the served context value submits nothing", contextPosts() === afterContext);
        await page.locator("#uno-context-site").focus();
        await page.keyboard.press("Escape");
        await page.waitForTimeout(200);
        check("dismissing a context selector submits nothing", contextPosts() === afterContext);
      }
    }

    // `OWNER-LIVE-05` AC5: a Site that declares legal Pages separates them into a second native group.
    if (typeof groupingPage === "string" && groupingPage.length > 0) {
      const grouped = await context.newPage();
      watch(grouped);
      await grouped.goto(`http://${HOST}:${proxyPort}${groupingPage}`, { waitUntil: "load" });
      const pageSelect = grouped.locator("#uno-context-page");
      check("the Site with a declared legal set renders the Page dropdown", (await pageSelect.count()) === 1);
      if ((await pageSelect.count()) === 1) {
        const groupLabels = await pageSelect.locator("optgroup").evaluateAll((elements) =>
          elements.map((element) => (element.getAttribute("label") ?? "").trim()),
        );
        check(
          "the Page dropdown renders two visibly named native groups",
          groupLabels.length === 2 && groupLabels.every((label) => label.length > 0),
          JSON.stringify(groupLabels),
        );
        const servedOption = await grouped.evaluate(() => {
          const control = document.querySelector("#uno-context-page");
          const selected = control?.selectedOptions?.[0] ?? null;
          const groups = control?.querySelectorAll("optgroup") ?? [];
          return {
            value: selected?.value ?? null,
            groupIndex: selected?.parentElement === groups[0] ? 0 : selected?.parentElement === groups[1] ? 1 : -1,
          };
        });
        check("the served Page option is inside the Content group", servedOption.groupIndex === 0, JSON.stringify(servedOption));
        const beforeGroupChoice = posts.filter((candidate) => candidate.includes("/uno-context")).length;
        await pageSelect.selectOption(servedOption.value ?? "");
        await grouped.waitForTimeout(250);
        check(
          "re-choosing the served Page submits nothing",
          posts.filter((candidate) => candidate.includes("/uno-context")).length === beforeGroupChoice,
        );
        const legalValues = await pageSelect
          .locator("optgroup")
          .nth(1)
          .locator("option")
          .evaluateAll((options) => options.map((option) => option.value));
        check("the Legal group offers at least one Page", legalValues.length > 0, `${legalValues.length}`);
        if (legalValues.length > 0) {
          await Promise.all([grouped.waitForNavigation(), pageSelect.selectOption(legalValues[0])]);
          const landed = await grouped.evaluate(() => {
            const control = document.querySelector("#uno-context-page");
            const selected = control?.selectedOptions?.[0] ?? null;
            const groups = control?.querySelectorAll("optgroup") ?? [];
            return {
              path: location.pathname,
              value: selected?.value ?? null,
              groupIndex: selected?.parentElement === groups[0] ? 0 : selected?.parentElement === groups[1] ? 1 : -1,
            };
          });
          check(
            "a Legal Page is reachable from the grouped dropdown and stays selected in the Legal group",
            landed.path === legalValues[0] && landed.value === legalValues[0] && landed.groupIndex === 1,
            JSON.stringify(landed),
          );
        }
      }
      await grouped.close();
    }

    // No script: the same controls, a usable native state and an explicit submit for each chooser.
    const noScript = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 720 } });
    try {
      const plain = await noScript.newPage();
      await plain.goto(url, { waitUntil: "load" });
      check(
        "without script the bar renders expanded with its labels",
        await plain.locator('nav[data-variant="bar"] .uno-nav__label').first().isVisible(),
      );
      await plain.locator("summary.uno-nav__toggle").click();
      check(
        "without script the native toggle still collapses the bar",
        (await plain.locator("details.uno-nav__disclosure:not([open])").count()) === 1,
      );
      check(
        "without script each chooser renders an explicit submit control",
        (await plain.locator(".uno-theme__go").count()) === 1 &&
          (await plain.locator(".uno-menu__go").count()) === 1 &&
          (await plain.locator(".uno-layout__go").count()) === 1,
      );
      if ((await plain.locator("#uno-layout-choice").count()) === 1) {
        const authoredWidth = await plain.locator("#uno-layout-choice").inputValue();
        const otherWidth = authoredWidth === "narrow" ? "wide" : "narrow";
        await plain.locator("#uno-layout-choice").selectOption(otherWidth);
        await Promise.all([plain.waitForNavigation(), plain.locator(".uno-layout__go").click()]);
        check(
          "without script the explicit Layout control records the same choice",
          (await plain.evaluate(() => document.documentElement.getAttribute("data-layout"))) === otherWidth,
        );
      }
      if ((await plain.locator("#uno-menu-location").count()) === 1) {
        await plain.locator("#uno-menu-location").selectOption("bar-bottom");
        await Promise.all([plain.waitForNavigation(), plain.locator(".uno-menu__go").click()]);
        check(
          "without script the explicit menu control records the same choice",
          (await plain.locator("#uno-menu-location").inputValue()) === "bar-bottom" &&
            (await plain.locator('.uno-frame[data-bar="bottom"]').count()) === 1,
        );
      }
      if ((await plain.locator("#uno-theme-choice").count()) === 1) {
        await plain.locator("#uno-theme-choice").selectOption("light");
        await Promise.all([plain.waitForNavigation(), plain.locator(".uno-theme__go").click()]);
        check(
          "without script the explicit control records the same choice",
          (await plain.locator('html[data-theme="light"]').count()) === 1,
        );
      }
    } finally {
      await noScript.close();
    }

    await context.close();
  } finally {
    await browser.close();
    proxyServer.close();
  }
}

/**
 * `OWNER-LIVE-04` AC2/AC3 — the Website Directory and the authored naming, derived from the declarations.
 *
 * WHY DERIVED. The grouping opt-in and the two authored names are configuration, so the expectation is read from the same files the product
 * reads: the projected list is every presentation Site in its own order, filtered to the declared representative of each opted-in Facet;
 * each label is that Site's authored `seo.title` (the directory's own precedence over the brand name); each destination is the Home of its
 * own binding. A locale's Facet labels are then proved from a page actually served *in that locale*, because the selector resolves them per
 * request — not by inventing one address per translation. No Site, business or region is named here.
 */
async function checkDirectoryProjection({ base, home, manifest, siteAddresses, presentation }) {
  const declared = Array.isArray(presentation?.sites) ? presentation.sites : [];
  const facets = Array.isArray(presentation?.context?.facets) ? presentation.context.facets : [];
  const bindings = Array.isArray(siteAddresses?.sites) ? siteAddresses.sites : [];
  const representatives = new Map(
    facets
      .filter((facet) => facet?.directoryUseDefaultSite === true && typeof facet?.defaultSiteId === "string")
      .map((facet) => [facet.facetId, facet.defaultSiteId]),
  );
  const declaredSite = (facetId, siteId) =>
    (manifest?.entities ?? [])
      .flatMap((entity) => entity?.facets ?? [])
      .flatMap((facet) => (facet?.sites ?? []).map((site) => ({ facetId: facet?.id, site })))
      .find((entry) => entry.facetId === facetId && entry.site?.id === siteId)?.site ?? null;

  const projectedEntries = [];
  for (const entry of declared) {
    const facetId = entry?.site?.facetId;
    const siteId = entry?.site?.siteId;
    if (typeof facetId !== "string" || typeof siteId !== "string") continue;
    const representative = representatives.get(facetId);
    if (representative !== undefined && representative !== siteId) continue;
    const binding = bindings.find((candidate) => candidate?.facetId === facetId && candidate?.siteId === siteId);
    const site = declaredSite(facetId, siteId);
    if (binding === undefined || site === null) continue;
    const origin = String(binding.origin ?? "").replace(/\/$/u, "");
    const prefix = String(binding.pathPrefix ?? "").replace(/\/$/u, "");
    const locale = String(site?.locales?.defaultLocale ?? "").toLowerCase();
    if (origin === "" || locale === "") continue;
    projectedEntries.push({
      facetId,
      siteId,
      url: `${origin}${prefix}/${locale}`,
      label: entry?.seo?.title ?? entry?.brand?.name ?? null,
    });
  }

  const directory = home.body.match(/<ul class="uno-actions uno-actions--list">([\s\S]*?)<\/ul>/u)?.[1] ?? "";
  const rendered = [...directory.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gu)].map((match) => ({
    href: new URL(match[1], "https://placeholder.invalid").href,
    label: textOf(match[2] ?? ""),
  }));
  check(
    "the Website Directory renders exactly the projected Home of every declared Site, in the authored order",
    JSON.stringify(rendered.map((entry) => entry.href)) === JSON.stringify(projectedEntries.map((entry) => entry.url)),
    `rendered=${rendered.map((entry) => entry.href).join(",")} projected=${projectedEntries.map((entry) => entry.url).join(",")}`,
  );
  check(
    "every directory entry carries the Site's own authored label",
    rendered.length === projectedEntries.length &&
      rendered.every((entry, index) => entry.label === projectedEntries[index].label),
    JSON.stringify(rendered.map((entry) => entry.label)),
  );
  // A Facet that opted into grouping contributes one entry, so every Home it did not project is absent from the directory — proved from the
  // declarations, without naming the region that is grouped away.
  const allHomes = [...declaredSiteHomeUrls({ manifest, siteAddresses, presentation })];
  const notProjected = allHomes.filter((url) => !projectedEntries.some((entry) => entry.url === url));
  check(
    "the directory omits every Home the grouping declaration does not project",
    notProjected.every((url) => !rendered.some((entry) => entry.href === url)),
    `${notProjected.length} not projected`,
  );

  // Each authored Facet label, in the locale a served page is actually requested in.
  // Every authored label key, compared case-insensitively: the Site's default locale is served lower-case, the catalogue key is not.
  const localeKeys = [...new Set(facets.flatMap((facet) => Object.keys(facet?.labels ?? {})))];
  const authoredKeyOf = (locale) => localeKeys.find((key) => key.toLowerCase() === locale) ?? null;
  const locales = localeKeys.map((key) => key.toLowerCase()).sort();
  const servedOptions = new Map();
  const servedTitles = new Set();
  const servedFacetLabelLocales = new Set();
  // Each declared Site's Home, in its own default locale: that is where its authored title is served, and where the Facet selector resolves
  // the labels for that locale. Ten small documents, once, instead of a second pass over every Page.
  for (const entry of declared) {
    const facetId = entry?.site?.facetId;
    const siteId = entry?.site?.siteId;
    if (typeof facetId !== "string" || typeof siteId !== "string") continue;
    const binding = bindings.find((candidate) => candidate?.facetId === facetId && candidate?.siteId === siteId);
    const site = declaredSite(facetId, siteId);
    if (binding === undefined || site === null) continue;
    const prefix = String(binding.pathPrefix ?? "").replace(/\/$/u, "");
    const locale = String(site?.locales?.defaultLocale ?? "").toLowerCase();
    if (locale === "") continue;
    const response = await fetchText(`${base}${prefix}/${locale}`);
    if (response.status !== 200) continue;
    const title = response.body.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "";
    if (typeof entry?.seo?.title === "string" && entry.seo.title.length > 0) {
      servedTitles.add(`${facetId}/${siteId}`);
      check(
        `${facetId}/${siteId}: the served title carries the Site's authored title`,
        normalise(title).includes(normalise(entry.seo.title)),
        title,
      );
    }
    // The context is served in the header. A Facet with only one eligible Site in this locale is stated as text rather than a list
    // (a one-item dropdown asks a visitor to open a list to learn what is already true), so this is where its authored label is proved.
    const header = response.body.match(/<header class="uno-header"[\s\S]*?<\/header>/u)?.[0] ?? "";
    const headerText = textOf(header);
    const facetLabel = facets.find((facet) => facet?.facetId === facetId)?.labels?.[authoredKeyOf(locale)];
    if (typeof facetLabel === "string" && facetLabel.length > 0) {
      servedFacetLabelLocales.add(locale);
      check(
        `${facetId}/${siteId}: the served context states its Facet's authored label for ${locale}`,
        headerText.includes(normalise(facetLabel)),
        headerText.slice(0, 160),
      );
    }
    if (servedOptions.has(locale)) continue;
    const select = response.body.match(/<select\b[^>]*id="uno-context-facet"[^>]*>([\s\S]*?)<\/select>/u)?.[1] ?? "";
    const options = [...select.matchAll(/<option\b[^>]*>([^<]*)<\/option>/gu)].map((match) => normalise(match[1] ?? ""));
    if (options.length > 0) servedOptions.set(locale, options);
  }
  for (const locale of locales) {
    const expected = facets
      .map((facet) => facet?.labels?.[authoredKeyOf(locale)])
      .filter((label) => typeof label === "string" && label.length > 0)
      .map(normalise);
    const options = servedOptions.get(locale);
    if (options === undefined) {
      // In this locale only one Facet publishes a Site, so its selector is the stated single choice and the per-Site check above is the proof.
      check(`${locale}: the served context states its Facet's authored label`, servedFacetLabelLocales.has(locale));
      continue;
    }
    check(
      `${locale}: the served Facet selector names every authored Facet label`,
      expected.every((label) => options.includes(label)),
      JSON.stringify(expected.filter((label) => !options.includes(label))),
    );
  }
  check(
    "every authored Site title is proved by the Home that Site serves",
    declared
      .filter((entry) => typeof entry?.seo?.title === "string" && entry.seo.title.length > 0)
      .every((entry) => servedTitles.has(`${entry.site.facetId}/${entry.site.siteId}`)),
    `${servedTitles.size} Site title(s)`,
  );
}

/**
 * `OWNER-LIVE-07`: the contact posture of every declared Page, in the shipped (delivery-OFF) configuration.
 *
 * DERIVED FROM THE DECLARATIONS. Each Site's expected email and telephone are the ones its own Facet publishes to
 * `publicContact`, or — when the Facet inherits them — the Entity's, and only if the Facet does not suppress that fact by id.
 * A Page is a contact surface when its own document authors the governed contact links or an `interaction.contact` Section.
 * Nothing here names a Site, a Page, an address or a number.
 *
 * WHY IT IS A GATE. Governed facts are additive, so a business Facet that publishes its own channels beside an inherited pair
 * leaves two facts public to the same surface; the product then refuses to choose between them and the footer, the JSON-LD and
 * every application link go quiet. That failure is invisible in a screenshot and invisible to a build, so it is checked here on
 * the real responses: the business's own channels are active links in the body and the footer, the delivery-OFF notice is
 * honest, and the Entity's channels never appear on a Site that publishes its own.
 */
function declaredSiteChannels(manifest) {
  const entity = manifest?.entities?.[0] ?? {};
  const publicFact = (list) =>
    (list ?? []).find((fact) => fact?.exposure === "public" && (fact?.expose ?? []).includes("publicContact"));
  const entityEmail = publicFact(entity.facts?.emails);
  const entityPhone = publicFact(entity.facts?.phones);
  const entityIdOf = (fact) => `entity:${entity.id}#${fact.ref}`;
  const channels = new Map();
  for (const facet of entity.facets ?? []) {
    const suppressed = new Set(facet?.facts?.suppress ?? []);
    const facetEmail = publicFact(facet?.facts?.emails);
    const facetPhone = publicFact(facet?.facts?.phones);
    const inherited = (fact) => fact !== undefined && !suppressed.has(entityIdOf(fact));
    const email = facetEmail?.value ?? (inherited(entityEmail) ? entityEmail.value : undefined);
    const phone = facetPhone?.value ?? (inherited(entityPhone) ? entityPhone.value : undefined);
    for (const site of facet?.sites ?? []) {
      channels.set(`${facet.id}/${site.id}`, {
        email,
        phone,
        own: facetEmail !== undefined || facetPhone !== undefined,
      });
    }
  }
  return { channels, entity: { email: entityEmail?.value, phone: entityPhone?.value } };
}

/** Every Page whose own document authors a contact surface, keyed by `facet/site/route`. */
function declaredContactSurfaces(manifest) {
  const surfaces = new Map();
  for (const entity of manifest?.entities ?? []) {
    for (const facet of entity?.facets ?? []) {
      for (const site of facet?.sites ?? []) {
        const localeTag = site?.locales?.defaultLocale;
        for (const page of site?.pages ?? []) {
          const representation = (page?.representations ?? []).find((entry) => entry?.locale === localeTag);
          const source = representation?.sources?.[0]?.path;
          if (typeof source !== "string") continue;
          let document;
          try {
            document = JSON.parse(readFileSync(source, "utf8"));
          } catch {
            continue;
          }
          const hasForm = (document?.sections ?? []).some((section) => section?.module === "interaction.contact");
          const hasLinks = Object.keys(document?.links ?? {}).some(
            (key) => key === "public-contact-email" || key === "public-contact-telephone",
          );
          if (!hasForm && !hasLinks) continue;
          surfaces.set(`${facet.id}/${site.id}/${page.route.join("/")}`, { hasForm, hasLinks });
        }
      }
    }
  }
  return surfaces;
}

/** The active-link form a published telephone is offered as. */
function telHref(phone) {
  return `tel:${phone.replace(/[^+0-9]/gu, "")}`;
}

/** Check the contact posture of every Page this run actually served. */
function checkContactPosture({ manifest, presentation, servedPages }) {
  const { channels, entity } = declaredSiteChannels(manifest);
  const surfaces = declaredContactSurfaces(manifest);
  const footersContact = new Set(
    (presentation?.sites ?? [])
      .filter((entry) => entry?.footer?.contact === true)
      .map((entry) => `${entry?.site?.facetId}/${entry?.site?.siteId}`),
  );
  for (const page of servedPages) {
    const key = `${page.facetId}/${page.siteId}`;
    const site = channels.get(key);
    if (site === undefined) continue;
    const surface = surfaces.get(`${key}/${page.routeKey}`);
    const footer = page.html.match(/<footer[^>]*class="uno-footer"[^>]*>[\s\S]*?<\/footer>/u)?.[0] ?? "";
    const scope = `${key}: ${page.pathname}`;

    for (const [label, value, href] of [
      ["email", site.email, site.email === undefined ? null : `mailto:${site.email}`],
      ["telephone", site.phone, site.phone === undefined ? null : telHref(site.phone)],
    ]) {
      if (value === undefined || href === null) continue;
      // The footer shows these only on a Site that enables `footer.contact`; where it does, a governed fact is what fills it.
      if (footersContact.has(key)) {
        check(`${scope} offers the Site's ${label} in its footer`, footer.includes(href));
      }
      if (surface !== undefined) {
        check(`${scope} offers the Site's ${label} in its own content`, page.html.includes(href));
      }
    }
    if (surface?.hasForm === true) {
      check(`${scope} states that delivery is off`, page.html.includes("uno-json-contact-status"));
      check(`${scope} presents no live form while delivery is off`, !page.html.includes("uno-contact-form"));
    }
    // A Site that publishes its own channels must not also publish the Entity's: the inherited pair is what made the surface
    // ambiguous in the first place, and it is a fact about a different business.
    if (site.own) {
      for (const inheritedValue of [entity.email, entity.phone]) {
        if (inheritedValue === undefined || inheritedValue === site.email || inheritedValue === site.phone) continue;
        check(
          `${scope} keeps the inherited Entity channel out of the page`,
          !page.html.includes(inheritedValue),
        );
      }
    }
  }
}

/**
 * `OWNER-LIVE-08` AC2 — the authored copy of every declared Page reaches the surfaces a visitor meets.
 *
 * WHY NOTHING IS NAMED HERE. `AC5` forbids a demonstration Facet/Site/Page identifier and a regional city name in a shared gate,
 * so this check names none of them. It reads the same declarations the product serves from — the manifest's published Pages,
 * `uno.config.json`'s address for each Site, `site.config.json`'s authored navigation labels, and the content source each Page
 * declares for its Site's default locale — and asserts the property on whatever those declarations describe, on both lineages.
 *
 * WHAT IT PROVES, per declared Site:
 *   1. each Page's authored title *is* its `<h1>` and is contained in its `<title>`, so one authored string reaches the document
 *      heading and the browser's own label;
 *   2. the Page selector's option for that Page carries the Site's authored navigation label where the Site declares one, and the
 *      authored title otherwise — the coupling the `AC2` correction turned on, where a project's title has to read the same in the
 *      portfolio summary, on the Page itself and in the dropdown;
 *   3. the copy inside the Page's content column is written in the Site's own declared variety of English: an `en-US` Site carries
 *      no British spelling or British commercial-street term, and an `en-GB` Site carries no American one. The shell's shared
 *      preference controls sit outside the content column and are not judged, because their wording belongs to the product
 *      dictionary rather than to the Site.
 *
 * A Site declaring any other variety is not judged: its declaration is the only statement of which spelling that variety uses, and
 * inventing a rule for it would refuse authored copy this gate has no authority over.
 *
 * NOT APPLICABLE. A lineage that declares no bound Site with a published Page has no such copy to assert, and says so rather than
 * inventing an expectation: the demonstration content is a main-only authorial property, and its absence is a portable starter's
 * correct state.
 */
async function checkDeclaredPageCopy({ base, manifest, siteAddresses, presentation }) {
  const bindings = Array.isArray(siteAddresses?.sites) ? siteAddresses.sites : [];
  const declaredSites = (manifest?.entities ?? []).flatMap((entity) =>
    (entity?.facets ?? []).flatMap((facet) =>
      (facet?.sites ?? []).map((site) => ({ facetId: facet.id, siteId: site.id, site })),
    ),
  );
  /**
   * The two varieties of English whose spelling this gate can name, and what the other one must not leave behind. `high street`
   * is not a spelling but the British commercial-street institution: it is the phrase that put a British retail street into the
   * copy of a North American Site, so it belongs to the same sweep. Nothing else is judged.
   */
  const VARIETY_LEXICON = Object.freeze({
    "en-US": /\b(?:neighbourhood|colour|organis|centre|high[- ]street)/giu,
    "en-GB": /\b(?:neighborhood|color|organiz|center)/giu,
  });

  const titleOf = (html) => textOf(html.match(/<title[^>]*>([\s\S]*?)<\/title>/iu)?.[1] ?? "");
  const h1Of = (html) => textOf(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/iu)?.[1] ?? "");
  /** Every option label the Page selector offers, or `null` when the Site renders no selector for this Page at all. */
  const selectorLabels = (html) => {
    const select = html.match(/<select\b[^>]*id="uno-context-page"[^>]*>([\s\S]*?)<\/select>/iu)?.[1];
    if (select === undefined) return null;
    return [...select.matchAll(/<option\b[^>]*>([\s\S]*?)<\/option>/gu)].map((match) => textOf(match[1] ?? ""));
  };
  /** What a visitor reads in the Page's own content column: no markup, no script payload, no stylesheet left to match against. */
  const contentText = (html) =>
    textOf((html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/iu)?.[1] ?? "").replace(/<style[\s\S]*?<\/style>/giu, " "));
  /** The title a Page declares for a locale: a JSON Page's `title`, or a Markdown Page's own first heading. */
  const authoredTitle = (source) => {
    if (typeof source?.path !== "string") return null;
    let text;
    try {
      text = readFileSync(source.path, "utf8");
    } catch {
      return null;
    }
    if (source.kind === "markdown") return text.match(/^#\s+(.+)$/mu)?.[1]?.trim() ?? null;
    try {
      const parsed = JSON.parse(text);
      return typeof parsed?.title === "string" && parsed.title.length > 0 ? parsed.title : null;
    } catch {
      return null;
    }
  };

  let pagesAsserted = 0;
  let sitesAsserted = 0;
  let declaredWithPages = 0;
  for (const { facetId, siteId, site } of declaredSites) {
    const binding = bindings.find((entry) => entry?.facetId === facetId && entry?.siteId === siteId);
    const locale = site?.locales?.defaultLocale;
    if (binding === undefined || typeof locale !== "string") continue;
    const pages = (site?.pages ?? []).filter((page) => page?.publication === "published" && Array.isArray(page?.route));
    if (pages.length === 0) continue;
    declaredWithPages += 1;
    const declaredEntry = (presentation?.sites ?? []).find(
      (entry) => entry?.site?.facetId === facetId && entry?.site?.siteId === siteId,
    );
    const navigationLabels = new Map(
      (declaredEntry?.navigation?.items ?? [])
        .filter((item) => typeof item?.labels?.[locale] === "string" && item.labels[locale].length > 0)
        .map((item) => [item.page, item.labels[locale]]),
    );
    const prefix = String(binding.pathPrefix ?? "").replace(/\/$/u, "");
    const localeTag = locale.toLowerCase();
    const lexicon = VARIETY_LEXICON[locale] ?? null;

    const headingFailures = [];
    const labelFailures = [];
    const varietyFailures = [];
    let labelled = 0;
    for (const page of pages) {
      const representation = (page.representations ?? []).find((entry) => entry?.locale === locale);
      const expectedTitle = authoredTitle(representation?.sources?.[0]);
      // A Page that declares no readable title for this locale offers nothing to compare, so it is counted, never guessed at.
      if (expectedTitle === null) continue;
      const href =
        page.route.length === 1 && page.route[0] === "home"
          ? `${prefix}/${localeTag}`
          : `${prefix}/${localeTag}/${page.route.join("/")}`;
      const served = await fetchText(base + href);
      if (served.status !== 200) {
        headingFailures.push(`${href} answered ${served.status}`);
        continue;
      }
      pagesAsserted += 1;
      const heading = h1Of(served.body);
      const title = titleOf(served.body);
      if (heading !== textOf(expectedTitle)) {
        headingFailures.push(`${href} renders "${heading}" as its heading, not the title it declares`);
      } else if (!title.includes(textOf(expectedTitle))) {
        headingFailures.push(`${href} carries a <title> that omits the title it declares`);
      }
      const labels = selectorLabels(served.body);
      if (labels !== null) {
        labelled += 1;
        const expectedLabel = textOf(navigationLabels.get(page.id) ?? expectedTitle);
        if (!labels.includes(expectedLabel)) labelFailures.push(`${href} offers no option named "${expectedLabel}"`);
      }
      if (lexicon !== null) {
        for (const match of contentText(served.body).matchAll(lexicon)) {
          varietyFailures.push(`${href} reads "${match[0]}"`);
        }
      }
    }
    if (headingFailures.length === 0 && labelFailures.length === 0) sitesAsserted += 1;

    check(
      `${facetId}/${siteId}: every declared Page renders its authored title as its <h1> and within its <title>`,
      headingFailures.length === 0,
      headingFailures.slice(0, 4).join("; "),
    );
    if (labelled > 0) {
      check(
        `${facetId}/${siteId}: the Page selector names each Page with its authored label, or its authored title where none is declared`,
        labelFailures.length === 0,
        labelFailures.slice(0, 4).join("; "),
      );
    }
    if (lexicon !== null) {
      check(
        `${facetId}/${siteId}: the copy is written in the variety of English the Site declares (${locale})`,
        varietyFailures.length === 0,
        [...new Set(varietyFailures)].slice(0, 6).join("; "),
      );
    }
  }
  check(
    pagesAsserted === 0
      ? "LIVE08_AC2 this lineage declares no Site with a published Page, so the authored copy is not applicable"
      : "LIVE08_AC2 every declared Site renders the copy it declares",
    sitesAsserted === declaredWithPages,
    `${pagesAsserted} Page(s) across ${sitesAsserted} of ${declaredWithPages} declaring Site(s)`,
  );
}

/**
 * `OWNER-LIVE-08` AC3 — the document keeps the reader's scroll position when the browser re-announces a restored focus,
 * while a deliberate move still reveals a control the persistent bands would hide.
 *
 * WHY THE RESTORATION IS RECONSTRUCTED. Chromium re-announces the previously focused element when a tab or window comes
 * back, as `focusin` with no related target; headless Chromium does not perform that activation itself, so the proof
 * delivers exactly that event after a real `window` blur — the same sequence the browser runs. Case two is the control that
 * keeps the feature honest: a keyboard or programmatic move must still bring an off-screen control into the visible region.
 */
async function checkFocusReturnStability({ nextPort, controlPage }) {
  const chromium = await loadChromium();
  if (chromium === null) {
    check("the pinned Playwright Chromium is available", false, "playwright/chromium could not be loaded");
    return;
  }

  const { server: proxyServer, port: proxyPort } = await startAuthorityProxy(nextPort);
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    await page.goto(`http://${HOST}:${proxyPort}${controlPage}`, { waitUntil: "load" });

    // Settle the authored smooth scrolling, so a measurement is of the reader's resting position rather than an animation.
    const park = async (top) => {
      await page.evaluate((offset) => window.scrollTo({ top: offset, behavior: "instant" }), top);
      let previous = null;
      for (let attempt = 0; attempt < 40; attempt += 1) {
        const now = await page.evaluate(() => Math.round(window.scrollY));
        if (now === previous) return now;
        previous = now;
        await delay(60);
      }
      return previous ?? 0;
    };
    /** The region a reader can see: the viewport reduced by any band genuinely anchored over it right now. */
    const region = () =>
      page.evaluate(() => {
        let top = 0;
        let bottom = window.innerHeight;
        for (const selector of ['.uno-header', '.uno-nav[data-variant="bar"]']) {
          for (const band of document.querySelectorAll(selector)) {
            if (!(band instanceof HTMLElement)) continue;
            const position = getComputedStyle(band).position;
            if (position !== "fixed" && position !== "sticky") continue;
            const rect = band.getBoundingClientRect();
            if (rect.height === 0 || rect.width === 0) continue;
            if (rect.top <= 0 && rect.bottom > 0) top = Math.max(top, rect.bottom);
            else if (rect.bottom >= window.innerHeight && rect.top < window.innerHeight) bottom = Math.min(bottom, rect.top);
          }
        }
        return { top, bottom };
      });

    // Any focusable control the Page serves will do. A portable starter's content column may hold none, or may be shorter
    // than the viewport; both are facts about that lineage rather than a defect in this behaviour.
    const controls = page.locator('.uno-frame main a[href], .uno-frame main button, main a[href], main button, a[href], button');
    const count = await controls.count();
    const reach = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    if (count < 2 || reach < 400) {
      check(
        "LIVE08_AC3 this served Page offers no off-screen control to restore focus to, so the behaviour is not applicable here",
        true,
        `controls ${count}, scrollable ${reach}`,
      );
      return;
    }
    check("LIVE08_AC3 the served Page offers a focusable control and enough document to scroll it away", true, `controls ${count}, scrollable ${reach}`);

    // --- Case 1: the browser re-announces a restored focus on a control the reader has scrolled away from ------------
    // The document's last focusable control sits at the bottom of a Page of this length, so resting at the top puts it out of
    // the viewport with focus still on it — the exact situation the defect depends on.
    const lastIndex = count - 1;
    await controls.nth(lastIndex).focus();
    const armedY = await park(0);
    const offscreen = await page.evaluate(() => {
      const active = document.activeElement;
      if (active === null) return null;
      const box = active.getBoundingClientRect();
      return box.top >= window.innerHeight || box.bottom <= 0;
    });
    check("LIVE08_AC3 the control is outside the viewport with focus still on it", offscreen === true, JSON.stringify({ armedY, offscreen }));

    const restoredY = await page.evaluate(async () => {
      window.dispatchEvent(new Event("blur"));
      document.dispatchEvent(new Event("visibilitychange"));
      await new Promise((done) => setTimeout(done, 60));
      const active = document.activeElement;
      window.dispatchEvent(new Event("focus"));
      document.dispatchEvent(new Event("visibilitychange"));
      if (active instanceof Element) active.dispatchEvent(new FocusEvent("focusin", { bubbles: true, relatedTarget: null }));
      await new Promise((done) => setTimeout(done, 240));
      return Math.round(window.scrollY);
    });
    check(
      "LIVE08_AC3 a restored focus leaves the reader's scroll position where they left it",
      Math.abs(restoredY - armedY) <= 1,
      `armed ${armedY}, after restoration ${restoredY}`,
    );

    // --- Case 2: the control — a deliberate move still reveals a control the bands would hide -----------------------
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    await park(0);
    await page.evaluate((index) => {
      const list = [...document.querySelectorAll('.uno-frame main a[href], .uno-frame main button, main a[href], main button, a[href], button')];
      const target = list[index];
      if (target instanceof HTMLElement) target.focus();
    }, lastIndex);
    await delay(260);
    const revealed = await page.evaluate(() => {
      const active = document.activeElement;
      if (active === null) return null;
      const box = active.getBoundingClientRect();
      return { top: Math.round(box.top), bottom: Math.round(box.bottom), y: Math.round(window.scrollY) };
    });
    const visible = await region();
    check(
      "LIVE08_AC3 a deliberate move still brings the control inside the region the bands leave visible",
      revealed !== null && revealed.top >= visible.top - 1 && revealed.bottom <= visible.bottom + 1,
      JSON.stringify({ revealed, visible }),
    );

    // The restored control from case one is still the one the reader left; nothing here has moved their document.
    check(
      "LIVE08_AC3 the page never scrolled on its own while a control held a restored focus",
      Math.abs((await park(armedY)) - armedY) <= 1,
      `re-armed ${armedY}`,
    );
  } finally {
    await browser.close();
    proxyServer.close();
  }
}

async function main() {
  process.stdout.write("verify-u01-http: real production HTTP assertions for GET /\n");

  if (!existsSync(".next")) {
    process.stderr.write("verify-u01-http: FAILED - .next is missing; run `pnpm build` first.\n");
    return 1;
  }
  const nextBin = nextBinPath();
  if (nextBin === null) {
    process.stderr.write("verify-u01-http: FAILED - the pinned local Next CLI was not found.\n");
    return 1;
  }

  const port = await freeLoopbackPort();
  const base = `http://${HOST}:${port}`;
  const output = [];
  let child = null;

  try {
    child = spawn(process.execPath, [nextBin, "start", "-H", HOST, "-p", String(port)], {
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, NODE_ENV: "production" },
      windowsHide: true,
    });
    child.stdout.on("data", (chunk) => output.push(String(chunk)));
    child.stderr.on("data", (chunk) => output.push(String(chunk)));

    let ready = false;
    const deadline = Date.now() + READY_TIMEOUT_MS;
    while (Date.now() < deadline) {
      if (child.exitCode !== null || child.signalCode !== null) break;
      try {
        // Readiness is an answered 200, not merely a settled request: a refused connection is now a *result* (status 0), so
        // accepting any answer here would let the whole run start against a server that is not listening yet.
        const probe = await fetchText(`${base}/`);
        if (probe.status === 200) {
          ready = true;
          break;
        }
      } catch {
        // Not accepting connections yet — bounded by the deadline above.
      }
      await delay(250);
    }

    if (!check("server reached readiness on loopback", ready, `child exit=${child.exitCode}`)) {
      process.stderr.write(output.join("").slice(0, 4000));
      return 1;
    }

    // The declarations are read before the introduction is judged: that page advertises these Sites, so the gate must know which
    // destinations the installation itself declares before it can say an absolute link on it is one of them.
    const manifest = JSON.parse(readFileSync("deployment/efs/manifest.json", "utf8"));
    const siteAddresses = JSON.parse(readFileSync("deployment/uno.config.json", "utf8"));
    const presentation = JSON.parse(readFileSync("deployment/site.config.json", "utf8"));

    const home = await fetchText(`${base}/`);
    const declarations = { manifest, siteAddresses, presentation };
    checkHomePage(home, declaredSiteHomeUrls(declarations), declaredDirectoryHomeUrls(declarations));
    // `OWNER-LIVE-04` AC2/AC3: the directory projection and the authored naming, read from the same declarations.
    await checkDirectoryProjection({ base, home, ...declarations });
    // `OWNER-LIVE-05` AC4/AC5: the Page selector's retention, concise names and Content/Legal grouping, from the same declarations.
    await checkPageSelectorGrouping({ base, ...declarations });
    // --- `OWNER-LIVE-08` AC2: every declared Page's authored title and copy, over rendered HTML --------------------------
    await checkDeclaredPageCopy({ base, manifest, siteAddresses, presentation });

    // `OWNER-LIVE-03` §3–§4: the saved-preference matrix, one cookie at a time, for every declared Site that offers a control.
    await checkPreferenceMatrix({ base, manifest, siteAddresses, presentation });

    // --- Every declared published Page, over real HTTP ---------------------------------
    // The manifest is a claim and the response is the fact. Each Page is addressed from its own Site's binding and stored
    // default locale, so this qualifies the whole deployment rather than one Site, and keeps doing so as Sites are added.

    /** Every Page this run actually served, so whole-corpus properties are asserted over the real responses (`OWNER-LIVE-06`). */
    const servedPages = [];

    /** The published address of one declared Page, inside its own Site. */
    const addressOf = (facetId, site, routePath) => {
      const binding = siteAddresses.sites.find((entry) => entry.facetId === facetId && entry.siteId === site.id);
      const prefix = String(binding?.pathPrefix ?? "").replace(/\/$/u, "");
      const route = routePath === "" ? "" : `/${routePath}`;
      return `${prefix}/${String(site.locales.defaultLocale).toLowerCase()}${route}`;
    };

    for (const entity of manifest.entities) {
      for (const facet of entity.facets) {
        for (const site of facet.sites) {
          // The journey: every Page the Site's own presentation navigates to must be reachable from that Site's home.
          const entry = presentation.sites.find(
            (candidate) => candidate.site.facetId === facet.id && candidate.site.siteId === site.id,
          );
          const homePage = site.pages.find((page) => page.route.length === 1 && page.route[0] === "home");
          const homeHtml =
            homePage === undefined ? null : (await fetchText(`${base}${addressOf(facet.id, site, "")}`)).body;
          for (const item of entry?.navigation?.items ?? []) {
            const target = site.pages.find((page) => page.id === item.page);
            check(
              `${facet.id}/${site.id}: navigation to ${item.page} is authored`,
              target !== undefined,
            );
            if (target === undefined || homeHtml === null) continue;
            const isHome = target.route.length === 1 && target.route[0] === "home";
            const link = addressOf(facet.id, site, isHome ? "" : target.route.join("/"));
            check(`${facet.id}/${site.id}: home links ${link}`, homeHtml.includes(link));
          }

          for (const page of site.pages) {
            if (page.publication !== "published") continue;
            const isHome = page.route.length === 1 && page.route[0] === "home";
            const pathname = addressOf(facet.id, site, isHome ? "" : page.route.join("/"));
            const response = await fetchText(`${base}${pathname}`);
            check(
              `${facet.id}/${site.id}: ${pathname} serves its Page`,
              response.status === 200,
              response.reason === undefined ? `status ${response.status}` : String(response.reason),
            );
            if (response.status !== 200) continue;

            // `OWNER-LIVE-06` AC1: no literal Markdown delimiter reaches the prose of any Page, in either source form. Code spans and fenced
            // blocks are excluded because their delimiters are content; everywhere else a `**` is a reader that was never asked.
            check(
              `${facet.id}/${site.id}: ${pathname} renders no literal Markdown delimiter`,
              !proseHtml(response.body).includes("**"),
            );
            servedPages.push({
              facetId: facet.id,
              siteId: site.id,
              locale: String(site.locales.defaultLocale),
              // The Page's own declared route, so a whole-corpus check can ask the manifest about this exact Page.
              routeKey: page.route.join("/"),
              pathname,
              html: response.body,
            });

            // --- The Page's own authored destinations are ACTIVE links, not prose -------------------------------------------------
            // A document that declares a site-local `routeTarget` is served only because the boundary proved it against this same
            // Site's published Pages. This asserts the last mile: the served HTML carries that destination as a real `href`, so a
            // visitor can follow it — and that no flattened `label (address)` remnant is rendered instead.
            const source = page.representations?.[0]?.sources?.[0];
            const sourcePath = typeof source?.path === "string" ? source.path : null;
            if (sourcePath === null) continue;
            let declared;
            try {
              declared = JSON.parse(readFileSync(sourcePath, "utf8"));
            } catch {
              continue;
            }
            const intents = [];
            const collect = (sections) => {
              for (const section of Array.isArray(sections) ? sections : []) {
                const items = section?.props?.items;
                if (Array.isArray(items)) {
                  for (const item of items) {
                    if (typeof item?.routeTarget === "string" && item.routeTarget.length > 0) intents.push(item.routeTarget);
                  }
                }
                if (Array.isArray(section?.props?.cards)) {
                  for (const card of section.props.cards) {
                    if (typeof card?.action?.href === "string") intents.push(card.action.href);
                  }
                }
                if (Array.isArray(section?.props?.actions)) {
                  for (const action of section.props.actions) {
                    if (typeof action?.href === "string") intents.push(action.href);
                  }
                }
                collect(section?.children);
              }
            };
            collect(declared?.sections);
            for (const intent of new Set(intents)) {
              const expected = /^(?:https?:|mailto:)/iu.test(intent)
                ? intent
                : addressOf(facet.id, site, intent);
              // A proven site-local destination is emitted from the delivery's own canonical URL, so the anchor may be absolute
              // on the declaration's origin; either spelling is the same destination and both are accepted.
              const pattern = new RegExp(
                `href="(?:https?://[^"]*)?${expected.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}"`,
                "u",
              );
              check(`${facet.id}/${site.id}: ${pathname} links ${expected}`, pattern.test(response.body));
            }
            check(
              `${facet.id}/${site.id}: ${pathname} renders no flattened link`,
              !/\]\(\/(?![^)]*")/u.test(response.body) && !response.body.includes("/mailto:"),
            );
          }
        }
      }

    // --- `OWNER-LIVE-06` AC2: the language a visitor reads is a name, not a tag -------------------------------------------
    // Every assertion is derived from the Site's own committed dictionary: the visible label must be exactly the authored `language.name`, and no
    // offered label may be a parenthesised locale tag. The internal identity is checked at the same time — `<html lang>` and the canonical address
    // keep the exact BCP 47 value — because the point of the change is that only the words moved. A Page where the Site authored the language
    // selector hidden states nothing, so the first Page of that Site that does state a language is the one judged.
    const labelEvidence = new Map();
    for (const served of servedPages) {
      const key = `${served.facetId}/${served.siteId}`;
      const known = labelEvidence.get(key);
      if (known !== undefined && known.labels.length > 0) continue;
      const labels = languageFieldLabels(served.html);
      if (known !== undefined && labels.length === 0) continue;
      labelEvidence.set(key, { served, labels });
    }
    for (const [key, { served, labels }] of labelEvidence) {
      const authored = committedLanguageName(served.locale);
      if (authored === null) continue;
      if (labels.length === 0) {
        // A Site with no context inventory renders no language control at all (its single locale is served by its address). There is no visible
        // label to read, so the assertion is made against the value a control *would* state: the committed dictionary's own name, which must be a
        // human name rather than a locale tag.
        check(
          `${key}: the committed dictionary names its language ${JSON.stringify(authored)}`,
          authored.length > 0 && !TECHNICAL_LOCALE_TAG.test(authored),
          authored,
        );
        continue;
      }
      check(
        `${key}: the language control states the authored name ${JSON.stringify(authored)}`,
        labels.includes(authored),
        labels.join(" | "),
      );
      check(
        `${key}: no visible language label is a technical locale tag`,
        labels.every((label) => !TECHNICAL_LOCALE_TAG.test(label)),
        labels.join(" | "),
      );
      check(
        `${key}: the served locale identity survives in lang and the canonical address`,
        new RegExp(`<html[^>]*lang="${served.locale}"`, "u").test(served.html) &&
          served.html.includes(`/${served.locale.toLowerCase()}`),
      );
    }

    // --- `OWNER-LIVE-06` AC1: the emphasised locations render as emphasis ----------------------------------------------
    // The heading, not a Site id, identifies the Page: wherever this authored paragraph is published, its two locations must be `<strong>` and the
    // delimiters must be gone. A lineage that does not publish it contributes no assertion and no invented expectation.
    const emphasised = servedPages.find((served) => served.html.includes("Locations belong inside the website"));
    if (emphasised !== undefined) {
      check(
        "the emphasised locations render <strong>Berlin</strong>",
        emphasised.html.includes('<strong class="uno-family-md-strong">Berlin</strong>'),
        emphasised.pathname,
      );
      check(
        "the emphasised locations render <strong>Frankfurt</strong>",
        emphasised.html.includes('<strong class="uno-family-md-strong">Frankfurt</strong>'),
        emphasised.pathname,
      );
      check(
        "the emphasised locations publish no literal delimiters",
        !emphasised.html.includes("**Berlin**") && !emphasised.html.includes("**Frankfurt**"),
        emphasised.pathname,
      );
    }

    // --- `OWNER-LIVE-07`: the contact posture of every Page served above ------------------------------------------------
    // Governed contact facts are additive, so this is where an inherited pair that a business Facet did not suppress is
    // caught: the footer links, the page-content links and the delivery-OFF notice are asserted on the real responses.
    checkContactPosture({ manifest, presentation, servedPages });

    // --- Preference controls: real activation, same-Page return, deliberate POST, hostiles -------------------------------
    // The controls on a PREFIXED Site are the case that was broken: the form submitted a Site-local path and the route answered
    // a Site-local redirect, so a visitor reading a prefixed Site was sent to the entry Site's Page. Each control is exercised here
    // the way a browser exercises it: a POST whose target is the Page's own served path, with the fetch metadata a click carries.
    // Neither the Site nor the Page is named here: `selectPreferenceControlTarget` reads both from the same declarations the rest of
    // this gate already trusts, so the proof follows the installation instead of one demonstration's spelling of it.
    const { controlSite, controlPage, controlLocale } = selectPreferenceControlTarget({
      manifest,
      siteAddresses,
      presentation,
    });
    const deliberate = {
      origin: `https://${AUTHORITY}`,
      "sec-fetch-dest": "document",
      "sec-fetch-mode": "navigate",
      "sec-fetch-site": "same-origin",
      "sec-fetch-user": "?1",
    };
    const control = async (address) => {
      const posted = await request(`${base}${address}`, { method: "POST", headers: deliberate });
      return { posted, cookies: posted.headers.get("set-cookie") ?? "", location: posted.headers.get("location") ?? "" };
    };

    for (const [label, address, cookieName, cookieValue] of [
      ["theme", `/uno-theme/dark${controlPage}`, "uno-theme", "dark"],
      ["layout", `/uno-layout/wide${controlPage}`, "uno-layout", "wide"],
      ["rail", `/uno-rail/expanded${controlPage}`, "uno-rail", "expanded"],
      ["nav", `/uno-nav/sidebar${controlPage}`, "uno-nav", "sidebar"],
      ["language", `/uno-language/${controlLocale}${controlPage}`, "uno-language", controlLocale],
    ]) {
      // A `GET` on a preference address must never record anything: no-script clients can never change a preference by following
      // a link. The property is "no cookie and no recorded choice", which holds whether the address answers `405` (the route's own
      // refusal) or is not routable without a submission at all.
      const read = await request(`${base}${address}`);
      check(
        `${controlSite}: ${label} GET records nothing (no-script safety)`,
        read.status !== 303 && (read.headers.get("set-cookie") ?? "") === "",
        `status ${read.status}`,
      );
      check(`${controlSite}: ${label} GET writes no cookie`, (read.headers.get("set-cookie") ?? "") === "");

      const activated = await control(address);
      check(`${controlSite}: ${label} control answers 303`, activated.posted.status === 303, `status ${activated.posted.status}`);
      // Same-Page return: the redirect is the address the visitor was actually on, prefix included — never the entry Site's.
      check(
        `${controlSite}: ${label} control returns to the same Page`,
        activated.location === controlPage,
        activated.location,
      );
      check(
        `${controlSite}: ${label} control records its cookie`,
        activated.cookies.includes(`${cookieName}=${cookieValue}`),
        activated.cookies.slice(0, 120),
      );

      // A request that is present-but-not-deliberate is still answered with its destination and records nothing.
      const speculative = await request(`${base}${address}`, {
        method: "POST",
        headers: { ...deliberate, "sec-purpose": "prefetch" },
      });
      check(
        `${controlSite}: ${label} control records nothing on a prefetch`,
        speculative.status === 303 && (speculative.headers.get("set-cookie") ?? "") === "",
        `status ${speculative.status}`,
      );

      // A hostile target can never become the `Location` of a recorded preference. A protocol-relative path is normalised away
      // before it reaches the route in some cases (a `308` to the same origin), so the property asserted is the one that matters:
      // no recorded choice, and no destination that leaves this origin.
      const hostile = await request(`${base}/uno-theme/dark//evil.example${controlPage}`, { method: "POST", headers: deliberate });
      const hostileLocation = hostile.headers.get("location") ?? "";
      check(
        `${controlSite}: ${label} control never records a protocol-relative target`,
        !(hostile.status === 303 && hostileLocation.includes("evil.example")),
        `status ${hostile.status} location ${hostileLocation}`,
      );
      const offSite = await request(`${base}/uno-theme/dark/nope/not-a-page`, { method: "POST", headers: deliberate });
      check(`${controlSite}: ${label} control refuses an unserved target`, offSite.status === 404, `status ${offSite.status}`);
    }

    }

    // --- Real Chromium interaction (`OWNER-LIVE-03` §1–§4) ------------------------------------------------------------
    // The same production build, driven through a browser that resolves the declared authority to loopback: the menu-location chooser, the bar's own
    // disclosure, the display chooser and (where authored) the context selectors, at the required widths and with scripting unavailable.
    const browserTarget = selectPreferenceControlTarget({ manifest, siteAddresses, presentation });
    // `OWNER-LIVE-06` AC2: the control Site's own committed dictionary supplies the label the header must state, so the browser proof asserts the
    // authored name rather than a spelling of it. A Site whose dictionary is absent contributes no label expectation.
    const browserSite = manifest.entities
      .flatMap((entity) =>
        entity.facets.flatMap((facet) => facet.sites.map((site) => ({ key: `${facet.id}/${site.id}`, site }))),
      )
      .find((entry) => entry.key === browserTarget.controlSite);
    const browserLanguage = committedLanguageName(
      browserSite?.site?.locales?.defaultLocale ?? browserTarget.controlLocale ?? "",
    );
    await checkBrowserControls({
      nextPort: port,
      controlPage: browserTarget.controlPage,
      groupingPage: browserTarget.groupingPage,
      languageLabel: browserLanguage,
    });
    // --- `OWNER-LIVE-04` AC1: the collapsed-navigation tooltip, on the same production build -------------------------
    await checkBrowserTooltips({ nextPort: port, controlPage: browserTarget.controlPage });
    // --- `OWNER-LIVE-08` AC3: the scroll position survives a restored focus, and a deliberate move still reveals -----
    await checkFocusReturnStability({ nextPort: port, controlPage: browserTarget.controlPage });

    // --- Brand assets over real HTTP --------------------------------------------------
    const logo = await fetchText(base + LOGO_SRC);
    const icon = await fetchText(base + ICON_SRC);
    check(LOGO_SRC + " returns 200", logo.status === 200, "status " + logo.status);
    check(LOGO_SRC + " is served as SVG", /image\/svg\+xml/i.test(logo.contentType), logo.contentType);
    check(ICON_SRC + " returns 200", icon.status === 200, "status " + icon.status);
    check(ICON_SRC + " is served as SVG", /image\/svg\+xml/i.test(icon.contentType), icon.contentType);
    check(
      "the header mark and the favicon are byte-identical",
      logo.body === icon.body && logo.body.length > 0,
      logo.body.length + " vs " + icon.body.length + " bytes",
    );
    check(
      "the served mark is the committed vector",
      logo.body === readFileSync("public/uno-logo.svg", "utf8"),
    );
    check(
      "the served mark carries no script, handler or remote reference",
      !/<script|<foreignObject|<image|xlink:href|\son[a-z]+=/i.test(logo.body),
    );
    check(
      "the served numeral is exactly one true-black fill",
      (logo.body.match(/fill="#000000"/g) ?? []).length === 1,
      (logo.body.match(/fill="#000000"/g) ?? []).length + " black fills",
    );
    check(
      "the served network keeps exactly one original emblem fill",
      (logo.body.match(/fill="#C5161D"/g) ?? []).length === 1,
      (logo.body.match(/fill="#C5161D"/g) ?? []).length + " emblem fills",
    );
    check(
      "the served mark keeps the approved palette",
      logo.body.includes("#C5161D") && logo.body.includes('fill="#000000"'),
    );
    check(
      "the served emblem keeps its Owner-supplied 75% opacity",
      logo.body.includes('opacity="0.75"'),
    );
    check(
      "the served mark is the approved official-source vector by digest",
      createHash("sha256").update(canonicalSvg(logo.body)).digest("hex") === LOGO_SHA256,
    );
    check(
      "the served mark is exactly the approved byte length",
      Buffer.byteLength(canonicalSvg(logo.body), "utf8") === LOGO_BYTES,
      String(Buffer.byteLength(canonicalSvg(logo.body), "utf8")),
    );
    check(
      "the served mark uses the large official canvas",
      /viewBox="0 0 2048\.000 2048\.000"/.test(logo.body),
    );
    check(
      "the served mark keeps the official network geometry",
      (logo.body.match(/<path/g) ?? []).length >= 10,
      (logo.body.match(/<path/g) ?? []).length + " paths",
    );
    check(
      "the served mark has no solid background and no embedded raster",
      !/<rect[^>]*fill="#/i.test(logo.body) && !/base64,/i.test(logo.body),
    );
    check(
      "the superseded concept and charcoal marks are gone",
      !logo.body.includes("#101620") &&
        !logo.body.includes("#36454f") &&
        !logo.body.includes('viewBox="0 0 128 128"'),
    );

    // Every declared refusal must stay a real 404: not a redirect, not invisible content.
    for (const path of REFUSED_PATHS) {
      const response = await fetchText(`${base}${path}`);
      check(`${path} returns 404`, response.status === 404, `status ${response.status}`);
    }

    // `F5`: a locale-less address is an entry, not a refusal — the same Page, entered at the Site's declared default representation, and never cached.
  {
    // The gate's own helper reads a body, not headers, so the entry is asked for directly and its redirect is not followed.
    const entry = await request(`${base}/about`);
    check("a locale-less Page address enters its declared default", entry.status === 307, `status ${entry.status}`);
    check(
      "the entry names only the published canonical path",
      (entry.headers.get("location") ?? "").replace(/^https?:\/\/[^/]+/u, "") === "/en-001/about",
      entry.headers.get("location") ?? "none",
    );
    check("the entry is never cached", (entry.headers.get("cache-control") ?? "").includes("no-store"));
  }

  // The committed neutral starter now owns these addresses: they must answer as real positives, never as
    // refusals, and the redirect must point only at the published root.
    const starterRoot = await fetchText(`${base}/en-001`);
    check("/en-001 serves the committed starter root", starterRoot.status === 200, `status ${starterRoot.status}`);
    check(
      "/en-001 declares the reserved canonical",
      starterRoot.body.includes('<link rel="canonical" href="https://uno-starter.example/en-001"/>'),
    );
    const shortAlias = await request(`${base}/en`);
    check("/en answers one explicit redirect", [307, 308].includes(shortAlias.status), `status ${shortAlias.status}`);
    check(
      "/en redirects only to the published en-001 root",
      (shortAlias.headers.get("location") ?? "").endsWith("/en-001"),
      String(shortAlias.headers.get("location")),
    );
    const robotsDocument = await fetchText(`${base}/robots.txt`);
    check("/robots.txt is published", robotsDocument.status === 200, `status ${robotsDocument.status}`);
    const sitemapDocument = await fetchText(`${base}/sitemap.xml`);
    check("/sitemap.xml is published", sitemapDocument.status === 200, `status ${sitemapDocument.status}`);

    const notFound = await fetchText(`${base}/does-not-exist-9f3`);
    const notFoundText = normalise(
      visibleHtml(notFound.body.replace(/<head[\s\S]*?<\/head>/i, "")),
    );
    check(
      "the 404 page offers the demonstration homepage as its way back",
      notFoundText.includes("Go to the Foundation Uno homepage") &&
        notFound.body.includes('href="/"'),
    );
    check(
      "the 404 page no longer mentions the old technical baseline",
      !/technical baseline/i.test(notFoundText),
    );
    check(
      "the 404 page does not advertise a published Site or Page",
      !/publish/i.test(notFoundText) && !/live (?:site|website)/i.test(notFoundText),
    );

    check(
      "server stayed up for the whole run",
      child.exitCode === null && child.signalCode === null,
    );
  } finally {
    await stopChild(child);
  }

  check("loopback port released after shutdown", (await portStillOpen(port)) === false);

  process.stdout.write(`\nverify-u01-http: ${passes.length} passed, ${failures.length} failed\n`);
  if (failures.length > 0) {
    process.stderr.write(
      `verify-u01-http: FAILED\n${failures.map((failure) => `  - ${failure}`).join("\n")}\n`,
    );
    return 1;
  }
  process.stdout.write(
    "verify-u01-http: OK - the English demonstration page served correctly over real HTTP.\n",
  );
  return 0;
}

process.exitCode = await main();
