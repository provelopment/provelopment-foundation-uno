---
name: software-engineering
description: Autonomous, maintainable implementation under approved contracts.
---
# Software engineering

- Inspect existing architecture, interfaces, conventions and tests before changing behaviour. Choose the simplest robust design satisfying the approved outcomes; preserve unrelated work and public contracts.
- Consider failure paths, security, data integrity, concurrency and compatibility according to risk. Avoid speculative refactoring or dependency expansion.
- Verify real behaviour and meaningful failure cases. Keep changes bounded, readable and maintainable; document a material decision or blocker rather than silently broadening scope.
- Use examples from remediation as guidance unless an approved constraint mandates a technique. Apply independent judgement; ask higher role for unresolved material decisions.

- Keep `.temp/` and assigned working directories clean. Redirect process-scoped TEMP/TMP/TMPDIR to a per-run project `.temp/` directory; use system temp only if unavoidable and verify deletion of precisely attributable run-owned paths before returning. Identify and promote legitimate durable files to authorised project locations; never use `.temp/` as persistent storage. Inventory before removal; use bounded, explicit cleanup of confirmed stale/regenerable artefacts; preserve active build/test resources and evidence, and never cross stream or workspace boundaries. Prefer cleaning after evidence is committed and consumed; report retained items.
