"""Shared scan response model with optional persistence ID and timestamp."""

from datetime import datetime

from app.engines.explainability.service import ExplanationResult
from app.engines.risk.scorer import RiskAssessment
from app.schemas.scanner import ScanExtractionResult


class FullScanAnalysis(ScanExtractionResult):
    """Unified scan response combining extraction, risk scoring, explanation, and optional DB ID."""

    id: str | None = None
    created_at: datetime | None = None
    assessment: RiskAssessment
    explanation: ExplanationResult
