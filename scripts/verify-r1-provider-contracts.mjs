/**
 * Foundation Uno — the private delivery provider contracts (`R1`).
 *
 * WHAT THIS IS. One hermetic gate over the three delivery adapters and the connector they share. It opens no socket, resolves no name,
 * reads no real credential and sends nothing: every provider answer is produced by a function that answers exactly what one case
 * needs, and the resolver is a fixed public address. It proves selection, substitution refusal, destination protection, secret
 * isolation, bounded exchanges, payload shapes, attempt identity and truthful outcomes.
 *
 * WHAT IT IS NOT. Not a provider test. Nothing here reaches Resend, a webhook receiver or a DNS server, and no result here is evidence
 * that a real provider would behave the same way. It is evidence that this installation can only ever do one bounded, authorised
 * thing, and that it reports what happened.
 *
 * USAGE.
 *   node scripts/verify-r1-provider-contracts.mjs
 */
import { registerHooks } from "node:module";

import { resolve as resolveTypeScript } from "./uno-typescript-resolve.mjs";

registerHooks({ resolve: resolveTypeScript });

const { UNO_MAIL_SELECTIONS, bindUnoSelectedTransport, selectUnoMailTransport } = await import(
  "../src/adapters/mail/uno-mail-transport-selection.ts"
);
const { UNO_RESEND_ENDPOINT, UNO_RESEND_LIMITS, createUnoResendMailTransport, resolveUnoResendConfig } = await import(
  "../src/adapters/mail/uno-resend-mail-transport.ts"
);
const { createUnoWebhookMailTransport, toUnoContactWebhookRequest } = await import(
  "../src/adapters/mail/uno-webhook-mail-transport.ts"
);
const { readUnoContactContractCompatibility } = await import("../src/core/contact/uno-mail-contract.ts");
const { readUnoContactProtectionEligibility } = await import("../src/core/contact/uno-contact-protection.ts");
const { UNO_CONTACT_WEBHOOK_ENV, resolveUnoContactWebhookConfig } = await import(
  "../src/adapters/contact/uno-contact-webhook.ts"
);
const { UNO_PINNED_HTTPS_LIMITS, createUnoPinnedTransport } = await import(
  "../src/adapters/net/uno-pinned-https-transport.ts"
);

/** A synthetic installation. Every value is distinctive enough to search the gate's own output for. */
const SYNTHETIC = Object.freeze({
  apiKey: "re_gate_only_never_a_real_key",
  recipient: "inbox@gate-recipient.test",
  sender: "website@gate-sender.test",
  webhookToken: "gate-webhook-token",
  webhookUrl: "https://hooks.gate-receiver.test/deliver",
  webhookHost: "hooks.gate-receiver.test",
});

/** The private policy, as the environment adapter would have judged it. */
const POLICY = Object.freeze({
  ok: true,
  policy: Object.freeze({ recipients: Object.freeze([SYNTHETIC.recipient]), sender: SYNTHETIC.sender, replyTo: "visitor" }),
});

/** One composed message, exactly as the enquiry use case builds it. */
const MESSAGE = Object.freeze({
  to: Object.freeze([SYNTHETIC.recipient]),
  from: SYNTHETIC.sender,
  replyTo: "visitor@gate-visitor.test",
  subject: "Example contact — /en-001",
  text: "Name: Ada\nEmail: visitor@gate-visitor.test\n\nHello.",
  idempotencyKey: "7d0c1d4e-0a55-4f5b-9a4c-3f0f8f0b1c2d",
  enquiry: Object.freeze({ name: "Ada", email: "visitor@gate-visitor.test", subject: "Question", message: "Hello." }),
  provenance: Object.freeze({
    entityId: "foundation",
    facetId: "public",
    siteId: "main",
    pageId: "home",
    localeTag: "en-001",
    path: "/en-001",
    canonicalUrl: "https://uno.example/en-001",
    formRef: "home-enquiry",
    publication: "published",
  }),
});

/** The report, in the shape every gate in this repository uses. */
const report = {
  passes: [],
  failures: [],
  check(name, condition, detail) {
    if (condition) this.passes.push(name);
    else this.failures.push(detail === undefined ? name : `${name} — ${detail}`);
  },
};

/** Replace the process environment for one scenario, and always restore it. */
async function withEnv(env, run) {
  const before = new Map();
  for (const name of [
    "UNO_CONTACT_TRANSPORT",
    "UNO_CONTACT_ABUSE_PROTECTION",
    "RESEND_API_KEY",
    "UNO_CONTACT_RECIPIENT",
    "UNO_CONTACT_SENDER",
    "UNO_CONTACT_SENDER_DOMAINS",
    "UNO_CONTACT_REPLY_TO",
    "VERCEL",
    "UNO_HOSTED",
    ...Object.values(UNO_CONTACT_WEBHOOK_ENV),
  ]) {
    before.set(name, process.env[name]);
    delete process.env[name];
  }
  Object.assign(process.env, env);
  try {
    return await run();
  } finally {
    for (const [name, value] of before) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
}

/** The private policy as an operator would have configured it. */
const POLICY_ENV = Object.freeze({
  UNO_CONTACT_RECIPIENT: SYNTHETIC.recipient,
  UNO_CONTACT_SENDER: SYNTHETIC.sender,
  UNO_CONTACT_SENDER_DOMAINS: "gate-sender.test",
  UNO_CONTACT_REPLY_TO: "visitor",
});

/** The webhook destination, as an operator would have configured it. */
const WEBHOOK_ENV = Object.freeze({
  [UNO_CONTACT_WEBHOOK_ENV.url]: SYNTHETIC.webhookUrl,
  [UNO_CONTACT_WEBHOOK_ENV.hosts]: SYNTHETIC.webhookHost,
  [UNO_CONTACT_WEBHOOK_ENV.token]: SYNTHETIC.webhookToken,
});

/** A fixed public answer, so no name is ever resolved. */
const publicResolver = async () => [{ address: "93.184.216.34", family: 4 }];


/**
 * One request function that answers a status, a body size, a truncation, an error, or silence, and records what it was given. The
 * connector's own bounds are exercised by withholding an answer entirely.
 */
function fakeRequest(answer) {
  const calls = [];
  const bodies = [];
  const options = [];
  const fn = (init, callback) => {
    calls.push(init);
    options.push(init);
    const handlers = {};
    const request = {
      on(event, handler) {
        (handlers[event] ??= []).push(handler);
        return request;
      },
      end(body) {
        bodies.push(body);
        if (answer === "silent") return;
        if (answer === "error") {
          for (const handler of handlers.error ?? []) handler(new Error("boom"));
          return;
        }
        const responseHandlers = {};
        const response = {
          statusCode: answer.status,
          on(event, handler) {
            (responseHandlers[event] ??= []).push(handler);
            if (event === "end" && answer.truncated !== true) {
              setTimeout(() => {
                if ((answer.bytes ?? 0) > 0) {
                  for (const each of responseHandlers.data ?? []) each(Buffer.alloc(answer.bytes));
                }
                for (const each of responseHandlers.end ?? []) each();
              }, 0);
            }
            if (event === "aborted" && answer.truncated === true) {
              setTimeout(() => {
                for (const each of responseHandlers.aborted ?? []) each();
              }, 0);
            }
            return response;
          },
          destroy() {},
        };
        callback(response);
      },
      destroy() {},
    };
    return request;
  };
  return { fn, calls, bodies, options };
}

/** Build the Resend adapter over one answered request, with the synthetic policy. */
function resendAdapter(answer, { apiKey = SYNTHETIC.apiKey } = {}) {
  const recorded = fakeRequest(answer);
  const transport = createUnoResendMailTransport({
    request: recorded.fn,
    resolve: publicResolver,
    configuration: () =>
      apiKey === null ? { status: "not-configured" } : { status: "configured", config: { apiKey } },
    policy: () => POLICY,
  });
  return { transport, recorded };
}

/** Build the webhook adapter over one answered request, with the synthetic destination. */
async function webhookAdapter(answer, policyReader = () => POLICY) {
  const recorded = fakeRequest(answer);
  const transport = createUnoWebhookMailTransport(
    (url, init) => createUnoPinnedTransport({ resolve: publicResolver, request: recorded.fn })(url, init),
    // `R2`: a receiver the operator runs is still an outward message, so the same private policy decides its envelope.
    policyReader,
  );
  return { transport, recorded };
}


/** Selection: one explicit, fail-closed choice, and nothing that selects itself. */
async function checkSelection() {
  await withEnv({}, () => {
    const selection = selectUnoMailTransport();
    report.check(
      "R1_SELECT nothing configured selects nothing, and opens no connector",
      selection.status === "none" && selection.inert.length === 0,
      JSON.stringify(selection),
    );
  });

  // The regression that motivated this migration: a configured destination used to select itself.
  await withEnv({ ...WEBHOOK_ENV }, () => {
    const selection = selectUnoMailTransport();
    report.check(
      "R1_SELECT a configured but unselected webhook is inert rather than active",
      selection.status === "none" && JSON.stringify(selection.inert) === JSON.stringify(["webhook"]),
      JSON.stringify(selection),
    );
    const bound = bindUnoSelectedTransport("webhook");
    report.check(
      "R1_SELECT an inert webhook cannot be bound by an attempt that names it",
      bound.ok === false && bound.outcome.kind === "unavailable" && bound.outcome.reason === "mail:not-configured",
      JSON.stringify(bound),
    );
  });

  await withEnv({ UNO_CONTACT_TRANSPORT: "webhook", UNO_CONTACT_ABUSE_PROTECTION: "single-instance", ...WEBHOOK_ENV }, () => {
    const selection = selectUnoMailTransport();
    report.check(
      "R1_SELECT the webhook is selected only by name",
      selection.status === "selected" && selection.adapter === "webhook" && selection.transmits === true,
      JSON.stringify({ status: selection.status, adapter: selection.adapter }),
    );
  });

  await withEnv({ UNO_CONTACT_TRANSPORT: "offline", ...WEBHOOK_ENV }, () => {
    const selection = selectUnoMailTransport();
    report.check(
      "R1_SELECT the demonstration is selected without transmitting, even when a destination is configured",
      selection.status === "selected" && selection.adapter === "offline" && selection.transmits === false &&
        JSON.stringify(selection.inert) === JSON.stringify(["webhook"]),
      JSON.stringify({ adapter: selection.adapter, inert: selection.inert }),
    );
  });

  await withEnv({ UNO_CONTACT_TRANSPORT: "resend" }, () => {
    const selection = selectUnoMailTransport();
    report.check(
      "R1_SELECT a provider named without a key is refused as not-configured, never silently replaced",
      selection.status === "invalid" && selection.reason === "mail:not-configured",
      JSON.stringify(selection),
    );
  });

  await withEnv({ UNO_CONTACT_TRANSPORT: "resend", RESEND_API_KEY: SYNTHETIC.apiKey }, () => {
    const selection = selectUnoMailTransport();
    report.check(
      "R1_SELECT a provider named without a private policy is refused, rather than attempting delivery",
      selection.status === "invalid" && selection.reason === "mail:not-configured",
      JSON.stringify(selection),
    );
  });

  await withEnv({ UNO_CONTACT_TRANSPORT: "resend", RESEND_API_KEY: SYNTHETIC.apiKey, UNO_CONTACT_ABUSE_PROTECTION: "single-instance", ...POLICY_ENV }, () => {
    const selection = selectUnoMailTransport();
    report.check(
      "R1_SELECT a provider with a key and a usable policy is selected",
      selection.status === "selected" && selection.adapter === "resend" && selection.transmits === true,
      JSON.stringify({ status: selection.status, adapter: selection.adapter }),
    );
    // Substitution: the same installation, an attempt authorised for a different adapter.
    const substituted = bindUnoSelectedTransport("webhook");
    report.check(
      "R1_SELECT an attempt bound to another adapter is refused, not substituted",
      substituted.ok === false && substituted.outcome.kind === "refused" &&
        substituted.outcome.reason === "mail:configuration-invalid",
      JSON.stringify(substituted),
    );
    const self = bindUnoSelectedTransport("resend");
    report.check("R1_SELECT the adapter the attempt names is bound exactly", self.ok === true, JSON.stringify(self.ok));
  });

  await withEnv({ UNO_CONTACT_TRANSPORT: "sendmail", ...WEBHOOK_ENV, ...POLICY_ENV }, () => {
    const selection = selectUnoMailTransport();
    report.check(
      "R1_SELECT an unknown selector is refused rather than ignored",
      selection.status === "invalid" && selection.reason === "mail:configuration-invalid",
      JSON.stringify(selection),
    );
  });

  report.check(
    "R1_SELECT the selectable adapters are exactly the declared three",
    JSON.stringify(UNO_MAIL_SELECTIONS) === JSON.stringify(["offline", "resend", "webhook"]),
    JSON.stringify(UNO_MAIL_SELECTIONS),
  );
}


/** The pinned connector: every destination claim, and every way an exchange can end badly. */
async function checkConnector() {
  const send = (options = {}) => createUnoPinnedTransport({ resolve: publicResolver, request: fakeRequest({ status: 202 }).fn, ...options });

  // A private, loopback, link-local or mapped answer is refused outright, and nothing is dialled.
  for (const [label, address] of [
    ["loopback", "127.0.0.1"],
    ["private", "10.0.0.7"],
    ["link-local", "169.254.169.254"],
    ["mapped private", "::ffff:10.0.0.7"],
    ["IPv6 loopback", "::1"],
  ]) {
    const answered = fakeRequest({ status: 202 });
    const outcome = await createUnoPinnedTransport({ resolve: async () => [{ address, family: 4 }], request: answered.fn })(
      "https://hooks.gate-receiver.test/deliver",
      { method: "POST", headers: {}, body: "{}" },
    );
    report.check(
      `R1_CONNECT a ${label} answer is refused before any socket is opened`,
      outcome.kind === "refused" && answered.calls.length === 0,
      JSON.stringify(outcome),
    );
  }

  // One public and one private answer: refused, so no ordering or happy-eyeballs policy can reach the private one.
  {
    const answered = fakeRequest({ status: 202 });
    const outcome = await createUnoPinnedTransport({
      resolve: async () => [
        { address: "93.184.216.34", family: 4 },
        { address: "10.0.0.7", family: 4 },
      ],
      request: answered.fn,
    })("https://hooks.gate-receiver.test/deliver", { method: "POST", headers: {}, body: "{}" });
    report.check(
      "R1_CONNECT a mixed public and private answer is refused as a whole",
      outcome.kind === "refused" && answered.calls.length === 0,
      JSON.stringify(outcome),
    );
  }

  // A resolver that never answers is a refusal before anything is sent, not an unbounded wait.
  {
    const started = Date.now();
    const outcome = await send({ resolve: () => new Promise(() => {}) })(
      "https://hooks.gate-receiver.test/deliver",
      { method: "POST", headers: {}, body: "{}", totalTimeoutMs: 60 },
    );
    report.check(
      "R1_CONNECT a resolver that never answers is refused as a DNS timeout",
      outcome.kind === "refused" && outcome.reason === "destination:dns-timeout",
      JSON.stringify(outcome),
    );
    report.check(
      "R1_CONNECT the bounded wait is the declared resolution bound, not the caller`s patience",
      Date.now() - started < UNO_PINNED_HTTPS_LIMITS.resolveTimeoutMs + 1500,
      `${Date.now() - started} ms`,
    );
  }

  // The address that was validated is the address that is dialled.
  {
    const answered = fakeRequest({ status: 202 });
    const transport = createUnoPinnedTransport({ resolve: publicResolver, request: answered.fn });
    await transport("https://hooks.gate-receiver.test/deliver", { method: "POST", headers: {}, body: "{}" });
    const init = answered.calls[0];
    let dialled = null;
    init.lookup("hooks.gate-receiver.test", {}, (_error, address) => {
      dialled = address;
    });
    report.check(
      "R1_CONNECT the socket resolver answers only with the address that was validated",
      dialled === "93.184.216.34" && init.hostname === "hooks.gate-receiver.test" && init.servername === "hooks.gate-receiver.test",
      `${String(dialled)} / ${String(init.hostname)}`,
    );
    report.check(
      "R1_CONNECT the exchange is bounded and unpooled, and a redirect cannot be followed",
      typeof init.timeout === "number" && init.agent === false && init.maxHeaderSize === UNO_PINNED_HTTPS_LIMITS.headerBytes,
      JSON.stringify({ timeout: init.timeout, agent: init.agent }),
    );
  }

  // A plaintext destination reaches the connector only through the documented seam.
  {
    const seamOff = await send()("http://127.0.0.1:9999/deliver", { method: "POST", headers: {}, body: "{}" });
    report.check(
      "R1_CONNECT a plaintext destination is refused unless the loopback seam is explicitly enabled",
      seamOff.kind === "refused" && seamOff.reason === "destination:not-https",
      JSON.stringify(seamOff),
    );
  }

  // An interrupted, oversized and silent exchange each end truthfully, and never as an acceptance.
  for (const [label, answer, expected] of [
    ["an interrupted answer", { status: 202, truncated: true }, "mail:incomplete-response"],
    ["an oversized answer", { status: 202, bytes: UNO_PINNED_HTTPS_LIMITS.responseBytes + 1 }, "mail:response-too-large"],
    ["a silent peer", "silent", "mail:timeout"],
  ]) {
    const adapted = resendAdapter(answer);
    const outcome = await adapted.transport.send(MESSAGE);
    report.check(
      `R1_CONNECT ${label} is reported as an unknown result, never as provider acceptance`,
      outcome.kind === "ambiguous" && outcome.reason === expected,
      JSON.stringify(outcome),
    );
    report.check(
      `R1_CONNECT ${label} results in exactly one exchange`,
      adapted.recorded.calls.length === 1,
      String(adapted.recorded.calls.length),
    );
  }
}


/** The Resend adapter: the exact request, the exact envelope, and every closed outcome. */
async function checkResend() {
  const accepted = resendAdapter({ status: 202, bytes: 2 });
  const outcome = await accepted.transport.send(MESSAGE);
  report.check("R1_RESEND a 2xx is provider acceptance, never a delivery claim", outcome.kind === "accepted", JSON.stringify(outcome));

  const call = accepted.recorded.calls[0];
  const body = JSON.parse(String(accepted.recorded.bodies[0]));
  report.check(
    "R1_RESEND the destination is the one fixed endpoint, and the method is POST",
    UNO_RESEND_ENDPOINT === "https://api.resend.com/emails" && call.hostname === "api.resend.com" && call.path === "/emails" &&
      call.method === "POST",
    `${String(call.hostname)}${String(call.path)}`,
  );
  report.check(
    "R1_RESEND the attempt identifier travels as an idempotency key, unchanged",
    call.headers["idempotency-key"] === MESSAGE.idempotencyKey,
    String(call.headers["idempotency-key"]),
  );
  report.check(
    "R1_RESEND the credential appears only in the authorization header",
    call.headers.authorization === `Bearer ${SYNTHETIC.apiKey}` && !JSON.stringify(body).includes(SYNTHETIC.apiKey) &&
      !JSON.stringify(outcome).includes(SYNTHETIC.apiKey),
    "body and outcome free of the key",
  );
  report.check(
    "R1_RESEND the body is plain text with a server-controlled envelope",
    JSON.stringify(Object.keys(body).sort()) === JSON.stringify(["from", "reply_to", "subject", "text", "to"]) &&
      JSON.stringify(body.to) === JSON.stringify([SYNTHETIC.recipient]) && body.from === SYNTHETIC.sender &&
      body.reply_to === MESSAGE.replyTo && typeof body.text === "string",
    JSON.stringify(Object.keys(body).sort()),
  );

  const answers = [
    [{ status: 302 }, { kind: "ambiguous", reason: "mail:redirect-refused" }],
    [{ status: 401 }, { kind: "refused", reason: "mail:configuration-invalid" }],
    [{ status: 403 }, { kind: "refused", reason: "mail:unauthorized-sender" }],
    [{ status: 422 }, { kind: "refused", reason: "mail:invalid-message" }],
    [{ status: 429 }, { kind: "refused", reason: "mail:rate-limited" }],
    // `F1`: a documented `409` is a refusal with its own reason, and a documented `5xx` is ambiguous — the provider cannot say
    // whether an email was accepted before it failed, so it is reported as neither sent nor refused.
    [{ status: 409 }, { kind: "refused", reason: "mail:provider-conflict" }],
    [{ status: 500 }, { kind: "ambiguous", reason: "mail:provider-unavailable" }],
    [{ status: 502 }, { kind: "ambiguous", reason: "mail:provider-unavailable" }],
    [{ status: 418 }, { kind: "refused", reason: "mail:provider-rejected" }],
    ["error", { kind: "ambiguous", reason: "mail:transport-error" }],
  ];
  for (const [answer, expected] of answers) {
    const adapted = resendAdapter(answer);
    const result = await adapted.transport.send(MESSAGE);
    report.check(
      `R1_RESEND a ${JSON.stringify(answer)} answer maps to ${String(expected.reason)}`,
      JSON.stringify(result) === JSON.stringify(expected) && adapted.recorded.calls.length === 1,
      JSON.stringify(result),
    );
  }

  // The envelope is policy, so a message that departs from it is refused before any request.
  for (const [label, override, expected] of [
    ["a foreign recipient", { to: ["someone@else.test"] }, "mail:unauthorized-recipient"],
    ["an additional recipient", { to: [SYNTHETIC.recipient, "someone@else.test"] }, "mail:unauthorized-recipient"],
    ["a foreign sender", { from: "noreply@else.test" }, "mail:unauthorized-sender"],
    ["a malformed reply address", { replyTo: "not-an-address" }, "mail:invalid-message"],
    ["a header-injecting subject", { subject: "a\nb" }, "mail:invalid-message"],
    ["an empty body", { text: "" }, "mail:invalid-message"],
  ]) {
    const adapted = resendAdapter({ status: 202 });
    const result = await adapted.transport.send({ ...MESSAGE, ...override });
    report.check(
      `R1_RESEND ${label} is refused with no request made`,
      result.kind === "refused" && result.reason === expected && adapted.recorded.calls.length === 0,
      JSON.stringify(result),
    );
  }

  report.check(
     "R1_RESEND the request bound is declared",
    UNO_RESEND_LIMITS.requestBytes === 8 * 1024 && UNO_RESEND_LIMITS.recipients >= 1,
    JSON.stringify(UNO_RESEND_LIMITS),
  );

  // The adapter's own configuration is one name, and a key that is not a Resend key is refused.
  await withEnv({ RESEND_API_KEY: "sk_live_looking" }, () => {
    const resolved = resolveUnoResendConfig();
    report.check(
      "R1_RESEND a credential of the wrong shape is configuration-invalid, not attempted",
      resolved.status === "configuration-invalid",
      JSON.stringify(resolved.status),
    );
  });
  await withEnv({}, () => {
    report.check(
      "R1_RESEND an absent credential is not-configured",
      resolveUnoResendConfig().status === "not-configured",
      resolveUnoResendConfig().status,
    );
  });
}


/** The webhook adapter: the contract, its provenance, the attempt, and the destination it cannot leave. */
async function checkWebhook() {
  // The projection is pure: every field means exactly what it says.
  const projected = toUnoContactWebhookRequest(MESSAGE);
  report.check(
    "R1_WEBHOOK the contract carries the attempt, the provenance and the enquiry in their own places",
    projected !== null &&
      projected.source === "uno-contact" &&
      projected.version === 1 &&
      projected.attempt.id === MESSAGE.idempotencyKey &&
      projected.page.path === MESSAGE.provenance.path &&
      projected.page.siteId === MESSAGE.provenance.siteId &&
      projected.page.pageId === MESSAGE.provenance.pageId &&
      projected.page.locale === MESSAGE.provenance.localeTag &&
      projected.page.canonicalUrl === MESSAGE.provenance.canonicalUrl &&
      projected.enquiry.name === MESSAGE.enquiry.name &&
      projected.enquiry.email === MESSAGE.enquiry.email &&
      projected.enquiry.subject === MESSAGE.enquiry.subject &&
      projected.enquiry.message === MESSAGE.enquiry.message,
    JSON.stringify(projected),
  );
  report.check(
    "R1_WEBHOOK no field is repurposed: the Page path is not an identifier and the name is not a subject",
    projected !== null &&
      projected.page.path !== projected.attempt.id &&
      projected.enquiry.name !== projected.enquiry.subject &&
      projected.envelope.subject === MESSAGE.subject,
    JSON.stringify({ path: projected?.page.path, id: projected?.attempt.id }),
  );

  // A message without provenance or fields cannot be expressed by the contract, and is refused rather than rendered.
  for (const [label, override] of [
    ["without an enquiry", { enquiry: undefined }],
    ["without provenance", { provenance: undefined }],
    ["with an empty name", { enquiry: { ...MESSAGE.enquiry, name: "" } }],
  ]) {
    report.check(
      `R1_WEBHOOK a message ${label} cannot be projected`,
      toUnoContactWebhookRequest({ ...MESSAGE, ...override }) === null,
      label,
    );
  }

  // One accepted delivery, through the real connector and a fixed public resolver.
  const accepted = await webhookAdapter({ status: 204 });
  await withEnv({ UNO_CONTACT_TRANSPORT: "webhook", UNO_CONTACT_ABUSE_PROTECTION: "single-instance", ...WEBHOOK_ENV }, async () => {
    const outcome = await accepted.transport.send(MESSAGE);
    report.check(
      "R1_WEBHOOK a 2xx is provider acceptance, and never a delivery claim",
      outcome.kind === "accepted" && outcome.providerRef === null,
      JSON.stringify(outcome),
    );
    const call = accepted.recorded.calls[0];
    const body = JSON.parse(String(accepted.recorded.bodies[0]));
    report.check(
      "R1_WEBHOOK the body is exactly the versioned contract",
      JSON.stringify(body) === JSON.stringify(projected),
      JSON.stringify(Object.keys(body)),
    );
    report.check(
      "R1_WEBHOOK the token travels only in the authorization header",
      call.headers.authorization === `Bearer ${SYNTHETIC.webhookToken}` && !JSON.stringify(body).includes(SYNTHETIC.webhookToken),
      "token confined to the header",
    );
    report.check(
      "R1_WEBHOOK the destination is the configured, allowlisted host, dialled once",
      call.hostname === SYNTHETIC.webhookHost && call.path === "/deliver" && accepted.recorded.calls.length === 1 &&
        call.agent === false && call.lookup !== undefined,
      `${String(call.hostname)}${String(call.path)} calls=${String(accepted.recorded.calls.length)}`,
    );
  });

  // Every answer the receiver can give, mapped truthfully.
  for (const [label, answer, expected] of [
    ["a refusal", { status: 500 }, { kind: "refused", reason: "mail:provider-rejected" }],
    ["a redirect", { status: 307 }, { kind: "ambiguous", reason: "mail:redirect-refused" }],
    ["an interrupted answer", { status: 200, truncated: true }, { kind: "ambiguous", reason: "mail:incomplete-response" }],
    ["an oversized answer", { status: 200, bytes: UNO_PINNED_HTTPS_LIMITS.responseBytes + 1 }, { kind: "ambiguous", reason: "mail:response-too-large" }],
    ["silence", "silent", { kind: "ambiguous", reason: "mail:timeout" }],
    ["a broken exchange", "error", { kind: "ambiguous", reason: "mail:transport-error" }],
  ]) {
    await withEnv({ UNO_CONTACT_TRANSPORT: "webhook", UNO_CONTACT_ABUSE_PROTECTION: "single-instance", ...WEBHOOK_ENV, [UNO_CONTACT_WEBHOOK_ENV.timeoutMs]: "50" }, async () => {
      const adapted = await webhookAdapter(answer);
      const outcome = await adapted.transport.send(MESSAGE);
      report.check(
        `R1_WEBHOOK ${label} is reported as ${String(expected.reason)}`,
        JSON.stringify(outcome) === JSON.stringify(expected),
        JSON.stringify(outcome),
      );
    });
  }

  // The verification-only loopback arrangement is refused wherever a hosted deployment marker is present.
  await withEnv({ VERCEL: "1", [UNO_CONTACT_WEBHOOK_ENV.testLoopback]: "1", [UNO_CONTACT_WEBHOOK_ENV.url]: "http://127.0.0.1:9999/deliver", [UNO_CONTACT_WEBHOOK_ENV.hosts]: "127.0.0.1" }, () => {
    const resolved = resolveUnoContactWebhookConfig();
    report.check(
      "R1_WEBHOOK the loopback seam is refused on a hosted deployment",
      resolved.status === "configuration-invalid",
      JSON.stringify(resolved.status),
    );
  });
  await withEnv({ [UNO_CONTACT_WEBHOOK_ENV.testLoopback]: "1", [UNO_CONTACT_WEBHOOK_ENV.url]: "http://127.0.0.1:9999/deliver", [UNO_CONTACT_WEBHOOK_ENV.hosts]: "127.0.0.1" }, () => {
    const resolved = resolveUnoContactWebhookConfig();
    report.check(
      "R1_WEBHOOK the loopback seam is available to a local verification run",
      resolved.status === "configured" && resolved.config?.testLoopback === true,
      JSON.stringify(resolved.status),
    );
  });
}


/**
 * `R2`: the integration properties — contract compatibility, complete provenance, the shared envelope rule and protection
 * eligibility.
 */
async function checkIntegration() {
  // --- The contract a form declares and the contract an adapter carries must agree, everywhere. -----------------------------
  const four = ["name", "email", "subject", "message"];
  for (const adapter of ["offline", "resend", "webhook"]) {
    report.check(
      `R2_CONTRACT ${adapter} carries the complete approved contract`,
      readUnoContactContractCompatibility({ adapter, fields: four }) === "compatible",
      adapter,
    );
    for (const subset of [["name"], ["email"], ["message"], ["name", "email"], ["subject", "message"]]) {
      report.check(
        `R2_CONTRACT ${adapter} carries the declared subset ${subset.join("+")}`,
        readUnoContactContractCompatibility({ adapter, fields: subset }) === "compatible",
        subset.join("+"),
      );
    }
  }
  report.check(
    "R2_CONTRACT a Page that declares no field is not a form any adapter may present",
    readUnoContactContractCompatibility({ adapter: "webhook", fields: [] }) === "incompatible",
    "empty selection",
  );
  report.check(
    "R2_CONTRACT no adapter at all is incompatible rather than permissive",
    readUnoContactContractCompatibility({ adapter: null, fields: four }) === "incompatible",
    "no adapter",
  );

  // --- The webhook contract expresses a two-field selection without inventing a field. --------------------------------------
  const twoField = { ...MESSAGE, enquiry: Object.freeze({ email: "visitor@gate-visitor.test", message: "Hello." }) };
  const projected = toUnoContactWebhookRequest(twoField);
  report.check(
    "R2_CONTRACT a two-field enquiry is projected exactly, with no invented subject or name",
    projected !== null &&
      JSON.stringify(projected.fields) === JSON.stringify(["email", "message"]) &&
      projected.enquiry.subject === undefined &&
      projected.enquiry.name === undefined,
    JSON.stringify(projected?.fields),
  );
  report.check(
    "R2_CONTRACT the projection refuses a declared field that is present but empty",
    toUnoContactWebhookRequest({ ...MESSAGE, enquiry: { ...MESSAGE.enquiry, subject: "" } }) === null,
    "empty subject",
  );

  // --- Complete qualified provenance travels with every enquiry. ------------------------------------------------------------
  report.check(
    "R2_PROVENANCE the contract carries Entity, Facet, Site, Page, representation, path, canonical address, form and publication",
    projected !== null &&
      projected.page.entityId === MESSAGE.provenance.entityId &&
      projected.page.facetId === MESSAGE.provenance.facetId &&
      projected.page.siteId === MESSAGE.provenance.siteId &&
      projected.page.pageId === MESSAGE.provenance.pageId &&
      projected.page.locale === MESSAGE.provenance.localeTag &&
      projected.page.path === MESSAGE.provenance.path &&
      projected.page.canonicalUrl === MESSAGE.provenance.canonicalUrl &&
      projected.page.formRef === MESSAGE.provenance.formRef &&
      projected.page.publication === "published",
    JSON.stringify(projected?.page),
  );
}

/**
 * `R2`: the shared envelope rule, applied by every transmitting adapter immediately before it transmits.
 */
async function checkSharedPolicy() {
  // The destination must be configured for the policy question to be reached at all: an unconfigured adapter answers
  // `not-configured` before it looks at an envelope.
  return withEnv({ ...WEBHOOK_ENV }, runSharedPolicyChecks);
}

async function runSharedPolicyChecks() {
  const withdrawn = { ok: false, reason: "contact:policy-not-configured" };

  const providerRecorded = fakeRequest({ status: 202 });
  const provider = createUnoResendMailTransport({
    request: providerRecorded.fn,
    resolve: publicResolver,
    configuration: () => ({ status: "configured", config: { apiKey: SYNTHETIC.apiKey } }),
    policy: () => withdrawn,
  });
  const providerOutcome = await provider.send(MESSAGE);
  report.check(
    "R2_POLICY the provider adapter refuses to transmit when the private policy is no longer usable",
    providerOutcome.kind === "unavailable" && providerOutcome.reason === "mail:configuration-invalid" &&
      providerRecorded.calls.length === 0,
    JSON.stringify(providerOutcome),
  );

  const receiver = await webhookAdapter({ status: 204 }, () => withdrawn);
  const receiverOutcome = await receiver.transport.send(MESSAGE);
  report.check(
    "R2_POLICY the webhook adapter refuses to transmit when the private policy is no longer usable",
    receiverOutcome.kind === "unavailable" && receiverOutcome.reason === "mail:configuration-invalid" &&
      receiver.recorded.calls.length === 0,
    JSON.stringify(receiverOutcome),
  );

  // A policy that authorises a different envelope is a refusal, not a rewrite: the message is never edited to fit.
  const foreign = {
    ok: true,
    policy: { recipients: ["other@gate-recipient.test"], sender: SYNTHETIC.sender, replyTo: "visitor" },
  };
  const foreignRecorded = fakeRequest({ status: 202 });
  const foreignProvider = createUnoResendMailTransport({
    request: foreignRecorded.fn,
    resolve: publicResolver,
    configuration: () => ({ status: "configured", config: { apiKey: SYNTHETIC.apiKey } }),
    policy: () => foreign,
  });
  const foreignReceiver = await webhookAdapter({ status: 204 }, () => foreign);
  report.check(
    "R2_POLICY both transmitting adapters refuse an envelope the policy does not authorise",
    (await foreignProvider.send(MESSAGE)).reason === "mail:unauthorized-recipient" &&
      (await foreignReceiver.transport.send(MESSAGE)).reason === "mail:unauthorized-recipient" &&
      foreignRecorded.calls.length === 0 &&
      foreignReceiver.recorded.calls.length === 0,
    "both refused",
  );
}
/** `R2`: protection eligibility — transmitting needs cover beyond one process, the demonstration needs none. */
async function checkProtection() {
  const oneProcess = { multiInstance: false, markers: [] };
  const manyProcesses = { multiInstance: true, markers: ["VERCEL"] };
  const single = { status: "declared", declaration: "single-instance", kind: "independent" };
  const attested = { status: "declared", declaration: "platform", kind: "attested" };
  const none = { status: "none", declaration: null, kind: null };
  const invalid = { status: "invalid", declaration: null, kind: null };

  report.check(
    "R2_PROTECTION nothing may transmit while the only protection is per-process",
    readUnoContactProtectionEligibility({ transmits: true, protection: none, platform: oneProcess }).ok === false,
    "none",
  );
  report.check(
    "R2_PROTECTION an independent single-instance declaration is accepted where nothing contradicts it",
    readUnoContactProtectionEligibility({ transmits: true, protection: single, platform: oneProcess }).ok === true,
    "single-instance",
  );
  report.check(
    "F1_PROTECTION a single-instance declaration is refused on a platform that runs many instances",
    JSON.stringify(readUnoContactProtectionEligibility({ transmits: true, protection: single, platform: manyProcesses })) ===
      JSON.stringify({ ok: false, reason: "mail:protection-contradicted" }),
    "contradicted",
  );
  report.check(
    "F1_PROTECTION an operator attestation survives a platform marker, because it is a statement about that platform",
    readUnoContactProtectionEligibility({ transmits: true, protection: attested, platform: manyProcesses }).ok === true,
    "attested",
  );
  report.check(
    "F1_PROTECTION an unrecognised declaration is a typo, not a statement of protection",
    readUnoContactProtectionEligibility({ transmits: true, protection: invalid, platform: oneProcess }).ok === false,
    "invalid",
  );
  report.check(
    "R2_PROTECTION the demonstration transmits nothing, so it needs no protection",
    readUnoContactProtectionEligibility({ transmits: false, protection: none, platform: manyProcesses }).ok === true,
    "offline",
  );

  await withEnv({ UNO_CONTACT_TRANSPORT: "resend", RESEND_API_KEY: SYNTHETIC.apiKey, ...POLICY_ENV }, () => {
    const selection = selectUnoMailTransport();
    report.check(
      "R2_PROTECTION a fully configured provider without a protection declaration selects nothing, and says why",
      selection.status === "invalid" && selection.reason === "mail:abuse-protection-unavailable",
      selection.status === "invalid" ? selection.reason : selection.status,
    );
  });
  await withEnv({ UNO_CONTACT_TRANSPORT: "offline" }, () => {
    const selection = selectUnoMailTransport();
    report.check(
      "R2_PROTECTION the non-transmitting demonstration stays available with no protection declared",
      selection.status === "selected" && selection.adapter === "offline" && selection.transmits === false,
      selection.status,
    );
  });
}

/**
 * `R2`: the connector leaves no timer *pending* after it answers, whatever it answered.
 *
 * A timer stops counting when it fires or when it is cleared, so this measures what an operator cares about: work scheduled and
 * still waiting to happen after the exchange has reported its outcome.
 */
async function checkConnectorHygiene() {
  const realSetTimeout = globalThis.setTimeout;
  const realClearTimeout = globalThis.clearTimeout;
  const pending = new Set();
  const byHandle = new Map();
  globalThis.setTimeout = ((handler, ms, ...rest) => {
    const record = {};
    const wrapped = (...args) => {
      pending.delete(record);
      byHandle.delete(record.handle);
      return handler(...args);
    };
    record.handle = realSetTimeout(wrapped, ms, ...rest);
    pending.add(record);
    byHandle.set(record.handle, record);
    return record.handle;
  });
  globalThis.clearTimeout = ((handle) => {
    const record = byHandle.get(handle);
    if (record !== undefined) {
      pending.delete(record);
      byHandle.delete(handle);
    }
    return realClearTimeout(handle);
  });
  try {
    for (const [answer, label] of [
      [{ status: 202, bytes: 2 }, "an answered exchange"],
      [{ status: 202, truncated: true }, "a truncated exchange"],
      ["error", "a failed exchange"],
      ["silent", "a timed-out exchange"],
    ]) {
      const adapted = resendAdapter(answer);
      await adapted.transport.send(MESSAGE);
      // Let any zero-delay timer the recorder used run, so only genuinely pending work is counted.
      await new Promise((done) => realSetTimeout(done, 20));
      report.check(`R2_CLEANUP ${label} leaves no timer pending`, pending.size === 0, `${pending.size} pending`);
    }
  } finally {
    globalThis.setTimeout = realSetTimeout;
    globalThis.clearTimeout = realClearTimeout;
  }
}

/**
 * Secret isolation: the whole run is executed with synthetic credentials, and the gate's own output is searched for every one of them.
 * Nothing here prints a value — the check is that the modules under test never put one where a report could pick it up.
 */
function checkSecretIsolation() {
  const printed = [...report.passes, ...report.failures].join(String.fromCharCode(10));
  for (const [label, value] of [
    ["api key", SYNTHETIC.apiKey],
    ["recipient", SYNTHETIC.recipient],
    ["sender", SYNTHETIC.sender],
    ["webhook token", SYNTHETIC.webhookToken],
    ["webhook url", SYNTHETIC.webhookUrl],
  ]) {
    report.check(`R1_SECRET no ${label} appears in any reported outcome`, !printed.includes(value), label);
  }
}

/** Print the report and set the exit code. */
function finish() {
  for (const name of report.passes) console.log(`  PASS  ${name}`);
  for (const name of report.failures) console.log(`FAIL  ${name}`);
  console.log(`verify-r1-provider-contracts: ${report.passes.length} passed, ${report.failures.length} failed`);
  if (report.failures.length > 0) process.exitCode = 1;
}

await checkSelection();
await checkConnector();
await checkResend();
await checkWebhook();
await checkIntegration();
await checkSharedPolicy();
await checkProtection();
await checkConnectorHygiene();
checkSecretIsolation();
finish();
