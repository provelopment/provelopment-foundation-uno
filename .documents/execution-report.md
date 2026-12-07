# Execution report — the approved WIP migrations, as executed

Owner authority: the approved WIP migrations M1–M7. This report replaces the previous emblem-record account with the
state of that migration work: what was activated, what was qualified, the defects found on the way, and what remains
unfinished. It is evidence, not authorization.

## Candidate

Technical branch `work/uno-assurance`, HEAD **`15cf126`** at the time of writing, on top of the accepted
documentation transition and the previously accepted technical baseline. Every stage below is one commit on that
branch, pushed after its own local qualification:

| Stage | Commit | Subject |
| --- | --- | --- |
| M2.2a/b | `ff71f9c` | separate starter from deployment fixtures; activate the version-2 topology |
| M3 | `820ec13` | qualify all sixteen Cleaning Pages; fix Site-prefixed navigation |
| M4 | `7ac8f57` | activate and qualify all twenty-one Worldwide Landscaping Pages |
| M5.1 | `80994d5` | London regional Site |
| M5.2 | `d469bb6` | Los Angeles regional Site |
| M5.3 | `e29dd7d` | New York regional Site |
| M5.4 | `eb0c713` | Sydney regional Site |
| M5.5 | `8919387` | Toronto regional Site, completing the nine-Site topology |
| M6 | `15cf126` | integrated installation: distinct marks, return paths, one project Facet |

No main publication, release, tag, provider activation, donor modification or integration switch was performed. The
donor was read exclusively through `git show <pin>:<path>` and was never modified.

## Topology achieved

One Entity, three Facets, nine Sites, one hundred and forty-nine published English Pages — the approved target
exactly, verified from the committed authorities:

| Facet | Site | Locale | Address | Pages |
| --- | --- | --- | --- | --- |
| `foundation` | `main` | `en-001` | `/en-001` | 3 |
| `foundation` | `germany` | `en-001` | `/germany/en-001` | 4 |
| `landscapes` | `ww` | `en-001` | `/demo-1/en-001` | 21 |
| `landscapes` | `london` | `en-GB` | `/demo-1-london/en-gb` | 21 |
| `landscapes` | `los-angeles` | `en-US` | `/demo-1-los-angeles/en-us` | 21 |
| `landscapes` | `new-york` | `en-US` | `/demo-1-new-york/en-us` | 21 |
| `landscapes` | `sydney` | `en-AU` | `/demo-1-sydney/en-au` | 21 |
| `landscapes` | `toronto` | `en-CA` | `/demo-1-toronto/en-ca` | 21 |
| `cleaning` | `ww` | `en-001` | `/demo-2/en-001` | 16 |

The neutral starter remains installable and exactly three Pages: `tests/support/starter-fixture.ts` derives its own
one-Facet, one-Site, three-Page topology and its **version-1** selection from the committed declaration, so the
starter's assertions stay exact while the deployment grows beside it.

## Local qualification actually run

| Gate | Result |
| --- | --- |
| `pnpm typecheck` | clean |
| `pnpm lint` | clean |
| `pnpm test` | **79 files, 1961 tests**, all passing |
| `pnpm build` | production build succeeds |
| `node scripts/verify-u01-http.mjs` | **355 passed, 0 failed** against the production build |

The HTTP gate now qualifies the whole deployment rather than one Site: it addresses every declared published Page
from that Page's own binding and stored default locale, requires a 200 with that Page's identity, and requires each
Site's home to link every Page its own presentation navigates to. It also verifies the gateway, the brand assets and
the 404 surface, and — from `M3` — that the served body of every Page renders: a Page can be declared, listed in
discovery, and still not be deliverable.

## Defects found and corrected

The migrations exposed real defects in the shipped product and in the migration generator. None was worked around by
weakening a validator; each was fixed at the boundary that owned the rule.

### Product defects

| Defect | Consequence | Correction |
| --- | --- | --- |
| Navigation hrefs were spelled **inside** their Site (`/en-001/about`) | Every prefixed Site's navigation linked into the entry Site's addresses — a Site-isolation defect | `planUnoSiteNavigation` takes the Site's own declared `sitePrefix`, supplied by the serving layer from the validated binding |
| A **locale-less** Page address did not enter its Site's declared default | `/about` answered 404 on a version-2 authority | `redirectThroughEntryLocale` — one temporary redirect, only for an address the entry Site actually publishes and makes public |
| The presentation declaration was read at an **8 KiB** cap | At five Sites the whole read was refused, silently removing the shell from every Site | The cap is now 32 KiB, sized for the approved nine-Site declaration, and the committed sizes are asserted in the qualification suite so growth fails a test rather than a render |
| The address contract required a **slash-delimited** `pathPrefix` | The generated declaration was invalid, so every consumer refused at the wrong stage with `selection-invalid` | The generator emits the authored spelling, and the deployment-origin rewrite re-spells the validated one |

### Migration-generator defects

## Deliberate, recorded limitations

- **Link labels are text, not anchors.** The delivery renderer refuses Markdown links, so a migrated link is rendered
  as its label followed by its real published address. The destination is preserved and correct; the affordance is the
  Site navigation, which is presentation-owned, prefixed and fully linked.
- **Shell preference controls are not Site-prefixed.** The composition, width, rail and language controls still submit
  to installation-level addresses. Navigation — the visitor journey — is prefixed and verified; the preference
  addresses are a remaining finding, not a claimed capability.
- **Descriptions above the budget are shortened**, with an ellipsis, rather than the Page being refused.

## Not done — stated plainly

- **Hosted qualification on both supported hosts was not performed.** No deployment target was contacted, no hosted
  Baseline or Bootstrap gate was run, and no environment, DNS or provider setting was changed. The local
  production-build gate above is the evidence this operation actually produced.
- **M7 handback is therefore partial**: this canonical report is replaced and the verified increments are pushed, and
  the hosted half of the qualification remains outstanding and unclaimed.
- Nothing was published to main, tagged, released or activated.

## What the next operation starts from

`8919387` / `15cf126` on `work/uno-assurance`: the complete approved topology, serving one hundred and forty-nine
Pages over HTTP from a production build, with the starter still installable and exactly three Pages. The remaining
work is the hosted qualification on both hosts and the preference-address finding above.


| Defect | Consequence | Correction |
| --- | --- | --- |
| Raw HTML carried through from donor Markdown | Three legal Pages refused at source validation (`content:raw-html`) | `withoutRawHtml` strips template comments and unwraps inline markup; every authored word survives |
| Donor bodies opened sections with `# ` | The renderer allows one `h1`, so five Pages were undeliverable | Body headings are demoted one level |
| Donor lists became Markdown lists | The renderer has no list representation | Each item becomes its own bulleted line, in order |
| Donor links kept as Markdown links, internal ones pointing at donor paths (`/ww/en/contact`) | Refused by the renderer, and wrong even if rendered | Links flatten to `label (address)`, with the address translated to the migrated Site's own published path |
| A cards grid was published as `layout.grid` | The module's props were not deliverable, and the grid opened the outline at level 3 (`document:heading-order`) | Cards publish as heading, owned image and prose; each card's own link is preserved as text |
| Donor descriptions exceeded the 320-code-point budget | One Page refused as `document:invalid-description` | `boundText` truncates at a word boundary inside the budget, with an elision marker |
| Stage selection was off by one | `--stage m4` silently published nothing | The stages that publish are the stages in the list; `m5:<region>` activates one regional Site cumulatively |
