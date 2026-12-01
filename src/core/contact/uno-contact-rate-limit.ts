/**
 * Foundation Uno — the contact abuse limiter (`U05`).
 *
 * WHAT THIS IS. One bounded, in-memory token bucket per caller key: a declared burst, a declared refill window, a declared
 * key ceiling and an injected clock. It is abuse protection for a public form, not an identity system: it stores no address,
 * no body and no identifier beyond the caller key a request already carries, and it never logs or echoes that key.
 *
 * BOUNDED, NOT UNBOUNDED. The map is capped, and when it is full a request is admitted only by evicting a bucket that has
 * fully refilled — one that carries no state. If no bucket is idle the limiter is **saturated** and refuses an unknown caller
 * rather than evicting live debt, so rotating keys cannot buy extra attempts and memory cannot grow without limit. A refusal
 * always fails closed: no token is granted, nothing is sent.
 *
 * WHAT IT IS NOT. Not authentication, not a WAF, and **not distributed**: each process holds its own buckets, so a
 * deployment of N concurrent instances permits up to N× the burst and a restart starts empty. That is stated rather than
 * implied, and `docs`/the execution report keep it stated; a distributed limiter would need shared infrastructure that is
 * deliberately not provisioned. See `src/core/ports/uno-abuse-limiter.ts` for the seam a shared limiter would satisfy.
 */

/** The declared limiter bounds. Each is a limit, not a default. */
export const UNO_CONTACT_RATE_LIMITS = Object.freeze({
  burst: 5,
  windowMs: 60_000,
  keys: 2048,
});

/** The closed shape of one limiter's bounds: one burst, one window, one bucket ceiling. */
export interface UnoRateLimitBounds {
  readonly burst: number;
  readonly windowMs: number;
  readonly keys: number;
}

/** One caller's bucket. */
interface UnoContactBucket {
  /** Whole tokens available, never negative and never above the burst. */
  readonly tokens: number;
  /** When the bucket was last refilled, in epoch milliseconds. */
  readonly at: number;
}

/**
 * The limiter's verdict.
 *
 * A refusal names its own reason, because the two are different facts for an operator: `spent` means this caller has used its
 * burst, while `saturated` means the limiter itself is full of live buckets and cannot admit a caller it has never seen. Both
 * refuse, neither grants anything, and neither is ever reported as success.
 */
export type UnoContactRateVerdict =
  | { readonly allowed: true; readonly remaining: number }
  | { readonly allowed: false; readonly reason: "spent" | "saturated"; readonly retryAfterMs: number };

/**
 * Create one limiter bound to an injected clock.
 *
 * The clock is a parameter rather than `Date.now()` so the behaviour is deterministic under test and so no ambient time is
 * read inside a pure decision; a caller in a request path passes the real clock once.
 *
 * `F6.14`: the bounds are a parameter. The contact endpoint and the analytics collector are different traffic shapes — one submission is an
 * expensive act a visitor performs deliberately, one event is a line a browser sends per Page view — so each declares its own burst and window
 * while sharing this one implementation. A caller that passes nothing keeps the contact bounds, which is every existing caller.
 */
export function createUnoContactRateLimiter(
  now: () => number = Date.now,
  bounds: UnoRateLimitBounds = UNO_CONTACT_RATE_LIMITS,
) {
  const buckets = new Map<string, UnoContactBucket>();

  /** Refill one bucket to `at` and answer the tokens it would hold. */
  function refill(bucket: UnoContactBucket, at: number): number {
    const elapsed = at - bucket.at;
    const regained = elapsed <= 0 ? 0 : (elapsed / bounds.windowMs) * bounds.burst;
    return Math.min(bounds.burst, bucket.tokens + regained);
  }

  /** Take one token for `key`, refilling first and evicting only a bucket that carries no information. */
  return function take(key: string): UnoContactRateVerdict {
    // No free pass. Every key is a bucket, including the shared one an unattributable caller uses, so no caller can be
    // unlimited by declining to be identified.
    const bucketKey = typeof key === "string" ? key : "";
    const at = now();
    const existing = buckets.get(bucketKey);
    const tokens = existing === undefined ? bounds.burst : refill(existing, at);

    if (tokens < 1) {
      const deficit = 1 - tokens;
      const retryAfterMs = Math.ceil((deficit / bounds.burst) * bounds.windowMs);
      buckets.set(bucketKey, { tokens, at });
      return { allowed: false, reason: "spent", retryAfterMs };
    }

    if (existing === undefined && buckets.size >= bounds.keys) {
      // The map is full. Evict one bucket that has **fully refilled** — it carries no information, because the next request
      // from that caller would start from the whole burst anyway. If every bucket still holds a debt, the limiter is
      // saturated and refuses the unknown caller rather than manufacturing room for it: that is what stops a client from
      // rotating keys to obtain unlimited attempts.
      let oldestIdleKey: string | null = null;
      let oldestIdleAt = Number.POSITIVE_INFINITY;
      for (const [candidate, bucket] of buckets) {
        if (refill(bucket, at) < bounds.burst) continue;
        if (bucket.at < oldestIdleAt) {
          oldestIdleAt = bucket.at;
          oldestIdleKey = candidate;
        }
      }
      if (oldestIdleKey === null) {
        return {
          allowed: false,
          reason: "saturated",
          retryAfterMs: bounds.windowMs,
        };
      }
      buckets.delete(oldestIdleKey);
    }

    buckets.set(bucketKey, { tokens: tokens - 1, at });
    return { allowed: true, remaining: Math.floor(tokens - 1) };
  };
}
