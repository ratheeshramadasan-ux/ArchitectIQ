with open('apps/api/expression_engine.py', 'r', encoding='utf-8') as f:
    code = f.read()

# 1. Add fn_sum, fn_avg, fn_if to SafeFunctionRegistry
new_methods = '''    @staticmethod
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
'''

if "def fn_sum(" not in code:
    code = code.replace(
        "    @staticmethod\n    def fn_concat(*args: Any) -> str:",
        new_methods + "\n    @staticmethod\n    def fn_concat(*args: Any) -> str:"
    )

# 2. Add uppercase aliases and standard functions to REGISTRY_FUNCTIONS
aliases = '''    # Standard Platform Function Catalog & Uppercase Aliases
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
    "ROUND_CURRENCY": lambda val, cur="USD": f"{cur} {SafeFunctionRegistry.fn_round(val, 2)}",
    "TAX_AMOUNT": lambda val, rate="0.05": SafeFunctionRegistry.fn_round(SafeFunctionRegistry.fn_decimal(val) * SafeFunctionRegistry.fn_decimal(rate), 2),
    "TABLE_SUM": lambda rows, col: SafeFunctionRegistry.fn_sum(*(r.get(col, 0) for r in rows if isinstance(r, dict))),
'''

if '"SUM":' not in code:
    code = code.replace(
        'REGISTRY_FUNCTIONS: Dict[str, Callable[..., Any]] = {',
        'REGISTRY_FUNCTIONS: Dict[str, Callable[..., Any]] = {\n' + aliases
    )

# 3. Add case-insensitive name resolution in _eval_node
case_insensitive_lookup = '''            if name in REGISTRY_FUNCTIONS:
                return REGISTRY_FUNCTIONS[name]
            if name.upper() in REGISTRY_FUNCTIONS:
                return REGISTRY_FUNCTIONS[name.upper()]
            if name.lower() in REGISTRY_FUNCTIONS:
                return REGISTRY_FUNCTIONS[name.lower()]'''

code = code.replace(
    '''            if name in REGISTRY_FUNCTIONS:
                return REGISTRY_FUNCTIONS[name]''',
    case_insensitive_lookup
)

# 4. Extract variable references ignoring uppercase/lowercase function names
old_ref_check = '''                    if node.id not in REGISTRY_FUNCTIONS and node.id not in ("True", "False", "None", "variables", "vars", "env", "secrets"):'''
new_ref_check = '''                    if (
                        node.id not in REGISTRY_FUNCTIONS
                        and node.id.upper() not in REGISTRY_FUNCTIONS
                        and node.id.lower() not in REGISTRY_FUNCTIONS
                        and node.id not in ("True", "False", "None", "variables", "vars", "env", "secrets")
                    ):'''

code = code.replace(old_ref_check, new_ref_check)

with open('apps/api/expression_engine.py', 'w', encoding='utf-8') as f:
    f.write(code)

print("Updated apps/api/expression_engine.py successfully.")
