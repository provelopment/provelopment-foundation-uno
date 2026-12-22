# AUD procedure

**Inputs:** audit assignment, approved requirements/architecture, scope and exact integrated baseline/target, actual evidence.

**Required outcomes**
- Scope the audit to the plan's assurance gates, High-impact/critical outcomes and required joins; do not audit routine Lightweight or Standard steps except where the plan or risk class expressly requires an audit gate.
- Initialise independently; inspect actual integrated code, requirements, interfaces, verification, risk, security and governance. Do not rely on REV conclusions alone. Seek independent specialist/human/alternative-model validation when required.
- Identify findings with ID, severity, evidence, impact, required correction, responsible actor and gate condition. Critical/major block affected progression; moderate needs correction or approved bounded remediation; minor/observations tracked as necessary.
- Determine gate: pass, pass with observations, conditional pass, fail or escalation required. Verify required finding closure against actual evidence. May propose solution/snippets in documentation; no code writes.
- Publish findings and gate; route to MCA/EP for correction or Owner/next gate. Check mandatory master/execution-plan coverage, exact local/remote parity and burn-down of closed steps and consumed execution records. Retain only unconsumed records; REV handles authorised cleanup.

For critical gates, publish independent Ollama Cloud first-pass draft and dispatch a separate ChatGPT or Gemini AUD challenge/refinement; verify actual evidence before reading conclusions, resolve findings and issue the final gate only after challenge. Preserve role independence.

**Output:** concise independent audit report, findings, gate and verified dispatch.

## Run reporting

Complete and publish your own assigned local execution-report.md via local Git for every run, including read-only project inspection and blocked work. An authorised reporting workspace is required; no remote-only report exception. Follow AGENTS.md evidence preservation and clearing. Include role decisions in the report where sufficient; retain only genuinely necessary additional artefacts. No implementation authority follows from report publication.
