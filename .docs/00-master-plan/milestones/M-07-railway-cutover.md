---
id: M-07
title: Controlled Railway production migration and recovery
gate: Independent migration audit before Owner release
status: Blocked — M-06 and written Owner authority required
owner: MCA-Tier1
---

# M-07 — Move Uno traffic with a tested way back

## Objective

Move the approved `uno.provelopment.com` workload from Vercel to Railway Websites without changing public URLs, EFS identity or integration posture. Prove production stability and recovery before considering Vercel retirement or release.

## Scope Boundary

Use the accepted [M-06](M-06-portable-hosting.md) pair and [ADR-005](../../01-architecture/adrs/ADR-005-portable-hosting.md). No new application changes, unapproved hosts, nameserver transfer, unrelated DNS/mail edits, paid add-ons, telemetry activation or destructive provider action. Named Owner/operator performs authorised external changes, EX records sanitised evidence, REV checks it against the order. Credentials, raw environment dumps and domain verification tokens do not belong in the repository. No worktree operations under this scope.

## Work-Order Manifest

| Proposed order | Class | Entry and output | Branch |
| --- | --- | --- | --- |
| WO-STD-013 | Standard | M-06 acceptance → pinned production candidate, change plan, verified fallback and go/no-go dossier; no traffic switch | `wo/013-cutover-readiness` |
| WO-STD-014 | Standard | Closed 013 plus separate written go/no-go and rollback authority → controlled switch, observation and migration evidence | `wo/014-railway-cutover` |

EP verifies IDs and pins exact inputs and evidence paths under the [procedure](../../operating-procedure.md). Each order needs Stage 3 authorisation and Stage 5 diff-first closure. A review is not an operational grant. Never deploy an evidence branch. If a change to code or build inputs is needed, halt and return to MCA for bounded correction and refreshed M-06 proof.

## Acceptance Criteria — independent migration audit

Railway revision rollback restores custom variables with the image and is limited by retention. Before relying on a revision, verify its retained availability and approved variable revision, particularly the canonical origin, hosted safety markers, trust policy and OFF integrations. Confirm the restored posture again before resuming service. Record names and revision identifiers only; never log values. If the prior configuration cannot be proven safe, use the independent fallback instead.

### 013 — No traffic change

1. Freeze deployments and configuration under written authority. Identify change lead, DNS operator, fallback operator and decision maker. Record maintenance window, time zone, stop time, maximum disruption, budget, observation interval, rollback triggers and delegated authority. No blank thresholds or unstaffed window. Resolve any procedure conflict before proceeding.
2. Capture prior DNS target, record type, TTL, proxy mode and TLS status; preserve the exact restoration set securely. Inventory redirects, aliases, certificate restrictions and authoritative DNS provider. Require separate permission for any preparatory DNS change. If lowering TTL, wait at least the old TTL before switching. Do not change delegation. Distinguish existing DNS hosting from application hosting.
3. Verify a working, domain-capable Vercel fallback including its SHA, certificate, settings, asset availability and access during the entire window. Earlier HTTP 402 observations mean **no-go** until a healthy fallback is demonstrated. If Vercel cannot be restored, require a separately approved and rehearsed alternative and amended recovery plan. Keep the last known-good build and independent reconstruction instructions outside provider retention dependence.
4. With specific production provisioning and spend approval, prepare the same reviewed source and approved configuration delta in Railway without directing production traffic. Pin production identity and compare actual build output with staging. Keep public canonical origin explicit, test using approved preflight routing where possible, and verify readiness, HTTPS, headers, routes and no transmission. Document pending domain/certificate steps that cannot be proven until DNS moves. No assumed zero downtime. If issuance risk exceeds the approved interruption budget, stop.
5. Owner signs the exact source/configuration, affected host, Railway-provided records, previous target, monitoring plan and timed rollback procedure. Any drift, failed rehearsal, missing approval, unverified fallback or unresolved critical evidence blocks 014.

### 014 — Switch, observe or recover

1. Recheck approvals, candidate IDs and fallback immediately before change. Change only the approved subdomain routing record and associated ownership verification using the exact Railway-issued CNAME and TXT instructions for the current service. Preserve unrelated records. Verify authoritative and independent resolver answers, domain verification, certificate chain, hostname and HTTPS before declaring the move successful. Expect mixed resolver caches; keep both origins available.
2. From outside the provider, confirm deployed identity through operator evidence and repeat M-06 route, cache, POST and browser checks on the production hostname. Check canonical, sitemap, robots, media, redirects, preference continuity, launch across old/new browser sessions, critical assets and every Site. Reject staging URL leakage or unintended indexing. Keep integrations OFF. Observe existing permitted metrics and independent checks for uptime, errors, latency, resource use, restarts and cost; record timestamps, baseline deltas and responsible responder. Startup health alone does not suffice.
3. **Rollback:** on wrong content/authority, privacy or transmission failure, broken critical route, unready application, certificate deadline or agreed error/latency/budget breach, stop promotion and invoke the pre-authorised rollback. For a bad Railway revision only, restore a verified retained image and compatible variables if rehearsed and within deadline. For provider, edge, DNS, TLS or first-release failure, restore the saved routing configuration to the verified fallback. A provider rollback does not undo DNS. Verify resolver convergence, TLS, served identity, public routes and OFF posture again. Maintain safe service on both sides while caches drain. Record incident, elapsed recovery and remediation; no automatic retry or successful migration closure after reversal.
4. Observe at least 24 hours **and** through verified DNS convergence and expiry of the longest relevant prior TTL, extending for the approved recovery window or any anomaly. Require zero outstanding critical failures and all agreed thresholds met. Restore intended TTL under authority. Record final domain, deployment ID, source SHA, configuration revision, package evidence and comparison results. Preserve rollback capability until written Owner release.
5. Independent AUD verifies the change, evidence, regression coverage, recovery and final pair in a new M-07 report. MCA dispositions and re-audit precede Stage 8. The Owner reviews the live experience, chooses continued fallback or separately authorised retirement and decides tagging/sealing separately. Retirement requires tested provider-independent restoration, review of remaining dependencies, billing and domain ownership, and explicit approval before disconnecting deployments, revoking access or deleting resources. Never remove DNS hosting or unrelated projects as a side effect.