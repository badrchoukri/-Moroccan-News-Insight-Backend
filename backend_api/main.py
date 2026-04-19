from pathlib import Path
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from backend_api.routers import api_router as v1_router
from backend_api.dependencies import get_settings, get_mysql
from backend_api.repositories.base import mysql_connection
from backend_api.repositories import user_repo

# Configure recommender debug logging
logging.basicConfig(level=logging.INFO)
logging.getLogger("recommender").setLevel(logging.DEBUG)

_STATIC = Path(__file__).resolve().parent / "static"

app = FastAPI(
    title="Moroccan News Discovery API",
    description="Backend API + web UI to run the discovery scraper and view results.",
    version="1.0.0",
)

_settings = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=_settings.cors_origin_list(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(v1_router, prefix="/api/v1")


@app.on_event("startup")
def _create_recommendation_tables() -> None:
    """Ensure users and user_interactions tables exist on startup."""
    try:
        with mysql_connection(
            _settings.db_host,
            _settings.db_port,
            _settings.db_user,
            _settings.db_password,
            _settings.db_name,
        ) as conn:
            user_repo.ensure_tables(conn)
            logging.info("[startup] users + user_interactions tables ready.")
    except Exception as exc:
        logging.warning(f"[startup] Could not create recommendation tables: {exc}")


# Serve the React build's static assets (JS, CSS, images)
app.mount("/assets", StaticFiles(directory=_STATIC / "assets"), name="assets")


@app.get("/api")
def api_info() -> dict:
    return {
        "message": "Moroccan News Discovery API",
        "status": "online",
        "docs": "/docs",
        "ui": "/",
        "scrape": "POST /api/v1/scrape/run",
    }


# Catch-all: serve the React SPA for any non-API route
@app.get("/{full_path:path}")
def serve_spa(full_path: str) -> FileResponse:
    return FileResponse(_STATIC / "index.html")
