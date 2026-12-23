"""Alembic environment: connects with the app's own engine (DATABASE_URL from .env)
and compares against the models in app/db/models.py for --autogenerate."""

from logging.config import fileConfig

from alembic import context

from app.db.models import Base
from app.db.session import engine

config = context.config

# The `alembic` command sets up logging from alembic.ini. When the app runs the
# migrations on startup it keeps its own logging (see app/db/setup.py).
if config.config_file_name is not None and config.attributes.get("configure_logger", True):
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    """`alembic upgrade head --sql`: print the SQL instead of running it."""
    context.configure(
        url=engine.url.render_as_string(hide_password=False),
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    with engine.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata, compare_type=True)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
