# Deployment guide

This project deploys as two **Vercel Services** in one Vercel project and on
one public domain:

- **frontend:** the Next.js application in `frontend/`.
- **backend:** the Flask application exported as `app:app` at the repository
  root, which alone connects to Supabase.

The backend stays private. Vercel injects its internal URL into the frontend
as `FLASK_API_URL` through the service binding in `vercel.json`. The browser
only talks to the public Vercel origin; the Next.js `/api/proxy/*` route
forwards Flask calls and relays its session cookie. A browser-to-Flask CORS
policy is therefore neither required nor desirable.

## Vercel

1. Keep the existing Vercel project connected to this repository, but change
   its **Root Directory** to the repository root (leave it blank in the Vercel
   UI) so Vercel can read the root `vercel.json`.
2. In **Settings → Build and Deployment**, set **Framework Preset** to
   **Services**. Services mode requires both that setting and the root
   `vercel.json` `services` configuration.
3. Do not configure `FLASK_API_URL` in Vercel. It is a private, runtime-only
   value injected by the frontend service binding; never set it with a
   `NEXT_PUBLIC_` prefix.
4. Add the backend-only variables below to the project for Preview and
   Production, then deploy a Preview and promote it after validation.

## Flask backend configuration

Set these environment variables on the single Vercel project. Enter real
values only in the Vercel secret manager; never commit them.

```text
APP_ENV=production
FLASK_DEBUG=false
SESSION_COOKIE_SECURE=true
SESSION_COOKIE_SAMESITE=Lax
FLASK_SECRET_KEY=<long-random-secret>
SUPABASE_URL=<your-supabase-project-url>
SUPABASE_SECRET_KEY=<your-sb_secret-service-key>
```

`SUPABASE_SERVICE_ROLE_KEY` is also accepted for older Supabase projects that
still use the legacy service-role JWT. Set one private server key only; it is
available to the backend service and never exposed to browser code. If signup
reports that account creation is unavailable, inspect the backend service logs:
each Supabase API failure is logged with its underlying cause.

`/api/health` only confirms that Flask is running. It intentionally does not
query Supabase, so a successful health check is not proof of database access.

## Deployment validation

After both services are deployed, verify through the Vercel URL:

1. `GET /api/proxy/api/health` returns `{"status":"ok"}`.
2. Unauthenticated `GET /api/proxy/api/session` returns `401`.
3. In a non-production test account, log in, refresh the page, log out, and
   verify that Admin and User accounts receive only their permitted screens.
4. Use a controlled test transaction to verify request submission, approval,
   release, return, stock updates, audit records, and reports.

Do not direct browser requests to the Flask URL, and do not enable permissive
CORS for the Vercel application. The existing Supabase RPC functions remain
unchanged and continue to run from Flask with its server-only key.
