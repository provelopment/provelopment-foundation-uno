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
4. **Byte-Identical Platform Parity for Neutral Template Synchronisation (`M-03`):**
   - Upon Gate 2 passage and live Owner review acceptance, `template/neutral` (`106d54ef`) must be synchronised so that **every tracked file outside `deployment/**` is byte-identical** to the approved platform commit, while its 12 neutral `deployment/**` files remain strictly neutral (1 Entity, 1 Facet `foundation`, 1 Site `main`, `Home`/`About`/`Components`, zero demo assets or business copy).

## Consequences

- Reviewers (`REV — Tier 2`) and Auditors (`AUD — Tier 1`) at Gate 2 must reject any diff introducing demo-specific branches or CSS selectors in `src/**`, any client-side shell state, or any meta-test.
- Gate 3 verification reduces to a deterministic two-part proof: empty `git diff <gate2-sha>..<neutral-branch> -- ":!deployment" ":!.docs"` plus full local verification passing on the neutral 12-file `deployment/` configuration.
