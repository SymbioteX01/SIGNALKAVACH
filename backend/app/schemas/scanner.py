"""Pydantic schemas for multimodal threat scanning (Mission 03)."""

from typing import Literal

from pydantic import BaseModel, Field


ScanInputType = Literal["text", "url", "qr", "image"]


class TextScanRequest(BaseModel):
    """Input payload for POST /api/v1/scans/text."""

    content: str = Field(..., min_length=1, max_length=4000)


class UrlScanRequest(BaseModel):
    """Input payload for POST /api/v1/scans/url."""

    url: str = Field(..., min_length=1, max_length=2048)


class ParsedUrlDetails(BaseModel):
    """SSRF-safe structural breakdown of a URL without fetching it."""

    raw_url: str
    normalized_url: str
    scheme: str
    host: str
    port: int | None = None
    path: str
    query_keys: list[str] = Field(default_factory=list)
    has_userinfo: bool = False
    is_ip_literal: bool = False
    is_private_or_loopback_ip: bool = False
    is_punycode: bool = False
    is_shortener: bool = False
    has_double_encoding: bool = False
    has_suspicious_encoding: bool = False
    is_non_standard_port: bool = False
    flags: list[str] = Field(default_factory=list)


class ParsedUpiUri(BaseModel):
    """Structural breakdown of a upi://pay URI decoded from text or QR."""

    raw_uri: str
    payee_address: str | None = None
    payee_name: str | None = None
    amount: str | None = None
    transaction_note: str | None = None
    currency: str | None = None


class ExtractionMetadata(BaseModel):
    """Safe, non-secret metadata extracted from submitted input."""

    char_length: int = 0
    zero_width_removed: bool = False
    url_count: int = 0
    payment_id_count: int = 0
    image_format: str | None = None
    image_width: int | None = None
    image_height: int | None = None
    file_size_bytes: int | None = None
    ocr_status: Literal["not_applicable", "available", "unavailable", "failed"] = "not_applicable"
    ocr_note: str | None = None
    qr_payload_count: int = 0


class ScanExtractionResult(BaseModel):
    """Unified extracted representation passed to downstream rule/risk engines."""

    input_type: ScanInputType
    normalized_text: str
    extracted_urls: list[ParsedUrlDetails] = Field(default_factory=list)
    payment_identifiers: list[str] = Field(default_factory=list)
    upi_uris: list[ParsedUpiUri] = Field(default_factory=list)
    suspicious_phrases: list[str] = Field(default_factory=list)
    qr_raw_payloads: list[str] = Field(default_factory=list)
    metadata: ExtractionMetadata
