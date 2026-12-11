# Execution report — hosted lint cured, sitemap membership proved address by address

**Technical revision** on `work/uno-assurance`: parent `929e56e`, plus this correction (lint cure and sitemap membership). Canonical docs fetched at `d1b0ec1`; `.documents/` differs from the canonical branch only in this report and `plan/wip-plan.md`.

## 1. The hosted failure was mine, and it is cured

Both hosted Baseline jobs failed lint on two dead locals I introduced when the module-level adapter was renamed:

```
scripts/capture-production-evidence.mjs
  952:11  error  'page' is assigned a value but never used
  953:11  error  'probe' is assigned a value but never used
```

The closure had become dead code and, worse, had been recursing before the rename. Both are removed; the marker probes now go over the same confined native transport with their `path` retained. `npx eslint .` exits **0** on the whole tree. This is recorded as my defect, not as environment variance.

## 2. Sitemap membership is now proved, not counted

The previous assertion established origin, absence of the root, absence of duplicates and the presence of the captured Pages — necessary but not sufficient, exactly as you said. Every address the sitemap claims is now requested over the confined transport and must satisfy three conditions at once:

- it answers `200`,
- it declares **itself** as its canonical,
- it is indexable (no `noindex`, no `nofollow`).

Anything foreign-origin, redirecting elsewhere, phantom, non-canonical or ineligible is collected into `unproven`, and the observation passes only when `unproven.length === 0`. A count can no longer satisfy it, and an address that exists but is not eligible to be published cannot hide behind a `200`.

Local result at this revision, fresh production build, capture against `127.0.0.1:3210` with the declared authority:

```
capture-production-evidence: 66/66 observations pass
capture-production-evidence: 18 surfaces, 23 screenshots
```

That means 149 sitemap addresses each proved their own canonical, `200` and indexability. `node --check` and `tsc --noEmit` reported no errors; `eslint .` clean.

## 3. What the passing count does and does not say

You are right that a count is not proof. The 66 observations pass **with** arrival on the intended Page established first, the declared HTTPS origin separated from the socket, the analytics origin integrity preserved, the authorised `Host` applied last so no caller header can displace it, authority validation and bounded readiness in place. What the count cannot express is what is still outstanding:

1. **Health-route regression coverage** — the correction is exercised by the capture, but there is no companion test asserting the three cases you named: the valid declared authority reports serving, unknown/hostile/ambiguous/malformed authorities stay refused, and a genuine publication refusal still reports its reason. That test is owed.
2. **Browser confinement negative cases** — the exact-origin resolver is in place, but the negative proof (wrong scheme, wrong port, foreign authority, service-worker interference) has not been written into the capture's own companions.
3. **Distribution and both-host verification at this revision** — the health correction changed the payload, so its digest must be established from a run, never reused from `58eb3c10…`. This push triggers the hosted jobs; their step-59 outcome and the new distribution verdict and digest are the evidence I cannot state yet.
4. **Live read-only capture mode** remains separate and authorized, untouched, and no external traffic was generated.

## 4. Return

The correction is committed and locally verified; lint — the reason both hosted jobs failed — is clean. I am returning this without claiming the assignment complete: the four items in §3 are assigned work that a green observation count does not cover. No accessibility assertion was relaxed, no timeout was changed, no `main` publication, no release, no provider activation.
