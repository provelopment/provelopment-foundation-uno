/**
 * The behavioural-matrix driver.
 *
 * WHAT THIS IS. A tiny CommonJS program that the matrix test launches **once**, with its working directory set to an isolated copy of an
 * installation, so that the serving entrypoints resolve that copy as their root exactly as a real process would. It loads the *compiled*
 * serving module by absolute path — the same entrypoints the product uses, not a test double — and answers a list of requests on stdin, one JSON
 * line per answer, until stdin closes.
 *
 * WHY A CHILD PROCESS AND NOT A SEAM. The serving boundary deliberately takes no root argument: the installation a process serves is the one it
 * runs in. Adding a test-only parameter would widen a security boundary for the convenience of a test. A child process with its own working
 * directory needs no product change and no simulation — and because it is a single long-lived process, one module-level cache serves every
 * request across every mutation, which is precisely the behaviour under test.
 *
 * USAGE. `node uno-discovery-matrix-driver.cjs <compiled-serving.js>` — requests arrive as JSON lines on stdin, answers leave as JSON lines on
 * stdout. Nothing is written to the installation; the test owns the mutations.
 */
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";

/** The compiled serving entrypoints, resolved from the argument so the driver never assumes a layout. */
async function load(entry) {
  // The compiled module is CommonJS; interop exposes its named exports, and `default` carries the whole shape when it does not.
  const loaded = await import(pathToFileURL(entry).href);
  return { ...(loaded.default ?? {}), ...loaded };
}

/** Answer one request: discovery, one Page, or the sitemap — the three surfaces the matrix asserts on. */
async function answer(serving, request) {
  if (request.surface === "discovery") {
    const outcome = await serving.planUnoServingDiscovery(request.host);
    if (outcome.status !== "planned") return { status: outcome.status, reason: outcome.reason ?? null };
    return {
      status: "planned",
      entries: outcome.plan.entries.map((entry) => ({
        canonicalUrl: entry.canonicalUrl,
        routePath: entry.routePath,
        localeTag: entry.localeTag,
        title: entry.title ?? null,
      })),
      sitemapUrls: outcome.plan.sitemapUrls,
    };
  }
  if (request.surface === "sitemap") {
    const body = await serving.renderUnoServingSitemap(request.host);
    return body === null ? { status: "refused" } : { status: "rendered", body };
  }
  const outcome = await serving.planUnoServingPage({ host: request.host, pathname: request.pathname });
  if (outcome.status !== "served") return { status: outcome.status, reason: outcome.reason ?? null };
  const identity = outcome.page.identity;
  // Navigation is its own entrypoint, not a field of the page decision: it is asked with the served Page's own identity, exactly as the shell asks it.
  let navigation = null;
  try {
    const planned = await serving.planUnoServingNavigation({
      host: request.host,
      site: { facetId: identity.facetId, siteId: identity.siteId },
      localeTag: identity.localeTag,
      pageId: identity.pageId,
      pathname: identity.pathname,
    });
    navigation =
      planned.status === "planned"
        ? planned.plan.entries.map((entry) => ({ pageId: entry.pageId, href: entry.href }))
        : [];
  } catch {
    navigation = [];
  }
  return {
    status: "served",
    canonicalUrl: outcome.page.delivery.canonicalUrl,
    title: outcome.page.document.title ?? null,
    publicPage: outcome.page.delivery.public,
    navigation,
  };
}

async function main() {
  const entry = process.argv[2];
  if (entry === undefined) {
    process.stderr.write("the compiled serving module is required\n");
    process.exit(2);
  }
  const serving = await load(entry);
  // Reported once, so the test can prove the child really serves the installation it was given rather than the repository it came from.
  process.stdout.write(`${JSON.stringify({ ready: true, cwd: process.cwd() })}\n`);

  const lines = createInterface({ input: process.stdin });
  for await (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === "") continue;
    let request;
    try {
      request = JSON.parse(trimmed);
    } catch {
      process.stdout.write(`${JSON.stringify({ error: "request-not-json" })}\n`);
      continue;
    }
    try {
      process.stdout.write(`${JSON.stringify(await answer(serving, request))}\n`);
    } catch (error) {
      process.stdout.write(`${JSON.stringify({ error: String(error && error.message ? error.message : error) })}\n`);
    }
  }
}

main().catch((error) => {
  process.stderr.write(`${String(error && error.stack ? error.stack : error)}\n`);
  process.exit(1);
});
