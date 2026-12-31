"""Tests for Mission 09 evidence hashing, upload safety, and ReportLab PDF reports."""

import hashlib
import io

from fastapi.testclient import TestClient
from PIL import Image


def _make_png() -> bytes:
    img = Image.new("RGB", (64, 32), color=(16, 185, 129))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_evidence_upload_reproducible_sha256_and_pdf_report(client: TestClient) -> None:
    scan_resp = client.post(
        "/api/v1/scans/text",
        json={"content": "URGENT <script>alert(1)</script> electricity disconnected tonight. Share the OTP."},
    )
    scan_id = scan_resp.json()["id"]

    inc_resp = client.post(
        "/api/v1/incidents",
        json={
            "title": "Utility scam & XSS test",
            "category": "Utility Impersonation",
            "severity": "CRITICAL",
            "summary": "Received message with <b>markup</b> & suspicious OTP request.",
            "amount_label": "₹1,840",
            "related_scan_id": scan_id,
        },
    )
    inc_id = inc_resp.json()["id"]

    png_bytes = _make_png()
    expected_sha = hashlib.sha256(png_bytes).hexdigest()

    ev_resp = client.post(
        f"/api/v1/incidents/{inc_id}/evidence",
        files={"file": ("../../sms-proof.png", png_bytes, "image/png")},
    )
    assert ev_resp.status_code == 201
    ev = ev_resp.json()
    assert ev["original_filename"] == "sms-proof.png"
    assert ev["sha256_hash"] == expected_sha
    assert ev["size_bytes"] == len(png_bytes)

    pdf_resp = client.get(f"/api/v1/incidents/{inc_id}/report")
    assert pdf_resp.status_code == 200
    assert pdf_resp.headers["content-type"] == "application/pdf"
    assert pdf_resp.content.startswith(b"%PDF-")
    assert len(pdf_resp.content) > 1000


def test_evidence_rejects_spoofed_signature_and_bad_extension(client: TestClient) -> None:
    inc_resp = client.post(
        "/api/v1/incidents",
        json={
            "title": "Upload validation test",
            "category": "Test",
            "severity": "LOW",
            "summary": "Testing invalid evidence upload rejection safely.",
        },
    )
    inc_id = inc_resp.json()["id"]

    spoofed = client.post(
        f"/api/v1/incidents/{inc_id}/evidence",
        files={"file": ("evil.pdf", b"not a pdf", "application/pdf")},
    )
    assert spoofed.status_code == 400

    bad_ext = client.post(
        f"/api/v1/incidents/{inc_id}/evidence",
        files={"file": ("shell.exe", b"MZ...", "application/octet-stream")},
    )
    assert bad_ext.status_code == 400


def test_evidence_404_for_unknown_incident(client: TestClient) -> None:
    resp = client.get("/api/v1/incidents/nonexistent/report")
    assert resp.status_code == 404
