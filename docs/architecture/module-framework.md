# The Uno module framework

The architecture a capability author, a reviewer or a future maintainer needs. It describes the framework as it stands
after the registry inversion, not its history; the increment-by-increment record stays in
[`source-inventory.md`](../provenance/source-inventory.md).

## One vocabulary, one catalog, one registry, one host

| Layer | File | Answers exactly one question |
|---|---|---|
| Vocabulary | `src/core/modules/capability-registry.ts` | Is this string one of the 22 approved A1 capability ids, and which group owns it? |
| Catalog | `src/core/modules/page-capabilities.ts` (`PAGE_IMPLEMENTATIONS`, `PAGE_CAPABILITY_IDS`) | Which of those ids does this build implement, and with which contract? |
| Registry | `src/core/modules/module-registry.ts` | Is this id admitted *now* — registered, enabled, dependencies satisfied? |
| Host | `src/components/uno-module-host.tsx` (`createUnoModuleHost`) | Is this id admitted and bound, and what does its binding draw? |

There is no fourth answer anywhere. `UNO_RENDERABLE_MODULES` was removed in this increment: availability is
`isCataloguedPageId(id) || ownedExtension`, so an approved id with no implementation, or an extension nobody registered,
is refused with `document:renderer-unavailable` before anything is validated. `tests/architecture/u01-boundaries.test.mjs`
asserts the catalog equals the vocabulary and that no per-module `switch` or `moduleName ===` dispatch survives.

Bindings are keyed by the admitted id. There is no second `renderKey`, no second host and no second props path:
`tests/unit/uno-module-registry.test.ts` proves admission, rendering, disablement and removal through the one host.

## The lifecycle of one section

For every section the walker (`readUnoSectionNode` in `src/core/page-document.ts`) applies, in this order:

1. **Identity and depth** — the id is claimed, the depth bound and the `id`/`module`/`props`(+`children`) key set checked.
   The walker owns these; no capability sees them.
2. **Admission** — the id must be catalogued or a registered extension, and the live lookup must return a contract whose
   `id` names it. A disabled registration refuses the Page rather than re-selecting anything.
3. **Subtree policy** — `resolveUnoModuleChildren(contract.children, rawProps)` yields `none`, `required` or `optional` with
   bounds. The capability declares the budget; the walker enforces it, and owns section uniqueness and the heading outline.
4. **Props** — `contract.readProps(input, context)` returns validated props or one closed refusal. This is the **only** place
   props are validated. A capability composes the document's own readers through `context.authored` instead of restating a
   rule, so "safe text" has one definition.
5. **Composition** — for positional capabilities (bento tiles, tab panels, accordion entries) `contract.compose(props, children)`
   runs with validated child **ids** and proves membership: exactly one entry per child, in child order, naming that child.
6. **Rendering** — the binding receives the validated props, the already-rendered children and the opaque server context
   (`media`, `routeHrefs`, `contact`). A binding never renders a child itself and never reaches a file, a URL or a config.

A refusal is always a `UnoModuleRefusalSignal` carrying one literal of `UNO_MODULE_REFUSALS`, which is closed to exactly the
readers' published reasons — so a migrated capability refuses byte-identically to the branch it replaced.

## Adding a capability

1. Create `src/core/modules/builtin/<id>.ts` exporting a frozen contract: `id`, `contract: UNO_MODULE_CONTRACT_VERSION`,
   `children`, `readProps`, and `compose` when its props are positional against its children.
2. Add it to `PAGE_IMPLEMENTATIONS` in `page-capabilities.ts`. That single edit makes it catalogued, admitted, validated and
   enable/disable-able.
3. Add exactly one binding in `src/components/uno-page-module-bindings.tsx`, keyed by the id.
4. Add the props type to the `UnoSectionNode` union in `page-document.ts` (re-exported from the capability, never restated).
5. Register the file in `CORE_AUTHORED_FILES` in `tests/architecture/u01-boundaries.test.mjs`.

Nothing else changes: no other capability, no EFS, no routing, no publication authority. The architecture guard derives the
migrated set from the catalog and each module's declared `id`, so a missing or duplicated implementation path fails the build.

## The extension seam

An `extension.*` id is the only id outside the approved vocabulary. `registerPageExtension` admits a frozen contract of the
current version in that reserved namespace; `disablePageExtension` and `unregisterPageExtension` take it away; the walker and
the host consult the same lookup, so an extension is registered, validated, composed, served, rendered, disabled and removed
through the identical lifecycle as a built-in.

The seam is **build-time only**. `next.config.ts` inlines `UNO_VERIFICATION_EXTENSIONS` / `UNO_VERIFICATION_DISABLED` and
`composeUnoPageExtensions` registers what it was told to, so a running server has no switch that could widen the 22 and a
production or distributable artifact contains no verification capability. `extension.notice` is bound but never catalogued,
and it never enters `UNO_ALL_CAPABILITIES`.

## What is deliberately absent

- **No per-module dispatch.** The renderer is one lookup; the reader is one contract call.
- **No second validation surface.** `collectUnoModuleContracts`, `UnoModuleContractTable`, `contractFor` and the
  descriptor-level `validate` hook were retired: nothing dispatched through them, and each was a competing authority for a
  decision the registry and the contract already own.
- **No contract-free module path.** Every admitted module carries a contract, so "what props does this accept" has one answer.
- **No client boundary in a binding.** Tabs, modal, carousel, external video and the contact form reach the single island
  (`uno-interaction-island.tsx`) already holding rendered markup; nothing else is a client component.

## Verification map

| Property | Evidence |
|---|---|
| One implementation path per capability | `tests/architecture/u01-boundaries.test.mjs` (derived from the catalog) |
| Inward dependencies, zero boundary violations | `scripts/verify-uno-module-boundaries.mjs --self-test` |
| Lifecycle and refusals per capability | `tests/unit/page-document.test.ts`, `tests/unit/uno-module-migration.test.ts` |
| All 22 through real HTTP and Chromium, with consent and accessibility | `scripts/verify-u04-22-module-consent.mjs` (997 checks) |
| Synthetic extensibility through the real Page | `scripts/verify-u04-module-extension.mjs` (26 checks) |
| Presentation, interaction and asset ownership | `scripts/verify-u04-json-slice.mjs`, `scripts/verify-u04-cards-native.mjs` |
| Publication, locale and canonical behaviour | `scripts/verify-u03-published-http.mjs` (1,386 checks) |
| Distribution and installation integrity | `scripts/verify-u06-distribution.mjs` (195 checks) |
