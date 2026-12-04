# Execution report — canonical documentation rationalisation and repository hygiene

**Assignment:** [current WIP](plan/wip-plan.md). **Authority:** the Owner request that carried the final-rationalisation prompt, with
[AGENTS.md](../AGENTS.md) and the [MCA procedure](mca-sop.md). **Date:** 2026-12-04. **Assigned branch:** `work/uno-assurance`.
**Documentation branch:** `docs/mca-ia`.

This report is evidence, not authorization. Nothing here merges main, deploys, tags or releases, and every optional transmitting
integration stays OFF.

## 1. Revisions

| What | Where | Revision |
| --- | --- | --- |
| Canonical documentation base adopted by this work | `docs/mca-ia` | `a148b0f2d6b973330735ca13a6440ec7adc5c40d` |
| Previous technical head | `work/uno-assurance` | `e6adaa5029748802a0bb77392aab5cad87c919a1` |
| **Implementation head** | `work/uno-assurance` | `67cb5cde50467d535b98567b97e1a2fd9fd1cb1c` |
| Preserved local implementation candidate (untouched) | `main` | `12743d8`, 43 commits ahead of the published baseline |
| Published production baseline (untouched) | `origin/main` | `cc78e3618d09a151d02dfc7960f74f2167b0383d` |
| This report | `docs/mca-ia` | the commit that contains this file |

The technical branch was neither reset nor merged: `a148b0f` reached it as adopted document bytes, and the 43-commit implementation
history behind `12743d8` is intact. Nothing was pushed to `main`.

## 2. The structure that now exists

`.documents/` holds **exactly the eight canonical files** — about 78 KB, against 7.17 MB before:

| File | Bytes |
| --- | --- |
| `architecture.md` | 38,896 |
| `mca-sop.md` | 5,699 |
| `plan/master-plan.md` | 1,217 |
| `plan/delivery-plan.md` | 4,689 |
| `plan/wip-plan.md` | 5,302 |
| `plan/future-plan.md` | 295 |
| `plan/history/accepted.md` | 6,523 |
| `execution-report.md` | this report |

`docs/` carries the product documentation (12 files, about 387 KB), adopted byte-for-byte from the MCA:

- `docs/architecture/` — the eight specialist contracts: `connect-actions`, `connect-locale`, `connect-media`, `connect-seo`,
  `connect-shell`, `contact-enquiry`, `governed-properties`, `module-framework`.
- `docs/operations/connect-mail.md` — the tested private-delivery runbook.
- `docs/provenance/` — `source-inventory.md`, `u04-family-parity.md`, `uno-mark-provenance.md`.

**Retired, not recreated** (52 tracked files, about 3.5 MB, every one still retrievable at `cc78e36`): the 47 evidence artefacts under
`Reports/evidence/` (`u07-live`, `u08-live`, `rr5-production`), the four narrative ledgers
(`Architecture/architecture-graph.md`, `Architecture/f6-functional-inventory.md`, `Architecture/u05-static-actions.md`,
`Architecture/u06-starter.md`) and `Deployment/vercel-manual-handoff.md`. The architecture's history section links the graph record and
the manual handoff by immutable revision. The `.documents/SOP` stub had already been removed at `e6adaa5` and was not restored. No
historical screenshot, obsolete SOP, deleted temporary authority or retired report came back.

## 3. Migrating the actual consumers

Every reader that named a moved path now names the real one; nothing was left pointing at a file that no longer exists.

| Consumer | Was | Now |
| --- | --- | --- |
| `scripts/verify-bootstrap.mjs` required files | `.documents/Architecture/source-inventory.md` | `docs/provenance/source-inventory.md`, `docs/provenance/u04-family-parity.md`, `docs/operations/connect-mail.md` |
| `tests/bootstrap.test.mjs` fixture scaffold | `.documents/Architecture/…` plus four plan slots | the eight canonical documents plus `docs/` |
| `scripts/verify-u04-22-module-consent.mjs` (2 reads) | `.documents/Architecture/u04-family-parity.md` | `docs/provenance/u04-family-parity.md` |
| `tests/unit/uno-foundation-families.test.ts` (4 reads) | idem | idem |
| `src/application/compose-uno-foundation-families.ts` comment | idem | idem |
| `tests/deployment/r2-operator-docs.test.mjs` (3 references) | `.documents/Architecture/connect-mail.md` | `docs/operations/connect-mail.md` |
| `deployment/uno.env.example` | idem | idem |
| `scripts/package-release.mjs` inventory and notice | `.documents/Architecture`, `.documents/architecture.md`, `.documents/mca-sop.md` | `docs` |
| `scripts/verify-u06-distribution.mjs` guide check | `.documents/Architecture/connect-mail.md` inside the release | `docs/operations/connect-mail.md` |
| `.github/workflows/verify-u01.yml` filter rationale | ignored `.documents/Architecture`, `Brand`, `Deployment`, `Reports` | `docs/**` deliberately **not** ignored, and the reason stated |
| `tests/deployment/u03-trace.test.mjs` sentinel | `.documents/WIP/workorder-active.md` (retired authority) | `.documents/plan/wip-plan.md` (a document that exists) |

**The validator got stronger, not weaker.** `verify-bootstrap.mjs` now enforces the canonical set in both directions: each of the eight
must exist and be non-empty, and any additional file under `.documents/` is refused by name — a legacy subtree is how the structure
decays, so the diagnostic says which path to remove instead of leaving a reader to choose. It also screens `docs/**` for credentials and
machine-specific private paths exactly as it screens the operating documents, and `OPERATIONS.md` joined the screened set. Two tests
prove the new refusals (a stray `Reports/` file, a missing plan) and one proves the `docs/` scan (a token in a provenance ledger, then a
private path in an architecture contract). The former "plans may be reorganised freely" test was **replaced rather than deleted**,
because the Owner target fixes the eight files; its substantive content — a nested document is still credential-screened — is kept.

## 4. The release payload

The distribution now carries `docs/` and never `.documents/`.

- **Why `docs/` ships.** The release already carries `README.md` and `OPERATIONS.md`, and both link to the runbook and the contract set;
  omitting them would document files the adopter does not have. The provenance ledgers substantiate the `NOTICE.md` claim that the
  distribution contains no copied source, and the runbook is the one document this project tests *as shipped*.
- **Why `.documents/` does not.** The MCA procedure, the current assignment, the plans and the execution report direct *this* project.
  They are a moving authority, not a product.
- **New assertions** (`U06_RELEASE`): four named product documents must be present in the built release, and `.documents/` must be
  absent from it. The inventory is read from the packaged artefact, so a future `INCLUDE` edit cannot pass by asserting itself.

The payload identity changed with the inventory: the gate reports
`provelopment-foundation-uno@0.1.0 digest 25fc24307e9ff7c5b88288d80ffb5f09084b72d566466f44456b739dee22995a`. The `e6adaa5` digest
`d2efe2e4…` and the WIP's `e9837118…` identify different payloads of the same product version and must not be quoted as this head's
identity.

The production-evidence capture tool is kept for the remaining `IC6` work and now writes **outside** the repository: its default output
is an OS-temporary, candidate-scoped directory, `--out` names an explicit CI artifact path, and its origin is a **required** `--base`
argument rather than a hardcoded alias. That last change also clears a latent failure — the dormant
`tests/deployment/u07-deployment-origin.test.mjs` asserts that no tracked file under `src/` or `scripts/` names the hosting domain, and
the old default violated it.

## 5. Root cleanup, with the evidence that made it safe

| Removed | Size | Why it was disposable |
| --- | --- | --- |
| `.pnpm-store/` | 18,899 files, **471.1 MB** | A project-local pnpm content store that nothing configured or used: no `.npmrc` exists, `pnpm-workspace.yaml` sets no `storeDir`, and no script passes `--store-dir`. Its last write (2026-11-16) predates the installed `node_modules` (2026-12-02) by sixteen days, so it was not the source of the current tree; 1,201 reparse points exist under `node_modules` and **none** targets it; `node_modules` files are hardlinked (link counts in the hundreds), so removing store entries cannot orphan them. After removal, `require.resolve("next")`, `require.resolve("playwright")` and `pnpm exec eslint --version` all still work. |
| `.next/` | 412 files, **67.9 MB** | Production build from a run before this assignment's edits; regenerated by `pnpm build`. |
| `tsconfig.tsbuildinfo` | 0.2 MB | Incremental TypeScript cache, regenerated by `pnpm typecheck`. |
| `.temp/` | 1 file, ~0 MB | Test-harness scratch, recreated only by the harness that bounds itself to it. |
| `deployment/i18n/sites/foundation/main/` | empty | Fixture residue left by the `F4` locale gate after it restored its fixture. Empty and untracked, so no checkout can be relying on it. |

Nothing else was removed: no Owner file, no tracked source, test, configuration, licensing text or technical input. `node_modules/`
(456 MB) is kept because development is active; `next-env.d.ts` (295 B) is a legitimate generated file that Next rewrites.

**Final physical root — 25 entries** (10 directories, 15 files, hidden entries included): `.documents`, `.git`, `.github`, `deployment`,
`docs`, `node_modules`, `public`, `scripts`, `src`, `tests`; `.gitattributes`, `.gitignore`, `.vercelignore`, `AGENTS.md`,
`eslint.config.mjs`, `LICENSE`, `next-env.d.ts`, `next.config.ts`, `OPERATIONS.md`, `package.json`, `pnpm-lock.yaml`,
`pnpm-workspace.yaml`, `README.md`, `tsconfig.json`, `vercel.json`. Only two entries are ignored (`node_modules/`, `next-env.d.ts`);
there is no untracked entry and no empty directory. `git status --porcelain -uall` is empty at the head.

## 6. Verification evidence

Local, Windows 11, Node `v26.13.1`, pnpm `11.6.0`, at `67cb5cd`. The distribution gate ran after the commit (the packager refuses to
label uncommitted bytes); every other gate ran on the identical working tree immediately before it, and the tree is clean at the head.

| Command | Result |
| --- | --- |
| `node scripts/verify-bootstrap.mjs` | `OK — 12 required files present, 8 canonical operating documents, licence verified, private files screened, no Hub/Spoke data, no credential or private-path leaks` |
| `node --test tests/bootstrap.test.mjs` | **20 passed, 0 failed** (was 18; two new structure refusals added, one superseded test replaced) |
| `node --test tests/architecture/u01-boundaries.test.mjs` | 47 passed, 0 failed |
| `pnpm test:architecture:graph` | 23 passed, 0 failed; graph 171 modules, 530 edges, 2 client modules — **PASS** |
| `pnpm test:boundaries` | self-test: 23 injected violations across 6 kinds; check: 170 files, 483 resolved edges, **0 violations** |
| `pnpm lint` | clean, 0 problems |
| `pnpm typecheck` | clean, exit 0 |
| `pnpm test` (vitest) | 73 files, **1921 tests passed**, 0 failed |
| `node --test tests/deployment` | **528 passed, 0 failed** (22 suites) |
| `node scripts/verify-vercel-readiness.mjs` | **PASS — 134 checks, 0 failed** |
| `pnpm test:distribution` | **491 passed, 0 failed, 1 skipped**; digest `25fc2430…` (was 486 passed; five new inventory checks) |
| `pnpm test:presentation` | 295 passed, 0 failed |
| `pnpm test:media` | 65 passed, 0 failed |
| `pnpm test:seo` | 75 passed, 0 failed |
| `pnpm test:locale` | 79 passed, 0 failed |
| `pnpm test:actions` | 52 passed, 0 failed |
| `pnpm test:contact` | 38 passed, 0 failed |
| `pnpm test:contact:states` | 83 passed, 0 failed |
| `node scripts/verify-u03-trace.mjs --expect committed` | OK — only the declared inputs and authored sources are shipped |
| `pnpm test:bundle:privacy` | PASS — no environment name, credential, private address or operator destination in the client bundle |
| `node scripts/verify-u07-function-inputs.mjs` | 6 passed, 0 failed (self-test passed) |

The distribution gate is the end-to-end one: two clean-room installations from a packaged artefact outside the checkout, an upgrade that
preserves the adopter's bytes, a tampered release, an unlisted file, an interrupted install with a real retry and reclamation, rollback
and restart, both OFF defaults, and the reproducibility check ("the same tree packages to the same digest"). The one skip is the
platform-dependent case it already carried: this workstation refused to create the symlink for "a payload file that is a link is
refused naming the file", so the gate reports the skip rather than assuming a pass.

## 7. Hosted results

Pushed to `work/uno-assurance` as `67cb5cde50467d535b98567b97e1a2fd9fd1cb1c`, which is now the remote head. Both workflows ran and both
finished green on both hosts:

| Workflow | Run | Result |
| --- | --- | --- |
| Uno Bootstrap Verify | [#334](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47250466520) | **completed successfully** — `ubuntu-24.04` 14 s, `windows-2025` 43 s |
| Verify U01 baseline | [#327](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47250466537) | **completed successfully** — `ubuntu-24.04` finished 02:26:02Z, `windows-2025` finished 02:30:01Z, both success |
| Uno Bootstrap Verify — previous head | [#333](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47124678121) | completed successfully |
| Verify U01 baseline — previous head `e6adaa5` | [#326](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47124678060) | **completed successfully** on both hosts — the run the previous report left "in progress" finished green |

The hosted `Verify U01 baseline` job is what executed the browser suites this session did not run locally, together with the production
build, the bounded-trace and bundle-privacy gates, the function-input contract, the dependency audits and the two-host matrix; all of
it passed at the head that carries the new structure.

This push was **mixed** — documentation plus code — so `Verify U01 baseline` correctly ran: the filtered paths cover prose only, and the
commit touches scripts, tests, source and configuration. A prose-only push to this branch has still not been observed to skip the suite;
the policy is asserted by configuration and by the fact that a mixed push is not caught by it.

## 8. Deployment history — observed, not assumed

Read from the commit statuses the Vercel integration posts, which is the only deployment evidence available without account access:

| Commit | Branch | Vercel status | What it shows |
| --- | --- | --- | --- |
| `fa0825c` (previous report) | `docs/mca-ia` | **success** — deployment `FG3XYg2kDky3ajFFUYrFta6s1qrF` | a documentation-only commit **did** create a deployment before the suppression existed |
| `a148b0f` (MCA rationalisation) | `docs/mca-ia` | none | the same kind of documentation-only commit produced **no** deployment once `vercel.json` carried the suppression |
| `e6adaa5`, `67cb5cd` | `work/uno-assurance` | none | the technical branch produces no deployment at all |

The prior report's residual — a preview created despite documented suppression — is therefore explained and closed by observation
rather than by intent. No dashboard setting was changed, no deployment was requested, and production main is untouched at `cc78e36`.

## 9. Not verified in this session, and why

- **The browser suites** (`verify-u03-published-http`, `verify-u03-multisite-http`, the U04 JSON-slice browser runner and the U04
  22-module browser runner) were not run locally: they drive Chromium through fixture installations, and nothing here changes them
  except the ledger path the 22-module gate reads, whose hermetic contract test did run inside the 528. The hosted job is the
  instrument that executes them, and its result is reported rather than assumed.
- **Ubuntu locally** — only Windows was available; the hosted `ubuntu-24.04` job is the evidence for that half.
- **The `.pnpm-store` removal is not re-proved by a fresh install.** It is proved by the absence of any reference to it, by the
  reparse-point scan, by the one-month age gap against `node_modules`, and by a working toolchain afterwards. A future `pnpm install`
  will populate the normal external cache.

## 10. Outcome

The physical checkout now has exactly the canonical operating structure: eight files under `.documents/`, twelve product documents under
`docs/`, and no legacy `Architecture`, `Brand`, `Deployment`, `Reports`, `SOP` or `WIP` subtree. Every technical consumer reads the real
new path, the bootstrap validator enforces the structure in both directions and screens the product documentation, the release payload
carries product documentation and neither the operating tree nor any historical evidence, and the payload identity is recorded for this
head.

The root is clean: 25 entries, two ignored generated entries, no scratch, no stale build, no project-local package cache and no empty
directory. Nothing was merged into `main`, nothing was released, tagged or deployed, and contact and analytics remain OFF by default in
every gate that ran.

## 11. Remaining work

For the MCA to direct:

- **Two provenance-ledger references now point at retired paths.** `docs/provenance/source-inventory.md` still names
  `.documents/Deployment/vercel-manual-handoff.md` and `.documents/Architecture/f6-functional-inventory.md`. They are historical
  descriptions of what existed when the ledger was written, so the IA has not rewritten MCA-owned provenance; if the MCA wants them
  navigable, they need a Git-history link, as the architecture's history section already does for the graph record and the handoff.
- **A prose-only push remains unobserved.** The mechanism is configured and a mixed push behaves correctly; one documentation-only push
  to `work/uno-assurance` would settle it, and the next documentation sync is the natural occasion.
- **The installation consumer matrix is still incomplete.** Prepared-source substitution against an independently verified digest with
  the old generation still starting is the clearest remaining gap; the rest of `IC6` stays in the delivery plan, not here.
