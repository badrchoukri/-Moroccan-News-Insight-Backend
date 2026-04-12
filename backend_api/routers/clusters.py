from fastapi import APIRouter, Depends, HTTPException, Query
from mysql.connector import MySQLConnection

from backend_api.config import Settings
from backend_api.dependencies import get_mysql, get_settings
from backend_api.schemas.cluster import ClusterDetail, ClusterListResponse, ClusterSummary
from backend_api.schemas.common import PaginationMeta
from backend_api.services import cluster_service

router = APIRouter(prefix="/clusters", tags=["clusters"])


@router.get("", response_model=ClusterListResponse)
def list_clusters(
    settings: Settings = Depends(get_settings),
    conn: MySQLConnection | None = Depends(get_mysql),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    min_articles: int = Query(1, ge=1, description="Minimum articles per cluster (use 2 for cross-source events)"),
    min_sources: int = Query(2, ge=1, description="Minimum distinct sources required per cluster"),
    days_limit: int | None = Query(15, description="Only show clusters with articles published in the last N days"),
) -> ClusterListResponse:
    meta, rows = cluster_service.list_clusters(
        settings, conn, page, page_size, min_articles, min_sources, days_limit
    )
    return ClusterListResponse(
        meta=PaginationMeta(**meta),
        clusters=[ClusterSummary(**r) for r in rows],
    )


@router.get("/{cluster_id}", response_model=ClusterDetail)
def get_cluster(
    cluster_id: int,
    settings: Settings = Depends(get_settings),
    conn: MySQLConnection | None = Depends(get_mysql),
) -> ClusterDetail:
    row = cluster_service.get_cluster(settings, conn, cluster_id)
    if not row:
        raise HTTPException(status_code=404, detail="Cluster not found")
    return ClusterDetail(**row)
