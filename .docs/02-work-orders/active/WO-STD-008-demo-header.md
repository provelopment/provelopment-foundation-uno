---
id: WO-STD-008
class: Standard
status: Escalated
milestone: M-05
branch: wo/008-demo-header
rework_cycle: 1
base_commit: 2d926f6acc1b41458f6a964f4bd8dcc7dd8c6aa1
updated_by: REV-Tier2
---

# WO-STD-008: Four EFS selectors, demonstration graph and authored notices

## 1. Identification

- **Work-Order ID:** `WO-STD-008`
- **Title:** Four EFS selectors, demonstration graph and authored notices
- **Class:** `Standard`
- **Target Milestone:** `M-05`
- **Assignee Tier:** `EX-Tier3`
- **Branch Name:** `wo/008-demo-header`

## 2. Traceability

- **Parent Milestone:** `.docs/00-master-plan/milestones/M-05-demo-header.md`
- **Related ADRs:** `.docs/01-architecture/adrs/ADR-004-demo-presentation-authority.md`, `.docs/01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md`
- **Product Baseline Commit SHA:** `2d926f6acc1b41458f6a964f4bd8dcc7dd8c6aa1` (live `main`/`work/uno-assurance` tip, verified ancestor)
- **Planning Evidence:** `.docs/state-ledger.md` §4 — committed declaration inventory, source observations and the explicit non-rendered caveat.

## 3. Objective

Render **Facet → Site → Page → Language** as four independent, cascading, server-rendered selectors over the demonstration's four authored Facets, with per-Page visibility and one authored localized notice on every demonstration Page, leaving `/` as the non-EFS directory and ordinary or neutral installations unchanged.

## 4. Background

The committed installation has one Entity (`e_7a3knkx60eacyhca7a0cr1k6e1`) with three Facets — `foundation` (`main`, `germany`), `landscapes` (`ww`, `london`, `los-angeles`, `new-york`, `sydney`, `toronto`) and `cleaning` (`ww`) — while the Owner requires four visitor-facing Facets: **Uno Project**, **Uno demo**, **Demo Business 1**, **Demo Business 2**. The present header exposes one flat Website disclosure whose options mix every Facet's Sites, which the Owner rejected. The Owner also requires a top notice on every demonstration Page, independently of selector visibility, and the notice is authored demonstration content, never a template feature.

ADR-004 fixes the authority boundary: `manifest.json` keeps identity/publication/locale policy, `uno.config.json` keeps address bindings, and `site.config.json` gains only optional presentation policy. No destination may be invented; every target must be proven through the existing qualified pipeline.

This order deliberately excludes: top/bottom bar placement, donor sidebar artwork and the integrated legacy visual comparison (`WO-STD-008a`); neutral-template reconciliation and packaging (`WO-STD-009`); and every hosting change (`WO-STD-010`+). The rendered legacy benchmark is not an entry condition here because every mapping below is fixed from committed declarations; it remains evidence for 008a and the corrective audit.

## 5. Scope Boundary

Only these literal paths may be created, modified or deleted. Anything else fails Stage 5 review.

**Declarations and authored content**

- `deployment/efs/manifest.json`
- `deployment/uno.config.json`
- `deployment/site.config.json`
- `deployment/efs/content/uno-project-home.en-001.json` (new)
- `deployment/i18n/en-001.json`
- `deployment/i18n/en-au.json`
- `deployment/i18n/en-ca.json`
- `deployment/i18n/en-gb.json`
- `deployment/i18n/en-us.json`

**Presentation and serving**

- `src/core/efs/uno-presentation.ts` — closed schema for the optional context keys
- `src/core/efs/uno-presentation-shell.ts` — optional notice and selector-visibility types
- `src/core/i18n/uno-dictionary.ts` — the four optional selector-name keys
- `src/config/uno-shell-facts.ts` — planner-to-shell facts
- `src/config/uno-serving.ts` — context planning through qualified proof only
- `src/application/plan-uno-site-switch.ts` — Facet/Site eligibility
- `src/application/plan-uno-context-choices.ts` (new) — pure Page/Language/visibility planner
- `src/app/(site)/[...segments]/site-shell.tsx` — pass planned context to the shell
- `src/components/uno-site-shell.tsx` — the four server-rendered selectors and notice
- `src/app/globals.css` — selector row and notice presentation only

**Documentation, tests and report**

- `OPERATIONS.md`
- `tests/unit/uno-site-switch.test.ts`
- `tests/unit/uno-serving-qualified-authority.test.ts`
- `tests/unit/uno-context-choices.test.ts` (new)
- `tests/unit/uno-dictionary.test.ts`
- `.docs/03-execution/reports/EXEC-008-r0.md`

## 6. Constraints

- Create `wo/008-demo-header` from the governance commit that contains this file (`git log -1 --format=%H -- .docs/02-work-orders/active/WO-STD-008-demo-header.md`). Confirm its product tree is identical to the baseline: `git diff --name-only 2d926f6acc1b41458f6a964f4bd8dcc7dd8c6aa1..HEAD -- . ':!.docs'` must print nothing. Record both SHAs in the report; the reviewer's diff boundary is that governance commit.
- No new dependency, no lockfile change, no framework upgrade, no build-config change.
- No demo flag, demo-only component, demo-specific CSS class or mandatory core dictionary key. The notice is authored data reached through a generic optional presentation slot; a Site without it renders exactly as today.
- Author nothing you cannot source. Do not invent translations: the demonstration Sites declare `en-001`, `en-GB`, `en-US`, `en-AU` and `en-CA` only, so every authored string is English and is present in all five dictionaries where a dictionary key is used.
- Do not change an existing route, `pathPrefix`, `origin`, locale, published Page or content file, except adding the new Project records and the additions named in §7. A published URL that works today must still work after this order.
- `/` remains the non-EFS directory page. Do not register it as an EFS Page, binding or selector target.
- Keep the four selectors server-rendered and usable without scripting; no client-only state, no `useEffect` planning, no hydration-dependent labels.
- Transmissions stay OFF. No provider call, no telemetry, no analytics change, no credential, no network fixture, no deployment.
- Scratch files, if any, stay in `.temp/` and are deleted before submission.

## 7. Required Implementation

**7.1 Entity, Facets and the fourth Facet**

Add a fourth Facet record to `deployment/efs/manifest.json` under the existing entity, mirroring the `cleaning` facet's record shape exactly: `id: "uno"`, one site `project`, one Page `home`, `supportedLocales: ["en-001"]`, published, with authored `title`/`description` metadata only. Add the matching binding to `deployment/uno.config.json` as `{ "facetId": "uno", "siteId": "project", "origin": "https://uno-starter.example", "pathPrefix": "/project/" }`. `/project/` does not collide with `/`, `/germany/`, `/demo-1*/` or `/demo-2/`; assert that programmatically rather than by eye. Author `deployment/efs/content/uno-project-home.en-001.json` following `deployment/efs/content/cleaning-ww-home.en-001.json`'s envelope (`version`, `title`, `description`, `visibility`, `sections`) with existing modules only, describing Foundation Uno as the neutral starting point it is — no client, no traded business, no invented service or claim.

Leave `uno.config.json`'s existing `default` (`foundation`/`main`) and `languagePreferences` unchanged.

**7.2 The four Facets and their order**

The visitor-facing Facet list is exactly, in this order, with labels authored for the locale each Site declares — collectively `en-001`, `en-GB`, `en-US`, `en-AU` and `en-CA`, so author all five keys on every Site:

| Facet | `facetId` | Sites offered | Default Site |
| --- | --- | --- | --- |
| Uno Project | `uno` | `project` (Project) | `project` |
| Uno demo | `foundation` | `main` (Global), `germany` (Germany) | `main` |
| Demo Business 1 | `landscapes` | `ww` (Global), `london` (London), `los-angeles` (Los Angeles), `new-york` (New York), `sydney` (Sydney), `toronto` (Toronto) | `ww` |
| Demo Business 2 | `cleaning` | `ww` (Global) | `ww` |

Facet labels, Site labels and the defaults are authored presentation data in `deployment/site.config.json`, not derived from ids. The Site default is the authored Site recorded for that Site's own configuration; it is never inferred from list position or from whichever Site the visitor is on.

**7.3 Selector behavior**

- Order is visual, DOM and keyboard: Facet, Site, Page, Language, then the existing navigation.
- A selector whose eligible set has one member is **not** a dropdown: it renders the single choice as static text, with the current choice exposed to assistive technology. Against today's declarations that means, exactly: Facet is a four-option `<select>` on every demonstration Page; Site is a `<select>` on Uno demo (two Sites) and Demo Business 1 (six Sites) and static on Uno Project and Demo Business 2 (one Site each); Page is a `<select>` wherever the selected Site publishes more than one Page and static on Uno Project; Language is static everywhere, because every demonstration Site declares exactly one locale. A Site that later declares a second locale turns Language into a `<select>` with no code change.
- A selector with two or more eligible members is a labelled `<select>` with every eligible option present and the current choice selected. No option is ever empty, and no option navigates by script.
- Changing Facet offers that Facet's Sites with its authored default selected. Changing Site offers that Site's published Pages. Changing Page or Language keeps the current Facet and Site.
- Every option's destination comes from the qualified proof already used for the Website selector (`src/application/plan-uno-site-switch.ts` through `src/config/uno-serving.ts`). A Page option exists only when that Page is published for the selected Site and resolved through that Site's qualified binding; an unqualified or rejected target is not rendered as an option at all.
- Language options are the selected Site's declared `supportedLocales`, using the existing language naming, `language.current` and `language.preferred` semantics unchanged. A locale declared by one Site is not offered on another Site that does not declare it.
- The selector names come from four new **optional** dictionary keys (`context.facet`, `context.site`, `context.page`, `context.language`) present in all five dictionaries. Absent keys fall back to existing generic dictionary entries, so an installation that ships older dictionaries still renders.

**7.4 Counterpart Pages and no-match behavior**

Per-Site `context.pageGroups` maps a published `pageId` to an authored group name. Switching Site while a group is present lands on the Page carrying the same group in the target Site when that Page is published there; otherwise it lands on the target Site's authored Home. Author groups for `about`, `offerings`, `contact`, `faqs` and `testimonials` across the seven demonstration Sites that publish those Pages. Deliberately leave the legal Pages ungrouped so the no-match path is real and observable rather than hypothetical. Group names are authored data; never derive a counterpart from a slug, a title or an index.

**7.5 Selector visibility**

Every selector is visible by default. Per-Site `context.selectors` and per-Page `context.pages["<pageId>"].selectors` may set `facet`, `site`, `page` or `language` to `false`. An unset or unrecognised value means visible; a hidden selector is omitted from the DOM entirely (not rendered empty, disabled or visually clipped), and hiding it must never disable navigation the visitor still needs — hide a selector only where the remaining controls reach every eligible destination. Author exactly one per-Page override to prove the mechanism: `landscapes` Site `ww`, Page `contact`, `language: false`, with every other Page of that Site unchanged. Visibility is authored content and is edited in `site.config.json`, never in code.

**7.6 The demonstration notice**

Each of the seven demonstration Sites carries authored `context.notice` text keyed by locale — write all five keys so a Site may adopt any locale without a code change, while each Site renders the entry for the one locale it declares — and it renders as one plain paragraph with `role="note"` on **every** Page of that Site: below the selector row and above the Page's first heading or hero, inside the same reading column as the Page content, in both the bar and sidebar compositions and at every width.

- **Uno Project** and **Uno demo**: `This is a demonstration website for Foundation Uno. Nothing here is a real business or an offer.`
- **Demo Business 1** and **Demo Business 2**: `This is a demo site, not a real business. Names, prices and contact details are examples.`

The notice is mandatory demonstration content: it is not dismissible, not stored, not conditional on locale detection, and not affected by selector visibility. It must be present on direct entry to any demonstration Page, on every redirected or resolved final URL, and after a client-side history change. A Site without `context.notice` — every neutral and ordinary installation — renders no notice and no empty wrapper.

## 8. Acceptance Criteria

Measurable, verified by the commands in §9. Each numbered item is a review checkpoint.

1. `pnpm build` exits 0 with no new warning introduced by this change.
2. Every previously published demonstration URL still returns its existing content and status; `uno.config.json`'s ordered `pathPrefix` list differs from the baseline only by the appended `/project/` binding.
3. Programmatic assertion: all ten `pathPrefix` values are unique, `/project/` collides with none of them, and the root binding is still `foundation`/`main`.
4. `GET /demo-1-london/offerings` renders four labelled controls in DOM order Facet, Site, Page, Language. Facet is a `<select>` with exactly four options in the order Uno Project, Uno demo, Demo Business 1, Demo Business 2, with Demo Business 1 selected. Site is a `<select>` with exactly six options (Global, London, Los Angeles, New York, Sydney, Toronto) with London selected. Page is a `<select>` with Offerings selected. Language is static text naming the current locale, `en-GB`, with no `<select>`.
5. `GET /demo-2/` renders a static Site value (Global, no Site `<select>`), a Page `<select>`, a Facet `<select>` with four options and Demo Business 2 selected, and static `en-001` for Language.
6. `GET /project/` renders a Facet `<select>` with four options and Uno Project selected, plus static Site, Page and Language values and no `<select>` for those three, and the Uno Project notice. No control on that Page offers a business Site or a business Page.
7. `GET /germany/` offers exactly two Site options (Global, Germany) with Germany selected, a Page `<select>` containing Berlin and Frankfurt, and static `en-001` for Language.
8. Each of the seven demonstration Sites shows its facet's exact notice text on every Page listed in §9.5, including on direct entry, and `GET /` shows no notice at all.
9. From `GET /demo-1/about`, choosing Demo Business 2 resolves to Cleaning's `about` Page when that Page is published with the same group; it must never resolve to a 404. From a demonstration legal Page that carries no group, choosing another Site lands on that Site's authored Home.
10. The authored override hides Language on `landscapes`/`ww`/`contact` only: that URL has no Language control while `landscapes`/`ww`/`about` and every other Page still does.
11. Keyboard traversal reaches the four controls in visual order with no trap; each `<select>` commits with Enter/Space and navigates to the chosen option's own destination.
12. With scripting disabled, all four selectors are present with correct selections, every option carries a real destination, and the notice is present.
13. No page derives the notice or the selector set from a code flag: `git grep -n -iE "isDemo|showNotice|demoMode" -- src/` returns nothing. The notice is reachable only through `context.notice`.
14. With the whole `context` block removed from a copy of the configuration, the shell renders no notice, no empty wrapper and no selector row, and the existing neutral tests pass unchanged.
15. `pnpm lint`, `pnpm typecheck`, `pnpm test` and the targeted suites in §9 pass; unit coverage includes the new planner.
16. `OPERATIONS.md` documents the four selectors, the notice, the visibility keys, the group keys, the `/project/` binding and how to change each without code.

## 9. Verification Requirements

Run all of the following locally on `wo/008-demo-header` and paste the actual terminal output, not a summary, into the execution report.

**9.1 Static and unit gates** — every one must exit 0.

```
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:bootstrap
pnpm test:architecture
pnpm test:boundaries
pnpm test:docs
```

**9.2 Targeted suites** — `pnpm test -- tests/unit/uno-site-switch.test.ts tests/unit/uno-serving-qualified-authority.test.ts tests/unit/uno-context-choices.test.ts`. The new planner's cases must cover: four-facet order; singleton collapse for each of the four selectors from real declared counts (Facet 4, Uno demo Sites 2, Demo Business 1 Sites 6, every Site's locale 1); per-Page override resolution including unset and unrecognised values; counterpart resolution and the ungrouped fallback to Home; and rejection of an unqualified target.

**9.3 Runtime HTTP** — `pnpm build && pnpm start` on an ephemeral port bound to `127.0.0.1`, then `pnpm test:http` with its health host set to loopback (or the equivalent host-qualified request made directly), plus explicit `curl -sS -o /dev/null -w '%{http_code} %{redirect_url}\n'` checks for:

`/`, `/germany/`, `/project/`, `/demo-1/`, `/demo-1/about`, `/demo-1-london/`, `/demo-1-london/offerings`, `/demo-1-los-angeles/`, `/demo-1-new-york/`, `/demo-1-sydney/`, `/demo-1-toronto/`, `/demo-2/`, `/demo-2/about`, `/demo-2/contact`.

Every one must be 200 after any declared redirect, and every final body must contain that Site's notice text and the four control labels.

**9.4 Configuration assertions** — a short `node -e` check, output pasted: unique `pathPrefix` values, `/project/` collision-free, root binding unchanged, ten bindings total, and the seven demonstration Sites present in `site.config.json` with a notice entry for each Site's declared locale.

**9.5 Rendered matrix** — with Playwright already in the repository's dev dependencies, report for each case: control set and order, each selection, notice text and position, first navigation request and status, any redirect chain, final URL, Back state, and whether the case ran.

- Start URLs: `/`, `/germany/`, `/project/`, `/demo-1/`, `/demo-1-london/offerings`, `/demo-1/about`, `/demo-2/`, `/demo-2/about`.
- Widths: 360, 932, 1280 CSS px.
- Scripting: on and off.
- Fresh browser context per case; no shared storage.

Explicitly mark any case you could not run and say why. Do not report a browser default as an observation.

## 10. Evidence Requirements

`.docs/03-execution/reports/EXEC-008-r0.md` must contain, in this order:

1. The governance commit and baseline SHA actually branched from, and `git diff --name-only <governance-base>..HEAD` proving every changed path is inside §5.
2. `git diff --stat` and the exact `git log --oneline` of the branch.
3. Verbatim output of §9.1, §9.2, §9.3 and §9.4.
4. The §9.5 matrix as a table, with per-case verdicts and a separate list of unrun cases.
5. An acceptance table mapping §8 items 1–16 to the evidence proving each, naming the artifact and line, or the command and its output.
6. Deviations: anything done differently from §7 and why, or `None`.
7. Confirmation that `.temp/` is empty and that transmissions, providers, deployments, DNS, tags and unrelated infrastructure were untouched.

Screenshots are optional and, if kept, stay in `.temp/` and are not committed.

## 11. Prohibitions and Rollback

Do not: push, open a PR, deploy, provision, spend, mutate DNS, activate a provider, send traffic off the loopback interface, tag, seal, or run `git worktree`, `git reset --hard`, `git filter-repo`, force-push or any submodule mutation. Do not edit `.docs/` outside the report path in §5. Do not modify archived orders, audits or the state ledger; only REV updates the ledger. Do not add tests that assert on mocks, the harness or other tests.

Rollback is local and total: `git switch <governance-base>`, then delete `wo/008-demo-header`. The branch is unpushed and no shared state is touched, so no other recovery step is required.

## 12. Dependencies and Assumptions

- **Depends on:** accepted ADR-004 and ADR-005, the committed declaration inventory in `.docs/state-ledger.md` §4, and the qualified switch pipeline already present at the baseline.
- **Blocks:** `WO-STD-008a` (bar placement, artwork, integrated comparison), then `WO-STD-009` (neutral parity and package) and the M-05 corrective audit.
- **Stated assumption:** every identity, binding, locale and Page id above is read from the committed declarations at the baseline, not guessed. If any differs when you start, stop and report the difference rather than adapting the mapping — a changed declaration invalidates §8 items 4–10 and returns the order to EP.
- **Stated assumption:** no rendered legacy benchmark is required to implement this order, because every mapping is fixed above. Visual parity against the legacy demos is `WO-STD-008a`'s and the corrective audit's evidence obligation, not a condition of 008.

## 13. Commit and Handoff

Commit on `wo/008-demo-header` in reviewable units, each message naming `WO-STD-008`. Final state: the implementation, the tests, `OPERATIONS.md` and `EXEC-008-r0.md`. Then submit to closure REV with the branch name, the governance base SHA, `HEAD`, the changed-path list and the report path. Do not request a further cycle without recording what changed; the second closure failure escalates to MCA.

```text
NEXT-AGENT HANDOFF
Target: Reviewer (REV — Tier 2), Stage 5 closure
Work order: .docs/02-work-orders/active/WO-STD-008-demo-header.md
Branch: wo/008-demo-header
Governance base: <SHA of the commit containing the order>
Head: <SHA>
Report: .docs/03-execution/reports/EXEC-008-r0.md
Check first: git diff --name-only <governance-base>..HEAD must be inside §5,
then §8 items 4-14 against the reported evidence.
```

## 14. Review and Approval

- **Stage 5 resubmission, 2026-12-16:** Escalated at `d5537ab` after cycle 1; see [REV-008-r1](../../04-reviews/reports/REV-008-r1.md). Branch execution halted pending MCA disposition; no further EX cycle.

- **Drafted:** EP-Tier2, 2026-12-15.
- **Stage 3 review:** `.docs/04-reviews/reports/REV-M05-stage3.md` — approved for dispatch, with the conditions recorded there.
- **Authorisation:** implementation on `wo/008-demo-header` only, from the governance base named in §6, within §5. Milestone progression, `008a` and every later order each need their own review.
