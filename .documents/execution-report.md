# Execution report — presentation completion and correction at `c44e29c`

One coherent handback for the Owner's live review, after the Owner accepted the shared presentation direction and named five issues to close before publication. This revision closes all five. It corrects and replaces the earlier handback at `b433f57`.

| | |
| --- | --- |
| Technical candidate | `c44e29c` on `work/uno-assurance` (parent `fe5be77`) |
| The final candidate | `c44e29c` — this report is the only difference between it and the branch head, and it changes no product byte |
| **Production** | `main` at `e050c1a15f60b10476bd3b1f55c5f23e7da3a24d` (**corrected**: the previous report said `25a0982`, which is the revision *before* it and is no longer the production head) — untouched, as is the deployment it serves |
| Neutral template | `template/neutral` at `106d54ef8ed3315432265e8892ad12d235d43d25`, untouched |
| Canonical documentation | `.documents/` from `docs/mca-ia` at `35c04acfb4fddb1ff63a19a51a3fec338b6b7763`; this report is also committed there |

The correction changes 8 files (242 insertions, 62 deletions). Across the whole assignment, 31 paths differ from production: 24 product files and 7 of the 8 canonical documentation files. **No test, workflow, packaging tool, dependency or lockfile change** — nothing under `tests/`, `.github/`, `package.json` or the lockfile differs — and no new script, fixture, template or acceptance gate; no unrelated presentation change.

## 1. What I could and could not inspect

**Compared against.** The pinned Web-1 reference source at `cf7596ff96e4d47ee74a7f8fc4ef8de216b76314` — `src/components/site/site-header.tsx`, `src/components/site/spoke-switcher.tsx` and the header sections of `src/app/globals.css` — plus the served HTML of the live reference at `demo-1.provelopment.com` and of the live Uno demonstration at `uno.provelopment.com/en-001`.

**Limitation.** This checkout has **no browser transport** (both the Playwright and Chrome DevTools bridges answer `Not connected`), so I could not screenshot, measure geometry or exercise the pages in a window. Everything below is established from the reference's own source, the served documents of both products, the CSS cascade and one local production server. It is **not** a pixel comparison and I claim no visual acceptance; the Owner's live review is that step.

## 2. The five corrections

### 2.1 No Site-count ceiling, and no second limit in its place

`plan-uno-site-switch.ts` carried `UNO_SITE_SWITCH_LIMITS.options = 64`, so a sixty-fifth website would have been silently dropped from the one control that exists to reach it. The constant is **gone**, not replaced: how many websites an installation offers is already bounded by the declarations that bind them — the address authority's bindings and the presentation's `sites`, each validated inside its own source budget — so the planner now bounds only the **values** it is handed. An absolute HTTP(S) address is checked by parsing it and accepting exactly those two schemes; a label is accepted when it is a non-empty, trimmed, control-character-free string, and its length stays the presentation contract's business. `uno-serving.ts` no longer breaks out of the loop.

*Checked:* the selector renders all nine declared websites, and no count appears in the module.

### 2.2 The selector's dictionary key no longer refuses an older dictionary

`site.label` was added as a **required** catalogue key, so any dictionary written before it was incomplete — and an incomplete dictionary refuses every Page in its locale. That is the right rule for a key the shell cannot render without, and the wrong rule for a word that one optional control says. The catalogue therefore declares **optional keys**:

- `UNO_DICTIONARY_OPTIONAL_KEYS` names them (`site.label` is the only one), `UNO_DICTIONARY_REQUIRED_KEYS` is the rest, and `UnoDictionary` is typed as "every required key, plus an optional key only when it was written".
- `readUnoDictionary` still refuses an unknown key, still refuses a missing **required** key in the same documented order, and still refuses a supplied optional key that is malformed or carries the wrong placeholders — a bad translation is never silently dropped.
- The shell reads the key and, when it is absent, **renders no switcher**: the same outcome as a Site with no sibling. Nothing is invented, no other language stands in, and every other control and authored word is unaffected.
- `formatUnoDictionaryText` answers `""` for an optional key a dictionary omits, which is the honest text for a word that was never written.
- The migration audit (`scripts/uno-i18n-migration.mjs`) takes `optionalKeys` and reports them as absent-but-optional rather than missing, so an operator is never told to repair a file the runtime already accepts. `OPERATIONS.md` documents the key, the behaviour and the corrected audit call.

*Checked end to end with the existing mechanisms only:* `site.label` was removed from `deployment/i18n/en-001.json`, the build re-run and the server restarted. `/en-001`, `/demo-1/en-001` and `/demo-2/en-001` all answered **200** with **no** switcher rendered; the key was then restored and the switcher returned. No refusal, and no silent fallback.

### 2.3 The header box no longer depends on the composition

Below `48rem` a `sidebar` Site keeps a compact fixed strip beside the Page, and the clearance for it was padding on the **frame** — so in that composition alone every child was narrower, the header's own box (its background and its bottom rule) stopped short of the inline-start edge, and the identity began somewhere else than in `bar`. The clearance now belongs to the three **regions** that must not be covered (header, body, footer): their boxes are identical in both compositions, and only the content that has to clear the strip moves.

*Checked:* the rule reads `.uno-frame[data-nav="sidebar"] > .uno-header, > .uno-frame__body, > .uno-footer`; no frame-level inline padding remains in either band; the header markup is still identical between compositions apart from the inert `data-nav` attribute.

### 2.4 The introduction discovers the published websites

`/` offered exactly one destination, and it was written into the page. It now carries a **Websites** section — with a matching entry in its own "On this page" navigation — listing every website this installation publishes, in authored order, with each one's authored name. The list is not authored into the page: `planUnoServingSiteDirectory()` collects the declared Sites through the same confined read, the same publication planner and the same identity check a served Page passes, and offers each Site's **Home in its own declared default locale**.

So that this is one mechanism and not two, the per-Site proving loop is now a single internal collector shared by the switcher and the directory; they differ only in the destination they ask for (the same route and locale, or Home). The directory reads **no request header** — each destination is addressed from the origin its own binding declares — so the introduction composes without a request and needs no new authority. When the directory is absent (a single-website declaration) the section says so plainly and the existing link remains the route in.

*Checked:* `/` answered 200 and listed all nine websites at their proved canonical addresses.

### 2.5 This report, corrected and republished

The production revision was wrong (`25a0982` instead of `e050c1a`) and the named candidate was one commit behind the branch head. Both are corrected above, the candidate is now named as the revision whose tree is this report plus nothing, and the report replaces the old one on the canonical documentation branch `docs/mca-ia`. Nothing about production, its deployment or the neutral template was changed to make that true.


## 3. What the earlier revision established (still true, unchanged by this correction)

**The header is two regions and never three.** `.uno-header__identity` owns the mark, the authored name and the authored return path; `.uno-header__controls` owns the primary action, the website switcher, the composition, the colour scheme and the language. Navigation is not a child of the header, so no composition can rewrap the identity or move the Page heading.

**The `bar` composition is one persistent menu bar at every width**, centred inside the same 68rem measure, as the reference presents its menu bar; the `sidebar` rail remains the landmark beside the content. `--uno-bar-reserve` is the single declared relationship between the bar and the document, declared on `html` as well, where `scroll-padding` is actually read.

**The switcher is a native disclosure** in the controls region — a caption, the current website as its value, and a panel of real links — needing no script, marked with `aria-current`, and a separate landmark from the language control.

**Page head and reading measure.** The title and description live in one `.uno-page-head` region inside the one `<main>`; `.uno-json` no longer caps the document at `64ch`, so the text carries the measure and the compositions do not; `wide` Pages keep block padding.

**Module presentation**: container-sized card rows, one image ratio per card row and per gallery, section rhythm, a heading scale, the three closed action variants, and a token that previously did not exist (`--uno-on-accent` → `--uno-accent-contrast`).

**Authored work**: seven business Home pages rebuilt from existing modules and owned photographs; distinguishable regional titles; an authored "Home" label on every Site's Home navigation entry; `layout: "wide"` for the seven business Sites, `narrow` kept for the two Foundation Sites.

## 4. Proportionate checks actually run on this candidate

| Check | Result |
| --- | --- |
| `pnpm lint` | clean |
| `pnpm typecheck` | clean |
| `pnpm test` (existing unit suite, unchanged) | 82 files, **1 989 tests passed** |
| `pnpm test:docs` | 4 passed |
| `pnpm build` | success |
| Local production server, `Host: uno-starter.example` | `/` (directory, nine websites), `/en-001`, `/germany/en-001`, `/demo-1/en-001`, `/demo-1/en-001/{offerings,portfolio,faqs,contact}`, five regional Sites, `/demo-2/en-001`, `/demo-2/en-001/{offerings,contact}` — all 200 |
| One navigation landmark per composition | `bar`: one `aria-label="Primary"` and no rail. `sidebar`: one rail and **no** bar. |
| Migration compatibility | with `site.label` removed: three Pages 200 and no switcher; restored: switcher returns |
| Unbounded selector | nine options offered, none dropped, no count in the module |

Nothing was added to the test suite; no screenshot matrix, distribution run, installer run, workflow dispatch or packaging run was performed; no evidence directory was created.

## 5. Remaining limitations and known costs

- **No pixel evidence from this environment**, as stated in §1. The CSS is reviewed against the reference's own rules, not rendered.
- **Locally the deployment statement is not applied.** `deployment/uno.deploy.json` names `https://uno.provelopment.com`, but a local `next start` keeps the reserved example origin, so the switcher and the directory read `https://uno-starter.example/…` here and will read the real origin in the hosted build. The hosted behaviour is what the Owner will see, and I could not exercise it before publication.
- **Render cost, now proportional to the installation.** A page render proves up to two destinations per sibling Site, and the introduction proves one per Site. The plans are memoised by source digest and are the same plans discovery makes, but on this nine-Site demonstration the extra work is real and I did not measure it. If it proves material live, the honest reduction is to prove Home destinations only — the documented safe fallback.
- **Content was replaced, not preserved in place.** The five regional Home pages no longer carry their long local essay; the detail remains on each Site's `service-area`, `offering` and `about` pages, and the previous text remains in Git.
- **Invented figures.** The statistics bands and the Cleaning testimonial are new illustrative copy for a fictional demonstration business, in the same spirit as the prices and testimonials already there.
- **The switcher and the directory list what the authority binds.** A Site declared in presentation but absent from `uno.config.json` is silently not offered: a mis-declared address looks like a missing website rather than an error.
- **The introduction now reads the declarations at render.** It is a server component over the same committed authority the Site routes use; if a deployment ships without `deployment/`, the section degrades to its stated single-website text rather than failing the page.

## 6. Status

Correction handback only. `work/uno-assurance` at `c44e29c` is pushed as a stable, verified candidate; production `main` stays at `e050c1a` with its deployment, `template/neutral` stays at `106d54e`, and releases, tags, DNS and providers are untouched. Every integration remains OFF. I claim no Owner visual acceptance and no publication: the next step is MCA inspection of this revision and the existing hosted results, then the qualified publication the Owner has authorized, so the corrected websites can be judged **live** — the only review that settles whether the presentation now matches or beats the reference.

