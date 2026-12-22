---
name: project-planning
description: Outcome decomposition, dependencies, parallel streams and lean monitoring.
---
# Project planning

- Keep separate MCA master `.docs/plan.md` and EP `.docs/execution-plan.md` in GitHub and persistent local project. The execution plan is mandatory and contains real executable remaining steps, not only milestones or links to assignments.
- Start with measurable project/milestone outcomes, constraints and acceptance. Decompose into independently reviewable deliverables and bounded work orders.
- Use a dependency DAG: unique IDs, explicit predecessor gates, stream IDs, branch/workspace and join conditions. Check cycles, shared writes, interfaces/resources and integration risk. Prefer parallel ready work with genuine isolation; sequence coupled work.
- Risk-calibrate assurance and task granularity against the AGENTS.md routes: Lightweight (non-behavioural, no gate effect) under D1, Standard (default material engineering) under D2–D4, High-impact (architecture, security, contracts, data, release, framework) on the full route, Spike for timeboxed investigation only. Assign one class with a reason; escalate rather than downgrade on uncertainty.
- Reuse accepted evidence for unchanged objects and fold non-blocking observations into the next owning step; do not create governance steps for editorial items.
- Track only remaining work, blockers and dependency proof still needed. Delete completed steps and consumed execution records after independent closure/evidence; preserve history only in Git. Never keep a completed-step register. Avoid repeating requirements or growing narrative logs.
- Remediation should identify the root issue, proposed solution, measurable corrected outcome and needed verification. Provide examples only where useful.
