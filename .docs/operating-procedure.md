# **Master Chief Architect–Led Project Execution and Assurance Procedure — Provelopment Foundation Uno**

**Document type:** Project Operating Procedure (Repository-Tailored Baseline)  
**Applies to:** Provelopment Foundation Uno (`provelopment/provelopment-foundation-uno`)  
**Repository visibility:** Public (Apache License 2.0)  
Technical stack: Node.js 26.x, pnpm 11.6.0, Next.js 16.4.6, React 19.2.9, TypeScript 5.9.3, ESLint 9.39.5 (flat config), Vitest, Playwright 1.65.1  
Baseline commit audited: c44e29c8 (migrating legacy .documents/ governance to .docs/ burn-down model while preserving tested `docs/` product documentation)

# **1\. Purpose**

The primary, non-negotiable purpose of this Project Operating Procedure is to drive Provelopment Foundation Uno to clean, deterministic, and verifiable completion prior to final Owner sealing. Foundation Uno is a specialised, production-grade reference foundation; delivery requires finishing shared Site switching, header and tagline stability, reference-quality demo presentation, and neutral-template synchronisation without architectural degradation.

Governance exists exclusively to accelerate reliable delivery. It must never devolve into self-serving administrative ceremony or generate cumulative bureaucratic overhead. Operating under this procedure establishes the following core delivery outcomes:

* **Coherent plans:** The Master Chief Architect (MCA) maintains a single, unfragmented Master Plan defining the direct critical path to repository sealing.  
* **Bounded work orders:** Every implementation slice is strictly scoped, preventing cross-cutting alterations or exploratory refactoring.  
* **Explicit constraints:** Architectural, layout, and toolchain constraints are enforced before code is authored.  
* **Verified completion:** Slices are accepted exclusively upon passing local verification suites, confirmed raw diffs, and exact Git commit hashes.  
* **Independent audits:** Audits inspect Git history and archived artefacts independently of execution sessions, ensuring true objective assurance.  
* **Controlled rework:** Failed implementations enter an explicit, capped rework circuit breaker rather than unbound iteration loops.  
* **Complete traceability:** Every merged modification links directly to an approved work order, parent milestone, and audit verification record.  
* **Zero architectural drift:** The One-Entity Entity Folder Structure (EFS), hexagonal boundaries, and neutral-template integrity remain permanently protected against scope expansion.

# **2\. Operating model**

The operational model structures execution across five distinct AI agent roles mapped to abstract capability tiers. These five roles supersede and replace the legacy two-role split (`docs/mca-ia/` and `.documents/`) previously deployed in the repository. The operating hierarchy functions strictly beneath Owner governance: the Owner retains exclusive authority over direction, scope approval, visual acceptance, and repository sealing.

| Role | Abstract Tier | Core Function | Primary Accountability | Model Class (Appendix A) |
| :---- | :---- | :---- | :---- | :---- |
| **Master Chief Architect (MCA)** | Tier 1 | Architecture, master planning, milestone decomposition | Whole-system integrity, critical-path progression | Tier 1 (e.g. Gemini 4 Carbon) |
| **Execution Planner (EP)** | Tier 2 | Work-order specification, dependency sequencing | Bounded task scoping, exact instruction clarity | Tier 2 (e.g. Gemini 4 Neon) |
| **Executor (EX)** | Tier 3 | Code authoring, local verification, diff capturing | Deterministic implementation within workspace boundaries | Tier 3 (e.g. DeepSeek 4.1 Flash) |
| **Reviewer (REV)** | Tier 2 | Scope validation, circuit breaking, closure acceptance | Strict diff-boundary verification, standard adherence | Tier 2 (e.g. Gemini 4 Neon) |
| **Auditor (AUD)** | Tier 1 | Milestone assurance, provenance, release audits | Independent verification from Git history and archives | Tier 1 (e.g. Gemini 4 Carbon) |

# **3\. Role definitions and responsibilities**

## **3.1 Master Chief Architect (MCA) — Tier 1**

* **Purpose:** Provide ultimate technical direction and maintain whole-system architectural integrity across Provelopment Foundation Uno.  
* **Responsibilities:**  
  * Maintain the single active Master Plan (`.docs/00-master-plan/master-plan.md`) and burn-down milestone definitions.  
  * Protect repository invariants (`BLUEPRINT.md`, One-Entity EFS boundaries, and hexagonal separation).  
  * Evaluate audit findings and author architectural decisions or plan adjustments.  
  * Authorise progression across major audit gates.  
* **Authoritative outputs:** Master Plan, Milestone Definitions (`.docs/00-master-plan/milestones/`), Architecture Decision Records (`.docs/01-architecture/adrs/`), and Audit Gate Authorisations.  
* **Authority boundary:** May not execute code directly; may not bypass Owner acceptance for repository sealing or commercial scope alterations.

## **3.2 Execution Planner (EP) — Tier 2**

* **Purpose:** Translate milestone objectives into concrete, bounded, and deterministic work orders.  
* **Responsibilities:**  
  * Author work orders conforming strictly to the 14-section standard.  
  * Define precise file boundaries, constraints, starting conditions, and expected evidence for each task.  
  * Sequence dependencies and manage active work order queues within `.docs/02-work-orders/active/`.  
  * Incorporate Reviewer and Auditor feedback when revising rejected or reworked specifications.  
* **Authoritative outputs:** Standard Work Orders, Lightweight Work Orders, and Spike Briefs (`.docs/02-work-orders/active/WO-*.md`).  
* **Authority boundary:** May not execute source code or mark work orders as `Closed`.

## **3.3 Executor (EX) — Tier 3**

* **Purpose:** Implement authorised work orders within local repository boundaries with zero deviation from instructions.  
* **Responsibilities:**  
  * Create dedicated task branches matching `wo/<id>-<slug>`.  
  * Execute code modifications strictly within specified path boundaries.  
  * Execute mandatory local verification commands: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and targeted test suites (`test:bootstrap`, `test:architecture`, `test:boundaries`, `test:docs`, `test:http`).  
  * Capture raw execution evidence, including unedited exit codes, exact commit SHAs, and raw `git diff --stat`.  
  * Author comprehensive Execution Reports (`.docs/03-execution/reports/EXEC-*.md`).  
* **Authoritative outputs:** Implementation commits, Execution Reports.  
* **Authority boundary and strict prohibitions:**  
  * Strictly prohibited from writing or reading outside `<project-root>`.  
  * Strictly prohibited from leaving transient files outside `<project-root>/.temp/`, or failing to delete them prior to closure submission.  
  * Strictly prohibited from executing `git worktree`, `git push --force`, `git reset --hard` (on shared branches), or destructive Git operations without explicit Owner authorisation.  
  * Strictly prohibited from pushing unverified commits or triggering wasteful remote GitHub Actions CI or Vercel preview builds.  
  * Strictly prohibited from writing **"tests on tests"** (meta-tests, tautological assertions, or tests asserting the internal mechanics of test mocks/fixtures rather than actual production behaviour).

## **3.4 Reviewer (REV) — Tier 2**

* **Purpose:** Perform objective, diff-first verification of executed work against authorised work orders.  
* **Responsibilities:**  
  * Execute deterministic scope boundary checks using `git diff --name-only <base-sha>..HEAD` before conducting qualitative reviews.  
  * Validate that all verification commands executed cleanly locally with zero warnings or errors.  
  * Verify absolute absence of tautological "tests on tests".  
  * Enforce the 2-cycle rework circuit breaker strictly.  
  * Move accepted work orders from `.docs/02-work-orders/active/` to `.docs/02-work-orders/archive/`.  
  * Update `.docs/state-ledger.md` to reflect completed items and maintain the burn-down state.  
* **Authoritative outputs:** Work-Order Review Reports (`.docs/04-reviews/reports/REV-*.md`), updated state ledger.  
* **Authority boundary:** May not author production code; may not approve diffs that exceed the authorised scope boundary without formal EP amendment.

## **3.5 Auditor (AUD) — Tier 1**

* **Purpose:** Conduct independent verification across milestones, integration points, and final repository sealing.  
* **Responsibilities:**  
  * Audit completed work exclusively from `.docs/02-work-orders/archive/`, `.docs/03-execution/reports/`, `.docs/04-reviews/reports/`, and Git history (`git log`, tags, `git diff <baseline>..<target>`).  
  * Verify repository compliance against the Apache License 2.0, clean copyright notices, and dependency security.  
  * Perform full-scope regression audits against Uno's Core, Shell, and Entity layers.  
  * Validate production package distribution artefacts generated by `scripts/package-release.mjs`.  
* **Authoritative outputs:** Milestone Audit Reports and Sealing Audit Reports (`.docs/05-audits/reports/AUD-*.md`).  
* **Authority boundary:** Operates independently of active execution sessions; holds veto power over milestone progression pending corrective action on Critical or Major findings.

# **4\. Project execution lifecycle**

The execution lifecycle comprises eight discrete stages. Progression between stages requires explicit handoffs. To maintain stateless AI agent independence, every stage concludes with the **Two-Step Handoff Rule**:

1. **Persist artefact:** Write and commit the stage artefact into the appropriate `.docs/` path.  
2. **Emit handoff block:** Output a standardised, copy-pasteable `NEXT-AGENT HANDOFF` block to initialise the succeeding session.

```
+-----------------------------------------------------------------------------------+
|                            STAGE 1: MASTER PLAN (MCA)                             |
+-----------------------------------------------------------------------------------+
                                         |
                                         v
+-----------------------------------------------------------------------------------+
|                        STAGE 2: EXECUTION PLANNING (EP)                           |
+-----------------------------------------------------------------------------------+
                                         |
                                         v
+-----------------------------------------------------------------------------------+
|                  STAGE 3: WORK-ORDER REVIEW & AUTHORISATION (REV)                 |
+-----------------------------------------------------------------------------------+
                                         |
                                         v
+-----------------------------------------------------------------------------------+
|                         STAGE 4: IMPLEMENTATION (EX)                              |
+-----------------------------------------------------------------------------------+
                                         |
                                         v
+-----------------------------------------------------------------------------------+
|                       STAGE 5: EXECUTION REVIEW (REV)                             |
|              [Circuit Breaker: Max 2 Cycles -> Escalation to MCA]                 |
+-----------------------------------------------------------------------------------+
                                         |
                                         v
+-----------------------------------------------------------------------------------+
|                  STAGE 6: INDEPENDENT AUDIT (AUD - Git & Archive)                 |
+-----------------------------------------------------------------------------------+
                                         |
                                         v
+-----------------------------------------------------------------------------------+
|                 STAGE 7: CORRECTIVE ACTION & PLAN REFINEMENT (MCA)                |
+-----------------------------------------------------------------------------------+
                                         |
                                         v
+-----------------------------------------------------------------------------------+
|                   STAGE 8: MILESTONE COMPLETION & OWNER SEALING                   |
|                  [Reserved exclusively for Human Repository Owner]                |
+-----------------------------------------------------------------------------------+
```

## **Stage details**

* **Stage 1: Master Plan (MCA):** Establishes the unfragmented sequence of milestones in `.docs/00-master-plan/master-plan.md` to drive Uno to release readiness.  
* **Stage 2: Execution Planning (EP):** Decomposes the active milestone into bounded work orders saved to `.docs/02-work-orders/active/WO-<CLASS>-<NUM>-<slug>.md`.  
* **Stage 3: Work-Order Review & Authorisation (REV):** Assesses the work order for bounded scope, unambiguous instructions, and explicit verification criteria. Standard work orders require formal approval before implementation; lightweight work orders may bypass this stage if pre-authorised.  
* **Stage 4: Implementation (EX):** Branch initialised (`wo/<id>-<slug>`). Executor applies code changes, runs full local verification suites, captures raw outputs and diff statistics, and submits an Execution Report (`.docs/03-execution/reports/EXEC-<NUM>-r<cycle>.md`).  
* **Stage 5: Execution Review (REV):** Reviewer validates the diff boundary via `git diff --name-only <base-sha>..HEAD`, confirms local test outputs, verifies absence of meta-tests, and determines whether criteria are met. Applies the 2-cycle circuit breaker: if rework fails twice, the task escalates immediately to the MCA. Upon acceptance, moves work order to `.docs/02-work-orders/archive/` and updates `.docs/state-ledger.md`.  
* **Stage 6: Independent Audit (AUD):** Auditor inspects Git history and archived artefacts to evaluate milestone integrity, architectural adherence, and cross-cutting stability.  
* **Stage 7: Corrective Action & Plan Refinement (MCA):** MCA evaluates audit findings, authors corrective work orders or ADRs, and burns down completed scope from the active Master Plan.  
* **Stage 8: Milestone Completion & Owner Sealing:** The human repository Owner performs final live web visual verification, reviews audit results, and seals the milestone or release.

# **5\. Work-order standard**

## **5.1 Work-order classes**

| Attribute | Standard Work Order | Lightweight Work Order | Timeboxed Spike |
| :---- | :---- | :---- | :---- |
| **Identifier format** | `WO-STD-<num>-<slug>` | `WO-LTW-<num>-<slug>` | `WO-SPK-<num>-<slug>` |
| **Required sections** | Full 14-section specification | 5 core fields (Scope, Task, Files, Verification, Criteria) | Context, Question, Timebox, Constraints, Deliverable |
| **Stage 3 Review** | Mandatory before implementation | Optional (pre-authorised by EP for low-risk tasks) | Mandatory before execution begins |
| **Typical application** | Architecture, EFS, multi-site routing, core components | Documentation typo fixes, isolated copy updates, static styles | Performance discovery, bundler evaluation, API feasibility |
| **Production merge** | Yes, subject to Stage 5 Review | Yes, subject to Stage 5 Review | No; prototype code discarded, findings note recorded |

## **5.2 Standard work-order specification**

A Standard Work Order must contain all 14 standardised sections:

| \# | Section Name | Specification Content Requirements |
| :---- | :---- | :---- |
| 1 | **Identification** | Work-order ID, Title, Class, Target Milestone, Assignee Tier, Branch Name. |
| 2 | **Traceability** | Parent Milestone link, related ADRs, issue tickets, and baseline commit SHA. |
| 3 | **Objective** | Single-sentence declarative summary of the exact intended production outcome. |
| 4 | **Background** | Technical context, problem statement, and rationale for modification. |
| 5 | **Scope Boundary** | Explicit whitelist of files/directories permitted for modification. All others forbidden. |
| 6 | **Starting Conditions** | Required repository state, base commit SHA, and prerequisites before editing. |
| 7 | **Instructions** | Step-by-step implementation sequence with explicit algorithmic or structural requirements. |
| 8 | **Constraints** | Prohibited patterns (no external network calls, no bespoke Site CSS, no meta-tests). |
| 9 | **Acceptance Criteria** | Deterministic conditions required for sign-off (e.g. exit code 0, 100% type check). |
| 10 | **Verification Gate** | Required local test suites to run. Explicit prohibition against "tests on tests". |
| 11 | **Evidence Required** | Mandatory format for output: exact commit SHA, unedited test outputs, `git diff --stat`. |
| 12 | **Completion Conditions** | Conditions under which Executor stops work and submits Execution Report. |
| 13 | **Dependencies** | Upstream work orders that must be closed prior to initialisation. |
| 14 | **Escalation Path** | Designated triggers for immediate cessation of work and escalation to MCA. |

## **5.3 Repository isolation and concurrency controls**

* **Git branching standard:** Standard local branches (`wo/<id>-<slug>`) are the sole default mechanism for task isolation.  
* **Strictly prohibited operations:** The following operations are strictly prohibited unless accompanied by explicit, written Owner authorisation:  
  * `git worktree` creation or modification.  
  * `git push --force` or `git push --force-with-lease`.  
  * `git reset --hard` on unbacked or shared commits.  
  * History alteration or rebase on shared integration branches.  
  * `git filter-repo` or destructive repository rewriting.  
  * `git submodule` alterations.  
* **Authorised worktree isolation:** If the Owner explicitly authorises worktrees for parallel verification, they must reside exclusively within `<project-root>/.working-trees/<wo-id>/`.  
* **Toolchain exclusion:** The directories `.working-trees/` and `.temp/` must be completely ignored across toolchains:  
  * `.gitignore` and `.vercelignore`: Ignore entries added.  
  * `tsconfig.json`: Add to `exclude` array.  
  * `eslint.config.mjs`: Ignore patterns registered.  
  * Vitest configuration: `--exclude "**/.temp/**"` and `--exclude "**/.working-trees/**"` enforced.

## **5.4 Workspace containment and temporary file hygiene**

* **Containment:** AI agents and execution scripts are strictly forbidden from reading, writing, or executing commands outside `<project-root>`.  
* **Scratch hygiene:** Any temporary, intermediate, or scratch files generated during code generation, debugging, or validation must reside exclusively in `<project-root>/.temp/`.  
* **Pre-closure sanitisation:** Before submitting a work order for closure review, the Executor must delete all files inside `.temp/` and confirm via `git status --ignored` that no untracked artefacts remain.

# **6\. GitHub, Local-First Verification, and CI/CD Governance (Uno Public Repository)**

## **6.1 Local-First Processing Policy (Windows and Linux)**

Local verification is the primary line of defense. Because Foundation Uno targets both Windows and Linux developers, all scripts and test suites must operate cross-platform without POSIX-specific shell dependencies.

Before any commit is pushed to GitHub, the Executor must run and pass the following commands locally:

1. `pnpm lint` — Enforces zero ESLint 9 flat-config errors or warnings.  
2. `pnpm typecheck` — Validates TypeScript 5.9.3 compilation with strict checking.  
3. `pnpm test` — Executes the core Vitest suite.  
4. `pnpm build` — Verifies Next.js 16.4.6 static export and production compilation.  
5. **Targeted suites (as applicable to scope):**  
   * `pnpm test:bootstrap` — Verifies repository initialisation and template hygiene.  
   * `pnpm test:architecture` — Validates hexagonal layering and dependency rules.  
   * `pnpm test:boundaries` — Asserts strict One-Entity EFS isolation.  
   * `pnpm test:docs` — Validates public product documentation integrity.  
   * `pnpm test:http` — Validates route and header handlers.

## **6.2 Public Repository CI Governance**

Provelopment Foundation Uno is hosted as a **Public** GitHub repository (`provelopment/provelopment-foundation-uno`) under the Apache License 2.0. While standard GitHub-hosted runners incur zero direct compute billing for public open-source repositories, unconstrained CI consumption is strictly prohibited. Wasteful automation degrades platform goodwill, pollutes commit statuses, and obscures real regressions. CI workflows (`verify-bootstrap.yml`, `verify-u01.yml`) must run exclusively on pull requests ready for review and merges to protected target branches (`main`). Intermediate, unverified commits must never be pushed to remote branches.

## **6.3 Pragmatic GitHub Workflow Controls**

All GitHub Actions workflow files must enforce the following controls:

* **Concurrency groups:** Workflows must declare top-level concurrency cancellation:

```
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
```

* **Job timeouts:** Every job must define an explicit `timeout-minutes: 10` (or lower) to prevent hanging test runners.  
* **Draft PRs and local branches:** Work in progress must remain on local branches or be marked as GitHub Draft Pull Requests to suppress automated execution where configured.  
* **Paths filtering:** Remote CI must ignore governance documentation, repository readmes, and static content that does not affect runtime bundles. Specifically, workflows must configure `paths-ignore`:  
  * `.docs/**` (governance, plans, work orders, review reports)  
  * `AGENTS.md`, `README.md`  
  * `deployment/efs/**`, `deployment/content/**`, `deployment/i18n/**`, `deployment/*.config.json`  
  * `public/**`  
* **Deliberate retention of `docs/**`:** The public product documentation path `docs/**` must **never** be added to `paths-ignore`. The test suite `pnpm test:docs` and packaging script `scripts/package-release.mjs` directly evaluate and package `docs/`. Any alteration to `docs/` must trigger complete verification.

## **6.4 Downstream Deployment Controls (Vercel)**

* **Ignore rules:** The repository root `.vercelignore` must explicitly list:

```
.docs/
.temp/
.working-trees/
tests/
.github/
```

* **Preview suppression:** Non-PR branch pushes must not trigger automatic Vercel preview deployments.  
* **Pre-push build requirement:** An Executor may not open or update an active PR triggering Vercel without first attaching local proof of a successful `pnpm build`.  
* **Zero transmitting integrations:** External transmitting integrations (outbound contact email dispatch, live webhooks, production telemetry) must remain deactivated or mocked unless separately authorised in writing by the Owner.

# **7\. Work-order state machine**

Work orders transition through ten formal states. Transitions are strictly validated against role permissions.

```
       [ Draft ]
           | (Author: EP)
           v
[ Submitted for Review ] ------------------------+
     |                  |                       |
     | (REV: Approve)   | (REV: Conditionally)  | (REV: Reject)
     v                  v                       v
[ Approved ]   [ Approved with Cond. ]     [ Rejected ]
     \                  /
      \                / (Authorisation confirmed)
       v              v
      [ In Execution ] <------------------------+
             |                                  |
             | (Executor finishes work)         | (Cycle 1 Rework)
             v                                  |
[ Submitted for Closure Review ]                |
     |                  |                       |
     | (REV: Accept)    | (REV: Fail Cycle 1)   |
     v                  +-----------------------+
 [ Closed ]             |
                        | (REV: Fail Cycle 2)
                        v
                 [ Escalated ] -------------> (MCA Intervention / Re-plan)
```

| State | Description | Permitted Actor | Transition Trigger |
| :---- | :---- | :---- | :---- |
| `Draft` | Initial formulation of task specification. | EP | Authoring complete. |
| `Submitted for Review` | Work order queued for Stage 3 validation. | EP | Transmitted to Reviewer. |
| `Approved` | Specification passed validation; ready for execution. | REV | Formal sign-off. |
| `Approved with Conditions` | Minor clarifications required; execution permitted with noted constraints. | REV | Conditional sign-off. |
| `Rejected` | Specification flawed or out of scope; returned for rewrite. | REV | Review rejection. |
| `In Execution` | Active branch created; Executor actively modifying code. | EX | Execution start. |
| `Submitted for Closure Review` | Code complete, verified locally, Execution Report authored. | EX | Handoff to Reviewer. |
| `Rework Required` | Review identified defects or missing evidence (Cycle 1). | REV | Reviewer rejection. |
| `Escalated` | Circuit breaker tripped (Cycle 2 failure) or out-of-scope block encountered. | REV / EX | Automatic trigger. |
| `Closed` | Verified complete, diff bounded, moved to archive. | REV | Final sign-off. |

## **Immutability rule for closed work orders**

Once a work order reaches `Closed`, its markdown artefact in `.docs/02-work-orders/archive/` is permanently immutable. No agent may modify, append to, or re-open an archived work order. Any subsequent correction or follow-up requirement must be initiated as a new work order.

## **The 2-cycle rework circuit breaker**

To prevent endless degradation loops and prompt drift, work orders are subject to a strict 2-cycle circuit breaker:

1. **Cycle 1:** If the Reviewer rejects a closure submission, the work order enters `Rework Required`. The Executor is granted exactly one remediation attempt to resolve specific listed defects.  
2. **Cycle 2:** If the remediated submission fails review a second time, the Reviewer is strictly prohibited from re-issuing `Rework Required`. The work order must transition immediately to `Escalated`.  
3. **Resolution:** An escalated work order halts all branch execution. The MCA must intervene to determine root cause:  
   * Decompose the work order into smaller, simpler slices.  
   * Rewrite the specification to resolve ambiguities.  
   * Execute a documented one-off Tier 3 → Tier 2 promotion, assigning implementation to an advanced agent tier.

# **8\. Review and audit independence**

Objectivity requires structural separation between implementation and evaluation.

* **Reviewer vs. Auditor separation:**  
  * The **Reviewer (REV)** operates at task level during active cycles, focusing on code diffs, scope compliance, and verification outputs for individual work orders.  
  * The **Auditor (AUD)** operates at milestone level, auditing the integrated whole, provenance, documentation, and licensing across the entire repository.  
* **Tier 1 (MCA / AUD) session isolation:** To prevent cognitive contamination, an agent session acting as MCA or Auditor must run in a pristine context window without memory of prior execution dialogues.  
* **Tier 2 (EP / REV) anti-drift controls:** Reviewers must perform diff-first analysis. The Reviewer reads the raw Git diff before reading the Executor's prose report, verifying that code speaks for itself.  
* **Standardised Context Packs:** Agents must be initialised with minimal, standardised context files (`BLUEPRINT.md`, active work order, target milestone) rather than bloated conversational histories.  
* **Archive and Git history inspection:** Auditors inspect what is actually committed and archived (`.docs/02-work-orders/archive/`, `git log`, `git show`), disregarding uncommitted scratch state.

## **8.1 Message-passing and session handoff protocol**

Every agent handoff must conclude by printing an unedited, copy-pasteable handoff block formatted as follows:

```
### NEXT-AGENT HANDOFF
* **Current Stage:** [e.g. Stage 4: Implementation]
* **Target Role:** [e.g. Reviewer (REV - Tier 2)]
* **Active Work Order:** [e.g. WO-STD-014-shared-nav-header]
* **Target Branch:** [e.g. wo/014-shared-nav-header]
* **Base Commit SHA:** [e.g. c44e29c8f12a3d4e5b6c7d8e9f0a1b2c3d4e5f6a]
* **Head Commit SHA:** [e.g. a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0]
* **Artefacts Produced:**
  * `.docs/03-execution/reports/EXEC-014-r0.md`
* **Local Verification Status:**
  * `pnpm lint`: PASS (0 errors, 0 warnings)
  * `pnpm typecheck`: PASS (0 errors)
  * `pnpm test`: PASS (142 tests passed)
  * `pnpm build`: PASS (Next.js export clean)
* **Required Next Action:** Execute Stage 5 Closure Review; enforce diff boundary `git diff --name-only c44e29c8..HEAD`.
```

# **9\. Audit scheduling and progression gates (Uno-Calibrated)**

Progression across repository phases requires passing four calibrated audit gates. Each gate requires an independent audit report authored by the Auditor and formal sign-off by the MCA.

```
[ Gate 1: Governance Migration ] 
              |
              v
[ Gate 2: Presentation & Shared Nav ] 
              |
              v
[ Gate 3: Neutral Template Sync ] 
              |
              v
[ Gate 4: Final Sealing & Release ]
```

## **Gate 1: Governance & Workflow Migration Gate**

* **Scope:** Audit the complete migration from legacy `.documents/` to the `.docs/` burn-down model.  
* **Verification items:**  
  * Confirm `.documents/` is safely removed from active tracking.  
  * Verify `verify-bootstrap.mjs` and `tests/bootstrap.test.mjs` reflect current repository rules and pass cleanly.  
  * Verify toolchain exclusion configs (`.gitignore`, `.vercelignore`, `tsconfig.json`, `eslint.config.mjs`, Vitest).  
  * Verify CI workflow files include concurrency, timeouts, and correct path filters while preserving `docs/**`.

## **Gate 2: Presentation & Shared Navigation Completion Audit**

* **Scope:** Audit shared Site switching, header and tagline presentation, and reference-quality demo capabilities.  
* **Verification items:**  
  * Verify seamless Site switching across configured demo sites with zero client-side layout flashing.  
  * Verify header and tagline stability across bar and sidebar compositions on both desktop and mobile viewports.  
  * Assert that shared presentation components do not utilise bespoke per-Site CSS overrides or hard-coded entity branching.  
  * Verify zero regressions in core EFS isolation or Shell rendering.

## **Gate 3: Neutral Template Synchronisation Audit**

* **Scope:** Audit synchronisation between the Foundation platform engine and the neutral consumer template.  
* **Verification items:**  
  * Verify generic platform bug fixes and component enhancements are carried cleanly into the neutral template.  
  * Assert that neutral template branding, configuration, and content remain strictly neutral and unpolluted by demo-specific metadata.  
  * Execute full verification suites across the neutral template configuration.

## **Gate 4: Final Sealing & Release-Readiness Audit**

* **Scope:** Comprehensive pre-release audit prior to Owner sealing.  
* **Verification items:**  
  * Capture and record the exact release commit SHA.  
  * Verify Apache License 2.0 headers, notices, and third-party provenance.  
  * Validate release packaging generated by `scripts/package-release.mjs`.  
  * Confirm live Vercel HTTP headers, security policies, and browser rendering behaviour.  
  * Present completed audit dossier to the repository Owner for visual acceptance and final Git tag sealing.

# **10\. Finding severity and corrective action**

Audit and review findings are classified across five distinct severity levels:

| Severity Level | Definition | Impact on Progression | Remediation Timeframe |
| :---- | :---- | :---- | :---- |
| **Critical** | Core architectural violation, broken build, security vulnerability, licensing defect. | Absolute blocker. All progression halts immediately. | Immediate; priority over all other tasks. |
| **Major** | Acceptance criteria missed, broken navigation state, test failure, missing evidence. | Blocks active work-order closure and milestone audit. | Remediated within current milestone cycle. |
| **Moderate** | Non-critical layout discrepancy, minor performance regression, incomplete docs. | Work order may close conditionally if approved by REV. | Scheduled in subsequent work order. |
| **Minor** | Code style inconsistency, formatting flaw, comment typo, non-functional cosmetic issue. | Non-blocking. Does not impede progression. | Remediated during routine maintenance. |
| **Observation** | Informational suggestion, potential optimisation, architectural consideration for future. | Non-blocking. Informational only. | Logged in architecture backlog for review. |

## **Evidence-based closure rules**

A finding is cleared if and only if verifiable, documented evidence is provided. Verbal assertions or promises of future fixes are unacceptable. Remediation requires an attached commit SHA, raw diff, and passing verification command output.

# **11\. Change control and architectural protection**

Provelopment Foundation Uno enforces strict architectural invariants:

* **Protected assets:** `BLUEPRINT.md`, One-Entity EFS boundaries, and hexagonal separation layers (Core, Shell, Entity) may not be modified without explicit MCA authorisation and an approved Architecture Decision Record (ADR).  
* **Architectural Decision Records (ADRs):** Significant architectural modifications, toolchain updates, or boundary changes must be documented in `.docs/01-architecture/adrs/ADR-XXX-<slug>.md`.  
* **No prose changelogs:** Cumulative narrative changelogs (such as legacy `accepted.md` files) are permanently banned. Project history and architectural evolution are tracked exclusively through clean Git commits and versioned ADRs.

# **12\. Documentation, Burn-Down Model, and Traceability**

## **12.1 Separation of `.docs/` and `docs/`**

The repository maintains an absolute distinction between internal governance documentation and published product documentation:

* **`.docs/` (Internal Governance):** Contains master plans, milestones, active/archived work orders, review reports, and audit files. Excluded from CI triggers (via `paths-ignore`) and excluded from Vercel deployments (via `.vercelignore`).  
* **`docs/` (Product Documentation):** Contains public architectural explanations, operator manuals, setup guides, and repository runbooks. Tested continuously by `pnpm test:docs` and packaged for downstream distribution by `scripts/package-release.mjs`.

## **12.2 The Burn-Down Documentation Model**

To eliminate stale documentation and prevent administrative overhead, active governance files operate strictly on a burn-down basis:

* The active Master Plan (`master-plan.md`), milestone files, and `state-ledger.md` contain **only remaining open work**.  
* As work orders are closed, they are moved to `.docs/02-work-orders/archive/` and struck from the active queue.  
* Upon milestone completion, active files burn down to empty.  
* Legacy cumulative records (such as `.documents/plan/history/accepted.md`) are retired into Git history.

## **12.3 Directory layout**

```
provelopment-foundation-uno/
├── .docs/                               # Internal Governance (Burn-Down)
│   ├── 00-master-plan/
│   │   ├── master-plan.md               # Active burn-down master plan
│   │   └── milestones/                  # Active milestone specifications
│   ├── 01-architecture/
│   │   └── adrs/                        # Architecture Decision Records
│   ├── 02-work-orders/
│   │   ├── active/                      # Open work orders currently in flight
│   │   └── archive/                     # Permanently closed, immutable work orders
│   ├── 03-execution/
│   │   └── reports/                     # Executor reports (EXEC-*.md)
│   ├── 04-reviews/
│   │   └── reports/                     # Reviewer reports (REV-*.md)
│   ├── 05-audits/
│   │   └── reports/                     # Auditor reports (AUD-*.md)
│   ├── templates/                       # Standardised markdown templates
│   └── state-ledger.md                  # Active queue tracking ledger
├── docs/                                # Public Product Documentation (Tested & Packaged)
│   ├── architecture/
│   ├── operations/
│   └── provenance/
├── .temp/                               # Ephemeral scratch workspace (Gitignored)
└── .working-trees/                      # Isolated worktrees if Owner-authorised (Gitignored)
```

## **12.4 Role-Based File Access Control (RBAC) Matrix**

| Path Pattern | MCA | EP | EX | REV | AUD |
| :---- | :---- | :---- | :---- | :---- | :---- |
| `.docs/00-master-plan/**` | **R/W** | R | R | R | R |
| `.docs/01-architecture/**` | **R/W** | R | R | R | R |
| `.docs/02-work-orders/active/**` | R | **R/W** | R | **R/W (state)** | R |
| `.docs/02-work-orders/archive/**` | R | R | R | **Create (move)** | R |
| `.docs/03-execution/reports/**` | R | R | **R/W** | R | R |
| `.docs/04-reviews/reports/**` | R | R | R | **R/W** | R |
| `.docs/05-audits/reports/**` | R | R | R | R | **R/W** |
| `.docs/state-ledger.md` | R | **R/W** | R | **R/W** | R |
| `src/**` (Source Code) | R | R | **R/W (scoped)** | R | R |
| `tests/**` (Test Suites) | R | R | **R/W (scoped)** | R | R |
| `docs/**` (Product Docs) | R | R | **R/W (scoped)** | R | R |

## **12.5 Scope enforcement and metadata standards**

* **Deterministic scope check:** The Reviewer must enforce task isolation using the exact diff whitelist:

```
git diff --name-only <base-sha>..HEAD
```

  If any file outside the work order's authorised scope boundary appears in the output, the review is failed immediately.


* **Mandatory YAML frontmatter:** Every work order, execution report, and review report must include standard YAML frontmatter:

```
---
id: WO-STD-014
class: Standard
status: In Execution
milestone: M-02
branch: wo/014-shared-nav-header
rework_cycle: 0
base_commit: c44e29c8f12a3d4e5b6c7d8e9f0a1b2c3d4e5f6a
updated_by: EX-Tier3
---
```

* **Naming conventions:** Artefacts must preserve revision history using deterministic numbering: `WO-<CLASS>-<NUM>-<slug>.md`, `EXEC-<NUM>-r<cycle>.md`, `REV-<NUM>-r<cycle>.md`, `AUD-<MILESTONE>-<type>.md`.

# **13\. Operating principles**

1. **One source of direction:** The Master Chief Architect maintains a single, unified Master Plan. Conflicting tasks are strictly prohibited.  
2. **Explicit work authorisation:** No code or configuration changes may occur without an authorised, numbered work order.  
3. **Bounded execution:** Executors operate strictly within explicitly whitelisted file boundaries. Unauthorised refactoring is rejected on sight.  
4. **Evidence-based acceptance:** Acceptance requires raw, unedited command execution outputs, exact Git SHAs, and clean diff statistics.  
5. **Independent assurance:** Reviews and audits are conducted independently of implementation sessions to ensure uncompromised objectivity.  
6. **Controlled correction:** Rework is strictly bounded by a 2-cycle circuit breaker. Persistent failures escalate to the MCA.  
7. **No silent scope expansion:** Feature enhancements or unsolicited improvements outside the work order boundary are prohibited.  
8. **Preservation of existing work:** Existing tested behaviours, One-Entity EFS boundaries, and hexagonal separation must not be broken or compromised.  
9. **Honest reporting:** Failures, warnings, and unexecuted tests must be reported transparently. Fabricating or omitting evidence results in immediate rejection.  
10. **Human governance:** High-level strategic control, visual presentation acceptance, and repository sealing remain reserved exclusively for the human Owner.  
11. **Local-first verification & compute frugality:** All linting, typing, tests, and builds must pass locally prior to remote push. CI compute is treated as a scarce resource.  
12. **Strict workspace containment & Git discipline:** Operations outside `<project-root>` are banned. Scratch files remain in `.temp/` and must be cleared prior to closure. Advanced Git operations require explicit Owner authorisation.  
13. **Delivery primacy & lean process:** Governance exists to deliver working software. Process that does not directly protect quality or delivery speed must be eliminated.  
14. **Absolute prohibition of "tests on tests":** Tests must validate actual system behaviour, component contracts, and application rendering. Tautological tests, meta-tests, or tests verifying test harnesses are forbidden.  
15. **Burn-down documentation discipline:** Active governance files reflect only work in flight and burn down toward empty. Historical records live in Git.

# **14\. Definition of success**

The execution of Provelopment Foundation Uno achieves success when the following conditions are verifiably satisfied:

* Shared Site switching functions seamlessly across all configured profiles without layout flickering, state corruption, or hardcoded branch conditions.  
* Header navigation and tagline presentation are visually stable and responsive across bar and sidebar layouts on both desktop and mobile form factors.  
* Reference-quality demo capabilities are fully functional without bespoke per-Site CSS hacks.  
* The generic neutral consumer template is completely synchronised with platform engine updates while remaining strictly neutral in content and configuration.  
* The One-Entity EFS architecture and hexagonal boundaries remain pristine with zero regressions.  
* All automated test suites (`test:bootstrap`, `test:architecture`, `test:boundaries`, `test:docs`, `test:http`, `test`, `build`) execute cleanly across both Windows and Linux environments.  
* All active governance queues in `.docs/` burn down cleanly to empty.  
* The Auditor executes a clean Sealing Audit (Gate 4), and the human repository Owner conducts live web visual acceptance and formally seals the release commit.

# **15\. Standard artefact templates**

Standardised markdown templates are located in `.docs/templates/` and must be utilised for all governance artefacts:

* **Master Plan:** `.docs/templates/master-plan-template.md` — High-level milestone mapping and burn-down roadmap.  
* **Milestone Definition:** `.docs/templates/milestone-template.md` — Scope boundary, acceptance gates, and work-order manifests for milestones.  
* **Work Order (Standard, Lightweight, Spike):** `.docs/templates/work-order-template.md` — Authorised task specifications with 14-section or lightweight structures.  
* **Execution Report:** `.docs/templates/execution-report-template.md` — Raw verification logs, commit SHAs, and diff statistics authored by Executors.  
* **Review Report:** `.docs/templates/review-report-template.md` — Scope boundary verification and acceptance decisions authored by Reviewers.  
* **Audit Report:** `.docs/templates/audit-report-template.md` — Independent gate assessments and provenance audits authored by Auditors.

# **Appendix A: Model Tier Configuration**

The following table defines the AI model assignments mapped to the abstract capability tiers. Tier assignments may be updated only through formal MCA approval and ADR recording.

| Abstract Capability Tier | Designated Model Class | Context Window & Traits | Operational Roles Assigned |
| :---- | :---- | :---- | :---- |
| **Tier 1: Architectural & Assurance Tier** | Gemini 4 Carbon | High-capacity reasoning, deep architectural synthesis, long-context repository evaluation. | Master Chief Architect (MCA), Auditor (AUD) |
| **Tier 2: Planning & Review Tier** | Gemini 4 Neon | Rapid deterministic reasoning, strict schema compliance, precise diff-boundary analysis. | Execution Planner (EP), Reviewer (REV) |
| **Tier 3: Execution Tier** | DeepSeek 4.1 Flash | High-speed code generation, disciplined file-bounded execution, exact command log reproduction. | Executor (EX) |

