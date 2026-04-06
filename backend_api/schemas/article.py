from pydantic import BaseModel

from backend_api.schemas.common import PaginationMeta


class ArticleRow(BaseModel):
    id: int
    cluster_id: int | None
    title: str
    source: str | None
    url: str
    published_date: str | None = None
    scraped_at: str | None = None
    run_at: str | None = None


class ArticleListResponse(BaseModel):
    meta: PaginationMeta
    articles: list[ArticleRow]
