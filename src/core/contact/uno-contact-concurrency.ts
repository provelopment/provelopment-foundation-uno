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
});

/** The gate: enter, or learn that the ceiling is reached. */
export interface UnoConcurrencyGate {
  /** Take a slot. The returned function releases it and is idempotent, so a `finally` can never double-count. */
  enter(): (() => void) | null;
  /** Slots currently held, for diagnostics and tests. Never a caller fact. */
  readonly inFlight: number;
}

/** Create one gate over an injected ceiling. */
export function createUnoContactConcurrencyGate(
  ceiling: number = UNO_CONTACT_CONCURRENCY_LIMITS.inFlight,
): UnoConcurrencyGate {
  const limit = Number.isFinite(ceiling) && ceiling > 0 ? Math.floor(ceiling) : UNO_CONTACT_CONCURRENCY_LIMITS.inFlight;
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
  });
}
