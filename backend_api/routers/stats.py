from fastapi import APIRouter, Depends
from mysql.connector import MySQLConnection

from backend_api.config import Settings
from backend_api.dependencies import get_mysql, get_settings
from backend_api.schemas.stats import StatsResponse, SidebarStatsResponse
from backend_api.services import stats_service

router = APIRouter(prefix="/stats", tags=["stats"])

@router.get("", response_model=StatsResponse)
def get_stats(
    settings: Settings = Depends(get_settings),
    conn: MySQLConnection | None = Depends(get_mysql),
) -> StatsResponse:
    stats_data = stats_service.get_dashboard_stats(settings, conn)
    return StatsResponse(**stats_data)


@router.get("/sidebar", response_model=SidebarStatsResponse)
def get_sidebar_stats(
    conn: MySQLConnection | None = Depends(get_mysql),
) -> SidebarStatsResponse:
    if conn is None:
        return SidebarStatsResponse(publishers=[], briefing=[], trending=[], language={"arabic": 0, "french": 0, "english": 0, "totalArticles": 0})
    data = stats_service.get_sidebar_stats(conn)
    return SidebarStatsResponse(**data)

