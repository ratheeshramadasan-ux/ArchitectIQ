import sys
from decimal import Decimal
from expression_engine import DeterministicExpressionEvaluator, SafeFunctionRegistry


def test_deterministic_decimal_calculation():
    evaluator = DeterministicExpressionEvaluator(
        variables={"claimAmount": "1250.50", "adjustment": "175.25", "claimId": "CLM-1001"},
        variable_id_map={"claimAmount": "uuid-1", "adjustment": "uuid-2", "claimId": "uuid-3"}
    )
    result = evaluator.evaluate("decimal(variables.claimAmount) + decimal(variables.adjustment)")
    assert result == Decimal("1425.75")
    assert str(result) == "1425.75"


def test_string_concatenation():
    evaluator = DeterministicExpressionEvaluator(
        variables={"claimId": "CLM-1001"}
    )
    result = evaluator.evaluate('concat("Claim ", variables.claimId, " processed")')
    assert result == "Claim CLM-1001 processed"


def test_coalesce_and_null_logic():
    evaluator = DeterministicExpressionEvaluator(
        variables={"missingVal": None, "fallbackVal": "StandardPlan"}
    )
    result = evaluator.evaluate("coalesce(variables.missingVal, variables.fallbackVal)")
    assert result == "StandardPlan"


def test_conditional_logic():
    evaluator = DeterministicExpressionEvaluator(
        variables={"riskScore": 85}
    )
    result = evaluator.evaluate('ifThenElse(variables.riskScore > 80, "HIGH_RISK", "LOW_RISK")')
    assert result == "HIGH_RISK"


def test_syntax_validation():
    evaluator = DeterministicExpressionEvaluator({})
    ok, err = evaluator.validate_syntax("1 + 2 * (3 + 4)")
    assert ok is True
    assert err is None

    bad_ok, bad_err = evaluator.validate_syntax("1 + (2 * ")
    assert bad_ok is False
    assert bad_err is not None


def test_val1_numeric_addition():
    evaluator = DeterministicExpressionEvaluator(variables={"val1": 200, "val2": 300})
    result = evaluator.evaluate("${val1}+500")
    assert result == 700

    result2 = evaluator.evaluate("${val1} + ${val2}")
    assert result2 == 500


def test_unresolved_variable_raises_error():
    import pytest
    from expression_engine import ExpressionEvaluationError

    evaluator = DeterministicExpressionEvaluator(variables={})
    with pytest.raises(ExpressionEvaluationError) as exc_info:
        evaluator.evaluate("${val1}+500")
    assert "Unresolved variable" in str(exc_info.value)
    assert "val1" in str(exc_info.value)


def test_extract_variable_references():
    evaluator = DeterministicExpressionEvaluator(variables={})
    refs = evaluator.extract_variable_references("${val1}+500")
    assert "val1" in refs

    refs2 = evaluator.extract_variable_references("${val1} + ${val2}")
    assert "val1" in refs2
    assert "val2" in refs2

