# Foundation Uno

Foundation Uno is an independent, rebrandable Apache-2.0 Next.js/TypeScript website foundation adapted from audited [Provelopment Foundation](https://github.com/provelopment/provelopment-foundation). One Installation owns exactly one Entity, with concurrently active Facets and Sites, Pages and explicitly authored full-locale representations. Every valid Site may publish independently through a validated host/path binding. An optional default is only an entry preference. No arbitrary product hierarchy/language ceilings or multi-Entity Hub/Spoke runtime. Solo supplies approved design concepts, not Uno runtime code.

## Develop and operate

For development in a GitHub source checkout (not the standalone release), follow the actual package, lockfile and workflows for versions and verification commands: Node.js 26.x and pnpm 11.6.0 at the published baseline.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm test:bootstrap
pnpm test:architecture
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:http
```

See [OPERATIONS.md](OPERATIONS.md) and the [private delivery runbook](docs/operations/connect-mail.md) for operator requirements. Specialist [architecture contracts](docs/architecture), [operator material](docs/operations) and [provenance ledgers](docs/provenance) are product documentation, not planning authorities. Provider configuration is OFF by default; never infer actual delivery from an acknowledgement.

## Project direction and governance

Current `main` is the designated technical baseline. GitHub is the sole operational communication authority; the current SEAOP framework and project records are on [seaop/communication](https://github.com/provelopment/provelopment-foundation-uno/tree/seaop/communication). Use a fresh Owner dispatch pinned to its exact publication SHA. Old technical-branch governance is historical, not operational authority.

- [Agent entry point](https://github.com/provelopment/provelopment-foundation-uno/blob/seaop/communication/AGENTS.md)
- [Project definition](https://github.com/provelopment/provelopment-foundation-uno/blob/seaop/communication/.docs/project.md)
- [Architecture](https://github.com/provelopment/provelopment-foundation-uno/blob/seaop/communication/.docs/architecture.md)
- [Master Plan](https://github.com/provelopment/provelopment-foundation-uno/blob/seaop/communication/.docs/plan.md) · [Execution Plan](https://github.com/provelopment/provelopment-foundation-uno/blob/seaop/communication/.docs/execution-plan.md)

A technical baseline or passing test does not establish a published website and does not authorize release or deployment. Owner retains those decisions. The standalone distribution ships product documentation and the operator guide, not internal governance or development tests.
