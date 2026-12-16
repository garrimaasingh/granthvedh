from __future__ import annotations

from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, make_url
from sqlalchemy.orm import sessionmaker

from app.api.deps import get_db
from app.core.config import get_settings
from app.db.base import Base
from app.main import app

BACKEND_DIR = Path(__file__).resolve().parents[1]


def _run_migrations(database_url: str) -> None:
    """Validate the real Alembic migration against the test database."""
    config = Config(str(BACKEND_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND_DIR / "migrations"))
    # ConfigParser interpolation: a literal '%' in the URL must be doubled.
    config.set_main_option("sqlalchemy.url", database_url.replace("%", "%%"))
    command.downgrade(config, "base")
    command.upgrade(config, "head")


@pytest.fixture(scope="session")
def engine():
    test_url = get_settings().test_database_url
    if not test_url:
        pytest.skip("TEST_DATABASE_URL is not configured")

    parsed = make_url(test_url)
    if parsed.get_backend_name() == "postgresql" and "test" not in (parsed.database or "").lower():
        raise RuntimeError(
            "Refusing to run destructive tests against a database whose name does not contain 'test'."
        )

    _run_migrations(test_url)
    engine = create_engine(test_url)
    yield engine
    engine.dispose()


@pytest.fixture
def db_session(engine):
    testing_session = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    session = testing_session()
    try:
        yield session
    finally:
        session.rollback()
        session.close()


@pytest.fixture(autouse=True)
def clean_database(db_session):
    yield
    db_session.rollback()
    for table in reversed(Base.metadata.sorted_tables):
        db_session.execute(table.delete())
    db_session.commit()


@pytest.fixture
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def location_chain(client):
    library = client.post(
        "/api/v1/libraries", json={"name": "Central Library", "code": "CL"}
    ).json()
    floor = client.post(
        f"/api/v1/libraries/{library['id']}/floors",
        json={"name": "First Floor", "level": 1},
    ).json()
    section = client.post(
        f"/api/v1/floors/{floor['id']}/sections",
        json={"name": "Computer Science", "code": "CS"},
    ).json()
    rack = client.post(f"/api/v1/sections/{section['id']}/racks", json={"code": "B4"}).json()
    shelf = client.post(
        f"/api/v1/racks/{rack['id']}/shelves", json={"code": "3", "capacity": 50}
    ).json()
    return {
        "library": library,
        "floor": floor,
        "section": section,
        "rack": rack,
        "shelf": shelf,
    }
