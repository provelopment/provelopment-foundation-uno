---
id: M-05
title: Demo header and candidate reconciliation
gate: Independent post-Gate-4 corrective audit
status: Open
owner: MCA-Tier1
---

# Milestone M-05 — Demo header and candidate reconciliation

## Objective

A visitor can choose a facet, page and language without confusing Sites with facets, and can see that the business is fictional before reading its content. Both release records must identify what was actually verified.

## Scope Boundary

Shared demo shell, declaration-derived route planning, localization, explicit demo designation, behavioural tests and neutral propagation only. Preserve identity, tagline, primary navigation, preferences, directory and Site reachability. No infrastructure, unrelated redesign, archive edits or historical audit rewrites. See [ADR-003](../../01-architecture/adrs/ADR-003-demo-header-context.md).

## Work-Order Manifest

| Proposed order (EP confirms IDs on both lineages) | Class | Status | Branch |
| --- | --- | --- | --- |
| WO-STD-008: demo header and warning | Standard | To specify; REV approval required | `wo/008-demo-header` |
| WO-STD-009: neutral sync and candidate proof | Standard | Depends on accepted 008 and verified refs | `wo/009-neutral-reconciliation` |

Before drafting 008, EP compares Foundation's rendered switcher, Web-1 and Uno at named routes and widths, including a multi-Site facet and unavailable translations/pages. Record observations separately from expected behaviour; Demo 1 `/ww/en` at 932 px establishes notice placement only. Identify the demo opt-in source, published route authority, matching identity, available locales and exact file whitelist. Escalate missing authority rather than guessing. Use the 14-section template; neither order is approved for execution here.

## Planning and review checkpoints

- Apply [ADR-004](../../01-architecture/adrs/ADR-004-demo-presentation-authority.md) after isolated MCA adoption. Preserve the existing three authorities. EP identifies exact declaration, validation, planning, shell, dictionary, style, operator documentation and direct-test paths; no blanket source or deployment whitelist. Both orders require independent Stage 3 approval and Stage 5 diff-first review.
- Complete the comparison at 360, 932 and 1280 CSS px using `https://foundation.provelopment.com/ww/en`, `https://demo-1.provelopment.com/ww/en`, `https://uno.provelopment.com/demo-1/en-001` and `https://uno.provelopment.com/demo-1-london/en-gb` as starting points. Follow rendered destinations; record final URL, measured width, control names, selections, notice location and missing-option behaviour. Distinguish unsupported reference cases from network failures and from successful tests. Do not treat Web-1 Location as Page.

## Acceptance Criteria (independent M-05 corrective audit)

### 008 — Demonstration behaviour

- Capture before/after screenshots for all six width × composition combinations on initial load and after switching. Include the closed controls and notice, expanded options, keyboard focus, and the resulting Page. Check both rail states where available, long labels, zoom, theme and responsive reflow. Record actual bounds for identity and heading on mode change; no overlap, clipping or unexplained displacement.
- Verify a singleton Language disclosure on the current demo and a real same-Page switch in an isolated multilingual fixture using existing facilities. Prove exact localized warning copy, refusal of incomplete demo copy, and unchanged ordinary installations without the new keys. Do not mutate committed demo content to simulate unavailable translations.
- Prove mapped Pages with different routes, unmapped equal slugs, current-locale Home before default Home, no eligible Home or counterpart, explicit sibling Site transitions, authored defaults and rejection of ambiguous mappings. Use Landscapes Portfolio → Cleaning as a missing-Page observation if still present in the live declarations, not a permanent inventory assertion.

- On desktop (1280 px), reference width (932 px) and narrow mobile (360 px), in bar and sidebar modes, demonstrate Facet → Page → Language in visual and keyboard order with no clipping. Open each by keyboard with scripting off; labels and selected values agree with the rendered destination. Retain access to theme/composition and stable identity, H1 and skip navigation.
- Record origin URL, selection, expected/actual destination and resulting facet/Site, Page and language. Cover same-page/same-locale preservation, missing page, missing locale, ambiguous multi-Site selection, same-Site page change and language change. No dead, unpublished or cross-Entity targets.
- With menus closed, show “This is a demo site, not a real business.” in English and its selected-language equivalent in every supported demo locale, below the controls and before business content. Capture desktop/mobile screenshots on initial load and after switching; verify no notice on ordinary pages or the neutral starter.
- EX supplies exact base/head SHAs, raw diffs, test exits and browser evidence. REV checks paths first, applies the two-cycle limit and pins accepted code separately from the archival commit.

### 009 — Neutral reconciliation and candidate proof

- Before drafting, compare live platform and neutral trees with the accepted 008 SHA. Record per-path disposition, not an assumed replay of historical fixes. Preserve neutral configuration and content. Require exactly `public/uno-logo.svg` and `public/brand/uno-logo.svg` on neutral under the existing omission rule. Any contrary asset decision requires explicit architectural reconciliation before execution.
- At each order run the applicable local gates. For final proof on both pinned candidates record Windows and Linux results for `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:bootstrap`, `pnpm test:architecture`, `pnpm test:boundaries`, `pnpm test:docs` and `pnpm test:http`, plus applicable contact, privacy and distribution checks. Require exit 0, no warnings or weakened assertions. Include raw outputs, base/head, path and statistical diffs, and clean-tree evidence. Recheck ordinary neutral behaviour directly.
- For 009, capture live branch/tag/release identities and distinguish deployed SHA, code SHA and governance head. Compare historical `fb5a5df7..d54c204f` separately from `a88a506d..d54c204f`: outside deployment and governance the latter also changes `src/config/uno-serving.ts` and its qualified-authority test. Do not waive these as branding differences.
- Record Owner disposition for the candidate on the two named demo SVGs (`ashcombe-cleaning.svg`, `ashcombe-landscapes.svg`); ADR-002 requires their omission from the historical neutral starter. No wildcard waiver. Preserve neutral declarations and verify exact neutral public inventory plus zero residual diff under the approved exclusions. No worktree operations without separate written authority.
- At cached neutral `bc09fd0` both active and archived `WO-STD-005` exist; local platform baseline has archive only. REV verifies current trees and archival provenance, retires only the duplicate active copy on the affected lineage, and proves the archive blob unchanged. EP/REV reconcile ledger; MCA updates Master Plan. Do not reuse an archived ID.
- Rebuild the release package twice from the same pinned input; record command, sorted manifest/file count and matching SHA-256. Label historical digests by their own input, not as the new digest. AUD independently verifies accepted SHAs, archives, parity, digest and regression evidence in a new M-05 report. Owner live review and seal remain outstanding until separately granted.