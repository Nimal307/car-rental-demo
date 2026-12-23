# Deploying Spring Car Hire (free tier)

```
Browser ──► Netlify  (React site + /api proxy)  ──►  Render  (FastAPI, Docker)  ──►  Neon  (PostgreSQL)
            your-site.netlify.app                    spring-car-hire-api.onrender.com     AWS Frankfurt
```

- The browser only ever talks to the Netlify domain. Netlify forwards `/api/*` to Render, so there are no cross-origin calls and the backend URL never appears in the JavaScript.
- The live site and your PC never share data. Locally you use the docker-compose Postgres; live uses Neon. `DATABASE_URL` is the only difference.
- Every `git push` runs the **CI** workflow (backend tests, `alembic check`, frontend build). Render deploys only when CI passes. Netlify rebuilds when `frontend/` changes.
- On each start the backend runs the migrations and refreshes locations and extras. Nothing has to be run by hand except creating the first admin account.

| File | What it is |
|---|---|
| `render.yaml` | Render Blueprint: the backend service and its settings |
| `netlify.toml` | Netlify build settings, cache and security headers |
| `frontend/scripts/netlify-redirects.mjs` | Writes the `/api` proxy rule from `API_ORIGIN` at build time |
| `.github/workflows/ci.yml` | Tests and build on every push |

---

## 1. Put the code on GitHub

1. Create an **empty private** repository on GitHub, for example `spring-car-hire`, without a README or .gitignore.
2. From the project folder:
   ```powershell
   git init -b main
   git add .
   git status          # check: no .env, no backend/data/admins.json, bookings.json, customers.json
   git commit -m "Spring Car Hire v2"
   git remote add origin https://github.com/<your-account>/spring-car-hire.git
   git push -u origin main
   ```
3. On GitHub, open **Actions**. The **CI** run should go green. Render waits for it before every deploy.

## 2. Neon (database)

1. Go to https://neon.tech, then **New project**. Pick Postgres **17** and region **AWS Europe Central 1 (Frankfurt)**, the same region as Render.
2. Open **Connect** and turn **Connection pooling off**. The host must *not* contain `-pooler`. Copy the string. It looks like
   `postgresql://neondb_owner:****@ep-xxxx.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require`
   - Why direct: the app keeps its own small connection pool (at most 10 connections), and migrations are safest on a direct connection.
   - Keep this string private. It is the database password.
3. Create the tables and the first staff account from your PC. This also confirms the string works:
   ```powershell
   cd backend
   $env:DATABASE_URL = "postgresql://neondb_owner:****@ep-xxxx.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
   .\.venv\Scripts\python -m app.cli create-superadmin --username <your-username>
   Remove-Item Env:DATABASE_URL     # back to the local database
   ```
   It prints the database it is using, runs the migrations, then asks for a password.

## 3. Render (backend)

1. Go to https://render.com and sign in with GitHub. Choose **New → Blueprint** and pick the repository. Render reads `render.yaml`.
2. It asks for `DATABASE_URL`: paste the Neon string from step 2. It generates `JWT_SECRET` by itself.
3. **Apply**. The first Docker build takes a few minutes.
4. Open `https://<service>.onrender.com/api/health`. You should see `"database":"ok"`.
   Note the exact URL; it's needed twice below.

## 4. Netlify (website)

1. Go to https://netlify.com and sign in with GitHub. Choose **Add new project → Import an existing project** and pick the repository. The build settings come from `netlify.toml`, so leave them as they are.
2. Before deploying, add an environment variable (**Site configuration → Environment variables**):
   `API_ORIGIN` = `https://<service>.onrender.com` (no `/api` and no trailing slash).
   If it's missing, the build fails on purpose with a clear message.
3. Deploy. Then, under **Domain management**, rename the site (for example `spring-car-hire.netlify.app`), or add your own domain. Netlify issues the HTTPS certificate.

## 5. Keep the backend awake (and get alerts)

Render's free plan sleeps after 15 minutes without traffic. Waking up takes about a minute, which is longer than Netlify's proxy waits, so the first visitor would see an error.

Use a free uptime monitor such as https://uptimerobot.com:

1. **New monitor**: type **HTTP(s)**, URL `https://<service>.onrender.com/api/health/live`, interval **5 minutes**.
2. Add your email as the alert contact. You'll get an email if the backend goes down.

`/api/health/live` doesn't touch the database, so Neon can still sleep when nobody is booking and save its free compute hours. (`/api/health` checks the database too; use it by hand when debugging.)

## 6. Check the live site

- [ ] Home page loads; refreshing on a deep link (for example `/book/car`) still works
- [ ] `/admin`: sign in with the account from step 2
- [ ] Add a car **with a photo** (this tests uploads through the Netlify proxy) and see it on the public site
- [ ] Make a booking, look it up with reference + email, cancel it
- [ ] Your PC's local database is unchanged (`docker compose up -d postgres`, check in pgAdmin)

---

## Day-to-day

- **Update the site:** `git push`. CI runs, then Render and Netlify deploy by themselves. Watch the deploys in each dashboard.
- **Change the database schema:** do it locally first (change `models.py`, `alembic revision --autogenerate`, review, run the tests). The migration then runs on Render automatically at the next deploy.
- **Change business settings** (deposit, opening hours, car categories…): add or edit the variable in **Render → Environment**. Render restarts the service. Don't change `.env` for the live site; `.env` is only on your PC.
- **Logs:** Render → service → **Logs** (every request is logged with its status and time).
- **Roll back:** Render → **Deploys** → an older deploy → **Rollback**. On Netlify: **Deploys** → older deploy → **Publish deploy**. A rollback doesn't undo a database migration, so be careful after schema changes.
- **Add another staff account:** in the live admin portal (Staff page), or repeat the CLI command from step 2.

## Free-tier limits to know

| Service | Limit | What it means here |
|---|---|---|
| Render | 750 instance hours a month, 512 MB RAM | One service kept awake uses about 744 h. Don't add a second awake service. |
| Neon | 0.5 GB storage, limited compute hours, short restore window | Car photos are stored in the database: keep them around 1 MB or less each. |
| Netlify | Monthly free allowance for bandwidth and builds | Plenty for a demo. |
| GitHub Actions | 2,000 minutes a month for private repositories | CI takes about 2–3 minutes a push. |

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Netlify build: `API_ORIGIN must be…` | Set `API_ORIGIN` (step 4), then **Retry deploy** |
| Website shows "Something went wrong" on the first visit | Backend was asleep: wait a minute; check the uptime monitor is running |
| Render deploy fails at startup with `JWT_SECRET` | `JWT_SECRET` was removed from Render's environment: add a long random value |
| `/api/health` says `database: unreachable` | Wrong `DATABASE_URL`, or the Neon project was deleted or suspended |
| Render never deploys after a push | CI is red (see GitHub Actions), or the push didn't touch `backend/` |
| Admin sign-in works locally but not live | The live site has its own database: create the account against Neon (step 2) |
