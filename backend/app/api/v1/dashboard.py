"""API v1 dashboard aggregation summary endpoint."""

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.entities import IncidentRecord, ScanRecord
from app.schemas.incidents import DashboardSummaryResponse, RiskMixCounts
from app.services.persistence import incident_record_to_response, scan_record_to_response

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(db: Session = Depends(get_db)) -> DashboardSummaryResponse:
    total_scans = db.scalar(select(func.count()).select_from(ScanRecord)) or 0
    reported_incidents = db.scalar(select(func.count()).select_from(IncidentRecord)) or 0
    open_incidents = (
        db.scalar(
            select(func.count())
            .select_from(IncidentRecord)
            .where(IncidentRecord.status.notin_(["RESOLVED", "CLOSED"]))
        )
        or 0
    )

    risk_counts = RiskMixCounts()
    grouped = db.execute(
        select(ScanRecord.risk_level, func.count()).group_by(ScanRecord.risk_level)
    ).all()
    for level, count in grouped:
        if hasattr(risk_counts, level):
            setattr(risk_counts, level, int(count))

    recent_scans = db.scalars(
        select(ScanRecord).order_by(ScanRecord.created_at.desc()).limit(5)
    ).all()
    recent_incidents = db.scalars(
        select(IncidentRecord).order_by(IncidentRecord.created_at.desc()).limit(5)
    ).all()

    return DashboardSummaryResponse(
        total_scans=int(total_scans),
        high_risk_findings=risk_counts.HIGH,
        critical_risk_findings=risk_counts.CRITICAL,
        reported_incidents=int(reported_incidents),
        open_incidents=int(open_incidents),
        risk_mix=risk_counts,
        recent_scans=[scan_record_to_response(s) for s in recent_scans],
        recent_incidents=[incident_record_to_response(i) for i in recent_incidents],
    )
