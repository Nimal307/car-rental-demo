# Starts the FastAPI backend on http://localhost:8000 (API docs: http://localhost:8000/docs)
# First run creates the virtual environment and installs dependencies.
# Needs Docker Desktop running: the database is the `postgres` service from docker-compose.yml.
Set-Location $PSScriptRoot
docker compose up -d --wait postgres
if (-not $?) {
    Write-Host "Could not start the database. Is Docker Desktop running?" -ForegroundColor Red
    exit 1
}

Set-Location "$PSScriptRoot\backend"
if (-not (Test-Path ".venv")) {
    python -m venv .venv
}
.\.venv\Scripts\python -m pip install -q -r requirements.txt
if (-not (Test-Path ".env")) { Copy-Item ".env.example" ".env" }
# Migrations run on startup (AUTO_MIGRATE=true in .env)
.\.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
