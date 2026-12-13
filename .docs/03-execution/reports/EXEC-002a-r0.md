---
id: EXEC-002a-r0
work_order: WO-LTW-002a
class: Lightweight
status: Submitted for Closure Review
milestone: M-02
branch: wo/002a-reconcile-u01-http-directory-links
rework_cycle: 0
base_commit: 6c3537e5f9dc70e6fc19cc52e58446899ad82a5f
head_commit: f3660d8750371599eebaa9903db4cd413b6eab4b
updated_by: EX-Tier3
---

# Execution Report — EXEC-002a-r0

**Work Order:** `WO-LTW-002a` — Reconcile `verify-u01-http.mjs` Introduction Directory Absolute-Link Assertion
**Branch:** `wo/002a-reconcile-u01-http-directory-links`, created from `6c3537e5f9dc70e6fc19cc52e58446899ad82a5f` (`work/uno-assurance` HEAD after the Stage 2 Amendment).
**Implementation commit:** `f3660d8750371599eebaa9903db4cd413b6eab4b` — its parent is exactly the base commit; this report is committed immediately after it.

> **Outcome:** `pnpm test:http` now exits **`0`** with **`743 passed, 0 failed`** — the `F-1` gate failure recorded in `REV-002-r0` is closed, and `WO-STD-002` (`ff165a7b`) is unblocked. One file changed: `scripts/verify-u01-http.mjs`.

## 1. What Changed and Why

`F-1` was a stale count, not a product fault: `checkHomePage` asserted that the introduction page carries **exactly two** absolute links (the approved GitHub anchors), but the committed starter now renders a **Website Directory** (`R1`, `c44e29c8`) beside them, so the page carries `2 + n` where `n` is however many Sites the installation declares. The old assertion could only be satisfied by deleting the Directory or lying about it.

The assertion is therefore **derived rather than counted**. Three edits, all inside `scripts/verify-u01-http.mjs`:

1. **New `declaredSiteHomeUrls({ manifest, siteAddresses, presentation })`** — reads the same three committed declarations the gate already reads later in `main()`, and returns the set of canonical Home addresses they publish: for each Site in the presentation order that has an address binding with a usable `http(s)` origin, a stored `locales.defaultLocale` in the manifest, and a **published `home`** page, the address is `${origin}${originPath}${pathPrefix}/${locale.toLowerCase()}` — precisely the shape `planUnoServingSiteDirectory()` renders. A legacy v1 authority (no `sites` bindings) contributes an empty set; a declared-but-unbound Site, a Site with no usable origin, or one that publishes no Home contributes nothing, which is the same rule the planner applies before it offers a website at all.
2. **The old single check is replaced by two** — one that refuses any absolute link that is not in the derived set, and one that requires the Directory, when it renders, to list **each** declared Site Home exactly once. The `exactly two approved GitHub source anchors` check is untouched above them.
3. **The three declaration reads moved ahead of `checkHomePage`** (they previously came after it), so the set is available when the page is judged; the later `addressOf` logic keeps using the same objects, unchanged.

## 2. The Assertion, Before and After

Before (`scripts/verify-u01-http.mjs`, base commit):

```js
check(
  "the only absolute links are the two approved repository anchors",
  (raw.match(/href="https?:\/\//g) ?? []).length === 2,
  (raw.match(/href="https?:\/\//g) ?? []).length + " absolute links",
);
```

After (implementation commit):

```js
const absoluteLinks = [...raw.matchAll(/href="(https?:\/\/[^"]*)"/gu)].map((match) => match[1]);
const siteHomeLinks = absoluteLinks.filter((href) => href !== SOURCE_URL);
const unexpected = siteHomeLinks.filter((href) => !declaredHomes.has(href));
check("every other absolute link is a Site Home this installation declares", unexpected.length === 0, …);
check("the Website Directory lists each declared Site Home exactly once", …);
```

### Why the new form still refuses an unapproved address

The refusal is not softened, it is **narrowed to the declaration**:

- The only links excluded before the set test are the two `SOURCE_URL` anchors, and those are still pinned to exactly two by the check above (`exactly two approved GitHub source anchors are present`) — an installation cannot hide a foreign link by duplicating the repository anchor.
- Every other `http(s)://` `href` lands in `unexpected` unless it is literally an element of the derived set. There is no prefix match, no origin allow-list and no "any https is fine" relaxation, so `https://example.com/anything` fails.
- The second check is deliberately satisfied by **zero** rendered Directory links (a legacy or single-Site installation renders none), but as soon as the Directory renders anything, the rendered set must equal the declared set exactly — so a Site cannot be silently dropped from the Directory by the application without the gate noticing.

**Live sensitivity, not a vacuous pass.** On this same page the base-commit run reported `11 absolute links` and failed; the implementation run reports `743 passed, 0 failed` with the same eleven links present (two anchors + nine declared Site Homes). The check therefore evaluated a non-empty set of nine real links and only passed because each one is declared. Two independent facts pin the equality: check (i) proves every rendered link belongs to the derived set, and check (ii) proves the rendered count equals the set's size — so rendered ⊆ derived, `|rendered| = |derived|`, hence rendered = derived.

## 3. Genericity — No Site Is Named or Counted

- **Zero hardcoded counts:** the added lines of the diff contain no `9`, no `11`, and no arithmetic on a Site total. `git diff … | Select-String '^\+'` filtered for `landscapes|cleaning|london|sydney|toronto|angeles|york|germany|demo-1|demo-2|\b9\b|\b11\b` returns **nothing**.
- **Zero hardcoded identifiers:** every Site, locale, origin and prefix comes from `deployment/site.config.json`, `deployment/uno.config.json` and `deployment/efs/manifest.json` read at run time. Adding a tenth Site, renaming one, or moving its `pathPrefix` changes the expected set without touching the gate.
- **Version tolerance:** a version-2 declaration is read through `presentation.sites` × `siteAddresses.sites`; a legacy v1 `uno.config.json` has no `sites` array, so `bindings` is empty, the derived set is empty, and both new checks pass on a page that renders no Directory — the same graceful absence the serving layer already implements.
- **No product change:** `src/**`, `deployment/**`, `tests/**` and `docs/**` are untouched; the Directory still emits the same nine canonical absolute Home addresses it emitted before.

## 4. Local Verification Results

Executed from the repository root on `wo/002a-reconcile-u01-http-directory-links` at `f3660d8`. Windows (PowerShell 7). No local `pnpm start` server was running: `pnpm test:http` starts and stops its own Next server on an ephemeral loopback port.

| Command | Exit | Raw summary |
| --- | --- | --- |
| `node --check scripts/verify-u01-http.mjs` | `0` | no output — the ESM script parses |
| `pnpm lint` | `0` | `eslint .` — no output (0 errors, 0 warnings) |
| `pnpm typecheck` | `0` | `tsc --noEmit` — no output (0 errors) |
| `pnpm test` | `0` | `Test Files  83 passed (83)` / `Tests  2007 passed (2007)` / `Duration  27.62s` |
| `pnpm build` | `0` | compiled successfully; static pages generated; 13 routes + middleware proxy |
| `pnpm test:http` | **`0`** | `verify-u01-http: 743 passed, 0 failed` — `verify-u01-http: OK - the English demonstration page served correctly over real HTTP.` |

Raw tail of the gate (unedited):

```text
PASS  the source link points at the one public Uno repository
PASS  exactly two approved GitHub source anchors are present
PASS  every other absolute link is a Site Home this installation declares
PASS  the Website Directory lists each declared Site Home exactly once
...
PASS  the 404 page offers the demonstration homepage as its way back
PASS  the 404 page no longer mentions the old technical baseline
PASS  the 404 page does not advertise a published Site or Page
PASS  server stayed up for the whole run
PASS  loopback port released after shutdown

verify-u01-http: 743 passed, 0 failed
verify-u01-http: OK - the English demonstration page served correctly over real HTTP.
EXITCODE=0
```

Check arithmetic: the base commit ran `741 passed, 1 failed` (742 assertions). This work order replaces that one assertion with two, so the run now makes `743` assertions and passes all of them — the same nine rendered Site links, judged rather than counted.

## 5. Disclosure — One Branch Correction During Execution

The implementation commit was first created while `work/uno-assurance` was checked out, i.e. on the shared branch rather than on the dedicated work-order branch — an execution error against the five-role model, not against the code. It was corrected immediately, without rewriting history and without discarding anything:

1. `git switch -c wo/002a-reconcile-u01-http-directory-links` created the work-order branch **at** the implementation commit, whose parent is the base commit `6c3537e`.
2. `git branch -f work/uno-assurance 6c3537e5f9dc70e6fc19cc52e58446899ad82a5f` returned the shared branch pointer to the Stage 2 Amendment head, the state this work order was authorised from.

Verified afterwards: `work/uno-assurance` = `6c3537e` (log: `6c3537e`, `75e9f19`), `wo/002a…` = `f3660d8` with parent `6c3537e`, `git status --short` empty. **No `git reset`, no force-push, no worktree, no submodule action, and no push of any kind took place**: `origin/work/uno-assurance` is untouched, and the branch remains 15 commits ahead of it exactly as it was before this run. The implementation commit is reachable only through the work-order branch, which is where Stage 5 will review it.

## 6. Workspace Hygiene Confirmation

- **`.temp/uno-u03-browsers` preserved:** `YES` — present and untouched; this work order ran no browser, so the cache was neither read nor written.
- **Run-created artefacts:** the two captured gate transcripts were written to `.temp/wo002a-http.txt` and `.temp/wo002a-http2.txt` and have been **deleted**; nothing else was created outside the two whitelisted paths.
- **No pre-existing scratch touched:** no other file or directory under `.temp/` was created, modified or removed.
- **Repository state:** `git status --short` is empty; `work/uno-assurance` sits at `6c3537e`; no server process, temporary file or background job from this run survives.
- **Transmitting integrations:** untouched and OFF — no enquiry dispatch, no analytics transmission, no credential, no DNS change, no deployment.

## 7. Raw Diff Proof

Both commands were captured with `HEAD` at the implementation commit `f3660d8750371599eebaa9903db4cd413b6eab4b`; this report is the commit that immediately follows it, so the submission range additionally lists `.docs/03-execution/reports/EXEC-002a-r0.md` (authorised by Section 3).

### `git diff --name-only 6c3537e5f9dc70e6fc19cc52e58446899ad82a5f..HEAD`

```text
scripts/verify-u01-http.mjs
```

### `git diff --stat 6c3537e5f9dc70e6fc19cc52e58446899ad82a5f..HEAD`

```text
 scripts/verify-u01-http.mjs | 91 +++++++++++++++++++++++++++++++++++++++++----
 1 file changed, 83 insertions(+), 8 deletions(-)
```

One of the two authorised paths, and only the intended hunk: the new derived-set helper, the two replacement checks, and the three declaration reads moved ahead of `checkHomePage`. The other 700+ assertions in the gate are byte-identical.

## 8. NEXT-AGENT HANDOFF

```markdown
### NEXT-AGENT HANDOFF
* **Current Stage:** Stage 4: Implementation (complete — `F-1` gate green)
* **Target Role:** Reviewer (REV - Tier 2)
* **Active Work Order:** WO-LTW-002a-reconcile-u01-http-directory-links
* **Target Branch:** wo/002a-reconcile-u01-http-directory-links
* **Base Commit SHA:** 6c3537e5f9dc70e6fc19cc52e58446899ad82a5f
* **Head Commit SHA:** f3660d8750371599eebaa9903db4cd413b6eab4b (implementation; branch HEAD adds this EXEC report as the following commit)
* **Artefacts Produced:**
  * `scripts/verify-u01-http.mjs` (+83 / −8: derived Site Home set, two replacement checks, declaration reads hoisted)
  * `.docs/03-execution/reports/EXEC-002a-r0.md`
* **Local Verification Status:**
  * `node --check scripts/verify-u01-http.mjs`: PASS (exit 0)
  * `pnpm lint`: PASS (exit 0, 0 errors, 0 warnings)
  * `pnpm typecheck`: PASS (exit 0, 0 errors)
  * `pnpm test`: PASS (83 files / 2007 tests)
  * `pnpm build`: PASS (exit 0)
  * `pnpm test:http`: PASS (exit 0 — `743 passed, 0 failed`, `verify-u01-http: OK`)
* **Required Next Action:** Execute Stage 5 Closure Review of `WO-LTW-002a` on `wo/002a-reconcile-u01-http-directory-links`: diff-first boundary check `git diff --name-only 6c3537e5f9dc70e6fc19cc52e58446899ad82a5f..HEAD` against Section 3 (expect `scripts/verify-u01-http.mjs` + `EXEC-002a-r0.md` only), confirm zero hardcoded Site counts or demo identifiers in the added lines, confirm the exact-2 `SOURCE_URL` anchor check is intact and that an unapproved absolute URL would still fail, confirm `pnpm test:http` reaches `743 passed, 0 failed` at exit 0, and confirm the §5 branch-correction disclosure is consistent with `work/uno-assurance` sitting at `6c3537e`. On `Closed`: archive the work order, update `.docs/state-ledger.md`, fast-forward merge this branch, then resume Stage 5 for `WO-STD-002` on `wo/002-browser-geometry-and-shared-shell-verification` (`ff165a7b`) — its `F-1` blocker is now resolved and `O-1` already has its MCA ruling — before handing off to Executor (EX - Tier 3) for `WO-STD-003`.
```



