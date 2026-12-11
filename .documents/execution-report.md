# Execution report — workflow correction at `e050c1a`

One commit on `work/uno-assurance` (parent `f19bcfb`), pushed once. Docs base `4ea565e`. One file changed: `.github/workflows/verify-u01.yml` (+33 / −13). No product source, test, content, declaration or package command was touched.

## Corrected

- **Duplicate `shell: bash`** removed from the *Operator documentation and configuration example* step. This was the cause of the hosted Baseline failure: `48757786481` rejected the workflow file before any step ran.
- **`deployment/uno.config.json`** added to the ignored surface, so an ordinary Site-binding edit (canonical base, identity, version) is Owner authoring rather than a platform change.
- **Content-only pull requests** now behave like content-only pushes: `pull_request` carries the same `paths-ignore` list (13 entries) as `push`. Actions strips YAML anchors, so the list is repeated deliberately; the comment says so.
- Trigger comments rewritten to describe the ignored surface truthfully, and `workflow_dispatch` preserved so a developer can still re-arm the suite by hand.

## Validation

Parsed once with the existing local PyYAML 6.0.3, including a duplicate-key walk that PyYAML's loader does not perform by itself:

- `verify-u01.yml` parses; triggers `['pull_request', 'push', 'workflow_dispatch']`; 31 steps in job `verify`; no duplicate mapping key anywhere.
- `push.paths-ignore` and `pull_request.paths-ignore` are identical (13 entries each).
- `verify-bootstrap.yml` parses with no duplicate key.

No new tool, test or gate was written; the check ran from a temporary file that is removed. Lint/typecheck/build were not rerun because no JavaScript, TypeScript or configuration input changed.

## Hosted evidence

At `f19bcfb`: Bootstrap `48757788602` **success**; Baseline `48757786481` **failure**, rejected for the duplicate `shell: bash` key — the exact defect fixed here. Earlier `48754886465` (success) and `48754886557` belong to `551e10a`, and `48751509198` / `48751509283` to `ba5f38d`; each is valid only within its own revision. The push of `e050c1a` changes a workflow file, so GitHub starts its own run; no dispatch was issued by hand and no result is claimed for it.

## Status

No known platform blocker. Owner review, acceptance and sealing preparation are the remaining steps. `main` stays at `25a0982`; no release, tag, provider activation or live traffic.
