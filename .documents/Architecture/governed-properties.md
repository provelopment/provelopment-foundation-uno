# Governed properties

The additive fact architecture for the two contact facts an owner may publish, now authored in the EFS graph and resolved
by the serving lifecycle. It replaces scalar nearest-ancestor resolution for contact facts and keeps it, unchanged, for
the two label keys that have no governed equivalent.

## Why the scalar cascade was not enough

`src/core/efs/properties.ts` answers one question per key: *which authored declaration is nearest?* Five keys
(`brand.name`, `contact.name`, `contact.email`, `contact.phone`) resolve along Entity → Facet → Site → Page →
representation, omission inherits, and `value: null` suppresses. That is a sound **override** model, and it is exactly
wrong for contact facts, because an owner does not want the nearest phone — it wants *its* phones:

- it can hold at most one phone per chain, so a switchboard, a reception desk and an out-of-hours line cannot coexist;
- a declaration it did not pick is forgotten, so nothing can be suppressed by name and nothing can be listed;
- a fact has no identity, so "which number is this?" has no answer after the walk;
- two owners that both mean to publish create a silent winner instead of an authoring question.

## Identity: the whole branch, or nothing

A fact id is `"<level>:<owner>/…/<level>:<owner>#<ref>"`, for example:

```text
entity:e_7a3k…/facet:foundation/site:main/page:home/representation:en-001#local-line
```

Every tier from the Entity down to the declaring owner is spelled out, because **that is the only unique ownership
statement the EFS hierarchy offers**: a Facet id is unique inside the single Entity, a Site id inside its Facet, a Page id
inside its Site and a locale inside its Page. Two Facets may each own a Site `main` with a Page `home`; an identity that
stopped at the Site would merge them, and a descendant could suppress a stranger's fact by naming a short id.

`parseUnoFactId` refuses anything that is not a contiguous branch starting at the entity, so an id can never be
half-qualified. `isUnoFactPathPrefix` is the one comparison a suppression uses: the named fact must be a strict prefix of
the suppressing owner's own branch.

| Concept | Rule |
|---|---|
| Kind | `phone` \| `email`. A third kind needs its own researched contract. |
| Identity | the fully qualified branch plus `#<ref>`; owner-scoped `ref` is `[a-z][a-z0-9-]{0,31}` |
| Phone value | canonical E.164 only: `+`, 1–15 digits, non-zero leading digit |
| Extension | optional, separate, 1–8 digits |
| Label | optional plain display text, ≤ 40 code points, no control characters, no surrounding blank |
| Exposure | `exposure: "internal" \| "public"`, default `internal` |
| Surface grant | `expose: ["publicContact"]`, only on a public fact; a public fact that names no surface publishes nowhere |
| Bounds | ≤ 8 declared per owner per kind, ≤ 8 suppressions per owner, ≤ 8 effective phones, ≤ 8 effective emails, ≤ 5 levels |

Refusals are one closed vocabulary (`FACT_REFUSAL_REASONS`): unreadable input, invalid bag/key/declaration/ref/phone/
extension/email/label/exposure/id/ancestry, `unauthorized-exposure`, `duplicate`, `conflicting`, `too-many-facts`,
`too-many-suppressions`, `invalid-suppression`, `unknown-suppression`.

## Authoring: all five tiers, one authority per branch

The validated graph accepts an optional `facts` bag at every ownership tier — Entity, Facet, Site, Page and localized
representation — beside the scalar `properties` bag it already accepted
(`src/core/efs/manifest-graph.ts`):

```json
{
  "facts": {
    "phones": [{ "ref": "reception", "value": "+41441234568", "label": "Reception", "exposure": "public", "expose": ["publicContact"] }],
    "emails": [{ "ref": "hello", "value": "hello@example.com", "exposure": "internal" }],
    "suppress": ["entity:e_7a3k…/facet:foundation#switchboard"]
  }
}
```

The graph validates each bag through the fact contract and maps its refusals onto its own closed vocabulary, keeping the
category an author needs: `fact:invalid-bag` (shape, unknown key, a bound exceeded), `fact:invalid-declaration` (a value,
ref, extension, label, exposure or id the contract refuses), `fact:duplicate` (a repeated ref, or two declarations with the
same canonical identity at one owner), `fact:unauthorized-exposure`, plus the policy code below. **Suppression targets are
checked for shape at authoring time and for existence at resolve time**, because only a complete ancestry can say whether
the named fact exists.

### The compatibility policy, applied per branch

A **branch** is one Entity → Facet → Site → Page → representation path. Inside a branch the two mechanisms may not both
claim the contact facts: scalar contact keys resolve by override, governed facts by addition, and a chain holding both
would have two answers to one question. The graph therefore refuses the branch with `fact:competing-authority` instead of
letting either mechanism silently win.

- `brand.name` and `contact.name` are labels, not facts; they may sit beside governed facts exactly as before.
- Sibling branches stay independent: a Facet that governs facts and a Facet that keeps its scalar `contact.email` are both
  valid, because they never resolve together.
- An **Entity-level** declaration is inherited by every branch, so migrating the Entity migrates the installation at once.
  That is a property of the hierarchy, not a special rule.

## Resolution: additive, qualified, and never a selection

`resolveUnoFactAncestry([{ level, id, facts }, …])` walks a contiguous chain from `entity` (a gap is
`fact:invalid-ancestry`). Per level, in order:

1. the level's `suppress` ids are applied to what it inherited — each must name a fact an **ancestor in this branch**
   declared (`invalid-suppression` otherwise) and must exist (`unknown-suppression`), because a suppression that silently
   did nothing would leave a fact published under the belief that it had been withdrawn;
2. the level's own facts are added beside what remains.

A fact keeps its id, its branch, its declaring owner and every authored field for the whole walk; `status` is `declared`
at the last level and `inherited` above it; order is deterministic (level order, then authored order) and the result is
deeply frozen. Nothing is merged and nothing is overwritten: two facts are always two facts and siblings are never
combined. `suppressed` records each withdrawal with **both** qualified branches.

**Effective uniqueness is a whole-set rule.** After suppressions, two facts of one kind that resolve to the same canonical
identity are refused (`fact:conflicting`) — even when they were authored by different owners and each list was internally
clean. The remedy is to suppress the inherited fact, not to let a reader guess which one was meant. `inspectUnoPublicFacts`
then reports `none`, `one` or `many` and never chooses between several public facts.

## The serving lifecycle

`resolveUnoPageFacts({ graph, identity })` (`src/application/resolve-uno-page-facts.ts`) is the seam. It takes the graph
the planner already validated and the **fully qualified** identity of the Page being served — Entity, Facet, Site, Page
and locale — locates that exact branch (never a nearest match, never a sibling's Page, never a guessed locale) and returns:

| Result | Meaning |
|---|---|
| `absent` | the branch authored no contact fact at all, so there is nothing to say |
| `withdrawn` | something was authored and **every** effective fact was then suppressed; carries the qualified suppression record, or the scalar key and the owner whose `null` withdrew it |
| `unusable` | something was authored, nothing effective survived, and the reason is a value the governed contract cannot restate; carries the bridge's `unadopted` diagnostics instead of disappearing |
| `resolved` + `source: "governed"` | an additive resolution of authored fact bags |
| `resolved` + `source: "scalar"` | the compatibility adoption of a nearest-ancestor scalar resolution |
| `refused` + closed reason | the branch authored something the fact contract refuses |

Every outcome that produced a fact set also carries `unadopted` — the compatibility bridge's closed reasons for an
authored value the governed contract cannot restate (a national number with no canonical form, an address that is not a
mailbox) — and `withdrawals`, the scalar and governed suppressions the branch applied. Both survive when other facts remain
effective, so a Site that withdraws one number while another stays published still says what it withdrew and why the other
value is missing.

`source` is the field that keeps the two mechanisms honest: an adopted scalar branch reports **one** fact per kind with the
declaring owner's qualified id, so no caller can mistake it for additive inheritance. A labels-only branch answers
`absent`, because a brand name is not a contact fact.

The published-Page plan attaches the outcome as `facts` — and only when the branch authored something, so an installation
that authors no contact property keeps its exact plan shape. **A fact confers no publication authority.** Resolution runs
*after* the Page's own `publication: "published"` declaration and after the delivery plan have accepted, a refusal is
reported beside a Page that is still served, and a public fact that nobody exposed still projects nowhere. Site and locale
isolation come for free: the identity is the branch, so a sibling Site's or another locale's facts are unreachable.

## Public contact: one projection, explicit selection

`projectUnoPublicContact` (`src/application/project-uno-public-contact.ts`) is the only path from a fact to a public
destination. It resolves the served Page's branch, asks `inspectUnoPublicFacts` which facts are eligible (public **and**
granted `publicContact`), and translates each into a Connect method carrying its qualified `factId`. Nothing else reads a
contact property for publication: a scalar installation reaches the same function through the compatibility bridge, so
there is one projection and one publication mechanism.

| Decision | Rule |
|---|---|
| eligible | `exposure: "public"` **and** `expose` contains `publicContact`; an internal fact is never described to Connect |
| one per channel | the channel's destination is its single eligible fact |
| several per channel | `projection.ambiguous` names the channel; **no** destination is produced, because choosing the first, nearest or newest would publish a fact the owner never selected |
| explicit selection | a document may name one fact: `links: { "<id>": { reference: "applicationLink", key: "public-contact-telephone", fact: "entity:…#reception" } }`. The id must be a well-formed qualified fact id, and it must be one the projection holds |
| destination | `mailto:<mailbox>` or `tel:+<digits>` with at most one `;ext=<digits>` — the latter is admitted **only** as a resolver's answer, never as an authored `href` |
| refusal | `absent` (`not-declared` / `nothing-exposed`), or `unavailable` (`malformed` / `unauthorized` / `scope-mismatch` / `publication-mismatch`); every refusal leaves the renderer's inert text |

Connect's own bound is sixteen methods — the exact sum of the fact contract's eight telephones and eight mailboxes — so a
bound can never silently drop an authored fact; a declaration above it is `unavailable`, never truncated. A telephone
extension travels as the registered `;ext=` parameter, and an extension on a mailbox is `malformed`. Public contact stays
independent of delivery: no fact enables a form, no fact names a recipient, and the transport is read only from operator
configuration.

## Verification

| Suite | Covers |
|---|---|
| `tests/unit/efs-property-facts.test.ts` | canonicalisers, qualified ids at every depth, one refusal per literal, hostile input, additive walk, suppression, the eight-fact bound, public inspection, projection, and the scalar bridge's non-equivalence proof |
| `tests/unit/efs-manifest-facts-authoring.test.ts` | a fact bag at all five tiers, every graph refusal code, the competing-authority policy in both directions, labels beside facts, sibling-branch independence, and an accessor never invoked |
| `tests/unit/efs-governed-page-facts.test.ts` | a committed fixture manifest resolved additively; two branches with identical child ids; identity mismatches refused; scalar adoption; absent and refused branches; the real planner attaching facts to a served Page, still refusing a draft, and still serving a Page whose facts refuse; the committed installation adopting its own manifest |
| `tests/unit/efs-manifest-graph.test.ts`, `efs-properties.test.ts`, `efs-uno-published-page.test.ts` | unchanged, and still passing: the scalar contract and the publication authority behave exactly as before |
| `tests/unit/uno-governed-public-contact.test.ts` | the integrated projection: five-level inheritance, suppression, withdrawal provenance, explicit selection, several eligible facts left inert, extensions, malformed declarations, non-public publication, Site and locale isolation, the document's selection, the closed diagnostics, and the composed serving facts over the committed authority |
| `tests/unit/uno-connect-contact.test.ts`, `uno-application-links.test.ts` | the governed gate in front of Connect, and the application-link boundary that admits exactly one closed telephone literal |
| `tests/unit/uno-contact-enquiry.test.ts`, `uno-contact-authorization-equivalence.test.ts` | the enquiry use case through its ports, and the exhaustive proof that render and submission are one policy |

## Remaining deficiencies

- An ambiguous channel is now *named* (`publicContactDiagnostics`: `contact-facts-ambiguous` plus the channel), but no
  rendered or operator surface displays it: the author or operator reads it from a test or a gate. A future increment could
  report it in the operator's own health surface without exposing the facts themselves.
- `brand.name` and `contact.name` still have no governed kind. Giving them one, or retiring them, is a vocabulary decision
  with its own approval.
- `verify-u05-enabled-states.mjs` is stale relative to the contact **form** (not the contact facts): it expects the older
  field set, never declared the operator's form enablement and never configured a delivery policy, so it cannot pass and is
  not part of CI. It is out of this increment's scope — see `.documents/Architecture/contact-enquiry.md`.
