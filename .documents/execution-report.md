# Execution report — the emblem record and its candidate-bound evidence

Owner request of 2026-12-06: reconcile the mark provenance to one authoritative account, retain fresh
candidate-bound branding evidence for the three installed paths, complete applicable qualification — including
hosted Baseline and Bootstrap on both supported hosts — push the verified candidate and replace this report. The
sidebar and artwork implementation accepted at `bafd68c` was not to change: no sidebar, SVG or unrelated
implementation work was done, and there is no main publication, release, tag or provider activation.

## Candidate

Technical branch `work/uno-assurance`, candidate **`1ca4246`**
(`1ca424696ed576eb535747ff6c9316487ef3dc68`), one commit whose parent is the accepted `bafd68c`
(`bafd68ce626a4877d1d9c16ec9f9036254357a7a`), itself a child of the accepted production baseline `8ba5182`
(`8ba5182435fd5035977d34456c392a767cbb9c74`).

Canonical documentation **`b458bf0`** (`b458bf0c5c8546adff3dcbbc67aceaac2fed5aae`), fetched from
`origin/docs/mca-ia` during this operation. At the preceding read-only review that revision was not present in the
local object store and no substitute was accepted. That lineage is documentation-only, so its tree necessarily
lacks the accepted technical work: reconciliation was per path, never a merge, reset or checkout of the tree.

## Stage 1 — the provenance record

`docs/provenance/uno-mark-provenance.md` carried two full accounts. The first named the Owner-supplied
`UNO_v1_25pct_fade.svg`; the second began again at `## 2. Provenance — derived from the official emblem` and still
described the superseded green derivative as approved, with its own two-path replacement procedure. A maintainer
following that section, or its step 5, would have restored `#1f6f6b` and called the result approved.

The file is now one account:

| Section | What it now states |
| --- | --- |
| §1 What is installed | The three paths exactly, each one's surface role, 8,189 bytes at all three, SHA-256 `968da2e5…6a4d`, the 2048-square transparent canvas, `opacity="0.75"` |
| §2 Provenance | The supplied file installed byte for byte: the original `#C5161D` network, the true-black `#000000` numeral, the supplied title and opacity |
| §3 Colour references | The four colour and opacity facts with their basis |
| §4 Safety properties | No script, handler, `foreignObject`, image, remote reference, payload, font or filter URL, and the validators that assert it |
| §5 Parity and replacement procedure | One procedure over all three paths, naming the four files whose pins move together |
| §6 Superseded artwork — history only | One table, every row **withdrawn**: the source `emblem.svg` (7,938 bytes), the green derivative (8,247 bytes, `bd804ce6…`), the interim charcoal numeral (8,250 bytes, `de749e41…`) and the concept mark (128-unit canvas, `#101620`) |

One factual correction went beyond the duplication. §1 and §5 claimed `alt="Foundation Uno"` on the published
Site. The served Site header mark is deliberately decorative — `alt=""` with `aria-hidden="true"` — because the
visible wordmark carries the name; `alt="Foundation Uno"` belongs to the **root demonstration surface**, where the
mark is the only brand element. The record and the replacement procedure now describe each surface as it is
actually served. No SVG byte changed.

## Documentation reconciliation against `b458bf0`

**Taken from the canonical revision:** the architecture refinement record (§12 of `.documents/architecture.md`)
and the four plan slots — `master-plan.md`, `delivery-plan.md`, `wip-plan.md` and `history/accepted.md`. The WIP
additionally records the Owner's direction of this operation, so the assignment of record no longer contradicts
the work it authorises; that paragraph is the only IA edit to a plan slot, and plan curation remains the MCA's.

**Deliberately kept from the candidate**, because that lineage predates the accepted technical work and its
versions are stale rather than authoritative:

| File | Why the candidate version stands |
| --- | --- |
| `OPERATIONS.md` | The docs-only copy lacks the navigation-key audit guidance and the composition default the accepted shell added |
| `docs/architecture/connect-shell.md` | The docs-only copy predates the rail, the composition choice and their preference addresses |
| `deployment/uno.env.example` | The docs-only copy names a retired `.documents/Architecture/connect-mail.md` path |
| `package.json`, `.github/workflows/*`, `deployment/site.config.json` | The docs-only tree lacks `test:responsive`, `test:reference` and the declared brand icon slot |

`.github/workflows/live-evidence.yml` exists only on the documentation branch, where it deliberately checks out
`8ba5182` to run the published capture control. It is not carried to the technical branch; that retention channel
is MCA-owned.

## Stage 2 — candidate-bound branding evidence

Served from the committed production build of `1ca4246` on an ephemeral loopback port, captured fresh for this
report rather than taken from any earlier log:

| Path | Status | Content type | Bytes | SHA-256 |
| --- | --- | --- | --- | --- |
| `/brand/uno-logo.svg` | **200** | `image/svg+xml` | **8,189** | `968da2e5d9124f1b4a3dec7a2db1181676efab3ab7eec48a986005c682c46a4d` |
| `/uno-logo.svg` | **200** | `image/svg+xml` | **8,189** | `968da2e5d9124f1b4a3dec7a2db1181676efab3ab7eec48a986005c682c46a4d` |
| `/icon.svg` | **200** | `image/svg+xml` | **8,189** | `968da2e5d9124f1b4a3dec7a2db1181676efab3ab7eec48a986005c682c46a4d` |

Each response was compared byte for byte with its committed file. The rendered references were then resolved
rather than assumed:

| Surface | Header image | Accessible name | Document icon |
| --- | --- | --- | --- |
| `/` (root demonstration) | `/uno-logo.svg` | `alt="Foundation Uno"` — the mark is the only brand element | `/icon.svg?icon.21t51jpi4j0fu.svg`, the App Router route |
| `/en-001` (published Site) | `/brand/uno-logo.svg` | `alt=""` with `aria-hidden="true"` — the wordmark carries the name | `/brand/uno-logo.svg`, `type="image/svg+xml"` |

Every referenced address was fetched and answered **200** with the same 8,189 bytes and digest, so neither surface
points at artwork other than the installed emblem.

Gates on this candidate: brand and copy **30 passed, 0 failed**; deployment readiness **135 checks, 0 failed**;
`verify-u01-http` **110 passed, 0 failed**.

Retained evidence: `.temp/brand-evidence-1ca4246/brand-evidence.json` — gitignored, bounded to this operation —
records the candidate revision, the capture time, the Node version and every fact above. The earlier
`.temp/seq/rest2.log` pass, which asserted a green fill, is **not** used: it is baseline evidence for a superseded
asset, not evidence about this candidate.

## Local qualification at `1ca4246`

| Gate | Result |
| --- | --- |
| `eslint .` | exit 0 |
| `tsc --noEmit` | exit 0 |
| unit (`vitest run tests/unit`) | **1,945 passed, 0 failed** — 75 files |
| architecture boundaries | **47 passed, 0 failed** |
| module boundaries | 176 files, 506 resolved edges, **0 violations** |
| published-declaration baseline | **4 passed, 0 failed** |
| bootstrap tests, then validator | **20 passed, 0 failed**; validator OK — 12 required files, 8 canonical documents |
| operator documentation (`r2`) | **4 passed, 0 failed** |
| brand and copy contract | **30 passed, 0 failed** |
| deployment readiness (offline) | **135 checks, 0 failed** |
| `verify-u01-http` | **110 passed, 0 failed** |
| production build | success |

## Hosted qualification — both supported hosts

| Workflow | Run | Revision | Jobs | Result |
| --- | --- | --- | --- | --- |
| Verify U01 baseline | `47660583374` | `1ca4246` | ubuntu-24.04 `146116951875`, windows-2025 `146116952190` | **success, both** (64 steps each, none failed) |
| Uno Bootstrap Verify | `47660583453` | `1ca4246` | ubuntu-24.04 `146116952505`, windows-2025 `146116952199` | **success, both** |

Retained artifacts of `47660583374`:

| Artifact | Id | Size | Expires |
| --- | --- | --- | --- |
| `ux-evidence-ubuntu-24.04` | `15993440457` | 8,339,308 | 2026-12-20 |
| `ux-evidence-windows-2025` | `15992289576` | 5,235,460 | 2026-12-20 |
| `operational-evidence-ubuntu-24.04` | `15992383553` | 6,443,464 | 2026-12-09 |
| `operational-evidence-windows-2025` | `15992767129` | 3,660,613 | 2026-12-09 |
| `distribution-identity-ubuntu-24.04` | `15993451243` | 10,785 | 2026-12-09 |
| `distribution-identity-windows-2025` | `15993675657` | 10,784 | 2026-12-09 |

The hosted brand assertions were read back from both jobs' logs rather than inferred from a green conclusion, and
the same lines appear on both hosts: `/uno-logo.svg returns 200` and `/icon.svg returns 200`, each `is served as
SVG`; `the header mark and the favicon are byte-identical`; `the served mark is the approved official-source
vector by digest`; `the served mark is exactly the approved byte length`; all five `F6_ICON` assertions, including
`the Site's declared icon replaces the installation icon`; and `verify-u01-http: 110 passed, 0 failed`.

Because the provenance document is a packaged input, each host's Baseline job also runs the bootstrap governance
gate, the operator-documentation gate and the independent-distribution gate over the packaged tree. The
reconciled record was therefore executed as an input on both hosts, not merely committed.

## Disclosed limitations

- **Hosted evidence is assertion-level.** It proves what the gates verify about served bytes and packaged inputs;
  it is not a visual observation and says nothing about a live production origin.
- **Path coverage is split deliberately.** `verify-u01-http` fetches `/uno-logo.svg` and `/icon.svg`;
  `/brand/uno-logo.svg` is covered by the presentation gate's `F6_ICON` assertions and by the local capture. The
  three paths are byte-identical, so a divergence fails the parity assertions before it can be missed.
- **The local capture is disposable by design.** `.temp` is gitignored and bounded to this operation; the durable
  record is this report plus the hosted artifacts, which expire on the dates above.
- **The WIP addendum records Owner direction**, not an MCA decision; plan and report curation remain the MCA's.
- **No deployment, alias, live-domain or production-appearance evidence is claimed.** None was in scope.

## State

`work/uno-assurance` at `1ca4246`, pushed, tree clean, both workflows green on both supported hosts, and this
canonical report replaced for targeted re-review. `main`, production deployment, release tagging, provider
activation, DNS, credentials and integration transmission are untouched; integrations remain OFF.

This report itself is carried by `8e4a4c8`, a documentation-only child of the candidate. The Baseline workflow's
declared `paths-ignore` deliberately skips such a commit, so the green Baseline above belongs to `1ca4246`; the
Bootstrap run of the report commit (`47662786328`) is green on both hosts, so the packaging gate did re-examine
the tree that carries this text.
