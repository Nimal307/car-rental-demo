# Spring Car Hire v2: React + FastAPI

A car rental booking site for Mahé, Seychelles.

- **Frontend:** React 19 + Vite + TypeScript (`frontend/`)
- **Backend:** Python FastAPI (`backend/`)
- **Database:** PostgreSQL via SQLAlchemy 2.0, schema managed with Alembic migrations (`backend/alembic/`)

The booking flow is: Search → Choose car → Extras → Your details → Payment (demo) → Confirmation → My Booking (look up or cancel).

**Live hosting** (Netlify + Render + Neon, free tier): see [DEPLOYMENT.md](DEPLOYMENT.md).

---

## 1. Run it

You need **Python 3.11+**, **Node.js 20+** and **Docker Desktop** (running) for the database. Open two terminals in this folder.

**Terminal 1: backend**
```powershell
.\start-backend.ps1
```
This starts the `postgres` container (`docker compose up -d postgres`), creates `backend/.venv` on the first run and installs the packages. On startup the API applies the Alembic migrations and loads locations and extras. It runs on http://localhost:8000.

The fleet starts empty: create a staff account (section 4) and add cars in the admin portal.

**Terminal 2: frontend**
```powershell
.\start-frontend.ps1
```
Open **http://localhost:5173**.

<details><summary>Manual commands (without the scripts)</summary>

```powershell
docker compose up -d postgres
cd backend
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
copy .env.example .env
.\.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000

cd frontend
npm install
npm run dev
```
</details>

### Or run everything with Docker

With Docker Desktop running, open a terminal in this folder:
```powershell
docker compose up --build -d     # build and start in the background
```
| | URL |
|---|---|
| Website | http://localhost:8080 |
| API docs | http://localhost:8080/docs |

Useful commands:
```powershell
docker compose ps                  # status (backend shows "healthy" when ready)
docker compose logs -f backend     # watch API logs
docker compose down                # stop (the database is kept)
docker compose down -v             # stop AND delete the database volume
docker compose up --build -d       # rebuild after code changes
```
Three containers: `postgres` (data in the `pgdata` volume, so it survives restarts and rebuilds), `backend` (API) and `frontend` (Nginx serving the site and proxying `/api`). The terminal setup and Docker use the same local database. Settings come from `backend/.env` if that file exists.

### The database

| | |
|---|---|
| Local connection | `localhost:5433`, database `car_rental`, user/password `carhire` (port 5433 so it never clashes with a PostgreSQL installed on Windows) |
| Open a SQL prompt | `docker exec -it car-rental-db psql -U carhire -d car_rental` |
| Tables | `cars`, `locations`, `extras`, `customers`, `bookings`, `admins`, `car_images`, plus `alembic_version` |
| Models (the schema) | `backend/app/db/models.py` |
| Live site | set `DATABASE_URL` to the Neon connection string. Nothing else changes |

Double bookings are blocked twice: the booking service locks the car's row while it checks availability, and the `bookings_no_overlap` exclusion constraint makes Postgres refuse overlapping confirmed bookings of one car.

**Changing the schema:** edit `backend/app/db/models.py`, then from `backend/`:
```powershell
.\.venv\Scripts\alembic revision --autogenerate -m "add mileage to cars"   # writes alembic/versions/....py
.\.venv\Scripts\alembic upgrade head                                       # or just restart the API
```
Always read the generated file before committing it. `alembic check` tells you whether the models and migrations agree.

**Demo payment:** no real money is taken. On the payment page, click **Use demo card**, or type `4242 4242 4242 4242` with any future expiry date and any CVV.

---

## 2. Folder map

```
backend/
  app/
    main.py              Creates the app: CORS, request logging, error handlers, routers
    dependencies.py      One database session per request, wired into repositories and services
    core/
      config.py          ALL settings (deposit %, opening hours, min days...), read from .env
      clock.py           "Now" and "today" in the Seychelles timezone
      exceptions.py      NotFound / Conflict / ValidationFailed -> JSON errors
      logging.py         Log format
    db/
      models.py          SQLAlchemy tables (the database schema)
      session.py         Engine + sessions, from DATABASE_URL
      setup.py           On startup: Alembic migrations, locations/extras from data/*.json
    schemas/             Pydantic models = the exact shape of every request and response
    repositories/        All SQL queries, one file per area (cars, catalog, customers, bookings, admins)
    services/
      pricing_service.py       All price maths
      availability_service.py  Which cars are free for which dates
      validation_service.py    Business rules (dates, hours, driver age)
      reference_service.py     Booking references like BK-261219-7KQ3X
      booking_service.py       Quote / create / look up / cancel
    routers/             HTTP endpoints only (thin: they call the services)
  alembic/versions/      Database migrations
  data/                  Seed files: locations.json, extras.json
  tests/                 pytest tests (against the car_rental_test database)

frontend/src/
  main.tsx, App.tsx      Entry point and all routes
  config/                brand.ts (company info), app.ts (technical settings), routes.ts (URLs)
  api/                   client.ts is the ONLY place that calls fetch(); one file per API area
  types/                 TypeScript types matching the backend schemas
  context/BookingContext.tsx   The booking in progress (saved to sessionStorage)
  hooks/                 useApi (loading/error), useCatalog, useQuote (live server price)
  utils/                 date, format, validation, countries helpers
  components/
    layout/              Navbar, Footer, Layout, ErrorBoundary
    ui/                  Button, Card, Alert, Spinner, FormField, AsyncState
    booking/             StepProgress, BookingSummary, PriceBreakdown, CarCard, BookingDetails...
  features/              One folder per page, each with its own .tsx + .css
    search/ cars/ extras/ customer/ payment/ confirmation/ my-booking/ info/ not-found/
  styles/                variables.css (colours, fonts, spacing), global.css
```

**Where do I change...?**

| What | File |
|---|---|
| Cars, prices, photos | Admin portal → Fleet (stored in the database) |
| Pickup locations | `backend/data/locations.json` |
| Extras (seats, insurance) | `backend/data/extras.json` |
| Deposit %, minimum days, opening hours, minimum age, refund rules | `backend/.env` |
| Company name, phone, email, logos | `frontend/src/config/brand.ts` |
| About, Services and Terms text | `frontend/src/features/info/content.ts` |
| Colours and fonts | `frontend/src/styles/variables.css` |

Restart the backend after you edit `.env`, `locations.json` or `extras.json` (they are loaded into the database on startup).

---

## 3. API

Interactive docs, where you can try every endpoint: **http://localhost:8000/docs** (hidden when `ENVIRONMENT=production`)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Is the API up, and can it reach the database? (503 if not) |
| GET | `/api/health/live` | Is the process up? (no database query; used by Render and the uptime monitor) |
| GET | `/api/booking-rules` | Rules the frontend needs (min days, hours, currency...) |
| GET | `/api/locations` | Pickup and drop-off places |
| GET | `/api/extras` | Optional extras |
| GET | `/api/cars` | Fleet in service (out-of-service cars are hidden) |
| GET | `/api/cars/available?pickup_date=&drop_date=` | Cars free for those dates |
| GET | `/api/cars/{id}` | One car |
| POST | `/api/quotes` | Price breakdown (nothing is saved) |
| POST | `/api/bookings` | Create a booking (the customer is created or updated in the same call) |
| GET | `/api/bookings/{ref}?email=` | Look up a booking (the email must match) |
| POST | `/api/bookings/{ref}/cancel` | Cancel a booking, body `{"email": "..."}` |

Every error has the same shape: `{"error": "conflict", "message": "Readable text", "details": [...]}`

### Admin endpoints (need `Authorization: Bearer <token>` from `/api/admin/login`)

| Method | Path | Permission |
|---|---|---|
| POST | `/api/admin/login` | none |
| GET | `/api/admin/me` | signed in |
| POST | `/api/admin/me/password` | signed in |
| GET | `/api/admin/cars`, `/api/admin/cars/{id}` | `cars:read` |
| POST / PUT | `/api/admin/cars`, `/api/admin/cars/{id}` | `cars:write` |
| PATCH | `/api/admin/cars/{id}/active` | `cars:toggle` |
| DELETE | `/api/admin/cars/{id}` | `cars:delete` (refused while the car has upcoming bookings) |
| GET / POST / PUT | `/api/admin/users`, `/api/admin/users/{id}` | `users:manage` |
| POST | `/api/admin/users/{id}/reset-password` | `users:manage` |
| POST | `/api/admin/uploads/car-image` (multipart `file`) | `cars:write` |
| GET | `/api/uploads/cars/{file}` | none (public car photos) |

---

## 4. Admin portal

Staff portal at **http://localhost:5173/admin** (Docker: http://localhost:8080/admin). It is not linked from the public site.

| Role | Can do |
|---|---|
| Super admin (developer) | Everything, including staff accounts |
| Admin | Add, edit and delete cars, change prices, take cars in or out of service |
| Front desk (`user`) | View the fleet and prices, take cars in or out of service |

**First-time setup:**
1. Set `JWT_SECRET` in `backend/.env` to a long random value (see `.env.example`).
2. Create the developer account (asks for a password):
   - Local: `cd backend` then `.\.venv\Scripts\python -m app.cli create-superadmin --username dev`
   - Docker: `docker compose exec -it backend python -m app.cli create-superadmin --username dev`
3. Sign in at `/admin/login`, then add admins and front-desk accounts under **Staff**.

Car photos are uploaded from the car form (JPG, PNG or WebP, up to 5 MB) and stored in the database (`car_images` table), served at `/api/uploads/cars/...`. Replacing a photo or deleting a car removes the old photo, unless a past booking still shows it. Photos uploaded but never saved on a car are removed after a day.

The CLI works on whichever database `DATABASE_URL` points at, so the same command creates the first account on the live (Neon) database.

Accounts are stored in the `admins` table (bcrypt hashes, never plain passwords). Changing or resetting a password, or disabling an account, signs that account out everywhere.

---

## 5. Debugging tips

- **Backend logs:** every request is printed with its status and time, e.g. `POST /api/bookings -> 201 (41 ms)`. Set `LOG_LEVEL=DEBUG` in `backend/.env` for more detail.
- **Browser console:** in dev mode, every API call is logged as `[API] POST /api/quotes -> 200`, with the request and the response.
- **Booking state:** look at React DevTools → `BookingProvider`, or DevTools → Application → Session Storage → `spring-car-hire:booking`.
- **Data:** `docker exec -it car-rental-db psql -U carhire -d car_rental`, then e.g. `select reference, status, car_make from bookings;`. Reset everything with `docker compose down -v`.
- **"Connection refused" on startup:** the database isn't running: `docker compose up -d postgres`.
- **"Cannot reach the server":** the backend isn't running on port 8000.
- **Tests:** `cd backend` then `.\.venv\Scripts\python -m pytest -v` (needs the `postgres` container; uses its own `car_rental_test` database)
- **Type check:** `cd frontend` then `npm run typecheck`

---

## 6. Bugs fixed from the old Express version

1. **Price came from the browser.** Anyone could change it. The server now calculates every price.
2. **Duplicate bookings.** The old server retried the whole insert when the email failed. Bookings are now one atomic save.
3. **Orphan customers.** The customer was saved in a separate call before the booking. Now one call does both.
4. **Duplicate customers.** There was no unique email. Customers are now matched by email.
5. **Anyone could cancel a booking with just the reference.** The email must now match. Cancelling sets the status to `cancelled` instead of deleting the booking, and frees the car.
6. **Double booking.** Two people could book the same car at the same moment. Availability is now re-checked inside a lock just before saving.
7. **No server-side checks.** The server now checks dates, minimum days, opening hours, driver age 18+, terms accepted, and one damage waiver only.
8. **Timezone bug.** "Today" used UTC, so the date could be wrong. Local dates are now used everywhere.
9. **Passwords in the code.** There are no secrets now. Settings live in `.env`.
10. **Card data.** Only the last 4 digits are stored, and the full number never leaves the browser.
11. **Small issues:** the confirmation page showed an `undefined` car year, `innerHTML` allowed script injection, the company name was inconsistent, and the rental-day maths was copied into 3 files.
