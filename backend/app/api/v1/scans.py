"""API v1 multimodal scanner analysis and history routes (persisted to SQLAlchemy)."""

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.v1.scans_models import FullScanAnalysis
from app.core.config import Settings, get_settings
from app.db.session import get_db
from app.engines.explainability.service import generate_explanation
from app.engines.risk.scorer import calculate_risk_assessment
from app.engines.rules.registry import run_detection_rules
from app.models.entities import ScanRecord
from app.schemas.scanner import ScanExtractionResult, TextScanRequest, UrlScanRequest
from app.services.image_scanner import ImageValidationError
from app.services.persistence import persist_scan, scan_record_to_response
from app.services.scanner_service import (
    extract_from_qr,
    extract_from_screenshot,
    extract_from_text,
    extract_from_url,
)

router = APIRouter(prefix="/scans", tags=["scans"])


def _analyze_and_persist(
    extraction: ScanExtractionResult,
    settings: Settings,
    db: Session,
) -> FullScanAnalysis:
    indicators = run_detection_rules(extraction)
    assessment = calculate_risk_assessment(indicators)
    explanation = generate_explanation(assessment, settings)
    record = persist_scan(db, extraction, assessment, explanation)
    return FullScanAnalysis(
        **extraction.model_dump(),
        id=record.id,
        created_at=record.created_at,
        assessment=assessment,
        explanation=explanation,
    )


@router.post("/text", response_model=FullScanAnalysis, summary="Analyze suspicious text message")
def scan_text(
    payload: TextScanRequest,
    settings: Settings = Depends(get_settings),
    db: Session = Depends(get_db),
) -> FullScanAnalysis:
    if len(payload.content.strip()) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Text content must not be blank.")
    if len(payload.content) > settings.max_text_length:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Text exceeds maximum allowed length.",
        )
    return _analyze_and_persist(extract_from_text(payload.content), settings, db)


@router.post("/url", response_model=FullScanAnalysis, summary="Analyze a URL safely without fetching it")
def scan_url(
    payload: UrlScanRequest,
    settings: Settings = Depends(get_settings),
    db: Session = Depends(get_db),
) -> FullScanAnalysis:
    if len(payload.url) > settings.max_url_length:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="URL exceeds maximum allowed length.",
        )
    try:
        extraction = extract_from_url(payload.url)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return _analyze_and_persist(extraction, settings, db)


@router.post("/qr", response_model=FullScanAnalysis, summary="Decode and analyze QR code image")
async def scan_qr(
    file: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
    db: Session = Depends(get_db),
) -> FullScanAnalysis:
    raw = await file.read(settings.max_upload_bytes + 1)
    try:
        extraction = extract_from_qr(file.filename, file.content_type, raw, settings.max_upload_bytes)
    except ImageValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return _analyze_and_persist(extraction, settings, db)


@router.post("/image", response_model=FullScanAnalysis, summary="Inspect screenshot image (OCR if installed)")
async def scan_image(
    file: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
    db: Session = Depends(get_db),
) -> FullScanAnalysis:
    raw = await file.read(settings.max_upload_bytes + 1)
    try:
        extraction = extract_from_screenshot(file.filename, file.content_type, raw, settings.max_upload_bytes)
    except ImageValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return _analyze_and_persist(extraction, settings, db)


@router.get("", response_model=list[FullScanAnalysis], summary="List recent persisted scans")
def list_scans(
    limit: int = Query(default=25, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> list[FullScanAnalysis]:
    stmt = select(ScanRecord).order_by(ScanRecord.created_at.desc()).limit(limit).offset(offset)
    records = db.scalars(stmt).all()
    return [scan_record_to_response(record) for record in records]


@router.get("/{scan_id}", response_model=FullScanAnalysis, summary="Retrieve a persisted scan by ID")
def get_scan(scan_id: str, db: Session = Depends(get_db)) -> FullScanAnalysis:
    record = db.get(ScanRecord, scan_id)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan not found.")
    return scan_record_to_response(record)
