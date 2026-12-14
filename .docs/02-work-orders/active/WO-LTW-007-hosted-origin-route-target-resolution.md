---
id: WO-LTW-007
class: Lightweight
status: Approved
milestone: M-04
branch: wo/007-hosted-origin-route-target-resolution
rework_cycle: 0
base_commit: 99be7554c7bff3c734f00ac07ccf0919d57dced7
updated_by: EP-Tier2
---

# WO-LTW-007: Pass Resolved Authority Into `projectQualifiedRouteTarget` for Hosted Deployments

> **Class:** Lightweight Work Order (`.docs/operating-procedure.md` §5.1 — pre-authorised hotfix following live Vercel post-push verification, subject to Stage 5 diff-first Closure Review and dual-lineage sync).

## 1. Identification

- **Work-Order ID:** `WO-LTW-007`
- **Title:** Pass Resolved Authority Into `projectQualifiedRouteTarget` for Hosted Deployments
- **Class:** `Lightweight`
- **Target Milestone:** `M-04` (post-push live deployment hotfix)
- **Assignee Tier:** `EX-Tier3`
- **Branch Name:** `wo/007-hosted-origin-route-target-resolution`

## 3. Objective

Pass `manifest: authority.manifest` and `selection: authority.selection` into `loadUnoCandidateSource` inside `projectQualifiedRouteTarget` (`src/config/uno-serving.ts:625-629`) and add a declaration-independent hosted-origin `routeTarget` unit regression test (`tests/unit/uno-serving-qualified-authority.test.ts`) so every JSON Page containing `routeTarget` links serves `200` under a hosted deployment origin (`https://uno.provelopment.com`).

## 5. Scope Boundary

- `src/config/uno-serving.ts`
- `tests/unit/uno-serving-qualified-authority.test.ts`
- `.docs/03-execution/reports/EXEC-007-r*.md`

## 7. Instructions

1. Cut `wo/007-hosted-origin-route-target-resolution` from `work/uno-assurance` before editing (`REV-003-P1`).
2. In `src/config/uno-serving.ts:625-629` (`projectQualifiedRouteTarget`), pass `manifest: authority.manifest` and `selection: authority.selection` to `loadUnoCandidateSource` (matching lines `747`, `1125`, and `1428`).
3. In `tests/unit/uno-serving-qualified-authority.test.ts`, add a unit test exercising `resolveUnoServingRequest` under `hosted()` on a JSON Page carrying a `content.actions` `routeTarget: "about"` (using a self-contained `.temp/` fixture copy cleaned up in `finally` so it passes on both 9-Site demo and 1-Site neutral lineages), asserting `kind === "page"` and proven canonical `routeHrefs`.
4. Verify `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `node scripts/verify-bootstrap.mjs` exit `0`, commit implementation + `EXEC-007-r0.md`.

## 9. Acceptance Criteria

- `git diff --name-only <base-sha>..HEAD` lists exclusively Section 5 paths.
- `projectQualifiedRouteTarget` resolves `routeTarget` destinations under hosted origin rewrites (`UNO_CANONICAL_ORIGIN` / `uno.deploy.json`).
- `pnpm lint`, `pnpm typecheck`, `pnpm test` (`83/83` files, `2008/2008` tests), `pnpm build`, and `node scripts/verify-bootstrap.mjs` exit `0`.

## 10. Verification Gate

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm build`
- `node scripts/verify-bootstrap.mjs`
