"""Flask application entry point for Barangay Equipment Borrowing System."""
import os
from datetime import date, datetime

from flask import Flask, jsonify, request
from flask.json.provider import DefaultJSONProvider
from werkzeug.exceptions import HTTPException

from config import ROOT_DIR, Config
from routes import register_routes


class CustomJSONProvider(DefaultJSONProvider):
    """Serialize date and datetime objects to ISO format."""

    def default(self, o):
        if isinstance(o, (date, datetime)):
            return o.isoformat()
        return super().default(o)


def create_app(config_class=Config):
    """Application factory for creating and configuring the Flask app."""
    app = Flask(__name__)
    app.config.from_object(config_class)

    if app.config["APP_ENV"] == "production":
        if not app.config.get("SECRET_KEY"):
            raise RuntimeError("FLASK_SECRET_KEY must be configured in production.")
        if app.config.get("DEBUG"):
            raise RuntimeError("FLASK_DEBUG must be disabled in production.")
        if not app.config.get("SESSION_COOKIE_SECURE"):
            raise RuntimeError(
                "SESSION_COOKIE_SECURE must be enabled in production."
            )

    app.json = CustomJSONProvider(app)

    @app.errorhandler(Exception)
    def handle_unexpected_error(error):
        """Keep implementation details out of ordinary-user error responses."""
        if isinstance(error, HTTPException):
            return error

        app.logger.exception("Unexpected application error")

        if request.path.startswith("/api/"):
            return jsonify(
                error="Unable to complete the request. Please try again."
            ), 500

        return (
            "Unable to complete the request. "
            "No changes were saved. Please try again.",
            500,
        )

    @app.get("/")
    def local_landing():
        """Local landing page served by Flask on port 5000."""
        return """
        <!doctype html>
        <html lang="en">
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <title>Barangay Equipment Borrowing System</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    max-width: 720px;
                    margin: 80px auto;
                    padding: 0 24px;
                    color: #1f2937;
                }
                h1 { color: #166534; }
                a { color: #2563eb; }
            </style>
        </head>
        <body>
            <h1>Barangay Equipment Borrowing System</h1>
            <p>The Flask application is running successfully.</p>
            <p>
                Server health:
                <a href="/api/health">/api/health</a>
            </p>
        </body>
        </html>
        """

    # Register all modular blueprints after the local root page.
    register_routes(app)

    @app.get("/api/health")
    def health_check():
        """Liveness check for the hosting platform; it does not query Supabase."""
        return jsonify(status="ok"), 200

    return app


ROOT = ROOT_DIR

app = create_app()

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", "5000")),
        debug=app.config["DEBUG"],
    )