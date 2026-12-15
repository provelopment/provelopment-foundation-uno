---
id: STATE-LEDGER
status: M-05 Stage 2 planning blocked — Owner sealing on hold
updated_by: EP-Tier2
updated_at: 2026-12-15
baseline_commit: c44e29c8cc113a233d1e79d5fc6d42304dbb31ce
gate1_signoff_commit: 4398d606952a5f35033d18a14cf371b4c1e32b3c
gate2_signoff_commit: b9333cb266da59bda1877584d1c33bcd8072879a
gate3_signoff_commit: cc48fdd2d10d47d22d7f079daf37171be21c0d21
gate4_signoff_commit: d16c1571d35804c85134c20346ac57753993c826
planning_base_commit: 72c3c3342047c1172b9ac0815bb83643b3873692
---

# Foundation Uno — Burn-Down State Ledger

Follow the [Master Plan](00-master-plan/master-plan.md), [M-05](00-master-plan/milestones/M-05-demo-header.md), and [ADR-003](01-architecture/adrs/ADR-003-demo-header-context.md). Historical audit sign-offs above identify prior gates only; they do not certify an M-05 candidate. The [Gate 4 report](05-audits/reports/AUD-M04-sealing.md) and closed work-order archives remain unchanged. Owner live acceptance, release tagging and final sealing are on hold.

## 1. Active Milestone & Audit Gate Burn-Down Queue

| Remaining item | State | Required next action |
| --- | --- | --- |
| M-05 demo header and disclosure | Stage 2; prerequisites incomplete | EP completes rendered reference comparison and authority mapping before drafting 008; REV must authorise implementation. |
| M-05 neutral and release reconciliation | Dependent; blocked | Pin accepted 008 code, verify live refs, resolve named assets and archive provenance before finalising 009. |
| Independent M-05 corrective audit | Not commissioned | Audit the accepted candidate pair, regression evidence and reproducible package; MCA reviews findings. |
| Owner live review and sealing | Hold | Separate Owner acceptance and tag/seal authority after corrective audit. |

## 2. Active Work-Order Queue (`.docs/02-work-orders/active/`)

| Proposed ID | Intended branch | Planning state and dependency |
| --- | --- | --- |
| WO-STD-008 | `wo/008-demo-header` | Not drafted or approved. First complete M-05's pre-draft comparison, explicit demo opt-in, published route/locale authority, counterpart identity and exact file whitelist. |
| WO-STD-009 | `wo/009-neutral-reconciliation` | Not drafted or approved. Depends on accepted 008, live lineage/ID verification, named SVG disposition and bounded parity scope. |

No EX authorisation is issued. IDs 008 and 009 are absent from the inspected platform and cached neutral work-order trees; availability on live lineages remains unverified. Platform HEAD has no active work-order file. Cached neutral `bc09fd0869183fcda4ec772ef019eeda1490f061` contains both active and archived `WO-STD-005-neutral-template-sync.md`. REV must verify current lineage and archival provenance before retiring only a duplicate active copy. EP has not modified either copy or the neutral branch.

## 3. Outstanding Evidence and Planning Blockers

1. **Live identities:** GitHub connection is pending. Local and remote-tracking refs are not proof of live GitHub or deployed state. At inspection, local `main` and cached `origin/main` name `2d926f6acc1b41458f6a964f4bd8dcc7dd8c6aa1`; local `template/neutral` names `106d54ef8ed3315432265e8892ad12d235d43d25`, while cached `origin/template/neutral` names `bc09fd0869183fcda4ec772ef019eeda1490f061`. Verify branches, tags, releases and deployment identity separately. No fetch, push, publication or deployment was performed in this EP stage.
2. **Rendered reference comparison — partial, not acceptance:** At 360/932/1280 CSS px Foundation `https://foundation.provelopment.com/ww/en` rendered separate native selects: Explore our sites (4 choices) and Language (9 choices). At 360/932 CSS px Web-1 reference `https://demo-1.provelopment.com/ww/en` rendered Explore our sites, Layout, Location (14 choices) and Language (9 choices) with scripting disabled; its existing “Demonstration website” copy is not the M-05 warning. This is a notice-placement reference only, not a destination contract or proof of no-script switching. Uno’s `/` directory linked to the global and regional Sites; `/demo-1/en-001` at 932 px and `/demo-1-london/en-gb` at 360/932/1280 px rendered a flat Website disclosure, not a Facet/Page/Language trio. The London disclosure contained nine Site links. Intermittent browser transport/viewport failures left gaps. Still required: complete the rendered comparison, including destination behavior when a page or translation is absent; retain the separate 360/932/1280 px, bar/sidebar, scripting-off keyboard and before/after screenshot acceptance matrix for the eventual implementation.
3. **Authority mapping — MCA decision required before 008:** `deployment/uno.config.json` supplies qualified Site bindings and one installation default; `deployment/efs/manifest.json` supplies per-Site locale policy and per-Page publication/representations; qualified serving proves a unique public candidate against the canonical address. Same-Site Language uses the served Page’s discovery alternates. The current flat Website switch tries matching `routePath` and locale, then proves default Home; that is not cross-facet counterpart identity or the ADR-003 localized-Home fallback. The committed demo Sites each declare just one locale (`en-001`, `en-GB`, `en-US`, `en-AU` or `en-CA` depending on Site), so they cannot demonstrate a successful same-Site language change. `landscapes/ww` declares Portfolio; `cleaning/ww` does not. No validated demo opt-in, cross-facet counterpart mapping, per-facet default or authored Facet display label was identified in the inspected declarations. MCA must specify where those declarations live and how they are validated, or explicitly authorize named Site choices in place of defaults. Clarify whether sibling Site Home links in Page groups explicitly change Site, and approve a same-Site multilingual evidence source and expected singleton Language behavior. Do not infer authority from SEO prose, asset names, prefixes or matching routes. Keep the 008 whitelist unset until these decisions are recorded.
4. **Historical versus current parity:** Read-only local comparisons outside `deployment/` and `.docs/` confirm `fb5a5df77be5f259a11cbd950c4d38bb50531e0c..d54c204f77a938b75ab0a5fb6fc123c0bc71306d` differs in `public/brand/ashcombe-cleaning.svg` and `public/brand/ashcombe-landscapes.svg`. The separate comparison `a88a506d29c71887f5b66e5d38c2531405beeddf..d54c204f77a938b75ab0a5fb6fc123c0bc71306d` additionally differs in `src/config/uno-serving.ts` and `tests/unit/uno-serving-qualified-authority.test.ts`. Neither of the latter paths differs between `a88a506d` and cached neutral `bc09fd0`; this is not full parity or live-branch proof. Cached neutral and platform HEAD carry the same archived 005 blob; cached neutral also carries a different active blob of the same ID, pending REV provenance and disposition. Obtain named Owner disposition for both SVGs; ADR-002's neutral omission rule remains in force absent an authorised change.
5. **Master Plan replacement review:** The complete prior plan at `2d926f6` was inspected. Its removed material consists of historical provenance/candidate claims and the former Stage 8 checklist, not an additional open engineering milestone. Historical provenance remains in Git and audit reports. Do not reinstate its unsupported `a88a506d`/`d54c204f` parity claim or implicit worktree-pruning/publication instructions. MCA retains authority over further Master Plan changes.
6. **Candidate proof:** No M-05 code pair, accepted implementation SHA or new package digest exists yet. Prior digest `adaddfb5f4121151e89dd983373ed32d94bb5d996fe98e697c0d6d6f48ce09d5` is historical, not M-05 evidence. Require two builds from one pinned input, sorted manifest/file count and matching SHA-256, full applicable local gates on both lineages, independent audit and separate Owner acceptance.

## 4. EP Continuation Boundary

The MCA handoff was visibly verified on `mca/m05-demo-header` at `72c3c3342047c1172b9ac0815bb83643b3873692`, with a clean tracked working tree. Its diff from `2d926f6acc1b41458f6a964f4bd8dcc7dd8c6aa1` contains exactly the Master Plan, M-05 specification and ADR-003. This EP stage changes only this ledger, recording remaining work rather than authorising execution. No production implementation or browser acceptance testing has occurred. Do not report unrun lint, typecheck, test or build gates as passing. Keep transmitting integrations OFF; no worktree mutation without separate written Owner authority.
