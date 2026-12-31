"""Seed 5 clearly labelled synthetic NIRMAAN 2027 demo scenarios into local SQLite.

Usage (from repo root):
    backend\\.venv\\Scripts\\python.exe scripts\\seed-demo-data.py
"""

import os
from pathlib import Path
import sys

REPO_ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = REPO_ROOT / "backend"
os.chdir(BACKEND_DIR)
sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy.orm import Session  # noqa: E402

from app.core.config import get_settings  # noqa: E402
from app.db.init_db import ensure_tables_created  # noqa: E402
from app.db.session import get_engine  # noqa: E402
from app.engines.explainability.service import generate_explanation  # noqa: E402
from app.engines.risk.scorer import calculate_risk_assessment  # noqa: E402
from app.engines.rules.registry import run_detection_rules  # noqa: E402
from app.models.entities import EvidenceFileRecord, IncidentRecord  # noqa: E402
from app.services.evidence_service import store_evidence_safely  # noqa: E402
from app.services.persistence import (  # noqa: E402
    add_incident_event,
    next_incident_reference,
    persist_scan,
)
from app.services.scanner_service import extract_from_text  # noqa: E402

SCENARIOS = [
    (
        "text",
        "[DEMO SCENARIO 1 - Legitimate] Hostel mess fee reminder for semester 6. "
        "Please pay via the official campus portal during office hours.",
    ),
    (
        "text",
        "[DEMO SCENARIO 2 - Suspicious Electricity Bill] URGENT: Your electricity will be "
        "disconnected tonight. Pay immediately at http://mseb-billpay.xyz/pay to avoid penalty.",
    ),
    (
        "text",
        "[DEMO SCENARIO 3 - Bank Impersonation + OTP] Dear customer, your SBI account will be "
        "blocked today. Update KYC now and share the OTP sent to your phone.",
    ),
    (
        "qr",
        "upi://pay?pa=kyc.refund@example&pn=FastRefund&am=3500&tn=claim%20cashback%20refund",
    ),
]


def main() -> None:
    settings = get_settings()
    ensure_tables_created()
    engine = get_engine()

    with Session(engine) as db:
        created_scan_ids: list[str] = []
        for input_type, content in SCENARIOS:
            extraction = extract_from_text(content, input_type=input_type)
            assessment = calculate_risk_assessment(run_detection_rules(extraction))
            explanation = generate_explanation(assessment, settings)
            record = persist_scan(db, extraction, assessment, explanation)
            created_scan_ids.append(record.id)
            print(f"Seeded scan {record.id} [{input_type}] -> {record.risk_level} ({record.risk_score}/100)")

        # Scenario 5: Already-reported incident requiring evidence preservation
        existing_demo = db.query(IncidentRecord).filter_by(title="[DEMO] Electricity bill scam").first()
        if existing_demo is None:
            ref = next_incident_reference(db)
            inc = IncidentRecord(
                reference=ref,
                title="[DEMO] Electricity bill scam",
                category="Utility Impersonation",
                severity="CRITICAL",
                status="ACTION_REQUIRED",
                amount_label="₹1,840",
                summary=(
                    "Synthetic demonstration scenario illustrating an urgent utility disconnection "
                    "SMS asking the user to pay via an unknown link and share an OTP."
                ),
                related_scan_id=created_scan_ids[1],
            )
            db.add(inc)
            db.flush()
            add_incident_event(db, inc.id, "incident_created", f"Demo incident {ref} seeded.", "warning")

            sample_bytes = (
                b"[SYNTHETIC DEMO EVIDENCE]\n"
                b"SMS: URGENT electricity disconnected tonight. Pay http://mseb-billpay.xyz/pay\n"
            )
            orig, stored, mime, size_b, digest = store_evidence_safely(
                storage_dir=settings.evidence_storage_dir,
                filename="demo-sms-transcript.txt",
                content_type="text/plain",
                data=sample_bytes,
                max_bytes=settings.max_upload_bytes,
            )
            db.add(
                EvidenceFileRecord(
                    incident_id=inc.id,
                    original_filename=orig,
                    stored_filename=stored,
                    mime_type=mime,
                    size_bytes=size_b,
                    sha256_hash=digest,
                )
            )
            add_incident_event(
                db,
                inc.id,
                "evidence_uploaded",
                f"Evidence attached: {orig} (SHA-256 prefix {digest[:16]}...).",
                "normal",
            )
            db.commit()
            print(f"Seeded incident {ref} ({inc.id}) with SHA-256 evidence digest {digest[:16]}...")
        else:
            print(f"Demo incident already present: {existing_demo.reference}")


if __name__ == "__main__":
    main()
