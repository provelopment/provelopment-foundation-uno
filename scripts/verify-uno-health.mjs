/**
 * Foundation Uno — the health endpoint's regression coverage (`U07`).
 *
 * The endpoint reports the same decision the Site route makes, so its authority handling is a security surface: it must answer `serving` only for the
 * installation's own declared authority, and must refuse an unknown, hostile, ambiguous or malformed authority without falling back to any default host.
 * It must also stay uncached, unindexable and free of disclosure. This script exercises those cases against a running production build.
 *
 * USAGE. `node scripts/verify-uno-health.mjs [--base http://127.0.0.1:3210] [--authority <declared>]`
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { request } from "node:http";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 && args[index + 1] !== undefined ? args[index + 1] : fallback;
};

const BASE = option("base", "http://127.0.0.1:3210").replace(/\/+$/u, "");
const TRANSPORT = new URL(BASE);
const config = JSON.parse(readFileSync(new URL("../deployment/uno.config.json", import.meta.url), "utf8"));
const AUTHORITY = option("authority", new URL(config.sites[0].origin).hostname);
/** The declared origin the canonical must identify exactly, not merely prefix. */
const ORIGIN = new URL(config.sites[0].origin).origin;
/** The closed vocabulary the endpoint may answer with, so a new code cannot appear unnoticed. */
const REASONS = new Set(["serving:redirect", "serving:publication-refused", "serving:input-invalid"]);
/** A second declared authority, whose first Page is not the probe address: a genuinely valid authority that genuinely refuses. */
const SECOND = (config.sites ?? []).map((site) => new URL(site.origin)).find((origin) => origin.origin !== ORIGIN) ?? null;

// --- the transport is validated before a single request is made -----------------------------------------------------
if (TRANSPORT.protocol !== "http:" && TRANSPORT.protocol !== "https:") throw new Error(`verify-uno-health: unsupported scheme ${TRANSPORT.protocol}`);
if (!["127.0.0.1", "::1", "localhost"].includes(TRANSPORT.hostname)) {
  throw new Error(`verify-uno-health: ${TRANSPORT.hostname} is not a loopback transport; this check drives a local build`);
}

const PORT = Number(TRANSPORT.port === "" ? (TRANSPORT.protocol === "https:" ? 443 : 80) : TRANSPORT.port);
const BOUND = 256 * 1024;

/** One bounded GET under an explicit `Host`, so the authority under test is the authority the product resolves. */
const health = (host) =>
  new Promise((settle) => {
    const req = request(
      { host: TRANSPORT.hostname, port: PORT, path: "/api/uno-health", method: "GET", headers: { host, accept: "application/json" }, timeout: 20_000 },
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
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          let body = null;
          try {
            body = JSON.parse(text);
          } catch {
            body = null;
          }
          settle({ status: res.statusCode ?? 0, headers: res.headers, text, body });
        });
      },
    );
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", (error) => settle({ status: 0, headers: {}, text: "", body: null, error: String(error.message) }));
    req.end();
  });

const failures = [];
const check = (name, ok, detail = "") => {
  if (!ok) failures.push(`${name}${detail === "" ? "" : ` — ${detail}`}`);
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok || detail === "" ? "" : ` — ${detail}`}`);
};

// --- the installation's own authority reports serving ----------------------------------------------------------------
const serving = await health(AUTHORITY);
check("the declared authority answers 200", serving.status === 200, `status ${serving.status}`);
check("it reports serving", serving.body?.status === "serving", JSON.stringify(serving.body?.status));
check("it reports the authored probe address", serving.body?.address === "/en-001", String(serving.body?.address));
check(
  "the canonical it reports is exactly the authored address on the declared origin",
  String(serving.body?.canonical ?? "") === `${ORIGIN}/en-001`,
  `${String(serving.body?.canonical)} ≠ ${ORIGIN}/en-001`,
);
check("the report is never cached", String(serving.headers["cache-control"] ?? "") === "no-store", String(serving.headers["cache-control"]));
check("the report is never indexed", String(serving.headers["x-robots-tag"] ?? "").includes("noindex"), String(serving.headers["x-robots-tag"]));
check("the report is JSON", String(serving.headers["content-type"] ?? "").startsWith("application/json"), String(serving.headers["content-type"]));
check("no filesystem path is disclosed", !/([A-Za-z]:\\|\/Users\/|\/home\/|node_modules|\.next)/u.test(serving.text));
check("no environment value is disclosed", !/(NODE_ENV|process\.env|VERCEL|UNO_[A-Z_]+=)/u.test(serving.text));

// --- every authority the installation does not declare stays refused -------------------------------------------------
for (const [label, host] of [
  ["an unknown authority", "not-declared.example"],
  ["a hostile authority", "attacker.invalid"],
  ["an ambiguous authority carrying a port", `${AUTHORITY}:${PORT}`],
  ["a malformed authority naming a scheme", `http://${AUTHORITY}`],
  ["a blank authority", " "],
]) {
  const answer = await health(host);
  check(`${label} is refused`, answer.status === 503, `status ${answer.status}`);
  check(`${label} reports no page`, answer.body?.status !== "serving", JSON.stringify(answer.body?.status));
  check(
    `${label} reports a closed reason code`,
    REASONS.has(String(answer.body?.reason)),
    String(answer.body?.reason),
  );
  check(`${label} reports no fallback canonical`, answer.body?.canonical === undefined, String(answer.body?.canonical));
}

// --- and a valid declared authority whose own first Page is not the probe address refuses, with a reason from the same closed vocabulary ----
if (SECOND !== null) {
  const refusal = await health(SECOND.hostname);
  check("a second declared authority does not report serving", refusal.body?.status !== "serving", JSON.stringify(refusal.body?.status));
  check("it refuses with a closed reason code", REASONS.has(String(refusal.body?.reason)), String(refusal.body?.reason));
  check("it discloses no canonical when refusing", refusal.body?.canonical === undefined, String(refusal.body?.canonical));
}

// --- a genuine publication refusal at a valid *declared* authority, from a controlled fixture that is undone byte-for-byte -----------------
// All nine Sites share one origin, so no second authority can refuse on publication grounds. The refusal is therefore produced by making the intended
// document genuinely unpublished for the declaration's own authority, and the declaration is restored and re-hashed afterwards.
const MANIFEST = new URL("../deployment/efs/manifest.json", import.meta.url);
const manifestBytes = readFileSync(MANIFEST);
const manifestHash = createHash("sha256").update(manifestBytes).digest("hex");
try {
  const declaration = JSON.parse(manifestBytes.toString("utf8"));
  const home = declaration.entities[0].facets[0].sites[0].pages.find((page) => (page.route ?? []).length === 1 && page.route[0] === "home");
  home.publication = "draft";
  writeFileSync(MANIFEST, `${JSON.stringify(declaration, null, 2)}\n`);
  const answer = await health(AUTHORITY);
  check("a valid authority whose intended Page is unpublished refuses", answer.status === 503, `status ${answer.status}`);
  check("the refusal names the publication decision", String(answer.body?.reason) === "serving:publication-refused", String(answer.body?.reason));
  check("the refusal discloses no canonical", answer.body?.canonical === undefined, String(answer.body?.canonical));
  check("the refusal discloses no filesystem path", !/([A-Za-z]:\\|\/Users\/|\/home\/)/u.test(answer.text), String(answer.text).slice(0, 60));
} finally {
  writeFileSync(MANIFEST, manifestBytes);
  const restored = createHash("sha256").update(readFileSync(MANIFEST)).digest("hex");
  check("the declaration is restored byte-for-byte", restored === manifestHash, `${restored} ≠ ${manifestHash}`);
}

console.log(`\nhealth regression: ${failures.length === 0 ? "all cases hold" : `${failures.length} failure(s)`} for authority ${AUTHORITY} at ${BASE}`);
if (failures.length > 0) {
  for (const failure of failures) console.error(` - ${failure}`);
  process.exitCode = 1;
}

