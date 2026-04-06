import json

from fastapi import APIRouter, Depends

from backend_api.config import Settings
from backend_api.dependencies import get_settings
from backend_api.repositories.base import ping_mysql
from backend_api.repositories.json_store import load_clusters_json

router = APIRouter(tags=["health"])


@router.get("/health")
def health(settings: Settings = Depends(get_settings)) -> dict:
    data: dict = {
        "status": "ok",
        "data_source": settings.data_source,
        "database": "not_applicable",
        "json_file": None,
        "ai_providers_configured": settings.ai_providers_configured(),
    }

    if settings.data_source == "mysql":
        ok = ping_mysql(
            settings.db_host,
            settings.db_port,
            settings.db_user,
            settings.db_password,
            settings.db_name,
        )
        data["database"] = "connected" if ok else "unavailable"
        if not ok:
            data["status"] = "degraded"
    else:
        p = settings.resolved_json_path()
        data["json_file"] = str(p)
        data["json_readable"] = p.is_file()
        if not p.is_file():
            data["status"] = "degraded"
        else:
            try:
                d = load_clusters_json(p)
                data["json_clusters"] = len(d.get("clusters") or [])
                data["json_singletons"] = len(d.get("singletons") or [])
            except (OSError, ValueError, json.JSONDecodeError):
                data["status"] = "degraded"

    return data
