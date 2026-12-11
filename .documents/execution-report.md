# Execution report — sitemap completeness proved exactly; readiness corrected; two contracts still open

**Technical revision `5fed8b4`** on `work/uno-assurance` (parent `2ae36ea`). Canonical docs fetched at `11cc662`; `.documents/` differs from the canonical branch only in this report and `plan/wip-plan.md`.

## 1. Sitemap completeness: exact equality, from the declaration only

`scripts/verify-sitemap-completeness.mjs` derives the expected eligible canonical set from the two committed inputs you named, and from no serving code:

- `deployment/uno.config.json` — each Site's `origin` and `pathPrefix` (`/`, `/germany/`, `/demo-1/`, `/demo-1-london/`, … `/demo-2/`);
- `deployment/efs/manifest.json` — each facet's Sites, and within them each Page's `route`, `publication` state and representation locales.

An address is expected when the Page is `publication: "published"`, for every locale its representations declare: `${origin}${pathPrefix}/${locale}${route}` with `home` resolving to the prefix root. The comparison is exact set equality in both directions, and mutation sensitivity is proved before it is trusted:

```
PASS sensitivity: an omitted entry is reported missing
PASS sensitivity: an added entry is reported extra
PASS sensitivity: an equal set reports nothing
PASS the manifest and address configuration yield a non-empty expectation
PASS the sitemap answers 200 for the declared authority
PASS nothing the declaration publishes is omitted from the sitemap
PASS the sitemap carries no address the declaration does not publish
PASS every listed address serves its own canonical and is indexable

sitemap completeness: expected 149, served 149, missing 0, extra 0, unproven 0
```

Omission and extra-entry cases are therefore both live: an entry dropped from the served document is reported as missing, and an address the declaration does not publish is reported as extra. Per-address HTTP verification is retained alongside it.

## 2. Readiness corrected in the workflow

The evidence job now derives `UNO_EVIDENCE_AUTHORITY` from the deployment declaration, states it as the `Host` on every readiness request, and **fails with a named error** if the intended document never answers `200`, instead of exhausting a loop and starting the capture against a refusal. `eslint .` is clean on the tree.

## 3. Still open — and not discharged by a green gate

1. **Actual browser confinement (implementation level).** The port-free declared address and the `--host-resolver-rules` mapping are correct, but the enforcement layer is still absent: one shared confined context used by every context, with `serviceWorkers: "block"`, a route handler that aborts and counts any request whose origin is not the declared one, and a post-navigation assertion on the arrived origin; then the negative proofs (wrong scheme, wrong port, foreign authority, service-worker interference). Until that exists, confinement is a configuration, not an enforcement.
2. **Health-route regression coverage.** The correction is exercised by the capture but has no companion test asserting that a valid declared authority reports serving, that unknown/hostile/ambiguous/malformed authorities stay refused, and that a genuine publication refusal still reports its reason.
3. **Fresh distribution identity and both-host qualification at `5fed8b4`.** The health change altered the payload, so the digest must be read from a run; `58eb3c10…` belongs to earlier revisions. The push triggers both hosted jobs; I have not read their results and do not infer them.
4. **Separate HTTPS live read-only capture mode** — untouched and authorized; no external traffic generated, and no native transport is pointed at a public origin.

## 4. Return

The completeness contract is now proved rather than asserted, and the readiness defect is fixed. I am not calling the assignment complete: items 1 and 2 are implementation work that remains, and item 3 is evidence only a hosted run can supply. No accessibility assertion was relaxed, no timeout changed, no `main` publication, no release, no provider activation.
