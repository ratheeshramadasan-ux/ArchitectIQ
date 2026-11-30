from dotenv import load_dotenv
load_dotenv('apps/api/.env')
import os
from sqlalchemy import create_engine, text

db_url = os.environ.get('DATABASE_URL').replace('+asyncpg', '')
engine = create_engine(db_url)

with engine.begin() as conn:
    # 1. Update check constraints to support SENT_BACK and ON_HOLD and COMPLETED
    conn.execute(text("ALTER TABLE approval_tasks DROP CONSTRAINT IF EXISTS approval_tasks_status_check;"))
    conn.execute(text("""
        ALTER TABLE approval_tasks ADD CONSTRAINT approval_tasks_status_check
        CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'SENT_BACK', 'ON_HOLD', 'EXPIRED', 'CANCELLED', 'COMPLETED'));
    """))

    conn.execute(text("ALTER TABLE human_tasks DROP CONSTRAINT IF EXISTS ck_human_tasks_status;"))
    conn.execute(text("""
        ALTER TABLE human_tasks ADD CONSTRAINT ck_human_tasks_status
        CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'SENT_BACK', 'ON_HOLD', 'EXPIRED', 'CANCELLED', 'COMPLETED'));
    """))

    # Also relax required_role check if present, or expand it
    conn.execute(text("ALTER TABLE approval_tasks DROP CONSTRAINT IF EXISTS approval_tasks_required_role_check;"))
    conn.execute(text("""
        ALTER TABLE approval_tasks ADD CONSTRAINT approval_tasks_required_role_check
        CHECK (required_role IN ('OWNER', 'ADMIN', 'EDITOR', 'VIEWER', 'OPERATOR', 'DEVELOPER', 'CLAIMS_SUPERVISOR', 'MANAGER') OR length(required_role) > 0);
    """))

    # 2. Add columns to approval_tasks
    new_cols_approval = [
        ("task_type", "VARCHAR(50) DEFAULT 'APPROVAL'"),
        ("four_eyes_required", "BOOLEAN DEFAULT FALSE"),
        ("first_approver_id", "UUID REFERENCES users(id) ON DELETE SET NULL"),
        ("second_approver_id", "UUID REFERENCES users(id) ON DELETE SET NULL"),
        ("sla_duration_hours", "DOUBLE PRECISION DEFAULT 24.0"),
        ("target_completion_time", "TIMESTAMP WITH TIME ZONE"),
        ("sla_clock_paused", "BOOLEAN DEFAULT FALSE"),
        ("cumulative_paused_seconds", "INTEGER DEFAULT 0"),
        ("paused_at", "TIMESTAMP WITH TIME ZONE"),
        ("revision_number", "INTEGER DEFAULT 1"),
        ("parent_task_id", "UUID REFERENCES approval_tasks(id) ON DELETE SET NULL"),
        ("correction_instructions", "TEXT"),
    ]
    for col_name, col_type in new_cols_approval:
        conn.execute(text(f"ALTER TABLE approval_tasks ADD COLUMN IF NOT EXISTS {col_name} {col_type};"))

    # 3. Add columns to human_tasks
    new_cols_human = [
        ("task_type", "VARCHAR(50) DEFAULT 'APPROVAL'"),
        ("priority", "VARCHAR(20) DEFAULT 'MEDIUM'"),
        ("four_eyes_required", "BOOLEAN DEFAULT FALSE"),
        ("first_approver_id", "UUID REFERENCES users(id) ON DELETE SET NULL"),
        ("second_approver_id", "UUID REFERENCES users(id) ON DELETE SET NULL"),
        ("sla_duration_hours", "DOUBLE PRECISION DEFAULT 24.0"),
        ("target_completion_time", "TIMESTAMP WITH TIME ZONE"),
        ("sla_clock_paused", "BOOLEAN DEFAULT FALSE"),
        ("cumulative_paused_seconds", "INTEGER DEFAULT 0"),
        ("paused_at", "TIMESTAMP WITH TIME ZONE"),
        ("revision_number", "INTEGER DEFAULT 1"),
        ("parent_task_id", "UUID REFERENCES human_tasks(id) ON DELETE SET NULL"),
        ("correction_instructions", "TEXT"),
        ("assigned_user_id", "UUID REFERENCES users(id) ON DELETE SET NULL"),
    ]
    for col_name, col_type in new_cols_human:
        conn.execute(text(f"ALTER TABLE human_tasks ADD COLUMN IF NOT EXISTS {col_name} {col_type};"))

print("Database schema migration for Human Task Management Framework executed successfully!")
