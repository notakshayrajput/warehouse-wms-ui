# Warehouse WMS

A small warehouse management system for a 5x5 floor (columns A-E, rows 1-5). A1 is
the transfer point; the other 24 cells store one pallet each. Users log in with one of
three roles:

- **Admin**: everything, including user management.
- **Auditor**: read-only, plus the occupancy dashboard.
- **Technician**: loads and unloads pallets.

Everyone sees the live map, pallet details and the shuttle status.

This repository is the **React + TypeScript UI** and the Playwright end-to-end suite.
The API is a separate Django REST Framework project.

| | |
|---|---|
| UI repository | https://github.com/notakshayrajput/warehouse-wms-ui |
| API repository | https://github.com/notakshayrajput/warehouse-wms-api ([setup README](https://github.com/notakshayrajput/warehouse-wms-api#readme)) |
| Design notes | [DESIGN.md](DESIGN.md) |
| AI usage | [AI_USAGE.md](AI_USAGE.md) |

## Hosted demo

| | URL |
|---|---|
| UI (Vercel) | https://warehouse-wms-ui.vercel.app |
| Browser login | https://warehouse-wms-ui.vercel.app/login |
| API (PythonAnywhere) | https://notakshayrajput.pythonanywhere.com ([health](https://notakshayrajput.pythonanywhere.com/health/)) |

Demo usernames are `demo_admin`, `demo_auditor` and `demo_technician`. The hosted
passwords are supplied only in the submission form.

Hosting notes:

- The UI is a static Vite build on Vercel's free Hobby plan, built with
  `VITE_API_BASE_URL=https://notakshayrajput.pythonanywhere.com`. Every push to `main`
  redeploys it.
- The app uses client-side routes (`/login`, `/dashboard`, ...). `vercel.json` serves
  `index.html` for every path, so direct visits and refreshes work. `public/_redirects`
  does the same on Netlify and Cloudflare Pages.
- The API runs on PythonAnywhere's free tier with SQLite on its persistent disk. It
  does not sleep, so there are no cold starts. A free web app must be renewed once a
  month with one click; the current period runs to 1 January 2027. Setup steps are in
  the [API README](https://github.com/notakshayrajput/warehouse-wms-api#deployment-pythonanywhere).
- If the API is briefly unreachable during a reload, the UI keeps the saved session and
  shows **Retry** instead of logging the user out.

## Stack and runtimes

- **Node.js >= 20** (developed and tested on Node 24), npm 9+.
- Vite 6, React 18, TypeScript 5.6, MUI 6, TanStack Query 5, React Router 6, Recharts 2,
  axios.
- Playwright (Chromium) for end-to-end tests.
- API: Python 3.12, Django 5.2, DRF; SQLite locally (see the API README).

## Run locally

Start the API first (full steps in the API README):

```bash
cd warehouse-wms-api
py -3.12 -m venv .venv            # macOS/Linux: python3.12 -m venv .venv
.venv/Scripts/activate            # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
# set the six EVAL_* variables (or copy .env.example to .env and edit it)
python manage.py migrate --noinput
python manage.py seed_demo        # idempotent: demo users, grid, shuttle, 7-day history
python manage.py runserver 127.0.0.1:8000 --noreload
```

Then the UI:

```bash
cd warehouse-wms-ui
npm install
npm start                         # Vite dev server on http://127.0.0.1:5173
```

Open http://127.0.0.1:5173/login and sign in with one of the demo accounts.

## Environment variables

Copy `.env.example` to `.env` for local use; real environment variables take
precedence. Never commit `.env`.

| Variable | Default | Used by | Purpose |
|---|---|---|---|
| `VITE_API_BASE_URL` | unset | dev server / build | API base URL (first non-empty of these three wins) |
| `API_BASE_URL` | unset | dev server / build, Playwright | API base URL; Playwright uses it for setup and cleanup calls |
| `REACT_APP_API_BASE_URL` | unset | dev server / build | Fallback API base URL; if all three are empty, `http://127.0.0.1:8000` |
| `HOST` | `127.0.0.1` | dev server | Bind address for `npm start` |
| `PORT` | `5173` | dev server | Port for `npm start` |
| `UI_BASE_URL` / `BASE_URL` | `http://127.0.0.1:5173` | Playwright | UI under test |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | `test-results/results.json` | Playwright | Full JSON report path |
| `EVAL_ADMIN_USERNAME` / `EVAL_ADMIN_PASSWORD` | none | Playwright, API seed | Demo admin |
| `EVAL_AUDITOR_USERNAME` / `EVAL_AUDITOR_PASSWORD` | none | Playwright, API seed | Demo auditor |
| `EVAL_TECHNICIAN_USERNAME` / `EVAL_TECHNICIAN_PASSWORD` | none | Playwright, API seed | Demo technician |

The API base URL is fixed when the dev server starts or the bundle is built
(`vite.config.ts`), so restart `npm start` after changing it.

## Demo accounts

| Role | Username |
|---|---|
| Admin | `demo_admin` |
| Auditor | `demo_auditor` |
| Technician | `demo_technician` |

Passwords are never stored in the repositories. Locally, `seed_demo` creates or
updates these accounts from the `EVAL_*` variables. The hosted passwords are given
only in the submission form.

## Tests

Start the API (seeded with the same `EVAL_*` values) and the UI first, then run:

```bash
npx playwright install chromium   # once
npm test                          # playwright test: Chromium, 1 worker, no retries
```

Playwright does not start any servers (there is no `webServer` entry). It writes a
list report to the console and a full JSON report to `PLAYWRIGHT_JSON_OUTPUT_FILE`
(default `test-results/results.json`, not committed).

### Recorded result

On **2026-12-01**, against a local API (SQLite) and the Vite dev server, on Windows 11
with Node 24: **19 passed, 0 failed, 0 skipped** (about 1.1 minutes). The API's own
suite (`python manage.py test`) gave **58 passed**.

| Spec | What it checks |
|---|---|
| `auth.spec.ts` (6) | Each role logs in and sees name and role. A wrong password shows an error. Logout clears the token and protects routes. A reload while the API is unreachable keeps the session and offers Retry. |
| `permissions.spec.ts` (4) | Auditor has no load/unload controls, and the API rejects them with 403. Technician is blocked from users and dashboard in the UI and the API. Admin reaches every page. |
| `load-unload.spec.ts` (1) | Load into a free cell, see the details, unload back to A1. Checked on the map and through the API. |
| `validation.spec.ts` (3) | A cell that becomes occupied gives a 409 and state is kept. A duplicate in-stock pallet number is rejected. Quantity 0 is blocked before any API call. |
| `realtime.spec.ts` (1) | A load, then an unload, made through the API by another session appear on an open map within 5 seconds. |
| `dashboard.spec.ts` (1) | Occupied/free counts equal the API summary. There are 7 history rows. Today equals the live map. |
| `admin-users.spec.ts` (1) | Admin creates a technician who can log in, then deactivates them and their login fails. |
| `mobile.spec.ts` (2) | At 375px: the map fits without horizontal scroll and the drawer works. The dashboard chart's x-axis labels do not overlap. |

Data handling: each run uses unique pallet numbers (`E2E-<timestamp>-<n>`), picks free
cells through the API and unloads them in `finally` blocks. Occupancy is therefore
unchanged after a run, and the suite can be repeated against the same database.

## Project layout

```
src/api/         axios client (token header, 401 handling), typed endpoints, error helpers
src/auth/        AuthContext (login, logout, session restore), RequireAuth, RequireRole
src/components/  layout, warehouse grid and cells, dialogs, tables, history chart
src/pages/       Login, Map, Pallets, Shuttle, Dashboard, Users
tests/e2e/       Playwright specs and helpers (env, API and UI helpers)
```

## Known limitations

- **One token per user.** DRF token auth gives each user one token. Logging out in one
  browser signs that user out everywhere, and tokens never expire.
- **Token storage.** The token is kept in `localStorage`, so an XSS bug could read it.
  This is accepted for the exercise.
- **No login throttling.** The API does not rate-limit or lock out repeated logins.
- **Polling, not push.** The map polls every 3 s and the dashboard every 5 s; there are
  no WebSockets.
- **E2E users accumulate.** Users are only soft-deleted, so the deactivated
  `e2e_tech_*` users created by `admin-users.spec.ts` stay in the database.
- **Vite host check.** The dev server only answers for `localhost` and IP-address hosts.
  A custom hostname pointing at it gets a 403.
- **Display-only shuttle.** Shuttle status is shown as stored, with no simulation.
- **Free hosting limits.** The PythonAnywhere free web app must be renewed monthly
  (current period ends 1 January 2027), and the hosted database is a single SQLite file.
