---
id: M-06
title: Provider-independent runtime and Railway staging
gate: Independent hosting readiness audit
status: Open — planning only
owner: MCA-Tier1
---

# M-06 — Prove portable operation before moving traffic

## Objective

Run the accepted [M-05](M-05-demo-header.md) experience without hosting credentials on a generic Node host, then demonstrate equivalent behaviour on a separately authorised Railway Website. Preserve a viable return path. Do not move production traffic.

## Scope Boundary

[ADR-005](../../01-architecture/adrs/ADR-005-portable-hosting.md) governs runtime, deployment adapters, origin and proxy integrity, optional analytics isolation, readiness, packaging, direct regression tests and operator documentation. No UI redesign, DNS change, transmitting integration, unrelated service, data migration or Vercel removal. Existing Vercel controls stay in force. Escalate any procedure conflict before authorising a different path.

## Work-Order Manifest

| Proposed order | Class | Entry and output | Branch |
| --- | --- | --- | --- |
| WO-STD-010 | Standard | Accepted M-05 pair and adopted ADR-005 → portable hosting and trust contract, compatibility proof | `wo/010-portable-runtime` |
| WO-STD-011 | Standard | Accepted 010 → readiness, delivery inventory, runbooks, neutral propagation and renewed package proof | `wo/011-hosting-delivery` |
| WO-STD-012 | Standard | Accepted 011 plus written staging/budget authority → isolated Railway validation and recovery rehearsal; evidence only | `wo/012-railway-staging` |

Apply the [procedure](../../operating-procedure.md) to every order: check live IDs/archives, pin exact starting SHAs and whitelists, obtain Stage 3 approval, capture raw exits/diffs and clean-tree proof, enforce Stage 5 diff-first review and two-cycle limit. Split work before approval if boundaries overlap. Never authorise a downstream branch from an anticipated SHA. Deploy the accepted substantive input, never the report branch.

## Planning inventory — EP can begin alongside M-05

- Trace `src/adapters/deploy/uno-deploy-environment.ts`, `src/core/deploy/uno-deploy-environment-names.ts`, `src/config/uno-deploy-origin.ts` and `src/config/uno-serving.ts` through the qualified-authority tests. Hosted detection currently uses Vercel markers; `deployment/uno.deploy.json` names the production origin. `UNO_HOSTED` already occurs in contact protection, not as a universal origin selector. Record expected operator/profile/declared/compatibility outcomes for local, neutral, preview, staging and production.
- Inspect `src/core/contact/uno-request-integrity.ts`, protection/private configuration, `src/app/(demo)/layout.tsx`, `@vercel/analytics`, `UNO_DEMO_ANALYTICS`, Site forwarding, webhook and local-test guards. Classify dependencies by actual use, not vendor-name matches. Record required variable **names**, scope, owner, default and build/runtime exposure only. No secret values, bulk environment export or provider telemetry changes.
- Compare `next.config.ts`, `vercel.json`, `.vercelignore`, `src/proxy.ts`, the health route, lockfile, release allowlist, attribution, bootstrap, privacy, boundary and operator-doc checks. Identify which controls affect CI, upload, runtime or distribution separately. Include existing Node security-floor tests. Classify filesystem writes, persistent state, external integrations, throttling and cache assumptions; stop for separate planning if durable state is found.
- Establish the actual Vercel deployment ID, SHA, domain aliases, DNS ownership, TLS, availability and baseline metrics independently of repository heads. Record missing access or outage as unknown, not a successful baseline. Inventory Railway target account, environment isolation, region, resource limits, dynamic compute/egress, parallel-hosting cost, retention and alert ownership before requesting spend. No provisioning for discovery.

## Acceptance Criteria — independent readiness audit

### 010 — No host dependency

- With no provider flags, prove local defaults, valid hosted override, refusal of invalid origins, preserved real bindings, prefixed Sites, neutral startup, unknown-host refusal and same-host POST integrity. Test compatibility with isolated Vercel inputs and prove staging cannot emit unintended production canonical URLs. Exercise actual production behaviour, not source-string assertions. No provider SDK required for ordinary operation and no live transmission.

### 011 — Reproducible inputs and operator exit path

- Demonstrate a clean production Node build on a non-default injected port and restart with only documented inputs. Show readiness success and failure with missing declarations, real host diagnostic, unknown-host refusal, media/brand confinement and bundle privacy. Document generic Node, Vercel fallback and Railway profiles, build/start commands, settings inventory, rollback and host exit in public operator docs. Keep hosting manifests optional; record deployment settings and any dashboard overrides.
- Renew M-05's Windows/Linux gate matrix on both pinned lineages, including applicable extension, provider, privacy, contact and distribution suites. Reconcile generic changes on neutral; preserve its declarations and public inventory, no production profile or Railway requirement. Repeat scoped parity and two clean package builds from one pinned input, sorted manifest, file count, SHA-256, licensing and attribution. Record separate platform/neutral code and governance SHAs. Do not equate the distribution digest with an independently built hosting image.

### 012 — Railway Website rehearsal

- After written approval only, use an isolated staging service with explicit Server mode, approved region, cost ceiling and expiry. Use a reviewed source snapshot at the accepted SHA; prevent automatic production, PR, branch and docs-only deployments. Verify upload exclusions, clean install, actual Node/pnpm versions, production commands, port and startup timeout. Capture deployment ID, source SHA, build ID/image digest where available, configuration revision and redacted logs. Restrict preview access before exposure and prevent indexing. No DNS change or copying production credentials.
- Test provider-neutral Node and staging against the same route inventory and expected origin substitutions. Include `/`, each Site Home, deep links, missing routes, redirects, canonical/alternate links, robots/sitemap, brand/media, health/readiness, preference POSTs, cookies, contact OFF and no analytics. Compare cold/warm responses across hosts, locale and cookie variants, RSC versus HTML, 404s, restart, cache invalidation and old browser sessions. No styling regressions: repeat the M-05 nine-case browser matrix including all selectors, notice, icons and no-script operation. Keep neutral verification local, not a second paid deployment.
- Rehearse failed startup, restoring an earlier approved staging revision and rebuilding independently of provider retention. Record time to recovery and remaining gaps. Establish numeric latency, error, cost, TLS deadline and recovery thresholds with Owner before 013. Require a working fallback, not merely an account. No externally visible change without prior authority.
- Independent AUD reviews committed evidence and archived orders in a new M-06 report. Critical/Major findings block progression. MCA disposes findings and Owner accepts readiness before [M-07](M-07-railway-cutover.md). No cutover is implied.