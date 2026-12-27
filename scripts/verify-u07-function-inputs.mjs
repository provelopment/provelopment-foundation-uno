/**
 * Foundation Uno — the function-input contract and trace-containment gate (`U07`, strengthened in `UNO-HOST-01B`).
 *
 * WHY. A hosting platform packages each server route separately, and it decides what a function carries from the build file trace. That
 * trace follows *literal* path components, and an exact-file `outputFileTracingIncludes` entry is not honoured for every bundle. A
 * declaration, dictionary, actions policy, brand asset or authored source read through a computed path therefore exists in the development
 * checkout and is **absent** from an independently packaged function — which is exactly how a published Page refused its own address on the
 * platform while the same decision succeeded in a route handler, and how `next start` inside the complete checkout proved nothing about the
 * deployment.
 *
 * WHAT IT DOES. It reads the build's own emitted file-trace manifests (`nft.json` under `.next/server`) — the artifact contract a platform
 * consumes — and enforces four invariants:
 *   1. Every declared consumer bundle physically carries every input its own module graph reads.
 *   2. Every emitted `.nft.json` trace under `.next/server` is explicitly classified as either a declared consumer or a declared non-consumer.
 *   3. Non-consuming bundles (`app/icon.svg`, `app/_global-error`) carry zero `deployment/` and zero `public/brand/` paths, and
 *      `app/api/brand` carries zero `deployment/` paths.
 *   4. Every emitted trace stays free of non-delivery paths (`.docs/`, `.seaop/`, `.temp/`, `.working-trees/`, `tests/`, `.github/`,
 *      `.git/` and segment-anchored `.env*`).
 *
 * WHAT IT DOES NOT DO. It does not decide publication, widen tracing, add an input to a bundle or read authored content. A missing input,
 * unclassified trace or forbidden leak is reported as a failure of the build, before any deployment resource is spent.
 *
 * SENSITIVITY. `--self-test` runs the same checker over synthetic server trees that omit each required input, bleed restricted prefixes,
 * leave an emitted trace unclassified or inject each forbidden path, and fails unless every defect is caught — cleaning up its `.temp/`
 * fixture in `finally`. A gate that cannot fail is not a gate.
 *
 * PROVENANCE. Original **Uno-owned** implementation, class **NEW**. No dependency beyond Node's own modules.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");

/** The declarations a committed installation ships, as the trace expresses them (always `/`-separated). */
const DECLARATIONS = Object.freeze([
  "deployment/efs/manifest.json",
  "deployment/uno.config.json",
  "deployment/site.config.json",
]);

/** One authored source the starter installation publishes; consuming bundles must be able to read it. */
const AUTHORED_SOURCE = "deployment/efs/content/home.en-001.json";

/** The owned-media zone the starter Components Page declares; consuming Page and serving bundles must carry it. */
const OWNED_MEDIA = "deployment/efs/capsule/";

/** The default authored locale dictionary; the Page and global not-found bundles must carry it. */
const DICTIONARY = "deployment/i18n/en-001.json";

/** The installation actions and place declaration; Page and OG bundles must carry it. */
const ACTIONS_POLICY = "deployment/actions.config.json";

/** The neutral Foundation Uno brand mark; bundles that mediate or project brand artwork must carry it. */
const BRAND_ASSET = "public/brand/uno-logo.svg";

/** Restricted trace prefixes checked on non-consuming and brand-only bundles. */
const DEPLOYMENT_PREFIX = /(?:^|\/)deployment\//u;
const BRAND_PREFIX = /(?:^|\/)public\/brand\//u;

/** Non-delivery paths forbidden from every emitted `.nft.json` manifest under `.next/server`. */
const FORBIDDEN_PATTERNS = Object.freeze([
  Object.freeze({ label: ".docs/", pattern: /(?:^|\/)\.docs\//u }),
  Object.freeze({ label: ".seaop/", pattern: /(?:^|\/)\.seaop\//u }),
  Object.freeze({ label: ".temp/", pattern: /(?:^|\/)\.temp\//u }),
  Object.freeze({ label: ".working-trees/", pattern: /(?:^|\/)\.working-trees\//u }),
  Object.freeze({ label: "tests/", pattern: /(?:^|\/)tests\//u }),
  Object.freeze({ label: ".github/", pattern: /(?:^|\/)\.github\//u }),
  Object.freeze({ label: ".git/", pattern: /(?:^|\/)\.git\//u }),
  // Segment-anchored so `deployment/uno.env.example` and `setup-node-env.external.js` are never falsely matched.
  Object.freeze({ label: ".env", pattern: /(?:^|\/)\.env(?:\.|$)/u }),
]);

/**
 * The complete consumer matrix (19 bundles), aligned to each bundle's own module graph.
 *
 * A bundle may carry additional traced files through shared chunks, but it must carry at least every input listed in its `requires`
 * array and zero inputs matching any pattern in its `forbids` array.
 */
const CONSUMERS = Object.freeze([
  {
    bundle: "app/(site)/[...segments]/page.js.nft.json",
    label: "the published Page document",
    requires: [...DECLARATIONS, AUTHORED_SOURCE, OWNED_MEDIA, DICTIONARY, ACTIONS_POLICY, BRAND_ASSET],
  },
  {
    bundle: "middleware.js.nft.json",
    label: "the refusal responder",
    requires: [...DECLARATIONS, AUTHORED_SOURCE, OWNED_MEDIA],
  },
  {
    bundle: "app/api/uno-health/route.js.nft.json",
    label: "the operational health route",
    requires: [...DECLARATIONS, AUTHORED_SOURCE, OWNED_MEDIA],
  },
  {
    // `UNO-HOST-01A`: readiness proves an eligible public Home, so its bundle must carry the exact authored Home file it plans — the same
    // needle the Page consumer uses, never a directory prefix. `next.config.ts` traces the whole authored tree, so a prefix could never
    // fail and would prove nothing.
    bundle: "app/api/uno-ready/route.js.nft.json",
    label: "the readiness route",
    requires: [...DECLARATIONS, AUTHORED_SOURCE],
  },
  {
    bundle: "app/robots.txt/route.js.nft.json",
    label: "the robots endpoint",
    requires: [...DECLARATIONS, AUTHORED_SOURCE],
  },
  {
    bundle: "app/sitemap.xml/route.js.nft.json",
    label: "the sitemap endpoint",
    requires: [...DECLARATIONS, AUTHORED_SOURCE],
  },
  {
    bundle: "app/uno-media/[...segments]/route.js.nft.json",
    label: "the owned-media route",
    requires: [...DECLARATIONS, AUTHORED_SOURCE, OWNED_MEDIA],
  },
  {
    bundle: "app/(demo)/page.js.nft.json",
    label: "the demonstration introduction document",
    requires: [...DECLARATIONS, AUTHORED_SOURCE],
  },
  {
    bundle: "app/_not-found/page.js.nft.json",
    label: "the global not-found document",
    requires: [...DECLARATIONS, AUTHORED_SOURCE, DICTIONARY],
  },
  {
    // Calls `planUnoServingPage`; reads no dictionary.
    bundle: "app/uno-context/[[...target]]/route.js.nft.json",
    label: "the context-selector route",
    requires: [...DECLARATIONS, AUTHORED_SOURCE, OWNED_MEDIA],
  },
  {
    bundle: "app/uno-nav/[...target]/route.js.nft.json",
    label: "the navigation composition preference route",
    requires: [...DECLARATIONS, AUTHORED_SOURCE, OWNED_MEDIA],
  },
  {
    bundle: "app/uno-rail/[...target]/route.js.nft.json",
    label: "the sidebar rail preference route",
    requires: [...DECLARATIONS, AUTHORED_SOURCE, OWNED_MEDIA],
  },
  {
    bundle: "app/uno-language/[...target]/route.js.nft.json",
    label: "the language preference route",
    requires: [...DECLARATIONS, AUTHORED_SOURCE, OWNED_MEDIA],
  },
  {
    bundle: "app/uno-layout/[...target]/route.js.nft.json",
    label: "the reading-width preference route",
    requires: [...DECLARATIONS, AUTHORED_SOURCE, OWNED_MEDIA],
  },
  {
    bundle: "app/uno-theme/[...target]/route.js.nft.json",
    label: "the theme preference route",
    requires: [...DECLARATIONS, AUTHORED_SOURCE, OWNED_MEDIA],
  },
  {
    bundle: "app/api/contact/route.js.nft.json",
    label: "the contact submission route",
    requires: [...DECLARATIONS, AUTHORED_SOURCE, OWNED_MEDIA],
  },
  {
    bundle: "app/api/analytics/route.js.nft.json",
    label: "the opt-in analytics collector route",
    requires: [...DECLARATIONS, AUTHORED_SOURCE, OWNED_MEDIA],
  },
  {
    bundle: "app/api/brand/[file]/route.js.nft.json",
    label: "the mediated brand asset route",
    requires: [BRAND_ASSET],
    forbids: Object.freeze([Object.freeze({ label: "deployment/", pattern: DEPLOYMENT_PREFIX })]),
  },
  {
    // Reads SEO facts, actions policy, brand artwork and Page media; reads no dictionary.
    bundle: "app/og/[...segments]/route.js.nft.json",
    label: "the OpenGraph image route",
    requires: [...DECLARATIONS, AUTHORED_SOURCE, OWNED_MEDIA, ACTIONS_POLICY, BRAND_ASSET],
  },
]);

/**
 * Emitted server bundles that must consume neither `deployment/` nor `public/brand/` inputs (2 bundles).
 */
const NON_CONSUMERS = Object.freeze([
  {
    bundle: "app/icon.svg/route.js.nft.json",
    label: "the platform icon route",
    forbids: Object.freeze([
      Object.freeze({ label: "deployment/", pattern: DEPLOYMENT_PREFIX }),
      Object.freeze({ label: "public/brand/", pattern: BRAND_PREFIX }),
    ]),
  },
  {
    bundle: "app/_global-error/page.js.nft.json",
    label: "the global error document",
    forbids: Object.freeze([
      Object.freeze({ label: "deployment/", pattern: DEPLOYMENT_PREFIX }),
      Object.freeze({ label: "public/brand/", pattern: BRAND_PREFIX }),
    ]),
  },
]);

/** Enumerate every `.nft.json` manifest under `serverRoot`, in sorted `/`-separated relative form. */
function listEmittedTraces(serverRoot) {
  const found = [];
  const walk = (directory) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const fullPath = join(directory, entry.name);
      if (entry.isDirectory()) walk(fullPath);
      else if (entry.isFile() && entry.name.endsWith(".nft.json")) {
        found.push(relative(serverRoot, fullPath).replaceAll("\\", "/"));
      }
    }
  };
  walk(serverRoot);
  return found.sort();
}

/** Every traced path of one bundle in `/`-separated form, or `null` when the bundle emitted no trace. */
function tracedFiles(serverRoot, bundle) {
  const path = join(serverRoot, ...bundle.split("/"));
  if (!existsSync(path)) return null;
  const manifest = JSON.parse(readFileSync(path, "utf8"));
  const files = Array.isArray(manifest.files) ? manifest.files : [];
  return files.map((entry) => String(entry).replaceAll("\\", "/"));
}

/** The inputs of one bundle that its trace does not carry. */
function missingInputs(traced, requires) {
  return requires.filter((needle) => !traced.some((file) => file.includes(needle)));
}

/** Any traced paths matching a bundle-specific forbidden prefix rule. */
function forbiddenRuleHits(traced, rules) {
  const hits = [];
  for (const rule of rules ?? []) {
    const matched = traced.find((file) => rule.pattern.test(file));
    if (matched !== undefined) hits.push(`${rule.label} (${matched})`);
  }
  return hits;
}

/** Check one consuming bundle against its required and forbidden contracts. */
function checkBundle(serverRoot, consumer) {
  const traced = tracedFiles(serverRoot, consumer.bundle);
  if (traced === null) {
    return { ok: false, message: `${consumer.label}: no file trace was emitted for ${consumer.bundle}` };
  }
  const missing = missingInputs(traced, consumer.requires);
  if (missing.length > 0) {
    return { ok: false, message: `${consumer.label} cannot read ${missing.join(", ")} — the packaged function does not carry it` };
  }
  const bleed = forbiddenRuleHits(traced, consumer.forbids);
  if (bleed.length > 0) {
    return { ok: false, message: `${consumer.label}: forbidden bleed detected (${bleed.join(", ")})` };
  }
  return { ok: true, message: `${consumer.label}: carries all ${consumer.requires.length} inputs it reads` };
}

/** Check one non-consuming bundle for existence and zero deployment/brand bleed. */
function checkNonConsumer(serverRoot, entry) {
  const traced = tracedFiles(serverRoot, entry.bundle);
  if (traced === null) {
    return { ok: false, message: `${entry.label}: no file trace was emitted for ${entry.bundle}` };
  }
  const bleed = forbiddenRuleHits(traced, entry.forbids);
  if (bleed.length > 0) {
    return { ok: false, message: `${entry.label}: non-consumer carried forbidden inputs (${bleed.join(", ")})` };
  }
  return { ok: true, message: `${entry.label}: clean non-consumer (0 deployment/brand inputs)` };
}

/** Evaluate a complete server trace tree against consumers, non-consumers, classification completeness and containment. */
function auditServerTraces(serverRoot, consumers = CONSUMERS, nonConsumers = NON_CONSUMERS) {
  const results = [];
  const classified = new Set();

  for (const consumer of consumers) {
    classified.add(consumer.bundle);
    results.push(checkBundle(serverRoot, consumer));
  }
  for (const entry of nonConsumers) {
    classified.add(entry.bundle);
    results.push(checkNonConsumer(serverRoot, entry));
  }

  const emitted = listEmittedTraces(serverRoot);
  const unclassified = emitted.filter((bundle) => !classified.has(bundle));
  if (unclassified.length > 0) {
    results.push({
      ok: false,
      message: `classification completeness: ${unclassified.length} unclassified trace(s) emitted (${unclassified.join(", ")})`,
    });
  } else {
    results.push({
      ok: true,
      message: `classification completeness: all ${emitted.length} emitted traces classified (${consumers.length} consumers + ${nonConsumers.length} non-consumers)`,
    });
  }

  const leaks = [];
  for (const bundle of emitted) {
    const traced = tracedFiles(serverRoot, bundle) ?? [];
    for (const file of traced) {
      for (const rule of FORBIDDEN_PATTERNS) {
        if (rule.pattern.test(file)) leaks.push(`${bundle} -> ${rule.label} (${file})`);
      }
    }
  }
  if (leaks.length > 0) {
    results.push({
      ok: false,
      message: `trace containment: ${leaks.length} forbidden path(s) leaked (${leaks.slice(0, 5).join("; ")})`,
    });
  } else {
    results.push({
      ok: true,
      message: `trace containment: 0 forbidden paths across ${emitted.length} emitted traces`,
    });
  }

  return results;
}

/** Write one synthetic `.nft.json` manifest under `root`. */
function writeTrace(root, bundle, files) {
  const fullPath = join(root, ...bundle.split("/"));
  mkdirSync(dirname(fullPath), { recursive: true });
  writeFileSync(fullPath, JSON.stringify({ files }));
}

/** The self-test: prove refusal of every omitted input, restricted bleed, unclassified trace and forbidden path. */
function selfTest() {
  const failures = [];
  const syntheticRoot = join(ROOT, ".temp", "uno-function-input-self-test");
  const allNeedles = [...DECLARATIONS, AUTHORED_SOURCE, OWNED_MEDIA, DICTIONARY, ACTIONS_POLICY, BRAND_ASSET];
  const syntheticConsumers = Object.freeze([
    { bundle: "app/page.js.nft.json", label: "synthetic full consumer", requires: allNeedles },
    {
      bundle: "app/api/brand/route.js.nft.json",
      label: "synthetic brand consumer",
      requires: [BRAND_ASSET],
      forbids: Object.freeze([Object.freeze({ label: "deployment/", pattern: DEPLOYMENT_PREFIX })]),
    },
  ]);
  const syntheticNonConsumers = Object.freeze([
    {
      bundle: "app/icon/route.js.nft.json",
      label: "synthetic non-consumer",
      forbids: Object.freeze([
        Object.freeze({ label: "deployment/", pattern: DEPLOYMENT_PREFIX }),
        Object.freeze({ label: "public/brand/", pattern: BRAND_PREFIX }),
      ]),
    },
  ]);

  const safeNonMatching = [
    "../deployment/uno.env.example",
    "../node_modules/next/dist/server/setup-node-env.external.js",
  ];
  const completePage = [...allNeedles.map((entry) => `../${entry}`), ...safeNonMatching];
  const completeBrand = [`../${BRAND_ASSET}`, "../node_modules/next/dist/server/setup-node-env.external.js"];
  const completeNonConsumer = ["../node_modules/next/dist/server/setup-node-env.external.js"];

  const resetCleanTree = () => {
    rmSync(syntheticRoot, { recursive: true, force: true });
    mkdirSync(syntheticRoot, { recursive: true });
    writeTrace(syntheticRoot, syntheticConsumers[0].bundle, completePage);
    writeTrace(syntheticRoot, syntheticConsumers[1].bundle, completeBrand);
    writeTrace(syntheticRoot, syntheticNonConsumers[0].bundle, completeNonConsumer);
  };

  try {
    // 1. Clean baseline must pass, including safe paths like `uno.env.example` and `setup-node-env.external.js`.
    resetCleanTree();
    const baseline = auditServerTraces(syntheticRoot, syntheticConsumers, syntheticNonConsumers);
    if (baseline.some((entry) => !entry.ok)) {
      failures.push(`a complete synthetic server tree was rejected: ${baseline.filter((e) => !e.ok).map((e) => e.message).join("; ")}`);
    }

    // 2. Omitting every individual required input (all 8 needles) must be caught.
    for (const omitted of allNeedles) {
      resetCleanTree();
      writeTrace(
        syntheticRoot,
        syntheticConsumers[0].bundle,
        completePage.filter((entry) => !entry.includes(omitted)),
      );
      const verdicts = auditServerTraces(syntheticRoot, syntheticConsumers, syntheticNonConsumers);
      if (verdicts.every((entry) => entry.ok)) failures.push(`an omitted ${omitted} was not caught`);
    }

    // 3. A missing consumer trace must be caught.
    resetCleanTree();
    if (checkBundle(syntheticRoot, { ...syntheticConsumers[0], bundle: "absent.js.nft.json" }).ok) {
      failures.push("a missing bundle was not caught");
    }

    // 4. Restricted deployment/brand bleed into api/brand or non-consumers must be caught.
    resetCleanTree();
    writeTrace(syntheticRoot, syntheticConsumers[1].bundle, [...completeBrand, "../deployment/efs/manifest.json"]);
    if (auditServerTraces(syntheticRoot, syntheticConsumers, syntheticNonConsumers).every((entry) => entry.ok)) {
      failures.push("deployment/ bleed into api/brand was not caught");
    }

    for (const leaked of ["../deployment/efs/manifest.json", "../public/brand/uno-logo.svg"]) {
      resetCleanTree();
      writeTrace(syntheticRoot, syntheticNonConsumers[0].bundle, [...completeNonConsumer, leaked]);
      if (auditServerTraces(syntheticRoot, syntheticConsumers, syntheticNonConsumers).every((entry) => entry.ok)) {
        failures.push(`non-consumer bleed (${leaked}) was not caught`);
      }
    }

    // 5. An unclassified emitted trace must be caught.
    resetCleanTree();
    writeTrace(syntheticRoot, "app/unexpected/route.js.nft.json", completeNonConsumer);
    if (auditServerTraces(syntheticRoot, syntheticConsumers, syntheticNonConsumers).every((entry) => entry.ok)) {
      failures.push("an unclassified emitted trace was not caught");
    }

    // 6. Every forbidden path class must be caught by the containment sweep.
    for (const injected of [
      "../.docs/plan.md",
      "../.seaop/manifest.json",
      "../.temp/scratch.json",
      "../.working-trees/copy/file.js",
      "../tests/unit/uno-dictionary.test.ts",
      "../.github/workflows/verify-u01.yml",
      "../.git/HEAD",
      "../.env",
      "../.env.local",
    ]) {
      resetCleanTree();
      writeTrace(syntheticRoot, syntheticConsumers[0].bundle, [...completePage, injected]);
      if (auditServerTraces(syntheticRoot, syntheticConsumers, syntheticNonConsumers).every((entry) => entry.ok)) {
        failures.push(`forbidden leaked path (${injected}) was not caught`);
      }
    }
  } finally {
    rmSync(syntheticRoot, { recursive: true, force: true });
  }

  return failures;
}

if (process.argv.includes("--self-test")) {
  const failures = selfTest();
  for (const failure of failures) console.error(`FAIL self-test: ${failure}`);
  console.log(`verify-u07-function-inputs: self-test ${failures.length === 0 ? "passed" : "FAILED"}`);
  process.exit(failures.length === 0 ? 0 : 1);
}

const serverRoot = join(ROOT, ".next", "server");
if (!existsSync(serverRoot)) {
  console.error("verify-u07-function-inputs: no build found — run the build first");
  process.exit(1);
}

const results = auditServerTraces(serverRoot);
let failed = 0;
for (const verdict of results) {
  if (verdict.ok) console.log(`PASS ${verdict.message}`);
  else {
    failed += 1;
    console.error(`FAIL ${verdict.message}`);
  }
}
console.log(`verify-u07-function-inputs: ${results.length - failed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
