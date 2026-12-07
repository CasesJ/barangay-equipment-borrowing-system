"""Configuration settings for the Barangay Equipment Borrowing System."""
import os
from pathlib import Path

from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parent
load_dotenv(ROOT_DIR / ".env")


def env_bool(name, default=False):
    """Read a conventional boolean environment variable."""
    value = os.environ.get(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


class Config:
    """Base application configuration."""
    APP_ENV = os.environ.get("APP_ENV", "development").strip().lower()
    DEBUG = env_bool("FLASK_DEBUG", False)
    SECRET_KEY = os.environ.get("FLASK_SECRET_KEY", "")
    SUPABASE_URL = os.environ.get(
        "SUPABASE_URL", os.environ.get("VITE_SUPABASE_URL", "")
    )
    # This key is used only by Flask on the server and must never be sent to
    # the browser. SUPABASE_SERVICE_ROLE_KEY keeps deployments using the
    # legacy Supabase service-role key working (a common Vercel variable name).
    SUPABASE_SECRET_KEY = os.environ.get(
        "SUPABASE_SECRET_KEY", os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    )
    # Sessions are issued to the Vercel origin by the Next.js proxy, not to
    # the separately hosted Flask origin.
    SESSION_COOKIE_NAME = os.environ.get("SESSION_COOKIE_NAME", "barangay_session")
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SECURE = env_bool("SESSION_COOKIE_SECURE", APP_ENV == "production")
    SESSION_COOKIE_SAMESITE = os.environ.get("SESSION_COOKIE_SAMESITE", "Lax")
    # Flask is API and session middleware only; the browser UI is served by Next.js.
    FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:3000").rstrip("/")
    # AI credentials stay on the Flask service. They are deliberately not
    # mirrored in the frontend environment.
    OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "")
    OPENAI_MODEL = os.environ.get("OPENAI_MODEL", "gpt-4.1-mini")
    AI_REQUEST_TIMEOUT = int(os.environ.get("AI_REQUEST_TIMEOUT", "20"))
    ROOT_DIR = ROOT_DIR
