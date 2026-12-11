/**
 * Foundation Uno — sitemap completeness against the committed declaration (read-only).
 *
 * The expectation is derived from the candidate's own committed declaration and nothing else: the qualified address configuration
 * (`deployment/uno.config.json` — origin and `pathPrefix` per Site) and the authored manifest (`deployment/efs/manifest.json` — each Site's Pages with their
 * routes, publication state and representations). No serving machinery is consulted, so the oracle cannot agree with the sitemap merely by sharing its
 * implementation.
 *
 * Eligibility is authored, not merely present. A representation contributes an address only when its *selected* source states the listed visibility:
 * `json` is preferred, `markdown` stands in **only when the preferred source is absent**, and a preferred source that exists but cannot be read is refused
 * rather than quietly demoted to its sibling. Existence of a file on disk publishes nothing.
 *
 * USAGE. `node scripts/verify-sitemap-completeness.mjs [--base http://127.0.0.1:3210] [--authority <declared>]`
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { request as httpRequest } from "node:http";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 && args[index + 1] !== undefined ? args[index + 1] : fallback;
};

const read = (relative) => JSON.parse(readFileSync(new URL(`../${relative}`, import.meta.url), "utf8"));
const config = read("deployment/uno.config.json");
const manifest = read("deployment/efs/manifest.json");

const BASE = option("base", "http://127.0.0.1:3210").replace(/\/+$/u, "");
const TRANSPORT = new URL(BASE);
if (!/^https?:$/u.test(TRANSPORT.protocol)) throw new Error(`verify-sitemap-completeness: unsupported transport scheme ${TRANSPORT.protocol}`);
if (!["127.0.0.1", "::1", "localhost"].includes(TRANSPORT.hostname)) {
  throw new Error(`verify-sitemap-completeness: ${TRANSPORT.hostname} is not a loopback transport; this gate drives a local build`);
}
const PORT = Number(TRANSPORT.port === "" ? (TRANSPORT.protocol === "https:" ? 443 : 80) : TRANSPORT.port);
const DECLARED = new URL(config.sites[0].origin).origin;
const AUTHORITY = option("authority", new URL(DECLARED).hostname);

/** Kinds a representation may name, in the order authorship is preferred. */
const SOURCE_PRECEDENCE = ["json", "markdown"];
/** The one authored visibility that is listed at all: a published but `unlisted` Page is served and deliberately absent from the sitemap. */
const LISTED_VISIBILITY = "public";
/** A response bound, so a runaway document is a refusal rather than an unbounded read. */
const BOUND = 4 * 1024 * 1024;

/** The `visibility` an authored Markdown source states in its front matter, if it states one at all. */
const markdownVisibility = (text) => {
  const front = /^---\r?\n([\s\S]*?)\r?\n---/u.exec(text);
  if (front === null) return LISTED_VISIBILITY;
  return /^visibility:\s*([A-Za-z]+)/mu.exec(front[1])?.[1] ?? LISTED_VISIBILITY;
};

/**
 * The source that authors one representation, or the reason it authors nothing. Precedence is `json` then `markdown`; fallback happens only when the
 * preferred source is absent, and an unreadable preferred source is refused.
 */
const selectSource = (representation) => {
  const declared = (representation.sources ?? []).filter((source) => SOURCE_PRECEDENCE.includes(source.kind));
  if (declared.length === 0) return { reason: `no-declared-source:${representation.locale}` };
  for (const kind of SOURCE_PRECEDENCE) {
    const candidate = declared.find((source) => source.kind === kind);
    if (candidate === undefined) continue;
    const absolute = new URL(`../${candidate.path}`, import.meta.url);
    if (!existsSync(absolute)) continue;
    if (kind === "json") {
      let authored = null;
      try {
        authored = JSON.parse(readFileSync(absolute, "utf8"));
      } catch {
        return { reason: `malformed-json:${candidate.path}` };
      }
      return { path: candidate.path, visibility: String(authored?.visibility ?? LISTED_VISIBILITY).toLowerCase() };
    }
    return { path: candidate.path, visibility: markdownVisibility(readFileSync(absolute, "utf8")).toLowerCase() };
  }
  return { reason: `every-declared-source-is-absent:${representation.locale}` };
};
/** The eligible canonical addresses the declaration publishes at the authority asked about, and every representation it refuses. */
function expectedAddresses(onlyAuthority, inputs = { manifest, config }) {
  const addresses = new Set();
  const refusals = [];
  const bindings = new Map();
  for (const site of inputs.config.sites ?? []) {
    const key = `${site.facetId}/${site.siteId}`;
    if (bindings.has(key)) throw new Error(`the address configuration binds ${key} twice`);
    bindings.set(key, site);
  }
  const bound = new Set();
  for (const entity of inputs.manifest.entities) {
    for (const facet of entity.facets ?? []) {
      for (const site of facet.sites ?? []) {
        const key = `${facet.id}/${site.id}`;
        const configured = bindings.get(key);
        if (configured === undefined) continue;
        bound.add(key);
        let origin = "";
        try {
          origin = new URL(configured.origin).origin;
        } catch {
          throw new Error(`the address configuration binds ${key} to ${String(configured.origin)}, which is not an absolute origin`);
        }
        if (!/^https?:$/u.test(new URL(origin).protocol)) throw new Error(`the address configuration binds ${key} to ${origin}, which is not http(s)`);
        if (onlyAuthority !== undefined && new URL(origin).hostname !== onlyAuthority) continue;
        const configuredPrefix = String(configured.pathPrefix ?? "/");
        if (!configuredPrefix.startsWith("/") || configuredPrefix.includes("..") || configuredPrefix.includes("\\")) {
          throw new Error(`the address configuration binds ${key} to ${configuredPrefix}, which is not a clean path prefix`);
        }
        const prefix = configuredPrefix.replace(/\/+$/u, "");
        for (const page of site.pages ?? []) {
          if (page.publication !== "published") continue;
          const segments = (page.route ?? []).map((segment) => String(segment));
          for (const segment of segments) {
            if (!/^[a-z0-9][a-z0-9-]*$/u.test(segment)) throw new Error(`${key} declares the route segment ${segment}, which is not a clean segment`);
          }
          // Home is the prefix root exactly when the route *is* Home; `home` elsewhere is an ordinary segment and is never stripped.
          const isHome = segments.length === 1 && segments[0] === "home";
          const suffix = segments.length === 0 || isHome ? "" : `/${segments.join("/")}`;
          const locales = new Set();
          for (const representation of page.representations ?? []) {
            const selected = selectSource(representation);
            if (selected.reason !== undefined) {
              refusals.push(`${key} ${segments.join("/") || "home"} ${selected.reason}`);
              continue;
            }
            if (selected.visibility !== LISTED_VISIBILITY) continue;
            locales.add(String(representation.locale).toLowerCase());
          }
          for (const locale of locales) addresses.add(`${origin}${prefix}/${locale}${suffix}`);
        }
      }
    }
  }
  for (const key of bindings.keys()) {
    if (!bound.has(key)) throw new Error(`the address configuration binds ${key}, which the manifest does not declare`);
  }
  return { addresses, refusals };
}
const diff = (expected, actual) => ({
  missing: [...expected].filter((url) => !actual.has(url)).sort(),
  extra: [...actual].filter((url) => !expected.has(url)).sort(),
});

const failures = [];
const check = (name, ok, detail = "") => {
  if (!ok) failures.push(`${name} — ${detail}`);
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok || detail === "" ? "" : ` — ${detail}`}`);
};

// --- mutation sensitivity, proved before the comparison is trusted ---------------------------------------------------
const sample = new Set([`${DECLARED}/en-001`, `${DECLARED}/en-001/about`]);
check("sensitivity: an omitted entry is reported missing", diff(sample, new Set([`${DECLARED}/en-001`])).missing.length === 1);
check("sensitivity: an added entry is reported extra", diff(sample, new Set([...sample, `${DECLARED}/not-declared`])).extra.length === 1);
check(
  "sensitivity: an equal set reports nothing",
  (() => {
    const result = diff(sample, new Set(sample));
    return result.missing.length === 0 && result.extra.length === 0;
  })(),
);

// --- the neutral starter, as its own authored declaration with its own sources ---------------------------------------
const FIXTURES = new URL("../.temp/oracle-fixtures/", import.meta.url);
mkdirSync(FIXTURES, { recursive: true });
const fixture = (name, body) => {
  writeFileSync(new URL(name, FIXTURES), body);
  return `.temp/oracle-fixtures/${name}`;
};
const source = (kind, name, body) => ({ kind, path: fixture(name, body) });
const published = (route, representations) => ({ id: route.join("-"), route, publication: "published", representations });

const starterInputs = {
  config: { sites: [{ facetId: "foundation", siteId: "main", origin: "https://starter.example" }] },
  manifest: {
    entities: [
      {
        facets: [
          {
            id: "foundation",
            sites: [
              {
                id: "main",
                pages: [
                  published(["home"], [{ locale: "en-001", sources: [source("json", "home.en-001.json", '{"visibility":"public"}')] }]),
                  published(["about"], [
                    { locale: "en-001", sources: [source("json", "about.en-001.json", '{"visibility":"public"}')] },
                    { locale: "de-001", sources: [source("json", "about.de-001.json", '{"visibility":"public"}')] },
                  ]),
                  // The declaration names a preferred JSON source that does not exist, so the authored Markdown legitimately stands in.
                  published(["components"], [
                    { locale: "en-001", sources: [{ kind: "json", path: ".temp/oracle-fixtures/absent/components.en-001.json" }, source("markdown", "components.en-001.md", "# Components\n")] },
                  ]),
                  // Published but deliberately unlisted: served, and never listed.
                  published(["unlisted"], [{ locale: "en-001", sources: [source("json", "unlisted.en-001.json", '{"visibility":"unlisted"}')] }]),
                  // The preferred source exists and cannot be read: refused, with no fallback to its Markdown sibling.
                  published(["broken"], [
                    {
                      locale: "en-001",
                      sources: [
                        { kind: "json", path: fixture("broken.en-001.json", "{ not json") },
                        { kind: "markdown", path: fixture("broken.en-001.md", "# Broken\n") },
                      ],
                    },
                  ]),
                ],
              },
            ],
          },
        ],
      },
    ],
  },
};

const starter = expectedAddresses("starter.example", starterInputs);
const starterExpected = [
  "https://starter.example/de-001/about",
  "https://starter.example/en-001",
  "https://starter.example/en-001/about",
  "https://starter.example/en-001/components",
];
check(
  "the neutral starter yields exactly its authored addresses",
  JSON.stringify([...starter.addresses].sort()) === JSON.stringify(starterExpected),
  JSON.stringify([...starter.addresses].sort()),
);
check(
  "an unlisted Page is authored out of the listing",
  !starter.addresses.has("https://starter.example/en-001/unlisted"),
);
check(
  "Markdown stands in only because the preferred source is absent",
  starter.addresses.has("https://starter.example/en-001/components"),
);
check(
  "a malformed preferred source is refused rather than demoted",
  !starter.addresses.has("https://starter.example/en-001/broken") && starter.refusals.some((entry) => entry.includes("malformed-json")),
  JSON.stringify(starter.refusals),
);

// The mutation cases the comparison must actually catch.
check("mutation: an omitted eligible regional address is reported missing", diff(starter.addresses, new Set([...starter.addresses].filter((url) => !url.includes("de-001")))).missing.length === 1);
check("mutation: an extra address is reported extra", diff(starter.addresses, new Set([...starter.addresses, "https://starter.example/en-001/ghost"])).extra.length === 1);
check(
  "mutation: a duplicate source cannot list an address twice",
  (() => {
    const duplicated = structuredClone(starterInputs);
    const page = duplicated.manifest.entities[0].facets[0].sites[0].pages[0];
    page.representations[0].sources.push({ ...page.representations[0].sources[0] });
    return expectedAddresses("starter.example", duplicated).addresses.size === starter.addresses.size;
  })(),
);
// --- the committed declaration's own expectation against the served sitemap -----------------------------------------
const live = expectedAddresses(AUTHORITY);
const expected = live.addresses;
check("the committed declaration authors no refused source", live.refusals.length === 0, JSON.stringify(live.refusals.slice(0, 4)));
check("the manifest and address configuration yield a non-empty expectation", expected.size > 0, `${expected.size} addresses`);

const served = await ask("/sitemap.xml");
check("the sitemap answers 200 for the declared authority", served.status === 200, `status ${served.status}`);
const locations = [...served.body.matchAll(/<loc>([^<]+)</gu)].map((match) => match[1]);
const actual = new Set(locations);
const delta = diff(expected, actual);
check("nothing the declaration publishes is omitted from the sitemap", delta.missing.length === 0, delta.missing.slice(0, 8).join(", "));
check("the sitemap carries no address the declaration does not publish", delta.extra.length === 0, delta.extra.slice(0, 8).join(", "));
/** The repeated locators in a served document, so the duplicate check is itself proved against a body known to repeat one. */
const duplicatesIn = (body) => {
  const listed = [...body.matchAll(/<loc>([^<]+)</gu)].map((match) => match[1]);
  return listed.length - new Set(listed).size;
};
check("mutation: a served duplicate is reported", duplicatesIn(`<loc>${DECLARED}/en-001</loc><loc>${DECLARED}/en-001</loc>`) === 1);
check("the sitemap lists no address twice", duplicatesIn(served.body) === 0, `${duplicatesIn(served.body)} repeated`);

// --- every claimed address proves itself ------------------------------------------------------------------------------
const unproven = [];
for (const location of actual) {
  if (!location.startsWith(`${DECLARED}/`)) {
    unproven.push({ location, reason: "foreign-origin" });
    continue;
  }
  const answer = await ask(location.slice(DECLARED.length));
  const canonical = /<link rel="canonical" href="([^"]+)"/u.exec(answer.body)?.[1] ?? null;
  const indexable = !/<meta name="robots" content="[^"]*noindex/iu.test(answer.body);
  if (answer.status !== 200 || canonical !== location || !indexable) unproven.push({ location, status: answer.status, canonical, indexable });
}
check("every listed address serves its own canonical and is indexable", unproven.length === 0, JSON.stringify(unproven.slice(0, 4)));

rmSync(FIXTURES, { recursive: true, force: true });

console.log(
  `\nsitemap completeness: expected ${expected.size}, served ${actual.size}, missing ${delta.missing.length}, extra ${delta.extra.length}, unproven ${unproven.length}`,
);
if (failures.length > 0) {
  console.error(`\n${failures.length} failure(s):`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exitCode = 1;
}

/** One bounded GET under the declared authority, over the native transport. */
function ask(path) {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("..")) {
    return Promise.resolve({ status: 0, body: "", error: "refused: not a clean path" });
  }
  return new Promise((settle) => {
    const req = httpRequest(
      { host: TRANSPORT.hostname, port: PORT, path, method: "GET", headers: { host: AUTHORITY, accept: "text/html,application/xml;q=0.9" }, timeout: 30_000 },
      (res) => {
        const chunks = [];
        let size = 0;
        res.on("data", (chunk) => {
          size += chunk.length;
          if (size > BOUND) {
            req.destroy(new Error("response exceeded the bound"));
            return;
          }
          chunks.push(Buffer.from(chunk));
        });
        res.on("end", () => settle({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString("utf8") }));
      },
    );
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", (error) => settle({ status: 0, body: "", error: String(error.message) }));
    req.end();
  });
}



