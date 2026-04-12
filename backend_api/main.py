from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from backend_api.routers import api_router as v1_router
from backend_api.dependencies import get_settings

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
