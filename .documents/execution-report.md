# Execution report — recursive verification removed at `ba5f38d`

Technical `ba5f38d` on `work/uno-assurance` (parent `f60a13d`), one commit, one push. Docs synced at `d7286d6`. Authored content, declaration bytes and product source untouched.

## Removed (subject = bespoke test machinery or demo-content acceptance)

**Test files (17).** `u03-trace`, `u03-multisite-contract`, `u03-confinement`, `u03-fixture-transaction`, `u04-22-module-consent`, `u04-json-slice`, `u04-family-closure`, `u04-site-navigation`, `a1-architecture-graph`, `uno-published-baseline`, `verify-vercel-readiness`, `u05-diagnostics`, `u06-runtime-attribution` (deployment); `uno-deployment-qualification`, `uno-lifecycle-fixture-optin`, `uno-project-integration`, `uno-discovery-isolation` (unit).

**Scripts (27).** `verify-u04-22-module-consent`, `verify-u04-json-slice`, `verify-u04-family-closure`, `verify-u06-distribution`, `verify-f1-action-links`, `verify-f2-media`, `verify-f3-seo`, `verify-f4-locale`, `verify-f5-presentation`, `verify-ux-responsive`, `verify-reference-comparison`, `verify-sitemap-completeness`, `verify-uno-health`, `verify-u03-browser`, `verify-u03-http`, `verify-u03-multisite-http`, `verify-u03-published-http`, `verify-u03-trace`, `verify-vercel-readiness`, `capture-production-evidence`, `capture-live-readonly`, `uno-published-baseline`, `uno-u03-fixture-transaction`, `uno-architecture-graph`, and the helpers `support/confined-browser`, `support/fixture-integrity`, `support/uno-discovery-matrix-driver`.

**Audits removed from mixed suites.** In `u01-boundaries` and `u05-lifecycle-contract`, every case whose subject was a verification script's source text, plus the now-dead constants; the direct architecture and lifecycle assertions remain and pass.

**Gates.** 15 package scripts and 27 CI steps removed whole, so no `run:` is orphaned. No replacement gate, no test of the deletion, no new framework.

## Retained and passing

Unit suite **1979 passed**; architecture boundaries **pass 0 fail**; deployment suites: `a1-bundle-privacy` 16/16, `u04-security-exception` 21/21, `u05-integration-wiring` 5/5, `u05-lifecycle-contract` 2/2, `u03-durable-features-equivalence` 38/38, `uno-brand-copy` 30/30, `uno-installation-eligibility` 73/73, `r1-provider-contract` 3/3, `r2-operator-docs` 4/4. Lint and typecheck clean. Bootstrap recovery gate and its script retained; provider contracts, bundle-privacy and the dependency-advisory exception guard retained.

## Blockers reported, not repaired

1. `node26-security-floor` — 30/31; the aggregate now reports a violation caused by this cleanup (it audits CI wiring that no longer exists). Genuine platform floors themselves pass.
2. `u07-deployment-origin` — 6/7 on "the shipped declaration still states the reserved example": an authored-declaration assertion, pre-existing and content-specific, not caused by this cleanup.
3. No hosted confirmation at `ba5f38d`; the Baseline and Bootstrap for this SHA were not awaited.

Not published to main. No release, provider activation, live traffic or destructive change.
