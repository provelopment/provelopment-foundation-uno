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

## Acceptance Criteria

- On desktop (1280 px), reference width (932 px) and narrow mobile (360 px), in bar and sidebar modes, demonstrate Facet → Page → Language in visual and keyboard order with no clipping. Open each by keyboard with scripting off; labels and selected values agree with the rendered destination. Retain access to theme/composition and stable identity, H1 and skip navigation.
- Record origin URL, selection, expected/actual destination and resulting facet/Site, Page and language. Cover same-page/same-locale preservation, missing page, missing locale, ambiguous multi-Site selection, same-Site page change and language change. No dead, unpublished or cross-Entity targets.
- With menus closed, show “This is a demo site, not a real business.” in English and its selected-language equivalent in every supported demo locale, below the controls and before business content. Capture desktop/mobile screenshots on initial load and after switching; verify no notice on ordinary pages or the neutral starter.
- EX supplies exact base/head SHAs, raw diffs, test exits and browser evidence. Run lint, typecheck, test, build and applicable bootstrap, architecture, boundaries, docs and HTTP suites on both candidates. REV checks paths first and applies the two-cycle limit.
- For 009, capture live branch/tag/release identities and distinguish deployed SHA, code SHA and governance head. Compare historical `fb5a5df7..d54c204f` separately from `a88a506d..d54c204f`: outside deployment and governance the latter also changes `src/config/uno-serving.ts` and its qualified-authority test. Do not waive these as branding differences.
- Record Owner disposition for the candidate on the two named demo SVGs (`ashcombe-cleaning.svg`, `ashcombe-landscapes.svg`); ADR-002 requires their omission from the historical neutral starter. No wildcard waiver. Preserve neutral declarations and verify exact neutral public inventory plus zero residual diff under the approved exclusions. No worktree operations without separate written authority.
- At cached neutral `bc09fd0` both active and archived `WO-STD-005` exist; local platform baseline has archive only. REV verifies current trees and archival provenance, retires only the duplicate active copy on the affected lineage, and proves the archive blob unchanged. EP/REV reconcile ledger; MCA updates Master Plan. Do not reuse an archived ID.
- Rebuild the release package twice from the same pinned input; record command, sorted manifest/file count and matching SHA-256. Label historical digests by their own input, not as the new digest. AUD independently verifies accepted SHAs, archives, parity, digest and regression evidence in a new M-05 report. Owner live review and seal remain outstanding until separately granted.