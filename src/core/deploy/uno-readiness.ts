/**
 * Foundation Uno — the readiness contract (`UNO-HOST-01A`, ADR-005 runtime item 5).
 *
 * WHAT THIS IS. The pure decision behind `/api/uno-ready`: given three facts about the installation itself — its declarations are
 * readable, its origin is valid, and an eligible public Home is proven from those declarations — it answers ready, or one closed reason
 * it is not. It also owns the exact status and the exact response document of that answer.
 *
 * WHY READINESS IS SEPARATE FROM HEALTH. `/api/uno-health` is the host-qualified *diagnostic*: it answers a visitor-shaped question
 * ("is this address served, and if not why") under the authority the caller actually reached. Readiness answers an **operator**'s
 * question before traffic is routed — "may this instance serve its published content at all?" — and is therefore proved from the
 * declaration alone. Neither is uptime monitoring: a platform's liveness probe is a different fact, and this module makes no claim about it.
 *
 * WHAT IT IS NOT. It reads no file, no environment, no request, no header, no clock and no provider; it holds no state and caches nothing.
 * The body it describes carries no origin, host, path, port, environment value, deployment identity or commit, so a caller of the endpoint cannot
 * learn anything about the installation's private configuration from it.
 *
 * PROVENANCE. Original **Uno-owned** implementation, class **NEW**. No dependency, provider or credential is involved.
 */

/** The closed readiness vocabulary: one literal per failure family, never widened at a call site. */
export type UnoReadinessReason =
  | "readiness:declarations-unavailable"
  | "readiness:origin-invalid"
  | "readiness:no-eligible-home";

/** The same vocabulary as frozen data, so a caller can assert membership without copying literals. */
export const UNO_READINESS_REASONS: readonly UnoReadinessReason[] = Object.freeze([
  "readiness:declarations-unavailable",
  "readiness:origin-invalid",
  "readiness:no-eligible-home",
] as const);

/**
 * The three facts a readiness answer is decided from.
 *
 * They are plain booleans on purpose: the composition that establishes them (a declaration read, an origin decision and one accepted
 * publication plan) already owns its own closed refusals, and this module must not become a second, disagreeing authority about them.
 */
export interface UnoReadinessFacts {
  /** The committed declarations were read and validated. */
  readonly declarationsReadable: boolean;
  /** The stated deployment origin was accepted, or none was stated. */
  readonly originValid: boolean;
  /** An eligible **public** Home was proven from the declarations, for the declaration form they use. */
  readonly eligibleHome: boolean;
}

/** A ready installation, or the one closed reason it is not. */
export type UnoReadinessOutcome =
  | { readonly ready: true }
  | { readonly ready: false; readonly reason: UnoReadinessReason };

/** The response document of one outcome: a status, and a closed reason when not ready. No internals, ever. */
export type UnoReadinessBody =
  | { readonly status: "ready" }
  | { readonly status: "not-ready"; readonly reason: UnoReadinessReason };

/**
 * Decide readiness from the three facts.
 *
 * Order matters and is fixed: unreadable declarations are reported as such even when the other facts are also false, because an origin
 * or a Home cannot be judged from declarations that were not read. Anything other than an exact `true` is a negative fact, so a caller
 * cannot turn a missing value into a ready answer.
 */
export function decideUnoReadiness(facts: UnoReadinessFacts): UnoReadinessOutcome {
  if (facts.declarationsReadable !== true) {
    return Object.freeze({ ready: false, reason: "readiness:declarations-unavailable" });
  }
  if (facts.originValid !== true) {
    return Object.freeze({ ready: false, reason: "readiness:origin-invalid" });
  }
  if (facts.eligibleHome !== true) {
    return Object.freeze({ ready: false, reason: "readiness:no-eligible-home" });
  }
  return Object.freeze({ ready: true });
}

/** The exact HTTP status of one outcome: ready is `200`, anything else is `503`. */
export function readinessHttpStatus(outcome: UnoReadinessOutcome): 200 | 503 {
  return outcome.ready ? 200 : 503;
}

/**
 * The exact response document of one outcome.
 *
 * A ready installation answers `{ "status": "ready" }` and a not-ready one answers `{ "status": "not-ready", "reason": <closed literal> }`.
 * No origin, host, path, port, environment value, deployment identity or commit is added, because a readiness endpoint sits behind an
 * unauthenticated ingress and the only fact a probe needs is whether it should be routed to.
 */
export function readinessBody(outcome: UnoReadinessOutcome): UnoReadinessBody {
  return outcome.ready
    ? Object.freeze({ status: "ready" as const })
    : Object.freeze({ status: "not-ready" as const, reason: outcome.reason });
}
