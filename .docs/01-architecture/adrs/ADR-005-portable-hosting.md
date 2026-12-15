---
id: ADR-005
title: Provider-independent Uno runtime and Railway Websites target
status: Proposed — pending isolated MCA adoption under procedure §8
date: 2026-12-15
owner: MCA-Tier1
baseline_commit: f218174935c2525c8dbc8db15051404ff28110a4
---

# ADR-005 — Portable hosting without provider-owned routing

## Context and choice

Uno serves dynamic Next.js Pages, request-time EFS reads, POST preferences, mediated media and brand routes, discovery and operational endpoints. Moving only static files would discard behaviour. Use the normal production Node server as the portability baseline and Railway **Website → Server** as its first new hosting profile. No SPA fallback, second frontend, framework rewrite, new database, volume or generic multi-cloud orchestration layer. No pricing assumption based on free static sites. If the Website profile cannot meet the contract, stop for an MCA decision rather than silently switch products or weaken checks.

## Runtime contract

1. Use the repository lockfile and security floor. At this baseline: Node 26.x, pnpm 11.6.0, Next.js 16.4.6. Record exact resolved versions and platform. Prove `pnpm install --frozen-lockfile`, `pnpm build`, `pnpm start` with the server listening on `0.0.0.0` and injected `PORT`. Confirm Railpack actually supplies the approved toolchain, build dependencies, working directory and runtime files. No unreviewed version changes. Prefer the existing build; a container fallback needs separate scope if detection fails.
2. Preserve the three configuration authorities in the [architecture contract](../architecture.md). Vendor metadata is adapter input only, never a publisher, identity, host grant or forwarded-header trust decision. Keep framework-free logic inward. No `RAILWAY_*` dependency in core or Pages; do not simulate `VERCEL=1`. Preserve tested Vercel behaviour via an optional adapter during rollback. Removing that compatibility is not required for portability.
3. Use validated `UNO_CANONICAL_ORIGIN` per hosted environment for the existing eligible origin projection. Preserve explicitly bound non-placeholder origins, unrelated domains, prefixes, aliases and qualified routeTarget resolution. An invalid override fails closed. Staging must explicitly use its own authorised origin and must not inherit the production profile. Do not infer authority from generated hostnames, incoming headers or branch names. Keep the production profile out of neutral distribution. Deployment ID/SHA evidence remains private operator metadata, not public health output.
4. Reconcile `UNO_HOSTED` with hosted safety checks independently of origin selection. Never enable local verification seams on a hosted instance. Forwarded trust defaults off: require documented overwrite and ingress proof for each consumed header before permitting any explicit trust. If not demonstrable, retain distrust and block affected functions rather than trust arbitrary clients. Preserve same-origin POST, secure cookies, redirect confinement and OFF contact policy. No live mail, webhooks or analytics. Isolate the optional Vercel analytics import from the default distributable runtime; preserve provenance for anything retained and obtain separate authority for any change in transmission.
5. Retain `/api/uno-health` as the host-qualified diagnostic, including refusal. The current fixed `/en-001` probe is not universal. Provide a separate minimal, uncached, non-indexable readiness path, proposed `/api/uno-ready`, if the existing diagnostic cannot meet startup needs without weakening it. Internally prove a configured eligible public Home from validated bindings and required runtime reads, not the inbound probe host. Return 200 only when ready, 503 otherwise, no internals. Check proxy handling for that exact path. Never grant `healthcheck.railway.app` access to business routes. Check real public hosts separately after start; deployment readiness is not uptime monitoring.
6. Treat runtime content as immutable build inputs. Reconcile Next file tracing, actual build context and final artifact inventory, including locale dictionaries, Page sources, assets, actions policy, profile where applicable and public/static files. Railway's documented Vercel routing support is not evidence for `functions.includeFiles` or `.vercelignore`. Keep governance, worktrees, scratch, tests, environment files and secrets out of delivery; separate build-time public values from runtime-only settings. Preserve `/brand/**` mediation, asset refusal and real 404s. Prove restart without reliance on local writes; begin with one replica, no assumption of durable local caches.
7. At first cutover keep HTML, RSC, preferences, redirects, diagnostics, errors, private and stateful responses out of shared caches. Verify effective edge headers and repeated requests, not just origin settings. Cache only verified safe public assets; check mutable names, mediated media, `Vary`, cookies, host/path isolation, revalidation, stale assets and rollback. Verify streaming, graceful shutdown and mixed-build navigation. No forced HTML caching or provider-only routing needed for correctness.

## Consequences and research basis

Use the same source and release process for generic Node, optional Vercel compatibility and Railway. Keep provider recipes and settings outside business content. The public operator runbook must describe moving back to another Node host without source edits. [M-06](../../00-master-plan/milestones/M-06-portable-hosting.md) and [M-07](../../00-master-plan/milestones/M-07-railway-cutover.md) define proof and operational authority. This does not change the historical Gate 4, procedure, protected blueprint or authorise operations.

Official references checked 2026-12-15; recheck at specification and cutover, recording actual service settings and plan limits:

- [Railway Websites](https://docs.railway.com/websites) and [Vercel migration](https://docs.railway.com/platform/migrate-from-vercel): dynamic server, detection, edge and integration scope.
- [Next.js self-hosting](https://nextjs.org/docs/app/guides/self-hosting) and [Railway CDN](https://docs.railway.com/networking/cdn): proxy, cache and deployment behaviour.
- [Railway healthchecks](https://docs.railway.com/deployments/healthchecks): injected port, probe hostname and startup-only checks.
- [Domain setup](https://docs.railway.com/networking/domains/working-with-domains), [deployment actions](https://docs.railway.com/deployments/deployment-actions), [plan limits](https://docs.railway.com/pricing/plans) and [Vercel rollback](https://vercel.com/docs/instant-rollback): ownership, certificates, retention and distinct recovery mechanisms.