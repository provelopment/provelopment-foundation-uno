/**
 * Foundation Uno — readiness proved from the declarations, in both accepted declaration forms (`UNO-HOST-01A`).
 *
 * WHAT THIS PROVES. `/api/uno-ready` is a real proof, not a liveness banner. The pure decision maps three facts onto one closed
 * vocabulary; the composition proves an eligible **public** Home from the validated declarations alone — for the version-2 Site-bound
 * form (`T2`) and for the version-1 single-Site form (`T9`) — and refuses when the declarations are unreadable (`T3`) or no public Home
 * can be proved. The route answers with no internals and takes no request parameter (`T4`), and the wiring that keeps it packaged,
 * reachable and provider-free is asserted against the files that own it (`T5`).
 *
 * WHY THE ENVIRONMENT IS CLEARED. A readiness answer must depend on the declarations, not on whatever deployment statement this shell
 * happens to carry, so every case states the absence it needs and the environment is restored afterwards.
 */
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";

import { afterAll, describe, expect, it } from "vitest";

import { planUnoReadiness, planUnoServingPage } from "../../src/config/uno-serving";
import {
  UNO_READINESS_REASONS,
  decideUnoReadiness,
  readinessBody,
  readinessHttpStatus,
} from "../../src/core/deploy/uno-readiness";

/** The deployment statement names this suite clears, so every readiness answer is decided by the declarations alone. */
const DEPLOYMENT_NAMES = [
  "VERCEL",
  "VERCEL_ENV",
  "VERCEL_PROJECT_PRODUCTION_URL",
  "UNO_CANONICAL_ORIGIN",
  "UNO_HOSTED",
  "UNO_TRUST_FORWARDED_HEADERS",
] as const;
const SAVED = new Map<string, string | undefined>(DEPLOYMENT_NAMES.map((name) => [name, process.env[name]]));

function clearDeploymentStatement(): void {
  for (const name of DEPLOYMENT_NAMES) delete process.env[name];
}

afterAll(() => {
  for (const name of DEPLOYMENT_NAMES) {
    const value = SAVED.get(name);
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

/** Every file under one directory, recursively, as absolute paths. */
function filesUnder(directory: string): readonly string[] {
  const out: string[] = [];
  for (const entry of readdirSync(directory, { recursive: true, withFileTypes: true })) {
    if (entry.isFile()) out.push(join(entry.parentPath, entry.name));
  }
  return out;
}

describe("the readiness decision (`T1`)", () => {
  it("maps the three facts onto the closed vocabulary, and answers ready only when all three hold", () => {
    expect(decideUnoReadiness({ declarationsReadable: false, originValid: false, eligibleHome: false })).toEqual({
      ready: false,
      reason: "readiness:declarations-unavailable",
    });
    expect(decideUnoReadiness({ declarationsReadable: true, originValid: false, eligibleHome: false })).toEqual({
      ready: false,
      reason: "readiness:origin-invalid",
    });
    expect(decideUnoReadiness({ declarationsReadable: true, originValid: true, eligibleHome: false })).toEqual({
      ready: false,
      reason: "readiness:no-eligible-home",
    });
    expect(decideUnoReadiness({ declarationsReadable: true, originValid: true, eligibleHome: true })).toEqual({
      ready: true,
    });
    // Unreadable declarations win: an origin and a Home cannot be judged from declarations that were not read.
    expect(decideUnoReadiness({ declarationsReadable: false, originValid: true, eligibleHome: true })).toEqual({
      ready: false,
      reason: "readiness:declarations-unavailable",
    });
  });

  it("maps ready to 200 and every not-ready reason to 503", () => {
    expect(readinessHttpStatus({ ready: true })).toBe(200);
    for (const reason of UNO_READINESS_REASONS) {
      expect(readinessHttpStatus({ ready: false, reason })).toBe(503);
    }
  });

  it("emits only a status and a closed reason", () => {
    expect(readinessBody({ ready: true })).toEqual({ status: "ready" });
    for (const reason of UNO_READINESS_REASONS) {
      const body = readinessBody({ ready: false, reason });
      expect(body).toEqual({ status: "not-ready", reason });
      // Exactly two keys, and the reason is always a member of the closed set.
      expect(Object.keys(body).sort()).toEqual(["reason", "status"]);
      expect(UNO_READINESS_REASONS).toContain((body as { reason: string }).reason);
    }
  });
});

describe("the readiness proof (`T2`, `T3`, `T9`)", () => {
  it("proves the version-2 entry Site's public Home at its declared locale-root address (`T2`)", async () => {
    clearDeploymentStatement();
    await expect(planUnoReadiness()).resolves.toEqual({ ready: true });

    // The address readiness planned is the entry binding's own declared one: proved again through the ordinary serving decision, so the
    // two authorities cannot disagree about which Home makes this installation ready.
    const served = await planUnoServingPage({ host: "uno-starter.example", pathname: "/en-001" });
    expect(served.status).toBe("served");
    if (served.status !== "served") return;
    expect(served.page.delivery.public).toBe(true);
    expect(served.page.delivery.canonicalUrl).toBe("https://uno-starter.example/en-001");
    expect(`${served.page.identity.facetId}/${served.page.identity.siteId}`).toBe("foundation/main");
  });

  it("answers declarations-unavailable against a root that carries no deployment at all (`T3`)", async () => {
    clearDeploymentStatement();
    const root = mkdtempSync(join(tmpdir(), "uno-ready-empty-"));
    try {
      await expect(planUnoReadiness(root)).resolves.toEqual({
        ready: false,
        reason: "readiness:declarations-unavailable",
      });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("answers origin-invalid when the declarations are readable but the stated origin is refused", async () => {
    clearDeploymentStatement();
    // A present, invalid operator statement always refuses at its own strength — it never falls back to the reserved origin.
    process.env.UNO_CANONICAL_ORIGIN = "http://plaintext.example";
    await expect(planUnoReadiness()).resolves.toEqual({ ready: false, reason: "readiness:origin-invalid" });
  });

  it("proves a version-1 single-Site public Home, and refuses when it cannot be proved (`T9`)", async () => {
    clearDeploymentStatement();
    const fixture = mkdtempSync(join(tmpdir(), "uno-ready-v1-"));
    const deployment = join(fixture, "deployment");
    cpSync(join(process.cwd(), "deployment"), deployment, { recursive: true });
    writeFileSync(
      join(deployment, "uno.config.json"),
      `${JSON.stringify(
        {
          version: 1,
          entityId: "e_7a3knkx60eacyhca7a0cr1k6e1",
          selectedSite: { facetId: "foundation", siteId: "main" },
          languagePreferences: { en: "en-001" },
          base: { canonical: "https://uno-starter.example", aliases: [] },
        },
        null,
        2,
      )}\n`,
    );
    try {
      // The legacy form is live: the same public Home is proven at the same locale-root address.
      await expect(planUnoReadiness(fixture)).resolves.toEqual({ ready: true });

      // The same declaration, with the Home's authored source gone, proves no eligible Home — readiness refuses rather than guessing.
      unlinkSync(join(deployment, "efs", "content", "home.en-001.json"));
      await expect(planUnoReadiness(fixture)).resolves.toEqual({
        ready: false,
        reason: "readiness:no-eligible-home",
      });
    } finally {
      rmSync(fixture, { recursive: true, force: true });
    }
  });
});

describe("the readiness route (`T4`, `T5`)", () => {
  it("serves readiness with no internals and declares no request parameter (`T4`)", async () => {
    clearDeploymentStatement();
    const { GET } = await import("../../src/app/api/uno-ready/route");
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");

    const text = await response.text();
    expect(JSON.parse(text)).toEqual({ status: "ready" });
    for (const internal of ["origin", "host", "path", "port", "env", "deployment", "sha"]) {
      expect(text.includes(`"${internal}"`), `the body carries ${internal}`).toBe(false);
    }

    // The handler cannot read the inbound host because it has nothing to read it from.
    const source = readFileSync(join(process.cwd(), "src", "app", "api", "uno-ready", "route.ts"), "utf8");
    expect(source).toMatch(/export async function GET\(\): Promise<NextResponse>/u);
    expect(source).not.toMatch(/GET\(\s*request/u);
  });

  it("wires the readiness bundle, keeps the route reachable and the runtime provider-free (`T5`)", () => {
    const root = process.cwd();
    const nextConfig = readFileSync(join(root, "next.config.ts"), "utf8");
    expect(nextConfig).toContain("'/api/uno-ready': UNO_DEPLOYMENT_INPUTS");

    const vercel = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8")) as {
      functions?: Record<string, { includeFiles?: string }>;
    };
    expect(vercel.functions?.["src/app/api/uno-ready/route.ts"]?.includeFiles).toBe("deployment/**");

    const gate = readFileSync(join(root, "scripts", "verify-u07-function-inputs.mjs"), "utf8");
    expect(gate).toContain('"app/api/uno-ready/route.js.nft.json"');
    expect(gate).toMatch(/requires: \[\.\.\.DECLARATIONS, AUTHORED_SOURCE\]/u);

    // `/api` is excluded twice by the refusal responder, so a route handler is never answered by it.
    const proxy = readFileSync(join(root, "src", "proxy.ts"), "utf8");
    expect(proxy).toMatch(/const EXCLUDED_PREFIXES[\s\S]*?'\/api'/u);
    expect(proxy).toContain("matcher: ['/((?!_next/|uno-media/|api/|");

    const sourceFiles = filesUnder(join(root, "src")).filter((file) => /\.(?:ts|tsx)$/u.test(file));
    for (const file of sourceFiles) {
      const text = readFileSync(file, "utf8");
      expect(text.includes("RAILWAY_"), relative(root, file)).toBe(false);
    }

    // The one approved collector stays confined to the demonstration group and off unless an operator asks for it.
    const importers = sourceFiles.filter((file) => readFileSync(file, "utf8").includes("@vercel/analytics"));
    expect(importers.map((file) => relative(root, file).split(sep).join("/"))).toEqual(["src/app/(demo)/layout.tsx"]);
    const demoLayout = readFileSync(importers[0] as string, "utf8");
    expect(demoLayout).toContain('process.env.UNO_DEMO_ANALYTICS === "1"');
  });
});
