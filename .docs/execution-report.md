# REV execution report — `UNO-M05-04` r3 attempt 2: independent acceptance review (acceptance and integration withheld; bounded rework required)

## Run identity

- **Assignment (review assignment):** Owner dispatch — `ROLE: REV`; `ACTION: Independent acceptance review — UNO-M05-04 r3, attempt 2`; `STREAM: S17 — record_revision 15`; `REPO: https://github.com/provelopment/provelopment-foundation-uno`; `MODE: local-review`; `LOCAL: UNO-PERSISTENT`; `COMM: seaop/communication@d11d9bf56b8db66d8fdce78155667456aaeccc54`. Subject order `.docs/assignments/UNO-M05-04.md` r3; **attempt 2 of 3**.
- **Risk class / route:** **High-impact** (neutral propagation, release-candidate packaging contract, independent M-05 corrective audit). Full route; **D1–D4 are unavailable and none is invoked**.
- **Live ref and authority validation (observed):**
  - `git ls-remote --heads origin` matches local tracking refs with **zero drift**: `main` `47f0734fde6b20dd60b99c95374b86c991859160`, `template/neutral` `143551f1a0811a1d14f5415090281658a61281aa`, `wo/main-next` `632a6feb8703fff11be460fd3b3f66cb8e41b548`, `wo/009-neutral-reconciliation` `01e35c2a9f1babb0d5e5831363c773a1d5f3e288`, `seaop/communication` `d11d9bf56b8db66d8fdce78155667456aaeccc54`. Zero local tags.
  - Stale local `refs/heads/template/neutral` remains at `106d54ef8ed3315432265e8892ad12d235d43d25` — never used as a base or observation source and not moved.
  - Framework manifest at `d11d9bf56b8db66d8fdce78155667456aaeccc54`: version `0.10`, **32 declared / 32 tracked / inventory exact / 0 SHA-256 mismatches** on raw Git bytes.
  - EX authority verified at `225b7b61cde599a4b538e85d566f1c9f7ca9153a` (`record_revision 14`, `attempt 2`, `P1`–`P7`, three corrective paths). Submission verified at `d11d9bf56b8db66d8fdce78155667456aaeccc54` (`record_revision 15`, `gate: acceptance`, `status: submitted-for-review`, `actor: REV`).
  - `S17.yaml` matches `.seaop/schemas/stream.schema.json`. Note one minor typo in `next_action` (`decode-acceptance-or-bounded-rework`), and note `EX` made three commits at `record_revision 15` (`fa0052d` → `727c309` → `d11d9bf`) to update gate-28 text in place while leaving `S17.yaml` unchanged.
- **Model route:** dispatched recommendation `Gemini 3 Flash (Antigravity)`. Session ran on Owner-selected **Gemini Helium (High)** (different model family from EX's `deepseek-v4.1-flash`, preserving reviewer independence). No silent provider fallback or external model call was initiated by REV.
- **Environment and G08 class:** Windows 11 Pro, Git `2.56.0.windows.3` (bsdtar `3.8.9`). **Public / no active deployment.** `node` and `pnpm` returned `Access is denied` inside the local review sandbox, so REV did **not** re-run local Node test scripts; all source, Git blob/tree/diff/mode/parity/prefix-count, manifest raw-byte SHA-256, and live `git ls-remote` checks were executed independently by REV. EX-reported test executions are explicitly labelled **EX-observed / supplied** below.
- **Decision (gates granted and withheld):**
  - **Decision:** **`rework-required`** on `UNO-M05-04` r3, attempt 2 — routed to **MCA** for attempt 3 rework authority (final attempt before escalation under decision rule 2).
  - **Granted:** **none** (product acceptance is **not** granted).
  - **Withheld:** **acceptance**, **per-target integration authority** (`C11`), **integration** (`C12`), **hosted `C13`**, **integrated `C14`**, **REV confirmation** (`C18`), **AUD M-05 corrective audit** (`C19`), **Join 1** (`C20`), **closure**, **release**, tag, deployment, hosting activation, spend, branch deletion, and worktree creation.

## Independent assessment of the archive correction

The implementation in `scripts/package-release.mjs` (`0328dd3f0b050cf3c2191ec45859f42385f2423f`) and the one-line edit in `package.json` (`7ab2e6d3ff054d024f94026853e8a19b73e69a14`) are **sound and meet the D1 technical specification**. No defect was found in either file, and neither needs to change during rework.

- **Candidate shape and blob identity (observed):**
  - Main `632a6feb8703fff11be460fd3b3f66cb8e41b548` — single parent `47f0734fde6b20dd60b99c95374b86c991859160`, tree `eb83e36c1a23daf8657bc279edb3a54287e622df`.
  - Neutral `01e35c2a9f1babb0d5e5831363c773a1d5f3e288` — single parent `143551f1a0811a1d14f5415090281658a61281aa`, tree `4038091da8b924673cafa8ad6778f05c42aaf369`.
  - Exact diff on both: `M package.json`, `M scripts/package-release.mjs`, `A tests/deployment/u06-deterministic-archive.test.mjs`.
  - All three blobs are byte-identical on both candidates (`package.json` `7ab2e6d3ff054d024f94026853e8a19b73e69a14`, `scripts/package-release.mjs` `0328dd3f0b050cf3c2191ec45859f42385f2423f`, `tests/deployment/u06-deterministic-archive.test.mjs` `33ab2615225c6b6b5a5fb4611760a52a01d6f62c`).
  - `scripts/verify-u06-distribution.mjs` is untouched (`1d22d8a208e554e4f1cdef440f2b44f6a01eba5d` on both base and candidate).
  - Within the `INCLUDE` payload pathspec, only `M package.json` differs from either base (single `test:distribution` line; version `0.1.0`, dependencies, engines, and `pnpm-lock.yaml` untouched).
- **Source inspection of `scripts/package-release.mjs` (observed):**
  - **No host archiver / no zlib write:** `execFileSync`/`spawnSync` are used solely for `git` queries (`ls-files`, `cat-file`, `status`, `rev-parse`). Zero `zlib` imports anywhere.
  - **Portable deterministic `ustar`:** `archiveMembers` rejects symlinks and special files via `lstatSync` and sorts paths by `Buffer.compare(Buffer.from(left, "utf8"), Buffer.from(right, "utf8"))`. `ustarHeader` pins `mode 0000644\0` (verified **zero** `100755` git modes on both `632a6feb` and `01e35c2a`), `uid`/`gid` `0000000\0`, `size` 11 octal digits + `\0`, `mtime 00000000000\0`, `typeflag '0'`, empty `linkname`/`uname`/`gname`, `magic 'ustar\0'`, `version '00'`, `devmajor`/`devminor '0000000\0'`, and checksum computed with eight spaces then written as 6 octal digits + `\0 `.
  - **Fail-closed prefix split:** `splitMemberName` uses UTF-8 byte lengths, splits at the last `/` satisfying `prefix <= 155` and `name <= 100`, and throws when no valid split exists (no truncation path). Note: `archiveBytes` rejects leading `/` on `memberPrefix`, preventing `index === 0` in the `lastIndexOf` loop.
  - **Padding & trailer:** zero-pads each member to 512 bytes and appends 1024 zero bytes.
  - **In-process gzip envelope:** pinned 10-byte header `[0x1f, 0x8b, 0x08, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xff]`; stored DEFLATE blocks (`storedDeflate`, `<= 65535` bytes, `BTYPE=00`, `BFINAL` on final block, LEN/NLEN LE16, handles 0-byte input); IEEE 802.3 CRC-32 (`0xedb88320`) + LE32 length trailer.
  - **Fail-closed write and `SHA256SUMS`:** `writeArchive` constructs all bytes before touching `archivePath` (`rmSync`/`writeFileSync`). The `archived` flag and swallowing `catch` are removed. `SHA256SUMS` is written only after `writeArchive` succeeds and always contains all three lines in the exact order `RELEASE-DIGEST`, `RELEASE-METADATA`, `<archive>` with `/` separators. `archive` return field is never null; `releaseDir`, `EXPECTED.sha256`, `MANIFEST.sha256`, `RELEASE.json`, and archive name (`foundation-uno-0.1.0.tar.gz`) are preserved.
  - **Exported API:** `archiveBytes` and `writeArchive` are exported and never read `process.cwd()`.
- **Parity and invariants (observed):**
  - **P1 parity:** `git diff --name-status 01e35c2a 632a6feb -- <P1 pathspec>` is **empty**. Independently counted: **360** P1 paths on both candidates (`mainTotal=605`, `neutTotal=432`, less 174 `deployment/` on main, 60 `.docs/`, and 11 demo marks). *Note minor EX report inaccuracy:* EX reported "359 P1 paths", which was the base count before adding `tests/deployment/u06-deterministic-archive.test.mjs`.
  - **Form A (`.docs`):** 0 differences between candidates over **60** paths; `WO-STD-005` archive blob `fb7924fc40c0cfa821018f2a4450e3ae3098a8e7`.
  - **`deployment/**`:** 0 differences vs `bc09fd08...` on neutral (12 paths); 0 differences vs `47f0734...` on main.
  - **Neutral `public/`:** exactly `public/brand/uno-logo.svg` and `public/uno-logo.svg`. **`.documents/**`:** absent on both.
  - **`O6`:** `docs/provenance/source-inventory.md` blob `a8fcaaf5d2024e4785a1d2b12ff4aba5a305e3e8` identical on both; records `Vite 8.2.6`.

## Independent assessment of `F1`–`F3`

- **`F1` — Confirmed blocking defect in `tests/deployment/u06-deterministic-archive.test.mjs` (`T6`, line 366).**
  - Independently counted against committed trees under prefix `provelopment-foundation-uno-0.1.0/`:
    - Main (`632a6feb`): `393` payload files, **63** exceed 100 UTF-8 bytes.
    - Neutral (`01e35c2a`): `220` payload files, **1** exceeds 100 UTF-8 bytes (`deployment/efs/capsule/e_7a3knkx60eacyhca7a0cr1k6e1/foundation/main/wo078-family-plate.png`, **124** bytes).
  - Hardcoding `assert.equal(needingPrefix, 63, ...)` couples the generic test suite to demonstration inventory (contrary to the platform architecture rule) and fails `pnpm test:distribution` on the neutral candidate on **both** hosts (`1 !== 63`), blocking `C5`, `C8`, and `C25`.
  - **Non-blocking test notes (same file, optional cleanup during `F1` edit):**
    - `T4` line 252 comment mentions "63 real members need the field; T6 measures those".
    - `T6` checks member uniqueness implicitly via `length === releaseTree.size` + `releaseTree.get(relative)`; asserting sorted `entry.path` equality against `[...releaseTree.keys()].map((rel) => `${prefix}${rel}`)` is tighter.
    - `T8` on Windows copies `process.execPath` as `tar.exe`, so `existsSync(marker) === false` is vacuous on Windows; however, absence of `"bad option"` in stdout/stderr + `status === 0` + `bytes[10] & 0b110 === 0` + source inspection still prove no host archiver ran. `T8` line 426 hardcodes `0.1.0` (matches current version; non-blocking).
- **`F2` — Confirmed incomplete Linux verification (blocking `C8`/`C9` two-host matrix; environment/evidence gap, not a candidate defect).**
  - EX stopped after gate 3 in WSL2 when gate 4 (`pnpm exec playwright install --only-shell chromium`) terminated the runner (`.temp/uno-u03-browsers` stayed 12 KB), **without recording gate 4's raw exit code or stderr**.
  - Independently verified from `.github/workflows/verify-u01.yml` and `scripts/verify-u06-distribution.mjs`:
    - **Chromium-dependent (4 checks):** gate 4 (`playwright install --only-shell chromium`), gate 15 (`Module extensibility`), gate 23 (`Contact lifecycle`, real Chromium), and `scripts/verify-u06-distribution.mjs` (imports `playwright` inside `checkInstalledAdopterGeometry`).
    - **Non-Chromium (24 of 28 gates + `T1`–`T10`):** gates **1–3, 5–14, 16–22, 24–28** and `node --test tests/deployment/u06-deterministic-archive.test.mjs` do **not** require Chromium.
  - Stopping the entire Linux matrix at gate 4 left those 24 non-Chromium gates unexecuted on Linux, and omitted `O5` advisory re-runs (`10`, `11`) on Linux.
- **`F3` — Confirmed EX sequencing error, resolved for Windows (non-blocking).**
  - Stale `.next` from the neutral run caused main's initial gate 19 to skip rebuilding and gate 28 to fail on `/demo-2/en-001/how-it-works`. Commit history (`fa0052d` → `727c309` → `d11d9bf`) records the clean rebuilds: EX-observed gate 28 **758 passed, 0 failed** (main) and **162 passed, 0 failed** (neutral), with gates 20/21 re-run on main. For attempt 3, remove `.next` before **each** candidate's gate run.

## Minimum declaration-derived test correction (`F1`)

Change **only** `tests/deployment/u06-deterministic-archive.test.mjs` (leaving `scripts/package-release.mjs` and `package.json` untouched). In `T6`, replace the hardcoded `needingPrefix === 63` block with a release-directory-derived check:

```js
  const prefix = `${basename(first.releaseDir)}/`;
  const expectedPrefixPaths = [...releaseTree.keys()].filter(
    (rel) => Buffer.byteLength(`${prefix}${rel}`, "utf8") > 100,
  );
  assert.ok(expectedPrefixPaths.length > 0, "the real payload must exercise the ustar prefix field");
  let needingPrefix = 0;
  for (const entry of parsed.entries) {
    assert.ok(entry.path.startsWith(prefix), `${entry.path}: every member must sit under the release directory name`);
    const relative = entry.path.slice(prefix.length);
    assert.equal(sha256(entry.bytes), releaseTree.get(relative), `${relative}: the member must equal the shipped file`);
    if (Buffer.byteLength(entry.path, "utf8") > 100) {
      assert.notEqual(entry.prefix, "", `${relative}: members over 100 UTF-8 bytes must use the ustar prefix field`);
      assert.ok(Buffer.byteLength(entry.prefix, "utf8") <= 155, `${relative}: ustar prefix must fit in 155 bytes`);
      assert.ok(Buffer.byteLength(entry.name, "utf8") <= 100, `${relative}: ustar name must fit in 100 bytes`);
    }
    if (entry.prefix !== "") needingPrefix += 1;
  }
  assert.equal(
    needingPrefix,
    expectedPrefixPaths.length,
    "every shipped member over 100 UTF-8 bytes must use the ustar prefix field without truncation",
  );
```

- **Why minimal and complete:** evaluates to **63** on main and **1** (`wo078-family-plate.png`, 124 B) on neutral; asserts `> 0`, exact count equality, valid `155`/`100` bounds, non-empty `prefix` on every member > 100 UTF-8 bytes, and byte-equal round-trip without any demo inventory constant.
- **Optional editorial touch in the same file:** update the `T4` comment line 252 (`"63 real members"` → `"real members over 100 UTF-8 bytes"`), and optionally assert `assert.deepEqual(parsed.entries.map((entry) => entry.path), [...releaseTree.keys()].map((rel) => `${prefix}${rel}`))` in `T6` to reject duplicate member paths explicitly.
- **Payload impact:** `tests/**` is outside `INCLUDE`. Neither `scripts/package-release.mjs` (`0328dd3f...`) nor `package.json` (`7ab2e6d3...`) nor any shipped payload byte changes.

## Fast-forward corrective route (attempt 3 of 3)

EX's report stated that fixing `T6` requires force-replacing both candidate commits (`G06` prohibited without Owner approval). That is true only if `C3` is enforced literally as one commit per branch. Two bounded routes exist; **MCA/Owner must choose one explicitly before EX starts attempt 3**:

1. **Recommended — Route A (fast-forward follow-up commits; zero force-push, requires MCA/Owner clarification of `C3`).**
   - Commit **one** single-parent follow-up commit on `wo/main-next` above `632a6feb8703fff11be460fd3b3f66cb8e41b548` changing **only** `tests/deployment/u06-deterministic-archive.test.mjs`.
   - Commit **one** byte-identical single-parent follow-up commit on `wo/009-neutral-reconciliation` above `01e35c2a9f1babb0d5e5831363c773a1d5f3e288` changing **only** `tests/deployment/u06-deterministic-archive.test.mjs`.
   - Push both as **normal fast-forwards**. No force-push, no history rewrite, no new branch, no branch deletion, no worktree. `632a6feb` and `01e35c2a` stay preserved in reachable history.
   - Cumulative `git diff --name-status <base> <new_candidate>` remains exactly the three authorised paths (`M package.json`, `M scripts/package-release.mjs`, `A tests/deployment/u06-deterministic-archive.test.mjs`), and target integration remains a pure linear fast-forward (no merge commit).
   - **Governance note:** `C3` currently reads "Two single-parent commits, one above `47f0734...` ... and one above `143551f...`"; MCA/Owner must explicitly confirm the 2-commit linear fast-forward chain satisfies `C3` for this correction. REV cannot relax `C3` unilaterally.
2. **Alternative — Route B (single-commit replacement; preserves `C3` literally, requires explicit Owner `G06` force-with-lease exception).**
   - Replace `wo/main-next` and `wo/009-neutral-reconciliation` with single-parent commits directly on `47f0734...` / `143551f...` carrying the corrected `tests/deployment/u06-deterministic-archive.test.mjs`. Do **not** execute without explicit written Owner approval naming `--force-with-lease` on those two refs.

## Outstanding Linux verification (required decision input for attempt 3)

On the reworked attempt 3 candidate SHAs (clean `.next` before **each** candidate):

1. **Diagnose gate 4 verbatim on WSL2:** run `pnpm exec playwright install --only-shell chromium` with `PLAYWRIGHT_BROWSERS_PATH=.temp/uno-u03-browsers` and record exact exit code, full stdout/stderr, `ls -la .temp/uno-u03-browsers`, WSL/system library/network diagnostics.
2. **Run all Linux checks that can run:**
   - If Chromium installs: run all **28 declared gates + `pnpm test:distribution`** on both candidates from clean `.next`.
   - If Chromium still fails locally: **still run and record all 24 non-Chromium gates (1–3, 5–14, 16–22, 24–28) — including `O5` advisory gates 10 and 11 — plus `node --test tests/deployment/u06-deterministic-archive.test.mjs` (`T1`–`T10`, GNU tar 1.35)** on **both** candidates. Only gates 4, 15, 23, and `scripts/verify-u06-distribution.mjs` depend on Chromium.
3. **MCA/Owner ruling needed if WSL2 Chromium remains blocked:** decide whether those 4 Chromium-dependent checks may be satisfied for `main` by the automatic push-triggered hosted `verify (ubuntu-24.04)` job under `C13` (note: `template/neutral` has **no** automatic push CI trigger, so MCA/Owner must decide whether Windows `verify-u06-distribution.mjs` + Linux `T1`–`T10` + hosted `main` `verify (ubuntu-24.04)` suffices for `C8`, or whether WSL2 must be repaired first).
4. **Windows attempt 3 checks:** clean `.next`, re-run `pnpm test:distribution` (`T1`–`T10` + `verify-u06-distribution.mjs`) on **both** candidates, and re-run `O5` advisory gates (external, time-varying feed — never reused).

## Criteria disposition (`C1`–`C27`)

| Criterion | Status | Basis |
| --- | --- | --- |
| `C1` Entry and drift | **Met** | Observed via `git ls-remote` + local refs; stale local `template/neutral` untouched |
| `C2` Authority before build | **Met** | `225b7b6` (`record_revision 14`, `P1`–`P7`, 3 paths) verified |
| `C3` Candidate shape (attempt 2) | **Met** | Single parent each, exact 3 paths (attempt 3 needs MCA ruling on Route A vs B) |
| `C4` Parity — final candidates | **Met** | Observed 0 diff over P1 pathspec (**360** paths on both); 3 blobs identical; only `package.json` differs in `INCLUDE` |
| `C5` Test coupling preserved | **Not met** | `F1`: `T6` hardcodes main's `63` prefix count, fails on neutral (`1`) |
| `C6` Neutral invariants & Form A | **Met** | Observed 12-path `deployment` unchanged vs `bc09fd08...`, 2 neutral `public/` marks, `.documents` absent, 60/60 `.docs`, `WO-STD-005` blob `fb7924fc...` |
| `C7` Main candidate shape | **Met** | Exact 3 paths; `package.json` single `test:distribution` line |
| `C8` Neutral gates on 2 hosts | **Not met** | `F1` fails `pnpm test:distribution` on Windows; `F2` Linux gates beyond 3 not run |
| `C9` Main gates on 2 hosts | **Not met** | `F2` Linux gates beyond 3 not run (Windows 1–28 + `test:distribution` EX-observed pass after `F3` clean rebuild) |
| `C10` Submission | **Met** | Complete disclosure (`F1`–`F3`, digests, SHAs); minor report inaccuracies noted above |
| `C11`–`C13`, `C18`–`C20` | **Withheld** | Per-target integration authority, `main` integration, hosted `C13`, REV confirmation, AUD `C19`, Join 1 |
| `C14` Reproducible digest (integrated `main`) | **Not run** | Must run in 2 clean rooms on corrected integrated `main` SHA |
| `C15` `O5` advisory re-run | **Partly met** | EX-observed Windows only; Linux not run; external feed must re-run on attempt 3 |
| `C16` `O6` `vite 8.2.6` | **Met** | Observed blob `a8fcaaf5...` identical on both candidates |
| `C17` `O1`–`O4` | **Met** | Dispositions preserved; no accepted evidence rewritten |
| `C21` Containment | **Met** | No excluded path written, no tag/deploy/spend/branch delete/worktree; `.temp` 0 entries (Linux scratch removal EX-supplied) |
| `C22` Deterministic construction | **Met** | Observed by full source inspection of `0328dd3f...`; `T1`/`T3`/`T4`/`T5`/`T8`/`T9` EX-observed pass |
| `C23` Archive integrity & equality | **Partly met** | Main `T2`/`T6`/`T7` EX-observed pass both hosts; neutral `T6` fails `F1` |
| `C24` `SHA256SUMS` completeness | **Met** | Source guarantees 3 lines after `writeArchive`; EX-observed 3 lines matching artefacts on both hosts/candidates |
| `C25` Focused regression `T1`–`T10` | **Not met** | `F1`: `T6` fails on neutral on both hosts; `T9` negative control & `T8` positive control verified in source |
| `C26` Cross-host candidate archive identity | **Met (supporting)** | EX-observed identical SHA-256, bytes, and `SHA256SUMS` on Windows & Linux: main `47a880f4...` (14,529,640 B), neutral `31584c2f...` (3,155,207 B) |
| `C27` Distribution contract preserved | **Met** | 393+3 / 220+3 inventory, only `package.json` changed in `INCLUDE`, `verify-u06-distribution.mjs` untouched |

## Preserved / eligible evidence vs required fresh checks

- **Eligible without repeating (unchanged blobs when only `tests/deployment/u06-deterministic-archive.test.mjs` changes):** `C1`, `C2`, `C6`, `C7`, `C16` (`a8fcaaf5...`), `C22`, `C24`, `C27` for `scripts/package-release.mjs` (`0328dd3f...`) and `package.json` (`7ab2e6d3...`); EX-observed `C26` candidate archive identity for the unchanged packager/payload bytes; prior closed history pins (`bbc9214...`, `905c2c7...`, `15dd067...`, `82828606...`).
- **Must run fresh on attempt 3:** `C3`/`C4`/`C5` on the new test blob; `C25` (`T1`–`T10`) and `pnpm test:distribution` on both candidates; Windows clean-build verification; Linux verification per MCA ruling above; `C15`/`O5` advisory feed (time-varying external input); and later, post-integration `C13` and `C14` on integrated `main`.

## Workspace, documentation parity and hygiene

- **Workspace:** `UNO-PERSISTENT`, on `seaop/communication`, clean (`diff`, `diff --cached`, and untracked files empty). No product file, branch, or checkout ref modified. Pre-existing prunable `00.foundation-uno-neutral` registration and stale local `template/neutral` (`106d54ef...`) left untouched (`G06`).
- **Scratch:** `.temp/` has **0 entries** (observed); REV wrote zero temp files anywhere. Linux `/home/sean/s17-r14` removal is EX-supplied (not independently inspectable from Windows sandbox). Pre-existing 24 `uno-*` system-temp files (`N6`) untouched.
- **Publication:** this run edits only `.docs/execution-report.md` and `.docs/state/streams/S17.yaml` (`record_revision` 15 → **16**, `status: rework-required`, `actor: MCA`, `attempt: 2`) on `seaop/communication`. Normal fast-forward push only; no CI triggered (communication branch excluded), no spend, no deployment.

## Handoff to MCA

ROLE: MCA | ACTION: Issue `UNO-M05-04` r3 **attempt 3 of 3** bounded rework authority — select Route A (fast-forward follow-up commit on `632a6feb...` / `01e35c2a...` clarifying `C3`) or Route B (explicit Owner `G06` force-with-lease exception), authorise the minimum declaration-derived `T6` fix in `tests/deployment/u06-deterministic-archive.test.mjs`, and issue the Linux Chromium (`F2`) verification ruling | STREAM: S17 — record_revision 16 (`rework-required`, `attempt: 2`)
REPO: https://github.com/provelopment/provelopment-foundation-uno | MODE: github-only (or local-review if inspecting locally) | LOCAL: none required for GitHub-only MCA
COMM: seaop/communication at this publication (exact SHA in Owner return) | CODE: `wo/main-next` `632a6feb8703fff11be460fd3b3f66cb8e41b548` (parent `47f0734...`), `wo/009-neutral-reconciliation` `01e35c2a9f1babb0d5e5831363c773a1d5f3e288` (parent `143551f...`), targets `main` `47f0734...` and `template/neutral` `143551f...` unchanged
READ: AGENTS.md; .seaop/roles/mca.md; .seaop/procedures/mca.md; .docs/assignments/UNO-M05-04.md
SKILLS: .seaop/skills/git-github/SKILL.md; .seaop/skills/model-allocation/SKILL.md; .seaop/skills/review-assurance/SKILL.md
MODEL RECOMMENDATION: qualified Ollama Cloud first pass + independent challenge as applicable (high-impact)
ASSIGNMENT: .docs/assignments/UNO-M05-04.md | HANDOFF/REPORT: .docs/execution-report.md (this report)
Note: attempt 3 is the **final permitted attempt** before mandatory escalation under decision rule 2. Integration, `C13`, `C14`, `C18`, `C19`, Join 1, closure, and release remain withheld.

## Owner progress report

- **What I did.** I independently reviewed `UNO-M05-04` r3 attempt 2 against `C1`–`C27`: verified live remote heads (zero drift), raw-byte manifest integrity (32/32, 0 mismatches), both candidate commit shapes and blob identity, P1 parity (360/360 paths on both candidates — correcting EX's "359" text), Form A (60/60 `.docs`), neutral `deployment`/`public`/`.documents`/`O6` invariants, the complete source of `scripts/package-release.mjs` and `tests/deployment/u06-deterministic-archive.test.mjs`, the exact prefix-needing path counts (`63` main, `1` neutral), and `F1`–`F3`. I could not run `node`/`pnpm` inside this Windows sandbox (`Access is denied`), so EX test runs are clearly distinguished from REV-observed checks.
- **What passed and what failed.** The **archive packager correction itself is sound and needs zero edits** — D1's cause is removed in `scripts/package-release.mjs`, and `package.json` changes only the single `test:distribution` line. However, I **withheld acceptance and integration** (`status: rework-required`) because: (1) **`F1`** — `T6` hardcodes main's `63` prefix-needing members and fails on neutral's `1` (`wo078-family-plate.png`, 124 B), leaving `C5`, `C8`, and `C25` unmet; and (2) **`F2`** — Linux gates beyond gate 3 did not run (including the 24 non-Chromium gates and `O5` advisories), and gate 4's raw error/exit code was not recorded, leaving `C8` and `C9` incomplete. `F3` (stale `.next`) was properly corrected on Windows by EX.
- **What remains.** I handed off to **MCA** to authorise **attempt 3 of 3** (the final attempt before escalation) with two explicit decisions: (a) **Route A (recommended fast-forward follow-up commit touching only `tests/deployment/u06-deterministic-archive.test.mjs` on each candidate ref, clarifying `C3`, zero force-push)** vs Route B (Owner `G06` force-with-lease exception); and (b) the **Linux Chromium verification ruling** (repair WSL2 vs run all 24 non-Chromium gates + `T1`–`T10` locally and clarify how the 4 Chromium checks are satisfied). Eligible packager/payload/archive-identity evidence is preserved so only the changed test, clean-build checks, `O5` advisories, and Linux gaps need running. Integration, `C13`, `C14`, `C18`, `C19`, Join 1, closure, and release remain withheld.
- **Spend, CI, deployment and authority effect.** None. No CI run was started, nothing was spent or deployed, no product ref moved, and no gate was granted. Only `.docs/execution-report.md` and `.docs/state/streams/S17.yaml` (`record_revision` 16) were updated on `seaop/communication`.
