"""Weighted, capped, evidence-backed risk scoring service (Mission 05)."""

from typing import Literal

from pydantic import BaseModel, Field

from app.engines.rules.models import RULE_ENGINE_VERSION, RuleIndicator, SeverityLevel

RiskLevel = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]

RISK_MODEL_VERSION = "1.0.0"

# Base weight per exact indicator ID.
INDICATOR_WEIGHTS: dict[str, int] = {
    "RULE-OTP-001": 35,
    "RULE-PIN-001": 35,
    "RULE-CRED-001": 35,
    "RULE-PAY-001": 32,
    "RULE-URG-001": 24,
    "RULE-SUSP-001": 22,
    "RULE-QR-001": 22,
    "RULE-QR-003": 16,
    "RULE-QR-002": 10,
    "RULE-REW-001": 18,
    "RULE-IMP-001": 14,
    "RULE-URL-001": 22,
    "RULE-URL-002": 20,
    "RULE-URL-003": 18,
    "RULE-URL-004": 22,
    "RULE-URL-005": 18,
    "RULE-URL-006": 20,
    "RULE-URL-007": 12,
    "RULE-URL-008": 10,
    "RULE-URL-009": 10,
    "RULE-URL-010": 6,
}

# Category caps prevent multiple related rules from artificially inflating scores.
CATEGORY_CAPS: dict[str, int] = {
    "otp_request": 35,
    "upi_pin_request": 35,
    "credential_harvesting": 35,
    "payment_manipulation": 32,
    "urgency_coercion": 24,
    "fake_account_suspension": 22,
    "suspicious_url": 30,
    "suspicious_qr_destination": 24,
    "impersonation": 14,
    "refund_reward_claim": 18,
}

_SEVERITY_FALLBACK_WEIGHT: dict[SeverityLevel, int] = {
    "LOW": 6,
    "MEDIUM": 14,
    "HIGH": 22,
    "CRITICAL": 32,
}


class IndicatorContribution(BaseModel):
    """Rule finding annotated with its applied score contribution."""

    indicator_id: str
    category: str
    description: str
    severity: SeverityLevel
    matched_evidence: str
    raw_weight: int
    applied_contribution: int
    capped: bool = False
    detection_method: str
    rule_version: str


class RiskAssessment(BaseModel):
    """Transparent risk assessment produced from deterministic rule indicators."""

    risk_score: int = Field(..., ge=0, le=100)
    risk_level: RiskLevel
    is_probability: Literal[False] = False
    statistical_confidence: None = None
    scoring_authority: Literal["deterministic-rules-v1"] = "deterministic-rules-v1"
    rule_version: str = RULE_ENGINE_VERSION
    risk_model_version: str = RISK_MODEL_VERSION
    contributions: list[IndicatorContribution] = Field(default_factory=list)
    recommended_actions: list[str] = Field(default_factory=list)
    cannot_determine: list[str] = Field(default_factory=list)
    summary: str


def classify_risk_score(score: int) -> RiskLevel:
    """Map normalized 0-100 risk score into documented severity bands."""
    if score >= 75:
        return "CRITICAL"
    if score >= 50:
        return "HIGH"
    if score >= 25:
        return "MEDIUM"
    return "LOW"


def _build_recommended_actions(risk_level: RiskLevel, categories: set[str]) -> list[str]:
    actions: list[str] = []
    if risk_level in {"CRITICAL", "HIGH"}:
        actions.append("Stop and do not complete the payment or click any embedded link.")
    if "otp_request" in categories or "upi_pin_request" in categories or "credential_harvesting" in categories:
        actions.append("Never share an OTP, UPI PIN, password, or install remote-access apps.")
    if "payment_manipulation" in categories:
        actions.append("Remember: receiving money never requires entering your UPI PIN or approving a collect request.")
    if "fake_account_suspension" in categories or "impersonation" in categories:
        actions.append("Verify the claim independently inside your bank or utility provider's official app.")
    if "suspicious_qr_destination" in categories:
        actions.append("Check the verified recipient display name aloud before paying via QR.")
    if risk_level == "CRITICAL":
        actions.append("If funds already moved, call your bank and cybercrime helpline 1930 immediately.")
    if not actions:
        actions.append(
            "No configured indicators triggered; this does not guarantee safety — always verify unfamiliar payees independently."
        )
    return actions


def calculate_risk_assessment(indicators: list[RuleIndicator]) -> RiskAssessment:
    """Calculate a deterministic, capped, deduplicated 0-100 risk assessment."""
    seen_ids: set[str] = set()
    category_totals: dict[str, int] = {}
    contributions: list[IndicatorContribution] = []
    total = 0

    # Process highest severity indicators first so category caps retain strongest evidence.
    severity_rank = {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3}
    ordered = sorted(indicators, key=lambda item: (severity_rank[item.severity], item.indicator_id))

    for ind in ordered:
        if ind.indicator_id in seen_ids:
            continue
        seen_ids.add(ind.indicator_id)

        raw_weight = INDICATOR_WEIGHTS.get(ind.indicator_id, _SEVERITY_FALLBACK_WEIGHT[ind.severity])
        cat_cap = CATEGORY_CAPS.get(ind.category, 30)
        cat_used = category_totals.get(ind.category, 0)
        available = max(0, cat_cap - cat_used)
        applied = min(raw_weight, available)

        category_totals[ind.category] = cat_used + applied
        total += applied

        contributions.append(
            IndicatorContribution(
                indicator_id=ind.indicator_id,
                category=ind.category,
                description=ind.description,
                severity=ind.severity,
                matched_evidence=ind.matched_evidence,
                raw_weight=raw_weight,
                applied_contribution=applied,
                capped=applied < raw_weight,
                detection_method=ind.detection_method,
                rule_version=ind.rule_version,
            )
        )

    score = max(0, min(100, total))

    # Safeguard: a lone LOW or MEDIUM indicator may never escalate beyond MEDIUM.
    if len(contributions) == 1 and contributions[0].severity in {"LOW", "MEDIUM"}:
        score = min(score, 49)

    risk_level = classify_risk_score(score)
    categories = {c.category for c in contributions}

    if not contributions:
        summary = "No configured fraud indicators matched this content. Always verify unknown senders independently."
    elif risk_level == "CRITICAL":
        summary = f"Detected {len(contributions)} strong warning indicators (score {score}/100). Pause immediately before taking action."
    elif risk_level == "HIGH":
        summary = f"Detected {len(contributions)} elevated risk indicators (score {score}/100). Verify independently before paying."
    elif risk_level == "MEDIUM":
        summary = f"Detected {len(contributions)} caution indicator(s) (score {score}/100). Double-check the recipient and source."
    else:
        summary = f"Low indicator score ({score}/100). This additive score does not guarantee safety."

    return RiskAssessment(
        risk_score=score,
        risk_level=risk_level,
        contributions=contributions,
        recommended_actions=_build_recommended_actions(risk_level, categories),
        cannot_determine=[
            "True identity of the sender or payee cannot be verified offline.",
            "Destination webpage contents are never fetched or inspected remotely.",
            "Risk score reflects rule weights, not a statistical probability of fraud.",
        ],
        summary=summary,
    )
