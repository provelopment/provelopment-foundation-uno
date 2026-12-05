# Execution report — five residual corrections

**Status:** the five corrections the targeted review left open are implemented and verified at one exact technical candidate. **R3, R1, R4, R5 and R6 are resolved;
R2 was accepted and is unchanged.** Nothing merged main, deployed, released, tagged, activated a provider or transmitted anything.

**Independence.** This is the implementer's account of what changed and what actually ran. It is not a self-acceptance, and it is not a substitute for the
targeted independent re-review that follows. Where a measurement or an artifact is the evidence, the link is given rather than a summary of it.

## 1. Exact revisions

| Role | Revision |
| --- | --- |
| Review disposition (REVISE) | [`ce2a2ab`](https://github.com/provelopment/provelopment-foundation-uno/commit/ce2a2ab7eb6535eccfc44c37047d79d414f7d9f9) |
| Canonical branch this work started from | [`ecc1a43`](https://github.com/provelopment/provelopment-foundation-uno/commit/ecc1a43e97a49d3d79bc1e762e8d9db954a56974) (`docs/mca-ia`) |
| Technical history preserved from | [`ecd4ae4`](https://github.com/provelopment/provelopment-foundation-uno/commit/ecd4ae46b7c084ef67c7bc6d6f2e1aed2cb869f5) |
| R3 — interruption authority | `ddf8485` |
| R1 and R5 — named-host browser proof, skip continuation | `a1af80c` |
| R4 — exact consumer refusals | `04a7391` |
| R6 — authored-wide adopter, exact destination | `45e454c` |
| R6 and R3 — measured generation authored wide, empty-id layer pinned | `643b5f8` |
| **Final technical candidate** | **`643b5f8115be52f8581dff7735f057ddd7c3d1bb`** |
| Hosted verification of that candidate | [Verify U01 #341](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47471628108), [Uno Bootstrap Verify #355](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47471628104) |

The technical branch history was not reset, rebased away or force-pushed: `ecd4ae4` is an ancestor of `643b5f8`, and the four corrections were committed
between adjacent focused checks.

Two commits were needed for R3 and R6 because the first full run of the distribution gate **failed on two of this work's own new assertions**, and both were
real:

- `an empty generation id is refused` expected the gate's own layer (`checkpoint` / `generation-unknown`), but the shared abandonment predicate refuses the
  empty identifier one layer earlier (`physical` / `checkpoint:invalid` on `generationId`). The refusal was correct and already stricter than the assertion
  claimed, so the assertion was pinned to the layer that actually decides.
- `the installed adopter is independently known to declare wide` found the measured generation authored **narrow** (`foundation/main narrow`). That is what
  made the earlier weakness concrete: the fixture was not an adopter known to declare wide. The generation under measurement is now authored `wide` before
  its snapshot is taken, so the round trip is genuinely `wide → narrow → wide`.

Neither correction weakened a claim; both made a written assertion agree with what the product actually does.

## 2. Candidate identity

| Fact | Value |
| --- | --- |
| Payload digest | `b7e62d0a3d0cf83b22ed3e778522ab1363a738cddc3f7579e2256e61d94bd698` |
| Metadata digest | `fa9a17e84cb588cb5dd4547c24f5ae89e9abfb3ea9c7c84723fae39b5df7bd1b` |
| Manifest digest | `91116183b02ba3798d421df81117a75bb101df9768fbbe84f22ca188b9b6bb2c` |
| Files in payload | 211 |
| Host working-tree divergence | 0 on both hosts |
| Package | `provelopment-foundation-uno@0.1.0` |
| Commit named in the payload | `643b5f8115be52f8581dff7735f057ddd7c3d1bb` |

Payload, metadata, manifest and file count are **identical on `linux-x64` and `win32-x64`**, read from the two downloaded identity artifacts rather than from a
summary; the 211-entry manifest text is byte-identical between them.

The payload digest is **unchanged from `ce2a2ab`'s `b7e62d0a…`**, and that is the expected result rather than a coincidence: every change in this round is in
verification tooling (`scripts/verify-u06-distribution.mjs`, `scripts/verify-f5-presentation.mjs`,
`tests/deployment/uno-installation-eligibility.test.mjs`), and no product file differs. The distribution the adopter receives is byte-identical; what changed
is what the gates prove about it. The metadata digest necessarily differs from the previous candidate's `67ae7de1…` because it records this candidate's
commit.

## 3. Per-finding results

### R3 — interruption acknowledgement and retry authority (High)

**Before.** `descendsFrom(pid, ancestor)` returned `ok: true` when the two numbers were equal, so the positive fixture — which nominated the gate's own pid
as both installer and acknowledging child, with a null grandchild — proved nothing about the process table. A checkpoint naming the right payload was
accepted as "this attempt" without any independent attempt identity, and the refusal controls called the predicate and then read a counter that the refusal
branch could not have incremented, so they never exercised the boundary they claimed to protect.

**After.**

- `descendsFrom` records an **observed edge** at every step and returns success only when a real parent link reaches the ancestor. Equality is refused as
  `self-ancestry`.
- `validateAcknowledgedPreparation` requires three **distinct, live** identities — the installer the harness spawned, the child that acknowledged, and a
  grandchild — and refuses a missing grandchild (`grandchild-unknown`), a reused pid (`not-distinct`) or a non-live one (`not-live`).
- The acknowledgement is bound to the attempt by facts the harness established before spawning: a **nonce** carried in `UNO_ACK_NONCE` and echoed by the
  acknowledging process, the **mode** the gate asked for, and a **time window** it observed. None of the three is read back out of the acknowledgement.
- One `guardedRetry` function is the only place `perform` is reachable. The real retry and all fifteen refusal-shaped probes call it, each probe with an
  action that records whether it was reached, so "the boundary was not entered" is observed at the boundary.
- The controls run against a **real three-generation process tree** this gate starts (`installer → child → grandchild`), whose ancestry is asserted from the
  process table before any control uses its pids.

**Evidence (local, full gate).**

- `the control tree is three distinct live identities`, `the control child and grandchild really descend from the control installer`,
  `a self-ancestry comparison is refused rather than satisfied` — pass.
- Eleven refusals each pass twice: the refusal itself, and `— denied at the guarded boundary with nothing performed`. They cover another commit, another
  payload, an empty generation id, a suffixed directory name, the serving generation, **another attempt's nonce**, **a checkpoint outside the observed
  window**, **self-ancestry**, an unowned live process, **an omitted grandchild** and **a reused grandchild**.
- `a linked proposed directory is refused as a link` and its boundary probe — pass, exercised here because this workstation can create the junction.
- `a proved-false termination denies retry`, `an ambiguous termination denies retry`, `an absent termination denies retry` — pass.
- `no refusal reached the retry or reclamation action` (`{invocations: 0, reclamations: 0, refusals: 15}`) and
  `the guarded boundary was entered exactly once, by the one proved acknowledgement` — pass.
- `the refusal controls signal nothing`, `left the installation record unchanged`, `left B1 byte-identical` — pass.

**Residual.** Ownership still depends on the host's process table, and an unanswered question remains a refusal. No unrelated process termination or
installer corruption was observed, and exclusive maintenance is unchanged.

### R1 — language preference redirect authority (High)

**Before.** The handler already answered `303` with the planner's relative path, and two-authority `POST` assertions held. The remaining gap was the browser
proof: it ran on `127.0.0.1`, so a control rendered with the wrong form authority on the Site's own name could escape both the direct `POST` and the
loopback browser scenario.

**After.** The browser is launched with `--host-resolver-rules=MAP uno-starter.example 127.0.0.1:<port>`, so the authorized Site name is a **real origin**:
the URL carries no port, the server receives `Host: uno-starter.example` exactly, and the browser follows the `303` itself. This replaced an earlier
route-fulfilment attempt, which could not work: a fulfilled redirect is not followed back through the route handler, and the run failed with
`net::ERR_NAME_NOT_RESOLVED` on the very navigation under test. The control is still the one the Page rendered, and no `goto` substitutes for the
submission.

**Evidence.** `the visitor's origin is the authorized Site name`, `the browser landed on the origin it started from, not the listening socket`,
`the recorded choice belongs to the authorized Site name` (cookie domain `uno-starter.example`), `the continued navigation stayed on the authorized Site
name`, plus locale (`de-CH`), canonical (`https://uno-starter.example/de-ch/about`), heading, exact `303` `Location` `/de-ch/about`, the two-authority raw
`POST` comparison, and the script-submission refusal — all pass. The handler was not rewritten and no locale or publication policy changed.

**Residual.** The named-host proof is HTTP plus loopback-socket browser evidence, not production.


### R4 — actual consumer refusal matrix (Medium)

**Before.** Nine rows × five consumers already ran, with the launcher sentinel, zero package-manager work and byte-unchanged state. What was loose was the
vocabulary: rollback accepted **any** `rollback:` prefix, so a malformed record reported as `rollback:record-absent-but-installed` would have passed, and the
missing-zone row did not assert its `zones` detail.

**After.** Each row carries the exact outward `rollback` reason, asserted with `equal`; the missing-zone row asserts `detail: "zones"`; and a comment records
why the inspector-only expected-commit and expected-payload controls stay at the inspector/activation boundary instead of becoming cells that could only
read N/A.

**Evidence (local `node --test tests/deployment/uno-installation-eligibility.test.mjs`).** 79 tests, **77 pass, 0 fail, 2 skipped** in 12.5 s. The printed
matrix:

- directory name of another generation → `completion:identity-mismatch/generationId`, `status:active-incomplete`, launcher `completion:identity-mismatch`,
  upgrade `installation:active-ineligible`, rollback `completion:identity-mismatch`
- duplicated ownership entry → `completion:zone-duplicate`, rollback `completion:zone-duplicate`
- omitted ownership entry → `completion:zone-missing/zones`, rollback `completion:zone-missing`
- impossible timestamp → `completion:timestamp-invalid/completedAt`, rollback `completion:timestamp-invalid`
- blank `BUILD_ID` → `completion:runtime-invalid/.next/BUILD_ID`, rollback `completion:runtime-invalid`
- Next package not Next → `completion:runtime-invalid/node_modules/next/package.json`, rollback `completion:runtime-invalid`
- runtime file linked outside the generation → **capability skip on this workstation** (`this platform refused to create the escaping runtime link`), so its
  cells read N/A and it is not counted as exercised
- record gone → `installation:record-absent/installation.json`, upgrade `installation:record-absent-but-completed`,
  rollback `rollback:record-absent-but-installed`
- record malformed → `installation:record-malformed/installation.json`, upgrade `installation:record-malformed`,
  rollback **`installation:record-malformed`** — no longer able to pass as absent-but-installed

**Residual.** The two skips are the honest link-capability skips; the hosted hosts exercise the link row inside the integrated gate. No broader matrix
campaign was started.

### R5 — skip continuation (Medium)

**Before.** The skip affordance was proved to put focus inside `main`, and the page was then **reloaded** before the next assertion, so a regression that
reached `main` and sent the very next `Tab` back into the header would have passed.

**After.** Immediately after the skip is activated — before any reload — one `Tab` is pressed and the resulting stop is compared with the stop the Page
**authors** next: its first content control, or the first control after the main region when the Page authors none. The expectation comes from the fixture's
declarations (`PAGE_CONTENT[…].closed[0] ?? shellAfter(…)[0]`), never from the DOM the traversal walks. The same stop must also be in view and unobscured.

**Evidence.** `the stop after the skip affordance is the Page's authored next control` and `that continued stop is in view and unobscured` pass on **all 24
configurations** (3 authored Pages × 4 widths × 2 schemes); the 24-case forward/reverse traversal, the duplicate/order sensitivity comparator and the native
disclosure controls are unchanged and still pass.

**Residual.** Keyboard assurance covers the starter's three Pages at four widths in two schemes — not universal conformance.


### R6 — installed adopter layout and continued navigation (Medium)

**Before.** `declared = wide.frame` took the expected initial layout from the rendering under test, so an adopter declaring `wide` while rendering `narrow`
would pass a `narrow → wide → narrow` cycle; and continued use accepted `page.url().startsWith(base)`, which an unchanged URL satisfies.

**After.**

- The generation under measurement is authored **`wide`** before its snapshot is taken, and the expectation is read for the selected Site from that
  generation's `deployment/site.config.json` — on disk, not from the frame.
- The first render must equal the authored declaration; the round trip is then **`wide → narrow → wide`** through the rendered forms, with a meaningful
  column change, restoration within two CSS pixels, and unchanged origin, path, locale, canonical and heading.
- Continued use activates a real nav control whose destination is a **different** Page and asserts that exact origin and path — `/en-001` — and that the
  destination document's canonical is the adopter's own canonical for that path.

**Evidence.** All `U06_INSTALLED` checks pass, including `the installed adopter is independently known to declare wide`,
`the first render is the authored declaration`, `the installed reading column really changes`, `the installed column is restored within two CSS pixels`,
`the activated control reached exactly /en-001 on the authorized origin` and `the destination document is the Page the control named`. The live launcher,
the active six-field generation identity, the nested authored marker/canonical and the earlier preservation fixture are unchanged.

**Residual.** One installed adopter at one 1280 CSS px viewport per host; other viewports and other adopters are not claimed.

## 4. Gates executed

**Local, at `643b5f8`, on this Windows workstation:**

| Gate | Result |
| --- | --- |
| `node scripts/verify-f5-presentation.mjs` | **782 passed, 0 failed** |
| `node scripts/verify-u06-distribution.mjs` | **587 passed, 0 failed, 1 skipped** |
| `node --test tests/deployment/uno-installation-eligibility.test.mjs` | **79 tests, 77 passed, 0 failed, 2 skipped** |

The single distribution skip and the two installation skip(s) are the same genuine capability limit — this workstation refuses to create the link fixtures —
and each is reported as a skip by name rather than counted as a pass. Two earlier attempts to run the distribution gate were refused before any check ran,
once for an uncommitted tree and once because files were edited while it was running; both are recorded here rather than quietly retried, and the final run
was made on a clean, settled tree.

**Hosted, at `643b5f8`, on both supported hosts:** [Verify U01 #341](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47471628108)
and [Uno Bootstrap Verify #355](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47471628104).

### 4a. Actual hosted results

| Fact | `ubuntu-24.04` | `windows-2025` |
| --- | --- | --- |
| Verify U01 #341 job | `145521311545` — **success, 62 steps** | `145521311178` — **success, 62 steps** |
| Bootstrap #355 job | `145521310742` — **success, 9 steps** | `145521310784` — **success, 9 steps** |
| Distribution gate | **588 passed, 0 failed, 0 skipped** | **588 passed, 0 failed, 0 skipped** |
| F5 presentation gate | **782 passed, 0 failed** | **782 passed, 0 failed** |
| Operational capture | 66/66 observations, 18 surfaces, 23 screenshots | same counts |
| Payload / metadata / manifest | `b7e62d0a…` / `fa9a17e8…` / `91116183…` | identical |
| Files / host divergence | 211 / 0 | 211 / 0 |
| Identity artifact | [`distribution-identity-ubuntu-24.04`](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47471628108/artifacts/15912851365) | [`distribution-identity-windows-2025`](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47471628108/artifacts/15912387181) |
| Operational artifact | [`operational-evidence-ubuntu-24.04`](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47471628108/artifacts/15912951149) | [`operational-evidence-windows-2025`](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47471628108/artifacts/15911878849) |

Both hosted hosts reach **588/0/0**, one more than the local 587/0/1: the hosted hosts can create the link fixtures this workstation refuses, so the link
row and the link-refusal checks are genuinely exercised there instead of being skipped. The hosted F5 count matches the local 782 exactly. Every figure above
was read from the job logs and the downloaded identity artifacts of the runs named, not inferred from the local run.

## 5. Preserved and not reopened

R2's reviewed runtime attribution and its blocking refusal controls are untouched, and R2 is not reopened. The accepted analytics, module, privacy, security,
brand, rights, transport and publication campaigns were not reopened. Installation lifecycle, media fetch and retirement, the configured action, the six-field
rollback, the inactive B1 fixture distinction and both clean rooms are unchanged and still asserted. No product file changed. Transmitting integrations
remain OFF: no enquiry, analytics payload, credential, DNS change or provider activation occurred, and no production claim is made from loopback.

## 6. Remaining limitations

1. Every server interaction is synthetic loopback; the operational record carries `deploymentId: null` by design and is not deployment evidence.
2. The attribution map covers the four direct runtime dependencies at these exact versions and digests; it is not a transitive licence inventory.
3. Ownership proof in R3 depends on the host's process table; an unanswered question is a refusal.
4. R5 states keyboard assurance for the starter's three Pages at four widths in two schemes, not universal conformance.
5. R6 measures one installed adopter at 1280 CSS px per host.
6. Link-capability skips are real skips on a host that refuses the fixture, not passes.

## 7. Handoff

The five corrections are complete at `643b5f8115be52f8581dff7735f057ddd7c3d1bb`, with the payload digest unchanged from the reviewed candidate because no
product file changed. The targeted independent re-review needs to examine only R3's guarded boundary and attempt binding, R1's named-host traversal, R4's
pinned vocabulary, R5's immediate continuation and R6's authored-wide measurement and exact destination. A separate administrative step publishes this
report to the canonical documentation branch. Production main, deployment, release tagging and live provider activation remain untouched.

