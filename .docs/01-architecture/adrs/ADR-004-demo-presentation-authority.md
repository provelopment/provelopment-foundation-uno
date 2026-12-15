---
id: ADR-004
title: Demo presentation authority and destination resolution
status: Proposed — pending isolated MCA adoption under procedure §8
date: 2026-12-15
owner: MCA-Tier1
---

# ADR-004 — Demo presentation authority and destination resolution

## Context

[ADR-003](ADR-003-demo-header-context.md) requires three independent choices. The existing Website switch proves public destinations but matches route paths. Equal paths do not prove that two Pages represent the same subject. An installation entry default is not a Facet default. Current business Sites each declare one locale, so switching between them cannot prove translation support.

## Decision for M-05

### Ownership and validation

- Keep `deployment/efs/manifest.json` authoritative for qualified identity, publication, representations and Site locale policy. Keep `deployment/uno.config.json` authoritative for address bindings. Neither gains presentation policy. Only the existing qualified serving pipeline may supply canonical destinations.
- Extend the closed presentation schema in `deployment/site.config.json` with optional `sites[].demo` (boolean; absent or false means ordinary) and an optional installation-level `demoContext`. Opt in the six Landscapes Sites and Cleaning worldwide in authored data only. Leave both Foundation Sites, the introduction and the separate neutral starter ordinary. Never infer opt-in from names, paths, inventory, copy or assets.
- `demoContext.facets` is an ordered list of unique Facet references with localized display labels and optional `defaultSiteId` belonging to that Facet. Cover every published Facet reachable from the demo, including ordinary destinations. Use authored Site titles or brand names for Site groups, never identifiers. The demo inventory uses explicit named choices for multi-Site Facets without an authored default.
- `demoContext.counterpartGroups` is an optional list of groups of qualified `{facetId, siteId, pageId}` references within the one Entity. A Page belongs to at most one group; each group has at most one Page per Site. Only group membership establishes cross-Site equivalence. No mapping means no counterpart. Never manufacture groups from equal IDs, slugs, paths or titles.
- Validate types, closed keys, references, uniqueness, locale coverage and existing resource budgets before accepting demo configuration. Reject malformed or ambiguous declarations with an actionable diagnostic. A valid reference does not guarantee current publication: omit any destination that fails public proof. Do not broaden publication, alter preference semantics or impose demo requirements on installations without opt-in.

### Visitor choices

1. **Facet:** show each eligible Facet once, mark the current one and keep every eligible Site reachable. Retain the active Site within its Facet unless explicitly changed. For another Facet use its only eligible Site, or its authored eligible default; otherwise expose named Site choices before navigating. Never choose by array order or installation entry preference.
2. **Destination:** after Site selection, try the mapped Page in the exact current locale, then that Site's Home in that locale, then its Home in its declared default locale. Deduplicate attempts. Require a unique qualified route, accepted public delivery and public document visibility at every step. Use the returned canonical URL only. If all fail, offer no link. Do not apply this demo policy to the ordinary Website switch or introduction directory.
3. **Page:** group public Pages of the active Facet by authored Site name, including Homes. Within the selected Site, list only Pages proven in the current locale. Choosing a visibly named sibling Site group destination is an explicit Site change: use that Page in the current locale if proven, otherwise offer it only in the sibling's declared default locale with the locale identified. Never silently change Site for a missing Page. Mark the current qualified Page.
4. **Language:** use only the current Page's published same-Site discovery alternates and current representation. Retain the existing no-script POST preference flow. With one representation, keep a named, keyboard-openable disclosure showing the current language only; no fake choice or redundant submission. Ordinary Sites keep their existing omission rules.

### Disclosure and localization

Use the existing locale dictionaries for control names and warning. Require exact-locale copy for every served demo locale, including regional English variants. The English sentence is “This is a demo site, not a real business.” Require translated equivalents for other locales. Missing required demo copy fails demo validation, never silently omits the warning or falls back to another language. Keep these keys optional for non-demo installations.

Render the warning once in normal flow after the controls and before business content, outside any collapsible panel. Preserve the two header regions and the persistent primary navigation outside the header. Use native server-rendered controls; no hydration, additional navigation landmark duplicating the primary one, or business-specific rendering.

## Consequences

Use existing direct test facilities with an isolated multilingual installation to prove successful language changes, missing translations, mapped Pages with different routes, equal routes without mappings, explicit Site choice and validated defaults. Do not add production translations or permanent demo inventory assertions merely for proof. The [milestone](../../00-master-plan/milestones/M-05-demo-header.md) defines acceptance. This decision does not approve implementation or alter historical Gate 4.