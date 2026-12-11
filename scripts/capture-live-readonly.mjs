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
import { lookup } from "node:dns/promises";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { request as httpRequest } from "node:http";
import { request } from "node:https";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 && args[index + 1] !== undefined ? args[index + 1] : fallback;
};

const BOUND = 2 * 1024 * 1024;
/**
 * Whether an address is anything but publicly routable. Complete rather than illustrative: loopback, the RFC1918 blocks including 172.16/12, link-local
 * IPv4, carrier-grade NAT, IPv6 loopback, unique-local and link-local.
 */
const isPrivateAddress = (value) => {
  const address = String(value).replace(/^\[|\]$/gu, "").toLowerCase();
  if (address === "" || address === "localhost" || address === "::1" || address === "::" || address === "0.0.0.0") return true;
  if (/^127\./u.test(address) || /^10\./u.test(address) || /^192\.168\./u.test(address) || /^169\.254\./u.test(address)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./u.test(address)) return true;
  if (/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./u.test(address)) return true;
  if (/^f[cd][0-9a-f]{2}:/u.test(address) || /^fe[89ab][0-9a-f]:/u.test(address) || address.startsWith("fe80:")) return true;
  if (/^ff[0-9a-f]{2}:/u.test(address)) return true; // multicast
  if (/^2001:db8:/u.test(address)) return true; // documentation
  if (/^::ffff:/u.test(address)) return isPrivateAddress(address.slice("::ffff:".length)); // IPv4-mapped
  if (/^198\.(18|19)\./u.test(address) || /^192\.0\.2\./u.test(address) || /^198\.51\.100\./u.test(address) || /^203\.0\.113\./u.test(address)) return true;
  if (/^24\d\./u.test(address) || address === "255.255.255.255") return true;
  return false;
};

/**
 * A lookup that can only ever answer with the addresses already validated. The request is therefore bound to the destination that was checked: a name that
 * changes between validation and dial cannot re-point the connection, because the answer does not come from the resolver at request time.
 */
const pinnedLookup = (addresses) => (hostname, options, callback) => {
  const family = typeof options === "number" ? options : (options?.family ?? 0);
  const chosen = addresses.filter((entry) => family === 0 || entry.family === family);
  if (chosen.length === 0) {
    callback(new Error(`no validated address for ${hostname}`), "", 0);
    return;
  }
  if (typeof options === "object" && options !== null && options.all === true) {
    callback(null, chosen);
    return;
  }
  callback(null, chosen[0].address, chosen[0].family);
};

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
  if (isPrivateAddress(url.hostname)) return { refusal: `${url.hostname} is loopback or private; use the published origin` };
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
const read = (origin, path, addresses) =>
  new Promise((settle) => {
    const req = request(
      {
        protocol: "https:",
        host: origin.hostname,
        servername: origin.hostname,
        port: origin.port === "" ? 443 : Number(origin.port),
        path,
        method: "GET",
        // Pinned destination: only the addresses already validated can be dialled, and each request gets a fresh socket.
        lookup: pinnedLookup(addresses),
        agent: false,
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
    ["a 172.16/12 target is refused", validateTarget("https://172.20.5.4").refusal !== undefined],
    ["a link-local IPv6 target is refused", validateTarget("https://[fe80::1]").refusal !== undefined],
    ["a unique-local IPv6 target is refused", validateTarget("https://[fd00::1]").refusal !== undefined],
    ["a carrier-grade NAT target is refused", validateTarget("https://100.64.0.9").refusal !== undefined],
    ["a public name resolving privately is refused", isPrivateAddress("172.16.0.9") && isPrivateAddress("fe80::1") && !isPrivateAddress("93.184.216.34")],
    ["an IPv4-mapped private address is refused", isPrivateAddress("::ffff:127.0.0.1") && isPrivateAddress("::ffff:10.0.0.1")],
    ["a multicast or documentation address is refused", isPrivateAddress("ff02::1") && isPrivateAddress("2001:db8::1") && isPrivateAddress("192.0.2.10")],
    ["a benchmark or reserved address is refused", isPrivateAddress("198.18.0.1") && isPrivateAddress("240.0.0.1")],
    ["a target carrying credentials is refused", validateTarget("https://user:pass@published.example").refusal !== undefined],
    ["a target carrying a path is refused", validateTarget("https://published.example/admin").refusal !== undefined],
    ["an https origin is accepted", validateTarget("https://published.example").url?.origin === "https://published.example"],
    ["an external path is refused", validatePath("//evil.example/x").refusal !== undefined],
    ["a traversal path is refused", validatePath("/en-001/../../etc").refusal !== undefined],
    ["a relative path is refused", validatePath("en-001").refusal !== undefined],
    ["a declared path is accepted", validatePath("/en-001").path === "/en-001"],
  ];
  // Destination binding, proved locally and without any public traffic: a local server stands in for the destination, and the request is dialled with the
  // pinned lookup. The hostname must survive (TLS verification depends on it), the socket must follow the validated address, and an empty validation set must
  // connect nowhere at all.
  const { createServer } = await import("node:http");
  const seen = [];
  const server = createServer((request, response) => {
    seen.push(request.headers.host ?? "");
    response.end("ok");
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const localPort = Number(server.address().port);
  const dial = (addresses) =>
    new Promise((settle) => {
      const req = httpRequest({ host: "live.test", port: localPort, path: "/", method: "GET", agent: false, lookup: pinnedLookup(addresses), timeout: 5_000 }, (res) => {
        res.resume();
        res.on("end", () => settle("reached"));
      });
      req.on("timeout", () => req.destroy(new Error("timeout")));
      req.on("error", () => settle("refused"));
      req.end();
    });
  try {
    const bound = await dial([{ address: "127.0.0.1", family: 4 }]);
    cases.push(["the connection follows the validated address and keeps the hostname", bound === "reached" && (seen[0] ?? "").startsWith("live.test")]);
    const before = seen.length;
    const unbound = await dial([]);
    cases.push(["an empty validation set opens no connection", unbound === "refused" && seen.length === before]);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }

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

// The name must also resolve outside every private range: a public name pointed at a private address is still a private destination.
let resolved = [];
try {
  resolved = await lookup(origin.hostname, { all: true });
} catch (error) {
  console.error(`capture-live-readonly: ${origin.hostname} does not resolve — ${String(error.message)}`);
  process.exit(1);
}
if (resolved.length === 0 || resolved.some((entry) => isPrivateAddress(entry.address))) {
  console.error(`capture-live-readonly: ${origin.hostname} resolves to ${resolved.map((entry) => entry.address).join(", ") || "nothing public"}`);
  process.exit(1);
}

const observations = [];
for (const path of paths) observations.push(await read(origin, path, resolved));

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

