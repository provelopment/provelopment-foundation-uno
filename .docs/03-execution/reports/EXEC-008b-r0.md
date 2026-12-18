# EXEC-008b-r0 — independent verification of unchanged WO-STD-008

## 1. Scope statement

- **Single committed path (the only EX change on this branch):** `.docs/03-execution/reports/EXEC-008b-r0.md`
- **Branch:** `wo/008b-demo-header-verification`
- **One sentence naming the three defects this report exists to close:** this report produces independent browser and gate evidence on the unchanged frozen product tree `d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc` to close the four missing Facet/Site keyboard activations, the unreconciled §9.5 case count (48 + 48 = 96 enumerated cells, not 102), and the missing per-cell navigation and Back records — without altering any product code, configuration, test, earlier order, earlier report or ledger entry.

**Disposition of this verification (verification only).** All nine gates exit 0 on the untouched tree; the `isDemo|showNotice|demoMode` grep is empty; the five keyboard rows (K1–K4 and the re-run Page rows) are produced; 96 of 96 enumerated cells (48 literal starts + 48 canonical rows, each × 3 widths × scripting on/off) are run with none unrun; every applicable cell records its first navigation request and status, redirect chain, final URL and an observed Back URL with restored selection and notice; 14/14 notices compare byte-for-byte with `deployment/site.config.json`; `/` is 200 with no notice and no row; the single `language: false` override is intact; no horizontal overflow is observed at 360, 932 or 1280 px. No product defect, scope conflict or drift was found. This report does not close WO-STD-008 and does not authorise WO-STD-008a; only independent REV may determine closure.

**Procedural adaptations applied (recorded, not silent):** assignment UNO-M05-02 r2 adaptation 1 replaces the inherited "the branch stays unpushed / do not push" with a normal fast-forward publication of this single report commit to `wo/008b-demo-header-verification`; adaptation 2 keeps the technical report (this file, on the lineage ref) separate from the mandatory SEAOP execution report on `seaop/communication`; adaptation 3 applies G05 ownership-limited cleanup instead of blanket cleanup. No substantive threshold is relaxed.

## 2. Provenance

| Item | Value |
| --- | --- |
| Governance base of the inherited order | `4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda` |
| Planning head (contains the order) | `1b17c393cf167003d2bd2f3037123ee9b83f6344` |
| Verified product head (unchanged) | `d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc` |
| Escalation base named by REV | `4b92184fdae1aed19b59bd4498643573d580f800` |
| Governance base of WO-STD-008 | `0b624315f492a6cda14b52f424cead4b0bd2c0e7` |
| Technical baseline | `2d926f6acc1b41458f6a964f4bd8dcc7dd8c6aa1` |
| Lineage tree at HEAD (`HEAD^{tree}`) | `e785e48e7ff5cab322d83db3f621bdb7ba321c4e` |
| Main at verification | `0f615e3215df388f23aea536a7414efdad627f57` |
| `HEAD` during evidence collection | `1b17c393cf167003d2bd2f3037123ee9b83f6344` (this report is the one commit on top of it) |
| OS | Microsoft Windows NT 10.0.26300.0 / Microsoft Windows 11 Pro |
| Node / pnpm | `v26.13.1` / `11.6.0` |
| Next.js / Playwright (already present; nothing installed) | `16.4.6` / `1.65.1` |
| Playwright `waitUntil` condition | `'load'` on every `page.goto` and every `page.goBack` |
| Browser contexts | one fresh `browser.newContext({ viewport: { width, height: 850 }, javaScriptEnabled })` per cell/case, closed afterwards; no shared storage |
| Loopback server | `pnpm exec next start -H 127.0.0.1 -p 3311` with `UNO_CANONICAL_ORIGIN=http://127.0.0.1:3311` and `NEXT_TELEMETRY_DISABLED=1` set for that process only |
| External traffic control | every browser context aborts and records any request whose host is not `127.0.0.1`; recorded attempts across all runs: **0** |
| Scratch | `.temp/ex-run/` inside the project `.temp/`; deleted before submission (never committed) |

## 3. Diff and history

Observed at the start, before any test and on the untouched tree:

```
$ git status --porcelain
(no output)

$ git log -1 --format=%H -- .docs/02-work-orders/active/WO-STD-008b-demo-header-verification.md
1b17c393cf167003d2bd2f3037123ee9b83f6344

$ git rev-parse HEAD
1b17c393cf167003d2bd2f3037123ee9b83f6344

$ git rev-parse HEAD^
4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda

$ git diff --name-only 4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda..HEAD
.docs/02-work-orders/active/WO-STD-008b-demo-header-verification.md

$ git merge-base --is-ancestor 4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda HEAD ; echo $?
0

$ git merge-base --is-ancestor d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc HEAD ; echo $?
0

$ git diff --name-only d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc..HEAD -- . ':!.docs'
(no output)
exit code 0

$ git diff --stat d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc..HEAD -- . ':!.docs'
(no output)
exit code 0
```

Product identity was re-checked after all browser evidence and before staging this report: the same two commands printed no output with exit code 0.

With exactly this report staged on top of the planning head (the exact tree this report commit has):

```
$ git diff --name-only 4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda
.docs/02-work-orders/active/WO-STD-008b-demo-header-verification.md
.docs/03-execution/reports/EXEC-008b-r0.md

$ git diff --stat 4e5b57eb7a3e12434b95f1f9e68b69f08ee1cbda
.../active/WO-STD-008b-demo-header-verification.md |  300 ++++
 .docs/03-execution/reports/EXEC-008b-r0.md         | 1516 ++++++++++++++++++++
 2 files changed, 1816 insertions(+)
```

Branch history (`git log --oneline`, 15 most recent):

```
1b17c39 (HEAD -> wo/008b-demo-header-verification, origin/wo/008b-demo-header-verification) EP (Stage 2): draft WO-STD-008b report-only verification order for M-05 demo header
4e5b57e (wo/008-demo-header) MCA: decompose WO-STD-008 Stage 5 escalation into independent verification and closure review
4b92184 Record WO-STD-008 cycle-1 closure review and MCA escalation
d5537ab docs(wo-std-008): name the resubmission head without a stale sha
155d44b docs(wo-std-008): correct the stripped-configuration test note
63fbfc2 docs(wo-std-008): record the cycle-1 remediation and its evidence
d85e57f fix(wo-std-008): resolve a context choice through planUnoServingPage
66172b1 Record Stage 5 rework decision for WO-STD-008
786f7a8 docs(wo-std-008): record execution evidence and hand off to closure review
a022b54 test(wo-std-008): cover the four-selector planner and the committed address prefixes
4a14e94 feat(wo-std-008): four EFS selectors, fourth Facet and authored notices
0b62431 (mca/m05-plan-revision) Correct WO-STD-008 locale and Facet assertions against manifest
ffdc1a5 Draft and approve WO-STD-008 for execution dispatch
31fbe10 Address 008 handoff to the Execution Agent and clarify dispatch gate
d6c8767 Record independent Stage 2 planning review and verification handoff
```

## 4. Gate output

All nine gates were run in the required order on the untouched tree, in a fresh PowerShell 7 process with `UNO_CANONICAL_ORIGIN` absent. Absence evidence:

```
$ Get-ChildItem Env:UNO_CANONICAL_ORIGIN
Get-ChildItem Env:UNO_CANONICAL_ORIGIN -> Cannot find path 'UNO_CANONICAL_ORIGIN' because it does not exist.
```

### 4.1 `pnpm lint` — exit 0

```
$ eslint .
```

### 4.2 `pnpm typecheck` — exit 0

```
$ tsc --noEmit
```

### 4.3 `pnpm test` — exit 0

```
$ vitest run tests/unit --exclude "**/.temp/**" --exclude "**/.working-trees/**"

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.12 [39m[90mC:/Users/Sean/Documents/Provelopment/00.foundation-uno[39m

 [32mΓ£ô[39m tests/unit/uno-brand-asset.test.ts [2m([22m[2m21 tests[22m[2m)[22m[32m 271[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-request-body.test.ts [2m([22m[2m11 tests[22m[2m)[22m[33m 380[2mms[22m[39m
     [33m[2mΓ£ô[22m[39m returns at the deadline even when the stream never finishes cancelling [33m 307[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-declaration-identity.test.ts [2m([22m[2m3 tests[22m[2m)[22m[32m 102[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-uno-site-publication-inputs.test.ts [2m([22m[2m48 tests[22m[2m)[22m[32m 165[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-page-header-pipeline.test.ts [2m([22m[2m25 tests[22m[2m)[22m[33m 421[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/u05-transport-security.test.ts [2m([22m[2m14 tests[22m[2m)[22m[33m 642[2mms[22m[39m
     [33m[2mΓ£ô[22m[39m pins the resolver to the checked address and disables pooling [33m 501[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/page-document.test.ts [2m([22m[2m153 tests[22m[2m)[22m[32m 196[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-source-resolution-pipeline.test.ts [2m([22m[2m35 tests[22m[2m)[22m[33m 611[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-confined-source-reader.test.ts [2m([22m[2m57 tests[22m[2m)[22m[33m 611[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-uno-route-address.test.ts [2m([22m[2m67 tests[22m[2m)[22m[32m 229[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-uno-discovery-policy.test.ts [2m([22m[2m19 tests[22m[2m)[22m[32m 132[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/u04-verification-modules.test.mjs [2m([22m[2m43 tests[22m[2m)[22m[33m 333[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-governed-page-facts.test.ts [2m([22m[2m14 tests[22m[2m)[22m[32m 229[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-page-sections.test.ts [2m([22m[2m65 tests[22m[2m)[22m[32m 166[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-contact-authorization-equivalence.test.ts [2m([22m[2m5 tests[22m[2m)[22m[32m 107[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-resend-transport.test.ts [2m([22m[2m5 tests[22m[2m)[22m[32m 172[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-governed-public-contact.test.ts [2m([22m[2m23 tests[22m[2m)[22m[33m 839[2mms[22m[39m
     [33m[2mΓ£ô[22m[39m resolves both channels from the committed authority and keeps the form independent of them [33m 791[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-i18n-migration.test.ts [2m([22m[2m7 tests[22m[2m)[22m[32m 120[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/u05-contact-delivery.test.ts [2m([22m[2m34 tests[22m[2m)[22m[32m 96[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-manifest-graph.test.ts [2m([22m[2m95 tests[22m[2m)[22m[32m 214[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-foundation-families.test.ts [2m([22m[2m228 tests[22m[2m)[22m[33m 542[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-uno-committed-locales.test.ts [2m([22m[2m26 tests[22m[2m)[22m[32m 93[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-media-authority.test.ts [2m([22m[2m5 tests[22m[2m)[22m[32m 297[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-media-address.test.ts [2m([22m[2m7 tests[22m[2m)[22m[33m 318[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-uno-config.test.ts [2m([22m[2m55 tests[22m[2m)[22m[32m 70[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-uno-page-delivery-candidate.test.ts [2m([22m[2m25 tests[22m[2m)[22m[33m 1120[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-connect-contact.test.ts [2m([22m[2m18 tests[22m[2m)[22m[32m 66[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-page-assets.test.ts [2m([22m[2m11 tests[22m[2m)[22m[32m 51[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-rail-icons.test.tsx [2m([22m[2m11 tests[22m[2m)[22m[32m 41[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-uno-committed-base.test.ts [2m([22m[2m22 tests[22m[2m)[22m[32m 42[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-module-migration.test.ts [2m([22m[2m10 tests[22m[2m)[22m[32m 62[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-property-facts.test.ts [2m([22m[2m41 tests[22m[2m)[22m[32m 48[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-uno-page-header.test.ts [2m([22m[2m41 tests[22m[2m)[22m[32m 39[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-dictionary.test.ts [2m([22m[2m25 tests[22m[2m)[22m[32m 45[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/page-authoring-policy.test.ts [2m([22m[2m26 tests[22m[2m)[22m[32m 35[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/u05-action-assurance.test.ts [2m([22m[2m8 tests[22m[2m)[22m[32m 42[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-uno-canonical-base.test.ts [2m([22m[2m57 tests[22m[2m)[22m[32m 56[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-rail-contract.test.tsx [2m([22m[2m8 tests[22m[2m)[22m[32m 36[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-contact-enquiry.test.ts [2m([22m[2m38 tests[22m[2m)[22m[32m 41[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/u04-features-representation.test.ts [2m([22m[2m8 tests[22m[2m)[22m[32m 51[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-family-list-links.test.ts [2m([22m[2m9 tests[22m[2m)[22m[32m 49[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-layout-grid-migration.test.ts [2m([22m[2m4 tests[22m[2m)[22m[32m 38[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-business-projection.test.ts [2m([22m[2m15 tests[22m[2m)[22m[32m 35[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-properties.test.ts [2m([22m[2m46 tests[22m[2m)[22m[32m 27[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/resolve-declared-page-source.test.ts [2m([22m[2m23 tests[22m[2m)[22m[32m 33[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-uno-public-discovery.test.ts [2m([22m[2m11 tests[22m[2m)[22m[32m 25[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/safe-author-url.test.ts [2m([22m[2m27 tests[22m[2m)[22m[32m 39[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-family-markdown.test.ts [2m([22m[2m42 tests[22m[2m)[22m[32m 38[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-page-extension.test.ts [2m([22m[2m5 tests[22m[2m)[22m[32m 34[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-site-navigation.test.ts [2m([22m[2m18 tests[22m[2m)[22m[32m 35[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/capability-registry.test.ts [2m([22m[2m14 tests[22m[2m)[22m[32m 26[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-seo.test.ts [2m([22m[2m20 tests[22m[2m)[22m[32m 45[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-identity.test.ts [2m([22m[2m19 tests[22m[2m)[22m[32m 20[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-module-registry.test.ts [2m([22m[2m10 tests[22m[2m)[22m[32m 24[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-locales.test.ts [2m([22m[2m36 tests[22m[2m)[22m[32m 26[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-language-lifecycle.test.ts [2m([22m[2m17 tests[22m[2m)[22m[32m 22[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-video-embeds.test.ts [2m([22m[2m14 tests[22m[2m)[22m[32m 17[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-request-integrity.test.ts [2m([22m[2m21 tests[22m[2m)[22m[32m 23[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-manifest-facts-authoring.test.ts [2m([22m[2m8 tests[22m[2m)[22m[32m 39[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-owned-media.test.ts [2m([22m[2m12 tests[22m[2m)[22m[32m 20[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-place.test.ts [2m([22m[2m13 tests[22m[2m)[22m[32m 15[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-analytics-outcome.test.ts [2m([22m[2m11 tests[22m[2m)[22m[32m 34[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-context-choices.test.ts [2m([22m[2m12 tests[22m[2m)[22m[32m 34[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-actions.test.ts [2m([22m[2m17 tests[22m[2m)[22m[32m 20[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-application-links.test.ts [2m([22m[2m7 tests[22m[2m)[22m[32m 16[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/page-route-path.test.ts [2m([22m[2m22 tests[22m[2m)[22m[32m 18[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-action-resolvers.test.ts [2m([22m[2m7 tests[22m[2m)[22m[32m 11[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-safe-redirect-query.test.ts [2m([22m[2m13 tests[22m[2m)[22m[32m 13[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/u07-deploy-origin.test.ts [2m([22m[2m9 tests[22m[2m)[22m[32m 14[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-site-switch.test.ts [2m([22m[2m13 tests[22m[2m)[22m[32m 15[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-contact-delivery-policy.test.ts [2m([22m[2m6 tests[22m[2m)[22m[32m 10[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-return-link.test.ts [2m([22m[2m5 tests[22m[2m)[22m[32m 11[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-contact-abuse-limits.test.ts [2m([22m[2m7 tests[22m[2m)[22m[32m 10[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-interaction-island.test.tsx [2m([22m[2m7 tests[22m[2m)[22m[32m 11[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-module-contract.test.ts [2m([22m[2m3 tests[22m[2m)[22m[32m 8[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-contact-protection.test.ts [2m([22m[2m8 tests[22m[2m)[22m[32m 10[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-props-primitives.test.ts [2m([22m[2m4 tests[22m[2m)[22m[32m 7[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-preference-href.test.ts [2m([22m[2m4 tests[22m[2m)[22m[32m 4[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-layout-stack-capability.test.ts [2m([22m[2m3 tests[22m[2m)[22m[32m 7[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-uno-site-address-alias.test.ts [2m([22m[2m10 tests[22m[2m)[22m[32m 5[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-serving-qualified-authority.test.ts [2m([22m[2m9 tests[22m[2m)[22m[33m 4669[2mms[22m[39m
     [33m[2mΓ£ô[22m[39m publishes discovery and the sitemap under the stated origin [33m 4073[2mms[22m[39m
     [33m[2mΓ£ô[22m[39m projects authored routeTarget links under the stated hosted origin instead of falling back to disk selection [33m 413[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-discovery-source-cache.test.ts [2m([22m[2m7 tests[22m[2m)[22m[33m 4952[2mms[22m[39m
     [33m[2mΓ£ô[22m[39m still plans a real authority's discovery twice, unchanged [33m 4946[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/efs-uno-published-page.test.ts [2m([22m[2m30 tests[22m[2m)[22m[33m 8521[2mms[22m[39m
     [33m[2mΓ£ô[22m[39m lists exactly the committed address shapes [33m 5526[2mms[22m[39m
     [33m[2mΓ£ô[22m[39m plans public discovery, robots and sitemap from the same authority [33m 2383[2mms[22m[39m
 [32mΓ£ô[39m tests/unit/uno-discovery-isolation.test.ts [2m([22m[2m10 tests[22m[2m)[22m[33m 23182[2mms[22m[39m
     [33m[2mΓ£ô[22m[39m baseline: the plan, the sitemap and one Page all answer from the copy [33m 3106[2mms[22m[39m
     [33m[2mΓ£ô[22m[39m an edited source changes the Page and leaves its discovery standing [33m 1641[2mms[22m[39m
     [33m[2mΓ£ô[22m[39m visibility alone moves a Page off every discovery surface and back, with no manifest change [33m 3222[2mms[22m[39m
     [33m[2mΓ£ô[22m[39m applies visibility to a prefixed Site's Page as well [33m 2896[2mms[22m[39m
     [33m[2mΓ£ô[22m[39m refuses a malformed source, keeps its neighbours published, and restores it [33m 1098[2mms[22m[39m
     [33m[2mΓ£ô[22m[39m refuses a missing source and advertises nothing while it is gone [33m 381[2mms[22m[39m
     [33m[2mΓ£ô[22m[39m keeps the declared kind, so JSON where Markdown is declared is refused [33m 750[2mms[22m[39m
     [33m[2mΓ£ô[22m[39m follows a declaration change through a source of its own [33m 1689[2mms[22m[39m
     [33m[2mΓ£ô[22m[39m stays correct through thirty successive edits on the one cache [33m 2957[2mms[22m[39m

[2m Test Files [22m [1m[32m84 passed[39m[22m[90m (84)[39m
[2m      Tests [22m [1m[32m2022 passed[39m[22m[90m (2022)[39m
[2m   Start at [22m 10:59:13
[2m   Duration [22m 24.07s[2m (transform 16.94s, setup 0ms, import 28.39s, tests 51.34s, environment 17ms)[22m
```

### 4.4 `pnpm build` — exit 0

```
$ next build
Γû▓ Next.js 16.4.6 (Turbopack)
Γ£ô Running next.config.ts took 120ms
- Experiments (use with caution):
  Γ£ô globalNotFound

  Creating an optimized production build ...
Γ£ô Compiled successfully in 1341ms
  Running TypeScript ...
  Finished TypeScript in 1658ms ...
  Collecting page data using 19 workers ...
  Generating static pages using 19 workers (0/3) ...
Γ£ô Generating static pages using 19 workers (3/3) in 176ms
  Finalizing page optimization ...

Route (app)
Γöî ╞Æ /
Γö£ Γùï /_not-found
Γö£ ╞Æ /[...segments]
Γö£ ╞Æ /api/analytics
Γö£ ╞Æ /api/brand/[file]
Γö£ ╞Æ /api/contact
Γö£ ╞Æ /api/uno-health
Γö£ Γùï /icon.svg
Γö£ ╞Æ /og/[...segments]
Γö£ ╞Æ /robots.txt
Γö£ ╞Æ /sitemap.xml
Γö£ ╞Æ /uno-context/[[...target]]
Γö£ ╞Æ /uno-language/[...target]
Γö£ ╞Æ /uno-layout/[...target]
Γö£ ╞Æ /uno-media/[...segments]
Γö£ ╞Æ /uno-nav/[...target]
Γö£ ╞Æ /uno-rail/[...target]
Γöö ╞Æ /uno-theme/[...target]


╞Æ Proxy (Middleware)

Γùï  (Static)   prerendered as static content
╞Æ  (Dynamic)  server-rendered on demand
```

### 4.5 `pnpm test:bootstrap` — exit 0

```
$ node --test tests/bootstrap.test.mjs && node scripts/verify-bootstrap.mjs
Γ£ö a complete minimal scaffold is accepted with zero issues (19.3987ms)
Γ£ö the real Uno root passes the same validation (15.2984ms)
Γ£ö a missing LICENSE is refused (14.9081ms)
Γ£ö a LICENSE that is not Apache-2.0 is refused (17.9654ms)
Γ£ö missing .temp or .working-trees ignore patterns are refused (16.7069ms)
Γ£ö a stray Hub/Spoke deployment file is refused (20.1286ms)
Γ£ö reintroducing legacy .documents/ governance directory is refused (17.8116ms)
Γ£ö a missing README is refused (15.2707ms)
Γ£ö a README that claims a working website is refused (16.2624ms)
Γ£ö a README without the baseline, progress authority or disclaimer is refused rule by rule (95.435ms)
Γ£ö a README that reintroduces a superseded stage claim, published-website claim or pinned commit is refused (92.0955ms)
Γ£ö an obsolete README claim emits exactly one diagnostic, not a duplicate pair (45.9729ms)
Γ£ö a missing AGENTS.md is refused (14.0299ms)
Γ£ö an empty required file is refused (14.2301ms)
Γ£ö a credential in a published document is refused (15.9587ms)
Γ£ö a machine-specific private path in a published document is refused (17.8805ms)
Γ£ö a non-existent root is reported rather than thrown (0.1351ms)
Γ£ö a missing state ledger or template is refused (16.4999ms)
Γ£ö a missing governance template is refused by its own path (106.6955ms)
Γ£ö an over-broad .gitignore that screens the .docs governance tree is refused (18.4424ms)
Γ£ö a wildcard .gitignore rule that screens the .docs governance tree is refused (104.7945ms)
Γ£ö a missing required governance directory is refused (15.3587ms)
Γ£ö a credential or a private path in product or governance documentation is refused (19.1342ms)
Γä╣ tests 23
Γä╣ suites 0
Γä╣ pass 23
Γä╣ fail 0
Γä╣ cancelled 0
Γä╣ skipped 0
Γä╣ todo 0
Γä╣ duration_ms 1517.0455
verify-bootstrap: OK - 19 required files present, 8 governance directories verified, licence verified, scratch/worktree exclusions confirmed, no legacy .documents/ or Hub/Spoke data, no credential or private-path leaks.
```

### 4.6 `pnpm test:architecture` — exit 0

```
$ node --test tests/architecture/u01-boundaries.test.mjs
Γ£ö the boundary scanner refuses a framework import in src/core (1.4021ms)
Γ£ö the boundary scanner refuses React, Next and adapters inside src/core (0.1682ms)
Γ£ö the boundary scanner refuses Node I/O, framework and adapter imports in src/application (14.5799ms)
Γ£ö the boundary scanner refuses Spoke and deployment markers in src/app (0.1364ms)
Γ£ö the analytics allowlist permits exactly one approved placement and nothing else (0.4518ms)
Γ£ö the package scanner refuses postinstall and a drifted analytics pin (0.2561ms)
Γ£ö the package scanner accepts the exact provider pin and refuses other providers (0.1518ms)
Γ£ö the package scanner refuses a non-exact direct dependency (0.1162ms)
Γ£ö the real authored sources contain no boundary violation (20.5824ms)
Γ£ö the real package.json is exact, boundary clean and pinned (0.6895ms)
Γ£ö the lint toolchain is direct, pinned and free of the vulnerable resolver chain (0.3262ms)
Γ£ö a Node 24 or unpinned engine is refused even when everything else is exact (0.0993ms)
Γ£ö the real root layout carries exactly the one approved provider integration (14.28ms)
Γ£ö README and AGENTS describe the current technical baseline truthfully (0.9942ms)
Γ£ö a README that drops the disclaimer, its progress authority, reintroduces stale wording or claims publication is refused (1.2512ms)
Γ£ö the authored core kernel is exactly the declared file set (6.0581ms)
Γ£ö only the identity codec is a verbatim copy; the kernel declares adaptation (5.7742ms)
Γ£ö the kernel refuses legacy address machinery in code but not in provenance prose (0.151ms)
Γ£ö the Node source adapters are exactly the declared file set (2.0261ms)
Γ£ö the real adapter uses Node built-ins and composes the accepted Uno contracts (2.457ms)
Γ£ö the adapter scanner refuses a framework, provider, app or deployment import (0.1636ms)
Γ£ö the pure kernel and the use cases stay Node-free and never reach an adapter (12.4296ms)
Γ£ö the Page-header projector and use case are registered, scanned and pure (21.6102ms)
Γ£ö the boundary scanner refuses Node I/O, framework, adapter and deployment imports in the new files (0.2095ms)
Γä╣ tests 24
Γä╣ suites 0
Γä╣ pass 24
Γä╣ fail 0
Γä╣ cancelled 0
Γä╣ skipped 0
Γä╣ todo 0
Γä╣ duration_ms 176.3259
```

### 4.7 `pnpm test:boundaries` — exit 0

```
$ node scripts/verify-uno-module-boundaries.mjs
boundary check: 179 files, 523 resolved edges, 0 violations
```

### 4.8 `pnpm test:docs` — exit 0

```
$ node --test tests/deployment/r2-operator-docs.test.mjs
Γ£ö the delivery runbook covers every question an operator must answer (0.5204ms)
Γ£ö the runbook describes the behaviour the code actually implements (0.2822ms)
Γ£ö the distributed configuration example is placeholders only and selects nothing (0.4334ms)
Γ£ö the operator entry points point at the runbook, and the pipeline proves it (0.088ms)
Γä╣ tests 4
Γä╣ suites 0
Γä╣ pass 4
Γä╣ fail 0
Γä╣ cancelled 0
Γä╣ skipped 0
Γä╣ todo 0
Γä╣ duration_ms 57.1129
```

### 4.9 `pnpm test:http` — exit 0

```
$ node scripts/verify-u01-http.mjs
verify-u01-http: real production HTTP assertions for GET /
  PASS  server reached readiness on loopback
  PASS  / returns 200
  PASS  / is served as HTML
  PASS  document declares lang="en"
  PASS  / carries exactly one h1
  PASS  the h1 is the approved headline
  PASS  the served title is the approved metadata title
  PASS  the served meta description is the approved description
  PASS  the eyebrow is the approved copy
  PASS  the hero lead is the approved copy
  PASS  the hero lead is stated in the present tense
  PASS  the primary call to action is the approved copy
  PASS  the secondary call to action is the approved copy
  PASS  the primary call to action opens the published Site
  PASS  the hero note states this is the live single-page introduction
  PASS  the approach heading is the approved copy
  PASS  the approach intro is the approved copy
  PASS  the One Entity feature is described
  PASS  the Purposeful Facets feature is described
  PASS  the Deliberate Sites feature is described
  PASS  the Reliable Pages feature is described
  PASS  the Thoughtful regional editions feature is described
  PASS  all five feature-benefit descriptions are stated in the present tense
  PASS  each described layer connects a capability to a benefit
  PASS  the examples heading is the approved copy
  PASS  the examples intro is the approved copy
  PASS  the illustrative example "Example: a community organisation" is present
  PASS  the illustrative example "Example: a service provider with regional audiences" is present
  PASS  both scenario cards are explicitly labelled as examples
  PASS  an example bullet is the approved copy
  PASS  an example bullet is the approved copy
  PASS  an example bullet is the approved copy
  PASS  an example bullet is the approved copy
  PASS  an example bullet is the approved copy
  PASS  an example bullet is the approved copy
  PASS  the page states the scenarios are illustrations, not customers
  PASS  the source heading is the approved copy
  PASS  the source intro is the approved copy
  PASS  the source link text is the approved copy
  PASS  the licence note is the approved copy
  PASS  the footer is the approved copy
  PASS  no obsolete or false phrase "A1" is visible
  PASS  no obsolete or false phrase "P05" is visible
  PASS  no obsolete or false phrase "technical placeholder" is visible
  PASS  no obsolete or false phrase "not deployed" is visible
  PASS  no obsolete or false phrase "no live deployment" is visible
  PASS  no obsolete or false phrase "no manifest" is visible
  PASS  no obsolete or false phrase "only the smallest pure primitives" is visible
  PASS  no obsolete or false phrase "not a finished website" is visible
  PASS  no obsolete or false phrase "no publication" is visible
  PASS  the retired disclosure sentence is gone
  PASS  the page does not claim the EFS content runtime is live
  PASS  no fabricated testimonial, client or measured result is claimed
  PASS  the brand mark keeps the approved attributes
  PASS  the brand mark is served without an image optimizer rewrite
  PASS  the favicon is served from the App Router icon route
  PASS  the source link points at the one public Uno repository
  PASS  exactly two approved GitHub source anchors are present
  PASS  every other absolute link is a Site Home this installation declares
  PASS  the Website Directory lists each declared Site Home exactly once
  PASS  every in-page anchor resolves to a present id
  PASS  robots directive is noindex
  PASS  robots directive is nofollow
  PASS  served HTML does not advertise "rel="canonical""
  PASS  served HTML does not advertise "hreflang"
  PASS  served HTML does not advertise "sitemap"
  PASS  served HTML does not advertise "googletagmanager"
  PASS  served HTML does not advertise "modules/connect"
  PASS  served HTML does not advertise "plausible.io"
  PASS  served HTML does not advertise "posthog"
  PASS  served HTML does not advertise "matomo"
  PASS  served HTML does not advertise "google-analytics.com"
  PASS  served HTML does not advertise "doubleclick"
  PASS  the approved analytics script is referenced at most once
  PASS  only the approved provider route is referenced
  PASS  no analytics or advertising provider host is referenced
  PASS  no external stylesheet, script, font or image is referenced
  PASS  the served page is substantial enough to inform a visitor
  PASS  foundation/main: navigation to home is authored
  PASS  foundation/main: home links /en-001
  PASS  foundation/main: navigation to about is authored
  PASS  foundation/main: home links /en-001/about
  PASS  foundation/main: navigation to components is authored
  PASS  foundation/main: home links /en-001/components
  PASS  foundation/main: /en-001 serves its Page
  PASS  foundation/main: /en-001 renders no flattened link
  PASS  foundation/main: /en-001/about serves its Page
  PASS  foundation/main: /en-001/components serves its Page
  PASS  foundation/main: /en-001/components renders no flattened link
  PASS  foundation/germany: navigation to home is authored
  PASS  foundation/germany: home links /germany/en-001
  PASS  foundation/germany: navigation to about is authored
  PASS  foundation/germany: home links /germany/en-001/about
  PASS  foundation/germany: navigation to berlin is authored
  PASS  foundation/germany: home links /germany/en-001/berlin
  PASS  foundation/germany: navigation to frankfurt is authored
  PASS  foundation/germany: home links /germany/en-001/frankfurt
  PASS  foundation/germany: /germany/en-001 serves its Page
  PASS  foundation/germany: /germany/en-001 links https://github.com/provelopment/provelopment-foundation
  PASS  foundation/germany: /germany/en-001 renders no flattened link
  PASS  foundation/germany: /germany/en-001/about serves its Page
  PASS  foundation/germany: /germany/en-001/about renders no flattened link
  PASS  foundation/germany: /germany/en-001/berlin serves its Page
  PASS  foundation/germany: /germany/en-001/berlin renders no flattened link
  PASS  foundation/germany: /germany/en-001/frankfurt serves its Page
  PASS  foundation/germany: /germany/en-001/frankfurt renders no flattened link
  PASS  landscapes/ww: navigation to home is authored
  PASS  landscapes/ww: home links /demo-1/en-001
  PASS  landscapes/ww: navigation to offerings is authored
  PASS  landscapes/ww: home links /demo-1/en-001/offerings
  PASS  landscapes/ww: navigation to portfolio is authored
  PASS  landscapes/ww: home links /demo-1/en-001/portfolio
  PASS  landscapes/ww: navigation to about is authored
  PASS  landscapes/ww: home links /demo-1/en-001/about
  PASS  landscapes/ww: navigation to faqs is authored
  PASS  landscapes/ww: home links /demo-1/en-001/faqs
  PASS  landscapes/ww: navigation to contact is authored
  PASS  landscapes/ww: home links /demo-1/en-001/contact
  PASS  landscapes/ww: /demo-1/en-001/about serves its Page
  PASS  landscapes/ww: /demo-1/en-001/about links /demo-1/en-001/service-area
  PASS  landscapes/ww: /demo-1/en-001/about links /demo-1/en-001/contact
  PASS  landscapes/ww: /demo-1/en-001/about renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/connect serves its Page
  PASS  landscapes/ww: /demo-1/en-001/connect links /demo-1/en-001/contact
  PASS  landscapes/ww: /demo-1/en-001/connect renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/contact serves its Page
  PASS  landscapes/ww: /demo-1/en-001/contact renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/faqs serves its Page
  PASS  landscapes/ww: /demo-1/en-001/faqs links /demo-1/en-001/contact
  PASS  landscapes/ww: /demo-1/en-001/faqs renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001 serves its Page
  PASS  landscapes/ww: /demo-1/en-001 links /demo-1/en-001/contact
  PASS  landscapes/ww: /demo-1/en-001 links /demo-1/en-001/portfolio
  PASS  landscapes/ww: /demo-1/en-001 renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/legal serves its Page
  PASS  landscapes/ww: /demo-1/en-001/legal links /demo-1/en-001/legal/privacy
  PASS  landscapes/ww: /demo-1/en-001/legal links /demo-1/en-001/legal/terms
  PASS  landscapes/ww: /demo-1/en-001/legal links /demo-1/en-001/legal/cookies
  PASS  landscapes/ww: /demo-1/en-001/legal renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/legal/cookies serves its Page
  PASS  landscapes/ww: /demo-1/en-001/legal/cookies renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/legal/privacy serves its Page
  PASS  landscapes/ww: /demo-1/en-001/legal/privacy links /demo-1/en-001/legal/cookies
  PASS  landscapes/ww: /demo-1/en-001/legal/privacy renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/legal/terms serves its Page
  PASS  landscapes/ww: /demo-1/en-001/legal/terms renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/offerings serves its Page
  PASS  landscapes/ww: /demo-1/en-001/offerings links /demo-1/en-001/offerings/garden-maintenance
  PASS  landscapes/ww: /demo-1/en-001/offerings links /demo-1/en-001/offerings/landscaping-design
  PASS  landscapes/ww: /demo-1/en-001/offerings links /demo-1/en-001/offerings/planting-and-care
  PASS  landscapes/ww: /demo-1/en-001/offerings links /demo-1/en-001/offerings/seasonal-commercial
  PASS  landscapes/ww: /demo-1/en-001/offerings renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/offerings/garden-maintenance serves its Page
  PASS  landscapes/ww: /demo-1/en-001/offerings/garden-maintenance links /demo-1/en-001/contact
  PASS  landscapes/ww: /demo-1/en-001/offerings/garden-maintenance links /demo-1/en-001/offerings
  PASS  landscapes/ww: /demo-1/en-001/offerings/garden-maintenance renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/offerings/landscaping-design serves its Page
  PASS  landscapes/ww: /demo-1/en-001/offerings/landscaping-design links /demo-1/en-001/contact
  PASS  landscapes/ww: /demo-1/en-001/offerings/landscaping-design links /demo-1/en-001/offerings
  PASS  landscapes/ww: /demo-1/en-001/offerings/landscaping-design renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/offerings/planting-and-care serves its Page
  PASS  landscapes/ww: /demo-1/en-001/offerings/planting-and-care links /demo-1/en-001/contact
  PASS  landscapes/ww: /demo-1/en-001/offerings/planting-and-care links /demo-1/en-001/offerings
  PASS  landscapes/ww: /demo-1/en-001/offerings/planting-and-care renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/offerings/seasonal-commercial serves its Page
  PASS  landscapes/ww: /demo-1/en-001/offerings/seasonal-commercial links /demo-1/en-001/contact
  PASS  landscapes/ww: /demo-1/en-001/offerings/seasonal-commercial links /demo-1/en-001/offerings
  PASS  landscapes/ww: /demo-1/en-001/offerings/seasonal-commercial renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/portfolio serves its Page
  PASS  landscapes/ww: /demo-1/en-001/portfolio links /demo-1/en-001/portfolio/courtyard-revamp
  PASS  landscapes/ww: /demo-1/en-001/portfolio links /demo-1/en-001/portfolio/rectory-plot-design-build
  PASS  landscapes/ww: /demo-1/en-001/portfolio links /demo-1/en-001/portfolio/countryside-restoration
  PASS  landscapes/ww: /demo-1/en-001/portfolio links /demo-1/en-001/portfolio/commercial-grounds
  PASS  landscapes/ww: /demo-1/en-001/portfolio renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/portfolio/commercial-grounds serves its Page
  PASS  landscapes/ww: /demo-1/en-001/portfolio/commercial-grounds links /demo-1/en-001/portfolio
  PASS  landscapes/ww: /demo-1/en-001/portfolio/commercial-grounds renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/portfolio/countryside-restoration serves its Page
  PASS  landscapes/ww: /demo-1/en-001/portfolio/countryside-restoration links /demo-1/en-001/portfolio
  PASS  landscapes/ww: /demo-1/en-001/portfolio/countryside-restoration renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/portfolio/courtyard-revamp serves its Page
  PASS  landscapes/ww: /demo-1/en-001/portfolio/courtyard-revamp links /demo-1/en-001/portfolio
  PASS  landscapes/ww: /demo-1/en-001/portfolio/courtyard-revamp renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/portfolio/rectory-plot-design-build serves its Page
  PASS  landscapes/ww: /demo-1/en-001/portfolio/rectory-plot-design-build links /demo-1/en-001/portfolio
  PASS  landscapes/ww: /demo-1/en-001/portfolio/rectory-plot-design-build renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/service-area serves its Page
  PASS  landscapes/ww: /demo-1/en-001/service-area links /demo-1/en-001/contact
  PASS  landscapes/ww: /demo-1/en-001/service-area renders no flattened link
  PASS  landscapes/ww: /demo-1/en-001/testimonials serves its Page
  PASS  landscapes/ww: /demo-1/en-001/testimonials links /demo-1/en-001/contact
  PASS  landscapes/ww: /demo-1/en-001/testimonials links /demo-1/en-001/portfolio
  PASS  landscapes/ww: /demo-1/en-001/testimonials renders no flattened link
  PASS  landscapes/london: navigation to home is authored
  PASS  landscapes/london: home links /demo-1-london/en-gb
  PASS  landscapes/london: navigation to offerings is authored
  PASS  landscapes/london: home links /demo-1-london/en-gb/offerings
  PASS  landscapes/london: navigation to portfolio is authored
  PASS  landscapes/london: home links /demo-1-london/en-gb/portfolio
  PASS  landscapes/london: navigation to about is authored
  PASS  landscapes/london: home links /demo-1-london/en-gb/about
  PASS  landscapes/london: navigation to faqs is authored
  PASS  landscapes/london: home links /demo-1-london/en-gb/faqs
  PASS  landscapes/london: navigation to contact is authored
  PASS  landscapes/london: home links /demo-1-london/en-gb/contact
  PASS  landscapes/london: /demo-1-london/en-gb serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb links /demo-1-london/en-gb/contact
  PASS  landscapes/london: /demo-1-london/en-gb links /demo-1-london/en-gb/portfolio
  PASS  landscapes/london: /demo-1-london/en-gb renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/about serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/about links /demo-1-london/en-gb/service-area
  PASS  landscapes/london: /demo-1-london/en-gb/about links /demo-1-london/en-gb/contact
  PASS  landscapes/london: /demo-1-london/en-gb/about renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/commercial-grounds serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/commercial-grounds links /demo-1-london/en-gb/portfolio
  PASS  landscapes/london: /demo-1-london/en-gb/commercial-grounds renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/connect serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/connect links /demo-1-london/en-gb/contact
  PASS  landscapes/london: /demo-1-london/en-gb/connect renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/contact serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/contact renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/cookies serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/cookies renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/countryside-restoration serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/countryside-restoration links /demo-1-london/en-gb/portfolio
  PASS  landscapes/london: /demo-1-london/en-gb/countryside-restoration renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/courtyard-revamp serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/courtyard-revamp links /demo-1-london/en-gb/portfolio
  PASS  landscapes/london: /demo-1-london/en-gb/courtyard-revamp renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/faqs serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/faqs links /demo-1-london/en-gb/contact
  PASS  landscapes/london: /demo-1-london/en-gb/faqs renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/garden-maintenance serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/garden-maintenance links /demo-1-london/en-gb/contact
  PASS  landscapes/london: /demo-1-london/en-gb/garden-maintenance links /demo-1-london/en-gb/offerings
  PASS  landscapes/london: /demo-1-london/en-gb/garden-maintenance renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/landscaping-design serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/landscaping-design links /demo-1-london/en-gb/contact
  PASS  landscapes/london: /demo-1-london/en-gb/landscaping-design links /demo-1-london/en-gb/offerings
  PASS  landscapes/london: /demo-1-london/en-gb/landscaping-design renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/legal serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/legal links /demo-1-london/en-gb/privacy
  PASS  landscapes/london: /demo-1-london/en-gb/legal links /demo-1-london/en-gb/terms
  PASS  landscapes/london: /demo-1-london/en-gb/legal links /demo-1-london/en-gb/cookies
  PASS  landscapes/london: /demo-1-london/en-gb/legal renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/offerings serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/offerings links /demo-1-london/en-gb/garden-maintenance
  PASS  landscapes/london: /demo-1-london/en-gb/offerings links /demo-1-london/en-gb/landscaping-design
  PASS  landscapes/london: /demo-1-london/en-gb/offerings links /demo-1-london/en-gb/planting-and-care
  PASS  landscapes/london: /demo-1-london/en-gb/offerings links /demo-1-london/en-gb/seasonal-commercial
  PASS  landscapes/london: /demo-1-london/en-gb/offerings renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/planting-and-care serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/planting-and-care links /demo-1-london/en-gb/contact
  PASS  landscapes/london: /demo-1-london/en-gb/planting-and-care links /demo-1-london/en-gb/offerings
  PASS  landscapes/london: /demo-1-london/en-gb/planting-and-care renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/portfolio serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/portfolio links /demo-1-london/en-gb/courtyard-revamp
  PASS  landscapes/london: /demo-1-london/en-gb/portfolio links /demo-1-london/en-gb/rectory-plot-design-build
  PASS  landscapes/london: /demo-1-london/en-gb/portfolio links /demo-1-london/en-gb/countryside-restoration
  PASS  landscapes/london: /demo-1-london/en-gb/portfolio links /demo-1-london/en-gb/commercial-grounds
  PASS  landscapes/london: /demo-1-london/en-gb/portfolio renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/privacy serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/privacy renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/rectory-plot-design-build serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/rectory-plot-design-build links /demo-1-london/en-gb/portfolio
  PASS  landscapes/london: /demo-1-london/en-gb/rectory-plot-design-build renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/seasonal-commercial serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/seasonal-commercial links /demo-1-london/en-gb/contact
  PASS  landscapes/london: /demo-1-london/en-gb/seasonal-commercial links /demo-1-london/en-gb/offerings
  PASS  landscapes/london: /demo-1-london/en-gb/seasonal-commercial renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/service-area serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/service-area links /demo-1-london/en-gb/contact
  PASS  landscapes/london: /demo-1-london/en-gb/service-area renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/terms serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/terms renders no flattened link
  PASS  landscapes/london: /demo-1-london/en-gb/testimonials serves its Page
  PASS  landscapes/london: /demo-1-london/en-gb/testimonials links /demo-1-london/en-gb/contact
  PASS  landscapes/london: /demo-1-london/en-gb/testimonials links /demo-1-london/en-gb/portfolio
  PASS  landscapes/london: /demo-1-london/en-gb/testimonials renders no flattened link
  PASS  landscapes/los-angeles: navigation to home is authored
  PASS  landscapes/los-angeles: home links /demo-1-los-angeles/en-us
  PASS  landscapes/los-angeles: navigation to offerings is authored
  PASS  landscapes/los-angeles: home links /demo-1-los-angeles/en-us/offerings
  PASS  landscapes/los-angeles: navigation to portfolio is authored
  PASS  landscapes/los-angeles: home links /demo-1-los-angeles/en-us/portfolio
  PASS  landscapes/los-angeles: navigation to about is authored
  PASS  landscapes/los-angeles: home links /demo-1-los-angeles/en-us/about
  PASS  landscapes/los-angeles: navigation to faqs is authored
  PASS  landscapes/los-angeles: home links /demo-1-los-angeles/en-us/faqs
  PASS  landscapes/los-angeles: navigation to contact is authored
  PASS  landscapes/los-angeles: home links /demo-1-los-angeles/en-us/contact
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us links /demo-1-los-angeles/en-us/contact
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us links /demo-1-los-angeles/en-us/portfolio
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/about serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/about links /demo-1-los-angeles/en-us/service-area
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/about links /demo-1-los-angeles/en-us/contact
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/about renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/commercial-grounds serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/commercial-grounds links /demo-1-los-angeles/en-us/portfolio
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/commercial-grounds renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/connect serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/connect links /demo-1-los-angeles/en-us/contact
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/connect renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/contact serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/contact renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/cookies serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/cookies renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/countryside-restoration serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/countryside-restoration links /demo-1-los-angeles/en-us/portfolio
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/countryside-restoration renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/courtyard-revamp serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/courtyard-revamp links /demo-1-los-angeles/en-us/portfolio
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/courtyard-revamp renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/faqs serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/faqs links /demo-1-los-angeles/en-us/contact
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/faqs renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/garden-maintenance serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/garden-maintenance links /demo-1-los-angeles/en-us/contact
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/garden-maintenance links /demo-1-los-angeles/en-us/offerings
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/garden-maintenance renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/landscaping-design serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/landscaping-design links /demo-1-los-angeles/en-us/contact
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/landscaping-design links /demo-1-los-angeles/en-us/offerings
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/landscaping-design renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/legal serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/legal links /demo-1-los-angeles/en-us/privacy
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/legal links /demo-1-los-angeles/en-us/terms
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/legal links /demo-1-los-angeles/en-us/cookies
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/legal renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/offerings serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/offerings links /demo-1-los-angeles/en-us/garden-maintenance
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/offerings links /demo-1-los-angeles/en-us/landscaping-design
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/offerings links /demo-1-los-angeles/en-us/planting-and-care
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/offerings links /demo-1-los-angeles/en-us/seasonal-commercial
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/offerings renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/planting-and-care serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/planting-and-care links /demo-1-los-angeles/en-us/contact
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/planting-and-care links /demo-1-los-angeles/en-us/offerings
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/planting-and-care renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/portfolio serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/portfolio links /demo-1-los-angeles/en-us/courtyard-revamp
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/portfolio links /demo-1-los-angeles/en-us/rectory-plot-design-build
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/portfolio links /demo-1-los-angeles/en-us/countryside-restoration
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/portfolio links /demo-1-los-angeles/en-us/commercial-grounds
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/portfolio renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/privacy serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/privacy renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/rectory-plot-design-build serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/rectory-plot-design-build links /demo-1-los-angeles/en-us/portfolio
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/rectory-plot-design-build renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/seasonal-commercial serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/seasonal-commercial links /demo-1-los-angeles/en-us/contact
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/seasonal-commercial links /demo-1-los-angeles/en-us/offerings
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/seasonal-commercial renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/service-area serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/service-area links /demo-1-los-angeles/en-us/contact
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/service-area renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/terms serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/terms renders no flattened link
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/testimonials serves its Page
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/testimonials links /demo-1-los-angeles/en-us/contact
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/testimonials links /demo-1-los-angeles/en-us/portfolio
  PASS  landscapes/los-angeles: /demo-1-los-angeles/en-us/testimonials renders no flattened link
  PASS  landscapes/new-york: navigation to home is authored
  PASS  landscapes/new-york: home links /demo-1-new-york/en-us
  PASS  landscapes/new-york: navigation to offerings is authored
  PASS  landscapes/new-york: home links /demo-1-new-york/en-us/offerings
  PASS  landscapes/new-york: navigation to portfolio is authored
  PASS  landscapes/new-york: home links /demo-1-new-york/en-us/portfolio
  PASS  landscapes/new-york: navigation to about is authored
  PASS  landscapes/new-york: home links /demo-1-new-york/en-us/about
  PASS  landscapes/new-york: navigation to faqs is authored
  PASS  landscapes/new-york: home links /demo-1-new-york/en-us/faqs
  PASS  landscapes/new-york: navigation to contact is authored
  PASS  landscapes/new-york: home links /demo-1-new-york/en-us/contact
  PASS  landscapes/new-york: /demo-1-new-york/en-us serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us links /demo-1-new-york/en-us/contact
  PASS  landscapes/new-york: /demo-1-new-york/en-us links /demo-1-new-york/en-us/portfolio
  PASS  landscapes/new-york: /demo-1-new-york/en-us renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/about serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/about links /demo-1-new-york/en-us/service-area
  PASS  landscapes/new-york: /demo-1-new-york/en-us/about links /demo-1-new-york/en-us/contact
  PASS  landscapes/new-york: /demo-1-new-york/en-us/about renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/commercial-grounds serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/commercial-grounds links /demo-1-new-york/en-us/portfolio
  PASS  landscapes/new-york: /demo-1-new-york/en-us/commercial-grounds renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/connect serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/connect links /demo-1-new-york/en-us/contact
  PASS  landscapes/new-york: /demo-1-new-york/en-us/connect renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/contact serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/contact renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/cookies serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/cookies renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/countryside-restoration serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/countryside-restoration links /demo-1-new-york/en-us/portfolio
  PASS  landscapes/new-york: /demo-1-new-york/en-us/countryside-restoration renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/courtyard-revamp serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/courtyard-revamp links /demo-1-new-york/en-us/portfolio
  PASS  landscapes/new-york: /demo-1-new-york/en-us/courtyard-revamp renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/faqs serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/faqs links /demo-1-new-york/en-us/contact
  PASS  landscapes/new-york: /demo-1-new-york/en-us/faqs renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/garden-maintenance serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/garden-maintenance links /demo-1-new-york/en-us/contact
  PASS  landscapes/new-york: /demo-1-new-york/en-us/garden-maintenance links /demo-1-new-york/en-us/offerings
  PASS  landscapes/new-york: /demo-1-new-york/en-us/garden-maintenance renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/landscaping-design serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/landscaping-design links /demo-1-new-york/en-us/contact
  PASS  landscapes/new-york: /demo-1-new-york/en-us/landscaping-design links /demo-1-new-york/en-us/offerings
  PASS  landscapes/new-york: /demo-1-new-york/en-us/landscaping-design renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/legal serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/legal links /demo-1-new-york/en-us/privacy
  PASS  landscapes/new-york: /demo-1-new-york/en-us/legal links /demo-1-new-york/en-us/terms
  PASS  landscapes/new-york: /demo-1-new-york/en-us/legal links /demo-1-new-york/en-us/cookies
  PASS  landscapes/new-york: /demo-1-new-york/en-us/legal renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/offerings serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/offerings links /demo-1-new-york/en-us/garden-maintenance
  PASS  landscapes/new-york: /demo-1-new-york/en-us/offerings links /demo-1-new-york/en-us/landscaping-design
  PASS  landscapes/new-york: /demo-1-new-york/en-us/offerings links /demo-1-new-york/en-us/planting-and-care
  PASS  landscapes/new-york: /demo-1-new-york/en-us/offerings links /demo-1-new-york/en-us/seasonal-commercial
  PASS  landscapes/new-york: /demo-1-new-york/en-us/offerings renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/planting-and-care serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/planting-and-care links /demo-1-new-york/en-us/contact
  PASS  landscapes/new-york: /demo-1-new-york/en-us/planting-and-care links /demo-1-new-york/en-us/offerings
  PASS  landscapes/new-york: /demo-1-new-york/en-us/planting-and-care renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/portfolio serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/portfolio links /demo-1-new-york/en-us/courtyard-revamp
  PASS  landscapes/new-york: /demo-1-new-york/en-us/portfolio links /demo-1-new-york/en-us/rectory-plot-design-build
  PASS  landscapes/new-york: /demo-1-new-york/en-us/portfolio links /demo-1-new-york/en-us/countryside-restoration
  PASS  landscapes/new-york: /demo-1-new-york/en-us/portfolio links /demo-1-new-york/en-us/commercial-grounds
  PASS  landscapes/new-york: /demo-1-new-york/en-us/portfolio renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/privacy serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/privacy renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/rectory-plot-design-build serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/rectory-plot-design-build links /demo-1-new-york/en-us/portfolio
  PASS  landscapes/new-york: /demo-1-new-york/en-us/rectory-plot-design-build renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/seasonal-commercial serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/seasonal-commercial links /demo-1-new-york/en-us/contact
  PASS  landscapes/new-york: /demo-1-new-york/en-us/seasonal-commercial links /demo-1-new-york/en-us/offerings
  PASS  landscapes/new-york: /demo-1-new-york/en-us/seasonal-commercial renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/service-area serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/service-area links /demo-1-new-york/en-us/contact
  PASS  landscapes/new-york: /demo-1-new-york/en-us/service-area renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/terms serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/terms renders no flattened link
  PASS  landscapes/new-york: /demo-1-new-york/en-us/testimonials serves its Page
  PASS  landscapes/new-york: /demo-1-new-york/en-us/testimonials links /demo-1-new-york/en-us/contact
  PASS  landscapes/new-york: /demo-1-new-york/en-us/testimonials links /demo-1-new-york/en-us/portfolio
  PASS  landscapes/new-york: /demo-1-new-york/en-us/testimonials renders no flattened link
  PASS  landscapes/sydney: navigation to home is authored
  PASS  landscapes/sydney: home links /demo-1-sydney/en-au
  PASS  landscapes/sydney: navigation to offerings is authored
  PASS  landscapes/sydney: home links /demo-1-sydney/en-au/offerings
  PASS  landscapes/sydney: navigation to portfolio is authored
  PASS  landscapes/sydney: home links /demo-1-sydney/en-au/portfolio
  PASS  landscapes/sydney: navigation to about is authored
  PASS  landscapes/sydney: home links /demo-1-sydney/en-au/about
  PASS  landscapes/sydney: navigation to faqs is authored
  PASS  landscapes/sydney: home links /demo-1-sydney/en-au/faqs
  PASS  landscapes/sydney: navigation to contact is authored
  PASS  landscapes/sydney: home links /demo-1-sydney/en-au/contact
  PASS  landscapes/sydney: /demo-1-sydney/en-au serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au links /demo-1-sydney/en-au/contact
  PASS  landscapes/sydney: /demo-1-sydney/en-au links /demo-1-sydney/en-au/portfolio
  PASS  landscapes/sydney: /demo-1-sydney/en-au renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/about serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/about links /demo-1-sydney/en-au/service-area
  PASS  landscapes/sydney: /demo-1-sydney/en-au/about links /demo-1-sydney/en-au/contact
  PASS  landscapes/sydney: /demo-1-sydney/en-au/about renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/commercial-grounds serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/commercial-grounds links /demo-1-sydney/en-au/portfolio
  PASS  landscapes/sydney: /demo-1-sydney/en-au/commercial-grounds renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/connect serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/connect links /demo-1-sydney/en-au/contact
  PASS  landscapes/sydney: /demo-1-sydney/en-au/connect renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/contact serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/contact renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/cookies serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/cookies renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/countryside-restoration serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/countryside-restoration links /demo-1-sydney/en-au/portfolio
  PASS  landscapes/sydney: /demo-1-sydney/en-au/countryside-restoration renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/courtyard-revamp serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/courtyard-revamp links /demo-1-sydney/en-au/portfolio
  PASS  landscapes/sydney: /demo-1-sydney/en-au/courtyard-revamp renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/faqs serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/faqs links /demo-1-sydney/en-au/contact
  PASS  landscapes/sydney: /demo-1-sydney/en-au/faqs renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/garden-maintenance serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/garden-maintenance links /demo-1-sydney/en-au/contact
  PASS  landscapes/sydney: /demo-1-sydney/en-au/garden-maintenance links /demo-1-sydney/en-au/offerings
  PASS  landscapes/sydney: /demo-1-sydney/en-au/garden-maintenance renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/landscaping-design serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/landscaping-design links /demo-1-sydney/en-au/contact
  PASS  landscapes/sydney: /demo-1-sydney/en-au/landscaping-design links /demo-1-sydney/en-au/offerings
  PASS  landscapes/sydney: /demo-1-sydney/en-au/landscaping-design renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/legal serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/legal links /demo-1-sydney/en-au/privacy
  PASS  landscapes/sydney: /demo-1-sydney/en-au/legal links /demo-1-sydney/en-au/terms
  PASS  landscapes/sydney: /demo-1-sydney/en-au/legal links /demo-1-sydney/en-au/cookies
  PASS  landscapes/sydney: /demo-1-sydney/en-au/legal renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/offerings serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/offerings links /demo-1-sydney/en-au/garden-maintenance
  PASS  landscapes/sydney: /demo-1-sydney/en-au/offerings links /demo-1-sydney/en-au/landscaping-design
  PASS  landscapes/sydney: /demo-1-sydney/en-au/offerings links /demo-1-sydney/en-au/planting-and-care
  PASS  landscapes/sydney: /demo-1-sydney/en-au/offerings links /demo-1-sydney/en-au/seasonal-commercial
  PASS  landscapes/sydney: /demo-1-sydney/en-au/offerings renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/planting-and-care serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/planting-and-care links /demo-1-sydney/en-au/contact
  PASS  landscapes/sydney: /demo-1-sydney/en-au/planting-and-care links /demo-1-sydney/en-au/offerings
  PASS  landscapes/sydney: /demo-1-sydney/en-au/planting-and-care renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/portfolio serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/portfolio links /demo-1-sydney/en-au/courtyard-revamp
  PASS  landscapes/sydney: /demo-1-sydney/en-au/portfolio links /demo-1-sydney/en-au/rectory-plot-design-build
  PASS  landscapes/sydney: /demo-1-sydney/en-au/portfolio links /demo-1-sydney/en-au/countryside-restoration
  PASS  landscapes/sydney: /demo-1-sydney/en-au/portfolio links /demo-1-sydney/en-au/commercial-grounds
  PASS  landscapes/sydney: /demo-1-sydney/en-au/portfolio renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/privacy serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/privacy renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/rectory-plot-design-build serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/rectory-plot-design-build links /demo-1-sydney/en-au/portfolio
  PASS  landscapes/sydney: /demo-1-sydney/en-au/rectory-plot-design-build renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/seasonal-commercial serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/seasonal-commercial links /demo-1-sydney/en-au/contact
  PASS  landscapes/sydney: /demo-1-sydney/en-au/seasonal-commercial links /demo-1-sydney/en-au/offerings
  PASS  landscapes/sydney: /demo-1-sydney/en-au/seasonal-commercial renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/service-area serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/service-area links /demo-1-sydney/en-au/contact
  PASS  landscapes/sydney: /demo-1-sydney/en-au/service-area renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/terms serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/terms renders no flattened link
  PASS  landscapes/sydney: /demo-1-sydney/en-au/testimonials serves its Page
  PASS  landscapes/sydney: /demo-1-sydney/en-au/testimonials links /demo-1-sydney/en-au/contact
  PASS  landscapes/sydney: /demo-1-sydney/en-au/testimonials links /demo-1-sydney/en-au/portfolio
  PASS  landscapes/sydney: /demo-1-sydney/en-au/testimonials renders no flattened link
  PASS  landscapes/toronto: navigation to home is authored
  PASS  landscapes/toronto: home links /demo-1-toronto/en-ca
  PASS  landscapes/toronto: navigation to offerings is authored
  PASS  landscapes/toronto: home links /demo-1-toronto/en-ca/offerings
  PASS  landscapes/toronto: navigation to portfolio is authored
  PASS  landscapes/toronto: home links /demo-1-toronto/en-ca/portfolio
  PASS  landscapes/toronto: navigation to about is authored
  PASS  landscapes/toronto: home links /demo-1-toronto/en-ca/about
  PASS  landscapes/toronto: navigation to faqs is authored
  PASS  landscapes/toronto: home links /demo-1-toronto/en-ca/faqs
  PASS  landscapes/toronto: navigation to contact is authored
  PASS  landscapes/toronto: home links /demo-1-toronto/en-ca/contact
  PASS  landscapes/toronto: /demo-1-toronto/en-ca serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca links /demo-1-toronto/en-ca/contact
  PASS  landscapes/toronto: /demo-1-toronto/en-ca links /demo-1-toronto/en-ca/portfolio
  PASS  landscapes/toronto: /demo-1-toronto/en-ca renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/about serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/about links /demo-1-toronto/en-ca/service-area
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/about links /demo-1-toronto/en-ca/contact
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/about renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/commercial-grounds serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/commercial-grounds links /demo-1-toronto/en-ca/portfolio
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/commercial-grounds renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/connect serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/connect links /demo-1-toronto/en-ca/contact
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/connect renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/contact serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/contact renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/cookies serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/cookies renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/countryside-restoration serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/countryside-restoration links /demo-1-toronto/en-ca/portfolio
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/countryside-restoration renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/courtyard-revamp serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/courtyard-revamp links /demo-1-toronto/en-ca/portfolio
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/courtyard-revamp renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/faqs serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/faqs links /demo-1-toronto/en-ca/contact
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/faqs renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/garden-maintenance serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/garden-maintenance links /demo-1-toronto/en-ca/contact
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/garden-maintenance links /demo-1-toronto/en-ca/offerings
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/garden-maintenance renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/landscaping-design serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/landscaping-design links /demo-1-toronto/en-ca/contact
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/landscaping-design links /demo-1-toronto/en-ca/offerings
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/landscaping-design renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/legal serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/legal links /demo-1-toronto/en-ca/privacy
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/legal links /demo-1-toronto/en-ca/terms
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/legal links /demo-1-toronto/en-ca/cookies
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/legal renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/offerings serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/offerings links /demo-1-toronto/en-ca/garden-maintenance
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/offerings links /demo-1-toronto/en-ca/landscaping-design
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/offerings links /demo-1-toronto/en-ca/planting-and-care
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/offerings links /demo-1-toronto/en-ca/seasonal-commercial
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/offerings renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/planting-and-care serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/planting-and-care links /demo-1-toronto/en-ca/contact
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/planting-and-care links /demo-1-toronto/en-ca/offerings
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/planting-and-care renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/portfolio serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/portfolio links /demo-1-toronto/en-ca/courtyard-revamp
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/portfolio links /demo-1-toronto/en-ca/rectory-plot-design-build
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/portfolio links /demo-1-toronto/en-ca/countryside-restoration
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/portfolio links /demo-1-toronto/en-ca/commercial-grounds
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/portfolio renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/privacy serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/privacy renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/rectory-plot-design-build serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/rectory-plot-design-build links /demo-1-toronto/en-ca/portfolio
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/rectory-plot-design-build renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/seasonal-commercial serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/seasonal-commercial links /demo-1-toronto/en-ca/contact
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/seasonal-commercial links /demo-1-toronto/en-ca/offerings
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/seasonal-commercial renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/service-area serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/service-area links /demo-1-toronto/en-ca/contact
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/service-area renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/terms serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/terms renders no flattened link
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/testimonials serves its Page
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/testimonials links /demo-1-toronto/en-ca/contact
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/testimonials links /demo-1-toronto/en-ca/portfolio
  PASS  landscapes/toronto: /demo-1-toronto/en-ca/testimonials renders no flattened link
  PASS  cleaning/ww: navigation to home is authored
  PASS  cleaning/ww: home links /demo-2/en-001
  PASS  cleaning/ww: navigation to offerings is authored
  PASS  cleaning/ww: home links /demo-2/en-001/offerings
  PASS  cleaning/ww: navigation to about is authored
  PASS  cleaning/ww: home links /demo-2/en-001/about
  PASS  cleaning/ww: navigation to faqs is authored
  PASS  cleaning/ww: home links /demo-2/en-001/faqs
  PASS  cleaning/ww: navigation to contact is authored
  PASS  cleaning/ww: home links /demo-2/en-001/contact
  PASS  cleaning/ww: /demo-2/en-001/about serves its Page
  PASS  cleaning/ww: /demo-2/en-001/about links /demo-2/en-001/contact
  PASS  cleaning/ww: /demo-2/en-001/about renders no flattened link
  PASS  cleaning/ww: /demo-2/en-001/connect serves its Page
  PASS  cleaning/ww: /demo-2/en-001/connect renders no flattened link
  PASS  cleaning/ww: /demo-2/en-001/contact serves its Page
  PASS  cleaning/ww: /demo-2/en-001/contact renders no flattened link
  PASS  cleaning/ww: /demo-2/en-001/faqs serves its Page
  PASS  cleaning/ww: /demo-2/en-001/faqs links /demo-2/en-001/contact
  PASS  cleaning/ww: /demo-2/en-001/faqs renders no flattened link
  PASS  cleaning/ww: /demo-2/en-001 serves its Page
  PASS  cleaning/ww: /demo-2/en-001 links /demo-2/en-001/contact
  PASS  cleaning/ww: /demo-2/en-001 links /demo-2/en-001/offerings
  PASS  cleaning/ww: /demo-2/en-001 renders no flattened link
  PASS  cleaning/ww: /demo-2/en-001/how-it-works serves its Page
  PASS  cleaning/ww: /demo-2/en-001/how-it-works links /demo-2/en-001/contact
  PASS  cleaning/ww: /demo-2/en-001/how-it-works renders no flattened link
  PASS  cleaning/ww: /demo-2/en-001/legal/cookies serves its Page
  PASS  cleaning/ww: /demo-2/en-001/legal/cookies renders no flattened link
  PASS  cleaning/ww: /demo-2/en-001/legal/privacy serves its Page
  PASS  cleaning/ww: /demo-2/en-001/legal/privacy renders no flattened link
  PASS  cleaning/ww: /demo-2/en-001/legal/terms serves its Page
  PASS  cleaning/ww: /demo-2/en-001/legal/terms renders no flattened link
  PASS  cleaning/ww: /demo-2/en-001/offerings serves its Page
  PASS  cleaning/ww: /demo-2/en-001/offerings links /demo-2/en-001/offerings/regular-home-cleaning
  PASS  cleaning/ww: /demo-2/en-001/offerings links /demo-2/en-001/offerings/deep-cleaning
  PASS  cleaning/ww: /demo-2/en-001/offerings links /demo-2/en-001/offerings/end-of-tenancy-cleaning
  PASS  cleaning/ww: /demo-2/en-001/offerings links /demo-2/en-001/offerings/small-office-cleaning
  PASS  cleaning/ww: /demo-2/en-001/offerings renders no flattened link
  PASS  cleaning/ww: /demo-2/en-001/offerings/deep-cleaning serves its Page
  PASS  cleaning/ww: /demo-2/en-001/offerings/deep-cleaning links /demo-2/en-001/contact
  PASS  cleaning/ww: /demo-2/en-001/offerings/deep-cleaning links /demo-2/en-001/offerings
  PASS  cleaning/ww: /demo-2/en-001/offerings/deep-cleaning renders no flattened link
  PASS  cleaning/ww: /demo-2/en-001/offerings/end-of-tenancy-cleaning serves its Page
  PASS  cleaning/ww: /demo-2/en-001/offerings/end-of-tenancy-cleaning links /demo-2/en-001/contact
  PASS  cleaning/ww: /demo-2/en-001/offerings/end-of-tenancy-cleaning links /demo-2/en-001/offerings
  PASS  cleaning/ww: /demo-2/en-001/offerings/end-of-tenancy-cleaning renders no flattened link
  PASS  cleaning/ww: /demo-2/en-001/offerings/regular-home-cleaning serves its Page
  PASS  cleaning/ww: /demo-2/en-001/offerings/regular-home-cleaning links /demo-2/en-001/contact
  PASS  cleaning/ww: /demo-2/en-001/offerings/regular-home-cleaning links /demo-2/en-001/offerings
  PASS  cleaning/ww: /demo-2/en-001/offerings/regular-home-cleaning renders no flattened link
  PASS  cleaning/ww: /demo-2/en-001/offerings/small-office-cleaning serves its Page
  PASS  cleaning/ww: /demo-2/en-001/offerings/small-office-cleaning links /demo-2/en-001/contact
  PASS  cleaning/ww: /demo-2/en-001/offerings/small-office-cleaning links /demo-2/en-001/offerings
  PASS  cleaning/ww: /demo-2/en-001/offerings/small-office-cleaning renders no flattened link
  PASS  cleaning/ww: /demo-2/en-001/service-area serves its Page
  PASS  cleaning/ww: /demo-2/en-001/service-area links /demo-2/en-001/contact
  PASS  cleaning/ww: /demo-2/en-001/service-area renders no flattened link
  PASS  cleaning/ww: /demo-2/en-001/testimonials serves its Page
  PASS  cleaning/ww: /demo-2/en-001/testimonials links /demo-2/en-001/contact
  PASS  cleaning/ww: /demo-2/en-001/testimonials links /demo-2/en-001/offerings
  PASS  cleaning/ww: /demo-2/en-001/testimonials renders no flattened link
  PASS  uno/project: navigation to home is authored
  PASS  uno/project: home links /project/en-001
  PASS  uno/project: /project/en-001 serves its Page
  PASS  uno/project: /project/en-001 renders no flattened link
  PASS  foundation/germany: theme GET records nothing (no-script safety)
  PASS  foundation/germany: theme GET writes no cookie
  PASS  foundation/germany: theme control answers 303
  PASS  foundation/germany: theme control returns to the same Page
  PASS  foundation/germany: theme control records its cookie
  PASS  foundation/germany: theme control records nothing on a prefetch
  PASS  foundation/germany: theme control never records a protocol-relative target
  PASS  foundation/germany: theme control refuses an unserved target
  PASS  foundation/germany: layout GET records nothing (no-script safety)
  PASS  foundation/germany: layout GET writes no cookie
  PASS  foundation/germany: layout control answers 303
  PASS  foundation/germany: layout control returns to the same Page
  PASS  foundation/germany: layout control records its cookie
  PASS  foundation/germany: layout control records nothing on a prefetch
  PASS  foundation/germany: layout control never records a protocol-relative target
  PASS  foundation/germany: layout control refuses an unserved target
  PASS  foundation/germany: rail GET records nothing (no-script safety)
  PASS  foundation/germany: rail GET writes no cookie
  PASS  foundation/germany: rail control answers 303
  PASS  foundation/germany: rail control returns to the same Page
  PASS  foundation/germany: rail control records its cookie
  PASS  foundation/germany: rail control records nothing on a prefetch
  PASS  foundation/germany: rail control never records a protocol-relative target
  PASS  foundation/germany: rail control refuses an unserved target
  PASS  foundation/germany: nav GET records nothing (no-script safety)
  PASS  foundation/germany: nav GET writes no cookie
  PASS  foundation/germany: nav control answers 303
  PASS  foundation/germany: nav control returns to the same Page
  PASS  foundation/germany: nav control records its cookie
  PASS  foundation/germany: nav control records nothing on a prefetch
  PASS  foundation/germany: nav control never records a protocol-relative target
  PASS  foundation/germany: nav control refuses an unserved target
  PASS  foundation/germany: language GET records nothing (no-script safety)
  PASS  foundation/germany: language GET writes no cookie
  PASS  foundation/germany: language control answers 303
  PASS  foundation/germany: language control returns to the same Page
  PASS  foundation/germany: language control records its cookie
  PASS  foundation/germany: language control records nothing on a prefetch
  PASS  foundation/germany: language control never records a protocol-relative target
  PASS  foundation/germany: language control refuses an unserved target
  PASS  /uno-logo.svg returns 200
  PASS  /uno-logo.svg is served as SVG
  PASS  /icon.svg returns 200
  PASS  /icon.svg is served as SVG
  PASS  the header mark and the favicon are byte-identical
  PASS  the served mark is the committed vector
  PASS  the served mark carries no script, handler or remote reference
  PASS  the served numeral is exactly one true-black fill
  PASS  the served network keeps exactly one original emblem fill
  PASS  the served mark keeps the approved palette
  PASS  the served emblem keeps its Owner-supplied 75% opacity
  PASS  the served mark is the approved official-source vector by digest
  PASS  the served mark is exactly the approved byte length
  PASS  the served mark uses the large official canvas
  PASS  the served mark keeps the official network geometry
  PASS  the served mark has no solid background and no embedded raster
  PASS  the superseded concept and charcoal marks are gone
  PASS  /about-nowhere returns 404
  PASS  /does-not-exist-9f3 returns 404
  PASS  a locale-less Page address enters its declared default
  PASS  the entry names only the published canonical path
  PASS  the entry is never cached
  PASS  /en-001 serves the committed starter root
  PASS  /en-001 declares the reserved canonical
  PASS  /en answers one explicit redirect
  PASS  /en redirects only to the published en-001 root
  PASS  /robots.txt is published
  PASS  /sitemap.xml is published
  PASS  the 404 page offers the demonstration homepage as its way back
  PASS  the 404 page no longer mentions the old technical baseline
  PASS  the 404 page does not advertise a published Site or Page
  PASS  server stayed up for the whole run
  PASS  loopback port released after shutdown

verify-u01-http: 762 passed, 0 failed
verify-u01-http: OK - the English demonstration page served correctly over real HTTP.
```

### 4.10 Flag grep — no match, exit 1

```
$ git grep -n -iE "isDemo|showNotice|demoMode" -- src/
(no output)
exit code 1
```

### 4.11 Loopback `curl` sweep over every address the matrix depends on

Server: `pnpm exec next start -H 127.0.0.1 -p 3311` with `UNO_CANONICAL_ORIGIN=http://127.0.0.1:3311`. Command per address: `curl.exe -sS -o NUL -w '%{http_code} %{redirect_url}' http://127.0.0.1:3311<address>`. `GET /` answered 200 before any browser work began.

```
/ 200
/germany/ 308 http://127.0.0.1:3311/germany
/project/ 308 http://127.0.0.1:3311/project
/demo-1/ 308 http://127.0.0.1:3311/demo-1
/demo-1-london/offerings 404
/demo-1/about 404
/demo-2/ 308 http://127.0.0.1:3311/demo-2
/demo-2/about 404
/germany/en-001 200
/project/en-001 200
/demo-1/en-001 200
/demo-1-london/en-gb/offerings 200
/demo-1/en-001/about 200
/demo-1/en-001/contact 200
/demo-2/en-001 200
/demo-2/en-001/about 200
/demo-2/en-001/offerings 200
/demo-1-los-angeles/en-us/offerings 200
/germany/en-001/about 200
/en-001 200
/demo-1-london/en-gb/planting-and-care 200
/demo-1/en-001/connect 200
/demo-1/en-001/faqs 200
/demo-2/en-001/connect 200
```

## 5. Keyboard

Page: `/demo-1-london/en-gb/offerings` (renders both the Facet and the Site `<select>`); scripting on; 1280 CSS px; keyboard only (no pointer interaction with any control); one fresh browser context per row. Method per row: focus the `<select>`, press `ArrowDown` once, press `Tab` to that field's own submit control, then press the key. No page script assists the commit in any row.

### 5.1 K1–K4

| # | Field | Key | Focus before key | Selection before | Chosen option (label → the option's own recorded destination) | Focus at key (accessible name) | Actual navigation (first request → redirect → final) | Final URL | Final selections | HTTP status | Notice |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| K1 | Facet | Enter | SELECT#uno-context-facet | Demo Business 1 (/demo-1/en-001/offerings) | Demo Business 2 → /demo-2/en-001/offerings | BUTTON aria-label "Facet" | POST /uno-context 303 loc=/demo-2/en-001/offerings → GET /demo-2/en-001/offerings 200 | /demo-2/en-001/offerings | Facet=Demo Business 2[4] · Site=Global static · Page=Offerings[16] · Language=English (en-001) static | 200 | present |
| K2 | Facet | Space | SELECT#uno-context-facet | Demo Business 1 (/demo-1/en-001/offerings) | Demo Business 2 → /demo-2/en-001/offerings | BUTTON aria-label "Facet" | POST /uno-context 303 loc=/demo-2/en-001/offerings → GET /demo-2/en-001/offerings 200 | /demo-2/en-001/offerings | Facet=Demo Business 2[4] · Site=Global static · Page=Offerings[16] · Language=English (en-001) static | 200 | present |
| K3 | Site | Enter | SELECT#uno-context-site | London (/demo-1-london/en-gb/offerings) | Los Angeles → /demo-1-los-angeles/en-us/offerings | BUTTON aria-label "Site" | POST /uno-context 303 loc=/demo-1-los-angeles/en-us/offerings → GET /demo-1-los-angeles/en-us/offerings 200 | /demo-1-los-angeles/en-us/offerings | Facet=Demo Business 1[4] · Site=Los Angeles[6] · Page=Services[21] · Language=English (en-US) static | 200 | present |
| K4 | Site | Space | SELECT#uno-context-site | London (/demo-1-london/en-gb/offerings) | Los Angeles → /demo-1-los-angeles/en-us/offerings | BUTTON aria-label "Site" | POST /uno-context 303 loc=/demo-1-los-angeles/en-us/offerings → GET /demo-1-los-angeles/en-us/offerings 200 | /demo-1-los-angeles/en-us/offerings | Facet=Demo Business 1[4] · Site=Los Angeles[6] · Page=Services[21] · Language=English (en-US) static | 200 | present |

Every row's notice is the exact authored text `This is a demo site, not a real business. Names, prices and contact details are examples.` — `role="note"`, inside `main`, before the Page's first `<h1>` (recorded per row: `noticeInMain=true`, `noticeBeforeH1=true`).

- **K1/K2 (Facet):** focus before the key was the Facet `<select>`; `ArrowDown` chose **Demo Business 2** whose own option value is `/demo-2/en-001/offerings`; `Tab` moved to the Facet form's submit button (`aria-label="Facet"`); `Enter` (K1) and `Space` (K2) each produced `POST /uno-context` → `303 location: /demo-2/en-001/offerings` → `GET /demo-2/en-001/offerings 200`; the final URL equals the option's own declared destination; the resulting page shows `Facet=Demo Business 2`, static `Site=Global`, `Page=Offerings`, static `Language=English (en-001)`, and the notice.
- **K3/K4 (Site):** focus before the key was the Site `<select>`; `ArrowDown` chose **Los Angeles** whose own option value is `/demo-1-los-angeles/en-us/offerings`; `Tab` moved to the Site form's submit button (`aria-label="Site"`); `Enter` (K3) and `Space` (K4) each produced `POST /uno-context` → `303 location: /demo-1-los-angeles/en-us/offerings` → `GET /demo-1-los-angeles/en-us/offerings 200`; the final URL equals the option's own declared destination; the resulting page shows `Facet=Demo Business 1`, `Site=Los Angeles`, `Page=Services`, static `Language=English (en-US)`, and the notice.

### 5.2 Preserved Page rows (re-run here; also cited at `EXEC-008-r0` §8.6 lines 515–516)

Re-run on `/demo-2/en-001` (Cleaning Home), Page field, keyboard only, 1280 px, scripting on, separate fresh contexts:

| # | Field | Key | Focus before key | Selection before | Chosen option (label → the option's own recorded destination) | Focus at key (accessible name) | Actual navigation (first request → redirect → final) | Final URL | Final selections | HTTP status | Notice |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PAGE-Enter | Page | Enter | SELECT#uno-context-page | A cleaner home, without you lifting a finger (/demo-2/en-001) | About → /demo-2/en-001/about | BUTTON aria-label "Page" | POST /uno-context 303 loc=/demo-2/en-001/about → GET /demo-2/en-001/about 200 | /demo-2/en-001/about | Facet=Demo Business 2[4] · Site=Global static · Page=About[16] · Language=English (en-001) static | 200 | present |
| PAGE-Space | Page | Space | SELECT#uno-context-page | A cleaner home, without you lifting a finger (/demo-2/en-001) | About → /demo-2/en-001/about | BUTTON aria-label "Page" | POST /uno-context 303 loc=/demo-2/en-001/about → GET /demo-2/en-001/about 200 | /demo-2/en-001/about | Facet=Demo Business 2[4] · Site=Global static · Page=About[16] · Language=English (en-001) static | 200 | present |

The earlier evidence is preserved unchanged — `EXEC-008-r0` (lineage `1b17c39`), §8.6, lines 515–516:

```text
page->/demo-2/en-001/about  focus=button{type=submit}(aria=Page)  key=Enter  navigated=true  final=/demo-2/en-001/about  notice=1
page->/demo-2/en-001/about  focus=button{type=submit}(aria=Page)  key=Space  navigated=true  final=/demo-2/en-001/about  notice=1
```

### 5.3 Order and no trap (recorded once; fresh context; 1280 px; scripting on; `/demo-1-london/en-gb/offerings`)

- **DOM order** (`.uno-context__field` sequence): Facet, Site, Page, Language.
- **Visual order** (bounding boxes, left/top in CSS px): Facet (left 136, top 54, width 205) · Site (left 353, top 54, width 172) · Page (left 536, top 54, width 264) · Language (left 812, top 77, width 101) → reading order: Facet, Site, Page, Language.
- **Tab order** from `select#uno-context-facet` (each `Tab` press; recorded active element): 0: SELECT#uno-context-facet "Uno ProjectUno demoDemo Business 1Demo Business 2" → 1: BUTTON aria="Facet" → 2: SELECT#uno-context-site "GlobalLondonLos AngelesNew YorkSydneyToronto" → 3: BUTTON aria="Site" → 4: SELECT#uno-context-page "Garden maintenance in LondonAboutSmall commercial " → 5: BUTTON aria="Page" → 6: BUTTON (outside row) "Sidebar" → 7: BUTTON (outside row) "Menu bar" → 8: BUTTON (outside row) "Light" → 9: BUTTON (outside row) "Dark".
  Steps 0–5 are the row's own controls in order Facet select → Facet submit → Site select → Site submit → Page select → Page submit; step 6 leaves the row (the next focusable control is outside `.uno-context`), so tabbing continues out of the row — **no trap**.
- **Shift+Tab** from step 9 walks back: 1: BUTTON (outside row) "Light" → 2: BUTTON (outside row) "Menu bar" → 3: BUTTON (outside row) "Sidebar" → 4: BUTTON aria="Page" → 5: SELECT#uno-context-page "Garden maintenance in LondonAboutSmall commercial " → 6: BUTTON aria="Site" → 7: SELECT#uno-context-site "GlobalLondonLos AngelesNew YorkSydneyToronto" → 8: BUTTON aria="Facet" → 9: SELECT#uno-context-facet "Uno ProjectUno demoDemo Business 1Demo Business 2" — it re-enters the row at the Page submit button, traverses the row in reverse (Page → Site → Facet) and returns to the Facet `<select>` — **no trap**, no control bypassed.
- **Language is static and non-focusable:** the Language field is rendered as `LANGUAGE English (en-GB)`; `#uno-context-language` does not exist (`selectElementExists=false`), the field has no focusable children (`[]`), and no Tab or Shift+Tab step lands on a Language control.

## 6. Count reconciliation

### 6.1 The two enumeration blocks, counted from the source

`EXEC-008-r0` (lineage `1b17c39`) was read and the rows it actually lists were counted; its stated totals were not carried forward.

**Block A — literal §9.5 starts** (`EXEC-008-r0` §8.5, block introduced at line 464; table rows lines 468–475):

| Start actually listed (line) | Rows | Cells per row | Cells |
| --- | --- | --- | --- |
| `/` (468) | 1 | 3 widths × 2 script modes = 6 | 6 |
| `/germany/` (469) | 1 | 6 | 6 |
| `/project/` (470) | 1 | 6 | 6 |
| `/demo-1/` (471) | 1 | 6 | 6 |
| `/demo-1-london/offerings` (472) | 1 | 6 | 6 |
| `/demo-1/about` (473) | 1 | 6 | 6 |
| `/demo-2/` (474) | 1 | 6 | 6 |
| `/demo-2/about` (475) | 1 | 6 | 6 |
| **Block A total** | **8 rows** | | **48** |

**Block B — canonical rows** (`EXEC-008-r0` §8.5, block introduced at line 479; table rows lines 483–490):

| Canonical address actually listed (line) | Rows | Cells per row | Cells |
| --- | --- | --- | --- |
| `/germany/en-001` (483) | 1 | 6 | 6 |
| `/project/en-001` (484) | 1 | 6 | 6 |
| `/demo-1/en-001` (485) | 1 | 6 | 6 |
| `/demo-1-london/en-gb/offerings` (486) | 1 | 6 | 6 |
| `/demo-1/en-001/about` (487) | 1 | 6 | 6 |
| `/demo-1/en-001/contact` (488) | 1 | 6 | 6 |
| `/demo-2/en-001` (489) | 1 | 6 | 6 |
| `/demo-2/en-001/about` (490) | 1 | 6 | 6 |
| **Block B total** | **8 rows** | | **48** |

**Arithmetic: 48 + 48 = 96 enumerated cells.** The earlier claims were: line 460 "102 cases, none unrun"; line 479 "54/54 run … (9 addresses × 3 widths × scripting on/off …)"; line 615 (§8.11 acceptance table row 8) "54/54 canonical cases". Nine addresses × 6 would be 54 and 48 + 54 = 102; the source lists **eight** canonical address rows, which is 48 cells, so the enumerated total is **96**.

### 6.2 Resolution: option (b) — correct

**Option (b) applies:** 48 canonical cells and **96 total** (48 literal + 48 canonical). There is no ninth canonical address to substantiate under `WO-STD-008` §9.5: its eight start URLs give seven canonical counterparts (`/germany/`→`/germany/en-001`, `/project/`→`/project/en-001`, `/demo-1/`→`/demo-1/en-001`, `/demo-1-london/offerings`→`/demo-1-london/en-gb/offerings`, `/demo-1/about`→`/demo-1/en-001/about`, `/demo-2/`→`/demo-2/en-001`, `/demo-2/about`→`/demo-2/en-001/about`; `/` is the directory and has no canonical EFS counterpart) plus the one §8.10 visibility-override row `/demo-1/en-001/contact`, which is not a counterpart of any §9.5 start. Naming a ninth address would invent a requirement.

**Superseded claims — each earlier line is corrected here; `EXEC-008-r0` itself stays unedited:**

| Superseded claim (`EXEC-008-r0` line) | Corrected statement |
| --- | --- |
| §8.5 heading, line 460: "Rendered matrix — 102 cases, none unrun" | 96 enumerated cells (48 literal + 48 canonical), all 96 run in this report; none unrun. |
| §8.5 canonical block, line 479: "**Canonical equivalents — 54/54 run, all 200 with no redirect** (9 addresses × 3 widths × scripting on/off; each row is identical across its six cases)" | Eight canonical address rows × 6 = 48 canonical cells; the count is 48, not 54, and there are eight addresses, not nine. |
| §8.11 acceptance table row 8, line 615: "§8.5 54/54 canonical cases direct-entry 200 with `role=note` in `main` before the heading" | §8.5 lists eight canonical addresses = 48 canonical cells; 48 + 48 = 96 total. The notice and direct-entry observations themselves stand and are re-confirmed in §8 of this report (14/14 exact). |

- **§8.12 deviation note (lines 628–638)** and the **§8.14 handoff block (lines 647–669)** were read in full: neither carries a 54/102 count claim (the D-2 entry at line 631 refers to §8.5's records only generally). Any reader following either reference to §8.5 must read §8.5's corrected arithmetic as stated here; no numeric restatement arises at those two locations.
- **`/` is never double-counted:** the six `/` cells appear only in Block A (literal starts): 200, no controls, no notice. They are not canonical notice-bearing renders.
- **Refusals are never scored as passes:** the 42 non-root literal cells (7 starts × 6) are refusals and the 6 `/` cells are N/A; the 48 canonical cells are the only demonstration renders.
- This step corrects arithmetic only: §8.4's 14/14 exact-notice evidence, REV's §8.14 acceptance, the §8.10 override observation and the Owner-ratified product contract (canonical locale-addressed evaluation, London `offerings` titled **Services**, `[[...target]]` through `planUnoServingPage`) are unchanged and re-confirmed in §8.

## 7. Per-cell matrix (96 cells)

Fresh browser context per cell (no shared storage), `waitUntil: 'load'`; **entry (initial load) is recorded separately from submission (the chosen interaction)**. Rows are grouped by address; within an address: scripting on then off, widths 360, 932, 1280. Cell IDs: `L<n>` = literal start n (`L1` `/`, `L2` `/germany/`, `L3` `/project/`, `L4` `/demo-1/`, `L5` `/demo-1-london/offerings`, `L6` `/demo-1/about`, `L7` `/demo-2/`, `L8` `/demo-2/about`); `C<n>` = canonical row n (`C1` `/germany/en-001`, `C2` `/project/en-001`, `C3` `/demo-1/en-001`, `C4` `/demo-1-london/en-gb/offerings`, `C5` `/demo-1/en-001/about`, `C6` `/demo-1/en-001/contact`, `C7` `/demo-2/en-001`, `C8` `/demo-2/en-001/about`).

**Chosen interaction (same for the six cells of each canonical address):** the Page `<select>` is moved once with `ArrowDown` and committed with `Enter` on that field's own submit control after `Tab`; for `/project/en-001` (static Page) the Facet `<select>` is used. Commit method: keyboard only; no pointer interaction.

**Counts:** literal block 48 cells (6 `/` N/A directory cells + 42 refusals); canonical block 48 cells (48 pass); **total 96 cells, 96 run, 0 unrun**.

### 7.1 Literal §9.5 starts — 48 cells

| case id | address evaluated (canonical form, plus literal start when substituted) | width (CSS px) | scripting | fresh context | run state | controls in order with current selections | exact notice text and position, or absent | initial load (status, redirect chain, final URL) | chosen interaction (field, option label, commit method) | first navigation request and status | redirect chain | final URL | Back: observed URL, status, row present, restored selection, notice | verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| L1·360·on | literal / (as written) | 360 | on | yes | run | none — no selector row | absent | GET / 200; final / | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /) | N/A — no interaction possible (no controls) | N/A — 200 directory: no controls, no notice (not a demonstration render) |
| L1·932·on | literal / (as written) | 932 | on | yes | run | none — no selector row | absent | GET / 200; final / | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /) | N/A — no interaction possible (no controls) | N/A — 200 directory: no controls, no notice (not a demonstration render) |
| L1·1280·on | literal / (as written) | 1280 | on | yes | run | none — no selector row | absent | GET / 200; final / | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /) | N/A — no interaction possible (no controls) | N/A — 200 directory: no controls, no notice (not a demonstration render) |
| L1·360·off | literal / (as written) | 360 | off | yes | run | none — no selector row | absent | GET / 200; final / | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /) | N/A — no interaction possible (no controls) | N/A — 200 directory: no controls, no notice (not a demonstration render) |
| L1·932·off | literal / (as written) | 932 | off | yes | run | none — no selector row | absent | GET / 200; final / | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /) | N/A — no interaction possible (no controls) | N/A — 200 directory: no controls, no notice (not a demonstration render) |
| L1·1280·off | literal / (as written) | 1280 | off | yes | run | none — no selector row | absent | GET / 200; final / | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /) | N/A — no interaction possible (no controls) | N/A — 200 directory: no controls, no notice (not a demonstration render) |
| L2·360·on | literal /germany/ (as written) | 360 | on | yes | run | none — no selector row | absent | GET /germany/ 308 loc=/germany → GET /germany 404; final /germany | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /germany) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L2·932·on | literal /germany/ (as written) | 932 | on | yes | run | none — no selector row | absent | GET /germany/ 308 loc=/germany → GET /germany 404; final /germany | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /germany) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L2·1280·on | literal /germany/ (as written) | 1280 | on | yes | run | none — no selector row | absent | GET /germany/ 308 loc=/germany → GET /germany 404; final /germany | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /germany) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L2·360·off | literal /germany/ (as written) | 360 | off | yes | run | none — no selector row | absent | GET /germany/ 308 loc=/germany → GET /germany 404; final /germany | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /germany) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L2·932·off | literal /germany/ (as written) | 932 | off | yes | run | none — no selector row | absent | GET /germany/ 308 loc=/germany → GET /germany 404; final /germany | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /germany) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L2·1280·off | literal /germany/ (as written) | 1280 | off | yes | run | none — no selector row | absent | GET /germany/ 308 loc=/germany → GET /germany 404; final /germany | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /germany) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L3·360·on | literal /project/ (as written) | 360 | on | yes | run | none — no selector row | absent | GET /project/ 308 loc=/project → GET /project 404; final /project | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /project) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L3·932·on | literal /project/ (as written) | 932 | on | yes | run | none — no selector row | absent | GET /project/ 308 loc=/project → GET /project 404; final /project | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /project) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L3·1280·on | literal /project/ (as written) | 1280 | on | yes | run | none — no selector row | absent | GET /project/ 308 loc=/project → GET /project 404; final /project | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /project) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L3·360·off | literal /project/ (as written) | 360 | off | yes | run | none — no selector row | absent | GET /project/ 308 loc=/project → GET /project 404; final /project | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /project) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L3·932·off | literal /project/ (as written) | 932 | off | yes | run | none — no selector row | absent | GET /project/ 308 loc=/project → GET /project 404; final /project | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /project) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L3·1280·off | literal /project/ (as written) | 1280 | off | yes | run | none — no selector row | absent | GET /project/ 308 loc=/project → GET /project 404; final /project | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /project) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L4·360·on | literal /demo-1/ (as written) | 360 | on | yes | run | none — no selector row | absent | GET /demo-1/ 308 loc=/demo-1 → GET /demo-1 404; final /demo-1 | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-1) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L4·932·on | literal /demo-1/ (as written) | 932 | on | yes | run | none — no selector row | absent | GET /demo-1/ 308 loc=/demo-1 → GET /demo-1 404; final /demo-1 | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-1) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L4·1280·on | literal /demo-1/ (as written) | 1280 | on | yes | run | none — no selector row | absent | GET /demo-1/ 308 loc=/demo-1 → GET /demo-1 404; final /demo-1 | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-1) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L4·360·off | literal /demo-1/ (as written) | 360 | off | yes | run | none — no selector row | absent | GET /demo-1/ 308 loc=/demo-1 → GET /demo-1 404; final /demo-1 | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-1) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L4·932·off | literal /demo-1/ (as written) | 932 | off | yes | run | none — no selector row | absent | GET /demo-1/ 308 loc=/demo-1 → GET /demo-1 404; final /demo-1 | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-1) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L4·1280·off | literal /demo-1/ (as written) | 1280 | off | yes | run | none — no selector row | absent | GET /demo-1/ 308 loc=/demo-1 → GET /demo-1 404; final /demo-1 | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-1) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L5·360·on | literal /demo-1-london/offerings (as written) | 360 | on | yes | run | none — no selector row | absent | GET /demo-1-london/offerings 404; final /demo-1-london/offerings | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-1-london/offerings) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L5·932·on | literal /demo-1-london/offerings (as written) | 932 | on | yes | run | none — no selector row | absent | GET /demo-1-london/offerings 404; final /demo-1-london/offerings | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-1-london/offerings) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L5·1280·on | literal /demo-1-london/offerings (as written) | 1280 | on | yes | run | none — no selector row | absent | GET /demo-1-london/offerings 404; final /demo-1-london/offerings | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-1-london/offerings) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L5·360·off | literal /demo-1-london/offerings (as written) | 360 | off | yes | run | none — no selector row | absent | GET /demo-1-london/offerings 404; final /demo-1-london/offerings | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-1-london/offerings) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L5·932·off | literal /demo-1-london/offerings (as written) | 932 | off | yes | run | none — no selector row | absent | GET /demo-1-london/offerings 404; final /demo-1-london/offerings | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-1-london/offerings) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L5·1280·off | literal /demo-1-london/offerings (as written) | 1280 | off | yes | run | none — no selector row | absent | GET /demo-1-london/offerings 404; final /demo-1-london/offerings | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-1-london/offerings) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L6·360·on | literal /demo-1/about (as written) | 360 | on | yes | run | none — no selector row | absent | GET /demo-1/about 404; final /demo-1/about | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-1/about) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L6·932·on | literal /demo-1/about (as written) | 932 | on | yes | run | none — no selector row | absent | GET /demo-1/about 404; final /demo-1/about | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-1/about) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L6·1280·on | literal /demo-1/about (as written) | 1280 | on | yes | run | none — no selector row | absent | GET /demo-1/about 404; final /demo-1/about | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-1/about) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L6·360·off | literal /demo-1/about (as written) | 360 | off | yes | run | none — no selector row | absent | GET /demo-1/about 404; final /demo-1/about | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-1/about) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L6·932·off | literal /demo-1/about (as written) | 932 | off | yes | run | none — no selector row | absent | GET /demo-1/about 404; final /demo-1/about | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-1/about) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L6·1280·off | literal /demo-1/about (as written) | 1280 | off | yes | run | none — no selector row | absent | GET /demo-1/about 404; final /demo-1/about | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-1/about) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L7·360·on | literal /demo-2/ (as written) | 360 | on | yes | run | none — no selector row | absent | GET /demo-2/ 308 loc=/demo-2 → GET /demo-2 404; final /demo-2 | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-2) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L7·932·on | literal /demo-2/ (as written) | 932 | on | yes | run | none — no selector row | absent | GET /demo-2/ 308 loc=/demo-2 → GET /demo-2 404; final /demo-2 | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-2) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L7·1280·on | literal /demo-2/ (as written) | 1280 | on | yes | run | none — no selector row | absent | GET /demo-2/ 308 loc=/demo-2 → GET /demo-2 404; final /demo-2 | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-2) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L7·360·off | literal /demo-2/ (as written) | 360 | off | yes | run | none — no selector row | absent | GET /demo-2/ 308 loc=/demo-2 → GET /demo-2 404; final /demo-2 | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-2) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L7·932·off | literal /demo-2/ (as written) | 932 | off | yes | run | none — no selector row | absent | GET /demo-2/ 308 loc=/demo-2 → GET /demo-2 404; final /demo-2 | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-2) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L7·1280·off | literal /demo-2/ (as written) | 1280 | off | yes | run | none — no selector row | absent | GET /demo-2/ 308 loc=/demo-2 → GET /demo-2 404; final /demo-2 | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-2) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L8·360·on | literal /demo-2/about (as written) | 360 | on | yes | run | none — no selector row | absent | GET /demo-2/about 404; final /demo-2/about | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-2/about) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L8·932·on | literal /demo-2/about (as written) | 932 | on | yes | run | none — no selector row | absent | GET /demo-2/about 404; final /demo-2/about | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-2/about) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L8·1280·on | literal /demo-2/about (as written) | 1280 | on | yes | run | none — no selector row | absent | GET /demo-2/about 404; final /demo-2/about | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-2/about) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L8·360·off | literal /demo-2/about (as written) | 360 | off | yes | run | none — no selector row | absent | GET /demo-2/about 404; final /demo-2/about | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-2/about) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L8·932·off | literal /demo-2/about (as written) | 932 | off | yes | run | none — no selector row | absent | GET /demo-2/about 404; final /demo-2/about | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-2/about) | N/A — no interaction possible (no controls) | refusal — not a pass |
| L8·1280·off | literal /demo-2/about (as written) | 1280 | off | yes | run | none — no selector row | absent | GET /demo-2/about 404; final /demo-2/about | N/A — no controls on the loaded document | N/A — no interaction | N/A — no interaction | — (initial-load final /demo-2/about) | N/A — no interaction possible (no controls) | refusal — not a pass |

### 7.2 Canonical rows — 48 cells

| case id | address evaluated (canonical form, plus literal start when substituted) | width (CSS px) | scripting | fresh context | run state | controls in order with current selections | exact notice text and position, or absent | initial load (status, redirect chain, final URL) | chosen interaction (field, option label, commit method) | first navigation request and status | redirect chain | final URL | Back: observed URL, status, row present, restored selection, notice | verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C1·360·on | canonical /germany/en-001 (literal start /germany/) | 360 | on | yes | run | Facet=Uno demo[4] · Site=Germany[2] · Page=Germany: two languages, two locations.[4] · Language=English (en-001) static | "This is a demonstration website for Foundation Uno. Nothing here is a real business or an offer." (role=note, in main, before first h1) | GET /germany/en-001 200; final /germany/en-001 | Page → About the Germany website (option value /germany/en-001/about); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/germany/en-001/about → GET /germany/en-001/about 200 | /germany/en-001/about | URL=/germany/en-001; status=200; row=present; restored Page=About the Germany website (index 1, value /germany/en-001/about); notice=present | pass |
| C1·932·on | canonical /germany/en-001 (literal start /germany/) | 932 | on | yes | run | Facet=Uno demo[4] · Site=Germany[2] · Page=Germany: two languages, two locations.[4] · Language=English (en-001) static | "This is a demonstration website for Foundation Uno. Nothing here is a real business or an offer." (role=note, in main, before first h1) | GET /germany/en-001 200; final /germany/en-001 | Page → About the Germany website (option value /germany/en-001/about); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/germany/en-001/about → GET /germany/en-001/about 200 | /germany/en-001/about | URL=/germany/en-001; status=200; row=present; restored Page=About the Germany website (index 1, value /germany/en-001/about); notice=present | pass |
| C1·1280·on | canonical /germany/en-001 (literal start /germany/) | 1280 | on | yes | run | Facet=Uno demo[4] · Site=Germany[2] · Page=Germany: two languages, two locations.[4] · Language=English (en-001) static | "This is a demonstration website for Foundation Uno. Nothing here is a real business or an offer." (role=note, in main, before first h1) | GET /germany/en-001 200; final /germany/en-001 | Page → About the Germany website (option value /germany/en-001/about); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/germany/en-001/about → GET /germany/en-001/about 200 | /germany/en-001/about | URL=/germany/en-001; status=200; row=present; restored Page=About the Germany website (index 1, value /germany/en-001/about); notice=present | pass |
| C1·360·off | canonical /germany/en-001 (literal start /germany/) | 360 | off | yes | run | Facet=Uno demo[4] · Site=Germany[2] · Page=Germany: two languages, two locations.[4] · Language=English (en-001) static | "This is a demonstration website for Foundation Uno. Nothing here is a real business or an offer." (role=note, in main, before first h1) | GET /germany/en-001 200; final /germany/en-001 | Page → About the Germany website (option value /germany/en-001/about); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/germany/en-001/about → GET /germany/en-001/about 200 | /germany/en-001/about | URL=/germany/en-001; status=200; row=present; restored Page=About the Germany website (index 1, value /germany/en-001/about); notice=present | pass |
| C1·932·off | canonical /germany/en-001 (literal start /germany/) | 932 | off | yes | run | Facet=Uno demo[4] · Site=Germany[2] · Page=Germany: two languages, two locations.[4] · Language=English (en-001) static | "This is a demonstration website for Foundation Uno. Nothing here is a real business or an offer." (role=note, in main, before first h1) | GET /germany/en-001 200; final /germany/en-001 | Page → About the Germany website (option value /germany/en-001/about); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/germany/en-001/about → GET /germany/en-001/about 200 | /germany/en-001/about | URL=/germany/en-001; status=200; row=present; restored Page=About the Germany website (index 1, value /germany/en-001/about); notice=present | pass |
| C1·1280·off | canonical /germany/en-001 (literal start /germany/) | 1280 | off | yes | run | Facet=Uno demo[4] · Site=Germany[2] · Page=Germany: two languages, two locations.[4] · Language=English (en-001) static | "This is a demonstration website for Foundation Uno. Nothing here is a real business or an offer." (role=note, in main, before first h1) | GET /germany/en-001 200; final /germany/en-001 | Page → About the Germany website (option value /germany/en-001/about); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/germany/en-001/about → GET /germany/en-001/about 200 | /germany/en-001/about | URL=/germany/en-001; status=200; row=present; restored Page=About the Germany website (index 1, value /germany/en-001/about); notice=present | pass |
| C2·360·on | canonical /project/en-001 (literal start /project/) | 360 | on | yes | run | Facet=Uno Project[4] · Site=Project static · Page=Foundation Uno static · Language=English (en-001) static | "This is a demonstration website for Foundation Uno. Nothing here is a real business or an offer." (role=note, in main, before first h1) | GET /project/en-001 200; final /project/en-001 | Facet → Uno demo (option value /en-001); keyboard: ArrowDown, Tab to Facet submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/en-001 → GET /en-001 200 | /en-001 | URL=/project/en-001; status=200; row=present; restored Facet=Uno demo (index 1, value /en-001); notice=present | pass |
| C2·932·on | canonical /project/en-001 (literal start /project/) | 932 | on | yes | run | Facet=Uno Project[4] · Site=Project static · Page=Foundation Uno static · Language=English (en-001) static | "This is a demonstration website for Foundation Uno. Nothing here is a real business or an offer." (role=note, in main, before first h1) | GET /project/en-001 200; final /project/en-001 | Facet → Uno demo (option value /en-001); keyboard: ArrowDown, Tab to Facet submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/en-001 → GET /en-001 200 | /en-001 | URL=/project/en-001; status=200; row=present; restored Facet=Uno demo (index 1, value /en-001); notice=present | pass |
| C2·1280·on | canonical /project/en-001 (literal start /project/) | 1280 | on | yes | run | Facet=Uno Project[4] · Site=Project static · Page=Foundation Uno static · Language=English (en-001) static | "This is a demonstration website for Foundation Uno. Nothing here is a real business or an offer." (role=note, in main, before first h1) | GET /project/en-001 200; final /project/en-001 | Facet → Uno demo (option value /en-001); keyboard: ArrowDown, Tab to Facet submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/en-001 → GET /en-001 200 | /en-001 | URL=/project/en-001; status=200; row=present; restored Facet=Uno demo (index 1, value /en-001); notice=present | pass |
| C2·360·off | canonical /project/en-001 (literal start /project/) | 360 | off | yes | run | Facet=Uno Project[4] · Site=Project static · Page=Foundation Uno static · Language=English (en-001) static | "This is a demonstration website for Foundation Uno. Nothing here is a real business or an offer." (role=note, in main, before first h1) | GET /project/en-001 200; final /project/en-001 | Facet → Uno demo (option value /en-001); keyboard: ArrowDown, Tab to Facet submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/en-001 → GET /en-001 200 | /en-001 | URL=/project/en-001; status=200; row=present; restored Facet=Uno demo (index 1, value /en-001); notice=present | pass |
| C2·932·off | canonical /project/en-001 (literal start /project/) | 932 | off | yes | run | Facet=Uno Project[4] · Site=Project static · Page=Foundation Uno static · Language=English (en-001) static | "This is a demonstration website for Foundation Uno. Nothing here is a real business or an offer." (role=note, in main, before first h1) | GET /project/en-001 200; final /project/en-001 | Facet → Uno demo (option value /en-001); keyboard: ArrowDown, Tab to Facet submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/en-001 → GET /en-001 200 | /en-001 | URL=/project/en-001; status=200; row=present; restored Facet=Uno demo (index 1, value /en-001); notice=present | pass |
| C2·1280·off | canonical /project/en-001 (literal start /project/) | 1280 | off | yes | run | Facet=Uno Project[4] · Site=Project static · Page=Foundation Uno static · Language=English (en-001) static | "This is a demonstration website for Foundation Uno. Nothing here is a real business or an offer." (role=note, in main, before first h1) | GET /project/en-001 200; final /project/en-001 | Facet → Uno demo (option value /en-001); keyboard: ArrowDown, Tab to Facet submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/en-001 → GET /en-001 200 | /en-001 | URL=/project/en-001; status=200; row=present; restored Facet=Uno demo (index 1, value /en-001); notice=present | pass |
| C3·360·on | canonical /demo-1/en-001 (literal start /demo-1/) | 360 | on | yes | run | Facet=Demo Business 1[4] · Site=Global[6] · Page=A garden you're proud of, without lifting a finger[21] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1/en-001 200; final /demo-1/en-001 | Page → About (option value /demo-1/en-001/about); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1/en-001/about → GET /demo-1/en-001/about 200 | /demo-1/en-001/about | URL=/demo-1/en-001; status=200; row=present; restored Page=About (index 1, value /demo-1/en-001/about); notice=present | pass |
| C3·932·on | canonical /demo-1/en-001 (literal start /demo-1/) | 932 | on | yes | run | Facet=Demo Business 1[4] · Site=Global[6] · Page=A garden you're proud of, without lifting a finger[21] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1/en-001 200; final /demo-1/en-001 | Page → About (option value /demo-1/en-001/about); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1/en-001/about → GET /demo-1/en-001/about 200 | /demo-1/en-001/about | URL=/demo-1/en-001; status=200; row=present; restored Page=About (index 1, value /demo-1/en-001/about); notice=present | pass |
| C3·1280·on | canonical /demo-1/en-001 (literal start /demo-1/) | 1280 | on | yes | run | Facet=Demo Business 1[4] · Site=Global[6] · Page=A garden you're proud of, without lifting a finger[21] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1/en-001 200; final /demo-1/en-001 | Page → About (option value /demo-1/en-001/about); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1/en-001/about → GET /demo-1/en-001/about 200 | /demo-1/en-001/about | URL=/demo-1/en-001; status=200; row=present; restored Page=About (index 1, value /demo-1/en-001/about); notice=present | pass |
| C3·360·off | canonical /demo-1/en-001 (literal start /demo-1/) | 360 | off | yes | run | Facet=Demo Business 1[4] · Site=Global[6] · Page=A garden you're proud of, without lifting a finger[21] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1/en-001 200; final /demo-1/en-001 | Page → About (option value /demo-1/en-001/about); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1/en-001/about → GET /demo-1/en-001/about 200 | /demo-1/en-001/about | URL=/demo-1/en-001; status=200; row=present; restored Page=About (index 1, value /demo-1/en-001/about); notice=present | pass |
| C3·932·off | canonical /demo-1/en-001 (literal start /demo-1/) | 932 | off | yes | run | Facet=Demo Business 1[4] · Site=Global[6] · Page=A garden you're proud of, without lifting a finger[21] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1/en-001 200; final /demo-1/en-001 | Page → About (option value /demo-1/en-001/about); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1/en-001/about → GET /demo-1/en-001/about 200 | /demo-1/en-001/about | URL=/demo-1/en-001; status=200; row=present; restored Page=About (index 1, value /demo-1/en-001/about); notice=present | pass |
| C3·1280·off | canonical /demo-1/en-001 (literal start /demo-1/) | 1280 | off | yes | run | Facet=Demo Business 1[4] · Site=Global[6] · Page=A garden you're proud of, without lifting a finger[21] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1/en-001 200; final /demo-1/en-001 | Page → About (option value /demo-1/en-001/about); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1/en-001/about → GET /demo-1/en-001/about 200 | /demo-1/en-001/about | URL=/demo-1/en-001; status=200; row=present; restored Page=About (index 1, value /demo-1/en-001/about); notice=present | pass |
| C4·360·on | canonical /demo-1-london/en-gb/offerings (literal start /demo-1-london/offerings) | 360 | on | yes | run | Facet=Demo Business 1[4] · Site=London[6] · Page=Services[21] · Language=English (en-GB) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1-london/en-gb/offerings 200; final /demo-1-london/en-gb/offerings | Page → Planting & Plant Care (option value /demo-1-london/en-gb/planting-and-care); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1-london/en-gb/planting-and-care → GET /demo-1-london/en-gb/planting-and-care 200 | /demo-1-london/en-gb/planting-and-care | URL=/demo-1-london/en-gb/offerings; status=200; row=present; restored Page=Planting & Plant Care (index 13, value /demo-1-london/en-gb/planting-and-care); notice=present | pass |
| C4·932·on | canonical /demo-1-london/en-gb/offerings (literal start /demo-1-london/offerings) | 932 | on | yes | run | Facet=Demo Business 1[4] · Site=London[6] · Page=Services[21] · Language=English (en-GB) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1-london/en-gb/offerings 200; final /demo-1-london/en-gb/offerings | Page → Planting & Plant Care (option value /demo-1-london/en-gb/planting-and-care); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1-london/en-gb/planting-and-care → GET /demo-1-london/en-gb/planting-and-care 200 | /demo-1-london/en-gb/planting-and-care | URL=/demo-1-london/en-gb/offerings; status=200; row=present; restored Page=Planting & Plant Care (index 13, value /demo-1-london/en-gb/planting-and-care); notice=present | pass |
| C4·1280·on | canonical /demo-1-london/en-gb/offerings (literal start /demo-1-london/offerings) | 1280 | on | yes | run | Facet=Demo Business 1[4] · Site=London[6] · Page=Services[21] · Language=English (en-GB) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1-london/en-gb/offerings 200; final /demo-1-london/en-gb/offerings | Page → Planting & Plant Care (option value /demo-1-london/en-gb/planting-and-care); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1-london/en-gb/planting-and-care → GET /demo-1-london/en-gb/planting-and-care 200 | /demo-1-london/en-gb/planting-and-care | URL=/demo-1-london/en-gb/offerings; status=200; row=present; restored Page=Planting & Plant Care (index 13, value /demo-1-london/en-gb/planting-and-care); notice=present | pass |
| C4·360·off | canonical /demo-1-london/en-gb/offerings (literal start /demo-1-london/offerings) | 360 | off | yes | run | Facet=Demo Business 1[4] · Site=London[6] · Page=Services[21] · Language=English (en-GB) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1-london/en-gb/offerings 200; final /demo-1-london/en-gb/offerings | Page → Planting & Plant Care (option value /demo-1-london/en-gb/planting-and-care); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1-london/en-gb/planting-and-care → GET /demo-1-london/en-gb/planting-and-care 200 | /demo-1-london/en-gb/planting-and-care | URL=/demo-1-london/en-gb/offerings; status=200; row=present; restored Page=Planting & Plant Care (index 13, value /demo-1-london/en-gb/planting-and-care); notice=present | pass |
| C4·932·off | canonical /demo-1-london/en-gb/offerings (literal start /demo-1-london/offerings) | 932 | off | yes | run | Facet=Demo Business 1[4] · Site=London[6] · Page=Services[21] · Language=English (en-GB) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1-london/en-gb/offerings 200; final /demo-1-london/en-gb/offerings | Page → Planting & Plant Care (option value /demo-1-london/en-gb/planting-and-care); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1-london/en-gb/planting-and-care → GET /demo-1-london/en-gb/planting-and-care 200 | /demo-1-london/en-gb/planting-and-care | URL=/demo-1-london/en-gb/offerings; status=200; row=present; restored Page=Planting & Plant Care (index 13, value /demo-1-london/en-gb/planting-and-care); notice=present | pass |
| C4·1280·off | canonical /demo-1-london/en-gb/offerings (literal start /demo-1-london/offerings) | 1280 | off | yes | run | Facet=Demo Business 1[4] · Site=London[6] · Page=Services[21] · Language=English (en-GB) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1-london/en-gb/offerings 200; final /demo-1-london/en-gb/offerings | Page → Planting & Plant Care (option value /demo-1-london/en-gb/planting-and-care); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1-london/en-gb/planting-and-care → GET /demo-1-london/en-gb/planting-and-care 200 | /demo-1-london/en-gb/planting-and-care | URL=/demo-1-london/en-gb/offerings; status=200; row=present; restored Page=Planting & Plant Care (index 13, value /demo-1-london/en-gb/planting-and-care); notice=present | pass |
| C5·360·on | canonical /demo-1/en-001/about (literal start /demo-1/about) | 360 | on | yes | run | Facet=Demo Business 1[4] · Site=Global[6] · Page=About[21] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1/en-001/about 200; final /demo-1/en-001/about | Page → Connect (option value /demo-1/en-001/connect); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1/en-001/connect → GET /demo-1/en-001/connect 200 | /demo-1/en-001/connect | URL=/demo-1/en-001/about; status=200; row=present; restored Page=Connect (index 2, value /demo-1/en-001/connect); notice=present | pass |
| C5·932·on | canonical /demo-1/en-001/about (literal start /demo-1/about) | 932 | on | yes | run | Facet=Demo Business 1[4] · Site=Global[6] · Page=About[21] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1/en-001/about 200; final /demo-1/en-001/about | Page → Connect (option value /demo-1/en-001/connect); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1/en-001/connect → GET /demo-1/en-001/connect 200 | /demo-1/en-001/connect | URL=/demo-1/en-001/about; status=200; row=present; restored Page=Connect (index 2, value /demo-1/en-001/connect); notice=present | pass |
| C5·1280·on | canonical /demo-1/en-001/about (literal start /demo-1/about) | 1280 | on | yes | run | Facet=Demo Business 1[4] · Site=Global[6] · Page=About[21] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1/en-001/about 200; final /demo-1/en-001/about | Page → Connect (option value /demo-1/en-001/connect); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1/en-001/connect → GET /demo-1/en-001/connect 200 | /demo-1/en-001/connect | URL=/demo-1/en-001/about; status=200; row=present; restored Page=Connect (index 2, value /demo-1/en-001/connect); notice=present | pass |
| C5·360·off | canonical /demo-1/en-001/about (literal start /demo-1/about) | 360 | off | yes | run | Facet=Demo Business 1[4] · Site=Global[6] · Page=About[21] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1/en-001/about 200; final /demo-1/en-001/about | Page → Connect (option value /demo-1/en-001/connect); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1/en-001/connect → GET /demo-1/en-001/connect 200 | /demo-1/en-001/connect | URL=/demo-1/en-001/about; status=200; row=present; restored Page=Connect (index 2, value /demo-1/en-001/connect); notice=present | pass |
| C5·932·off | canonical /demo-1/en-001/about (literal start /demo-1/about) | 932 | off | yes | run | Facet=Demo Business 1[4] · Site=Global[6] · Page=About[21] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1/en-001/about 200; final /demo-1/en-001/about | Page → Connect (option value /demo-1/en-001/connect); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1/en-001/connect → GET /demo-1/en-001/connect 200 | /demo-1/en-001/connect | URL=/demo-1/en-001/about; status=200; row=present; restored Page=Connect (index 2, value /demo-1/en-001/connect); notice=present | pass |
| C5·1280·off | canonical /demo-1/en-001/about (literal start /demo-1/about) | 1280 | off | yes | run | Facet=Demo Business 1[4] · Site=Global[6] · Page=About[21] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1/en-001/about 200; final /demo-1/en-001/about | Page → Connect (option value /demo-1/en-001/connect); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1/en-001/connect → GET /demo-1/en-001/connect 200 | /demo-1/en-001/connect | URL=/demo-1/en-001/about; status=200; row=present; restored Page=Connect (index 2, value /demo-1/en-001/connect); notice=present | pass |
| C6·360·on | canonical /demo-1/en-001/contact (no literal §9.5 start; §8.10 override row) | 360 | on | yes | run | Facet=Demo Business 1[4] · Site=Global[6] · Page=Request a free quote[21] | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1/en-001/contact 200; final /demo-1/en-001/contact | Page → FAQs (option value /demo-1/en-001/faqs); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1/en-001/faqs → GET /demo-1/en-001/faqs 200 | /demo-1/en-001/faqs | URL=/demo-1/en-001/contact; status=200; row=present; restored Page=FAQs (index 4, value /demo-1/en-001/faqs); notice=present | pass |
| C6·932·on | canonical /demo-1/en-001/contact (no literal §9.5 start; §8.10 override row) | 932 | on | yes | run | Facet=Demo Business 1[4] · Site=Global[6] · Page=Request a free quote[21] | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1/en-001/contact 200; final /demo-1/en-001/contact | Page → FAQs (option value /demo-1/en-001/faqs); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1/en-001/faqs → GET /demo-1/en-001/faqs 200 | /demo-1/en-001/faqs | URL=/demo-1/en-001/contact; status=200; row=present; restored Page=FAQs (index 4, value /demo-1/en-001/faqs); notice=present | pass |
| C6·1280·on | canonical /demo-1/en-001/contact (no literal §9.5 start; §8.10 override row) | 1280 | on | yes | run | Facet=Demo Business 1[4] · Site=Global[6] · Page=Request a free quote[21] | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1/en-001/contact 200; final /demo-1/en-001/contact | Page → FAQs (option value /demo-1/en-001/faqs); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1/en-001/faqs → GET /demo-1/en-001/faqs 200 | /demo-1/en-001/faqs | URL=/demo-1/en-001/contact; status=200; row=present; restored Page=FAQs (index 4, value /demo-1/en-001/faqs); notice=present | pass |
| C6·360·off | canonical /demo-1/en-001/contact (no literal §9.5 start; §8.10 override row) | 360 | off | yes | run | Facet=Demo Business 1[4] · Site=Global[6] · Page=Request a free quote[21] | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1/en-001/contact 200; final /demo-1/en-001/contact | Page → FAQs (option value /demo-1/en-001/faqs); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1/en-001/faqs → GET /demo-1/en-001/faqs 200 | /demo-1/en-001/faqs | URL=/demo-1/en-001/contact; status=200; row=present; restored Page=FAQs (index 4, value /demo-1/en-001/faqs); notice=present | pass |
| C6·932·off | canonical /demo-1/en-001/contact (no literal §9.5 start; §8.10 override row) | 932 | off | yes | run | Facet=Demo Business 1[4] · Site=Global[6] · Page=Request a free quote[21] | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1/en-001/contact 200; final /demo-1/en-001/contact | Page → FAQs (option value /demo-1/en-001/faqs); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1/en-001/faqs → GET /demo-1/en-001/faqs 200 | /demo-1/en-001/faqs | URL=/demo-1/en-001/contact; status=200; row=present; restored Page=FAQs (index 4, value /demo-1/en-001/faqs); notice=present | pass |
| C6·1280·off | canonical /demo-1/en-001/contact (no literal §9.5 start; §8.10 override row) | 1280 | off | yes | run | Facet=Demo Business 1[4] · Site=Global[6] · Page=Request a free quote[21] | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-1/en-001/contact 200; final /demo-1/en-001/contact | Page → FAQs (option value /demo-1/en-001/faqs); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-1/en-001/faqs → GET /demo-1/en-001/faqs 200 | /demo-1/en-001/faqs | URL=/demo-1/en-001/contact; status=200; row=present; restored Page=FAQs (index 4, value /demo-1/en-001/faqs); notice=present | pass |
| C7·360·on | canonical /demo-2/en-001 (literal start /demo-2/) | 360 | on | yes | run | Facet=Demo Business 2[4] · Site=Global static · Page=A cleaner home, without you lifting a finger[16] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-2/en-001 200; final /demo-2/en-001 | Page → About (option value /demo-2/en-001/about); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-2/en-001/about → GET /demo-2/en-001/about 200 | /demo-2/en-001/about | URL=/demo-2/en-001; status=200; row=present; restored Page=About (index 1, value /demo-2/en-001/about); notice=present | pass |
| C7·932·on | canonical /demo-2/en-001 (literal start /demo-2/) | 932 | on | yes | run | Facet=Demo Business 2[4] · Site=Global static · Page=A cleaner home, without you lifting a finger[16] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-2/en-001 200; final /demo-2/en-001 | Page → About (option value /demo-2/en-001/about); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-2/en-001/about → GET /demo-2/en-001/about 200 | /demo-2/en-001/about | URL=/demo-2/en-001; status=200; row=present; restored Page=About (index 1, value /demo-2/en-001/about); notice=present | pass |
| C7·1280·on | canonical /demo-2/en-001 (literal start /demo-2/) | 1280 | on | yes | run | Facet=Demo Business 2[4] · Site=Global static · Page=A cleaner home, without you lifting a finger[16] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-2/en-001 200; final /demo-2/en-001 | Page → About (option value /demo-2/en-001/about); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-2/en-001/about → GET /demo-2/en-001/about 200 | /demo-2/en-001/about | URL=/demo-2/en-001; status=200; row=present; restored Page=About (index 1, value /demo-2/en-001/about); notice=present | pass |
| C7·360·off | canonical /demo-2/en-001 (literal start /demo-2/) | 360 | off | yes | run | Facet=Demo Business 2[4] · Site=Global static · Page=A cleaner home, without you lifting a finger[16] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-2/en-001 200; final /demo-2/en-001 | Page → About (option value /demo-2/en-001/about); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-2/en-001/about → GET /demo-2/en-001/about 200 | /demo-2/en-001/about | URL=/demo-2/en-001; status=200; row=present; restored Page=About (index 1, value /demo-2/en-001/about); notice=present | pass |
| C7·932·off | canonical /demo-2/en-001 (literal start /demo-2/) | 932 | off | yes | run | Facet=Demo Business 2[4] · Site=Global static · Page=A cleaner home, without you lifting a finger[16] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-2/en-001 200; final /demo-2/en-001 | Page → About (option value /demo-2/en-001/about); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-2/en-001/about → GET /demo-2/en-001/about 200 | /demo-2/en-001/about | URL=/demo-2/en-001; status=200; row=present; restored Page=About (index 1, value /demo-2/en-001/about); notice=present | pass |
| C7·1280·off | canonical /demo-2/en-001 (literal start /demo-2/) | 1280 | off | yes | run | Facet=Demo Business 2[4] · Site=Global static · Page=A cleaner home, without you lifting a finger[16] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-2/en-001 200; final /demo-2/en-001 | Page → About (option value /demo-2/en-001/about); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-2/en-001/about → GET /demo-2/en-001/about 200 | /demo-2/en-001/about | URL=/demo-2/en-001; status=200; row=present; restored Page=About (index 1, value /demo-2/en-001/about); notice=present | pass |
| C8·360·on | canonical /demo-2/en-001/about (literal start /demo-2/about) | 360 | on | yes | run | Facet=Demo Business 2[4] · Site=Global static · Page=About[16] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-2/en-001/about 200; final /demo-2/en-001/about | Page → Connect (option value /demo-2/en-001/connect); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-2/en-001/connect → GET /demo-2/en-001/connect 200 | /demo-2/en-001/connect | URL=/demo-2/en-001/about; status=200; row=present; restored Page=Connect (index 2, value /demo-2/en-001/connect); notice=present | pass |
| C8·932·on | canonical /demo-2/en-001/about (literal start /demo-2/about) | 932 | on | yes | run | Facet=Demo Business 2[4] · Site=Global static · Page=About[16] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-2/en-001/about 200; final /demo-2/en-001/about | Page → Connect (option value /demo-2/en-001/connect); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-2/en-001/connect → GET /demo-2/en-001/connect 200 | /demo-2/en-001/connect | URL=/demo-2/en-001/about; status=200; row=present; restored Page=Connect (index 2, value /demo-2/en-001/connect); notice=present | pass |
| C8·1280·on | canonical /demo-2/en-001/about (literal start /demo-2/about) | 1280 | on | yes | run | Facet=Demo Business 2[4] · Site=Global static · Page=About[16] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-2/en-001/about 200; final /demo-2/en-001/about | Page → Connect (option value /demo-2/en-001/connect); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-2/en-001/connect → GET /demo-2/en-001/connect 200 | /demo-2/en-001/connect | URL=/demo-2/en-001/about; status=200; row=present; restored Page=Connect (index 2, value /demo-2/en-001/connect); notice=present | pass |
| C8·360·off | canonical /demo-2/en-001/about (literal start /demo-2/about) | 360 | off | yes | run | Facet=Demo Business 2[4] · Site=Global static · Page=About[16] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-2/en-001/about 200; final /demo-2/en-001/about | Page → Connect (option value /demo-2/en-001/connect); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-2/en-001/connect → GET /demo-2/en-001/connect 200 | /demo-2/en-001/connect | URL=/demo-2/en-001/about; status=200; row=present; restored Page=Connect (index 2, value /demo-2/en-001/connect); notice=present | pass |
| C8·932·off | canonical /demo-2/en-001/about (literal start /demo-2/about) | 932 | off | yes | run | Facet=Demo Business 2[4] · Site=Global static · Page=About[16] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-2/en-001/about 200; final /demo-2/en-001/about | Page → Connect (option value /demo-2/en-001/connect); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-2/en-001/connect → GET /demo-2/en-001/connect 200 | /demo-2/en-001/connect | URL=/demo-2/en-001/about; status=200; row=present; restored Page=Connect (index 2, value /demo-2/en-001/connect); notice=present | pass |
| C8·1280·off | canonical /demo-2/en-001/about (literal start /demo-2/about) | 1280 | off | yes | run | Facet=Demo Business 2[4] · Site=Global static · Page=About[16] · Language=English (en-001) static | "This is a demo site, not a real business. Names, prices and contact details are examples." (role=note, in main, before first h1) | GET /demo-2/en-001/about 200; final /demo-2/en-001/about | Page → Connect (option value /demo-2/en-001/connect); keyboard: ArrowDown, Tab to Page submit control, Enter | POST /uno-context → 303 | POST /uno-context 303 loc=/demo-2/en-001/connect → GET /demo-2/en-001/connect 200 | /demo-2/en-001/connect | URL=/demo-2/en-001/about; status=200; row=present; restored Page=Connect (index 2, value /demo-2/en-001/connect); notice=present | pass |

### 7.3 N/A reasons

- **Literal cells (48):** `chosen interaction` is `N/A — no controls on the loaded document` and `Back` is `N/A — no interaction possible (no controls)`. The six `/` cells load a 200 directory document with no selector row and no notice; the 42 non-root literal cells end on the approved 404 document (direct 404, or 308 to the bare prefix then 404) which has no selector row and no notice. Entry records are kept; an initial load is not a history test.
- **Canonical cells (48):** no N/A — every cell has controls, a chosen interaction and an observed Back.

### 7.4 Unrun cells

- **None.** All 96 enumerated cells were run (48 literal + 48 canonical). Every canonical cell records its initial load (200), its chosen interaction (`POST /uno-context` → 303 → `GET` 200, final URL equal to the chosen option's own value — `navEqualsValue` true in all 48), and one Back observation: `page.goBack({ waitUntil: 'load' })` returned an HTTP 200 response in all 48 canonical cells; the restored URL is the initial address; the selector row is present again; the notice survives; and the browser's own form-state restoration leaves the changed `<select>` showing the option that was submitted (recorded per cell, not assumed to reset). The `EXEC-008-r0` §8.7 scriptless submission/Back observation (360 px, Cleaning Home → About) is the same behaviour for that one case; this report records the full per-cell set.

### 7.5 N/A and refusal summary (never scored as passes)

| Block | Cells | Run | N/A (no controls) | Refusal (not a pass) | Pass (demonstration render) |
| --- | --- | --- | --- | --- | --- |
| Literal §9.5 starts | 48 | 48 | 6 | 42 | 0 |
| Canonical rows | 48 | 48 | 0 | 0 | 48 |
| **Total** | **96** | **96** | **6** | **42** | **48** |

## 8. Preserved evidence

### 8.1 14/14 exact authored notices (byte-for-byte against `deployment/site.config.json`)

Fresh context per address; scripting on; `waitUntil: 'load'`; the comparison is exact string equality between the rendered `.uno-notice` text and the notice authored in `deployment/site.config.json` for that Site's declared locale (locale from `deployment/efs/manifest.json`, address binding from `deployment/uno.config.json`). Measured at 1280 px (the same text is compared at 360 and 932 px too):

| Address | Site (facet/site) | Declared locale | HTTP | Exact match | Notice count | role | In main, before first h1 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| /en-001 | foundation/main | en-001 | 200 | exact | 1 | note | yes |
| /germany/en-001 | foundation/germany | en-001 | 200 | exact | 1 | note | yes |
| /project/en-001 | uno/project | en-001 | 200 | exact | 1 | note | yes |
| /demo-1/en-001 | landscapes/ww | en-001 | 200 | exact | 1 | note | yes |
| /demo-1/en-001/about | landscapes/ww | en-001 | 200 | exact | 1 | note | yes |
| /demo-1-london/en-gb | landscapes/london | en-GB | 200 | exact | 1 | note | yes |
| /demo-1-london/en-gb/offerings | landscapes/london | en-GB | 200 | exact | 1 | note | yes |
| /demo-1-los-angeles/en-us | landscapes/los-angeles | en-US | 200 | exact | 1 | note | yes |
| /demo-1-new-york/en-us | landscapes/new-york | en-US | 200 | exact | 1 | note | yes |
| /demo-1-sydney/en-au | landscapes/sydney | en-AU | 200 | exact | 1 | note | yes |
| /demo-1-toronto/en-ca | landscapes/toronto | en-CA | 200 | exact | 1 | note | yes |
| /demo-2/en-001 | cleaning/ww | en-001 | 200 | exact | 1 | note | yes |
| /demo-2/en-001/about | cleaning/ww | en-001 | 200 | exact | 1 | note | yes |
| /demo-2/en-001/contact | cleaning/ww | en-001 | 200 | exact | 1 | note | yes |

**14/14 exact.** Across all 14 addresses × 3 widths = 42 records: 0 horizontal-overflow mismatches (`scrollWidth === clientWidth` holds in every record), every notice `role="note"` inside `main` before the first `<h1>`, count 1 per Page.

### 8.2 `/` record

| Width | HTTP | `.uno-notice` count | selector row | `<select>` in row |
| --- | --- | --- | --- | --- |
| 360 | 200 | 0 | absent | 0 |
| 932 | 200 | 0 | absent | 0 |
| 1280 | 200 | 0 | absent | 0 |

`/` is 200 with no notice, no selector row and no selector at all three widths (and the six `/` matrix cells confirm it at both script modes).

### 8.3 The single authored override

- `deployment/site.config.json` audit (walk of the whole file): Page-level override sites = [`landscapes/ww/contact`]; `language: false` occurrences = 1, at `.sites.2.context.pages.contact.selectors`.
- Rendered at 1280 px: `/demo-1/en-001/contact` fields = [`Facet`, `Site`, `Page`], `#uno-context-language` exists = false; `/demo-1/en-001/about` fields = [`Facet`, `Site`, `Page`, `Language`], `#uno-context-language` exists = false. The override hides Language on `landscapes`/`ww`/`contact` only.

### 8.4 Notice position and overflow in the matrix

- All 48 canonical cells: notice present, `role="note"`, inside `main` and before the first `<h1>` (48/48), and `scrollWidth === clientWidth` at 360, 932 and 1280 px (0 mismatches).
- Literal cells: the 404/refusal documents and `/` carry no notice (absent, recorded per cell).

### 8.5 §8.14 — stated exactly as accepted (not re-run)

`REV-008-r1` (line 29, §8.14 accepted) accepted: five stripped renders (200 responses with zero notice, wrapper or context fields after stripping both context levels) and the *existing neutral tests* passing unchanged, with the environment cleared — **83/84 files** passed, the only non-loading file being the new inventory-dependent planner suite, which reads the committed inventory at module scope and cannot load where none was authored. That is **not a green stripped full suite** and **no fixture fix** is ordered. `EXEC-008-r0` §8.9 (lines 567–581) and its qualification (lines 671–673) record the same. This report preserves that statement exactly as accepted and did not re-run the stripped configuration: doing so would require editing a product declaration, which the order forbids, and §8.14 is to stay as accepted.

### 8.6 Contract unchanged

- Evidence is on canonical locale-addressed addresses (above and §7.2).
- `/demo-1-london/en-gb/offerings` Page option label is **Services** (document title observed: `Services — Ashcombe Landscapes & Gardens — London`).
- Route remains `src/app/uno-context/[[...target]]/route.ts`; `POST` calls `planUnoServingPage` (line 83 of that file) and answers `303` (line 92) — source re-read on this tree, and observed at runtime (`POST /uno-context` → 303) in every canonical cell and in K1–K4.
- No non-governance delta against `d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc` at start or at closure (§3).

## 9. Acceptance table (inherited §9 items 1–14)

| §9 | Criterion | Evidence that proves it |
| --- | --- | --- |
| 1 | Clean start | §3: `git status --porcelain` empty; planning head `1b17c39…`; parent `4e5b57e…`; `4e5b57e..HEAD` lists only the order file; both ancestry checks exit 0. |
| 2 | No product delta before testing | §3: `git diff --name-only d5537ab4fce5473d15af52e32a5c3a9b3d8b31fc..HEAD -- . ':!.docs'` printed nothing with exit code 0 at start, after evidence, and at closure. |
| 3 | One committed path | §3 staged name-only/stat: `4e5b57e` → this order plus `.docs/03-execution/reports/EXEC-008b-r0.md`, no third path. The post-commit `git show --stat --name-only HEAD` and `4e5b57e..HEAD` readback is attested in the SEAOP execution report on `seaop/communication` (a commit cannot attest its own commit). |
| 4 | Gates green and recorded raw | §4.1–§4.9: all nine exit 0 with full output; §4 absence evidence for `UNO_CANONICAL_ORIGIN`; §4.10 grep empty, exit 1. |
| 5 | Four keyboard records | §5.1 K1–K4: focused control (SELECT#uno-context-facet / -site), key (Enter/Space), chosen option, the option's own value, actual navigation, final URL, HTTP 200, final selection, notice. |
| 6 | Page keyboard evidence preserved | §5.2: Cleaning Home → About Enter and Space re-run identically; original lines cited at `EXEC-008-r0` §8.6 lines 515–516, unchanged. |
| 7 | Order and no trap | §5.3: visual, DOM and tab order Facet, Site, Page, Language; Language static and non-focusable; tab leaves the row and Shift+Tab returns through it; no trap, no control bypassed. |
| 8 | Count reconciled and stated | §6: Blocks A and B counted from the source (8 + 8 rows = 48 + 48 = 96); resolution option (b); superseded lines 460, 479, 615 named and restated; `/` not double-counted; refusals not passes. |
| 9 | Every cell accounted for | §7: all 96 cells present (48 literal + 48 canonical), each marked run; N/A reasons in §7.3; unrun list in §7.4 (none); §7.5 totals 96 run. |
| 10 | Per-cell navigation and Back | §7.1/§7.2 columns 9–14: initial load separate from the chosen interaction; first navigation request and status (`POST /uno-context` → 303); redirect chain; final URL; observed Back URL, status, row present, restored selection and notice for every applicable cell. |
| 11 | Preserved acceptance | §8.1 14/14 exact authored notices; §8.2 `/` 200 with no notice and no row; §8.3 the single `language: false` override; §8.4 notice in `main` before the first heading and no overflow at 360/932/1280; §8.5 §8.14 stated exactly as accepted. |
| 12 | Contract unchanged | §8.6: canonical locale-addressed evidence; London `offerings` titled **Services**; `[[...target]]` route calling `planUnoServingPage`; §3 closure diff empty. |
| 13 | Containment proven | §11: scratch removed; clean tracked status after the single-path staging; no transmissions, providers, deployments, DNS, tags or unrelated infrastructure action; only the authorised report-only lineage fast-forward (adaptation 1). |
| 14 | Report self-consistent | The only totals used are 96 = 48 + 48 (with 6 `/` N/A and 42 refusals), 14/14 notices, 5 keyboard rows (4 K + 2 Page re-run rows), 9 gates; every address, status and notice string in §4.11, §5, §7 and §8 comes from the same recorded runs; cross-references point to files and sections present at `1b17c39` or to this report. |

## 10. Deviations

- **Procedural adaptations authorised by assignment UNO-M05-02 r2 (explicit):** (1) this report commit is published to `wo/008b-demo-header-verification` by normal fast-forward instead of staying unpushed; (2) the technical report on the lineage ref and the mandatory SEAOP execution report on `seaop/communication` are kept in separate trees; (3) G05 ownership-limited cleanup applies to `.temp/` and ignored artefacts. No substantive criterion was relaxed.
- **Server process:** the server was first started exactly as §7.2 states (`pnpm exec next start -H 127.0.0.1 -p 3311` with `UNO_CANONICAL_ORIGIN=http://127.0.0.1:3311`), answered `GET /` 200, and was then stopped and restarted with the same command plus `NEXT_TELEMETRY_DISABLED=1` for process-scoped containment before any browser evidence was taken. Both runs listened on `127.0.0.1:3311` only.
- **Method choices within §7:** the per-cell chosen interaction is fixed per canonical address as described in §7 (Page select with `ArrowDown` → `Tab` → `Enter` on the field's own submit control; Facet for the one address with a static Page). Back is observed once per applicable cell with `page.goBack({ waitUntil: 'load' })`. DOM reads in scripting-off contexts use Playwright's protocol-side inspection while the page's own scripts remain disabled; the navigation and form submission are the browser's native ones, not page script.
- **§7.3 Page evidence:** the Cleaning Home → About rows were both re-run (§5.2) and cited to `EXEC-008-r0` §8.6 lines 515–516, unchanged.
- **§8.14:** not re-run; stated as accepted (§8.5).
- **Operational note (no gate affected):** the `pnpm test:http` run exceeded the tool's display window and continued in its own process; it completed with `verify-u01-http: 762 passed, 0 failed`, exit code 0, and the full 768-line output is in §4.9. No gate was retried, skipped or weakened.

## 11. Containment

- **Scratch:** all scratch (harness scripts, gate logs, JSON evidence, server logs) lived in `.temp/ex-run/` inside the project `.temp/`; the directory was removed before this report was staged. `git status --ignored --porcelain` then listed only the pre-existing ignored artefacts `.next/`, `next-env.d.ts`, `node_modules/`, `tsconfig.tsbuildinfo`; `.temp/` is empty.
- **Tree:** `git status --porcelain` was empty before staging; exactly one path is staged and committed — `.docs/03-execution/reports/EXEC-008b-r0.md`. No product, configuration, content, dictionary, asset, style, route, proxy, test, script, workflow, deployment, prior order, prior report or ledger path was edited (including `EXEC-008-r0`, `REV-008-r0`, `REV-008-r1`, `WO-STD-008`, `WO-STD-008b`, the old layout's `.docs/state-ledger.md` and archive).
- **No transmissions:** no provider call, no telemetry change, no credential use, no DNS change, no deployment, no release, no tag, no pull request, no CI dispatch, no external network fixture. All traffic stayed on `127.0.0.1`; every browser context aborted-and-recorded any non-loopback request and the recorded count is 0; the server ran with `NEXT_TELEMETRY_DISABLED=1`.
- **No prohibited Git:** no force-push, no rebase, no `reset --hard`, no `filter-repo`, no worktree or submodule mutation, no branch creation or deletion, no tag.
- **Publication:** the only publication from this lineage is the authorised normal fast-forward of this single report commit to `wo/008b-demo-header-verification` (assignment adaptation 1). No push had occurred when this report was committed; remote readback and the mandatory SEAOP execution report, S04 state transition and REV handoff are recorded on `seaop/communication` by local Git.
- **Not touched:** providers, deployments, DNS, tags and unrelated infrastructure were not accessed or changed.
