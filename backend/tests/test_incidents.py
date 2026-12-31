"""Tests for Mission 08 persistence, incident CRUD, timeline, dashboard summary, and Alembic."""

import subprocess
import sys
from pathlib import Path

from fastapi.testclient import TestClient


def test_scan_persists_and_appears_in_list_and_dashboard(client: TestClient) -> None:
    created = client.post(
        "/api/v1/scans/text",
        json={"content": "URGENT: Electricity disconnected tonight. Share the OTP via http://mseb-pay.xyz/bill"},
    )
    assert created.status_code == 200
    scan_id = created.json()["id"]
    assert scan_id

    fetched = client.get(f"/api/v1/scans/{scan_id}")
    assert fetched.status_code == 200
    assert fetched.json()["assessment"]["risk_level"] == "CRITICAL"

    summary = client.get("/api/v1/dashboard/summary")
    assert summary.status_code == 200
    data = summary.json()
    assert data["total_scans"] == 1
    assert data["critical_risk_findings"] == 1


def test_incident_lifecycle_and_timeline_persistence(client: TestClient) -> None:
    scan_resp = client.post(
        "/api/v1/scans/text",
        json={"content": "Enter your UPI PIN to receive cashback refund immediately."},
    )
    scan_id = scan_resp.json()["id"]

    created = client.post(
        "/api/v1/incidents",
        json={
            "title": "Fake refund UPI lure",
            "category": "Payment Manipulation",
            "severity": "HIGH",
            "summary": "Received a suspicious collect request asking for UPI PIN.",
            "amount_label": "₹3,500",
            "related_scan_id": scan_id,
        },
    )
    assert created.status_code == 201
    inc = created.json()
    assert inc["reference"] == "INC-001"
    assert inc["status"] == "OPEN"
    assert len(inc["events"]) == 2  # created + scan_linked

    updated = client.patch(
        f"/api/v1/incidents/{inc['id']}",
        json={"status": "ACTION_REQUIRED", "note": "Called bank helpline"},
    )
    assert updated.status_code == 200
    body = updated.json()
    assert body["status"] == "ACTION_REQUIRED"
    assert len(body["events"]) == 3
    assert "Called bank helpline" in body["events"][-1]["description"]

    filtered = client.get("/api/v1/incidents", params={"status": "ACTION_REQUIRED", "q": "INC-001"})
    assert filtered.status_code == 200
    assert len(filtered.json()) == 1


def test_invalid_incident_status_and_missing_scan_rejected(client: TestClient) -> None:
    bad_scan = client.post(
        "/api/v1/incidents",
        json={
            "title": "Bad linked scan",
            "category": "Test",
            "severity": "LOW",
            "summary": "Attempt to reference non-existent scan ID.",
            "related_scan_id": "missing-id",
        },
    )
    assert bad_scan.status_code == 400

    created = client.post(
        "/api/v1/incidents",
        json={
            "title": "Status validation case",
            "category": "Test",
            "severity": "LOW",
            "summary": "Testing invalid status transitions rejected by Pydantic.",
        },
    )
    inc_id = created.json()["id"]
    bad_status = client.patch(f"/api/v1/incidents/{inc_id}", json={"status": "INVALID_STATE"})
    assert bad_status.status_code == 422


def test_alembic_initial_migration_upgrades_clean_sqlite(tmp_path: Path) -> None:
    backend_dir = Path(__file__).resolve().parents[1]
    db_file = tmp_path / "alembic_test.db"
    env = {"DATABASE_URL": f"sqlite:///{db_file.as_posix()}"}
    import os

    merged = os.environ.copy()
    merged.update(env)
    result = subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=str(backend_dir),
        env=merged,
        capture_output=True,
        text=True,
        timeout=30,
        check=False,
    )
    assert result.returncode == 0, result.stderr
    assert db_file.exists()
