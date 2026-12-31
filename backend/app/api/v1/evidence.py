"""API v1 evidence upload and ReportLab PDF report generation routes (Mission 09)."""

import logging

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.session import get_db
from app.models.entities import EvidenceFileRecord, IncidentRecord, ScanRecord
from app.schemas.incidents import EvidenceFileResponse
from app.services.evidence_service import (
    EvidenceValidationError,
    generate_incident_pdf,
    store_evidence_safely,
)
from app.services.persistence import (
    add_incident_event,
    evidence_record_to_response,
    log_audit_event,
)

logger = logging.getLogger("signalkavach.evidence")

router = APIRouter(prefix="/incidents", tags=["evidence"])


@router.post(
    "/{incident_id}/evidence",
    response_model=EvidenceFileResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_evidence(
    incident_id: str,
    file: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
    db: Session = Depends(get_db),
) -> EvidenceFileResponse:
    incident = db.get(IncidentRecord, incident_id)
    if incident is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found.")

    raw = await file.read(settings.max_upload_bytes + 1)
    try:
        display_name, stored_name, mime_type, size_bytes, sha256_hash = store_evidence_safely(
            storage_dir=settings.evidence_storage_dir,
            filename=file.filename,
            content_type=file.content_type,
            data=raw,
            max_bytes=settings.max_upload_bytes,
        )
    except EvidenceValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    record = EvidenceFileRecord(
        incident_id=incident.id,
        original_filename=display_name,
        stored_filename=stored_name,
        mime_type=mime_type,
        size_bytes=size_bytes,
        sha256_hash=sha256_hash,
    )
    db.add(record)
    db.flush()

    add_incident_event(
        db,
        incident_id=incident.id,
        event_type="evidence_uploaded",
        description=f"Evidence uploaded: {display_name} (SHA-256 prefix {sha256_hash[:16]}...).",
        severity="normal",
    )
    log_audit_event(
        db,
        action="evidence.uploaded",
        resource_type="evidence",
        resource_id=record.id,
        details={"incident_id": incident.id, "size_bytes": size_bytes, "sha256": sha256_hash},
    )
    db.commit()
    db.refresh(record)
    return evidence_record_to_response(record)


@router.get("/{incident_id}/report", summary="Download incident evidence report as PDF")
def download_incident_report(
    incident_id: str,
    db: Session = Depends(get_db),
) -> Response:
    incident = db.get(IncidentRecord, incident_id)
    if incident is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found.")

    related_scan = db.get(ScanRecord, incident.related_scan_id) if incident.related_scan_id else None
    try:
        pdf_bytes = generate_incident_pdf(incident, related_scan)
    except Exception as exc:
        logger.error("PDF generation failed for %s (%s)", incident.reference, type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not generate PDF report.",
        ) from exc

    safe_ref = incident.reference.replace("/", "_").replace("\\", "_")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="SIGNALKAVACH-{safe_ref}.pdf"',
            "X-Content-Type-Options": "nosniff",
        },
    )
