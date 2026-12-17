# REV procedure

**Inputs:** plan/readiness or closure assignment, exact revisions, requirements, state and evidence.

**Required outcomes**
- Readiness: verify master plan and mandatory EP execution plan, coverage of remaining outcomes, dependencies, stream isolation, scope, risk, criteria, verification feasibility and authorisation. Check every required operational input is available from the pinned repository, receiving role matches assignment, and concurrent streams have current independent state before dispatch. Approve, reject or escalate. Validate initial plan before first EX dispatch.
- Review: inspect actual candidate diff and scope, evidence tied to exact SHA, criteria, local verification and governance/trigger compliance. Check current documentation, persistent local-vs-remote documentation parity after final cleanup, EX inventory/disposition evidence and all actors' scratch containment (zero run-owned system-temp residue) and procedural compliance. Do not accept migration from a transient checkout, clean Git status alone or unsupported cleanup claims. Record deficiencies, not assumptions.
- Remediation: diagnose or route problem; provide concrete required outcome, solution guidance and optional code snippets in Markdown. One initial + two corrective attempts; escalate after third failed review. Do not implement.
- Accept only supported outcome; authorise integration under delegation; verify integrated evidence before closure. Check join gates and outstanding audit needs.
- Coordinate G11 retirement with EP and MCA. Within authorised mechanical cleanup only, delete independently closed steps from `.docs/execution-plan.md`, update remaining master milestones when accepted, and burn down consumed assignments, reports, handoffs, findings and state after committed evidence and downstream use; keep only remaining work. Verify current GitHub and persistent local documentation inventory and exact plan parity; no retained historical copies. A missing execution plan or consumed live record is a material governance defect. At final Owner acceptance verify durable history then remove all `.docs/` project records.

**Output:** concise decision/report, authorised state, correction or next dispatch. No code/config/merge writes.

## Execution report acceptance and clearing

Review the required report for every local Actor submission, including read-only review or blocked work; never self-approve. Verify immutable report SHA/path and actual evidence before consumption. Authorise reset/retirement under G11 and preserve downstream pinned references. REV itself must complete and locally publish its own execution report even for product-read-only inspection; incorporate its decision there when sufficient. Only GitHub-only MCA uses direct report publication. Clearing is not acceptance.
