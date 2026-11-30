import sys, re
sys.path.insert(0, 'apps/api')
from expression_engine import evaluate_expression, REGISTRY_FUNCTIONS

def evaluate_template(raw_msg: str, eval_context: dict) -> str:
    evaluated_msg = raw_msg
    # Pass 1: Resolve leaf variables ${varName} where varName has no '{', '}', or '('
    for _ in range(5):
        replaced_any = False
        def _sub_leaf_var(m):
            nonlocal replaced_any
            vn = m.group(1).strip()
            if vn.startswith('Flow.'): vn = vn[5:]
            elif vn.startswith('Global.'): vn = vn[7:]
            elif vn.startswith('variables.'): vn = vn[10:]
            v = eval_context.get(vn)
            if v is not None:
                replaced_any = True
                return str(v)
            return m.group(0)
        evaluated_msg = re.sub(r'\$\{([a-zA-Z0-9_\.]+)\}', _sub_leaf_var, evaluated_msg)
        if not replaced_any:
            break

    # Pass 2: Evaluate full expressions in ${...} or {{...}}
    def _sub_expr(m):
        expr_inner = (m.group(1) or m.group(2) or '').strip()
        if not expr_inner:
            return m.group(0)
        try:
            res = evaluate_expression(expr_inner, eval_context)
            if res is not None:
                return str(res)
        except Exception:
            pass
        return m.group(0)
    evaluated_msg = re.sub(r'\$\{([^}]+)\}|\{\{([^}]+)\}\}', _sub_expr, evaluated_msg)

    # Pass 3: Evaluate standalone/embedded function calls like TO_STRING(700), SUM(700, 300)
    def _sub_func(m):
        fn_name = m.group(1)
        args_raw = m.group(2)
        fn_upper = fn_name.upper()
        if fn_upper in REGISTRY_FUNCTIONS:
            try:
                res = evaluate_expression(f'{fn_name}({args_raw})', eval_context)
                if res is not None:
                    return str(res)
            except Exception:
                pass
        return m.group(0)
    evaluated_msg = re.sub(r'\b([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)]*)\)', _sub_func, evaluated_msg)

    return evaluated_msg

ctx = {'val1': 700, 'val2': 300}
msg1 = 'Workflow execution step completed. Val1 - TO_STRING(700) , Val2 - TO_STRING(300) , - ${sum(${val1},300)}'
print('Output 1:\n', evaluate_template(msg1, ctx))

msg2 = 'Workflow execution step completed. ${sum(${val1},${val2})}'
print('Output 2:\n', evaluate_template(msg2, ctx))

msg3 = 'Workflow execution step completed. Val1 - TO_STRING(${val1}) , Val2 - TO_STRING(${val2})'
print('Output 3:\n', evaluate_template(msg3, ctx))
