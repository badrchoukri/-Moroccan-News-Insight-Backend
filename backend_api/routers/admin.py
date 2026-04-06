"""Dev/maintenance endpoints."""

from fastapi import APIRouter, Depends

from backend_api.config import Settings
from backend_api.dependencies import get_settings
from backend_api.repositories.json_store import invalidate_cache

router = APIRouter(prefix="/admin", tags=["admin"])


@router.post("/reload-json")
def reload_json_cache(settings: Settings = Depends(get_settings)) -> dict:
    if settings.data_source != "json":
        return {"detail": "DATA_SOURCE is not json — nothing to reload"}
    invalidate_cache()
    return {"detail": "JSON cache cleared; next request will re-read from disk"}
