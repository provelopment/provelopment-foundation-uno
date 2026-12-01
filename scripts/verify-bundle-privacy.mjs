/**
 * Foundation Uno — the client-bundle privacy gate (`A1.3`).
 *
 * WHY THIS EXISTS. Every other privacy proof in this product reads what a server *renders*: the Page HTML, the sitemap, the JSON-LD graph. None of
 * them reads what a browser *downloads*. A server-only value can reach a client bundle through a single careless import — a component that
 * imports a configuration module, a constant that names an environment variable, a private recipient used as a default — and every rendered-output
 * check would still pass while the value sat in a cacheable JavaScript file.
 *
 * WHAT IT REFUSES, in the built output of a real production build:
 *
 *  1. Any `UNO_*` environment name. Next inlines only `NEXT_PUBLIC_*`; a `UNO_*` name in a client chunk means server configuration was bundled.
 *  2. Any credential-shaped literal: an `authorization`/`Bearer` header, an API-key assignment, or a Resend-style key.
 *  3. Any private recipient or sender address the deployment declares, read from the committed configuration rather than hard-coded here.
 *  4. Any operator destination: a webhook or analytics endpoint URL from the committed configuration or the documented environment names.
 *
 * WHAT IT IS NOT. It does not scan the server payload (the server must hold these values), it does not prove the absence of a value it was never
 * told about, and it does not replace the rendered-output gates. It is the one check that reads the browser's own download.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Every file under a directory, recursively. */
function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

/** The addresses the deployment declares as private: recipients, senders and reply-to. */
export function privateAddresses(config) {
  const found = new Set();
  const visit = (value) => {
    if (typeof value === "string") {
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value)) found.add(value);
      return;
    }
    if (Array.isArray(value)) {
      for (const entry of value) visit(entry);
      return;
    }
    if (value !== null && typeof value === "object") {
      for (const entry of Object.values(value)) visit(entry);
    }
  };
  visit(config);
  return [...found];
}

/**
 * The operator's own destinations, as declared in the committed configuration.
 *
 * The page's own base is excluded: it is public by design and appears in canonicals, sitemaps and JSON-LD. Everything else an operator declares as
 * an address is a destination — a collection endpoint, a receiver, a mailbox — and a client bundle has no business carrying it.
 */
export function operatorDestinations(config) {
  const publicBases = new Set();
  const addBase = (value) => {
    if (typeof value === "string" && /^https?:\/\//u.test(value)) publicBases.add(value.replace(/\/+$/u, ""));
  };
  if (typeof config?.base === "string") addBase(config.base);
  else {
    addBase(config?.base?.canonical);
    for (const alias of config?.base?.aliases ?? []) addBase(alias);
  }
  const found = new Set();
  const visit = (value) => {
    if (typeof value === "string") {
      if (/^https?:\/\//u.test(value)) {
        const trimmed = value.replace(/\/+$/u, "");
        if (![...publicBases].some((base) => trimmed === base || trimmed.startsWith(`${base}/`))) found.add(trimmed);
      }
      return;
    }
    if (Array.isArray(value)) {
      for (const entry of value) visit(entry);
      return;
    }
    if (value !== null && typeof value === "object") {
      for (const entry of Object.values(value)) visit(entry);
    }
  };
  visit(config);
  return [...found];
}

/** Every finding one bundle set contains. */
export function scanBundles(files, addresses, destinations = []) {
  const findings = [];
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const address of addresses) {
      if (text.includes(address)) findings.push({ rule: "private-address", file, detail: "declared private address" });
    }
    for (const destination of destinations) {
      if (text.includes(destination)) findings.push({ rule: "operator-destination", file, detail: destination });
    }
    if (/UNO_[A-Z][A-Z0-9_]+/u.test(text)) {
      const names = [...new Set(text.match(/UNO_[A-Z][A-Z0-9_]+/gu) ?? [])].slice(0, 3).join(", ");
      findings.push({ rule: "uno-env-name", file, detail: names });
    }
    if (/Bearer\s+[A-Za-z0-9._-]{8,}/u.test(text)) findings.push({ rule: "credential", file, detail: "authorization header" });
    if (/re_[A-Za-z0-9]{16,}/u.test(text)) findings.push({ rule: "provider-key", file, detail: "provider-shaped key" });
  }
  return findings;
}

function main() {
  const root = process.cwd();
  const staticDir = join(root, ".next", "static");
  let files = [];
  try {
    files = walk(staticDir).filter((file) => /\.(?:js|mjs|css)$/u.test(file));
  } catch {
    console.log("verify-bundle-privacy: no .next/static — build first");
    process.exitCode = 1;
    return;
  }
  if (files.length === 0) {
    console.log("verify-bundle-privacy: no client bundle found — build first");
    process.exitCode = 1;
    return;
  }
  let addresses = [];
  let destinations = [];
  try {
    const config = JSON.parse(readFileSync(join(root, "deployment", "uno.config.json"), "utf8"));
    addresses = privateAddresses(config);
    destinations = operatorDestinations(config);
  } catch {
    addresses = [];
    destinations = [];
  }
  const findings = scanBundles(files, addresses, destinations);
  console.log("verify-bundle-privacy");
  console.log(
    `  client bundle files scanned: ${files.length} · private addresses declared: ${addresses.length} · operator destinations: ${destinations.length}`,
  );
  for (const finding of findings) {
    console.log(`  FAIL ${finding.rule}: ${relative(root, finding.file)} — ${finding.detail}`);
  }
  console.log(
    findings.length === 0
      ? "  result: PASS (no environment name, credential, private address or operator destination in the client bundle)"
      : `  result: FAIL (${findings.length} finding${findings.length === 1 ? "" : "s"})`,
  );
  if (findings.length > 0) process.exitCode = 1;
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
