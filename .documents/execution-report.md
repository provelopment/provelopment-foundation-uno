# Handback — the gate is green at the new HEAD, and the two dead startup refusals now execute

**HEAD `12743d8`**, tree clean, ESLint silent. Focused suite **43 passed, 0 failed**. Distribution gate measured at `710a854` before any of this session's edits: **486 passed, 0 failed, 1 skipped**, payload **`e983711862f32098aa508101324455e6c21b842bfd2f9edbff4a95624956ee04`**.

## Migration 8, Step 1 — integrated verification, done

The gate ran at `710a854` and reproduced 486/0/1, confirming that the support-digest, activation-guard and retained-support work introduced nothing the integrated suite could see. The old `9a4cdc0f…` payload belongs to `e06b86f`; the current payload is `e9837118…`, and that is the identity that now describes the tree.

Note the ordering, deliberately: the gate qualifies `710a854` only. The five controls added afterwards are **not** covered by it.

## Migration 8, Step 2 — the refusals that never fired

`startup:support-unconfined` and `startup:support-invalid` were named in the launcher contract and had **never been executed by any test**, in any session. They now are:

| Control | Result |
|---|---|
| Junction at `runtime-support/` → external dir holding the **correct** bytes | `startup:support-unconfined`, nonzero exit, no sentinel |
| Directory where `eligibility-v1.mjs` belongs | `startup:support-invalid` / `eligibility-v1.mjs`, no sentinel |
| Rollback, retained support removed | `install:support-missing`, `installation.json` byte-identical |
| Rollback, retained launcher removed | `install:launcher-missing`, `installation.json` byte-identical |
| Malformed `installation.json` at startup | `installation:*` refusal, nonzero exit, no child |

The junction case is built as specified — `renameSync` then `symlinkSync(external, installed, "junction")` on Windows — and it asserts the external target still holds `ELIGIBILITY_SOURCE` bytes before invoking, so confinement is the only possible explanation. Cleanup unlinks the link and removes the external target separately, so the link is never traversed destructively.

**43 tests, 43 passing** — up from 38, with the two named-but-dead refusals alive.

## Not done

- **Steps 3–6 of Migration 8**: no `OPERATIONS.md` update, no preflight conversion to `inspectActiveInstallation`, no explicitly rooted reclamation, no table-driven consumer matrix. Preflight and reclamation still use nullable mutation authorization and inferred-root inspection — the last two installer consumers not integrated with the shared resolver.
- **Existing-installation substitution** (prepared-source swap against an active A, with unchanged snapshot and A still starting) is still absent; only the fresh-installation case exists.
- **The linked *file* control** was not attempted. I chose the directory-replacement route for the invalid case, so I have **no evidence either way** on whether this host permits creating a file symlink — the distribution gate's one skip suggests it does not, but I did not test it and will not claim otherwise.
- **Migrations 7B / 7D / 7F, 9, 10 — untouched.** No A→B→A lifecycle, no pnpm controls, no keyboard/contrast/geometry/analytics/publication assurance.

## Where to resume

1. **Re-run the gate at the next boundary**, since five controls landed after the run above.
2. Preflight + reclamation (Step 4/5) — these are production behaviour, not just tests, and are the highest remaining risk.
3. `OPERATIONS.md`, then the consumer matrix, then the migrations.

## Limitations

Gate result 486/0/1 qualifies `710a854`, not `12743d8`; the 43-test focused suite is the only evidence for the current commit. Windows only, no Ubuntu run. The retained-support check cannot detect coordinated replacement of launcher *and* support together and does not claim to; no claim is made about concurrent filesystem modification. Nothing pushed, deployed, tagged or published; transmitting integrations OFF; no provider activation, credentials or enquiry transmission.
