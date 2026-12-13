---
id: ADR-002
title: Shared Presentation Completion and Neutral Template Synchronisation Invariants
status: Accepted
date: 2026-12-12
author: MCA-Tier1
baseline_commit: c44e29c8cc113a233d1e79d5fc6d42304dbb31ce
neutral_baseline_commit: 106d54ef8ed3315432265e8892ad12d235d43d25
---

# ADR-002: Shared Presentation Completion and Neutral Template Synchronisation Invariants

## Context

Owner live review of `uno.provelopment.com` (`e050c1a1`) held repository sealing due to three presentation defects: (1) missing multi-Site switcher compared with Foundation/Web-1, (2) tagline/header/heading geometry shifts when switching between `bar` and `sidebar` navigation compositions, and (3) business demo visual quality below Web-1 (`demo-1.provelopment.com`). Candidate `c44e29c8` on `work/uno-assurance` implemented structural shell and Home-page changes without real-browser rendering proof or dedicated unit tests for its new `planUnoSiteSwitch` and optional dictionary-key contracts, while `template/neutral` remains pinned at `106d54ef` (carved from `e050c1a1`).

## Decision

1. **Composition-Independent Shell & Navigation Architecture (`M-02`):**
   - `.uno-header` contains at most two regions — `.uno-header__identity` (brand mark/wordmark + optional return link) and `.uno-header__controls` (primary action, Site switcher, composition chooser, theme chooser, language selector) — and **never** houses primary navigation links.
   - Primary navigation renders exclusively as one persistent landmark per active composition (`UnoSiteNavigation` bottom bar in `bar` mode with `--uno-bar-reserve` clearance, or `UnoSiteRail` in `sidebar` mode), keeping `.uno-header` and `.uno-page-head` geometrically invariant across mode switches.
   - The shell remains pure server-rendered HTML/CSS with `<form method="post">` preference submissions and native `<details>` disclosures; no client-side hydration boundary may be added to the header or navigation shell.
2. **Authority-Derived, Unbounded Site Switcher & Optional Dictionary Key (`M-02`):**
   - `planUnoSiteSwitch` (`src/application/plan-uno-site-switch.ts`) must impose **no fixed Site-count ceiling**; cardinality is bounded solely by validated `uno.config.json` and `site.config.json` declarations.
   - Every switcher target must be a proven, publicly served canonical URL of the same Entity (`{facetId, siteId}`), defaulting safely to the target Site's public Home/locale (matching route only when already proven public), with `current` marked (`aria-current`).
   - Single-Site installations and locales whose dictionary omits the optional `site.label` key (`UNO_DICTIONARY_OPTIONAL_KEYS`) must omit the switcher cleanly without refusing the Page.
3. **Zero Bespoke Demo Coupling (`M-02`):**
   - All layout, typography, measure, aspect-ratio, card, hero, gallery, and CTA refinements must reside in shared platform styles/renderers (`src/app/globals.css`, `src/components/**`) or valid authored `deployment/**` declarations.
   - `src/**` must contain zero demo Facet/Site/Page identifiers, zero per-Site CSS overrides, and zero fixed demo-inventory assertions.
4. **Byte-Identical Platform Parity for Neutral Template Synchronisation (`M-03` — refined per `AUD-M02-01`):**
   - Upon Gate 2 passage and Owner concurrence, `template/neutral` (`106d54ef`) must be synchronised so that **every tracked file outside `deployment/**`, `.docs/**`, and demo-only `public/brand/ashcombe-*.svg` is byte-identical** to the Gate 2–approved platform commit (`f8e1747d6821692926e44c05e595ef3b3e2e77f0`).
   - `public/` on the neutral branch must retain exclusively the two neutral Foundation Uno marks (`public/uno-logo.svg` and `public/brand/uno-logo.svg`, omitting `public/brand/ashcombe-cleaning.svg` and `public/brand/ashcombe-landscapes.svg` exactly as carved in `106d54ef`), while its 12 neutral `deployment/**` files remain strictly neutral (1 Entity, 1 Facet `foundation`, 1 Site `main`, `Home`/`About`/`Components`, zero demo assets or business copy) and legacy `.documents/**` is retired in favour of the `.docs/` governance scaffold.
5. **Introduction Website Directory HTTP Confinement Contract (`F-1` Escalation Ruling — `M-02` & `M-03`):**
   - On the `(demo)` introduction route (`GET /`), `planUnoServingSiteDirectory()` renders one absolute canonical Home link per proven public Site declared by the Installation alongside the two `SOURCE_URL` GitHub repository anchors.
   - `scripts/verify-u01-http.mjs` must verify that **every** absolute `http(s)://` anchor on `GET /` is either one of the two `SOURCE_URL` anchors or a declared canonical Site Home URL derived generically from the active Installation's committed declarations (`deployment/efs/manifest.json`, `deployment/uno.config.json`, `deployment/site.config.json`).
   - Hardcoding a demo Site count (`11` or `9`) is prohibited so the identical `scripts/verify-u01-http.mjs` gate passes unchanged across the 9-Site demo (`M-02`), the 1-Site `template/neutral` starter (`M-03`), and any N-Site adopter installation while continuing to fail closed on any unapproved external URL.

## MCA Escalation Disposition (`WO-STD-002` / `REV-002-r0`)

1. **`F-1` (`Major`, pre-existing out-of-scope gate mismatch at `scripts/verify-u01-http.mjs:369-373`):** Authorised bounded Lightweight Work Order **`WO-LTW-002a`** (pre-authorised by EP under §5.1, subject to mandatory Stage 5 diff-first Closure Review) scoping exclusively `scripts/verify-u01-http.mjs` + `EXEC-002a-r*.md` to implement Decision §5 above.
2. **`WO-STD-002` (`wo/002-browser-geometry-and-shared-shell-verification` @ `ff165a7b73a961864d3f52a3df4c73358c6ed600`):** Implementation verified clean with zero defects (`rework_cycle: 0`). Once `WO-LTW-002a` passes Stage 5 review and merges into `work/uno-assurance`, `REV` is authorised to merge `wo/002-browser-geometry-and-shared-shell-verification` (`ff165a7b`), re-confirm `pnpm build` + `pnpm test:http` exit `0` on the integrated tree, and archive `WO-STD-002` as `Closed` (`REV-002-r1.md`) without requiring Executor re-run.
3. **`O-1` (`Observation` at `360x800` viewport):** The `7.1–9.9px` header text reflow at `360px` width when the `48px` mobile rail clearance is active (while `390x844`, `1280x800`, and `1440x900` remain pixel-identical across all three compositions with zero overlap or clipping) constitutes legitimate responsive reflow permitted by [`.docs/01-architecture/architecture.md`](../architecture.md) and requires no artificial `bar`-mode empty gutter.

## Gate 2 Audit Sign-Off & Finding Disposition (`AUD-M02-gate2`)

Independent Gate 2 Audit ([`AUD-M02-gate2.md`](../../05-audits/reports/AUD-M02-gate2.md), commit `a437907f40c46f619b01198883fbde7e63d46c89`, auditing `e050c1a15f60b10476bd3b1f55c5f23e7da3a24d..f8e1747d6821692926e44c05e595ef3b3e2e77f0`) returned **`PASS`** (`0 Critical`, `0 Major`, `1 Moderate`, `2 Minor`, `1 Observation`). MCA Stage 7 formal sign-off and disposition:

- **`AUD-M02-01` (`Moderate` — Closed in Stage 7):** Resolved in Decision §4 above, Consequences below, and `.docs/00-master-plan/milestones/M-03-neutral-template-sync.md` (subsequently burned down after Gate 3 `PASS`) by explicitly excluding demo-only `public/brand/ashcombe-*.svg` from the `M-03` platform parity pathspec (`-- ":!deployment" ":!.docs" ":!public/brand/ashcombe-*.svg"`) while pinning `git ls-files public` on the neutral starter strictly to `public/brand/uno-logo.svg` and `public/uno-logo.svg`.
- **`AUD-M02-02` (`Minor` — Disposed via `M-03` explicit count evidence):** On `M-02`, live `pnpm test:http` (`758/758`) already verified `9 declared Site Home link(s)`. Rather than churning the audited `f8e1747d` platform tree for a 1-clause guard in `scripts/verify-u01-http.mjs:440`, `M-03` (`WO-STD-005`) Acceptance Criteria explicitly require raw `EXEC-005-r0.md` confirmation of `1 declared Site Home link(s)` (`https://uno-starter.example/en-001`, non-zero) on `GET /`. If `scripts/verify-u01-http.mjs` is edited in a future maintenance `WO-LTW`, remove the leading `siteHomeLinks.length === 0 ||` clause.
- **`AUD-M02-03` (`Minor` — Disposed & Process Rule Recorded):**
  - `(a)` **Accepted by design:** `GET /` (`src/app/(demo)/page.tsx`) is the non-indexable Foundation Uno platform introduction explaining the multi-Site EFS model and enumerating all proven public Sites of the active v2 installation (`1` on `template/neutral`, `9` on the full demonstration), whereas `planUnoSiteSwitch` (`options.length < 2` -> `site-switch:single-site`) governs and omits the in-Site header `<details>` switcher on single-Site installations.
  - `(b)` **Stage 5 Archival Staging Invariant:** In `M-03` and `M-04`, Reviewers (`REV — Tier 2`) must verify `git status --short` is empty immediately prior to committing a Stage 5 archival `git mv` so archived work orders in `.docs/02-work-orders/archive/` are never touched in a subsequent commit (`.docs/operating-procedure.md` §7 immutability rule).
- **`AUD-M02-04` (`Observation` — Active Operational Precaution):** Local `main` (`12743d82`) must be reconciled strictly via fast-forward to `origin/main` (`e050c1a1`) prior to Owner-authorised `main`/Vercel publication for live review on `uno.provelopment.com`; all transmitting integrations remain OFF.

## MCA Escalation Disposition (`WO-STD-005` / `EXEC-005-r0` — §14 Ruling)

1. **Escalated Blocker (10 pre-existing demo-topology assertions across 5 unit test files):** During `WO-STD-005` Stage 4 execution on `wo/005-neutral-template-sync` (`7311ce40` / `8139e8fa`), 14 of 15 Section 10 verification gates passed cleanly (including `pnpm test:http` `162/0`, single-Site header switcher omission, and `0`-byte platform parity diff), while `pnpm test` failed `10 failed | 1997 passed` across 5 pre-existing test files (`tests/unit/efs-manifest-graph.test.ts`, `tests/unit/efs-uno-published-page.test.ts`, `tests/unit/uno-discovery-isolation.test.ts`, `tests/unit/uno-media-address.test.ts`, `tests/unit/uno-serving-qualified-authority.test.ts`) that hardcoded the 9-Site demonstration's committed `deployment/` topology (`["main", "germany"]`, `> 100` pages, prefixed Site bindings, and demo `uno.deploy.json` host) — a pre-existing violation of Decision §3 ("zero fixed demo-inventory assertions") already present at `106d54ef`.
2. **Ruling — Option A Adopted (Declaration-Independent Unit Tests Across Both Lineages):**
   - Reject Option B (neutral-only test edits break byte-identical platform parity) and Option C (waiving a red `pnpm test` ships a broken test suite in `template/neutral`).
   - Authorise `EP — Tier 2` to issue pre-authorised Lightweight Work Order **`WO-LTW-005b-declaration-independent-unit-tests`** (per §5.1, subject to mandatory Stage 5 diff-first Closure Review) whitelisting exclusively those 5 unit test files + `.docs/03-execution/reports/EXEC-005b-r*.md` on `work/uno-assurance`.
   - Every multi-Site, prefixed-Site, visibility, isolation, media-address, and hosted-origin contract must remain fully tested via declaration-derived expectations or self-contained fixtures (zero skipped tests, zero weakened assertions, zero "tests on tests", zero `src/**` or `deployment/**` edits) so the byte-identical 5 test files pass `83/83` files (`exit 0`) on **both** the 9-Site demo and the 1-Site neutral starter.
3. **Resumption of `WO-STD-005` (`wo/005-neutral-template-sync` @ `8139e8fa`, `rework_cycle: 0`):** Because the halt was an out-of-scope pre-existing defect rather than an implementation error, `WO-STD-005` incurs no rework penalty. Once `WO-LTW-005b` closes and merges into `work/uno-assurance` (producing `<platform-sha>`), `EX` checks out the 5 updated unit test files (plus `.docs/` updates) from `<platform-sha>` onto `wo/005-neutral-template-sync`, re-confirms `0`-byte parity diff, re-runs `pnpm test` (confirming `83/83` pass) + `pnpm lint` + `pnpm typecheck` + `pnpm build` + `pnpm test:bootstrap`, submits `EXEC-005-r1.md`, and hands off to `REV — Tier 2` for Stage 5 closure in place under `REV-M03-stage3.md` Condition `C-2`.

## Gate 3 Audit Sign-Off & Finding Disposition (`AUD-M03-gate3`)

Independent Gate 3 Audit ([`AUD-M03-gate3.md`](../../05-audits/reports/AUD-M03-gate3.md), commit `edfe22159e266998fbc5ca8b555707bc32f23318`, auditing `wo/005-neutral-template-sync` `106d54ef8ed3315432265e8892ad12d235d43d25..d54c204f77a938b75ab0a5fb6fc123c0bc71306d` against platform reference `6bee0a60565306389b4724db07537bff9d0d121b` / code head `984eeb4ae87cf0c676fce663db60eacf537f9d24`) returned **`PASS`** (`0 Critical`, `0 Major`, `0 Moderate`, `1 Minor`, `1 Observation`). MCA Stage 7 formal sign-off and disposition:

- **Gate 3 Signed Off & `M-03` Burned Down:** Verified `0`-byte non-`deployment/` parity diff, `0` demo pollution across `deployment/` and `public/`, `83/83` (`2007/2007`) unit tests and `162/162` HTTP assertions green on the neutral starter. `M-03` is burned down from `.docs/00-master-plan/milestones/`, with verified neutral candidate `wo/005-neutral-template-sync` @ `d54c204f77a938b75ab0a5fb6fc123c0bc71306d` preserved in place for Stage 8 Owner fast-forward of `template/neutral`.
- **`AUD-M03-01` (`Minor` — Scheduled into `M-04` / `WO-STD-006`):** Incorporated directly into [`.docs/00-master-plan/milestones/M-04-final-sealing-and-release.md`](../../00-master-plan/milestones/M-04-final-sealing-and-release.md): `WO-STD-006` must remove the empty untracked `docs/evidence/` directory and all pre-migration transient `.temp/` log/scratch files (`*.log`, `*.txt`, `*.err`, `*.bak`, `wip*.md`), retaining **only** `.temp/uno-u03-browsers` as the non-transient local Playwright cache for Gate 4 Auditor re-verification.
- **`AUD-M03-02` (`Observation` — Stage 8 Convergence Recorded in `M-04`):** Both Owner-authority publication checkpoints — (1) fast-forwarding `template/neutral` (`106d54ef` -> `d54c204f77a938b75ab0a5fb6fc123c0bc71306d`) and (2) fast-forwarding/publishing `main` (`e050c1a1` -> Gate 4 sealed candidate on `uno.provelopment.com`) with live Owner visual acceptance — converge cleanly in `M-04` / Stage 8 Owner Sealing. `WO-STD-006` will verify full release-candidate HTTP security headers and OFF contact posture locally AND probe live `https://uno.provelopment.com` read-only (reporting truthfully whether `uno.provelopment.com` still serves pre-merge `e050c1a1` or an updated deployment).

## Consequences

- Reviewers (`REV — Tier 2`) and Auditors (`AUD — Tier 1`) must reject any diff introducing demo-specific branches or CSS selectors in `src/**`, any client-side shell state, or any meta-test.
- Gate 3 verification reduces to a deterministic three-part proof: empty `git diff f8e1747d6821692926e44c05e595ef3b3e2e77f0..<neutral-branch> -- ":!deployment" ":!.docs" ":!public/brand/ashcombe-*.svg"`, `git ls-files public` equal strictly to `public/brand/uno-logo.svg` + `public/uno-logo.svg` (with `.documents/` retired), and full local verification passing on the neutral 12-file `deployment/` configuration.
