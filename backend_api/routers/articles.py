from fastapi import APIRouter, Depends, Query
from mysql.connector import MySQLConnection

from backend_api.config import Settings
from backend_api.dependencies import get_mysql, get_settings
from backend_api.schemas.article import ArticleListResponse, ArticleRow
from backend_api.schemas.common import PaginationMeta
from backend_api.services import article_service

router = APIRouter(prefix="/articles", tags=["articles"])


@router.get("", response_model=ArticleListResponse)
def list_articles(
    settings: Settings = Depends(get_settings),
    conn: MySQLConnection | None = Depends(get_mysql),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    cluster_id: int | None = Query(None),
    source: str | None = Query(None, description="Filter by outlet name"),
) -> ArticleListResponse:
    meta, rows = article_service.list_articles(
        settings, conn, page, page_size, cluster_id, source
    )
    return ArticleListResponse(
        meta=PaginationMeta(**meta),
        articles=[ArticleRow(**r) for r in rows],
    )
