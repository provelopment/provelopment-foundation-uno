/**
 * Foundation Uno — the responsive UX matrix (`UX-E`).
 *
 * WHAT THIS IS. A real Chromium, a real production build of this candidate, and a coherent cross-product of the configurations the shell actually has: both
 * compositions, both rail states, sixteen widths around and between the bands, short and landscape windows, a 400% reflow, no-script and cleared-cookie
 * contexts. Every cell records geometry and interaction, and the run writes raw JSON plus a screenshot per cell so the numbers can be checked against a picture.
 *
 * WHAT IT IS NOT. It is not a comparison against the reference's *runtime*: the pinned Foundation checkout is read-only here and was not executed, so nothing
 * below claims reference parity. The comparison that IS made is against the accepted Uno baseline `396e3f1`, whose shell the accepted gates measured — a
 * navigation block above the Page below 56rem, and an in-flow column above it — and against the architecture's criteria, which are stated as properties here
 * rather than as pixels to copy.
 *
 * NO FAKE PASSES. Every assertion is a property, not a threshold chosen after the fact: an overflow of more than one pixel fails, a control painted under a
 * sticky surface fails, a second focusable copy of the same navigation fails, a preference that does not survive navigation fails.
 */
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const ROOT = resolve(import.meta.dirname, "..");
const HOST = "127.0.0.1";
const AUTHORITY = "uno-starter.example";
const OUT = resolve(ROOT, ".temp", "ux-evidence");

/** The widths the campaign names, plus the ones immediately either side of each band this product actually states (48rem / 64rem). */
const WIDTHS = Object.freeze([320, 360, 390, 430, 600, 767, 768, 820, 896, 1023, 1024, 1152, 1280, 1440, 1920, 2560]);

/** The band boundary the shell states, in the pixels a 16px root makes of it. */
const SMALL_BAND = 48 * 16;

const report = { passed: 0, failed: 0, lines: [], cells: [] };
const check = (label, condition, detail = "") => {
  if (condition) {
    report.passed += 1;
    report.lines.push(`  ok   ${label}`);
  } else {
    report.failed += 1;
    report.lines.push(`  FAIL ${label}${detail === "" ? "" : ` - ${detail}`}`);
  }
};

function freePort() {
  return new Promise((done) => {
    const probe = createServer();
    probe.listen(0, HOST, () => {
      const port = probe.address().port;
      probe.close(() => done(port));
    });
  });
}

function rawGet(port, path) {
  return new Promise((done, fail) => {
    const request = httpRequest({ host: HOST, port, path, method: "GET", headers: { host: AUTHORITY } }, (response) => {
      let text = "";
      response.setEncoding("utf8");
      response.on("data", (chunk) => (text += chunk));
      response.on("end", () => done({ status: response.statusCode, body: text }));
    });
    request.on("error", fail);
    request.setTimeout(20_000, () => request.destroy(new Error("timeout")));
    request.end();
  });
}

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
      const probe = await rawGet(port, "/en-001");
      if (probe.status === 200) return { port, stop: () => child.kill() };
    } catch {
      // Not listening yet.
    }
    await new Promise((done) => setTimeout(done, 250));
  }
}

/**
 * The address every navigation uses: the declared authority, with no port in it.
 *
 * The installation compares a request's `Host` **exactly** against the origins its declaration binds, and a port is part of an authority — so
 * `uno-starter.example:4173` is not `uno-starter.example`. Navigating to `http://<authority>:<port>` therefore sent a `Host` the installation does
 * not declare and every phase measured the **refusal document**: at 1280px the rail does not exist in it, so `.uno-rail__toggle-button` never appeared
 * and the click timed out after 30s. The browser is mapped onto the loopback port instead (`--host-resolver-rules`), so the address names the
 * authority and the socket is reached without the port ever entering the header. `port` is kept in the signature because the mapping needs it.
 */
const base = () => `http://${AUTHORITY}`;


/** Everything one rendered shell can be asked about itself, without leaving the page. */
const OBSERVE = `(() => {
  const rect = (el) => {
    if (el === null) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), top: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) };
  };
  const style = (el) => (el === null ? null : getComputedStyle(el));
  const rail = document.querySelector("nav.uno-rail");
  const bar = document.querySelector('nav.uno-nav[data-variant="bar"]');
  const main = document.querySelector("main#main");
  const summary = document.querySelector(".uno-rail__summary");
  const toggle = document.querySelector(".uno-rail__toggle-button");
  const panel = document.querySelector(".uno-rail__panel");
  const disclosure = document.querySelector("details.uno-rail__disclosure");
  const header = document.querySelector(".uno-header");
  const footer = document.querySelector(".uno-footer");
  const railInner = document.querySelector(".uno-rail__inner");
  const body = document.querySelector(".uno-frame__body");
  const primaryNavs = [...document.querySelectorAll('nav[aria-label="Primary"]')].filter((nav) => nav.getClientRects().length > 0);
  const navLinks = primaryNavs.flatMap((nav) =>
    [...nav.querySelectorAll("a[href]")].filter((a) => {
      const own = getComputedStyle(a);
      return own.display !== "none" && own.visibility !== "hidden" && a.getClientRects().length > 0;
    }),
  );
  return {
    url: location.pathname,
    lang: document.documentElement.lang,
    layout: document.documentElement.getAttribute("data-layout"),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    // The layout width: what CSS zoom changes (while the viewport is unchanged) and what browser zoom must leave alone.
    layoutWidth: document.documentElement.clientWidth,
    // Reflow evidence: a re-laid-out document changes height, a visually scaled one cannot.
    documentHeight: document.documentElement.scrollHeight,
    visualScale: window.visualViewport === null ? null : window.visualViewport.scale,
    // WCAG 2.5.8: a standalone target a thumb cannot hit is a deficiency whatever the layout says. Inline links inside a sentence are exempt by the
    // criterion itself, so only the controls this product renders as standalone targets are counted.
    underTwentyFour: [...document.querySelectorAll(".uno-nav a, .uno-rail a, .uno-footer a, .uno-json-list-link, button, summary")]
      .filter((el) => el.getClientRects().length > 0)
      .map((el) => Math.round(el.getBoundingClientRect().height))
      .filter((h) => h > 0 && h < 24).length,
    smallestTarget: [...document.querySelectorAll(".uno-nav a, .uno-rail a, .uno-footer a, .uno-json-list-link, button, summary")]
      .filter((el) => el.getClientRects().length > 0)
      .map((el) => Math.round(el.getBoundingClientRect().height))
      .filter((h) => h > 0)
      .reduce((min, h) => Math.min(min, h), 96),
    viewport: { width: window.innerWidth, height: window.innerHeight },
    main: rect(main),
    rail: rect(rail),
    bar: rect(bar),
    panel: rect(panel),
    header: rect(header),
    footer: rect(footer),
    railInner: rect(railInner),
    body: rect(body),
    railPosition: style(rail) === null ? null : style(rail).position,
    railInnerPosition: style(railInner) === null ? null : style(railInner).position,
    railBackground: style(rail) === null ? null : style(rail).backgroundColor,
    railBorderWidth: style(rail) === null ? null : style(rail).borderInlineEndWidth,
    barPosition: style(bar) === null ? null : style(bar).position,
    panelPosition: style(panel) === null ? null : style(panel).position,
    disclosureOpen: disclosure === null ? null : disclosure.open,
    toggleExpanded: toggle === null ? null : toggle.getAttribute("aria-expanded"),
    toggleVisible: toggle === null ? null : toggle.getClientRects().length > 0,
    currentLinks: navLinks.filter((a) => a.getAttribute("aria-current") === "page").length,
    visibleNavLinks: navLinks.length,
    navNames: navLinks.map((a) => a.getAttribute("aria-label") ?? (a.textContent || "").trim()),
    // S1: what each *rendered* rail destination actually shows — a drawing, a label, or both. Hidden copies (the closed panel above the
    // band, the suppressed strip while it is open) have no box and are therefore not counted.
    railDestinations: rail === null ? [] : [...rail.querySelectorAll("a[href]")]
      .filter((a) => a.getClientRects().length > 0 && getComputedStyle(a).visibility !== "hidden")
      .map((a) => {
        const icon = a.querySelector(".uno-nav__icon");
        const label = a.querySelector(".uno-nav__label, .uno-rail__panel-label");
        const iconStyle = icon === null ? null : getComputedStyle(icon);
        const labelStyle = label === null ? null : getComputedStyle(label);
        return {
          name: a.getAttribute("aria-label"),
          icon: icon !== null && icon.getClientRects().length > 0 && iconStyle.display !== "none" && iconStyle.visibility !== "hidden",
          // The drawing itself, so two destinations with one drawing are visible as exactly that.
          geometry: icon === null ? null : icon.innerHTML.replace(/\s+/gu, " ").trim(),
          label: label !== null && label.getClientRects().length > 0 && labelStyle.display !== "none" && labelStyle.visibility !== "hidden",
          text: (a.textContent || "").trim(),
        };
      }),
    summaryGlyph: (() => {
      const mark = summary === null ? null : summary.querySelector(".uno-rail__summary-mark .uno-nav__icon");
      return mark === null ? false : mark.getClientRects().length > 0;
    })(),
    railVisible: rail !== null && rail.getClientRects().length > 0,
    barVisible: bar !== null && bar.getClientRects().length > 0,
    summaryVisible: summary !== null && summary.getClientRects().length > 0,
  };
})()`;

/**
 * Whether a control is painted under a sticky or fixed surface at its own centre. `null` asks about whatever currently holds focus, which is the case that
 * matters for a reader: a focus ring they cannot see is a reader following a destination they cannot read.
 */
const OBSCURED = `(() => {
  const el = document.activeElement;
  if (el === null) return null;
  const r = el.getBoundingClientRect();
  const x = Math.min(Math.max(r.x + r.width / 2, 0), window.innerWidth - 1);
  const y = Math.min(Math.max(r.y + r.height / 2, 0), window.innerHeight - 1);
  const at = document.elementFromPoint(x, y);
  return at === null ? null : at === el || el.contains(at) || at.contains(el);
})()`;

/**
 * THE SEQUENCE THE DOCUMENT DECLARES (`F1`, Stage 1).
 *
 * The expected keyboard order is planned from the **served markup**, before a single key is pressed, so it cannot be whatever the walk happened to produce. One
 * rule is applied, and it is the rule a browser applies: positive `tabindex` values first in ascending order, then every tabbable element in document order,
 * each filtered by the conditions that make a control untabbable — disabled, `aria-hidden`, inside `inert`, `display: none`, `visibility: hidden`, no box at
 * all, or a negative `tabindex`.
 *
 * Every planned control is stamped with `data-ux-stop="<position>"`, so a typed walk is identified by its **position in the authored sequence** rather than by
 * its label: two destinations may read the same, and a skipped or repeated stop has to remain visible as exactly that. The stamp is this verifier's own
 * annotation — it changes no focus behaviour, no layout and no geometry.
 *
 * The destinations are also read from the markup, so "every intended destination is in the sequence" is a comparison against what the Site authored rather
 * than a count chosen here.
 */
const PLAN_STOPS = `(() => {
  const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]';
  const tabbable = (element) => {
    if (element.disabled === true) return false;
    if (element.getAttribute('aria-hidden') === 'true') return false;
    if (element.closest('[inert]') !== null) return false;
    const style = getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    if (element.getClientRects().length === 0) return false;
    return element.tabIndex >= 0;
  };
  const candidates = [...document.querySelectorAll(FOCUSABLE)].filter(tabbable);
  const ordered = [
    ...candidates.filter((element) => element.tabIndex > 0).sort((left, right) => left.tabIndex - right.tabIndex),
    ...candidates.filter((element) => element.tabIndex === 0),
  ];
  const disclosure = document.querySelector('details.uno-rail__disclosure');
  const panel = document.querySelector('.uno-rail__panel');
  const classNameOf = (element) => (typeof element.className === 'string' ? element.className : '');
  const label = (element) =>
    element.tagName + ':' + (element.getAttribute('href') ?? element.getAttribute('aria-label') ?? (element.textContent ?? '').trim().slice(0, 28));
  const stops = ordered.map((element, index) => {
    element.setAttribute('data-ux-stop', String(index));
    return {
      index,
      key: label(element),
      control: classNameOf(element),
      href: element.getAttribute('href'),
      inDisclosure: disclosure !== null && disclosure.contains(element),
      inPanel: panel !== null && panel.contains(element),
    };
  });
  const panelStops = stops.filter((stop) => stop.inPanel);
  return {
    stops,
    summaryIndex: stops.findIndex((stop) => stop.control.split(' ').includes('uno-rail__summary')),
    panelFirst: panelStops.length === 0 ? -1 : panelStops[0].index,
    panelLast: panelStops.length === 0 ? -1 : panelStops[panelStops.length - 1].index,
    panelStops,
    panelHrefs: [...document.querySelectorAll('.uno-rail__panel a[href]')].map((anchor) => anchor.getAttribute('href')),
    listHrefs: [...document.querySelectorAll('.uno-rail__list a[href]')].map((anchor) => anchor.getAttribute('href')),
    disclosureOpen: disclosure === null ? null : disclosure.open,
  };
})()`;

/**
 * One typed stop: what holds focus, where it is, what is painted at its own centre, and whether the transient panel is still open.
 *
 * The visibility test is the operational capture's — height against the window, width against the **layout** width, because a classic scrollbar is not space a
 * reader can use — and the obstruction test is the one that answered the original finding: whatever `elementFromPoint` returns at the control's centre must be
 * that control or something inside it.
 */
const READ_STOP = `(() => {
  const active = document.activeElement;
  const disclosure = document.querySelector('details.uno-rail__disclosure');
  const panelOpen = disclosure === null ? null : disclosure.open;
  if (active === null || active === document.body || active === document.documentElement) {
    return { outside: true, panelOpen };
  }
  const box = active.getBoundingClientRect();
  const x = Math.min(Math.max(box.left + box.width / 2, 1), Math.max(window.innerWidth - 2, 1));
  const y = Math.min(Math.max(box.top + box.height / 2, 1), Math.max(window.innerHeight - 2, 1));
  const hit = document.elementFromPoint(x, y);
  const stamp = active.getAttribute('data-ux-stop');
  return {
    outside: false,
    index: stamp === null ? null : Number(stamp),
    key: active.tagName + ':' + (active.getAttribute('href') ?? active.getAttribute('aria-label') ?? (active.textContent ?? '').trim().slice(0, 28)),
    inside:
      box.top >= 0 &&
      box.bottom <= window.innerHeight &&
      box.left >= 0 &&
      box.right <= document.documentElement.clientWidth,
    unobscured: hit !== null && (hit === active || active.contains(hit)),
    coveredBy: hit === null ? null : hit.tagName + '.' + (typeof hit.className === 'string' ? hit.className : ''),
    panelOpen,
  };
})()`;

/**
 * Type one traversal, recording every stop until focus leaves the document.
 *
 * The allowance is the length of the declared sequence plus two presses: exactly enough to reach every stop and leave the document once. A walk that needs more
 * has reached something the document did not declare, and the extra stops are judged rather than absorbed.
 */
async function walkPanel(page, expected, direction) {
  const stops = [];
  for (let step = 0; step < expected.length + 2; step += 1) {
    await page.keyboard.press(direction === "reverse" ? "Shift+Tab" : "Tab");
    await page.waitForTimeout(120);
    const stop = await page.evaluate(READ_STOP);
    stops.push(stop);
    if (stop.outside === true) break;
  }
  return stops;
}

/**
 * Judge a typed walk against the sequence the document declares.
 *
 * Every reason names itself and the stop that produced it. A walk that merely looks plausible — nothing visibly covered, a believable length — is not accepted
 * in place of the authored order, and the comparison is positional because a total is a guess about the page.
 *
 * `PREMATURE` is the dismissal arriving while the panel still holds destinations the walk has not visited; `NOT_DISMISSED` is a panel still painted over the
 * first control the reader reached after it; `REOPENED` is a panel that comes back later.
 */
function judgeWalk(expected, stops) {
  const authored = stops.filter((stop) => stop.outside !== true);
  const terminals = stops.filter((stop) => stop.outside === true);
  const reasons = [];
  const add = (code, detail) => reasons.push({ code, detail });
  const lastDisclosure = expected.reduce((last, stop, index) => (stop.inDisclosure ? index : last), -1);

  const seen = new Set();
  for (let position = 0; position < Math.max(authored.length, expected.length); position += 1) {
    const got = authored[position];
    const want = expected[position];
    if (got === undefined) {
      add("TRUNCATED", { position, missing: expected.slice(position).map((stop) => stop.key) });
      break;
    }
    if (want === undefined) {
      add("EXTRA", { position, surplus: authored.slice(position).map((stop) => stop.key) });
      break;
    }
    if (got.index === null) {
      add("UNPLANNED", { position, key: got.key });
      break;
    }
    if (seen.has(got.index)) {
      add("REPEATED", { position, key: got.key });
      break;
    }
    seen.add(got.index);
    if (got.index !== want.index) {
      const planned = expected.findIndex((stop) => stop.index === got.index);
      add(planned > position ? "SKIPPED" : "ORDER", {
        position,
        expected: want.key,
        reached: got.key,
        skipped: planned > position ? expected.slice(position, planned).map((stop) => stop.key) : [],
      });
      break;
    }
  }

  if (authored.length === expected.length && terminals.length === 0) {
    add("INCOMPLETE", { endpoint: expected.at(-1)?.key ?? null, allowance: expected.length + 2 });
  }

  const hidden = authored.filter((stop) => stop.inside !== true || stop.unobscured !== true);
  if (hidden.length > 0) {
    add(
      "HIDDEN",
      hidden.slice(0, 4).map((stop) => ({ key: stop.key, inside: stop.inside, unobscured: stop.unobscured, coveredBy: stop.coveredBy })),
    );
  }

  const premature = [];
  const late = [];
  for (let position = 0; position < Math.min(authored.length, expected.length); position += 1) {
    if (authored[position].index !== expected[position].index) continue;
    if (expected[position].inDisclosure) {
      if (authored[position].panelOpen !== true) premature.push({ position, key: expected[position].key });
    } else if (position > lastDisclosure && authored[position].panelOpen !== false) {
      late.push({ position, key: expected[position].key, first: position === lastDisclosure + 1 });
    }
  }
  if (premature.length > 0) add("PREMATURE", premature.slice(0, 4));
  // The same defect seen from the other side: the disclosure shut with destinations of its own still unvisited, which ends a walk early by force.
  if (
    authored.length < expected.length &&
    terminals.some((stop) => stop.panelOpen === false) &&
    expected.slice(authored.length).some((stop) => stop.inDisclosure)
  ) {
    add("PREMATURE", {
      detail: "the disclosure closed while its own destinations were still unvisited",
      unvisited: expected
        .slice(authored.length)
        .filter((stop) => stop.inDisclosure)
        .map((stop) => stop.key),
    });
  }
  if (late.some((entry) => entry.first)) {
    add(
      "NOT_DISMISSED",
      late.filter((entry) => entry.first),
    );
  }
  if (late.some((entry) => !entry.first)) {
    add(
      "REOPENED",
      late.filter((entry) => !entry.first),
    );
  }

  return {
    ok: reasons.length === 0,
    reasons,
    counts: { expected: expected.length, reached: authored.length, terminal: terminals.length },
  };
}

/**
 * One settled observation.
 *
 * A navigation may still be committing when a keyboard activation returns, and evaluating into a replaced document throws instead of answering. The retry is
 * not leniency: it waits for the document that is actually being read, and the run still fails if no document ever settles.
 */
async function observe(page) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      return await page.evaluate(OBSERVE);
    } catch {
      await page.waitForLoadState("load").catch(() => undefined);
      await page.waitForTimeout(100);
    }
  }
  throw new Error("the page never settled into a readable document");
}

/**
 * Judge one rail observation against the two properties `S1` and `S2` state (`S1` drawn destinations, `S2` continuous surface).
 *
 * `NOT_FROM_HEADER` / `NOT_TO_FOOTER` name a surface that does not reach both ends of the Page: the rail begins below the header and ends at the
 * footer, so anything shorter is a navigation that stops while the reading continues. `NOT_REACHABLE` names a region that does not stay in reach —
 * `sticky` where the surface is in flow, `fixed` where it is the strip. `MISSING_ICON` is a destination with no drawing, `VISIBLE_LABEL` is a
 * label in a closed compact rail, and `MISSING_LABEL` is an expanded rail that draws its destinations but never names them.
 */
function judgeRailSurface(seen, options) {
  const reasons = [];
  const narrow = seen.viewport.width < SMALL_BAND;
  const rail = seen.rail;
  if (!narrow) {
    if (rail === null || seen.header === null || rail.top > seen.header.bottom + 1) reasons.push("NOT_FROM_HEADER");
    if (rail === null || seen.footer === null || rail.bottom < seen.footer.top - 1) reasons.push("NOT_TO_FOOTER");
    if (seen.railInnerPosition !== "sticky") reasons.push("NOT_REACHABLE");
  } else if (seen.railPosition !== "fixed") {
    reasons.push("NOT_REACHABLE");
  }
  const destinations = seen.railDestinations ?? [];
  if (destinations.length === 0 || destinations.some((destination) => destination.icon !== true)) reasons.push("MISSING_ICON");
  if (destinations.some((destination) => destination.label !== options.labels)) {
    reasons.push(options.labels ? "MISSING_LABEL" : "VISIBLE_LABEL");
  }
  return { ok: reasons.length === 0, reasons };
}

/** One composed cell: a viewport, a composition and a rail state, measured and photographed. */
async function measure(context, port, cell) {
  const page = await context.newPage();
  await page.goto(`${base()}${cell.path}`, { waitUntil: "load" });
  const seen = await observe(page);
  const tag = `${cell.path} ${cell.width}x${cell.height} ${cell.mode}/${cell.rail}`;
  const name = `${cell.path.replace(/\//gu, "_")}-${cell.width}x${cell.height}-${cell.mode}-${cell.rail}`;
  await page.screenshot({ path: resolve(OUT, `${name}.png`) });

  check(`${tag}: nothing overflows sideways`, seen.overflow <= 1, `${seen.overflow}px`);
  // The band decides which navigation surface exists, and exactly one of them may.
  if (cell.mode === "sidebar") {
    check(`${tag}: the rail is the navigation on screen`, seen.railVisible === true);
    check(`${tag}: the bar is not also on screen`, seen.barVisible === false);
  } else {
    check(`${tag}: the bar is the navigation on screen`, seen.barVisible === true);
    check(`${tag}: the rail is not also on screen`, seen.railVisible === false);
  }
  // One authoritative list, and one current Page in it: nothing is marked twice and no second copy is focusable.
  check(`${tag}: exactly one current destination is marked`, seen.currentLinks === 1, String(seen.currentLinks));
  check(`${tag}: the visible navigation is the authored list once`, seen.visibleNavLinks === 3, String(seen.visibleNavLinks));
  check(`${tag}: every destination carries its authored name`, seen.navNames.every((n) => typeof n === "string" && n.length > 0));
  // The Page keeps its column: an overlay may cover it, never narrow it.
  check(
    `${tag}: the Page has a usable width`,
    (seen.main?.width ?? 0) >= Math.min(260, seen.viewport.width - 40),
    String(seen.main?.width),
  );
  if (cell.mode === "sidebar" && seen.railVisible) {
    const narrow = seen.viewport.width < SMALL_BAND;
    const expectsLabels = !narrow && cell.rail === "expanded";
    const surface = judgeRailSurface(seen, { labels: expectsLabels });
    check(
      `${tag}: the rail surface is ${narrow ? "a fixed strip beside the Page" : "in flow while its inner region sticks"}`,
      narrow ? seen.railPosition === "fixed" : seen.railPosition === "relative" || seen.railPosition === "static",
      String(seen.railPosition),
    );
    // `S2`: the surface is continuous — it begins at the header's lower edge and reaches the footer's upper edge — and the region the reader
    // uses stays in reach (`sticky` in flow, `fixed` as the strip). A rail that stops halfway is a navigation that disappears mid-Page.
    check(`${tag}: the rail is continuous from the header to the footer`, surface.reasons.every((reason) => !["NOT_FROM_HEADER", "NOT_TO_FOOTER"].includes(reason)), JSON.stringify({ rail: seen.rail, header: seen.header, footer: seen.footer }));
    check(`${tag}: the rail's inner region is reachable`, surface.reasons.includes("NOT_REACHABLE") === false, String(seen.railInnerPosition));
    check(`${tag}: the rail is painted, not a transparent gap`, seen.railBackground !== null && seen.railBackground !== "rgba(0, 0, 0, 0)" && (seen.railBorderWidth ?? "0px") !== "0px", `${seen.railBackground} / ${seen.railBorderWidth}`);
    // `S1`: every rendered destination shows a drawing; the closed rail shows no label, the expanded one shows the label beside it.
    check(`${tag}: every destination shows a drawing`, surface.reasons.includes("MISSING_ICON") === false, JSON.stringify(seen.railDestinations?.slice(0, 3)));
    check(
      `${tag}: the rail shows ${expectsLabels ? "its label beside every drawing" : "no label at all"}`,
      surface.reasons.every((reason) => reason !== "MISSING_LABEL" && reason !== "VISIBLE_LABEL"),
      JSON.stringify(seen.railDestinations?.map((destination) => [destination.name, destination.icon, destination.label])),
    );
    check(
      `${tag}: the destinations are distinguishable`,
      new Set(seen.railDestinations.map((destination) => destination.geometry)).size === seen.railDestinations.length,
      String(new Set(seen.railDestinations.map((destination) => destination.geometry)).size),
    );
    if (!narrow) {
      check(`${tag}: the persisted toggle is reachable`, seen.toggleVisible === true);
      check(
        `${tag}: the toggle states the rail's disclosure`,
        seen.toggleExpanded === (cell.rail === "expanded" ? "true" : "false"),
        String(seen.toggleExpanded),
      );
    } else {
      check(`${tag}: the small band offers the transient control instead`, seen.toggleVisible === false);
      check(`${tag}: the transient panel starts closed`, seen.disclosureOpen === false);
      check(`${tag}: the panel control is on screen`, seen.summaryVisible === true);
    }
  }
  if (cell.mode === "bar") {
    if (seen.viewport.width < SMALL_BAND) {
      check(`${tag}: the bar is the persistent bottom bar`, seen.barPosition === "fixed", String(seen.barPosition));
      check(
        `${tag}: the bottom bar sits at the short edge`,
        (seen.bar?.bottom ?? 0) <= seen.viewport.height + 1 && (seen.bar?.y ?? 0) > seen.viewport.height / 2,
        JSON.stringify(seen.bar),
      );
    } else {
      check(
        `${tag}: the bar is the persistent header row`,
        seen.barPosition === "static" || seen.barPosition === "relative",
        String(seen.barPosition),
      );
    }
  }

  report.cells.push({ tag, ...seen, screenshot: `${name}.png` });
  await page.close();
  return seen;
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const port = await freePort();
  const server = await startServer(port);
  const browser = await chromium.launch({
    headless: true,
    // The Site is served by its own authority, so the browser is told where that authority lives — including the port the process actually owns —
    // rather than the product being asked to answer on another name, and rather than the port being sent in the `Host` header. The same technique the
    // accepted capture uses, and the reason a `Host` header cannot be spoofed into the assertion.
    args: [`--host-resolver-rules=MAP ${AUTHORITY} ${HOST}:${port}`],
  });
  try {
    // 1. The matrix: every width, both compositions, both rail states, at a normal window height.
    for (const mode of ["bar", "sidebar"]) {
      for (const rail of ["compact", "expanded"]) {
        for (const width of WIDTHS) {
          const context = await browser.newContext({ viewport: { width, height: 900 } });
          await context.addCookies([
            { name: "uno-nav", value: mode, url: base() },
            { name: "uno-rail", value: rail, url: base() },
          ]);
          await measure(context, port, { path: "/en-001", width, height: 900, mode, rail });
          await context.close();
        }
      }
    }

    // 2. Short and landscape windows, where the rail's own scroll and the bottom bar's reach are decided.
    for (const [width, height] of [[320, 320], [390, 400], [768, 400], [1280, 400], [896, 412]]) {
      const railContext = await browser.newContext({ viewport: { width, height } });
      await railContext.addCookies([{ name: "uno-nav", value: "sidebar", url: base() }]);
      await measure(railContext, port, { path: "/en-001", width, height, mode: "sidebar", rail: "compact" });
      await railContext.close();
      const barContext = await browser.newContext({ viewport: { width, height } });
      await measure(barContext, port, { path: "/en-001", width, height, mode: "bar", rail: "compact" });
      await barContext.close();
    }

    // 3. The other authored surfaces: the nested Page, the Page of disclosures, and the second locale at both ends of the range.
    for (const [path, width] of [["/en-001/about", 320], ["/en-001/components", 320], ["/en-001/about", 1280], ["/en-001/components", 1280]]) {
      const context = await browser.newContext({ viewport: { width, height: 800 } });
      await context.addCookies([{ name: "uno-nav", value: "sidebar", url: base() }]);
      const page = await context.newPage();
      const response = await page.goto(`${base()}${path}`, { waitUntil: "load" });
      if (response === null || response.status() !== 200) {
        check(`${path} ${width}px: the surface is served`, false, String(response?.status()));
        await context.close();
        continue;
      }
      const seen = await observe(page);
      check(`${path} ${width}px: nothing overflows sideways`, seen.overflow <= 1, `${seen.overflow}px`);
      check(`${path} ${width}px: the rail is present`, seen.railVisible === true);
      check(`${path} ${width}px: the Page keeps a readable column`, (seen.main?.width ?? 0) >= Math.min(480, seen.viewport.width * 0.6), String(seen.main?.width));
      await page.screenshot({ path: resolve(OUT, `surface-${path.replace(/\//gu, "_")}-${width}.png`) });
      report.cells.push({ tag: `${path} ${width}px surface`, ...seen });
      await context.close();
    }

    // 4. Interaction: the small-band panel is reached by keyboard, entered by Tab, and gone once a destination is followed.
    const small = await browser.newContext({ viewport: { width: 390, height: 800 } });
    await small.addCookies([{ name: "uno-nav", value: "sidebar", url: base() }]);
    const smallPage = await small.newPage();
    await smallPage.goto(`${base()}/en-001`, { waitUntil: "load" });
    await smallPage.evaluate(() => document.body.focus());
    let reachedSummary = false;
    for (let step = 0; step < 30 && !reachedSummary; step += 1) {
      await smallPage.keyboard.press("Tab");
      reachedSummary = await smallPage.evaluate(() => document.activeElement?.classList.contains("uno-rail__summary") === true);
    }
    check("390px: the panel control is reachable by keyboard", reachedSummary);
    if (reachedSummary) {
      await smallPage.keyboard.press("Enter");
      await smallPage.waitForTimeout(120);
      const opened = await observe(smallPage);
      check("390px: the panel opens from the keyboard", opened.disclosureOpen === true, String(opened.disclosureOpen));
      check("390px: the open panel overlays the Page rather than narrowing it", opened.panelPosition === "fixed", String(opened.panelPosition));
      check(
        "390px: the open panel leaves the Page its width",
        (opened.main?.width ?? 0) > opened.viewport.width * 0.5,
        String(opened.main?.width),
      );
      await smallPage.keyboard.press("Tab");
      const focused = await smallPage.evaluate(() => {
        const active = document.activeElement;
        const panel = document.querySelector(".uno-rail__panel");
        return {
          insidePanel: active !== null && panel !== null && panel.contains(active),
          name: active?.getAttribute?.("aria-label") ?? (active?.textContent ?? "").trim(),
          current: active?.getAttribute?.("aria-current") ?? null,
        };
      });
      check("390px: the first stop after the panel control is inside the panel", focused.insidePanel === true, JSON.stringify(focused));
      // A control painted over would be a control a reader can reach but not see, which is what `OBSCURED` answers for whatever holds focus.
      const unobscured = await smallPage.evaluate(OBSCURED);
      check("390px: the focused destination is not painted over", unobscured === true, String(unobscured));

      // `F1`, Stages 1-3: the typed traversal is compared with the sequence the document DECLARES, at three small-band geometries and in both directions. The
      // expected order was planned from the served markup before any key was pressed (`PLAN_STOPS`), so it cannot be whatever the walk produced: a skipped
      // destination, a repeated stop, a premature dismissal, a truncated walk or a control nobody authored is a named failure, not a smaller count.
      for (const [walkWidth, walkHeight] of [
        [320, 900],
        [390, 900],
        [390, 520],
      ]) {
        for (const direction of ["forward", "reverse"]) {
          const label = `${walkWidth}x${walkHeight} ${direction} from the panel`;
          await smallPage.setViewportSize({ width: walkWidth, height: walkHeight });
          await smallPage.goto(`${base()}/en-001`, { waitUntil: "load" });
          await smallPage.evaluate(() => {
            const disclosure = document.querySelector("details.uno-rail__disclosure");
            if (disclosure instanceof HTMLDetailsElement) disclosure.open = true;
          });
          await smallPage.waitForTimeout(80);
          const plan = await smallPage.evaluate(PLAN_STOPS);

          // Stage 1: the plan holds the disclosure control, every destination the panel authors, and the controls adjacent to it on both sides.
          check(
            `${label}: the plan holds the open disclosure control`,
            plan.summaryIndex > 0 && plan.disclosureOpen === true,
            JSON.stringify({ summaryIndex: plan.summaryIndex, open: plan.disclosureOpen }),
          );
          check(
            `${label}: every authored panel destination is in the sequence`,
            plan.panelHrefs.length > 0 && plan.panelStops.length === plan.panelHrefs.length,
            JSON.stringify({ authored: plan.panelHrefs.length, planned: plan.panelStops.length }),
          );
          check(
            `${label}: the panel offers exactly the list the rail authors`,
            JSON.stringify(plan.panelHrefs) === JSON.stringify(plan.listHrefs),
            JSON.stringify({ panel: plan.panelHrefs, rail: plan.listHrefs }),
          );
          check(
            `${label}: the plan holds the controls adjacent to the disclosure`,
            plan.summaryIndex - 1 >= 0 && plan.panelLast + 1 < plan.stops.length,
            JSON.stringify({
              before: plan.stops[plan.summaryIndex - 1]?.key ?? null,
              after: plan.stops[plan.panelLast + 1]?.key ?? null,
            }),
          );

          // The reader's actual state. Forward starts on the control immediately before the disclosure; reverse starts on the panel's FINAL destination, so
          // the panel's own destinations are crossed in reverse instead of being stepped over.
          const anchor = direction === "forward" ? plan.summaryIndex - 1 : plan.panelLast;
          const expected = direction === "forward" ? plan.stops.slice(plan.summaryIndex) : plan.stops.slice(0, plan.panelLast).reverse();
          await smallPage.evaluate((index) => {
            const target = document.querySelector(`[data-ux-stop="${index}"]`);
            if (target instanceof HTMLElement) target.focus();
          }, anchor);
          const anchored = await smallPage.evaluate(
            (index) => document.activeElement?.getAttribute?.("data-ux-stop") === String(index),
            anchor,
          );
          check(`${label}: the walk starts from the control the reader is on`, anchored === true, String(anchor));
          const stops = await walkPanel(smallPage, expected, direction);
          const verdict = judgeWalk(expected, stops);
          const reasons = (code) => verdict.reasons.filter((reason) => reason.code === code);
          check(
            `${label}: the walk is exactly the authored sequence`,
            ["SKIPPED", "REPEATED", "ORDER", "UNPLANNED", "EXTRA"].every((code) => reasons(code).length === 0),
            JSON.stringify(verdict.reasons.slice(0, 2)),
          );
          check(
            `${label}: the walk completes at the document's own endpoint`,
            reasons("TRUNCATED").length === 0 && reasons("INCOMPLETE").length === 0,
            JSON.stringify([...reasons("TRUNCATED"), ...reasons("INCOMPLETE")].slice(0, 1)),
          );
          check(
            `${label}: every declared control is inside the usable window and unobscured`,
            reasons("HIDDEN").length === 0,
            JSON.stringify(reasons("HIDDEN").slice(0, 3)),
          );
          check(
            `${label}: the panel stays open across its own destinations`,
            reasons("PREMATURE").length === 0,
            JSON.stringify(reasons("PREMATURE").slice(0, 2)),
          );
          check(
            `${label}: the panel is dismissed at the first outside stop and stays dismissed`,
            reasons("NOT_DISMISSED").length === 0 && reasons("REOPENED").length === 0,
            JSON.stringify([...reasons("NOT_DISMISSED"), ...reasons("REOPENED")].slice(0, 2)),
          );
          report.lines.push(
            `  note ${label}: ${verdict.counts.reached}/${verdict.counts.expected} declared stops reached in order, terminal ${verdict.counts.terminal === 1 ? "observed" : "missing"}`,
          );
          report.cells.push({
            tag: `keyboard walk ${label}`,
            expected: expected.map((stop) => stop.key),
            reached: stops,
            verdict: verdict.reasons,
          });
        }
      }

      // Stage 3, negative controls: the same judgement has to FAIL for each fault a reader would experience. Each fault is injected into a live document and the
      // walk is judged exactly as the passing walks are, so what is demonstrated is discrimination rather than an assertion written to agree with itself.
      for (const control of [
        {
          name: "a skipped destination",
          expected: "SKIPPED",
          fault: () =>
            `(() => {
              const links = [...document.querySelectorAll('.uno-rail__panel a')];
              if (links.length < 2) return false;
              links[1].removeAttribute('href');
              return links[1].getAttribute('data-ux-stop') !== null;
            })()`,
        },
        {
          name: "a repeated stop",
          expected: "REPEATED",
          fault: () =>
            `(() => {
              const links = [...document.querySelectorAll('.uno-rail__panel a')];
              if (links.length < 2) return false;
              links[1].addEventListener('focusin', () => links[0].focus());
              return true;
            })()`,
        },
        {
          name: "a premature dismissal",
          expected: "PREMATURE",
          fault: () =>
            `(() => {
              const links = [...document.querySelectorAll('.uno-rail__panel a')];
              const disclosure = document.querySelector('details.uno-rail__disclosure');
              if (links.length < 1 || !(disclosure instanceof HTMLDetailsElement)) return false;
              links[0].addEventListener('focusin', () => { disclosure.open = false; });
              return true;
            })()`,
        },
        {
          name: "a truncated traversal",
          expected: "TRUNCATED",
          fault: (planned) => {
            const victim = planned[Math.max(1, Math.floor(planned.length * 0.6))];
            return `(() => {
              const target = document.querySelector('[data-ux-stop="${victim.index}"]');
              if (!(target instanceof HTMLElement)) return false;
              target.addEventListener('focusin', () => target.blur());
              return true;
            })()`;
          },
        },
      ]) {
        await smallPage.setViewportSize({ width: 390, height: 900 });
        await smallPage.goto(`${base()}/en-001`, { waitUntil: "load" });
        await smallPage.evaluate(() => {
          const disclosure = document.querySelector("details.uno-rail__disclosure");
          if (disclosure instanceof HTMLDetailsElement) disclosure.open = true;
        });
        await smallPage.waitForTimeout(80);
        const plan = await smallPage.evaluate(PLAN_STOPS);
        const expected = plan.stops.slice(plan.summaryIndex);
        await smallPage.evaluate((index) => {
          const target = document.querySelector(`[data-ux-stop="${index}"]`);
          if (target instanceof HTMLElement) target.focus();
        }, plan.summaryIndex - 1);
        // Injected AFTER the plan, so the expected sequence still describes the document the reader was promised rather than the fault.
        const injected = await smallPage.evaluate(control.fault(expected));
        const stops = await walkPanel(smallPage, expected, "forward");
        const verdict = judgeWalk(expected, stops);
        check(
          `negative control: ${control.name} fails the same walk as ${control.expected}`,
          injected === true && verdict.ok === false && verdict.reasons.some((reason) => reason.code === control.expected),
          JSON.stringify({ injected, reasons: verdict.reasons.slice(0, 3) }),
        );
        report.cells.push({ tag: `negative control ${control.name}`, expected: control.expected, reasons: verdict.reasons });
      }

      // `Escape` dismisses the transient panel and returns focus to the control that opened it — dismissal, not a focus trap.
      await smallPage.setViewportSize({ width: 390, height: 900 });
      await smallPage.goto(`${base()}/en-001`, { waitUntil: "load" });
      await smallPage.evaluate(() => {
        const disclosure = document.querySelector("details.uno-rail__disclosure");
        if (disclosure instanceof HTMLDetailsElement) {
          disclosure.open = true;
          const first = disclosure.querySelector(".uno-rail__panel a");
          if (first instanceof HTMLElement) first.focus();
        }
      });
      await smallPage.keyboard.press("Escape");
      await smallPage.waitForTimeout(120);
      const dismissed = await smallPage.evaluate(() => ({
        open: document.querySelector("details.uno-rail__disclosure")?.open ?? null,
        onSummary: document.activeElement?.classList.contains("uno-rail__summary") === true,
        panelVisible: (() => {
          const panel = document.querySelector(".uno-rail__panel");
          return panel === null ? false : getComputedStyle(panel).display !== "none";
        })(),
      }));
      check("390px: Escape dismisses the panel", dismissed.open === false, String(dismissed.open));
      check("390px: Escape leaves the panel unpainted", dismissed.panelVisible === false, String(dismissed.panelVisible));
      check("390px: Escape returns focus to the panel control", dismissed.onSummary === true);

      // FOLLOW IT, AND PROVE THE LANDING. The walk is deterministic because it starts on a nested Page: the panel's first destination is the Home Page,
      // which is not the Page already open, so the first stop is a destination that will actually replace the document. The proof is threefold — the URL
      // the browser reports, the heading the new document carries, and where focus sits on arrival (not inside a panel that no longer exists).
      const startPath = "/en-001/about";
      await smallPage.goto(`${base()}${startPath}`, { waitUntil: "load" });
      await smallPage.evaluate(() => document.body.focus());
      let openedAgain = false;
      for (let step = 0; step < 30 && !openedAgain; step += 1) {
        await smallPage.keyboard.press("Tab");
        const onSummary = await smallPage.evaluate(
          () => document.activeElement?.classList.contains("uno-rail__summary") === true,
        );
        if (onSummary) {
          await smallPage.keyboard.press("Enter");
          await smallPage.waitForTimeout(120);
          openedAgain = true;
        }
      }
      check("390px: the panel opens again from a nested Page", openedAgain === true);

      const planned = await smallPage.evaluate(() => {
        const links = [...document.querySelectorAll(".uno-rail__panel a")];
        const first = links.find((a) => a.getAttribute("aria-current") !== "page");
        return first === undefined
          ? null
          : { href: first.getAttribute("href"), label: first.getAttribute("aria-label") ?? first.textContent ?? "" };
      });
      check(
        "390px: the panel offers a destination other than this Page",
        planned !== null && planned.href !== startPath,
        JSON.stringify(planned),
      );

      if (planned !== null && planned.href !== startPath) {
        await smallPage.keyboard.press("Tab");
        const goingTo = await smallPage.evaluate(() => document.activeElement?.getAttribute?.("href") ?? null);
        check("390px: the first stop is the destination offered", goingTo === planned.href, `${goingTo} vs ${planned.href}`);

        await Promise.all([
          smallPage.waitForURL((url) => url.pathname === planned.href, { waitUntil: "load" }),
          smallPage.keyboard.press("Enter"),
        ]);
        const landedUrl = new URL(smallPage.url()).pathname;
        check(
          "390px: the destination is the Page that was chosen",
          landedUrl === planned.href,
          `${landedUrl} vs ${planned.href}`,
        );

        const arrival = await smallPage.evaluate(() => {
          const active = document.activeElement;
          const panel = document.querySelector(".uno-rail__panel");
          return {
            heading: document.querySelector("main#main h1")?.textContent?.trim() ?? null,
            disclosureOpen: document.querySelector("details.uno-rail__disclosure")?.open ?? null,
            focusInsidePanel: panel !== null && active !== null && panel.contains(active),
            lang: document.documentElement.lang,
          };
        });
        check("390px: following a destination dismisses the panel", arrival.disclosureOpen === false, String(arrival.disclosureOpen));
        // The landing is a real document for this destination: it has its own heading, not the Page the panel was opened on.
        check(
          "390px: the landed document is the destination's own Page",
          typeof arrival.heading === "string" && arrival.heading.length > 0,
          JSON.stringify(arrival),
        );
        check("390px: the landed document keeps the locale", arrival.lang === "en-001", String(arrival.lang));
        // Focus is not stranded inside a panel that no longer exists.
        check("390px: focus is not left inside the dismissed panel", arrival.focusInsidePanel === false, JSON.stringify(arrival));
      }
    }
    await small.close();

    // 5. Continuity: a desktop disclosure survives navigation and reload, and resizing in both directions does not lose it.
    const desktop = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await desktop.addCookies([{ name: "uno-nav", value: "sidebar", url: base() }]);
    const desktopPage = await desktop.newPage();
    await desktopPage.goto(`${base()}/en-001`, { waitUntil: "load" });
    const collapsed = await observe(desktopPage);
    check("1280px: the rail starts compact", collapsed.toggleExpanded === "false", String(collapsed.toggleExpanded));
    const compactWidth = collapsed.rail?.width ?? 0;
    // The shell this phase interacts with is asserted before it is interacted with. A selector that never appears is a statement about the document
    // that was served, so it is recorded as one, and the interactions are then skipped rather than burning 30s and discarding every assertion made
    // before this point.
    const togglePresent = await desktopPage.locator(".uno-rail__toggle-button").count();
    check("1280px: the served shell renders the rail toggle", togglePresent > 0, `${togglePresent} on ${desktopPage.url()}`);
    if (togglePresent > 0) {
      await desktopPage.locator(".uno-rail__toggle-button").click();
      await desktopPage.waitForLoadState("load");
      const expanded = await observe(desktopPage);
      check("1280px: the toggle submits and the rail expands", expanded.toggleExpanded === "true", String(expanded.toggleExpanded));
      check("1280px: expanding widens the rail", (expanded.rail?.width ?? 0) > compactWidth, `${compactWidth} -> ${expanded.rail?.width}`);
      await desktopPage.goto(`${base()}/en-001/about`, { waitUntil: "load" });
      const afterVisit = await observe(desktopPage);
      check("1280px: following a destination preserves the disclosure", afterVisit.toggleExpanded === "true", String(afterVisit.toggleExpanded));
      await desktopPage.reload({ waitUntil: "load" });
      const afterReload = await observe(desktopPage);
      check("1280px: a reload preserves the disclosure", afterReload.toggleExpanded === "true", String(afterReload.toggleExpanded));
      // The other direction, or the control would only be proven to latch one way.
      await desktopPage.locator(".uno-rail__toggle-button").click();
      await desktopPage.waitForLoadState("load");
      const collapsedAgain = await observe(desktopPage);
      check("1280px: the toggle collapses again", collapsedAgain.toggleExpanded === "false", String(collapsedAgain.toggleExpanded));
    }
    await desktopPage.goto(`${base()}/en-001/components`, { waitUntil: "load" });
    const afterCollapsedVisit = await observe(desktopPage);
    check(
      "1280px: following a destination preserves a collapsed rail",
      afterCollapsedVisit.toggleExpanded === "false",
      String(afterCollapsedVisit.toggleExpanded),
    );
    await desktopPage.reload({ waitUntil: "load" });
    const afterCollapsedReload = await observe(desktopPage);
    check(
      "1280px: a reload preserves a collapsed rail",
      afterCollapsedReload.toggleExpanded === "false",
      String(afterCollapsedReload.toggleExpanded),
    );
    // Back to expanded, so the resize steps below prove that the small band neither loses nor rewrites the choice.
    await desktopPage.locator(".uno-rail__toggle-button").click();
    await desktopPage.waitForLoadState("load");
    const expandedForResize = await observe(desktopPage);
    check("1280px: the rail expands again", expandedForResize.toggleExpanded === "true", String(expandedForResize.toggleExpanded));
    // Cross the band in both directions: the small band shows the strip and must not rewrite the choice, and coming back must restore it unchanged.
    await desktopPage.setViewportSize({ width: 390, height: 900 });
    await desktopPage.waitForTimeout(150);
    const atSmall = await observe(desktopPage);
    check("resizing to the small band keeps the Page usable", (atSmall.main?.width ?? 0) > atSmall.viewport.width * 0.5);
    check("resizing to the small band closes the transient panel", atSmall.disclosureOpen === false, String(atSmall.disclosureOpen));
    await desktopPage.setViewportSize({ width: 1280, height: 900 });
    await desktopPage.waitForTimeout(150);
    const backFromSmall = await observe(desktopPage);
    check("resizing back restores the visitor's disclosure", backFromSmall.toggleExpanded === "true", String(backFromSmall.toggleExpanded));
    await desktop.close();

    // 6. Composition switching, both ways, preserving everything it must not change.
    const switcher = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: "dark" });
    const switchPage = await switcher.newPage();
    await switchPage.goto(`${base()}/en-001/about`, { waitUntil: "load" });
    const before = await observe(switchPage);
    const beforeTheme = await switchPage.evaluate(() => document.documentElement.getAttribute("data-theme"));
    const beforeLayout = await switchPage.evaluate(() => document.documentElement.getAttribute("data-layout"));
    check("the Site-authored composition is the default", before.barVisible === true && before.railVisible === false);
    check("the composition control marks the active composition once", before.currentLinks === 1, String(before.currentLinks));
    await switchPage.locator('form[action="/uno-nav/sidebar/en-001/about"] button').click();
    await switchPage.waitForLoadState("load");
    const switched = await observe(switchPage);
    check("switching to the rail changes the composition", switched.railVisible === true && switched.barVisible === false);
    check("switching keeps the Page", switched.url === "/en-001/about", switched.url);
    check("switching keeps the locale", switched.lang === "en-001", switched.lang);
    const afterTheme = await switchPage.evaluate(() => document.documentElement.getAttribute("data-theme"));
    const afterLayout = await switchPage.evaluate(() => document.documentElement.getAttribute("data-layout"));
    check(
      "switching keeps the theme and the reading width",
      afterTheme === beforeTheme && afterLayout === beforeLayout,
      `${beforeTheme}/${beforeLayout} -> ${afterTheme}/${afterLayout}`,
    );
    await switchPage.locator('form[action="/uno-nav/bar/en-001/about"] button').click();
    await switchPage.waitForLoadState("load");
    const backToBar = await observe(switchPage);
    check("switching back restores the bar", backToBar.barVisible === true && backToBar.railVisible === false);
    await switcher.close();

    // 7. Degraded contexts: no script at all, and no stored preference.
    const noScript = await browser.newContext({ viewport: { width: 390, height: 800 }, javaScriptEnabled: false });
    await noScript.addCookies([{ name: "uno-nav", value: "sidebar", url: base() }]);
    const noScriptPage = await noScript.newPage();
    await noScriptPage.goto(`${base()}/en-001`, { waitUntil: "load" });
    const noScriptBody = await noScriptPage.content();
    check("no script: the Page is served", noScriptPage.url().endsWith("/en-001"), noScriptPage.url());
    check("no script: the navigation is in the document", noScriptBody.includes("uno-rail__list") || noScriptBody.includes("uno-nav__list"));
    check("no script: the panel is a native disclosure", noScriptBody.includes("uno-rail__disclosure"));
    await noScript.close();

    const noStore = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await noStore.addCookies([{ name: "uno-nav", value: "sidebar", url: base() }]);
    const noStorePage = await noStore.newPage();
    await noStorePage.goto(`${base()}/en-001`, { waitUntil: "load" });
    const noStoreSeen = await observe(noStorePage);
    check(
      "no stored preference: the compact rail is the deterministic default",
      noStoreSeen.toggleExpanded === "false",
      String(noStoreSeen.toggleExpanded),
    );
    await noStore.close();

    // 8. FOUR different enlargements, kept apart because they are four different claims. Naming one as another is the easiest lie available here.
    //
    //    (a) VIEWPORT REFLOW: a narrow window at 100% text - 320px. This is the WCAG 1.4.10 case and it must not scroll sideways at all.
    //    (b) EQUIVALENT VIEWPORT REFLOW AT ZOOM: desktop browser page zoom changes how many CSS pixels fill the window, so 200% in a 1280px window is a
    //        640px layout viewport and 400% is 320px. That equivalence is what a reader pressing Ctrl-+ experiences, so it is measured directly at each
    //        factor instead of being inferred from a different mechanism.
    //    (c) CSS ELEMENT ZOOM: the page property zoom, which multiplies the layout box and re-lays the document out inside the same window. It is NOT
    //        browser zoom, and the two were reported as one here until this correction.
    //    (d) VISUAL VIEWPORT SCALING: CDP setPageScaleFactor, the pinch scale. It must not re-lay out anything at all.
    //
    //    Plus (e) an enlarged root: a 64px root at 320px, the page own text scaling with the window unchanged. No criterion requires that to be
    //    overflow-free, and after the flex-basis and inset corrections it is overflow-free anyway, so it is asserted rather than disclosed.

    // (b) Equivalent viewport reflow, at the three factors a desktop reader can ask for.
    for (const mode of ["sidebar", "bar"]) {
      for (const zoom of [1, 2, 4]) {
        const layoutWidth = Math.round(1280 / zoom);
        const reflowed = await browser.newContext({ viewport: { width: layoutWidth, height: 900 }, deviceScaleFactor: zoom });
        await reflowed.addCookies([{ name: "uno-nav", value: mode, url: base() }]);
        const page = await reflowed.newPage();
        await page.goto(`${base()}/en-001`, { waitUntil: "load" });
        const seen = await page.evaluate(OBSERVE);
        check(
          `equivalent reflow ${zoom * 100}% ${mode}: no sideways scrolling`,
          seen.overflow <= 1,
          `${seen.overflow}px at a ${layoutWidth}px layout viewport`,
        );
        report.cells.push({ tag: `equivalent reflow ${zoom * 100}% ${mode}`, zoom, ...seen });
        await page.screenshot({ path: resolve(OUT, `reflow-${zoom * 100}-${mode}.png`) });
        await reflowed.close();
      }
    }

    for (const mode of ["sidebar", "bar"]) {
      const reflow = await browser.newContext({ viewport: { width: 320, height: 900 } });
      await reflow.addCookies([{ name: "uno-nav", value: mode, url: base() }]);
      const page = await reflow.newPage();
      await page.goto(`${base()}/en-001`, { waitUntil: "load" });
      const seen = await page.evaluate(OBSERVE);
      check(`viewport reflow 320px ${mode}: no sideways scrolling`, seen.overflow <= 1, `${seen.overflow}px`);
      check(
        `viewport reflow 320px ${mode}: every standalone target is at least 24px`,
        seen.underTwentyFour === 0,
        `${seen.underTwentyFour} under 24px, smallest ${seen.smallestTarget}px`,
      );
      report.cells.push({ tag: `viewport reflow 320px ${mode}`, ...seen });
      await page.screenshot({ path: resolve(OUT, `reflow-320-${mode}.png`) });
      await reflow.close();
    }

    for (const mode of ["sidebar", "bar"]) {
      const zoomed = await browser.newContext({ viewport: { width: 640, height: 900 } });
      await zoomed.addCookies([{ name: "uno-nav", value: mode, url: base() }]);
      const page = await zoomed.newPage();
      await page.goto(`${base()}/en-001`, { waitUntil: "load" });
      const before = await page.evaluate(OBSERVE);
      // CSS `zoom` multiplies the element's layout box, so the page re-lays out against a narrower layout width. It is NOT browser zoom, and naming it
      // browser zoom is how a report ends up claiming a reflow result it never measured.
      await page.evaluate(() => {
        document.documentElement.style.zoom = "2";
      });
      await page.waitForTimeout(150);
      const seen = await page.evaluate(OBSERVE);
      check(`css zoom 200% ${mode}: no sideways scrolling`, seen.overflow <= 1, `${seen.overflow}px at ${seen.viewport.width}`);
      // The mechanism, named: an element zoom re-lays the document out and does not scale the visual viewport.
      check(`css zoom 200% ${mode}: the visual viewport is not scaled, so this is not browser zoom`, seen.visualScale === 1, String(seen.visualScale));
      report.lines.push(
        `  note css zoom 200% ${mode}: document ${before.documentHeight}px -> ${seen.documentHeight}px, visual scale ${seen.visualScale}`,
      );
      report.cells.push({ tag: `css zoom 200% ${mode}`, ...seen });
      await page.screenshot({ path: resolve(OUT, `css-zoom-200-${mode}.png`) });
      await zoomed.close();
    }

    // Browser zoom is a different mechanism with a different obligation: it scales the visual viewport and must not re-lay out anything, so the layout width
    // has to be *identical* afterwards and the visual scale has to be the factor asked for.
    for (const mode of ["sidebar", "bar"]) {
      const zoomed = await browser.newContext({ viewport: { width: 320, height: 900 } });
      await zoomed.addCookies([{ name: "uno-nav", value: mode, url: base() }]);
      const page = await zoomed.newPage();
      await page.goto(`${base()}/en-001`, { waitUntil: "load" });
      const before = await page.evaluate(OBSERVE);
      const cdp = await zoomed.newCDPSession(page);
      await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 });
      await page.waitForTimeout(150);
      const seen = await page.evaluate(OBSERVE);
      const scale = await page.evaluate(() => window.visualViewport?.scale ?? null);
      check(`visual viewport scale 200% ${mode}: the visual viewport is scaled`, scale === 2, String(scale));
      check(
        `visual viewport scale 200% ${mode}: the layout is unchanged, as a visual scale must leave it`,
        seen.layoutWidth === before.layoutWidth,
        `${before.layoutWidth} -> ${seen.layoutWidth}`,
      );
      check(`visual viewport scale 200% ${mode}: no sideways scrolling`, seen.overflow <= 1, `${seen.overflow}px`);
      report.cells.push({ tag: `visual viewport scale 200% ${mode}`, ...seen, visualScale: scale });
      // The screenshot is taken while the scale is applied: a picture of the reset state would evidence nothing.
      await page.screenshot({ path: resolve(OUT, `visual-scale-200-${mode}.png`) });
      await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 });
      await zoomed.close();
    }

    for (const mode of ["sidebar", "bar"]) {
      const enlarged = await browser.newContext({ viewport: { width: 320, height: 900 } });
      await enlarged.addCookies([{ name: "uno-nav", value: mode, url: base() }]);
      const page = await enlarged.newPage();
      await page.goto(`${base()}/en-001`, { waitUntil: "load" });
      await page.addStyleTag({ content: "html { font-size: 64px !important; }" });
      await page.waitForTimeout(150);
      const seen = await page.evaluate(OBSERVE);
      // A ceiling, enforced: the shell is bounded, and the bound is where it is, not where it started (432px before this operation, 365px after the
      // statistic grid, 381px/333px when the panel and the grid were fixed). A regression beyond it fails the run.
      check(`enlarged root ${mode}: no sideways scrolling`, seen.overflow <= 1, `${seen.overflow}px`);
      report.lines.push(`  note enlarged root 64px ${mode}: ${seen.overflow}px`);
      report.cells.push({ tag: `enlarged root 64px ${mode}`, ...seen, residual: `${seen.overflow}px` });
      await page.screenshot({ path: resolve(OUT, `enlarged-root-64px-${mode}.png`) });
      await enlarged.close();
    }

    // 9. Stress a real Site produces: a label longer than the column, two destinations that read the same, the panel open while the window changes, and
    //    the panel's own focus behaviour. These are the cases a shell meets with content it did not author.
    for (const mode of ["sidebar", "bar"]) {
      const stress = await browser.newContext({ viewport: { width: 320, height: 900 } });
      await stress.addCookies([{ name: "uno-nav", value: mode, url: base() }]);
      const page = await stress.newPage();
      await page.goto(`${base()}/en-001`, { waitUntil: "load" });

      // The floor has to be the same on every host, and hosts choose different fallback fonts. A monospace fallback has the tightest line metrics of the
      // families a machine is likely to pick, which is why the first version of this rule passed on one host at 25px and failed on another at 23px. The
      // assertion is made against that hostile case, so a regression fails here rather than in a hosted job nobody runs locally.
      await page.addStyleTag({ content: "html { font-family: monospace !important; }" });
      await page.waitForTimeout(150);
      const tightFont = await page.evaluate(OBSERVE);
      check(
        `target floor ${mode}: holds under a monospace fallback`,
        tightFont.underTwentyFour === 0,
        `smallest ${tightFont.smallestTarget}px`,
      );
      await page.evaluate(() => {
        for (const sheet of document.querySelectorAll("style")) if (/monospace/u.test(sheet.textContent ?? "")) sheet.remove();
      });
      await page.waitForTimeout(120);

      // A long label: one unbreakable token. A navigation that trusts its content pushes the whole document sideways here.
      await page.evaluate(() => {
        const link = document.querySelector(".uno-nav a, .uno-rail a");
        if (link !== null) link.textContent = "Dokumentationsverwaltungsangelegenheiten";
      });
      await page.waitForTimeout(120);
      const longLabel = await page.evaluate(OBSERVE);
      check(`long label ${mode}: no sideways scrolling`, longLabel.overflow <= 1, `${longLabel.overflow}px`);
      check(
        `long label ${mode}: the target is still at least 24px`,
        longLabel.underTwentyFour === 0,
        `smallest ${longLabel.smallestTarget}px`,
      );
      await page.screenshot({ path: resolve(OUT, `stress-long-label-${mode}.png`) });

      // Duplicate labels: two destinations reading the same. The shell cannot rename them, but it must still say which one is the Page in view, and both
      // must remain reachable. Only *visible* links count: a composition renders its navigation on more than one surface, and counting a closed surface's
      // aria-current would report a duplicate that no reader can encounter.
      const duplicatePage = await stress.newPage();
      await duplicatePage.setViewportSize({ width: 390, height: 900 });
      await duplicatePage.goto(`${base()}/en-001`, { waitUntil: "load" });
      await duplicatePage.evaluate(() => {
        const summary = document.querySelector(".uno-nav details summary, details.uno-nav__disclosure summary");
        if (summary !== null && summary.parentElement !== null && !summary.parentElement.open) summary.click();
      });
      await duplicatePage.waitForTimeout(150);
      const duplicate = await duplicatePage.evaluate(() => {
        const visible = [...document.querySelectorAll("nav a[href]")].filter((el) => el.getClientRects().length > 0);
        if (visible.length < 2) return { enough: false, visible: visible.length };
        visible[1].textContent = visible[0].textContent;
        const seen = (el) => (el.getAttribute("aria-label") ?? el.textContent ?? "").trim();
        const focusOne = (el) => {
          el.focus();
          return document.activeElement === el;
        };
        return {
          enough: true,
          visible: visible.length,
          first: focusOne(visible[0]),
          second: focusOne(visible[1]),
          sameLabel: seen(visible[0]) === seen(visible[1]),
          current: visible.filter((el) => el.getAttribute("aria-current") === "page").length,
        };
      });
      check(`duplicate labels ${mode}: the case was reachable at all`, duplicate.enough === true, JSON.stringify(duplicate));
      check(
        `duplicate labels ${mode}: both destinations stay reachable`,
        duplicate.first === true && duplicate.second === true,
        JSON.stringify(duplicate),
      );
      check(`duplicate labels ${mode}: exactly one visible destination is the Page in view`, duplicate.current === 1, String(duplicate.current));
      await duplicatePage.close();

      // The panel open while the window changes size in both directions.
      await page.evaluate(() => {
        const summary = document.querySelector(".uno-nav details summary, details.uno-nav__disclosure summary");
        if (summary !== null) summary.click();
      });
      await page.waitForTimeout(120);
      for (const width of [320, 767, 1024, 390]) {
        await page.setViewportSize({ width, height: 900 });
        await page.waitForTimeout(120);
        const swept = await page.evaluate(OBSERVE);
        check(`panel open at ${width}px ${mode}: no sideways scrolling`, swept.overflow <= 1, `${swept.overflow}px`);
      }

      // A disclosure, not a dialog: it must not claim modality and it must not take the document's scrolling away. Asserting this is what distinguishes the
      // pattern from an overlay that traps a reader who then cannot reach the rest of the Page.
      const disclosure = await page.evaluate(() => {
        const panel = document.querySelector(".uno-nav details, details.uno-nav__disclosure");
        const root = getComputedStyle(document.body);
        return {
          present: panel !== null,
          modal: panel === null ? null : panel.getAttribute("aria-modal"),
          role: panel === null ? null : panel.getAttribute("role"),
          bodyOverflow: root.overflow,
        };
      });
      check(`panel ${mode}: declared as a disclosure, not a modal dialog`, disclosure.modal === null && disclosure.role !== "dialog", JSON.stringify(disclosure));
      check(`panel ${mode}: does not take the document's scrolling away`, disclosure.bodyOverflow === "visible", disclosure.bodyOverflow);
      await page.screenshot({ path: resolve(OUT, `stress-panel-open-${mode}.png`) });
      await stress.close();
    }

    // 10. `S1`/`S2`: the sidebar refinement. A drawn destination in both states, one painted surface from the header to the footer, and a region
    //     that stays in reach at the top, the middle and the footer of the Page — on either side of the band, on a long Page and a short one, and
    //     in both colour schemes. Every observation is judged by `judgeRailSurface`, the same function the three injected faults below must fail.
    for (const [path, kind] of [["/en-001", "long Page"], ["/en-001/about", "short Page"]]) {
      for (const width of [320, 390, 768, 1280]) {
        for (const state of ["compact", "expanded"]) {
          const context = await browser.newContext({ viewport: { width, height: 900 } });
          await context.addCookies([
            { name: "uno-nav", value: "sidebar", url: base() },
            { name: "uno-rail", value: state, url: base() },
          ]);
          const page = await context.newPage();
          await page.goto(`${base()}${path}`, { waitUntil: "load" });
          const narrow = width < SMALL_BAND;
          const expectsLabels = !narrow && state === "expanded";
          const tag = `rail refinement ${kind} ${width}px ${state}`;
          const atRest = await page.evaluate(OBSERVE);
          const verdict = judgeRailSurface(atRest, { labels: expectsLabels });
          check(`${tag}: one surface and drawn destinations`, verdict.ok, JSON.stringify(verdict.reasons));
          check(
            `${tag}: the surface begins at the header and reaches the footer`,
            verdict.reasons.every((reason) => reason !== "NOT_FROM_HEADER" && reason !== "NOT_TO_FOOTER"),
            JSON.stringify({ rail: atRest.rail, header: atRest.header, footer: atRest.footer }),
          );
          check(
            `${tag}: the destinations are distinguishable drawings`,
            new Set(atRest.railDestinations.map((destination) => destination.geometry)).size === atRest.railDestinations.length,
            `${new Set(atRest.railDestinations.map((destination) => destination.geometry)).size}/${atRest.railDestinations.length}`,
          );
          if (narrow) {
            // The strip's own disclosure control carries the current destination's drawing, never a letter.
            check(`${tag}: the disclosure control shows a drawing`, atRest.summaryGlyph === true);
            report.lines.push(`  note ${tag}: fixed strip ${atRest.rail?.height}px tall for a ${atRest.viewport.height}px window`);
          } else {
            // The surface is in flow, so it must also survive scrolling: the reachable region follows the reader all the way to the footer.
            for (const [where, fraction] of [["top", 0], ["middle", 0.5], ["footer", 1]]) {
              await page.evaluate(
                (ratio) => window.scrollTo(0, Math.round((document.documentElement.scrollHeight - window.innerHeight) * ratio)),
                fraction,
              );
              await page.waitForTimeout(150);
              const seen = await page.evaluate(OBSERVE);
              const judged = judgeRailSurface(seen, { labels: expectsLabels });
              check(`${tag} at the ${where}: the judgements still hold`, judged.ok, JSON.stringify(judged.reasons));
              check(
                `${tag} at the ${where}: the reachable region is on screen`,
                (seen.railInner?.top ?? -1) >= -1 && (seen.railInner?.bottom ?? Number.MAX_SAFE_INTEGER) <= seen.viewport.height + 1,
                JSON.stringify({ inner: seen.railInner, viewport: seen.viewport }),
              );
              // The painted surface still meets the footer: it is the Page's height, not the window's.
              check(
                `${tag} at the ${where}: the surface still meets the footer`,
                (seen.rail?.bottom ?? 0) >= (seen.footer?.top ?? Number.MAX_SAFE_INTEGER) - 1,
                JSON.stringify({ rail: seen.rail, footer: seen.footer }),
              );
            }
            const shortPage = await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 2);
            if (shortPage) {
              await page.evaluate(() => window.scrollTo(0, 0));
              await page.waitForTimeout(120);
              const seen = await page.evaluate(OBSERVE);
              // A Page shorter than the window is still a whole window: the frame keeps its minimum height, the footer closes it, and the
              // rail's surface therefore runs to the footer rather than stopping in the middle of empty space.
              check(
                `${tag}: on a short Page the frame still fills the window and the surface meets its footer`,
                (seen.footer?.bottom ?? 0) >= seen.viewport.height - 1 && (seen.rail?.bottom ?? 0) >= (seen.footer?.top ?? Number.MAX_SAFE_INTEGER) - 1,
                JSON.stringify({ rail: seen.rail, footer: seen.footer, viewport: seen.viewport }),
              );
            }
          }
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.screenshot({
            path: resolve(OUT, `rail-refinement-${kind.replace(/\s/gu, "-")}-${width}-${state}.png`),
          });
          report.cells.push({ tag, ...atRest, verdict: verdict.reasons });
          await context.close();
        }
      }
    }


    // Both colour schemes: the surface paints its own background and the drawings inherit a real colour, so neither presentation depends on a
    // light Page behind it.
    for (const scheme of ["light", "dark"]) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: scheme });
      await context.addCookies([{ name: "uno-nav", value: "sidebar", url: base() }]);
      const page = await context.newPage();
      await page.goto(`${base()}/en-001`, { waitUntil: "load" });
      const paint = await page.evaluate(() => {
        const rail = document.querySelector("nav.uno-rail");
        const icon = document.querySelector(".uno-rail__list .uno-nav__icon");
        if (rail === null || icon === null) return null;
        const railStyle = getComputedStyle(rail);
        const iconStyle = getComputedStyle(icon);
        const box = icon.getBoundingClientRect();
        return {
          background: railStyle.backgroundColor,
          border: railStyle.borderInlineEndColor,
          stroke: iconStyle.stroke,
          width: Math.round(box.width),
          height: Math.round(box.height),
        };
      });
      check(
        `rail ${scheme}: the surface paints its own background and border`,
        paint !== null && paint.background !== "rgba(0, 0, 0, 0)" && paint.border !== "rgba(0, 0, 0, 0)",
        JSON.stringify(paint),
      );
      check(
        `rail ${scheme}: the drawings have a real colour and a real size`,
        paint !== null && paint.stroke !== "none" && paint.stroke !== "rgba(0, 0, 0, 0)" && paint.width >= 12 && paint.height >= 12,
        JSON.stringify(paint),
      );
      await page.screenshot({ path: resolve(OUT, `rail-scheme-${scheme}.png`) });
      report.cells.push({ tag: `rail scheme ${scheme}`, paint });
      await context.close();
    }

    // The remaining `S2` conditions, each measured rather than asserted from a class name: enlarged text, a short viewport, a resize across the
    // band, and a navigation longer than the rail. Each is judged by the same `judgeRailSurface`.
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await context.addCookies([
        { name: "uno-nav", value: "sidebar", url: base() },
        { name: "uno-rail", value: "expanded", url: base() },
      ]);
      const page = await context.newPage();
      await page.goto(`${base()}/en-001`, { waitUntil: "load" });

      // 200% root text: the drawings scale with the rail, the surface still spans the Page, and nothing scrolls sideways.
      await page.addStyleTag({ content: "html { font-size: 32px !important; }" });
      await page.waitForTimeout(150);
      const enlarged = await page.evaluate(OBSERVE);
      const enlargedVerdict = judgeRailSurface(enlarged, { labels: true });
      check("rail enlarged text: the surface and its drawn, labelled destinations hold", enlargedVerdict.ok, JSON.stringify(enlargedVerdict.reasons));
      check("rail enlarged text: the drawings keep their size", enlarged.railDestinations.every((destination) => destination.icon === true));
      check("rail enlarged text: no sideways scrolling", enlarged.overflow <= 1, `${enlarged.overflow}px`);

      // A short viewport: the reachable region is bounded by the window, not by the Page, and the surface still meets the footer.
      await page.setViewportSize({ width: 1280, height: 520 });
      await page.evaluate(() => document.documentElement.style.fontSize = "");
      await page.waitForTimeout(150);
      const shortViewport = await page.evaluate(OBSERVE);
      const shortVerdict = judgeRailSurface(shortViewport, { labels: true });
      check("rail short viewport: the surface and destinations hold at 1280x520", shortVerdict.ok, JSON.stringify(shortVerdict.reasons));
      check(
        "rail short viewport: the reachable region fits the window",
        (shortViewport.railInner?.height ?? 0) <= shortViewport.viewport.height,
        JSON.stringify({ inner: shortViewport.railInner, viewport: shortViewport.viewport }),
      );

      // A resize across the band and back: one rail, the same destinations, the surface continuous on both sides.
      await page.setViewportSize({ width: 390, height: 900 });
      await page.waitForTimeout(150);
      const atStrip = await page.evaluate(OBSERVE);
      check("rail resize: the strip is fixed and drawn at 390px", atStrip.railPosition === "fixed" && atStrip.railDestinations.every((destination) => destination.icon === true), String(atStrip.railPosition));
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.waitForTimeout(150);
      const backInFlow = await page.evaluate(OBSERVE);
      const backVerdict = judgeRailSurface(backInFlow, { labels: true });
      check("rail resize: returning to 1280px restores the continuous in-flow rail", backVerdict.ok, JSON.stringify(backVerdict.reasons));

      // A navigation longer than the rail: the list scrolls inside its own bounded region, the Page does not, and the surface is unbroken.
      const longNav = await page.evaluate(() => {
        const list = document.querySelector(".uno-rail__list");
        if (list === null) return false;
        for (let index = 0; index < 14; index += 1) list.append(list.children[0].cloneNode(true));
        return true;
      });
      await page.waitForTimeout(120);
      const longSeen = await page.evaluate(OBSERVE);
      const longVerdict = judgeRailSurface(longSeen, { labels: true });
      check("rail long navigation: the surface stays continuous and every destination is drawn", longNav === true && longVerdict.ok, JSON.stringify(longVerdict.reasons));
      check("rail long navigation: the document does not gain a sideways scroll", longSeen.overflow <= 1, `${longSeen.overflow}px`);
      check(
        "rail long navigation: the list scrolls inside its own region",
        await page.evaluate(() => {
          const list = document.querySelector(".uno-rail__list");
          if (list === null) return false;
          const style = getComputedStyle(list);
          return list.scrollHeight > list.clientHeight && style.overflowBlock === "auto";
        }),
      );
      await page.screenshot({ path: resolve(OUT, "rail-long-navigation.png") });
      report.cells.push({ tag: "rail long navigation", ...longSeen, verdict: longVerdict.reasons });
      await context.close();
    }


    // `S1`/`S2` negative controls. Each fault is injected into a live document AFTER the passing observation, and the rail is judged by the same
    // `judgeRailSurface` that passed it, so what is demonstrated is discrimination rather than an assertion written to agree with itself.
    for (const control of [
      {
        name: "a rail truncated halfway down the Page",
        expected: "NOT_TO_FOOTER",
        state: "compact",
        fault: () => {
          const rail = document.querySelector("nav.uno-rail");
          if (!(rail instanceof HTMLElement)) return false;
          rail.style.minBlockSize = "0";
          rail.style.blockSize = "320px";
          rail.style.maxBlockSize = "320px";
          return true;
        },
      },
      {
        name: "a compact rail that shows its label",
        expected: "VISIBLE_LABEL",
        state: "compact",
        fault: () => {
          const labels = [...document.querySelectorAll(".uno-nav__label")];
          if (labels.length === 0) return false;
          for (const label of labels) {
            if (label instanceof HTMLElement) label.style.display = "inline";
          }
          return true;
        },
      },
      {
        name: "an expanded rail with no drawing",
        expected: "MISSING_ICON",
        state: "expanded",
        fault: () => {
          const icons = [...document.querySelectorAll("nav.uno-rail .uno-nav__icon")];
          if (icons.length === 0) return false;
          for (const icon of icons) icon.remove();
          return true;
        },
      },
    ]) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await context.addCookies([
        { name: "uno-nav", value: "sidebar", url: base() },
        { name: "uno-rail", value: control.state, url: base() },
      ]);
      const page = await context.newPage();
      await page.goto(`${base()}/en-001`, { waitUntil: "load" });
      const labels = control.state === "expanded";
      const before = await page.evaluate(OBSERVE);
      const passing = judgeRailSurface(before, { labels });
      check(`negative control: the undisrupted rail passes before ${control.expected}`, passing.ok, JSON.stringify(passing.reasons));
      const injected = await page.evaluate(control.fault);
      await page.waitForTimeout(120);
      const after = await page.evaluate(OBSERVE);
      const failing = judgeRailSurface(after, { labels });
      check(
        `negative control: ${control.name} fails the same judgement as ${control.expected}`,
        injected === true && failing.ok === false && failing.reasons.includes(control.expected),
        JSON.stringify({ injected, reasons: failing.reasons }),
      );
      report.cells.push({ tag: `negative control rail: ${control.name}`, expected: control.expected, reasons: failing.reasons });
      await context.close();
    }


    writeFileSync(resolve(OUT, "matrix.json"), JSON.stringify({ width: report.cells }, null, 2), "utf8");
    writeFileSync(resolve(OUT, "summary.txt"), `${report.lines.join("\n")}\n`, "utf8");
    process.stdout.write(`\n${report.lines.join("\n")}\n`);
    process.stdout.write(`\nverify-ux-responsive: ${report.passed} passed, ${report.failed} failed, ${report.cells.length} cells\n`);
    return report.failed === 0 ? 0 : 1;
  } finally {
    await browser.close();
    server.stop();
  }
}

process.exitCode = await main().catch((error) => {
  // A hard failure — a selector that never appears, a navigation that dies — must never discard the assertions already made. It becomes one recorded
  // failure and the report still prints, so the evidence of what did work survives alongside the reason the run stopped.
  report.failed += 1;
  report.lines.push(`  FAIL the run ended before the matrix completed - ${String(error?.message ?? error).split("\n")[0]}`);
  process.stdout.write(`\n${report.lines.join("\n")}\n`);
  process.stdout.write(`\nverify-ux-responsive: ${report.passed} passed, ${report.failed} failed, ${report.cells.length} cells\n`);
  return 1;
});
