---
id: ADR-003
title: Demo header context choices and disclosure
status: Accepted
date: 2026-12-15
author: MCA-Tier1
---

# Decision

For demo pages only, qualify [ADR-002](ADR-002-presentation-and-neutral-sync-invariants.md) decisions 1–2: the header may contain Page destination links inside a named Page chooser. It does not absorb or duplicate the persistent primary navigation landmark. Keep the identity and controls regions and the bar/rail compositions. Present Facet, Page and Language as adjacent, independently named controls in that order. Do not relabel a flat Site list as Facet.

Offer each published facet once. Keep access to every published Site: where a facet has several Sites, group Page destinations by their authored Site names, including their Homes. Mark the current selection. On facet change prefer a proven counterpart of the current page in the current language; otherwise use a declared target Home in that language, then the target's public default Home. Resolve Site ambiguity only by an authored, validated default; if none exists, offer explicit named Site choices inside the Facet disclosure before navigation. Never infer counterpart identity from a matching slug or build an unproven URL. Page and language changes stay in the selected Site; offer only published page/locale combinations.

Use shared server-rendered controls and existing qualified authority, without hydration, per-business CSS or demo identifiers in source. Render a localized disclosure between controls and business content on explicitly designated demo pages. An ordinary installation, including the neutral starter, must not opt in by accident. Existing non-demo behaviour remains unchanged. No other part of ADR-002 is superseded.