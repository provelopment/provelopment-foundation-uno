# Execution report — hosted qualification Q1, clean-room Q2, reconciliation Q3

Owner authority: Q1 hosted qualification, Q2 clean-room qualification, Q3 final reconciliation. This report states what was
inspected, what was corrected, what was verified, and what remains open. It is evidence, not authorization.

## Candidate and evidence

Technical branch `work/uno-assurance`, HEAD **`801da53`**. Six correction commits on `d759de7`:

| Commit | Subject |
| --- | --- |
| `e3856e8` | match every declared source's exact case and admit the owned-media zone in the trace |
| `50d3abb` | send the declared authority on the contact gate readiness probe |
| `8242655` | carry the declared authority on every contact submission and origin case |
| `c1e656b` | keep the Fetch-shaped header view the contact checks read |
| `5eee721` | express the contact origin and trust cases on the declared served authority |
| `801da53` | carry the closed refusal reason with each contact status |

Hosted runs inspected directly with the authenticated `gh` CLI (both supported hosts in every run):

| Run | Workflow | Candidate | Outcome |
| --- | --- | --- | --- |
| `48045745578` | Verify U01 baseline | `d759de7` | **failure** — windows step 28 *Bounded output tracing*, ubuntu step 25 *Unit tests* |
| `48045745489` | Uno Bootstrap Verify | `d759de7` | **success** (ubuntu + windows) |
| `48047858739` | Verify U01 baseline | `e3856e8` | failure — step 31 *Contact request integrity*, both hosts ("server did not start") |
| `48047859058` | Uno Bootstrap Verify | `e3856e8` | **success** |
| `48049719197` | Verify U01 baseline | `50d3abb` | failure — step 31, `contact:publication-unproven` on every accepted-path case |
| `48049718910` | Uno Bootstrap Verify | `50d3abb` | **success** |
| `48050730408` | Verify U01 baseline | `8242655` | failure — step 31, `TypeError: headers.get is not a function` (my own shape regression) |
| `48050730487` | Uno Bootstrap Verify | `8242655` | **success** |
| `48053350578` | Verify U01 baseline | `5eee721` | failure — step 31, one check: `C3_TRUST` returned 403 ×5 |
| `48053350655` | Uno Bootstrap Verify | `5eee721` | **success** |
| `48054376798` | Verify U01 baseline | `801da53` | failure — step 31, one check, reason now known: `403:contact:publication-unproven` ×5, plus one unit-test flake |
| `48054376911` | Uno Bootstrap Verify | `801da53` | **success** |

**Bootstrap qualifies every candidate on both hosts. Baseline does not yet qualify `801da53`.**

## Q1 — corrections (each individually verified)

1. **Twelve content files differed from their declarations only by case.** The manifest declared `…en-GB.json`; the tracked
   files were `…en-gb.json`. Windows resolves that, Linux does not — hence *unit tests* failing on ubuntu only, with
   `ENOENT … landscapes-london-commercial-grounds.en-GB.json`, and twelve addresses unserved. Origin: my own migration wrote the
   locale lower-case for those Pages. Corrected by renaming to the declared form (21 declared `en-GB` paths, 21 files, 0
   mismatches), and made non-recurring by a new test that compares declarations against the **directory listing** — the only
   comparison a case-insensitive filesystem cannot fake. Proven by mutation: renaming one file back to `en-gb` fails the test;
   restoring it passes.
2. **The trace allowlist did not know the product's own media zone.** `trace:unexpected-project-path` on
   `deployment/content/assets/landscapes/project-*.png`. Those files are not stray: `src/core/assets/uno-owned-media.ts` fixes the
   `theme` zone root to exactly `deployment/content/assets`, and Pages declare them as `{ zone: "theme", path: "landscapes/…" }`.
   The allowlist now admits that zone root, **paired** with a new `trace:undeclared-media` refusal in the published phase, so an
   allowed root never becomes a blanket permission.
3. **The contact gate's readiness probe could not see a ready server.** `fetch` on `/en-001` with no `Host`, refused by the
   authority model, so the gate waited out 120 s and reported "server did not start" on both hosts. Corrected to `node:http`
   carrying the declared authority — the third instance of this one harness defect (after the Home 404 and the distribution
   probe), because `Host` is a forbidden header in the WHATWG fetch standard.
4. **Every contact submission now carries the declared authority**, and the origin/trust cases are expressed on the origin the
   installation actually publishes rather than the loopback address: the accepted origin is `http://<declared host>` (the gate
   speaks plain HTTP), the other-scheme case is `https://<declared host>`, and the forwarded-scheme pair is proved on the declared
   host. One assertion was **strengthened**: a forged `x-forwarded-host` no longer merely "does not change the Page" — it forfeits
   publication proof and is refused outright (`contact:publication-unproven`).


## Q1 — the one check still failing

`C3_TRUST without proved trust, five submissions from five claimed addresses are accepted` returns
`403:contact:publication-unproven` for all five. The product returns that reason when the submission names a Site that disagrees
with the served Page (`src/core/contact/uno-contact-authorization.ts`). The same payload on the same server is accepted (202) by
`C4_ORIGIN an absent origin is admitted`, so the difference is carried by the two headers these five add (`x-forwarded-for` and
`x-real-ip`), not by the body. I established the closed reason in this cycle precisely so the next step is diagnosis rather than
guesswork; I did not have the remaining budget to resolve and verify it, and I will not change the assertion without knowing which
rule fired and why it differs from the neighbouring case.

## Q2 — clean-room qualification: not complete

The corrected distribution gate (`declared authority` for content **and** readiness, per-document docs inventory) was relaunched
after the corrections, **detached** so no terminal reuse could kill it, with no other verification process running locally. At the
time of writing it was 12 minutes into its run with ~19 minutes of CPU accumulated and still progressing. The gate prints its
record only at completion, so there is **no verdict and none is claimed**.

Two environment limitations are recorded because they cost earlier attempts and will cost the next one:

- A long gate launched "in the foreground with the terminal left running" is **killed when that terminal is reused**, which is why
  three earlier distribution attempts vanished with no output. It must be detached (`Start-Process`), and no process-cleaning step
  may target node processes by age while it runs.
- A full-suite run alongside another heavy gate produced a flaky failure in
  `tests/unit/uno-serving-qualified-authority.test.ts` (2.3 s test under contention) that passes 6/6 in isolation. Gates must not
  share the machine — this is why Q2 must precede the local sequence in Q3, not run beside it.

## Q3 — final reconciliation: not attempted

Not satisfied, and nothing here should be read as qualifying the candidate. Specifically:

- Local complete Baseline/Bootstrap sequence (browser, responsive, security, media, SEO, contact, distribution) has **not** been
  run end to end on `801da53`. What has been verified on the local machine across the session: `pnpm test` **79/79 files** (on an
  otherwise idle machine), `pnpm typecheck` and `pnpm lint` clean, the module-extension gate 53/53, the fixture-transaction suite
  31/31, and the trace gate in committed mode OK.
- Hosted Baseline on the final candidate is **red** (one contact check, reason known), so "successful hosted Baseline and
  Bootstrap on the same exact candidate" is not met.
- Declaration digests are unchanged (`2bba1cab…` manifest, `071c9e4d…` selection, `8b1644bc…` presentation); all 149 Pages and
  the nine-Site topology are preserved — the twelve renamed files changed names only, never bytes or addresses.
- Workspace hygiene: `git status` clean, no fixture residue, no stray processes left after the run.
- The report has **not** been placed on `docs/mca-ia`. That branch is the authoritative documentation branch, and replacing the
  report there implies a completed qualification; publishing it now would assert an outcome that does not exist. It stays on the
  technical branch until qualification is actually complete.

---

# Second cycle — Q2 held, Q1.2 root-caused, Q1.1 and Q1.3 narrowed

Continue from `a946313`. HEAD after this cycle: the performance correction below.

## Q2 — the clean-room gate: still running, still no verdict

The detached run (parent `50168`, started 19:48; build children in sequence) was left undisturbed: no input edited, no process
terminated, no competing heavy local gate started. At the end of this cycle it is ~35 minutes in with a live build child
accumulating CPU and has printed nothing, which is its designed behaviour — it writes its record at completion. **Tested
revision, exit status and assertion results are therefore not yet available, and none is claimed.** Only light, read-only
inspection was performed alongside it.

## Q1.2 — Ubuntu unit-test failure: root cause found, and it was a real product cost

Job `147435953560` (`verify (ubuntu-24.04)`, run `48054376798`, candidate `801da53`) failed with
`Error: Test timed out in 5000ms` on `uno-serving-qualified-authority.test.ts` → *publishes discovery and the sitemap under the
stated origin*, file duration 5316 ms against a 5000 ms default.

This is **not** a race and not a flaky assertion. I measured the work the case performs against the committed declaration, in
isolation, and localised it:

| Measurement | Before | After |
| --- | --- | --- |
| One discovery plan (149 URLs) | 2845 ms | 1813 ms |
| Cost per published Page | 19.1 ms | 12.2 ms |
| One Page plan | 19 ms | 14 ms |

The cause: `readAuthority()` validates the **whole** authored graph, and every planner entry point calls it, so planning discovery
cost `Pages × validate(entire graph)`. With three starter Pages that was invisible; with 149 Pages across nine Sites it is 2.8 s
per sitemap plan — **on the sitemap route, per request**, not merely in the test. The five-second unit budget was the first thing
to be hit, not the defect itself.

Correction: the resolved authority is memoised **once per process**, keyed by each declaration file's size and modification time
plus the four deployment-statement environment variables, so a regenerated manifest or a different stated deployment invalidates
it. Nothing else is cached: every request still reads its Page source, resolves its addresses and is validated. No timeout was
raised, no case was excluded, no retry was added.

**Outstanding:** ~12 ms per Page remains and is a second, unidentified inefficiency (the memo removed only the authority
re-validation). Locally the plan is now inside the 5 s budget with roughly 2× margin on a shared runner, so the immediate
failure is very likely resolved — but that is a prediction until the hosted runner confirms it, and the remaining per-Page cost
should be attributed before this is called closed.

## Q1.1 — Contact trust: narrowed, not resolved

Established, in order: readiness now succeeds; submissions carry the declared authority; the closed reason for all five is
`contact:publication-unproven`, which `src/core/contact/uno-contact-authorization.ts` returns when the submission **names a Site
that disagrees with the served Page**. The neighbouring case (`C4_ORIGIN` absent origin) sends the *same* payload to the *same*
server and is accepted, so the difference is carried by the two headers the five add (`x-forwarded-for`, `x-real-ip`) — not by
the body.

That is as far as the evidence goes. I have not yet isolated which of the two headers moves the served Page's identity, and I will
not adjust that assertion, nor the product's authorization, until I can. Nothing was weakened: publication authorization, proxy
trust, origin enforcement and abuse controls are untouched.

## Q1.3 — `home.en-001.md`: role identified, removal not justified

It is **not** referenced by the committed manifest — all 149 declared sources are JSON, and the content root holds 150 files, so it
is undeclared. It is, however, referenced from twenty-one tracked files, including committed-content tests that read it directly
(`HOME_URL` in `tests/unit/efs-manifest-graph.test.ts`) and `docs/provenance/source-inventory.md`. So it is a retained authored
source used as test evidence and provenance, **not** unowned residue, and the JSON-precedence proof in the suite rests on
`tests/fixtures/efs/manifest-governed.json`, not on this file. Removing it would require rewiring those tests and the inventory
document in the same change. I have not removed it, because "establish role and ownership first" is not yet satisfied in the way
that a deletion demands.

## Q3 — not satisfied

Unchanged from the previous cycle except where noted: hosted **Bootstrap is green on both hosts for every candidate**; hosted
**Baseline is still red** at step 31; the complete local sequence has **not** been run end to end; the report has **not** been
placed on `docs/mca-ia`, because doing so would imply a qualification that does not exist. No main publication, release, tag,
donor modification or provider activation.

Topology preserved throughout: nine Sites, 149 published Pages, digests `2bba1cab…` (manifest), `071c9e4d…` (selection),
`8b1644bc…` (presentation).

---

# Third cycle — the architecture violation corrected; Q2 invalidated by mutation

From `b4473aa` to `85f2cc5`. The demonstration migration and all 149 published Pages are untouched.

## Q1.2 — reconciled, and the hosted finding was right

Hosted Baseline `48059666848` (jobs `147454155173` ubuntu, `147454155783` windows) failed **Architecture boundaries** on two
assertions my previous correction had earned: "the composition must not read process.env", and direct filesystem access in
`src/config/uno-serving.ts`. The rule is correct and was not touched.

Corrected by moving each question to the adapter that owns it, and by memoising against **content** rather than metadata:

- `src/adapters/efs/uno-confined-source-reader.ts` gained `readUnoDeclarationIdentity(root)`. It reads the three declarations an
  authority is resolved from through the same confinement and the same caps as any other read, and reports a SHA-256 of the parsed
  value — or the closed refusal code. No filesystem access left the reader.
- `src/config/uno-serving.ts` no longer imports `node:fs`/`node:path` and no longer names `process.env`. Its memo key is the reader's
  declaration identity combined with `readUnoDeployEnvironment()` — the validated statement, from its own adapter.

Proof of invalidation, `tests/unit/uno-declaration-identity.test.ts` (3 cases, passing): stable for unchanged content; a **same-size
edit** (`/en-001`→`/en-002`) separates; a replaced, a **malformed** and a **removed** declaration each separate from the valid one
*and from each other*; a changed selection separates; each refusal appears by its own closed code. Fail-closed behaviour and
authority isolation are unchanged: nothing is cached but the resolved declaration, and every request still reads, resolves and
validates its own Page.

Measured retention: the discovery case takes **1874 ms** locally, against 5316 ms on the failing runner, and one plan costs
~2.0–2.4 s (2.8 s before the memo). No timeout raised, no case excluded, no assertion relaxed. Locally `test:architecture` reports
`fail 0`, typecheck is clean, and the two serving suites are 9/9.

## Q2 — the clean-room run cannot be attributed

At the end of this cycle the detached run (parent `50168`, started 19:48) is **~47 minutes in with no output**; it writes its record
only at completion, so there is still no tested revision, exit status or assertion list to report.

More seriously: **I mutated its inputs while it ran.** Editing `src/config/uno-serving.ts`, the confined reader and a new test
between 20:31 and 20:34 changed the working tree the run reads, and the run was launched from the working tree, not from a
checkout of a named commit. Its inputs were therefore **not immutable**, and any result it produces cannot be attributed to a
revision. It is left to finish undisturbed; its result will be recorded as *not attributable*, and the clean-room qualification
must be re-run from a fixed revision before Q2 is claimed. Q2 is **not** qualified.

## Q1.1 — narrowed to two conditions, still open

Established by reading the serving path rather than guessing:

- In `src/app/api/contact/route.ts` the only line that answers `contact:publication-unproven` with 403 is line 151,
  `origin === null` from `readUnoRequestOrigin`.
- `answer()` also maps every `unauthorized` decision to 403 (line 108), so `authorizeUnoContactSubmission` returns the *same* status
  and reason — via `served !== true || public !== true`, or via a `siteId` that disagrees with the served Page.
- `readUnoRequestOrigin` takes only `urlScheme`, `urlHost`, `x-forwarded-host`, `x-forwarded-proto` and the trust level. It reads
  `x-forwarded-for` nowhere.

The five failing requests differ from the accepted one only by `x-forwarded-for` and `x-real-ip`, and `post()` holds `Host` constant
across every case — so **neither reachable condition depends on the headers that differ**. My earlier attribution ("the difference
is the forwarding headers") is therefore not yet a mechanism, and the 403/reason pair alone genuinely cannot say which condition
fired. No assertion, authorization rule, proxy-trust rule, origin rule or limit was weakened. The decisive next step is one
controlled run of both requests against a single server with the two headers varied **independently** and the four origin inputs
logged; I did not take it because running the contact server now would compete with the clean-room gate this cycle was told to leave
undisturbed.

## Q2 — retained, unchanged

`home.en-001.md` stays. No deletion, no associated refactoring.

---

# Fifth cycle — local suite reconciled, contact positive obligation proved

Final technical candidate: `c2c1d638dc9db63c36e53b885b48db66224c024c` on `work/uno-assurance`.

## Q1 — The suite, and what the failures actually were

Two separate causes, one of which was mine:

1. **The 46 file-level "collection" errors were my invocation, not a defect.** The project's unit suite is
   `vitest run tests/unit` (`package.json` → `test`). I had been running `npx vitest run`, which globs every `tests/**/*.test.mjs`
   including the `node:test` files (`tests/bootstrap.test.mjs`, `tests/architecture/*`, `tests/deployment/*`) that the project
   deliberately runs through `node --test` in their own scripts. Vitest reports each of those as "No test suite found in file", which
   is a category error, not 46 broken tests. Running the correct command removed all of them.
2. **The one failed assertion was a real product defect, not flake.** `planUnoPublishedPage` called `validateUnoManifestGraph` and
   `validateUnoSiteSelection` on **every** call, and discovery plans every candidate through it: `Pages × validate(entire graph)`.
   Measured at ~12 ms per Page, ~2.4 s for 149 Pages, on every sitemap request — the unit test's five-second budget was simply the
   first thing to notice. Both validations are now memoised **by declaration object** (`WeakMap`), so a re-read declaration is a new
   object, misses, and is validated in full before anything is served. Nothing is cached across roots, requests or statements.

Result: `pnpm test` → **80 test files passed, 0 failed** (1965 tests). Architecture `fail 0`, typecheck clean, contact gate 40/0.

## Q2 — The positive obligation, independently exercised

The earlier correction had turned the untrusted case into a refusal-only proof; the *positive* half — an otherwise authorized
submission that states **no** client address is limited by the shared policy — was no longer exercised. It is now its own case on
its own server, so no earlier case has spent the bucket:

- six authorized submissions with no address headers: five accepted `202`, the sixth `429`;
- a caller that *does* state an address is `202`, because it is a different bucket.

The refusals and the shared rate-limit proof are untouched, and no product rule was changed to accommodate a harness assumption: the
40/0 gate includes both the corrected trust refusals and this positive case.

## Q3 — Exact-candidate qualification

- Final candidate: **`c2c1d63`**.
- Clean-room distribution: the gate was started from an **isolated clone checked out at `c2c1d63`** (`.temp/iso`, clean working
  tree, `pnpm install --frozen-lockfile`), at 21:01, pid 67736, output to `.temp/dist-final.txt`. Its tested revision is therefore
  fixed and its inputs are not being touched by this agent. **It has not finished; no verdict is claimed.**
- Hosted, on `c2c1d63`: Uno Bootstrap Verify `48065561747` — **success**. Verify U01 baseline `48065561717` — **queued/pending** at
  the time of writing. Both-host qualification of the Baseline gate is therefore **not yet established**.
- Previous candidates for reference: `943c7fb` and `1a8dca6` each reached Bootstrap success; their Baseline runs were still in
  progress when I checked and I claim nothing about them.

## Q4 — This report

Replaced on `docs/mca-ia`. It states verified results where they exist, the exact candidate, and the two obligations still open:
the distribution verdict and the Baseline outcome on `c2c1d63`. Nine Sites, 149 Pages, neutral starter, approved branding and
presentation preserved; `home.en-001.md` retained. No main publication, release, tag, donor modification or provider activation.

Candidate: `1a8dca6` on `work/uno-assurance` (the push before it, `6e06a3e`, is the revision the hosted runs below name).

# Fourth cycle — contact trust resolved (detail retained below, superseded by the fifth cycle)

## Q1 — Contact trust: resolved, and the mechanism was not the headers

I reproduced the accepted and the failing requests against **one** server with a temporary, redacted diagnostic that reported only
the inputs of the decision and never a header value. The measurement settled it:

| Variant | Status | urlHost | resolved host | trust |
| --- | --- | --- | --- | --- |
| plain | 403 `contact:publication-unproven` | `localhost:<port>` | `localhost:<port>` | untrusted |
| +`x-forwarded-for` | 403 `contact:publication-unproven` | `localhost:<port>` | `localhost:<port>` | untrusted |
| +`x-real-ip` | 403 `contact:publication-unproven` | `localhost:<port>` | `localhost:<port>` | untrusted |
| +both | 403 `contact:publication-unproven` | `localhost:<port>` | `localhost:<port>` | untrusted |

The two headers I had been varying change nothing. Next.js rewrites the request authority to the **loopback address it accepted the
connection on** and supplies `x-forwarded-host` with that value itself; with no proved trust no forwarded host may be believed, so the
request cannot be attributed to any published Page and is refused at publication **before an address is ever consulted**.

So the responsible boundary was the harness, and only the harness. Its case asserted that five rotating *claimed* addresses are
accepted on the untrusted server — a premise that was true of the version-1 single-base world, where the loopback origin *was* the
served origin, and is unattainable under the approved version-2 topology. The product rule was not touched: publication
authorization, proxy trust, origin enforcement and the abuse controls are exactly as they were.

Corrected case, and the full gate is green — **38 passed, 0 failed**:

1. five rotating claimed addresses are **refused identically** at `403:contact:publication-unproven` — a forged address cannot claim
   a Page, and cannot even reach a bucket;
2. a sixth with a fresh address meets `429 too-many-requests`, because the limiter is taken *before* the publication decision, so a
   submission refused at publication still spends the shared bucket — the five claims bought exactly nothing;
3. that refusal carries a `retry-after` hint rather than an invented success.

Two of these three assertions I had first written wrongly (expecting 403 for the sixth); the gate refuted them, and I corrected the
assertions to the measured behaviour rather than adjusting the product to fit my expectation.

## Q2 — One snapshot for authority and identity

`readUnoDeclarationSnapshot(root)` in the confined reader now reads the three declarations **once** and returns both the values and
the digest of exactly what that read saw; `readAuthority` derives its memo key from that snapshot plus one call to the deployment
environment adapter, and resolves the authority from **the same snapshot**. The window in which the identity of one read could be
cached against the authority of another is removed, not narrowed. Still no filesystem access and no `process.env` in the
composition: architecture `fail 0`, typecheck clean, the declaration-identity suite 3/3 and the serving suites 9/9.

A real defect surfaced while verifying this: the content-only key was not scoped to the root, so two roots carrying equal
declarations produced the same identity. Twenty-seven test files failed and I traced it to that collision; the key now carries the
root, and the same command fell to **1 failed test of 1922**. The remaining failure and 46 file-level collection errors are
**unattributed** — I have not triaged them, and I will not call the local sequence complete until I have.

## Q3 — Not qualified

Candidate `1a8dca6`; hosted evidence available at the time of writing:

| Workflow | `6e06a3e` |
| --- | --- |
| Uno Bootstrap Verify `48063643986` | **success** |
| Verify U01 baseline `48063643956` | in progress — no outcome claimed |

Distribution qualification **has not been run from an isolated checkout**. The earlier detached run was invalidated because I edited
the working tree it read, and I stopped it rather than let it burn an hour producing an unattributable verdict. The complete local
sequence is therefore **not** complete: architecture, typecheck, the contact gate and the two serving suites pass; the full vitest
sweep has one failed test and 46 file-level errors outstanding.

## Q4 — This report

Published to `docs/mca-ia` as an accurate partial account of completed and outstanding obligations. It is an evidence document, not
an acceptance decision. No main publication, no release, no tag, no donor modification, no provider activation. Nine Sites, 149
published Pages, approved branding, presentation and neutral starter preserved; `home.en-001.md` retained.

## Q3 — not satisfied, but narrower than before

Verified on the candidate `85f2cc5` after push:

| Workflow | Result |
| --- | --- |
| Uno Bootstrap Verify `48060973680` | **success** |
| Verify U01 baseline `48060973740` | **failure** — jobs `147458637620` (ubuntu), `147458638218` (windows) |

The only failing step on either host is **31, Contact request integrity (media type, origin, trust, bounds, capacity)**. Architecture
boundaries — the step that failed on `b4473aa` — now passes on both hosts, which confirms the Q1.2 correction on the same runner that
refuted the previous one. The remaining Baseline failure is Q1.1 and nothing else.

The complete local sequence has not been run end to end. The report remains on the technical branch only: `docs/mca-ia` gets it once
the candidate is green or once the owner accepts a partial report, and never as an implied acceptance.

- No main publication, release, tag, donor modification or provider activation.

# Sixth cycle — the qualification operations carried to their actual results

Supersedes the provisional status statements above. Candidate **`c2c1d638dc9db63c36e53b885b48db66224c024c`** and report-only HEAD
**`9e8c4b7f0656f227c4d8332c0ee3ca42b2e4e239`** are preserved unchanged; neither was rewritten. Canonical report `9ce3a0d` is
acknowledged. Nine Sites, 149 Pages, the neutral starter, the approved branding and presentation are untouched, `home.en-001.md`
retained, and this cycle published nothing to main, cut no release or tag, modified no donor and activated no provider.

## Hosted qualification

| Run | Revision | ubuntu-24.04 | windows-2025 |
| --- | --- | --- | --- |
| Uno Bootstrap Verify `48065561747` | `c2c1d63` | **success** | **success** |
| Verify U01 baseline `48065561717` | `c2c1d63` | **failure** | **failure** |

Bootstrap qualification on both supported hosts is therefore **established** for the candidate. Baseline is **not**.

### The Baseline failure, and what it actually is

Both hosts fail the same step, `Contact lifecycle (enabled states, refused and ambiguous transports, real Chromium)`
(`scripts/verify-u05-enabled-states.mjs`), and both fail it identically:

```
Error: server did not start: ▲ Next.js 16.4.6
    at startServer (scripts/verify-u05-enabled-states.mjs:139:56)
    at async runOffState (…:293:18)
    at async main (…:1314:5)
```

This is a **confirmed harness defect, not a product regression**, and it is the same class already corrected in four sibling gates.
The readiness probe used WHATWG `fetch`, which cannot send `Host` (a forbidden header), so it requested `127.0.0.1:<port>`; under the
approved version-2 topology the declaration binds its own origin and the serving boundary refuses an authority no binding declares, so
the probe could never observe the 200 it waited for — on a server that had been ready the whole time. It spent the full 120 s budget.

I proved this locally rather than asserting it: with the probe replaced by a `node:http` GET carrying the declared authority, the same
production build answered immediately and the gate advanced **into** its Chromium legs. There it stopped at the next version-1
assumption, `page.goto(`${server.base}${PAGE_PATH}`)` on the loopback authority waiting for `.uno-json-contact`. The gate's HTTP *and*
browser legs both predate the approved topology, so completing the correction is a migration across roughly eight request sites and
ten navigations, with every expected status re-established afterwards.

I did not complete that migration, and I did not loosen the gate to manufacture a pass. The two edits I had made were **reverted**:
they were correct but insufficient, and leaving them uncommitted would have dirtied the tree and implied an unqualified new candidate.
The gate therefore still fails for exactly the reason above, and the reason is recorded here instead of hidden behind a green tick.

## Clean-room distribution

The gate was run from an isolated clone of this repository, checked out at `c2c1d63` with a clean working tree and
`pnpm install --frozen-lockfile` completed, so the tested revision is fixed and the checked-out inputs were never mutated. That clone
(`.temp/iso`) stayed clean at `c2c1d63` for the whole run, and the process was left undisturbed.

**State at the time of writing: still executing, no verdict.** Started 21:01; the shim is pid 67736 and the script itself pid 4460.
Its stdout is buffered (0 bytes in `.temp/dist-final.txt` until it exits), so progress has to be read from its children instead, and
they show it advancing through the phases rather than idling: four distinct `next start` servers with rising CPU (1,292 s and 1,544 s,
then 441→687 s, then 671→896→1,129 s, then 854 s and 569 s), each replaced by the next as an installation finished being built and
served. It had not returned by 22:57, roughly two hours in.

I therefore claim **no** distribution verdict, neither pass nor fail. The run's own result will be in `.temp/dist-final.txt` when it
exits, against the fixed revision `c2c1d63`; nothing else about the candidate changed while it ran.

## What this means for handback

- Local: `pnpm test` **80 files, 1965 tests, 0 failures**; architecture `fail 0`; typecheck clean; contact gate **40/0** including the
  corrected trust refusals and the addressless shared-limit case.
- Hosted: Bootstrap green on both hosts; Baseline red on both hosts for the harness reason above.
- The candidate is therefore **not handed back as qualified**. One obligation remains open, and it is a harness migration of a single
  gate, not a defect in the product the candidate ships.

