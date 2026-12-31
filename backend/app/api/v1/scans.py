"""API v1 multimodal scanner analysis routes (wired through M03->M04->M05->M06)."""

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.core.config import Settings, get_settings
from app.engines.explainability.service import ExplanationResult, generate_explanation
from app.engines.risk.scorer import RiskAssessment, calculate_risk_assessment
from app.engines.rules.registry import run_detection_rules
from app.schemas.scanner import ScanExtractionResult, TextScanRequest, UrlScanRequest
from app.services.image_scanner import ImageValidationError
from app.services.scanner_service import (
    extract_from_qr,
    extract_from_screenshot,
    extract_from_text,
    extract_from_url,
)

router = APIRouter(prefix="/scans", tags=["scans"])


class FullScanAnalysis(ScanExtractionResult):
    """Unified scan result combining extraction, rule indicators, risk score, and explanation."""

    assessment: RiskAssessment
    explanation: ExplanationResult


def analyze_extraction(extraction: ScanExtractionResult, settings: Settings) -> FullScanAnalysis:
    """Run deterministic rules, risk scorer, and AI/fallback explanation on extracted input."""
    indicators = run_detection_rules(extraction)
    assessment = calculate_risk_assessment(indicators)
    explanation = generate_explanation(assessment, settings)
    return FullScanAnalysis(
        **extraction.model_dump(),
        assessment=assessment,
        explanation=explanation,
    )


@router.post("/text", response_model=FullScanAnalysis, summary="Analyze suspicious text message")
def scan_text(payload: TextScanRequest, settings: Settings = Depends(get_settings)) -> FullScanAnalysis:
    if len(payload.content.strip()) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Text content must not be blank.")
    if len(payload.content) > settings.max_text_length:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Text exceeds maximum allowed length.",
        )
    extraction = extract_from_text(payload.content)
    return analyze_extraction(extraction, settings)


@router.post("/url", response_model=FullScanAnalysis, summary="Analyze a URL safely without fetching it")
def scan_url(payload: UrlScanRequest, settings: Settings = Depends(get_settings)) -> FullScanAnalysis:
    if len(payload.url) > settings.max_url_length:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="URL exceeds maximum allowed length.",
        )
    try:
        extraction = extract_from_url(payload.url)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return analyze_extraction(extraction, settings)


@router.post("/qr", response_model=FullScanAnalysis, summary="Decode and analyze QR code image")
async def scan_qr(
    file: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
) -> FullScanAnalysis:
    raw = await file.read(settings.max_upload_bytes + 1)
    try:
        extraction = extract_from_qr(file.filename, file.content_type, raw, settings.max_upload_bytes)
    except ImageValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return analyze_extraction(extraction, settings)


@router.post("/image", response_model=FullScanAnalysis, summary="Inspect screenshot image (OCR if installed)")
async def scan_image(
    file: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
) -> FullScanAnalysis:
    raw = await file.read(settings.max_upload_bytes + 1)
    try:
        extraction = extract_from_screenshot(file.filename, file.content_type, raw, settings.max_upload_bytes)
    except ImageValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return analyze_extraction(extraction, settings)
