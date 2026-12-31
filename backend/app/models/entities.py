"""SQLAlchemy 2.0 ORM entities for SIGNALKAVACH (Mission 08 & 09).

Never stores OTPs, UPI PINs, banking passwords, or card CVVs.
"""

from datetime import datetime, timezone
import uuid

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _new_id() -> str:
    return str(uuid.uuid4())


class ScanRecord(Base):
    """Persisted threat scan analysis record."""

    __tablename__ = "scans"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_id)
    input_type: Mapped[str] = mapped_column(String(16), nullable=False, index=True)
    normalized_text: Mapped[str] = mapped_column(Text, nullable=False, default="")
    extracted_urls_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    payment_identifiers_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    qr_payloads_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    metadata_json: Mapped[str] = mapped_column(Text, nullable=False, default="{}")
    risk_score: Mapped[int] = mapped_column(Integer, nullable=False, default=0, index=True)
    risk_level: Mapped[str] = mapped_column(String(16), nullable=False, default="LOW", index=True)
    scoring_authority: Mapped[str] = mapped_column(String(48), nullable=False, default="deterministic-rules-v1")
    rule_version: Mapped[str] = mapped_column(String(24), nullable=False, default="1.0.0")
    risk_model_version: Mapped[str] = mapped_column(String(24), nullable=False, default="1.0.0")
    explanation_json: Mapped[str] = mapped_column(Text, nullable=False, default="{}")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utc_now, index=True)

    indicators: Mapped[list["ScanIndicatorRecord"]] = relationship(
        back_populates="scan",
        cascade="all, delete-orphan",
        lazy="selectin",
    )


class ScanIndicatorRecord(Base):
    """Individual weighted indicator attached to a persisted scan."""

    __tablename__ = "scan_indicators"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_id)
    scan_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("scans.id", ondelete="CASCADE"), nullable=False, index=True
    )
    indicator_id: Mapped[str] = mapped_column(String(48), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(48), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    severity: Mapped[str] = mapped_column(String(16), nullable=False)
    matched_evidence: Mapped[str] = mapped_column(Text, nullable=False)
    raw_weight: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    applied_contribution: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    capped: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    detection_method: Mapped[str] = mapped_column(String(32), nullable=False, default="deterministic-rule")
    rule_version: Mapped[str] = mapped_column(String(24), nullable=False, default="1.0.0")

    scan: Mapped[ScanRecord] = relationship(back_populates="indicators")


class IncidentRecord(Base):
    """User-reported suspected fraud incident."""

    __tablename__ = "incidents"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_id)
    reference: Mapped[str] = mapped_column(String(32), nullable=False, unique=True, index=True)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    severity: Mapped[str] = mapped_column(String(16), nullable=False, default="HIGH", index=True)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="OPEN", index=True)
    amount_label: Mapped[str | None] = mapped_column(String(40), nullable=True)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    profile_scope: Mapped[str] = mapped_column(String(48), nullable=False, default="local-demo-profile")
    related_scan_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("scans.id", ondelete="SET NULL"), nullable=True, index=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utc_now, index=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now, onupdate=_utc_now
    )

    events: Mapped[list["IncidentEventRecord"]] = relationship(
        back_populates="incident",
        cascade="all, delete-orphan",
        order_by="IncidentEventRecord.created_at.asc()",
        lazy="selectin",
    )
    evidence_files: Mapped[list["EvidenceFileRecord"]] = relationship(
        back_populates="incident",
        cascade="all, delete-orphan",
        order_by="EvidenceFileRecord.uploaded_at.desc()",
        lazy="selectin",
    )


class IncidentEventRecord(Base):
    """Chronological timeline event belonging to an incident."""

    __tablename__ = "incident_events"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_id)
    incident_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False, index=True
    )
    event_type: Mapped[str] = mapped_column(String(48), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    severity: Mapped[str] = mapped_column(String(16), nullable=False, default="normal")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utc_now)

    incident: Mapped[IncidentRecord] = relationship(back_populates="events")


class EvidenceFileRecord(Base):
    """Immutable metadata and SHA-256 digest for uploaded incident evidence."""

    __tablename__ = "evidence_files"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_id)
    incident_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False, index=True
    )
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_filename: Mapped[str] = mapped_column(String(120), nullable=False, unique=True)
    mime_type: Mapped[str] = mapped_column(String(80), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    sha256_hash: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    uploaded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utc_now)

    incident: Mapped[IncidentRecord] = relationship(back_populates="evidence_files")


class RiskRuleRecord(Base):
    """Seeded metadata mirror of active deterministic rules."""

    __tablename__ = "risk_rules"

    rule_id: Mapped[str] = mapped_column(String(48), primary_key=True)
    category: Mapped[str] = mapped_column(String(48), nullable=False, index=True)
    severity: Mapped[str] = mapped_column(String(16), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    version: Mapped[str] = mapped_column(String(24), nullable=False)
    base_weight: Mapped[int] = mapped_column(Integer, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utc_now)


class AuditLogRecord(Base):
    """Lightweight operational audit log without sensitive payloads."""

    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_new_id)
    actor_scope: Mapped[str] = mapped_column(String(48), nullable=False, default="local-demo-profile")
    action: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    resource_type: Mapped[str] = mapped_column(String(48), nullable=False)
    resource_id: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    details_json: Mapped[str] = mapped_column(Text, nullable=False, default="{}")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utc_now, index=True)


Index("ix_incidents_status_created", IncidentRecord.status, IncidentRecord.created_at)
