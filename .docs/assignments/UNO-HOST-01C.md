# Order UNO-HOST-01C r1 — Railway staging rehearsal with recorded G08 reassessment, exposure control, cost containment, restart/rollback and expiry (High-impact)

- **Role / milestone / stream:** **EX** (subject order; executed and evidenced by EX) for milestone **NEXT**; stream **S10** (freshly opened after `S09` was retired with closed `UNO-HOST-01B`; unique). **Order revision 1**; stream `record_revision` 1; **attempt 1 of 3**. **The receiving assignment is separate:** this order routes first to **independent REV for readiness review only** (a *review* assignment, not EX or deployment authority). Local workspace alias `UNO-PERSISTENT` (exact private root only in the private Owner dispatch); canonical report slot `.docs/execution-report.md`.
- **Risk class / delegation (D1–D4 or full route):** **High-impact** — a live deployment on a paid third-party platform (Railway), a temporary public network exposure, real expenditure inside the Hobby plan, and an exposure gate that decides what a public origin may serve. `AGENTS.md` classifies release/deployment, security posture and paid services as High-impact. **Full route, zero delegation (`delegation: null`); `D1`–`D4` are unavailable and none is invoked; no gate is combined.**
- **Route:** EP order (this publication) → **independent REV readiness** (readiness only) → **MCA/Owner EX authority** confirming the High-impact class, the recorded G08 reassessment, the exposure mode and the exact source → **EX staging execution** → **independent REV acceptance** → **independent AUD assurance** (the plan assigns AUD to `UNO-HOST-01C`) → **MCA closure and G11 retirement** of this order and `S10`. **No product ref moves under the default (`E-A`) exposure mode.** Only if the Owner selects the optional `E-B` mode does an additional bounded product change (`C0`) exist, which then needs its own independent REV acceptance, a **separate** MCA/Owner integration authority per target (`main`, then `origin/template/neutral`) and REV confirmation before closure. Integration ≠ deployment ≠ acceptance ≠ audit ≠ closure ≠ release (G10).
- **Authority decision / status:** **No EX, deployment, exposure or spend authority exists from this publication.** This order is **submitted for independent REV readiness** (`S10` `record_revision` 1, `gate: readiness`, `status: submitted-for-readiness`, `actor: REV`). The Owner's written staging authority is recorded but is **not** an EX assignment: `seaop/communication` `d7159d5daa393f77ac74d4539ee7a9ad753e1677:.docs/execution-report.md` (MCA closure of `UNO-HOST-01B`, `S09` `record_revision` 17 — *"Owner written authority 2026-12-27 19:03 UTC+8: UNO-HOST-01C Railway Hobby staging, Singapore if available, USD 5 total monthly ceiling including subscription, public temporary Railway URL with indexing prevented, expiry 2027-01-03 19:03 UTC+8, one replica, no database or volume, minimum practical resource limits within budget. No production DNS, Vercel access or transmitting providers. Forward-only directive binding. G08 reassessment required before activation. EP to prepare bounded staging order … No deployment execution authority from this closure alone."*). Implementation ≠ verification ≠ acceptance (G10); nothing may be provisioned, deployed, exposed, torn down or deleted until independent REV accepts readiness **and** a separate MCA/Owner decision grants explicit EX authority naming this order revision, the exact source SHA, the exposure mode and the cost ceiling.
- **Combined gates this order or decision may carry (each named):**
  - **REV readiness (next):** grants or withholds **readiness only**; withholds EX authority, deployment, exposure, acceptance, integration, closure, AUD, release and spend.
  - **MCA/Owner EX authority:** confirms **High-impact class**, records the **G08 reassessment**, selects **exposure mode `E-A` (default) or `E-B` (optional, adds `C0`)**, names the exact source, and grants or withholds **EX staging authority** including the recorded destructive teardown at expiry. Withholds acceptance, integration and release.
  - **REV acceptance:** grants or withholds **acceptance of the staged evidence only** (`D3` unavailable).
  - **AUD:** independent assurance of the staging evidence; grants nothing operational.
  - **MCA closure / G11:** after REV acceptance and AUD disposition; retires this order and `S10` once evidence is reachable.
  - **Withheld everywhere in this order:** product-ref integration, release/sealing, Vercel activation/access/retirement, production DNS or TLS change, credentials or secrets, database/volume/bucket, additional replicas or regions, cloud agents/sandboxes, paid runners, CI/workflow change, branch/stash/worktree deletion, and every reserved Owner decision.
- **Required model capability / provider + tag / cloud authority / phase:** EX `deepseek-v4.1-flash` (qualified Ollama Cloud default), single pass per attempt. Independent REV and AUD use a different qualified family from EX (recommended `glm-5.4:cloud` or Owner-selected). No silent provider fallback and no unapproved expenditure.
- **Objective / purpose:** execute execution-plan §7 C and ADR-005's Railway Website (Server mode) profile as a **bounded, evidenced staging rehearsal of the exact accepted `main` revision**, with every Owner limit enforceable before the first deployment, and with the provider-independent product unchanged. The rehearsal proves, on Railway: build/toolchain resolution, start on an injected `PORT` bound to `0.0.0.0`, readiness-gated startup, public network posture, the frozen OFF trust posture, restart without local writes, failed-startup containment, revision rollback, cost containment and expiry teardown. It also records the **G08 reassessment** (§3) that the Owner requires before activation.

## 1. Pinned repository inputs (no external document-store references)

- **Accepted source (the only deployment subject under `E-A`):** `main` = `origin/main` = `wo/main-next` = **`c2b6d0c1cc8f247d3dca9b43422742a6a40941e1`**, tree **`650ecf2324bbfee47e83c8fb1f84d6334eabe411`**, single parent `5f867db6db8190c9beaa4bd01d9e9ecbdc897039`, **611** tracked paths, hosted two-host run **`52089534272`** green (36/36 steps on `ubuntu-24.04` and `windows-2025`, `run_attempt: 1`). Integrated `origin/template/neutral` = `6698e3bf1d30ade9af0f17f9d45b3e1f1cd3218b` (tree `3f73a92121952df9d389e808cb8f0ab30435e950`) is **not** deployed and not touched by this order.
- **Closure and authority:** `d7159d5daa393f77ac74d4539ee7a9ad753e1677:.docs/execution-report.md` (MCA closure of `UNO-HOST-01B`, `S09` `record_revision` 17, Owner staging authority quoted in the authority line above); REV integration confirmation `22467c2a1e71a608b72540b451b7473166631bb6:.docs/execution-report.md` (`S09` rr16); EX integration readback `8669c8f021968e4cf593f90c21ad2e9aed006d4e:.docs/execution-report.md`; REV candidate acceptance `40e22e2b74707684aca24d77b342299712002a33`; EX candidate submission `ecf134d97619dfc3dff5f4d29a28b33615c32823`; `UNO-HOST-01A` closure `41265774de6f17c5f806b618e61058027e0d7973`; `UNO-M05-04` closure `53bacfd196f44a4fde7eed98c385889426c02e0b`.
- **Binding product documentation (at `c2b6d0c1…`):** `docs/operations/hosting.md` §1–§6 (portability baseline, generic Node runbook, **Railway Website — Server mode profile**, optional Vercel fallback, complete variable inventory, operator exit/rollback); `OPERATIONS.md`; `deployment/uno.config.json` (site address map, all `https://uno-starter.example`); `deployment/uno.deploy.json` = `{"version": 1, "canonical": "https://uno.provelopment.com"}` (applies only to a hosted statement, and is overridden by `UNO_CANONICAL_ORIGIN`); `next.config.ts` (`UNO_DEPLOYMENT_INPUTS`, `UNO_MEDIA_ZONE_INPUTS`, the single `/brand/:path*` `beforeFiles` rewrite); `scripts/verify-u07-function-inputs.mjs` (trace-containment gate; no-arg mode enforces the four invariants over the emitted `.next/server/**/*.nft.json`).
- **Framework and plans:** `AGENTS.md`; `.seaop/roles/ex.md`; `.seaop/procedures/ex.md`; `.seaop/roles/rev.md`; `.seaop/procedures/rev.md`; `.seaop/roles/aud.md`; `.seaop/procedures/aud.md`; `.seaop/skills/git-github/SKILL.md`; `.seaop/skills/verification/SKILL.md`; `.seaop/skills/software-engineering/SKILL.md`; `.seaop/skills/model-allocation/SKILL.md`; `.seaop/skills/cline-mcp/SKILL.md`; `.seaop/schemas/stream.schema.json`; `.docs/plan.md`; `.docs/execution-plan.md` (**revision 32** at this publication); `.docs/project.md`; `.docs/architecture.md`; ADR-005 `4294cf4da448c04c2c7c0586ee05135c60fa7636:.docs/01-architecture/adrs/ADR-005-portable-hosting.md`.

## 2. Railway read-only preflight (observed at planning time, 2026-12-27; no provisioning)

Performed by EP with the authenticated Railway CLI **`railway 5.91.2`** and the Railway MCP **read-only** tools from this workspace. No project, service, variable, domain, deployment, limit or account setting was created or changed; no compute was started; no spend was incurred.

| Item | Observed value |
| --- | --- |
| Identity | `Sean Moore` (`development@provelopment.com`), user `ace2f4a0-bc02-4f8c-b712-d45eb5fe7ada`, `REGISTERED` |
| CLI / auth | `railway 5.91.2`; `railway whoami` = the same account (session live at planning time) |
| Workspace | `provelopment's Projects` = `0c432ee7-f399-4552-a84d-2b8b16cf880a` (personal) |
| Plan / period | **hobby**; billing period **2026-12-27T10:25:35Z → 2027-01-27T10:25:35Z**; plan fee **$5.00** paid; usage so far **$0.00**; credits $0.00; **usage limit: none**; agent limit hard $5.00 |
| Published rates | `$20`/vCPU-month = `$0.000463`/vCPU/min; `$10`/GB-month = `$0.000231`/GB/min; egress `$0.05`/GB; **Hobby includes $5 of resource usage** |
| Regions | Singapore is offered (`southeast-asia` CLI alias / `asia-southeast1` region id) |
| Project inventory | `list-projects` returned `chic-acceptance` `519df84d-ed09-4fe7-979f-da29c9a24504` (created `2026-12-27T10:26:28Z`), `protective-mercy` `5bcf18bf-0e57-414b-8cac-2e9172413374`, `truthful-education` `1f33a910-a398-44cd-b69b-82398b56bc58`; the workspace reports `0 project(s)` and a read-only status lookup on `chic-acceptance` answered **`Project not found`** — **the listing is not a reliable inventory** |
| Capability limits found | Public networking offers generated and custom domains only: **no custom response headers, no per-domain authentication, no noindex control**. `railway ssh` executes commands inside the container; `railway scale` sets region/replica counts; `railway usage limit set --target workspace --hard` sets the enforceable compute ceiling. Per-service **resource limits, healthcheck path, builder, build/start command and sleep mode are not exposed by this CLI version** (dashboard/API only) |

**Consequence.** The exposure control, the exact service configuration and the money stop are stated explicitly below, because the platform cannot be told to emit `noindex`, the minimum-resource and healthcheck settings need one dashboard step, and the only enforceable money stop is a workspace **hard usage limit**.

## 3. G08 reassessment (recorded; the Owner requires it before activation)

- **Class before this step:** **public / no active deployment** (Vercel suspended; zero hosting calls; zero spend).
- **Effects this order introduces:** a **paid** platform (Railway Hobby, already subscribed and paid for the current billing period), a **temporary public deployment** with a generated `*.up.railway.app` origin, real per-second resource expenditure inside the included $5 usage credit, and a destructive teardown at expiry. **No** production DNS record, **no** TLS/domain change, **no** Vercel access, **no** credential or secret creation, **no** database, volume or bucket, **no** transmitting provider, **no** change to `.github/workflows/**` or any product path, and **no** push-triggered deployment (the service is uploaded with `railway up` from a verified temporary clone, so no GitHub ref is connected to a deployment trigger).
- **Class for the rehearsal:** **public / deployment (temporary staging)** — the "public/deployed" class applies for the lifetime of the staging project. Required controls, all in this order: explicit Owner authority (recorded), a cost-conscious deployment gate (§7), an enforced money stop (§7 `C1`), isolation from free GitHub CI and from production (§3, §8), a **proven** exposure control before any exposure (§5), recorded deployment identity and redacted logs (§9), and teardown at expiry (§8).
- **Class after verified teardown:** returns to **public / no active deployment**; the post-teardown readback is evidence (`C17`).
- **Known non-application:** free public GitHub CI continues unchanged and is **not** a deployment channel; no paid runner, cloud agent, sandbox or template is used; the Railway MCP is **read-only** for EP and is **not** used by EX for any write (G03).

## 4. Environment and service design (exact)

| Setting | Required value | Owner of the setting |
| --- | --- | --- |
| Workspace | `provelopment's Projects` `0c432ee7-f399-4552-a84d-2b8b16cf880a` (Hobby) | observed |
| Project | **new**, name exactly **`uno-staging`**, in the workspace above; project ID recorded | EX (`railway init`) |
| Environment | **`staging`** (never a `production`-named environment) | EX (`railway environment new staging`) |
| Service | **one** service, name exactly **`uno-staging`**; no database, no volume, no bucket, no cron, no second service | EX |
| Region / replicas | **`southeast-asia` = 1 replica**, no other region (`railway scale southeast-asia=1`) | EX |
| Resource limits | **0.25 vCPU / 0.5 GB per replica** — the minimum practical pair; if the platform rejects `0.25` vCPU, use the lowest accepted value ≥ 0.25 and record it | **Owner** (dashboard; CLI 5.91.2 cannot set limits) |
| Builder | **RAILPACK** (no `Dockerfile`, no `railway.json`, no `railway.toml` anywhere) | **Owner** (dashboard) |
| Build command | `pnpm build && node scripts/verify-u07-function-inputs.mjs` — the trace gate runs inside the platform build, before any deployment resource is spent | **Owner** (dashboard) |
| Start command | `pnpm exec next start -H 0.0.0.0` (IPv4 all-interfaces on the platform-injected `PORT`) | **Owner** (dashboard) |
| Healthcheck | path **`/api/uno-ready` only**, timeout **120 s**; never `/` or a business route | **Owner** (dashboard) |
| Restart policy | platform default; if a retry count is offered, max **3**; no cron and no in-process scheduler | **Owner** (dashboard) |
| App sleeping | **off** during the rehearsal (cold starts would confound startup evidence); an optional cost lever only after all criteria pass | **Owner** (dashboard) |
| Volume / database / bucket | **none**; `railway volume list` empty and `railway service list` showing exactly one service | EX (verification) |

**Why this shape.** It is the smallest configuration that still exercises a real platform: one region (Singapore, the Owner's choice), one replica, no stateful service, no persistent volume, a readiness-gated start, and an in-build trace gate so a delivery-input regression fails the **build** rather than the rehearsal. The 0.25 vCPU / 0.5 GB pair is the least resource that can start a Next.js 16 production server and answer the readiness endpoint; the accepted fallback and the actual figure are recorded either way.

## 5. Exposure control — indexing prevention (the binding constraint)

**The finding that shapes this section.** On the accepted revision, `UNO_CANONICAL_ORIGIN` decides which origin the published Pages bind to (`src/config/uno-deploy-origin.ts`, `src/config/uno-serving.ts`), and a bound Site serves its published **public** Pages with `robots: index, follow` and a `/robots.txt` that answers `User-agent: * / Allow: / / Sitemap: …` (`src/app/robots.txt/route.ts`, `src/app/(site)/[...segments]/page.tsx`, `src/core/efs/uno-discovery-policy.ts`). There is **no** environment switch, no declaration field and no platform control that makes a bound public Page non-indexable: Railway exposes generated and custom domains only, with **no custom response headers and no per-domain authentication**, and only `/api/*` and the 404/refusal surfaces carry `noindex` today. **"A public URL that serves the product" and "indexing prevented" are therefore in direct tension on `c2b6d0c1…`.**

Two bounded modes satisfy the Owner's limits. **The Owner selects one at the MCA/Owner authority decision**; this order is complete and satisfiable under either, and every criterion below is written for `E-A` with its `E-B` variant named.

### `E-A` — sealed public origin (**default; no product change; recommended**)

- `UNO_CANONICAL_ORIGIN` is set to an **explicit non-production staging origin that is not the Railway domain and is never created in DNS** — proposed `https://staging.uno.prodevelopment.com` (a valid `https://` origin, no credentials, no path; the Owner may name another). No DNS record is added and the name does not resolve.
- Because the Railway host is **not** a declared binding, the public origin serves **no published Page**: `/`, `/en-001` and every Site/demo path answer `404` (the global not-found document carries `<meta name="robots" content="noindex, nofollow">`), `/robots.txt` and `/sitemap.xml` answer `404` (the discovery gate does not hold for an unbound authority), and the only `200` is `/api/uno-ready` (`x-robots-tag: noindex, nofollow`, `no-store`). **No indexable document is reachable on the public origin — indexing is prevented by construction, not by a promise.**
- Product fidelity (route, redirect, canonical, media, preference `POST`, the frozen OFF `403` matrix) is rehearsed **inside the running container** with `railway ssh` and `curl -H 'Host: staging.uno.prodevelopment.com' http://127.0.0.1:$PORT/…` — the same process, port and build, with a truthful non-production canonical. Public-edge checks cover TLS, routing, readiness, health `503`, the `404` surfaces and response headers.
- **Recorded limitation:** there is no browser-rendered Page check **over the public origin**; public Page rendering belongs to `UNO-HOST-01D`/`01E`. The accepted browser/delivery evidence for this exact commit (`c2b6d0c1…`, HOST-01B `C12`/`C13`) is reusable and is **not** re-run.

### `E-B` — public Page rehearsal with an in-product exclusion (**optional; adds `C0`; needs the Owner to authorise the one product change**)

- Deploy with `UNO_CANONICAL_ORIGIN=https://<generated>.up.railway.app` so the public origin serves Pages, and add **one** bounded, **default-off**, **build-time** crawler exclusion: in `next.config.ts`, when `UNO_DEPLOYMENT_NOINDEX === '1'` at build time, emit `X-Robots-Tag: noindex, nofollow` for `/:path*`; builds without the flag are behaviourally unchanged, so production and CI are unaffected.
- `C0` touches a `P1` path (`next.config.ts`), so it carries its own neutral propagation (`origin/template/neutral`, `P1` parity), its own independent REV acceptance and a **separate** MCA/Owner integration authority per target. It is the only way to rehearse public **page and browser** rendering without accepting indexation risk.
- Under `E-B`, `C0` completes and is accepted **before** the deployment that exposes Pages, and `C9`/`C10` are read in their `E-B` form.

**Binding rule for both modes:** if the chosen mode's exclusion proof fails at any point (`E-A`: a published Page reachable publicly, or `/robots.txt` answering `200`; `E-B`: the header absent on any public response), EX **deletes the public domain immediately**, stops and reports under §10. Indexation is never "accepted for a short window".

## 6. Runtime and build variables (names, scope, value class — never secret values)

| Variable | Phase / scope | Required | Rule |
| --- | --- | --- | --- |
| `UNO_HOSTED` | runtime, service | **`1`** | Hosted safety marker; refuses local verification seams; does **not** select an origin |
| `UNO_CANONICAL_ORIGIN` | runtime, service | **`https://staging.uno.prodevelopment.com`** (`E-A`) **or** `https://<generated>.up.railway.app` (`E-B`) | `https` origin, no credentials, no path; invalid value fails closed (`503 readiness:origin-invalid`) |
| `UNO_DEPLOYMENT_NOINDEX` | **build-time only**, service | **unset** (`E-A`) / `1` (`E-B`) | Opt-in crawler exclusion; must remain unset for any production build |
| `PORT` | runtime, platform | **platform-injected** | Never set by EX; the start command binds `0.0.0.0` and the app reads `PORT` |
| `UNO_TRUST_FORWARDED_HEADERS` | runtime | **must stay unset** | Railway ingress overwrite is not documented and proven here, so the instance stays in the **default-distrust** posture and answers the fail-closed `403` matrix. Trust is never set merely to obtain `409` |
| `UNO_DEMO_ANALYTICS`, `UNO_CONTACT_*`, `UNO_ANALYTICS_*`, `RESEND_API_KEY` | runtime | **must stay unset** | Every transmitting integration OFF; no mail provider, no analytics forwarder, no secret |
| `VERCEL`, `VERCEL_ENV`, `VERCEL_PROJECT_PRODUCTION_URL` | runtime | **must stay unset** | Never simulate a Vercel platform fact on Railway |
| `UNO_VERIFICATION_EXTENSIONS`, `UNO_VERIFICATION_DISABLED` | build-time | **must stay unset** | Verification composition must not enter a hosted build |

Evidence: `railway variable list --service uno-staging --environment staging --json` (names and presence only; no value is printed in the report) plus the behavioural probes in `C10`/`C11`.

## 7. Cost containment (enforceable, in order of application)

1. **`C1` — the money stop is armed before anything is created:** `railway usage limit set --target workspace --workspace 0c432ee7-f399-4552-a84d-2b8b16cf880a --hard 5.00 --json`, then `railway usage limit status --workspace 0c432ee7-… --json` must read **hard $5.00**. Railway's documented behaviour is that reaching a hard limit takes all workloads offline, so the bill cannot exceed the **$5.00** subscription: Hobby includes $5.00 of usage, and usage is capped at exactly that. A soft alert at **$3.00** may be added if the API accepts both figures.
2. **One replica, one region, no state:** `railway scale southeast-asia=1`; no database, volume or bucket; no cron; no second service.
3. **Minimum practical limits:** 0.25 vCPU / 0.5 GB (Owner dashboard, §4). Estimated usage at that pair: `0.25 × $0.000463 + 0.5 × $0.000231 = $0.00023125/min` → **$0.0139/h → $0.333/day → ≈ $2.33 for 7 days of continuous runtime**; build ≈ 5–10 min plus egress ≤ 1 GB (`≤ $0.05`) keeps the expected total **well under $2.60**, against a $5.00 ceiling.
4. **Short lifetime, two stops:** stop compute at the end of the rehearsal (`railway down`), and **delete** the project at expiry (§8). The hard limit is the backstop, not the plan.
5. **No other billable feature:** no sandboxes, cloud agents, templates, paid runners, object storage, VMs, volumes or extra environments.
6. **Evidence:** `railway usage --workspace 0c432ee7-… --json` before the first deploy, after teardown, and at expiry; the report states usage to the cent and asserts `≤ $5.00`.

## 8. Execution sequence — exact commands (EX, Railway CLI 5.91.2, `staging` environment)

All commands run from the authorised workspace with `TEMP`/`TMP` set inside `.temp/uno-host-01c/` (G05); the run directory is removed at the end. `P` = the project ID returned by `railway init`; `S` = `uno-staging`; `W` = `0c432ee7-f399-4552-a84d-2b8b16cf880a`.

**P0 — read-only preflight (no act).**
`railway whoami --json`; `railway usage --workspace W --json`; `railway list --json`. **Stop** if the identity is not the Owner account, the plan is not `hobby`, the ceiling/period differ from §2, or a project named exactly `uno-staging` already exists (§10).

**P1 — arm the money stop before anything is created.**
`railway usage limit set --target workspace --workspace W --hard 5.00 --json` → `railway usage limit status --workspace W --json` must read `hard 5.00` (`C1`).

**P2 — project, environment, service, posture.**
`railway init --name uno-staging --workspace W --json` (record `P`) → `railway environment new staging --json` → `railway add --service uno-staging --json` → `railway scale southeast-asia=1 --service S --environment staging --project P --json` → `railway service list --environment staging --project P --json` (**exactly one**) → `railway volume list --environment staging --project P --json` (**empty**) → `railway variable set UNO_HOSTED=1 --service S --environment staging --project P --skip-deploys --json` → `railway variable set UNO_CANONICAL_ORIGIN=https://staging.uno.prodevelopment.com --service S --environment staging --project P --skip-deploys --json` (`E-A`; under `E-B` set `UNO_DEPLOYMENT_NOINDEX=1` and the Railway origin instead, after `C0`). **The Owner dashboard step (§4) is completed before P3** — builder, build/start command, healthcheck `/api/uno-ready` 120 s, limits 0.25 vCPU / 0.5 GB, sleeping off. EX verifies the settings by readback (`railway service status --json`, deployment readback) and records them; if a setting is wrong, **stop** before deploying (`C4`).

**P3 — exact source, verified before upload.**
Clone the accepted commit into `.temp/uno-host-01c/src` and prove: `git rev-parse HEAD` = `c2b6d0c1cc8f247d3dca9b43422742a6a40941e1`; `git rev-parse HEAD^{tree}` = `650ecf2324bbfee47e83c8fb1f84d6334eabe411`; `git rev-list --parents -n1 HEAD` shows the single parent `5f867db6…`; `git status --porcelain` empty; tracked-file count = **611**. Any mismatch is a stop (§10).

**P4 — deploy and prove the build.**
`railway up . --service S --environment staging --project P --ci --message "UNO-HOST-01C r1 staging c2b6d0c1cc8f247d3dca9b43422742a6a40941e1" --json` (from the verified clone). Capture build logs: Node **26.x** and pnpm **11.6.0** resolved from `package.json`/lockfile (no version injected), `pnpm build` green, `node scripts/verify-u07-function-inputs.mjs` green. `railway deployment list --service S --environment staging --project P --json` must show a `SUCCESS` deployment; record its **deployment ID**, created/updated timestamps and the source SHA.

**P5 — public origin and exposure proof (`E-A`).**
`railway domain --service S --environment staging --project P --json` (record the generated host; rename via `railway domain update <domain> --domain uno-staging --json` only if the generated label is unusable). Then prove the sealed posture with `curl -sS -D- https://<domain>/…` for `/api/uno-ready` (`200`, `x-robots-tag: noindex, nofollow`, `cache-control: no-store`), `/api/uno-health` (`503`, `x-robots-tag`), `/robots.txt` (`404`), `/sitemap.xml` (`404`), `/` and `/en-001` (`404`, body carries `<meta name="robots" content="noindex, nofollow">`), `/.docs/…` and `/deployment/…` (`404`), `/brand/uno-logo.svg` (record status, `content-security-policy`, `nosniff`). **Any published Page reachable publicly, or `/robots.txt` answering `200`, means the exposure gate failed → delete the domain now and stop.**

**P6 — product fidelity inside the container (`E-A`).**
`railway ssh --project P --service S --environment staging -- sh -lc "…"` running `curl -sS -D- -H 'Host: staging.uno.prodevelopment.com' http://127.0.0.1:$PORT/…` for: `/` (`200`, canonical `https://staging.uno.prodevelopment.com/`), `/en-001`, a demo prefix (`/demo-1/…`), a declared alias redirect (`3xx` to its canonical), `/uno-media/…`, `/brand/…` (mediated), `/uno-theme/…` and `/uno-language/…` `POST` (`303/3xx`, `x-robots-tag: noindex, nofollow`), and the **default-distrust OFF matrix**: `POST /api/contact` with a same-origin `Origin` → `403 contact:origin-refused`; without `Origin` → `403 contact:publication-unproven`; `POST /api/analytics` with `Origin` → `403`; without → `503`; empty bodies where documented. **No `2xx` and no `409` is expected in this posture, and trust is never enabled to obtain one.** Record that no provider call occurs.

**P7 — restart.**
`railway restart --service S --environment staging --project P --yes --json`; wait for the same deployment to be healthy; `GET /api/uno-ready` = `200`; record stop→ready duration and that the process rebound on the injected `PORT` with no reliance on local writes.

**P8 — failed-startup containment.**
`railway variable set UNO_CANONICAL_ORIGIN=http://staging.uno.prodevelopment.com --service S --environment staging --project P --json` (deliberately invalid scheme) → the new deployment's healthcheck must fail with `503 {"status":"not-ready","reason":"readiness:origin-invalid"}` and the platform must **not** replace the healthy deployment (the live deployment's `/api/uno-ready` stays `200`); record the failed deployment ID and its healthcheck output. Restore `https://staging.uno.prodevelopment.com` → deploy → `200` (`C13`).

**P9 — revision rollback.**
EX deploys a second successful build and records both deployment IDs; the **Owner** then redeploys the earlier successful deployment from the dashboard (CLI 5.91.2 cannot address an arbitrary prior deployment). EX records before/after deployment IDs, readiness on each and the elapsed time (`C14`). An accepted equivalent, if the Owner prefers no dashboard act: stop the service (`railway down --service S --environment staging --project P --yes`), redeploy from source and re-verify readiness, recorded as a rebuild-based rollback.

**P10 — stop and tear down (end of rehearsal and at expiry).**
`railway domain delete <domain> --service S --environment staging --project P --yes --json` → `railway down --service S --environment staging --project P --yes --json` (compute stops) → `railway delete --project P --yes --json` (project deletion; destructive, authorised by the Owner's expiry limit) → `railway list --json` proves `uno-staging` absent → `railway usage --workspace W --json` records final usage. **Hard expiry `2027-01-03T11:03Z` (`2027-01-03 19:03` UTC+8):** the project must not exist after that moment; teardown at the end of the rehearsal is preferred. Remove `.temp/uno-host-01c/`.

## 9. Acceptance criteria (observable IDs)

| ID | Criterion | Evidence form |
| --- | --- | --- |
| `C1` | Money stop armed **before** any resource exists: workspace hard usage limit `$5.00`, verified by status readback | `railway usage limit status --json` |
| `C2` | Identity, workspace, plan, billing period and starting usage match §2; no `uno-staging` project pre-existed | `whoami --json`, `usage --json`, `list --json` |
| `C3` | Exactly one project (`uno-staging`), one environment (`staging`), one service, **one replica in `southeast-asia`**, zero volumes, zero databases, zero buckets | `service list --json`, `volume list --json`, `status --json` |
| `C4` | Service configuration is exactly §4 (RAILPACK; build `pnpm build && node scripts/verify-u07-function-inputs.mjs`; start `pnpm exec next start -H 0.0.0.0`; healthcheck `/api/uno-ready` 120 s; limits 0.25 vCPU / 0.5 GB; sleeping off) | readback + Owner confirmation |
| `C5` | Deployed source is exactly `c2b6d0c1…` / tree `650ecf23…` / parent `5f867db6…` / 611 tracked; deployment ID and message recorded | `git` readback + `deployment list --json` |
| `C6` | Toolchain resolved from the repository: Node **26.x**, pnpm **11.6.0**, no version injected; build green; trace gate green | build logs |
| `C7` | Startup is readiness-gated: deployment `SUCCESS` only after `/api/uno-ready` = `200 {"status":"ready"}` | deployment readback + curl |
| `C8` | Public origin answers the sealed posture: readiness `200` (`noindex`, `no-store`), health `503` (`noindex`), `/robots.txt` `404`, `/sitemap.xml` `404`, `/` and `/en-001` `404` with `noindex` meta, `/.docs/…` and `/deployment/…` `404`; **no published Page publicly reachable** | curl transcripts (`E-A`) |
| `C9` | Product fidelity over HTTP: canonical, alias redirect, media, preference `POST` (`noindex`), brand mediation, demo prefix — all as expected for this commit | in-container curl (`E-A`) / public curl (`E-B`) |
| `C10` | Frozen OFF contract in the **default-distrust** posture: contact `403 contact:origin-refused` (with `Origin`) and `403 contact:publication-unproven` (without); analytics `403` (with) / `503` (without); no `2xx`, no `409`, zero transmission | in-container curl |
| `C11` | All transmitting/provider variables unset; `UNO_TRUST_FORWARDED_HEADERS` unset; no secrets created; no Vercel platform fact simulated | `variable list --json` + behaviour |
| `C12` | Restart: the same deployment returns to readiness `200`, rebound on the injected `PORT`, no local writes required; duration recorded | `restart --json` + curl |
| `C13` | Failed-startup containment: an invalid origin yields `503 readiness:origin-invalid`, the deployment fails healthcheck, the healthy deployment keeps serving, and restoration returns `200` | deployment list + curl |
| `C14` | Rollback rehearsed and timed (dashboard redeploy of the prior deployment, or the recorded rebuild-based equivalent); readiness after rollback `200` | deployment IDs + timings |
| `C15` | Cost: final usage ≤ **$5.00**; usage before/after recorded; no other billable resource used | `usage --json` |
| `C16` | Containment: no product ref moved (`E-A`), no CI run triggered, no workflow/lockfile/deployment/public path changed, no Vercel/DNS/TLS/credential act, no other project touched, no secret printed | refs, Actions list, `git status` |
| `C17` | Teardown: domain deleted, compute stopped, project deleted, `uno-staging` absent, final usage recorded, **before 2027-01-03T11:03Z** | `list --json`, `usage --json` |
| `C18` | Report published to `seaop/communication` via local Git with deployment ID, source SHA, redacted logs, timings, usage, exposure proofs and this order's `S10` state; run scratch removed | report + state readback |

## 10. Stop conditions (binding)

1. **Authority/preflight mismatch:** identity ≠ Owner account, plan ≠ `hobby`, billing period/ceiling ≠ §2, or a project named exactly `uno-staging` already exists (including any pre-existing `chic-acceptance`/`protective-mercy`/`truthful-education` project being repurposed) → stop; never delete or alter another project.
2. **Money stop unavailable:** the hard usage limit cannot be set or verified → stop before creating anything.
3. **Toolchain or trace gate:** Node ≠ 26.x, pnpm ≠ 11.6.0, build failure, or a `verify-u07-function-inputs` failure → stop; never inject a Node version, add a `Dockerfile`, or relax the gate to make the build pass.
4. **Exposure gate:** any published Page reachable on the public origin (`E-A`), `/robots.txt` answering `200` (`E-A`), or a missing `X-Robots-Tag` (`E-B`) → delete the public domain immediately and stop.
5. **Boundary breach:** any transmitting provider enabled or transmitting, any secret, any database/volume/bucket, more than one replica, a non-Singapore region, or any resource outside §4/§7 → stop, tear down, report.
6. **Cost:** approaching the ceiling, a hard-limit trip, or any unbudgeted billable resource → stop, tear down, report.
7. **Source drift:** the clone's HEAD/tree/parent/inventory differs from `C5`, or a variable/domain was changed outside the recorded sequence → stop and reconcile.
8. **Credential or session loss:** the CLI session expires mid-run → stop and report the exact point; re-authentication is an Owner action and EX never creates a credential.

## 11. Manual Owner actions (genuinely required)

1. **Select the exposure mode** `E-A` (default) or `E-B` in the MCA/Owner EX-authority decision, and confirm the staging canonical host (proposed `https://staging.uno.prodevelopment.com`; no DNS record is created either way). `E-B` additionally authorises `C0`, the one product change.
2. **Apply the service settings the CLI cannot set** (§4): builder `RAILPACK`; build command `pnpm build && node scripts/verify-u07-function-inputs.mjs`; start command `pnpm exec next start -H 0.0.0.0`; healthcheck `/api/uno-ready` at 120 s; resource limits 0.25 vCPU / 0.5 GB; sleeping off. One dashboard sitting, before `P3`.
3. **Perform the dashboard revision-rollback click** in `P9` (or authorise the rebuild-based equivalent).
4. **Re-authenticate the Railway CLI** only if the session expires; no token is created, stored or disclosed.
5. **Nothing else:** no DNS, no Vercel, no certificate, no credential, no database, no CI change. Teardown and project deletion are executable by EX under this order once authorised.

## 12. Evidence, reporting and reuse

- **Recorded per criterion:** exact commands, timestamps (UTC and UTC+8), deployment IDs, generated domain, source SHA/tree, redacted build/deploy logs, HTTP transcripts (status, `content-type`, `cache-control`, `x-robots-tag`, canonical link, `robots` meta), restart/rollback durations, `usage --json` figures, and the post-teardown absence proof.
- **Redaction:** no Railway token, no account secret, no `Authorization` header, and no variable value beyond the non-secret literals in §6; the report carries names, presence and behaviour, never credentials.
- **Reused evidence (not re-run):** product-level correctness for the deployed commit is already independently accepted and hosted-verified on **identical** commit/tree SHAs — HOST-01B acceptance `40e22e2b…`, submission `ecf134d9…`, hosted run `52089534272`, `P1`/Form A parity and the `C12`/`C13` delivery/packaging evidence. This order verifies the **platform**, not the product, so no local two-host matrix, no repackaging and no duplicate unit suite is re-run.
- **Report:** `.docs/execution-report.md` on `seaop/communication`, ending with the Owner progress report; `S10` advanced with the outcome; next handoff to REV (acceptance) or AUD, or to EP/MCA on a stop.

## 13. Route

- **Success:** EX publishes the staging evidence and routes to **independent REV acceptance** (staging evidence only), then **AUD**, then **MCA closure** with `S10` retirement. Under `E-A` no product ref has moved; under `E-B` the `C0` candidate follows its own acceptance and integration route before closure.
- **Stop:** EX preserves the checkpoint (evidence, IDs, usage), tears down according to §10 and routes to **EP** with the failed criterion, cause, options and the resume gate; **MCA** decides design/class questions and **Owner** decides the reserved exposure-mode and cost questions.
- **Rework:** a corrected attempt increments the attempt number on the same objective (3 maximum) and never resets by renaming.