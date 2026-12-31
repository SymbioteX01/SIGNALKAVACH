"""Database initialization and deterministic rule metadata seeding helpers."""

from sqlalchemy.orm import Session

from app.db.session import Base, get_engine
from app.engines.rules.registry import RULE_REGISTRY
from app.models import entities as _entities  # noqa: F401
from app.models.entities import RiskRuleRecord


def seed_risk_rules(db: Session) -> None:
    """Upsert active deterministic detection rule definitions into risk_rules."""
    for rule in RULE_REGISTRY:
        existing = db.get(RiskRuleRecord, rule.rule_id)
        if existing is None:
            db.add(
                RiskRuleRecord(
                    rule_id=rule.rule_id,
                    category=rule.category,
                    severity=rule.severity,
                    description=rule.description,
                    version=rule.version,
                    base_weight=rule.base_weight,
                )
            )
        else:
            existing.version = rule.version
            existing.base_weight = rule.base_weight
            existing.description = rule.description
            existing.severity = rule.severity
            existing.category = rule.category
    db.commit()


def ensure_tables_created() -> None:
    """Create missing tables and seed rule metadata for local dev convenience."""
    engine = get_engine()
    Base.metadata.create_all(bind=engine)
    with Session(engine) as session:
        seed_risk_rules(session)
