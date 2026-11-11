from pydantic import BaseModel
from typing import Optional

class StatsResponse(BaseModel):
    total_articles: int
    total_clusters: int
    total_sources: int

# ── Sidebar schemas ───────────────────────────────────────────────────────────

class PublisherNews(BaseModel):
    publisherId: str
    name: str
    initials: str
    color: str
    topHeadline: str
    topUrl: str
    articleCount: int
    updatedAt: str

class BriefingItem(BaseModel):
    id: int
    summary: str
    topic: str
    clusterId: int

class TrendingSidebarTopic(BaseModel):
    label: str
    count: int

class LanguageSplit(BaseModel):
    arabic: int
    french: int
    english: int
    totalArticles: int

class SidebarStatsResponse(BaseModel):
    publishers: list[PublisherNews]
    briefing: list[BriefingItem]
    trending: list[TrendingSidebarTopic]
    language: LanguageSplit

