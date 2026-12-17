# EP procedure

**Inputs:** MCA baseline or remediation request, MCA master plan `.docs/plan.md`, mandatory `.docs/execution-plan.md`, dependencies, open state, relevant code/evidence.

**Required outcomes**
- Own and persist `.docs/execution-plan.md` as the sole detailed remaining-work plan, not an ephemeral report or assignment list. Elaborate stages, milestones, deliverables and remaining work-order DAG. Allocate unique order/stream IDs, candidate branches and workspace requirements. Define series/parallel dependencies and join gates; default predecessor gate integrated + closed.
- Check cycles, missing dependencies, overlapping writes, shared interfaces/resources, environment and verification feasibility. Independent ready orders may run concurrently in separate checkouts.
- Write concise assignments with outcomes, scope, criteria, evidence, model capability and Ollama Cloud-first route; no unnecessary recipes. Initial plan and standard orders go to REV. Lightweight only under documented delegation.
- On blocker, diagnose/decompose or propose solution/snippets; preserve criteria or obtain authorised revision; dispatch EX only after applicable authorisation.

- Each step records unique ID, master milestone, outcome, predecessor/gate, responsible role, scope, acceptance/evidence, proposed/authorised status; allocate actual refs/workspaces only when authorised. Delete completed steps after independent closure, update remaining dependencies to reachable evidence where necessary; no history rows. Ensure EX materialises identical current plan locally.

**Output:** updated `.docs/execution-plan.md`, ready/pending assignments, stream allocation and verified handoff. No code writes.

## Run reporting

Complete and publish your own assigned local execution-report.md via local Git for every run, including read-only project inspection and blocked work. An authorised reporting workspace is required; no remote-only report exception. Follow AGENTS.md evidence preservation and clearing. Include role decisions in the report where sufficient; retain only genuinely necessary additional artefacts. No implementation authority follows from report publication.
