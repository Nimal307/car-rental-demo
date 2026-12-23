# FastAPI backend
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

# Install dependencies first so Docker can cache this layer
COPY requirements.txt .
RUN pip install -r requirements.txt

COPY app ./app
# Database migrations (run automatically on startup, AUTO_MIGRATE=true)
COPY alembic.ini ./
COPY alembic ./alembic
# Seed data loaded into the database on startup. Everything else lives in Postgres.
COPY data/locations.json data/extras.json ./data/

EXPOSE 8000

HEALTHCHECK --interval=10s --timeout=3s --start-period=15s --retries=5 \
  CMD python -c "import os, urllib.request; urllib.request.urlopen(f\"http://localhost:{os.environ.get('PORT', '8000')}/api/health/live\")"

# Hosts such as Render choose the port through $PORT; 8000 otherwise.
# --proxy-headers: the app sits behind a proxy (nginx, Render, Netlify) that sets X-Forwarded-*.
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips='*'"]
