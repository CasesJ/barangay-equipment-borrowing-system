# Barangay Equipment Borrowing System

A web application for managing barangay-owned reusable equipment and the full borrowing lifecycle. It provides inventory tracking, borrower management, borrowing requests, approvals, releases, returns, reports, and audit logging.

The application has two roles:

- **Admin** manages equipment, borrowers, requests, releases, returns, reports, and audit logs.
- **User** browses available equipment, submits borrowing requests, and tracks their own requests and borrowed items.

## Architecture

The browser uses the Next.js frontend. Its same-origin proxy forwards requests to the Flask API, which is the only application service that accesses Supabase. This keeps the private Supabase key out of browser code.

```text
Browser -> Next.js (localhost:3000) -> Flask API (localhost:5000) -> Supabase
```

## Prerequisites

- Python 3.10 or newer
- Node.js 18.17 or newer
- npm
- A Supabase project with access to its SQL Editor and private API key

## Local setup

### 1. Create the Supabase schema

In the Supabase Dashboard, open **SQL Editor** and run these migrations in order:

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_api_rpcs.sql`
3. `supabase/migrations/003_rename_staff_role_to_user.sql` (needed only when upgrading a database that previously used the `Staff` role)

### 2. Configure the Flask API

Copy the backend example environment file and replace the placeholder values:

```powershell
Copy-Item .env.example .env
```

Install Python dependencies. A virtual environment already exists in this repository; otherwise, create and activate one before running the install command.

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Start Flask in one terminal:

```powershell
.\.venv\Scripts\python.exe app.py
```

The API is available at `http://127.0.0.1:5000`. Check it with `http://127.0.0.1:5000/api/health`.

### 3. Configure and run the frontend

In a second terminal:

```powershell
Set-Location frontend
Copy-Item .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`. Use this URL for normal local development; the frontend forwards API requests to Flask and preserves session cookies.

## Environment variables

### Backend (`.env`)

| Variable | Required locally | Purpose |
| --- | --- | --- |
| `APP_ENV` | No | Environment name. Defaults to `development`; set to `production` for deployment. |
| `FLASK_DEBUG` | No | Enables Flask debug mode when set to `true`. Defaults to `false`. |
| `FLASK_SECRET_KEY` | Yes | Long, random key used to sign Flask sessions. |
| `SUPABASE_URL` | Yes | Supabase project URL. `VITE_SUPABASE_URL` is accepted as a fallback. |
| `SUPABASE_SECRET_KEY` | Yes | Private `sb_secret_...` key used by Flask for Supabase Data API and RPC calls. Never expose it to the frontend. |
| `SUPABASE_SERVICE_ROLE_KEY` | Alternative | Legacy name accepted instead of `SUPABASE_SECRET_KEY` for older Supabase projects. |
| `SESSION_COOKIE_NAME` | No | Flask session-cookie name. Defaults to `barangay_session`. |
| `SESSION_COOKIE_SECURE` | No locally; yes in production | Sends cookies only over HTTPS. It defaults to `true` in production. |
| `SESSION_COOKIE_SAMESITE` | No | Cookie SameSite policy. Defaults to `Lax`. |
| `FRONTEND_URL` | No | Browser-facing frontend origin. Defaults to `http://localhost:3000`. |

The checked-in `.env.example` also contains `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for possible future browser use. The current frontend does not require them, and neither may replace Flask's private server credential.

### Frontend (`frontend/.env.local`)

| Variable | Required locally | Purpose |
| --- | --- | --- |
| `FLASK_API_URL` | Recommended | Flask API origin used by the server-side Next.js proxy. Set it to `http://127.0.0.1:5000` locally. Do not prefix it with `NEXT_PUBLIC_`. |

## First administrator

New self-registered accounts receive the `User` role. After creating the first account, promote the intended administrator from the Supabase SQL Editor:

```sql
update public.users
set role = 'Admin'
where lower(email) = lower('admin@example.com');
```

## Tests

Run the backend test suite from the repository root:

```powershell
.\.venv\Scripts\python.exe -m pytest
```

## Production notes

Deploy `frontend/` to Vercel and the repository root as a Python web service. Set `FLASK_API_URL` only in the Vercel server environment; set `FLASK_SECRET_KEY`, `SUPABASE_URL`, and the private Supabase key only on the Flask service. In production, use `APP_ENV=production`, `FLASK_DEBUG=false`, and `SESSION_COOKIE_SECURE=true`.

See [DEPLOYMENT.md](DEPLOYMENT.md) for deployment validation and [SUPABASE_SETUP.md](SUPABASE_SETUP.md) for database setup details.
