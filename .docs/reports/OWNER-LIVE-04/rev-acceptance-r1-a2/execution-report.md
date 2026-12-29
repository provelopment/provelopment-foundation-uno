# Execution report — REV candidate acceptance, OWNER-LIVE-04 r1 attempt 2

## Run identity

- **Actor / role:** REV (independent reviewer; local Git publication only). Product read-only: no source, test, config, workflow or deployment file was modified.
- **Assignment / stream / attempt:** `OWNER-LIVE-04` r1 · `S12` rr6 → rr7 · `NEXT` · attempt **2** (re-review after the Option A F1 correction).
- **Risk class / route / delegation:** **High-impact** (neutral propagation and automatic Railway production deployment on `main` push). Full non-delegable route; `delegation: null` (no `D1`–`D4`). Acceptance is therefore a **separate** decision: no integration, deployment, release or closure authority is granted or combined here.
- **Repository / workspace / report slot:** `provelopment/provelopment-foundation-uno` · serial `UNO-PERSISTENT` checkout (private root in the Owner dispatch only; no worktree, sibling clone or second Actor's checkout) · `.docs/reports/OWNER-LIVE-04/rev-acceptance-r1-a2/execution-report.md` (slot absent before this run; canonical `.docs/execution-report.md`, `S10`, `S11` and every prior report preserved).
- **Authority basis (stated explicitly, because EX authority does not transfer):** REV acceptance is its own gate on the pinned route — `.docs/assignments/OWNER-LIVE-04.md` §"Shortest compliant delivery route" step 3 submits the pair to independent REV candidate acceptance and step 4 begins only after it; `S12` rr6 `next_action` names this acceptance as the accountable next action; `AGENTS.md` requires every Actor to complete and locally publish its own report. No MCA/Owner EX grant was used, inferred or extended: `mca-ex-authority-r1` authorised candidate *authoring* only, and that authority is consumed.
- **Pinned inputs read:** `AGENTS.md`; `.seaop/roles/rev.md`; `.seaop/procedures/rev.md`; `git-github`, `model-allocation`, `review-assurance` and `verification` skills; `.seaop/schemas/stream.schema.json`; `.seaop/templates/execution-report.md`; `.docs/assignments/OWNER-LIVE-04.md`; `S12` rr6; `ex-r1-a2`, `mca-ex-authority-r1` and `rev-readiness-r1` reports. Product reviewed by object ID (`git show <sha>:<path>`), never by the communication tree's copies.
- **Communication baseline:** `seaop/communication@3dbb627defad86abd07b8d6e4e50e21b860dabc0`, clean and equal to the live remote tip at entry and immediately before the write. The resulting publication SHA is verified and returned to the Owner; a commit cannot attest its own publication.
- **Environments / model:** Windows 11, Node `v26.13.1`, pnpm `11.6.0`, git `2.56`. G08 class public / deployment. One free local review; zero CI dispatch, zero spend, zero provider access. Owner selects the REV model; serving tag not observable and not claimed.

## Outcome and work performed

**ACCEPTED — candidate acceptance only, for the exact pair submitted.**

- `wo/015-owner-live-04-main` @ `7e14ecffbfa6b29610f028f5c9e8f5982f57a880` (tree `907a875b303b71113c161442dfe3dac1f9d1d97c`, parent `59a6cf41…`, base `main@f922b804…`).
- `wo/016-owner-live-04-neutral` @ `c8d488a7dde5130c314720387b06db765cd69935` (tree `57c5b6960837689e96df47c46e3d973f30be8df6`, parent/base `template/neutral@fe19d717…`).

The rework is confined to the authorised boundary, F1 is resolved with reproduced headroom, AC1–AC5 are supported on the exact objects, and every governance record this run depends on is intact. Acceptance rests on the diff, scope, object identities, byte arithmetic and gate content that I verified myself; runtime suite results are EX-supplied and pinned (see limitations).

**How this decision was reached.** I treated the four candidate-shared files as the substantive work product, re-derived every numeric claim from the blobs rather than from the report, and checked that the earlier blocking finding (F1) is fixed in the object that would actually be integrated. Where a claim could not be re-executed with the tools available, it is recorded as supplied rather than observed.

## Changed paths and exact revisions

| Lineage | Base (expected target tip) | Candidate | Tree | Tracked | Changed vs base |
| --- | --- | --- | --- | ---: | --- |
| `main` | `f922b80461aac7b8fcb5cc17319d5a140ed9de00` | `7e14ecffbfa6b29610f028f5c9e8f5982f57a880` | `907a875b…` | 614 | `5 M` — `deployment/site.config.json`, `scripts/verify-u01-http.mjs`, `src/app/globals.css`, `src/components/uno-focus-visibility.tsx`, `tests/unit/uno-site-navigation.test.ts` |
| `template/neutral` | `fe19d7179c04597bbf567fe5125943e42a2505e9` | `c8d488a7dde5130c314720387b06db765cd69935` | `57c5b696…` | 441 | `4 M` — the same four shared files; **0** `deployment/**` or `public/**` edits |

- Both candidates are single-parent; `0` merge commits from base; `f922b804` and `fe19d717` are confirmed ancestors; `59a6cf41 → 7e14ecff` is one commit (`1 M`, `9/9` lines, all inside the description strings).
- Local and remote tips agree exactly for `main`, `template/neutral`, both candidate refs and `seaop/communication`. The locally stale `template/neutral` ref (`106d54ef…`) was not used as a base and neither candidate descends from it.
- This run writes only: this report, and `.docs/state/streams/S12.yaml` rr6 → rr7. One normal local Git publication; no force, merge or rewrite.

## Acceptance criteria and verification evidence

### Independently verified in this run (observed)

| Check | Method | Result |
| --- | --- | --- |
| Lineage, parentage, tree, tracked | `git cat-file -p`, `rev-list`, `merge-base --is-ancestor`, `ls-tree` | Exact pair above; single parents; zero merges; 614 / 441 tracked |
| Diff scope vs path boundary | `git diff --name-status` / `--numstat` per lineage | Exactly the 5 permitted `main` paths and the 4 shared `neutral` paths; `src/components/uno-site-shell.tsx` byte-identical to both bases (optional path unused); no new `"use client"` file |
| Shared parity (AC4) | Case-sensitive path/blob inventory of both trees | **367 / 367** shared blobs outside `deployment/**`, `.docs/**`, `public/**` identical, **0** diffs; **60 / 60** `.docs/**` identical |
| Neutral isolation (AC4) | `git diff fe19d717 c8d488a7 -- deployment public` | Empty — **12** `deployment/**` files (incl. `site.config.json` `1,315` B) and **2** `public/` marks unchanged |
| Shared blobs across lineages | `git rev-parse <sha>:<path>` per file | `verify-u01-http.mjs`, `globals.css`, `uno-focus-visibility.tsx`, `uno-site-navigation.test.ts` byte-identical on both candidates |
| Byte cap (AC3 / F1) | `git cat-file -s` on the authoring blobs | `32,431` B (`main`), `32,564` B (attempt 1), `32,451` B (base), `1,315` B (neutral); **0** CR lines; cap constant unchanged at `src/adapters/efs/uno-confined-source-reader.ts:85` (`32 * 1024`); headroom **337** B |
| F1 fixture projection (reproduced) | In-memory `JSON.stringify(parse(blob), null, 2)` plus the adopter `ariaLabel` edit (`+11` B) and no trailing newline (`−1` B) | Re-serialisation overhead **196** B; attempt 1 `32,564 + 206 = 32,770` (**+2** B over — the reported refusal) and attempt 2 `32,431 + 206 = 32,637` (**131** B under). Both the failure and the fix follow from the blobs, not from the report |
| Option A edit content | Full `git diff f922b804 7e14ecff -- deployment/site.config.json` | Exactly 9 `seo.descriptions` edits and nothing else: `germany` −14, six `landscapes/*` −13 each (−78), `cleaning/ww` −13, `uno/project` −28 → **−133** B; `foundation/main` untouched |
| Disclosures preserved (AC3) | Read of the 9 new strings | Each retains `fictional example business`, `Enquiries are not delivered` and `photos, prices and testimonials are illustrative` (or `What Foundation Uno is…` for `uno/project`) |
| AC2 / AC3 declarations | Read of the same diff | `foundation` facet gains only `defaultSiteId: "main"` (`+33` B) and `directoryUseDefaultSite: true` (`+41` B) = **74** B; five `uno` labels `Uno Project` → `About Foundation Uno` = **45** B; `seo.title` `Foundation Uno — project` → `About Foundation Uno` = **−6** B (em dash is 3 UTF-8 bytes); `32,451 + 74 + 45 − 6 = 32,564` ✓; `facetId: "uno"`, `siteId: "project"`, route, brand, `Project` label, `deployment/efs/**` and `deployment/uno.config.json` unchanged |
| No demo hardcoding added (AC4) | Base vs candidate hit counts and added-line scan for `ashcombe\|foundation uno\|demo-1\|demo-2` | `11/2/1/5` in base → `11/2/1/5` in candidate, **0** hits on added lines in all four shared files |
| AC1 mechanism | Read of `globals.css:1296–1402` and `uno-focus-visibility.tsx:104–185` | Tooltip is the link's own `.uno-nav__label` painted `position: fixed` under `@supports (anchor-name/position-anchor/anchor-scope)` with `anchor-scope` per link, so the scrolling rail list and bar cannot clip it; closed-bar, top-bar, bottom-bar, compact-rail and narrow-strip placements are each scoped to a collapsed state (`:not([open])`, `[data-state="compact"]`, `≤47.999rem`); expanded rail and open bars match no rule; opaque token colours (`--uno-surface-strong`/`--uno-foreground`/`--uno-border`), no `title`, no `aria-describedby`, no transition, no new focus stop, no React state, graceful no-support fallback to the previous hidden/expanded behaviour |
| Mobile-overlay suppression (AC1) | Structural comparison of markup classes | The open panel is a separate `ul.uno-rail__panel` with `.uno-rail__panel-label`; the tooltip selectors reach only `.uno-rail__list a > .uno-nav__label`, so an open panel cannot produce a duplicate floating label |
| Escape without focus loss (AC1) | Read of the island | `keydown` Escape sets `data-uno-tooltip-dismissed` on the focused or pointer-hovered link (`:113`, `:145`), clears it on `focusout` (`:149`) and on pointer leave when unfocused (`:165`); no `focus()` call, no state, no second script; existing disclosure Escape path untouched |
| Gate content for AC1 | Read of `verify-u01-http.mjs:749–945` | Proofs exist for hover, keyboard focus, `Escape` without moving focus, focus-to-next-destination, pointer travel onto the tooltip, leave, expanded-state suppression (`position === "static"`), top/bottom/rail/strip placements, sticky-pinned bar, `320`/`390`/`1280×400`, Light/Dark contrast, `scrollWidth − innerWidth ≤ 1`, `title` count `0`, and text derived from the rendered `aria-label` (no authored strings) |
| Governance manifest | SHA-256 of raw Git bytes for all 32 manifest paths | SEAOP **v0.10**, `32/32` present, **0** mismatches, **0** missing |
| Record isolation | Blob equality | `S10.yaml` and `S11.yaml` identical to the pre-run pin; canonical `.docs/execution-report.md` untouched; all prior `OWNER-LIVE-0*` reports present |
| Publication scope | `git diff --name-status b00bb87 3dbb627` | `A` the predecessor report, `M` `S12.yaml` only — no product file changed on the communication branch |
| Local/remote documentation parity | Clean tree at the remote tip before writing | `.docs/**` on disk equals the committed and pushed state |

### Interface guidelines review of the changed UI (advisory, not project authority)

Reviewed against the Web Interface Guidelines fetched in full this run. No blocking finding; two non-blocking observations are carried below.

- `src/app/globals.css:1313`, `:1342`, `:1347`, `:1354`, `:1383` — no `transition`, no `transform`/`opacity` animation, so `prefers-reduced-motion` needs no variant; the tooltip is hit-testable at its own centre (asserted by the harness), so a sticky bar cannot silently occlude it.
- `globals.css:1298` — `overflow-wrap: anywhere` and `max-block-size: 50dvh` on the rail tooltip handle long localized labels and short viewports.
- `uno-focus-visibility.tsx:113` — dismissal is a single attribute, consistent with the project's "no new hydration boundary" invariant.

## Deviations, blockers and not-run checks

- **Blockers:** none affecting acceptance.
- **Not re-run by REV (supplied by EX on the exact objects):** Windows and WSL Ubuntu-26.04 gate suites (`lint`, `typecheck`, `test`, architecture, boundaries, docs, build, bundle-privacy, function inputs, contact states, HTTP+Chromium, exact-tree distribution), the cross-OS distribution digests, and the two-host `verify-u01.yml` runs (`52465316902` fresh on `7e14ecff…`; `52445635264` reused on the unchanged `c8d488a7…`). These are attributable to the exact SHAs and required no re-execution for this decision, but I did not personally observe them; only the run IDs and results as reported are recorded. Runtime behaviour on the exact commits is therefore **supplied**, while diff, scope, object identity, byte arithmetic, gate content and manifest integrity are **observed**.
- **Not run (outside REV authority):** integration of either lineage, provider/Railway/Vercel/DNS preflight or writes, deployment, live verification, rollback, release, tag, audit, closure or G11 retirement.
- **Carried non-blocking observations** (next owning step or the next authorised edit of the affected document; none creates new work):
  1. `globals.css:1313` and siblings use `:focus`, not `:focus-visible`. The order permits either, and the result (click-focus also reveals the label) is reasonable; note it if the shell is next edited.
  2. Anchor positioning is gated by `@supports`, so browsers without `anchor-scope` show no tooltip at all. This is a fallback to pre-`OWNER-LIVE-04` behaviour, not a regression, but it is a capability boundary worth remembering.
  3. Host `%TEMP%` holds 24 pre-existing `uno-*` files (Nov 4 – Dec 3, including `uno-u06.log`) of unresolved ownership from earlier runs. EX's specific claim (zero *run-owned* `uno-u06-*` residue) holds; this legacy residue was not created by the run, was **not swept**, and is reported for a future owner rather than deleted here.
  4. The canonical `.docs/execution-report.md` still contains the held `S10` `UNO-HOST-01C` report. It is reachable evidence for a blocked stream and was deliberately **not** cleared; retiring it belongs to `S10`'s owning step.
  5. The communication branch's product tree differs from `main` (69 non-record paths) — a pre-existing materialisation split that this publication did not touch (scope above is two `.docs` paths). Recorded so it is not mistaken for candidate drift.
  6. Previously carried: `scripts/migrate-web1-demo.mjs` neutral hygiene, `OPERATIONS.md` wording, `plan.md`/`project.md` historical baseline wording.

## Workspace, documentation parity and hygiene

- One serial checkout, no worktree and no sibling clone; the prunable `00.foundation-uno-neutral` worktree registration was **read only** and never switched to or repaired — both candidates were reviewed by object ID from the persistent checkout.
- Product files were never modified: every product reading used `git show <sha>:<path>`, because the checked-out communication tree carries its own product snapshot and is not the candidate.
- **Scratch:** none created. All computation (parity inventories, byte arithmetic, re-serialisation projection, manifest digests) ran in memory or through `git` plumbing; no run-owned directory, no `TEMP`/`TMP`/`TMPDIR` redirection and **zero** run-owned system-temp residue. Pre-existing `.temp/C19-r27`, `.temp/system-commandline-sentinel-files` and the active `.temp/uno-u03-browsers` fixture were left untouched.
- Redaction: no private paths, credentials or tokens are committed here; the private root and the post-publication readback are returned to the Owner.

## Remaining work and next handoff

- **Gates granted:** independent REV candidate acceptance of the exact pair above, and (through this record) the `S12` rr7 increment.
- **Gates withheld:** neutral integration authority, `main` integration authority, automatic production deployment authority for the accepted `main` SHA, rollback, release/tag, audit and closure/G11 retirement. No standalone AUD is planned for `S12`.
- **Next role / action:** **MCA/Owner**, `S12` rr7 — issue *separate* written **neutral integration authority** naming `template/neutral` candidate `c8d488a7dde5130c314720387b06db765cd69935`, expected tip `fe19d7179c04597bbf567fe5125943e42a2505e9`, scope and checks, after confirming the ref is free and non-deploying; EX then performs a normal fast-forward local-Git push and reports readback, and independent REV confirms. Only after that: fresh redacted Railway posture/running-SHA/rollback readback **plus** explicit Owner authority for the automatic production deployment caused by pushing `7e14ecff…`, **plus** a separate `main` integration authority → REV confirmation → SHA-attributed live verification (collapsed sidebar/top/bottom tooltips, 4-entry `/` directory without Germany, German routes and navigation intact, `About Foundation Uno` and `/project/en-001` intact, preserved `OWNER-LIVE-03` behaviour) → Owner visual acceptance → closure and retirement.
- **Repo / stream / pinned inputs:** `https://github.com/provelopment/provelopment-foundation-uno` · `S12` · prior publication `seaop/communication@3dbb627…`; this report and `S12` rr7 at the publication SHA returned to the Owner. Required reading for the successor: `AGENTS.md`, `.seaop/roles/mca.md`, `.seaop/procedures/mca.md`, the assignment, this report and `S12` rr7.
- **Model route:** Owner selects the next Actor's model.

## Owner progress report

- **What I did.** Independently reviewed both attempt-2 candidates by object ID and issued candidate acceptance, recording it with the `S12` rr7 increment in one normal local Git publication. I verified lineage, scope and parity from Git objects, re-derived every byte claim from the blobs (including reproducing F1's fixture overhead so that `32,770` over-cap and `32,637` under-cap both follow arithmetically), read the four shared diffs and the tooltip gate against the interface guidelines, and confirmed neutral isolation, record isolation and manifest integrity. I modified no product code or configuration and integrated nothing.
- **Evidence.** `main@7e14ecff…` (tree `907a875b…`, 614 tracked, 5 permitted paths) and `neutral@c8d488a7…` (tree `57c5b696…`, 441 tracked, 4 shared paths, 0 `deployment`/`public` edits); `367/367` shared and `60/60` `.docs` byte parity with 0 diffs; `site.config.json` `32,431` B LF / 0 CR / 337 B headroom and adopter upgrade `32,637` B (131 B under) reproduced; the 9 description edits total −133 B with every disclosure intact; SEAOP v0.10 manifest 32/32 with 0 mismatches; `S10`/`S11` and the canonical report untouched; zero added demo identifiers in shared files. EX's Windows/Linux/distribution and two-host CI results on these exact SHAs are recorded as supplied, not re-executed.
- **What remains.** Separate neutral integration authority, then REV neutral confirmation; then Railway readback, explicit deployment authority, separate `main` integration authority, REV confirmation, live verification, Owner visual acceptance and closure. `S10` and `S11` remain untouched.
- **Spend, CI, deployment and authority effect.** Zero spend, zero CI dispatch, zero provider access, zero deployment, rollback, release or closure; one governance publication on `seaop/communication`. Acceptance grants integration authority to no one.
