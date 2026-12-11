# Execution report — neutral template preparation at `106d54e`

Owner-approved separation of the demonstration deployment from the reusable neutral template. Two revisions now exist, and neither replaces the other:

| Purpose | Branch | Revision |
| --- | --- | --- |
| Demonstration deployment (preserved, untouched) | `work/uno-assurance` | `e050c1a15f60b10476bd3b1f55c5f23e7da3a24d` |
| Neutral reusable template (new) | `template/neutral` | `106d54ef8ed3315432265e8892ad12d235d43d25` (parent `e050c1a`) |

Docs base `e416ffd3ea5e2439699c578c5273c05b3893479e`. One commit on `template/neutral`, pushed once; no force, no other branch written. `main` stays at `25a0982`; no release, tag, provider activation or live traffic.

## What the neutral template is

One Entity (`e_7a3knkx60eacyhca7a0cr1k6e1`), one Facet (`foundation`), one Site (`main`), three public `en-001` Pages: **Home** (JSON modules), **About** (Markdown), **Components** (JSON modules). Address declared in `deployment/uno.config.json` version 2 with the reserved, non-routable origin `https://uno-starter.example`; no `pathPrefix`; no second Site, so no prefix is needed to disambiguate.

The earlier neutral starter at `25a0982` was used as content reference only, never as a runtime rollback. Measured against today's schema, its Page sources, `en-001` dictionary, brand mark and manifest are directly reusable: `deployment/efs/manifest.json` re-serialised to `cdeb28f0bf425cca3be7050f471977a99ad2fb50`, byte-identical to that starter's manifest, and `home.en-001.json`, `about.en-001.md`, `components.en-001.json`, `deployment/i18n/en-001.json` and `public/brand/uno-logo.svg` are byte-identical to it. Where the schema has moved, the neutral declarations were authored in the current form: `uno.config.json` is version 2 (the earlier starter used version 1 `selectedSite` + `base`), and `site.config.json` keeps the current version 1 `sites[]` presentation with the demonstration `returnLink` removed.

`deployment/actions.config.json` needed no edit: it already declared exactly one Site (`foundation/main`) with placeholder maps, booking and place values.

## Changed paths against the demonstration

167 paths, all inside `deployment/` and `public/`. **Nothing else changed** — `git diff --stat e050c1a 106d54e -- . ':(exclude)deployment' ':(exclude)public'` is empty, so platform source, tests, workflows, `next.config.ts`, `vercel.json`, `package.json`, lockfile, packager and installer are byte-identical to `e050c1a`.

- **4 modified:** `deployment/uno.config.json`, `deployment/site.config.json`, `deployment/efs/manifest.json`, `deployment/uno.deploy.json`.
- **146 Page sources deleted:** 16 `cleaning-ww-*`, 126 `landscapes-*` (seven Sites × their own locale), 4 `foundation-germany-*`.
- **11 demonstration photographs deleted** from `deployment/content/assets/**` (the two fictional businesses' offerings, projects and gallery plates).
- **4 locale dictionaries deleted:** `en-au`, `en-ca`, `en-gb`, `en-us`, whose Sites no longer exist. `en-001` remains complete.
- **2 fictional business marks deleted:** `public/brand/ashcombe-cleaning.svg`, `public/brand/ashcombe-landscapes.svg`.
- **0 added, 0 renamed.**

Kept deliberately, with reasons stated rather than assumed:

- `deployment/efs/content/home.en-001.md` — not referenced by the neutral manifest, but retained unit tests read it as the committed Markdown Home candidate (`tests/unit/efs-confined-source-reader.test.ts:38`, `tests/unit/efs-uno-route-address.test.ts:36`). Deleting it would have required the test change this assignment excludes.
- `deployment/efs/capsule/.../foundation/main/wo078-family-plate.png` — the Components Page names this owned image (`deployment/efs/content/components.en-001.json` `media.image` / `media.gallery`). It is an original synthetic sample plate, not demonstration business art.
- `public/uno-logo.svg` — the historical root demonstration document renders it; that source is unchanged by direction.
- `deployment/uno.deploy.json` — retained because a retained deployment test asserts the hosting profile exists in the repository (`tests/deployment/u07-deployment-origin.test.mjs:57`). Its canonical is now the reserved example origin, so the neutral snapshot claims no live host; the packager excludes this file from every distributable (`scripts/package-release.mjs:61`), and it is absent from the release below.

## Proportionate verification (actual outcomes)

**Build.** `pnpm build` on the committed neutral snapshot (working tree clean at `106d54e`): success — compiled, TypeScript finished, 3 static pages generated, every declared route and the proxy emitted. No configuration refusal.

**Serving, once.** `next start` on the built output, requested with `Host: uno-starter.example`:

- `/en-001` 200, `/en-001/about` 200, `/en-001/components` 200 — each rendering its authored heading and copy (Home lede, “About this starter”, “A sample of authored sections”).
- `/api/uno-health` 200, `/robots.txt` 200, `/sitemap.xml` 200 with **exactly three** `<loc>` entries, all on `https://uno-starter.example`.
- `/demo-1/en-001`, `/germany/en-001`, `/en-001/nope` all 404: the removed Sites are genuinely unreachable, not merely unlisted.
- Home HTML contains no `Ashcombe`, `landscapes`, `cleaning`, `demo-1` or `provelopment.com` string.

**Packaging, once.** `node scripts/package-release.mjs` on the clean committed snapshot: 218 files, digest `43ec3f72991a23bfa2ff517022e20cd6cc6ee7c5f6e44fa453d1a22e840a5081`, `RELEASE.json` recording commit `106d54e`, with `MANIFEST.sha256`, `SHA256SUMS`, `EXPECTED.sha256` and a generated `NOTICE.md`. Payload check: `deployment/` carries only the three Pages, `home.en-001.md`, `en-001.json`, the three neutral declarations, `uno.env.example` and the sample plate; `public/` carries only the two emblem files; `deployment/uno.deploy.json` and every deleted path are absent.

**Limitation.** The optional `.tar.gz` convenience archive was **not** produced: this Windows host's `tar.exe` aborted on the deterministic flags the packager uses (exit `-1073741819`), and the packager records that as `archived: false` rather than failing. The directory payload and digests are complete; `SHA256SUMS` lists `RELEASE-DIGEST` and `RELEASE-METADATA` only. Packaging again on a host with a working `tar` would add the archive; nothing else would change.

**Not run, deliberately.** No unit, deployment, distribution or HTTP-qualification suite, no installer execution, no manual workflow dispatch, no second packaging run. `template/neutral` is outside the workflow's trigger list, so this assignment produced no new automated campaign.

## Rights, notice and source-authored exceptions

The notice is rendered from the reviewed attribution table; it makes no copied-source claim the payload cannot substantiate, and the payload now carries no third-party photograph, icon, font or business mark. The only images shipped are Uno's own emblem and the one original synthetic sample plate described above.

The historical demonstration remains in `src/` as source: `src/app/(demo)/page.tsx` and `layout.tsx`, `src/app/global-not-found.tsx`, and the not-found copy in `src/config/uno-not-found-response.ts` still describe the Foundation Uno demonstration, and `/` still answers 200 with that page in this snapshot. They do not obstruct the three published Pages, and removing them would be a platform source change, which this assignment excludes. Recorded here as a known demonstration-specific surface of the neutral snapshot, for Owner/MCA disposition — not edited, and not a packaging problem: no demonstration content travels in the release.

## Hosted evidence

No hosted verdict exists for `106d54e`, and none is claimed: the branch is outside the workflow's trigger list by design, and no dispatch was issued. For the preserved demonstration candidate `e050c1a`, the last recorded results are Bootstrap `48759638379` (9/9) and Baseline `48759638338`, which was still pending when this preparation was approved; I have not observed a later result and therefore state none.

## Local viewing

Demonstration (unchanged, existing checkout, on `work/uno-assurance` at `e050c1a`):

```powershell
cd C:\Users\Sean\Documents\Provelopment\00.foundation-uno
pnpm dev     # open http://localhost:3000/en-001, /germany/en-001, /demo-1/en-001, /demo-2/en-001
```

Neutral template (separate worktree, already installed and built):

```powershell
cd C:\Users\Sean\Documents\Provelopment\00.foundation-uno-neutral
pnpm dev     # open http://localhost:3000/en-001, /en-001/about, /en-001/components
pnpm build; pnpm start   # production view of the same three Pages
```

That checkout is clean at `106d54e`; its ignored `node_modules/`, `.next/` and `release/provelopment-foundation-uno-0.1.0/` are the state needed to view and inspect the packaged candidate, and can be deleted at any time without touching the branch.

## Status

The separation is prepared, not published. Both configurations remain independently viewable, no genuine configuration blocker was found, and no platform code change was required or made. What remains is Owner visual/content review of both configurations, then the acceptance and sealing decision; `main` remains at `25a0982`.
