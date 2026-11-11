from pydantic import BaseModel, Field
from typing import Optional

from backend_api.schemas.common import PaginationMeta


class ArticleSnippet(BaseModel):
    title: str
    source: str
    url: str
    image_url: str = ""
    published_date: str = ""
    scraped_at: str = ""


class ArticleDetail(BaseModel):
    title: str
    source: str
    url: str
    image_url: str = ""
    published_date: str = ""
    scraped_at: str = ""
    body_preview: str = ""


class ClusterSummary(BaseModel):
    cluster_id: int
    topic_label: str
    category: str
    keywords: str
    headline: str | None = None
    article_count: int
    sources: list[str]
    ai_summary: str | None = None
    model_used: str | None = None
    article_count_at_summary: int | None = None
    image_url: str | None = None
    published_at: str | None = None


class ClusterDetail(BaseModel):
    cluster_id: int
    topic_label: str
    category: str
    keywords: str
    headline: str | None = None
    article_count: int
    sources: list[str]
    articles: list[ArticleDetail]
    ai_summary: str | None = None
    model_used: str | None = None
    article_count_at_summary: int | None = None
    summary_updated_at: str | None = None
    image_url: str | None = None
    published_at: str | None = None


class ClusterListResponse(BaseModel):
    meta: PaginationMeta
    clusters: list[ClusterSummary]

