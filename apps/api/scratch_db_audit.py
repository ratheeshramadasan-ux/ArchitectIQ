"""Read-only database discovery script for ArchitectIQ Platform Integrity Audit."""

import json
from collections import defaultdict
from sqlalchemy import create_engine, text, inspect
from database import engine

def run_audit():
    with engine.connect() as conn:
        # 1. Tables and row counts
        tables_query = text("""
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
            ORDER BY table_name;
        """)
        table_rows = conn.execute(tables_query).fetchall()
        tables = [r[0] for r in table_rows]

        table_counts = {}
        for t in tables:
            try:
                cnt = conn.execute(text(f'SELECT COUNT(*) FROM "{t}";')).scalar()
                table_counts[t] = cnt
            except Exception as e:
                table_counts[t] = f"Error: {e}"

        # 2. Foreign keys
        fk_query = text("""
            SELECT
                tc.table_name,
                kcu.column_name,
                ccu.table_name AS foreign_table_name,
                ccu.column_name AS foreign_column_name,
                rc.update_rule,
                rc.delete_rule
            FROM information_schema.table_constraints AS tc
            JOIN information_schema.key_column_usage AS kcu
              ON tc.constraint_name = kcu.constraint_name
              AND tc.table_schema = kcu.table_schema
            JOIN information_schema.referential_constraints AS rc
              ON tc.constraint_name = rc.constraint_name
            JOIN information_schema.constraint_column_usage AS ccu
              ON ccu.constraint_name = tc.constraint_name
              AND ccu.table_schema = tc.table_schema
            WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'
            ORDER BY tc.table_name, kcu.column_name;
        """)
        fk_rows = conn.execute(fk_query).fetchall()
        fks_by_table = defaultdict(list)
        for r in fk_rows:
            fks_by_table[r[0]].append({
                "column": r[1],
                "foreign_table": r[2],
                "foreign_column": r[3],
                "on_update": r[4],
                "on_delete": r[5]
            })

        # 3. Hierarchy columns check: which tables have tenant_id, org_id, project_id, folder_id, environment_id
        columns_query = text("""
            SELECT table_name, column_name, data_type, is_nullable
            FROM information_schema.columns
            WHERE table_schema = 'public'
            ORDER BY table_name, ordinal_position;
        """)
        col_rows = conn.execute(columns_query).fetchall()
        table_columns = defaultdict(dict)
        for r in col_rows:
            table_columns[r[0]][r[1]] = {"type": r[2], "nullable": r[3]}

        hierarchy_keys = ["organization_id", "tenant_id", "environment_id", "folder_id", "project_id", "workflow_id", "version"]
        table_hierarchy_map = {}
        for t, cols in table_columns.items():
            table_hierarchy_map[t] = [k for k in hierarchy_keys if k in cols]

        # 4. Check Alembic migration version
        alembic_ver = None
        try:
            alembic_ver = conn.execute(text("SELECT version_num FROM alembic_version;")).fetchall()
            alembic_ver = [r[0] for r in alembic_ver]
        except Exception as e:
            alembic_ver = str(e)

        result = {
            "alembic_version": alembic_ver,
            "total_tables": len(tables),
            "table_counts": table_counts,
            "foreign_keys": dict(fks_by_table),
            "table_hierarchy_map": table_hierarchy_map,
            "table_columns": {t: list(cols.keys()) for t, cols in table_columns.items()}
        }

        with open("scratch_db_audit_out.json", "w") as f:
            json.dump(result, f, indent=2)

        print(f"Audited {len(tables)} tables. Alembic version: {alembic_ver}")
        print("Table summary:")
        for t, cnt in table_counts.items():
            h_keys = ", ".join(table_hierarchy_map.get(t, []))
            print(f"  {t}: {cnt} rows | Scope keys: [{h_keys}]")

if __name__ == "__main__":
    run_audit()
