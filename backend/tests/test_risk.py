"""Tests for Mission 05 explainable deterministic risk intelligence scoring."""

from app.engines.risk.scorer import (
    CATEGORY_CAPS,
    RISK_MODEL_VERSION,
    calculate_risk_assessment,
    classify_risk_score,
)
from app.engines.rules.models import RuleIndicator
from app.engines.rules.registry import run_detection_rules
from app.services.scanner_service import extract_from_text, extract_from_url


def test_risk_classification_boundaries() -> None:
    assert classify_risk_score(0) == "LOW"
    assert classify_risk_score(24) == "LOW"
    assert classify_risk_score(25) == "MEDIUM"
    assert classify_risk_score(49) == "MEDIUM"
    assert classify_risk_score(50) == "HIGH"
    assert classify_risk_score(74) == "HIGH"
    assert classify_risk_score(75) == "CRITICAL"
    assert classify_risk_score(100) == "CRITICAL"


def test_scoring_is_deterministic_and_non_probabilistic() -> None:
    scan = extract_from_text(
        "URGENT: Electricity disconnected tonight! Pay via http://mseb-pay.xyz/bill and share the OTP."
    )
    indicators = run_detection_rules(scan)
    first = calculate_risk_assessment(indicators)
    second = calculate_risk_assessment(indicators)

    assert first == second
    assert first.risk_level == "CRITICAL"
    assert first.is_probability is False
    assert first.statistical_confidence is None
    assert first.scoring_authority == "deterministic-rules-v1"
    assert first.risk_model_version == RISK_MODEL_VERSION
    assert 0 <= first.risk_score <= 100


def test_duplicate_indicators_and_category_caps_prevent_inflation() -> None:
    url_scan = extract_from_url("http://sbi:pass@127.0.0.1:8080/a.b.c%252fpay")
    indicators = run_detection_rules(url_scan)
    duplicated = indicators + indicators

    assessment = calculate_risk_assessment(duplicated)
    url_total = sum(
        c.applied_contribution for c in assessment.contributions if c.category == "suspicious_url"
    )
    assert url_total <= CATEGORY_CAPS["suspicious_url"]
    assert len(assessment.contributions) == len({i.indicator_id for i in indicators})


def test_single_low_or_medium_indicator_cannot_reach_high() -> None:
    ind = RuleIndicator(
        indicator_id="RULE-IMP-001",
        category="impersonation",
        description="Brand mention",
        severity="MEDIUM",
        matched_evidence="SBI",
    )
    result = calculate_risk_assessment([ind])
    assert result.risk_score <= 49
    assert result.risk_level in {"LOW", "MEDIUM"}


def test_zero_indicators_returns_zero_low_with_honest_disclaimer() -> None:
    result = calculate_risk_assessment([])
    assert result.risk_score == 0
    assert result.risk_level == "LOW"
    assert any("does not guarantee" in a.lower() for a in result.recommended_actions)
