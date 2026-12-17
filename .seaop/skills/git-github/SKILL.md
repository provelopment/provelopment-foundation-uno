---
name: git-github
description: Safe local Git and GitHub publication, stream isolation, exact revisions, integration and recovery.
---
# Git/GitHub

Binding controls: AGENTS.md. Higher roles may write authorised non-report documentation directly in GitHub. Every local Actor publishes its execution report via local Git; only a GitHub-only MCA may publish its report directly. EX uses local Git for all writes. Techniques below are adaptable.

- Verify URL, approved ref, role and actual remote identity. EX inspect `git rev-parse --show-toplevel`, `git status --short --branch`, `git rev-parse HEAD`; do not discard unrelated work.
- Fetch explicit refs, check expected SHA and current authority. Use `git show <sha>:<path>` or equivalent to retrieve pinned artefacts. EX keeps candidate tree and communication materialisation separate inside approved workspace. Separate authorised checkouts and unique report slots are required for overlapping local Actor runs; worktree requires Owner approval.
- Inspect actual scope including new/untracked paths, renames/deletions and staged diff; use explicit path staging. `git diff --name-status <base>..<candidate>` and `git diff --stat <base>..<candidate>` are useful. Redact secrets.
- Publish to approved refs under G08; avoid gratuitous document-only builds. Public free CI may trigger for useful checks; isolate paid/deployment triggers. Higher role: authorised direct non-report docs-only commit with atomic expected-head check; every local report and EX work: local commit and normal push to explicit ref. GitHub-only MCA direct report uses expected-head protection. Reconcile non-fast-forward by fetching and preserving unrelated updates, then reapply own permitted change if still authorised. No force-push. Verify remote SHA and required file paths (`git ls-remote` plus fetch/show or equivalent remote readback).
- Integration EX: check accepted candidate/target; integrate locally under recorded authority; verify integrated revision; return material conflict changes for re-review. No remote merge by higher roles or EX.
- Recovery: preserve reachable history; `git log --all -- <path>` and `git show <commit>:<path>` recover retired documents. Do not create a live archive. Use authorised non-destructive revert for published rollback.
- Report actual refs/SHAs, scope, evidence, blockers and next handoff. Avoid publishing intermediate noise. Check CI/CD policy before every write; unknown cost-bearing or deployment side effects block affected publication.

- Disable paging before the first Git command; for read-only inspection also disable optional locks and filesystem monitoring. Use memory for scratch where possible. Check expected shared record_revision, preserve unrelated changes, inspect remote after uncertain/partial submission before retry; never blindly reapply. Do not advance a handoff from a candidate-only push. Require exact target and combined join evidence; target drift stops promotion for reconciliation. Distinguish raw Git object/disk bytes from text-normalised hashes; return post-publication observations after readback.
