"""SSRF-safe URL and UPI payment URI parsing.

This module performs pure lexical and structural analysis only.
It NEVER performs DNS resolution or outbound HTTP/network requests.
"""

import ipaddress
import re
from urllib.parse import parse_qs, unquote, urlsplit

from app.schemas.scanner import ParsedUpiUri, ParsedUrlDetails

_URL_REGEX = re.compile(
    r"(?:https?://|upi://pay\?)[^\s<>'\"`\]\)]+",
    re.IGNORECASE,
)

_SHORTENER_DOMAINS = frozenset(
    {
        "bit.ly",
        "tinyurl.com",
        "t.co",
        "rb.gy",
        "is.gd",
        "cutt.ly",
        "shorturl.at",
        "goo.gl",
        "ow.ly",
        "tiny.cc",
    }
)

_BRAND_KEYWORDS = (
    "sbi",
    "hdfc",
    "icici",
    "axis",
    "kotak",
    "pnb",
    "paytm",
    "phonepe",
    "gpay",
    "npci",
    "bhim",
    "uidai",
    "aadhaar",
    "income-tax",
    "incometax",
    "kyc",
    "billdesk",
    "electricity",
    "mseb",
    "mahadiscom",
)

_SUSPICIOUS_TLDS = frozenset(
    {
        ".xyz",
        ".top",
        ".click",
        ".link",
        ".buzz",
        ".rest",
        ".gq",
        ".tk",
        ".ml",
        ".cf",
        ".ga",
        ".work",
        ".support",
        ".zip",
    }
)

_DOUBLE_ENCODE_REGEX = re.compile(r"%25[0-9a-fA-F]{2}")
_HEX_OBFUSCATION_REGEX = re.compile(r"%(?:2e|2f|40|5c|00|0d|0a)", re.IGNORECASE)
_DECIMAL_IP_HOST_REGEX = re.compile(r"^\d{8,10}$")
_HEX_IP_HOST_REGEX = re.compile(r"^0x[0-9a-fA-F]+$")


def extract_urls_from_text(text: str) -> list[str]:
    """Extract raw http(s) and upi://pay URLs from text without duplicates."""
    seen: set[str] = set()
    urls: list[str] = []
    for match in _URL_REGEX.findall(text):
        cleaned = match.rstrip(".,;:!?)")
        if cleaned and cleaned not in seen:
            seen.add(cleaned)
            urls.append(cleaned)
    return urls


def parse_upi_uri(raw_uri: str) -> ParsedUpiUri:
    """Parse a UPI payment URI into structured fields without initiating payment."""
    parts = urlsplit(raw_uri.strip())
    params = parse_qs(parts.query, keep_blank_values=False)

    def first(key: str) -> str | None:
        values = params.get(key)
        return values[0][:120] if values else None

    return ParsedUpiUri(
        raw_uri=raw_uri.strip()[:512],
        payee_address=first("pa"),
        payee_name=first("pn"),
        amount=first("am"),
        transaction_note=first("tn"),
        currency=first("cu"),
    )


def _strip_credentials_from_url(raw_url: str) -> str:
    """Mask any user:pass@ component before echoing a URL back in API output."""
    parts = urlsplit(raw_url)
    if "@" not in parts.netloc:
        return raw_url
    host_part = parts.netloc.rsplit("@", 1)[-1]
    return f"{parts.scheme}://[REDACTED]@{host_part}{parts.path}"


def _inspect_ip(hostname: str) -> tuple[bool, bool]:
    """Return (is_ip_literal, is_private_or_loopback)."""
    stripped = hostname.strip("[]")
    if _DECIMAL_IP_HOST_REGEX.match(stripped) or _HEX_IP_HOST_REGEX.match(stripped):
        return True, False
    try:
        ip_obj = ipaddress.ip_address(stripped)
        is_internal = (
            ip_obj.is_private
            or ip_obj.is_loopback
            or ip_obj.is_link_local
            or ip_obj.is_reserved
            or ip_obj.is_unspecified
        )
        return True, is_internal
    except ValueError:
        return False, False


def parse_url_safely(raw_url: str) -> ParsedUrlDetails:
    """Lexically validate and inspect a URL without making any network request."""
    candidate = raw_url.strip()
    if any(ch in candidate for ch in ("\r", "\n", "\x00")):
        raise ValueError("URL contains forbidden control characters.")

    parts = urlsplit(candidate)
    scheme = parts.scheme.lower()
    if scheme not in {"http", "https"}:
        raise ValueError(f"Unsupported URL scheme '{scheme or 'none'}'. Only http and https are accepted.")

    raw_host = parts.hostname or ""
    if not raw_host:
        raise ValueError("URL is missing a valid hostname.")

    host = raw_host.lower().rstrip(".")
    flags: list[str] = []

    has_userinfo = "@" in parts.netloc
    if has_userinfo:
        flags.append("userinfo_in_authority")

    is_ip_literal, is_private_ip = _inspect_ip(host)
    if is_ip_literal:
        flags.append("ip_literal_host")
    if is_private_ip:
        flags.append("private_or_loopback_ip")

    is_punycode = "xn--" in host or any(ord(ch) > 127 for ch in host)
    if is_punycode:
        flags.append("punycode_or_unicode_host")

    is_shortener = host in _SHORTENER_DOMAINS
    if is_shortener:
        flags.append("url_shortener")

    port: int | None = None
    try:
        port = parts.port
    except ValueError as exc:
        raise ValueError("URL contains an invalid port number.") from exc

    is_non_standard_port = port is not None and port not in {80, 443}
    if is_non_standard_port:
        flags.append("non_standard_port")

    if scheme == "http":
        flags.append("unencrypted_http")

    subdomain_count = max(0, host.count(".") - 1)
    if subdomain_count >= 3 and not is_ip_literal:
        flags.append("excessive_subdomains")

    if "-" in host and any(brand in host for brand in _BRAND_KEYWORDS):
        flags.append("hyphenated_brand_pattern")

    if any(host.endswith(tld) for tld in _SUSPICIOUS_TLDS):
        flags.append("high_risk_tld_pattern")

    lower_path = parts.path.lower()
    if any(brand in lower_path for brand in _BRAND_KEYWORDS) and not is_ip_literal:
        if host.endswith(".example") is False and not any(host == f"{b}.com" for b in _BRAND_KEYWORDS):
            flags.append("brand_keyword_in_path")

    has_double_encoding = bool(_DOUBLE_ENCODE_REGEX.search(candidate))
    if has_double_encoding:
        flags.append("double_url_encoding")

    has_suspicious_encoding = bool(_HEX_OBFUSCATION_REGEX.search(candidate))
    if has_suspicious_encoding:
        flags.append("suspicious_percent_encoding")

    # Normalize safely without exposing embedded credentials.
    redacted_raw = _strip_credentials_from_url(candidate)
    safe_path = unquote(parts.path) if not has_double_encoding else parts.path
    port_suffix = f":{port}" if port is not None and port not in {80, 443} else ""
    normalized_url = f"{scheme}://{host}{port_suffix}{parts.path}"
    if parts.query:
        normalized_url = f"{normalized_url}?{parts.query}"

    query_keys = sorted({k for k in parse_qs(parts.query, keep_blank_values=True).keys()})[:20]

    return ParsedUrlDetails(
        raw_url=redacted_raw[:2048],
        normalized_url=normalized_url[:2048],
        scheme=scheme,
        host=host[:255],
        port=port,
        path=safe_path[:512],
        query_keys=query_keys,
        has_userinfo=has_userinfo,
        is_ip_literal=is_ip_literal,
        is_private_or_loopback_ip=is_private_ip,
        is_punycode=is_punycode,
        is_shortener=is_shortener,
        has_double_encoding=has_double_encoding,
        has_suspicious_encoding=has_suspicious_encoding,
        is_non_standard_port=is_non_standard_port,
        flags=flags,
    )
