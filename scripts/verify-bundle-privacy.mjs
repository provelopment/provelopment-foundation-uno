/**
 * Foundation Uno — the client-bundle privacy gate (`A1.3`, classification corrected by `A-02`).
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
 *  3. Any private value the **classification authority** marks as a needle — a recipient, a sender, a whole destination, a host allowlist entry, an
 *     opaque credential, the admitted provider key — compared exactly against the bundle.
 *  4. Any operator destination declared in the committed configuration.
 *
 * CLASSIFICATION IS AUTHORED, NOT INFERRED (`A-02`). The earlier version guessed a value's meaning from its *shape*: a mailbox was an address, an
 * `http` string was a destination, anything at least twelve characters long without a digit was a secret. That is wrong in both directions — a short
 * or numeric credential was silently excluded, a comma-bearing credential was split into fragments that were not the credential, and a reply-to
 * selector long enough to look like a token became a phantom needle. The meanings now come from `src/core/contact/uno-private-configuration.ts`, the
 * one machine-readable table, and this gate **enforces** that table against the modules that actually read the environment: an unclassified reader
 * name, a table entry no reader reads, or an entry attributed to a module that does not name it all fail closed.
 *
 * WHAT IT IS NOT. It does not scan the server payload (the server must hold these values), it does not prove the absence of a value it was never
 * told about, and it does not replace the rendered-output gates. It inspects **client JavaScript and CSS in `.next/static`** — it says nothing
 * about runtime responses, which the rendered-output and HTTP gates own. It is the one check that reads the browser's own download.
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
 * a CI log, a pasted report. The earlier form also printed a stable checksum, which is *guess-checkable*: anyone holding a
 * candidate value can confirm it by recomputing the fingerprint. Length alone identifies which declaration leaked without
 * confirming what it was (`A-02`).
 */
export function redact(value) {
  return `[redacted: ${value.length} chars]`;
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

/**
 * The one machine-readable classification authority (`A-02`).
 *
 * It is product source, not a copy inside this gate: the meanings live beside the configuration they describe, a reviewer
 * reads them in one place, and this gate refuses a reader name the table does not classify. Loading it is a dynamic import
 * so the gate stays runnable as a plain Node script (the repository's TypeScript is executed by Node's own type stripping,
 * the same way `verify-u04-module-extension.mjs` calls the real validator).
 */
export const PRIVATE_CONFIGURATION_AUTHORITY = "src/core/contact/uno-private-configuration.ts";

/** Every `UNO_*`/`RESEND_*` name one module names as a quoted literal. */
function authorityNamesIn(text) {
  return [...new Set([...text.matchAll(/"((?:UNO|RESEND)_[A-Z0-9_]+)"/gu)].map((match) => match[1]))].sort();
}

/**
 * Every private environment name each reader module names, or `null` when a reader cannot be read.
 *
 * `null` is a refusal, not an empty map: an unreadable reader means the gate would be scanning for nothing, which is the
 * same as not scanning at all.
 */
export function privateAuthorityNamesByReader(root) {
  const byReader = new Map();
  for (const relativePath of PRIVATE_AUTHORITY_MODULES) {
    let text;
    try {
      text = readFileSync(join(root, relativePath), "utf8");
    } catch {
      return null;
    }
    byReader.set(relativePath, authorityNamesIn(text));
  }
  return byReader;
}

/** Every private environment name the deployment reads, or `null` when a reader cannot be read. */
export function privateAuthorityNames(root) {
  const byReader = privateAuthorityNamesByReader(root);
  if (byReader === null) return null;
  const names = new Set();
  for (const list of byReader.values()) for (const name of list) names.add(name);
  return [...names].sort();
}

/** Load the classification table, or `null` when it is absent, unreadable or empty. */
export async function loadPrivateConfiguration() {
  try {
    const loaded = await import(new URL(`../${PRIVATE_CONFIGURATION_AUTHORITY}`, import.meta.url).href);
    const entries = loaded.UNO_PRIVATE_CONFIGURATION;
    if (!Array.isArray(entries) || entries.length === 0) return null;
    return entries;
  } catch {
    return null;
  }
}

/**
 * Enforce the classification against the readers, in both directions.
 *
 * Two failures are possible and each is a refusal: a name a reader reads but the table never classifies — the meaning would have to be guessed,
 * which is the defect this replaces — and an entry no scanned reader names, which is a declaration about a variable that no longer exists.
 * Attribution lives here rather than in the table because a framework-free core file may not name an adapter: the readers are the authority for
 * *who* reads a variable, and the table is the authority for *what it means*.
 */
export function reconcilePrivateAuthorities(byReader, entries) {
  const unclassified = [];
  const unreferenced = [];
  const named = new Set();
  for (const list of byReader.values()) for (const name of list) named.add(name);
  const byName = new Map(entries.map((entry) => [entry.name, entry]));
  for (const [reader, names] of byReader) {
    for (const name of names) {
      if (!byName.has(name)) unclassified.push({ reader, name });
    }
  }
  for (const entry of entries) {
    if (!named.has(entry.name)) unreferenced.push({ name: entry.name });
  }
  return { ok: unclassified.length === 0 && unreferenced.length === 0, unclassified, unreferenced };
}

/** Which scan bucket a classified kind contributes to. An unknown kind falls through to `secret`, which fails closed. */
const BUCKET_BY_KIND = Object.freeze({
  "recipient-list": "address",
  "sender-address": "address",
  "reply-to-selector": "control",
  "destination-url": "destination",
  "host-allowlist": "destination",
  "opaque-credential": "secret",
  "provider-key": "secret",
  "platform-marker": "control",
  control: "control",
});

/** The two kinds whose readers themselves split the value on commas. Nothing else is split. */
const SPLIT_KINDS = new Set(["recipient-list", "host-allowlist"]);

/** `private-address` names a mailbox; a private sender that is not one is still a needle, as a secret. */
const MAILBOX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

/**
 * The needles one environment contributes, classified by the authority rather than by shape.
 *
 * THE FOUR RULES.
 *   1. The **kind** decides the bucket and whether a value is split at all. Only a recipient list and a host allowlist are
 *      comma-separated in the reader, so only they are split; a credential or a destination containing a comma stays one
 *      value, because the fragments are not the secret.
 *   2. An admitted needle is admitted **whatever its shape and length**: a six-character token, a numeric token and a
 *      name-shaped private sender are all compared exactly. There is deliberately no minimum length — the earlier threshold
 *      is exactly what let a short credential through (`A-02`). A pathological one-character secret would fail the gate
 *      loudly, which is the safe direction: a false FAIL, never a false PASS.
 *   3. A control value — a selector, an enablement flag, a timeout, a Site or Page id — is never a needle. The reader treats
 *      those as closed vocabulary, and matching `visitor` or `5000` against a bundle would report noise.
 *   4. An absent value is legitimate: the OFF state configures nothing at all. An unclassified *name*, however, is a
 *      refusal, because the gate cannot then know whether its value is private.
 */
export function privateAuthoritiesFromEnvironment(env, names, entries) {
  const addresses = new Set();
  const destinations = new Set();
  const secrets = new Set();
  const controls = new Set();
  const unclassified = [];
  const byName = new Map((entries ?? []).map((entry) => [entry.name, entry]));
  for (const name of names) {
    const entry = byName.get(name);
    if (entry === undefined) {
      unclassified.push(name);
      continue;
    }
    const raw = typeof env[name] === "string" ? env[name].trim() : "";
    if (raw.length === 0) {
      controls.add(name);
      continue;
    }
    const bucket = BUCKET_BY_KIND[entry.kind] ?? "secret";
    const values = SPLIT_KINDS.has(entry.kind)
      ? raw.split(",").map((value) => value.trim()).filter((value) => value.length > 0)
      : [raw];
    for (const value of values) {
      if (bucket === "address") {
        if (MAILBOX.test(value)) addresses.add(value);
        else secrets.add(value);
      } else if (bucket === "destination") destinations.add(value);
      else if (bucket === "secret") secrets.add(value);
      else controls.add(value);
    }
  }
  return {
    addresses: [...addresses],
    destinations: [...destinations],
    secrets: [...secrets],
    controls: [...controls],
    unclassified,
  };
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
 * Deterministic detection proof (`R-A2`, extended by `A-02`).
 *
 * "The gate passed" is worthless if the gate cannot detect anything: an empty needle set, a misspelt rule or an over-eager
 * `try` around the scan all produce a clean PASS over a leaky bundle. These cases exercise every classification decision the
 * gate makes — short and numeric tokens, a credential and a destination containing commas, a recipient list, a name-shaped
 * private sender, the admitted provider key, control values that must stay silent, an unclassified name, and the three
 * enforcement failures — and assert the resulting rule for each.
 *
 * Every value is deterministic and reserved (`.invalid`, fixed fake tokens). No real address, credential or operator
 * destination is read, written or printed, so this proves detection without exposing a private value.
 */
export async function selfTest() {
  const entries = await loadPrivateConfiguration();
  const cases = [];
  const record = (name, ok, detail = "") => cases.push({ name, ok, detail });
  if (entries === null) {
    record("the classification authority loads", false, "absent or empty");
    return { ok: false, cases };
  }
  record("the classification authority loads", true, `${entries.length} classified names`);

  const directory = mkdtempSync(join(tmpdir(), "uno-bundle-privacy-"));
  try {
    let counter = 0;
    /** Ingest one synthetic environment and scan one synthetic chunk with it. */
    const scanChunk = (env, contents) => {
      const ingested = privateAuthoritiesFromEnvironment(env, Object.keys(env), entries);
      const file = join(directory, `chunk-${(counter += 1)}.js`);
      writeFileSync(file, contents, "utf8");
      const findings = scanBundles([file], ingested.addresses, ingested.destinations, ingested.secrets);
      return { ingested, findings, rules: [...new Set(findings.map((finding) => finding.rule))].sort() };
    };
    detectionCases({ scanChunk, record });
    controlCases({ scanChunk, record });
    enforcementCases({ entries, record });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
  return { ok: cases.every((entry) => entry.ok), cases };
}
/** The detection cases: one synthetic environment and chunk per classification decision. */
function detectionCases({ scanChunk, record }) {
  const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);

  // A short opaque token. The old shape rule required twelve characters, so this value was invisible.
  const shortToken = scanChunk({ UNO_CONTACT_WEBHOOK_TOKEN: "tk0007" }, 'var t = "tk0007";');
  record("a short opaque token is a needle and is detected", same(shortToken.rules, ["configured-secret"]), shortToken.rules.join(","));

  // A numeric token. The old rule also required a non-digit character.
  const numericToken = scanChunk({ UNO_CONTACT_WEBHOOK_TOKEN: "918273645" }, 'var t = "918273645";');
  record("a numeric token is a needle and is detected", same(numericToken.rules, ["configured-secret"]), numericToken.rules.join(","));

  // A credential containing commas is one value: the fragments are not the credential, and a chunk carrying a fragment is clean.
  const commaCredential = "opaque,token,with,commas";
  const commaWhole = scanChunk({ UNO_CONTACT_WEBHOOK_TOKEN: commaCredential }, `var whole = "${commaCredential}";`);
  const commaPart = scanChunk({ UNO_CONTACT_WEBHOOK_TOKEN: commaCredential }, 'var part = "token";');
  record(
    "a comma-bearing credential is one exact needle, never split",
    same(commaWhole.rules, ["configured-secret"]) &&
      commaWhole.ingested.secrets.includes(commaCredential) &&
      !commaWhole.ingested.secrets.includes("token") &&
      commaPart.rules.length === 0,
    `whole=${commaWhole.rules.join(",")} part=${commaPart.rules.join(",")}`,
  );

  // A recipient list is split by its reader, so the second recipient alone is a leak.
  const listScan = scanChunk(
    { UNO_CONTACT_RECIPIENT: "first@example.invalid,second@example.invalid" },
    'var to = "second@example.invalid";',
  );
  record(
    "a recipient list is split, and the second entry alone is detected",
    listScan.ingested.addresses.length === 2 &&
      listScan.ingested.addresses.includes("second@example.invalid") &&
      same(listScan.rules, ["private-address"]),
    `${listScan.ingested.addresses.length} addresses`,
  );

  // A name-shaped private sender is private even though it is not a mailbox.
  const nameShaped = scanChunk({ UNO_CONTACT_SENDER: "Studio Name" }, 'var from = "Studio Name";');
  record(
    "a name-shaped private sender is a needle",
    same(nameShaped.rules, ["configured-secret"]) && nameShaped.ingested.secrets.includes("Studio Name"),
    nameShaped.rules.join(","),
  );

  // The exact admitted provider credential.
  const providerKey = "re_KKKKKKKKKKKKKKKKKKKK";
  const keyScan = scanChunk({ RESEND_API_KEY: providerKey }, `var k = "${providerKey}";`);
  record("the exact admitted provider key is detected", keyScan.rules.includes("configured-secret"), keyScan.rules.join(","));
}



/** The remaining detection cases: control values, a comma-bearing destination, an environment name and a clean chunk. */
function controlCases({ scanChunk, record }) {
  // Control values are never needles, whatever they look like or however long they are.
  const controls = scanChunk(
    {
      UNO_CONTACT_REPLY_TO: "visitor-policy-name",
      UNO_CONTACT_WEBHOOK_TIMEOUT_MS: "5000",
      UNO_CONTACT_FORM_PAGE: "home",
      UNO_CONTACT_FORM_ENABLED: "1",
    },
    'var a = "visitor-policy-name", b = "5000", c = "home", d = "1";',
  );
  record(
    "control values stay silent even when they look like a token",
    controls.rules.length === 0 && controls.ingested.secrets.length === 0,
    controls.rules.join(","),
  );

  // A destination containing a comma stays one value: a chunk carrying only a prefix stays clean.
  const destination = "https://hooks.example.invalid/a,b";
  const whole = scanChunk({ UNO_CONTACT_WEBHOOK_URL: destination }, `fetch("${destination}");`);
  const prefix = scanChunk({ UNO_CONTACT_WEBHOOK_URL: destination }, 'fetch("https://hooks.example.invalid/a");');
  record(
    "a comma-bearing destination is one exact needle, never split",
    whole.ingested.destinations.includes(destination) && prefix.rules.length === 0,
    `whole=${whole.rules.join(",")} prefix=${prefix.rules.join(",")}`,
  );

  // A private environment *name* in a chunk is its own finding, independent of any value.
  const named = scanChunk({ UNO_CONTACT_FORM_PAGE: "home" }, 'var name = "UNO_CONTACT_WEBHOOK_TOKEN";');
  record("a private environment name in a chunk is refused", named.rules.includes("uno-env-name"), named.rules.join(","));

  // A clean chunk is clean.
  const clean = scanChunk({ UNO_CONTACT_FORM_PAGE: "home" }, 'export const label = "Contact";');
  record("a clean bundle produces no finding", clean.rules.length === 0, clean.rules.join(","));

  // A diagnostic never quotes the value and never offers a guess-checkable fingerprint.
  const token = "syntheticwebhooktoken0001";
  const redacted = scanChunk({ UNO_CONTACT_WEBHOOK_TOKEN: token }, `var t = "${token}";`);
  const details = JSON.stringify(redacted.findings);
  record(
    "a diagnostic quotes neither the value nor a fingerprint of it",
    !details.includes(token) && redact("abc") === "[redacted: 3 chars]",
    details.slice(0, 80),
  );
}

/** The enforcement cases: a present-but-unclassified name, and the three table/reader disagreements. */
function enforcementCases({ entries, record }) {
  const unclassified = privateAuthoritiesFromEnvironment(
    { UNO_SOMETHING_NEW: "value" },
    ["UNO_SOMETHING_NEW"],
    entries,
  );
  record(
    "an unclassified name fails closed",
    JSON.stringify(unclassified.unclassified) === JSON.stringify(["UNO_SOMETHING_NEW"]),
    unclassified.unclassified.join(","),
  );

  const unclassifiedTable = reconcilePrivateAuthorities(
    new Map([
      ["src/adapters/mail/uno-contact-delivery-environment.ts", ["UNO_CONTACT_RECIPIENT", "UNO_CONTACT_NEW_SECRET"]],
    ]),
    entries,
  );
  record(
    "a reader name the table does not classify is refused",
    unclassifiedTable.ok === false && unclassifiedTable.unclassified.length === 1,
    JSON.stringify(unclassifiedTable.unclassified),
  );

  const misread = reconcilePrivateAuthorities(
    new Map(PRIVATE_AUTHORITY_MODULES.map((reader) => [reader, []])),
    entries,
  );
  record(
    "an entry no scanned reader reads is refused",
    misread.ok === false && misread.unreferenced.length === entries.length,
    `${misread.unreferenced.length}/${entries.length}`,
  );

  // The real repository reconciles: the table and the readers agree in both directions.
  const realByReader = privateAuthorityNamesByReader(resolve(fileURLToPath(new URL("..", import.meta.url))));
  const real =
    realByReader === null
      ? { ok: false, unclassified: [{ name: "an unreadable reader" }] }
      : reconcilePrivateAuthorities(realByReader, entries);
  record("the repository's readers and the table agree", real.ok === true, JSON.stringify(real.unclassified ?? []));
}


async function main() {
  // `R-A2`: the detection proof runs first and needs neither a build nor a configuration. `A-02`: it now also proves the
  // classification authority loads and agrees with the readers, so a broken table cannot pass quietly.
  if (process.argv.includes("--self-test")) {
    const report = await selfTest();
    console.log("verify-bundle-privacy --self-test");
    for (const entry of report.cases) {
      console.log(`  ${entry.ok ? "PASS" : "FAIL"}  ${entry.name}${entry.ok ? "" : ` — ${entry.detail}`}`);
    }
    const failed = report.cases.filter((entry) => !entry.ok);
    console.log(
      failed.length === 0
        ? `  result: PASS (${report.cases.length} deterministic classification and enforcement cases)`
        : `  result: FAIL (${failed.length} of ${report.cases.length})`,
    );
    if (failed.length > 0) process.exitCode = 1;
    return;
  }
  const root = process.cwd();
  const authorityRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
  // The meanings come from product source; a gate that cannot load them cannot classify anything, so it refuses.
  const entries = await loadPrivateConfiguration();
  if (entries === null) {
    console.log("verify-bundle-privacy");
    console.log(
      `  FAIL authority: ${PRIVATE_CONFIGURATION_AUTHORITY} is missing, unreadable or empty — the gate cannot classify a private value it cannot name`,
    );
    process.exitCode = 1;
    return;
  }
  const byReader = privateAuthorityNamesByReader(authorityRoot);
  if (byReader === null) {
    console.log("  FAIL readers: a private-authority reader could not be read, so the gate cannot know what to look for");
    process.exitCode = 1;
    return;
  }
  const reconciled = reconcilePrivateAuthorities(byReader, entries);
  if (!reconciled.ok) {
    console.log("verify-bundle-privacy");
    for (const miss of reconciled.unclassified) {
      console.log(`  FAIL unclassified: ${miss.reader} reads ${miss.name}, which the classification table does not declare`);
    }
    for (const miss of reconciled.unreferenced) {
      console.log(`  FAIL unread: ${miss.name} is declared, but no scanned reader names it`);
    }
    process.exitCode = 1;
    return;
  }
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
  // `A-02`: the needles come from the classification, not from the value's appearance. The names are still read from the
  // modules that consume the environment, so a rename either follows automatically or fails closed against the table.
  const authorityNames = [...new Set([...byReader.values()].flat())].sort();
  const ingested = privateAuthoritiesFromEnvironment(process.env, authorityNames, entries);
  if (ingested.unclassified.length > 0) {
    console.log("verify-bundle-privacy");
    for (const name of ingested.unclassified) {
      console.log(`  FAIL unclassified: ${name} is read by the deployment but absent from the classification table`);
    }
    process.exitCode = 1;
    return;
  }
  const addresses = [...new Set([...privateAddresses(config), ...ingested.addresses])];
  const destinations = [...new Set([...operatorDestinations(config), ...ingested.destinations])];
  const secrets = ingested.secrets;
  const findings = scanBundles(files, addresses, destinations, secrets);
  console.log("verify-bundle-privacy");
  console.log(
    `  client JavaScript and CSS scanned (${relative(root, staticDir)}): ${files.length} files · classified private values: ${addresses.length} address(es), ${destinations.length} destination(s), ${secrets.length} secret(s), ${ingested.controls.length} control value(s)`,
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

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
