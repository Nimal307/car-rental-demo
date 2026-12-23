# Spring Car Hire v2

Car rental booking site (Mahé, Seychelles), used as a client demo. React 19 + Vite + TypeScript frontend, FastAPI backend, PostgreSQL (SQLAlchemy 2.0 + Alembic). No email sending. Payment is simulated.

## Commands
- Database (needed for dev and tests): `docker compose up -d postgres` → `localhost:5433`, db `car_rental`, user/password `carhire`. Port 5433 because a Windows PostgreSQL service uses 5432.
- Backend dev: `cd backend; .\.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000` (or `.\start-backend.ps1`)
- Frontend dev: `cd frontend; npm run dev` → http://localhost:5173 (Vite proxies `/api` to :8000)
- Backend tests: `cd backend; .\.venv\Scripts\python -m pytest -q` (uses the `car_rental_test` database on the same container, created and migrated automatically)
- New migration after changing `app/db/models.py`: `cd backend; .\.venv\Scripts\alembic revision --autogenerate -m "..."`, then review the file. `alembic check` must report no changes.
- Frontend type check + build: `cd frontend; npm run build`
- Docker: `docker compose up --build -d` → http://localhost:8080 (postgres + backend + nginx serving the SPA and proxying `/api` to `backend:8000`)

Run the backend tests and `npm run build` after every change.

## Hosting
Netlify (frontend) → Render (backend Docker, `render.yaml`) → Neon (Postgres). Full steps in `DEPLOYMENT.md`.
- The browser only calls the Netlify domain: `frontend/scripts/netlify-redirects.mjs` writes `dist/_redirects` at build time, proxying `/api/*` to `API_ORIGIN` (a Netlify env var). Don't hard-code the Render URL anywhere.
- Render sets `ENVIRONMENT=production`: the app refuses the dev JWT secret and hides `/docs`. Live settings are Render env vars, not `.env`.
- Render's health check and the uptime monitor use `/api/health/live`, which must never touch the database (so Neon can sleep). `/api/health` checks the database.
- Neon project `red-sun-20732923` is linked with the Neon CLI (`.neon`, ignored). `neon env pull` writes its connection strings to the root `.env.local` (ignored, not read by the backend). The app uses `DATABASE_URL_UNPOOLED` (direct). There is no `neon.ts` on purpose: only Neon Postgres is used.
- `.github/workflows/ci.yml` runs the tests, `alembic check` and the build. Render deploys only when it passes.

## Architecture
- Backend layers: `routers/` (thin HTTP) → `services/` (all business rules) → `repositories/` (all SQL) → `db/models.py` (SQLAlchemy tables). `dependencies.get_db` gives one session per request.
- `DATABASE_URL` is the only difference between local (docker-compose Postgres) and live (Neon). On startup `db/setup.py` runs `alembic upgrade head` (if `AUTO_MIGRATE`), refreshes `locations`/`extras` from `data/*.json` and purges photos uploaded but never used.
- Business settings live only in `backend/app/core/config.py` / `.env`. The frontend reads them from `GET /api/booking-rules`. Never duplicate them in React.
- The server calculates all prices (`pricing_service.py`). The frontend only shows quotes from `POST /api/quotes`.
- Services commit their own transactions (`self.db.commit()`). Read-check-write sequences lock the row first (`for_update=True` in the repository): a booking locks its car's row, cancel locks the booking, staff changes lock the admin rows. The `bookings_no_overlap` exclusion constraint is the database's guarantee against double bookings (`23P01` → `Conflict`). The overlap rule must match in `availability_service.periods_overlap`, `bookings_repo._overlapping` and that constraint.
- Bookings copy the customer contact, car (make/model/image) and location names at booking time. `bookings.car_id` has no foreign key on purpose (cars with only past bookings can be deleted).
- Money columns are `numeric(10,2)` mapped to Python `float` (`Money` in `models.py`).
- "Today" comes from `core/clock.py` (business timezone), not `date.today()`.
- Errors are raised as `NotFound` / `Conflict` / `ValidationFailed` (`core/exceptions.py`) and become `{error, message, details}` JSON.
- Booking lookup and cancel require reference + matching email. Return the same NotFound message for both kinds of mismatch.

## Frontend conventions
- One folder per page in `src/features/<page>/`, with its own `.tsx` + `.css`. Pure logic (validation, selection helpers) goes in a separate `.ts` file next to it.
- Shared UI in `src/components/{ui,layout,booking}`. Each component imports its own CSS.
- Only `src/api/client.ts` calls `fetch`. Add endpoints in `api/*Api.ts`.
- TS types in `src/types/` mirror the backend Pydantic schemas (snake_case field names, kept as-is).
- Booking draft state lives in `context/BookingContext.tsx` (sessionStorage). Booking steps are guarded by `<RequireStep>` in `App.tsx`.
- Company info goes in `config/brand.ts`, URLs in `config/routes.ts`, page text in `features/info/content.ts`, and colours in `styles/variables.css`.
- `useEffect` callbacks must use braces. Never return an expression (for example, `window.scrollTo` returns a Promise in new browsers and crashes React).
- Plain CSS with variables. No CSS framework.

## Admin portal
- Staff portal at `/admin` in the same React app, with its own `AdminLayout` and an `/admin/*` route tree in `App.tsx`. Pages live in `features/admin-*/`.
- Roles are `super_admin`, `admin` and `user` (front desk). What each role may do is defined only in `ROLE_PERMISSIONS` in `backend/app/services/auth_service.py`.
- Check permissions, not roles. Backend routes use `Depends(require("cars:write"))` (`dependencies.py`). The frontend uses `useAdminAuth().can("cars:write")` and `<RequireAdmin permission=...>`, but only to hide UI.
- Auth is a JWT bearer token signed with `JWT_SECRET` (`.env`). The token holds the account id and `token_version`. A password change or reset, or disabling the account, bumps the version and signs the account out. The role is always read fresh from the `admins` table.
- `api/client.ts` attaches the token (from `auth/tokenStore.ts`, sessionStorage) only to `/admin/...` calls and clears it on a 401.
- Create the first account with `python -m app.cli create-superadmin --username dev` (migrates first; works against whatever `DATABASE_URL` points at, including Neon). There are no default passwords.
- Car category, fuel and transmission are fixed lists (`CAR_CATEGORIES`, `CAR_FUELS`, `CAR_TRANSMISSIONS` in `config.py`), served by `GET /api/admin/cars/options` and enforced in `fleet_service._check_options`. The car form shows them as `<select>`s; never add free-text inputs for them.
- There are no seed cars: staff add every car in the admin portal. Cars have `active`. Public endpoints and booking use `CarsRepository.list_active()` / `get_active()`. Admin endpoints see all cars. A car can't be deleted while it has upcoming confirmed bookings (`fleet_service.py`).

## Data
Tables: `cars`, `locations`, `extras`, `customers`, `bookings`, `admins`, `car_images` (see `app/db/models.py`). Only `backend/data/locations.json` and `extras.json` are seed files (upserted on every startup; JSON order is the `position` column). Reset local data with `docker compose down -v`. Car photos uploaded by staff are stored in `car_images` (bytea) and served at `/api/uploads/cars/<name>` by `routers/uploads.py`; `CarIn.image` only accepts that path, and the photo must exist. `image_service.py` checks the real file type from magic bytes and deletes a photo only when no car and no booking uses it. The upload limit is `MAX_IMAGE_UPLOAD_MB` and must stay below `client_max_body_size` in `frontend/nginx.conf`.
