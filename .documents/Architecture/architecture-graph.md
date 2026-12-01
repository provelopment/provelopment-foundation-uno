# The architecture graph, and the assurance it carries (`A1.2`)

## Why a graph and not another list

`tests/architecture/u01-boundaries.test.mjs` proves a great deal about **named** files: the kernel set, the Node adapters, the planners, the app
edge, the one client island, the one approved provider. That is a curated list, and a curated list is exactly what it claims to be — it cannot
answer a question nobody thought to ask about a file added last week.

`scripts/uno-architecture-graph.mjs` asks the whole-tree questions instead, over every authored module under `src/` (168 modules, 462 resolved
edges at the time of writing). It resolves relative imports, the `@/` alias, re-exports, `export * from` barrels, dynamic `import()` and
`require`, and it strips comments first so prose that contains an import shape is never read as an import.

## The layer table

An edge is legal only from a layer to the layers it may see:

| Layer | May import |
| --- | --- |
| `src/core/**` | `core` |
| `src/connect/**` | `connect`, `core` |
| `src/application/**` | `core`, `connect`, `application` |
| `src/adapters/**` | `core`, `connect`, `application`, `adapters` |
| `src/composition/**` | `core`, `connect`, `application`, `adapters`, `composition`, `config` |
| `src/config/**` | `core`, `connect`, `application`, `adapters`, `composition`, `config` |
| `src/components/**` | `core`, `connect`, `application`, `components` |
| `src/app/**` | everything inward, plus `app` |
| `src/proxy.ts` | `root`, `config`, `application`, `core`, `connect` |

The rules the graph enforces:

1. **Direction.** No inward→outward edge, anywhere, in any file.
2. **Purity.** `core`, `connect` and `application` import no `node:` builtin and no framework — measured, not assumed.
3. **Cycles.** A resolved cycle is refused, including one closed through an index barrel.
4. **Client/server separation.** A `"use client"` module may not import `node:` and may not reach an adapter, transitively.
5. **Ports.** `src/core/ports/**` sees only the framework-free inner layers, so the port surface cannot depend on an implementation.
6. **The framework edge.** `next/*` and `react` appear only in `src/app/**`, `src/components/**`, and the one root responder.
7. **Resolution.** An unresolved relative specifier is reported rather than dropped: a scanner that ignored a broken path would report a cleaner
   graph than the codebase has.

`tests/deployment/a1-architecture-graph.test.mjs` proves each rule refuses a synthetic violation before the real tree is measured, so the gate
cannot decay into a scanner that always answers PASS. The gate runs as `pnpm test:architecture:graph` in the hosted baseline.

## What the review found, and what it changed

The graph's first run over the tree reported four `layer-direction` findings and **every one was a defect in the table, not the code**:
`src/proxy.ts` reads `src/config/**` because it makes the same serving decision the Page does. The table now says so explicitly, rather than the
gate being relaxed silently.

No cycle, no unresolved import, no client/server leak and no purity violation was found. Three properties were checked by reading the code and
are carried by existing gates rather than duplicated:

- **Independent module registration, execution, extension, disablement and removal** — `verify-u04-module-extension.mjs` (26) proves a
  verification build composes an added module and that a disabled one is absent, `u04-family-closure.test.mjs` (18) proves the twenty-two close
  over their declared IDs, and `verify-u04-22-module-consent.mjs` (998) proves each one renders only what it was authorised to render.
  `module-registry.ts` imports the capability registry and the contract type only — it never imports an implementer, so registration is additive
  rather than a switch statement.
- **Independent publication, identity, ownership, visibility and privacy authority** — `verify-u03-published-http.mjs` (1407) drives the
  publication decision, and `uno-page-delivery-candidate` / `uno-business-projection` prove the delivery candidate and the public projection are
  separate decisions from ownership.
- **Additive governed property resolution, provenance and explicit exposure** — `efs-properties.test.ts` and
  `f6-functional-inventory.md` §7 record the additive-with-qualified-provenance rule and the suppression-by-fact-id rule; the public contact
  projection refuses to describe an internal fact to Connect at all.

## The one coupling deliberately left alone

`src/core/ports/uno-enquiry-ports.ts` imports the type `UnoContactField` from `src/core/modules/builtin/interaction-contact.ts`, so the port
surface names a type that lives beside a module implementation. It is inward (core → core), it creates no cycle, and the type is the approved
enquiry-field vocabulary that eight files already share — including `core/contact/**` and `core/page-document.ts`.

Moving it would touch those eight files to relocate a four-member union, and would not change a single dependency direction. It is recorded here
as a known, bounded coupling rather than refactored for symmetry: the vocabulary belongs to the contact contract, and the module that first
declared it is where authors look for it.
