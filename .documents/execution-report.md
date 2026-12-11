# Execution report — the three targeted discrepancies closed and verified locally at `f60a13d`

**Technical revision `f60a13d`** on `work/uno-assurance` (parent `e74ae9f`), one push for the whole set. Canonical docs synchronized at `9c6faab`; `.documents/` differs from the canonical branch only in this report.

## 1. A genuine publication refusal at a valid authority — exercised, not skipped

The `SECOND` branch never executed, because all nine Sites share one origin, so no second authority could refuse on publication grounds. The refusal is now produced the only honest way available: the declaration's own intended document is made genuinely unpublished, the endpoint is asked under the declaration's own valid authority, and **the declaration is restored and re-hashed**.

```
PASS a valid authority whose intended Page is unpublished refuses
PASS the refusal names the publication decision        (serving:publication-refused)
PASS the refusal discloses no canonical
PASS the refusal discloses no filesystem path
PASS the declaration is restored byte-for-byte         (sha256 unchanged)
```

The restore runs in a `finally`, so an assertion failure cannot leave a mutated declaration behind; `git status deployment` was empty after the run.

## 2. Live mode — the connection is bound to the validated destination

Validation previously happened, then `https.request` resolved the name again: a DNS change between the two could have re-pointed the connection. The request now passes a **pinned lookup** that can only answer with the addresses already validated, with `agent: false` so each request dials its own socket, and `servername` preserved so TLS identity is still checked against the hostname.

The refusal predicate was also completed: IPv4-mapped IPv6, multicast, documentation, benchmark and reserved ranges are now refused along with loopback, RFC1918, CGNAT and IPv6 unique-local/link-local. **19/19 boundaries hold**, including two local proofs of the binding itself — a request dialled with a validated address reaches the local stand-in server *with the hostname intact*, and an empty validation set opens **no connection at all**. No public traffic was generated.

## 3. Redirect confinement — mutation-sensitive, with the boundary shown

The earlier proof was weak in a way that matters: the foreign destination was never demonstrated to be reachable, so a passing test proved little. The fixture now runs a **positive control** first — the same foreign server, no confinement, reached successfully — and only then asserts the confined behaviour:

- a foreign **name** redirect opens nothing;
- the **same host on another port** opens nothing (the resolver maps the host, so the alternate port cannot be reached);
- a **literal IP** redirect is a genuine boundary that a resolver rule cannot cover, so the run is required to **fail closed**: the arrival is observed outside the declared origin and `confined` is false, which makes the capture refuse to write a record.

**Confinement 8/8.** The three proofs that the capture's own confinement rests on are therefore mutation-sensitive rather than assumed, and the residual is named rather than hidden.

## 4. Local verification at `f60a13d`

| | |
| --- | --- |
| Confinement proofs | 8/8 |
| Health regression | all cases hold (incl. the publication refusal above) |
| Sitemap completeness | expected 149, served 149, missing 0, extra 0, unproven 0 |
| Confined capture | 66/66 observations, 18 surfaces, 23 screenshots |
| Live mode boundaries | 19/19, no request made |
| `eslint .` | clean |

The **local packaging run was started and had not completed** at handback (it stalls after its `packaged` stage on this Windows host), so no local distribution digest is claimed. The authoritative distribution identity for a revision is the hosted Baseline's, which is also where the payload hash is recorded.

## 5. Hosted state — verdicts only where they exist

- **Baseline `48723478174` at `16744bd` — success on both hosts**: 64/64 each, distribution `1466/0/0`, payload SHA-256 `8e4c5849859c207b4ac13278087138b40b671e331884f729120eda1bc3b36bef`, sitemap 149/149, health cases pass, live 9/9, capture 66/66 (18 surfaces / 23 screenshots). This is the predecessor's terminal proof.
- **Bootstrap `48737277341` at `e74ae9f` — success on both hosts.**
- **Baseline `48737277543` at `e74ae9f`** was still in progress at handback; **no verdict is claimed** for it.
- The runs for `f60a13d` are in flight. **No verdict and no payload digest is claimed for `f60a13d`**; the fresh distribution identity and both-host qualification at this exact SHA remain outstanding.

## 6. Residuals

1. Both-host Baseline/Bootstrap verdicts and the fresh distribution digest at `f60a13d`.
2. A literal-IP redirect inside a confined run is not *prevented* — it is **detected**: the arrival breaks confinement and the run fails. Named here as a limitation, not presented as a block.
3. Public-origin observation for the live read-only mode — MCA activity after authorised publication.

No authored or donor change, no accessibility loosening, no timeout change, no `main` publication, no release, no provider activation, no external traffic.
