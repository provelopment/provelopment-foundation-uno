/**
 * A confined loopback HTTPS edge for a declared authority, with a synthetic certificate generated at runtime.
 *
 * WHY THIS EXISTS. A gate that exercises a real browser against a version-2 installation must arrive as the origin the declaration
 * binds — `https://<authority>` — because the browser sets its own `Origin` and the product compares it with the origin the request
 * actually arrived on. No proxy header or routed fulfilment can change a browser's own `Origin`, and a plain-http arrival cannot
 * produce an `https:` origin at all. So the gate needs a real TLS listener: this file is that listener, and nothing more.
 *
 * WHAT IT DOES NOT DO. It never bypasses a product check. It terminates TLS and forwards to the application with the authority and
 * scheme a platform edge forwards (`host`, `x-forwarded-host`, `x-forwarded-proto`), so the product still decides publication, origin
 * and trust from what it is given. It binds loopback only, uses a throwaway key generated per run, never touches the OS trust store,
 * never needs a privileged port and contacts no external service. The certificate is fixture-scoped: only the browser this gate
 * launches is told to ignore certificate errors, which is a per-process flag and never global.
 *
 * WHY THE CERTIFICATE IS BUILT BY HAND. The repository has no TLS fixture and the supported runners cannot be assumed to carry
 * `openssl`, so the certificate is encoded here from the platform's own primitives — an RSA key from `node:crypto` and DER assembled
 * directly, signed with SHA-256. Portable to both hosts, and dependent on nothing outside Node.
 */
import { createHash, generateKeyPairSync, randomBytes, sign } from "node:crypto";
import { request } from "node:http";
import { createServer } from "node:https";

/** DER length octets: short form below 128, else long form with a leading octet count. */
function derLength(length) {
  if (length < 0x80) return Buffer.from([length]);
  const bytes = [];
  for (let value = length; value > 0; value >>= 8) bytes.unshift(value & 0xff);
  return Buffer.from([0x80 | bytes.length, ...bytes]);
}

/** One DER value with the given tag. */
function der(tag, content) {
  return Buffer.concat([Buffer.from([tag]), derLength(content.length), content]);
}

const sequence = (...parts) => der(0x30, Buffer.concat(parts));
const set = (...parts) => der(0x31, Buffer.concat(parts));
const explicit = (tag, part) => der(0xa0 | tag, part);
const octetString = (content) => der(0x04, content);
const bitString = (content) => der(0x03, Buffer.concat([Buffer.from([0x00]), content]));
const nullValue = () => Buffer.from([0x05, 0x00]);

/** An OBJECT IDENTIFIER from its dotted form. */
function oid(dotted) {
  const parts = dotted.split(".").map(Number);
  const body = [parts[0] * 40 + parts[1]];
  for (const part of parts.slice(2)) {
    const chunk = [];
    let value = part;
    do {
      chunk.unshift(value & 0x7f);
      value >>= 7;
    } while (value > 0);
    for (let index = 0; index < chunk.length - 1; index += 1) chunk[index] |= 0x80;
    body.push(...chunk);
  }
  return der(0x06, Buffer.from(body));
}

/** A non-negative INTEGER from big-endian bytes. */
function integer(bytes) {
  const trimmed = bytes[0] & 0x80 ? Buffer.concat([Buffer.from([0x00]), bytes]) : bytes;
  return der(0x02, trimmed);
}

const utf8 = (text) => der(0x0c, Buffer.from(text, "utf8"));

/** UTCTime for years below 2050, GENERALIZEDTIME above it. */
function time(date) {
  const iso = date.toISOString().replace(/[-:T]/gu, "").slice(0, 14);
  const year = Number(iso.slice(0, 4));
  if (year < 2050) return der(0x17, Buffer.from(`${iso.slice(2, 14)}Z`, "ascii"));
  return der(0x18, Buffer.from(`${iso}Z`, "ascii"));
}

const SHA256_WITH_RSA = "1.2.840.113549.1.1.11";
const COMMON_NAME = "2.5.4.3";
const SUBJECT_ALT_NAME = "2.5.29.17";

/** A self-signed certificate for one DNS name, valid for a bounded window around the run. */
function selfSignedCertificateFor(authority) {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const spki = publicKey.export({ type: "spki", format: "der" });
  const name = sequence(set(sequence(oid(COMMON_NAME), utf8(authority))));
  const now = Date.now();
  const serial = randomBytes(16);
  serial[0] &= 0x7f;

  const tbs = sequence(
    explicit(0, integer(Buffer.from([2]))),
    integer(serial),
    sequence(oid(SHA256_WITH_RSA), nullValue()),
    name,
    sequence(time(new Date(now - 86_400_000)), time(new Date(now + 365 * 86_400_000))),
    name,
    spki,
    explicit(3, sequence(sequence(oid(SUBJECT_ALT_NAME), octetString(sequence(der(0x82, Buffer.from(authority, "ascii"))))))),
  );

  const signature = sign("sha256", tbs, privateKey);
  const certificate = sequence(tbs, sequence(oid(SHA256_WITH_RSA), nullValue()), bitString(signature));
  const body = certificate.toString("base64").replace(/(.{64})/gu, "$1\n").trimEnd();
  return {
    key: privateKey.export({ type: "pkcs8", format: "pem" }),
    cert: `-----BEGIN CERTIFICATE-----\n${body}\n-----END CERTIFICATE-----\n`,
    fingerprint: createHash("sha256").update(certificate).digest("hex"),
  };
}

/**
 * Start the edge.
 *
 * `resolveTarget` is read per request rather than fixed, because a gate starts and stops one application server at a time on one
 * port; the edge outlives them and must always forward to whichever process is currently serving.
 */
export async function startAuthorityEdge({ authority, resolveTarget }) {
  const { key, cert, fingerprint } = selfSignedCertificateFor(authority);
  const server = createServer({ key, cert }, (incoming, response) => {
    /**
     * The visitor must arrive on the authority this edge presents. Anything else is not this fixture's traffic, and forwarding it
     * would let the fixture stand in for an authority nobody declared.
     */
    const arrivedOn = (incoming.headers.host ?? "").toLowerCase();
    if (arrivedOn !== authority && arrivedOn !== `${authority}:443`) {
      response.writeHead(421, { "content-type": "application/json" });
      response.end(JSON.stringify({ status: "misdirected", reason: "edge:authority" }));
      return;
    }

    /**
     * The forwarded view is rebuilt from what this edge observed, never carried from the caller: a forged `x-forwarded-host`,
     * `x-forwarded-proto`, `x-forwarded-for`, `x-real-ip` or `forwarded` header cannot reach the application, because every one of
     * them is removed before the authority and the observed peer address are written in their place. This is the whole point of
     * terminating at a trusted edge, and it is why the deliberately forged cases in the gates talk to the backend directly.
     */
    const headers = {};
    for (const [name, value] of Object.entries(incoming.headers)) {
      if (value === undefined) continue;
      const lowered = name.toLowerCase();
      if (lowered === "host" || lowered.startsWith("x-forwarded-") || lowered === "x-real-ip" || lowered === "forwarded") continue;
      headers[lowered] = value;
    }
    headers["host"] = authority;
    headers["x-forwarded-host"] = authority;
    headers["x-forwarded-proto"] = "https";
    headers["x-forwarded-for"] = incoming.socket.remoteAddress ?? "127.0.0.1";

    const upstream = request(
      {
        host: "127.0.0.1",
        port: resolveTarget(),
        path: incoming.url ?? "/",
        method: incoming.method ?? "GET",
        headers,
      },
      (downstream) => {
        response.writeHead(downstream.statusCode ?? 502, downstream.headers);
        downstream.pipe(response);
      },
    );
    upstream.on("error", () => {
      if (response.headersSent) {
        response.destroy();
        return;
      }
      response.writeHead(502, { "content-type": "application/json" });
      response.end(JSON.stringify({ status: "unavailable", reason: "edge:upstream" }));
    });
    // Streamed, not buffered: a stalled, oversized or cancelled body reaches the application with the shape it really has, so the
    // product's own read deadline, byte ceiling and cancellation behaviour are what the gate observes.
    incoming.on("aborted", () => upstream.destroy());
    incoming.on("error", () => upstream.destroy());
    incoming.pipe(upstream);
  });

  await new Promise((done, fail) => {
    server.once("error", fail);
    server.listen(0, "127.0.0.1", done);
  });

  return {
    port: server.address().port,
    authority,
    origin: `https://${authority}`,
    certificateFingerprint: fingerprint,
    close: () => new Promise((done) => server.close(done)),
  };
}

