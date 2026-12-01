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

/**
 * The modules that read the operator's private environment, in the order the deployment reads them.
 *
 * The gate takes the *names* from these files rather than from a copy of it. A list duplicated in a script drifts: rename a
 * variable in the adapter and the gate keeps scanning for the old name while reporting PASS. Read from the source, a rename
 * either follows automatically or makes the extraction fail closed (`R-A2 residual`).
 */
export const PRIVATE_AUTHORITY_MODULES = Object.freeze([
  "src/adapters/contact/uno-contact-webhook.ts",
  "src/adapters/mail/uno-contact-delivery-environment.ts",
  "src/adapters/mail/uno-resend-mail-transport.ts",
  "src/adapters/analytics/uno-analytics-forward.ts",
]);

/** The shortest value treated as a configured secret; below it a value is more likely to be an ordinary short scalar. */
const MIN_SECRET_LENGTH = 12;

/**
 * Every private environment name the deployment reads, or `null` when a reader cannot be read.
 *
 * `null` is a refusal, not an empty list: an unreadable reader means the gate would be scanning for nothing, which is the
 * same as not scanning at all.
 */
export function privateAuthorityNames(root) {
  const names = new Set();
  for (const relativePath of PRIVATE_AUTHORITY_MODULES) {
    let text;
    try {
      text = readFileSync(join(root, relativePath), "utf8");
    } catch {
      return null;
    }
    for (const match of text.matchAll(/"((?:UNO|RESEND)_[A-Z0-9_]+)"/gu)) names.add(match[1]);
  }
  return [...names].sort();
}

/**
 * The needles one environment contributes, split exactly the way its readers split it.
 *
 * A recipient list is comma-separated, so the list is split: a bundle that carried only the second of three recipients is
 * still a leak, and a gate that compared the whole unsplit string would never see it. A value that is a mailbox is an
 * address, a URL is a destination, and anything else long enough to be a token or API key is a secret held to an **exact**
 * comparison — an arbitrary token matches no shape, so no pattern can find it but equality can.
 */
export function privateAuthoritiesFromEnvironment(env, names) {
  const addresses = new Set();
  const destinations = new Set();
  const secrets = new Set();
  for (const name of names) {
    const raw = typeof env[name] === "string" ? env[name].trim() : "";
    if (raw.length === 0) continue;
    for (const entry of raw.split(",")) {
      const value = entry.trim();
      if (value.length === 0) continue;
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value)) addresses.add(value);
      else if (/^https?:\/\//u.test(value)) destinations.add(value);
      else if (value.length >= MIN_SECRET_LENGTH && /[^0-9]/u.test(value)) secrets.add(value);
    }
  }
  return { addresses: [...addresses], destinations: [...destinations], secrets: [...secrets] };
}

/** Every finding one bundle set contains. */
export function scanBundles(files, addresses, destinations = [], secrets = []) {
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
    for (const secret of secrets) {
      // An exact comparison, because a configured token has no shape to match and no prefix to guess.
      if (text.includes(secret)) findings.push({ rule: "configured-secret", file, detail: redact(secret) });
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
    // A bare token has no shape, so it can only be found by an exact comparison against the configured value.
    const sentinelSecret = "syntheticwebhooktoken0001";
    // Written exactly as an operator writes a recipient list, and the chunk carries only the **second** entry: a gate that
    // compared the unsplit string would report PASS over this bundle.
    const sentinelList = `first@example.invalid,${sentinelAddress}`;
    const ingested = privateAuthoritiesFromEnvironment(
      {
        UNO_CONTACT_RECIPIENT: sentinelList,
        UNO_CONTACT_WEBHOOK_URL: sentinelDestination,
        UNO_CONTACT_WEBHOOK_TOKEN: sentinelSecret,
      },
      ["UNO_CONTACT_RECIPIENT", "UNO_CONTACT_WEBHOOK_URL", "UNO_CONTACT_WEBHOOK_TOKEN"],
    );
    const chunk = join(directory, "chunk.js");
    writeFileSync(
      chunk,
      [
        `var address = "${sentinelAddress}";`,
        `var destination = "${sentinelDestination}";`,
        `var token = "${sentinelSecret}";`,
        `var tokenName = "UNO_CONTACT_WEBHOOK_TOKEN";`,
        `var header = "authorization: Bearer sentineltokenvalue";`,
        `var key = "re_${"S".repeat(24)}";`,
      ].join("\n"),
      "utf8",
    );
    const findings = scanBundles([chunk], ingested.addresses, ingested.destinations, ingested.secrets);
    // The proof is only complete if the diagnostic did not quote what it found (`R-A2`).
    const leaked = findings.some((finding) => {
      const detail = String(finding.detail ?? "");
      return detail.includes(sentinelAddress) || detail.includes(sentinelDestination) || detail.includes(sentinelSecret);
    });
    // The split is proven by the *second* entry becoming its own needle, never by the raw list.
    const splitReached =
      ingested.addresses.includes(sentinelAddress) && !ingested.addresses.includes(sentinelList);
    return { rules: [...new Set(findings.map((finding) => finding.rule))].sort(), leaked, splitReached };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function main() {
  // `R-A2`: the detection proof runs first and needs neither a build nor a configuration.
  if (process.argv.includes("--self-test")) {
    const required = [
      "configured-secret",
      "credential",
      "operator-destination",
      "private-address",
      "provider-key",
      "uno-env-name",
    ];
    const { rules: detected, leaked, splitReached } = selfTest();
    console.log("verify-bundle-privacy --self-test");
    for (const rule of required) console.log(`  ${detected.includes(rule) ? "detected" : "MISSED"}  ${rule}`);
    const missed = required.filter((rule) => !detected.includes(rule));
    if (leaked) {
      console.log("  FAIL redaction: a diagnostic quoted the private value it detected");
      process.exitCode = 1;
      return;
    }
    if (!splitReached) {
      console.log("  FAIL ingestion: a comma-separated list was not split into its own needles");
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
  // `R-A2 residual`: the gate now takes its needles from the modules that *read* the operator's private environment, then
  // splits each value the way that reader splits it. The names are not copied into this script, so a renamed variable either
  // follows automatically or makes the extraction fail closed; a comma-separated recipient list is split, so the second of
  // three recipients is its own needle; and an arbitrary token or API key is compared exactly, because it has no shape a
  // pattern could find. The committed configuration remains a needle source as well.
  const authorityNames = privateAuthorityNames(resolve(fileURLToPath(new URL("..", import.meta.url))));
  if (authorityNames === null) {
    console.log("  result: FAIL (a private-authority reader could not be read, so the gate cannot know what to look for)");
    process.exitCode = 1;
    return;
  }
  const ingested = privateAuthoritiesFromEnvironment(process.env, authorityNames);
  const addresses = [...new Set([...privateAddresses(config), ...ingested.addresses])];
  const destinations = [...new Set([...operatorDestinations(config), ...ingested.destinations])];
  const secrets = ingested.secrets;
  const findings = scanBundles(files, addresses, destinations, secrets);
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
