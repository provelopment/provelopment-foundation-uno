/**
 * Foundation Uno — the enquiry concurrency gate (`C3`).
 *
 * WHAT THIS IS. A bounded count of submissions currently in flight in this process, and nothing else. The rate limiter bounds
 * how *often* one caller may submit; this bounds how many submissions may be inside the endpoint at the same time, which is a
 * different resource: each in-flight enquiry holds a buffered body, a composition and a transport attempt, so an unbounded
 * number of slow clients could exhaust memory and sockets even while every one of them is under its rate limit.
 *
 * FAIL-CLOSED. At the ceiling the gate admits nobody and the endpoint refuses with a retry hint. It never queues: a queue would
 * be unbounded memory by another name, and the enquiry path deliberately has no queue anywhere.
 *
 * WHAT IT IS NOT. Not a rate limiter, not a scheduler, not distributed. Every process holds its own count, so the ceiling is
 * per instance and is stated as such.
 */

/** The declared in-flight ceiling. A limit, not a default. */
export const UNO_CONTACT_CONCURRENCY_LIMITS = Object.freeze({
  /**
   * How many enquiries may be inside the endpoint at once. Sized for a serverless instance: each slot is a buffered request
   * (at most the body bound) plus one transport attempt, so this is a memory and file-descriptor ceiling rather than a
   * throughput policy.
   */
  inFlight: 24,
  /** The most any operator may raise it to. A ceiling that can be raised without bound is not a ceiling. */
  maxInFlight: 256,
});

/** The exact environment name an operator may use to declare the ceiling. Nothing else is consulted. */
export const UNO_CONTACT_MAX_IN_FLIGHT_ENV = "UNO_CONTACT_MAX_IN_FLIGHT";

/**
 * Read the declared in-flight ceiling, bounded.
 *
 * The ceiling is an operator's memory and file-descriptor policy, so it may be lowered deliberately — and a verification
 * gate lowers it to prove the refusal and the recovery against the real endpoint without opening two dozen sockets. An
 * unusable value falls back to the declared default rather than to "no limit": this number can only become *more*
 * restrictive by accident, never less.
 */
export function readUnoContactConcurrencyCeiling(env: Readonly<Record<string, string | undefined>>): number {
  const raw = env[UNO_CONTACT_MAX_IN_FLIGHT_ENV];
  if (typeof raw !== "string") return UNO_CONTACT_CONCURRENCY_LIMITS.inFlight;
  const text = raw.trim();
  if (!/^[0-9]{1,3}$/u.test(text)) return UNO_CONTACT_CONCURRENCY_LIMITS.inFlight;
  const parsed = Number.parseInt(text, 10);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > UNO_CONTACT_CONCURRENCY_LIMITS.maxInFlight) {
    return UNO_CONTACT_CONCURRENCY_LIMITS.inFlight;
  }
  return parsed;
}

/** The gate: enter, or learn that the ceiling is reached. */
export interface UnoConcurrencyGate {
  /** Take a slot. The returned function releases it and is idempotent, so a `finally` can never double-count. */
  enter(): (() => void) | null;
  /** Slots currently held, for diagnostics and tests. Never a caller fact. */
  readonly inFlight: number;
  /** The ceiling this gate enforces. */
  readonly ceiling: number;
}

/** Create one gate over an injected ceiling. */
export function createUnoContactConcurrencyGate(
  ceiling: number = UNO_CONTACT_CONCURRENCY_LIMITS.inFlight,
): UnoConcurrencyGate {
  const limit =
    Number.isInteger(ceiling) && ceiling > 0
      ? Math.min(ceiling, UNO_CONTACT_CONCURRENCY_LIMITS.maxInFlight)
      : UNO_CONTACT_CONCURRENCY_LIMITS.inFlight;
  let held = 0;
  return Object.freeze({
    enter(): (() => void) | null {
      if (held >= limit) return null;
      held += 1;
      let released = false;
      return () => {
        if (released) return;
        released = true;
        held -= 1;
      };
    },
    get inFlight(): number {
      return held;
    },
    get ceiling(): number {
      return limit;
    },
  });
}
