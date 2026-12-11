/**
 * Foundation Uno — authorised **live read-only** capture (`U03`, separate mode).
 *
 * The production capture drives a local build. This is the other mode the assignment asks for: observe a **published** installation over its real HTTPS
 * origin, using only read-only `GET`s, without touching any provider, form or credential. It is deliberately incapable of more than that:
 *
 *  - the target must be `https:` and must not be loopback or a private address, so it can only ever be the published origin it names;
 *  - only `GET` is expressible — there is no method argument, no body, no cookie jar, no credential and no `Host` override (the TLS name is the authority);
 *  - redirects are recorded, never followed, and each body is bounded;
 *  - every path must be a declared, absolute, traversal-free path on that origin.
 *
 * USAGE. `node scripts/capture-live-readonly.mjs --url https://<published-origin> [--paths /,/en-001] [--out <file>]`
 *        `node scripts/capture-live-readonly.mjs --self-check`   (validates these boundaries without any network)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { request } from "node:https";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 && args[index + 1] !== undefined ? args[index + 1] : fallback;
};

const BOUND = 2 * 1024 * 1024;
const PRIVATE = /^(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|169\.254\.|::1$|\[::1\])/iu;

/** The live target, or a refusal naming why it is not one. */
const validateTarget = (value) => {
  let url = null;
  try {
    url = new URL(value);
  } catch {
    return { refusal: `${value} is not an absolute URL` };
  }
  if (url.protocol !== "https:") return { refusal: `${url.protocol} is not https; the live mode reads a published installation only` };
  if (url.username !== "" || url.password !== "") return { refusal: "credentials are not permitted in a live target" };
  if (PRIVATE.test(url.hostname)) return { refusal: `${url.hostname} is loopback or private; use the published origin` };
  if (url.pathname !== "/" || url.search !== "" || url.hash !== "") return { refusal: "the target must be an origin, without a path, query or fragment" };
  return { url };
};

/** The declared path, or a refusal. Only a GET of a clean path on this origin can be expressed. */
const validatePath = (value) => {
  if (typeof value !== "string" || !value.startsWith("/")) return { refusal: `${String(value)} is not an absolute path` };
  if (value.startsWith("//") || value.includes("..") || value.includes("\\")) return { refusal: `${value} is not a clean path` };
  return { path: value };
};

/** One bounded, redirect-preserving, read-only GET. A body beyond the bound is a refusal, not a truncated success. */
const read = (origin, path) =>
  new Promise((settle) => {
    const req = request(
      {
        protocol: "https:",
        host: origin.hostname,
        servername: origin.hostname,
        port: origin.port === "" ? 443 : Number(origin.port),
        path,
        method: "GET",
        headers: { accept: "text/html,application/xml,text/plain;q=0.9", "user-agent": "foundation-uno-live-readonly" },
        timeout: 20_000,
      },
      (res) => {
        const chunks = [];
        let size = 0;
        res.on("data", (chunk) => {
          size += chunk.length;
          if (size > BOUND) {
            req.destroy(new Error(`body exceeded ${BOUND} bytes`));
            return;
          }
          chunks.push(Buffer.from(chunk));
        });
        res.on("end", () => {
          const body = Buffer.concat(chunks);
          settle({
            path,
            status: res.statusCode ?? 0,
            location: res.headers.location ?? null,
            contentType: res.headers["content-type"] ?? null,
            cacheControl: res.headers["cache-control"] ?? null,
            strictTransportSecurity: res.headers["strict-transport-security"] ?? null,
            contentSecurityPolicy: res.headers["content-security-policy"] ?? null,
            xContentTypeOptions: res.headers["x-content-type-options"] ?? null,
            bytes: body.length,
            body: body.toString("utf8"),
          });
        });
      },
    );
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", (error) => settle({ path, status: 0, error: String(error.message) }));
    req.end();
  });

const paths = option("paths", "/,/sitemap.xml,/robots.txt,/en-001")
  .split(",")
  .map((entry) => entry.trim())
  .filter((entry) => entry !== "");

// --- boundary self-check: the mode cannot exceed a read, proved without a request -----------------------------------
if (args.includes("--self-check")) {
  const cases = [
    ["an http target is refused", validateTarget("http://published.example").refusal !== undefined],
    ["a loopback target is refused", validateTarget("https://127.0.0.1:3000").refusal !== undefined],
    ["a target carrying credentials is refused", validateTarget("https://user:pass@published.example").refusal !== undefined],
    ["a target carrying a path is refused", validateTarget("https://published.example/admin").refusal !== undefined],
    ["an https origin is accepted", validateTarget("https://published.example").url?.origin === "https://published.example"],
    ["an external path is refused", validatePath("//evil.example/x").refusal !== undefined],
    ["a traversal path is refused", validatePath("/en-001/../../etc").refusal !== undefined],
    ["a relative path is refused", validatePath("en-001").refusal !== undefined],
    ["a declared path is accepted", validatePath("/en-001").path === "/en-001"],
  ];
  let failed = 0;
  for (const [label, ok] of cases) {
    if (!ok) failed += 1;
    console.log(`${ok ? "PASS" : "FAIL"} ${label}`);
  }
  console.log(`\nlive read-only mode: ${cases.length - failed}/${cases.length} boundaries hold; no request was made`);
  if (failed > 0) process.exitCode = 1;
  process.exit();
}

// --- the live read ---------------------------------------------------------------------------------------------------
const target = validateTarget(option("url", ""));
if (target.refusal !== undefined) {
  console.error(`capture-live-readonly: ${target.refusal}`);
  process.exit(1);
}
const origin = target.url;
if (paths.length === 0) {
  console.error("capture-live-readonly: at least one declared path is required");
  process.exit(1);
}
for (const path of paths) {
  const checked = validatePath(path);
  if (checked.refusal !== undefined) {
    console.error(`capture-live-readonly: ${checked.refusal}`);
    process.exit(1);
  }
}

const observations = [];
for (const path of paths) observations.push(await read(origin, path));

const reachable = observations.filter((entry) => entry.status === 200);
const record = {
  mode: "live-readonly",
  origin: origin.origin,
  generatedAt: new Date().toISOString(),
  method: "GET",
  paths,
  observations: observations.map(({ body, ...rest }) => ({
    ...rest,
    title: /<title>([^<]*)<\/title>/u.exec(body ?? "")?.[1] ?? null,
    canonical: /<link rel="canonical" href="([^"]+)"/u.exec(body ?? "")?.[1] ?? null,
  })),
  limitations: [
    `${reachable.length}/${observations.length} paths answered 200; the live proof is limited to those responses`,
    "read-only: no form, provider, credential or write path was exercised",
    "redirects are recorded and not followed",
  ],
};

for (const entry of record.observations) {
  console.log(`${entry.status === 200 ? "PASS" : "FAIL"} ${entry.path} → ${entry.status}${entry.canonical === null ? "" : ` ${entry.canonical}`}`);
}
console.log(`\nlive read-only capture: ${reachable.length}/${observations.length} paths answered 200 at ${origin.origin}`);

const out = option("out", "");
if (out !== "") {
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify(record, null, 2)}\n`);
  console.log(`record: ${out}`);
}
if (reachable.length !== observations.length) process.exitCode = 1;

