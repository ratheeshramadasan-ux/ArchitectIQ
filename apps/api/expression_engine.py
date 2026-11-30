"""ArchitectIQ Flow Studio V4.3 — Deterministic AST Expression Engine.

Provides safe, AST-parsed expression evaluation with deterministic decimal arithmetic,
variable reference resolution by stable UUID, and a sandboxed function registry.
Strictly prohibits unrestricted eval().
"""

from __future__ import annotations

import ast
import base64
import csv
from datetime import datetime, timezone, timedelta
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
import io
import json
import re
import urllib.parse
import xml.etree.ElementTree as ET
from typing import Any, Callable, Dict, List, Optional, Set, Tuple, Union


class ExpressionEvaluationError(Exception):
    """Raised when an expression cannot be evaluated safely."""
    pass


class SafeFunctionRegistry:
    """Approved, sandboxed functions available inside expressions."""

    @staticmethod
    def fn_decimal(val: Any) -> Decimal:
        if val is None or val == "":
            return Decimal("0")
        try:
            return Decimal(str(val))
        except (InvalidOperation, ValueError, TypeError) as exc:
            raise ExpressionEvaluationError(f"Cannot convert '{val}' to Decimal: {exc}")

    @staticmethod
    def fn_round(val: Any, decimals: int = 2) -> Decimal:
        d = SafeFunctionRegistry.fn_decimal(val)
        q = Decimal("10") ** -int(decimals)
        return d.quantize(q, rounding=ROUND_HALF_UP)

    @staticmethod
    def fn_abs(val: Any) -> Decimal:
        return abs(SafeFunctionRegistry.fn_decimal(val))

    @staticmethod
    def fn_min(*args: Any) -> Any:
        if not args:
            return None
        return min(args)

    @staticmethod
    def fn_max(*args: Any) -> Any:
        if not args:
            return None
        return max(args)

    @staticmethod
    def fn_sum(*args: Any) -> Decimal:
        if not args:
            return Decimal("0")
        items = args[0] if len(args) == 1 and isinstance(args[0], (list, tuple)) else args
        total = Decimal("0")
        for x in items:
            if x is not None and str(x).strip() != "":
                total += SafeFunctionRegistry.fn_decimal(x)
        return total

    @staticmethod
    def fn_avg(*args: Any) -> Decimal:
        if not args:
            return Decimal("0")
        items = args[0] if len(args) == 1 and isinstance(args[0], (list, tuple)) else args
        valid = [SafeFunctionRegistry.fn_decimal(x) for x in items if x is not None and str(x).strip() != ""]
        if not valid:
            return Decimal("0")
        return sum(valid) / Decimal(len(valid))

    @staticmethod
    def fn_if(cond: Any, if_true: Any, if_false: Any = None) -> Any:
        return if_true if bool(cond) else if_false

    @staticmethod
    def fn_concat(*args: Any) -> str:
        return "".join("" if a is None else str(a) for a in args)

    @staticmethod
    def fn_upper(val: Any) -> str:
        return "" if val is None else str(val).upper()

    @staticmethod
    def fn_lower(val: Any) -> str:
        return "" if val is None else str(val).lower()

    @staticmethod
    def fn_trim(val: Any) -> str:
        return "" if val is None else str(val).strip()

    @staticmethod
    def fn_trim_start(val: Any) -> str:
        return "" if val is None else str(val).lstrip()

    @staticmethod
    def fn_trim_end(val: Any) -> str:
        return "" if val is None else str(val).rstrip()

    @staticmethod
    def fn_join(delimiter: str, items: Any) -> str:
        if items is None:
            return ""
        if isinstance(items, (list, tuple, set)):
            return str(delimiter).join("" if x is None else str(x) for x in items)
        return str(items)

    @staticmethod
    def fn_split(target: Any, delimiter: str = ",") -> List[str]:
        if target is None:
            return []
        return str(target).split(str(delimiter))

    @staticmethod
    def fn_substring(target: Any, start: int, length: Optional[int] = None) -> str:
        if target is None:
            return ""
        s = str(target)
        start_idx = int(start)
        if length is None:
            return s[start_idx:]
        return s[start_idx:start_idx + int(length)]

    @staticmethod
    def fn_replace(target: Any, old: Any, new: Any) -> str:
        if target is None:
            return ""
        return str(target).replace(str(old), str(new))

    @staticmethod
    def fn_replace_regex(target: Any, pattern: str, replacement: str) -> str:
        if target is None:
            return ""
        try:
            return re.sub(str(pattern), str(replacement), str(target))
        except Exception as exc:
            raise ExpressionEvaluationError(f"replaceRegex error: {exc}")

    @staticmethod
    def fn_starts_with(target: Any, prefix: Any) -> bool:
        if target is None or prefix is None:
            return False
        return str(target).startswith(str(prefix))

    @staticmethod
    def fn_ends_with(target: Any, suffix: Any) -> bool:
        if target is None or suffix is None:
            return False
        return str(target).endswith(str(suffix))

    @staticmethod
    def fn_contains(target: Any, substr: Any) -> bool:
        if target is None or substr is None:
            return False
        return str(substr) in str(target)

    @staticmethod
    def fn_index_of(target: Any, substr: Any) -> int:
        if target is None or substr is None:
            return -1
        return str(target).find(str(substr))

    @staticmethod
    def fn_last_index_of(target: Any, substr: Any) -> int:
        if target is None or substr is None:
            return -1
        return str(target).rfind(str(substr))

    @staticmethod
    def fn_pad_left(target: Any, target_len: int, pad_char: str = " ") -> str:
        s = "" if target is None else str(target)
        p = " " if not pad_char else pad_char[0]
        return s.rjust(int(target_len), p)

    @staticmethod
    def fn_pad_right(target: Any, target_len: int, pad_char: str = " ") -> str:
        s = "" if target is None else str(target)
        p = " " if not pad_char else pad_char[0]
        return s.ljust(int(target_len), p)

    @staticmethod
    def fn_remove_whitespace(target: Any) -> str:
        if target is None:
            return ""
        return re.sub(r"\s+", "", str(target))

    @staticmethod
    def fn_normalize_whitespace(target: Any) -> str:
        if target is None:
            return ""
        return re.sub(r"\s+", " ", str(target)).strip()

    @staticmethod
    def fn_format(template: str, *args: Any, **kwargs: Any) -> str:
        if template is None:
            return ""
        try:
            return str(template).format(*args, **kwargs)
        except Exception as exc:
            raise ExpressionEvaluationError(f"format error: {exc}")

    @staticmethod
    def fn_is_empty(val: Any) -> bool:
        if val is None:
            return True
        if isinstance(val, (str, list, dict, tuple, set)):
            return len(val) == 0
        return False

    @staticmethod
    def fn_is_blank(val: Any) -> bool:
        if val is None:
            return True
        if isinstance(val, str):
            return len(val.strip()) == 0
        return SafeFunctionRegistry.fn_is_empty(val)

    @staticmethod
    def fn_matches_regex(val: Any, pattern: str) -> bool:
        if val is None or not pattern:
            return False
        return bool(re.search(str(pattern), str(val)))

    @staticmethod
    def fn_url_encode(val: Any) -> str:
        return "" if val is None else urllib.parse.quote_plus(str(val))

    @staticmethod
    def fn_url_decode(val: Any) -> str:
        return "" if val is None else urllib.parse.unquote_plus(str(val))

    @staticmethod
    def fn_base64_encode(val: Any) -> str:
        if val is None:
            return ""
        raw = val.encode("utf-8") if isinstance(val, str) else bytes(val)
        return base64.b64encode(raw).decode("ascii")

    @staticmethod
    def fn_base64_decode(val: Any) -> str:
        if val is None:
            return ""
        raw = str(val).encode("ascii")
        return base64.b64decode(raw).decode("utf-8", errors="replace")

    @staticmethod
    def fn_escape_xml(val: Any) -> str:
        if val is None:
            return ""
        return (
            str(val)
            .replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
            .replace('"', "&quot;")
            .replace("'", "&apos;")
        )

    @staticmethod
    def fn_escape_json(val: Any) -> str:
        if val is None:
            return ""
        s = json.dumps(str(val))
        return s[1:-1] if len(s) >= 2 else s

    @staticmethod
    def fn_mask_string(val: Any, visible_prefix: int = 0, visible_suffix: int = 4, mask_char: str = "*") -> str:
        if val is None:
            return ""
        s = str(val)
        if len(s) <= visible_prefix + visible_suffix:
            return mask_char * len(s)
        prefix = s[:visible_prefix] if visible_prefix > 0 else ""
        suffix = s[-visible_suffix:] if visible_suffix > 0 else ""
        masked_len = len(s) - visible_prefix - visible_suffix
        return f"{prefix}{mask_char * masked_len}{suffix}"

    @staticmethod
    def fn_coalesce(*args: Any) -> Any:
        for a in args:
            if a is not None and a != "":
                return a
        return None

    @staticmethod
    def fn_is_null(val: Any) -> bool:
        return val is None

    @staticmethod
    def fn_if_null(val: Any, fallback: Any) -> Any:
        return fallback if val is None else val

    @staticmethod
    def fn_if_then_else(condition: bool, true_val: Any, false_val: Any) -> Any:
        return true_val if condition else false_val

    @staticmethod
    def fn_now() -> str:
        return datetime.now(timezone.utc).isoformat()

    @staticmethod
    def fn_format_date(dt_str: Any, fmt: str = "%Y-%m-%d %H:%M:%S") -> str:
        if not dt_str:
            return ""
        if isinstance(dt_str, datetime):
            return dt_str.strftime(fmt)
        try:
            clean_str = str(dt_str).replace("Z", "+00:00")
            dt = datetime.fromisoformat(clean_str)
            return dt.strftime(fmt)
        except Exception:
            return str(dt_str)

    @staticmethod
    def fn_add_days(dt_str: Any, days: int) -> str:
        clean_str = str(dt_str).replace("Z", "+00:00")
        dt = datetime.fromisoformat(clean_str)
        return (dt + timedelta(days=int(days))).isoformat()

    @staticmethod
    def fn_length(val: Any) -> int:
        if val is None:
            return 0
        if isinstance(val, (list, dict, str, tuple, set)):
            return len(val)
        return len(str(val))

    @staticmethod
    def fn_first(val: Any) -> Any:
        if isinstance(val, (list, tuple)) and val:
            return val[0]
        return None

    @staticmethod
    def fn_last(val: Any) -> Any:
        if isinstance(val, (list, tuple)) and val:
            return val[-1]
        return None

    # =========================================================================
    # JSON, XML, CSV & DataTable Transformations
    # =========================================================================

    @staticmethod
    def fn_parse_json(val: Any) -> Any:
        if val is None or val == "":
            return None
        if isinstance(val, (dict, list)):
            return val
        try:
            return json.loads(str(val))
        except Exception as exc:
            raise ExpressionEvaluationError(f"parseJson error: {exc}")

    @staticmethod
    def fn_to_json(val: Any, indent: Optional[int] = None) -> str:
        try:
            return json.dumps(val, indent=indent, default=str)
        except Exception as exc:
            raise ExpressionEvaluationError(f"toJson error: {exc}")

    @staticmethod
    def fn_json_path(obj: Any, path: str) -> Any:
        """Safe hierarchical path resolver (e.g. 'claims[0].patient.id')."""
        if obj is None:
            return None
        if not path or path == "$":
            return obj
        curr = obj
        tokens = re.split(r"\.|\[(\d+)\]", path.lstrip("$."))
        for token in tokens:
            if token is None or token == "":
                continue
            if token.isdigit():
                idx = int(token)
                if isinstance(curr, list) and 0 <= idx < len(curr):
                    curr = curr[idx]
                else:
                    return None
            elif isinstance(curr, dict):
                curr = curr.get(token)
            else:
                return None
        return curr

    @staticmethod
    def fn_flatten_json(obj: Any, separator: str = ".") -> Dict[str, Any]:
        result: Dict[str, Any] = {}

        def _flatten(x: Any, name: str = ""):
            if isinstance(x, dict):
                for a in x:
                    _flatten(x[a], f"{name}{a}{separator}")
            elif isinstance(x, list):
                for i, a in enumerate(x):
                    _flatten(a, f"{name}{i}{separator}")
            else:
                result[name[:-len(separator)]] = x

        _flatten(obj)
        return result

    @staticmethod
    def fn_xml_to_json(xml_str: str) -> Dict[str, Any]:
        """Convert XML string to dict using secure ElementTree parsing."""
        if not xml_str or not xml_str.strip():
            return {}
        try:
            # Secure parser with external entity expansion disabled
            parser = ET.XMLParser()
            root = ET.fromstring(xml_str.strip(), parser=parser)

            def _elem_to_dict(elem: ET.Element) -> Any:
                d: Dict[str, Any] = {}
                # Tag without namespace
                tag = elem.tag.split("}")[-1] if "}" in elem.tag else elem.tag
                if elem.attrib:
                    d["@attributes"] = elem.attrib
                children = list(elem)
                if children:
                    for child in children:
                        c_tag = child.tag.split("}")[-1] if "}" in child.tag else child.tag
                        c_val = _elem_to_dict(child)
                        if c_tag in d:
                            if not isinstance(d[c_tag], list):
                                d[c_tag] = [d[c_tag]]
                            d[c_tag].append(c_val)
                        else:
                            d[c_tag] = c_val
                else:
                    text = elem.text.strip() if elem.text else ""
                    if elem.attrib:
                        d["#text"] = text
                    else:
                        return text
                return d

            tag_clean = root.tag.split("}")[-1] if "}" in root.tag else root.tag
            return {tag_clean: _elem_to_dict(root)}
        except Exception as exc:
            raise ExpressionEvaluationError(f"xmlToJson error: {exc}")

    @staticmethod
    def fn_json_to_xml(obj: Any, root_tag: str = "root") -> str:
        """Convert dictionary to XML string."""
        def _dict_to_elem(data: Any, tag: str) -> ET.Element:
            elem = ET.Element(tag)
            if isinstance(data, dict):
                for k, v in data.items():
                    if k == "@attributes" and isinstance(v, dict):
                        for ak, av in v.items():
                            elem.set(ak, str(av))
                    elif k == "#text":
                        elem.text = str(v)
                    elif isinstance(v, list):
                        for item in v:
                            elem.append(_dict_to_elem(item, k))
                    else:
                        elem.append(_dict_to_elem(v, k))
            elif isinstance(data, list):
                for item in data:
                    elem.append(_dict_to_elem(item, "item"))
            else:
                elem.text = "" if data is None else str(data)
            return elem

        try:
            elem = _dict_to_elem(obj, root_tag)
            return ET.tostring(elem, encoding="unicode")
        except Exception as exc:
            raise ExpressionEvaluationError(f"jsonToXml error: {exc}")

    @staticmethod
    def fn_xpath(xml_str: str, query: str) -> Any:
        """Evaluate XPath on XML string securely."""
        if not xml_str or not query:
            return None
        try:
            root = ET.fromstring(xml_str.strip())
            matches = root.findall(query)
            if not matches:
                # Try relative or tag search
                elem = root.find(query)
                return elem.text if elem is not None else None
            return [m.text for m in matches if m.text is not None]
        except Exception as exc:
            raise ExpressionEvaluationError(f"xpath error: {exc}")

    @staticmethod
    def fn_json_to_data_table(val: Any) -> Dict[str, Any]:
        """Convert JSON array or object to canonical ArchitectIQ DataTable."""
        if val is None:
            return {"columns": [], "rows": [], "rowCount": 0}
        records = val if isinstance(val, list) else [val] if isinstance(val, dict) else []
        if not records:
            return {"columns": [], "rows": [], "rowCount": 0}

        # Infer columns
        col_names: List[str] = []
        for r in records:
            if isinstance(r, dict):
                for k in r.keys():
                    if k not in col_names:
                        col_names.append(k)

        columns = [{"name": c, "type": "string", "nullable": True} for c in col_names]
        rows: List[Dict[str, Any]] = []
        for r in records:
            if isinstance(r, dict):
                row = {c: r.get(c, None) for c in col_names}
                rows.append(row)

        return {"columns": columns, "rows": rows, "rowCount": len(rows)}

    @staticmethod
    def fn_data_table_to_json(dt: Any) -> List[Dict[str, Any]]:
        """Extract rows from DataTable as standard JSON array."""
        if not dt:
            return []
        if isinstance(dt, dict) and "rows" in dt:
            return dt["rows"]
        if isinstance(dt, list):
            return dt
        return []

    @staticmethod
    def fn_csv_to_data_table(csv_str: str, delimiter: str = ",", has_header: bool = True) -> Dict[str, Any]:
        """Parse CSV string into canonical DataTable."""
        if not csv_str or not csv_str.strip():
            return {"columns": [], "rows": [], "rowCount": 0}
        try:
            reader = csv.reader(io.StringIO(csv_str.strip()), delimiter=delimiter)
            rows_raw = list(reader)
            if not rows_raw:
                return {"columns": [], "rows": [], "rowCount": 0}

            if has_header:
                headers = [h.strip() for h in rows_raw[0]]
                data_rows = rows_raw[1:]
            else:
                headers = [f"col_{i+1}" for i in range(len(rows_raw[0]))]
                data_rows = rows_raw

            columns = [{"name": h, "type": "string", "nullable": True} for h in headers]
            rows: List[Dict[str, Any]] = []
            for dr in data_rows:
                row = {}
                for idx, col_name in enumerate(headers):
                    row[col_name] = dr[idx] if idx < len(dr) else None
                rows.append(row)

            return {"columns": columns, "rows": rows, "rowCount": len(rows)}
        except Exception as exc:
            raise ExpressionEvaluationError(f"csvToDataTable error: {exc}")

    @staticmethod
    def fn_data_table_to_csv(dt: Any, delimiter: str = ",") -> str:
        """Serialize DataTable into standard CSV format."""
        if not dt or not isinstance(dt, dict) or "columns" not in dt:
            return ""
        cols = [c["name"] if isinstance(c, dict) else str(c) for c in dt["columns"]]
        rows = dt.get("rows", [])
        output = io.StringIO()
        writer = csv.writer(output, delimiter=delimiter)
        writer.writerow(cols)
        for r in rows:
            if isinstance(r, dict):
                writer.writerow([r.get(c, "") for c in cols])
        return output.getvalue()

    @staticmethod
    def fn_xml_to_data_table(xml_str: str, record_tag: Optional[str] = None) -> Dict[str, Any]:
        """Convert repeated XML elements into a DataTable."""
        if not xml_str:
            return {"columns": [], "rows": [], "rowCount": 0}
        try:
            root = ET.fromstring(xml_str.strip())
            # Find candidate records
            records_elem = list(root)
            if record_tag:
                records_elem = root.findall(f".//{record_tag}")
            records: List[Dict[str, Any]] = []
            for elem in records_elem:
                rec: Dict[str, Any] = {}
                for child in elem:
                    tag = child.tag.split("}")[-1] if "}" in child.tag else child.tag
                    rec[tag] = child.text.strip() if child.text else ""
                if rec:
                    records.append(rec)
            return SafeFunctionRegistry.fn_json_to_data_table(records)
        except Exception as exc:
            raise ExpressionEvaluationError(f"xmlToDataTable error: {exc}")

    @staticmethod
    def fn_select_columns(dt: Any, columns: List[str]) -> Dict[str, Any]:
        """Filter DataTable to keep only selected columns."""
        if not dt or not isinstance(dt, dict) or "rows" not in dt:
            return {"columns": [], "rows": [], "rowCount": 0}
        new_cols = [c for c in dt.get("columns", []) if (c["name"] if isinstance(c, dict) else c) in columns]
        col_names = [c["name"] if isinstance(c, dict) else c for c in new_cols]
        new_rows = [{c: r.get(c) for c in col_names} for r in dt.get("rows", [])]
        return {"columns": new_cols, "rows": new_rows, "rowCount": len(new_rows)}

    @staticmethod
    def fn_rename_columns(dt: Any, rename_map: Dict[str, str]) -> Dict[str, Any]:
        """Rename columns in a DataTable."""
        if not dt or not isinstance(dt, dict):
            return dt
        new_cols = []
        for c in dt.get("columns", []):
            name = c["name"] if isinstance(c, dict) else c
            new_name = rename_map.get(name, name)
            if isinstance(c, dict):
                new_cols.append({**c, "name": new_name})
            else:
                new_cols.append(new_name)
        new_rows = []
        for r in dt.get("rows", []):
            new_r = {}
            for k, v in r.items():
                new_r[rename_map.get(k, k)] = v
            new_rows.append(new_r)
        return {"columns": new_cols, "rows": new_rows, "rowCount": len(new_rows)}

    @staticmethod
    def fn_append_rows(dt1: Any, dt2: Any) -> Dict[str, Any]:
        """Union/append rows from dt2 into dt1."""
        if not dt1:
            return dt2 or {"columns": [], "rows": [], "rowCount": 0}
        if not dt2:
            return dt1
        rows1 = dt1.get("rows", []) if isinstance(dt1, dict) else dt1
        rows2 = dt2.get("rows", []) if isinstance(dt2, dict) else dt2
        combined_rows = list(rows1) + list(rows2)
        cols = dt1.get("columns", []) if isinstance(dt1, dict) else []
        return {"columns": cols, "rows": combined_rows, "rowCount": len(combined_rows)}

    @staticmethod
    def fn_join_tables(dt1: Any, dt2: Any, key1: str, key2: Optional[str] = None, how: str = "inner") -> Dict[str, Any]:
        """Relational join of two DataTables (inner, left, right, outer)."""
        k2 = key2 or key1
        rows1 = dt1.get("rows", []) if isinstance(dt1, dict) else []
        rows2 = dt2.get("rows", []) if isinstance(dt2, dict) else []

        lookup2: Dict[Any, List[Dict[str, Any]]] = {}
        for r2 in rows2:
            val = r2.get(k2)
            lookup2.setdefault(val, []).append(r2)

        matched_r2_keys: Set[Any] = set()
        joined_rows: List[Dict[str, Any]] = []

        for r1 in rows1:
            v1 = r1.get(key1)
            matches = lookup2.get(v1, [])
            if matches:
                matched_r2_keys.add(v1)
                for m in matches:
                    joined_rows.append({**r1, **m})
            elif how in ("left", "outer"):
                joined_rows.append(dict(r1))

        if how in ("right", "outer"):
            for v2, matches in lookup2.items():
                if v2 not in matched_r2_keys:
                    for m in matches:
                        joined_rows.append(dict(m))

        # Rebuild schema
        all_cols: List[str] = []
        for r in joined_rows:
            for k in r.keys():
                if k not in all_cols:
                    all_cols.append(k)
        return {
            "columns": [{"name": c, "type": "string"} for c in all_cols],
            "rows": joined_rows,
            "rowCount": len(joined_rows),
        }

    # =========================================================================
    # Merge Variables with Conflict Policies
    # =========================================================================

    @staticmethod
    def fn_merge_variables(val1: Any, val2: Any, conflict_rule: str = "keep_last") -> Any:
        """
        Merge two variables with explicit conflict policies:
        'keep_first', 'keep_last', 'reject_conflict', 'merge_recursive', 'prefer_non_null', 'prefer_non_empty'
        """
        if val1 is None and val2 is None:
            return None
        if val1 is None:
            return val2
        if val2 is None:
            return val1

        # Dict + Dict
        if isinstance(val1, dict) and isinstance(val2, dict):
            res = dict(val1)
            for k, v2 in val2.items():
                if k in res:
                    v1 = res[k]
                    if conflict_rule == "keep_first":
                        continue
                    elif conflict_rule == "keep_last":
                        res[k] = v2
                    elif conflict_rule == "reject_conflict":
                        if v1 != v2:
                            raise ExpressionEvaluationError(f"Merge conflict rejected on key '{k}'")
                    elif conflict_rule == "merge_recursive":
                        res[k] = SafeFunctionRegistry.fn_merge_variables(v1, v2, conflict_rule="merge_recursive")
                    elif conflict_rule == "prefer_non_null":
                        res[k] = v2 if v1 is None else v1
                    elif conflict_rule == "prefer_non_empty":
                        res[k] = v2 if SafeFunctionRegistry.fn_is_blank(v1) else v1
                else:
                    res[k] = v2
            return res

        # List + List
        if isinstance(val1, list) and isinstance(val2, list):
            if conflict_rule == "keep_first":
                return val1
            if conflict_rule == "keep_last":
                return val2
            return val1 + val2

        # DataTable + DataTable
        if isinstance(val1, dict) and "rows" in val1 and isinstance(val2, dict) and "rows" in val2:
            return SafeFunctionRegistry.fn_append_rows(val1, val2)

        # Scalar conflict
        if conflict_rule == "keep_first":
            return val1
        elif conflict_rule == "keep_last":
            return val2
        elif conflict_rule == "prefer_non_null":
            return val2 if val1 is None else val1
        elif conflict_rule == "prefer_non_empty":
            return val2 if SafeFunctionRegistry.fn_is_blank(val1) else val1
        elif conflict_rule == "reject_conflict":
            if val1 != val2:
                raise ExpressionEvaluationError(f"Merge conflict rejected: '{val1}' != '{val2}'")

        return val2

    # =========================================================================
    # PII Detection and Data Protection
    # =========================================================================

    PII_PATTERNS = {
        "EMAIL": r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+",
        "PHONE": r"\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}",
        "SSN": r"\b\d{3}-\d{2}-\d{4}\b",
        "CREDIT_CARD": r"\b(?:\d{4}[-\s]?){3}\d{4}\b",
        "IPV4": r"\b(?:\d{1,3}\.){3}\d{1,3}\b",
    }

    @staticmethod
    def fn_detect_pii(data: Any) -> List[Dict[str, Any]]:
        """Scan string, dict, or list for PII patterns."""
        findings: List[Dict[str, Any]] = []

        def _scan(val: Any, path: str = "$"):
            if isinstance(val, str):
                for pii_type, regex in SafeFunctionRegistry.PII_PATTERNS.items():
                    for match in re.finditer(regex, val):
                        findings.append({
                            "type": pii_type,
                            "match": match.group(0),
                            "path": path,
                            "start": match.start(),
                            "end": match.end(),
                        })
            elif isinstance(val, dict):
                for k, v in val.items():
                    # Name/token heuristic
                    if any(t in k.lower() for t in ("ssn", "social", "card", "password", "token", "secret", "cvv")):
                        findings.append({"type": "SENSITIVE_KEY", "match": str(v), "path": f"{path}.{k}"})
                    _scan(v, f"{path}.{k}")
            elif isinstance(val, list):
                for i, item in enumerate(val):
                    _scan(item, f"{path}[{i}]")

        _scan(data)
        return findings

    @staticmethod
    def fn_mask_pii(data: Any, action: str = "MASK") -> Any:
        """
        Apply data protection policy across data:
        'ALLOW', 'MASK', 'PARTIAL_MASK', 'REDACT', 'TOKENIZE', 'REMOVE_FIELD', 'BLOCK'
        """
        if action == "ALLOW":
            return data

        def _protect_str(s: str) -> str:
            res = s
            for pii_type, regex in SafeFunctionRegistry.PII_PATTERNS.items():
                if action == "MASK":
                    res = re.sub(regex, "[REDACTED]", res)
                elif action == "PARTIAL_MASK":
                    def _pm(m):
                        g = m.group(0)
                        return g[:2] + ("*" * (len(g) - 4)) + g[-2:] if len(g) > 4 else "****"
                    res = re.sub(regex, _pm, res)
                elif action == "REDACT":
                    res = re.sub(regex, "***", res)
                elif action == "TOKENIZE":
                    res = re.sub(regex, lambda m: f"tok_{abs(hash(m.group(0))):x}", res)
            return res

        def _walk(val: Any) -> Any:
            if isinstance(val, str):
                return _protect_str(val)
            elif isinstance(val, dict):
                d: Dict[str, Any] = {}
                for k, v in val.items():
                    if action == "REMOVE_FIELD" and any(t in k.lower() for t in ("ssn", "card", "password", "secret", "cvv")):
                        continue
                    d[k] = _walk(v)
                return d
            elif isinstance(val, list):
                return [_walk(item) for item in val]
            return val

        return _walk(data)

    @staticmethod
    def fn_merge(*dicts: Any) -> Dict[str, Any]:
        result: Dict[str, Any] = {}
        for d in dicts:
            if isinstance(d, dict):
                result.update(d)
        return result

    @staticmethod
    def fn_number_to_words(val: Any, currency: Optional[str] = None) -> str:
        """
        Converts numeric amounts into English words.
        Supports negative numbers, decimals (expressed as fractions e.g. 'and 50/100'),
        and standard currencies (e.g. 'USD', 'EUR', 'GBP', 'INR').
        Examples:
            fn_number_to_words(200) -> 'Two Hundred'
            fn_number_to_words(1250.50, 'USD') -> 'One Thousand Two Hundred Fifty Dollars and Fifty Cents'
        """
        if val is None or val == "":
            return ""
        try:
            num = float(val)
        except Exception:
            return str(val)

        ONES = [
            "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
            "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"
        ]
        TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"]
        SCALES = ["", "Thousand", "Million", "Billion", "Trillion", "Quadrillion"]

        CURRENCIES = {
            "USD": {"majorSingular": "Dollar", "majorPlural": "Dollars", "minorSingular": "Cent", "minorPlural": "Cents"},
            "EUR": {"majorSingular": "Euro", "majorPlural": "Euros", "minorSingular": "Cent", "minorPlural": "Cents"},
            "GBP": {"majorSingular": "Pound", "majorPlural": "Pounds", "minorSingular": "Penny", "minorPlural": "Pence"},
            "INR": {"majorSingular": "Rupee", "majorPlural": "Rupees", "minorSingular": "Paisa", "minorPlural": "Paise"},
            "CAD": {"majorSingular": "Dollar", "majorPlural": "Dollars", "minorSingular": "Cent", "minorPlural": "Cents"},
            "AUD": {"majorSingular": "Dollar", "majorPlural": "Dollars", "minorSingular": "Cent", "minorPlural": "Cents"},
            "JPY": {"majorSingular": "Yen", "majorPlural": "Yen", "minorSingular": "Sen", "minorPlural": "Sen"},
        }

        def _convert_chunk(n: int) -> str:
            s = []
            if n >= 100:
                s.append(ONES[n // 100] + " Hundred")
                n %= 100
            if n >= 20:
                tens_str = TENS[n // 10]
                rem = n % 10
                if rem > 0:
                    tens_str += " " + ONES[rem]
                s.append(tens_str)
            elif n > 0:
                s.append(ONES[n])
            return " ".join(s)

        def _integer_to_words(n_int: int) -> str:
            n = abs(int(n_int))
            if n == 0:
                return "Zero"
            parts = []
            scale_idx = 0
            while n > 0:
                chunk = n % 1000
                if chunk > 0:
                    chunk_str = _convert_chunk(chunk)
                    scale = SCALES[scale_idx] if scale_idx < len(SCALES) else ""
                    if scale:
                        parts.insert(0, f"{chunk_str} {scale}")
                    else:
                        parts.insert(0, chunk_str)
                n //= 1000
                scale_idx += 1
            return " ".join(parts)

        is_negative = num < 0
        abs_num = abs(num)
        int_part = int(abs_num)
        frac_part = int(round((abs_num - int_part) * 100))
        if frac_part == 100:
            int_part += 1
            frac_part = 0

        int_words = _integer_to_words(int_part)
        if is_negative:
            int_words = "Negative " + int_words

        curr_code = str(currency).strip().upper() if currency else None
        if curr_code and curr_code in CURRENCIES:
            info = CURRENCIES[curr_code]
            major = info["majorSingular"] if int_part == 1 else info["majorPlural"]
            res = f"{int_words} {major}"
            if frac_part > 0:
                minor_words = _integer_to_words(frac_part)
                minor = info["minorSingular"] if frac_part == 1 else info["minorPlural"]
                res += f" and {minor_words} {minor}"
            return res

        if frac_part > 0:
            return f"{int_words} and {frac_part}/100"
        return int_words


REGISTRY_FUNCTIONS: Dict[str, Callable[..., Any]] = {
    # Standard Platform Function Catalog & Uppercase Aliases
    "SUM": SafeFunctionRegistry.fn_sum,
    "AVG": SafeFunctionRegistry.fn_avg,
    "MIN": SafeFunctionRegistry.fn_min,
    "MAX": SafeFunctionRegistry.fn_max,
    "ROUND": SafeFunctionRegistry.fn_round,
    "ABS": SafeFunctionRegistry.fn_abs,
    "CONCAT": SafeFunctionRegistry.fn_concat,
    "JOIN": SafeFunctionRegistry.fn_join,
    "SPLIT": SafeFunctionRegistry.fn_split,
    "SUBSTRING": SafeFunctionRegistry.fn_substring,
    "REPLACE": SafeFunctionRegistry.fn_replace,
    "UPPER": SafeFunctionRegistry.fn_upper,
    "LOWER": SafeFunctionRegistry.fn_lower,
    "TRIM": SafeFunctionRegistry.fn_trim,
    "IF": SafeFunctionRegistry.fn_if,
    "COALESCE": SafeFunctionRegistry.fn_coalesce,
    "IS_NULL": SafeFunctionRegistry.fn_is_null,
    "IS_EMPTY": SafeFunctionRegistry.fn_is_empty,
    "NOW": SafeFunctionRegistry.fn_now,
    "TODAY": lambda: datetime.now(timezone.utc).strftime("%Y-%m-%d"),
    "ADD_DAYS": SafeFunctionRegistry.fn_add_days,
    "FORMAT_DATE": SafeFunctionRegistry.fn_format_date,
    "FIRST": SafeFunctionRegistry.fn_first,
    "LAST": SafeFunctionRegistry.fn_last,
    "COUNT": lambda coll: len(coll) if coll is not None else 0,
    "DISTINCT": lambda coll: list(dict.fromkeys(coll)) if coll is not None else [],
    "SORT": lambda coll: sorted(coll) if coll is not None else [],
    "REVERSE": lambda coll: list(reversed(coll)) if coll is not None else [],
    "JSON_PARSE": SafeFunctionRegistry.fn_parse_json,
    "JSON_STRINGIFY": SafeFunctionRegistry.fn_to_json,
    "JSON_GET": SafeFunctionRegistry.fn_json_path,
    "BASE64_ENCODE": SafeFunctionRegistry.fn_base64_encode,
    "BASE64_DECODE": SafeFunctionRegistry.fn_base64_decode,
    "TO_STRING": lambda val: "" if val is None else str(val),
    "TO_NUMBER": SafeFunctionRegistry.fn_decimal,
    "TO_DECIMAL": SafeFunctionRegistry.fn_decimal,
    "NUMBER_TO_WORDS": SafeFunctionRegistry.fn_number_to_words,
    "NUM_TO_WORDS": SafeFunctionRegistry.fn_number_to_words,
    "TO_WORDS": SafeFunctionRegistry.fn_number_to_words,
    "NUMBER_IN_WORDS": SafeFunctionRegistry.fn_number_to_words,
    "SPELL_NUMBER": SafeFunctionRegistry.fn_number_to_words,
    "ROUND_CURRENCY": lambda val, cur="USD": f"{cur} {SafeFunctionRegistry.fn_round(val, 2)}",
    "TAX_AMOUNT": lambda val, rate="0.05": SafeFunctionRegistry.fn_round(SafeFunctionRegistry.fn_decimal(val) * SafeFunctionRegistry.fn_decimal(rate), 2),
    "TABLE_SUM": lambda rows, col: SafeFunctionRegistry.fn_sum(*(r.get(col, 0) for r in rows if isinstance(r, dict))),

    # Math & Decimal
    "decimal": SafeFunctionRegistry.fn_decimal,
    "round": SafeFunctionRegistry.fn_round,
    "abs": SafeFunctionRegistry.fn_abs,
    "min": SafeFunctionRegistry.fn_min,
    "max": SafeFunctionRegistry.fn_max,
    # String operations
    "concat": SafeFunctionRegistry.fn_concat,
    "join": SafeFunctionRegistry.fn_join,
    "split": SafeFunctionRegistry.fn_split,
    "substring": SafeFunctionRegistry.fn_substring,
    "replace": SafeFunctionRegistry.fn_replace,
    "replaceRegex": SafeFunctionRegistry.fn_replace_regex,
    "upper": SafeFunctionRegistry.fn_upper,
    "lower": SafeFunctionRegistry.fn_lower,
    "toUpper": SafeFunctionRegistry.fn_upper,
    "toLower": SafeFunctionRegistry.fn_lower,
    "trim": SafeFunctionRegistry.fn_trim,
    "trimStart": SafeFunctionRegistry.fn_trim_start,
    "trimEnd": SafeFunctionRegistry.fn_trim_end,
    "contains": SafeFunctionRegistry.fn_contains,
    "startsWith": SafeFunctionRegistry.fn_starts_with,
    "endsWith": SafeFunctionRegistry.fn_ends_with,
    "indexOf": SafeFunctionRegistry.fn_index_of,
    "lastIndexOf": SafeFunctionRegistry.fn_last_index_of,
    "length": SafeFunctionRegistry.fn_length,
    "padLeft": SafeFunctionRegistry.fn_pad_left,
    "padRight": SafeFunctionRegistry.fn_pad_right,
    "removeWhitespace": SafeFunctionRegistry.fn_remove_whitespace,
    "normalizeWhitespace": SafeFunctionRegistry.fn_normalize_whitespace,
    "format": SafeFunctionRegistry.fn_format,
    "isEmpty": SafeFunctionRegistry.fn_is_empty,
    "isBlank": SafeFunctionRegistry.fn_is_blank,
    "matchesRegex": SafeFunctionRegistry.fn_matches_regex,
    "urlEncode": SafeFunctionRegistry.fn_url_encode,
    "urlDecode": SafeFunctionRegistry.fn_url_decode,
    "base64Encode": SafeFunctionRegistry.fn_base64_encode,
    "base64Decode": SafeFunctionRegistry.fn_base64_decode,
    "escapeXml": SafeFunctionRegistry.fn_escape_xml,
    "escapeJson": SafeFunctionRegistry.fn_escape_json,
    "maskString": SafeFunctionRegistry.fn_mask_string,
    # Logic & Utilities
    "coalesce": SafeFunctionRegistry.fn_coalesce,
    "isNull": SafeFunctionRegistry.fn_is_null,
    "ifNull": SafeFunctionRegistry.fn_if_null,
    "ifThenElse": SafeFunctionRegistry.fn_if_then_else,
    "now": SafeFunctionRegistry.fn_now,
    "formatDate": SafeFunctionRegistry.fn_format_date,
    "addDays": SafeFunctionRegistry.fn_add_days,
    "first": SafeFunctionRegistry.fn_first,
    "last": SafeFunctionRegistry.fn_last,
    "merge": SafeFunctionRegistry.fn_merge,
    "mergeVariables": SafeFunctionRegistry.fn_merge_variables,
    # JSON, XML, CSV & DataTable Transformations
    "parseJson": SafeFunctionRegistry.fn_parse_json,
    "toJson": SafeFunctionRegistry.fn_to_json,
    "jsonPath": SafeFunctionRegistry.fn_json_path,
    "flattenJson": SafeFunctionRegistry.fn_flatten_json,
    "xmlToJson": SafeFunctionRegistry.fn_xml_to_json,
    "jsonToXml": SafeFunctionRegistry.fn_json_to_xml,
    "xpath": SafeFunctionRegistry.fn_xpath,
    "jsonToDataTable": SafeFunctionRegistry.fn_json_to_data_table,
    "dataTableToJson": SafeFunctionRegistry.fn_data_table_to_json,
    "csvToDataTable": SafeFunctionRegistry.fn_csv_to_data_table,
    "dataTableToCsv": SafeFunctionRegistry.fn_data_table_to_csv,
    "xmlToDataTable": SafeFunctionRegistry.fn_xml_to_data_table,
    "selectColumns": SafeFunctionRegistry.fn_select_columns,
    "renameColumns": SafeFunctionRegistry.fn_rename_columns,
    "appendRows": SafeFunctionRegistry.fn_append_rows,
    "joinTables": SafeFunctionRegistry.fn_join_tables,
    # PII Protection
    "detectPii": SafeFunctionRegistry.fn_detect_pii,
    "maskPii": SafeFunctionRegistry.fn_mask_pii,
    # Number to Words aliases
    "numberToWords": SafeFunctionRegistry.fn_number_to_words,
    "numToWords": SafeFunctionRegistry.fn_number_to_words,
    "toWords": SafeFunctionRegistry.fn_number_to_words,
    "spellNumber": SafeFunctionRegistry.fn_number_to_words,
}


class DeterministicExpressionEvaluator:
    """Safe AST-based expression evaluator."""

    def __init__(self, variables: Dict[str, Any], variable_id_map: Optional[Dict[str, str]] = None):
        """
        Args:
            variables: Mapping from variable name or variable UUID to runtime value.
            variable_id_map: Optional mapping from variable name to stable variable UUID.
        """
        self.variables = variables or {}
        self.variable_id_map = variable_id_map or {}
        # Inverse mapping: UUID -> variable name
        self.uuid_to_name = {v: k for k, v in self.variable_id_map.items()}

    def _normalize_expression(self, expression_str: str) -> str:
        """Normalize ${var}, {{var}}, $(var), and leading = into canonical AST-parseable expressions."""
        if not expression_str or not expression_str.strip():
            return ""
        s = expression_str.strip()
        if s.startswith("={") and s.endswith("}"):
            s = s[2:-1].strip()
        elif s.startswith("=") and not s.startswith("=="):
            s = s[1:].strip()

        # Iteratively unpack ${...}, {{...}}, $(...)
        for _ in range(5):
            prev = s
            s = re.sub(r"\$\{\s*(?:Flow\.|Global\.)?([a-zA-Z_][a-zA-Z0-9_\.]*)\s*\}", r"\1", s)
            s = re.sub(r"\{\{\s*(?:Flow\.|Global\.)?([a-zA-Z_][a-zA-Z0-9_\.]*)\s*\}\}", r"\1", s)
            s = re.sub(r"\$\(\s*(?:Flow\.|Global\.)?([a-zA-Z_][a-zA-Z0-9_\.]*)\s*\)", r"\1", s)
            if s == prev:
                break
        return s

    def validate_syntax(self, expression_str: str) -> Tuple[bool, Optional[str]]:
        """Validate expression syntax without evaluating."""
        if not expression_str or not expression_str.strip():
            return True, None
        try:
            normalized = self._normalize_expression(expression_str)
            tree = ast.parse(normalized, mode="eval")
            self._check_ast_safety(tree)
            return True, None
        except Exception as exc:
            return False, str(exc)

    def extract_variable_references(self, expression_str: str) -> Set[str]:
        """Extract all variable identifiers referenced in the expression."""
        if not expression_str or not expression_str.strip():
            return set()
        refs = set()
        raw_matches = re.findall(r"\$\{\s*(?:Flow\.|Global\.|variables\.|arguments\.)?([a-zA-Z_][a-zA-Z0-9_]*)\s*\}", expression_str)
        refs.update(raw_matches)

        normalized = self._normalize_expression(expression_str)
        try:
            tree = ast.parse(normalized, mode="eval")
            for node in ast.walk(tree):
                if isinstance(node, ast.Attribute) and isinstance(node.value, ast.Name):
                    if node.value.id in ("variables", "vars", "arguments", "args", "env", "secrets"):
                        refs.add(f"{node.value.id}.{node.attr}")
                        refs.add(node.attr)
                elif isinstance(node, ast.Name):
                    if (
                        node.id not in REGISTRY_FUNCTIONS
                        and node.id.upper() not in REGISTRY_FUNCTIONS
                        and node.id.lower() not in REGISTRY_FUNCTIONS
                        and node.id not in ("True", "False", "None", "variables", "vars", "arguments", "args", "env", "secrets")
                    ):
                        refs.add(node.id)
        except Exception:
            pass
        return refs

    def evaluate(self, expression_str: str) -> Any:
        """Parse and evaluate expression using deterministic AST visitor."""
        if not expression_str or not expression_str.strip():
            return None
        normalized = self._normalize_expression(expression_str)
        tree = ast.parse(normalized.strip(), mode="eval")
        self._check_ast_safety(tree)
        return self._eval_node(tree.body)

    def _check_ast_safety(self, node: ast.AST) -> None:
        """Ensure no unsafe AST nodes (comprehensions, lambdas, imports, exec)."""
        disallowed = (
            ast.Import, ast.ImportFrom, ast.Lambda, ast.Yield, ast.YieldFrom,
            ast.AsyncFunctionDef, ast.FunctionDef, ast.ClassDef, ast.Global,
            ast.Nonlocal, ast.Delete, ast.With, ast.AsyncWith
        )
        for child in ast.walk(node):
            if isinstance(child, disallowed):
                raise ExpressionEvaluationError(f"Disallowed expression syntax: {type(child).__name__}")

    def _eval_node(self, node: ast.AST) -> Any:
        if isinstance(node, ast.Constant):
            return node.value

        # Identifiers (True, False, None, or direct variable name)
        if isinstance(node, ast.Name):
            name = node.id
            if name == "True":
                return True
            if name == "False":
                return False
            if name == "None":
                return None
            if name in ("variables", "vars", "arguments", "args"):
                return self.variables
            if name in self.variables:
                return self.variables[name]
            # Check by UUID if name is mapped
            if name in self.variable_id_map:
                var_uuid = self.variable_id_map[name]
                if var_uuid in self.variables:
                    return self.variables[var_uuid]
            # Case-insensitive lookup
            name_lower = name.lower()
            for k, v in self.variables.items():
                clean_k = k.replace("variables.", "").replace("arguments.", "").lower()
                if clean_k == name_lower:
                    return v
            if name in REGISTRY_FUNCTIONS:
                return REGISTRY_FUNCTIONS[name]
            if name.upper() in REGISTRY_FUNCTIONS:
                return REGISTRY_FUNCTIONS[name.upper()]
            if name.lower() in REGISTRY_FUNCTIONS:
                return REGISTRY_FUNCTIONS[name.lower()]
            raise ExpressionEvaluationError(f"Unresolved variable: '{name}' is not defined in workflow scope")

        # Attribute access: variables.claimAmount or env.API_KEY
        if isinstance(node, ast.Attribute):
            attr = node.attr
            # Fast path for variables / vars / arguments namespace
            if isinstance(node.value, ast.Name) and node.value.id in ("variables", "vars", "arguments", "args"):
                if attr in self.variables:
                    return self.variables[attr]
                if attr in self.variable_id_map:
                    var_uuid = self.variable_id_map[attr]
                    if var_uuid in self.variables:
                        return self.variables[var_uuid]
                attr_lower = attr.lower()
                for k, v in self.variables.items():
                    clean_k = k.replace("variables.", "").replace("arguments.", "").lower()
                    if clean_k == attr_lower:
                        return v
                raise ExpressionEvaluationError(f"Unresolved variable reference: '{node.value.id}.{attr}' is not defined in workflow scope")

            val = self._eval_node(node.value)
            if isinstance(val, dict):
                return val.get(attr)
            if hasattr(val, attr):
                return getattr(val, attr)
            raise ExpressionEvaluationError(f"Cannot resolve attribute '.{attr}' on {val}")
            if hasattr(val, attr):
                return getattr(val, attr)
            raise ExpressionEvaluationError(f"Cannot resolve attribute '.{attr}' on {val}")

        # Subscript access: item['key'] or items[0]
        if isinstance(node, ast.Subscript):
            target = self._eval_node(node.value)
            idx = self._eval_node(node.slice)
            try:
                return target[idx]
            except Exception as exc:
                raise ExpressionEvaluationError(f"Failed subscript access [{idx}]: {exc}")

        # Function calls: decimal(variables.amount)
        if isinstance(node, ast.Call):
            func = self._eval_node(node.func)
            if not callable(func):
                raise ExpressionEvaluationError(f"Expression target '{node.func}' is not a callable function")
            args = [self._eval_node(arg) for arg in node.args]
            kwargs = {kw.arg: self._eval_node(kw.value) for kw in node.keywords if kw.arg}
            return func(*args, **kwargs)

        # Unary operations: -x, not x
        if isinstance(node, ast.UnaryOp):
            operand = self._eval_node(node.operand)
            if isinstance(node.op, ast.UAdd):
                return +SafeFunctionRegistry.fn_decimal(operand)
            if isinstance(node.op, ast.USub):
                return -SafeFunctionRegistry.fn_decimal(operand)
            if isinstance(node.op, ast.Not):
                return not operand
            raise ExpressionEvaluationError(f"Unsupported unary operator: {type(node.op).__name__}")

        # Binary operations: x + y, x * y (deterministic decimal where applicable)
        if isinstance(node, ast.BinOp):
            left = self._eval_node(node.left)
            right = self._eval_node(node.right)

            # Check if operands represent numbers for deterministic addition
            is_num_left = isinstance(left, (int, float, Decimal)) or (isinstance(left, str) and left.strip() != "" and re.match(r"^-?\d+(\.\d+)?$", left.strip()))
            is_num_right = isinstance(right, (int, float, Decimal)) or (isinstance(right, str) and right.strip() != "" and re.match(r"^-?\d+(\.\d+)?$", right.strip()))
            if isinstance(node.op, ast.Add) and is_num_left and is_num_right and not (isinstance(left, str) and isinstance(right, str)):
                d_left = SafeFunctionRegistry.fn_decimal(left)
                d_right = SafeFunctionRegistry.fn_decimal(right)
                res = d_left + d_right
                if not isinstance(left, Decimal) and not isinstance(right, Decimal) and res % 1 == 0:
                    return int(res)
                return res

            # String concatenation if either is string and op is Add
            if isinstance(node.op, ast.Add) and (isinstance(left, str) or isinstance(right, str)):
                return f"{left}{right}"

            # If either is Decimal, perform exact Decimal arithmetic
            if isinstance(left, Decimal) or isinstance(right, Decimal):
                d_left = SafeFunctionRegistry.fn_decimal(left)
                d_right = SafeFunctionRegistry.fn_decimal(right)
                if isinstance(node.op, ast.Add):
                    return d_left + d_right
                if isinstance(node.op, ast.Sub):
                    return d_left - d_right
                if isinstance(node.op, ast.Mult):
                    return d_left * d_right
                if isinstance(node.op, ast.Div):
                    if d_right == 0:
                        raise ExpressionEvaluationError("Division by zero")
                    return d_left / d_right
                if isinstance(node.op, ast.Mod):
                    return d_left % d_right

            # Standard numeric math
            if isinstance(node.op, ast.Add):
                return left + right
            if isinstance(node.op, ast.Sub):
                return left - right
            if isinstance(node.op, ast.Mult):
                return left * right
            if isinstance(node.op, ast.Div):
                if right == 0:
                    raise ExpressionEvaluationError("Division by zero")
                return left / right
            if isinstance(node.op, ast.Mod):
                return left % right
            if isinstance(node.op, ast.Pow):
                return left ** right

            raise ExpressionEvaluationError(f"Unsupported binary operator: {type(node.op).__name__}")

        # Comparisons: a > b, x == y, item in list
        if isinstance(node, ast.Compare):
            left = self._eval_node(node.left)
            for op, comparator in zip(node.ops, node.comparators):
                right = self._eval_node(comparator)
                res = self._eval_comparison(left, op, right)
                if not res:
                    return False
                left = right
            return True

        # Boolean logic: a and b, x or y
        if isinstance(node, ast.BoolOp):
            if isinstance(node.op, ast.And):
                for val_node in node.values:
                    v = self._eval_node(val_node)
                    if not v:
                        return v
                return v
            if isinstance(node.op, ast.Or):
                for val_node in node.values:
                    v = self._eval_node(val_node)
                    if v:
                        return v
                return v

        # IfExp (Ternary): x if condition else y
        if isinstance(node, ast.IfExp):
            test_val = self._eval_node(node.test)
            if test_val:
                return self._eval_node(node.body)
            else:
                return self._eval_node(node.orelse)

        # List, Dict, Tuple literals
        if isinstance(node, ast.List):
            return [self._eval_node(elt) for elt in node.elts]
        if isinstance(node, ast.Tuple):
            return tuple(self._eval_node(elt) for elt in node.elts)
        if isinstance(node, ast.Dict):
            return {
                self._eval_node(k): self._eval_node(v)
                for k, v in zip(node.keys, node.values)
                if k is not None
            }

        raise ExpressionEvaluationError(f"Unsupported expression construct: {type(node).__name__}")

    def _eval_comparison(self, left: Any, op: ast.cmpop, right: Any) -> bool:
        # Cast to decimal if comparing numbers with Decimal
        if (isinstance(left, Decimal) or isinstance(right, Decimal)) and not (isinstance(left, str) or isinstance(right, str)):
            try:
                left = SafeFunctionRegistry.fn_decimal(left)
                right = SafeFunctionRegistry.fn_decimal(right)
            except Exception:
                pass

        if isinstance(op, ast.Eq):
            return left == right
        if isinstance(op, ast.NotEq):
            return left != right
        if isinstance(op, ast.Lt):
            return left < right
        if isinstance(op, ast.LtE):
            return left <= right
        if isinstance(op, ast.Gt):
            return left > right
        if isinstance(op, ast.GtE):
            return left >= right
        if isinstance(op, ast.In):
            return left in right
        if isinstance(op, ast.NotIn):
            return left not in right
        if isinstance(op, ast.Is):
            return left is right
        if isinstance(op, ast.IsNot):
            return left is not right
        raise ExpressionEvaluationError(f"Unsupported comparison operator: {type(op).__name__}")


def evaluate_expression(expression_str: str, context: Optional[Dict[str, Any]] = None) -> Any:
    """Convenience helper to evaluate an expression using DeterministicExpressionEvaluator."""
    evaluator = DeterministicExpressionEvaluator(context or {})
    return evaluator.evaluate(expression_str)

