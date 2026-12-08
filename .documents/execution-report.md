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
- No main publication, release, tag, donor modification or provider activation.
