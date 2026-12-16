---
id: M-05
title: Four EFS selectors, demo parity and candidate reconciliation
gate: Independent post-Gate-4 corrective audit
status: Open
owner: MCA-Tier1
---

# Milestone M-05 — Four EFS selectors, demo parity and candidate reconciliation

## Objective

Visitors choose **Facet → Site → Page → Language**. Deliver the legacy demo's quality or better, a top notice on every demo Page, matching sidebar artwork and optional top/bottom menu bar. Prove both candidate identities and keep demo content out of the neutral template.

## Scope Boundary

Shared selector and navigation presentation, qualified planning, demo graph/content and owned assets, localization, operator instructions, direct behavioural tests and neutral propagation only. Preserve identity, tagline, primary navigation, preferences, directory and Site reachability. No infrastructure, unrelated redesign, archive edits or historical audit rewrites. [ADR-004](../../01-architecture/adrs/ADR-004-demo-presentation-authority.md) replaces the three-control approach.

## Work-Order Manifest

| Proposed order (EP confirms IDs on both lineages) | Class | Status | Branch |
| --- | --- | --- | --- |
| WO-STD-008: EFS selectors, demo graph and authored notice | Standard | Escalated; execution halted pending separate verification and REV closure | `wo/008-demo-header` |
| 008b (proposed): verify unchanged 008 | EP to confirm | Planning only; close before 008 | Separate `wo/008b-demo-header-verification` proposed |
| WO-STD-008a: bar placement, legacy sidebar artwork and integrated comparison | Standard | Blocked until REV closes 008 | `wo/008a-navigation-parity` |
| WO-STD-009: neutral sync and candidate proof | Standard | After accepted 008a and verified refs | `wo/009-neutral-reconciliation` |

Before drafting 008, EP maps the current three-Facet graph to four real published Facets under the same Entity. Plan **Uno Project** as a new project information Facet with its own Site, Home, localized content and noncolliding binding; preserve `/` as introduction/directory, not a synthetic Facet. Map **Uno demo** to the Foundation examples, **Demo Business 1** to Landscapes and **Demo Business 2** to Cleaning. Preserve existing qualified URLs. Confirm the new binding and authored content before execution; never invent a live host. Author a Global default where appropriate, not a runtime `ww` assumption.

## MCA Stage 5 disposition — 2026-12-16

**Decompose; do not reopen execution.** [REV-008-r0](../../04-reviews/reports/REV-008-r0.md) consumed the initial review. [REV-008-r1](../../04-reviews/reports/REV-008-r1.md) escalated the sole remediation (`rework_cycle: 1`) at `4b92184fdae1aed19b59bd4498643573d580f800`. Under the [procedure](../../operating-procedure.md) §§7–8, [008](../../02-work-orders/active/WO-STD-008-demo-header.md) remains Escalated. The record shows a chronology error and two evidence gaps, not a demonstrated implementation defect. No second EX attempt, cycle reset, promotion, waiver or approval to merge.

**Authority correction.** Contrary to the timing implied by [EXEC-008-r0](../../03-execution/reports/EXEC-008-r0.md) §8.0, the Owner ratified the result **after** the `d85e57f` resolver change and initial probes. This was not advance permission. Retain the accepted locale-addressed evidence, London `offerings` titled **Services**, and `[[...target]]` using `planUnoServingPage`. Preserve the literal results and original records. REV accepted §8.14: five stripped renders and unchanged existing neutral tests; the new inventory-dependent suite did not load (83/84 files passed with environment cleared). Not a green stripped full suite; no fixture fix ordered.

### Separate verification order — EP to specify, not dispatch

EP rechecks both live queues, archives and history before assigning an ID. `WO-LTW-008b` is a proposal only if EP establishes low risk under §5.1; otherwise use Standard. Retain the Master Plan's 14 sections and independent Stage 3 approval either way. Pin a separate branch from reviewed governance including this ruling and the approved order. Prove no non-governance delta from `d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc` before testing and at closure. Assign a fresh EX session independent of 008. Allow only its own exact new EXEC report path as a committed EX change. Use isolated loopback verification with transmissions off, scratch confined to `.temp/` and cleared. No product, configuration, test, original order, prior evidence or ledger edits by EX.

1. **§8.11 / §7.3.** Preserve §8.6 traversal and Page Enter and Space evidence (Cleaning Home → About). On a page with both dropdowns, independently change Facet and Site, each with Enter and Space on its own submit button (four observations). Record keyboard steps, focus, chosen option, expected qualified target and actual navigation through final selection. Confirm visual/DOM/tab order and no trap. Static or absent fields, including Language, need no activation. Focus, markup and direct POSTs alone are insufficient.
2. **§9.5 / §10.** Reconcile §8.5 by address, width (360/932/1280 CSS px) and scripting (on/off). Eight literal starts × six = 48 (six `/` directory 200s without controls or notice; 42 direct or redirected 404s). Seven canonical counterparts plus the extra contact override = eight listed rows × six = 48. Thus 96 enumerated cells, not proof of 102 completed cases. Identify and substantiate any ninth canonical address and its six cells or explicitly correct 54/102 and all dependent claims. Never double-count `/` or treat refusals as demo passes.
3. **Per-cell proof.** Use fresh contexts without shared storage. Tabulate run state, verdict, ordered controls and selections, exact notice and placement or absence, initial load, chosen interaction, first navigation request and status, redirect chain, final URL and observed Back URL and restored state. Distinguish entry from submission. §8.7 covers only Cleaning Home → About at 360 px scripting off; record the restored About selection on Home, not an assumed reset. Cite reusable evidence precisely and run missing applicable cases. Explain each N/A (e.g. no controls); separately list unrun cases and reasons. Untested required behaviour blocks closure.

### Closure sequence

Independent REV reads the corrective raw diff before EX prose, verifies scope, reproduces the evidence and checks local gates. Only after Stage 5 acceptance and closure of the correction may independent REV resume **review only** of 008. Inspect `0b624315f492a6cda14b52f424cead4b0bd2c0e7..d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc` first, account separately for subsequent governance changes, and confirm unchanged product identity. In a new REV-008 report cross-link both orders and evidence, verify every original criterion and required gate on the applicable tree, and record the authority correction. Only on full acceptance may REV integrate under normal controls, verify the integrated tree, archive 008 and update the ledger. Changed inputs, a real defect, scope conflict or unresolved proof stop closure and return to MCA for separate disposition. No 008a dispatch before 008 closes; its own approvals still apply.

## Planning and review checkpoints

- Apply the accepted ADR-004. Preserve the existing three authorities. EP identifies exact declaration, validation, planning, shell, content, asset, dictionary, style, operator documentation and direct-test paths; no blanket source or deployment whitelist. Each order requires independent Stage 3 approval and Stage 5 diff-first review.
- Complete the comparison at 360, 932 and 1280 CSS px using `https://foundation.provelopment.com/ww/en`, `https://demo-1.provelopment.com/ww/en`, `https://uno.provelopment.com/demo-1/en-001` and `https://uno.provelopment.com/demo-1-london/en-gb` as starting points. Follow rendered destinations; record final URL, measured width, control names, selections, notice location and missing-option behaviour. Distinguish unsupported reference cases from network failures and from successful tests. Do not treat Web-1 Location as Page.

### Rendered benchmark — observations, not acceptance

On 2026-12-15 a retained Demo 1 `/ww/en` browser document was examined at 360, 932 and 1280 × 850 CSS px. Explore our sites (4) and Layout (2) were distinct from Location (14) and Language (9). Location and Language shared a row at 932/1280 and stacked at 360. The 932 px view used compact white bordered selects (14 px type, 6 px corners), then a full-width pale notice with a semibold heading and explanatory copy (y≈143–252), then the 30 px H1 (y≈316). These are comparison points, not fixed coordinates. Uno's earlier London observation showed nine Websites in one list. Fresh requests to both deployments returned HTTP 402, Deployment Paused. Do not claim fresh interaction proof. Resume using functioning deployments or authorised equivalent renders; record actual selection timing, destination, back navigation and absent-choice behaviour. Compare functionality and documented inventory gaps; never fabricate missing locations or translations.

## Acceptance Criteria (independent M-05 corrective audit)

### 008 — Demonstration behaviour

- At 360, 932 and 1280 px in bar and sidebar, capture before/after screenshots on initial load and after switching. Prove all four simultaneous dropdowns with a multilingual multi-Site fixture. At each level test zero, one and many eligible values, public filtering, default visibility, individual and combined Page hiding, and restoring defaults on another Page. A singleton is selected without any dropdown. No duplicate Website control.
- Demonstrate the authored Facet order and the path Demo Business 1 → London → Services → English where published. Verify only that Facet's locations, only that Site's Pages and only that Page's languages. Switch to Demo Business 2 and prove no stale London or Portfolio. A single English option is implicit; demonstrate a real same-Page language switch separately.
- Prove mapped Pages with different routes, unmapped equal slugs, current-locale Home before default Home, no eligible Home or counterpart, explicit sibling Site transitions, authored defaults and rejection of ambiguous mappings. Use Landscapes Portfolio → Cleaning as a missing-Page observation if still present in the live declarations, not a permanent inventory assertion.

- Demonstrate Facet → Site → Page → Language in visual and keyboard order. Open and activate each available selector with scripting off; labels and selected values must agree with the rendered destination. Retain access to theme/composition and stable identity, H1 and skip navigation.
- Record origin URL, selection, expected/actual destination and resulting facet/Site, Page and language. Cover same-page/same-locale preservation, missing page, missing locale, ambiguous multi-Site selection, same-Site page change and language change. No dead, unpublished or cross-Entity targets.
- Inventory every served demo Page and locale, including secondary, legal, contact and directly accessible unlisted Pages. Prove exactly one visible localized authored notice in normal flow below the header controls before the H1, hero or business content, including when selectors are hidden. Use the legacy heading and explanatory style; business demos must say “This is a demo site, not a real business.” or its localized equivalent. Use accurate non-business demo wording for Uno demo. Cover direct entry, reload and navigation. No demo notice on Uno Project, ordinary installations or neutral. No mandatory template block, demo flag, business copy in source or core warning keys.
- EX supplies exact base/head SHAs, raw diffs, test exits and browser evidence. REV checks paths first, applies the two-cycle limit and pins accepted code separately from the archival commit.

### 008a — Navigation and integrated legacy comparison

- Prove designer-selected top and bottom placement and omitted-setting bottom default. Check all nine combinations of 360/932/1280 px × top bar/bottom bar/sidebar. Exercise compact, expanded and mobile overlay rail, long labels, theme, zoom, focus, anchors, skip links, layout switches and footer reachability. No duplicate primary navigation, clipping, overlap, horizontal overflow or unexplained identity/heading movement.
- Match the legacy files observed under `/assets/`: Home `icon-home.svg`, Services `icon-services.svg`, Our Work `icon-portfolio.svg`, About `icon-about.svg`, FAQs `icon-faq.svg`, Contact `icon-contact.svg`; include `/spokes/demo-1/assets/sidebar-open.svg` and `sidebar-close.svg`. Verify both businesses' source variants and states against the approved donor. Pin provenance, rights and hashes; use exact verified local artwork, not generic document glyphs, lookalikes or hotlinks. Stop if unavailable. Keep these assets in demo deployment content only.
- Supply matched legacy/baseline/candidate screenshots and a task-by-task comparison for desktop and mobile, closed/open choices and navigation. Compare control density, grouping, responsive wrapping, typography, notice prominence, spacing, rail silhouettes, CTA visibility, focus order, number of actions and navigation results. Record and correct regressions before closure. Inventory differences require explicit disposition, not silent parity claims. Owner judges equal-or-better quality on the actual candidate.

### 009 — Neutral reconciliation and candidate proof

- Before drafting, compare live platform and neutral trees with the accepted integrated 008a SHA. Record per-path disposition, not an assumed replay of historical fixes. Preserve neutral configuration and content. Verify generic selector and bar behaviour with no demo artwork, bindings or notices on neutral. Require exactly `public/uno-logo.svg` and `public/brand/uno-logo.svg` on neutral under the existing omission rule. Any contrary asset decision requires explicit architectural reconciliation before execution.
- At each order run the applicable local gates. For final proof on both pinned candidates record Windows and Linux results for `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:bootstrap`, `pnpm test:architecture`, `pnpm test:boundaries`, `pnpm test:docs` and `pnpm test:http`, plus applicable contact, privacy and distribution checks. Require exit 0, no warnings or weakened assertions. Include raw outputs, base/head, path and statistical diffs, and clean-tree evidence. Recheck ordinary neutral behaviour directly.
- For 009, capture live branch/tag/release identities and distinguish deployed SHA, code SHA and governance head. Compare historical `fb5a5df7..d54c204f` separately from `a88a506d..d54c204f`: outside deployment and governance the latter also changes `src/config/uno-serving.ts` and its qualified-authority test. Do not waive these as branding differences.
- Record Owner disposition for the candidate on the two named demo SVGs (`ashcombe-cleaning.svg`, `ashcombe-landscapes.svg`); ADR-002 requires their omission from the historical neutral starter. No wildcard waiver. Preserve neutral declarations and verify exact neutral public inventory plus zero residual diff under the approved exclusions. No worktree operations without separate written authority.
- At cached neutral `bc09fd0` both active and archived `WO-STD-005` exist; local platform baseline has archive only. REV verifies current trees and archival provenance, retires only the duplicate active copy on the affected lineage, and proves the archive blob unchanged. EP/REV reconcile ledger; MCA updates Master Plan. Do not reuse an archived ID.
- Rebuild the release package twice from the same pinned input; record command, sorted manifest/file count and matching SHA-256. Label historical digests by their own input, not as the new digest. AUD independently verifies accepted SHAs, archives, parity, digest and regression evidence in a new M-05 report. Owner live review and seal remain outstanding until separately granted.