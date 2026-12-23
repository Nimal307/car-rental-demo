"""Settings used on the live server (ENVIRONMENT=production)."""

import pytest

from app import main
from app.core.config import DEV_JWT_SECRET, Settings


def test_liveness_check_is_cheap(client):
    assert client.get("/api/health/live").json() == {"status": "ok"}


def test_production_refuses_the_dev_jwt_secret(monkeypatch):
    monkeypatch.setattr(main, "get_settings", lambda: Settings(environment="production", jwt_secret=DEV_JWT_SECRET))
    with pytest.raises(RuntimeError, match="JWT_SECRET"):
        main.create_app()


def test_production_hides_the_api_docs(monkeypatch):
    monkeypatch.setattr(main, "get_settings", lambda: Settings(environment="production", jwt_secret="x" * 48))
    app = main.create_app()
    assert app.docs_url is None and app.openapi_url is None


def test_neon_urls_use_the_psycopg_driver():
    url = "postgresql://user:pw@ep-x.eu-central-1.aws.neon.tech/neondb?sslmode=require"
    assert Settings(database_url=url).database_url.startswith("postgresql+psycopg://user:pw@ep-x")
