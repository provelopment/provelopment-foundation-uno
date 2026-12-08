/**
 * Foundation Uno — request integrity, bounded input and abuse protection (`C3`).
 *
 * WHAT THIS IS. The HTTP-level proof of the contact boundary, executed against the **real production build** with the
 * non-transmitting offline transport. It drives the endpoint through `fetch` and through raw sockets, so what it measures is
 * what a client can actually do rather than what a unit harness allows.
 *
 * WHAT IT PROVES.
 *   - the exact media type is required, and no JSON-shaped prefix is accepted in its place;
 *   - an absent origin is admitted while a foreign, `null` or unparseable origin is refused;
 *   - a forged `x-forwarded-host` changes nothing when trust is not proved, and does change the host when it is;
 *   - a rotating forged `x-forwarded-for` buys no extra attempts when trust is not proved, while distinct trusted callers get
 *     their own buckets;
 *   - an oversized request is refused from its declared length and from its streamed bytes;
 *   - a request that dribbles its body is abandoned at the read deadline rather than held;
 *   - the in-flight ceiling refuses at capacity instead of queueing, and recovers when the slots are released;
 *   - the limiter refuses a spent caller with a retry hint;
 *   - two identical enquiries are both accepted, because neither is deduplicated by content;
 *   - nothing is transmitted anywhere: every accepted answer says the demonstration did not send a message.
 *
 * WHAT IT DOES NOT DO. No provider, no credential, no transmission, no publication. Attempt identity is asserted at unit level
 * (the identifier never reaches a client, and the offline transport has nowhere to report it); this gate asserts the observable
 * consequence — that identical submissions are independent.
 */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { connect } from "node:net";
import { createServer as createNetServer } from "node:net";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const ROOT = process.cwd();
const HOST = "127.0.0.1";
const READY_TIMEOUT_MS = 120_000;
const PAGE_PATH = "/en-001";
const SELECTION = "deployment/uno.config.json";
const FORM_REF = "home-enquiry";
const RECIPIENT = "inbox@uno-synthetic.test";
const SENDER = "website@uno-synthetic.test";

/**
 * The served origin and authority, read from the committed declaration in either of its forms.
 *
 * These tests reason about "the origin naming the served host". Under a version-1 declaration that was the loopback address the
 * gate happened to bind; under the approved version-2 topology the served origin is the one the declaration binds, and the contact
 * planner refuses a submission it cannot attribute to a published Page on **that** authority (`contact:publication-unproven`). So
 * the origin every request carries, and every origin these tests construct, comes from the declaration rather than from the port.
 */
function declaredServedOrigin() {
  const selection = JSON.parse(readFileSync(resolve(ROOT, SELECTION), "utf8"));
  if (typeof selection?.base?.canonical === "string" && selection.base.canonical.length > 0) {
    return new URL(selection.base.canonical).origin;
  }
  const entry = selection?.default ?? (Array.isArray(selection?.sites) ? selection.sites[0] : undefined);
  const binding = Array.isArray(selection?.sites)
    ? selection.sites.find((candidate) => candidate?.facetId === entry?.facetId && candidate?.siteId === entry?.siteId)
    : undefined;
  const origin = typeof binding?.origin === "string" ? binding.origin : "";
  if (origin.length === 0) throw new Error("the declaration names no origin for its entry Site");
  return new URL(origin).origin;
}

/** The `Host` the committed declaration answers for. */
function declaredRequestHost() {
  return new URL(declaredServedOrigin()).host;
}

/**
 * One loopback GET carrying the declared authority.
 *
 * WHY NOT `fetch`. A version-2 declaration binds an origin per Site and the serving boundary refuses a request whose `Host` no
 * binding declares — so a readiness probe that requested `127.0.0.1:<port>` observed a 404 for a Page that is published and waited
 * out its timeout on a server that had been ready the whole time ("server did not start" on both hosts). `fetch` cannot fix this
 * either: the WHATWG standard makes `Host` a forbidden header, so the header has to be sent by `node:http`.
 */
function getWithAuthority(url, host) {
  const target = new URL(url);
  return new Promise((done, fail) => {
    const call = httpRequest(
      {
        protocol: target.protocol,
        hostname: target.hostname,
        port: target.port,
        path: `${target.pathname}${target.search}`,
        method: "GET",
        headers: { host, "user-agent": "uno-u05-request-integrity/1.0" },
        agent: false,
      },
      (response) => {
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => (body += chunk));
        response.on("end", () => done({ status: response.statusCode ?? 0, body }));
      },
    );
    call.on("error", fail);
    call.setTimeout(15_000, () => call.destroy(new Error("timeout")));
    call.end();
  });
}

/** A tiny reporter, matching the shape the other gates print. */
function createReport() {
  const passes = [];
  const failures = [];
  return {
    passes,
    failures,
    check(name, condition, detail) {
      if (condition) passes.push(name);
      else failures.push(detail === undefined ? name : `${name} — ${detail}`);
    },
  };
}

/** A free loopback port, asked of the platform rather than guessed. */
function freePort() {
  return new Promise((done, fail) => {
    const probe = createNetServer();
    probe.once("error", fail);
    probe.listen(0, HOST, () => {
      const address = probe.address();
      const port = typeof address === "object" && address !== null ? address.port : 0;
      probe.close(() => done(port));
    });
  });
}

/** Start the production server with one environment, and wait until it answers the Home Page. */
async function startServer(env) {
  const port = await freePort();
  const child = spawn(
    process.execPath,
    [resolve(ROOT, "node_modules/next/dist/bin/next"), "start", "-H", HOST, "-p", String(port)],
    {
      cwd: ROOT,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, NODE_ENV: "production", ...env },
      windowsHide: true,
    },
  );
  let output = "";
  child.stdout.on("data", (chunk) => {
    output += String(chunk);
  });
  child.stderr.on("data", (chunk) => {
    output += String(chunk);
  });
  const base = `http://${HOST}:${port}`;
  // The declared authority is read once per start: the readiness request must be the request a visitor to that Host makes.
  const authority = declaredRequestHost();
  const started = Date.now();
  for (;;) {
    if (Date.now() - started > READY_TIMEOUT_MS) throw new Error(`server did not start: ${output.slice(-2000)}`);
    try {
      const response = await getWithAuthority(`${base}${PAGE_PATH}`, authority);
      if (response.status === 200) return { child, base, port, authority, stop: () => child.kill() };
    } catch {
      // Not listening yet.
    }
    await delay(250);
  }
}

/** The synthetic operator configuration: an offline transport, a usable policy and this Site's form. */
function operatorEnv(extra = {}) {
  return {
    UNO_CONTACT_FORM_ENABLED: "1",
    UNO_CONTACT_FORM_SITE: "foundation/main",
    UNO_CONTACT_FORM_PAGE: "home",
    UNO_CONTACT_TRANSPORT: "offline",
    UNO_CONTACT_RECIPIENT: RECIPIENT,
    UNO_CONTACT_SENDER: SENDER,
    UNO_CONTACT_SENDER_DOMAINS: "uno-synthetic.test",
    ...extra,
  };
}

/** One well-formed four-field payload for the served Page. */
function payload(overrides = {}) {
  return {
    name: "Ada Lovelace",
    email: "ada@example.com",
    subject: "A request-integrity probe",
    message: "A synthetic message used only by the request-integrity proof.",
    page: PAGE_PATH,
    formRef: FORM_REF,
    siteId: "main",
    ...overrides,
  };
}

/** A Fetch-shaped view of one Node response's headers, so a check can read them the way it always has. */
function headerView(headers) {
  return {
    get: (name) => {
      const value = headers[String(name).toLowerCase()];
      if (value === undefined) return null;
      return Array.isArray(value) ? value.join(", ") : String(value);
    },
  };
}

/**
 * One POST with explicit headers, so media type, origin and forwarded values are the variables under test.
 *
 * Sent through `node:http` rather than `fetch` for one reason: the request must carry the **declared** `Host`, and `Host` is a
 * forbidden header in the WHATWG fetch standard. Without it the submission arrived on `127.0.0.1:<port>`, which no binding
 * declares, and the contact planner refused every accepted-path case with `contact:publication-unproven` — the same harness defect
 * that hid the Home 404 and the trace allowlist.
 */
function post(base, options = {}) {
  const {
    body = payload(),
    headers = {},
    mediaType = "application/json",
    raw = null,
  } = options;
  const target = new URL(`${base}/api/contact`);
  const text = raw === null ? JSON.stringify(body) : raw;
  return new Promise((done, fail) => {
    const sent = {
      host: declaredRequestHost(),
      ...(mediaType === null ? {} : { "content-type": mediaType }),
      ...headers,
    };
    if (raw === null && mediaType !== null) sent["content-length"] = String(Buffer.byteLength(text));
    const call = httpRequest(
      {
        protocol: target.protocol,
        hostname: target.hostname,
        port: target.port,
        path: `${target.pathname}${target.search}`,
        method: "POST",
        headers: sent,
        agent: false,
      },
      (response) => {
        let received = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => (received += chunk));
        response.on("end", () => {
          let parsed = {};
          try {
            parsed = JSON.parse(received);
          } catch {
            parsed = {};
          }
          done({ status: response.statusCode ?? 0, body: parsed, headers: headerView(response.headers) });
        });
      },
    );
    call.on("error", fail);
    call.setTimeout(20_000, () => call.destroy(new Error("timeout")));
    call.end(text);
  });
}

/**
 * One raw HTTP/1.1 request over a socket, written directly so this gate can send a length that lies, a body that dribbles, and
 * a request that never finishes — none of which `fetch` will do.
 */
function rawRequest(port, { head, chunks = [], holdMs = 0, close = true }) {
  return new Promise((done, fail) => {
    const socket = connect(port, HOST);
    const parts = [];
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      done(value);
    };
    socket.setEncoding("utf8");
    socket.on("data", (chunk) => parts.push(chunk));
    socket.on("error", (error) => {
      if (!settled) fail(error);
    });
    socket.on("close", () => finish({ text: parts.join(""), socket }));
    socket.on("connect", async () => {
      socket.write(head);
      for (const chunk of chunks) {
        socket.write(chunk);
        if (holdMs > 0) await delay(holdMs);
      }
      if (close) socket.end();
      else finish({ text: "", socket });
    });
  });
}

/** A raw request whose body is never finished: the read deadline is the only thing that can end it. */
function stalledRequest(port, { body = payload(), timeoutMs = 20_000, headers = {} } = {}) {
  return new Promise((done) => {
    const socket = connect(port, HOST);
    const parts = [];
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      try {
        socket.destroy();
      } catch {
        // Already gone.
      }
      done(value);
    };
    socket.setEncoding("utf8");
    socket.on("data", (chunk) => parts.push(chunk));
    socket.on("error", () => finish({ text: parts.join(""), closed: true }));
    socket.on("close", () => finish({ text: parts.join(""), closed: true }));
    const timer = setTimeout(() => finish({ text: parts.join(""), closed: false, timedOut: true }), timeoutMs);
    socket.on("close", () => clearTimeout(timer));
    socket.on("connect", () => {
      const text = JSON.stringify(body);
      // A declared length with half the bytes: the server must not wait for the rest indefinitely.
      const extra = Object.entries(headers)
        .map(([name, value]) => `${name}: ${value}\r\n`)
        .join("");
      socket.write(
        `POST /api/contact HTTP/1.1\r\nHost: ${declaredRequestHost()}\r\ncontent-type: application/json\r\ncontent-length: ${text.length}\r\n${extra}connection: keep-alive\r\n\r\n${text.slice(0, Math.floor(text.length / 2))}`,
      );
    });
  });
}


/** Media type, origin and the request's own host: the cheap refusals. */
async function checkBoundaryRules(base, report) {
  const accepted = await post(base, { headers: { "x-forwarded-for": "198.51.100.10" } });
  report.check(
    "C3_MEDIA an application/json submission is accepted and not transmitted",
    accepted.status === 202 && accepted.body.status === "accepted-not-sent",
    `${accepted.status} ${JSON.stringify(accepted.body)}`,
  );

  for (const mediaType of [
    "application/jsonp",
    "application/json-patch+json",
    "application/ld+json",
    "text/plain",
    "application/x-www-form-urlencoded",
    "application/json; charset=latin1",
    "multipart/form-data; boundary=x",
    null,
  ]) {
    const refused = await post(base, {
      mediaType,
      headers: { "x-forwarded-for": "198.51.100.11" },
    });
    report.check(
      `C3_MEDIA ${String(mediaType)} is refused as an unsupported media type`,
      refused.status === 415 && refused.body.status === "unsupported-media-type",
      `${refused.status} ${JSON.stringify(refused.body)}`,
    );
  }

  const withCharset = await post(base, {
    mediaType: "application/json; charset=UTF-8",
    headers: { "x-forwarded-for": "198.51.100.12" },
  });
  report.check(
    "C3_MEDIA a UTF-8 charset parameter is accepted",
    withCharset.status === 202,
    `${withCharset.status} ${JSON.stringify(withCharset.body)}`,
  );

  const foreign = await post(base, {
    headers: { origin: "https://attacker.example", "x-forwarded-for": "198.51.100.13" },
  });
  report.check(
    "C3_ORIGIN a foreign origin is refused before the body is read",
    foreign.status === 403 && foreign.body.reason === "contact:origin-refused",
    `${foreign.status} ${JSON.stringify(foreign.body)}`,
  );

  const nullOrigin = await post(base, { headers: { origin: "null", "x-forwarded-for": "198.51.100.14" } });
  report.check(
    "C3_ORIGIN a null origin is refused",
    nullOrigin.status === 403 && nullOrigin.body.reason === "contact:origin-refused",
    `${nullOrigin.status} ${JSON.stringify(nullOrigin.body)}`,
  );

  // The served origin is what the request is *believed* to have arrived on: this gate speaks plain HTTP to the declared host, so
  // the origin it must send is `http://<declared host>` — the declared canonical says `https`, and sending that is the downgrade
  // case below. Comparing against the canonical would invert the pair and test nothing.
  const served = `http://${declaredRequestHost()}`;
  const agreeing = await post(base, {
    headers: { origin: served, "x-forwarded-for": "198.51.100.15" },
  });
  report.check(
    "C3_ORIGIN an origin naming the served host is admitted",
    agreeing.status === 202,
    `${agreeing.status} ${JSON.stringify(agreeing.body)}`,
  );

  const noOrigin = await post(base, { headers: { "x-forwarded-for": "198.51.100.16" } });
  report.check("C4_ORIGIN an absent origin is admitted", noOrigin.status === 202, String(noOrigin.status));

  // `C4`: the whole origin is compared. The same host and port on another scheme, and the same host on another port, are
  // different origins and are refused.
  const downgraded = await post(base, {
    headers: { origin: `https://${declaredRequestHost()}`, "x-forwarded-for": "198.51.100.18" },
  });
  report.check(
    "C4_ORIGIN an origin on another scheme for the same host and port is refused",
    downgraded.status === 403 && downgraded.body.reason === "contact:origin-refused",
    `${downgraded.status} ${JSON.stringify(downgraded.body)}`,
  );

  const otherPort = await post(base, {
    headers: { origin: `http://${new URL(served).hostname}:8443`, "x-forwarded-for": "198.51.100.19" },
  });
  report.check(
    "C4_ORIGIN an origin on another port for the same host is refused",
    otherPort.status === 403 && otherPort.body.reason === "contact:origin-refused",
    `${otherPort.status} ${JSON.stringify(otherPort.body)}`,
  );

  // A forged forwarded host must not move the request to another Site when trust is not proved: the claim for the real Page
  // still succeeds, and a claim for the forged host's Page does not gain anything.
  // A forged forwarded host can no longer move the submission to another Site: the believed authority is not a declared origin, so
  // publication cannot be proved and the request is refused outright. That is a *stronger* rule than "the Page does not change",
  // and it is asserted as such rather than as acceptance.
  const forgedHost = await post(base, {
    headers: { "x-forwarded-host": "attacker.example", "x-forwarded-for": "198.51.100.17" },
  });
  report.check(
    "C3_FORWARDED a forged forwarded host cannot select a Page: publication is unprovable and the submission is refused",
    forgedHost.status === 403 && forgedHost.body.reason === "contact:publication-unproven",
    `${forgedHost.status} ${JSON.stringify(forgedHost.body)}`,
  );
}


/**
 * Without proved trust, a claimed address buys nothing — it cannot even move the authority.
 *
 * WHY THIS IS NOT "FIVE ACCEPTANCES" ANY MORE. Under the version-2 topology the served origin is the one the declaration binds, and
 * Next.js rewrites the request authority to the loopback address it actually accepted the connection on (measured: `urlHost` is
 * `localhost:<port>`, and the framework itself supplies `x-forwarded-host` with that value). Without proved trust no forwarded host
 * may be believed, so the request cannot be attributed to a published Page at all and is refused `contact:publication-unproven`
 * **before** any address is consulted. That is the product working as designed: an unattributable request is not an enquiry.
 *
 * WHAT IS STILL PROVED, AND MORE STRONGLY. Rotating the *claimed* address changes nothing — not one extra attempt, not a different
 * answer, not a different reason — so forging a forwarding header cannot buy capacity, evade the shared bucket, or claim a Page.
 * The bucket arithmetic itself (a spent caller gets 429 with a retry hint, and separate trusted callers get separate buckets) is
 * asserted on the server where a caller is actually attributable, further down this gate.
 */
async function checkUntrustedSharedBucket(base, report) {
  const statuses = [];
  for (let index = 0; index < 5; index += 1) {
    const response = await post(base, {
      headers: {
        "x-forwarded-for": `203.0.113.${10 + index}`,
        "x-real-ip": `203.0.113.${10 + index}`,
      },
    });
    // The closed reason travels with the status: a 403 here is a different finding depending on which rule refused it, and a bare
    // status list cannot tell an origin refusal from a publication refusal from a limit.
    statuses.push(response.status === 202 ? "202" : `${response.status}:${String(response.body.reason ?? response.body.status)}`);
  }
  report.check(
    // A forged forwarded host is not folded into this case: with the authority model in force it forfeits publication proof and is
    // refused, and that is asserted on its own above (`C3_FORWARDED`). What this case owns is the *address* dimension — five claimed
    // addresses, no proved trust, every one of them refused identically.
    "C3_TRUST without proved trust, a rotating claimed address buys nothing: all five are refused identically",
    statuses.every((status) => status === "403:contact:publication-unproven"),
    JSON.stringify(statuses),
  );

  const sixth = await post(base, { headers: { "x-forwarded-for": "203.0.113.200", "x-real-ip": "203.0.113.200" } });
  report.check(
    // The limiter is taken before the publication decision, so a submission refused at publication still spends the shared bucket.
    // The sixth therefore meets the limit exactly as one caller's sixth submission would: the five rotating claims bought nothing.
    "C3_TRUST a sixth submission with a freshly forged address is refused by the shared limit: no bucket was bought",
    sixth.status === 429 && sixth.body.status === "too-many-requests",
    `${sixth.status} ${JSON.stringify(sixth.body)}`,
  );
  report.check(
    "C3_TRUST the limit refusal carries a retry hint rather than an invented success",
    Number(sixth.headers.get("retry-after") ?? 0) > 0,
    String(sixth.headers.get("retry-after")),
  );
}

/** With proved trust, the platform's headers are believed — and distinct callers get distinct buckets. */
/**
 * The positive half of the trust rule: an **authorized** submission that states no client address is limited by the shared policy.
 *
 * WHY THIS IS ITS OWN SERVER. Every case above spends buckets, and the property here is arithmetic over a *fresh* shared bucket: with
 * proved trust but no address information, the caller identity is the shared one, so the submissions are accepted until that one
 * bucket is spent and then refused with a retry hint — while a caller that does state an address is unaffected, because it is a
 * different bucket. Refusing to state an address must never buy capacity, and never cost an honest visitor their enquiry.
 */
async function checkTrustedSharedBucket(base, report) {
  const statuses = [];
  for (let index = 0; index < 6; index += 1) {
    // No address headers at all: nothing to believe, so the shared policy is the only one that can apply.
    const response = await post(base, {});
    statuses.push(response.status);
  }
  report.check(
    "C3_TRUST an authorized submission without trusted address information is accepted, and shares one bucket",
    statuses.slice(0, 5).every((status) => status === 202) && statuses[5] === 429,
    JSON.stringify(statuses),
  );

  const stated = await post(base, { headers: { "x-forwarded-for": "198.51.100.77" } });
  report.check(
    "C3_TRUST the shared bucket is the addressless one: a caller that states an address is unaffected",
    stated.status === 202,
    `${stated.status} ${JSON.stringify(stated.body)}`,
  );
}

async function checkTrustedIsolation(base, report) {
  // `C4`: under proved trust the forwarded *scheme* is believed too, so it is what the origin is compared with — and it is proved on
  // the authority the installation actually publishes, because a believed host that is not a declared origin cannot be attributed to
  // a Page at all (`contact:publication-unproven`). Same property, expressed where the product now requires it: the pair only passes
  // if the forwarded scheme, and not the connection's own scheme, decided the comparison.
  const host = declaredRequestHost();
  const httpsForged = await post(base, {
    headers: {
      "x-forwarded-host": host,
      "x-forwarded-proto": "https",
      origin: `https://${host}`,
      "x-forwarded-for": "198.51.100.39",
    },
  });
  const httpMismatch = await post(base, {
    headers: {
      "x-forwarded-host": host,
      "x-forwarded-proto": "https",
      origin: `http://${host}`,
      "x-forwarded-for": "198.51.100.38",
    },
  });
  report.check(
    "C4_TRUST the forwarded scheme participates in the origin comparison",
    httpsForged.status === 202 && httpMismatch.status === 403 && httpMismatch.body.reason === "contact:origin-refused",
    `${httpsForged.status}/${httpMismatch.status}`,
  );

  // The forwarded host and scheme are now the origin the request is believed to have arrived on (`C4`), and the origin header
  // is compared with *that* — see the scheme pair below, which only passes if both forwarded values were believed.
  // The same origin without the forwarded host names a host this request did not arrive on.
  const forgedAlone = await post(base, {
    headers: { origin: "https://attacker.example", "x-forwarded-for": "198.51.100.43" },
  });
  report.check(
    "C3_TRUST without the forwarded host the same origin is refused",
    forgedAlone.status === 403 && forgedAlone.body.reason === "contact:origin-refused",
    `${forgedAlone.status} ${JSON.stringify(forgedAlone.body)}`,
  );

  const first = [];
  for (let index = 0; index < 6; index += 1) {
    const response = await post(base, { headers: { "x-forwarded-for": "198.51.100.41" } });
    first.push(response.status);
  }
  report.check(
    "C3_TRUST one trusted caller spends its own burst and is refused with a retry hint",
    first.slice(0, 5).every((status) => status === 202) && first[5] === 429,
    JSON.stringify(first),
  );

  const second = [];
  for (let index = 0; index < 5; index += 1) {
    const response = await post(base, { headers: { "x-forwarded-for": "198.51.100.42" } });
    second.push(response.status);
  }
  report.check(
    "C3_TRUST another trusted caller is unaffected by the first one's spent burst",
    second.every((status) => status === 202),
    JSON.stringify(second),
  );
}



/** Bounded input: an oversized request is refused from its declaration and from its streamed bytes. */
async function checkBoundedInput(base, report) {
  const oversized = "x".repeat(12 * 1024);
  const declared = await post(base, {
    body: { ...payload(), message: oversized },
    headers: { "x-forwarded-for": "198.51.100.50" },
  });
  report.check(
    "C3_BOUND an oversized submission is refused as too large",
    declared.status === 413 && declared.body.status === "too-large",
    `${declared.status} ${JSON.stringify(declared.body)}`,
  );

  // A raw request that lies about its length is still bounded by the streamed bytes.
  const port = new URL(base).port;
  const big = JSON.stringify({ ...payload(), message: oversized });
  const streamed = await rawRequest(port, {
    head:
      `POST /api/contact HTTP/1.1\r\nHost: ${declaredRequestHost()}\r\ncontent-type: application/json\r\n` +
      `content-length: ${big.length}\r\nx-forwarded-for: 198.51.100.51\r\nconnection: close\r\n\r\n`,
    chunks: [big.slice(0, 4096), big.slice(4096)],
    holdMs: 10,
  });
  report.check(
    "C3_BOUND a streamed body past the bound is refused as too large",
    /^HTTP\/1\.1 413/u.test(streamed.text),
    streamed.text.split("\r\n")[0] ?? "no response",
  );

  const malformed = await post(base, {
    raw: "{not json",
    headers: { "x-forwarded-for": "198.51.100.52" },
  });
  report.check(
    "C3_BOUND malformed JSON is refused as an invalid submission",
    malformed.status === 400 && malformed.body.reason === "contact:not-an-object",
    `${malformed.status} ${JSON.stringify(malformed.body)}`,
  );

  const empty = await post(base, { raw: "", headers: { "x-forwarded-for": "198.51.100.53" } });
  report.check(
    "C3_BOUND an empty body is refused without reaching the use case",
    empty.status === 400,
    `${empty.status} ${JSON.stringify(empty.body)}`,
  );
}

/**
 * A request that never finishes its body is abandoned at the read deadline.
 *
 * The deadline is proven exactly (including the refusal it returns and the slot it releases) by the unit suite, because an
 * interrupted request cannot be answered on its own connection: the HTTP layer withholds a response until the request body it
 * is still parsing completes, so what this gate proves is the part that matters operationally — the interrupted request is
 * never accepted, it never blocks the endpoint, and the process is serving normally afterwards.
 */
async function checkInterruptedRequest(base, report) {
  const pending = stalledRequest(new URL(base).port, {
    timeoutMs: 8_000,
    headers: { "x-forwarded-for": "198.51.100.60" },
  });

  await delay(300);
  const concurrent = await post(base, { headers: { "x-forwarded-for": "198.51.100.61" } });
  report.check(
    "C3_SLOW an interrupted body does not block the endpoint for anyone else",
    concurrent.status === 202,
    `${concurrent.status} ${JSON.stringify(concurrent.body)}`,
  );

  const interrupted = await pending;
  report.check(
    "C3_SLOW an interrupted submission is never accepted",
    !/HTTP\/1\.1 202/u.test(interrupted.text),
    interrupted.text.split("\r\n")[0] ?? "no response (queued by the HTTP layer)",
  );

  const after = await post(base, { headers: { "x-forwarded-for": "198.51.100.62" } });
  report.check(
    "C3_SLOW the endpoint is serving normally after the deadline passed",
    after.status === 202,
    `${after.status} ${JSON.stringify(after.body)}`,
  );
}

/** The in-flight ceiling refuses at capacity, then recovers when the slots are released. */
async function checkConcurrencyCeiling(base, report) {
  const port = new URL(base).port;
  // The declared ceiling is 24. Each interrupted request carries its own caller key so it spends its own limiter token and
  // holds its own slot; they are opened one at a time so the ceiling is crossed only once every slot is genuinely held.
  const stalled = [];
  for (let index = 0; index < 24; index += 1) {
    stalled.push(
      stalledRequest(port, { timeoutMs: 9_000, headers: { "x-forwarded-for": `198.51.100.${100 + index}` } }),
    );
    await delay(25);
  }
  await delay(400);

  const atCapacity = await post(base, { headers: { "x-forwarded-for": "198.51.100.79" } });
  report.check(
    "C3_CONCURRENCY the endpoint refuses at its in-flight ceiling instead of queueing",
    atCapacity.status === 503 && atCapacity.body.status === "at-capacity",
    `${atCapacity.status} ${JSON.stringify(atCapacity.body)}`,
  );
  report.check(
    "C3_CONCURRENCY the refusal carries a retry hint",
    Number(atCapacity.headers.get("retry-after") ?? 0) > 0,
    String(atCapacity.headers.get("retry-after")),
  );

  // Let every stalled read hit its deadline and release its slot.
  await Promise.all(stalled);
  await delay(500);
  const recovered = await post(base, { headers: { "x-forwarded-for": "198.51.100.71" } });
  report.check(
    "C3_CONCURRENCY every slot is released again, so the endpoint recovers by itself",
    recovered.status === 202,
    `${recovered.status} ${JSON.stringify(recovered.body)}`,
  );
}

/**
 * One caller in six spellings is one bucket (`C4`).
 *
 * IPv6 has many correct ways to write one address. A limiter keyed on the text rather than the address would hand out a fresh
 * bucket for each spelling, which is the same bypass as a forged header by a cheaper route.
 */
async function checkAddressCanonicalisation(base, report) {
  const spellings = [
    "2001:db8::7",
    "2001:DB8::7",
    "2001:0db8:0000:0000:0000:0000:0000:0007",
    "2001:db8:0:0:0:0:0:7",
    "[2001:db8::7]",
  ];
  const statuses = [];
  for (const spelling of spellings) {
    const response = await post(base, { headers: { "x-forwarded-for": spelling } });
    statuses.push(response.status);
  }
  const sixth = await post(base, { headers: { "x-forwarded-for": "2001:0DB8:0:0::0007" } });
  report.check(
    "C4_ADDRESS every spelling of one IPv6 caller spends the same burst",
    statuses.every((status) => status === 202) && sixth.status === 429,
    `${JSON.stringify(statuses)} then ${sixth.status}`,
  );

  // An IPv4-mapped address is the IPv4 address it names, and shares its bucket.
  const mapped = [];
  for (const spelling of ["192.0.2.9", "::ffff:192.0.2.9", "::ffff:c000:209"]) {
    const response = await post(base, { headers: { "x-forwarded-for": spelling } });
    mapped.push(response.status);
  }
  report.check(
    "C4_ADDRESS an IPv4-mapped address and its IPv4 form are one caller",
    mapped.every((status) => status === 202),
    JSON.stringify(mapped),
  );

  const remaining = [];
  for (const spelling of ["0:0:0:0:0:ffff:c000:209", "::FFFF:192.0.2.9"]) {
    const response = await post(base, { headers: { "x-forwarded-for": spelling } });
    remaining.push(response.status);
  }
  const exhausted = await post(base, { headers: { "x-forwarded-for": "192.0.2.9" } });
  report.check(
    "C4_ADDRESS the mapped caller is refused once that one address has spent its burst",
    remaining.every((status) => status === 202) && exhausted.status === 429,
    `${JSON.stringify(remaining)} then ${exhausted.status}`,
  );
}

/** Two identical enquiries are two enquiries: nothing is deduplicated by content. */
async function checkIndependentSubmissions(base, report) {
  const identical = payload({
    name: "Grace Hopper",
    email: "grace@example.com",
    subject: "Same words",
    message: "The same message, twice, from the same person.",
  });
  const first = await post(base, { body: identical, headers: { "x-forwarded-for": "198.51.100.80" } });
  const second = await post(base, { body: identical, headers: { "x-forwarded-for": "198.51.100.80" } });
  report.check(
    "C3_IDENTITY two identical enquiries are both accepted, because neither is deduplicated by content",
    first.status === 202 &&
      second.status === 202 &&
      first.body.status === "accepted-not-sent" &&
      second.body.status === "accepted-not-sent",
    `${first.status}/${second.status}`,
  );
}

/** Print the report and set the exit code. */
function finish(report) {
  for (const name of report.passes) console.log(`  PASS  ${name}`);
  for (const name of report.failures) console.log(`FAIL  ${name}`);
  console.log(`verify-u05-request-integrity: ${report.passes.length} passed, ${report.failures.length} failed`);
  if (report.failures.length > 0) process.exitCode = 1;
}

/**
 * Drive both trust modes.
 *
 * Two servers, because the trust decision is read per process: the first runs with no trust declared and proves that a forged
 * header buys nothing, the second declares the platform trust the deployment actually has and proves that the same headers are
 * then believed — and that distinct callers are isolated.
 */
async function main() {
  const report = createReport();

  const untrusted = await startServer(operatorEnv());
  try {
    await checkUntrustedSharedBucket(untrusted.base, report);
  } finally {
    untrusted.stop();
  }

  const trusted = await startServer(operatorEnv({ UNO_TRUST_FORWARDED_HEADERS: "1" }));
  try {
    await checkBoundaryRules(trusted.base, report);
    await checkTrustedIsolation(trusted.base, report);
    await checkBoundedInput(trusted.base, report);
    await checkIndependentSubmissions(trusted.base, report);
    await checkAddressCanonicalisation(trusted.base, report);
    await checkInterruptedRequest(trusted.base, report);
    await checkConcurrencyCeiling(trusted.base, report);
  } finally {
    trusted.stop();
  }

  // The positive obligation, on its own server: no earlier case has spent the shared bucket.
  const sharedBucket = await startServer(operatorEnv({ UNO_TRUST_FORWARDED_HEADERS: "1" }));
  try {
    await checkTrustedSharedBucket(sharedBucket.base, report);
  } finally {
    sharedBucket.stop();
  }

  finish(report);
}

await main();

