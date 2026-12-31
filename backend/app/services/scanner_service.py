"""Unified multimodal extraction pipeline for text, URLs, QR codes, and images."""

import re
import unicodedata

from app.schemas.scanner import (
    ExtractionMetadata,
    ParsedUpiUri,
    ParsedUrlDetails,
    ScanExtractionResult,
)
from app.services.image_scanner import (
    decode_qr_payloads,
    run_ocr_if_available,
    validate_image_upload,
)
from app.services.url_parser import extract_urls_from_text, parse_upi_uri, parse_url_safely

_ZERO_WIDTH_CHARS = re.compile(r"[\u200b\u200c\u200d\u2060\ufeff]")
_WHITESPACE = re.compile(r"[ \t\r\f\v]+")
_UPI_ID_REGEX = re.compile(
    r"\b[a-zA-Z0-9._-]{2,64}@[a-zA-Z][a-zA-Z0-9.-]{1,32}\b"
)

_PHRASE_PATTERNS = (
    "share the otp",
    "send otp",
    "enter your otp",
    "upi pin",
    "enter pin",
    "disconnected tonight",
    "power cut",
    "account suspended",
    "account blocked",
    "kyc expired",
    "update kyc",
    "verify immediately",
    "urgent action",
    "limited time",
    "cashback refund",
    "lottery winner",
    "claim reward",
    "collect request",
    "anydesk",
    "teamviewer",
    "rustdesk",
    "customs fee",
)


def normalize_text(raw: str) -> tuple[str, bool]:
    """Apply NFKC normalization and strip invisible zero-width evasion characters."""
    has_zw = bool(_ZERO_WIDTH_CHARS.search(raw))
    cleaned = _ZERO_WIDTH_CHARS.sub("", raw)
    normalized = unicodedata.normalize("NFKC", cleaned)
    lines = [_WHITESPACE.sub(" ", line).strip() for line in normalized.splitlines()]
    return "\n".join(line for line in lines if line).strip(), has_zw


def _extract_payment_identifiers(text: str) -> list[str]:
    """Extract candidate UPI handles while excluding obvious email domains."""
    common_email_domains = {"gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "icloud.com"}
    seen: set[str] = set()
    ids: list[str] = []
    for candidate in _UPI_ID_REGEX.findall(text):
        lower = candidate.lower()
        domain = lower.split("@", 1)[-1]
        if domain in common_email_domains:
            continue
        if lower not in seen:
            seen.add(lower)
            ids.append(candidate)
    return ids[:20]


def _extract_suspicious_phrases(text: str) -> list[str]:
    lowered = text.lower()
    return [phrase for phrase in _PHRASE_PATTERNS if phrase in lowered]


def extract_from_text(content: str, input_type: str = "text") -> ScanExtractionResult:
    """Extract URLs, UPI handles, URIs, and notable phrases from text."""
    normalized, zw_removed = normalize_text(content)
    raw_urls = extract_urls_from_text(normalized)

    parsed_urls: list[ParsedUrlDetails] = []
    upi_uris: list[ParsedUpiUri] = []
    payment_ids = _extract_payment_identifiers(normalized)

    for raw_url in raw_urls:
        if raw_url.lower().startswith("upi://"):
            upi = parse_upi_uri(raw_url)
            upi_uris.append(upi)
            if upi.payee_address and upi.payee_address not in payment_ids:
                payment_ids.append(upi.payee_address)
        else:
            try:
                parsed_urls.append(parse_url_safely(raw_url))
            except ValueError:
                continue

    return ScanExtractionResult(
        input_type=input_type,  # type: ignore[arg-type]
        normalized_text=normalized,
        extracted_urls=parsed_urls,
        payment_identifiers=payment_ids[:20],
        upi_uris=upi_uris,
        suspicious_phrases=_extract_suspicious_phrases(normalized),
        metadata=ExtractionMetadata(
            char_length=len(normalized),
            zero_width_removed=zw_removed,
            url_count=len(parsed_urls),
            payment_id_count=len(payment_ids),
        ),
    )


def extract_from_url(url: str) -> ScanExtractionResult:
    """Validate and inspect a single URL without performing outbound requests."""
    parsed = parse_url_safely(url)
    return ScanExtractionResult(
        input_type="url",
        normalized_text=parsed.normalized_url,
        extracted_urls=[parsed],
        suspicious_phrases=_extract_suspicious_phrases(parsed.normalized_url),
        metadata=ExtractionMetadata(
            char_length=len(parsed.normalized_url),
            url_count=1,
        ),
    )


def extract_from_qr(
    filename: str | None,
    content_type: str | None,
    image_bytes: bytes,
    max_bytes: int,
) -> ScanExtractionResult:
    """Validate an uploaded image, decode QR payload(s), and run common extraction."""
    img_fmt, width, height, safe_ext = validate_image_upload(
        filename=filename,
        content_type=content_type,
        data=image_bytes,
        max_bytes=max_bytes,
    )
    payloads = decode_qr_payloads(image_bytes, safe_ext)
    joined_text = "\n".join(payloads)
    result = extract_from_text(joined_text, input_type="qr") if joined_text else ScanExtractionResult(
        input_type="qr",
        normalized_text="",
        metadata=ExtractionMetadata(),
    )
    result.qr_raw_payloads = payloads
    result.metadata.image_format = img_fmt
    result.metadata.image_width = width
    result.metadata.image_height = height
    result.metadata.file_size_bytes = len(image_bytes)
    result.metadata.qr_payload_count = len(payloads)
    return result


def extract_from_screenshot(
    filename: str | None,
    content_type: str | None,
    image_bytes: bytes,
    max_bytes: int,
) -> ScanExtractionResult:
    """Validate a screenshot and run OCR when Tesseract is available on host."""
    img_fmt, width, height, safe_ext = validate_image_upload(
        filename=filename,
        content_type=content_type,
        data=image_bytes,
        max_bytes=max_bytes,
    )
    ocr_status, extracted_text, ocr_note = run_ocr_if_available(image_bytes, safe_ext)
    result = (
        extract_from_text(extracted_text, input_type="image")
        if extracted_text
        else ScanExtractionResult(
            input_type="image",
            normalized_text="",
            metadata=ExtractionMetadata(),
        )
    )
    result.metadata.image_format = img_fmt
    result.metadata.image_width = width
    result.metadata.image_height = height
    result.metadata.file_size_bytes = len(image_bytes)
    result.metadata.ocr_status = ocr_status  # type: ignore[assignment]
    result.metadata.ocr_note = ocr_note
    return result
