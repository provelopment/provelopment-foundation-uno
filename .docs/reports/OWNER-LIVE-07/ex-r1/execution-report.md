# Execution report — EX, OWNER-LIVE-07 r1 (candidate pair)

## Run identity

- **Actor / role:** EX (Execution Actor). Implementation, verification and candidate publication only; no integration, deployment, provider change, rollback, closure or release.
- **Assignment / revision / stream:** `OWNER-LIVE-07` r1 (`.docs/assignments/OWNER-LIVE-07.md`, AC1–AC6); stream `S15`; milestone `NEXT`; attempt `1`; `record_revision` `2` (this publication).
- **Risk class / route / delegation:** **High-impact**, `delegation: null`. Owner→EP order → MCA implementation authority → EX candidate pair → independent REV acceptance (this handoff). Integration, the automatic Railway production deployment and closure remain withheld for their own authorities.
- **Repository / workspace:** `https://github.com/provelopment/provelopment-foundation-uno`; one serial `UNO-PERSISTENT` checkout, candidates materialised from the pinned product tips (never from the communication working tree), no `git worktree`, no sibling clone.
- **Pinned inputs:** dispatch `seaop/communication@2feeb8168cbea63a0fdd95922c3ff2004a6a3a98`; bases `main@5ca220a9dce9087c213d430cecfd6e45a4b7d8b5` (tree `f3cd9fa8…`, 614 tracked) and `template/neutral@b1407fd8498ba369f21866c0ccb5a4de7cadcdb2` (tree `f2ed6312…`, 441 tracked). `AGENTS.md`, `.seaop/roles/ex.md`, `.seaop/procedures/ex.md`, `.seaop/skills/{git-github,verification,model-allocation,frontend-quality}/SKILL.md`, `.seaop/manifest.json` (33/33 exact), `project.md`, `architecture.md`, both plans, `S15.yaml` rr1, the order and the EP report.

## Candidate pair

| Lineage | Base | Candidate | Tree | Tracked | Parent |
| --- | --- | --- | --- | --- | --- |
| `main` | `5ca220a9dce9087c213d430cecfd6e45a4b7d8b5` | **`9e57ed6703c570045d109bea3d71ae439ffecea6`** (`wo/021-owner-live-07-main`) | `337c7185e27aea391735b88b988bb55c2d22e2e9` | 614 | `5ca220a9…` → `d686b0a` (gate-port fix) |
| `template/neutral` | `b1407fd8498ba369f21866c0ccb5a4de7cadcdb2` | **`18c683074aa1131d9c56e738e45a1a39d8c68697`** (`wo/022-owner-live-07-neutral`) | `d707772b93a13ca8b6bca558c720d0ecf3c4ae62` | 441 | `b1407fd8…` → `cc56bf8` (gate-port fix) |

Both refs were absent locally and remotely before creating them (re-checked), and neither triggers CI on push or any deployment: `verify-u01.yml` runs on `push` to `main`/`work/uno-assurance` only, and Railway deploys `main` only. Each candidate carries the implementation commit (`d686b0a` / `cc56bf8`) and one follow-up (`9e57ed6` / `18c6830`) that gives every gate server its own loopback port — see the disclosed red run below.

**Parity.** The two candidates change the **same 12 shared paths** and their blobs are **identical** (`git rev-parse <sha>:<path>` compared pairwise: **0 mismatches**). Neutral changes **0** files under `deployment/**` or `public/**`. `main` changes 27 paths: those 12 plus `deployment/efs/manifest.json` and the 14 demo business Contact/Connect documents.

## What was wrong, and what the correction does

The order named five root causes. Implementing them established one that the read-only analysis could not see, and it is the reason the business Sites published **no** contact detail at all rather than an ambiguous pair:

> **A governed fact's id is `<branch>#<ref>`, so one owner's `ref` names one fact — across kinds.** Each business Facet declared its mailbox **and** its number with `ref: "enquiries"`. Resolution therefore produced one id for two declarations, refused the branch as `fact:duplicate`, and `inspectUnoPublicContact` reported `unavailable`/`malformed`: the footer links, the JSON-LD and every governed `applicationLink` were empty on all seven business Sites. The missing Entity-fact suppression is a **second**, independent defect that appears once the duplicate is fixed (the branch then resolves two public emails and two phones, `state: "many"`, and the product still refuses to choose). Both are corrected inside the same authorised declaration — the two business Facets' `facts` — by giving the number its own `ref` (`enquiries-phone`) beside the suppression list.

1. **Served-path correction (shared).** `src/app/(site)/[...segments]/page.tsx` and `src/config/uno-contact-enquiry.ts` now derive the submission's `routePath` from `unoPreferenceReturnPath(page.delivery.canonicalUrl) ?? page.identity.pathname`, so a prefixed Site's form posts and verifies `/demo-1/en-001/contact` rather than the Site-local `/en-001/contact`. Render and submit read the same value.
2. **Bounded, fail-closed multi-Site enablement (shared).** `evaluateUnoContactEnablement` reads `UNO_CONTACT_FORM_SITE` as one declaration list: `facetId/siteId` (placed on `UNO_CONTACT_FORM_PAGE`, byte-for-byte the previous single-Site behaviour) or `facetId/siteId:pageId`, up to 64 entries, no new environment name. Empty, padded, whitespace-bearing, wildcarded, repeated, over-long or inadmissibly spelled entries close the **whole** declaration; an entry that names no Page and has no shared Page keeps the Site enabled and unplaced, exactly as before. Operator documentation updated (`docs/operations/connect-mail.md` §3 and the §9 table) so `pnpm test:docs` still passes.
3. **Authored contact surfaces (main only).** `deployment/efs/manifest.json`: the two business Facets now carry the Entity-fact `suppress` list and distinct fact refs (97,006 B, far inside the 131,072 B cap). The 14 demo Contact/Connect documents declare the two governed links and show the business's own published email and number as active `mailto:`/`tel:` entries, and all seven Contact pages author a 4-field `interaction.contact` (`contact-enquiry`: name, email, subject, message). Zero invented values: every address and number is the Facet's own committed fact.
4. **Generator root cause (shared).** `scripts/migrate-web1-demo.mjs` now emits the suppression, the distinct refs, the governed link declarations, the channel bindings (`mailto:`/`tel:` → governed link, authored route kept, other outbound address kept) and the Contact-page form, so `--stage m5` cannot drop them again.
5. **Client isolation (shared).** `<UnoContactForm>` is keyed `${siteId}:${servedPath}:${formRef}`, so two Contact Pages that share the Section id are two mounts and a client navigation cannot carry one Page's typed values or delivery announcement into another.


## Verification evidence (exact revisions, observed)

Fresh on the exact candidates below. Environment: Windows 11, Node `26.13.1`, pnpm `11.6.0`, Playwright `1.65.1` (repository-local `.temp/uno-u03-browsers`); and Linux via the pinned `node:26-bookworm` image (Node 26, pnpm 11.6.0, frozen lockfile, `--init` so the gate's orphan-liveness checks are meaningful).

| Gate | `main@9e57ed6` | `neutral@18c6830` |
| --- | --- | --- |
| `pnpm lint` / `pnpm typecheck` | pass | pass |
| `pnpm test` | 2,147 passed / 0 failed (88 files) | 2,147 passed / 0 failed |
| `pnpm test:architecture` / `test:boundaries` / `test:docs` | 24 pass / 182 files, 537 edges, 0 violations / 7 pass | pass / 0 violations / 7 pass |
| `pnpm build` | pass | pass |
| `pnpm test:http` (default OFF posture, every declared Page) | **1,995 passed / 0 failed** | 310 passed / 0 failed |
| `pnpm test:contact` (request integrity, C3/C4) | 40 passed / 0 failed | 40 passed / 0 failed |
| `pnpm test:contact:states` (OFF, enabled offline matrix, loopback webhook, analytics) | **408 passed / 0 failed** | **288 passed / 0 failed** |
| `pnpm test:extension` | 53 passed / 0 failed | 53 passed / 0 failed |
| `pnpm test:bundle:privacy` | pass (0 private values) | 16 pass, PASS |
| `node scripts/verify-u07-function-inputs.mjs` | 23 passed / 0 failed | 23 passed / 0 failed |
| `node --test tests/deployment/u05-integration-wiring.test.mjs` / `u05-lifecycle-contract.test.mjs` | 3 / 2 pass | same shared files |
| `pnpm test:distribution` — Windows | **1,478 passed, 0 failed, 1 skipped** (symlink creation refused by this host; covered on Linux) | **595 passed, 0 failed, 1 skipped** |
| `pnpm test:distribution` — Linux (`node:26-bookworm`) | **1,479 passed, 0 failed, 0 skipped** | **596 passed, 0 failed, 0 skipped** |

Packaging digests agree across operating systems on each candidate: `main` `1b528d783036e731b2c77d3303baa81c9a95c44aea3d5594c65d123120320ae5`; `neutral` `7b3c5596ed2e5e70e572610df223eb692f62dd8a21b9109083cf797bf82385b9`.

*Provenance of the rows above.* The lint, typecheck, unit, architecture, boundary, docs, build, HTTP, request-integrity, extension, bundle, U07 and distribution results were observed on `main@d686b0a` / `neutral@cc56bf8`, whose **product** bytes are identical to the final candidates (the follow-up commit touches only `scripts/verify-u05-enabled-states.mjs`; the packaged digest did not move). `test:contact:states` was re-run on the final candidates and is quoted from those runs (408/0 and 288/0), as was `u05-lifecycle-contract`.

**Sequential free two-host CI (`verify-u01.yml`, `workflow_dispatch`, free public runners).** Dispatched one lineage at a time, `main` first, each on its candidate ref:

- `main` @ `9e57ed6703c570045d109bea3d71ae439ffecea6` — run **52754635060**, `run_attempt: 1`, **success** on `ubuntu-24.04` and `windows-2025`.
- `template/neutral` @ `18c683074aa1131d9c56e738e45a1a39d8c68697` — run **52755878609**, `run_attempt: 1`, **success** on `ubuntu-24.04` and `windows-2025`.
- Earlier runs on the superseded SHAs: `main` @ `d686b0a` run `52749796644` success (both hosts); `neutral` @ `cc56bf8` run `52751644963` **failed on `ubuntu-24.04`** on the gate defect recorded in deviation 7. Neither earlier SHA is a candidate any more; both are disclosed.


**Contact posture on the real responses (`test:http`, declaration-driven, no demonstration named).** For every Page the run served: each Site's own email and telephone are active links in the footer wherever the Site enables `footer.contact`, and in the Page's own content wherever its document authors a contact surface; the delivery-OFF notice is present and no live form exists while delivery is off; and the Entity's `hello@example.com` / `+41441234567` appear **nowhere** on a Site that publishes its own channels. `foundation/main` and `foundation/germany` keep the Entity channels; `uno/project` declares `footer.contact: false` and is asserted only where it declares a surface.

**Enabled demonstration matrix (`test:contact:states`, Chromium + HTTP).** One declaration enables every declared Contact Page at once; each is then proven on its own production process: one live form, four labelled fields in the approved order, an empty submit refused locally with focus moved to the `role="alert"` summary and four anchor links, a malformed mailbox refused without a request, and one valid enquiry answered `accepted-not-sent` ("did not send a message") with no foreign host, no script error and no recipient or sender in client output. Over HTTP: every Page accepts an enquiry claimed at its **served** address (`202`), a prefixed Page refuses the Site-local spelling (`403`), and a claim naming another Site's identity is refused (`403`). The seven-selector matrix (direct arrival; sidebar expanded/collapsed; bar top/bottom; layout narrow/wide; scheme light/dark/auto; every preference at once) repeats the whole page proof in Chromium, and `320/390/768/1280 px` × light/dark shows zero horizontal overflow with the form and its submit reachable and uncovered.


## Deviations, findings and limitations (recorded, not hidden)

1. **Root-cause refinement (above).** `manifest.json` needed distinct fact refs *as well as* the suppression. Both sit inside the order's authorised `facts` change on the two business Facets; no other facet, entity, fact, property or Site declaration was touched.
2. **`UNO_CONTACT_FORM_SITE` binds one Page per Site.** A repeated `facetId/siteId` is refused by design (the order requires it), so a Site with a **second** operable form Page cannot appear twice in one list; the gate proves such a Page on its own single-Site declaration instead, and the operator guide states the rule. In this installation only `foundation/main:components` is affected, and it declares **no fields**, so it is an acknowledged surface that can never present a live form — the gate excludes it explicitly (`fields.length > 0`) rather than silently.
3. **Generator vs authored label wording.** The generator binds a donor channel label to the governed application link and keeps the authored label; the two authored detail lists show the published address as the label, because the order asks for the address to be visible. A re-run therefore re-publishes every affordance and can change that one label's wording, never its destination.
4. **A process per Page in the enabled matrix.** The endpoint's limiter is per caller and per process and the gate's edge rebuilds the forwarded address, so browser requests share one bucket. Each Page is proven on a fresh process carrying the *same* declaration string; the endpoint half of the same run proves every Page under one process.
5. **`test:distribution` on Windows** skips the symlink-confinement case because this host refuses to create a link; the Linux run covers it (0 skipped). The gate reports both itself.
6. **Frontend-quality references.** `frontend-design` and `web-design-guidelines` (the published guidelines source fetched live) were consulted before the UI work, alongside the repository's `.seaop/skills/frontend-quality/SKILL.md`. Live Context7 MCP endpoints were **not** exposed in this session, so version-matched public documentation for React 19 element identity/`key` and Next.js 16.4.6 `force-dynamic` route handlers was used with the repository's own contracts (RFC 3966/6068 normalisation, WAI-ARIA 1.2 alert/status semantics already implemented). Recorded as the skill requires; no tool was installed.
7. **A gate defect found by CI, and fixed as its own commit.** The first neutral CI run (`52751644963`, `ubuntu-24.04`) failed two checks: the final selector state ("every preference at once") read `503`/`unavailable`. Cause: the enabled-state gate reused one loopback port for every server it started, and a Next process that is shutting down still answers — with `503` — so the run after it could be answered by the process before it. Each start now allocates its own port (`GATE_PORT` follows it) and the endpoint half points the gate's edge back at its own process before the responsive pass; `9e57ed6`/`18c6830` carry that fix. The red run is left in history and disclosed here rather than being deleted or re-run silently.
8. **Evidence reused by pin, not re-run.** The distribution gate's inputs are the packaged payload, and a change confined to `scripts/**` does not move it: the pre-fix and post-fix trees on the same lineage produced the **same** digest (`main` `1b528d78…`, `neutral` `7b3c5596…`). The dual-OS `test:distribution` results and their digests are therefore reused for the final candidate SHAs on the unchanged packaged objects; the affected checks (`test:contact:states` on both lineages and `u05-lifecycle-contract` on `main`) were re-run fresh after the fix.
9. **Retained pre-existing scratch.** `.temp/C19-r27/`, `.temp/system-commandline-sentinel-files/` and `.temp/uno-u03-browsers/` pre-date this run (another order's scratch and a regenerable browser cache) and were left untouched.

## Local state, hygiene and cleanup

- The checkout returns to `seaop/communication` for this publication; both candidate branches remain locally and remotely at the SHAs above.
- Run-owned scratch (`.temp/owner-live-07/`, including its temporary tree clones, logs and `TEMP`/`TMP`/`TMPDIR` redirections) is deleted before the run returns and its absence verified; no run-owned file was left in the system temp directory.
- No secret, credential, recipient, sender or provider identifier was written into any record, report, candidate file or client bundle. The installation still ships OFF and `deployment/uno.env.example` is untouched; no Railway or provider variable was read, set or changed.

## Owner progress report

- **What I did.** Implemented the bounded correction on both lineages from the pinned bases: the served-path fix, the bounded fail-safe multi-Site declaration, the keyed form, the 14 authored Contact/Connect Pages with their governed links and forms, and the generator that can no longer drop them. Found and fixed a second, previously invisible cause of the missing contact details (a duplicate fact `ref`), documented it, and rebuilt both verification gates so they read the installation's own declarations instead of naming a demonstration.
- **The evidence.** Both candidates are committed and pushed; every gate listed above is green on the exact candidate SHAs, including the full enabled Chromium matrix across all seven business Sites plus `foundation/main`, the seven-selector independence states, `320–1280 px` Light/Dark reflow, dual-OS exact-tree distribution with identical digests, and the declaration-driven posture check over every served Page.
- **What remains.** Independent REV acceptance of this pair; then the separate Owner/MCA integration and production-deployment authority, the `template/neutral`-first then `main` fast-forward with SHA-attributed live verification, one combined post-integration confirmation, your visual acceptance and MCA closure of `S15`.
- **Spend, CI, deployment and authority effect.** Zero spend. No Railway/Vercel/DNS access, no provider configuration change, no deployment, no integration, no closure or release. Only the free public two-host `verify-u01.yml` workflow was dispatched, on the two candidate branches (which cannot deploy).

## Next handoff

- **From / to:** EX → **REV** for independent candidate acceptance of `OWNER-LIVE-07` r1 (attempt 1).
- **Refs:** `main` candidate `9e57ed6703c570045d109bea3d71ae439ffecea6` (tree `337c7185…`) on `wo/021-owner-live-07-main`; neutral candidate `18c683074aa1131d9c56e738e45a1a39d8c68697` (tree `d707772b…`) on `wo/022-owner-live-07-neutral`; communication publication SHA in the state record and the Owner return.
- **Gates granted or withheld:** EX implementation, verification and candidate publication **complete**. Candidate acceptance, integration, production deployment, rollback, closure and release remain **WITHHELD**.
- **Read:** `AGENTS.md`, `.seaop/roles/rev.md`, `.seaop/procedures/rev.md`, `.seaop/skills/{git-github,verification,review-assurance}/SKILL.md`, the order, this report and `S15.yaml` rr2.

