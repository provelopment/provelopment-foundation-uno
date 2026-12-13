---
id: M-02
title: Presentation & Shared Navigation Completion
gate: Gate 2
status: Active
owner: MCA-Tier1
baseline_commit: c44e29c8cc113a233d1e79d5fc6d42304dbb31ce
gate1_signoff_audit: AUD-M01-gate1 (820f522c5fc59c964eee4d081be4bb1828addcf7)
production_baseline: e050c1a15f60b10476bd3b1f55c5f23e7da3a24d
---

# Milestone M-02 — Presentation & Shared Navigation Completion

## Objective

Verify, harden, and complete Foundation Uno's shared Site switching, composition-independent header/tagline/heading geometry, and reference-quality demo presentation (matching or exceeding the pinned Web-1 reference `cf7596ff` / `demo-1.provelopment.com` and Foundation `fa599973`) exclusively through generic shared platform components/CSS and valid authored `deployment/` content, culminating in Gate 2 audit sign-off and qualified live Vercel review by the Owner.

## Technical Baseline Entering M-02 (`c44e29c8` vs. `origin/main` `e050c1a1`)

Commits `b433f575`, `e6c20ef`, and `c44e29c8` on `work/uno-assurance` already introduced 24 modified/added paths over `e050c1a1`:

- **Shared Platform & Docs (11 paths):** `src/application/plan-uno-site-switch.ts`, `src/core/i18n/uno-dictionary.ts` (`UNO_DICTIONARY_OPTIONAL_KEYS` with `site.label`), `src/config/uno-serving.ts` (`planUnoServingSiteSwitch`, `planUnoServingSiteDirectory`), `src/components/uno-site-shell.tsx` (two-region header + native `<details>` switcher + persistent bottom `bar`), `src/app/(site)/[...segments]/site-shell.tsx`, `src/app/(site)/[...segments]/page.tsx` (`.uno-page-head`), `src/app/(demo)/page.tsx` (dynamic Website Directory), `src/app/globals.css`, `scripts/uno-i18n-migration.mjs`, `docs/architecture/connect-shell.md`, and `OPERATIONS.md`.
- **Authored Demo Configuration & Home Content (13 paths):** `deployment/site.config.json`, `deployment/i18n/{en-001,en-au,en-ca,en-gb,en-us}.json`, and the 7 rebuilt business Home JSON files (`cleaning-ww-home`, `landscapes-ww-home`, and 5 regional Landscaping Homes).

### Identified Baseline Gaps Requiring Bounded Work Orders

1. **Missing direct unit tests for new core/application contracts:** `planUnoSiteSwitch` (`src/application/plan-uno-site-switch.ts`) and optional dictionary keys (`UNO_DICTIONARY_OPTIONAL_KEYS` in `src/core/i18n/uno-dictionary.ts`) were added with zero dedicated unit tests.
2. **Unexecuted real-browser geometry & responsive verification:** The prior candidate (`96f601b5`) had no browser transport connected, so CSS cascade, mobile/desktop header wrapping, `<details>` switcher dropdown clipping/z-index, persistent bottom bar scroll/footer clearance (`--uno-bar-reserve`), and `bar` <-> `sidebar` (`compact`/`expanded`) H1/tagline stability were never measured in an actual rendered browser.
3. **Serving-time Site-switch cost & hosted origin check:** `planUnoServingSiteSwitch` currently plans up to two candidate destinations (same-route + Home fallback) per sibling Site on render; its memoised behaviour and canonical origin formatting (`uno.deploy.json` vs. fallback authority) must be verified under realistic multi-Site HTTP serving.
4. **Unreviewed non-Home demo page families:** Only the 7 business Home pages were updated in `b433f575` (removing regional Home essays in the process); secondary page families (`offerings`, offering details, `portfolio`, project details, `about`, `service-area`, `testimonials`, `faqs`, `contact`, plus Foundation `main` and `germany`) have not yet been inspected in a real browser for visual cohesion and shared module rhythm.

## Authorised Remaining Work-Order Decomposition (`M-02` Burn-Down)

> Closed & archived into `.docs/02-work-orders/archive/`: `WO-LTW-000` (`REV-000-r0`), `WO-STD-001` (`REV-001-r0`).

| Planned ID | Class | Target Scope Boundary | Core Deliverable |
| --- | --- | --- | --- |
| `WO-LTW-002a` | Lightweight (EP pre-authorised per §5.1) | `scripts/verify-u01-http.mjs`, `.docs/03-execution/reports/EXEC-002a-r*.md` | Reconcile `scripts/verify-u01-http.mjs:369-373` (`F-1` escalation ruling in `ADR-002` §5): verify every absolute `http(s)://` link on `GET /` is either one of the 2 `SOURCE_URL` repository anchors or a declared canonical Site Home URL derived generically from `manifest.json` + `uno.config.json` + `site.config.json` (zero hardcoded Site count; refuses arbitrary external URLs; compatible with 9-Site demo and 1-Site neutral starter). |
| `WO-STD-002` | Standard (`Escalated` -> ready to merge & close) | `src/app/globals.css`, `docs/architecture/connect-shell.md`, `.docs/03-execution/reports/EXEC-002-r0.md` | Verified clean at `ff165a7b73a961864d3f52a3df4c73358c6ed600` (`REV-002-r0.md`); once `WO-LTW-002a` merges and restores `pnpm test:http` to exit `0`, `REV` merges `wo/002-browser-geometry-and-shared-shell-verification`, re-runs `pnpm build` + `pnpm test:http`, and archives `WO-STD-002` as `Closed` (`REV-002-r1.md`). |
| `WO-STD-003` | Standard | `deployment/efs/content/**`, `deployment/site.config.json`, `deployment/i18n/**` | Rendered inspection and authored JSON/presentation refinement across representative non-Home page families (Offerings, Portfolio, Detail pages, About, Service Area, Testimonials, FAQs, Contact, Foundation Main/Germany, and regional Home local-context balance) using existing modules and owned media only. |
| `WO-STD-004` | Standard | Verification-only / report & branch readiness (or bounded residual defect fix if uncovered by full HTTP/Playwright gates) | Full local verification (`lint`, `typecheck`, `test`, `build`, `test:bootstrap`, `test:architecture`, `test:boundaries`, `test:docs`, `test:http`, `test:extension`, `test:contact`, `test:contact:states`, `test:bundle:privacy`, `verify-u07-function-inputs.mjs`) confirming clean Gate 2 audit readiness. |

## Strict Constraints ([ADR-002](../../01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md))

- Never add per-Site, per-Facet, or per-Page CSS selectors, hardcoded demo identifiers (`cleaning`, `landscapes`, `london`, etc.), or bespoke business templates in `src/**`.
- Never reintroduce Hub/Spoke constructs, fixed Site-count ceilings, client-side header/navigation hydration boundaries, or crawlers/GET links that mutate preference cookies.
- Never write "tests on tests" or deterministic demo-content acceptance gates.
- Keep all transmitting integrations OFF.

## Acceptance Criteria (Gate 2)

1. Seamless Site switching across all 9 configured demo Sites and from the `(demo)` introduction directory with zero client-side layout flashing, current Site marked (`aria-current`), safe Home/locale fallback, and automatic omission on single-Site installations or locales omitting optional `site.label`.
2. Zero header box, brand/logo, or tagline jumping/rewrapping and zero unexpected `.uno-page-head` displacement when toggling `bar` <-> `sidebar` (`compact`/`expanded`) across desktop and mobile viewports.
3. Zero bespoke per-Site CSS overrides or hardcoded entity/demo branching anywhere in `src/**` (verified by diff and boundary checks).
4. Zero regressions across One-Entity EFS isolation, hexagonal boundaries, unit suites, HTTP serving, contact lifecycle, and module extension gates.
5. Independent Auditor (`AUD — Tier 1`) issues a `PASS` Gate 2 Audit Report (`.docs/05-audits/reports/AUD-M02-gate2.md`), MCA signs off Stage 7, and qualified `main`/Vercel publication is reviewed live on `uno.provelopment.com` by the Owner prior to M-03 closure.
