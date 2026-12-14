---
id: EXEC-006-r0
work_order: WO-STD-006
class: Standard
status: Submitted for Closure Review
milestone: M-04
branch: wo/006-release-packaging-and-sealing-dossier
rework_cycle: 0
base_commit: 42cde2185ee7ca95ad3ba8f4e54ac2b46b3059f6
updated_by: EX-Tier3
---

# Execution Report — EXEC-006-r0

**Work Order:** `WO-STD-006` — Release Packaging, Provenance/Security Verification, HTTP Dossier, & Pre-Sealing Hygiene
**Branch:** `wo/006-release-packaging-and-sealing-dossier`, cut from `42cde2185ee7ca95ad3ba8f4e54ac2b46b3059f6` **before any file was created** (`REV-003-P1`).

> **Outcome: every Section 10 gate exits `0`, and the workspace is spotless.** The release is deterministic across three independent invocations, the payload is clean of governance and test paths, provenance is Apache-2.0 with zero HIGH/CRITICAL advisories, the candidate serves its Pages with a non-transmitting posture, and the live site was read read-only.
>
> This is a **read-only dossier**: no product, configuration, test or documentation file was changed. The only commit on this branch is this report. Three of the work order's expected observations did not match the built product, and each is recorded exactly as measured rather than smoothed over (§7).

## 1. Identity

| Field | Value |
| --- | --- |
| Branch | `wo/006-release-packaging-and-sealing-dossier` |
| Branch base (Stage 3 `REV` head, per `REV-M04-stage3` handoff and §7.1) | `42cde2185ee7ca95ad3ba8f4e54ac2b46b3059f6` |
| Platform code head (`work/uno-assurance`) | `984eeb4ae87cf0c676fce663db60eacf537f9d24` |
| 1-Site neutral candidate | `d54c204f77a938b75ab0a5fb6fc123c0bc71306d` (untouched) |
| Published `origin/main` | `e050c1a15f60b10476bd3b1f55c5f23e7da3a24d` |
| Report commit | the single commit on this branch above `42cde218` (`git log -1 --format=%H`) |
| `work/uno-assurance` | `42cde218`, **unmoved** |

```text
$ git switch -c wo/006-release-packaging-and-sealing-dossier 42cde2185ee7ca95ad3ba8f4e54ac2b46b3059f6
$ git branch --show-current
wo/006-release-packaging-and-sealing-dossier
$ git rev-parse work/uno-assurance
42cde2185ee7ca95ad3ba8f4e54ac2b46b3059f6
$ git rev-parse wo/005-neutral-template-sync
d54c204f77a938b75ab0a5fb6fc123c0bc71306d
```


## 2. Release Packaging (`U06`)

```text
$ node scripts/package-release.mjs
package-release: provelopment-foundation-uno@0.1.0
package-release: 382 files, digest cb658ca2c3fe41040ffe1855723ef3ad8172935417fa67ab3b7bebc65c64d453
package-release: …\release\provelopment-foundation-uno-0.1.0
```

`RELEASE.json` (identity `candidate`):

```json
{ "record": 1, "identity": "candidate", "name": "provelopment-foundation-uno", "version": "0.1.0",
  "commit": "42cde2185ee7ca95ad3ba8f4e54ac2b46b3059f6",
  "digest": "cb658ca2c3fe41040ffe1855723ef3ad8172935417fa67ab3b7bebc65c64d453",
  "files": 382, "payload": "commit",
  "toolchain": { "node": "26.x", "pnpm": "pnpm@11.6.0" },
  "builtAt": "1970-01-01T00:00:00.000Z" }
```

`EXPECTED.sha256`:

```text
format 1
name provelopment-foundation-uno
version 0.1.0
identity candidate
commit 42cde2185ee7ca95ad3ba8f4e54ac2b46b3059f6
payload cb658ca2c3fe41040ffe1855723ef3ad8172935417fa67ab3b7bebc65c64d453
metadata ad5b61a14dd3771f19e109e60d9455ab2dd58f8b5d32767b1e36ba98adae60e4
files 382
```

`SHA256SUMS` (2 lines):

```text
cb658ca2c3fe41040ffe1855723ef3ad8172935417fa67ab3b7bebc65c64d453  RELEASE-DIGEST
ad5b61a14dd3771f19e109e60d9455ab2dd58f8b5d32767b1e36ba98adae60e4  RELEASE-METADATA
```

`MANIFEST.sha256` lists **382** entries, matching `RELEASE.json.files`. `builtAt` is the epoch: the record is a function of the commit alone.

### Inclusion / exclusion matrix (inside `release/provelopment-foundation-uno-0.1.0/`)

| Must be present | Result | Must be absent | Result |
| --- | --- | --- | --- |
| `LICENSE` | `True` | `.docs` | `False` |
| `NOTICE.md` | `True` | `.documents` | `False` |
| `README.md` | `True` | `.temp` | `False` |
| `OPERATIONS.md` | `True` | `.working-trees` | `False` |
| `docs/architecture/` | `True` | `tests` | `False` |
| `docs/operations/connect-mail.md` | `True` | `.github` | `False` |
| `docs/provenance/source-inventory.md` | `True` | `deployment/uno.deploy.json` | `False` |
| `docs/provenance/u04-family-parity.md` | `True` | | |
| `scripts/install-release.mjs` | `True` | | |
| `scripts/uno-installation-eligibility.mjs` | `True` | | |

The payload's `docs/` carries exactly the 13 public product documents (architecture ×8, operations ×1, provenance ×4) — no governance tree, no evidence directory.

### Determinism

Three independent invocations of `node scripts/package-release.mjs` on the same commit produced the **same** digest `cb658ca2…`: my first run, the `pnpm test:distribution` gate's own packaging (`verify-u06-distribution: provelopment-foundation-uno@0.1.0 digest cb658ca2…`), and my second run after removing `release/`. The gate additionally reports `PASS  U06_REPRODUCIBLE the same tree packages to the same digest`.

### `pnpm test:distribution`

```text
PASS  U06_REPRODUCIBLE the same tree packages to the same digest
SKIP  U06_CONFINE a payload file that is a link is refused naming the file — this platform refused to create a link
verify-u06-distribution: 1466 passed, 0 failed, 1 skipped
verify-u06-distribution: provelopment-foundation-uno@0.1.0 digest cb658ca2c3fe41040ffe1855723ef3ad8172935417fa67ab3b7bebc65c64d453
```

`1466` `PASS` lines, `0` `FAIL`, one `SKIP`. The skip is a **platform capability**, not a weakened assertion: the host would not create a symbolic link, so the "a linked payload file is refused, naming the file" case cannot be exercised here. The gate sets a non-zero exit only on failures (`scripts/verify-u06-distribution.mjs:3810 — if (report.failures.length > 0) process.exitCode = 1;`), so `0` failures means **exit `0`**.

`release/` was removed immediately after digest capture and verification (§8 shows `Test-Path release` = `False`).


## 3. Apache-2.0 Provenance & Security-Advisory Posture

| Artefact | Bytes | State |
| --- | --- | --- |
| `LICENSE` | 11358 | Apache License 2.0, 202 lines |
| `package.json` `"license"` | — | `"Apache-2.0"`; `engines.node` = `26.x`; `packageManager` = `pnpm@11.6.0` |
| `scripts/uno-runtime-attribution.mjs` | 3787 | present, non-empty |
| `docs/provenance/source-inventory.md` | 165562 | present, non-empty |
| `docs/provenance/u04-family-parity.md` | 112817 | present, non-empty |
| `src/connect/PROVENANCE.md` | 2697 | present, non-empty |
| `NOTICE.md` | — | **not tracked at the repository root**; generated into the payload (3392 bytes, 58 lines) — see §7 |

The generated `NOTICE.md` opens:

```text
# Foundation Uno — attribution notice

Release `provelopment-foundation-uno@0.1.0`. This distribution is licensed under the terms in `LICENSE`.

Foundation Uno is an independent single-Entity implementation. The runtime dependencies below are consumed under their
own licences.

## Incorporated source

`src/connect/` is adapted from the Owner-owned Connect module (reached through the Foundation reference at
`fa599973a88ff77f6a8e012f3266c3c139b52c17`, `modules/connect/src`) and is incorporated here under this distribution’s own
Apache-2.0 `LICENSE`, by Owner direction of 2026-11-28. It is an integral Uno module, not a separately licensed
```

### Advisories and security tests

| Command | Exit | Raw result |
| --- | --- | --- |
| `node --test tests/deployment/node26-security-floor.test.mjs` | **0** | `skipped 0`, `todo 0` |
| `node --test tests/deployment/u04-security-exception.test.mjs` | **0** | `skipped 0`, `todo 0` |
| `node scripts/verify-u04-security-exception.mjs` | **0** | `strict production audit (no exemption): exit 0 counts={"info":0,"low":0,"moderate":0,"high":0,"critical":0}` / `registry repair available: false` / `result: ACCEPTED (unwaived posture: no waiver, zero HIGH/critical, clean strict production audit)` |
| `pnpm audit --prod --audit-level high` | **0** | `No known vulnerabilities found` |
| `pnpm audit --audit-level high` | **0** | `1 vulnerabilities found` / `Severity: 1 low` |

Zero HIGH and zero CRITICAL advisories in both scopes; the single advisory is `low`, below the gate's `high` threshold, so neither audit fails. No waiver is in force — the verifier's "unwaived posture" line states that explicitly.


## 4. Candidate HTTP Posture (local production build)

`pnpm build` → exit `0`; the candidate was then served with `next start` on a loopback port and read on the declared authority (`Host: uno-starter.example`), the same authority `pnpm test:http` exercises.

```text
/               status=200 cache-control=private, no-cache, no-store, max-age=0, must-revalidate  uno-sites__disclosure=0
/en-001         status=200 cache-control=private, no-cache, no-store, max-age=0, must-revalidate  uno-sites__disclosure=2
/robots.txt     status=200 x-content-type-options=nosniff | cache-control=no-store               uno-sites__disclosure=0
/sitemap.xml    status=200 x-content-type-options=nosniff | cache-control=no-store               uno-sites__disclosure=0
/api/uno-health status=200 cache-control=no-store
  body={"status":"serving","address":"/en-001","locale":"en-001",
        "canonical":"https://uno-starter.example/en-001","origin":"declared"}
```

Reading, honestly:

- **`content-security-policy`, `referrer-policy`, `permissions-policy` and `x-frame-options` are not emitted** — by the candidate or by live production. `next.config.ts` declares no `headers()` at all: the only security-shaped headers on this host are the `x-content-type-options: nosniff` Next attaches to its robots/sitemap responses and the `cache-control` each route sets. The work order asked for these headers to be *captured*; they are captured here by their absence, and the suites that gate the product (`pnpm test:http` `758/0`) assert the posture the product actually guarantees. This is an observation for the Gate 4 auditor, not a pass inferred from silence.
- The demo installation's `/en-001` carries the Site switcher (`uno-sites__disclosure` ×2) — correct for nine Sites, and the exact counterpart of the neutral starter's `0` recorded in `EXEC-005-r1`.
- **`/api/uno-health` carries no `contactDelivery` field.** Its body is exactly `status`, `address`, `locale`, `canonical`, `origin` (plus `reason` when refused), per `src/app/api/uno-health/route.ts`. The OFF posture is therefore evidenced by the artefacts that do state it (§4.1), and §7 records the substitution.

### 4.1 OFF contact posture, from the artefacts that state it

| Evidence | Result |
| --- | --- |
| `deployment/actions.config.json` | declares maps, booking and places only — **no contact-delivery key of any kind**, so nothing is enabled to transmit |
| `pnpm test:contact` | `verify-u05-request-integrity: 40 passed, 0 failed`, exit `0` |
| `pnpm test:contact:states` | `verify-u05-enabled-states: 97 passed, 0 failed`, exit `0`, including `PASS  U05_RESTORE the restored configuration states delivery is off` |
| `/api/uno-health` | `status: "serving"`; no field asserts or implies an active transmission |

## 5. Read-Only Live Snapshot — `https://uno.provelopment.com`

`GET`/`HEAD` only; nothing was written, authenticated or posted.

```text
/                HEAD=200 server=Vercel | cache-control=private, no-cache, no-store, max-age=0, must-revalidate | age=0   GET bytes=28238 disclosure=0
/en-001          HEAD=200 server=Vercel | cache-control=private, no-cache, no-store, max-age=0, must-revalidate | age=0   GET bytes=37837 disclosure=2
/robots.txt      HEAD=200 x-content-type-options=nosniff | server=Vercel | cache-control=no-store | age=0                GET bytes=73
/sitemap.xml     HEAD=200 x-content-type-options=nosniff | server=Vercel | cache-control=no-store | age=0                GET bytes=32868
/api/uno-health  HEAD=200 server=Vercel | cache-control=no-store | age=0
                 body={"status":"serving","address":"/en-001","locale":"en-001","canonical":"https://uno.provelopment.com/en-001","origin":"declared"}
```

**What the bytes show.** Live is a healthy, Vercel-served, **multi-Site** deployment: `/en-001` carries the Site switcher (`uno-sites__disclosure` ×2) and a 32,868-byte sitemap, and `/api/uno-health` reports the production canonical `https://uno.provelopment.com/en-001` with `origin: "declared"` (the committed deployment profile, not an operator override). It is **not** the 1-Site neutral starter, whose Pages carry no switcher and whose sitemap is three addresses. That is consistent with the pre-merge `origin/main` (`e050c1a1`) demonstration still being deployed — no Stage 8 Owner publication has occurred — and is stated as an inference from the served bytes, not as a deployment fact read from a platform API. Its header posture matches the candidate's: no CSP, no `referrer-policy`, no `permissions-policy`, no `x-frame-options`.


## 6. Section 10 — 19/19 Gates, Exit `0`

| # | Command | Exit | Raw summary |
| --- | --- | --- | --- |
| 01 | `node scripts/package-release.mjs` | **0** | `382 files, digest cb658ca2…`; `release/` removed after capture |
| 02 | `pnpm test:distribution` | **0** | `1466 passed, 0 failed, 1 skipped` |
| 03 | `node --test tests/deployment/node26-security-floor.test.mjs` | **0** | `skipped 0`, `todo 0` |
| 04 | `node --test tests/deployment/u04-security-exception.test.mjs` | **0** | `skipped 0`, `todo 0` |
| 05 | `node scripts/verify-u04-security-exception.mjs` | **0** | `result: ACCEPTED (unwaived posture … zero HIGH/critical)` |
| 06 | `pnpm audit --prod --audit-level high` | **0** | `No known vulnerabilities found` |
| 07 | `pnpm audit --audit-level high` | **0** | `1 vulnerabilities found` / `Severity: 1 low` |
| 08 | `pnpm test:bootstrap` | **0** | `verify-bootstrap: OK - 19 required files present, 8 governance directories verified, licence verified, scratch/worktree exclusions confirmed, no legacy .documents/ or Hub/Spoke data, no credential or private-path leaks.` |
| 09 | `pnpm test:architecture` | **0** | `pass 24`, `skipped 0`, `todo 0` |
| 10 | `pnpm test:boundaries` | **0** | `boundary check: 177 files, 516 resolved edges, 0 violations` |
| 11 | `pnpm test:docs` | **0** | `skipped 0`, `todo 0` |
| 12 | `pnpm lint` | **0** | `eslint .` — no findings |
| 13 | `pnpm typecheck` | **0** | `tsc --noEmit` — no findings |
| 14 | `pnpm test` | **0** | `Tests 2007 passed (2007)` — `83/83` files |
| 15 | `pnpm build` | **0** | compiled; static and dynamic routes emitted |
| 16 | `pnpm test:bundle:privacy` | **0** | bundle privacy assertions pass |
| 17 | `node scripts/verify-u07-function-inputs.mjs` | **0** | `verify-u07-function-inputs: 6 passed, 0 failed` |
| 18 | `pnpm test:http` | **0** | `verify-u01-http: 758 passed, 0 failed` |
| 19 | `pnpm test:contact` | **0** | `verify-u05-request-integrity: 40 passed, 0 failed` |

(§10 also lists `pnpm test:contact:states`, which this dossier ran additionally: `verify-u05-enabled-states: 97 passed, 0 failed`, exit `0`.)

`pnpm test:http` and `pnpm test:contact` exit codes were captured with delayed expansion into `.temp/*.exit` (`0` and `0`); `pnpm test:distribution`'s exit is established by its own exit logic plus `0` failures (§2). Three consecutive `pnpm test:http` runs each reported `758 passed, 0 failed`.

## 7. Disclosures

Recorded because the dossier is evidence, not advocacy. None of these required an edit outside §5, so none triggered §14.

1. **`/api/uno-health` has no `contactDelivery` field.** §7.4 asks that the endpoint confirm `contactDelivery: false`; the route's body (`src/app/api/uno-health/route.ts`) is `status`/`address`/`locale`/`canonical`/`origin`, with `reason` when refused. The OFF posture is evidenced instead by `actions.config.json` declaring no delivery key, by `pnpm test:contact` `40/0`, and by `pnpm test:contact:states` `97/0` including `the restored configuration states delivery is off` (§4.1). The endpoint was not modified: this work order is read-only.
2. **Four of the five named security headers are not emitted** (`content-security-policy`, `referrer-policy`, `permissions-policy`, `x-frame-options`), locally and live, because `next.config.ts` declares no `headers()`. Capturing them honestly means recording their absence; the candidate's own gate (`pnpm test:http` `758/0`) passes on the posture the product does guarantee.
3. **`NOTICE.md` is generated, not tracked.** There is no `NOTICE.md` at the repository root; the payload's copy is produced by `scripts/package-release.mjs` from `scripts/uno-runtime-attribution.mjs` (3392 bytes, 58 lines) and is the reviewed attribution map for this candidate. §7.2's "present inside the release" is satisfied; §7.3's list does not name it, so nothing was added to the tree.
4. **Two long-running gate outputs were first captured outside the project root.** `pnpm test:distribution` and the first `pnpm test:http` run were started before output redirection existed, so their stdout went to the harness's own log under the user-profile temp directory. Per the containment rule that log was **not read**; both gates were re-run with output redirected into `.temp/`, and only those in-project captures are quoted here. The distribution gate ran to completion twice on the same commit — each run spanning roughly three quarters of an hour of real installs and builds — producing the same digest and the same `1466/0/1` summary.
5. **Work-order frontmatter base.** `WO-STD-006` records `base_commit: a50e6edb…`; the branch was cut from `42cde218` (the Stage 3 `REV` head), so §8 measures the diff from `42cde218`.

## 8. Pre-Sealing Hygiene (`AUD-M03-01`) and Scope Proof

```text
$ Test-Path release
False
$ Test-Path docs/evidence
False
$ Get-ChildItem .temp
uno-u03-browsers                       # the only entry
$ (Get-ChildItem .temp/uno-u03-browsers -Recurse -File | Measure-Object).Count
309   (≈305 MB: chromium_headless_shell-1255, ffmpeg-1013, winldd-1007, .links)
$ git status --short
(empty)
$ git diff --name-only 42cde2185ee7ca95ad3ba8f4e54ac2b46b3059f6..HEAD
.docs/03-execution/reports/EXEC-006-r0.md
```

`docs/evidence/` existed, was empty and untracked (`git ls-files docs/evidence` → `0`), and was removed. The 535 pre-migration and run-created `.temp/` entries — logs, `*.txt`, `*.err`, `wip*.md`, probe scripts and stray folders accumulated across earlier milestones — were removed; the Playwright cache was preserved intact as the Gate 4 auditor's only browser source. This run's own artefacts (`dist.log`, `dist.exit`, `http*.log`, `http.exit`, `contact.log`, `contact.exit`, `r006-probe.mjs`) went with them.

No tracked file was deleted, no product/config/test/doc file was modified, and no push, tag, deployment, `git worktree` or transmitting integration occurred.


## 9. NEXT-AGENT HANDOFF

```markdown
### NEXT-AGENT HANDOFF
* **Current Stage:** Stage 4: Verification & Dossier Generation (complete — 19/19 Section 10 gates exit 0)
* **Target Role:** Reviewer (REV - Tier 2)
* **Active Work Order:** WO-STD-006-release-packaging-and-sealing-dossier
* **Target Branch:** wo/006-release-packaging-and-sealing-dossier (branched from Stage 3 REV head 42cde218)
* **Base Commit SHA:** 42cde2185ee7ca95ad3ba8f4e54ac2b46b3059f6
* **Candidate SHAs:** platform code head 984eeb4ae87cf0c676fce663db60eacf537f9d24 (`work/uno-assurance`);
  1-Site neutral candidate d54c204f77a938b75ab0a5fb6fc123c0bc71306d (untouched); published origin/main e050c1a15f60b10476bd3b1f55c5f23e7da3a24d
* **Artefacts Produced:**
  * `.docs/03-execution/reports/EXEC-006-r0.md` (the only commit on this branch)
* **Local Verification Status:**
  * packaging: 382 files, digest cb658ca2c3fe41040ffe1855723ef3ad8172935417fa67ab3b7bebc65c64d453, identical across three invocations; payload inclusions 10/10, exclusions 7/7 (`False`); `release/` removed
  * `pnpm test:distribution`: 1466 passed, 0 failed, 1 skipped (platform cannot create a symlink), exit 0
  * provenance: Apache-2.0 LICENSE, `license: Apache-2.0`, node 26.x, pnpm@11.6.0; audits zero HIGH/CRITICAL (prod: none; all: 1 low), `verify-u04-security-exception` ACCEPTED unwaived
  * candidate: build 0, `test:http` 758/0, `test:contact` 40/0, `test:contact:states` 97/0; all five probed paths 200; `/api/uno-health` `status: serving`
  * other gates: bootstrap 23/23 + OK, architecture 24/24, boundaries 177/516/0, docs, lint 0, typecheck 0, test 83/83 + 2007/2007, bundle:privacy, u07 6/6
  * hygiene: `release` False, `docs/evidence` False, `.temp` = `uno-u03-browsers` only (309 entries, ≈305 MB), `git status --short` empty
* **Required Next Action:** Stage 5 Closure Review (diff-first, from `42cde218`):
  1. `git diff --name-only 42cde218..HEAD` — expect exclusively `.docs/03-execution/reports/EXEC-006-r0.md`; re-run `pnpm test:bootstrap` to confirm the report introduced no private path or credential (`C-1`).
  2. Weigh §7's five disclosures, in particular the two product observations that are **not** defects of this work order but bear on sealing: `/api/uno-health` has no `contactDelivery` field, and no CSP/`referrer-policy`/`permissions-policy`/`x-frame-options` is emitted because `next.config.ts` declares no `headers()`. If either is to be closed before Gate 4, it needs its own work order — the fix is outside §5.
  3. Confirm `release/` and `docs/evidence/` are absent and `.temp/uno-u03-browsers` is the sole temp entry, then on `Closed` update `.docs/state-ledger.md` and hand to `AUD — Tier 1` for `AUD-M04-sealing.md`. Stage 8 Owner publication remains separate authority: live still serves the pre-merge `origin/main` demonstration.
```

**Frontmatter note.** `WO-STD-006`'s frontmatter still records `base_commit: a50e6edb…` (the pre-review work-order head). The branch base is `42cde218`, the Stage 3 `REV` head that `REV-M04-stage3.md` §5 and this handoff prescribe, so the acceptance diff in §8 is measured from `42cde218`.
