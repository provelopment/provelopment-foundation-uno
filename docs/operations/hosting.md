# Foundation Uno — portable hosting and operator exit runbook

This runbook documents how to build, run, verify, roll back and relocate Foundation Uno across a generic Node.js host, the Railway Website (Server mode) profile and the optional Vercel fallback compatibility profile using the identical source revision or distributable release, with zero edits to `src/**` or authored business content.

**Authority and non-activation boundary.** This document is public operator documentation shipped inside every distributable release. It authorises **no** Railway activation, staging rehearsal, production cutover, external Vercel deployment, account provisioning, credential creation, DNS/domain/TLS modification or spend. Every transmitting integration (contact mail/webhook and analytics forwarding) remains **OFF** by default; see [`docs/operations/connect-mail.md`](./connect-mail.md) and `deployment/uno.env.example` before enabling any optional provider.

## 1. Portability baseline and pinned toolchain

Foundation Uno serves dynamic Next.js App Router Pages, request-time EFS declarations and content reads, first-party POST preferences, mediated `/brand/**` and `/uno-media/**` routes, discovery documents (`/robots.txt`, `/sitemap.xml`, `/og/**`) and operational endpoints (`/api/uno-ready`, `/api/uno-health`). Moving only static HTML files discards required runtime behaviour.

| Requirement | Pinned value | Notes |
| --- | --- | --- |
| Runtime | Node.js `26.x` | Required by `package.json` (`engines.node`) and blocking security-floor gates |
| Package manager | `pnpm@11.6.0` | Pinned in `package.json` (`packageManager`); install with frozen lockfile |
| Framework | Next.js `16.4.6` | Ordinary dynamic Node server (`next start`); no static export and no SPA fallback |
| Persistence / state | None | Zero local runtime writes, no database and no persistent volume required |
| Transmitting providers | OFF by default | Refused before any transmission. On a directly reachable instance (trust unset) `POST /api/contact` answers `403` and `POST /api/analytics` answers `403`/`503`; the frozen OFF answers `409` (`contact:site-disabled`) / `503` are returned only behind proven ingress trust (see §2, *The frozen OFF posture*) |

No second frontend, no provider-specific SDK in core/Pages and no `RAILWAY_*` dependency in `src/**` exist. Never simulate `VERCEL=1` on a generic Node host or on Railway.

## 2. Generic Node.js host runbook

### Running from a clean source checkout

Run from the repository root (the real directory containing `deployment/` and `public/`):

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
PORT=3000 UNO_HOSTED=1 UNO_CANONICAL_ORIGIN=https://www.example.org pnpm start -H 0.0.0.0
```

Why `-H 0.0.0.0` is explicit: `next start` reads `PORT` for `-p/--port`, but leaves its hostname option unset by default (causing Node to bind dual-stack `::`). Passing `-H 0.0.0.0` explicitly binds IPv4 all-interfaces on the injected `PORT` so local probes (`http://127.0.0.1:<PORT>`) and container/platform proxies connect predictably.

### Running from an extracted distributable release

Every distributable release carries `MANIFEST.sha256`, `RELEASE.json`, `NOTICE.md`, `OPERATIONS.md`, `docs/` (including this runbook) and its own installer (`scripts/install-release.mjs`). From the parent directory holding the unpacked release:

```bash
node ./provelopment-foundation-uno-<version>/scripts/install-release.mjs verify  ./provelopment-foundation-uno-<version>
node ./provelopment-foundation-uno-<version>/scripts/install-release.mjs install ./provelopment-foundation-uno-<version> ./site
PORT=3000 UNO_HOSTED=1 UNO_CANONICAL_ORIGIN=https://www.example.org node ./site/start.mjs -H 0.0.0.0 -p "$PORT"
```

`start.mjs` launches the active release from that release's own working directory.

### Working directory, confinement and restart behaviour

- **Working directory and no-symlink rule.** The process working directory must be the real release/checkout root holding `deployment/` and `public/`. Foundation Uno verifies real directories (`lstat`/`realpath`) and refuses symlinked or junctioned roots and escaping media/brand paths.
- **Zero local runtime writes and clean restart.** `src/**` performs zero filesystem writes while serving requests. A process can be stopped and restarted cleanly on a new `PORT` without relying on local disk state or durable local caches. Start with a single-replica baseline; the built-in contact/analytics rate limiter is per process and resets cleanly on restart.
- **Reverse proxy, TLS and forwarded-header distrust.** Terminate TLS at the ingress/proxy in front of Node. Forwarded headers are **distrusted by default**: set `UNO_TRUST_FORWARDED_HEADERS=1` **only** when the ingress in front of every instance is documented and proven to overwrite `x-forwarded-host`, `x-forwarded-proto`, `x-forwarded-for` and `x-real-ip`. Without documented overwrite proof, keep it unset.
- **First-cutover shared-cache rule.** Keep HTML documents, RSC payloads, preference POST/redirect responses, redirects, diagnostics (`/api/uno-ready`, `/api/uno-health`), error documents, private responses and stateful responses **out of shared caches** (`Cache-Control: no-store` / bypass shared caching at the edge). Cache only verified safe public assets; verify effective edge headers, `Vary`, cookies, host/path isolation, streaming and graceful shutdown directly against the edge rather than inferring from origin headers alone.
- **Readiness vs health.** `GET /api/uno-ready` is the host-independent startup readiness check (`200 {"status":"ready"}` or `503 {"status":"not-ready","reason":...}`, `no-store`, `noindex, nofollow`, `nosniff`, zero internal fields). `GET /api/uno-health` is the host-qualified diagnostic (`200` on a declared public host, `503` on an unknown host). **Neither endpoint is uptime monitoring.**

### The frozen OFF posture, and which posture answers what

Both transmitting integrations are OFF by default and refuse before any provider transmission. **Which refusal an operator sees depends on forwarded-header trust**, so both cases are stated here instead of one:

| Posture | `POST /api/contact` | `POST /api/analytics` | Why |
| --- | --- | --- | --- |
| **Default distrust** (`UNO_TRUST_FORWARDED_HEADERS` unset) — a directly reachable instance | `403` `{"status":"unauthorized","reason":"contact:origin-refused"}` when the request carries an `Origin`; `403` `{"status":"unauthorized","reason":"contact:publication-unproven"}` when it carries none | `403` with an `Origin`; `503` without one — both with an empty body | The arrival authority is the address the server is bound to, never a `Host` a caller wrote, so no claim can be attributed to a published Page |
| **Proven ingress trust** (`UNO_TRUST_FORWARDED_HEADERS=1`) — only behind a documented, proven ingress overwrite | `409` `{"status":"off","reason":"contact:site-disabled"}` with or without an `Origin`; a foreign `Origin` is still refused `403` `contact:origin-refused` | `503` with an empty body | The overwritten forwarded host makes the declared Page reachable, so enablement is evaluated and answers OFF |

Two consequences an operator must not get wrong:

- **`409` belongs to the proven-ingress posture alone.** On a directly reachable instance `409 contact:site-disabled` is structurally unreachable. Reading it as "the default" invites "fixing" a healthy refusal by enabling forwarded-header trust or, worse, by enabling delivery; both widen a security boundary. A `403` means the integration is OFF exactly as designed.
- **The body is read only where this table says so.** Under distrust, a request *with* an `Origin` is refused before any body is read; a request *without* one is read within the bounded body limit and then refused as unproven (contact) or answered by the disabled collector (analytics). Nothing is transmitted in any case.

`UNO_TRUST_FORWARDED_HEADERS=1` is valid only where the ingress in front of **every** instance is documented and proven to overwrite all four forwarded headers, and nowhere else in this runbook is it required.

## 3. Railway Website — Server mode profile

Railway **Website (Server mode)** is the primary new hosting profile defined by ADR-005.

- **Mode and architecture boundaries.** Use **Server mode** only — never static export, never SPA fallback, never a second frontend, never an added database and never a persistent volume.
- **Railpack toolchain verification.** Confirm during an authorised staging rehearsal that Railpack resolves Node `26.x` and `pnpm@11.6.0` directly from `package.json` and `pnpm-lock.yaml`. A container fallback (`Dockerfile`) is out of scope unless Railpack detection fails and is separately authorised; no `Dockerfile`, `railway.json` or `railway.toml` is required or shipped in this repository.
- **Build and start commands.**
  - Install: `pnpm install --frozen-lockfile --ignore-scripts`
  - Build: `pnpm build`
  - Start: `pnpm start -H 0.0.0.0` (listening on `0.0.0.0` and the platform-injected `PORT`)
- **Startup healthcheck isolation.** Configure the Railway startup healthcheck path to **`/api/uno-ready` only** — never point it at `/` or a business route (`/en-001`). Railway's healthcheck host (`Host: healthcheck.railway.app`) receives `200 {"status":"ready"}` from `/api/uno-ready`, `404` on business routes and `503` on `/api/uno-health`. Verify real public hosts through `/api/uno-health` and ordinary HTTPS requests separately after start; neither endpoint is uptime monitoring.
- **Single-replica baseline and restart.** Begin with one replica. Restarting or redeploying requires zero local filesystem writes and zero durable local cache state.
- **Staging origin separation and privacy.** Set `UNO_HOSTED=1` and an explicit non-production `UNO_CANONICAL_ORIGIN` (valid `https://` origin, no credentials) on staging. `deployment/uno.deploy.json` applies **only** when the Vercel platform fact (`VERCEL=1` / `VERCEL_ENV`) is set, so a generic Node or Railway instance with `UNO_HOSTED=1` never inherits the committed Vercel production profile. An invalid `UNO_CANONICAL_ORIGIN` fails closed (`503 {"status":"not-ready","reason":"readiness:origin-invalid"}`). Keep deployment IDs and source commit SHAs in private operator records — never expose them in public responses.
- **Crawler exclusion for a temporary staging origin.** A staging rehearsal may set the build-time variable `UNO_DEPLOYMENT_NOINDEX=1` so that every response carries `X-Robots-Tag: noindex, nofollow`; it changes no routing and must remain **unset** for any production build (§5). `noindex` is crawler guidance, not access control.
- **Build context, file tracing and artifact inventory.** Reconcile all three layers:
  1. **Git tracked bytes / build context:** Railway builds from the tracked repository tree (or extracted release); `vercel.json` `functions.includeFiles` and `.vercelignore` are **not** Railway controls and must never be relied upon to include or exclude files on Railway.
  2. **Next.js file tracing:** Next.js static tracing plus bounded `outputFileTracingIncludes` in `next.config.ts` carry `deployment/efs/manifest.json`, `deployment/uno.config.json`, `deployment/site.config.json`, `deployment/efs/content/**`, `deployment/efs/capsule/**`, `deployment/content/assets/**`, `deployment/i18n/**/*.json`, `deployment/actions.config.json` and `public/brand/**` into their consuming server bundles while keeping `.docs/`, `.seaop/`, `.temp/`, `.working-trees/`, `tests/`, `.github/`, `.git/` and `.env*` out of every emitted `.next/server/**/*.nft.json` manifest — enforced at build time by `node scripts/verify-u07-function-inputs.mjs`.
  3. **HTTP serving confinement:** `/brand/:path*` is mediated before static files through `/api/brand/:path*` (`beforeFiles` rewrite) with strict CSP (`default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox`) and `nosniff`, refusing encoded/nested traversal with `404` (`default-src 'none'; sandbox`). Non-public repository paths (`/.docs/*`, `/.git/*`, `/deployment/*`) answer `404`.
- **Authority boundary.** Nothing in this profile authorises Railway account activation, staging deployment, cutover, credential storage, DNS modification or spend. Every Railway operational stage requires separate written Owner authority.

## 4. Optional Vercel fallback compatibility profile

Vercel support is retained strictly as an **optional fallback compatibility adapter** during transition and rollback — never a runtime requirement.

- **Origin precedence.** Strongest first (while committed `base.canonical` remains the reserved starter `https://uno-starter.example`; an explicit real committed origin is never overwritten):
  1. `UNO_CANONICAL_ORIGIN` (server-only operator override; fail-closed if invalid)
  2. `deployment/uno.deploy.json` (applied **only** when the Vercel platform fact is present; excluded from distributable tarballs and neutral starter carries `https://uno-starter.example`)
  3. `VERCEL_PROJECT_PRODUCTION_URL` (consulted **only** when `VERCEL_ENV=production`; previews never claim production canonicals)
  4. Committed `base.canonical` in `deployment/uno.config.json`
- **Packaging and ignore boundaries.** `vercel.json` pins `functions.<route>.includeFiles: "deployment/**"` for the Site Page, Site layout, `/api/uno-health` and `/api/uno-ready`. `.vercelignore` applies to Vercel CLI uploads only; Git-connected imports read Git tracked bytes. Neither file governs Railway or generic Node deployments.
- **Rollback vs DNS restoration.** Vercel instant rollback restores an earlier Vercel deployment on Vercel's edge; it is **not** DNS restoration. Any Vercel activation, re-enablement or eventual retirement requires separate explicit Owner authority.

## 5. Complete hosting variable and build/runtime inventory

Only variable **names**, **phase**, **scope**, **owner**, **default** and **exposure** are documented here — never secret values, credentials or private paths.

| Variable | Phase | Scope | Owner | Default | Exposure / rule |
| --- | --- | --- | --- | --- | --- |
| `UNO_VERIFICATION_EXTENSIONS` | Build-time only | Verification builds (`scripts/verify-u04-module-extension.mjs`) | Developer / CI | Unset (`""`) | Must remain **unset** in production builds; inlined at build time |
| `UNO_VERIFICATION_DISABLED` | Build-time only | Verification builds (`scripts/verify-u04-module-extension.mjs`) | Developer / CI | Unset (`""`) | Must remain **unset** in production builds; inlined at build time |
| `UNO_DEPLOYMENT_NOINDEX` | Build-time only | Build (`next build`) | Operator / host | Unset (OFF) | Staging-only crawler exclusion: `1` emits `X-Robots-Tag: noindex, nofollow` on every response; must remain **unset** for any production build; a runtime value changes nothing because the choice is captured into the build output |
| `PORT` | Runtime-only | Node HTTP listener (`next start`) | Host / operator | `3000` (if unset) | Server-only; platform-injected on Railway and PaaS hosts |
| `UNO_CANONICAL_ORIGIN` | Runtime-only | Hosted canonical origin override (`https://…`) | Operator | Unset | Server-only; validated `https`, fail-closed (`503 readiness:origin-invalid`) |
| `UNO_HOSTED` | Runtime-only | Hosted safety marker (`1`) | Operator | Unset | Server-only; refuses local verification loopback seams; does **not** select an origin or imply Vercel |
| `UNO_TRUST_FORWARDED_HEADERS` | Runtime-only | Ingress forwarded-header trust (`1`) | Operator | Unset (distrust) | Server-only; set only behind documented, proven ingress overwrite of all four forwarded headers — it changes which OFF answer a POST receives (§2), never whether the integration is OFF |
| `UNO_DEMO_ANALYTICS` | Runtime-only | Optional demonstration-route analytics gate (`1`) | Operator | Unset (OFF) | Server-only; renders `@vercel/analytics` on `(demo)` only when explicitly `1` |
| `VERCEL` | Runtime-only | Optional Vercel platform fact (`1`) | Vercel platform | Unset | Platform-injected on Vercel only; never simulate on generic Node or Railway |
| `VERCEL_ENV` | Runtime-only | Optional Vercel environment (`production` / `preview`) | Vercel platform | Unset | Platform-injected on Vercel only; gates `VERCEL_PROJECT_PRODUCTION_URL` |
| `VERCEL_PROJECT_PRODUCTION_URL` | Runtime-only | Optional Vercel production host fallback | Vercel platform | Unset | Platform-injected on Vercel only; consulted only when `VERCEL_ENV=production` |

For optional OFF-by-default contact delivery (`UNO_CONTACT_*`, `RESEND_API_KEY`) and opt-in analytics (`UNO_ANALYTICS_*`), see [`docs/operations/connect-mail.md`](./connect-mail.md) and the placeholder-only `deployment/uno.env.example`.

## 6. Operator exit and rollback without source edits

Moving Foundation Uno between a generic Node host, Railway Website (Server mode) and the optional Vercel fallback requires **zero edits to `src/**` or authored business content**:

1. **Select the verified source revision or distributable release.** Use the exact accepted Git commit SHA or verify the release archive and `MANIFEST.sha256` against `SHA256SUMS` (`install-release.mjs verify`). Note that `scripts/package-release.mjs` excludes `deployment/uno.deploy.json` from distributable releases, and the neutral starter (`template/neutral`) carries no production profile (`https://uno-starter.example`).
2. **Provision the destination runtime with runtime-only configuration.** On generic Node or Railway Server mode, install with `pnpm install --frozen-lockfile --ignore-scripts`, build with `pnpm build`, set `UNO_HOSTED=1`, set `UNO_CANONICAL_ORIGIN` to the target `https://` origin, keep transmitting providers unset unless separately authorised, and start with `pnpm start -H 0.0.0.0` on injected `PORT`.
3. **Verify before routing traffic.** Confirm `GET /api/uno-ready` returns `200 {"status":"ready"}`, `GET /api/uno-health` returns `200` for the declared host and `503` for unknown/probe hosts, published Pages serve the expected canonical URL, `/brand/uno-logo.svg` serves with strict CSP and `nosniff`, non-public repo paths return `404`, and the OFF posture is intact **for this instance's own trust posture** (§2, *The frozen OFF posture*): `403` fail-closed refusals on an instance with trust unset, or `409` (`contact:site-disabled`) / `503` only behind proven ingress trust. Never set trust merely to obtain `409`.
4. **Cut over or exit at DNS / ingress.** Update only the approved routing record while keeping the prior origin available during TTL drain.

### Distinct rollback mechanisms

Do not conflate deployment rollback with routing restoration:

- **Railway revision rollback:** re-activates a prior built Railway deployment within Railway; does not alter external DNS records.
- **Release-installer rollback (generic Node):** `node ./provelopment-foundation-uno-<version>/scripts/install-release.mjs rollback ./site` atomically repoints `installation.json` to the verified predecessor generation without altering environment variables or authored Pages.
- **Vercel instant rollback (optional compatibility fallback):** restores a prior Vercel deployment on Vercel's edge; does not alter external DNS records.
- **DNS restoration:** restores the authoritative DNS record set (type, target, TTL, proxy/TLS) to a verified healthy fallback origin.
