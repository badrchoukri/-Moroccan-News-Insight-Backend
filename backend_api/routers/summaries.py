from fastapi import APIRouter, Depends, HTTPException
from mysql.connector import MySQLConnection
from pydantic import BaseModel

from backend_api.config import Settings
from backend_api.dependencies import get_mysql, get_settings
from backend_api.services import cluster_service

router = APIRouter(prefix="/summaries", tags=["summaries"])


class SummaryOut(BaseModel):
    cluster_id: int
    ai_summary: str | None = None
    model_used: str | None = None
    article_count_at_summary: int | None = None
    summary_updated_at: str | None = None


@router.get("/{cluster_id}", response_model=SummaryOut)
def get_summary(
    cluster_id: int,
    settings: Settings = Depends(get_settings),
    conn: MySQLConnection | None = Depends(get_mysql),
) -> SummaryOut:
    row = cluster_service.get_summary_only(settings, conn, cluster_id)
    if not row:
        raise HTTPException(status_code=404, detail="Cluster not found")
    return SummaryOut(**row)
