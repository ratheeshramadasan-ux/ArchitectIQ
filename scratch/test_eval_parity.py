import sys
sys.path.insert(0, 'apps/api')
from expression_engine import DeterministicExpressionEvaluator

ev = DeterministicExpressionEvaluator(variables={"Amount1": 100, "Amount2": 250})
print("SUM:", ev.evaluate("SUM(100, 250, 50)"))
print("CONCAT:", ev.evaluate("CONCAT('CLM-', '9092')"))
print("IF:", ev.evaluate("IF(10 > 5, 'Review', 'Approve')"))
print("ROUND:", ev.evaluate("ROUND(1425.758, 2)"))
print("TAX:", ev.evaluate("TAX_AMOUNT(1000)"))
print("Variables in SUM:", ev.evaluate("SUM(Amount1, Amount2)"))
