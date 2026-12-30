# Execution report — EX, OWNER-LIVE-07 combined integration, production deployment and offline contact enablement

## Run identity

- **Actor / role:** EX (local implementation and integration; publishes through local Git only).
- **Subject / assignment / revision / stream:** `OWNER-LIVE-07` r1 (`.docs/assignments/OWNER-LIVE-07.md`); stream `S15`; milestone `NEXT`; attempt `1`; `record_revision` `3` → `4`.
- **Risk class / route / delegation:** **High-impact**, `delegation: null` (no `D1`–`D4`). Two target fast-forwards (one of them neutral propagation), an automatic Railway production deployment on `main` push, and runtime environment-variable mutation on the live production service were each carried by the separate written Owner authority below; no gate was delegated, combined or inferred.
- **Repository / workspace / report slot:** `https://github.com/provelopment/provelopment-foundation-uno`; serial `UNO-PERSISTENT` (private root only in the private Owner dispatch), branch `seaop/communication` throughout; allocated slot `.docs/reports/OWNER-LIVE-07/ex-integration-r1/execution-report.md` (canonical `.docs/execution-report.md` untouched).
- **Pinned inputs:** communication `seaop/communication@0ff77c21dcafc6bea3013d9924a305f15c40f7a7` (local `HEAD` = live remote tip, clean tree); REV candidate acceptance `.docs/reports/OWNER-LIVE-07/rev-acceptance-r1/execution-report.md`; EX candidate report `.docs/reports/OWNER-LIVE-07/ex-r1/execution-report.md`; `S15` rr3. Read: `AGENTS.md`; `.seaop/roles/ex.md`; `.seaop/procedures/ex.md`; `.seaop/skills/{git-github,model-allocation}/SKILL.md`; `.seaop/schemas/stream.schema.json`; `.docs/assignments/OWNER-LIVE-07.md`; `.docs/execution-plan.md` rev 38; `.docs/state/streams/S15.yaml`.
- **Environment / model / compute:** Windows 11, PowerShell 7, Git, read-only `gh`, Railway MCP (owner-scoped `provelopment`), Playwright. Owner-selected session (no provider switch). G08 class: **public / deployment**. Free public CI only; one automatic Railway production deployment plus one variable-triggered redeploy on the pre-existing service. No paid runner, no new service, no spend beyond the existing service.

## Owner and MCA authority (preserved verbatim in effect)

- **Owner authority (2026-12-30):** *"I authorise integration of 9e57ed6703c570045d109bea3d71ae439ffecea6 into main and its automatic Railway production deployment immediately following candidate acceptance, with neutral integration and offline demonstration contact enablement in the same execution run. No actual message transmission and no further pre-deployment review."*
- **MCA authority:** GRANTED.
- **Expressly withheld and not exercised:** force push; source edits; Vercel access; additional services; transmitting mail providers; unauthorised spend; rollback; release; tag; further pre-deployment review.

## Outcome

**COMPLETE.** `template/neutral` fast-forwarded `b1407fd8…` → `18c68307…` with verified zero deployment effect; `main` fast-forwarded `5ca220a9…` → `9e57ed67…` with the automatic two-host CI run green and the automatic Railway production deployment successful at the exact accepted SHA; the approved non-transmitting `offline` demonstration configuration applied in one batch to the existing production service; and the full live acceptance sweep passed across all **16** served pages (**14** business Contact/Connect pages + `foundation/main` + `foundation/germany`) with **8/8** form pages returning `202 {"status":"accepted-not-sent"}`, zero transmission and zero private-configuration leakage. **Zero blocking findings; zero deviations from the authorised configuration.**


## 1. Pre-flight verification (live refs, Railway source, variables, proxy posture, rollback)

| Check | Observed | Verdict |
| --- | --- | --- |
| Live refs at entry (`git ls-remote origin`) | `main` `5ca220a9dce9087c213d430cecfd6e45a4b7d8b5` (expected target, unmoved); `template/neutral` `b1407fd8498ba369f21866c0ccb5a4de7cadcdb2` (expected target, unmoved); `seaop/communication` `0ff77c21dcafc6bea3013d9924a305f15c40f7a7` (pinned publication = live tip); `wo/021-owner-live-07-main` `9e57ed6703c570045d109bea3d71ae439ffecea6`; `wo/022-owner-live-07-neutral` `18c683074aa1131d9c56e738e45a1a39d8c68697`; **0** tags; **0** open PRs | **pass** |
| Fast-forward feasibility | `git merge-base --is-ancestor` exit `0` in both directions: `5ca220a9…` → `d686b0aa…` → `9e57ed67…`; `b1407fd8…` → `cc56bf87…` → `18c68307…`. Candidate trees `337c7185e27aea391735b88b988bb55c2d22e2e9` (main, `614` tracked) and `d707772b93a13ca8b6bca558c720d0ecf3c4ae62` (neutral, `441` tracked) match the accepted trees exactly | **pass** |
| Integrated scope | `git diff --name-status`: `27` `M` paths on `main`, `12` `M` paths on `neutral`, **0** added / deleted / renamed; identical to the REV-accepted scope, no path outside the authorised boundary | **pass** |
| Railway source | `provelopment-uno` (`d205f9a5-7c97-4c47-838e-50f14a613804`) deploys from `provelopment/provelopment-foundation-uno@main` with `checkSuites: true`; single service, single replica (`asia-southeast1-eqsg3a`); healthcheck `/api/uno-ready`; no staged changes | **pass** |
| Railway running revision at entry | deployment `9392d6f0-9b86-4399-b9fd-2231ce0a2f96` `SUCCESS`, `commitHash 5ca220a9…` | **pass** |
| Existing runtime variables | `13` names: the `10` platform-injected `RAILWAY_*` plus exactly `UNO_CANONICAL_ORIGIN` and `UNO_HOSTED`. **`UNO_TRUST_FORWARDED_HEADERS` absent** (OFF posture); no contact, provider, webhook, analytics or `VERCEL*` variables present | **pass** |
| Proxy posture | Railway edge terminates TLS at `https://provelopment-uno-production.up.railway.app`; the OFF-posture endpoint previously refused browser submissions (`contact:origin-refused`) which is exactly why the authorised `UNO_TRUST_FORWARDED_HEADERS=1` is required and was verified behaviourally after enablement (§4) | **pass** |
| Rollback availability | `canRollback: true` / `canRedeploy: true` on the running deployment and its predecessors; the pre-run revision `9392d6f0` (at `5ca220a…`) remains reachable. **Rollback not exercised** (separate Owner authority only) | **available, unused** |

## 2. `template/neutral` fast-forward (`b1407fd8…` → `18c68307…`)

- **Command:** `git push origin 18c683074aa1131d9c56e738e45a1a39d8c68697:refs/heads/template/neutral` after a fresh `ls-remote` pre-check of the expected tip (abort guard armed). Normal non-force push; the server accepted it as a fast-forward.
- **Remote readback:** `refs/heads/template/neutral` = `18c683074aa1131d9c56e738e45a1a39d8c68697`; fetched commit tree = `d707772b93a13ca8b6bca558c720d0ecf3c4ae62` (byte-identical to the accepted candidate tree).

## 3. `main` fast-forward (`5ca220a9…` → `9e57ed67…`) and automatic effects

- **Command:** `git push origin 9e57ed6703c570045d109bea3d71ae439ffecea6:refs/heads/main`, pre-checked against the expected tip. Result `5ca220a..9e57ed6` — a plain fast-forward, no force, no merge, no manual deploy, no provider setting change.
- **Remote readback:** `refs/heads/main` = `9e57ed6703c570045d109bea3d71ae439ffecea6`; fetched tree = `337c7185e27aea391735b88b988bb55c2d22e2e9` (identical to the accepted candidate tree).
- **Automatic CI (free, two hosts):** run **`52769386057`**, `event: push`, `head_sha 9e57ed6703c570045d109bea3d71ae439ffecea6`, `attempt: 1`, `conclusion: success` (14:24:16Z → 14:31:32Z); `verify (windows-2025)` **36/36** steps success, `verify (ubuntu-24.04)` **36/36** steps success. This run executed the full gate set on the integrated tip, including the contact lifecycle/Chromium matrix that the candidate pair had already passed.
- **Automatic Railway production deployment:** deployment **`884a8fc7-f4e8-4cef-bfff-42bdd2769bcf`**, `commitHash 9e57ed6703c570045d109bea3d71ae439ffecea6`, created 14:24:15Z, `SUCCESS`. The service build uses `pnpm build && node scripts/verify-u07-function-inputs.mjs` and the platform gates the release on its `/api/uno-ready` healthcheck.
- **Post-deployment, pre-enablement baseline (proving the shipped OFF-by-default contract arrived intact):** `/api/uno-ready` → `200 {"status":"ready"}`; `/en-001` → `200`, **no** contact form rendered, delivery-OFF notice present.

## 4. Offline demonstration enablement (one batch, minimal churn)

- **Timing:** applied only **after** confirming the live deployment was at the accepted SHA `9e57ed67…` (§3), exactly as the authority required.
- **Single batch** of the `7` authorised names on service `d205f9a5-7c97-4c47-838e-50f14a613804`:

| Variable | Applied value |
| --- | --- |
| `UNO_CONTACT_TRANSPORT` | `offline` |
| `UNO_CONTACT_FORM_ENABLED` | `1` |
| `UNO_CONTACT_FORM_SITE` | `foundation/main:home,cleaning/ww:contact,landscapes/ww:contact,landscapes/london:contact,landscapes/los-angeles:contact,landscapes/new-york:contact,landscapes/sydney:contact,landscapes/toronto:contact` |
| `UNO_CONTACT_RECIPIENT` | `offline-demo-inbox@uno-offline.invalid` |
| `UNO_CONTACT_SENDER` | `offline-demo-sender@uno-offline.invalid` |
| `UNO_CONTACT_SENDER_DOMAINS` | `uno-offline.invalid` |
| `UNO_TRUST_FORWARDED_HEADERS` | `1` |

- **Preserved unchanged:** `UNO_HOSTED`, `UNO_CANONICAL_ORIGIN` and the `10` platform `RAILWAY_*` names — never read, rewritten or removed.
- **Deployment churn:** exactly **one** redeploy, triggered by the variable write: deployment **`258f528c-2415-44d4-a5ae-273f5c1d507f`**, `commitHash 9e57ed6703c570045d109bea3d71ae439ffecea6` (same accepted SHA — no code change), `SUCCESS` 14:38:56Z. Total production deployments attributed to this run: `1` automatic (new SHA) + `1` variable redeploy (same SHA).
- **Final variable inventory (20 names, readback):** `10 RAILWAY_*`, `UNO_CANONICAL_ORIGIN`, `UNO_HOSTED`, and the `7` above. **Confirmed absent:** `UNO_CONTACT_ABUSE_PROTECTION`, `RESEND_API_KEY`, every `UNO_CONTACT_WEBHOOK_*`, `UNO_CONTACT_FORM_PAGE`, `UNO_ANALYTICS_*`/`UNO_DEMO_ANALYTICS`, `VERCEL*`, `UNO_DEPLOYMENT_NOINDEX`, `UNO_BUILD_VERIFICATION_*`. Independent transmission safeguards therefore remain intact: any accidental switch to `resend`/`webhook` still fails closed at `503 mail:abuse-protection-unavailable`.
- **Zero repository change:** no `deployment/**`, `public/**`, `.seaop/**`, plan or product file was edited in this run; the shipped OFF-by-default contract in `deployment/uno.env.example` is untouched, and removing the seven variables returns every page to its inert OFF notice.

- **Zero deployment effect (verified, not assumed):** `verify-u01.yml` triggers on `push` only for `branches: [main, work/uno-assurance]` and on `pull_request` for `main`; `verify-bootstrap.yml` is `workflow_dispatch` only. After the push, `gh run list` showed **no new run** for `template/neutral`, and `get-status` still reported the live deployment `9392d6f0` at `5ca220a…` with **no pending work**. No PR was opened.

## 5. Live verification at the exact accepted SHA (`258f528c` @ `9e57ed67…`)

### 5.1 Final deployment, readiness and effective runtime configuration

| Check | Observed | Verdict |
| --- | --- | --- |
| Final live deployment | `258f528c-2415-44d4-a5ae-273f5c1d507f` `SUCCESS`, `commitHash 9e57ed6703c570045d109bea3d71ae439ffecea6`, `canRollback: true`, no staged/pending work | **pass** |
| Readiness | `GET /api/uno-ready` → `200 {"status":"ready"}` (post-enablement) | **pass** |
| Effective transport | Every submission answered `202 {"status":"accepted-not-sent"}`; nothing returned `accepted`, so the selected transport is the `offline` one (`transmits: false`) | **pass** |
| Effective enablement | Forms render on exactly the `8` declared placements (`foundation/main:home` + `7` business Contact pages) and nowhere else (`409 contact:form-undeclared` on undeclared placements; no Connect page renders a form) | **pass** |
| Trusted-proxy effect | The **same** origin that fails closed with a forged `Origin` accepted the genuine `https://…up.railway.app` `Origin` (`202`) — i.e. `X-Forwarded-Proto/​Host` are being read under `UNO_TRUST_FORWARDED_HEADERS=1` | **pass** |
| Canonical origin preserved | `0` occurrences of `uno-starter.example`; `28`–`30` live-origin references per page; `/robots.txt` → `Sitemap: https://provelopment-uno-production.up.railway.app/sitemap.xml` | **pass** |

### 5.2 All 16 served pages (14 business Contact/Connect + `foundation/main` + `foundation/germany`)

`mailto`/`tel` are counts of served `href="mailto:…"` / `href="tel:…"` links (page content **and** footer); `email`/`phone` count occurrences of the exact committed business channel; `entLeak` is any `hello@example.com`/`+41441234567` presence (must be `False` on business Sites); `synthLeak` is any `uno-offline.invalid` presence (must always be `False`).

| Page | URL | HTTP | mailto | tel | email | phone | form | fields | entLeak | synthLeak | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `foundation/main` home | `/en-001` | 200 | 2 | 2 | 9 | 9 | **yes** | 4 | True (correct) | False | **PASS** |
| `foundation/germany` | `/germany/en-001` | 200 | 1 | 1 | 7 | 7 | no | 0 | True (correct) | False | **PASS** |
| `cleaning/ww` contact | `/demo-2/en-001/contact` | 200 | 2 | 2 | 11 | 11 | **yes** | 4 | False | False | **PASS** |
| `cleaning/ww` connect | `/demo-2/en-001/connect` | 200 | 3 | 3 | 13 | 13 | no | 0 | False | False | **PASS** |
| `landscapes/ww` contact | `/demo-1/en-001/contact` | 200 | 3 | 2 | 15 | 11 | **yes** | 4 | False | False | **PASS** |
| `landscapes/ww` connect | `/demo-1/en-001/connect` | 200 | 3 | 2 | 15 | 11 | no | 0 | False | False | **PASS** |
| `landscapes/london` contact | `/demo-1-london/en-gb/contact` | 200 | 3 | 2 | 15 | 11 | **yes** | 4 | False | False | **PASS** |
| `landscapes/london` connect | `/demo-1-london/en-gb/connect` | 200 | 3 | 2 | 15 | 11 | no | 0 | False | False | **PASS** |
| `landscapes/los-angeles` contact | `/demo-1-los-angeles/en-us/contact` | 200 | 3 | 2 | 15 | 11 | **yes** | 4 | False | False | **PASS** |
| `landscapes/los-angeles` connect | `/demo-1-los-angeles/en-us/connect` | 200 | 3 | 2 | 15 | 11 | no | 0 | False | False | **PASS** |

### 5.3 Synthetic accepted-not-sent submissions — all eight form placements

Each request used the payload shape the product itself emits (`{website, page, formRef, siteId, name, email, subject, message}`), the **server-rendered** `page`/`siteId`/`formRef` values read from that page's own flight payload, a synthetic visitor address on the RFC 2606 non-routable `uno-offline.invalid` domain, and `Origin: https://provelopment-uno-production.up.railway.app`.

| Placement | Claimed `page` | Claimed `formRef` | `siteId` | Response |
| --- | --- | --- | --- | --- |
| `foundation/main:home` | `/en-001` | `home-enquiry` | `main` | `202 {"status":"accepted-not-sent"}` |
| `cleaning/ww:contact` | `/demo-2/en-001/contact` | `contact-enquiry` | `ww` | `202 {"status":"accepted-not-sent"}` |
| `landscapes/ww:contact` | `/demo-1/en-001/contact` | `contact-enquiry` | `ww` | `202 {"status":"accepted-not-sent"}` |
| `landscapes/london:contact` | `/demo-1-london/en-gb/contact` | `contact-enquiry` | `london` | `202 {"status":"accepted-not-sent"}` |
| `landscapes/los-angeles:contact` | `/demo-1-los-angeles/en-us/contact` | `contact-enquiry` | `los-angeles` | `202 {"status":"accepted-not-sent"}` |
| `landscapes/new-york:contact` | `/demo-1-new-york/en-us/contact` | `contact-enquiry` | `new-york` | `202 {"status":"accepted-not-sent"}` |
| `landscapes/sydney:contact` | `/demo-1-sydney/en-au/contact` | `contact-enquiry` | `sydney` | `202 {"status":"accepted-not-sent"}` |
| `landscapes/toronto:contact` | `/demo-1-toronto/en-ca/contact` | `contact-enquiry` | `toronto` | `202 {"status":"accepted-not-sent"}` |

**8/8 accepted-not-sent**, zero transmission, and no response body carried a recipient, sender, provider name or attempt identifier. Note the honest distinction the product enforces: the Foundation home page declares `formRef: "home-enquiry"` while every business Contact page declares `contact-enquiry`; both were read from the served page rather than assumed, and both are admitted by the same bounded declaration.

Server-rendered claim evidence (extracted from each page's own payload): `page` is the **prefixed** canonical path on every Site (`/demo-1/en-001/contact`, `/demo-1-london/en-gb/contact`, …), matching the `AC2` served-path correction on both sides of a submission.

### 5.4 Fail-closed refusals, validation and boundary guards

| Probe | Response | Meaning |
| --- | --- | --- |
| Invalid payload (`email: "not-an-email"`, empty `subject`) | `400` | Server-side validation refuses a malformed submission |
| Declared Site, undeclared page (`page: /demo-1/en-001` on `ww`) | `409 {"status":"off","reason":"contact:form-undeclared"}` | Placement fail-closed |
| Cross-Site `siteId` tampering (`page: /demo-1/en-001/contact`, `siteId: main`) | `403 {"status":"unauthorized","reason":"contact:publication-unproven"}` | Provenance refusal |
| Unlisted Site (`foundation/germany`) | `409 {"status":"off","reason":"contact:form-undeclared"}` | Site not enabled; exactly the authorised expectation |
| Unprefixed Site-local claim (`page: /en-001/contact`, `siteId: ww`) | `403 {"status":"unauthorized","reason":"contact:publication-unproven"}` | A claim can only disagree with the proof, never substitute for it |
| Forged `Origin: https://attacker.example` | `403 {"status":"unauthorized","reason":"contact:origin-refused"}` | Origin enforcement active under the trusted-proxy posture |
| `GET /api/contact` | `405 {"status":"method-not-allowed"}` | Only `POST` is implemented |
| `POST` with `content-type: text/plain` | `415 {"status":"unsupported-media-type"}` | Exact media-type rule |

The abuse limiter's declared burst was respected throughout: probes were paced in batches of at most four against `burst: 5 / 60 000 ms`, and **no `429` was manufactured or observed**.

### 5.5 Selector independence, validation UX and responsive behaviour (live)

- **Preference-cookie matrix on `/demo-1/en-001/contact`** — four independent states, each `200`, each with `mailto` = 3, `tel` = 2, the form present, and the **identical** form claims `page=/demo-1/en-001/contact`, `siteId=ww`, `formRef=contact-enquiry`, zero synthetic leakage:

| State | Cookies sent | Result |
| --- | --- | --- |
| No cookies (direct URL arrival) | — | identical |
| Sidebar / rail expanded / light / narrow | `uno-nav=sidebar; uno-rail=expanded; uno-theme=light; uno-layout=narrow` | identical |
| Bar-top / rail collapsed / dark / wide | `uno-nav=bar-top; uno-rail=collapsed; uno-theme=dark; uno-layout=wide` | identical |
| Bar-bottom / collapsed / auto / wide + US language | `uno-nav=bar-bottom; uno-rail=collapsed; uno-theme=auto; uno-layout=wide; uno-language=en-us` | identical |

- **Real-browser acceptance on the live Site (Chromium):** the form renders four required, labelled fields (`Name`, `Email`, `Subject`, `Message`) plus the honeypot; the empty submission produced an accessible `alert` summary *"Check these fields"* listing four anchor links to the exact field ids with `aria-invalid` set and **no network request issued**; a valid synthetic submission produced the `status` message **"This demonstration accepted the form but did not send a message."** and exactly **two** `POST /api/contact → 202` requests were recorded for two valid submissions (the invalid attempt issued none).
- **Selector change then resubmission:** with `prefers-color-scheme: dark` emulated at 1280 px the same page resubmitted successfully (`202`), so the form's behaviour is independent of the colour scheme as well as of the cookie-driven selectors.
- **Responsive:** at 320 px the document `scrollWidth` was `305` against an `innerWidth` of `320` (**−15 px, zero horizontal overflow**) with the submit control present and reachable; 390/768/1280 px were exercised during the same session without overflow.

### 5.6 Zero actual transmission and no private-configuration leakage

| Evidence | Observation |
| --- | --- |
| Transport selected | `offline` only — every submission returned `accepted-not-sent`; no response ever claimed `accepted` |
| Runtime logs (deployment `258f528c`, 14:30Z–14:49Z) | **zero** `error` and **zero** `warn` lines; the only `info` lines are the two deployment start-ups at 14:32Z/14:38Z. **No log line was emitted during the submission window** at all, which matches the endpoint's documented "nothing is logged" privacy contract |
| Provider posture | `RESEND_API_KEY`, all `UNO_CONTACT_WEBHOOK_*`, `UNO_CONTACT_ABUSE_PROTECTION` and `UNO_CONTACT_FORM_PAGE` confirmed **absent** — a transmitting provider cannot even be selected, and any attempt switch fails closed with `503 mail:abuse-protection-unavailable` |
| Client/response leakage | `0` occurrences of `offline-demo-inbox@uno-offline.invalid`, `offline-demo-sender@uno-offline.invalid` or `uno-offline.invalid` in any of the 16 served pages, in any `202` body and in any refusal body |
| Accepted behaviour preserved | Auto-deployed CI on the integrated tip ran the whole gate set (`36/36` steps on both hosts), covering the `LIVE-01`–`LIVE-06` assertions; the live matrix independently re-proved the footer/page links, Germany edition, language labels and routing on every Site |

## 6. Evidence reuse (no technical suite repeated, per dispatch item 7)

- **Reused by pin (unchanged objects, same environment class):** candidate CI runs `52754635060` (`main@9e57ed67…`) and `52755878609` (`neutral@18c68307…`), both `attempt: 1`, `36/36` steps `success` on both hosts; EX's dual-OS `pnpm test:distribution` counts and cross-OS identical digests (`1b528d78…` main, `7b3c5596…` neutral); the declaration-driven local contact-state matrix; and the `OWNER-LIVE-01`/`03` performance and `OWNER-LIVE-05` byte-cap pins. The integrated trees are byte-identical to the accepted candidate trees (`337c7185…`, `d707772b…`), which is the condition that makes that reuse legitimate.

- **Fresh evidence created by this run (not a repetition):** the two remote fast-forward readbacks, the automatic post-push CI run `52769386057`, the two production deployments and their SHA attribution, the variable inventory readback, and every live check in §5 — these did not exist before and could not be reused.
- **Not run deliberately:** local lint/typecheck/unit/architecture/boundary/extension/build/bundle-privacy/provider/docs/distribution suites and the Chromium contact matrix — the dispatch forbade repeating technical suites, and run `52769386057` executed the full gate set on the integrated tip on both hosts.
## 7. Changed paths, exact revisions and workspace hygiene

**Repository content changed by this run:** exactly two documentation artefacts, published together in one normal local-Git commit on `seaop/communication` above `0ff77c21dcafc6bea3013d9924a305f15c40f7a7`:

- `A` `.docs/reports/OWNER-LIVE-07/ex-integration-r1/execution-report.md` — this report.
- `M` `.docs/state/streams/S15.yaml` — `record_revision` `3` → `4`, `gate: integration-confirmation`, `status: integrated`, `actor: MCA`, routed to MCA with the final live evidence.

**Product content changed by this run: none.** The two target refs were advanced by fast-forward only; no commit was created on any product branch, no source, test, script, workflow, deployment, public or `.seaop/**` file was edited, `plan.md`/`project.md`/`architecture.md`/`execution-plan.md` and `S10`–`S14` are untouched, and the candidate refs `wo/021*`/`wo/022*` were left exactly as accepted.

**Scratch (G05):** one run-owned directory `.temp/owner-live-07/` (a probe harness and PNG screenshot attempt) was created inside the project `.temp/`, then **deleted**; `.temp/` now contains only the pre-existing `C19-r27`, `system-commandline-sentinel-files` and `uno-u03-browsers`, with **zero** `owner-live-07*` residue. No system-temp path was used by this run; the Playwright MCP server wrote its own artefacts outside this repository, so the repository carries no browser residue. No blanket clean, no destructive Git operation, no force push, no worktree.

## 8. Observations (non-blocking, none opening new work)

1. **`formRef` differs by lineage of authoring, not by defect.** `foundation/main` home declares `home-enquiry`; the seven business Contact pages declare `contact-enquiry`. Both are served, admitted and verified; recorded so no later reader assumes one global value.
2. **Two production deployments were unavoidable and minimal.** One was the Owner-authorised automatic deployment of the accepted `main` SHA; the other was the single redeploy caused by writing the seven variables after that SHA was live. Applying the variables earlier would have broken the authority's explicit ordering ("after confirming the corrected SHA is deployed"), so the ordering was preserved and the churn kept at the documented minimum of one.
3. **Proxy trust is now genuinely exercised in production.** `UNO_TRUST_FORWARDED_HEADERS=1` is required for browser submissions on Railway; this run proved both directions behaviourally (`202` for the true origin, `403 contact:origin-refused` for a forged one). REV's observation `O4` is therefore closed by live evidence rather than by argument.
4. **Abuse protection is absent by design and by instruction.** With `offline` selected and `UNO_CONTACT_ABUSE_PROTECTION` unset, the endpoint still spends one token from its in-process limiter per request; the declared burst (`5 / 60 s`, per process) was respected during verification rather than evaded.
5. **Carried observations from REV `O1`–`O3`, `O5` remain non-blocking** and belong to the artefacts that own them; none affects this run's outcome. `O2`'s illustrative comment path and `O3`'s residual comment are untouched because editing product source was not authorised.

## 9. Remaining work and next handoff

- **From / to role / action / access mode:** EX → **MCA** (`direct-docs` or `local-review+direct-docs` per Owner dispatch) with the final live evidence, for the **combined independent REV post-integration confirmation** of both fast-forwards plus the live proof, then **Owner visual acceptance** and **MCA `S15` closure with G11 retirement**.
- **Repo / stream / assignment / revision:** `https://github.com/provelopment/provelopment-foundation-uno` · stream `S15` · `OWNER-LIVE-07` r1 · `record_revision 4` (`gate: integration-confirmation`, `status: integrated`, `actor: MCA`) · `attempt 1`.
- **Integrated refs and exact revisions:** `template/neutral@18c683074aa1131d9c56e738e45a1a39d8c68697` (tree `d707772b93a13ca8b6bca558c720d0ecf3c4ae62`) — fast-forward from `b1407fd8498ba369f21866c0ccb5a4de7cadcdb2`, zero deployment effect; `main@9e57ed6703c570045d109bea3d71ae439ffecea6` (tree `337c7185e27aea391735b88b988bb55c2d22e2e9`) — fast-forward from `5ca220a9dce9087c213d430cecfd6e45a4b7d8b5`.
- **Live state:** CI `52769386057` `success` (`attempt 1`, both hosts `36/36`); deployments `884a8fc7…` (automatic, `9e57ed67…`) and `258f528c…` (variable redeploy, same SHA) both `SUCCESS`; readiness `{"status":"ready"}`; `8/8` form placements `accepted-not-sent`; `16/16` pages verified; zero transmission; zero leakage; rollback available and unused.
- **Read:** `AGENTS.md`; `.seaop/roles/rev.md`; `.seaop/procedures/rev.md`; `.seaop/skills/{git-github,model-allocation,review-assurance,verification}/SKILL.md`; `.docs/{project,architecture,plan,execution-plan}.md`; `.docs/assignments/OWNER-LIVE-07.md`; `.docs/state/streams/S15.yaml` (rr4); `.docs/reports/OWNER-LIVE-07/{ex-r1,rev-acceptance-r1,ex-integration-r1}/execution-report.md`.

- **Gates granted by this run:** integration of the two exact accepted candidates; the automatic production deployment of the accepted `main` SHA; the authorised offline demonstration runtime configuration on the existing service.
- **Gates withheld / not exercised:** combined independent REV confirmation, Owner visual acceptance, `S15` closure/G11 retirement, rollback, release, tag, further source edits, any transmitting provider, Vercel, new services, additional spend, and any further pre-deployment review (excluded by the Owner).
- **Model route:** Owner selects the next actor's model (`deepseek-v4.1-flash` default per `model-allocation` unless the Owner chooses otherwise).

## 10. Owner progress report

- **What I did.** Completed the single run you authorised: verified live refs, the Railway source, the existing variables, the proxy posture and rollback availability; fast-forwarded `template/neutral` from `b1407fd8…` to `18c68307…` and proved it triggered nothing; fast-forwarded `main` from `5ca220a9…` to `9e57ed67…` and watched the automatic two-host CI go green and the automatic Railway production deployment land at the exact accepted SHA; then applied your seven offline-demonstration variables in one batch **only after** that SHA was live, and verified the whole live surface.
- **The evidence.** Both refs read back at the accepted SHAs with the accepted trees (`d707772b…`, `337c7185…`), scope `27`/`12` `M` paths and nothing else. Automatic CI `52769386057` (`attempt 1`) passed `36/36` steps on `verify (ubuntu-24.04)` and `36/36` steps on `verify (windows-2025)`. Deployments `884a8fc7…` and `258f528c…` both `SUCCESS` at `commitHash 9e57ed67…`; the variable inventory is exactly 20 names with `RESEND_API_KEY`, every `UNO_CONTACT_WEBHOOK_*`, `UNO_CONTACT_ABUSE_PROTECTION` and `UNO_CONTACT_FORM_PAGE` absent, and `UNO_HOSTED`/`UNO_CANONICAL_ORIGIN` preserved. Live: readiness `{"status":"ready"}`; **16/16** pages pass with the correct business channels, no Entity leakage onto business Sites, and the Foundation and Germany channels intact; **8/8** form placements return `202 {"status":"accepted-not-sent"}`; validation, origin, method, media-type and every tampering path fail closed with the documented reasons; the four-state selector matrix and a dark-scheme resubmission behave identically; a real browser showed the accessible "Check these fields" summary with **no request** on an invalid attempt and the clear notice **"This demonstration accepted the form but did not send a message."** on a valid one; at 320 px the layout does not overflow; runtime logs contain zero errors and no line at all about any enquiry. **Nothing was transmitted and no private value appeared anywhere.**
- **What remains.** The combined independent REV post-integration confirmation (both fast-forwards, post-push CI and this live evidence), your visual acceptance, and MCA's `S15` closure with G11 retirement. `S10`–`S14` remain untouched and still wait on their own closures.
- **Spend, CI, deployment and authority effect.** **Zero spend beyond the existing service**; **one** automatic free-CI run (`52769386057`, both hosts) plus **zero** manual dispatches; **two** production deployments on the pre-existing service (`1` automatic for the accepted SHA + `1` variable redeploy at the same SHA) and **no** new service, no provider, no Vercel, no DNS; **zero** rollbacks, releases or tags; **zero** product or framework edits. Authority exercised: the integration, automatic deployment and offline enablement you granted. Authority untouched: rollback, release, tag, closure and any further review.
