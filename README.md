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

The standalone distribution ships the product documents and operator guide above, not internal governance files or development tests. The following links open the canonical GitHub project governance documents.

The [Uno repository](https://github.com/provelopment/provelopment-foundation-uno) is the sole authoritative communication channel. Current `main` is the published technical baseline; active project governance operates under the `.docs/` burn-down model (`.docs/operating-procedure.md`) and active technical work proceeds on assigned branches (`work/uno-assurance` and `wo/<id>-<slug>`). A technical baseline or passing test does not establish a published website and does not authorize release or deployment.

- [Agent entry point](https://github.com/provelopment/provelopment-foundation-uno/blob/main/AGENTS.md)
- [Project Operating Procedure](https://github.com/provelopment/provelopment-foundation-uno/blob/main/.docs/operating-procedure.md)
- [Master plan](https://github.com/provelopment/provelopment-foundation-uno/blob/main/.docs/00-master-plan/master-plan.md) · [State ledger](https://github.com/provelopment/provelopment-foundation-uno/blob/main/.docs/state-ledger.md)
- [Architecture contract](https://github.com/provelopment/provelopment-foundation-uno/blob/main/.docs/01-architecture/architecture.md) · [ADRs](https://github.com/provelopment/provelopment-foundation-uno/tree/main/.docs/01-architecture/adrs)
- [Work orders](https://github.com/provelopment/provelopment-foundation-uno/tree/main/.docs/02-work-orders) · [Audits](https://github.com/provelopment/provelopment-foundation-uno/tree/main/.docs/05-audits/reports)

Use exact implementation commits, actual hosted checks and independently reviewed audit evidence to establish maturity. No release or live-provider activation is implied by a report.
