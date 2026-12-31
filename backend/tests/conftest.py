"""Shared pytest fixtures wired to an isolated in-memory SQLite database."""

from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import StaticPool
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings
from app.db.init_db import seed_risk_rules
from app.db.session import Base, build_engine, get_db
from app.main import create_app


@pytest.fixture
def test_settings(tmp_path: Path) -> Settings:
    """Provide isolated test settings and temp evidence directory."""
    return Settings(
        app_name="signalkavach-api",
        app_version="0.1.0",
        app_env="test",
        api_v1_prefix="/api/v1",
        cors_origins="http://localhost:5173,http://127.0.0.1:5173",
        database_url="sqlite:///:memory:",
        log_level="WARNING",
        evidence_storage_dir=str(tmp_path / "evidence"),
    )


@pytest.fixture
def client(test_settings: Settings) -> Generator[TestClient, None, None]:
    """Yield a FastAPI TestClient wired to an isolated in-memory SQLite database."""
    engine = build_engine("sqlite:///:memory:")
    # Recreate with StaticPool so all requests share the same in-memory SQLite DB.
    engine.dispose()
    from sqlalchemy import create_engine, event

    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def _fk_on(dbapi_connection, _connection_record) -> None:
        cur = dbapi_connection.cursor()
        cur.execute("PRAGMA foreign_keys=ON")
        cur.close()

    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)
    with TestingSession() as seed_session:
        seed_risk_rules(seed_session)

    def _override_get_db() -> Generator[Session, None, None]:
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app = create_app(settings=test_settings)
    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client
    engine.dispose()
