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

## Authorised Work-Order Decomposition (Stage 2 Execution Planning — EP Tier 2)

| Planned ID | Class | Target Scope Boundary | Core Deliverable |
| --- | --- | --- | --- |
| `WO-LTW-000` | Lightweight | `.docs/templates/review-report-template.md`, `.docs/operating-procedure.md`, `scripts/verify-bootstrap.mjs`, `tests/bootstrap.test.mjs`, `scripts/verify-u06-distribution.mjs` | Non-blocking Gate 1 routine maintenance (`AUD-M01-03..06`): add Stage 3/5 review states & `class`/`status` frontmatter to `review-report-template.md`, harmonise illustrative examples in `.docs/operating-procedure.md`, tighten `.docs*` prefix check & deduplicate `OBSOLETE_README_CLAIMS` in `verify-bootstrap.mjs`, and add `".working-trees"` symmetry in `verify-u06-distribution.mjs:1873`. |
| `WO-STD-001` | Standard | `tests/unit/**` (read-only against `src/application/plan-uno-site-switch.ts`, `src/core/i18n/uno-dictionary.ts`) | Direct behavioural unit tests for `planUnoSiteSwitch` (single-site, unproven-current, malformed URL/label filtering, duplicate site keys, authored ordering, >64 unbounded scaling) and `UNO_DICTIONARY_OPTIONAL_KEYS` (`site.label` present, omitted, malformed). Zero meta-tests. |
| `WO-STD-002` | Standard | `src/app/globals.css`, `src/components/uno-site-shell.tsx`, `src/app/(site)/[...segments]/**`, `src/app/(demo)/page.tsx`, `src/config/uno-serving.ts`, `docs/architecture/connect-shell.md` | Real-browser Playwright/Chromium inspection across desktop (`1440x900`, `1280x800`) and mobile (`390x844`, `360x800`), `bar` and `sidebar` (`compact`/`expanded`), `light`/`dark`, zoom/keyboard focus, and multi-Site origin switching; minimal generic shared CSS/shell/serving corrections for any reproduced geometry jump, overflow, clipping, or render-cost defect. |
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
