# Execution report — six independent-audit corrections

**Status:** R1–R6 implemented and verified at the exact technical candidate; the replacement candidate is ready for the separate targeted independent re-review. No production merge, deployment, release, tagging, live provider activation or transmission occurred.

**Independence.** This report is the implementer's account of what was changed and what actually ran. It is not a self-acceptance and not a substitute for the re-review.

## Exact revisions

| Role | Revision |
| --- | --- |
| Audit input (REVISE) | [`45ccba8`](https://github.com/provelopment/provelopment-foundation-uno/commit/45ccba8757e9346e11979e272bbaf8ce8648ab73) |
| Canonical documents used by the audit | [`c14662b`](https://github.com/provelopment/provelopment-foundation-uno/tree/c14662b76e5a18111ebe5b66be3f6c6ba5530355/.documents) |
| Report the audit assessed | [`fa7a2b6`](https://github.com/provelopment/provelopment-foundation-uno/blob/fa7a2b6d1cc598f96d78a742f6ccf593a0ddc8ef/.documents/execution-report.md) |
| Canonical documents for this remediation | [`efae4c5`](https://github.com/provelopment/provelopment-foundation-uno/tree/efae4c533303f61468dfa82eca53672844abcb51/.documents) |
| Technical history preserved from | [`3f6142b`](https://github.com/provelopment/provelopment-foundation-uno/commit/3f6142bc2205e56d9117c385599bef120790cfac) |
| **Substantive technical candidate** | **`ce2a2ab7eb6535eccfc44c37047d79d414f7d9f9`** |
| Hosted verification of that candidate | [Verify U01 #340](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47344598013) (both hosts), [Bootstrap #353](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47344597910) |
| Governance head carrying this report | The documentation-only commit that adds this file; it contains no technical change |

Corrections: `910d685` (R1), `2902768` (R2), `f969727` (R3), `40acb6f` (R4), `c9c8515` (R5), `bbb0d3c` (R6), `f3def0e` (blocking R2 step), `fe43af3` (R3/R6 exactness), `ce2a2ab` (the pinned browser the distribution step now uses). The technical branch history was not reset, rebased away or force-pushed.

## Candidate identity and hosted evidence

| Fact | Ubuntu 24.04 | Windows 2025 |
| --- | --- | --- |
| Job | `145080880794` — success, 62 steps | `145080880162` — success, 62 steps |
| Payload digest | `b7e62d0a3d0cf83b22ed3e778522ab1363a738cddc3f7579e2256e61d94bd698` | identical |
| Metadata digest | `67ae7de17d5bdfba0ce2e54cfd920eeabab203e612b3126efa8348f5c52af5af` | identical |
| Commit / files / identity | `ce2a2ab…` / 211 / `candidate` | identical |
| Host divergence | 0 divergent paths | 0 divergent paths |
| Distribution gate | 562 passed, 0 failed, 0 skipped | 562 passed, 0 failed, 0 skipped |
| F5 presentation gate | 730 passed, 0 failed | 730 passed, 0 failed |
| Operational capture | 66/66 checks, 18 surfaces, 23 artifacts, 22 distinct image hashes | same counts |
| Identity artifact | `distribution-identity-ubuntu-24.04` (`15848425498`) | `distribution-identity-windows-2025` (`15849480229`) |
| Operational artifact | `operational-evidence-ubuntu-24.04` (`15847114500`) | `operational-evidence-windows-2025` (`15849185523`) |

The operational record is loopback only (`http://127.0.0.1:3210`), names the same candidate commit, reports `deploymentId: null` and states its own limitations. The 23 screenshots carry the same 23 file names on both hosts and 22 distinct hashes on each; no image byte is identical across hosts, which is expected for different font rasterisation. A file name is not treated as a unique hash.

## Per-finding results

### R1 — language preference redirect authority (High)

**Before.** `POST /uno-language/...` planned against the request `Host` but answered `NextResponse.redirect(new URL(path, request.nextUrl.origin))`. The origin was the address the process listened on, not the authority the visitor used, so an authorized visitor on another Site name could be redirected off the Site — and the cookie just set was lost. The F5 helper stripped authority from `Location`, hiding it.

**After.** The planner returns only a local single-slash canonical pathname (protocol-relative paths, backslashes and control characters are refused), and the handler returns that path verbatim as a relative `Location`, exactly as the layout handler already did. Locale and publication policy are unchanged.

**Evidence.** Unit control: a `//other.example/about` canonical is refused with `choice:input-invalid`; the planned path is `/de-ch/about`. Hosted F5 (`730/0` on both hosts) now proves: the same deliberate submission under `uno-starter.example` and under the loopback authority returns the **identical** relative `Location` `/de-ch/about` with the same cookie; a real browser activates the rendered control, receives a `303` whose own header is `/de-ch/about`, lands on `/de-ch/about` on the origin it started from with `lang="de-CH"` and its own canonical, keeps the recorded cookie, continues to that language at the locale-less address, and records nothing for a script submission. An absolute redirect fails both the equality and the raw-header assertion.

**Residual.** The browser proof runs over loopback with the real product path; the two-authority proof is HTTP-level. Both are synthetic; no live provider or production host was contacted.

### R2 — trusted runtime NOTICE attribution (High)

**Before.** The packager trusted the installed `license` string once the installed version matched the lockfile: a missing field became `UNSPECIFIED`, a changed string was published as verified. The notice was written after the release directory had been removed and partially written, so a refusal could leave a half-built or removed release behind.

**After.** A committed reviewed attribution map (`scripts/uno-runtime-attribution.mjs`) records, for each declared runtime dependency, the exact locked version, the lockfile's own content digest and the licence that exact release states, with provenance. Packaging requires the committed manifest, the lockfile version and digest, the reviewed row and the installed copy (name, version, licence) to agree; a missing or stale reviewed row, a version or digest disagreement, an absent or misnamed installed copy, or a missing, blank or changed licence refuses by name. The decision is made **before** the output directory is touched, the notice is rendered from reviewed facts, and the release name comes from the committed manifest.

**Evidence.** `tests/deployment/u06-runtime-attribution.test.mjs`, now a blocking step on both hosts: positive rows for all four packages; pure refusals for a missing row, a stale row, version and integrity disagreement, absent/misnamed/wrong-version install, and missing/blank/altered licence; real packaging refusal with a substituted installed copy restored in `finally`, compared against a pre-seeded release, archive, `SHA256SUMS` and `EXPECTED.sha256` that must remain byte-identical. The distribution gate also asserts the reviewed row for every declared dependency and the absence of any placeholder. 0 failures on both hosts; both packaged the same notice into the same payload digest.

**Residual.** The map is a reviewed statement about four direct runtime dependencies, not a general licence scanner; a future dependency or version change requires an explicit reviewed edit, which is the intended fail-closed behaviour.

### R3 — fail-closed interruption acknowledgement (High)

**Before.** The verifier accumulated `report.check` failures and then granted retry from `terminationProved` alone. A wrong checkpoint digest, an empty generation id or an invalid physical path could be reported as a failure while the retry still ran, and generation identity was matched by suffix.

**After.** One decision (`validateAcknowledgedPreparation`) now answers: the shared abandonment predicate accepts the directory (non-linked, direct child of *this* installation's `releases/`, confined checkpoint of exactly that generation, no completion), the checkpoint names **this** attempt's payload, the generation is not the one serving, the invocation is a dependency install, and the acknowledged pids descend — by the operating system's own process table — from the installer this harness spawned, including the grandchild through the shim. Retry is authorised only by `acknowledgement.ok === true && termination.proved === true`. Diagnostics remain but cannot grant permission.

**Evidence.** Hosted distribution (`562/0/0` on both hosts) runs the real interruption, termination and retry, and adds disposable fixtures built from the real checkpoint: unaltered (accepted), another commit (`not-this-attempt`), another digest (`checkpoint:identity-mismatch`), empty generation id (`checkpoint:invalid`), a name that merely ends with the id, the serving generation (`active-generation`), and an acknowledgement outside the owned tree (`ownership`). Every refusal denies retry even with a proved termination; a proved termination without an acknowledgement denies retry; the unowned process is still alive (nothing was signalled); the retry boundary is counted and stays at zero for all refusals; the installation record and the serving generation are byte-identical across the block. Only the one proved acknowledgement reaches the single retry call.

**Residual.** Ownership is established from the process table (`/proc`, `Get-CimInstance`, `ps`); a platform that cannot answer is a refusal, not a pass. Exclusive maintenance remains the contract; no concurrent-operator path is claimed.

### R4 — actual installation consumer matrix (Medium)

**Before.** The damaged-generation table called `inspectCompletedGeneration` only, so a consumer could mishandle a row the inspector refused while the table stayed green.

**After.** Nine damaged cases are each built as an otherwise valid, serving installation with the real writers, exactly one property is damaged, and five consumers are driven: the shared active resolver, `status`, the installed launcher, upgrade preparation and rollback.

**Evidence (hosted, both hosts).** Every row reached every consumer; the file prints the matrix rather than a count:

- directory name belonging to another generation → `completion:identity-mismatch/generationId`, `status:active-incomplete`, launcher `completion:identity-mismatch`, upgrade `installation:active-ineligible`, rollback `completion:identity-mismatch`
- duplicated ownership entry → `completion:zone-duplicate`, `status:active-incomplete`, same upgrade, rollback `completion:zone-duplicate`
- omitted ownership entry → `completion:zone-missing/zones`, `status:active-incomplete`, rollback `completion:zone-missing`
- impossible timestamp → `completion:timestamp-invalid/completedAt`, `status:active-incomplete`, rollback `completion:timestamp-invalid`
- blank `BUILD_ID` → `completion:runtime-invalid/.next/BUILD_ID`, `status:active-incomplete`, rollback `completion:runtime-invalid`
- Next package not Next → `completion:runtime-invalid/node_modules/next/package.json`, `status:active-incomplete`, rollback `completion:runtime-invalid`
- runtime file linked outside the generation → `completion:runtime-unconfined/node_modules/next/package.json`, `status:active-incomplete`, rollback `completion:runtime-unconfined`
- record gone → `installation:record-absent/installation.json`, `status:record-missing`, upgrade `installation:record-absent-but-completed`, rollback `rollback:record-absent-but-installed`
- record malformed → `installation:record-malformed/installation.json`, `status:record-missing`, upgrade `installation:record-malformed`, rollback `installation:record-malformed`

Each row also proves a nonzero launcher exit with a parsed refusal and no child sentinel, no package-manager invocation, and a byte-identical installation after upgrade and after rollback. The link row is genuinely exercised on both hosted hosts (562/0/0); `EPERM` when creating links is reported as a capability skip only where the platform refuses it.

**Residual.** A consumer that cannot observe a condition is recorded as N/A with its reason rather than as a pass; no row was N/A on either hosted host.

### R5 — independent keyboard expectations and 24-case coverage (Medium)

**Before.** The builder produced 16 configurations, not 24; the expectation was produced by querying the rendered DOM, so a markup reorder moved both sides; two controls with the same role, text and destination collided; the disclosure was focused directly rather than reached by traversal.

**After.** The gate runs the explicit three Pages × four widths (320/390/768/1280) × two schemes product and records each unique configuration. Expectations are authored data: the skip affordance, the header brand and action, the three colour-scheme submissions, the language landmark, the primary navigation, each Page's authored content controls and the footer's navigation, facts, reading width and links. A control's identity is `landmark | role | accessible name | target`, so placement and duplicates are distinguished. The disclosure is reached by traversal, opened from the keyboard, traversed forward and back while open and closed again from the keyboard.

**Evidence.** Hosted F5 `730 passed, 0 failed` on both hosts, including: exactly 24 unique configurations executed and every Page/width/scheme combination present; forward and reverse sequences equal to the authored arrays; every stop inside the viewport and unobscured; no trap; the disclosure reached and operated by keyboard only; the German control met by traversal activated with a natural landing on `/de-ch/about` (same origin, `lang="de-CH"`, own canonical); and the comparator rejecting both a reordered pair and a substituted identity.

**Residual.** This is keyboard assurance for the three authored starter Pages at four widths in two schemes; it is not a claim of general WCAG conformance. The Components table region is focusable and its accessible name is the concatenation of its cells; that is recorded as authored, not asserted as desirable.

### R6 — actual installed-adopter rendered geometry (Medium)

**Before.** F5 measured its own restarted presentation fixture, and distribution compared only the adopter's on-disk `wide` declaration; an installed installation could serve a different composition while both passed.

**After.** The distribution gate measures inside the session the shipped launcher started: the active record and its six identity fields, the live launcher process, the nested authored Page, its adopter edit and canonical, and then the rendered geometry. The cycle is read from what the generation actually declares — this one declares `narrow` — submits the alternate layout and then the declared one from the **rendered** forms, reads the exact `303` `Location` and the natural final URL, and requires a meaningful column change, restoration within the established 2 CSS-px tolerance, unchanged origin/locale/Page/heading, and a working control afterwards. No forced style and no forced navigation.

**Evidence.** Hosted distribution `562/0/0` on both hosts includes the R6 checks; the measured generation was verified as the active record's generation, with all six identity fields present and the launcher process alive. F5's own fixture evidence is retained separately.

**Residual.** One installed adopter at one wide viewport per host; other viewports and other adopters are not claimed.

## Gates executed

Hosted, at `ce2a2ab` (both operating systems, 62 steps each): Node 26 assertion, frozen install, pinned Chromium, security floors, installation eligibility (including the R4 matrix), the new runtime-attribution step, brand/copy, declaration baseline, advisory guards and audits, bootstrap, architecture boundaries and graph, boundaries and extension, lint, typecheck, unit tests, U04 hermetic contract, production build, bounded trace, bundle privacy, function inputs, contact integrity and lifecycle, providers, actions, media, SEO, localization, F5 presentation, operator docs, provider wiring and lifecycle contracts, diagnostics, production HTTP (demonstration, U03 refusals, fixture injection), U03 published and three-Site browser proofs, U04 JSON slice and 22-module consent, deployment readiness, independent distribution (with R3, R6 and identity publication), and the operational capture.

Locally, before publication: `pnpm lint`, `pnpm typecheck`, `pnpm test` (1,925 unit tests), the installation suite (79 tests; the R4 matrix exercised eight rows with the link row capability-skipped on this Windows workstation), the attribution suite (11 tests), F5 (`730/0`) and distribution (`561/0/1` capability skip). The same commands ran on both hosted hosts without a skip.

## Preserved and not reopened

The accepted analytics, module, privacy, security, brand, rights, transport and publication campaigns were not reopened; their gates ran unchanged in the same hosted jobs. Installation lifecycle, media fetch and retirement, the configured action, the six-field rollback, the inactive B1 fixture distinction and both clean rooms are unchanged and still asserted. Transmitting integrations remain OFF: no enquiry, analytics transmission, credential, DNS change or provider activation occurred.

## Remaining limitations

1. Every server interaction is synthetic loopback; the operational record is not deployment evidence and carries `deploymentId: null` by design.
2. The attribution map covers the four direct runtime dependencies at these exact versions and digests; it is not a transitive or general licence inventory.
3. Ownership proof in R3 depends on the host's process table; an unanswered question is a refusal.
4. R5 states keyboard assurance for the starter's three Pages at four widths in two schemes, not universal conformance.
5. R6 measures one installed adopter at 1280 CSS px per host.
6. Hosted Ubuntu and Windows package the same identity; a platform that refuses a link reports a named capability skip rather than a pass.

## Handoff

The replacement candidate is `ce2a2ab7eb6535eccfc44c37047d79d414f7d9f9`, verified on both supported hosts, with payload `b7e62d0a3d0cf83b22ed3e778522ab1363a738cddc3f7579e2256e61d94bd698` and metadata `67ae7de17d5bdfba0ce2e54cfd920eeabab203e612b3126efa8348f5c52af5af` identical across them. A separate, targeted independent Cline Plan-mode re-review should examine R1's redirect authority, R2's trusted attribution, R3's fail-closed interruption proof, R4's consumer rows, R5's independent expectations and R6's installed measurement. Production main, deployment, release tagging and live provider activation remain untouched pending that review and separate authority.



