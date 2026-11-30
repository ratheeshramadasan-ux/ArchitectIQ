# ArchitectIQ V4 safe rollout plan

**Status: additive candidate, not production-ready.** GitHub's initial migration shows legacy `tenants -> organizations -> folders -> projects`. The target reverses org/tenant ownership and introduces tenant environments. Never rewrite legacy keys in place.

1. Create a feature branch; freeze a reproducible repository revision and record Alembic heads.
2. Take a tested database backup and restore it into an isolated staging database.
3. Run `000_inventory_readonly.sql` against staging; inventory *all* local branches, migrations, constraints, row counts, duplicate slugs, and actual parent relationships.
4. Decide explicit legacy organization/tenant mapping with human approval. **Do not infer mapping from names.**
5. Review and adapt `010_additive_foundation.sql`; execute only on disposable/staging PostgreSQL 17, never automatically on production.
6. Map old UUIDs into `core.legacy_id_map`; build backfill scripts after data profiling, validating one-to-one mappings, counts and referential integrity.
7. Add compatibility service APIs/dual-read shadow comparisons; do not enable dual-write without idempotency, transactional outbox and reconciliation.
8. Implement trusted identity and authorization context, secure views and RLS policies; test hostile cross-org/tenant/env/folder requests before any cutover.
9. Migrate one service at a time behind feature flags: configuration/themes/preferences, platform health/jobs, Studio/registry, releases, runtime, governance.
10. Verify process/queue/human task correctness, folder moves, audit, rollback, DR, load tests and query plans.
11. Switch reads/writes only after acceptance; retain legacy tables and rollback path through stabilization. Destructive cleanup is a separate approved release.

## Blocking gaps
- Live DB and current local source are not accessible from this package.
- No verified user/group/role data or complete effective-access semantics.
- Core scope registry requires trigger/service validation to enforce exact ancestor consistency.
- Folder move needs an atomic governed procedure with impact preview and version check.
- RLS cannot safely be enabled until authenticated policy evaluation is implemented and independently tested.
- Additional module-specific tables, immutable release enforcement, retention partitions, procedures and API adapters need repository-specific integration.

## Suggested acceptance gates
- No modification of legacy tables or data during expansion.
- Legacy UI and APIs continue passing regression tests.
- Every mapped row has an authorized scope and reconciled source ID.
- Unauthorized reads/writes/exports/search and service invocations fail closed.
- Backfill checksums, counts and ownership match.
- Production rollback tested in staging.
