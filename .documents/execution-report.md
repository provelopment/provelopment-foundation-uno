# Execution report — accepted production publication and retained live evidence

**Status:** the MCA-accepted substantive publication stands at production `main` [`396e3f1`](https://github.com/provelopment/provelopment-foundation-uno/commit/396e3f1459dc9b0d2397b768da9381ce9bfcd168), served by `dpl_5aEKfpuiWXf1Jvn5qeuNAuJPd54h`. This revision discharges the IA evidence-handback item only: one fresh capture of that exact deployment is retained as an inspectable GitHub artifact, and this report replaces its predecessor at `fc2c17d`. No product change, no redeployment, no release, no tag, no provider activation and no credential.

**What this is.** The implementer's account of what ran, with links rather than summaries. Final acceptance remains the MCA's.

## 1. Exact revisions

| Role | Revision |
| --- | --- |
| Accepted integrated candidate (MCA) | [`643b5f8`](https://github.com/provelopment/provelopment-foundation-uno/commit/643b5f8115be52f8581dff7735f057ddd7c3d1bb) |
| Governance reconciliation | [`85793a5`](https://github.com/provelopment/provelopment-foundation-uno/commit/85793a594a5e4db201329c0d8f85c91c6d0d36f5) |
| Publication merge into `main` | [`ee0402a`](https://github.com/provelopment/provelopment-foundation-uno/commit/ee0402a17d5aeb4b2c34ef8d7e33197f8db3ddb9) — first parent `cc78e361`, second `85793a5` |
| Deployment-configuration corrections | [`d883fc3`](https://github.com/provelopment/provelopment-foundation-uno/commit/d883fc31359d1caa8837060c785bd8529c0346e9), [`396e3f1`](https://github.com/provelopment/provelopment-foundation-uno/commit/396e3f1459dc9b0d2397b768da9381ce9bfcd168) |
| **Production `main`, published and deployed** | **`396e3f1`** — unchanged by this revision |
| `work/uno-assurance` | `396e3f1` — unchanged by this revision |
| Previous production `main` | `cc78e361` |
| Documentation branch before this revision | `f0461fc` |
| Retention channel added | `1400ca7`, corrected in `9347789`, `dbfe9cc` |
| Retained evidence run | [#47492143163](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47492143163) |
| This report | replaces the report at `fc2c17d` |

`85793a5` and `ee0402a` carry the same tree, `381af3153a96875b67526f16e2be6c0ec8cd39e4`. `main` advanced `cc78e361..396e3f1` by fast-forward and merge only — no force-push, no history rewrite, no branch reset — so the ninety-commit technical line and every accepted regression control remain reachable.

## 2. What was published

The delta from the accepted candidate `643b5f8` to the published `396e3f1` is two inputs and nothing else:

- **`.documents/**`** — the eight canonical files synchronized from `docs/mca-ia`. The retired `.documents/Architecture`, `Brand`, `Deployment`, `Reports`, `SOP` and `WIP` paths are gone and exactly eight files remain; product design, operator and provenance documents live under `docs/`.
- **`vercel.json`** — restored byte-for-byte to the content deployed at `cc78e361` (§4). It is not a packaged payload entry, so the distribution identity is unchanged.

No product source, test, packaging, licence or rights input differs from the accepted candidate. This revision adds no product change either: it touches only `.documents/execution-report.md` and, on the documentation branch, one retention workflow. Nothing was pushed to `main` or to the technical branch for report or evidence, and both remain at `396e3f1`.

## 3. Hosted verification of the publication

Accepted at the exact commit and not re-run for this handback:

- [Verify U01 baseline #47481222411](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47481222411) at `396e3f1` — `ubuntu-24.04` and `windows-2025`, success, no failing and no skipped step. From its `ubuntu-24.04` job: `verify-f5-presentation: 782 passed, 0 failed`; `verify-u06-distribution: 588 passed, 0 failed, 0 skipped` with payload digest `b7e62d0a3d0cf83b22ed3e778522ab1363a738cddc3f7579e2256e61d94bd698`; installation suite `79` tests; `verify-vercel-readiness: PASS — 134 checks, 0 failed`; loopback capture `66/66`.
- [Uno Bootstrap Verify #47481222423](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47481222423) at `396e3f1` — both hosts, success.

Distribution identity, downloaded and compared rather than summarised: `linux-x64` (Node `v26.13.1`) and `win32-x64` (Node `v26.14.0`) both recorded commit `396e3f1`, payload `b7e62d0a…d94bd698`, metadata `b20959d6…`, manifest `91116183…b9b6bb2c`, 211 files, working-tree divergence 0 — one payload, two hosts, two clean-room installations each. Artifacts: [Ubuntu identity](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47481222411/artifacts/15916644763), [Windows identity](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47481222411/artifacts/15917660125), [Ubuntu operational evidence](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47481222411/artifacts/15916939177), [Windows operational evidence](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47481222411/artifacts/15917024807). Those loopback captures are evidence about a build on a runner; they are not deployment evidence, and §6 is what replaces them for production.

The only annotation on either host is GitHub's own notice that `actions/upload-artifact@v4` targets a deprecated Node 20 runtime — a platform statement about the action, not a finding about the product.

## 4. Deployment: platform evidence, corrected attribution

| Commit | Vercel deployment | Result |
| --- | --- | --- |
| `cc78e361` (previous production) | [`CLBZMbdEv7ne1Zc9QNc546h4UMWT`](https://vercel.com/provelopment/provelopment-foundation-uno/CLBZMbdEv7ne1Zc9QNc546h4UMWT) | success, 2026-12-02T05:43:17Z |
| `85793a5` | [`BekpbvnmuSRsr3rT3tEip22zVCA8`](https://vercel.com/provelopment/provelopment-foundation-uno/BekpbvnmuSRsr3rT3tEip22zVCA8) | failure, 04:26:33Z |
| `ee0402a` | [`zZPVRnDfGic5RoJAVFwgsoefK91D`](https://vercel.com/provelopment/provelopment-foundation-uno/zZPVRnDfGic5RoJAVFwgsoefK91D) | failure, 04:33:09Z |
| `d883fc3` | [`3Wpe78fXScdUNLDobsvi1F9qoWLD`](https://vercel.com/provelopment/provelopment-foundation-uno/3Wpe78fXScdUNLDobsvi1F9qoWLD) | failure, 04:50:18Z |
| **`396e3f1`** | [`5aEKfpuiWXf1Jvn5qeuNAuJPd54h`](https://vercel.com/provelopment/provelopment-foundation-uno/5aEKfpuiWXf1Jvn5qeuNAuJPd54h) **production alias**, [`APKw1L78qDZvAdoCoN6N7dLovi9Y`](https://vercel.com/provelopment/provelopment-foundation-uno/APKw1L78qDZvAdoCoN6N7dLovi9Y) preview | success, 04:57:43Z and 04:58:05Z |

Correction to the predecessor report, which could not read the platform log and reasoned from timings alone. The MCA read the Vercel events, and they settle the failed attempts:

1. `85793a5` and `ee0402a` carried three explanatory `//` keys in `vercel.json`. Vercel's published schema (`https://openapi.vercel.sh/vercel.json`) declares `additionalProperties: false` at the root and defines no `//` property, so the file was invalid by the platform's own definition.
2. `d883fc3` removed those keys and still failed, and the reason is not a build: the clone succeeded, `.vercelignore` removed the Git files from the uploaded tree, and the `ignoreCommand` then ran in a directory that is not a repository and emitted `Not a git repository`, which the platform records as a failed deployment. That command must not be restored: it depends on repository metadata that the deployment pipeline itself removes.
3. `396e3f1` restores `vercel.json` byte-for-byte to the `cc78e361` content — no comment keys, no `ignoreCommand` — and both deployments completed.

**This does not establish that `git.deploymentEnabled` was invalid.** It was not restored, so its effect here is unproven; the predecessor report's wider claim is withdrawn. What is established is narrower and sufficient: an `ignoreCommand` that needs Git history cannot run in this pipeline, and JSON comment keys are rejected. The suppression intent therefore belongs to the project's own settings, which the MCA and the Owner control; this role makes no dashboard change and adds no credential.

**Deployment identity, now established.** The predecessor report recorded `deploymentId: null` because an unauthenticated read could not name it. The MCA has since established, with an authenticated Vercel lookup, that `uno.provelopment.com` resolves to `dpl_5aEKfpuiWXf1Jvn5qeuNAuJPd54h` — READY, production target, branch `main`, exact SHA `396e3f1`, alias present, `aliasError` null — and that `dpl_APKw1L78qDZvAdoCoN6N7dLovi9Y` is a READY preview from `work/uno-assurance`, not the alias. §6 records that identity verbatim with its provenance; the capture run itself still cannot read Vercel metadata and does not pretend to.

## 5. The alias serves this publication

Two different things are called an alias, and the predecessor report blurred them. Corrected:

- **The authorized alias is the hostname `uno.provelopment.com`.** Every observation below was requested on that host.
- **The product publishes one alias *path*.** Requesting `/en` answers `307` with `Location: /en-001`. `/en-001` is the canonical path of the Home Page, not an alias; the earlier sentence calling `/en-001` "the alias" was ambiguous and is withdrawn.

Chronology, all on 2026-12-05 UTC, from the same requests issued before and after the switch:

| Time | Observation |
| --- | --- |
| 04:02–04:32 | The hostname serves the `cc78e361` deployment: `POST /uno-theme/dark/en-001` answers `303` with the absolute `Location: https://uno.provelopment.com/en-001`; `/en-001` is 31 511 bytes; `/en-001/about` 23 684; `/en-001/components` 55 242; `GET /brand/zzz.txt` answers the older static refusal document. |
| 04:56:17 / 04:56:20 | Two deployments begin for `396e3f1`; both reach READY at 04:57:43Z and 04:58:05Z. |
| 04:58 onward | The hostname serves the publication: the same `POST` answers `303` with the relative `Location: /en-001`; `/en-001` is 31 541 bytes, `/en-001/about` 23 714, `/en-001/components` 55 285; `GET /brand/zzz.txt` answers `404` with `0` bytes and `default-src 'none'; sandbox`. |
| 07:04:50–07:05:36 | The retained capture (§6) observes the same hostname and records the same generation. |

The relative redirect is the accepted `R1` behaviour and the bodiless brand refusal is the marker this candidate introduced, so the two readings together show the hostname moved from the previous build to the published one — and every figure below comes from the published one.

## 6. Retained live evidence

**Channel.** `.github/workflows/live-evidence.yml` on `docs/mca-ia`, as committed at [`dbfe9cc`](https://github.com/provelopment/provelopment-foundation-uno/blob/dbfe9cc8c86799cbaf3ff49e09e530e56dca42b7/.github/workflows/live-evidence.yml). Canonical architecture keeps new evidence in exact-candidate GitHub artifacts rather than a growing evidence directory in the active tree, and no existing channel could receive a live capture: the accepted workflows upload only their own loopback captures, a release asset needs a tag, and issue attachments have no API. This workflow is therefore the smallest available immutable channel. It checks out the exact publication commit, installs the locked dependencies and pinned Chromium, records the deployment identity, runs the accepted capture control, inventories the bytes and uploads them as a 90-day artifact. It builds nothing, deploys nothing, holds no credential and changes no Vercel setting, its only trigger is the file itself, and all three pushes to this branch created **zero** Vercel statuses — verified per commit, so the handback produced no deployment.

**The artifact.** Run [#47492143163](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47492143163), artifact `live-evidence-396e3f1`, id `15921072019`, 6 495 278 bytes, retained until 2027-03-05: [download](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47492143163/artifacts/15921072019). It holds the raw `run.json`, `record/deployment-identity.json`, `inventory.txt` with sizes and SHA-256 for every other file, and **23 screenshot files** — the bytes themselves, not a digest of them.

**What the retained record says.** Candidate `396e3f1`; observed origin `https://uno.provelopment.com`; window `2026-12-05T07:04:50Z → 07:05:36Z`; Chromium `159.0.8154.6`; 18 surfaces; 23 screenshots; **66/66 observations pass, 0 failures**. After downloading the artifact I recomputed every recorded hash: 25 of 25 entries match, 0 mismatches.

- Pages `/en-001`, `/en-001/about`, `/en-001/components`: all `200`, `lang="en-001"`, `index, follow`, each with its own canonical on the hostname and `hreflang` alternates (`en-001`, plus `x-default` on the Home Page).
- Discovery: `robots.txt` `200` naming the sitemap; `sitemap.xml` `200` listing exactly the three authored Pages and excluding the root demonstration; `/en` `307` with `Location: /en-001`.
- Refusal: an unpublished address answers `404` with a way home, no canonical and no served-locale claim.
- Root demonstration: `200`, `lang="en"`, `noindex, nofollow, nocache`, no canonical, and a link into the authored Site.
- Preferences: the theme control changes the served presentation (`data-theme="dark"`, background `rgb(12, 17, 24)`, contrast `16.85:1`); the width control changes the reading column; both are natural form submissions.
- Keyboard, disclosure and media across 320/390/768/1280 and both schemes; reduced motion leaves nothing animated (2 checks) and no animation running.
- OFF and refusal with no transmission: `POST /api/contact` `403`, zero posting forms, four read-only fields, a notice that the address is off; `POST /api/analytics` `503 not-enabled` with `0` bytes.
- Raw controlled performance at 1280, light: TTFB `15 ms`, DOMContentLoaded `152 ms`, load `222 ms`, FCP/LCP `184 ms`, CLS `0`, 11 resources, `6753` bytes transferred. These are single-observation timings from a runner, not field percentiles.
- Health: `/api/uno-health` `200`, `serving` for `/en-001` on the declared canonical origin.

The identity file the run wrote, verbatim:

```json
{
  "productionOrigin": "https://uno.provelopment.com",
  "aliasHost": "uno.provelopment.com",
  "deploymentId": "dpl_5aEKfpuiWXf1Jvn5qeuNAuJPd54h",
  "deploymentUrl": "https://vercel.com/provelopment/provelopment-foundation-uno/5aEKfpuiWXf1Jvn5qeuNAuJPd54h",
  "candidateCommit": "396e3f1459dc9b0d2397b768da9381ce9bfcd168",
  "target": "production",
  "branch": "main",
  "provenance": "Established by the MCA with an authenticated Vercel lookup: READY, production target, main, exact SHA, alias present, aliasError null. This run cannot read Vercel metadata and does not attempt to.",
  "recordedAtUtc": "2026-12-05T07:04:48Z"
}
```

**Superseded attempts, recorded rather than tidied away.** Three retention runs happened; only the last is cited:

| Run | Result | Why it was superseded |
| --- | --- | --- |
| [#47490843755](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47490843755) | `63/63` observations, job failed | It executed this branch's **older** copy of the capture script, which reported 63 checks and wrote to the retired legacy path instead of the requested output, so the artifact held only the identity file. Fixed by checking out the exact publication commit (`9347789`). |
| [#47491676978](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47491676978) | `66/66`, artifact complete | `inventory.txt` listed its own SHA-256 value, which is stale by construction because the list is appended to and sorted after the file exists. Every other entry verified; the self-line was removed (`dbfe9cc`). |
| **[#47492143163](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47492143163)** | **`66/66`, 25/25 hashes verified** | **Cited.** |

These earlier runs are also why the earlier observation that this branch's capture script is stale should be read as a branch-content fact, not a product fact: the control that produced the retained record is the reviewed one from `396e3f1`.

**The earlier theme miss, preserved.** The predecessor report disclosed a `65/66` live run at 05:00Z in which the theme step read a document rendered before the choice was recorded. That disclosure stands and is not rewritten. The theme step passes in all three retention runs, and the direct browser proof stands independently: the real form submission yields `303`, `Set-Cookie: uno-theme=dark; Path=/; Max-Age=31536000; SameSite=lax`, and the next document renders `data-theme="dark"` and persists across a reload. Nothing was re-run to bury a failing result; each run is a separate observation and its number is reported as it came out.

## 7. Deviations and limitations

1. **Repository-side deployment suppression is still not in place**, and the predecessor report's attribution is corrected in §4: the demonstrated cause of the `d883fc3` failure is an `ignoreCommand` that ran without Git metadata (`Not a git repository`), not proof that `git.deploymentEnabled` was invalid. Neither key was restored. Suppression now depends on the project's settings, which the MCA and Owner control; this role made no dashboard change.
2. **The retention channel is a documentation-branch workflow.** It is the smallest immutable channel available and it produced no deployment (zero Vercel statuses on `1400ca7`, `9347789`, `dbfe9cc`). If the Owner prefers a different channel, this one can be withdrawn without touching the product, the published commit or the retained artifact.
3. **The artifact expires.** Retention is 90 days, to 2027-03-05. The bytes are inspectable now; after that date the record would have to be captured again, and re-capturing cannot reproduce the same bytes.
4. **The identity is supplied, not read.** The deployment id, target and branch in `deployment-identity.json` come from the MCA's authenticated lookup and are labelled as such; no run in this repository can read Vercel metadata, and none attempts to.
5. **The publication commit is a merge.** `main`'s first parent is the previous production head `cc78e361`; the tree is identical to `85793a5`. That shape is what let the publication's own diff express the change it delivered.
6. **What is live and what is synthetic.** The retained evidence is a single-Site installation on the authorized hostname. Multi-Site, second-locale, installation, upgrade, rollback and interruption proofs remain the distribution gate's two clean rooms on two hosts (#47481222411), not live observations.
7. **Hosts differ where they always differ:** Node `v26.13.1` on `linux-x64`, `v26.14.0` on `win32-x64`; the payload is identical on both.

## 8. What this does not claim

No release, no tag, no provider activation, no enquiry or analytics transmission, no credential, no DNS or dashboard change, no expenditure, no unrelated infrastructure, and no product change in this revision. It does not claim field performance, certified accessibility conformance, that the platform's suppression policy is configured, or that the artifact outlives its retention window. `main` and `work/uno-assurance` remain at `396e3f1`; the deployment, its alias and its protection were untouched. Final acceptance remains the MCA's.
