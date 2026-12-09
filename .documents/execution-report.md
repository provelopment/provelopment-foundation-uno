# Execution report — campaign residual qualification

**Candidate: `c2c1d638dc9db63c36e53b885b48db66224c024c`. Verdict: not qualified — two obligations open.** No main publication, release,
tag, donor change or provider activation. Nine Sites, 149 Pages, neutral starter, branding, navigation and donor provenance unchanged.

## Established

| Evidence | Revision | Result |
| --- | --- | --- |
| Bootstrap [48065561747](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/48065561747) | `c2c1d63` | success, ubuntu-24.04 and windows-2025 |
| Baseline [48065561717](https://github.com/provelopment/provelopment-foundation-uno/actions/runs/48065561717) | `c2c1d63` | **failure on both hosts**, step "Contact lifecycle (enabled states, refused and ambiguous transports, real Chromium)" |

Local: `pnpm test` 80 files / 1965 tests / 0 failures; architecture `fail 0`; typecheck clean; contact integrity gate 40/0, including
the corrected trust refusals and the addressless shared-limit case.

Distribution: the isolated clean-room run at `c2c1d63` was destroyed by an agent-tooling interruption, not by the product — its
stdout is buffered, so the kill left an empty file and no exit status. It has been relaunched from the same isolated clone, still
clean at `c2c1d63`, pid 42624, log `.temp/dist-c2c1d63-retry.txt`. **No verdict is claimed in either direction.**

## Obligation 1 — the Baseline failure, and why it is not a quick fix

The step cannot observe the product at all. Its readiness probe used WHATWG `fetch`, which cannot send `Host` (a forbidden header),
so it requested `127.0.0.1:<port>`; the v2 declaration binds `https://uno-starter.example` and refuses an authority no binding
declares, so the probe spent its full 120 s and reported `server did not start`. Proven locally: re-pointing the probe at the declared
authority made the same build answer immediately and the gate advanced into its Chromium legs, where it stopped on
`page.goto(loopback)`.

The remainder is not the mechanical header fix applied to four sibling gates. I traced it to a hard constraint: this gate must
exercise **browser-driven acceptance**, and a browser sets its own `Origin`. Under trust the product believes `x-forwarded-proto`,
but the browser's `Origin: http://…` still cannot match a believed `https:` origin, and the declaration binds `https`. So a real
browser can only reach v2 acceptance through a local **TLS** listener presenting the declared authority (`--host-resolver-rules` plus
`--ignore-certificate-errors`), which needs a certificate the gate generates for itself. The repository holds no TLS fixture of any kind - no createSecureServer, no certificate, no ignoreHTTPSErrors idiom - so this is new harness infrastructure, not a repair of it. A plain-http fixture declaration would have been
the alternative, but it would change the very origin rule under test. Neither is a one-line change, and manufacturing green by
relaxing the origin comparison is excluded.

I therefore left the gate red and did **not** commit a partial migration; the two corrective edits I made were reverted so the tree
matches this candidate exactly.

## Obligation 2 — distribution and final-candidate qualification

Blocked on obligation 1: the final candidate cannot be fixed until the lifecycle gate is migrated, and distribution evidence must then
be re-obtained for that exact revision — the older isolated result cannot be transferred, and at present there is none.

## Workspace state

`work/uno-assurance` at `62d7679` plus a documentation-only commit; `deployment/` byte-identical to `c2c1d63`; isolated clone
`.temp/iso` clean at `c2c1d63`; no fixture residue, no stray `.orig`/`.bak`, no secrets; task-owned scratch limited to `.temp/`.

