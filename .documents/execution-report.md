# Execution report — substantive production publication and exact live verification

**Status:** the MCA-qualified integrated candidate is published to production `main` at [`396e3f1`](https://github.com/provelopment/provelopment-foundation-uno/commit/396e3f1459dc9b0d2397b768da9381ce9bfcd168) and deployed. The authorized alias `https://uno.provelopment.com` serves that publication, and a fresh HTTPS capture at that deployment records 66/66 observations. Transmitting integrations remain OFF: the live contact address answers `403` with no posting form and a notice that it is off, and analytics answers `503 not-enabled` with zero bytes. No release, tag, provider activation, credential, DNS change or dashboard change was made.

**What this is.** The implementer's account of the publication and of what actually ran, with links rather than summaries. Final acceptance is the MCA's; nothing here is a self-acceptance.

## 1. Exact revisions

| Role | Revision |
| --- | --- |
| Accepted integrated candidate (MCA) | [`643b5f8`](https://github.com/provelopment/provelopment-foundation-uno/commit/643b5f8115be52f8581dff7735f057ddd7c3d1bb) |
| Canonical documentation synchronized | [`5464abc`](https://github.com/provelopment/provelopment-foundation-uno/commit/5464abc3f1015c782ab133de87fb56422e46fafd) on `docs/mca-ia` |
| Governance reconciliation | [`85793a5`](https://github.com/provelopment/provelopment-foundation-uno/commit/85793a594a5e4db201329c0d8f85c91c6d0d36f5) |
| Publication merge into `main` | [`ee0402a`](https://github.com/provelopment/provelopment-foundation-uno/commit/ee0402a17d5aeb4b2c34ef8d7e33197f8db3ddb9) — first parent `cc78e361`, second parent `85793a5` |
| Deployment-configuration corrections | [`d883fc3`](https://github.com/provelopment/provelopment-foundation-uno/commit/d883fc31359d1caa8837060c785bd8529c0346e9), then [`396e3f1`](https://github.com/provelopment/provelopment-foundation-uno/commit/396e3f1459dc9b0d2397b768da9381ce9bfcd168) |
| **Production `main`, published and deployed** | **`396e3f1`** |
| Previous production `main` | `cc78e361` |
| Technical branch `work/uno-assurance` | `396e3f1` |

`85793a5` and `ee0402a` carry the same tree, `381af3153a96875b67526f16e2be6c0ec8cd39e4`: the publication merge changed no file. `main` advanced from `cc78e361` to `396e3f1` with a fast-forward and a merge only — no force-push, no history rewrite, no branch reset — so the ninety-commit technical line and every accepted regression control remain reachable.

## 2. What was published

The delta from the accepted candidate `643b5f8` to the published `396e3f1` is two inputs and nothing else:

- **`.documents/**`** — the eight canonical files, synchronized from `docs/mca-ia` at `5464abc`. The retired `.documents/Architecture`, `Brand`, `Deployment`, `Reports`, `SOP` and `WIP` paths are gone and exactly eight files remain; product design, operator and provenance documents live under `docs/`.
- **`vercel.json`** — restored byte-for-byte to the content deployed at `cc78e361` (§4). It is not a packaged payload entry, so the distribution identity is unchanged.

No product source, test, packaging, licence or rights input differs from the accepted candidate. Nothing was reopened, no optional observation was implemented, and no feature was added.

## 3. Hosted verification

**Exact candidate tree, before publication.** Pull request [#1](https://github.com/provelopment/provelopment-foundation-uno/pull/1) exists only so the repository runs its own suite against the exact tree; nothing was merged through it.

- [Verify U01 baseline #47476688582](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47476688582) — `ubuntu-24.04` and `windows-2025`, 61 blocking steps each, success.
- [Uno Bootstrap Verify #47476688629](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47476688629) and [#47476659384](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47476659384) — both hosts, success.

**Exact publication commit, after publication.**

- [Verify U01 baseline #47481222411](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47481222411) at `396e3f1` — both hosts success, 61 blocking steps each, 0 failures, 0 skipped.
- [Uno Bootstrap Verify #47481222423](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47481222423) at `396e3f1` — both hosts, success.

Read from the `ubuntu-24.04` job of #47481222411, not from a summary: `verify-f5-presentation: 782 passed, 0 failed`; `verify-u06-distribution: 588 passed, 0 failed, 0 skipped` with payload digest `b7e62d0a3d0cf83b22ed3e778522ab1363a738cddc3f7579e2256e61d94bd698`; installation suite `79` tests; `verify-vercel-readiness: PASS — 134 checks, 0 failed`; loopback operational capture `66/66`, 18 surfaces, 23 screenshots. The only annotation on either host is GitHub's own warning that `actions/upload-artifact@v4` targets a deprecated Node 20 runtime — a platform notice about the action, not a finding about the product.

**Local gates at the same tree** (`396e3f1`, Windows): lint, typecheck, Vitest over 73 files, security floor, installation suite, runtime attribution, readiness fixtures, readiness (134 checks), bootstrap and module boundaries all pass; `verify-f5-presentation: 782 passed, 0 failed`; `verify-u06-distribution: 587 passed, 0 failed, 1 skipped`, the skip being the symlink fixture this platform refuses to create.

**Distribution identity**, downloaded from #47481222411 and compared rather than summarised:

| Host | recorded commit | payload | metadata | manifest | files | divergence |
| --- | --- | --- | --- | --- | --- | --- |
| `linux-x64`, Node `v26.13.1` | `396e3f1` | `b7e62d0a…d94bd698` | `b20959d6…` | `91116183…b9b6bb2c` | 211 | 0 |
| `win32-x64`, Node `v26.14.0` | `396e3f1` | `b7e62d0a…d94bd698` | `b20959d6…` | `91116183…b9b6bb2c` | 211 | 0 |

Artifacts: [Ubuntu identity](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47481222411/artifacts/15916644763), [Windows identity](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47481222411/artifacts/15917660125), [Ubuntu operational evidence](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47481222411/artifacts/15916939177), [Windows operational evidence](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/47481222411/artifacts/15917024807).

The payload digest is the accepted candidate's; only the metadata digest moves, because it records the publishing commit. Two hosts, two clean-room installations each, one payload.

## 4. Deployment: platform evidence, and the attempts that failed

`main` keeps the established automatic production deployment; `vercel.json` carries the deployment inputs.

| Commit | Vercel deployment | Result |
| --- | --- | --- |
| `cc78e361` (previous production) | [`CLBZMbdEv7ne1Zc9QNc546h4UMWT`](https://vercel.com/provelopment/provelopment-foundation-uno/CLBZMbdEv7ne1Zc9QNc546h4UMWT) | success, 2026-12-02T05:43:17Z |
| `85793a5` | [`BekpbvnmuSRsr3rT3tEip22zVCA8`](https://vercel.com/provelopment/provelopment-foundation-uno/BekpbvnmuSRsr3rT3tEip22zVCA8) | failure, 04:26:33Z |
| `ee0402a` | [`zZPVRnDfGic5RoJAVFwgsoefK91D`](https://vercel.com/provelopment/provelopment-foundation-uno/zZPVRnDfGic5RoJAVFwgsoefK91D) | failure, 04:33:09Z |
| `d883fc3` | [`3Wpe78fXScdUNLDobsvi1F9qoWLD`](https://vercel.com/provelopment/provelopment-foundation-uno/3Wpe78fXScdUNLDobsvi1F9qoWLD) | failure, 04:50:18Z — three seconds after it started |
| **`396e3f1`** | [`5aEKfpuiWXf1Jvn5qeuNAuJPd54h`](https://vercel.com/provelopment/provelopment-foundation-uno/5aEKfpuiWXf1Jvn5qeuNAuJPd54h), [`APKw1L78qDZvAdoCoN6N7dLovi9Y`](https://vercel.com/provelopment/provelopment-foundation-uno/APKw1L78qDZvAdoCoN6N7dLovi9Y) | **success, 04:57:43Z and 04:58:05Z** |

Three attempts failed before one succeeded, and the sequence is the evidence:

1. `85793a5` and `ee0402a` carried three explanatory `//` keys inside `vercel.json`. Vercel's published schema, `https://openapi.vercel.sh/vercel.json`, declares `additionalProperties: false` at the root and defines no `//` property, so the file is invalid by the platform's own definition; one of the two failure statuses points at Vercel's project-configuration documentation.
2. `d883fc3` deleted those three keys and was still refused — `pending` at 04:50:15Z, `failure` at 04:50:18Z. Three seconds is configuration evaluation, not a build. The only remaining additions were `ignoreCommand` and `git.deploymentEnabled`, neither of which the successful `cc78e361` deployment carried.
3. `396e3f1` restores `vercel.json` byte-for-byte to the `cc78e361` content — `git diff cc78e361 396e3f1 -- vercel.json` is empty — and both deployments completed.

The source was never the problem: `pnpm build` succeeds at this tree with `VERCEL=1` and `VERCEL_ENV=production`, and the full two-host suite passes at the same commit. No speculative repetition was made after the sequence above: each attempt followed a demonstrated configuration defect.

**Reported rather than hidden.** The documentation-suppression `ignoreCommand`, and the intent to disable deployments for `docs/mca-ia` and `work/uno-assurance` from the repository side, could not be retained: with those keys present this project does not deploy at all, and the platform's build log is not readable from this role — there is no Vercel token, no `.vercel` link, no CLI session and no GitHub deployment record, and none may be introduced. Branch behaviour is also not fully visible: earlier commits on `work/uno-assurance`, including `643b5f8`, produced no Vercel statuses, while the push of `396e3f1` to that branch produced one of the two deployments. Suppression and branch policy therefore belong to the project's own settings, which the dashboard owns and this role must not change. That gap is for the MCA and the Owner, not something to be claimed as configured.

**Deployment identity, honestly limited.** The capture record keeps `deploymentId: null` with its stated provenance, because an unauthenticated read cannot name which `dpl_` holds the production alias. What matters is established directly: the alias serves this publication, proved by product behaviour the previous release did not have (§5).

## 5. The alias serves this publication

The same requests, recorded immediately before and immediately after the publication:

| Observation | Before (deployment of `cc78e361`) | After (deployment of `396e3f1`) |
| --- | --- | --- |
| `POST /uno-theme/dark/en-001` | `303`, `Location: https://uno.provelopment.com/en-001` | `303`, `Location: /en-001` |
| `POST /uno-layout/wide/en-001/about` | `303`, absolute | `303`, `Location: /en-001/about` |
| `/en-001` bytes | 31 511 | 31 541 |
| `/en-001/about` bytes | 23 684 | 23 714 |
| `/en-001/components` bytes | 55 242 | 55 285 |
| `_next/static` asset set | previous hashes | new hashes |
| `GET /brand/zzz.txt` | static refusal document | `404`, `0` bytes, `default-src 'none'; sandbox` |

The relative redirect is the accepted `R1` behaviour, and the bodiless brand refusal with that policy is the marker the capture control records for this candidate. Together they show the alias runs the published build, not the previous one.

## 6. Fresh HTTPS evidence at that exact deployment

`node scripts/capture-production-evidence.mjs --sha 396e3f1459dc9b0d2397b768da9381ce9bfcd168 --base https://uno.provelopment.com` — the accepted capture control, unmodified.

- Window `2026-12-05T05:03:15Z → 05:04:34Z`; Chromium `159.0.8154.6`; candidate `396e3f1`; **66/66** observations pass; 18 surfaces; 23 screenshots with 22 distinct hashes (`en-001-1280-dark.png` and `preference-en-001-1280-dark.png` are the same bytes under two names).
- One earlier run of the same control at 05:00 recorded **65/66**: the theme step read a document rendered before the choice was recorded. Re-running produced 66/66, and a direct browser check settles it — the real form submission yields `303`, `Set-Cookie: uno-theme=dark; Path=/; Max-Age=31536000; SameSite=lax`, and the next document renders `data-theme="dark"`, `background rgb(12, 17, 24)`, persisting across a reload. The single miss is a harness timing race, not a product failure; both runs are reported here rather than only the passing one.
- Published Pages: `/en-001`, `/en-001/about`, `/en-001/components` all `200` with `index, follow`, their own canonical on `https://uno.provelopment.com`, `lang="en-001"`, `og:locale en_001`, `hreflang` alternates (`en-001`, plus `x-default` on the Home Page), and `WebSite`/`WebPage`/`Organization` graphs.
- Discovery: `robots.txt` `200` naming the sitemap; `sitemap.xml` `200` listing exactly the three authored Pages and excluding the root demonstration; the `/en-001` alias `307` to the canonical path.
- Root demonstration: `200`, `lang="en"`, `noindex, nofollow, nocache`, no canonical, linking into the authored Site.
- Refusal: an unpublished address answers a real `404` with a home link, no canonical and no served-locale claim.
- Keyboard: the first stop is the skip affordance with a visible 3 px ring; activating it continues inside `main`; forward traversal reaches twelve in-viewport stops, six or more distinct, none obscured; the disclosure and media steps pass at 390 and 1280.
- Preferences: the theme control changes the served presentation (`rgb(12, 17, 24)`, `data-theme="dark"`) and keeps text contrast at `16.85:1`; the width control changes the reading column. Both are natural form submissions.
- Motion: with reduced motion emulated, no element is animated and no animation runs.
- Media: the three authored images decode and paint (`191` bytes each); the brand artwork serves as `image/svg+xml`, `8247` bytes.
- OFF and refusal, with no transmission: `POST /api/contact` answers `403`, the Page carries zero posting forms, four read-only fields and a notice that the address is off; `POST /api/analytics` answers `503 not-enabled` with `0` bytes.
- Controlled performance, raw and not field percentiles: `/en-001` at 1280 measured TTFB `366 ms`, DOMContentLoaded `1231 ms`, load `1294 ms`, FCP `1236 ms`, LCP `1236 ms`, CLS `0`, 11 resources, `6753` transferred bytes.
- Health: `/api/uno-health` `200`, `serving` for `/en-001` on the declared canonical origin.

### Retained screenshots

The record was written outside the checkout; there is no workflow that uploads a live capture as a hosted artifact, so the names, byte lengths and SHA-256 values are retained here, in the durable record. Two names share one hash (`en-001-1280-dark.png` and `preference-en-001-1280-dark.png`), as recorded — no file was overwritten.

| Screenshot | Bytes | SHA-256 |
| --- | --- | --- |
| `en-001-320-light.png` | 80 424 | `8c9252b5485b13ce6c079285c2be394db1bc627cb670ae507ba543a034073b49` |
| `en-001-390-light.png` | 80 996 | `5c31babf75875ca98f311db6b56ce742bec2c4b121bd5eaa8f1f6127c3a9217d` |
| `en-001-768-light.png` | 84 101 | `e19f84f14de47157500964d460c4b012c29f21ddc82ea67352d20a0ec960ee0f` |
| `en-001-1280-light.png` | 88 972 | `cb8465eaf41c1f418adf7310c755a682e7ca3b82fe586dd844ccb701e2e072cb` |
| `en-001_about-320-light.png` | 55 203 | `ecb334ab45bf5f295832e6ec0d90109f6024459722b55ac3cff4c12e00898e93` |
| `en-001_about-390-light.png` | 54 391 | `44a8b78856cf07a50612ae0d38046463a64b71f054e11c064f3e5cb54213d50a` |
| `en-001_about-768-light.png` | 58 067 | `b4cbf93e9249b910de6a714cd2f0cbdbacbdc4f364d18e71b70bf65018b3257f` |
| `en-001_about-1280-light.png` | 60 877 | `442c16a8902dedd19399fef7fe36bfeb7d747f58fb75fcd0379db28e267df058` |
| `en-001_components-320-light.png` | 221 869 | `81dbbce3a99803dcfd28f301ee452064184bca5e8bc94c5513565f3ab704f6bd` |
| `en-001_components-390-light.png` | 221 300 | `0298e62987578ee7a5873cf2a7f2514ed2f1c3a1e488cb8f836c9d6a0f9631d4` |
| `en-001_components-768-light.png` | 243 370 | `fe5c99e520f7141e10f7de68677a1b93325e0d55e7caa5c94fc246a44fe2a06c` |
| `en-001_components-1280-light.png` | 256 884 | `ab9311f4a5cbc9439a65fda11137f1aa455e76a223bae44b603d17097b2ee0a0` |
| `root-320-light.png` | 270 116 | `7e3517033aaeef0414200041f24d62aa600ae59d04976173bb4cc4badadd8e1c` |
| `root-390-light.png` | 265 485 | `940d62496d628c9076f984bc0d04017841e083fdea2f5763f618e7d42e492577` |
| `root-768-light.png` | 313 059 | `14748526eaa507adb366ac9c78e05a94d981850a28884de669d880ac12865526` |
| `root-1280-light.png` | 382 293 | `201a38ad9dd9f81241aa27c6a34ba88e32ae0a71ccffb4477290a4d73c6ee2aa` |
| `en-001-390-dark.png` | 80 527 | `831d917ae02c5bd2df5346fb1126a263ac72f59d90388875a6cca2bd1ea0e089` |
| `en-001-1280-dark.png` | 88 796 | `eec7d8814d4a36905b9464b30af4e8d03575afe063f84c25d170dcd4111d0843` |
| `preference-en-001-1280-dark.png` | 88 796 | `eec7d8814d4a36905b9464b30af4e8d03575afe063f84c25d170dcd4111d0843` |
| `components-390-disclosure-open.png` | 204 271 | `d08377c2ea0b5efef9db84461b64cbd5f7d9ea50dac05b696b6f72da63d14cd9` |
| `components-390-media-painted.png` | 222 052 | `81fe4af4ef29a90658d567b39101b785fcc96df8031efe196ace8acae713a32c` |
| `components-1280-disclosure-open.png` | 261 579 | `d77025bad96287f6c0e69323b3ed7682794fcb1ce09c67509f2d25842c19cf87` |
| `components-1280-media-painted.png` | 257 634 | `f44235e61aa294e8bddce25f9b5cda350b4e45f16426b4067dc1e96f0dd6396c` |

## 7. Deviations and limitations

1. **The publication commit is a merge.** `main`'s first parent is the previous production head `cc78e361` and its second parent is the reconciled technical line `85793a5`, so the publication commit's own diff shows the change the publication actually delivers. Without that shape the tip would have been a documentation-only commit, and the deployment suppression — which Vercel evaluates per commit, against `HEAD^` — hid a substantive publication from the deploy decision. That is the outcome the rule's own wording forbids ("never a way to hide a technical input"), so the shape was corrected rather than the publication being abandoned. No file changed because of it: the tree is identical to `85793a5`.
2. **Three deployment attempts failed** before the fourth succeeded, for the configuration reasons in §4. Each followed a demonstrated defect, not a guess; the platform build log itself is unreadable from this role, which is stated rather than papered over.
3. **Repository-side deployment suppression is not in place.** `ignoreCommand` and `git.deploymentEnabled` are not in `vercel.json`, because with them this project does not deploy. Suppression and branch policy now depend on the project's own settings, which the dashboard owns and this role must not change. This is the one acceptance-relevant gap: it is a governance capability lost from the repository, not a product defect, and it is the MCA's and the Owner's to restore from the platform side.
4. **Pull request #1 is a verification device, not a review request.** It was opened so the repository would run its own two-host suite against the exact tree before publication. GitHub now reports it as *merged* only because `main` reached the same head commit by fast-forward (`mergedAt 2026-12-05T04:26:28Z`, recorded merge commit `85793a5`); nothing was merged through the pull request, no approval was sought through it, and its first commit was superseded by the corrected publication tip `396e3f1`.
5. **Live capture: 65/66 then 66/66.** Both runs are reported, with the cause of the single miss and the direct browser check that settles it (§6). The capture record is not hosted as a platform artifact — no workflow uploads a live capture, and none was added — so its names, sizes and hashes are retained in §6 instead.
6. **Deployment identity.** `deploymentId` is `null` in the record, with its provenance stated, and two deployments were created for one commit (one per pushed branch). Which `dpl_` holds the alias is not readable without authenticated Vercel access; the alias's content is proven directly instead (§5).
7. **Step counts.** Each host runs 61 blocking steps; GitHub adds a synthetic "Complete job" entry, which is why a finished run reports 62.
8. **What is live and what is synthetic.** The HTTPS evidence is a single-Site installation on the authorized origin. Multi-Site, second-locale, installation, upgrade, rollback and interruption proofs remain the distribution gate's two clean rooms on two hosts (#47481222411), not live observations, and are not claimed as such.
9. **Hosts differ where they always differ.** Node `v26.13.1` on `linux-x64` and `v26.14.0` on `win32-x64`; the payload is identical on both.

## 8. What this does not claim

No release, no tag, no provider activation, no enquiry or analytics transmission, no credential, no DNS change, no dashboard change, no expenditure and no unrelated infrastructure. It does not claim field performance, a certified accessibility conformance, or that the platform's branch-suppression policy is configured. Production was preserved throughout: the previous deployment kept serving until the new one was live, and every refusal path above was observed rather than assumed. Final acceptance remains the MCA's.





