# Execution report — EP planning for UNO-M05-04 r3 (bounded D1 corrective route)

## Run identity

- **Role / assignment / stream / attempt:** EP; subject order `UNO-M05-04` **r3** (EX order, **attempt 2 of 3**); stream **S17**, `record_revision` **12** (replacing 11). This publication replaces the consumed MCA route report in the live slot; that report stays reachable at `b83489cb710451eb0438af378a02508e712417a6`.
- **Route / risk class:** **High-impact**, full route, **no delegation** (`D1`–`D4` unavailable). This run grants **readiness submission only**; it exercises no verification, acceptance, integration, closure, audit or release gate.
- **Model:** dispatched route `deepseek-v4.1-flash` (qualified Ollama Cloud default), single pass, no provider fallback. The serving model is not observable from inside the run.
- **Repository / access / workspace:** `https://github.com/provelopment/provelopment-foundation-uno`; local-execution in the persistent checkout `UNO-PERSISTENT` (exact root in the private Owner dispatch), branch `seaop/communication`; one checkout, no sibling clone, no worktree.
- **Communication pin and entry state:** `b83489c…` (MCA D1 corrective route) was fetched and fast-forwarded from `bbc9214…` **before any write**; the dispatch SHA resolved only after that fetch (`git cat-file -t` = commit). Verified at entry: `origin/main` = `origin/wo/main-next` = `47f0734fde6b20dd60b99c95374b86c991859160`; `origin/template/neutral` = `origin/wo/009-neutral-reconciliation` = `143551f1a0811a1d14f5415090281658a61281aa`. No drift. The stale local `template/neutral` (`106d54ef…`) was neither read as evidence nor touched.
- **Pinned inputs read:** `AGENTS.md`; `.seaop/roles/ep.md`; `.seaop/procedures/ep.md`; `.seaop/skills/git-github/SKILL.md`; `.seaop/skills/model-allocation/SKILL.md`; `.seaop/schemas/stream.schema.json`; `.seaop/templates/{execution-report,handoff}.md`; `.docs/plan.md`; `.docs/project.md`; `.docs/execution-plan.md`; `.docs/state/streams/S17.yaml`; the assignment at r2; and the technical objects by Git readback at `47f0734…`/`143551f…` (`package.json`, `scripts/package-release.mjs`, `scripts/verify-u06-distribution.mjs`, `scripts/install-release.mjs`, `.gitignore`, the workflow, `tests/deployment/*`).

## Decision and outcome

- **Order `UNO-M05-04` r3 authored** as the bounded D1 correction, **attempt 2** of the same objective, and **submitted for independent REV readiness**. Plan **revision 23** and stream `S17` **record_revision 12** published with it. `C1`–`C21` retained, `C14` amended only to state the archive byte identity it already implied, `C22`–`C27` added; `P1`–`P6` preserved, `P7` added for the corrective scope.
- **Correction chosen (and why).** The archive is now produced **in-process**: ustar with every header field pinned (mode `0000644`, uid/gid 0, empty uname/gname, mtime 0, typeflag `0`, POSIX `ustar`+`00`), members sorted by UTF-8 path, `/` separators, fail-closed `prefix` splitting, and a gzip container written by hand (fixed 10-byte header with OS `255`, DEFLATE **stored** blocks, own CRC-32). Rejected alternatives: the host `tar` (the cause of D1); a zlib-produced deflate stream (bytes vary with the host's zlib build and gzip OS byte — the same class of defect); a new dependency (out of scope and unnecessary). A stored-block stream is the only encoding whose bytes are independent of the host by construction; the 14.17 MB payload is dominated by already-compressed PNGs, so the size cost is marginal against the byte identity `C14` requires.
- **Failure is made loud.** The `archived` flag and its swallowing `catch` are removed; `SHA256SUMS` is written only after the archive exists and always carries exactly three lines. `scripts/verify-u06-distribution.mjs` is unchanged; `package.json` changes by the single `test:distribution` line so the existing gate runs the focused regression first.

## Work performed (observed)

1. **Dispatch validated** (role EP, local-execution, workspace, stream, revision, attempt) and the communication tip fast-forwarded with no other ref touched.
2. **Defect reproduced from the object, not the report.** `scripts/package-release.mjs` at `47f0734…` invoked `execFileSync("tar", ["-czf", …, "--mtime=1970-01-01", "--owner=0", "--group=0", …])` inside a `try` whose `catch` set `archived = false`, and appended the archive line only when `archived` was true. Windows resolves `tar` to libarchive/bsdtar, which rejects those GNU options.
3. **Payload measured from the commit:** **393** files in the `INCLUDE` set, **14,174,614** bytes; longest member with the `<name>-<version>/` prefix **124** bytes; **63** members exceed the 100-byte `name` field and therefore need the ustar `prefix` field; **no** payload path carries git mode `100755`; **no** non-ASCII payload path.
4. **Construction proved feasible on this host (Windows).** An in-memory implementation produced a deterministic stream (two builds byte-identical), a valid gzip (`gunzipSync` round-trip, tar length a multiple of 512, zero trailer), a correct per-entry checksum and the standard CRC-32 vector (`cbf43926`), and a one-byte content change changed the archive digest.
5. **A silent-truncation hazard found and closed.** A naive `lastIndexOf("/", 100)` split truncated a long member name at exactly 100 bytes — the same failure class as D1. The order now requires the split that satisfies `prefix ≤ 155` **and** `remainder ≤ 100`, and **throws** when none exists. Re-probed with the corrected rule: a 253-character member round-tripped complete through host `tar` extraction with byte-equal content.
6. **Order, plan and state authored**; execution-plan wording reconciled (revision header, current position, remaining-step row, dependency chain, integration hold, neutral rules, archive-determinism rule, next actionable, retirement).

## Changed paths and exact revisions

Documentation only, on `seaop/communication`:

- `.docs/assignments/UNO-M05-04.md` — r2 → **r3** (subject order for EX, attempt 2).
- `.docs/execution-plan.md` — revision 22 → **23**.
- `.docs/state/streams/S17.yaml` — `record_revision` 11 → **12** (`revision` 3, `gate` readiness, `status` submitted-for-readiness, `actor` EP, `attempt` 2, `base_sha` `47f0734…`, `candidate_sha` null).
- `.docs/execution-report.md` — this report.

**No product file, candidate ref, branch, tag, workflow, dependency or lockfile was written or moved; no CI run was dispatched.**

## Evidence (planning level)

- `E1` **Dispatch, refs and pins.** `git cat-file -t b83489cb…` = `commit` after fetch; `git rev-parse origin/main origin/template/neutral` = `47f0734f…` / `143551f1…`; the two candidate refs equal those tips; the dispatch's `MAIN`/`NEUTRAL` match. Proves the entry state and that no drift existed.
- `E2` **Defect cause, from the object.** Source readback at `47f0734…:scripts/package-release.mjs` shows the host-`tar` invocation, the `catch { archived = false }` and the conditional archive line; the REV confirmation at `bbc9214…` records the two-line/three-line divergence. The correction removes the cause, not the symptom.
- `E3` **Payload facts.** `git ls-tree -r -l -z 47f0734…` measurement: 393 payload files, 14,174,614 bytes, longest member 124 bytes with the release prefix, 63 members needing the ustar `prefix` field, no `100755` mode, no non-ASCII path. These numbers are pinned in the order so EX can be checked against them.
- `E4` **Writer determinism and validity.** In-memory probe on Windows: two builds byte-identical; `gunzipSync` accepted the stream; tar length a multiple of 512 with a zero trailer; per-entry checksum `016344` recomputed correctly; CRC-32 of `123456789` = `cbf43926` (standard vector); a one-byte content change changed the archive digest.
- `E5` **Truncation hazard and corrected split.** A naive last-slash split truncated a 143-character member at 100 bytes; the corrected rule (prefix ≤ 155, remainder ≤ 100, else throw) round-tripped the full 253-character member through host `tar` extraction with byte-equal content, and an unrepresentable name threw.
- `E6` **Direction conformance.** The order implements each element of the MCA direction: minimum correction (`scripts/package-release.mjs` plus a focused regression path), in-process deterministic generation with pinned metadata and sorted portable members, no silent failure, no host-dependent omission, no hand-written checksums, no new dependency, no workflow change, byte-identical mirroring to neutral, preserved deployment and Form A, full two-host matrix, fresh digest, independent audit, separate per-target authority. No gate is weakened or skipped.
- `E7` **State record.** `S17.yaml` carries every schema-required key, `status` = `submitted-for-readiness` (valid enum), `actor` = `EP`, `attempt` = 2, `base_sha` a 40-hex SHA, `candidate_sha` null (allowed), `record_revision` 12 after 11.

## Limitations and checks not run

- **EP writes no code and runs no product gate.** `T1`–`T10`, the 28-gate matrix, `pnpm test:distribution`, the digest and the archive identity are EX work and REV verification; nothing here attests them.
- **Cross-host byte identity is argued by construction, not observed.** No Linux execution was performed in this planning run; `C14`/`C26` require two-host observation on the exact objects, by two clean rooms.
- The construction was proved on a **fixture**, not on the full 393-file payload; EX must demonstrate it on the real payload (`T6`) and through host extraction (`T7`).
- Candidate SHAs are unknown and deliberately not predicted. No candidate was created, and no product tree was checked out or modified.
- **Non-blocking observation routed to MCA** (owner of the documents): `.docs/plan.md` and `.docs/project.md` still name `main` `2843b41…` and "`UNO-M05-04` r2" as current. The next authorised MCA edit should reflect `main` `47f0734…`, `template/neutral` `143551f…` and r3. EP does not write those files.

## Deviations and hygiene

- **Scratch deviation (G05), disclosed.** The first feasibility probe was written to the system temp path `%TEMP%\uno-archive-probe.cjs` before an authorised per-run directory was used; it was deleted and its absence verified in the same run. Every later probe used `.temp/ep-r3-probe/`, which was removed and verified absent, leaving `.temp/` empty. No run-owned file survives anywhere.
- **Line endings.** The rewritten assignment was normalised to LF to match the other `.docs` files after an intermediate write produced CRLF; content was unaffected.
- **No destructive Git.** One fast-forward of `seaop/communication`; no branch, tag, worktree or product ref moved; no stash, reset, rebase or force; explicit-path staging only.
- **G08.** Public / no active deployment; documentation-only publication; no CI dispatch, spend, deployment, credential or provider call.

## Remaining work and next handoff

Next gate: **independent REV readiness** of order r3 and execution-plan revision 23. REV must check that the objective and criteria are achievable; the corrective scope is exactly three P1 paths; determinism follows from the construction and not only from a test; `C14` can no longer be satisfied by a host-dependent artefact; the gate matrix, parity/Form A invariants and Owner decisions are preserved; no coverage is weakened and no test is bypassed; and the dependency chain is consistent. Readiness is not acceptance and grants no EX authority; the MCA/Owner decision must name the three paths and re-affirm `P1`–`P7`.

### Handoff to REV

ROLE: REV | ACTION: Independent readiness review of order UNO-M05-04 r3 and execution-plan revision 23 | STREAM: S17 record_revision 12
REPO: https://github.com/provelopment/provelopment-foundation-uno | MODE: local-review | LOCAL: UNO-PERSISTENT (private Owner dispatch)
COMM: this publication (exact SHA in the Owner dispatch) | CODE: base main 47f0734fde6b20dd60b99c95374b86c991859160; base template/neutral 143551f1a0811a1d14f5415090281658a61281aa; no candidate exists
READ: AGENTS.md; .seaop/roles/rev.md; .seaop/procedures/rev.md
SKILLS: .seaop/skills/git-github/SKILL.md; .seaop/skills/model-allocation/SKILL.md
MODEL RECOMMENDATION: glm-5.4:cloud
ASSIGNMENT: .docs/assignments/UNO-M05-04.md | HANDOFF/REPORT: .docs/execution-report.md
Check the live tip and subject authority per AGENTS.md before acting. Record your own execution report in the allocated local slot and publish it by local Git; verify remote availability before returning. Readiness only — no acceptance, EX authority, integration or closure.

## Owner progress report

- **What I did.** Converted the confirmed D1 defect into a bounded, executable correction: authored order `UNO-M05-04` **r3** (attempt 2) with a fully specified deterministic archive construction, a ten-check focused regression, a fail-closed replacement of the silent omission, and an amended `C14`; reconciled execution-plan **revision 23** (current position, remaining-work row, dependency chain, integration hold, new archive-determinism rule, next actionable, retirement) and stream `S17` **record_revision 12**.
- **Evidence.** Pins and refs verified against the live remote; the defect reproduced from the source object; payload size and the 63 prefix-needing members measured; the construction proved deterministic and extractable on this host; a latent truncation defect found and closed in the plan. All of it is recorded above with the exact numbers and outputs.
- **What remains.** Independent REV readiness → MCA/Owner EX authority naming the three paths and re-affirming `P1`–`P7` → EX attempt 2 (three-path candidates, two-host matrix, archive and `SHA256SUMS` evidence) → independent acceptance → separate per-target integration authority → serial integration → fresh hosted `C13` and full `C14` → REV confirmation → independent AUD → Join 1 → closure.
- **Spend, CI, deployment and authority effect.** None. No CI run was dispatched, nothing was spent or deployed, no provider was contacted, no product ref or branch moved, and no gate was granted. The only change is documentation on `seaop/communication`.