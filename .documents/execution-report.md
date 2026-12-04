# Execution report — integrated candidate qualification

**Assignment:** [current WIP](plan/wip-plan.md). **Authority:** the Owner request that carried the current-WIP prompt, with [AGENTS.md](../AGENTS.md) and
the [MCA procedure](mca-sop.md). **Date:** 2026-12-04. **Branch:** `work/uno-assurance`. **Documentation branch:** `docs/mca-ia`.

Nothing here merges main, deploys, releases or tags, and every transmitting integration stays OFF. This report is the IA's account of the work; it is
**not** an audit of it. The independent Cline Plan-mode review is the following step, and the review target is stated in section 6.

## 1. Revisions and identities

| What | Where | Revision / value |
| --- | --- | --- |
| Canonical documentation base adopted | `docs/mca-ia` | `9d251b3607150fb8a2be30c1c03c42ade2dc3394` |
| Previous technical head | `work/uno-assurance` | `e758ee3645fd705146f036c809181116e8602197` |
| **Candidate under review** | `work/uno-assurance` | `45ccba8757e9346e11979e272bbaf8ce8648ab73` |
| Payload digest | candidate | `5f2f5a360a8178b695dd039e6c0fd48fe01065d55a869130f138d0ff0f337924` |
| Metadata digest | candidate | `d8a0afa942acd07eaec36fd10548c7f4448eabeada7debe97240ed122ce9f0a8` |
| Files in the payload | candidate | 211 |
| Published production baseline (untouched) | `origin/main` | `cc78e3618d09a151d02dfc7960f74f2167b0383d` |

Seven commits, each preserved once its gates were green: `c1707ce` (record and identity corrections), `b13afd2` (repository root for the divergence
control), `5bb1330` (keyboard, contrast and geometry qualification), `9329d7d` (a disposable probe removed), `69fe485` (the shell audit reads the new
landmark attribute), `c956ca3` (identity kind held constant across two packagings), `45ccba8` (the capture record judged against its directory).

## 2. Narrow operational evidence corrections

**Keyboard.** Identity is now the accessible name in precedence order — `aria-labelledby`, `aria-label`, an **associated `<label>`**, then the
element's own text — with the link's `href` or, inside a form, the **form's action** as its target, so two controls that share a label are still
distinguishable. The declared order includes the **native disclosure**, which is focusable in Chromium and was previously missing from both the
expectation and the comparison.

The traversal runs at **320/390/768/1280 in both schemes** over **Home, About and Components** — 24 configurations, not four. For each: the skip
affordance must leave focus **inside the main landmark**, forward traversal must equal the declared order, reverse traversal must mirror it, every stop
must be visible and unobscured **in both directions**, focus must never rest on one control, and the disclosure must **open and close from the
keyboard**. Recovery drives a real 404, a `no-store` refusal, a keyboard activation, an **authorised 200 landing from the same origin**, and then a
second control that still works.

Two product corrections were required by the measurements, not chosen in advance:

- The `<main>` landmark was not a focus target, so the skip affordance moved the scroll position and left focus in the body. It now carries
  `tabIndex={-1}`, which is what makes "skip to content" put the reader in the content.
- The layout and theme preferences answered with an absolute URL built from `request.nextUrl.origin`, which is `http://localhost:<port>` behind a
  direct server whatever host the visitor used. A reader who arrived on another name was redirected to a host that does not hold the cookie the same
  response had just set: the choice was recorded and then lost. Both now answer with a relative `Location`, which every host resolves against itself.

**Contrast.** The sampler is validated against a **known-colour fixture read through a scroll offset** before any product sample, and the contrast
calculation is checked against the WCAG definition. The background is read **above and below the text run** and used only when those two agree —
sampling inside the box could land on a glyph, and sampling beside an inline link left the panel it sits in. The focus indicator is the pixel at the
**ring's own centre line** compared with the surface just outside it, so a declaration cannot stand in for paint, and the ratio is measured between the
two. Thresholds: 4.5:1 for text, 3:1 for the indicator, at four widths in both schemes. This is a named sample, not a conformance claim.

**Geometry.** The masking navigation is gone. The exchange is read from the **exact form action**, `303` and the **exact `Location`** are asserted, and
the browser's own navigation is what gets measured. The cycle is **narrow → wide → narrow** in one context at 1280 on the nested authored Page, with
the reading column and the main column both measured, restoration within two CSS pixels, and origin, path, locale, canonical and heading held constant
throughout; the fixture's wide declaration is the installed-adopter observation, measured. The colour scheme cycle asserts its response, the rendered
attribute and a **change in the painted surface**. Continued use after the cycles is proved by a keyboard activation.

**Capture.** The duplicate artifact name is gone (`preference-en-001-1280-dark.png` no longer overwrites the viewport record), a repeated name is
refused outright, and the record is judged against the directory it leaves: **names unique, every recorded file present with the digest recorded for
it, and every screenshot on disk claimed**. The collection refusal is now **named** — `origin-refused` (403) for an unreachable origin, `not-enabled`
(503) for an installation with no destination, `accepted` for anything 2xx, which fails — so an origin refusal can never be presented as the
destination proof, which is `verify-u05-enabled-states`. Local run: **66/66 observations, 18 surfaces, 23 artifacts, agreement true**.

## 3. Retained installation and distribution qualifications

**Stable identity (done).** `RELEASE.json` no longer carries `workingTreeDivergence`. Everything in it is now a function of the commit alone, so a
same-source checkout with different line endings states the same facts; how far a host's checkout drifted travels beside the payload as a host
diagnostic in the identity artifact. The distribution gate now **proves** it: it rewrites one shipped file in the working tree to CRLF — drift `git
status` does not show, because normalisation hides it — packages again, and compares payload and metadata, restoring the commit's bytes in `finally`
and checking the restoration. This is the correction the MCA's finding pointed at: the metadata identity reported for `4f68961` was a property of the
checkout that produced it.

**Attribution (done).** The generated NOTICE takes every **version from the committed lockfile** and takes a licence from the installed copy **only when
that copy's version is the locked version**. If any runtime dependency cannot be verified that way, packaging is **refused** rather than shipped with an
`UNVERIFIED` row: the notice may not state a right nobody verified. Committed inputs (`package.json`, `pnpm-lock.yaml`) are read from the commit, so
the facts are pinned to one exact revision.

**Acknowledgement and consumer-matrix items (not re-executed here).** The WIP's section 2 also lists the acknowledgement predicate and the
inspector-only consumer-matrix cases. Those were delivered and independently accepted in the previous increment (`3cfe251`, `a9333f2`), and their
controls remain in the distribution harness and the focused suite unchanged by this round. I did **not** re-derive them, and this report does not claim
fresh evidence for them: they stand on the earlier accepted record, and the independent review should treat them as such rather than as newly qualified
here.

## 4. Verification

Local, at `45ccba8`, clean tree:

| Command | Result |
| --- | --- |
| `pnpm test:presentation` | **634 passed, 0 failed** (24 keyboard configurations, 8 contrast configurations, geometry) |
| `pnpm test:contact:states` | **95 passed, 0 failed** (12 analytics boundary controls intact) |
| `pnpm test:distribution` | **522 passed, 0 failed, 1 skipped** — including the divergent-checkout payload, metadata and restoration controls |
| `node --test tests/deployment` | **552 tests: 547 passed, 0 failed, 5 skipped** |
| `pnpm test` (vitest) | 73 files, **1924 passed** |
| `pnpm test:boundaries` | 170 files, 483 edges, **0 violations** |
| `node scripts/verify-vercel-readiness.mjs` | **PASS — 134 checks, 0 failed** |
| `capture-production-evidence` (local) | **66/66 observations**, 18 surfaces, 23 artifacts |
| `pnpm lint` / `pnpm typecheck` | clean / clean |

The skips are the file-symlink controls this workstation will not create unprivileged and the packaging skips that follow from them; the Ubuntu job
creates them.

## 5. Hosted results

| Workflow | Run | Revision | Result |
| --- | --- | --- | --- |
| Verify U01 baseline | [#338](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47308819951) | `45ccba8` | `**success on `windows-2025` and `ubuntu-24.04`**; both hosts published payload `5f2f5a36…`, metadata `d8a0afa9…`, 211 files, divergence 0, capture **66/66** and 23/23 artifacts` |
| Uno Bootstrap Verify | [#350](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47308819733) | `45ccba8` | success |

Each baseline uploads two scoped artifacts per host: `distribution-identity-<os>` (the per-file manifest, the payload and metadata identities, and the
host diagnostic) and `operational-evidence-<os>` (the capture record and its 23 screenshots). Both are short-retention records of one build on one host.

## 6. Review target and limitations

**Review target:** `45ccba8757e9346e11979e272bbaf8ce8648ab73` on `work/uno-assurance`, with this report and the artifacts of run `#338` as its evidence.

Stated plainly, so the review can weigh them rather than discover them:

- **The keyboard and contrast work is a named sample.** 24 traversal configurations and four measured elements per width are more than a sample of one,
  and they are still not exhaustive: a control added to a surface this gate does not visit would not be measured, and the contrast figures describe
  named elements, not a conformance claim.
- **Two product areas changed** (`uno-site-shell.tsx`, the layout and theme preference routes). They are the corrections the measurements required, they
  change no route shape or policy, and they are the only product changes in this increment.
- **The acknowledgement and consumer-matrix qualifications rest on the earlier accepted record** (section 3), not on new evidence in this round.
- **Local evidence is loopback evidence.** First-paint, largest-paint and layout-shift were not produced by this host's browser run and are recorded as
  `null` with the reason; the hosted capture produced them, and neither is deployment evidence.
- **No self-audit.** The IA does not accept its own implementation; the completeness judgement against the architecture belongs to the review that
  follows.

**Outcome.** The narrow operational evidence corrections are complete and measured; the packaging identity is now a function of the commit and the
attribution is derived from locked inputs and refused when it cannot be; the candidate is pushed with its exact identities, its gates run on both
hosts, and nothing was merged, deployed, released, tagged or transmitted.
