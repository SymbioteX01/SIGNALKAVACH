"""API v1 multimodal scanner extraction routes (Mission 03)."""

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.core.config import Settings, get_settings
from app.schemas.scanner import ScanExtractionResult, TextScanRequest, UrlScanRequest
from app.services.image_scanner import ImageValidationError
from app.services.scanner_service import (
    extract_from_qr,
    extract_from_screenshot,
    extract_from_text,
    extract_from_url,
)

router = APIRouter(prefix="/scans", tags=["scans"])


@router.post("/text", response_model=ScanExtractionResult, summary="Extract indicators from suspicious text")
def scan_text(payload: TextScanRequest, settings: Settings = Depends(get_settings)) -> ScanExtractionResult:
    if len(payload.content.strip()) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Text content must not be blank.")
    if len(payload.content) > settings.max_text_length:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Text exceeds maximum allowed length.",
        )
    return extract_from_text(payload.content)


@router.post("/url", response_model=ScanExtractionResult, summary="Parse and inspect a URL safely (no fetch)")
def scan_url(payload: UrlScanRequest, settings: Settings = Depends(get_settings)) -> ScanExtractionResult:
    if len(payload.url) > settings.max_url_length:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="URL exceeds maximum allowed length.",
        )
    try:
        return extract_from_url(payload.url)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("/qr", response_model=ScanExtractionResult, summary="Decode QR code image via OpenCV")
async def scan_qr(
    file: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
) -> ScanExtractionResult:
    raw = await file.read(settings.max_upload_bytes + 1)
    try:
        return extract_from_qr(file.filename, file.content_type, raw, settings.max_upload_bytes)
    except ImageValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("/image", response_model=ScanExtractionResult, summary="Inspect screenshot image and run OCR if available")
async def scan_image(
    file: UploadFile = File(...),
    settings: Settings = Depends(get_settings),
) -> ScanExtractionResult:
    raw = await file.read(settings.max_upload_bytes + 1)
    try:
        return extract_from_screenshot(file.filename, file.content_type, raw, settings.max_upload_bytes)
    except ImageValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
