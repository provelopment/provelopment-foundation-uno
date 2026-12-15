---
id: ADR-004
title: Four EFS selectors, navigation placement and authored demo content
status: Accepted
date: 2026-12-15
owner: MCA-Tier1
---

# ADR-004 — Facet → Site → Page → Language

## Context

Owner correction, 2026-12-15: replace [ADR-003](ADR-003-demo-header-context.md)'s merged Site choices and demo-only controls. Qualify [ADR-002](ADR-002-presentation-and-neutral-sync-invariants.md) decisions 1–2 for bar placement and selectors. Site is an independent EFS level. The four selectors and bar placement are generic. The mandatory notice and legacy artwork belong to authored demo content only. Prior audit inputs and unrelated constraints stand.

## Decision for M-05

### Ownership and validation

- Keep `deployment/efs/manifest.json` authoritative for qualified identity, publication, representations and Site locale policy. Keep `deployment/uno.config.json` authoritative for address bindings. Neither gains presentation policy. Only the existing qualified serving pipeline may supply canonical destinations.
- In `deployment/site.config.json`, define optional generic `context.facets` (ordered unique Facet references, localized labels and optional `defaultSiteId` within each), localized Site choice labels and per-Site `selectorVisibility` defaults with Page-ID overrides. Each of `facet`, `site`, `page`, `language` is independently boolean. Precedence: Page → Site → visible. Hidden is presentation only: never unpublish, reset selection or suppress descendants. Existing declarations remain valid; derive order from declarations, names from authored labels, Site titles/brands and Page titles. Use a localized generic numbered Facet caption if no Facet label exists; require explicit names for the demonstration. No hardcoded inventory.
- Optional `context.counterpartGroups` associate qualified `{facetId, siteId, pageId}` identities under the one Entity. One group per participating Page, at most one Page per Site per group. No group means no cross-Site counterpart. Reject duplicates, foreign or missing references, invalid defaults and malformed options within existing budgets. Matching titles, routes, slugs and bare IDs prove nothing.

### Visitor choices

At every level count distinct eligible options **after** publication filtering, before presentation hiding. Zero: omit the control and never invent a target. One: select implicitly, no dropdown, focus stop or redundant submission. Multiple: show a compact, independently named dropdown by default, with the current value selected. Preserve visual, DOM and keyboard order when wrapping. Keep layout/theme choices separate. Use native server-rendered choices and explicit no-script activation; no shell hydration, storage dependency or preference writes by GET. A committed selection must not require traversing a flat intermediate directory.

1. **Facet:** offer each published Facet once. A change recomputes Site first; retain the current Site only in its own Facet. Use the sole eligible Site or a validated Facet default. With multiple Sites and no valid default, require explicit choice in the separate Site selector before navigation, never a nested location list or first-item guess. Use a server-rendered pending choice step, not a guessed URL. A hidden Site control may not force a guess: require a deterministic landing for that transition or reject the conflicting configuration. Never use the installation entry default as a Facet default.
2. **Site:** offer only the selected Facet's eligible Sites using concise authored names such as Global and London. On change try an explicit counterpart in the exact current locale, then target Home in that locale, then target Home in its declared default locale. Prove a unique accepted public canonical destination for each attempt; omit unresolved targets. Recompute Page and Language from the resulting Site.
3. **Page:** offer the selected Site's eligible public Pages, including Home and secondary Pages outside primary navigation. Never include another Site. Preserve locale where published, otherwise identify and use a proven declared default representation of the selected Page. Never substitute a different Page for an explicit Page choice.
4. **Language:** use only the selected Page's actual public representations and same-Site discovery alternates, with existing POST preference semantics. Preserve qualified Page identity. Never treat a regional Site change as translation. After every transition mark actual served values, not stale preferences.

### Content and navigation

Localize selector names through the existing interface dictionary mechanism with backward-compatible defaults. Author the notice **only in demo deployment content** using a reusable introductory block inherited by each demo Site's Pages. Prefer existing composition; if necessary add only a generic optional localized leading-content slot in Site presentation. No demo flag, demo-specific component, mandatory core dictionary key, hardcoded business copy or template-wide warning validation. The demo release evidence, not ordinary authoring, must prove complete localized coverage. Selector hiding cannot hide the block.

Allow Site presentation `barPosition: top | bottom` (omitted = bottom). One persistent primary landmark outside the header controls: top directly below the header, or bottom with reserved clearance. Sidebar ignores placement; returning to bar restores authored position. Reserve space and scroll offsets so no focus target, notice, heading, CTA or footer is covered. Preserve skip link, identity, theme, layout and rail behaviour.

Allow validated local navigation artwork references in authored presentation, including open/close. Reuse confined asset resolution; preserve the closed built-in token vocabulary and neutral fallback. Never allow arbitrary SVG markup, remote URLs or demo token branches. Use decorative images with accessible destination and toggle names.

## Consequences

**MCA disposition (2026-12-15, procedure §8):** Accepted for M-05. This supersedes ADR-003's demo-only, three-control and grouped choice model for future work. It qualifies ADR-002 decisions 1–2 only where they prescribe bottom-only bar placement, a flat Site switcher, or omission for a missing optional `site.label`. In the new selector contract, missing optional labels use compatible fallbacks; visibility follows eligible destination count and authored Page/Site settings. ADR-002's remaining invariants, including neutral asset omission and `/` as a separate directory, remain in force. Historical approvals and evidence remain tied to their original revisions.

This is architectural adoption, not approval of new route bindings, authored copy, donor artwork, benchmark equivalence or a work order. EP must verify live queue availability and pin qualified destinations, fallback cases and authored content against the restored benchmark or an Owner-authorised pinned equivalent before drafting `WO-STD-008`.

Use existing direct test facilities and an isolated multilingual installation for combinations not published by the demos. The [milestone](../../00-master-plan/milestones/M-05-demo-header.md) defines acceptance. This decision does not approve implementation or alter historical Gate 4.