# Execution report — capture safety and verification gaps closed; local candidate verified at `e74ae9f`

**Technical revision `e74ae9f`** on `work/uno-assurance` (parent `16744bd`), one push for the whole set. Canonical docs synchronized at `7d8d570`; `.documents/` differs from the canonical branch only in this report.

## 1. Capture safety — the four gaps the WIP named

- **Arrivals are actual, not vacuous.** The support module records every main-frame navigation as it happens, so `arrived` is produced by the run rather than by a caller remembering to call `observe`. The capture now **fails** if it observed no arrival at all, and fails if any arrival was outside the declared origin.
- **Strict local mode, before any network.** A non-loopback `--base` is refused outright, and an explicit `--authority` is accepted only when the committed declaration qualifies that hostname — the harness cannot be aimed at an authority the product does not publish.
- **Bounded native responses.** The bound is enforced while the body arrives (`4 MiB`), so an unbounded document is a failed observation rather than a large one.
- **Redirects are confined at the resolver, not the route.** The socket proof showed the route callback is never given a followed redirect's URL: with the route alone, a redirect **did** open the foreign socket. The capture now maps every non-declared name to a closed port, so a followed redirect cannot connect even though it cannot be recorded. The proof is a pair of real servers and the foreign server's own request log: **nothing reached it**.

Verified at `e74ae9f`: **confinement 8/8** (same-origin clean; foreign, other port, other scheme, sibling host all refused and recorded; a redirect never arrives *and* never connects; a service worker never controls a page), and the confined capture **66/66** observations pass. `node --test tests/deployment/u03-confinement.test.mjs` now runs in the blocking evidence job, before the gates.

## 2. Live read-only mode — complete destination refusal

The private-range test was illustrative; it is now complete: loopback, `10/8`, `172.16/12`, `192.168/16`, `169.254/16`, carrier-grade `100.64/10`, IPv6 loopback, unique-local and link-local. The name is also **resolved** and refused if any address is private, so a public name pointed inward is still refused. Still `GET`-only, no body, no credentials, no `Host` override, redirects recorded and never followed. **14/14** boundaries hold with no request made. No public origin was contacted; that remains an MCA post-publication activity.

## 3. Health regression — exact identity and a genuine refusal

The canonical must equal `${origin}/en-001` exactly, not merely carry the right prefix. The reason must be a member of the **closed vocabulary** (`serving:redirect`, `serving:publication-refused`, `serving:input-invalid`) rather than anything that merely looks like a code. And a **second declared authority** — valid, but whose own first Page is not the probe address — is proven to refuse with a code from that vocabulary and to disclose no canonical. Unknown, hostile, port-bearing, scheme-bearing and blank authorities remain refused. **All cases hold.**

## 4. Sitemap oracle — one fixture corrected, one proof added

The Markdown case now declares a preferred JSON source that **does not exist** and falls back for that reason alone, which is the contract rather than a Markdown-only convenience. Duplicate sensitivity is proved on a served body (`mutation: a served duplicate is reported`) in addition to the served document's own zero. Live expectation unchanged and exact: `expected 149, served 149, missing 0, extra 0, unproven 0`, with every listed address serving its own canonical and staying indexable.

## 5. Preserved, and honest about the rest

- **Baseline `48723478174` at `16744bd` — completed, success**, on both hosts. That is the terminal verdict for the previous revision, and the parent of this candidate.
- **This candidate's own runs are in flight**: Baseline `48737277543` and Bootstrap `48737277341` at `e74ae9f`, both `in_progress` at handback. **No verdict and no payload digest is claimed for `e74ae9f`**; the fresh distribution identity and both-host qualification at this exact SHA remain outstanding.
- Earlier **Baseline `48713407072`** at `2ae36ea` completed on both hosts with 64/64, distribution `1466/0/0` and payload `0950c5b9…7c3f` — historical proof at `2ae36ea`, not this candidate's payload.

## 6. Residuals

1. Both-host Baseline/Bootstrap verdicts and the fresh distribution digest at `e74ae9f`.
2. Public-origin observation for the live read-only mode — assigned to the MCA after publication.
3. Prior performance and bounded plain-`200`/`HEAD` length dispositions unchanged.

No authored or donor change, no accessibility loosening, no timeout change, no `main` publication, no release, no provider activation, no external traffic.
