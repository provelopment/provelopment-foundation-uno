# Foundation Uno — Agent Entry Point

GitHub (`provelopment/provelopment-foundation-uno`) is the sole project documentation and communication authority. This repository operates under the **5-role burn-down governance model** defined in the [Project Operating Procedure](.docs/operating-procedure.md), which supersedes the legacy `.documents/` and `docs/mca-ia` two-role workflow.

## Authoritative Entry Points

- **Procedure:** [`.docs/operating-procedure.md`](.docs/operating-procedure.md)
- **Active Master Plan (burn-down):** [`.docs/00-master-plan/master-plan.md`](.docs/00-master-plan/master-plan.md)
- **Milestones:** [`.docs/00-master-plan/milestones/`](.docs/00-master-plan/milestones/)
- **Architecture Contract:** [`.docs/01-architecture/architecture.md`](.docs/01-architecture/architecture.md) and [ADRs](.docs/01-architecture/adrs/)
- **Active Queue & State Ledger:** [`.docs/state-ledger.md`](.docs/state-ledger.md)
- **Work Orders:** [`.docs/02-work-orders/active/`](.docs/02-work-orders/active/) (open) and [`.docs/02-work-orders/archive/`](.docs/02-work-orders/archive/) (immutable closed)
- **Templates:** [`.docs/templates/`](.docs/templates/)

## Five-Role Operating Model & Independence

Execution is separated across five roles strictly beneath human Owner governance:

1. **Master Chief Architect (MCA — Tier 1):** Architecture invariants, burn-down Master Plan, milestones, ADRs, and audit gate authorisations. May not execute production code directly.
2. **Execution Planner (EP — Tier 2):** Bounded work orders (`.docs/02-work-orders/active/WO-*.md`) and dependency sequencing. May not execute code or close work orders.
3. **Executor (EX — Tier 3):** Implements authorised work orders on dedicated `wo/<id>-<slug>` branches strictly within the whitelisted Scope Boundary, runs local verification suites, and submits `.docs/03-execution/reports/EXEC-*.md`.
4. **Reviewer (REV — Tier 2):** Performs diff-first verification (`git diff --name-only <base-sha>..HEAD`), enforces the 2-cycle rework circuit breaker (Cycle 2 failure escalates immediately to MCA), archives closed work orders, and updates `.docs/state-ledger.md`. Reports are evidence, not self-acceptance.
5. **Auditor (AUD — Tier 1):** Independent milestone and sealing audits from Git history and archived `.docs/` artefacts in a pristine session (`.docs/05-audits/reports/AUD-*.md`).

Every stage concludes with the **Two-Step Handoff Rule**: persist and commit the stage artefact under `.docs/`, then emit a copy-pasteable `NEXT-AGENT HANDOFF` block.

## Owner Authority, Workspace Containment & Prohibitions

- An Owner request authorizes assigned work and ordinary engineering, verification, and corrective action within this procedure. Routine pushes of stable, locally verified work to assigned branches are authorized; **public release tagging, live provider activation, expenditure, unrelated infrastructure, and final repository sealing** require separate explicit Owner authority.
- Keep transmitting integrations OFF (no live enquiry dispatch, analytics transmission changes, credentials, or DNS changes). Do not deploy documentation-only commits.
- **Local-first verification:** Run and pass `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and applicable targeted suites (`test:bootstrap`, `test:architecture`, `test:boundaries`, `test:docs`, `test:http`) locally before pushing. Never push unverified commits or waste CI compute.
- **Strict prohibitions:**
  - Never read, write, or execute outside `<project-root>`.
  - Confine all ephemeral scratch files to `.temp/` and delete them before closure submission.
  - Never run `git worktree`, `git push --force`, `git push --force-with-lease`, `git reset --hard` on shared branches, `git filter-repo`, or `git submodule` mutations without explicit written Owner authorisation (authorised worktrees, if ever granted, reside exclusively under `.working-trees/<wo-id>/`).
  - Never write **"tests on tests"** (meta-tests, tautological assertions, or tests verifying test harnesses/mocks rather than real production behaviour).
  - Never recreate legacy `.documents/` or cumulative prose changelogs (`accepted.md`).
- **Separation of `.docs/` and `docs/`:** `.docs/` holds internal burn-down governance (excluded from CI triggers and Vercel uploads). `docs/` holds public product documentation, operator manuals, and provenance ledgers (tested by `pnpm test:docs` and packaged by `scripts/package-release.mjs` — never added to CI `paths-ignore`).
