/**
 * Foundation Uno — the abuse protection a transmitting adapter requires (`R2`).
 *
 * WHAT THIS IS. The one place the installation states what actually limits abuse on the path an enquiry takes, and the one rule that
 * refuses to transmit without it.
 *
 * WHY IT IS NOT A DEFAULT. `C3` built a per-process limiter and said so: five submissions per caller per minute in *this* process,
 * and nothing shared between processes. A platform that runs many instances therefore permits many times that, and a restart
 * starts empty. That is honest for a demonstration and inadequate for a live form, so transmitting delivery now requires an explicit
 * statement of which protection is present:
 *
 * TWO KINDS OF STATEMENT, AND THE DIFFERENCE MATTERS (`F1`). They used to be one list of accepted strings, which made an
 * operator's claim about their platform look like a fact this build had established for itself:
 *
 * - **independent** — `single-instance`. Uno can establish this one: the process-local limiter demonstrably exists in the
 *   process that is about to send, and the statement that there is only one process is the only part that is a claim. A
 *   platform Uno *recognises* as multi-instance contradicts it, and a contradicted declaration is refused rather than
 *   honoured.
 * - **attested** — `platform`. Uno cannot see a WAF rule, an edge rate limit or a gateway quota. This is the operator's
 *   attestation about their own infrastructure, accepted as an attestation and described as one everywhere it is reported. It is
 *   also the only statement that survives a platform marker, because it is a statement *about* that platform.
 * - `none` (or absent) — no protection beyond a per-process limiter, so **nothing may transmit**. The demonstration adapter is
 *   unaffected, because it sends nothing.
 *
 * WHY FAIL-CLOSED. The alternative — transmit anyway and describe the limiter as if it were shared — would be a false statement to
 * the operator in exactly the case that matters. An installation that names a provider and no protection is `unavailable` with a
 * reason, and `pnpm report:contact` says what to declare.
 */
export const UNO_CONTACT_PROTECTION_ENV = Object.freeze({ protection: "UNO_CONTACT_ABUSE_PROTECTION" } as const);

/** The declared protection, or `none` when the operator has declared none. */
export type UnoContactProtectionDeclaration = "none" | "single-instance" | "platform";

/** The exact accepted values, as data, so an error can list them without restating them. */
export const UNO_CONTACT_PROTECTION_DECLARATIONS: readonly UnoContactProtectionDeclaration[] = Object.freeze([
  "none",
  "single-instance",
  "platform",
]);

/**
 * The platforms whose presence proves this installation is one instance of many.
 *
 * Each marker is an environment variable the platform itself sets on every instance. They are read as **evidence against a
 * single-instance declaration only**: nothing here is used to grant protection, and an unknown platform simply provides no
 * evidence either way. The list is deliberately short, documented and read-only.
 */
export const UNO_MULTI_INSTANCE_MARKERS: readonly { readonly marker: string; readonly platform: string }[] = Object.freeze([
  Object.freeze({ marker: "VERCEL", platform: "vercel" }),
  Object.freeze({ marker: "UNO_HOSTED", platform: "hosted" }),
  Object.freeze({ marker: "AWS_LAMBDA_FUNCTION_NAME", platform: "lambda" }),
  Object.freeze({ marker: "K_SERVICE", platform: "cloud-run" }),
  Object.freeze({ marker: "KUBERNETES_SERVICE_HOST", platform: "kubernetes" }),
  Object.freeze({ marker: "FLY_APP_NAME", platform: "fly" }),
  Object.freeze({ marker: "RENDER", platform: "render" }),
]);

/** A bounded environment read, so a hostile `process.env` cannot throw. */
function readVariable(name: string): string | null {
  try {
    const value = process.env[name];
    return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
  } catch {
    return null;
  }
}

/**
 * The platform facts a protection decision is made against.
 *
 * `multiInstance` is `true` when at least one marker is set: the platform runs this code as one instance of many. The markers are
 * named (never their values) so a diagnostic can say *why* a declaration was contradicted.
 */
export interface UnoContactPlatformFacts {
  readonly multiInstance: boolean;
  readonly markers: readonly string[];
}

/** Read the platform markers. Absent markers are the ordinary case and mean "no evidence either way". */
export function readUnoContactPlatformFacts(): UnoContactPlatformFacts {
  const markers: string[] = [];
  for (const { marker } of UNO_MULTI_INSTANCE_MARKERS) {
    if (readVariable(marker) !== null) markers.push(marker);
  }
  return Object.freeze({ multiInstance: markers.length > 0, markers: Object.freeze(markers) });
}

/** What kind of statement the declaration is, or `null` when there is none to make. */
export type UnoContactProtectionKind = "independent" | "attested";

/**
 * Read the protection declaration.
 *
 * `invalid` is kept apart from `none`: an unrecognised value is a typo the operator must fix, not a statement that there is no
 * protection, and the two produce different diagnostics. The kind is carried beside the declaration so no consumer has to
 * re-derive which of the two statements is being relied on.
 */
export function readUnoContactProtection(): {
  readonly status: "declared" | "none" | "invalid";
  readonly declaration: UnoContactProtectionDeclaration | null;
  readonly kind: UnoContactProtectionKind | null;
} {
  const raw = readVariable(UNO_CONTACT_PROTECTION_ENV.protection)?.toLowerCase() ?? null;
  if (raw === null) return { status: "none", declaration: null, kind: null };
  // `single-instance` is the declaration Uno can establish for itself; `platform` is the operator's attestation.
  if (raw === "single-instance") return { status: "declared", declaration: "single-instance", kind: "independent" };
  if (raw === "platform") return { status: "declared", declaration: "platform", kind: "attested" };
  if (raw === "none") return { status: "none", declaration: "none", kind: null };
  return { status: "invalid", declaration: null, kind: null };
}

/**
 * Whether a transmitting adapter may operate.
 *
 * `offline` never needs protection: it transmits nothing, so there is nothing to limit. Anything that can leave the process needs
 * either an independent statement the platform does not contradict, or the operator's attestation about that platform.
 */
export function readUnoContactProtectionEligibility(input: {
  readonly transmits: boolean;
  readonly protection: ReturnType<typeof readUnoContactProtection>;
  readonly platform: UnoContactPlatformFacts;
}): {
  readonly ok: true;
} | {
  readonly ok: false;
  readonly reason: "mail:abuse-protection-unavailable" | "mail:protection-contradicted";
} {
  if (!input.transmits) return { ok: true };
  if (input.protection.status !== "declared") return { ok: false, reason: "mail:abuse-protection-unavailable" };
  // An attestation is about the platform, so a platform marker is consistent with it. It is reported as an attestation, never as a
  // protection this build proved.
  if (input.protection.kind === "attested") return { ok: true };
  // The independent statement is contradicted by evidence this build actually read: one process cannot be the whole protection
  // on a platform that runs many.
  if (input.platform.multiInstance) return { ok: false, reason: "mail:protection-contradicted" };
  return { ok: true };
}

