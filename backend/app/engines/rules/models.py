"""Data models and version constants for the deterministic detection rule engine."""

from collections.abc import Callable
from dataclasses import dataclass
from typing import Literal

from pydantic import BaseModel

from app.schemas.scanner import ScanExtractionResult

SeverityLevel = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]

RULE_ENGINE_VERSION = "1.0.0"


class RuleIndicator(BaseModel):
    """Single evidence-backed indicator emitted by a deterministic rule."""

    indicator_id: str
    category: str
    description: str
    severity: SeverityLevel
    matched_evidence: str
    detection_method: Literal["deterministic-rule"] = "deterministic-rule"
    rule_version: str = RULE_ENGINE_VERSION


@dataclass(frozen=True)
class DetectionRule:
    """Declarative rule metadata paired with a pure evaluation function."""

    rule_id: str
    category: str
    severity: SeverityLevel
    description: str
    version: str
    base_weight: int
    evaluate: Callable[[ScanExtractionResult], list[RuleIndicator]]
