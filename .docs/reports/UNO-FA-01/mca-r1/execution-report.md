# MCA disposition — UNO-FA-01
Audit plan r1. AUD report at 83ceaf104b8a967f35c770889b17eaf69b729948, .docs/reports/UNO-FA-01/aud-r1/execution-report.md. MCA retrieved report and verified live comm, main 94c8b3ff558f13794993229ac879234d32d6f4f7 and neutral 000a450c40e022a07f25c4c318ba7b2fdcb17843. No independent runtime reproduction or fresh CI by MCA. AUD primarily inspected exact source and reused CI; acceptance requires targeted runtime reproduction where applicable.
Decision: accept FAIL and all eight findings as open remediation candidates, retaining AUD severity pending impact refinement. Block commissioning/release, not independent read-only audits. Consolidate remediation after FA02–09 unless credible immediate production security risk requires Owner escalation. No product changes authorised.
- F01 generic declarative root entry; preserve demo gateway through authoring, no platform hardcoding.
- F02 remove arbitrary product cardinality ceilings, retain justified resource/security limits.
- F03 deterministic provider-independent origin authority preserving host isolation; no external Vercel access.
- F04 declaration-derived health probe and truthful origin classification.
- F05 consistent JSON/Markdown publication visibility, no body prose false refusal; unlisted is not private access control.
- F06 correct Site-qualified analytics authority; FA02/07 investigate cross-Site impact.
- F07 validate installation readiness and preserve shell when optional navigation absent; distinguish missing optional from malformed declarations.
- F08 preference endpoint contract and dictionary confinement; FA02/03/07 examine exploitability. No claim of active exploitation.
O01 fold documentation reconciliation into owning work; O02 examine FA08, no speculative refactor; O03 intentional module registration boundary, examine ordinary authoring in FA03/09 and packaging FA09.
AUD report mislabels later scopes and FA10. Binding plan r1 governs: FA02 routing/publication; FA10 integrated assurance after remediation; actual language and commissioning trials afterwards. Do not repeat FA01 evidence on unchanged trees. No additional review cycle.
Next authority: AUD UNO-FA-02 only, same code pins, report .docs/reports/UNO-FA-02/aud-r1/execution-report.md. Examine routing/publication per plan, targeted synthetic local probes, reuse FA01 findings and extend only with new evidence. No implementation, provider access, live probes, CI dispatch, transmission, spend or deployment. Return MCA. Owner selects Gemini Carbon. Existing governance and streams untouched.
