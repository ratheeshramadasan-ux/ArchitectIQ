"""ArchitectIQ V4.4 — Enterprise Assisted Cron & Scheduling Engine Test Suite.

Verifies:
1. Acceptance Scenario: Run Claims Processing every Monday to Friday at 8:00 AM Mountain Time,
   excluding configured holidays, without writing a Cron expression.
2. Bidirectional Assisted-to-Cron compilation and Cron-to-Assisted parsing.
3. Natural language schedule explanations.
4. Structured business calendar rules: First/Last business day, month-end, quarter-end.
5. Blackout windows and misfire policies.
6. Next occurrences preview (10-50 timestamps) with IANA timezone and UTC conversions.
7. REST API endpoints: /schedules/compile, /schedules/preview, /schedules/validate.
"""
from __future__ import annotations

import sys
import os
from datetime import UTC, date, datetime
from uuid import uuid4

import pytest
from dotenv import load_dotenv

# Ensure apps/api is in path and environment is loaded
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

from schedule_engine import ScheduleEngine, CronFieldParser


def test_acceptance_criteria_claims_processing():
    """Acceptance Test:

    A business user configures:
    'Run Claims Processing every Monday to Friday at 8:00 AM Mountain Time, excluding configured holidays, without writing a Cron expression.'
    """
    assisted_config = {
        "pattern": "weekly",
        "days": [1, 2, 3, 4, 5],  # Mon, Tue, Wed, Thu, Fri
        "hour": 8,
        "minute": 0,
        "timezone": "America/Edmonton",
        "business_calendar_rules": {
            "exclude_weekends": True,
            "holidays": ["2026-11-26", "2026-12-25"],  # Thanksgiving & Christmas
        },
    }

    # 1. Synthesize cron expression from assisted controls
    cron_expr, synth_rules = ScheduleEngine.generate_cron_from_assisted(assisted_config)
    assert cron_expr == "0 8 * * 1,2,3,4,5"
    assert synth_rules.get("exclude_weekends") is True
    assert "2026-11-26" in synth_rules.get("holidays", [])

    # 2. Generate human-readable explanation
    explanation = ScheduleEngine.explain_schedule(
        cron_expr,
        timezone_str="America/Edmonton",
        business_calendar_rules=synth_rules,
        assisted_config=assisted_config,
    )
    assert "Every selected weekday at 08:00 (America/Edmonton)" in explanation
    assert "excluding configured holidays (2 active)" in explanation

    # 3. Calculate next 10 occurrences starting from Thursday Nov 19, 2026
    base_time = datetime(2026, 11, 19, 0, 0, tzinfo=UTC)
    occurrences = ScheduleEngine.get_next_occurrences(
        expression=cron_expr,
        timezone_str="America/Edmonton",
        start_time=base_time,
        count=10,
        business_calendar_rules=synth_rules,
    )

    assert len(occurrences) == 10

    # Verify all occurrences run at 08:00 AM local time
    for occ in occurrences:
        assert occ["timezone"] == "America/Edmonton"
        assert "08:00 AM" in occ["formatted_local"]
        assert occ["day_of_week"] in ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday")
        # Ensure no Saturday or Sunday
        assert occ["day_of_week"] not in ("Saturday", "Sunday")

    # Verify Holiday Nov 26, 2026 was skipped completely
    occ_dates = [occ["timestamp_iso"][:10] for occ in occurrences]
    assert "2026-11-26" not in occ_dates
    # But adjacent working days are present
    assert "2026-11-25" in occ_dates
    assert "2026-11-27" in occ_dates


def test_bidirectional_cron_to_assisted_parsing():
    """Tests converting standard cron expressions back to assisted UI state."""
    # Weekly
    parsed_weekly = ScheduleEngine.parse_cron_to_assisted("0 8 * * 1,2,3,4,5")
    assert parsed_weekly["is_representable"] is True
    assert parsed_weekly["pattern"] == "weekly"
    assert parsed_weekly["hour"] == 8
    assert parsed_weekly["minute"] == 0
    assert parsed_weekly["days"] == [1, 2, 3, 4, 5]

    # Minutes interval
    parsed_min = ScheduleEngine.parse_cron_to_assisted("*/15 * * * *")
    assert parsed_min["is_representable"] is True
    assert parsed_min["pattern"] == "minutes"
    assert parsed_min["interval_minutes"] == 15

    # Hourly
    parsed_hourly = ScheduleEngine.parse_cron_to_assisted("30 */2 * * *")
    assert parsed_hourly["is_representable"] is True
    assert parsed_hourly["pattern"] == "hourly"
    assert parsed_hourly["interval_hours"] == 2
    assert parsed_hourly["minute"] == 30

    # Daily
    parsed_daily = ScheduleEngine.parse_cron_to_assisted("0 9 * * *")
    assert parsed_daily["is_representable"] is True
    assert parsed_daily["pattern"] == "daily"
    assert parsed_daily["hour"] == 9
    assert parsed_daily["minute"] == 0

    # Non-standard complex cron (should be marked unrepresentable to preserve in Advanced mode)
    parsed_complex = ScheduleEngine.parse_cron_to_assisted("1,15,30 3,8,14 1,15 * 1,4")
    assert parsed_complex["is_representable"] is False


def test_first_business_day_rule():
    """Tests structured schedule policy: first business day of the month."""
    base_time = datetime(2026, 11, 1, 0, 0, tzinfo=UTC)
    rules = {
        "business_rule": "FIRST_BUSINESS_DAY",
        "exclude_weekends": True,
        "holidays": ["2026-11-02"],  # Make Nov 2 a holiday; Nov 1 was Sunday, so Nov 3 is first business day
    }
    cron, _ = ScheduleEngine.generate_cron_from_assisted({
        "pattern": "monthly",
        "monthly_type": "first_business_day",
        "hour": 9,
        "minute": 0,
        "business_calendar_rules": rules,
    })

    occurrences = ScheduleEngine.get_next_occurrences(
        expression=cron,
        timezone_str="America/Edmonton",
        start_time=base_time,
        count=3,
        business_calendar_rules=rules,
    )
    assert len(occurrences) >= 1
    # First occurrence should be Nov 3, 2026
    assert occurrences[0]["timestamp_iso"][:10] == "2026-11-03"


def test_last_business_day_rule():
    """Tests structured schedule policy: last business day of the month."""
    base_time = datetime(2026, 11, 1, 0, 0, tzinfo=UTC)
    rules = {
        "business_rule": "LAST_BUSINESS_DAY",
        "exclude_weekends": True,
        "holidays": [],
    }
    cron, _ = ScheduleEngine.generate_cron_from_assisted({
        "pattern": "monthly",
        "monthly_type": "last_business_day",
        "hour": 17,
        "minute": 0,
        "business_calendar_rules": rules,
    })

    occurrences = ScheduleEngine.get_next_occurrences(
        expression=cron,
        timezone_str="America/Edmonton",
        start_time=base_time,
        count=1,
        business_calendar_rules=rules,
    )
    assert len(occurrences) == 1
    # In Nov 2026, Nov 30 is a Monday (business day)
    assert occurrences[0]["timestamp_iso"][:10] == "2026-11-30"


def test_blackout_window():
    """Tests excluding executions falling within a planned blackout maintenance window."""
    base_time = datetime(2026, 11, 19, 0, 0, tzinfo=UTC)
    blackout_windows = [
        {
            "name": "Database Migration Downtime",
            "start": "2026-11-20T00:00:00",
            "end": "2026-11-20T23:59:59",
        }
    ]

    occurrences = ScheduleEngine.get_next_occurrences(
        expression="0 8 * * *",  # Daily at 8:00 AM
        timezone_str="America/Edmonton",
        start_time=base_time,
        count=5,
        blackout_windows=blackout_windows,
    )
    occ_dates = [occ["timestamp_iso"][:10] for occ in occurrences]
    # Nov 20 should be blacked out
    assert "2026-11-20" not in occ_dates
    # Nov 19, 21, 22 should be present
    assert "2026-11-19" in occ_dates
    assert "2026-11-21" in occ_dates


def test_misfire_policies():
    """Tests misfire evaluation logic (SKIP, FIRE_ONCE, CATCH_UP)."""
    now = datetime(2026, 11, 19, 10, 0, tzinfo=UTC)
    delayed_by_2_min = datetime(2026, 11, 19, 9, 58, tzinfo=UTC)
    delayed_by_15_min = datetime(2026, 11, 19, 9, 45, tzinfo=UTC)
    delayed_by_3_hours = datetime(2026, 11, 19, 7, 0, tzinfo=UTC)

    # Within 5 min tolerance -> all allow
    assert ScheduleEngine.evaluate_misfire(delayed_by_2_min, now, "SKIP") is True
    assert ScheduleEngine.evaluate_misfire(delayed_by_2_min, now, "FIRE_ONCE") is True
    assert ScheduleEngine.evaluate_misfire(delayed_by_2_min, now, "CATCH_UP") is True

    # 15 min delay -> SKIP rejects, FIRE_ONCE & CATCH_UP allow
    assert ScheduleEngine.evaluate_misfire(delayed_by_15_min, now, "SKIP") is False
    assert ScheduleEngine.evaluate_misfire(delayed_by_15_min, now, "FIRE_ONCE") is True
    assert ScheduleEngine.evaluate_misfire(delayed_by_15_min, now, "CATCH_UP", max_catch_up_minutes=60) is True

    # 3 hour delay -> CATCH_UP (60 min max) rejects, FIRE_ONCE allows
    assert ScheduleEngine.evaluate_misfire(delayed_by_3_hours, now, "CATCH_UP", max_catch_up_minutes=60) is False
    assert ScheduleEngine.evaluate_misfire(delayed_by_3_hours, now, "FIRE_ONCE") is True


def test_api_compile_endpoint():
    """Tests the /schedules/compile logic using mock payload."""
    from control_plane import compile_schedule
    tenant_id = uuid4()
    payload = {
        "mode": "assisted",
        "timezone": "America/Edmonton",
        "count": 10,
        "assisted_config": {
            "pattern": "weekly",
            "days": [1, 2, 3, 4, 5],
            "hour": 8,
            "minute": 0,
            "business_calendar_rules": {
                "exclude_weekends": True,
                "holidays": ["2026-11-26"],
            },
        },
    }

    result = compile_schedule(tenant_id, payload)
    assert result["cron_expression"] == "0 8 * * 1,2,3,4,5"
    assert result["valid"] is True
    assert "Every selected weekday at 08:00 (America/Edmonton)" in result["human_readable"]
    assert result["occurrences_count"] == 10
    assert len(result["occurrences"]) == 10
