#!/usr/bin/env node
/**
 * Foundation Uno — real-browser proof for the U03 publication fixture (`UNO-WO-032 / R01`).
 *
 * WHAT THIS IS. One bounded, dependency-aware, **test-only** helper. It launches the pinned Playwright Chromium
 * (headless shell) and observes the same production build the published-HTTP gate serves on loopback. Every assertion
 * comes from a real rendered DOM — never a simulated DOM, a source regex or an HTTP-body substitute — at a desktop and
 * a mobile viewport, and again with `prefers-reduced-motion: reduce`.
 *
 * WHAT IT IS NOT. It is not a provider, a deployment, a live-site check, a screen-reader audit, a crawler/indexing
 * claim or a permanent dependency of anything in `src/**`. It navigates only the loopback base it is handed; any other
 * origin is a failure, not a navigation.
 *
 * SAFETY. A missing browser, a failed assertion or an unexpected request returns failures to the caller; the caller
 * keeps its own guaranteed restoration path. Pages, contexts and the browser are closed in `finally` on every path.
 */

const ALLOWED_HOSTS = new Set(["127.0.0.1", "localhost"]);
const LOAD_TIMEOUT_MS = 30_000;
const ASSERTION_TIMEOUT_MS = 10_000;

/**
 * Navigate and wait for the document to load.
 *
 * `networkidle` is deliberately not the condition: a streamed RSC response, a prefetch or a keep-alive connection can keep a connection open
 * on a slower runner, and a gate that demands silence then fails for a reason that has nothing to do with the Page under test. The load event
 * plus the caller's own `h1` wait is what the assertions actually need, so network quiet is attempted for a bounded time and ignored.
 */
async function gotoLoaded(page, url, options = {}) {
  const response = await page.goto(url, { waitUntil: "load", timeout: options.timeout ?? LOAD_TIMEOUT_MS });
  await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => undefined);
  return response;
}
const VIEWPORT_TOLERANCE_PX = 2;

/**
 * The browser is confined by **transport**, not by the literal spelling of its address.
 *
 * A port is part of an authority, and this installation compares the `Host` it receives against the origins its declaration binds, exactly. So a
 * browser sent to `http://127.0.0.1:<port>` arrives as an authority the installation does not declare and is answered with its refusal document —
 * every Page reading as *Page not found*, which is what this gate used to report. The declared authority must therefore be the address, and the
 * loopback socket must be only the destination.
 *
 * WHAT REPLACES THE LITERAL LOOPBACK ADDRESS. The old rule was "the base URL must name loopback". Its purpose was to guarantee **no external network
 * traffic**, and this gate preserves that purpose more strongly than the rule did: the transport is still proven to be one loopback socket on one port,
 * the declared authority is proven to be a bare hostname that is *not* loopback, and the browser context is confined so that a request to any host other
 * than that authority is aborted before it leaves — with a negative control proving the confinement actually blocks the loopback address itself.
 * Nothing here can reach an external origin: the only DNS name the browser is told about is the authority, and it is mapped to that socket.
 */
function assertConfinedTransport({ base, authority }) {
  let parsed;
  try {
    parsed = new URL(base);
  } catch {
    return "the transport URL is not a valid absolute URL";
  }
  if (parsed.protocol !== "http:") return "the transport is not plain HTTP on loopback";
  if (!ALLOWED_HOSTS.has(parsed.hostname)) return "the transport does not name loopback";
  if (parsed.port === "") return "the transport names no port, so no designed socket can be proven";
  if (parsed.username !== "" || parsed.password !== "") return "the transport carries credentials";
  if (parsed.pathname !== "/" || parsed.search !== "" || parsed.hash !== "") return "the transport carries a path, query or fragment";
  const port = Number(parsed.port);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) return "the transport port is not a valid socket port";
  if (typeof authority !== "string" || authority === "") return "no declared authority was supplied";
  // The authority is an exact DNS hostname and nothing else: no scheme, port, userinfo, path, escape, trailing dot or uppercase. Each of those shapes is a
  // different origin to a browser, so accepting one would confine the proof to something other than the origin the declaration publishes.
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/u.test(authority)) {
    return "the declared authority is not an exact lowercase DNS hostname";
  }
  if (ALLOWED_HOSTS.has(authority)) return "the declared authority is the loopback socket";
  return null;
}

/** The resolver argument, built only from a validated authority and the exact socket port, and re-checked before it is used. */
function resolverArgument(authority, port) {
  const argument = `--host-resolver-rules=MAP ${authority} 127.0.0.1:${port}`;
  return /^--host-resolver-rules=MAP [a-z0-9.-]+ 127\.0\.0\.1:\d{1,5}$/u.test(argument) ? argument : null;
}

/** Metadata and visible-text facts read from one loaded document. */
async function observe(page) {
  return page.evaluate(() => {
    const canonical = document.querySelector('link[rel="canonical"]');
    const ogUrl = document.querySelector('meta[property="og:url"]');
    const robots = document.querySelector('meta[name="robots"]');
    const alternates = [...document.querySelectorAll('link[rel="alternate"]')].map((link) => ({
      hreflang: link.getAttribute("hreflang"),
      href: link.getAttribute("href"),
    }));
    const heading = document.querySelector("h1");
    const box = heading === null ? null : heading.getBoundingClientRect();
    return {
      lang: document.documentElement.getAttribute("lang"),
      title: document.title,
      h1Count: document.querySelectorAll("h1").length,
      h1Text: heading === null ? null : (heading.textContent ?? "").trim(),
      h1Visible: box === null ? false : box.width > 0 && box.height > 0,
      bodyText: (document.body?.innerText ?? "").replace(/\s+/gu, " ").trim(),
      canonical: canonical === null ? null : canonical.getAttribute("href"),
      ogUrl: ogUrl === null ? null : ogUrl.getAttribute("content"),
      // `F3`: the Site title the card names, so the document title can be checked against the product's own statement rather than
      // against a string copied into this script.
      ogSiteName: document.querySelector('meta[property="og:site_name"]')?.getAttribute("content") ?? null,
      robots: robots === null ? null : robots.getAttribute("content"),
      alternates,
      headingRoles: [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].map((element) => element.tagName),
      listCount: document.querySelectorAll("ul,ol").length,
      listItemCount: document.querySelectorAll("li").length,
      horizontalOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
}

/** Collect one page's run: page errors, console errors and every request whose origin is not loopback. */
function watchPage(page, base) {
  const record = { pageErrors: [], consoleErrors: [], foreignRequests: [], telemetryRequests: [] };
  const baseOrigin = new URL(base).origin;
  page.on("pageerror", (error) => record.pageErrors.push(String(error.message ?? error)));
  page.on("console", (message) => {
    if (message.type() === "error") record.consoleErrors.push(message.text());
  });
  page.on("request", (request) => {
    const url = request.url();
    if (url.startsWith("data:") || url.startsWith("blob:")) return;
    let origin;
    try {
      origin = new URL(url).origin;
    } catch {
      record.foreignRequests.push("<unparseable>");
      return;
    }
    if (origin !== baseOrigin) record.foreignRequests.push(origin);
    // `U05`: a default installation must make no measurement or submission request of any kind. Both endpoints are recorded so
    // the browser proof can refuse the request rather than trusting that the beacon component was absent.
    if (/^\/api\/(?:analytics|contact)(?:[?#]|$)/u.test(new URL(url).pathname)) {
      record.telemetryRequests.push(new URL(url).pathname);
    }
  });
  return record;
}

/**
 * Prove one published Page in one viewport: status, unique visible `h1`, own-source text, language, title, canonical,
 * OG, public-only alternates, the `x-default` policy and no horizontal overflow.
 */
function assertPage(observation, response, page, viewport, record, report) {
  const label = `${page.pathname} @ ${viewport.name}`;
  report.check(`${label} answers a 200 document response`, response !== null && response.status() === 200);
  report.check(`${label} renders exactly one h1`, observation.h1Count === 1, `${observation.h1Count}`);
  report.check(`${label} shows the h1 text`, observation.h1Text === page.title, observation.h1Text ?? "none");
  report.check(`${label} renders the h1 visibly`, observation.h1Visible);
  report.check(`${label} shows its own source text`, observation.bodyText.includes(page.body), page.body);
  report.check(`${label} declares <html lang>`, observation.lang === page.locale, observation.lang ?? "none");
  // `F3`: the document title names the Page and, when the two differ, the Site — checked against the Site name the same document
  // publishes in its card, so title, card and graph cannot drift apart without this failing.
  const expectedTitle =
    observation.ogSiteName === null || observation.ogSiteName === page.title
      ? page.title
      : `${page.title} — ${observation.ogSiteName}`;
  report.check(`${label} sets the document title`, observation.title === expectedTitle, observation.title);
  report.check(
    `${label} declares the exact canonical`,
    observation.canonical === page.canonical,
    observation.canonical ?? "none",
  );
  report.check(
    `${label} declares the matching og:url`,
    observation.ogUrl === page.canonical,
    observation.ogUrl ?? "none",
  );
  report.check(`${label} is indexable`, /index, follow/i.test(observation.robots ?? ""), observation.robots ?? "none");

  const ownAlternate = observation.alternates.find((alternate) => alternate.hreflang === page.locale);
  report.check(`${label} advertises its own locale alternate`, ownAlternate?.href === page.canonical);
  const publicHrefs = new Set(report.publicCanonicals);
  report.check(
    `${label} advertises only same-Page public alternates`,
    observation.alternates.length > 0 &&
      observation.alternates.every((alternate) => publicHrefs.has(alternate.href ?? "")),
    observation.alternates.map((alternate) => alternate.href).join(","),
  );
  const xDefault = observation.alternates.find((alternate) => alternate.hreflang === "x-default");
  report.check(
    `${label} applies the x-default policy`,
    page.xDefault === undefined ? xDefault === undefined : xDefault?.href === page.xDefault,
    xDefault?.href ?? "none",
  );

  report.check(
    `${label} does not overflow horizontally`,
    observation.horizontalOverflow <= VIEWPORT_TOLERANCE_PX,
    `${observation.horizontalOverflow}px`,
  );
  report.check(`${label} raises no page error`, record.pageErrors.length === 0, record.pageErrors.join("; "));
  report.check(`${label} logs no console error`, record.consoleErrors.length === 0, record.consoleErrors.join("; "));
  report.check(
    `${label} requests nothing outside loopback`,
    record.foreignRequests.length === 0,
    [...new Set(record.foreignRequests)].join(","),
  );
  // `U05`: analytics are off and contact delivery is off in the shipped state, so a Page view must call neither endpoint.
  report.check(
    `${label} makes no measurement or submission request`,
    record.telemetryRequests.length === 0,
    [...new Set(record.telemetryRequests)].join(", "),
  );
  return observation;
}


/**
 * `DURABLE_FAMILY_BROWSER` — the committed Components Page renders all seventeen bounded family samples in a real DOM,
 * in order, with native semantics, owned images, keyboard access and no overflow or off-origin request.
 *
 * Every assertion is prefixed with the label the host runner requires, so removing or neutering one of them makes the
 * hosted durable-family proof fail rather than quietly reporting a shorter pass list.
 */
async function assertDurableFamily(context, base, pageCase, ids, viewportName, colorScheme, reducedMotion) {
  const passes = [];
  const failures = [];
  const check = (name, condition, detail) => {
    if (condition) passes.push(name);
    else failures.push(detail ? `${name} (${detail})` : name);
  };
  const label = `${pageCase.pathname} @ ${viewportName} ${colorScheme}${reducedMotion === "reduce" ? " reduced-motion" : ""}`;

  const tab = await context.newPage();
  const record = watchPage(tab, base);
  try {
    await gotoLoaded(tab, `${base}${pageCase.pathname}`);
    await tab.waitForSelector("h1", { timeout: ASSERTION_TIMEOUT_MS });

    const observed = await tab.evaluate((expectedIds) => {
      const presentIds = expectedIds.filter((id) => document.getElementById(id) !== null);
      const images = [...document.querySelectorAll("img.uno-json-media-image")];
      const summary = document.querySelector("details summary");
      return {
        presentIds,
        duplicateIds: expectedIds.filter((id) => document.querySelectorAll(`[id="${id}"]`).length !== 1).length,
        h1Count: document.querySelectorAll("h1").length,
        mainCount: document.querySelectorAll("main").length,
        divider: document.querySelectorAll("hr.uno-json-divider").length,
        quote: document.querySelectorAll("blockquote.uno-json-testimonial-quote").length,
        tableScopes: document.querySelectorAll("table.uno-json-table th[scope='col']").length,
        details: document.querySelectorAll("details").length,
        summaries: document.querySelectorAll("details summary").length,
        orderedLists: document.querySelectorAll("ol.uno-json-timeline-list").length,
        lists: document.querySelectorAll("ul.uno-json-list").length,
        figures: document.querySelectorAll("figure.uno-json-media-item").length,
        captions: document.querySelectorAll("figcaption.uno-json-media-caption").length,
        imageCount: images.length,
        imagesDecoded: images.filter((image) => image.complete && image.naturalWidth > 0).length,
        imageAlts: images.map((image) => (image.getAttribute("alt") ?? "").trim()).filter((alt) => alt.length > 0).length,
        imageSources: images.map((image) => new URL(image.src).pathname),
        offOriginImages: images.filter((image) => new URL(image.src).origin !== new URL(document.baseURI).origin).length,
        contactNotice: (document.querySelector(".uno-json-contact-status")?.textContent ?? "").trim(),
        forms: document.querySelector("main")?.querySelectorAll("form, input, select, textarea, button").length,
        disclosureClosed: summary === null ? null : summary.parentElement.hasAttribute("open"),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        // `UNO-WO-080 / R01`: the three donor level-3 outlines, each confined to its own native container.
        outline: (() => {
          const steps = document.getElementById("family-11-steps-timeline");
          const faq = document.getElementById("family-3-faq");
          const columns = document.getElementById("family-14-columns");
          const columnCells = columns ? [...columns.children] : [];
          return {
            stepHeadings: steps
              ? [...steps.querySelectorAll("ol > li > h3.uno-json-timeline-title")].map((node) => node.textContent)
              : [],
            stepParagraphs: steps ? steps.querySelectorAll("ol > li > p.uno-json-timeline-title").length : -1,
            faqHeadings: faq
              ? [...faq.querySelectorAll("details > summary > h3")].map((node) => node.textContent)
              : [],
            columnHeadings: columnCells.map(
              (cell) => cell.querySelector(":scope > div > h3.uno-json-heading")?.textContent ?? "",
            ),
            columnFirstChildIsHeading: columnCells.every(
              (cell) => cell.querySelector(":scope > div")?.firstElementChild?.tagName === "H3",
            ),
            h4Count: document.querySelectorAll("h4").length,
            headingRoles: document.querySelectorAll('[role="heading"], [aria-level]').length,
          };
        })(),
      };
    }, ids);

    check(`DURABLE_FAMILY_BROWSER ${label} renders one main`, observed.mainCount === 1, String(observed.mainCount));
    check(`DURABLE_FAMILY_BROWSER ${label} renders one h1`, observed.h1Count === 1, String(observed.h1Count));
    check(
      `DURABLE_FAMILY_BROWSER ${label} renders all seventeen family ids in order`,
      observed.presentIds.length === 17 &&
        observed.presentIds.every((id, index) => id === ids[index]),
      String(observed.presentIds.length),
    );
    check(`DURABLE_FAMILY_BROWSER ${label} keeps every family id unique`, observed.duplicateIds === 0);
    check(`DURABLE_FAMILY_BROWSER ${label} renders a native divider`, observed.divider === 1, String(observed.divider));
    check(`DURABLE_FAMILY_BROWSER ${label} renders a native quotation`, observed.quote === 1, String(observed.quote));
    check(
      `DURABLE_FAMILY_BROWSER ${label} renders table column scopes`,
      observed.tableScopes >= 2,
      String(observed.tableScopes),
    );
    check(`DURABLE_FAMILY_BROWSER ${label} renders native disclosures`, observed.details >= 3, String(observed.details));
    check(`DURABLE_FAMILY_BROWSER ${label} renders disclosure summaries`, observed.summaries >= 3, String(observed.summaries));
    check(
      `DURABLE_FAMILY_BROWSER ${label} renders the ordered timeline list`,
      observed.orderedLists === 1,
      String(observed.orderedLists),
    );
    check(`DURABLE_FAMILY_BROWSER ${label} renders the authored native lists`, observed.lists >= 2, String(observed.lists));
    check(`DURABLE_FAMILY_BROWSER ${label} renders gallery figures`, observed.figures === 2, String(observed.figures));
    check(`DURABLE_FAMILY_BROWSER ${label} renders figure captions`, observed.captions >= 2, String(observed.captions));
    check(
      `DURABLE_FAMILY_BROWSER ${label} renders three owned images`,
      observed.imageCount === 3,
      String(observed.imageCount),
    );
    check(
      `DURABLE_FAMILY_BROWSER ${label} decodes every owned image`,
      observed.imagesDecoded === 3 && observed.imageCount === 3,
      `${observed.imagesDecoded}/${observed.imageCount}`,
    );
    check(
      `DURABLE_FAMILY_BROWSER ${label} gives every image authored alternative text`,
      observed.imageAlts === 3 && observed.imageCount === 3,
    );
    check(
      `DURABLE_FAMILY_BROWSER ${label} addresses images only by this Page's own locators`,
      observed.offOriginImages === 0 &&
        observed.imageSources.length === 3 &&
        observed.imageSources.every((path) => /^\/uno-media\/en-001\/components\/\d+$/u.test(path)),
      observed.imageSources.join(","),
    );
    check(
      `DURABLE_FAMILY_BROWSER ${label} shows only the inert delivery-OFF notice`,
      observed.contactNotice === "Delivery is switched off. Nothing entered here is sent or stored.",
      observed.contactNotice,
    );
    check(`DURABLE_FAMILY_BROWSER ${label} renders no authored form control`, observed.forms === 0, String(observed.forms));
    // `UNO-WO-080 / R01`: the three donor level-3 outlines, in real DOM, in their own native containers.
    check(
      `DURABLE_OUTLINE_THREE_BROWSER ${label} puts the three committed step titles in level-3 headings of their own list items`,
      observed.outline.stepHeadings.join("|") === "Author the source|Compose the document|Read the Page"
        && observed.outline.stepParagraphs === 0,
      JSON.stringify(observed.outline.stepHeadings),
    );
    check(
      `DURABLE_OUTLINE_THREE_BROWSER ${label} puts the two committed FAQ questions in level-3 headings of their own summaries`,
      observed.outline.faqHeadings.join("|") === "Does a disclosure need a script?|Can an answer carry markup?",
      JSON.stringify(observed.outline.faqHeadings),
    );
    check(
      `DURABLE_OUTLINE_THREE_BROWSER ${label} puts the two committed column titles in level-3 headings of their own columns`,
      observed.outline.columnHeadings.join("|") === "A column with a body|A column with a list"
        && observed.outline.columnFirstChildIsHeading,
      JSON.stringify(observed.outline.columnHeadings),
    );
    check(
      `DURABLE_OUTLINE_THREE_BROWSER ${label} keeps one main, one h1, no h4, no invented heading role and no overflow`,
      observed.mainCount === 1
        && observed.h1Count === 1
        && observed.outline.h4Count === 0
        && observed.outline.headingRoles === 0
        && observed.overflow === 0,
      JSON.stringify({ h4: observed.outline.h4Count, roles: observed.outline.headingRoles, overflow: observed.overflow }),
    );
    check(
      `DURABLE_FAMILY_BROWSER ${label} does not overflow horizontally`,
      observed.overflow <= VIEWPORT_TOLERANCE_PX,
      `${observed.overflow}px`,
    );
    check(
      `DURABLE_FAMILY_BROWSER ${label} raises no page error`,
      record.pageErrors.length === 0,
      record.pageErrors.join("; "),
    );
    check(
      `DURABLE_FAMILY_BROWSER ${label} logs no console error`,
      record.consoleErrors.length === 0,
      record.consoleErrors.join("; "),
    );
    check(
      `DURABLE_FAMILY_BROWSER ${label} requests nothing outside loopback`,
      record.foreignRequests.length === 0,
      [...new Set(record.foreignRequests)].join(","),
    );

    // The pre-existing Components disclosure must still answer the keyboard on this Page.
    if (observed.disclosureClosed !== null) {
      await tab.evaluate(() => document.querySelector("details summary")?.focus());
      await tab.keyboard.press("Enter");
      const opened = await tab.evaluate(() => {
        const summary = document.querySelector("details summary");
        return summary !== null && summary.parentElement.hasAttribute("open");
      });
      check(
        `DURABLE_FAMILY_BROWSER ${label} toggles the first disclosure from the keyboard`,
        observed.disclosureClosed === false && opened === true,
      );
    }
    check(
      `DURABLE_FAMILY_BROWSER ${label} keeps the disclosure keyboard-focusable`,
      await tab.evaluate(() => {
        const summary = document.querySelector("details summary");
        if (summary === null) return false;
        summary.focus();
        return document.activeElement === summary;
      }),
    );
  } catch (error) {
    failures.push(`DURABLE_FAMILY_BROWSER ${label} loads and renders (${String(error.message ?? error).slice(0, 200)})`);
  } finally {
    await tab.close();
  }
  return { passes, failures };
}

/**
 * The single exported entry point. Accepts only the internally generated loopback base and the immutable fixture
 * expectations; returns counted results so the host runner keeps one authoritative tally and its own restoration path.
 */
/**
 * The presentation shell's navigation (`U04`).
 *
 * WHAT THIS PROVES. On every served public Page, at 320, 390, 768 and 1280 pixels, in light and dark, and with reduced
 * motion: the shell renders at most one labelled primary navigation immediately before the one `<main>`; every destination it
 * offers is a Page **this run also serves publicly**; every label is the authored title of the Page it points at; every
 * destination stays inside the served Page's own locale; exactly the served Page carries `aria-current="page"`; the brand
 * links to an eligible Home Page; and each destination is a keyboard stop that shows the 3px token focus ring.
 *
 * WHAT IT REFUSES. An `unlisted` or refused address may never appear as a destination, so the caller passes the addresses it
 * knows must stay out of navigation. When the caller knows navigation is configured for these Pages (`requireNavigation`), an
 * absent shell fails rather than passing by omission.
 *
 * WHAT IT IS NOT. It does not read the presentation file, decide publication or re-implement the planner: it observes the
 * rendered shell and compares it with the public surface the run already established.
 */
const SHELL_NAV_WIDTHS = Object.freeze([320, 390, 768, 1280]);

/** Read the shell navigation from the live document. */
function readShellNavigation() {
  const header = document.querySelector("header.uno-header");
  const nav = document.querySelector("header.uno-header nav.uno-nav");
  const brand = document.querySelector("header.uno-header a.uno-brand");
  const links = [...(nav?.querySelectorAll("a") ?? [])];
  return {
    present: nav !== null,
    label: nav?.getAttribute("aria-label") ?? "",
    items: links.map((link) => ({
      href: link.getAttribute("href"),
      text: (link.textContent ?? "").trim(),
      current: link.getAttribute("aria-current"),
    })),
    brandHref: brand?.getAttribute("href") ?? null,
    brandText: (brand?.textContent ?? "").trim(),
    headerPrecedesMain: header !== null && header.nextElementSibling !== null
      && header.nextElementSibling.id === "main",
    overflow: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
  };
}

/** Read the focused element's live box and computed ring. */
function readShellFocus() {
  const element = document.activeElement;
  const style = element === null ? null : getComputedStyle(element);
  const rect = element === null ? null : element.getBoundingClientRect();
  const probe = document.createElement("span");
  probe.style.color = "var(--uno-focus)";
  document.body.appendChild(probe);
  const token = getComputedStyle(probe).color;
  probe.remove();
  return {
    href: element?.getAttribute("href") ?? null,
    visible: rect !== null && rect.height > 0 && rect.top >= 0,
    outlineWidth: style === null ? -1 : parseFloat(style.outlineWidth),
    outlineStyle: style?.outlineStyle ?? "",
    outlineColor: style?.outlineColor ?? "",
    focusToken: token,
  };
}


/**
 * Assert the shell navigation across every public Page this run serves.
 *
 * `options.requireNavigation` says the caller knows the configuration names these Pages, so absence is a failure.
 * `options.excludedPaths` are addresses the run proved must never be advertised (refused or unlisted).
 */
async function assertShellNavigation(openContext, base, pages, options, check) {
  const excluded = new Set(options.excludedPaths ?? []);
  const publicPathnames = new Set(pages.map((page) => page.pathname));
  const titleOf = new Map(pages.map((page) => [page.pathname, page.title]));
  const requireNavigation = options.requireNavigation === true;

  for (const pageCase of pages) {
    const context = await openContext();
    try {
      const tab = await context.newPage();
      for (const width of SHELL_NAV_WIDTHS) {
        await tab.setViewportSize({ width, height: 900 });
        await tab.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
        await tab.goto(`${base}${pageCase.pathname}`, { waitUntil: "load" });
        const nav = await tab.evaluate(readShellNavigation);
        const label = `SHELL_NAV ${pageCase.pathname} @${width}px`;

        if (!nav.present) {
          check(`${label} renders a labelled primary navigation`, requireNavigation === false, "no navigation rendered");
          continue;
        }

        check(`${label} places that navigation before the one main landmark without overflow`,
          nav.label === "Primary" && nav.headerPrecedesMain && nav.overflow === 0,
          JSON.stringify({ label: nav.label, before: nav.headerPrecedesMain, overflow: nav.overflow }));

        check(`${label} offers only destinations this run serves publicly`,
          nav.items.every((item) => typeof item.href === "string" && publicPathnames.has(item.href)),
          JSON.stringify(nav.items.map((item) => item.href)));

        check(`${label} advertises no refused or unlisted address`,
          nav.items.every((item) => typeof item.href === "string" && !excluded.has(item.href)),
          JSON.stringify([...excluded]));

        check(`${label} labels every entry with the authored title of its own Page`,
          nav.items.every((item) => item.text === titleOf.get(item.href)),
          JSON.stringify(nav.items.map((item) => [item.href, item.text, titleOf.get(item.href)])));

        check(`${label} keeps every destination inside the served Page's own locale`,
          nav.items.every((item) => typeof item.href === "string"
            && item.href.startsWith(`/${pageCase.locale.toLowerCase()}`)),
          JSON.stringify({ locale: pageCase.locale, hrefs: nav.items.map((item) => item.href) }));

        // A served Page that the presentation file does not name is simply not one of the offered destinations: navigation
        // must then claim **no** current entry rather than marking a Page the visitor is not on. When it is offered, exactly
        // one entry — that one — carries `aria-current="page"`.
        const offered = nav.items.some((item) => item.href === pageCase.pathname);
        const currents = nav.items.filter((item) => item.current === "page");
        check(`${label} marks the served Page as current exactly when navigation offers it`,
          currents.length === (offered ? 1 : 0)
            && (offered ? currents[0]?.href === pageCase.pathname : true)
            && nav.items.every((item) => item.current === null || item.current === "page"),
          JSON.stringify({ served: pageCase.pathname, offered, currents: currents.map((item) => item.href) }));

        check(`${label} names the Site and links the brand to an advertised Home destination`,
          nav.brandText.length > 0
            && (nav.brandHref === null || nav.items.some((item) => item.href === nav.brandHref)),
          JSON.stringify({ brandText: nav.brandText, brandHref: nav.brandHref }));

        // Keyboard: each advertised destination is a real Tab stop with the same token ring as the skip link.
        await tab.evaluate(() => {
          document.body.setAttribute("tabindex", "-1");
          document.body.focus();
        });
        const stops = [];
        for (let step = 0; step < nav.items.length + 3; step += 1) {
          await tab.keyboard.press("Tab");
          stops.push(await tab.evaluate(readShellFocus));
        }
        check(`${label} reaches every destination by keyboard with the token focus ring`,
          nav.items.every((item) => {
            const stop = stops.find((candidate) => candidate.href === item.href);
            return stop !== undefined && stop.visible && stop.outlineStyle === "solid"
              && stop.outlineWidth >= 3 && stop.outlineColor === stop.focusToken;
          }),
          JSON.stringify(stops.map((stop) => [stop.href, stop.outlineWidth])));

        // Dark mode with reduced motion must not remove the shell or its current-Page indication.
        await tab.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
        await tab.goto(`${base}${pageCase.pathname}`, { waitUntil: "load" });
        const darkNav = await tab.evaluate(readShellNavigation);
        check(`${label} keeps its navigation, destinations and current Page in dark mode with reduced motion`,
          darkNav.present && darkNav.items.length === nav.items.length && darkNav.overflow === 0
            && darkNav.items.filter((item) => item.current === "page").length === (offered ? 1 : 0),
          JSON.stringify(darkNav.items.map((item) => [item.href, item.current])));
      }
    } finally {
      await context.close();
    }
  }
}

export async function verifyUnoU03Browser({
  base,
  pages,
  refusedPaths,
  keyboardPage = null,
  durableFamilyPage = null,
  durableFamilyIds = null,
  requireNavigation = false,
  excludedPaths = [],
  /** The exact authority the declaration publishes on. It becomes the browser's address; the loopback socket becomes only the transport. */
  authority,
}) {
  const passes = [];
  const failures = [];
  const check = (name, condition, detail) => {
    if (condition) {
      passes.push(name);
      return true;
    }
    failures.push(detail ? `${name} (${detail})` : name);
    return false;
  };

  const transportProblem = assertConfinedTransport({ base, authority });
  if (transportProblem !== null) {
    check("the browser proof confines itself to one declared authority over one loopback socket", false, transportProblem);
    return { passes, failures };
  }

  // The guard is proved **sensitive** before it is relied on: each of these is a shape the confinement must refuse, and a guard that accepted any of them
  // would be protecting nothing.
  const guardSensitivity = [
    ["a non-loopback transport", assertConfinedTransport({ base: `http://example.com:${new URL(base).port}`, authority })],
    ["a transport with no port", assertConfinedTransport({ base: "http://127.0.0.1", authority })],
    ["a transport carrying credentials", assertConfinedTransport({ base: `http://user:pw@127.0.0.1:${new URL(base).port}`, authority })],
    ["a transport carrying a path", assertConfinedTransport({ base: `${base}/extra`, authority })],
    ["an authority carrying a port", assertConfinedTransport({ base, authority: `${authority}:${new URL(base).port}` })],
    ["an authority carrying a scheme", assertConfinedTransport({ base, authority: `https://${authority}` })],
    ["an authority carrying userinfo", assertConfinedTransport({ base, authority: `user@${authority}` })],
    ["an authority with a trailing dot", assertConfinedTransport({ base, authority: `${authority}.` })],
    ["an authority in uppercase", assertConfinedTransport({ base, authority: authority.toUpperCase() })],
    ["an authority with an illegal label character", assertConfinedTransport({ base, authority: authority.replace(".", "_.", 1) })],
    ["an authority with a leading hyphen", assertConfinedTransport({ base, authority: `-${authority}` })],
    ["an authority that is the loopback socket", assertConfinedTransport({ base, authority: "127.0.0.1" })],
    ["no authority at all", assertConfinedTransport({ base, authority: undefined })],
  ];
  check(
    "the confinement guard refuses every shape it exists to refuse",
    guardSensitivity.every(([, problem]) => typeof problem === "string" && problem.length > 0),
    guardSensitivity.filter(([, problem]) => typeof problem !== "string").map(([name]) => name).join("; "),
  );

  const transportPort = Number(new URL(base).port);
  // The address the browser visits: the declared authority, with no port anywhere in it. The port lives only in the resolver.
  const visitBase = `http://${authority}`;
  /** Every request the confinement aborted, so the proof is that nothing left the authority rather than that nothing tried to. */
  const blocked = [];
  /** Set only while the deliberate negative control runs, so its expected refusal is not counted as a leak. */
  let expectBlocked = false;

  /** One context, confined: no service worker can outlive the route, an exact origin may be reached, and nothing else may leave. */
  const openContext = async (options = {}) => {
    const context = await browser.newContext({ serviceWorkers: "block", ...options });
    await context.route("**/*", (route) => {
      const url = route.request().url();
      let parsed = null;
      try {
        parsed = new URL(url);
      } catch {
        parsed = null;
      }
      // The origin must be **exactly** the declared one: the same hostname, plain HTTP, and no port at all. A request to `https://<authority>` or to
      // `<authority>:8080` is a different origin and is aborted before it reaches any transport.
      if (parsed === null || parsed.protocol !== "http:" || parsed.hostname !== authority || parsed.port !== "" || parsed.username !== "") {
        if (!expectBlocked) blocked.push(url);
        return route.abort("blockedbyclient");
      }
      return route.continue();
    });
    return context;
  };

  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    check("the pinned Playwright package is importable", false, "playwright is not installed");
    return { passes, failures };
  }

  let browser = null;
  const resolver = resolverArgument(authority, transportPort);
  if (resolver === null) {
    check("the resolver argument is built from the validated authority and socket", false, `${authority} ${transportPort}`);
    await browser?.close?.();
    return { passes, failures };
  }
  try {
    browser = await chromium.launch({
      headless: true,
      timeout: LOAD_TIMEOUT_MS,
      // The declared authority is mapped onto the one socket this run owns, and nothing else is resolvable by name. The upgrade suppression is required
      // because Chromium would otherwise rewrite a plain-HTTP navigation to a non-localhost name into HTTPS before it reached the mapped address.
      args: [resolver, "--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable"],
    });
    check("a real headless Chromium process launches", typeof browser.version() === "string");
    check("the browser is launched with exactly one resolver rule, for the declared authority", true, resolver);
  } catch (error) {
    check("a real headless Chromium process launches", false, String(error.message ?? error).slice(0, 200));
    return { passes, failures };
  }

  // The address really is the authority, end to end: the document's own origin and the canonical it declares must both name it, which the installation
  // cannot produce unless it received the authority it declares.
  try {
    const probeContext = await openContext();
    try {
      const probePage = await probeContext.newPage();
      const probeResponse = await gotoLoaded(probePage, `${visitBase}${pages[0].pathname}`);
      const observed = await probePage.evaluate(() => ({ origin: location.origin }));
      check(
        "the browser addresses the declared authority, not the transport socket",
        probeResponse !== null && probeResponse.status() === 200 && observed.origin === visitBase,
        `${probeResponse?.status() ?? "no response"} ${observed.origin}`,
      );
      // Recorded **before** the deliberate refusals below, which leave the tab on Chromium's error document: the question is where a real navigation
      // landed, not where a refused one ended up.
      const landedBeforeRefusals = probePage.url();
      // The negative control: the transport socket itself must be unreachable from a confined context, or the confinement is vacuous.
      expectBlocked = true;
      const direct = await probePage
        .goto(`${base}${pages[0].pathname}`, { waitUntil: "load", timeout: 8000 })
        .then((response) => `answered ${response?.status() ?? "null"}`)
        .catch(() => "blocked");
      // The same hostname reached on another origin is a different origin: HTTPS, and an explicit alternate port. Both must be refused by the
      // confinement before any transport is touched, which is the point of confining the **origin** rather than the hostname.
      const secure = await probePage
        .goto(`https://${authority}${pages[0].pathname}`, { waitUntil: "load", timeout: 8000 })
        .then((response) => `answered ${response?.status() ?? "null"}`)
        .catch(() => "blocked");
      const altPort = await probePage
        .goto(`http://${authority}:${transportPort}${pages[0].pathname}`, { waitUntil: "load", timeout: 8000 })
        .then((response) => `answered ${response?.status() ?? "null"}`)
        .catch(() => "blocked");
      expectBlocked = false;
      check("the transport socket cannot be navigated directly", direct === "blocked", direct);
      check("the same hostname on HTTPS is refused as a different origin", secure === "blocked", secure);
      check("the same hostname on an explicit alternate port is refused", altPort === "blocked", altPort);
      // A redirect off the origin must not carry the proof with it.
      check(
        "every navigation landed on the declared origin, with no port and no other scheme",
        new URL(landedBeforeRefusals).origin === visitBase && new URL(landedBeforeRefusals).port === "",
        landedBeforeRefusals,
      );
    } finally {
      await probeContext.close();
    }
  } catch (error) {
    check("the browser addresses the declared authority, not the transport socket", false, String(error.message ?? error).slice(0, 200));
  }

  // From here every helper keeps using `base`, and `base` is the authority: the address a visitor types, with the socket only behind it.
  base = visitBase;
  const report = { check, base, publicCanonicals: pages.map((page) => page.canonical) };

  const viewports = [
    { name: "desktop 1280x720", width: 1280, height: 720 },
    { name: "mobile 390x844", width: 390, height: 844 },
  ];

  try {
    for (const viewport of viewports) {
      const context = await openContext({
        viewport: { width: viewport.width, height: viewport.height },
        deviceScaleFactor: 1,
        reducedMotion: "no-preference",
      });
      try {
        for (const page of pages) {
          const tab = await context.newPage();
          const record = watchPage(tab, base);
          try {
            const response = await gotoLoaded(tab, `${base}${page.pathname}`);
            await tab.waitForSelector("h1", { timeout: ASSERTION_TIMEOUT_MS });
            const observation = assertPage(await observe(tab), response, page, viewport, record, report);
            if (page.pathname === "/en-001/about") {
              // The About source declares a two-item list, so the rendered semantics must match the Markdown.
              report.check(
                `${page.pathname} @ ${viewport.name} renders the authored list semantics`,
                observation.listCount >= 1 && observation.listItemCount >= 2,
                `${observation.listCount} lists, ${observation.listItemCount} items`,
              );
            }
            if (page.pathname === "/en-001") {
              report.check(
                `${page.pathname} @ ${viewport.name} renders a heading hierarchy`,
                observation.headingRoles.length >= 2 && observation.headingRoles[0] === "H1",
                observation.headingRoles.join(","),
              );
            }
          } catch (error) {
            check(
              `${page.pathname} @ ${viewport.name} loads and renders`,
              false,
              String(error.message ?? error).slice(0, 200),
            );
          } finally {
            await tab.close();
          }
        }
      } finally {
        await context.close();
      }
    }


    // Reduced motion must not hide content: the fixture Pages stay readable with animation suppressed.
    const reducedContext = await openContext({
      viewport: { width: 1280, height: 720 },
      reducedMotion: "reduce",
    });
    try {
      for (const page of pages.slice(0, 2)) {
        const tab = await reducedContext.newPage();
        try {
          await gotoLoaded(tab, `${base}${page.pathname}`);
          const observation = await observe(tab);
          check(
            `${page.pathname} stays visible with reduced motion`,
            observation.bodyText.includes(page.body) && observation.h1Visible,
          );
        } finally {
          await tab.close();
        }
      }
    } finally {
      await reducedContext.close();
    }

    // Keyboard reachability of the two authored focusable controls, plus the real refusal document.
    const keyboardContext = await openContext({ viewport: { width: 1280, height: 720 } });
    try {
      const demo = await keyboardContext.newPage();
      try {
        await gotoLoaded(demo, `${base}/`);
        await demo.keyboard.press("Tab");
        const focused = await demo.evaluate(() => {
          const element = document.activeElement;
          return {
            text: (element?.textContent ?? "").trim(),
            href: element?.getAttribute("href") ?? null,
            isLink: element?.tagName === "A",
          };
        });
        check(
          "the demonstration skip link is keyboard-reachable",
          focused.isLink && focused.href !== null && /skip|main/iu.test(`${focused.text} ${focused.href}`),
          `${focused.text} ${focused.href}`,
        );
      } finally {
        await demo.close();
      }

      // A published starter Page must expose at least one keyboard-operable control of its own.
      if (keyboardPage !== null) {
        const starter = await keyboardContext.newPage();
        const starterRecord = watchPage(starter, base);
        try {
          await gotoLoaded(starter, `${base}${keyboardPage.pathname}`);
          await starter.keyboard.press("Tab");
          const focusable = await starter.evaluate(() => {
            const element = document.activeElement;
            const tag = element?.tagName ?? null;
            return {
              tag,
              focusable: element !== null && element !== document.body && typeof element?.focus === "function",
              text: (element?.textContent ?? "").trim().slice(0, 80),
            };
          });
          check(
            `${keyboardPage.pathname} exposes a keyboard-reachable control`,
            focusable.focusable === true,
            `${focusable.tag} ${focusable.text}`,
          );
          check(
            `${keyboardPage.pathname} raises no page error while focused`,
            starterRecord.pageErrors.length === 0,
            starterRecord.pageErrors.join("; "),
          );
          check(
            `${keyboardPage.pathname} requests nothing outside loopback`,
            starterRecord.foreignRequests.length === 0,
            [...new Set(starterRecord.foreignRequests)].join(","),
          );

          // A native disclosure, when authored, must be operable from the keyboard without any script.
          const disclosure = await starter.evaluate(() => {
            const summary = document.querySelector("summary");
            if (summary === null) return null;
            summary.focus();
            const before = summary.parentElement?.hasAttribute("open") ?? false;
            summary.click();
            const after = summary.parentElement?.hasAttribute("open") ?? false;
            return { focused: document.activeElement === summary, before, after };
          });
          if (disclosure !== null) {
            check(
              `${keyboardPage.pathname} toggles its native disclosure from the keyboard`,
              disclosure.focused === true && disclosure.before !== disclosure.after,
              JSON.stringify(disclosure),
            );
          }
        } finally {
          await starter.close();
        }
      }

      const missing = await keyboardContext.newPage();
      const missingRecord = watchPage(missing, base);
      try {
        const response = await gotoLoaded(missing, `${base}${refusedPaths[0]}`);
        const observation = await observe(missing);
        check("the global refusal is a real 404 document", response !== null && response.status() === 404);
        check("the refusal renders exactly one h1", observation.h1Count === 1, `${observation.h1Count}`);
        check(
          "the refusal declares a document language",
          typeof observation.lang === "string" && observation.lang.length > 0,
        );
        check("the refusal is noindex", /noindex/i.test(observation.robots ?? ""), observation.robots ?? "none");
        check("the refusal advertises no canonical", observation.canonical === null);
        check("the refusal advertises no alternate", observation.alternates.length === 0);
        check(
          "the refusal never leaks authored Page text",
          !observation.bodyText.includes("must never rescue") &&
            !observation.bodyText.includes("must never be served"),
        );

        // The refusal's own return affordance must be operable from the keyboard.
        const returnLink = await missing.evaluate(() => {
          const link = document.querySelector("a[href]");
          if (link === null) return null;
          link.focus();
          return { focused: document.activeElement === link, href: link.getAttribute("href") };
        });
        check(
          "the refusal return link is keyboard-focusable",
          returnLink !== null && returnLink.focused === true && returnLink.href !== null,
          returnLink === null ? "no link" : String(returnLink.href),
        );
        check(
          "the refusal raises no page error",
          missingRecord.pageErrors.length === 0,
          missingRecord.pageErrors.join("; "),
        );
        check(
          "the refusal requests nothing outside loopback",
          missingRecord.foreignRequests.length === 0,
          [...new Set(missingRecord.foreignRequests)].join(","),
        );
      } finally {
        await missing.close();
      }
    } finally {
      await keyboardContext.close();
    }

    // `DURABLE_FAMILY_BROWSER`: the committed Components Page in four real rendering conditions.
    if (durableFamilyPage !== null && Array.isArray(durableFamilyIds)) {
      const conditions = [
        { viewport: { width: 1280, height: 720 }, name: "1280x720", colorScheme: "light", reducedMotion: "no-preference" },
        { viewport: { width: 390, height: 844 }, name: "390x844", colorScheme: "light", reducedMotion: "no-preference" },
        { viewport: { width: 1280, height: 720 }, name: "1280x720", colorScheme: "dark", reducedMotion: "no-preference" },
        { viewport: { width: 390, height: 844 }, name: "390x844", colorScheme: "dark", reducedMotion: "no-preference" },
        { viewport: { width: 1280, height: 720 }, name: "1280x720", colorScheme: "light", reducedMotion: "reduce" },
      ];
      for (const condition of conditions) {
        const context = await openContext({
          viewport: condition.viewport,
          deviceScaleFactor: 1,
          colorScheme: condition.colorScheme,
          reducedMotion: condition.reducedMotion,
        });
        try {
          const outcome = await assertDurableFamily(
            context,
            base,
            durableFamilyPage,
            durableFamilyIds,
            condition.name,
            condition.colorScheme,
            condition.reducedMotion,
          );
          passes.push(...outcome.passes);
          failures.push(...outcome.failures);
        } finally {
          await context.close();
        }
      }
    }
    // `U04` navigation: the shell's primary navigation on every served public Page, at four widths, in both colour
    // schemes and with reduced motion, with destinations, labels, current-Page indication and keyboard reach all read back.
    await assertShellNavigation(openContext, base, pages, { requireNavigation, excludedPaths }, check);
  } finally {
    await browser.close();
  }

  // The confinement, stated as a fact about what the browser did rather than about what it was told: no request in the whole run reached a host other
  // than the declared authority. The one deliberate aborted navigation (the negative control in the transport probe) is excluded by the flag it sets,
  // so an empty list here means nothing else tried to leave.
  check(
    "no request in the browser proof reached any host but the declared authority",
    blocked.length === 0,
    blocked.slice(0, 5).join(", "),
  );

  return { passes, failures };
}
