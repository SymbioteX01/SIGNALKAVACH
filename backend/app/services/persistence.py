"""Persistence mapping helpers for scans, incidents, events, evidence, and audit logs."""

import json

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.v1.scans_models import FullScanAnalysis
from app.engines.explainability.service import ExplanationResult
from app.engines.risk.scorer import IndicatorContribution, RiskAssessment
from app.models.entities import (
    AuditLogRecord,
    EvidenceFileRecord,
    IncidentEventRecord,
    IncidentRecord,
    ScanIndicatorRecord,
    ScanRecord,
)
from app.schemas.incidents import EvidenceFileResponse, IncidentEventResponse, IncidentResponse
from app.schemas.scanner import ExtractionMetadata, ParsedUrlDetails, ScanExtractionResult

DEFAULT_PROFILE_SCOPE = "local-demo-profile"


def log_audit_event(
    db: Session,
    action: str,
    resource_type: str,
    resource_id: str | None = None,
    details: dict[str, object] | None = None,
) -> None:
    """Append a non-sensitive audit entry inside the current DB transaction."""
    db.add(
        AuditLogRecord(
            actor_scope=DEFAULT_PROFILE_SCOPE,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            details_json=json.dumps(details or {}, ensure_ascii=True),
        )
    )


def persist_scan(
    db: Session,
    extraction: ScanExtractionResult,
    assessment: RiskAssessment,
    explanation: ExplanationResult,
) -> ScanRecord:
    """Persist a completed scan analysis and its weighted indicators."""
    record = ScanRecord(
        input_type=extraction.input_type,
        normalized_text=extraction.normalized_text[:4000],
        extracted_urls_json=json.dumps([u.model_dump() for u in extraction.extracted_urls], ensure_ascii=True),
        payment_identifiers_json=json.dumps(extraction.payment_identifiers, ensure_ascii=True),
        qr_payloads_json=json.dumps(extraction.qr_raw_payloads, ensure_ascii=True),
        metadata_json=json.dumps(extraction.metadata.model_dump(), ensure_ascii=True),
        risk_score=assessment.risk_score,
        risk_level=assessment.risk_level,
        scoring_authority=assessment.scoring_authority,
        rule_version=assessment.rule_version,
        risk_model_version=assessment.risk_model_version,
        explanation_json=json.dumps(explanation.model_dump(), ensure_ascii=True),
    )
    for item in assessment.contributions:
        record.indicators.append(
            ScanIndicatorRecord(
                indicator_id=item.indicator_id,
                category=item.category,
                description=item.description,
                severity=item.severity,
                matched_evidence=item.matched_evidence,
                raw_weight=item.raw_weight,
                applied_contribution=item.applied_contribution,
                capped=item.capped,
                detection_method=item.detection_method,
                rule_version=item.rule_version,
            )
        )
    db.add(record)
    db.flush()
    log_audit_event(
        db,
        action="scan.created",
        resource_type="scan",
        resource_id=record.id,
        details={"input_type": record.input_type, "risk_level": record.risk_level, "risk_score": record.risk_score},
    )
    db.commit()
    db.refresh(record)
    return record


def scan_record_to_response(record: ScanRecord) -> FullScanAnalysis:
    """Hydrate a persisted ScanRecord back into the FullScanAnalysis wire schema."""
    urls_raw = json.loads(record.extracted_urls_json or "[]")
    extracted_urls = [ParsedUrlDetails.model_validate(item) for item in urls_raw]
    payment_ids = json.loads(record.payment_identifiers_json or "[]")
    qr_payloads = json.loads(record.qr_payloads_json or "[]")
    metadata = ExtractionMetadata.model_validate(json.loads(record.metadata_json or "{}"))
    explanation = ExplanationResult.model_validate(json.loads(record.explanation_json or "{}"))

    contributions = [
        IndicatorContribution(
            indicator_id=ind.indicator_id,
            category=ind.category,
            description=ind.description,
            severity=ind.severity,  # type: ignore[arg-type]
            matched_evidence=ind.matched_evidence,
            raw_weight=ind.raw_weight,
            applied_contribution=ind.applied_contribution,
            capped=ind.capped,
            detection_method=ind.detection_method,
            rule_version=ind.rule_version,
        )
        for ind in record.indicators
    ]

    assessment = RiskAssessment(
        risk_score=record.risk_score,
        risk_level=record.risk_level,  # type: ignore[arg-type]
        scoring_authority="deterministic-rules-v1",
        rule_version=record.rule_version,
        risk_model_version=record.risk_model_version,
        contributions=contributions,
        recommended_actions=explanation.content.recommended_steps,
        cannot_determine=explanation.content.cannot_determine,
        summary=explanation.content.plain_summary,
    )

    return FullScanAnalysis(
        id=record.id,
        created_at=record.created_at,
        input_type=record.input_type,  # type: ignore[arg-type]
        normalized_text=record.normalized_text,
        extracted_urls=extracted_urls,
        payment_identifiers=payment_ids,
        qr_raw_payloads=qr_payloads,
        metadata=metadata,
        assessment=assessment,
        explanation=explanation,
    )


def evidence_record_to_response(record: EvidenceFileRecord) -> EvidenceFileResponse:
    return EvidenceFileResponse(
        id=record.id,
        original_filename=record.original_filename,
        mime_type=record.mime_type,
        size_bytes=record.size_bytes,
        sha256_hash=record.sha256_hash,
        uploaded_at=record.uploaded_at,
    )


def incident_record_to_response(record: IncidentRecord) -> IncidentResponse:
    return IncidentResponse(
        id=record.id,
        reference=record.reference,
        title=record.title,
        category=record.category,
        severity=record.severity,  # type: ignore[arg-type]
        status=record.status,  # type: ignore[arg-type]
        amount_label=record.amount_label,
        summary=record.summary,
        related_scan_id=record.related_scan_id,
        created_at=record.created_at,
        updated_at=record.updated_at,
        events=[
            IncidentEventResponse(
                id=evt.id,
                event_type=evt.event_type,
                description=evt.description,
                severity=evt.severity,
                created_at=evt.created_at,
            )
            for evt in record.events
        ],
        evidence_files=[evidence_record_to_response(ev) for ev in record.evidence_files],
    )


def next_incident_reference(db: Session) -> str:
    """Generate the next sequential human-readable incident reference (e.g. INC-001)."""
    count = db.scalar(select(func.count()).select_from(IncidentRecord)) or 0
    candidate_num = count + 1
    while db.scalar(select(IncidentRecord.id).where(IncidentRecord.reference == f"INC-{candidate_num:03d}")):
        candidate_num += 1
    return f"INC-{candidate_num:03d}"


def add_incident_event(
    db: Session,
    incident_id: str,
    event_type: str,
    description: str,
    severity: str = "normal",
) -> IncidentEventRecord:
    evt = IncidentEventRecord(
        incident_id=incident_id,
        event_type=event_type,
        description=description[:500],
        severity=severity,
    )
    db.add(evt)
    return evt
