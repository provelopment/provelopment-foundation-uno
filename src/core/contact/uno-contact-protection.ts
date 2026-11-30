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
 * - `single-instance` — this installation runs exactly one process, so the process-local limiter *is* the whole protection.
 * - `platform` — the operator has configured rate limiting at the platform or proxy in front of every instance (a WAF rule, an edge
 *   rate limit, a gateway quota). Uno cannot verify this; it records the attestation and refuses to guess.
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

/** A bounded environment read, so a hostile `process.env` cannot throw. */
function readDeclaration(): string | null {
  try {
    const value = process.env[UNO_CONTACT_PROTECTION_ENV.protection];
    return typeof value === "string" && value.trim().length > 0 ? value.trim().toLowerCase() : null;
  } catch {
    return null;
  }
}

/**
 * Read the protection declaration.
 *
 * `invalid` is kept apart from `none`: an unrecognised value is a typo the operator must fix, not a statement that there is no
 * protection, and the two produce different diagnostics.
 */
export function readUnoContactProtection(): {
  readonly status: "declared" | "none" | "invalid";
  readonly declaration: UnoContactProtectionDeclaration | null;
} {
  const raw = readDeclaration();
  if (raw === null) return { status: "none", declaration: null };
  if (raw === "single-instance" || raw === "platform") return { status: "declared", declaration: raw };
  if (raw === "none") return { status: "none", declaration: "none" };
  return { status: "invalid", declaration: null };
}

/**
 * Whether a transmitting adapter may operate.
 *
 * `offline` never needs protection: it transmits nothing, so there is nothing to limit. Anything that can leave the process needs a
 * declaration that covers more than one process, or a statement that there is only one.
 */
export function readUnoContactProtectionEligibility(input: {
  readonly transmits: boolean;
  readonly protection: ReturnType<typeof readUnoContactProtection>;
}): { readonly ok: true } | { readonly ok: false; readonly reason: "mail:abuse-protection-unavailable" } {
  if (!input.transmits) return { ok: true };
  if (input.protection.status === "declared") return { ok: true };
  return { ok: false, reason: "mail:abuse-protection-unavailable" };
}
