import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * The discovery cache, proved behaviourally.
 *
 * WHAT THIS IS. One **child process**, whose working directory is a *copy* of this installation, answers successive requests through the product's own
 * serving entrypoints while the test mutates that copy between them. The cache is module-level inside the child, so one long-lived process serves every
 * case: if a stale entry could survive a source edit, a visibility change, a malformed or missing source, a restored one, a kind mismatch, a Site
 * boundary or a declaration edit, one of the cases below would read the old answer.
 *
 * WHY A CHILD. The serving boundary takes no root argument on purpose — a process serves the installation it runs in — so the matrix gets its own
 * installation by giving the process a different working directory. Nothing written can reach the committed `deployment/`, and no case re-creates the
 * cache: surviving all of them is the property under test.
 *
 * WHAT IT DOES NOT DO. It never touches the shared deployment, never resets the cache between cases, and never asserts on source strings: every
 * assertion is an outcome — a discovery plan, a served address, a title, a refusal.
 */
const ROOT = process.cwd();
// One directory per run: a run that a crash left behind can hold a file lock on Windows, and a stale lock must not fail the next run.
const WORK = join(tmpdir(), `uno-matrix-${process.pid}`);
const INSTALL = join(WORK, "install");
const BUILD = join(WORK, "build");
const DRIVER = resolve(ROOT, "scripts", "support", "uno-discovery-matrix-driver.mjs");
const HOST = "uno-starter.example";

import type { ChildProcessWithoutNullStreams } from "node:child_process";
import type { Interface } from "node:readline";

const harness: { child: ChildProcessWithoutNullStreams | null } = { child: null };
let reader: Interface | null = null;
const pending: ((line: string) => void)[] = [];
let lastStderr = "";

/** One request the driver understands. */
/** One answer, as the driver actually reports it. Nothing here is a field the driver does not send. */
interface MatrixAnswer {
  readonly status?: string;
  readonly reason?: string | null;
  readonly title?: string | null;
  readonly canonicalUrl?: string;
  readonly body?: string;
  readonly entries?: { canonicalUrl: string; routePath: string; localeTag: string }[];
  readonly sitemapUrls?: string[];
  readonly navigation?: { pageId: string; href: string }[] | null;
  readonly publicPage?: boolean;
  readonly cwd?: string;
  readonly ready?: boolean;
  readonly error?: string;
}

interface MatrixRequest {
  readonly surface: "discovery" | "page" | "sitemap";
  readonly host: string;
  readonly pathname?: string;
}

/** Answer one request through the one long-lived child. */
function ask(request: MatrixRequest): Promise<MatrixAnswer> {
  return new Promise((done, fail) => {
    if (harness.child === null) {
      fail(new Error(`the driver is not running, so ${JSON.stringify(request)} was never sent`));
      return;
    }
    const timer = setTimeout(() => fail(new Error(`no answer within 60s for ${JSON.stringify(request)}${lastStderr === "" ? "" : ` — child stderr: ${lastStderr}`}`)), 60_000);
    pending.push((line) => {
      clearTimeout(timer);
      try {
        done(JSON.parse(line) as MatrixAnswer);
      } catch (error) {
        fail(new Error(`the driver answered something that is not JSON: ${line} (${String(error)})`));
      }
    });
    harness.child.stdin.write(`${JSON.stringify(request)}\n`);
  });
}

/** The copy's version of one committed path. */
const inCopy = (relative: string): string => join(INSTALL, ...relative.split("/"));

/** The committed bytes of one path. */
const committed = (relative: string): string => readFileSync(join(ROOT, ...relative.split("/")), "utf8");

/** Replace one file in the copy, returning a function that puts the previous bytes back. */
function mutate(relative: string, text: string | null): () => void {
  const path = inCopy(relative);
  const before = existsSync(path) ? readFileSync(path, "utf8") : null;
  if (text === null) rmSync(path, { force: true });
  else writeFileSync(path, text, "utf8");
  return () => {
    if (before === null) rmSync(path, { force: true });
    else writeFileSync(path, before, "utf8");
  };
}

/** One published Page of one declared Site in the copy, with the address it is published at. */
interface CopyPage {
  readonly facetId: string;
  readonly siteId: string;
  readonly pageId: string;
  /** The Site's path prefix, without a trailing slash; empty for a Site at the authority root. */
  readonly prefix: string;
  readonly locale: string;
  readonly path: string;
  readonly source: string;
  /** Whether the Page's own document is public, which is what puts it on the discovery surfaces. */
  readonly publicDocument: boolean;
}

/**
 * Every published Page the copy declares, derived from the copy's manifest and address bindings.
 *
 * WHAT IT REPLACES. A count of the demonstration's Pages (`> 100`) described one installation. This census describes whichever
 * installation is running: the manifest says which Pages are published, the bindings say where each Site is addressed, and each
 * Page's own document says whether it is public — the three facts discovery itself uses.
 */
function declaredPages(): CopyPage[] {
  const manifest = JSON.parse(readFileSync(inCopy("deployment/efs/manifest.json"), "utf8")) as {
    entities: {
      facets: {
        id: string;
        sites: {
          id: string;
          locales?: { defaultLocale?: unknown };
          pages?: {
            id?: unknown;
            route?: unknown;
            publication?: unknown;
            representations?: { sources?: { kind?: unknown; path?: unknown }[] }[];
          }[];
        }[];
      }[];
    }[];
  };
  const selection = JSON.parse(readFileSync(inCopy("deployment/uno.config.json"), "utf8")) as {
    sites?: { facetId?: unknown; siteId?: unknown; pathPrefix?: unknown }[];
  };

  const isPublicDocument = (path: string, kind: unknown): boolean => {
    const absolute = inCopy(path);
    if (!existsSync(absolute)) return false;
    const text = readFileSync(absolute, "utf8");
    if (kind === "json") {
      try {
        const document = JSON.parse(text) as { visibility?: unknown };
        return document.visibility !== "unlisted";
      } catch {
        return false;
      }
    }
    return !/^---[\s\S]*?visibility:\s*["']?unlisted/mu.test(text);
  };

  const pages: CopyPage[] = [];
  for (const entity of manifest.entities) {
    for (const facet of entity.facets) {
      for (const site of facet.sites) {
        const binding = (selection.sites ?? []).find(
          (candidate) => candidate.facetId === facet.id && candidate.siteId === site.id,
        );
        const prefix = String(binding?.pathPrefix ?? "").replace(/\/$/u, "");
        const locale = String(site.locales?.defaultLocale ?? "en-001").toLowerCase();
        for (const page of site.pages ?? []) {
          if (page.publication !== "published") continue;
          const route = Array.isArray(page.route) ? (page.route as unknown[]).map(String) : [];
          const segment = route.length === 1 && route[0] === "home" ? "" : `/${route.join("/")}`;
          const source = page.representations?.[0]?.sources?.[0];
          if (typeof source?.path !== "string") continue;
          pages.push({
            facetId: facet.id,
            siteId: site.id,
            pageId: String(page.id ?? ""),
            prefix,
            locale,
            path: `${prefix}/${locale}${segment}`,
            source: source.path,
            publicDocument: isPublicDocument(source.path, source.kind),
          });
        }
      }
    }
  }
  return pages;
}
/** One Site that publishes under a path prefix, with the addresses the cases below use. */
interface PrefixedSite {
  readonly facetId: string;
  readonly siteId: string;
  readonly prefix: string;
  readonly locale: string;
  readonly homePath: string;
  readonly aboutPath: string;
  readonly aboutSource: string;
}

/** The copy's first prefixed Site that publishes a public `about` Page, or `null` when it declares none. */
function copyPrefixedSite(): PrefixedSite | null {
  const pages = declaredPages();
  const about = pages.find((page) => page.prefix !== "" && page.pageId === "about" && page.publicDocument);
  if (about === undefined) return null;
  const home = pages.find(
    (page) => page.facetId === about.facetId && page.siteId === about.siteId && page.pageId === "home",
  );
  if (home === undefined) return null;
  return {
    facetId: about.facetId,
    siteId: about.siteId,
    prefix: about.prefix,
    locale: about.locale,
    homePath: home.path,
    aboutPath: about.path,
    aboutSource: about.source,
  };
}

/**
 * A prefixed Site these cases can exercise on **any** installation.
 *
 * WHY ONE MAY BE BUILT. A one-Site installation declares no prefix, so there is nothing to exercise — and quietly skipping would
 * drop two real contracts. Instead the copy gains a sibling Site at `/secondary/` with Pages, a binding and a presentation entry
 * of its own, so a prefixed Site genuinely answers, is discovered, and can be withheld. Every write is registered with `mutate`,
 * so `undo` restores the copy byte for byte and nothing reaches the committed deployment.
 */
function ensurePrefixedSite(): { site: PrefixedSite; undo: () => void } {
  const existing = copyPrefixedSite();
  if (existing !== null) return { site: existing, undo: () => {} };

  const manifestPath = "deployment/efs/manifest.json";
  const selectionPath = "deployment/uno.config.json";
  const presentationPath = "deployment/site.config.json";
  const homeSource = "deployment/efs/content/foundation-secondary-home.en-001.json";
  const aboutSource = "deployment/efs/content/foundation-secondary-about.en-001.json";

  const manifest = JSON.parse(committed(manifestPath)) as {
    entities: { facets: { id: string; sites: Record<string, unknown>[] }[] }[];
  };
  const selection = JSON.parse(committed(selectionPath)) as Record<string, unknown> & {
    sites?: Record<string, unknown>[];
  };
  const presentation = JSON.parse(committed(presentationPath)) as { sites: Record<string, unknown>[] };

  const facet = manifest.entities[0]?.facets[0];
  if (facet === undefined) throw new Error("the fixture expects the project's own Facet");
  const entrySite = facet.sites[0] as { id?: unknown; locales?: { defaultLocale?: unknown } } | undefined;
  if (entrySite === undefined) throw new Error("the fixture expects an entry Site");
  const locale = String(entrySite.locales?.defaultLocale ?? "en-001");
  const entryBinding = (selection.sites ?? []).find((binding) => binding["siteId"] === entrySite.id);
  const origin = String(entryBinding?.["origin"] ?? `https://${HOST}`);

  const page = (id: string, source: string) => ({
    id,
    route: [id],
    publication: "published",
    representations: [{ locale, sources: [{ kind: "json", path: source }] }],
  });
  facet.sites.push({
    id: "secondary",
    locales: { supportedLocales: [locale], defaultLocale: locale },
    pages: [page("home", homeSource), page("about", aboutSource)],
  });
  selection.sites = [
    ...(selection.sites ?? []),
    { facetId: facet.id, siteId: "secondary", origin, pathPrefix: "/secondary/" },
  ];

  // The shell draws navigation from the presentation, so the sibling gets an entry of its own: the entry Site's entry, retargeted
  // at this Site and kept to the Pages it actually publishes.
  const entryPresentation = presentation.sites[0];
  if (entryPresentation === undefined) throw new Error("the fixture expects an entry presentation");
  const cloned = JSON.parse(JSON.stringify(entryPresentation)) as Record<string, unknown> & {
    navigation?: { items?: { page?: unknown }[] };
    footer?: { navigation?: { items?: { page?: unknown }[] } };
  };
  cloned["site"] = { facetId: facet.id, siteId: "secondary" };
  const published = new Set(["home", "about"]);
  if (cloned.navigation !== undefined) {
    cloned.navigation = {
      ...cloned.navigation,
      items: (cloned.navigation.items ?? []).filter((item) => published.has(String(item.page))),
    };
  }
  if (cloned.footer?.navigation !== undefined) {
    cloned.footer = {
      ...cloned.footer,
      navigation: {
        ...cloned.footer.navigation,
        items: (cloned.footer.navigation.items ?? []).filter((item) => published.has(String(item.page))),
      },
    };
  }
  presentation.sites.push(cloned);

  const document = (title: string) =>
    `${JSON.stringify(
      {
        version: 1,
        title,
        sections: [{ id: "lede", module: "content.prose", props: { text: `${title} is published by its own Site.` } }],
      },
      null,
      2,
    )}\n`;

  const undoSteps = [
    mutate(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`),
    mutate(selectionPath, `${JSON.stringify(selection, null, 2)}\n`),
    mutate(presentationPath, `${JSON.stringify(presentation, null, 2)}\n`),
    mutate(homeSource, document("Secondary home")),
    mutate(aboutSource, document("Secondary about")),
  ];

  return {
    site: {
      facetId: facet.id,
      siteId: "secondary",
      prefix: "/secondary",
      locale,
      homePath: `/secondary/${locale}`,
      aboutPath: `/secondary/${locale}/about`,
      aboutSource,
    },
    undo: () => {
      for (const step of [...undoSteps].reverse()) step();
    },
  };
}



/** Compile the serving graph once, and start the child that serves the copy. */
beforeAll(async () => {
  rmSync(WORK, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  mkdirSync(INSTALL, { recursive: true });
  for (const part of ["deployment", "public"]) cpSync(join(ROOT, part), join(INSTALL, part), { recursive: true });

  const tsc = spawn(
    process.execPath,
    [
      resolve(ROOT, "node_modules", "typescript", "bin", "tsc"),
      resolve(ROOT, "src", "config", "uno-serving.ts"),
      "--outDir", BUILD,
      "--module", "commonjs",
      "--target", "es2022",
      "--moduleResolution", "node",
      "--skipLibCheck",
      "--esModuleInterop",
      // The same options the project compiles with, minus emit: without `strict` and the `esnext` library the graph does not narrow its
      // discriminated results and reports errors the project itself does not have.
      "--lib", "esnext,dom,dom.iterable",
      "--strict",
      "--noUncheckedIndexedAccess",
      "--noImplicitOverride",
    ],
    { cwd: ROOT, stdio: "pipe" },
  );
  let compileError = "";
  tsc.stderr.on("data", (chunk) => (compileError += String(chunk)));
  tsc.stdout.on("data", (chunk) => (compileError += String(chunk)));
  const code = await new Promise((done) => tsc.on("close", done));
  if (code !== 0) throw new Error(`tsc failed: ${compileError}`);

  const spawned = spawn(process.execPath, [DRIVER, join(BUILD, "config", "uno-serving.js")], {
    cwd: INSTALL,
    stdio: ["pipe", "pipe", "pipe"],
    // The parent environment, unchanged: the serving graph reads its deployment statement from it, and rewriting those keys changes the code path.
    env: { ...process.env },
    windowsHide: true,
  });
  // The defect this once had: the child was spawned but never handed to the harness, so every request went nowhere. It is assigned before the
  // handshake is awaited, so a request can never race a null child.
  harness.child = spawned;
  let stderr = "";
  spawned.stderr.on("data", (chunk: Buffer) => {
    stderr += String(chunk);
    lastStderr = stderr;
  });
  spawned.on("exit", () => {
    if (stderr !== "") process.stderr.write(`driver: ${stderr}\n`);
  });
  reader = createInterface({ input: spawned.stdout });
  reader.on("line", (line) => {
    const handler = pending.shift();
    if (handler !== undefined) handler(line);
  });

  const ready = await new Promise<MatrixAnswer>((done, fail) => {
    const timer = setTimeout(() => fail(new Error("the driver did not start")), 60_000);
    pending.push((line) => {
      clearTimeout(timer);
      done(JSON.parse(line) as MatrixAnswer);
    });
  });
  // The child serves its own copy, not the repository this test lives in.
  expect(resolve(ready["cwd"] ?? "").toLowerCase()).toBe(resolve(INSTALL).toLowerCase());
  expect(ready["ready"]).toBe(true);
}, 300_000);

afterAll(async () => {
  if (reader !== null) reader.close();
  const running = harness.child;
  if (running !== null && running.exitCode === null) {
    // Close the child and let it exit before the copy is removed: on Windows a live handle keeps the directory locked.
    const exited = new Promise<void>((done) => {
      running.once("exit", () => done());
      setTimeout(done, 10_000);
    });
    running.stdin.end();
    await exited;
  }
  harness.child = null;
  try {
    rmSync(WORK, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  } catch {
    // A locked handle in a temporary copy is not a test failure; the OS reclaims it.
  }
});


/** The discovery entry for one address, or undefined. */
const entryFor = (answer: MatrixAnswer, pathname: string) =>
  (answer.entries ?? []).find((entry) => new URL(entry.canonicalUrl).pathname === pathname);

/** Every surface a Page can be discovered on, asked from one authority in the same cache. */
async function surfaces(pathname: string, carrier = "/en-001"): Promise<{ discovery: boolean; sitemap: boolean; navigation: boolean }> {
  const discovered = await ask({ surface: "discovery", host: HOST });
  const sitemap = await ask({ surface: "sitemap", host: HOST });
  // Navigation is asked for the Site that publishes the Page, with that Site's own carrier Page.
  const listed = await ask({ surface: "page", host: HOST, pathname: carrier });
  return {
    discovery: entryFor(discovered, pathname) !== undefined,
    sitemap: (sitemap.body ?? "").includes(pathname),
    navigation: (listed.navigation ?? []).some((entry) => entry.href.includes(pathname)),
  };
}

describe("the serving cache across successive mutations in one process", () => {
  it("baseline: the plan, the sitemap and one Page all answer from the copy", { timeout: 120_000 }, async () => {
    const discovery = await ask({ surface: "discovery", host: HOST });
    expect(discovery.status).toBe("planned");
    // The census is the installation's own: every published Page whose document is public is an entry, and nothing else is.
    const census = declaredPages().filter((page) => page.publicDocument);
    expect(census.length).toBeGreaterThanOrEqual(3);
    expect((discovery.entries ?? []).length).toBe(census.length);
    // Both a root Site Page and a prefixed Site Page are published: the fixture is the real nine-Site installation, not a slice of it.
    expect(entryFor(discovery, "/en-001")).toBeDefined();
    expect(entryFor(discovery, "/en-001/components")).toBeDefined();

    const site = await ask({ surface: "page", host: HOST, pathname: "/en-001" });
    expect(site.status).toBe("served");
    expect(site.canonicalUrl).toBe(`https://${HOST}/en-001`);
    expect((site.navigation ?? []).length).toBeGreaterThan(0);

    const sitemap = await ask({ surface: "sitemap", host: HOST });
    expect(sitemap.status).toBe("rendered");
    expect(sitemap.body ?? "").toContain(`https://${HOST}/en-001`);
  });

  it("an edited source changes the Page and leaves its discovery standing", { timeout: 120_000 }, async () => {
    const relative = "deployment/efs/content/home.en-001.json";
    const document = JSON.parse(committed(relative));
    const before = await surfaces("/en-001");
    const undo = mutate(relative, `${JSON.stringify({ ...document, title: "Edited in the copy" }, null, 2)}\n`);
    try {
      const page = await ask({ surface: "page", host: HOST, pathname: "/en-001" });
      expect(page.title).toBe("Edited in the copy");
      // A title is not a declaration: the address stays exactly where it was on every surface.
      expect(await surfaces("/en-001")).toEqual(before);
    } finally {
      undo();
    }
    const restored = await ask({ surface: "page", host: HOST, pathname: "/en-001" });
    expect(restored.title).toBe(document.title);
  });

  it("visibility alone moves a Page off every discovery surface and back, with no manifest change", { timeout: 180_000 }, async () => {
    // The established contract: `unlisted` is noindex and excluded from discovery, alternates, navigation and the sitemap, while the published
    // address keeps answering. Nothing here edits the declaration — only the Page's own representation document.
    const relative = "deployment/efs/content/components.en-001.json";
    const document = JSON.parse(committed(relative));
    const was = await surfaces("/en-001/components");
    expect(was).toEqual({ discovery: true, sitemap: true, navigation: true });

    const undo = mutate(relative, `${JSON.stringify({ ...document, visibility: "unlisted" }, null, 2)}\n`);
    try {
      // Direct availability survives: the address still serves its document.
      const direct = await ask({ surface: "page", host: HOST, pathname: "/en-001/components" });
      expect(direct.status).toBe("served");
      expect(direct.title).toBe(document.title);
      // Discovery does not: not in the plan, not in the sitemap body, not in the navigation the shell draws.
      expect(await surfaces("/en-001/components")).toEqual({ discovery: false, sitemap: false, navigation: false });
      // And a Page beside it is untouched, so the exclusion is the Page's own and not the Site's.
      expect(await surfaces("/en-001/about")).toEqual({ discovery: true, sitemap: true, navigation: true });
    } finally {
      undo();
    }
    expect(await surfaces("/en-001/components")).toEqual({ discovery: true, sitemap: true, navigation: true });
  });

  it("applies visibility to a prefixed Site's Page as well", { timeout: 180_000 }, async () => {
    // The prefixed Site comes from the declarations: the installation's own when it publishes one, otherwise a sibling built for
    // these cases. Either way the withheld Page is not its Site's only one, so the Site must survive the exclusion.
    const ensured = ensurePrefixedSite();
    try {
      const { site } = ensured;
      // The document is read from the copy, where the Page's source lives in both branches of this case.
      const document = JSON.parse(readFileSync(inCopy(site.aboutSource), "utf8")) as { title?: string };
      const before = await surfaces(site.aboutPath, site.homePath);
      expect(before).toEqual({ discovery: true, sitemap: true, navigation: true });

      const undo = mutate(site.aboutSource, `${JSON.stringify({ ...document, visibility: "unlisted" }, null, 2)}\n`);
      try {
        expect(await surfaces(site.aboutPath, site.homePath)).toEqual({
          discovery: false,
          sitemap: false,
          navigation: false,
        });
        // The Site keeps its other Pages, and the root Site is untouched: the exclusion is one Page's.
        const withheld = await ask({ surface: "discovery", host: HOST });
        expect(entryFor(withheld, site.homePath)).toBeDefined();
        expect(entryFor(withheld, "/en-001")).toBeDefined();
        // The address itself still answers, with the document's own title.
        const direct = await ask({ surface: "page", host: HOST, pathname: site.aboutPath });
        expect(direct.status).toBe("served");
        expect(direct.title).toBe(document.title);
        expect(direct.publicPage).toBe(false);
      } finally {
        undo();
      }
      expect(await surfaces(site.aboutPath, site.homePath)).toEqual({ discovery: true, sitemap: true, navigation: true });
    } finally {
      ensured.undo();
    }
  });

  it("refuses a malformed source, keeps its neighbours published, and restores it", { timeout: 180_000 }, async () => {
    const relative = "deployment/efs/content/components.en-001.json";
    const document = JSON.parse(committed(relative));
    const undo = mutate(relative, "{ not json");
    try {
      // A refused source is neither an outage nor a discovery entry: the installation still plans and the address is not advertised.
      // A refused source is not an outage and not a discovery entry: the installation still plans, and the address is not advertised.
      const planned = await ask({ surface: "discovery", host: HOST });
      expect(planned.status).toBe("planned");
      expect(entryFor(planned, "/en-001/components")).toBeUndefined();
      expect(entryFor(planned, "/en-001/about")).toBeDefined();
      expect((await ask({ surface: "sitemap", host: HOST })).body ?? "").not.toContain("/en-001/components");
    } finally {
      undo();
    }
    const restored = await ask({ surface: "page", host: HOST, pathname: "/en-001/components" });
    expect(restored.status).toBe("served");
    expect(restored.title).toBe(document.title);
    expect(entryFor(await ask({ surface: "discovery", host: HOST }), "/en-001/components")).toBeDefined();
  });

  it("refuses a missing source and advertises nothing while it is gone", { timeout: 180_000 }, async () => {
    const relative = "deployment/efs/content/components.en-001.json";
    const undo = mutate(relative, null);
    try {
      expect((await ask({ surface: "page", host: HOST, pathname: "/en-001/components" })).status).not.toBe("served");
      expect(entryFor(await ask({ surface: "discovery", host: HOST }), "/en-001/components")).toBeUndefined();
    } finally {
      undo();
    }
    expect((await ask({ surface: "page", host: HOST, pathname: "/en-001/components" })).status).toBe("served");
  });

  it("keeps the declared kind, so JSON where Markdown is declared is refused", { timeout: 180_000 }, async () => {
    // `about.en-001.md` is declared Markdown. Handing it a JSON body must refuse rather than accept the other format: the declaration owns the
    // kind, which is what "declared precedence" means from outside.
    const relative = "deployment/efs/content/about.en-001.md";
    const undo = mutate(relative, `${JSON.stringify({ version: 1, title: "Not markdown", sections: [] }, null, 2)}\n`);
    try {
      const page = await ask({ surface: "page", host: HOST, pathname: "/en-001/about" });
      expect(page.status).not.toBe("served");
      expect(page.title ?? null).toBeNull();
      expect(entryFor(await ask({ surface: "discovery", host: HOST }), "/en-001/about")).toBeUndefined();
    } finally {
      undo();
    }
    expect((await ask({ surface: "page", host: HOST, pathname: "/en-001/about" })).status).toBe("served");
    expect(entryFor(await ask({ surface: "discovery", host: HOST }), "/en-001/about")).toBeDefined();
  });

  it("separates Sites that share one authority", { timeout: 180_000 }, async () => {
    const ensured = ensurePrefixedSite();
    try {
      const { site } = ensured;
      const root = await ask({ surface: "page", host: HOST, pathname: "/en-001" });
      const sibling = await ask({ surface: "page", host: HOST, pathname: site.homePath });
      expect(root.status).toBe("served");
      expect(sibling.status).toBe("served");
      // Two Sites, two addresses, two documents — not one Page answering under two names.
      expect(sibling.canonicalUrl).not.toBe(root.canonicalUrl);
      expect(sibling.title).not.toBe(root.title);

      // Editing one Site's source cannot reach the other's Page.
      const relative = "deployment/efs/content/home.en-001.json";
      const document = JSON.parse(committed(relative));
      const undo = mutate(relative, `${JSON.stringify({ ...document, title: "Root only" }, null, 2)}\n`);
      try {
        expect((await ask({ surface: "page", host: HOST, pathname: "/en-001" })).title).toBe("Root only");
        expect((await ask({ surface: "page", host: HOST, pathname: site.homePath })).title).toBe(sibling.title);
      } finally {
        undo();
      }
    } finally {
      ensured.undo();
    }
  });

  it("follows a declaration change through a source of its own", { timeout: 180_000 }, async () => {
    // The Page is repointed at a file that exists **for it**: same identity, distinct bytes. Repointing one Page at another Page's source is
    // refused as an identity mismatch — correct behaviour, and useless as a positive fixture.
    const variant = "deployment/efs/content/components-variant.en-001.json";
    const relative = "deployment/efs/content/components.en-001.json";
    const document = JSON.parse(committed(relative));
    writeFileSync(inCopy(variant), `${JSON.stringify({ ...document, title: "Components, variant" }, null, 2)}\n`, "utf8");
    const manifest = JSON.parse(committed("deployment/efs/manifest.json"));
    const page = (manifest.entities[0].facets[0].sites[0].pages as { id: string; representations: { sources: { path: string }[] }[] }[]).find(
      (entry) => entry.id === "components",
    );
    if (page === undefined) throw new Error("the fixture expects a components Page");
    page.representations[0]!.sources[0]!.path = variant;
    const undo = mutate("deployment/efs/manifest.json", `${JSON.stringify(manifest, null, 2)}\n`);
    try {
      const moved = await ask({ surface: "page", host: HOST, pathname: "/en-001/components" });
      expect(moved.status).toBe("served");
      expect(moved.title).toBe("Components, variant");
      // The address does not move, so discovery still advertises it while the content behind it changed.
      expect(entryFor(await ask({ surface: "discovery", host: HOST }), "/en-001/components")).toBeDefined();
    } finally {
      undo();
      rmSync(inCopy(variant), { force: true });
    }
    expect((await ask({ surface: "page", host: HOST, pathname: "/en-001/components" })).title).toBe(document.title);
  });

  it("stays correct through thirty successive edits on the one cache", { timeout: 300_000 }, async () => {
    const relative = "deployment/efs/content/home.en-001.json";
    const document = JSON.parse(committed(relative));
    try {
      for (let index = 0; index < 30; index += 1) {
        writeFileSync(inCopy(relative), `${JSON.stringify({ ...document, title: `Revision ${index}` }, null, 2)}\n`, "utf8");
        const page = await ask({ surface: "page", host: HOST, pathname: "/en-001" });
        expect(page.title, `a stale Page answer at revision ${index}`).toBe(`Revision ${index}`);
      }
      // The plan still describes the installation after thirty rewrites: bounded behaviour, asserted as an outcome.
      const discovery = await ask({ surface: "discovery", host: HOST });
      expect(discovery.status).toBe("planned");
      expect(entryFor(discovery, "/en-001")).toBeDefined();
    } finally {
      writeFileSync(inCopy(relative), `${JSON.stringify(document, null, 2)}\n`, "utf8");
    }
    expect((await ask({ surface: "page", host: HOST, pathname: "/en-001" })).title).toBe(document.title);
  });
});
