"""ArchitectIQ V4.4 — Enterprise Scheduling & Assisted Cron Engine.

Provides durable schedule calculation, bidirectional assisted-to-cron synthesis,
natural language explanations, IANA timezone handling, DST transitions,
business calendar evaluation (holidays, weekdays, month-end, financial close),
blackout windows, and next-run previews without external dependencies.
"""
from __future__ import annotations

import re
from datetime import UTC, date, datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo


class CronFieldParser:
    """Parses a single cron field and evaluates if a value matches."""

    @staticmethod
    def parse_field(expr: str, min_val: int, max_val: int, dow: bool = False) -> set[int]:
        expr = expr.strip()
        if expr in ("*", "?"):
            return set(range(min_val, max_val + 1))

        # Handle step: */step or 1-5/step
        step = 1
        if "/" in expr:
            parts = expr.split("/")
            expr = parts[0]
            step = int(parts[1]) if len(parts) > 1 and parts[1].isdigit() else 1

        allowed = set()
        subparts = expr.split(",")
        for sub in subparts:
            sub = sub.strip()
            if not sub:
                continue
            if sub in ("*", "?"):
                allowed.update(range(min_val, max_val + 1, step))
            elif "-" in sub:
                start_str, end_str = sub.split("-", 1)
                start = int(start_str)
                end = int(end_str)
                allowed.update(range(start, end + 1, step))
            elif sub.isdigit():
                val = int(sub)
                if min_val <= val <= max_val:
                    allowed.add(val)

        if dow and 7 in allowed:
            allowed.add(0)  # Sunday alias (7 -> 0)

        return allowed


class ScheduleEngine:
    """Enterprise scheduling engine with assisted builder, cron synthesis, and business calendars."""

    SPECIAL_EXPRESSIONS: dict[str, str] = {
        "@yearly": "0 0 1 1 *",
        "@annually": "0 0 1 1 *",
        "@monthly": "0 0 1 * *",
        "@weekly": "0 0 * * 0",
        "@daily": "0 0 * * *",
        "@midnight": "0 0 * * *",
        "@hourly": "0 * * * *",
    }

    DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    DAY_ABBRS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"]

    @classmethod
    def validate_cron_expression(cls, expression: str) -> tuple[bool, str | None]:
        expr = expression.strip()
        if expr.startswith("@"):
            if expr.lower() in cls.SPECIAL_EXPRESSIONS:
                return True, None
            return False, f"Unknown cron macro: {expr}"

        parts = expr.split()
        if len(parts) != 5:
            return False, f"Invalid cron expression: expected 5 fields, got {len(parts)} ('{expr}')"

        try:
            m = CronFieldParser.parse_field(parts[0], 0, 59)
            h = CronFieldParser.parse_field(parts[1], 0, 23)
            dom = CronFieldParser.parse_field(parts[2], 1, 31)
            mon = CronFieldParser.parse_field(parts[3], 1, 12)
            dow = CronFieldParser.parse_field(parts[4], 0, 7, dow=True)

            if not m or not h or not dom or not mon or not dow:
                return False, "Cron expression resulted in an empty execution set."
            return True, None
        except Exception as ex:
            return False, f"Syntax error in cron expression: {str(ex)}"

    @classmethod
    def generate_cron_from_assisted(cls, assisted_config: dict[str, Any]) -> tuple[str, dict[str, Any]]:
        """Synthesizes a valid canonical 5-field cron expression and structured policy from assisted UI parameters."""
        pattern = assisted_config.get("pattern", "weekly")
        timezone = assisted_config.get("timezone", "America/Edmonton")
        hour = int(assisted_config.get("hour", 8))
        minute = int(assisted_config.get("minute", 0))

        # Check for multiple times
        times = assisted_config.get("times", [])
        if times and len(times) > 0:
            hours_set = sorted(list(set(int(t.get("hour", 8)) for t in times)))
            minutes_set = sorted(list(set(int(t.get("minute", 0)) for t in times)))
            h_str = ",".join(str(h) for h in hours_set)
            m_str = ",".join(str(m) for m in minutes_set)
        else:
            h_str = f"{hour:02d}" if assisted_config.get("pad_zero", False) else str(hour)
            m_str = f"{minute:02d}" if assisted_config.get("pad_zero", False) else str(minute)

        business_calendar_rules = dict(assisted_config.get("business_calendar_rules", {}))

        if pattern == "one_time":
            # For one-time, run on a specific date/time
            run_date_str = assisted_config.get("run_date")
            if run_date_str:
                try:
                    dt = datetime.fromisoformat(run_date_str)
                    return f"{dt.minute} {dt.hour} {dt.day} {dt.month} *", business_calendar_rules
                except Exception:
                    pass
            return f"{minute} {hour} * * *", business_calendar_rules

        elif pattern == "minutes":
            interval = max(1, int(assisted_config.get("interval_minutes", 15)))
            return f"*/{interval} * * * *", business_calendar_rules

        elif pattern == "hourly":
            interval = max(1, int(assisted_config.get("interval_hours", 1)))
            step = f"*/{interval}" if interval > 1 else "*"
            return f"{m_str} {step} * * *", business_calendar_rules

        elif pattern == "daily":
            return f"{m_str} {h_str} * * *", business_calendar_rules

        elif pattern == "weekly":
            # Days of week: 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat, 0=Sun (or 7)
            raw_days = assisted_config.get("days", [1, 2, 3, 4, 5])
            if not raw_days:
                raw_days = [1, 2, 3, 4, 5]
            # normalize and sort
            norm_days = sorted(list(set(int(d) for d in raw_days)))
            dow_str = ",".join(str(d) for d in norm_days)
            return f"{m_str} {h_str} * * {dow_str}", business_calendar_rules

        elif pattern == "monthly":
            m_type = assisted_config.get("monthly_type", "day_of_month")
            if m_type == "day_of_month":
                dom = int(assisted_config.get("day_of_month", 1))
                return f"{m_str} {h_str} {dom} * *", business_calendar_rules
            elif m_type == "first_business_day":
                business_calendar_rules["business_rule"] = "FIRST_BUSINESS_DAY"
                business_calendar_rules["exclude_weekends"] = True
                return f"{m_str} {h_str} 1-7 * *", business_calendar_rules
            elif m_type == "last_business_day":
                business_calendar_rules["business_rule"] = "LAST_BUSINESS_DAY"
                business_calendar_rules["exclude_weekends"] = True
                return f"{m_str} {h_str} 20-31 * *", business_calendar_rules
            elif m_type == "month_end":
                business_calendar_rules["business_rule"] = "MONTH_END"
                return f"{m_str} {h_str} 28-31 * *", business_calendar_rules
            else:
                return f"{m_str} {h_str} 1 * *", business_calendar_rules

        elif pattern == "financial":
            fin_type = assisted_config.get("financial_type", "quarter_end")
            business_calendar_rules["business_rule"] = fin_type.upper()
            return f"{m_str} {h_str} 20-31 3,6,9,12 *", business_calendar_rules

        return f"{m_str} {h_str} * * *", business_calendar_rules

    @classmethod
    def explain_schedule(
        cls,
        expression: str,
        timezone_str: str = "America/Edmonton",
        business_calendar_rules: dict[str, Any] | None = None,
        assisted_config: dict[str, Any] | None = None,
    ) -> str:
        """Generates an accurate, plain English explanation of the schedule."""
        b_rules = business_calendar_rules or {}
        b_rule = b_rules.get("business_rule")
        holidays_count = len(b_rules.get("holidays", []))

        # Check structured business rules first
        if b_rule == "FIRST_BUSINESS_DAY":
            explanation = f"First business day of each month at {assisted_config.get('hour', 8):02d}:{assisted_config.get('minute', 0):02d} ({timezone_str})"
        elif b_rule == "LAST_BUSINESS_DAY":
            explanation = f"Last business day of each month at {assisted_config.get('hour', 8):02d}:{assisted_config.get('minute', 0):02d} ({timezone_str})"
        elif b_rule == "MONTH_END":
            explanation = f"Last calendar day of each month at {assisted_config.get('hour', 8):02d}:{assisted_config.get('minute', 0):02d} ({timezone_str})"
        elif b_rule == "QUARTER_END":
            explanation = f"End of each financial quarter (Mar, Jun, Sep, Dec) at {assisted_config.get('hour', 8):02d}:{assisted_config.get('minute', 0):02d} ({timezone_str})"
        elif b_rule == "FISCAL_CLOSE":
            explanation = f"Fiscal period close at {assisted_config.get('hour', 8):02d}:{assisted_config.get('minute', 0):02d} ({timezone_str})"
        else:
            expr = cls.SPECIAL_EXPRESSIONS.get(expression.strip().lower(), expression.strip())
            parts = expr.split()
            if len(parts) == 5:
                m_part, h_part, dom_part, mon_part, dow_part = parts

                # Minutes interval
                if m_part.startswith("*/") and h_part == "*" and dom_part == "*" and mon_part == "*" and dow_part in ("*", "?"):
                    step = m_part[2:]
                    explanation = f"Every {step} minutes ({timezone_str})"
                # Hourly
                elif h_part.startswith("*/") and dom_part == "*" and mon_part == "*" and dow_part in ("*", "?"):
                    step = h_part[2:]
                    explanation = f"Every {step} hours at minute {m_part.zfill(2)} ({timezone_str})"
                elif h_part == "*" and dom_part == "*" and mon_part == "*" and dow_part in ("*", "?"):
                    explanation = f"Hourly at minute {m_part.zfill(2)} ({timezone_str})"
                # Weekly with selected days
                elif dow_part not in ("*", "?") and dom_part in ("*", "?"):
                    # Check for weekdays Mon-Fri
                    dow_list = [int(x) for x in re.split(r"[,|-]", dow_part) if x.isdigit()]
                    if set(dow_list) == {1, 2, 3, 4, 5} or dow_part in ("1-5", "1,2,3,4,5"):
                        day_desc = "selected weekday"
                    else:
                        abbrs = []
                        for d in dow_list:
                            idx = d % 7
                            abbrs.append(cls.DAY_ABBRS[idx])
                        day_desc = f"{', '.join(abbrs)}"

                    # Format time
                    h_formatted = f"{int(h_part):02d}" if h_part.isdigit() else h_part
                    m_formatted = f"{int(m_part):02d}" if m_part.isdigit() else m_part
                    explanation = f"Every {day_desc} at {h_formatted}:{m_formatted} ({timezone_str})"
                # Daily
                elif dom_part in ("*", "?") and mon_part == "*" and dow_part in ("*", "?"):
                    h_formatted = f"{int(h_part):02d}" if h_part.isdigit() else h_part
                    m_formatted = f"{int(m_part):02d}" if m_part.isdigit() else m_part
                    explanation = f"Daily at {h_formatted}:{m_formatted} ({timezone_str})"
                # Monthly
                elif dom_part not in ("*", "?") and mon_part == "*" and dow_part in ("*", "?"):
                    h_formatted = f"{int(h_part):02d}" if h_part.isdigit() else h_part
                    m_formatted = f"{int(m_part):02d}" if m_part.isdigit() else m_part
                    explanation = f"Monthly on day {dom_part} at {h_formatted}:{m_formatted} ({timezone_str})"
                else:
                    explanation = f"Runs according to '{expression}' in {timezone_str}"
            else:
                explanation = f"Runs on schedule in {timezone_str}"

        # Append holiday exclusion if active
        if b_rules.get("exclude_weekends") and "weekday" not in explanation.lower() and "business" not in explanation.lower():
            explanation += ", excluding weekends"

        if holidays_count > 0:
            explanation += f", excluding configured holidays ({holidays_count} active)"

        return explanation

    @classmethod
    def parse_cron_to_assisted(cls, expression: str) -> dict[str, Any]:
        """Converts a standard cron expression into assisted UI form state if representable."""
        expr = cls.SPECIAL_EXPRESSIONS.get(expression.strip().lower(), expression.strip())
        parts = expr.split()
        if len(parts) != 5:
            return {"is_representable": False, "raw_expression": expression}

        m_part, h_part, dom_part, mon_part, dow_part = parts

        try:
            # Minutes interval: */15 * * * *
            if m_part.startswith("*/") and h_part == "*" and dom_part == "*" and mon_part == "*" and dow_part in ("*", "?"):
                return {
                    "is_representable": True,
                    "pattern": "minutes",
                    "interval_minutes": int(m_part[2:]),
                    "hour": 8,
                    "minute": 0,
                    "days": [1, 2, 3, 4, 5],
                }

            # Hourly: 0 */2 * * * or 15 * * * *
            if h_part.startswith("*/") and dom_part == "*" and mon_part == "*" and dow_part in ("*", "?"):
                return {
                    "is_representable": True,
                    "pattern": "hourly",
                    "interval_hours": int(h_part[2:]),
                    "minute": int(m_part) if m_part.isdigit() else 0,
                    "hour": 8,
                    "days": [1, 2, 3, 4, 5],
                }

            # Daily: 0 8 * * *
            if m_part.isdigit() and h_part.isdigit() and dom_part in ("*", "?") and mon_part == "*" and dow_part in ("*", "?"):
                return {
                    "is_representable": True,
                    "pattern": "daily",
                    "hour": int(h_part),
                    "minute": int(m_part),
                    "days": [1, 2, 3, 4, 5],
                }

            # Weekly: 0 8 * * 1,2,3,4,5 or 0 8 * * 1-5
            if m_part.isdigit() and h_part.isdigit() and dom_part in ("*", "?") and mon_part == "*" and dow_part not in ("*", "?"):
                days = []
                if "-" in dow_part:
                    s, e = dow_part.split("-")
                    days = list(range(int(s), int(e) + 1))
                else:
                    days = [int(x) for x in dow_part.split(",") if x.isdigit()]

                return {
                    "is_representable": True,
                    "pattern": "weekly",
                    "hour": int(h_part),
                    "minute": int(m_part),
                    "days": days,
                }

            # Monthly: 0 8 1 * *
            if m_part.isdigit() and h_part.isdigit() and dom_part.isdigit() and mon_part == "*" and dow_part in ("*", "?"):
                return {
                    "is_representable": True,
                    "pattern": "monthly",
                    "monthly_type": "day_of_month",
                    "day_of_month": int(dom_part),
                    "hour": int(h_part),
                    "minute": int(m_part),
                    "days": [1, 2, 3, 4, 5],
                }

        except Exception:
            pass

        return {"is_representable": False, "raw_expression": expression}

    @staticmethod
    def _is_first_business_day(d: date, holidays: set[str]) -> bool:
        """Returns True if date d is the first non-weekend non-holiday day of the month."""
        if d.weekday() >= 5 or d.strftime("%Y-%m-%d") in holidays:
            return False
        for day in range(1, d.day):
            check = date(d.year, d.month, day)
            if check.weekday() < 5 and check.strftime("%Y-%m-%d") not in holidays:
                return False
        return True

    @staticmethod
    def _is_last_business_day(d: date, holidays: set[str]) -> bool:
        """Returns True if date d is the last non-weekend non-holiday day of the month."""
        if d.weekday() >= 5 or d.strftime("%Y-%m-%d") in holidays:
            return False
        curr = d + timedelta(days=1)
        while curr.month == d.month:
            if curr.weekday() < 5 and curr.strftime("%Y-%m-%d") not in holidays:
                return False
            curr += timedelta(days=1)
        return True

    @staticmethod
    def _is_month_end(d: date) -> bool:
        """Returns True if date d is the last calendar day of the month."""
        return (d + timedelta(days=1)).month != d.month

    @classmethod
    def get_next_occurrences(
        cls,
        expression: str,
        timezone_str: str = "America/Edmonton",
        start_time: datetime | None = None,
        end_time: datetime | None = None,
        count: int = 10,
        business_calendar_rules: dict[str, Any] | None = None,
        blackout_windows: list[dict[str, Any]] | None = None,
    ) -> list[dict[str, Any]]:
        """Calculates next N execution timestamps conforming to cron, timezone, business calendars, and blackout windows."""
        valid, err = cls.validate_cron_expression(expression)
        if not valid:
            raise ValueError(err or "Invalid cron expression")

        expr = cls.SPECIAL_EXPRESSIONS.get(expression.strip().lower(), expression.strip())
        parts = expr.split()
        valid_minutes = CronFieldParser.parse_field(parts[0], 0, 59)
        valid_hours = CronFieldParser.parse_field(parts[1], 0, 23)
        valid_dom = CronFieldParser.parse_field(parts[2], 1, 31)
        valid_months = CronFieldParser.parse_field(parts[3], 1, 12)
        valid_dow = CronFieldParser.parse_field(parts[4], 0, 7, dow=True)

        try:
            tz = ZoneInfo(timezone_str)
        except Exception:
            try:
                tz = ZoneInfo("America/Edmonton")
            except Exception:
                tz = ZoneInfo("UTC")

        base_time = start_time or datetime.now(UTC)
        curr = base_time.astimezone(tz)
        # Advance by 1 minute to avoid matching previous/current second
        curr = curr.replace(second=0, microsecond=0) + timedelta(minutes=1)

        occurrences: list[dict[str, Any]] = []
        max_iterations = 100000
        iterations = 0

        exclude_weekends = False
        holidays_set: set[str] = set()
        business_rule: str | None = None

        if business_calendar_rules:
            exclude_weekends = bool(business_calendar_rules.get("exclude_weekends", False))
            business_rule = business_calendar_rules.get("business_rule")
            for h in business_calendar_rules.get("holidays", []):
                holidays_set.add(str(h).strip())

        while len(occurrences) < count and iterations < max_iterations:
            iterations += 1

            # Check expiry / end date
            if end_time and curr.astimezone(UTC) > end_time.astimezone(UTC):
                break

            # Match month
            if curr.month not in valid_months:
                if curr.month == 12:
                    curr = curr.replace(year=curr.year + 1, month=1, day=1, hour=0, minute=0)
                else:
                    curr = curr.replace(month=curr.month + 1, day=1, hour=0, minute=0)
                continue

            # Match day of month & day of week
            cron_dow = curr.isoweekday() % 7  # 0 = Sunday, 1 = Monday, ..., 6 = Saturday
            if curr.day not in valid_dom or cron_dow not in valid_dow:
                curr = curr.replace(hour=0, minute=0) + timedelta(days=1)
                continue

            # Check business calendar rules: exclude weekends
            if exclude_weekends and cron_dow in (0, 6):
                curr = curr.replace(hour=0, minute=0) + timedelta(days=1)
                continue

            # Check holidays
            date_str = curr.strftime("%Y-%m-%d")
            if date_str in holidays_set:
                curr = curr.replace(hour=0, minute=0) + timedelta(days=1)
                continue

            # Check structured business calendar rules
            curr_date = curr.date()
            if business_rule == "FIRST_BUSINESS_DAY" and not cls._is_first_business_day(curr_date, holidays_set):
                curr = curr.replace(hour=0, minute=0) + timedelta(days=1)
                continue
            if business_rule == "LAST_BUSINESS_DAY" and not cls._is_last_business_day(curr_date, holidays_set):
                curr = curr.replace(hour=0, minute=0) + timedelta(days=1)
                continue
            if business_rule == "MONTH_END" and not cls._is_month_end(curr_date):
                curr = curr.replace(hour=0, minute=0) + timedelta(days=1)
                continue
            if business_rule == "QUARTER_END":
                if curr.month not in (3, 6, 9, 12) or not cls._is_month_end(curr_date):
                    curr = curr.replace(hour=0, minute=0) + timedelta(days=1)
                    continue

            # Match hour
            if curr.hour not in valid_hours:
                curr = curr.replace(minute=0) + timedelta(hours=1)
                continue

            # Match minute
            if curr.minute not in valid_minutes:
                curr = curr + timedelta(minutes=1)
                continue

            # Check blackout windows
            is_blacked_out = False
            if blackout_windows:
                for bw in blackout_windows:
                    bw_start = bw.get("start")
                    bw_end = bw.get("end")
                    if bw_start and bw_end:
                        try:
                            s_dt = datetime.fromisoformat(bw_start).astimezone(tz)
                            e_dt = datetime.fromisoformat(bw_end).astimezone(tz)
                            if s_dt <= curr <= e_dt:
                                is_blacked_out = True
                                break
                        except Exception:
                            pass

            if not is_blacked_out:
                dst_active = bool(curr.dst())
                tz_abbr = curr.strftime("%Z") or ("MDT" if dst_active else "MST")
                occurrences.append({
                    "timestamp_iso": curr.isoformat(),
                    "utc_iso": curr.astimezone(UTC).isoformat(),
                    "formatted_local": curr.strftime(f"%a, %b %d, %Y %I:%M %p {tz_abbr}"),
                    "day_of_week": curr.strftime("%A"),
                    "timezone": timezone_str,
                    "dst_active": dst_active,
                })

            curr = curr + timedelta(minutes=1)

        return occurrences

    @classmethod
    def evaluate_misfire(
        cls,
        scheduled_time: datetime,
        current_time: datetime,
        misfire_policy: str = "SKIP",
        max_catch_up_minutes: int = 60,
    ) -> bool:
        """Determines whether a delayed schedule occurrence should fire or be skipped."""
        diff = (current_time - scheduled_time).total_seconds()
        if diff <= 60:
            return True

        if misfire_policy == "FIRE_ONCE":
            return True
        if misfire_policy == "SKIP":
            return diff <= 300
        if misfire_policy == "CATCH_UP":
            return diff <= (max_catch_up_minutes * 60)
        return False
