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

## Progress

| Step | Status | Details |
|---|---|---|
| 1. GitHub | Done | https://github.com/Nimal307/car-rental-demo (branch `main`) |
| 2. Neon | Done | Project `car-rental-demo` (`red-sun-20732923`), branch `production`, Frankfurt. Tables created (migration `f9ecfa3e713e`). First admin account `nimal` (super_admin) created |
| 3. Render | Done | Blueprint `car-rental-api`, service `spring-car-hire-api` (Free, Frankfurt): https://spring-car-hire-api.onrender.com. `/api/health` shows `"database":"ok"`, `/docs` is hidden (404) |
| 4. Netlify | Done | https://democarhireapp.netlify.app, env var `API_ORIGIN=https://spring-car-hire-api.onrender.com`. Pages, deep links and the `/api` proxy checked |
| 5. Uptime monitor | Not started | |
| 6. Live checks | Not started | |

Update this table as you go.

---

## 1. Put the code on GitHub (done)

The repository is https://github.com/Nimal307/car-rental-demo. Local `origin` points there, so updating it is just:
```powershell
git add .
git commit -m "what changed"
git push
```
Every push runs the **CI** workflow (GitHub → **Actions**). Render waits for it to be green before deploying.

`.gitignore` keeps secrets out of the repository: `.env`, `.env.*` (including `.env.local`), `.neon` and `node_modules/`. Before a commit, `git status` must never list `backend/.env` or `.env.local`.

## 2. Neon (database)

### 2.1 What was set up (done)

The project was linked with the Neon CLI, following https://neon.com/get-started/prompt.md:
```powershell
npm i -g neon@latest          # installs the `neon` command (v9.23 at the time)
neon login                    # browser sign-in with your Neon account
neon init -y --agent claude-code --org-id org-proud-truth-33811841 --project-id red-sun-20732923
```
`neon init` did the following:

| Result | Where | In git? |
|---|---|---|
| Links this folder to the Neon project (org, project, branch `production`) | `.neon` | No (ignored) |
| Neon connection strings and other Neon variables | `.env.local` (project root) | No (ignored by `.env.*`) |
| Neon plugin for Claude Code (skills + Neon MCP server) | your user Claude config, not the repo | n/a |
| `neon.ts`, root `package.json`, `package-lock.json`, `node_modules/` | project root | **Deleted afterwards** (see below) |

Why those files were deleted: `neon.ts` declares *Neon's own* extra services (Neon Auth, Functions, Object Storage…) and is used only by `neon config` / `neon deploy`. This app uses Neon only as a plain PostgreSQL database. Login, file uploads and the API are all in the FastAPI backend. The root `package.json` existed only for `neon.ts`. The Neon CLI keeps working without them, because the project link is in `.neon`.

### 2.2 The two connection strings in `.env.local`

| Variable | Host contains `-pooler`? | Use it for |
|---|---|---|
| `DATABASE_URL_UNPOOLED` | No (direct) | **This app.** Render's `DATABASE_URL`, migrations, the CLI command below |
| `DATABASE_URL` | Yes (pooled) | Not used by this app |

- Why direct: the backend keeps its own small connection pool (at most 10 connections), and migrations are safest on a direct connection. `backend/app/core/config.py` changes the `postgresql://` prefix to `postgresql+psycopg://` by itself, so the string can be pasted as it is.
- **`.env.local` is not read by the backend.** The backend reads `backend/.env`, which still points at the local Docker database. Your PC and the live site never share data. `.env.local` is only a safe place to copy the Neon string from.
- Keep these strings private: each contains the database password. Never commit them or put them in the frontend.
- Other variables in `.env.local` (`NEON_BRANCH*`, `NEON_FUNCTION_HOST_SUFFIX`, `NEON_AI_GATEWAY_*`) are not used by this app.
- To refresh `.env.local` (for example after resetting the password in the Neon console): `neon env pull`.

### 2.3 Create the first admin account (done: `nimal`)

The tables are already created. Create your staff login in the live database. In your own terminal (it asks you to type a password), from the `backend` folder:
```powershell
$env:DATABASE_URL = ((Get-Content ..\.env.local | Where-Object { $_ -match '^DATABASE_URL_UNPOOLED=' }) -split '=',2)[1].Trim().Trim('"')
.\.venv\Scripts\python -m app.cli create-superadmin --username <your-username>
Remove-Item Env:DATABASE_URL     # back to the local database
```
The first line copies the direct Neon string into this terminal session only, without showing it. Close the terminal or run the last line afterwards, or later commands would hit the live database.

The same `$env:DATABASE_URL = ...` line works for any one-off job against the live database, for example `.\.venv\Scripts\alembic current` (shows the migration version). Normally you don't need it: Render runs the migrations by itself on every deploy.

### 2.4 Useful Neon commands

| Command | What it does |
|---|---|
| `neon me` | Shows which Neon account the CLI is signed in to |
| `neon env pull` | Rewrites `.env.local` from the linked branch |
| `neon branches list` | Lists the project's branches |
| `neon login` | Signs in again if the CLI says you're signed out |

Console: https://console.neon.tech/app/projects/red-sun-20732923/ (tables, SQL editor, usage, password reset).

The Neon plugin's MCP server must be authorized once before Claude can use it: run `/mcp` in Claude Code and sign in to Neon. It isn't needed for anything in this guide.

## 3. Render (backend)

1. Go to https://render.com and sign in with GitHub. Choose **New → Blueprint** and pick the repository. Render reads `render.yaml`.
2. It asks for `DATABASE_URL`: paste the value of **`DATABASE_URL_UNPOOLED`** from `.env.local` (step 2.2), without quotes. It generates `JWT_SECRET` by itself.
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
| Admin sign-in works locally but not live | The live site has its own database: create the account against Neon (step 2.3) |
| `neon` says "Not signed in" | Run `neon login` and approve in the browser |
| Neon compute suspended / quota error | Free-plan compute hours used up: check usage in the Neon console |
