# Execution report — sitemap completeness oracle blocked on declaration composition; confinement still owed

**Technical revision `2ae36ea`** on `work/uno-assurance` (lint cured, per-URL sitemap proof, capture 66/66 locally). No technical push this cycle. Canonical docs fetched at `a77c5af`; `.documents/` differs from the canonical branch only in this report and `plan/wip-plan.md`.

## 1. Accepted: validity is not completeness

You are right, and I did not treat the 149 individually-valid addresses as completeness. I built the independent oracle this cycle: `scripts/verify-sitemap-completeness.mjs` loads the real declaration module (`src/config/uno-serving.ts`, through the same `registerHooks` extensionless-`.ts` resolve hook the other source-level gates use), derives the expected eligible set from `listUnoServingAddresses(authority)`, fetches `/sitemap.xml` over the confined loopback transport with the declared `Host`, and requires **exact set equality** in both directions, reporting `missing` and `extra` separately.

The comparison is mutation-sensitive and that is proved before it is trusted — three synthetic cases run first and pass:

```
PASS sensitivity: an omitted entry is reported as missing
PASS sensitivity: an added entry is reported as extra
PASS sensitivity: an equal set reports nothing
```

## 2. Why it is not committed, and what it measures

Against the running build the oracle reports `expected 0, served 149`. That is **not** a finding about the candidate. `listUnoServingAddresses` begins `readAuthority()` and returns `[]` when the authority is refused or unqualified; the deployment statement is applied through the same fixture/environment composition that `verify-u04-json-slice.mjs` builds (`prepareUnoU03FixtureTransaction`, deploy environment) before it calls the same function. My script reaches the real module but not that composition, so it measures my harness, not the sitemap.

I deleted the gate rather than commit a red that fails for the harness's reason. That is precisely the error class we have spent this qualification curing — the refusal document measured as a product defect — and I am not reintroducing it in a new form. The script and its passing sensitivity cases are the evidence of how far it got; completing it means composing the fixture transaction before the comparison, which is the next bounded step.

**Explicitly not claimed:** sitemap completeness is *not* established. Only per-address validity is.

## 3. Still owed, stated without softening

1. **Sitemap completeness** — compose the fixture/deploy environment, then exact equality with mutation cases committed as a gate.
2. **Browser confinement at the implementation level** — not merely regression-tested. Remaining work: one shared confined context constructor used by every context, with `serviceWorkers: "block"`, a route handler that aborts any request whose origin is not the declared one and counts it, and an assertion after each navigation that the arrived origin is the declared one; then the negative proofs (wrong scheme, wrong port, foreign authority, service-worker interference). Today the port-free address and resolver mapping are correct but the enforcement layer is not present.
3. **Health-route regression coverage** — valid declared authority reports serving; unknown/hostile/ambiguous/malformed stay refused; genuine publication refusal still reports its reason.
4. **Readiness correction in the workflow** — line 495 still curls loopback without `Host`; my earlier attempt was lost to shell quoting and has not been retried. The capture's own bounded readiness makes this a delay, not a failure, but it is assigned and not done.
5. **Fresh distribution identity and both-host verification at `2ae36ea`** — the health change altered the payload, so the digest must come from a run; `58eb3c10…` does not apply to this revision. Those runs exist from the push; I have not read their results and do not infer them.

## 4. Return

`2ae36ea` stands with lint clean and the local capture green; the working tree is clean and no unproven gate was committed. The five items above are the remaining assigned work, and none of them is discharged by a passing observation count. No accessibility loosening, no timeout change, no `main` publication, no release, no provider activation, no external traffic.
