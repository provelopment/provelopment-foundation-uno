# Governed properties

The additive fact architecture that replaces scalar nearest-ancestor resolution for the two contact facts an owner may
publish. It describes the contract as it now stands; the increment that adds authoring and publication wiring is the
next one, and this document names what that increment has to do.

## Why the scalar cascade was not enough

`src/core/efs/properties.ts` answers one question per key: *which authored declaration is nearest?* Five keys
(`brand.name`, `contact.name`, `contact.email`, `contact.phone`) resolve along Entity → Facet → Site → Page →
representation, omission inherits, and `value: null` suppresses. That is a sound **override** model, and it is exactly
wrong for contact facts, because an owner does not want the nearest phone — it wants *its* phones:

- it can hold at most one phone per chain, so a switchboard, a reception desk and an out-of-hours line cannot coexist;
- a declaration it did not pick is forgotten, so nothing can be suppressed by name and nothing can be listed;
- a fact has no identity, so "which number is this?" has no answer after the walk;
- two owners that both mean to publish create a silent winner instead of an authoring question.

## The contract

`src/core/efs/property-facts.ts` — framework-free, dependency-free beyond `src/core`:

| Concept | Rule |
|---|---|
| Kind | `phone` \| `email`. A third kind needs its own researched contract. |
| Identity | `"<level>:<owner>#<ref>"`, e.g. `site:en-001#reception`. The id embeds the **declaring** owner, so a descendant can never re-declare or hijack an ancestor's fact. |
| Ref | one lowercase token, `[a-z][a-z0-9-]{0,31}`, unique within its owner |
| Phone value | canonical E.164 only: `+`, 1–15 digits, non-zero leading digit. A display number is **not** a fact. |
| Extension | optional, separate, 1–8 digits |
| Label | optional plain display text, ≤ 40 code points, no control characters, no surrounding blank |
| Exposure | `exposure: "internal" \| "public"`, default `internal` |
| Surface grant | `expose: ["publicContact"]`, only on a public fact; a public fact that names no surface publishes nowhere |
| Bounds | ≤ 8 declared per owner per kind, ≤ 8 suppressions per owner, ≤ 8 effective phones, ≤ 8 effective emails, ≤ 5 levels |

Refusals are one closed vocabulary (`FACT_REFUSAL_REASONS`): unreadable input, invalid bag/key/declaration/ref/phone/
extension/email/label/exposure/id/ancestry, `unauthorized-exposure` (a grant on a non-public fact), `duplicate` (a
repeated ref or suppression), `conflicting` (two declarations with the same canonical identity at one owner),
`too-many-facts`, `too-many-suppressions`, `invalid-suppression`, `unknown-suppression`.

## Resolution

`resolveUnoFactAncestry([{ level, id, facts }, …])` walks a **contiguous** chain from `entity` (the levels are
positional, exactly as the scalar contract requires — a gap is `fact:invalid-ancestry`). Per level, in order:

1. the level's `suppress` ids are applied to what it inherited — an id must name a fact an **ancestor** declared, and an
   unknown id is refused rather than ignored;
2. the level's own facts are added beside what remains.

A fact keeps its id, its ref, its owner and its authored fields for the whole walk; `status` is `declared` at the last
level and `inherited` above it. Order is deterministic (level order, then authored order), the result is deeply frozen,
and nothing is merged: two facts are always two facts. `suppressed` records each suppression with both owners, so an
audit can see what was withdrawn and by whom.

`inspectUnoPublicFacts(resolved, kind)` reports `none`, `one` or `many`. It **never chooses**: two public phones are an
authoring question, not something a resolver may answer by taking the first, the nearest or the newest.

## Compatibility

`src/core/efs/property-facts-compat.ts` restates an existing **scalar resolution** as governed facts:

- `contact.phone` → `<owner>#contact-phone`, `contact.email` → `<owner>#contact-email`, with the scalar origin as the
  owner, the scalar expose grant as the surface grant, and the scalar status verbatim;
- a `+`-prefixed display number is normalised once, here, by removing separators and applying the same strict E.164
  check. A national number is refused rather than given a country code the author never wrote;
- a suppressed or absent scalar produces no fact; a value that cannot be restated is reported in `unadopted` with the
  closed reason, never silently dropped.

**Adoption is not equivalence, and the suite proves it.** With a phone authored at the Entity and another at the Site,
the scalar cascade yields one value and its adoption yields one fact, while the governed contract — given the same two
declarations as facts — yields two and reports `many` for the public surface. That difference is the point of the
migration, and it is asserted rather than described.

## What the next increment owns

- Authoring: the manifest accepts governed `facts` bags beside (or instead of) scalar `properties`, at all five tiers,
  with one documented precedence while both exist.
- Publication: the public contact projection reads `inspectUnoPublicFacts` instead of the scalar resolution, and a
  `many` answer becomes a refusal the author sees rather than a silent pick.
- The remaining scalar keys: `brand.name` and `contact.name` have no governed kind. Giving them one — or retiring them —
  is a vocabulary decision, not a refactor.
- `timezone`, opening hours and every other structured fact stay outside the vocabulary until a contract is approved.

## Verification

`tests/unit/efs-property-facts.test.ts` covers the canonicalisers, ids, bag refusals (one per literal), the additive walk,
suppression, the eight-fact bound, public inspection, the projection and the compatibility bridge, including the
non-equivalence proof above. `tests/unit/efs-properties.test.ts`, the manifest-graph suite and the Connect projection
suite are unchanged and still pass, which is the compatibility claim stated executably.

`too-many-facts`, `too-many-suppressions`, `invalid-suppression`, `unknown-suppression`.
