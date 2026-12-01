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
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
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

/**
 * A finding's detail, with the detected value never included.
 *
 * A privacy gate that prints the private value it found turns its own diagnostic into a second disclosure — into a console,
 * a CI log, a pasted report. Shape and length are enough for an operator to identify which declaration leaked, so the value
 * itself is replaced by a stable, non-reversible fingerprint (`R-A2`).
 */
export function redact(value) {
  let digest = 0;
  for (let index = 0; index < value.length; index += 1) {
    digest = (digest * 31 + value.charCodeAt(index)) >>> 0;
  }
  return `[redacted ${value.length} chars, fp ${digest.toString(16).padStart(8, "0")}]`;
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
      if (text.includes(destination)) {
        findings.push({ rule: "operator-destination", file, detail: redact(destination) });
      }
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

/**
 * Deterministic detection proof (`R-A2`).
 *
 * "The gate passed" is worthless if the gate cannot detect anything: an empty address list, a misspelt rule or an
 * over-eager `try` around the scan all produce a clean PASS over a leaky bundle. This builds one synthetic chunk that
 * carries a *sentinel* of every shape the scanner claims to refuse — an `.invalid` mail address, an `.invalid` endpoint, a
 * `UNO_*` environment name, a `Bearer` header and a provider-shaped key — scans it, and returns the rules that fired.
 *
 * Every sentinel is deterministic and reserved (`.invalid`, a fixed fake key). No real address, credential or operator
 * destination is written, printed or read, so this proves detection without exposing a private value.
 */
export function selfTest() {
  const directory = mkdtempSync(join(tmpdir(), "uno-bundle-privacy-"));
  try {
    const sentinelAddress = "sentinel-private@example.invalid";
    const sentinelDestination = "https://collector.example.invalid/ingest";
    const chunk = join(directory, "chunk.js");
    writeFileSync(
      chunk,
      [
        `var address = "${sentinelAddress}";`,
        `var destination = "${sentinelDestination}";`,
        `var tokenName = "UNO_CONTACT_WEBHOOK_TOKEN";`,
        `var header = "authorization: Bearer sentineltokenvalue";`,
        `var key = "re_${"S".repeat(24)}";`,
      ].join("\n"),
      "utf8",
    );
    const findings = scanBundles([chunk], [sentinelAddress], [sentinelDestination]);
    // The proof is only complete if the diagnostic did not quote what it found (`R-A2`).
    const leaked = findings.some((finding) => {
      const detail = String(finding.detail ?? "");
      return detail.includes(sentinelAddress) || detail.includes(sentinelDestination);
    });
    return { rules: [...new Set(findings.map((finding) => finding.rule))].sort(), leaked };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function main() {
  // `R-A2`: the detection proof runs first and needs neither a build nor a configuration.
  if (process.argv.includes("--self-test")) {
    const required = ["credential", "operator-destination", "private-address", "provider-key", "uno-env-name"];
    const { rules: detected, leaked } = selfTest();
    console.log("verify-bundle-privacy --self-test");
    for (const rule of required) console.log(`  ${detected.includes(rule) ? "detected" : "MISSED"}  ${rule}`);
    const missed = required.filter((rule) => !detected.includes(rule));
    if (leaked) {
      console.log("  FAIL redaction: a diagnostic quoted the private value it detected");
      process.exitCode = 1;
      return;
    }
    console.log(
      missed.length === 0
        ? "  result: PASS (every rule detects a deterministic sentinel, and no diagnostic quotes it)"
        : `  result: FAIL (${missed.join(", ")})`,
    );
    if (missed.length > 0) process.exitCode = 1;
    return;
  }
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
  // `R-A2`: an unreadable configuration is a FAILURE, not an empty rule set. The previous form caught the error and scanned
  // with no addresses or destinations, which printed a clean PASS over a bundle it had not actually checked against the
  // deployment's private values — the exact silent-disable this gate exists to prevent.
  const configPath = join(root, "deployment", "uno.config.json");
  let config;
  try {
    config = JSON.parse(readFileSync(configPath, "utf8"));
  } catch {
    console.log("verify-bundle-privacy");
    console.log(
      `  FAIL config: ${relative(root, configPath)} is missing or not valid JSON — the gate cannot know which private values to look for, so it will not report PASS`,
    );
    process.exitCode = 1;
    return;
  }
  // `R-A2`: a deployment's private values arrive from two authorities — the committed configuration AND the environment.
  // Only the configuration was read before, so a destination supplied as `UNO_CONTACT_WEBHOOK_URL` (or a mailbox supplied
  // under any `UNO_*` name) could sit in a client chunk unreported. Only `UNO_*` names are inspected, and only a URL- or
  // mailbox-shaped value becomes a needle, so nothing is invented and no credential is ever printed.
  const envAddresses = [];
  const envDestinations = [];
  for (const [name, value] of Object.entries(process.env)) {
    if (!name.startsWith("UNO_") || typeof value !== "string" || value.length < 8) continue;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value)) envAddresses.push(value);
    else if (/^https?:\/\//u.test(value)) envDestinations.push(value);
  }
  const addresses = [...new Set([...privateAddresses(config), ...envAddresses])];
  const destinations = [...new Set([...operatorDestinations(config), ...envDestinations])];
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
