"""Database connection. DATABASE_URL (config.py / .env) is the only thing that differs
between your PC (docker-compose Postgres) and the live site (Neon)."""

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings

engine = create_engine(
    get_settings().database_url,
    pool_size=5,
    max_overflow=5,
    pool_pre_ping=True,  # Neon closes idle connections: check before reuse
    pool_recycle=300,
)

# Services commit explicitly at the end of each write use-case.
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)
