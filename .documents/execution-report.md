# Execution report — distribution accounted and corrected, integrity proved

**Technical revision `ef9d3c2`** (`work/uno-assurance`). `deployment/` is byte-identical to candidate
`c2c1d638dc9db63c36e53b885b48db66224c024c` apart from the three authorized dictionary renames — proved by digest after every gate run, not
asserted (§3). Verdict: **not qualified.** Distribution remediation is materially advanced and in flight: of the 28 historical failures, **24
are corrected and 12 of those are already observed passing in the current run**; the 4 adopter-media assertions remain failing. The complete
distribution verdict at `ef9d3c2` had not finished when this report closed, and is stated as such rather than predicted.

## 1. Distribution — all 28 accounted by name

The exact `49f3ec5` evidence is retained at `.temp/dist2.log` (`exit=1`, 28 failures). The earlier "3 media + 7 locale/nav + 11 R6" summary
left seven unaccounted; the full list resolves into four classes:

| Class | Count | Cause, as demonstrated | State at `ef9d3c2` |
|---|---|---|---|
| locale + navigation | 12 | One stale single-Site assumption: `lang` was required to be `en-001` on **every** Page, and the root Site's navigation was required to link **every** other Site's Pages — in an installation that publishes several Sites under one authority. Worse, the locale segment was matched **case-sensitively**, so an authored `en-GB` against an addressed `en-gb` left every prefixed Site looking like the root Site | **Corrected; passing in the live run** |
| R6 installed geometry | 12 | The gate drove `http://127.0.0.1:<port>` at an installation that refuses an authority no binding declares, so every reading (`null of declared wide`, `0/0`, `canonical ''`, `303 null`) described the refusal document | **Corrected** (declared host + resolver args); not yet reached by the run at close |
| adopter media | 3 | `/uno-media/en-001/adopter/0…2` → `404`, expected 74 bytes. The locator form is correct and round-trips: the Page is served at `/en-001/adopter`, and the fixtures write exactly where the zone roots read (`deployment/efs/capsule/<entity>/<facet>/<site>`, `deployment/content/assets`, `public/platform`). The failure is therefore in the **installed generation's** page-zone read, not in the emitter | **Failing — evidence retained** |
| plate locator | 1 | `U06_CONTINUOUS the declared original plate is reachable through a locator of its own — 3 media locators on /en-001/components`; the same media read as above | **Failing** |

The two corrections are not gate relaxations. The locale and navigation assertions are now derived per Page from the release's own declared
locales and the Page's own Site prefix, so a prefixed Site is proved to declare *its* authored locale and a root-Site Page is proved to link the
Pages **of its own Site** — a stricter statement about the real nine-Site shape than the single-Site one it replaced. The R6 correction makes
the browser address the installation as the host it declares, which is the only way the geometry readings describe a Page at all.


## 2. The two remaining questions, corrected or answered

**The F5 count is 787, and the 782 was mine to explain.** Baseline `f5l` (this script, before the sitemap fix): **786 ok + 1 fail = 787**. The
"782 passed" I previously reported cannot be reproduced from any full log; the reconciliation is that it was a **partially executed phase**, not
a smaller gate — the same script executed to completion reports **787**, and a phase that stops early is exactly what hides assertions.

The alias assertion I had added was wrong, and the contract said so all along.
`tests/deployment/u03-multisite-contract.test.mjs` enforces `alias:public-gate` and states *"G03 an unlisted Page keeps its canonical access and
is never an alias destination"*. So `/components` answering `404` while the Page is `unlisted` is the product behaving correctly, and my
assertion encoded the opposite belief. It now asserts the contract — **F5 787 passed, 0 failed**, with the restored sitemap assertion intact.

**Fixture integrity is proved, not argued.** `scripts/support/fixture-integrity.mjs` digests every file under `deployment/`:

| Path | Result |
|---|---|
| Normal pass | **787/0**, and `deployment/` has no added, removed or changed file (173 files; `git status` clean) |
| Injected failure (`F5_INJECT_FAILURE=1`, thrown **after** a fixture install and before its restore) | run ends `721 passed, 1 failed` on the injected error, and the tree is **byte-identical** to its pre-run baseline |

That run also explains the leaked `de-ch` files found last cycle: the baseline captured mid-run contained them, and the *completing* run removed
them and restored the three modified declarations. The residue came from an **interrupted** run. Limitation, stated plainly: a cancellation that
kills the process before any `finally` runs cannot be made transactional by the script, and that path remains unproved.

**Per-authority documents now answer for the authority they arrived on.** `sitemap.xml` and `robots.txt` read the raw `Host`, so behind a proved
proxy they would 404 for every visitor. Both now resolve through `readUnoForwardedAuthority`, one rule shared with the analytics route: a proved
platform proxy's forwarded host wins, an unproved one is never consulted, and a value that is not host-shaped is refused. Six unit cases cover
it, and a live probe against `next start` proves the behaviours:

| Request | Answer |
|---|---|
| declared host | `200`, lists the published Page |
| undeclared host | `404` — sitemap and robots |
| forged `x-forwarded-host`, untrusted | `200` with the **declared** document; the forged name never appears |
| trusted forwarded authority | `200` with the declared authority's document |
| trusted proxy, unbound forwarded authority | `404` |
| public → unlisted → restored | listed → `32378 B`, not listed, Page still served `noindex` → listed |

The sitemap's build-time-prerender defect remains fixed by `await connection()`, and the build reports `/sitemap.xml` and `/robots.txt` as
**Dynamic**.

## 3. Measured state at `ef9d3c2`

| Gate | Result |
|---|---|
| `pnpm test` | 85 files, **1998 passed, 0 failed** — includes the 10-case isolation matrix and 6 authority cases |
| `pnpm lint` · `pnpm build` | **clean** · sitemap and robots **Dynamic** |
| F5 | **787 passed, 0 failed** (sitemap assertion restored, alias expectation corrected to `G03`) |
| Fixture integrity | identical after a pass **and** after an injected failure |
| Distribution | in flight at `ef9d3c2`; locale/navigation assertions **passing**, 3 adopter-media failures observed, R6 not yet reached |
| Baseline / Bootstrap | not run at this revision; hosted runs pending |

## 4. Remaining, in order

1. **Adopter media (4)** — the installed generation's page-zone read; compare the route's resolved root with the fixture's write path inside one
   installed generation, then correct whichever is wrong.
2. **Distribution verdict** — complete the run at a fixed revision and report its exit code, skips and artefact identities.
3. **Baseline/Bootstrap both hosts at one final SHA**, then re-state every number from those runs.
4. Regional dictionary selection/completeness/diagnostics and the cold/warm measurement remain carried, unchanged, from the prior report.

Workspace: `work/uno-assurance` at `ef9d3c2`; `deployment/` equal to `c2c1d63` except the three authorized renames; scratch in `.temp/`
(`dist2.log` retained as the exact `49f3ec5` evidence, `dist6.log` as the run in flight).
