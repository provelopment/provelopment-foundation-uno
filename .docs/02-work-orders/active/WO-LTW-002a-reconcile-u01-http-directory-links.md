---
id: WO-LTW-002a
class: Lightweight
status: Approved
milestone: M-02
branch: wo/002a-reconcile-u01-http-directory-links
rework_cycle: 0
base_commit: 75e9f193bd396ea4cba7db9eaa6fc6a44070d00b
updated_by: EP-Tier2
---

# WO-LTW-002a: Reconcile `verify-u01-http.mjs` Introduction Directory Absolute-Link Assertion

> **Class:** Lightweight Work Order (§5.1) — pre-authorised by EP (`status: Approved`) under MCA Intervention (`75e9f193`, `ADR-002` Decision §5) to unblock `WO-STD-002` (`F-1`). Mandatory Stage 5 diff-first Closure Review by `REV` applies.
> **Traceability:** `.docs/01-architecture/adrs/ADR-002-presentation-and-neutral-sync-invariants.md` (Decision §5 & Escalation Disposition), `.docs/04-reviews/reports/REV-002-r0.md` (`F-1`), `.docs/00-master-plan/milestones/M-02-presentation-and-shared-nav.md`.

## 1. Scope

Update the `GET /` absolute-link assertion in `scripts/verify-u01-http.mjs` (`checkHomePage`, lines `369–373`) so it validates the installation-derived Website Directory links introduced in `c44e29c8` alongside the two `SOURCE_URL` repository anchors, without hardcoding any demo Site count and while continuing to refuse any unapproved external URL.

## 2. Task

1. Read `scripts/verify-u01-http.mjs` (`checkHomePage` lines `360–375` and `main` lines `485–506`).
2. Derive the allowed canonical Site Home URLs generically from the committed declarations (`deployment/efs/manifest.json`, `deployment/uno.config.json`, `deployment/site.config.json`) — the exact files `verify-u01-http.mjs` already reads at lines `493–495` (move those reads before `checkHomePage(home, ...)` or pass the derived set into `checkHomePage`):
   - For each Site in `presentation.sites` that has a binding in `siteAddresses.sites` (with a valid `origin` and optional `pathPrefix`) and a matching `home` page in `manifest.json` (`defaultLocale`), compute its canonical Home URL `${origin.replace(/\/$/u, "")}${prefix}/${String(site.locales.defaultLocale).toLowerCase()}` (matching `planUnoServingSiteDirectory()`).
   - Handle both version-2 multi/single-Site declarations and legacy v1 declarations gracefully (never hardcode `11`, `9`, or any demo Site name/ID).
3. Update the `check()` at lines `369–373` so that:
   - Line `366–368` continues asserting **exactly two** `href="${SOURCE_URL}"` repository anchors.
   - All remaining `href="https?://..."` anchors on `GET /` are extracted, verified to be **non-empty unique canonical Site Home URLs belonging strictly to the derived allowed set** (and matching every expected declared public Site Home URL when the directory renders), with **zero** unapproved/external absolute URLs permitted.
4. Keep every other assertion in `scripts/verify-u01-http.mjs` unchanged. Do not touch `src/**`, `deployment/**`, `tests/**`, or `docs/**`.

## 3. Authorised Files (Scope Boundary Whitelist)

- `scripts/verify-u01-http.mjs`
- `.docs/03-execution/reports/EXEC-002a-r*.md`

## 4. Verification

Execute locally with exit code `0` (branch created from the Stage 2 Amendment `work/uno-assurance` HEAD; record exact 40-char `base_commit` and `head_commit`, raw outputs, `git diff --name-only <base-sha>..HEAD`, and `git diff --stat <base-sha>..HEAD` in `.docs/03-execution/reports/EXEC-002a-r0.md`):

- `node --check scripts/verify-u01-http.mjs`
- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm build`
- `pnpm test:http` (must exit `0` with `0 failed`)

## 5. Acceptance Criteria

- Only `scripts/verify-u01-http.mjs` and `.docs/03-execution/reports/EXEC-002a-r0.md` appear in `git diff --name-only <base-sha>..HEAD`.
- Zero hardcoded demo Site counts (`9`, `11`) or demo identifiers in `scripts/verify-u01-http.mjs`.
- Any unapproved external `http(s)://` link on `GET /` would still fail the check.
- All Section 4 local verification commands exit `0` (including `pnpm test:http`).
- `.temp/uno-u03-browsers` preserved untouched; zero run-created transient residue; `git status --short` clean.
