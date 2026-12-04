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

## Project direction and evidence

The standalone distribution ships the product documents and operator guide above, not the project operating files or development tests. The following links open the canonical GitHub project documents.

The [Uno repository](https://github.com/provelopment/provelopment-foundation-uno) is the sole authoritative communication channel. During the transition, [docs/mca-ia](https://github.com/provelopment/provelopment-foundation-uno/tree/docs/mca-ia) holds current project documents; current `main` is the published technical baseline, not the current planning authority. The assigned technical branch is `work/uno-assurance`. A technical baseline or passing test does not establish a published website and does not authorize release or deployment.

- [Agent entry point](https://github.com/provelopment/provelopment-foundation-uno/blob/docs/mca-ia/AGENTS.md)
- [Architecture](https://github.com/provelopment/provelopment-foundation-uno/blob/docs/mca-ia/.documents/architecture.md)
- [Master plan](https://github.com/provelopment/provelopment-foundation-uno/blob/docs/mca-ia/.documents/plan/master-plan.md) · [Delivery plan](https://github.com/provelopment/provelopment-foundation-uno/blob/docs/mca-ia/.documents/plan/delivery-plan.md) · [Current assignment](https://github.com/provelopment/provelopment-foundation-uno/blob/docs/mca-ia/.documents/plan/wip-plan.md)
- [Latest IA execution report](https://github.com/provelopment/provelopment-foundation-uno/blob/docs/mca-ia/.documents/execution-report.md) · [Accepted history](https://github.com/provelopment/provelopment-foundation-uno/blob/docs/mca-ia/.documents/plan/history/accepted.md)
- [MCA operating procedure](https://github.com/provelopment/provelopment-foundation-uno/blob/docs/mca-ia/.documents/mca-sop.md) · [Future ideas](https://github.com/provelopment/provelopment-foundation-uno/blob/docs/mca-ia/.documents/plan/future-plan.md)

Use exact implementation commits, actual hosted checks and independently reviewed evidence to establish maturity. No release or live-provider activation is implied by a report.
