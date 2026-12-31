"""API v1 incident management routes (Mission 08)."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.entities import IncidentRecord, ScanRecord
from app.schemas.incidents import (
    CreateIncidentRequest,
    IncidentResponse,
    UpdateIncidentRequest,
)
from app.services.persistence import (
    DEFAULT_PROFILE_SCOPE,
    add_incident_event,
    incident_record_to_response,
    log_audit_event,
    next_incident_reference,
)

router = APIRouter(prefix="/incidents", tags=["incidents"])


@router.post("", response_model=IncidentResponse, status_code=status.HTTP_201_CREATED)
def create_incident(payload: CreateIncidentRequest, db: Session = Depends(get_db)) -> IncidentResponse:
    if payload.related_scan_id:
        scan = db.get(ScanRecord, payload.related_scan_id)
        if scan is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Referenced related_scan_id does not exist.",
            )

    reference = next_incident_reference(db)
    record = IncidentRecord(
        reference=reference,
        title=payload.title.strip(),
        category=payload.category.strip(),
        severity=payload.severity,
        status="OPEN",
        amount_label=payload.amount_label.strip() if payload.amount_label else None,
        summary=payload.summary.strip(),
        profile_scope=DEFAULT_PROFILE_SCOPE,
        related_scan_id=payload.related_scan_id,
    )
    db.add(record)
    db.flush()

    add_incident_event(
        db,
        incident_id=record.id,
        event_type="incident_created",
        description=f"Incident {reference} logged in SIGNALKAVACH ({record.severity}).",
        severity="warning" if record.severity in {"HIGH", "CRITICAL"} else "normal",
    )
    if payload.related_scan_id:
        add_incident_event(
            db,
            incident_id=record.id,
            event_type="scan_linked",
            description=f"Linked scan analysis {payload.related_scan_id}.",
            severity="normal",
        )
    log_audit_event(
        db,
        action="incident.created",
        resource_type="incident",
        resource_id=record.id,
        details={"reference": reference, "severity": record.severity},
    )
    db.commit()
    db.refresh(record)
    return incident_record_to_response(record)


@router.get("", response_model=list[IncidentResponse])
def list_incidents(
    status_filter: str | None = Query(default=None, alias="status"),
    q: str | None = Query(default=None, max_length=120),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> list[IncidentResponse]:
    stmt = select(IncidentRecord)
    if status_filter and status_filter.upper() != "ALL":
        stmt = stmt.where(IncidentRecord.status == status_filter.upper())
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                IncidentRecord.reference.ilike(pattern),
                IncidentRecord.title.ilike(pattern),
                IncidentRecord.category.ilike(pattern),
            )
        )
    stmt = stmt.order_by(IncidentRecord.created_at.desc()).limit(limit).offset(offset)
    records = db.scalars(stmt).all()
    return [incident_record_to_response(r) for r in records]


@router.get("/{incident_id}", response_model=IncidentResponse)
def get_incident(incident_id: str, db: Session = Depends(get_db)) -> IncidentResponse:
    record = db.get(IncidentRecord, incident_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found.")
    return incident_record_to_response(record)


@router.patch("/{incident_id}", response_model=IncidentResponse)
def update_incident(
    incident_id: str,
    payload: UpdateIncidentRequest,
    db: Session = Depends(get_db),
) -> IncidentResponse:
    record = db.get(IncidentRecord, incident_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found.")

    changes: list[str] = []
    if payload.status and payload.status != record.status:
        old_status = record.status
        record.status = payload.status
        changes.append(f"Status changed from {old_status} to {payload.status}")
    if payload.severity and payload.severity != record.severity:
        old_sev = record.severity
        record.severity = payload.severity
        changes.append(f"Severity changed from {old_sev} to {payload.severity}")

    if not changes and not (payload.note and payload.note.strip()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No valid status, severity, or note change supplied.",
        )

    note_suffix = f" — {payload.note.strip()}" if payload.note and payload.note.strip() else ""
    description = ("; ".join(changes) if changes else "Case note added") + note_suffix
    add_incident_event(
        db,
        incident_id=record.id,
        event_type="incident_updated",
        description=description,
        severity="normal",
    )
    log_audit_event(
        db,
        action="incident.updated",
        resource_type="incident",
        resource_id=record.id,
        details={"status": record.status, "severity": record.severity},
    )
    db.commit()
    db.refresh(record)
    return incident_record_to_response(record)
