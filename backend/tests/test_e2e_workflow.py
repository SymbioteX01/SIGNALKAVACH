"""End-to-end product workflow test covering Mission 10 integration journey."""

import hashlib

from fastapi.testclient import TestClient


def test_complete_detect_explain_prevent_respond_journey(client: TestClient) -> None:
    # 1. Health check
    health = client.get("/api/v1/health")
    assert health.status_code == 200
    assert health.json()["status"] == "healthy"

    # 2. Submit suspicious electricity scam text
    scan_resp = client.post(
        "/api/v1/scans/text",
        json={
            "content": (
                "URGENT: Your electricity will be disconnected tonight. "
                "Pay via http://mseb-bill.xyz/pay and share the OTP."
            )
        },
    )
    assert scan_resp.status_code == 200
    scan = scan_resp.json()
    assert scan["id"]
    assert scan["assessment"]["risk_level"] == "CRITICAL"
    assert scan["assessment"]["is_probability"] is False
    assert scan["explanation"]["provider"] == "local-fallback"
    assert scan["explanation"]["ai_status"] == "unconfigured"

    # 3. Verify scan persists in history
    history = client.get("/api/v1/scans")
    assert history.status_code == 200
    assert any(item["id"] == scan["id"] for item in history.json())

    # 4. Create incident linked to scan
    inc_resp = client.post(
        "/api/v1/incidents",
        json={
            "title": "Electricity disconnection scam SMS",
            "category": "Utility Impersonation",
            "severity": scan["assessment"]["risk_level"],
            "summary": "Received urgent disconnection SMS requesting OTP and unknown link payment.",
            "amount_label": "₹1,840",
            "related_scan_id": scan["id"],
        },
    )
    assert inc_resp.status_code == 201
    incident = inc_resp.json()
    assert incident["reference"] == "INC-001"

    # 5. Attach UTF-8 evidence transcript and verify reproducible SHA-256
    evidence_bytes = b"Original SMS copy for incident review."
    ev_resp = client.post(
        f"/api/v1/incidents/{incident['id']}/evidence",
        files={"file": ("sms-copy.txt", evidence_bytes, "text/plain")},
    )
    assert ev_resp.status_code == 201
    assert ev_resp.json()["sha256_hash"] == hashlib.sha256(evidence_bytes).hexdigest()

    # 6. Update status & timeline
    upd = client.patch(
        f"/api/v1/incidents/{incident['id']}",
        json={"status": "ACTION_REQUIRED", "note": "Advised user to dial 1930"},
    )
    assert upd.status_code == 200
    assert upd.json()["status"] == "ACTION_REQUIRED"
    assert len(upd.json()["events"]) == 4  # created + scan_linked + evidence_uploaded + updated

    # 7. Download PDF report
    pdf = client.get(f"/api/v1/incidents/{incident['id']}/report")
    assert pdf.status_code == 200
    assert pdf.headers["content-type"] == "application/pdf"
    assert pdf.content.startswith(b"%PDF-")

    # 8. Dashboard summary reflects all live data accurately
    summary = client.get("/api/v1/dashboard/summary")
    assert summary.status_code == 200
    s = summary.json()
    assert s["total_scans"] == 1
    assert s["critical_risk_findings"] == 1
    assert s["reported_incidents"] == 1
    assert s["open_incidents"] == 1
