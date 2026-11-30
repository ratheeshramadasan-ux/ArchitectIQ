# ArchitectIQ V4 PostgreSQL Additive Foundation — Candidate Package

Contains a broad additive schema, read-only inventory, example views/functions, security notes and staged rollout guidance. **Not a complete or production-safe migration.** No existing tables are dropped or modified.

- `sql/000_inventory_readonly.sql`: inspect actual database (the Alembic query assumes that table exists).
- `sql/010_additive_foundation.sql`: candidate CREATE SCHEMA/TABLE/INDEX statements, use staging only after review.
- `sql/020_security_examples.sql`: intentionally disabled RLS examples.
- `sql/030_views_functions.sql`: administrative views and helper function; do not grant broadly.
- `docs/ROLLOUT.md`: staged implementation, gates and blockers.

Do not run these files blindly on production. Do not stamp Alembic or change existing migrations. Convert reviewed changes into new Alembic revisions after reconciling the live database and ORM metadata.
