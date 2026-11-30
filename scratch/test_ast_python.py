import sys
sys.path.insert(0, 'apps/api')
from expression_engine import DeterministicExpressionEvaluator, REGISTRY_FUNCTIONS, SafeFunctionRegistry

# Test current evaluation
ev = DeterministicExpressionEvaluator(variables={"Amount1": 100, "Amount2": 250})
print("Test SUM before patch:", ev.validate_syntax("sum(100, 250, 50)"))
