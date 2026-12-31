"""Versioned registry of context-sensitive deterministic fraud detection rules.

Every rule evaluates normalized text and structured extraction output without
network access or external model calls. Defensive advisory phrases (e.g.
"never share your OTP") are explicitly guarded against false positives.
"""

import re

from app.engines.rules.models import (
    RULE_ENGINE_VERSION,
    DetectionRule,
    RuleIndicator,
    SeverityLevel,
)
from app.schemas.scanner import ScanExtractionResult

_NEGATION_GUARD = re.compile(
    r"\b(?:never|do\s+not|don['’]t|avoid|refuse\s+to)\s+(?:ever\s+)?$",
    re.IGNORECASE,
)


def _is_negated_safety_advice(text: str, match_start: int) -> bool:
    """Return True when a match appears immediately after defensive warning phrasing."""
    window = text[max(0, match_start - 28) : match_start]
    return bool(_NEGATION_GUARD.search(window))


def _first_non_negated_match(pattern: re.Pattern[str], text: str) -> str | None:
    for match in pattern.finditer(text):
        if not _is_negated_safety_advice(text, match.start()):
            return match.group(0).strip()[:160]
    return None


def _eval_otp_request(scan: ScanExtractionResult) -> list[RuleIndicator]:
    pat = re.compile(
        r"\b(?:share|send|forward|tell|give|read|enter|verify\s+with|provide)\s+(?:us\s+|me\s+)?(?:the\s+|your\s+)?(?:otp|one[\s-]?time\s+password|verification\s+code)\b",
        re.IGNORECASE,
    )
    ev = _first_non_negated_match(pat, scan.normalized_text)
    if not ev:
        return []
    return [
        RuleIndicator(
            indicator_id="RULE-OTP-001",
            category="otp_request",
            description="Requests sharing or entering a one-time password (OTP).",
            severity="CRITICAL",
            matched_evidence=ev,
        )
    ]


def _eval_upi_pin_request(scan: ScanExtractionResult) -> list[RuleIndicator]:
    pat = re.compile(
        r"\b(?:enter|share|type|confirm|submit|provide)\s+(?:the\s+|your\s+)?(?:upi\s*pin|m[\s-]?pin|atm\s*pin|secret\s*pin)\b",
        re.IGNORECASE,
    )
    ev = _first_non_negated_match(pat, scan.normalized_text)
    if not ev:
        return []
    return [
        RuleIndicator(
            indicator_id="RULE-PIN-001",
            category="upi_pin_request",
            description="Asks the user to enter or share a UPI PIN or banking PIN.",
            severity="CRITICAL",
            matched_evidence=ev,
        )
    ]


def _eval_credential_harvesting(scan: ScanExtractionResult) -> list[RuleIndicator]:
    cred_pat = re.compile(
        r"\b(?:(?:share|enter|send|provide|confirm)\s+(?:your\s+)?(?:password|cvv|card\s+number|net[\s-]?banking\s+login|mpin)|(?:install|download)\s+(?:anydesk|teamviewer|rustdesk|quicksupport))\b",
        re.IGNORECASE,
    )
    ev = _first_non_negated_match(cred_pat, scan.normalized_text)
    if not ev:
        return []
    return [
        RuleIndicator(
            indicator_id="RULE-CRED-001",
            category="credential_harvesting",
            description="Requests sensitive banking credentials or remote-access software installation.",
            severity="CRITICAL",
            matched_evidence=ev,
        )
    ]


def _eval_urgency_coercion(scan: ScanExtractionResult) -> list[RuleIndicator]:
    # Require explicit pressure phrase tied to penalty/immediate action, not generic words like "today".
    pat = re.compile(
        r"\b(?:disconnected\s+tonight|within\s+\d+\s*(?:min|mins|minute|minutes|hour|hours|hr|hrs)|immediate\s+action\s+required|act\s+now\s+or|legal\s+action\s+will\s+be\s+taken|avoid\s+(?:disconnection|arrest|penalty|suspension)|pay\s+immediately|urgent\s*[:!-]\s*.{0,40}(?:pay|verify|block|suspend))\b",
        re.IGNORECASE,
    )
    match = pat.search(scan.normalized_text)
    if not match:
        return []
    return [
        RuleIndicator(
            indicator_id="RULE-URG-001",
            category="urgency_coercion",
            description="Uses urgent time pressure or coercive threat language to rush a decision.",
            severity="HIGH",
            matched_evidence=match.group(0).strip()[:160],
        )
    ]


def _eval_account_suspension(scan: ScanExtractionResult) -> list[RuleIndicator]:
    pat = re.compile(
        r"\b(?:(?:account|card|upi|sim|pan|kyc|electricity|power|gas|connection)\s+(?:will\s+be\s+|has\s+been\s+|is\s+)?(?:blocked|suspended|deactivated|disconnected|expired|terminated)|update\s+(?:your\s+)?kyc\s+(?:now|today|immediately))\b",
        re.IGNORECASE,
    )
    match = pat.search(scan.normalized_text)
    if not match:
        return []
    return [
        RuleIndicator(
            indicator_id="RULE-SUSP-001",
            category="fake_account_suspension",
            description="Claims an account, KYC profile, SIM, or utility service is suspended or about to be cut off.",
            severity="HIGH",
            matched_evidence=match.group(0).strip()[:160],
        )
    ]


def _eval_impersonation(scan: ScanExtractionResult) -> list[RuleIndicator]:
    entity_pat = re.compile(
        r"\b(?:sbi|hdfc|icici|axis|kotak|rbi|npci|uidai|income\s+tax|cyber\s+police|customs|electricity\s+(?:board|officer|department)|mseb|mahadiscom|courier|fedex|dhl|india\s+post)\b",
        re.IGNORECASE,
    )
    action_pat = re.compile(
        r"\b(?:pay|verify|click|link|otp|pin|kyc|fee|penalty|fine|blocked|suspended|disconnected|refund|arrest)\b",
        re.IGNORECASE,
    )
    entity_match = entity_pat.search(scan.normalized_text)
    if not entity_match or not action_pat.search(scan.normalized_text):
        return []
    return [
        RuleIndicator(
            indicator_id="RULE-IMP-001",
            category="impersonation",
            description="References a bank, utility, courier, or government authority alongside a payment or verification demand. Sender identity is unverified.",
            severity="MEDIUM",
            matched_evidence=entity_match.group(0).strip(),
        )
    ]


def _eval_refund_reward_claim(scan: ScanExtractionResult) -> list[RuleIndicator]:
    pat = re.compile(
        r"\b(?:cashback\s+refund|won\s+(?:a\s+)?(?:lottery|prize|reward)|claim\s+(?:your\s+)?(?:reward|refund|cashback|prize|bonus)|double\s+your\s+money|guaranteed\s+returns|work\s+from\s+home.{0,25}(?:earn|task|daily)|excess\s+payment\s+sent)\b",
        re.IGNORECASE,
    )
    match = pat.search(scan.normalized_text)
    if not match:
        return []
    return [
        RuleIndicator(
            indicator_id="RULE-REW-001",
            category="refund_reward_claim",
            description="Promises an unexpected refund, cashback, prize, or guaranteed return.",
            severity="MEDIUM",
            matched_evidence=match.group(0).strip()[:160],
        )
    ]


def _eval_payment_manipulation(scan: ScanExtractionResult) -> list[RuleIndicator]:
    pat = re.compile(
        r"\b(?:approve\s+(?:this\s+|the\s+)?collect\s+request|accept\s+(?:this\s+)?request\s+to\s+receive|to\s+receive\s+(?:rs\.?|₹|inr)?\s*\d*.{0,35}(?:enter|approve|scan|pin)|scan\s+(?:this\s+)?qr\s+to\s+receive)\b",
        re.IGNORECASE,
    )
    match = pat.search(scan.normalized_text)
    if not match:
        return []
    return [
        RuleIndicator(
            indicator_id="RULE-PAY-001",
            category="payment_manipulation",
            description="Claims you must approve a collect request, scan a QR, or enter a PIN to receive money.",
            severity="CRITICAL",
            matched_evidence=match.group(0).strip()[:160],
        )
    ]


def _eval_suspicious_urls(scan: ScanExtractionResult) -> list[RuleIndicator]:
    findings: list[RuleIndicator] = []
    flag_map: dict[str, tuple[str, SeverityLevel, str]] = {
        "userinfo_in_authority": ("RULE-URL-001", "HIGH", "URL contains embedded userinfo (@), which can disguise the real host."),
        "private_or_loopback_ip": ("RULE-URL-002", "HIGH", "URL targets a private, loopback, or reserved IP literal."),
        "ip_literal_host": ("RULE-URL-003", "HIGH", "URL uses a raw IP address instead of a recognizable domain."),
        "punycode_or_unicode_host": ("RULE-URL-004", "HIGH", "URL hostname uses punycode or non-ASCII characters (possible lookalike domain)."),
        "double_url_encoding": ("RULE-URL-005", "HIGH", "URL contains double percent-encoding often used to obfuscate destinations."),
        "hyphenated_brand_pattern": ("RULE-URL-006", "HIGH", "Hostname combines a hyphen with a sensitive financial/utility keyword."),
        "url_shortener": ("RULE-URL-007", "MEDIUM", "URL uses a link shortener, hiding the final destination."),
        "high_risk_tld_pattern": ("RULE-URL-008", "MEDIUM", "Hostname ends with a TLD commonly abused in phishing campaigns."),
        "excessive_subdomains": ("RULE-URL-009", "MEDIUM", "Hostname has an unusually deep subdomain chain."),
        "unencrypted_http": ("RULE-URL-010", "LOW", "URL uses unencrypted HTTP rather than HTTPS."),
    }
    emitted_ids: set[str] = set()
    for url_info in scan.extracted_urls:
        for flag in url_info.flags:
            if flag not in flag_map:
                continue
            ind_id, sev, desc = flag_map[flag]
            if ind_id in emitted_ids:
                continue
            # Only flag plain HTTP when payment/login/brand cues exist or URL was scanned directly.
            if flag == "unencrypted_http" and scan.input_type != "url":
                lower_url = url_info.normalized_url.lower()
                if not any(k in lower_url for k in ("pay", "bill", "login", "kyc", "verify", "bank", "otp")):
                    continue
            emitted_ids.add(ind_id)
            findings.append(
                RuleIndicator(
                    indicator_id=ind_id,
                    category="suspicious_url",
                    description=desc,
                    severity=sev,
                    matched_evidence=url_info.raw_url[:160],
                )
            )
    return findings


def _eval_suspicious_qr(scan: ScanExtractionResult) -> list[RuleIndicator]:
    if scan.input_type != "qr" and not scan.upi_uris:
        return []
    findings: list[RuleIndicator] = []
    for uri in scan.upi_uris:
        note = (uri.transaction_note or "").lower()
        pa = (uri.payee_address or "").lower()
        if any(word in note or word in pa for word in ("refund", "cashback", "prize", "kyc", "disconnect", "fine", "customs")):
            findings.append(
                RuleIndicator(
                    indicator_id="RULE-QR-001",
                    category="suspicious_qr_destination",
                    description="UPI payment URI contains high-risk lure words in the payee handle or note.",
                    severity="HIGH",
                    matched_evidence=f"pa={uri.payee_address or 'unknown'}; tn={uri.transaction_note or ''}"[:160],
                )
            )
        elif uri.payee_address:
            findings.append(
                RuleIndicator(
                    indicator_id="RULE-QR-002",
                    category="suspicious_qr_destination",
                    description="QR encodes a UPI payment destination whose merchant ownership cannot be verified automatically.",
                    severity="LOW",
                    matched_evidence=f"pa={uri.payee_address}"[:160],
                )
            )
    if scan.input_type == "qr" and scan.extracted_urls:
        findings.append(
            RuleIndicator(
                indicator_id="RULE-QR-003",
                category="suspicious_qr_destination",
                description="QR code redirects to a web URL rather than a direct verified merchant payment handle.",
                severity="MEDIUM",
                matched_evidence=scan.extracted_urls[0].raw_url[:160],
            )
        )
    return findings


RULE_REGISTRY: tuple[DetectionRule, ...] = (
    DetectionRule("RULE-OTP-001", "otp_request", "CRITICAL", "OTP solicitation", RULE_ENGINE_VERSION, 35, _eval_otp_request),
    DetectionRule("RULE-PIN-001", "upi_pin_request", "CRITICAL", "UPI PIN solicitation", RULE_ENGINE_VERSION, 35, _eval_upi_pin_request),
    DetectionRule("RULE-CRED-001", "credential_harvesting", "CRITICAL", "Credential/remote-access request", RULE_ENGINE_VERSION, 35, _eval_credential_harvesting),
    DetectionRule("RULE-PAY-001", "payment_manipulation", "CRITICAL", "Collect/receive-money manipulation", RULE_ENGINE_VERSION, 32, _eval_payment_manipulation),
    DetectionRule("RULE-URG-001", "urgency_coercion", "HIGH", "Coercive urgency pressure", RULE_ENGINE_VERSION, 24, _eval_urgency_coercion),
    DetectionRule("RULE-SUSP-001", "fake_account_suspension", "HIGH", "Account/utility suspension threat", RULE_ENGINE_VERSION, 22, _eval_account_suspension),
    DetectionRule("RULE-URL-001", "suspicious_url", "HIGH", "Lexical URL anomaly", RULE_ENGINE_VERSION, 20, _eval_suspicious_urls),
    DetectionRule("RULE-QR-001", "suspicious_qr_destination", "HIGH", "Suspicious QR destination", RULE_ENGINE_VERSION, 22, _eval_suspicious_qr),
    DetectionRule("RULE-IMP-001", "impersonation", "MEDIUM", "Authority/brand impersonation cue", RULE_ENGINE_VERSION, 14, _eval_impersonation),
    DetectionRule("RULE-REW-001", "refund_reward_claim", "MEDIUM", "Unexpected refund/reward claim", RULE_ENGINE_VERSION, 18, _eval_refund_reward_claim),
)


def run_detection_rules(scan: ScanExtractionResult) -> list[RuleIndicator]:
    """Run all registered deterministic rules and deduplicate by indicator_id."""
    results: list[RuleIndicator] = []
    seen_ids: set[str] = set()
    for rule in RULE_REGISTRY:
        for indicator in rule.evaluate(scan):
            if indicator.indicator_id in seen_ids:
                continue
            seen_ids.add(indicator.indicator_id)
            results.append(indicator)
    return results
