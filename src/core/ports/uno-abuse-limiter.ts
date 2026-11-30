/**
 * Foundation Uno — the abuse-limiter port (`C3`).
 *
 * WHAT THIS IS. The seam a limiter satisfies so the rest of the code can be written once, whether the buckets live in this
 * process or in shared infrastructure. It exists to make one limitation *structural* rather than a comment: an
 * implementation must declare its `scope`, and only `"shared"` may ever be described as protecting more than one instance.
 *
 * WHAT IS ACTIVE. `src/core/contact/uno-contact-rate-limit.ts` — one bounded, in-memory bucket map per process. It is real
 * protection for a single process and it is **not** distributed: N concurrent instances permit up to N× the burst, and a
 * restart starts empty.
 *
 * WHAT IS NOT ACTIVE, AND WHY. A shared limiter needs external infrastructure (a Redis/KV counter, an edge rate-limit rule).
 * Provisioning any of that is outside this migration's authority, so none of it is configured, no credential is read and
 * nothing here pretends to be cross-instance. An operator who adds such infrastructure later implements this port and reports
 * `scope: "shared"`; until then the answer is exactly as strong as one process.
 *
 * WHAT IT IS NOT. Not authentication, not a WAF, not a store. It says "you have used your burst" or "this limiter is full",
 * and nothing else about a caller.
 */

/** The closed outcome of asking a limiter for one token. */
export type UnoAbuseDecision =
  | { readonly allowed: true; readonly remaining: number }
  | {
      readonly allowed: false;
      /** `spent`: this key used its burst. `saturated`: the limiter is full of live debt and cannot admit a new key. */
      readonly reason: "spent" | "saturated";
      readonly retryAfterMs: number;
    };

/**
 * One limiter.
 *
 * `scope` is part of the contract, not a comment: a caller may only claim distributed protection when an implementation says
 * `"shared"`, and no implementation in this build does.
 */
export interface UnoAbuseLimiter {
  /** `"process"` protects this process only. `"shared"` would protect every instance through common infrastructure. */
  readonly scope: "process" | "shared";
  /** Take one token for a bounded caller key. Never throws for a hostile key: a bad key is a bucket like any other. */
  take(key: string): UnoAbuseDecision;
}
