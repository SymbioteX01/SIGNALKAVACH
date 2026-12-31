"""Unit and false-positive tests for Mission 04 deterministic detection rules."""

from app.engines.rules.models import RULE_ENGINE_VERSION
from app.engines.rules.registry import RULE_REGISTRY, run_detection_rules
from app.services.scanner_service import extract_from_text, extract_from_url


def test_rule_registry_has_all_required_categories() -> None:
    categories = {rule.category for rule in RULE_REGISTRY}
    expected = {
        "urgency_coercion",
        "otp_request",
        "upi_pin_request",
        "credential_harvesting",
        "impersonation",
        "suspicious_url",
        "payment_manipulation",
        "suspicious_qr_destination",
        "fake_account_suspension",
        "refund_reward_claim",
    }
    assert expected.issubset(categories)


def test_detects_electricity_scam_with_evidence_and_version() -> None:
    scan = extract_from_text(
        "URGENT: Your electricity will be disconnected tonight. "
        "Pay immediately via http://mseb-billpay.xyz/pay and share the OTP."
    )
    findings = run_detection_rules(scan)
    ids = {f.indicator_id for f in findings}
    assert "RULE-OTP-001" in ids
    assert "RULE-URG-001" in ids
    assert "RULE-SUSP-001" in ids
    assert "RULE-IMP-001" in ids
    assert "RULE-URL-006" in ids
    assert all(f.rule_version == RULE_ENGINE_VERSION for f in findings)
    assert all(f.matched_evidence for f in findings)


def test_detects_upi_collect_and_refund_lure() -> None:
    scan = extract_from_text(
        "Approve this collect request to receive your cashback refund of Rs 3500. "
        "Enter your UPI PIN now."
    )
    ids = {f.indicator_id for f in run_detection_rules(scan)}
    assert "RULE-PIN-001" in ids
    assert "RULE-PAY-001" in ids
    assert "RULE-REW-001" in ids


def test_false_positive_guard_ignores_defensive_otp_and_pin_advice() -> None:
    safe_msg = (
        "Reminder from campus: Never share your OTP and do not enter your UPI PIN "
        "to receive money. Contact the accounts office during working hours today."
    )
    scan = extract_from_text(safe_msg)
    ids = {f.indicator_id for f in run_detection_rules(scan)}
    assert "RULE-OTP-001" not in ids
    assert "RULE-PIN-001" not in ids
    assert "RULE-URG-001" not in ids
    assert "RULE-SUSP-001" not in ids


def test_safe_benign_message_produces_zero_findings() -> None:
    scan = extract_from_text("Hey, let us meet at the library at 4 pm to prepare the slides.")
    assert run_detection_rules(scan) == []


def test_url_rules_flag_ip_and_userinfo_tricks() -> None:
    scan = extract_from_url("http://bank@192.168.1.50/verify")
    ids = {f.indicator_id for f in run_detection_rules(scan)}
    assert "RULE-URL-001" in ids
    assert "RULE-URL-002" in ids
    assert "RULE-URL-003" in ids


def test_remote_access_app_lure_flagged() -> None:
    scan = extract_from_text("Please install AnyDesk to complete your bank refund verification.")
    ids = {f.indicator_id for f in run_detection_rules(scan)}
    assert "RULE-CRED-001" in ids


def test_qr_upi_lure_and_neutral_qr_distinction() -> None:
    lure = extract_from_text("upi://pay?pa=kyc.refund@example&tn=claim%20refund", input_type="qr")
    assert "RULE-QR-001" in {f.indicator_id for f in run_detection_rules(lure)}

    neutral = extract_from_text("upi://pay?pa=canteen@example&tn=lunch", input_type="qr")
    neutral_ids = {f.indicator_id for f in run_detection_rules(neutral)}
    assert "RULE-QR-001" not in neutral_ids
    assert "RULE-QR-002" in neutral_ids
