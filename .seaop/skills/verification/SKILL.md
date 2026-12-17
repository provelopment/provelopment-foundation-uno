---
name: verification
description: Local-first reproducible evidence and cost-controlled remote gates.
---
# Verification

- Map acceptance criteria to meaningful checks. Use project manifest for lint, type, functional, integration, security/architecture and build as applicable; do not run irrelevant checks for ceremony.
- Record exact candidate/integrated SHA, OS/toolchain, commands, exit codes, actual results and evidence path. Distinguish pass, fail and not run. Redact sensitive output transparently.
- Reverify affected checks after material code/config/dependency changes or rebases. Review actual changes, not only report claims.
- Classify at bootstrap: public/no deployment, public/deployment, or private. Standard free public GitHub CI MAY run pragmatically (including hosted Windows/Linux checks and security schedules); no per-run cost approval or mandatory dual-local prerequisite. Public/deployed: isolate free CI from preview/production deployments; require cost-conscious authorised deployment gates. Private: strict minimisation, local Windows AND Linux proof before remote CI, explicit Owner approval. Paid runners/services and release/deployment require Owner authority in every class. Prefer local checks; never weaken technical gates. Unknown paid/deployment effects block the affected trigger.
- Record actual host evidence and gaps. Public free CI may supply required host evidence; private CI requires dual-local proof first. For cost-bearing deployments require approved local-first verification and release authority. If a required gate cannot be met, stop affected progression and report.
