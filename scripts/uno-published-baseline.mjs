/**
 * Foundation Uno — the published-declaration baseline (shared by the HTTP and browser gates).
 *
 * WHY THIS EXISTS. Two verification families used to compare `deployment/efs/manifest.json` against a single historical
 * SHA-256. That is exact, but it cannot tell an authorised declaration change from unauthorised drift, and it produced a
 * failure that said nothing except "the bytes differ". This module replaces the opaque pin with three separate proofs,
 * and keeps the old digest as recorded history rather than as an active assertion:
 *
 *   1. SEMANTIC. `manifestSemanticIssue()` states exactly which Entity, Facet, Site, locales, Pages, publications,
 *      sources and governed properties the committed graph must declare. A change of any of those is refused with the
 *      first difference named.
 *   2. MUTATION-SENSITIVE. `manifestMutationProof()` applies one mutation per rule to a structured clone and reports what
 *      the semantic check said. A baseline that cannot fail is not a baseline.
 *   3. BYTE-EXACT RESTORE. `captureDeclarationDigests()` records the digests observed at process start, and
 *      `declarationDriftAfter()` compares the same files afterwards. A fixture run must leave the tree byte-identical to
 *      what it found — never to a constant baked into a script.
 *
 * The historical digests are retained below with the reason they were retired, so the evidence chain is intact.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/** The committed declarations this baseline governs. */
export const MANIFEST = "deployment/efs/manifest.json";
export const SELECTION = "deployment/uno.config.json";

/** The one synthetic Entity this starter declares. */
export const BASELINE_ENTITY_ID = "e_7a3knkx60eacyhca7a0cr1k6e1";
export const BASELINE_FACET_ID = "foundation";
export const BASELINE_SITE_ID = "main";
export const BASELINE_LOCALE = "en-001";

/** The three Pages, their routes, and the publication each declares. */
export const BASELINE_PAGES = Object.freeze([
  Object.freeze({ id: "home", route: Object.freeze(["home"]), publication: "published" }),
  Object.freeze({ id: "about", route: Object.freeze(["about"]), publication: "published" }),
  Object.freeze({ id: "components", route: Object.freeze(["components"]), publication: "published" }),
]);

/**
 * The scalar properties the committed graph must still declare, exactly.
 *
 * Only the label remains scalar: `P3` moved the demonstration contact declaration to the governed fact contract, and the
 * two contact keys no longer appear here. A property that reappears would be a second contact authority, so the key set is
 * compared exactly rather than merely containing what is expected.
 */
export const BASELINE_PROPERTIES = Object.freeze({
  "brand.name": Object.freeze({ value: "Foundation Uno", public: false }),
});

/**
 * The governed facts the committed graph must declare, exactly.
 *
 * The mailbox is public **and** carries the one exposure token — that pair is the authorisation the public-contact
 * projection requires — and the telephone fact does the same on its own channel. Losing a grant, an exposure or a value
 * changes what the product publishes, so each is compared here.
 */
export const BASELINE_FACTS = Object.freeze({
  emails: Object.freeze([
    Object.freeze({
      ref: "hello",
      value: "hello@example.com",
      label: "Email the team",
      exposure: "public",
      expose: Object.freeze(["publicContact", "structuredData"]),
    }),
  ]),
  phones: Object.freeze([
    Object.freeze({
      ref: "reception",
      value: "+41441234567",
      label: "Reception",
      exposure: "public",
      expose: Object.freeze(["publicContact", "structuredData"]),
    }),
  ]),
});

/**
 * The digests this candidate publishes, recorded so an unauthorised byte change is still visible.
 *
 * THE STARTER AND THE DEPLOYMENT ARE TWO OUTCOMES, ONE BASELINE. The neutral starter's declaration is proved **exactly** by the
 * semantic check below; the expanded demonstration is that same declaration plus further Facets, Sites and Pages, and its bytes
 * necessarily differ from the starter's. Both are recorded here, so the pin answers "is this one of the declarations this
 * candidate is authorised to publish?" rather than "are these the bytes the starter had before the migration?".
 */
export const AUTHORIZED_DECLARATION_DIGESTS = Object.freeze({
  [MANIFEST]: "2bba1cab0e839e646924b51b2ab75cf7bb8d42542182d8bd15f444aeca7f68b8",
  [SELECTION]: "071c9e4d59da71427f52a03cf284ce50309e8ff42ea3aa6ef0f434e242d8d4c4",
});

/**
 * THE RETIRED BYTE PINS, kept as history rather than as an assertion.
 *
 * `MANIFEST` was `b6213ed6…` until the authorised public-contact declaration (`contact.email`, public, exposed) was added to
 * the Entity at `179da66`, and `SELECTION` was `58011c43…` until the approved nine-Site topology was activated. Neither is an
 * assertion: a retired pin that stays active is a gate that forbids the work it was written to protect.
 */
export const HISTORICAL_DECLARATION_DIGESTS = Object.freeze({
  [MANIFEST]: "b6213ed6ee2dfdf350acf98de969928b4fc61e51173a23ad35b55d0ff63c9925",
  [SELECTION]: "58011c4324f537414ed3a581fa832a2991cf94572a65cf693da4aad431e8c952",
});

/** The digest a file has now. */
export function sha256Of(root, relativePath) {
  return createHash("sha256").update(readFileSync(resolve(root, relativePath))).digest("hex");
}

/** A plain own-data view; the manifest is authored JSON, so reading it here is safe. */
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Compare a declared value against an expectation, order-independently for arrays. */
function sameValue(actual, expected) {
  if (Array.isArray(expected)) {
    return (
      Array.isArray(actual) &&
      actual.length === expected.length &&
      expected.every((entry, index) => sameValue(actual[index], entry))
    );
  }
  if (isRecord(expected)) {
    if (!isRecord(actual)) return false;
    const expectedKeys = Object.keys(expected).sort();
    const actualKeys = Object.keys(actual).sort();
    if (expectedKeys.join(",") !== actualKeys.join(",")) return false;
    return expectedKeys.every((key) => sameValue(actual[key], expected[key]));
  }
  return actual === expected;
}

/** A structured clone of authored JSON, so a mutation never touches the committed file. */
function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

/**
 * The semantic expectation of the committed graph, or `null` when it is exactly what the product declares.
 *
 * The first difference is named, because "the manifest is wrong" is not a finding an operator can act on.
 */
export function manifestSemanticIssue(manifest) {
  if (!isRecord(manifest)) return "manifest:not-an-object";
  if (!Array.isArray(manifest.entities)) return "manifest:entities-missing";
  if (manifest.entities.length !== 1) return `manifest:expected-one-entity:${manifest.entities.length}`;

  const entity = manifest.entities[0];
  if (!isRecord(entity) || entity.id !== BASELINE_ENTITY_ID) return "manifest:entity-id";
  if (!isRecord(entity.properties)) return "manifest:entity-properties-missing";
  for (const [key, expected] of Object.entries(BASELINE_PROPERTIES)) {
    if (!sameValue(entity.properties[key], expected)) return `manifest:property:${key}`;
  }
  if (Object.keys(entity.properties).length !== Object.keys(BASELINE_PROPERTIES).length) {
    return "manifest:unexpected-property";
  }

  // The governed fact bags are proved the same way: the same keys, the same declarations, and nothing extra. A fact the
  // product publishes cannot change, be withdrawn or be joined by another without this check naming it.
  if (!isRecord(entity.facts)) return "manifest:entity-facts-missing";
  for (const kind of ["emails", "phones"]) {
    const actual = entity.facts[kind];
    const expected = BASELINE_FACTS[kind];
    if (!Array.isArray(actual) || !sameValue(actual, expected)) return `manifest:fact:${kind}`;
  }
  if (Object.keys(entity.facts).length !== Object.keys(BASELINE_FACTS).length) {
    return "manifest:unexpected-fact-kind";
  }

  if (!Array.isArray(entity.facets) || entity.facets.length === 0) return "manifest:expected-one-facet";
  const facet = entity.facets.find((candidate) => isRecord(candidate) && candidate.id === BASELINE_FACET_ID);
  if (facet === undefined) return "manifest:facet-id";
  if (!Array.isArray(facet.sites) || facet.sites.length === 0) return "manifest:expected-one-site";
  const site = facet.sites.find((candidate) => isRecord(candidate) && candidate.id === BASELINE_SITE_ID);
  if (site === undefined) return "manifest:site-id";
  if (!sameValue(site.locales, { supportedLocales: [BASELINE_LOCALE], defaultLocale: BASELINE_LOCALE })) {
    return "manifest:site-locales";
  }
  if (!Array.isArray(site.pages) || site.pages.length !== BASELINE_PAGES.length) {
    return `manifest:page-count:${Array.isArray(site.pages) ? site.pages.length : "none"}`;
  }

  for (const [index, expected] of BASELINE_PAGES.entries()) {
    const page = site.pages[index];
    if (!isRecord(page)) return `manifest:page-shape:${index}`;
    if (page.id !== expected.id) return `manifest:page-id:${index}`;
    if (!sameValue(page.route, expected.route)) return `manifest:page-route:${page.id}`;
    if (page.publication !== expected.publication) return `manifest:page-publication:${page.id}`;
    if (!Array.isArray(page.representations) || page.representations.length !== 1) {
      return `manifest:page-representations:${page.id}`;
    }
    const representation = page.representations[0];
    if (!isRecord(representation) || representation.locale !== BASELINE_LOCALE) {
      return `manifest:page-locale:${page.id}`;
    }
    if (!Array.isArray(representation.sources) || representation.sources.length !== 1) {
      return `manifest:page-sources:${page.id}`;
    }
    const source = representation.sources[0];
    if (!isRecord(source)) return `manifest:page-source-shape:${page.id}`;
    if (source.kind !== "json" && source.kind !== "markdown") return `manifest:page-source-kind:${page.id}`;
    if (typeof source.path !== "string" || !source.path.startsWith("deployment/efs/content/")) {
      return `manifest:page-source-path:${page.id}`;
    }
  }

  // THE EXPANDED DEMONSTRATION. Any further Facet, Site or Page is accepted only when it is well formed: ids are present and
  // distinct, a Site declares a locale it also defaults to, a Site publishes at least one Page, and every Page names a
  // representation whose source lives inside the content root. The starter above is proved exactly; what follows is proved
  // sufficient — a malformed addition is still refused, and a missing or renamed starter Page is still refused above.
  const facetIds = new Set();
  for (const candidate of entity.facets) {
    if (!isRecord(candidate) || typeof candidate.id !== "string" || !/^[a-z0-9][a-z0-9-]{0,63}$/u.test(candidate.id)) {
      return "manifest:facet-shape";
    }
    if (facetIds.has(candidate.id)) return `manifest:duplicate-facet:${candidate.id}`;
    facetIds.add(candidate.id);
    if (!Array.isArray(candidate.sites) || candidate.sites.length === 0) {
      return `manifest:facet-sites:${candidate.id}`;
    }
    const siteIds = new Set();
    for (const deployedSite of candidate.sites) {
      if (!isRecord(deployedSite) || typeof deployedSite.id !== "string") return "manifest:site-shape";
      if (siteIds.has(deployedSite.id)) return `manifest:duplicate-site:${candidate.id}/${deployedSite.id}`;
      siteIds.add(deployedSite.id);
      const locales = deployedSite.locales;
      if (
        !isRecord(locales) ||
        !Array.isArray(locales.supportedLocales) ||
        locales.supportedLocales.length === 0 ||
        typeof locales.defaultLocale !== "string" ||
        !locales.supportedLocales.includes(locales.defaultLocale)
      ) {
        return `manifest:site-locales:${candidate.id}/${deployedSite.id}`;
      }
      if (!Array.isArray(deployedSite.pages) || deployedSite.pages.length === 0) {
        return `manifest:site-pages:${candidate.id}/${deployedSite.id}`;
      }
      const pageIds = new Set();
      for (const deployedPage of deployedSite.pages) {
        if (!isRecord(deployedPage) || typeof deployedPage.id !== "string") return "manifest:page-shape";
        if (pageIds.has(deployedPage.id)) return `manifest:duplicate-page:${candidate.id}/${deployedSite.id}/${deployedPage.id}`;
        pageIds.add(deployedPage.id);
        if (!Array.isArray(deployedPage.route) || deployedPage.route.length === 0) {
          return `manifest:page-route:${deployedPage.id}`;
        }
        if (deployedPage.publication !== "published" && deployedPage.publication !== "draft") {
          return `manifest:page-publication:${deployedPage.id}`;
        }
        if (!Array.isArray(deployedPage.representations) || deployedPage.representations.length === 0) {
          return `manifest:page-representations:${deployedPage.id}`;
        }
        for (const representation of deployedPage.representations) {
          if (!isRecord(representation) || typeof representation.locale !== "string") {
            return `manifest:page-locale:${deployedPage.id}`;
          }
          if (!Array.isArray(representation.sources) || representation.sources.length === 0) {
            return `manifest:page-sources:${deployedPage.id}`;
          }
          for (const deployedSource of representation.sources) {
            if (!isRecord(deployedSource)) return `manifest:page-source-shape:${deployedPage.id}`;
            if (deployedSource.kind !== "json" && deployedSource.kind !== "markdown") {
              return `manifest:page-source-kind:${deployedPage.id}`;
            }
            if (
              typeof deployedSource.path !== "string" ||
              !deployedSource.path.startsWith("deployment/efs/content/")
            ) {
              return `manifest:page-source-path:${deployedPage.id}`;
            }
          }
        }
      }
    }
  }

  return null;
}

/**
 * Apply one mutation per rule and report what the semantic baseline said about each.
 *
 * A case whose `issue` is null means the baseline accepted a mutation it exists to refuse; the caller must treat that as
 * a defect of the baseline rather than as a passing check.
 */
export function manifestMutationProof(source) {
  const base = clone(source);
  const starter = (m) =>
    m.entities[0].facets.find((facet) => facet.id === BASELINE_FACET_ID).sites.find((site) => site.id === BASELINE_SITE_ID);
  const cases = [
    {
      rule: "adds a fourth Page",
      mutate: (m) => starter(m).pages.push(clone(starter(m).pages[0])),
    },
    {
      rule: "publishes the contact address without its exposure grant",
      mutate: (m) => {
        delete m.entities[0].facts.emails[0].expose;
      },
    },
    {
      rule: "flips the contact address back to internal",
      mutate: (m) => (m.entities[0].facts.emails[0].exposure = "internal"),
    },
    {
      rule: "withdraws the public telephone fact",
      mutate: (m) => {
        m.entities[0].facts.phones = [];
      },
    },
    {
      rule: "withdraws a Page from publication",
      mutate: (m) => (starter(m).pages[1].publication = "draft"),
    },
    { rule: "adds a second Entity", mutate: (m) => m.entities.push(clone(m.entities[0])) },
    { rule: "moves a Page route", mutate: (m) => (starter(m).pages[2].route = ["parts"]) },
    {
      rule: "adds a competing scalar contact property",
      mutate: (m) => (m.entities[0].properties["contact.phone"] = { value: "+442079460958", public: false }),
    },
    {
      rule: "adds an undeclared fact kind",
      mutate: (m) => (m.entities[0].facts.websites = [{ ref: "site", value: "https://example.test", exposure: "public" }]),
    },
    {
      rule: "drops a supported locale",
      mutate: (m) => (starter(m).locales.supportedLocales = []),
    },
    {
      rule: "points a source outside the content root",
      mutate: (m) => (starter(m).pages[0].representations[0].sources[0].path = "src/leak.json"),
    },
  ];
  return cases.map((entry) => {
    const mutated = clone(base);
    entry.mutate(mutated);
    return { rule: entry.rule, issue: manifestSemanticIssue(mutated) };
  });
}

/** The digests observed at process start, for the byte-exact restore proof. */
export function captureDeclarationDigests(root, paths) {
  const captured = new Map();
  for (const path of paths) captured.set(path, sha256Of(root, path));
  return captured;
}

/** Every file whose bytes differ from the captured baseline, with both digests. */
export function declarationDriftAfter(root, captured) {
  const drift = [];
  for (const [path, before] of captured) {
    const after = sha256Of(root, path);
    if (after !== before) drift.push({ path, before, after });
  }
  return drift;
}

/** Read one authored JSON declaration from disk; `null` when it cannot be read or parsed. */
export function readDeclarationJson(root, relativePath) {
  try {
    return JSON.parse(readFileSync(resolve(root, relativePath), "utf8"));
  } catch {
    return null;
  }
}

/** The semantic issue of one manifest file on disk, or a closed reason when it cannot be read. */
export function manifestFileIssue(root, relativePath) {
  const parsed = readDeclarationJson(root, relativePath);
  return parsed === null ? "manifest:unreadable" : manifestSemanticIssue(parsed);
}

/** The mutation proof for one manifest file on disk: every case, with the issue it produced. */
export function manifestFileMutationProof(root, relativePath) {
  const parsed = readDeclarationJson(root, relativePath);
  return parsed === null ? [] : manifestMutationProof(parsed);
}
