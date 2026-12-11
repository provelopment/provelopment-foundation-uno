# Execution report — oracle completed and green; confinement written but not yet sound, so not pushed

**Technical revision `5fed8b4`** plus the verified oracle gate (this cycle). The capture's confinement change is **reverted, not shipped**. Canonical docs fetched at `af3095e`; `.documents/` differs from the canonical branch only in this report and `plan/wip-plan.md`.

## 1. The independent oracle now carries every contract you named

`scripts/verify-sitemap-completeness.mjs`, still derived only from `deployment/uno.config.json` (origin, `pathPrefix` per Site) and `deployment/efs/manifest.json` (Pages, routes, publication, representation locales):

- **Authored source visibility** — a representation is expected only if its selected source file exists, so an absent source cannot be counted as published.
- **Source precedence** — `json` outranks `markdown` as the source of record, so a Page carrying both (`home.en-001.json` and `home.en-001.md`) contributes one address, never two.
- **Duplicate sensitivity** — the served document is checked for repeated addresses independently of set equality.
- **Neutral starter verification** — the same derivation is run against a synthetic single-Site, three-Page starter declaration and must yield exactly its three addresses, so the oracle is not deployment-specific.
- **Per-address HTTP verification** retained: each listed address must answer `200`, serve its own canonical and be indexable.

```
PASS sensitivity: an omitted entry is reported missing
PASS sensitivity: an added entry is reported extra
PASS sensitivity: an equal set reports nothing
PASS the manifest and address configuration yield a non-empty expectation
PASS the sitemap answers 200 for the declared authority
PASS nothing the declaration publishes is omitted from the sitemap
PASS the sitemap carries no address the declaration does not publish
PASS the sitemap lists no address twice
PASS the neutral starter still yields exactly its three Pages
PASS every listed address serves its own canonical and is indexable

sitemap completeness: expected 149, served 149, missing 0, extra 0, unproven 0
```

`eslint .` clean, `node --check` clean.

## 2. Browser confinement: written, verified in structure, and withdrawn

The enforcement layer was implemented as assigned: `serviceWorkers: "block"` on every context, a route handler that aborts any request whose origin is not the declared one and records it, the same constructor applied to all nine contexts (`newContext 0`, `confinedContext 9`), and a run-level assertion that fails the capture if any foreign attempt occurred.

It does not run. My conversion replaced the helper's own construction line as well, so `confinedContext` called itself and the capture aborted with `RangeError: Maximum call stack size exceeded` at line 135. Two attempts to repair it were lost to shell quoting, so the line is still wrong in my working copy.

**I reverted the capture script rather than push a harness that cannot complete**, and rather than leave a green claim standing on a run that never happened. This is a one-line defect in the helper, not a design problem, and it is the only thing between the current state and a confined capture.

## 3. Still owed

1. **Confinement**: restore `browser.newContext({ ...options, serviceWorkers: "block" })` inside the helper, then the negative proofs — wrong scheme, wrong port, foreign authority, service-worker interference — and a green `66/66` capture with confinement active.
2. **Health-route regression coverage**: valid declared authority serves; unknown/hostile/ambiguous/malformed refuse; a genuine publication refusal still reports its reason.
3. **Separate HTTPS live read-only capture mode**: still untouched, still authorized, no external traffic generated.
4. **Fresh distribution identity and both-host qualification** at the eventual revision: the health change altered the payload, so the digest must be read from a run; `58eb3c10…` does not apply.

## 4. Return

The oracle contract is discharged and proved. The confinement contract is implemented but not yet sound, and I am not going to describe it as done or ship it broken. No accessibility loosening, no timeout change, no `main` publication, no release, no provider activation.
