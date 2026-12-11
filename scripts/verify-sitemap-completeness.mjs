/**
 * Foundation Uno — sitemap completeness against the committed declaration (read-only).
 *
 * The expectation is derived from the candidate's own committed declaration and nothing else: the qualified address configuration
 * (`deployment/uno.config.json` — origin and `pathPrefix` per Site) and the authored manifest (`deployment/efs/manifest.json` — each Site's Pages with
 * their routes, publication state and representation locales). No serving machinery is consulted, so the oracle cannot agree with the sitemap merely by
 * sharing its implementation. The comparison is exact set equality in both directions and is proved mutation-sensitive first.
 */
import { existsSync, readFileSync } from "node:fs";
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
const PORT = Number(TRANSPORT.port === "" ? 80 : TRANSPORT.port);
const DECLARED = new URL(config.sites[0].origin).origin;
const AUTHORITY = option("authority", new URL(DECLARED).hostname);

/** The eligible canonical addresses the committed declaration publishes at the authority asked about. */
function expectedAddresses(onlyAuthority, inputs = { manifest, config }) {
  const addresses = new Set();
  for (const entity of inputs.manifest.entities) {
    for (const facet of entity.facets ?? []) {
      for (const site of facet.sites ?? []) {
        const configured = inputs.config.sites.find((entry) => entry.facetId === facet.id && entry.siteId === site.id);
        if (configured === undefined) continue;
        const origin = new URL(configured.origin).origin;
        if (onlyAuthority !== undefined && new URL(origin).hostname !== onlyAuthority) continue;
        const prefix = (configured.pathPrefix ?? "/").replace(/\/+$/u, "");
        for (const page of site.pages ?? []) {
          if (page.publication !== "published") continue;
          const route = (page.route ?? []).filter((segment) => segment !== "home");
          const suffix = route.length === 0 ? "" : `/${route.join("/")}`;
          const PRECEDENCE = ["json", "markdown"];
          const locales = new Set(
            (page.representations ?? [])
              .filter((representation) => {
                const sources = [...(representation.sources ?? [])].sort(
                  (left, right) => PRECEDENCE.indexOf(left.kind) - PRECEDENCE.indexOf(right.kind),
                );
                const chosen = sources.find((source) => PRECEDENCE.includes(source.kind));
                return chosen !== undefined && existsSync(new URL(`../${chosen.path}`, import.meta.url));
              })
              .map((representation) => String(representation.locale).toLowerCase()),
          );
          for (const locale of locales) addresses.add(`${origin}${prefix}/${locale}${suffix}`);
        }
      }
    }
  }
  return addresses;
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

// --- the declaration's expectation against the served sitemap ------------------------------------------------------
const expected = expectedAddresses(AUTHORITY);
check("the manifest and address configuration yield a non-empty expectation", expected.size > 0, `${expected.size} addresses`);

const served = await ask("/sitemap.xml");
check("the sitemap answers 200 for the declared authority", served.status === 200, `status ${served.status}`);
const actual = new Set([...served.body.matchAll(/<loc>([^<]+)</gu)].map((match) => match[1]));
const delta = diff(expected, actual);
check("nothing the declaration publishes is omitted from the sitemap", delta.missing.length === 0, delta.missing.slice(0, 8).join(", "));
check("the sitemap carries no address the declaration does not publish", delta.extra.length === 0, delta.extra.slice(0, 8).join(", "));

// --- duplicates, and the neutral starter as its own legitimate three-Page case -------------------------------------
const duplicates = [...served.body.matchAll(/<loc>([^<]+)</gu)].map((match) => match[1]);
check("the sitemap lists no address twice", new Set(duplicates).size === duplicates.length, `${duplicates.length - new Set(duplicates).size} repeated`);

const starter = expectedAddresses("starter.example", {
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
                locales: { supportedLocales: ["en-001"] },
                pages: ["home", "about", "components"].map((id) => ({
                  id,
                  route: [id],
                  publication: "published",
                  representations: [{ locale: "en-001", sources: [{ kind: "json", path: "deployment/efs/content/home.en-001.json" }] }],
                })),
              },
            ],
          },
        ],
      },
    ],
  },
});
check(
  "the neutral starter still yields exactly its three Pages",
  starter.size === 3 && [...starter].every((url) => url.startsWith("https://starter.example/en-001")),
  JSON.stringify([...starter]),
);

// --- every claimed address proves itself ---------------------------------------------------------------------------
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

console.log(
  `\nsitemap completeness: expected ${expected.size}, served ${actual.size}, missing ${delta.missing.length}, extra ${delta.extra.length}, unproven ${unproven.length}`,
);
if (failures.length > 0) {
  console.error(`\n${failures.length} failure(s):`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exitCode = 1;
}

// Hoisted, so the checks above may call it.
function ask(path) {
  return new Promise((settle) => {
    const req = httpRequest({ host: TRANSPORT.hostname, port: PORT, path, method: "GET", headers: { host: AUTHORITY }, timeout: 30_000 }, (res) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
      res.on("end", () => settle({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString("utf8") }));
    });
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", (error) => settle({ status: 0, body: "", error: String(error.message) }));
    req.end();
  });
}
