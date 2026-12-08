# Barangay Equipment Borrowing System

A web application for managing barangay-owned equipment and its borrowing lifecycle. It gives administrators one place to maintain inventory, borrower records, transactions, returns, reports, and audit logs, while regular users can request equipment and follow their own requests and borrowed items.

## Features

### Administrator

- Manage equipment inventory, including available, low-stock, and out-of-stock status.
- Create, update, search, and delete borrower records.
- Create direct borrowing transactions or review user-submitted requests.
- Approve, reject, cancel, and release requests while keeping stock consistent.
- Record complete or partial returns.
- View dashboards, equipment and borrowing reports, borrower history, and audit logs.
- Generate AI-assisted report summaries and answers from the currently filtered report data when Gemini is configured.

### User

- Create an account and sign in with a username or email.
- Browse equipment that is currently available.
- Submit equipment borrowing requests with quantity, purpose, needed date, and expected return date.
- View personal request history, borrowed items, and profile information.

## Technology

- **Frontend:** Next.js 15, React 18, CSS
- **Backend:** Python, Flask 3, Gunicorn
- **Database:** Supabase Data API and PostgreSQL RPC functions
- **Deployment:** Vercel Services (Next.js frontend and private Flask backend)
- **Optional reporting AI:** Google Gemini via the `google-genai` SDK

## Project structure

```text
.
├── frontend/                 # Next.js browser interface and Flask proxy routes
├── routes/                   # Flask route blueprints and role-protected APIs
├── supabase/migrations/      # Database schema and transactional RPC functions
├── tests/                    # Flask, validation, service, and deployment tests
├── app.py                    # Flask application entry point
├── config.py                 # Environment-based application configuration
├── database.py               # Supabase Data API helpers
├── services.py               # Business logic and dashboard helpers
└── vercel.json               # Vercel Services configuration
```

## Prerequisites

- Python 3
- Node.js and npm
- A Supabase project
- A Gemini API key only if AI reporting is required

## Local setup

1. Create a Python virtual environment and install backend dependencies:

   ```powershell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install -r requirements.txt
   ```

2. Create a local environment file from the example and set the required values:

   ```powershell
   Copy-Item .env.example .env
   ```

   Set `FLASK_SECRET_KEY`, `SUPABASE_URL`, and `SUPABASE_SECRET_KEY` in `.env`. Keep the Supabase secret key and Gemini key private; never commit `.env`.

3. In the Supabase SQL Editor, run the migrations in this order:

   ```text
   supabase/migrations/001_initial_schema.sql
   supabase/migrations/002_api_rpcs.sql
   supabase/migrations/003_rename_staff_role_to_user.sql
   ```

4. Install frontend dependencies:

   ```powershell
   npm --prefix frontend install
   ```

5. Start the backend and frontend in separate terminals:

   ```powershell
   # Terminal 1 — Flask API
   .\.venv\Scripts\python.exe app.py
   ```

   ```powershell
   # Terminal 2 — Next.js interface
   npm --prefix frontend run dev
   ```

   Open `http://localhost:3000`. The Flask health endpoint is available at `http://localhost:5000/api/health`.

New self-registered accounts receive the `User` role. Promote the intended administrator in the Supabase SQL Editor:

```sql
update public.users
set role = 'Admin'
where lower(email) = lower('admin@example.com');
```

## Configuration

The backend reads these values from `.env` or its hosting environment:

| Variable | Purpose |
| --- | --- |
| `APP_ENV` | Application environment (`development` or `production`) |
| `FLASK_DEBUG` | Enables Flask debug mode for local development |
| `FLASK_SECRET_KEY` | Signs Flask sessions |
| `SESSION_COOKIE_SECURE` | Requires HTTPS cookies in production |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SECRET_KEY` | Private Supabase server key; never expose it to the browser |
| `GEMINI_API_KEY` | Optional key for AI report assistance |
| `GEMINI_MODEL` | Optional Gemini model override |

## Testing

Run the backend test suite with:

```powershell
.\.venv\Scripts\python.exe -m pytest
```

## Deployment

The repository is configured for Vercel Services:

- `frontend/` is deployed as the public Next.js application.
- The repository root is deployed as a private Flask backend (`app:app`).
- The frontend forwards browser requests to Flask through internal proxy routes, so the Flask service URL and server-only keys stay private.

For the full environment-variable checklist and validation procedure, see [DEPLOYMENT.md](DEPLOYMENT.md). For Supabase-specific instructions, see [SUPABASE_SETUP.md](SUPABASE_SETUP.md).

## Documentation

- [System documentation](SYSTEM_DOCUMENTATION.md)
- [Technology and AI tools](TECHNOLOGY_AND_AI_TOOLS.md)
- [Deployment guide](DEPLOYMENT.md)
- [Supabase setup](SUPABASE_SETUP.md)

## Security notes

- Passwords are hashed before storage.
- Role checks protect administrator and user functions on the server.
- Sensitive configuration is excluded through `.gitignore`.
- Database updates for key borrowing and return operations use Supabase RPC functions to preserve stock consistency.
