"""Tests for Mission 03 multimodal threat scanner extraction endpoints."""

import io

from fastapi.testclient import TestClient
from PIL import Image
import qrcode


def _make_qr_png(payload: str) -> bytes:
    img = qrcode.make(payload)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _make_plain_png(width: int = 80, height: int = 40) -> bytes:
    img = Image.new("RGB", (width, height), color=(16, 24, 39))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_text_scan_extracts_urls_upi_and_normalizes_zero_width(client: TestClient) -> None:
    response = client.post(
        "/api/v1/scans/text",
        json={
            "content": (
                "Urgent: share\u200b the OTP! Electricity disconnected tonight. "
                "Pay via http://power-bill.example/pay or billdesk.help@example "
                "or mail support@gmail.com."
            )
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["input_type"] == "text"
    assert body["metadata"]["zero_width_removed"] is True
    assert body["metadata"]["url_count"] == 1
    assert body["extracted_urls"][0]["host"] == "power-bill.example"
    assert "billdesk.help@example" in body["payment_identifiers"]
    assert "support@gmail.com" not in body["payment_identifiers"]
    assert "share the otp" in body["suspicious_phrases"]
    assert "disconnected tonight" in body["suspicious_phrases"]


def test_text_scan_rejects_blank_input(client: TestClient) -> None:
    response = client.post("/api/v1/scans/text", json={"content": "    "})
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "bad_request"


def test_url_scan_detects_ssrf_userinfo_encoding_and_redacts_credentials(client: TestClient) -> None:
    response = client.post(
        "/api/v1/scans/url",
        json={"url": "http://sbi:secretpass@127.0.0.1:8080/login%252fpay?next=1"},
    )
    assert response.status_code == 200
    url_info = response.json()["extracted_urls"][0]
    assert "secretpass" not in url_info["raw_url"]
    assert "[REDACTED]@" in url_info["raw_url"]
    assert url_info["is_ip_literal"] is True
    assert url_info["is_private_or_loopback_ip"] is True
    assert url_info["has_userinfo"] is True
    assert url_info["is_non_standard_port"] is True
    assert url_info["has_double_encoding"] is True
    assert "private_or_loopback_ip" in url_info["flags"]


def test_url_scan_detects_punycode_and_shortener(client: TestClient) -> None:
    puny = client.post("/api/v1/scans/url", json={"url": "https://xn--pypal-4ve.example/login"})
    assert puny.status_code == 200
    assert puny.json()["extracted_urls"][0]["is_punycode"] is True

    short = client.post("/api/v1/scans/url", json={"url": "https://bit.ly/3fake12"})
    assert short.status_code == 200
    assert short.json()["extracted_urls"][0]["is_shortener"] is True


def test_url_scan_rejects_unsafe_schemes(client: TestClient) -> None:
    for bad in ("javascript:alert(1)", "file:///etc/passwd", "data:text/html,hi"):
        response = client.post("/api/v1/scans/url", json={"url": bad})
        assert response.status_code == 400


def test_qr_scan_decodes_upi_uri_from_real_png(client: TestClient) -> None:
    qr_bytes = _make_qr_png("upi://pay?pa=merchant.fake@example&pn=PowerDesk&am=1840&cu=INR")
    response = client.post(
        "/api/v1/scans/qr",
        files={"file": ("../../evil_name.png", qr_bytes, "image/png")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["input_type"] == "qr"
    assert body["metadata"]["qr_payload_count"] == 1
    assert body["upi_uris"][0]["payee_address"] == "merchant.fake@example"
    assert body["upi_uris"][0]["amount"] == "1840"
    assert "merchant.fake@example" in body["payment_identifiers"]


def test_qr_scan_rejects_spoofed_signature_and_bad_extension(client: TestClient) -> None:
    spoofed = client.post(
        "/api/v1/scans/qr",
        files={"file": ("fake.png", b"not actually a png file", "image/png")},
    )
    assert spoofed.status_code == 400
    assert "signature" in spoofed.json()["error"]["message"].lower()

    bad_ext = client.post(
        "/api/v1/scans/qr",
        files={"file": ("script.svg", b"<svg></svg>", "image/svg+xml")},
    )
    assert bad_ext.status_code == 400


def test_qr_scan_rejects_oversized_upload(client: TestClient) -> None:
    oversized = b"\x89PNG\r\n\x1a\n" + (b"\x00" * (5 * 1024 * 1024 + 10))
    response = client.post(
        "/api/v1/scans/qr",
        files={"file": ("huge.png", oversized, "image/png")},
    )
    assert response.status_code == 400
    assert "size" in response.json()["error"]["message"].lower()


def test_screenshot_scan_reports_honest_ocr_status(client: TestClient) -> None:
    png_bytes = _make_plain_png()
    response = client.post(
        "/api/v1/scans/image",
        files={"file": ("shot.png", png_bytes, "image/png")},
    )
    assert response.status_code == 200
    meta = response.json()["metadata"]
    assert meta["image_format"] == "PNG"
    assert meta["image_width"] == 80
    assert meta["image_height"] == 40
    assert meta["ocr_status"] in {"available", "unavailable", "failed"}
