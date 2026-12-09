# Execution report — matrix repaired, sitemap defect fixed, distribution commenced

**Tested revision `3de3a7f`.** `deployment/` equals candidate `c2c1d638dc9db63c36e53b885b48db66224c024c` except the three authorized
dictionary renames — verified again after leaked fixture files were found and removed (§5). Verdict: **not qualified.** The matrix is repaired
and green, F5 is green with the restored contract assertion, and the sitemap discrepancy is fixed at its cause. Distribution remediation has
**begun but not finished**, and its gate has not been re-run this cycle. No main publication, release, tag or provider activation.

## 1. The matrix — the MCA's diagnosis was exact

`harness.child` started `null`, the spawned process was never assigned to it, and `ask()` optional-chained `stdin.write`, so **no request was
ever sent**. That single omission was the whole defect: with `harness.child = spawned` in place, the same file went from eight timeouts to
**10 of 10 cases passing** in one run.

Corrected alongside it, as directed: the child is assigned before the handshake is awaited; `ask()` fails fast when no child is running and
carries the child's stderr in every timeout; teardown closes stdin, waits for exit and only then removes the copy; the driver is ESM (the
`require()` style was the lint regression) and reports **real** outcomes — navigation is now read through `planUnoServingNavigation` with the
served Page's own identity, instead of a `page.navigation` field that does not exist.

The cases were strengthened from Page-only queries to the three surfaces, before *and* after each mutation:

| Case | What it now proves |
|---|---|
| baseline | 149-Page plan; both a root and a prefixed Site entry; sitemap body; non-empty navigation |
| source edit | the title changes and **every** discovery surface stays identical (a title is not a declaration) |
| visibility, root Site | `public → unlisted → public` with **no manifest change**: the address still serves, and discovery, sitemap and navigation all drop it, then restore |
| visibility, prefixed Site | the same through `/germany/en-001/about`, with the Site's other Pages and the root Site untouched |
| malformed / missing / restored | refused, absent from discovery and sitemap, neighbours unaffected, then served again |
| declared kind | a Markdown Page given JSON is refused and unavertised |
| Site separation | two Sites, two canonicals, two titles; editing one cannot reach the other |
| declaration change | repointed at a source that exists **for it** (same identity, distinct bytes) — repointing at another Page's source is refused as an identity mismatch, and is not used as a positive fixture |
| thirty successive edits | no stale answer at any revision, and the plan still describes the installation afterwards |

## 2. The unlisted/sitemap discrepancy — cause found and corrected

The assertion is **restored** in F5. The discrepancy was not in the planner: the planner excludes an unlisted Page, and it did so in the
isolated child, in the Page route (`noindex: true`) and in the shell navigation (`linked: false`) — while `/sitemap.xml` still listed it.

The difference was the **transport**, and the probe isolates it exactly:

| Server | `public` | `unlisted` | `restored` |
|---|---|---|---|
| `next dev` | 32561 B, listed | **32378 B, not listed** | 32561 B, listed |
| `next start` (production build) | 32561 B, listed | **32561 B, listed** | 32561 B, listed |

Byte-identical bodies under `next start` while the page and navigation both honoured the change: the route was a **build-time prerender**, so
the sitemap described the deployment as it was when the build ran and could never follow publication until the next deployment.

## 3. Distribution — commenced, with the first cause corrected

The exact `49f3ec5` evidence is retained at `.temp/dist2.log` (its first line names that revision): `exit=1`, **28** assertions. Inventory by
class: **adopter media 3** (`/uno-media/en-001/adopter/0…2` → 404), **locale/nav 7** (`every Page declares the authored full locale` and
`navigation links every other published Page`, across the six-generation and rollback scenarios), **R6 installed geometry 11**, several of
them reading `null`/`0`, and the remainder in `U06_CONTINUOUS` and `U06_UPGRADE`.

The R6 class has a demonstrated cause, and it is the same arrival defect that cost F5 its browser phases: the gate launched Chromium with no
authority and navigated `http://127.0.0.1:<port>/en-001/about` at an installation **designed to refuse an authority no binding declares**. Every
geometry reading — `null of declared wide`, `0/0`, `canonical ''`, `303 null` — describes the refusal document, not the Page. The gate now maps
the adopter's **own declared host** to the launcher's port (with the HTTPS-upgrade flag that otherwise turns the navigation into an SSL error) and
navigates that authority, so the request arrives as the installation's visitor.

**Not yet corrected:** the adopter-media 404s (the rendered locator is `/uno-media/en-001/adopter/0`, so the question is whether the installed
generation is missing the asset or cannot resolve it), and the locale/navigation completeness class. **The distribution gate has not been re-run**
at this revision, so no claim is made about how many of the 28 the R6 correction removes.

## 4. Measured state at `3de3a7f`

| Gate | Result |
|---|---|
| `pnpm test` | 84 files, **1992 passed, 0 failed** (includes the 10 matrix cases) |
| `pnpm lint` | **clean** — the two `require()` imports and the one `any` were the hosted regression |
| `pnpm build` | `/sitemap.xml` and `/robots.txt` **Dynamic** |
| F5 | **782 passed, 0 failed** |
| Baseline / Bootstrap | not run at this revision; hosted runs pending |

## 5. Fixture leak found and corrected

While verifying, `deployment/` was found dirty with `home.de-ch.json`, `about.de-ch.md`, `i18n/de-ch.json` and edits to three declaration files —
the two-locale fixture. Nineteen unit tests were failing because of it, not because of any product change. The tracked files were restored and
the three untracked fixtures removed; `deployment/` is again equal to the candidate except the three authorized renames. **Whether the now-passing
F5 gate still leaks on some path is unverified**, and that is an obligation rather than a closed item.

## 6. Open, in order

1. **Distribution** — adopter media, then locale/navigation completeness; re-run the gate at a fixed revision for a real verdict.
2. **Fixture transactionality** — prove F5 leaves `deployment/` byte-identical after a clean pass *and* after a failure.
3. Baseline/Bootstrap both hosts at one final SHA, then the report's numbers re-stated from those runs.

Workspace: `work/uno-assurance` at `3de3a7f`, tree clean; `deployment/` equal to `c2c1d63` except the three authorized dictionary renames.

`export const dynamic = 'force-dynamic'` did not prevent it.

The correction is `await connection()` in `src/app/sitemap.xml/route.ts`, which states the runtime requirement the build must honour. The build
output now marks `/sitemap.xml` and `/robots.txt` as **Dynamic**, and the same probe against `next start` returns 32378 B with the Page absent,
still served at its own address, still `noindex`, still unlinked, and restored when the document is.

**F5: 782 passed, 0 failed** — the assertion restored, nothing weakened.
