# EX execution report — UNO-M05-04 r3 attempt 3 of 3 (Route A, submitted)
Date: 2026-12-24. Role: EX. Stream `S17` (assignment revision 3), attempt 3, high-impact route, no delegation. Model route: OpenAI/Cline as the MCA Owner-model direction required; no provider switch, no paid runner, no CI dispatch. Persistent project: `C:\Users\Sean\Documents\Provelopment\00.foundation-uno` (workspace `UNO-PERSISTENT`), communication branch `seaop/communication`.

## Authority and entry state
- Authority: the MCA decision published at `45030b9fc8a0871a6f6e6cf36e0b2dbba3495bd3:.docs/execution-report.md`, which authorises **attempt 3 only**, Route A, one bounded corrective commit above each existing candidate, and withholds integration, `C13`/`C14`/`C18`/`C19`, Join 1, closure and release.
- Correction declaration: pinned at `5bf586bc08537e891ebd43adae1bba60016533a4:.docs/execution-report.md`, section “Minimum declaration-derived test correction (`F1`)”. The submitted block is a faithful transcription of that pin.
- Entry refs verified before any write: `main` `47f0734fde6b20dd60b99c95374b86c991859160` = `origin/main`; `wo/main-next` `632a6feb8703fff11be460fd3b3f66cb8e41b548` = `origin/wo/main-next`; `template/neutral` `143551f1a0811a1d14f5415090281658a61281aa` = `origin/template/neutral`; `wo/009-neutral-reconciliation` `01e35c2a9f1babb0d5e5831363c773a1d5f3e288` = its origin. `git merge-base --is-ancestor` returned 0 for both candidate parents against their remote refs, so there was no drift and no stale revision. This is the last authorised attempt.

## The change — exactly one path
`tests/deployment/u06-deterministic-archive.test.mjs` only. Blob `33ab2615…` (attempt 2, identical on both candidates) → **`29b0af849dd3af3205df4b866c3ed143363ad2f9`**, identical on both candidates, mode `100644`, UTF-8, LF-only, no BOM, 29 308 bytes, `node --check` exit 0, zero mojibake sequences. The diff is 17 insertions and 4 deletions in three regions and nothing else.

`T6` now derives the long-path population from the packed release directory:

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

The `T4` comment and the `T6` header comment lose the stale “63” wording (`real members over 100 UTF-8 bytes`; “a population derived from the release tree rather than pinned”). No `Set`, no inventory constant, no duplicated-path shortcut: the existing entry-count equality plus the per-member digest lookup already rejects a duplicated member, and the population is now `63` on `main` and `1` (`wo078-family-plate.png`) on neutral without the test knowing either number.

## Candidates (both single-parent, attempt 2 preserved)
- `main`: **`69ca3bcf81726205721a7812faf6f47af0407323`**, parent `632a6feb8703fff11be460fd3b3f66cb8e41b548`.
- neutral: **`350494532f0c7a90f886085ca794426b2e173666`**, parent `01e35c2a9f1babb0d5e5831363c773a1d5f3e288`.
- Shape and scope: `git diff --name-status 47f0734… 69ca3bc…` = `M package.json`, `M scripts/package-release.mjs`, `A tests/deployment/u06-deterministic-archive.test.mjs`; the neutral candidate against `143551f…` has the same three-path shape. `package.json` is still `7ab2e6d3…` and `scripts/package-release.mjs` still `0328dd3f…` on both candidates, so the verified packager and the lockfile are untouched. `git diff --name-status <neutral candidate> <main candidate> -- <P1 pathspec>` is empty (0 paths), so candidate parity holds.
- No force, no rewrite, no merge commit, no branch deleted, no new worktree.

## Verification — Windows (Node `v26.13.1`, pnpm `11.6.0`)
- Focused `T1`–`T10` on `69ca3bc`: 10 pass, 0 fail, exit 0 (10 638 ms). On `3504945`: 10 pass, 0 fail, exit 0 (5 278 ms). Each of `T1`…`T10` is a named pass, and `T6` exercises the derived population on both inventories.
- The 28 declared gates in declared order plus `pnpm test:distribution`: main candidate **29 of 29 exit 0** (`SUMMARY main-win: 0 failing gates of 29`); neutral candidate **29 of 29 exit 0** (`SUMMARY neutral-win: 0 failing gates of 29`). Gate 4 `pnpm exec playwright install --only-shell chromium` exit 0 and gate 23 (real-Chromium contact lifecycle) exit 0 on both.
- `verify-u06-distribution`: main `1476 passed, 0 failed, 1 skipped`; neutral `593 passed, 0 failed, 1 skipped`.

## Verification — Linux (WSL Ubuntu 26.04.1 LTS, Node `v26.13.0`, pnpm `11.6.0`, git `2.53.0`)
Run in WSL-native clones checked out at the exact candidate SHAs with clean trees (`dirty=0`), because Linux `node_modules` cannot share the Windows checkout without breaking that install.
- The 28 gates plus distribution: main **29 of 29 exit 0**; neutral **29 of 29 exit 0**. Gate 4 and gate 23 exit 0 on both, so every Chromium-dependent check is green on both hosts and both candidates.
- `verify-u06-distribution`: main `1477 passed, 0 failed, 0 skipped`; neutral `594 passed, 0 failed, 0 skipped`.

## `C26` cross-platform archive identity (fresh, this run)
The payload and the packager are unchanged from attempt 2; the archive was rebuilt independently on each host instead of reusing the earlier reading:
- `main`: `RELEASE-DIGEST 8ca88e76a34e850c9b6426bd4698aa30964695a0c7b0bd15149f32fbaa86655e`, `RELEASE-METADATA 0cb09919bc64702ac1d3b511bac061032c8da749f708428e90dc8172ff2fccc0`, archive `3dfe0503a04e6a0cbe054f39953f2b222a8cf7f147099b30da2be043794d6243` — identical three-line `SHA256SUMS` on Windows and Linux.
- neutral: `b235d94faef1ba9239ad22e5d9d912ca25296ca4343b54123562aae0de351121`, `f5289853ffd3655f59c90c89d5536e5d033e44a67fdb3fb860c95c12aba112f6`, `f6249d9d7cf25939391ee77c8d827881e42427aa9c5a9bb69810bc2281406fdc` — identical on both hosts.

## Findings, skips and limitations
- **`F1` resolved.** `T6` no longer pins an inventory count: it derives the `>100` UTF-8-byte population from the release tree, asserts that population is non-empty, asserts every such member actually carries a non-empty `prefix` inside the `155`/`100` byte bounds, and compares the observed field use with the derived count — on top of the retained per-member byte equality.
- **`F2` resolved with evidence, not a waiver.** The pinned Chromium install that had blocked earlier Linux gates now completes (`--only-shell`, repo-local/cache install only) and both Chromium-dependent checks pass on both hosts and both candidates. No system-wide package change and no spending.
- **Skips are named capability skips only**, printed by the tests themselves: gate 6, two (`this platform refused to create a dangling file link (capability), not an unwritten control`, and the support-file link), and the Windows distribution verifier, one (`this platform refused to create a link`). No gate was skipped, no assertion weakened, no bypass marker used.
- **Declared-order deviation, recorded:** the focused `T1`–`T10` run was executed first on each candidate because it is the object `F1` corrected; the 28-gate matrix then ran in declared order, and `T1`–`T10` ran again inside `pnpm test:distribution` on every leg. This is the diagnostic continuation the authority permits, not a reordering inside the matrix.
- **Tree hygiene during the matrix:** `scripts/verify-u06-distribution.mjs` deliberately rewrites `OPERATIONS.md` for its drift test (`driftTarget`, line 2240), and some gates transiently rewrite `deployment/site.config.json`; because `scripts/package-release.mjs` refuses a dirty tree for packaging, `git restore .` was used before every packaging-dependent run and before every branch switch. No unintended tracked file was committed; the final tree is clean.
- **`O5`:** the live advisory feed was exercised fresh at execution by gates 10 and 11 on both hosts and both candidates (exit 0), with no dependency, lockfile or exception-file change, so the existing residual development-only advisory disclosure stands and is not waived.
- **Not run, deliberately:** hosted CI (`C13`) — G08 public/no-deployment and the Owner direction forbid dispatch, so the automatic run on the integrated SHA remains for after integration. No integration, release, tag, deployment, provider, credential or DNS act: none is authorised here.

## Local state and hygiene
- Persistent project at `C:\Users\Sean\Documents\Provelopment\00.foundation-uno`, communication branch `seaop/communication`; the two candidates live on `wo/main-next` and `wo/009-neutral-reconciliation` and are published with this report.
- Run scratch `.temp/uno-m05-04-attempt3/` (correction script, gate scripts, raw logs) is removed before this run returns. The WSL clones used for the Linux matrix and for `C26` were deleted, and the verifier's clean-room trees under `%TEMP%` (three directories, about 12 GB, timestamps matching this run's three verifier runs) were deleted with zero residue verified for both.
- `.next` was cleared before every candidate build; no worktree was created; no branch was deleted; no history was rewritten.

## Owner progress report
I applied the declaration-pinned `T6` correction plus the `T4` wording repair to a single test file, committed it once above each attempt-2 candidate, and then ran the evidence the authority demands. `F1` is gone: the same test blob passes on the `63`-long-path `main` inventory and on the `1`-long-path neutral inventory without either count appearing in the code. `F2` is gone with evidence: Chromium installs and both Chromium-dependent checks pass on both hosts and both candidates.
- Evidence: focused `T1`–`T10` green on both candidates on Windows; the 28 declared gates plus `pnpm test:distribution` green on **Windows and Linux for both candidates**, 29 of 29 each, exit 0; `verify-u06-distribution` `1476/0/1` and `593/0/1` on Windows and `1477/0/0` and `594/0/0` on Linux (each Windows `1` is a named link-capability skip); fresh cross-host archive identity for both candidates.
- What remains: independent REV review of the two candidates against `C1`–`C27`, then whatever decisions the Owner and MCA make. Nothing is integrated, closed, released or deployed.
- Effects: no spend, no paid runner, no CI dispatch, no deployment, no credential or provider change; no product, payload, packager, `package.json`, workflow, `.seaop`, plan, project or architecture file touched — the candidate delta is the same three paths as attempt 2 with the test file corrected.

## Handoff
- Next role: **REV** (independent review). Action: review attempt 3 against `C1`–`C27` and issue acceptance or rework; this is the final authorised attempt, so a rework decision must be recorded as such rather than reset.
- Repository: `https://github.com/provelopment/provelopment-foundation-uno.git`; branch `seaop/communication` carries this report and the `S17` increment; candidates on `wo/main-next` `69ca3bcf81726205721a7812faf6f47af0407323` and `wo/009-neutral-reconciliation` `350494532f0c7a90f886085ca794426b2e173666`.
- Access mode: local Git publication only; no remote API writes. The reviewing Actor uses its own authorised persistent or isolated workspace, named in the Owner dispatch.
- Stream: `S17`, `record_revision` 18, `status: submitted-for-review`, `gate: review`, `attempt` 3.
- Pinned communication SHA: the commit that carries this report on `seaop/communication` (single child of `45030b9`); the Owner dispatch quotes the exact SHA after readback.
- Required inputs: `.seaop/roles/rev.md`, `.seaop/procedures/rev.md`, `.seaop/skills/git-github/SKILL.md`, `.seaop/skills/model-allocation/SKILL.md`, `.docs/assignments/UNO-M05-04.md`, `.docs/state/streams/S17.yaml`, this report, the pinned `F1` declaration at `5bf586b…`, and the two candidate commits above.
- Model route: as the MCA Owner-model direction directs, with no silent provider switch. Independence is unchanged: REV must verify the work itself and may not treat this report as acceptance.



