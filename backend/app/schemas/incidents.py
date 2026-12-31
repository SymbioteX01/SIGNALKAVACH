"""Pydantic schemas for incidents, events, evidence metadata, and dashboard summary."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.api.v1.scans_models import FullScanAnalysis

IncidentStatus = Literal["OPEN", "UNDER_REVIEW", "ACTION_REQUIRED", "RESOLVED", "CLOSED"]
IncidentSeverity = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]


class CreateIncidentRequest(BaseModel):
    title: str = Field(..., min_length=4, max_length=160)
    category: str = Field(..., min_length=2, max_length=80)
    severity: IncidentSeverity = "HIGH"
    summary: str = Field(..., min_length=10, max_length=2000)
    amount_label: str | None = Field(default=None, max_length=40)
    related_scan_id: str | None = Field(default=None, max_length=36)


class UpdateIncidentRequest(BaseModel):
    status: IncidentStatus | None = None
    severity: IncidentSeverity | None = None
    note: str | None = Field(default=None, max_length=500)


class IncidentEventResponse(BaseModel):
    id: str
    event_type: str
    description: str
    severity: str
    created_at: datetime


class EvidenceFileResponse(BaseModel):
    id: str
    original_filename: str
    mime_type: str
    size_bytes: int
    sha256_hash: str
    uploaded_at: datetime


class IncidentResponse(BaseModel):
    id: str
    reference: str
    title: str
    category: str
    severity: IncidentSeverity
    status: IncidentStatus
    amount_label: str | None = None
    summary: str
    related_scan_id: str | None = None
    created_at: datetime
    updated_at: datetime
    events: list[IncidentEventResponse] = Field(default_factory=list)
    evidence_files: list[EvidenceFileResponse] = Field(default_factory=list)


class RiskMixCounts(BaseModel):
    LOW: int = 0
    MEDIUM: int = 0
    HIGH: int = 0
    CRITICAL: int = 0


class DashboardSummaryResponse(BaseModel):
    total_scans: int
    high_risk_findings: int
    critical_risk_findings: int
    reported_incidents: int
    open_incidents: int
    risk_mix: RiskMixCounts
    recent_scans: list[FullScanAnalysis] = Field(default_factory=list)
    recent_incidents: list[IncidentResponse] = Field(default_factory=list)
