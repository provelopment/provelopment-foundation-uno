# Order UNO-M05-INT-01 r1 — first M-05 product integration (executable order)

- **Role / milestone / stream:** EX (subject order); milestone NEXT; stream **S16** (allocated by EP in execution-plan revision 17 as the next unused id; unique, not S07).
- **Risk class / delegation (D1–D4 or full route) and confirmation:** **Standard.** The step promotes only already-accepted product and artefact paths of the held `WO-STD-008a` product; it changes no architecture, public contract, data or migration, security posture, credential, workflow trigger/permission/gate, framework or schema, and performs no release, deployment, destructive Git or neutral propagation. Every existing gate is preserved and re-run. Route: EP order → **independent REV readiness + EX authority in one decision (D2)** → EX builds and submits the candidate → **independent REV acceptance + written integration authority in one decision (D3)** → EX integrates by normal fast-forward → **independent REV confirmation and closure (D4)**. MCA is engaged on escalation only (design-level conflict, changed class, gate or CI-timing change, reserved decision). The class is recorded by MCA at 22 Dec 2026 (D2 of `.docs/execution-report.md` at `8d39404…`). Uncertainty or a semantic conflict upgrades the class immediately and returns the step.
- **Authority decision / status:** **No EX authority yet.** EP authors this order and submits it for independent REV readiness; under D2 that single REV decision, if readiness is met, also issues the fresh EX authority for attempt 1. Implementation, acceptance, integration and closure remain separate later gates.
- **Combined gates this order or decision may carry (name each granted or withheld):** the D2 REV decision MAY carry readiness acceptance **and** the EX authority in one record and MUST name both. **Withheld here and throughout:** REV acceptance (D3), the written integration authority (D3 — a separate decision naming the exact candidate SHA, target tip, exact path inventory and checks), closure (D4), and every release, deployment, tagging, branch creation/deletion, neutral-propagation and dependency-repair authority.
- **Required model capability / provider + tag / cloud authority / phase:** EX `deepseek-v4.1-flash` (Ollama Cloud default), single pass; independent REV uses a different qualified family where independence or long-context reasoning justifies it (`glm-5.4:cloud` or `kimi-k3.1-pro:cloud`). No silent provider fallback; an unavailable or unentitled route returns the step for approved routing.
- **Objective / purpose:** integrate the accepted `WO-STD-008a` product `453383e046b54b494b03007d8fd7ad03930b97a1` onto the current `main` tip by constructing one single-parent candidate on `wo/main-next` whose tree is `main`'s tree plus exactly the **37** non-`.docs` product paths, then — only after the separate D3 integration authority — fast-forward `main` to that exact accepted candidate and obtain the two-host green on the exact integrated SHA.

- **Pinned repository input paths / revisions (no external document-store references):**
  - **Expected `main` tip at execution:** `e7d195bcf4352e5c787ec5557edaaa9651fed411` (tree `e155dbf59e94f57d7727b0eec6d425affe61da0f`). **Re-verify at execution; stop on drift** (`C10`).
  - **Held product commit:** `453383e046b54b494b03007d8fd7ad03930b97a1` (tree `48673a8157a70ce5e18b7d4652be501a8d8e820b`, parent `882141478ffd6033569e4fdc62edfadce5e091b1`); lineage ref `wo/008b-demo-header-verification` at `baa2a351d49865ebcfa6b6b1e2c9649048b10273` (= product plus evidence only; `git diff --name-status 453383e0 baa2a351 -- . ':!.docs'` is empty).
  - **Delta base (merge-base of product and `main`):** `2d926f6acc1b41458f6a964f4bd8dcc7dd8c6aa1`.
  - **Governance direction and class:** MCA report `8d39404ddac6d477a49ec2ae990acbfa19fc6976:.docs/execution-report.md` (D2; also `c9af388…`) and execution-plan revision 17 (this publication).
  - **The 37-path inventory:** re-derived by `git diff --name-status 2d926f6a 453383e0 -- . ':!.docs'` (24 `M`, 13 `A`); listed verbatim at the end of this order.

- **Scope / exclusions / mandatory constraints:**
  - **In scope:** exactly the 37 non-`.docs` paths listed below, applied from `453383e0…` onto `main`.
  - **Byte identity (35 paths):** every one of the 37 paths **except** `scripts/package-release.mjs` and `scripts/verify-u06-distribution.mjs` is untouched by `main`'s governance work and must be **byte-identical** to `453383e0…`. (`main`'s own delta from `2d926f6a…` is 11 paths; the only overlap with the 37 is those two scripts.)
  - **Two shared scripts — preserve BOTH hunk sets.** The regions are adjacent but disjoint; a clean non-overlapping merge is expected, but taking either side wholesale loses the other and is forbidden:
    - `scripts/package-release.mjs`: keep `main`'s `".seaop"` entry in `EXCLUDE_SEGMENTS` **and** the product's `DEMO_NAVIGATION_ARTWORK` / `DEMO_PROVENANCE_DOCUMENT` block, the `contentMediaLines(files)` function, the `noticeText(manifest, rows, files)` signature and the `...contentMediaLines(files)` spread inside `packageRelease`.
    - `scripts/verify-u06-distribution.mjs`: keep `main`'s `.seaop` distribution assertion (the `U06_RELEASE excludes the internal governance tree` check testing `!existsSync(join(releaseDir, ".seaop"))` with its updated message) **and** the product's `preferenceFormAction` / `isPreferenceFormAction` predicate, the contact-form check that uses it, the `WO-STD-008a` artwork-notice assertions, and the preference-form boundary assertions in `main()`.
    - A **semantic** conflict, or any resolution that drops either hunk set or changes behaviour, **stops EX** and returns for fresh review; a behaviour-changing resolution returns to MCA.
  - **Excluded (never applied):** `AGENTS.md`, `README.md`, and every `.docs/**` path of the lineage; every governance path already on `main` (`package.json`, `pnpm-lock.yaml`, `scripts/verify-bootstrap.mjs`, `tests/bootstrap.test.mjs`, `tests/architecture/u01-boundaries.test.mjs`, `.github/workflows/**` — none of the 37 except the two shared scripts may alter these); neutral propagation; any workflow or CI change; any dependency repair (`O5` is `UNO-M05-04` tooling upkeep); release, sealing, tagging, branch creation/deletion (the candidate reuses `wo/main-next`); any deployment.
  - **No bypass markers:** no `continue-on-error`, `if:`, `|| true`, `--passWithNoTests` or `set +e` may be introduced anywhere; the `u05-lifecycle-contract`, `node26-security-floor` and `u04-security-exception` guards must pass unchanged.

- **Predecessors / gates (integrated-and-closed — satisfied):** governance baseline closed — `UNO-GOV-01`, `UNO-GOV-02`, `UNO-GOV-03` accepted, integrated and closed at S07 `record_revision` 24, with `main` `e7d195b…` two-host green (run `51036698465`) independently confirmed at `15dd067bcba675c35053939ea1045299b39c1fd0:.docs/execution-report.md`; and `UNO-M05-03` accepted with the product held at `453383e0…` (acceptance `828286062fd884b5cd316a426fa60d7be4569b4c`).

- **Base / candidate / target / local workspace (if EX):**
  - **Base:** `wo/main-next`, re-verified equal to the dispatch `main` tip (expected `e7d195b…`); `wo/main-next` = `origin/wo/main-next` = `main` at entry.
  - **Candidate:** one **single-parent** commit on `wo/main-next` whose parent is the re-verified `main` tip and whose tree is `main`'s tree plus exactly the 37 paths (the 35 byte-identical to `453383e0…`; the two shared scripts carrying both hunk sets). No merge commit, no extra commit.
  - **Target:** `main` — **normal fast-forward only**, and only under the separate D3 written integration authority naming this exact candidate SHA, the then-current expected `main` tip, the 37-path inventory and the checks.
  - **Local workspace:** `UNO-PERSISTENT` (exact root in the private Owner dispatch); one persistent checkout.

- **Acceptance criteria (observable IDs):**
  - `C1` the candidate is a single-parent commit on `wo/main-next` whose parent equals the re-verified `main` tip (expected `e7d195b…`); no merge commit, no extra commit.
  - `C2` `git diff --name-status <main tip> <candidate>` returns **exactly** the 37 paths (24 `M`, 13 `A`) and nothing else.
  - `C3` each of the **35** non-shared paths is byte-identical to `453383e0…` (for every such path `git diff 453383e0 <candidate> -- <path>` is empty; equivalently `git diff --no-index` between the two blobs is empty).
  - `C4` the two shared scripts carry **both** hunk sets: `scripts/package-release.mjs` retains `".seaop"` in `EXCLUDE_SEGMENTS` **and** `DEMO_NAVIGATION_ARTWORK`/`DEMO_PROVENANCE_DOCUMENT`/`contentMediaLines`; `scripts/verify-u06-distribution.mjs` retains the `.seaop` distribution assertion **and** `isPreferenceFormAction` plus the `WO-STD-008a` artwork and boundary assertions. The combined diff of each shared script is shown and contains no lost or duplicated hunk.
  - `C5` the candidate introduces or modifies **no** `AGENTS.md`, `README.md`, `.docs/**`, `package.json`, `pnpm-lock.yaml`, `.github/workflows/**`, `scripts/verify-bootstrap.mjs`, `tests/bootstrap.test.mjs` or `tests/architecture/u01-boundaries.test.mjs` relative to `main` (these remain exactly `main`'s versions).
  - `C6` the full local gate set the workflow declares passes on the **exact candidate**: the 31 declared `verify-u01` steps at `e7d195b…`, including the bootstrap governance gate, architecture boundaries, resolved-dependency boundaries and module extensibility, lint, typecheck, unit tests, production build, client-bundle privacy, function-input contract, contact request integrity, contact lifecycle, private delivery provider contracts, operator documentation, the contact wiring/lifecycle guards, the security floors, the dependency-advisory exception guard and its tests, both blocking audits (`pnpm audit --prod --audit-level high` and `pnpm audit --audit-level high`) and `Run production HTTP (English demonstration)`.
  - `C7` no bypass marker (`continue-on-error`, `if:`, `|| true`, `--passWithNoTests`, `set +e`) is present anywhere in the candidate.
  - `C8` evidence binds every check to the exact candidate SHA and environment; the 37-path diff, the byte-identity proof for the 35 paths, the two shared-script diffs and the gate output are recorded.
  - `C9` the candidate is submitted for independent REV review (**D3** acceptance + written integration authority).
  - **Integration-stage (only under the D3 authority):**
  - `C10` `main` is unchanged from the accepted expected tip when integration runs; on any drift, stop and return for reconciliation.
  - `C11` `main` fast-forwards to the accepted candidate SHA exactly; `origin/main` is byte-identical to the accepted candidate; no force, no merge commit.
  - `C12` the push-triggered `verify-u01` run on the exact integrated `main` SHA is green on **both** `verify (ubuntu-24.04)` and `verify (windows-2025)`, including `Run production HTTP (English demonstration)` on Windows; the `ubuntu-24.04` job stays within its unchanged 10-minute budget (`K4` — if it exceeds, stop; a budget change is a separate authority and is never a side effect of this integration).
  - `C13` independent REV confirmation of the integrated two-host evidence and closure (**D4**).

- **Verification / environment / evidence:** Windows and Linux, Node 26, pnpm 11.6.0 per the workflow; the local gate set run on the exact candidate in `UNO-PERSISTENT`; the hosted `verify-u01` two-host run on the exact integrated SHA for `C12`. No CI dispatch or re-run beyond the automatic push-triggered run; no paid runner.
- **Reusable evidence (pin → criterion) and checks not to re-run:** the accepted product's own M-05 evidence (`82828606…`, `baa2a351…`) is reused for the unchanged product paths (`C3`). The governance two-host green (`15dd067…`, run `51036698465`) attests `main` `e7d195b…` and is reused as the pre-integration baseline only. Because the candidate tree changes, the full gate set (`C6`) and the post-integration two-host run (`C12`) **must** be re-run on the exact candidate / integrated SHA.
- **Required output paths:** the candidate on `wo/main-next`; the EX execution report and submission evidence on `seaop/communication` (`.docs/execution-report.md`); stream `S16` state advance. No product path reaches `main` without the D3 written authority.
- **Route:** success → submit the candidate for **D3**; blocker → stop and return (see stop conditions); rework-required → correct on the same objective and increment the attempt (attempt cap 3, then escalate).

## Stop conditions (binding)
Stop immediately, report the exact failing criterion and evidence, and return for reconciliation or fresh authority on any of: `main` drift from the re-verified tip; any path outside the 37-path inventory; any `.docs` / `AGENTS.md` / `README.md` lineage content applied; a semantic conflict in either shared script; any dropped governance hunk or lost product hunk; any failing gate (`C6`); the `ubuntu-24.04` job exceeding its unchanged 10-minute budget (`K4`); any need to change a workflow, dependency, contract, architecture or gate (that is not this step). Do not weaken, skip or work around a gate; do not integrate without the D3 written authority.

## The 37-path inventory (verbatim; `git diff --name-status 2d926f6a 453383e0 -- . ':!.docs'`)
```text
M OPERATIONS.md
A deployment/efs/content/uno-project-home.en-001.json
M deployment/efs/manifest.json
M deployment/i18n/en-001.json
M deployment/i18n/en-au.json
M deployment/i18n/en-ca.json
M deployment/i18n/en-gb.json
M deployment/i18n/en-us.json
M deployment/site.config.json
M deployment/uno.config.json
M docs/provenance/web1-demo-migration.md
A public/brand/icon-about.svg
A public/brand/icon-contact.svg
A public/brand/icon-faq.svg
A public/brand/icon-home.svg
A public/brand/icon-portfolio.svg
A public/brand/icon-process.svg
A public/brand/icon-services.svg
A public/brand/sidebar-close.svg
A public/brand/sidebar-open.svg
M scripts/package-release.mjs
M scripts/verify-u06-distribution.mjs
M src/app/(site)/[...segments]/site-shell.tsx
M src/app/globals.css
A src/app/uno-context/[[...target]]/route.ts
A src/application/plan-uno-context-choices.ts
M src/application/plan-uno-site-navigation.ts
M src/components/uno-site-shell.tsx
M src/config/uno-serving.ts
M src/core/efs/uno-navigation-icon.ts
M src/core/efs/uno-presentation-shell.ts
M src/core/efs/uno-presentation.ts
M src/core/i18n/uno-dictionary.ts
A tests/unit/uno-context-choices.test.ts
M tests/unit/uno-dictionary.test.ts
M tests/unit/uno-serving-qualified-authority.test.ts
M tests/unit/uno-site-navigation.test.ts
```
